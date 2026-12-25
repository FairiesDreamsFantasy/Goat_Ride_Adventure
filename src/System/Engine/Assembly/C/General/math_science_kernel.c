/**
 * Goat Ride Adventure — Freestanding C11 Math & Science Kernel
 * Targets: WebAssembly (clang --target=wasm32 / emcc) & Native C11 (gcc -std=c11 -O2 -lm)
 * Provides deterministic IEEE-754 kernels matching the live WebAssembly v1 binary modules:
 * - FNV-1a 32-bit state buffer checksum
 * - Range-reduced Taylor sin/cos/exp (zero libm dependency for standalone WASM)
 * - Froude dynamic similarity locomotion biomechanics
 * - Sabine RT60 reverberation & constant-power binaural acoustics
 */

#include <stdint.h>
#include <stddef.h>
#include <math.h>

#ifdef __EMSCRIPTEN__
#include <emscripten/emscripten.h>
#define GRA_EXPORT EMSCRIPTEN_KEEPALIVE
#elif defined(__wasm__)
#define GRA_EXPORT __attribute__((visibility("default")))
#else
#define GRA_EXPORT
#endif

static const double GRA_PI = 3.14159265358979323846;
static const double GRA_HALF_PI = 1.57079632679489661923;
static const double GRA_TWO_PI = 6.28318530717958647692;
static const double GRA_INV_TWO_PI = 0.15915494309189533577;
static const double GRA_LN2 = 0.69314718055994530942;
static const double GRA_INV_LN2 = 1.44269504088896340736;
static const double GRA_G = 9.80665;

static double gra_clamp_f64(double x, double lo, double hi) {
  if (x != x) return lo;
  if (x < lo) return lo;
  if (x > hi) return hi;
  return x;
}

GRA_EXPORT uint32_t gra_fnv1a_32(const uint8_t* bytes, uint32_t length) {
  uint32_t hash = 0x811c9dc5u;
  for (uint32_t i = 0; i < length; ++i) {
    hash ^= (uint32_t)bytes[i];
    hash *= 0x01000193u;
  }
  return hash;
}

GRA_EXPORT double gra_sin_f64(double x) {
  if (x != x) return 0.0;
  double k = rint(x * GRA_INV_TWO_PI);
  double r = x - k * GRA_TWO_PI;
  if (r > GRA_HALF_PI) {
    r = GRA_PI - r;
  } else if (r < -GRA_HALF_PI) {
    r = -GRA_PI - r;
  }
  double r2 = r * r;
  double sum = r;
  double term = r;
  for (int n = 3; n <= 15; n += 2) {
    term = -(term * r2) / (double)(n * (n - 1));
    sum += term;
  }
  return sum;
}

GRA_EXPORT double gra_cos_f64(double x) {
  return gra_sin_f64(x + GRA_HALF_PI);
}

GRA_EXPORT double gra_exp_f64(double x) {
  if (x != x) return 1.0;
  double cx = gra_clamp_f64(x, -80.0, 80.0);
  double kf = rint(cx * GRA_INV_LN2);
  int32_t k = (int32_t)kf;
  double r = cx - kf * GRA_LN2;
  double sum = 1.0;
  double term = 1.0;
  for (int i = 1; i <= 12; ++i) {
    term = (term * r) / (double)i;
    sum += term;
  }
  double pow2 = 1.0;
  int32_t count = k >= 0 ? k : -k;
  for (int32_t i = 0; i < count; ++i) {
    pow2 *= 2.0;
  }
  return k >= 0 ? (sum * pow2) : (sum / pow2);
}

/*
 * Computes Froude dynamic similarity biomechanics for a goat+rider system:
 * out[0] = froudeNumber
 * out[1] = strideFrequencyHz
 * out[2] = dualThumpOffsetMs
 * out[3] = hoofFundamentalHz
 * out[4] = impactScale
 */
GRA_EXPORT void gra_froude_gait_step(
  double leg_len_m,
  double speed_mps,
  double total_mass_kg,
  double out[5]
) {
  double L = gra_clamp_f64(leg_len_m, 0.2, 2.5);
  double v = gra_clamp_f64(speed_mps, 0.0, 45.0);
  double m = gra_clamp_f64(total_mass_kg, 15.0, 2000.0);

  double fr = (v * v) / (GRA_G * L);
  double speed_drive = 1.15 + 3.2 * (1.0 - gra_exp_f64(-0.14 * v));
  double mass_factor = pow(m / 280.0, -0.22);
  double stride_hz = v < 0.05 ? 0.0 : gra_clamp_f64(speed_drive * mass_factor, 0.45, 4.6);
  double period_ms = stride_hz > 0.0 ? (1000.0 / stride_hz) : 0.0;
  double dual_frac = 0.18 + 0.26 * gra_exp_f64(-0.16 * v);
  double dual_ms = stride_hz > 0.0 ? gra_clamp_f64(period_ms * dual_frac, 42.0, 420.0) : 0.0;
  double pitch_hz = gra_clamp_f64(105.0 * pow(280.0 / m, 0.28), 24.0, 180.0);
  double impact_scale = gra_clamp_f64(0.45 + 0.55 * (1.0 - gra_exp_f64(-0.15 * v)), 0.45, 1.15);

  out[0] = fr;
  out[1] = stride_hz;
  out[2] = dual_ms;
  out[3] = pitch_hz;
  out[4] = impact_scale;
}

GRA_EXPORT double gra_sabine_rt60(double volume_m3, double surface_area_m2, double absorption_alpha) {
  double v = gra_clamp_f64(volume_m3, 1.0, 1e8);
  double s = gra_clamp_f64(surface_area_m2, 1.0, 1e7);
  double a = gra_clamp_f64(absorption_alpha, 0.01, 1.0);
  return (0.161 * v) / (s * a);
}

GRA_EXPORT void gra_binaural_gains(double pan, double out[2]) {
  double p = gra_clamp_f64(pan, -1.0, 1.0);
  double theta = (p + 1.0) * 0.25 * GRA_PI;
  out[0] = gra_cos_f64(theta);
  out[1] = gra_sin_f64(theta);
}
