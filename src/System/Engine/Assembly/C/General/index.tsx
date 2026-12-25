/**
 * System Engine — Assembly / C General Module
 * Deterministic C99/C11 linear memory arena, aligned typed allocation,
 * FNV-1a 32-bit state checksums, IEEE-754 denormal flushing, and fixed-timestep clamping.
 */

import {
  sharedPolyglotMathWasm,
  type FroudeGaitWasmResult
} from '../../Web_Assembly/General/PolyglotMathWasm';

export const C_DBL_DENORM_THRESHOLD = 1e-12;
export const C_DEFAULT_ALIGNMENT_BYTES = 8;

export interface CFixedTimestepResult {
  clampedDeltaMs: number;
  deltaSeconds: number;
  subSteps: number;
  accumulatorRemainderMs: number;
}

/**
 * IEEE-754 scalar sanitization modeled after <math.h> / <float.h>:
 * - Replaces NaN / +/-Infinity with a finite fallback
 * - Flushes subnormal/denormal noise (|v| < 1e-12) cleanly to 0
 * - Enforces closed interval [minVal, maxVal]
 */
export function sanitizeIeee754Scalar(
  value: number,
  fallback: number = 0,
  minVal: number = -Number.MAX_SAFE_INTEGER,
  maxVal: number = Number.MAX_SAFE_INTEGER
): number {
  const safeFallback = Number.isFinite(fallback) ? fallback : 0;
  if (!Number.isFinite(value)) {
    return Math.max(minVal, Math.min(maxVal, safeFallback));
  }
  const flushed = Math.abs(value) < C_DBL_DENORM_THRESHOLD ? 0 : value;
  if (flushed < minVal) return minVal;
  if (flushed > maxVal) return maxVal;
  return flushed;
}

/**
 * Computes deterministic 32-bit FNV-1a hash over raw memory bytes.
 */
export function fnv1aChecksum32(bytes: Uint8Array, length: number = bytes.length): number {
  const bound = Math.max(0, Math.min(bytes.length, length));
  let hash = 0x811c9dc5;
  for (let i = 0; i < bound; i++) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Clamps frame delta into deterministic fixed-timestep sub-steps so browser tab
 * switches or GC pauses cannot trigger tunneling or numerical divergence.
 */
export function clampFixedTimestepC(
  rawDeltaMs: number,
  previousAccumulatorMs: number = 0,
  fixedStepMs: number = 1000 / 60,
  maxFrameDeltaMs: number = 50,
  maxSubSteps: number = 4
): CFixedTimestepResult {
  const safeStep = sanitizeIeee754Scalar(fixedStepMs, 1000 / 60, 1, 100);
  const clampedDeltaMs = sanitizeIeee754Scalar(rawDeltaMs, safeStep, 0.1, maxFrameDeltaMs);
  const prevAcc = sanitizeIeee754Scalar(previousAccumulatorMs, 0, 0, maxFrameDeltaMs * 2);

  let totalMs = prevAcc + clampedDeltaMs;
  let subSteps = 0;
  while (totalMs >= safeStep && subSteps < maxSubSteps) {
    totalMs -= safeStep;
    subSteps++;
  }
  if (subSteps === 0) {
    subSteps = 1;
    totalMs = 0;
  }

  return {
    clampedDeltaMs,
    deltaSeconds: clampedDeltaMs / 1000,
    subSteps,
    accumulatorRemainderMs: Math.min(totalMs, safeStep)
  };
}

/**
 * Linear C-style Arena Allocator backed by a single contiguous ArrayBuffer
 * with aligned Float64Array, Int32Array, and Uint8Array views.
 */
export class CMemoryArena {
  private readonly buffer: ArrayBuffer;
  private readonly bytes: Uint8Array;
  private readonly f64View: Float64Array;
  private readonly i32View: Int32Array;
  private readonly capacityBytes: number;
  private offsetBytes: number = 0;

  constructor(capacityBytes: number = 65536) {
    const alignedCap = Math.max(1024, Math.ceil(capacityBytes / 8) * 8);
    this.capacityBytes = alignedCap;
    this.buffer = new ArrayBuffer(alignedCap);
    this.bytes = new Uint8Array(this.buffer);
    this.f64View = new Float64Array(this.buffer);
    this.i32View = new Int32Array(this.buffer);
  }

  public getCapacityBytes(): number {
    return this.capacityBytes;
  }

  public getAllocationMark(): number {
    return this.offsetBytes;
  }

  public freeFromMark(markBytes: number): void {
    const clampedMark = Math.max(0, Math.min(this.offsetBytes, markBytes));
    this.bytes.fill(0, clampedMark, this.offsetBytes);
    this.offsetBytes = clampedMark;
  }

  public resetArena(): void {
    this.bytes.fill(0);
    this.offsetBytes = 0;
  }

  /**
   * Allocates zero-initialized aligned memory (calloc semantics), returning byte offset.
   */
  public callocAligned(count: number, elementSizeBytes: number): number {
    const align = Math.max(C_DEFAULT_ALIGNMENT_BYTES, elementSizeBytes);
    const alignedOffset = Math.ceil(this.offsetBytes / align) * align;
    const totalBytes = Math.max(0, count) * Math.max(1, elementSizeBytes);
    if (alignedOffset + totalBytes > this.capacityBytes) {
      throw new RangeError(
        `CMemoryArena OOM: requested ${totalBytes}B at ${alignedOffset}B exceeds ${this.capacityBytes}B`
      );
    }
    this.bytes.fill(0, alignedOffset, alignedOffset + totalBytes);
    this.offsetBytes = alignedOffset + totalBytes;
    return alignedOffset;
  }

  public writeF64(byteOffset: number, index: number, value: number): void {
    const slot = (byteOffset >>> 3) + index;
    if (slot >= 0 && slot < this.f64View.length) {
      this.f64View[slot] = sanitizeIeee754Scalar(value, 0);
    }
  }

  public readF64(byteOffset: number, index: number): number {
    const slot = (byteOffset >>> 3) + index;
    if (slot >= 0 && slot < this.f64View.length) {
      return this.f64View[slot];
    }
    return 0;
  }

  public writeI32(byteOffset: number, index: number, value: number): void {
    const slot = (byteOffset >>> 2) + index;
    if (slot >= 0 && slot < this.i32View.length) {
      this.i32View[slot] = value | 0;
    }
  }

  public readI32(byteOffset: number, index: number): number {
    const slot = (byteOffset >>> 2) + index;
    if (slot >= 0 && slot < this.i32View.length) {
      return this.i32View[slot];
    }
    return 0;
  }

  public computeArenaChecksum(byteLength: number = this.offsetBytes): number {
    return fnv1aChecksum32(this.bytes, byteLength);
  }

  public computeWasmChecksum(byteLength: number = this.offsetBytes): number {
    const bound = Math.max(0, Math.min(this.bytes.length, byteLength));
    return sharedPolyglotMathWasm.fnv1a32(this.bytes, bound);
  }
}

/**
 * C11 <-> WebAssembly v1 Math Bridge mirroring `math_science_kernel.c`.
 * Executes FNV-1a checksums, transcendental math, and Froude biomechanics
 * directly inside shared WebAssembly linear memory.
 */
export class CWebAssemblyMathBridge {
  public static isWasmActive(): boolean {
    return sharedPolyglotMathWasm.isActive();
  }

  public static fnv1a32(bytes: Uint8Array, length: number = bytes.length): number {
    return sharedPolyglotMathWasm.fnv1a32(bytes, length);
  }

  public static sin(x: number): number {
    return sharedPolyglotMathWasm.sin(x);
  }

  public static cos(x: number): number {
    return sharedPolyglotMathWasm.cos(x);
  }

  public static exp(x: number): number {
    return sharedPolyglotMathWasm.exp(x);
  }

  public static ln(x: number): number {
    return sharedPolyglotMathWasm.ln(x);
  }

  public static froudeGaitStep(legLenM: number, speedMps: number, totalMassKg: number): FroudeGaitWasmResult {
    return sharedPolyglotMathWasm.froudeGaitStep(legLenM, speedMps, totalMassKg);
  }
}
