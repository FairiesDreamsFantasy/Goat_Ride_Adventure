import { RNumericVector, rLinearModel } from '../../../Engine/R/General';

/**
 * R-modeled Player Telemetry Regression & Behavioral Style Classifier
 * Uses RNumericVector quantile/z-score filtering and OLS linear regression
 * on jump reaction distances and velocity series.
 */
export interface RAiRegressionModel {
  smoothedReactionDistance: number;
  reactionTrendSlope: number;
  meanSpeed: number;
  speedSd: number;
  classifiedStyle: 'aggressive' | 'steady' | 'cautious';
}

export class RAiBehaviorClassifier {
  public analyze(reactionDistances: number[], speeds: number[]): RAiRegressionModel {
    const distVec = new RNumericVector(reactionDistances);
    let smoothedReactionDistance = 280;
    let reactionTrendSlope = 0;

    if (distVec.length() >= 3) {
      // Trim +/- 2.5 sigma outliers before computing reaction regression
      const zs = distVec.zScores();
      const filtered = reactionDistances.filter((_, idx) => Math.abs(zs[idx] ?? 0) <= 2.5);
      const cleanVec = new RNumericVector(filtered.length > 0 ? filtered : reactionDistances);
      smoothedReactionDistance = cleanVec.mean();

      const xs = cleanVec.toArray().map((_, i) => i);
      const lm = rLinearModel(xs, cleanVec.toArray());
      reactionTrendSlope = lm.slope;
    } else if (distVec.length() > 0) {
      smoothedReactionDistance = distVec.mean();
    }

    const spdVec = new RNumericVector(speeds);
    const meanSpeed = spdVec.length() > 0 ? spdVec.mean() : 5.0;
    const speedSd = spdVec.sd();

    let classifiedStyle: 'aggressive' | 'steady' | 'cautious' = 'steady';
    if (meanSpeed > 7.0 || spdVec.quantile(0.75) > 8.2) {
      classifiedStyle = 'aggressive';
    } else if (meanSpeed < 4.0) {
      classifiedStyle = 'cautious';
    }

    return {
      smoothedReactionDistance,
      reactionTrendSlope,
      meanSpeed,
      speedSd,
      classifiedStyle
    };
  }
}
