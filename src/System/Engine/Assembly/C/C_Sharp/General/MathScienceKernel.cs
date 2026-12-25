// Goat Ride Adventure — C# Managed / NativeAOT / WASI Math & Science Kernel
// Provides Span<double> and Span<float> batch processors aligned to the same
// IEEE-754 graphics and sound contracts used by C11, C++20, and WebAssembly v1.

using System;

namespace GoatRideAdventure.SystemEngine.Assembly
{
    public readonly struct ProjectedVertex3D
    {
        public readonly double ScreenX;
        public readonly double ScreenY;
        public readonly double Perspective;
        public readonly double DepthZ;
        public readonly double CurveX;
        public readonly bool Visible;

        public ProjectedVertex3D(double screenX, double screenY, double perspective, double depthZ, double curveX, bool visible)
        {
            ScreenX = screenX;
            ScreenY = screenY;
            Perspective = perspective;
            DepthZ = depthZ;
            CurveX = curveX;
            Visible = visible;
        }
    }

    public readonly struct PcmTelemetry
    {
        public readonly float Peak;
        public readonly float Rms;

        public PcmTelemetry(float peak, float rms)
        {
            Peak = peak;
            Rms = rms;
        }
    }

    public static class MathScienceKernel
    {
        private const double HalfPi = 1.5707963267948966;
        private const double Pi = 3.1415926535897931;
        private const double TwoPi = 6.2831853071795865;
        private const double InvTwoPi = 0.15915494309189534;

        public static double ClampF64(double value, double minVal, double maxVal)
        {
            if (double.IsNaN(value) || double.IsInfinity(value)) return minVal;
            if (value < minVal) return minVal;
            if (value > maxVal) return maxVal;
            return value;
        }

        public static double ComputeCurveOffset(double z, double playerZ, double level)
        {
            if (level <= 1.0) return 0.0;
            double amp = Math.Min(800.0, level * 20.0);
            return (SinTaylor(z * 0.001) - SinTaylor(playerZ * 0.001)) * amp;
        }

        public static double SinTaylor(double x)
        {
            if (double.IsNaN(x) || double.IsInfinity(x)) return 0.0;
            double k = Math.Round(x * InvTwoPi);
            double r = x - k * TwoPi;
            if (r > HalfPi) r = Pi - r;
            else if (r < -HalfPi) r = -Pi - r;
            double r2 = r * r;
            double sum = r;
            double term = r;
            for (int n = 3; n <= 15; n += 2)
            {
                term = -(term * r2) / (n * (n - 1));
                sum += term;
            }
            return sum;
        }

        public static ProjectedVertex3D ProjectPoint(
            double worldX,
            double worldY,
            double worldZ,
            double playerX,
            double playerZ,
            double level,
            double fov,
            double maxDist,
            double horizonYOffset)
        {
            double dz = worldZ - playerZ;
            if (dz <= 0.5 || dz >= maxDist)
            {
                return new ProjectedVertex3D(0, 0, 0, dz, 0, false);
            }
            double curveX = ComputeCurveOffset(worldZ, playerZ, level);
            double dx = worldX + curveX - playerX;
            double perspective = fov / dz;
            return new ProjectedVertex3D(dx * perspective, horizonYOffset - worldY * perspective, perspective, dz, curveX, true);
        }

        public static PcmTelemetry ProcessSoftClipLimiter(Span<float> samples, float drive = 1.0f)
        {
            float safeDrive = float.IsFinite(drive) ? Math.Clamp(drive, 0.1f, 4.0f) : 1.0f;
            float peak = 0.0f;
            double sumSq = 0.0;

            for (int i = 0; i < samples.Length; i++)
            {
                float s = float.IsFinite(samples[i]) ? samples[i] * safeDrive : 0.0f;
                float y = s / (1.0f + Math.Abs(s));
                samples[i] = y;
                float ay = Math.Abs(y);
                if (ay > peak) peak = ay;
                sumSq += (double)y * y;
            }

            float rms = samples.Length > 0 ? (float)Math.Sqrt(sumSq / samples.Length) : 0.0f;
            return new PcmTelemetry(peak, rms);
        }

        public static double ComputeSabineRt60(double volumeM3, double surfaceAreaM2, double absorptionAlpha)
        {
            double v = ClampF64(volumeM3, 1.0, 1e8);
            double s = ClampF64(surfaceAreaM2, 1.0, 1e7);
            double a = ClampF64(absorptionAlpha, 0.01, 1.0);
            return (0.161 * v) / (s * a);
        }

        public static (double LeftGain, double RightGain) ComputeBinauralGains(double pan)
        {
            double clamped = ClampF64(pan, -1.0, 1.0);
            double angle = (clamped + 1.0) * 0.25 * Pi;
            return (SinTaylor(angle + HalfPi), SinTaylor(angle));
        }
    }
}
