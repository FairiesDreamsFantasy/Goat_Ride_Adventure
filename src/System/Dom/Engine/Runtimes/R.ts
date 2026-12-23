import { RNumericVector } from '../../../Engine/R/General';

/**
 * R-modeled Viewport Aspect & Layout Telemetry Classifier
 * Uses RNumericVector quantiles across sampled viewport dimensions
 * to classify device orientation stability cleanly.
 */
export class RViewportClassifier {
  private readonly aspectHistory: number[] = [];

  public sampleViewport(width: number, height: number): {
    aspectRatio: number;
    medianAspect: number;
    deviceClass: 'phone_landscape' | 'tablet_landscape' | 'desktop_wide' | 'portrait';
  } {
    const cleanW = Math.max(1, Number.isFinite(width) ? width : 1024);
    const cleanH = Math.max(1, Number.isFinite(height) ? height : 768);
    const aspect = cleanW / cleanH;

    this.aspectHistory.push(aspect);
    if (this.aspectHistory.length > 24) {
      this.aspectHistory.shift();
    }

    const vec = new RNumericVector(this.aspectHistory);
    const medianAspect = vec.median();

    let deviceClass: 'phone_landscape' | 'tablet_landscape' | 'desktop_wide' | 'portrait' = 'tablet_landscape';
    if (cleanH > cleanW) {
      deviceClass = 'portrait';
    } else if (cleanH <= 500) {
      deviceClass = 'phone_landscape';
    } else if (cleanW >= 1440) {
      deviceClass = 'desktop_wide';
    }

    return { aspectRatio: aspect, medianAspect, deviceClass };
  }
}
