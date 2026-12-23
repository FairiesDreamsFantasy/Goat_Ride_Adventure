import { RNumericVector, rLinearModel } from '../../../Engine/R/General';

/**
 * R-modeled Dynamic Resolution & DPR Statistical Auto-Balancer
 * Tracks recent render frame durations via RNumericVector & linear regression slope
 * to smoothly trim backing-store pixel density if sustained frame times degrade.
 */
export class RResolutionTelemetry {
  private readonly frameDurations: number[] = [];
  private readonly maxSamples: number = 30;
  private cachedScale: number = 1.0;

  public recordFrameDuration(durationMs: number): void {
    if (!Number.isFinite(durationMs) || durationMs <= 0) return;
    this.frameDurations.push(Math.min(100, durationMs));
    if (this.frameDurations.length > this.maxSamples) {
      this.frameDurations.shift();
    }
    if (this.frameDurations.length >= 10 && this.frameDurations.length % 5 === 0) {
      const vec = new RNumericVector(this.frameDurations);
      const q75 = vec.quantile(0.75);
      const xs = this.frameDurations.map((_, i) => i);
      const lm = rLinearModel(xs, this.frameDurations);
      if (q75 > 28 && lm.slope > 0.1) {
        this.cachedScale = 0.85;
      } else if (q75 > 22) {
        this.cachedScale = 0.92;
      } else {
        this.cachedScale = 1.0;
      }
    }
  }

  public getRecommendedResolutionScale(): number {
    return this.cachedScale;
  }
}
