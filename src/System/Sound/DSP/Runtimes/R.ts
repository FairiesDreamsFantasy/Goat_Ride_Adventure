import { RNumericVector } from '../../../Engine/R/General';

/**
 * R-modeled Acoustic Field & Multi-Band Equalizer Statistical Modeler
 * Smooths Sabine RT60 reverberation & EQ spectral energy curves across biome switches.
 */
export class RAcousticFieldModeler {
  private readonly rt60History: number[] = [];

  public smoothAcousticProfile(rt60Sec: number, hardness: number, porosity: number): {
    smoothedRt60: number;
    recommendedWetGain: number;
    recommendedFeedback: number;
    eqTiltDb: number;
  } {
    const cleanRt60 = Number.isFinite(rt60Sec) ? Math.max(0.05, Math.min(20.0, rt60Sec)) : 0.25;
    this.rt60History.push(cleanRt60);
    if (this.rt60History.length > 12) {
      this.rt60History.shift();
    }

    const vec = new RNumericVector(this.rt60History);
    const smoothedRt60 = vec.mean();
    const safeHard = Math.max(0.05, Math.min(1, Number.isFinite(hardness) ? hardness : 0.5));
    const safePor = Math.max(0.05, Math.min(1, Number.isFinite(porosity) ? porosity : 0.5));

    const recommendedWetGain = Math.max(0.04, Math.min(0.42, smoothedRt60 * 0.26 * (1 - safePor * 0.35)));
    const recommendedFeedback = Math.max(0.12, Math.min(0.62, 0.18 + smoothedRt60 * 0.24));
    const eqTiltDb = Number(((safeHard - safePor) * 3.5).toFixed(2));

    return {
      smoothedRt60,
      recommendedWetGain,
      recommendedFeedback,
      eqTiltDb
    };
  }
}
