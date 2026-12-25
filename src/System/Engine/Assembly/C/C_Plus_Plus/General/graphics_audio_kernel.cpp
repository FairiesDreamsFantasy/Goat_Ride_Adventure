/**
 * Goat Ride Adventure — C++20 Graphics Projection & Audio DSP Kernel
 * Targets: WebAssembly (emcc / clang++ --target=wasm32) & Native C++20 (g++ -std=c++20 -O2)
 * Exact mathematical mirror of PolyglotGraphicsWasm.ts and PolyglotSoundWasm.ts.
 */

#include <cmath>
#include <cstdint>
#include <cstddef>
#include <algorithm>

namespace gra::wasm {

constexpr double kPi = 3.14159265358979323846;
constexpr double kHalfPi = 1.57079632679489661923;
constexpr double kTwoPi = 6.28318530717958647692;
constexpr double kInvTwoPi = 0.15915494309189533577;

inline double clamp_f64(double x, double lo, double hi) {
  if (x != x) return lo;
  return std::min(hi, std::max(lo, x));
}

inline double sin_f64(double x) {
  if (x != x) return 0.0;
  double k = std::rint(x * kInvTwoPi);
  double r = x - k * kTwoPi;
  if (r > kHalfPi) r = kPi - r;
  else if (r < -kHalfPi) r = -kPi - r;
  double r2 = r * r;
  double sum = r;
  double term = r;
  for (int n = 3; n <= 15; n += 2) {
    term = -(term * r2) / static_cast<double>(n * (n - 1));
    sum += term;
  }
  return sum;
}

inline double cos_f64(double x) {
  return sin_f64(x + kHalfPi);
}

inline double curve_offset(double z, double player_z, double level) {
  if (level <= 1.0) return 0.0;
  double amp = std::min(800.0, level * 20.0);
  return (sin_f64(z * 0.001) - sin_f64(player_z * 0.001)) * amp;
}

struct ProjectedPoint {
  double screen_x;
  double screen_y;
  double perspective;
  double depth_z;
  double curve_x;
  double visible;
};

inline ProjectedPoint project_point_3d(
  double world_x,
  double world_y,
  double world_z,
  double player_x,
  double player_z,
  double level,
  double fov,
  double max_dist,
  double horizon_y_offset
) {
  double dz = world_z - player_z;
  if (dz <= 0.5 || dz >= max_dist) {
    return {0.0, 0.0, 0.0, dz, 0.0, 0.0};
  }
  double cx = curve_offset(world_z, player_z, level);
  double dx = world_x + cx - player_x;
  double perspective = fov / dz;
  return {
    dx * perspective,
    horizon_y_offset - world_y * perspective,
    perspective,
    dz,
    cx,
    1.0
  };
}

struct GaitPose {
  double head_bob;
  double body_sway;
  double leg_swing;
  double stumble_wobble;
};

inline GaitPose compute_gait_pose(
  double phase_rad,
  double amplitude_px,
  double head_bob_mul,
  double speed_norm,
  double leg_swing_rad,
  double air_atten,
  double stumble_timer,
  double stumble_max
) {
  double clamped_speed = clamp_f64(speed_norm, 0.0, 1.4);
  double head_bob = sin_f64(phase_rad) * amplitude_px * head_bob_mul * clamped_speed * air_atten;
  double body_sway = cos_f64(phase_rad * 0.5) * (amplitude_px * 0.62) * head_bob_mul * clamped_speed * air_atten;
  double leg_swing = sin_f64(phase_rad) * leg_swing_rad * 2.2 * (speed_norm > 0.005 ? air_atten : 0.0);

  double wobble = 0.0;
  if (stumble_timer > 0.0) {
    double t = (stumble_max - stumble_timer) / 10.0;
    wobble = std::exp(-0.8 * t) * sin_f64(t * 8.0) * 0.35;
  }
  return {head_bob, body_sway, leg_swing, wobble};
}

// Direct Form II Transposed Biquad Filter (matches PolyglotSoundWasm::biquad_process_f32)
inline void biquad_process_f32(
  float* samples,
  uint32_t count,
  double b0,
  double b1,
  double b2,
  double a1,
  double a2,
  double state[2]
) {
  double z1 = state[0];
  double z2 = state[1];
  for (uint32_t i = 0; i < count; ++i) {
    double x = static_cast<double>(samples[i]);
    double y = b0 * x + z1;
    z1 = b1 * x - a1 * y + z2;
    z2 = b2 * x - a2 * y;
    samples[i] = static_cast<float>(clamp_f64(y, -1.5, 1.5));
  }
  state[0] = z1;
  state[1] = z2;
}

inline void pcm_limiter_f32(float* samples, uint32_t count, float drive, float out_stats[2]) {
  float d = (drive == drive) ? std::min(4.0f, std::max(0.1f, drive)) : 1.0f;
  float peak = 0.0f;
  double sum_sq = 0.0;
  for (uint32_t i = 0; i < count; ++i) {
    float s = samples[i];
    if (s != s) s = 0.0f;
    s *= d;
    float y = s / (1.0f + std::fabs(s));
    samples[i] = y;
    float ay = std::fabs(y);
    if (ay > peak) peak = ay;
    sum_sq += static_cast<double>(y) * static_cast<double>(y);
  }
  out_stats[0] = peak;
  out_stats[1] = count > 0 ? static_cast<float>(std::sqrt(sum_sq / static_cast<double>(count))) : 0.0f;
}

inline void synth_hoof_clop_f32(
  float* out_samples,
  uint32_t count,
  double sample_rate,
  double start_freq_hz,
  double decay_sec,
  double hardness,
  uint32_t seed
) {
  double sr = clamp_f64(sample_rate, 8000.0, 192000.0);
  double f0 = clamp_f64(start_freq_hz, 24.0, 260.0);
  double tau = clamp_f64(decay_sec, 0.02, 0.25);
  double hard = clamp_f64(hardness, 0.0, 1.0);
  double phase = 0.0;
  uint32_t rng = seed == 0 ? 0x12345678u : seed;

  for (uint32_t i = 0; i < count; ++i) {
    double t = static_cast<double>(i) / sr;
    double env = std::exp(-t / (tau * 0.34));
    double inst_freq = f0 * (0.22 + 0.78 * std::exp(-t / (tau * 0.22)));
    phase += (kTwoPi * inst_freq) / sr;
    double thump = sin_f64(phase) * env * (0.55 + 0.35 * hard);

    rng = rng * 1664525u + 1013904223u;
    double white = (static_cast<double>(rng & 0xFFFFu) / 32767.5) - 1.0;
    double noise_env = std::exp(-t / (tau * 0.14));
    double grain = white * noise_env * (0.18 + 0.28 * hard);

    double mixed = thump + grain;
    out_samples[i] = static_cast<float>(mixed / (1.0 + std::fabs(mixed)));
  }
}

}  // namespace gra::wasm
