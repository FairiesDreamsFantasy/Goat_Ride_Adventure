/**
 * System Engine — R / General Module
 * Implements R-modeled statistical computing, vectorized numerical arrays,
 * quantile & z-score analysis, Ordinary Least Squares linear regression lm(y ~ x),
 * and real-time rolling frame/speed telemetry anomaly detection (REngineAnalyzer).
 */

export interface RVectorSummary {
  min: number;
  q1: number;
  median: number;
  mean: number;
  q3: number;
  max: number;
  sd: number;
  iqr: number;
  n: number;
}

export interface RLinearModelResult {
  intercept: number;
  slope: number;
  rSquared: number;
  residualStdErr: number;
  predict: (x: number) => number;
}

export class RNumericVector {
  private readonly values: Float64Array;
  private readonly count: number;

  constructor(data: ArrayLike<number>) {
    const clean: number[] = [];
    for (let i = 0; i < data.length; i++) {
      const v = data[i];
      if (typeof v === 'number' && Number.isFinite(v)) {
        clean.push(v);
      }
    }
    this.count = clean.length;
    this.values = Float64Array.from(clean);
  }

  public length(): number {
    return this.count;
  }

  public toArray(): number[] {
    return Array.from(this.values);
  }

  public sum(): number {
    let acc = 0;
    for (let i = 0; i < this.count; i++) {
      acc += this.values[i];
    }
    return acc;
  }

  public mean(): number {
    if (this.count === 0) return 0;
    return this.sum() / this.count;
  }

  /**
   * Sample variance using Bessel's correction (n - 1), matching R's `var(x)`.
   */
  public variance(): number {
    if (this.count < 2) return 0;
    const mu = this.mean();
    let sse = 0;
    for (let i = 0; i < this.count; i++) {
      const d = this.values[i] - mu;
      sse += d * d;
    }
    return sse / (this.count - 1);
  }

  public sd(): number {
    return Math.sqrt(this.variance());
  }

  /**
   * Linear interpolation Type 7 quantile matching R's `quantile(x, probs, type = 7)`.
   */
  public quantile(prob: number): number {
    if (this.count === 0) return 0;
    const sorted = Array.from(this.values).sort((a, b) => a - b);
    const p = Math.max(0, Math.min(1, Number.isFinite(prob) ? prob : 0.5));
    const h = (this.count - 1) * p;
    const lo = Math.floor(h);
    const hi = Math.ceil(h);
    const frac = h - lo;
    return sorted[lo] * (1 - frac) + sorted[hi] * frac;
  }

  public median(): number {
    return this.quantile(0.5);
  }

  public iqr(): number {
    return this.quantile(0.75) - this.quantile(0.25);
  }

  public zScores(): number[] {
    if (this.count === 0) return [];
    const mu = this.mean();
    const sigma = this.sd();
    if (sigma <= 1e-12) {
      return new Array(this.count).fill(0);
    }
    const out = new Array<number>(this.count);
    for (let i = 0; i < this.count; i++) {
      out[i] = (this.values[i] - mu) / sigma;
    }
    return out;
  }

  public summary(): RVectorSummary {
    if (this.count === 0) {
      return { min: 0, q1: 0, median: 0, mean: 0, q3: 0, max: 0, sd: 0, iqr: 0, n: 0 };
    }
    const q1 = this.quantile(0.25);
    const q3 = this.quantile(0.75);
    return {
      min: this.quantile(0),
      q1,
      median: this.quantile(0.5),
      mean: this.mean(),
      q3,
      max: this.quantile(1),
      sd: this.sd(),
      iqr: q3 - q1,
      n: this.count
    };
  }
}

/**
 * Ordinary Least Squares linear regression modeled after R's `lm(y ~ x)`.
 */
export function rLinearModel(xs: ArrayLike<number>, ys: ArrayLike<number>): RLinearModelResult {
  const n = Math.min(xs.length, ys.length);
  const cleanX: number[] = [];
  const cleanY: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = xs[i];
    const y = ys[i];
    if (Number.isFinite(x) && Number.isFinite(y)) {
      cleanX.push(x);
      cleanY.push(y);
    }
  }
  const m = cleanX.length;
  if (m < 2) {
    const constant = m === 1 ? cleanY[0] : 0;
    return {
      intercept: constant,
      slope: 0,
      rSquared: 0,
      residualStdErr: 0,
      predict: () => constant
    };
  }

  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < m; i++) {
    sumX += cleanX[i];
    sumY += cleanY[i];
  }
  const meanX = sumX / m;
  const meanY = sumY / m;

  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < m; i++) {
    const dx = cleanX[i] - meanX;
    const dy = cleanY[i] - meanY;
    sxx += dx * dx;
    sxy += dx * dy;
    syy += dy * dy;
  }

  const slope = sxx > 1e-12 ? sxy / sxx : 0;
  const intercept = meanY - slope * meanX;

  let sse = 0;
  for (let i = 0; i < m; i++) {
    const resid = cleanY[i] - (intercept + slope * cleanX[i]);
    sse += resid * resid;
  }

  const rSquared = syy > 1e-12 ? Math.max(0, Math.min(1, 1 - sse / syy)) : 1;
  const residualStdErr = m > 2 ? Math.sqrt(sse / (m - 2)) : 0;

  return {
    intercept,
    slope,
    rSquared,
    residualStdErr,
    predict: (x: number) => (Number.isFinite(x) ? intercept + slope * x : intercept)
  };
}

export interface REngineTelemetryReport {
  sampleCount: number;
  meanFrameMs: number;
  sdFrameMs: number;
  stabilityIndex: number;
  latestZScore: number;
  speedSlope: number;
  projectedNextSpeed: number;
  recommendedScaleFactor: number;
}

export class REngineAnalyzer {
  private readonly maxSamples: number;
  private readonly frameRing: Float64Array;
  private readonly speedRing: Float64Array;
  private cursor: number = 0;
  private filled: number = 0;
  private cachedReport: REngineTelemetryReport = {
    sampleCount: 0,
    meanFrameMs: 16.67,
    sdFrameMs: 0,
    stabilityIndex: 1,
    latestZScore: 0,
    speedSlope: 0,
    projectedNextSpeed: 0,
    recommendedScaleFactor: 1
  };

  constructor(windowSize: number = 64) {
    this.maxSamples = Math.max(8, Math.floor(windowSize));
    this.frameRing = new Float64Array(this.maxSamples);
    this.speedRing = new Float64Array(this.maxSamples);
  }

  public recordSample(frameDeltaMs: number, speed: number): void {
    const cleanDt = Number.isFinite(frameDeltaMs) ? Math.max(1, Math.min(100, frameDeltaMs)) : 16.67;
    const cleanSpd = Number.isFinite(speed) ? Math.max(0, speed) : 0;
    this.frameRing[this.cursor] = cleanDt;
    this.speedRing[this.cursor] = cleanSpd;
    this.cursor = (this.cursor + 1) % this.maxSamples;
    if (this.filled < this.maxSamples) {
      this.filled++;
    }
  }

  public evaluate(forceRecompute: boolean = false): REngineTelemetryReport {
    if (this.filled < 4) {
      return this.cachedReport;
    }
    if (!forceRecompute && this.cursor % 6 !== 0) {
      return this.cachedReport;
    }

    const orderedDt = new Array<number>(this.filled);
    const orderedSpeed = new Array<number>(this.filled);
    const indices = new Array<number>(this.filled);
    const start = this.filled < this.maxSamples ? 0 : this.cursor;

    for (let i = 0; i < this.filled; i++) {
      const idx = (start + i) % this.maxSamples;
      orderedDt[i] = this.frameRing[idx];
      orderedSpeed[i] = this.speedRing[idx];
      indices[i] = i;
    }

    const dtVec = new RNumericVector(orderedDt);
    const meanFrameMs = dtVec.mean();
    const sdFrameMs = dtVec.sd();
    const zScores = dtVec.zScores();
    const latestZScore = zScores.length > 0 ? zScores[zScores.length - 1] : 0;

    const speedModel = rLinearModel(indices, orderedSpeed);
    const projectedNextSpeed = Math.max(0, speedModel.predict(this.filled));

    // 1.0 when <= 17ms with low variance; degrades smoothly under frame drops
    const latencyPenalty = Math.max(0, (meanFrameMs - 18) / 32);
    const jitterPenalty = Math.max(0, sdFrameMs / 25);
    const stabilityIndex = Math.max(0.1, Math.min(1, 1 - latencyPenalty * 0.6 - jitterPenalty * 0.4));
    const recommendedScaleFactor = meanFrameMs > 26 ? 0.85 : meanFrameMs > 21 ? 0.92 : 1.0;

    this.cachedReport = {
      sampleCount: this.filled,
      meanFrameMs,
      sdFrameMs,
      stabilityIndex,
      latestZScore,
      speedSlope: speedModel.slope,
      projectedNextSpeed,
      recommendedScaleFactor
    };
    return this.cachedReport;
  }
}

export const ENGINE_R_GENERAL_DATA = {
  RNumericVector,
  REngineAnalyzer,
  rLinearModel
};
