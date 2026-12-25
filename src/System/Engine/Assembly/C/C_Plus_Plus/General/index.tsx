/**
 * System Engine — Assembly / C / C_Plus_Plus General Module
 * Implements C++20 deterministic ring-buffer telemetry, RAII rollback scope guards,
 * Winsorized exponential delta-time filtering, and bounded lateral/angular kinematics.
 */

import { sanitizeIeee754Scalar } from '../../General';
import {
  sharedPolyglotGraphicsWasm,
  type WasmGaitPose
} from '../../../Web_Assembly/General/PolyglotGraphicsWasm';
import {
  sharedPolyglotSoundWasm,
  type WasmLimiterStats
} from '../../../Web_Assembly/General/PolyglotSoundWasm';

export interface CppKinematicStabilizationResult {
  x: number;
  vx: number;
  rotation: number;
  lateralClamped: boolean;
}

export interface CppTimeStepSample {
  smoothedMs: number;
  meanMs: number;
  stdDevMs: number;
  jitterSpikeDetected: boolean;
}

/**
 * Fixed-capacity circular buffer modeling std::array + circular iterator semantics
 * with zero per-frame heap reallocations.
 */
export class CppFrameRingBuffer<T> {
  private readonly buffer: Array<T | undefined>;
  private readonly capacity: number;
  private head: number = 0;
  private count: number = 0;

  constructor(capacity: number = 64) {
    this.capacity = Math.max(2, Math.floor(capacity));
    this.buffer = new Array<T | undefined>(this.capacity);
  }

  public push(item: T): void {
    this.buffer[this.head] = item;
    this.head = (this.head + 1) % this.capacity;
    if (this.count < this.capacity) {
      this.count++;
    }
  }

  public size(): number {
    return this.count;
  }

  public getCapacity(): number {
    return this.capacity;
  }

  public clear(): void {
    this.buffer.fill(undefined);
    this.head = 0;
    this.count = 0;
  }

  public toArray(): T[] {
    const out: T[] = new Array<T>(this.count);
    const start = this.count < this.capacity ? 0 : this.head;
    for (let i = 0; i < this.count; i++) {
      const idx = (start + i) % this.capacity;
      out[i] = this.buffer[idx] as T;
    }
    return out;
  }

  public latest(): T | undefined {
    if (this.count === 0) return undefined;
    const prevIdx = (this.head - 1 + this.capacity) % this.capacity;
    return this.buffer[prevIdx];
  }
}

/**
 * RAII-inspired scope guard: captures a shallow structural checkpoint before mutating
 * state and executes automatic rollback/recovery if an exception or NaN divergence occurs.
 */
export function executeWithStabilityGuard<TState extends Record<string, unknown>, TResult>(
  state: TState,
  fn: (mutableState: TState) => TResult,
  validate?: (candidateState: TState) => boolean,
  onRecover?: (restoredState: TState, reason: unknown) => void
): { ok: boolean; result?: TResult; recovered: boolean } {
  const checkpoint: Record<string, unknown> = { ...state };
  try {
    const result = fn(state);
    if (validate && !validate(state)) {
      Object.assign(state, checkpoint);
      if (onRecover) onRecover(state, new Error('StabilityGuardInvariantViolation'));
      return { ok: false, recovered: true };
    }
    return { ok: true, result, recovered: false };
  } catch (err) {
    Object.assign(state, checkpoint);
    if (onRecover) onRecover(state, err);
    return { ok: false, recovered: true };
  }
}

/**
 * Winsorizing + Exponential Moving Average (EMA) time-step filter preventing
 * micro-stutter spikes from destabilizing velocity integration.
 */
export class CppTimeStepFilter {
  private readonly samples: CppFrameRingBuffer<number>;
  private emaMs: number;
  private readonly alpha: number;
  private readonly targetFrameMs: number;

  constructor(windowSize: number = 32, alpha: number = 0.25, targetFrameMs: number = 1000 / 60) {
    this.samples = new CppFrameRingBuffer<number>(windowSize);
    this.alpha = sanitizeIeee754Scalar(alpha, 0.25, 0.01, 1.0);
    this.targetFrameMs = sanitizeIeee754Scalar(targetFrameMs, 1000 / 60, 4, 100);
    this.emaMs = this.targetFrameMs;
  }

  public pushFrameDelta(rawDeltaMs: number): CppTimeStepSample {
    const cleanRaw = sanitizeIeee754Scalar(rawDeltaMs, this.targetFrameMs, 1, 120);
    const winsorized = Math.min(cleanRaw, Math.max(this.emaMs * 2.5, this.targetFrameMs * 2.5));
    const jitterSpikeDetected = cleanRaw > winsorized + 0.001;

    this.emaMs = this.alpha * winsorized + (1 - this.alpha) * this.emaMs;
    this.samples.push(this.emaMs);

    const arr = this.samples.toArray();
    let sum = 0;
    for (let i = 0; i < arr.length; i++) sum += arr[i];
    const meanMs = arr.length > 0 ? sum / arr.length : this.emaMs;

    let sqDiff = 0;
    for (let i = 0; i < arr.length; i++) {
      const d = arr[i] - meanMs;
      sqDiff += d * d;
    }
    const stdDevMs = arr.length > 1 ? Math.sqrt(sqDiff / arr.length) : 0;

    return {
      smoothedMs: this.emaMs,
      meanMs,
      stdDevMs,
      jitterSpikeDetected
    };
  }

  public getSmoothedMs(): number {
    return this.emaMs;
  }
}

/**
 * Clamps horizontal lane position, velocity, and steering yaw with C++ deterministic
 * bounds checking so 8-lane lateral movement stays rock solid across all speeds.
 */
export function clampLaneVelocityCpp(
  x: number,
  vx: number,
  rotation: number,
  speed: number,
  maxHalfTrackWidth: number = 420
): CppKinematicStabilizationResult {
  const safeHalfWidth = sanitizeIeee754Scalar(maxHalfTrackWidth, 420, 100, 2000);
  const cleanX = sanitizeIeee754Scalar(x, 0, -safeHalfWidth * 2, safeHalfWidth * 2);
  const cleanSpeed = sanitizeIeee754Scalar(speed, 0, 0, 50);
  const maxAllowedVx = Math.max(12, cleanSpeed * 12 + 24);
  const cleanVx = sanitizeIeee754Scalar(vx, 0, -maxAllowedVx, maxAllowedVx);
  const cleanRot = sanitizeIeee754Scalar(rotation, 0, -0.35, 0.35);

  let nextX = cleanX;
  let nextVx = cleanVx;
  let lateralClamped = false;

  if (nextX > safeHalfWidth) {
    nextX = safeHalfWidth;
    if (nextVx > 0) nextVx = 0;
    lateralClamped = true;
  } else if (nextX < -safeHalfWidth) {
    nextX = -safeHalfWidth;
    if (nextVx < 0) nextVx = 0;
    lateralClamped = true;
  }

  return {
    x: nextX,
    vx: nextVx,
    rotation: cleanRot,
    lateralClamped
  };
}

/**
 * C++20 <-> WebAssembly v1 Batch 3D Projector mirroring `graphics_audio_kernel.cpp`.
 * Reuses a pre-allocated Float64Array output view to eliminate per-frame GC churn.
 */
export class CppWasmBatchProjector {
  private readonly outScratch: Float64Array;

  constructor(maxPoints: number = 256) {
    const cap = Math.max(8, Math.min(sharedPolyglotGraphicsWasm.getMaxBatchSize(), Math.floor(maxPoints)));
    this.outScratch = new Float64Array(cap * 6);
  }

  public isWasmActive(): boolean {
    return sharedPolyglotGraphicsWasm.isActive();
  }

  public projectBatch(
    xyzPoints: Float64Array,
    count: number,
    playerX: number,
    playerZ: number,
    level: number,
    fov: number,
    maxDist: number,
    horizonYOffset: number = 0
  ): { visibleCount: number; output: Float64Array } {
    return sharedPolyglotGraphicsWasm.projectBatch(
      xyzPoints,
      count,
      playerX,
      playerZ,
      level,
      fov,
      maxDist,
      horizonYOffset,
      this.outScratch
    );
  }

  public computeGaitPose(
    phaseRad: number,
    amplitudePx: number,
    headBobMul: number,
    speedNorm: number,
    legSwingRad: number,
    airAtten: number,
    stumbleTimer: number,
    stumbleMax: number
  ): WasmGaitPose {
    return sharedPolyglotGraphicsWasm.computeGaitPose(
      phaseRad,
      amplitudePx,
      headBobMul,
      speedNorm,
      legSwingRad,
      airAtten,
      stumbleTimer,
      stumbleMax
    );
  }
}

/**
 * C++20 <-> WebAssembly v1 Audio DSP Processor mirroring `graphics_audio_kernel.cpp`.
 * Executes Direct Form II Transposed Biquad filtering, soft-clip limiting,
 * and procedural hoof-clop PCM synthesis in shared WebAssembly linear memory.
 */
export class CppWasmAudioProcessor {
  private readonly biquadState = { z1: 0, z2: 0 };

  public isWasmActive(): boolean {
    return sharedPolyglotSoundWasm.isActive();
  }

  public resetFilterState(): void {
    this.biquadState.z1 = 0;
    this.biquadState.z2 = 0;
  }

  public applyBiquad(
    samples: Float32Array,
    b0: number,
    b1: number,
    b2: number,
    a1: number,
    a2: number
  ): Float32Array {
    return sharedPolyglotSoundWasm.processBiquad(samples, b0, b1, b2, a1, a2, this.biquadState);
  }

  public limitSamples(samples: Float32Array, drive: number = 1.0): WasmLimiterStats {
    return sharedPolyglotSoundWasm.limitPcm(samples, drive);
  }

  public synthesizeHoofClop(
    sampleCount: number,
    sampleRate: number,
    startFreqHz: number,
    decaySec: number,
    hardness: number,
    seed: number = 0x12345678
  ): Float32Array {
    return sharedPolyglotSoundWasm.synthHoofClop(
      sampleCount,
      sampleRate,
      startFreqHz,
      decaySec,
      hardness,
      seed
    );
  }
}
