import { RNumericVector } from '../../../Engine/R/General';

/**
 * R-modeled Harmonic Oscillation & Gait Smoothness Analyzer
 */
export class RAnimationHarmonicAnalyzer {
  private readonly bobHistory: number[] = [];
  private cachedSmoothness: number = 1.0;

  public sampleBob(headBob: number): number {
    if (!Number.isFinite(headBob)) return this.cachedSmoothness;
    this.bobHistory.push(headBob);
    if (this.bobHistory.length > 32) {
      this.bobHistory.shift();
    }
    if (this.bobHistory.length >= 8 && this.bobHistory.length % 4 === 0) {
      const vec = new RNumericVector(this.bobHistory);
      const sd = vec.sd();
      const iqr = vec.iqr();
      // High smoothness when oscillation variance stays bounded without discontinuities
      this.cachedSmoothness = Math.max(0.1, Math.min(1, 1 / (1 + Math.abs(sd - iqr * 0.74) * 0.05)));
    }
    return this.cachedSmoothness;
  }
}
