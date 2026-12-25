/**
 * System Engine — Assembly / Web_Assembly General Module
 * Provides a verified binary WebAssembly v1 (.wasm) stabilization kernel exporting
 * `clamp_f64`, `clamp_lane_index`, and `advance_gait_phase`, with seamless IEEE-754
 * fallback if the host CSP or runtime disallows WebAssembly instantiation.
 */

export interface WasmStabilizerExports {
  clamp_f64: (x: number, min: number, max: number) => number;
  clamp_lane_index: (lane: number) => number;
  advance_gait_phase: (phase: number, speed: number, cadenceInv: number) => number;
}

/**
 * Hand-assembled valid WebAssembly v1 binary module exporting:
 * - clamp_f64(f64, f64, f64) -> f64 (NaN-safe closed interval clamp)
 * - clamp_lane_index(i32) -> i32 (clamps lane index into [-4, 3])
 * - advance_gait_phase(f64, f64, f64) -> f64 (periodic oscillator phase modulo 1.0)
 */
export const STABILIZER_WASM_BINARY = new Uint8Array([
  // Magic + Version 1
  0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,

  // Section 1: Type Section (13 bytes payload)
  0x01, 0x0d,
  0x02,
  // type 0: (f64, f64, f64) -> f64
  0x60, 0x03, 0x7c, 0x7c, 0x7c, 0x01, 0x7c,
  // type 1: (i32) -> i32
  0x60, 0x01, 0x7f, 0x01, 0x7f,

  // Section 3: Function Section (4 bytes payload)
  0x03, 0x04,
  0x03, 0x00, 0x01, 0x00,

  // Section 7: Export Section (53 bytes payload = 0x35)
  0x07, 0x35,
  0x03,
  // "clamp_f64" -> func 0
  0x09, 0x63, 0x6c, 0x61, 0x6d, 0x70, 0x5f, 0x66, 0x36, 0x34, 0x00, 0x00,
  // "clamp_lane_index" -> func 1
  0x10, 0x63, 0x6c, 0x61, 0x6d, 0x70, 0x5f, 0x6c, 0x61, 0x6e, 0x65, 0x5f, 0x69, 0x6e, 0x64, 0x65, 0x78, 0x00, 0x01,
  // "advance_gait_phase" -> func 2
  0x12, 0x61, 0x64, 0x76, 0x61, 0x6e, 0x63, 0x65, 0x5f, 0x67, 0x61, 0x69, 0x74, 0x5f, 0x70, 0x68, 0x61, 0x73, 0x65, 0x00, 0x02,

  // Section 10: Code Section (1 + (1+18) + (1+24) + (1+33) = 79 bytes payload = 0x4f)
  0x0a, 0x4f,
  0x03,

  // Body 0: clamp_f64(x, min, max) (18 bytes = 0x12)
  0x12,
  0x00,
  0x20, 0x00,             // local.get 0 (x)
  0x20, 0x01,             // local.get 1 (min)
  0x20, 0x00,             // local.get 0 (x)
  0x20, 0x00,             // local.get 0 (x)
  0x61,                   // f64.eq (x == x)
  0x1b,                   // select (cleanX)
  0x20, 0x01,             // local.get 1 (min)
  0xa5,                   // f64.max
  0x20, 0x02,             // local.get 2 (max)
  0xa4,                   // f64.min
  0x0b,                   // end

  // Body 1: clamp_lane_index(lane) (24 bytes = 0x18)
  0x18,
  0x00,
  0x41, 0x7c,             // i32.const -4
  0x20, 0x00,             // local.get 0
  0x20, 0x00,             // local.get 0
  0x41, 0x7c,             // i32.const -4
  0x48,                   // i32.lt_s
  0x1b,                   // select
  0x21, 0x00,             // local.set 0
  0x41, 0x03,             // i32.const 3
  0x20, 0x00,             // local.get 0
  0x20, 0x00,             // local.get 0
  0x41, 0x03,             // i32.const 3
  0x4a,                   // i32.gt_s
  0x1b,                   // select
  0x0b,                   // end

  // Body 2: advance_gait_phase(phase, speed, cadenceInv) (33 bytes = 0x21)
  0x21,
  0x00,
  0x20, 0x00,             // local.get 0 (phase)
  0x20, 0x01,             // local.get 1 (speed)
  0x20, 0x02,             // local.get 2 (cadenceInv)
  0xa2,                   // f64.mul
  0xa0,                   // f64.add
  0x22, 0x00,             // local.tee 0 (raw)
  0x44, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, // f64.const 0.0
  0x20, 0x00,             // local.get 0
  0x20, 0x00,             // local.get 0
  0x61,                   // f64.eq
  0x1b,                   // select (cleanRaw)
  0x22, 0x00,             // local.tee 0
  0x20, 0x00,             // local.get 0
  0x9c,                   // f64.floor
  0xa1,                   // f64.sub
  0x0b                    // end
]);

export class WebAssemblyStabilizerKernel {
  private readonly exports: WasmStabilizerExports | null = null;
  private readonly nativeActive: boolean = false;

  constructor() {
    if (typeof WebAssembly !== 'undefined' && typeof WebAssembly.Module === 'function') {
      try {
        if (WebAssembly.validate(STABILIZER_WASM_BINARY)) {
          const mod = new WebAssembly.Module(STABILIZER_WASM_BINARY);
          const instance = new WebAssembly.Instance(mod);
          const raw = instance.exports as Partial<WasmStabilizerExports>;
          if (
            typeof raw.clamp_f64 === 'function' &&
            typeof raw.clamp_lane_index === 'function' &&
            typeof raw.advance_gait_phase === 'function'
          ) {
            this.exports = raw as WasmStabilizerExports;
            this.nativeActive = true;
          }
        }
      } catch {
        this.exports = null;
        this.nativeActive = false;
      }
    }
  }

  public isNativeWasmActive(): boolean {
    return this.nativeActive;
  }

  public clampScalarF64(value: number, min: number, max: number): number {
    const safeMin = Number.isFinite(min) ? min : 0;
    const safeMax = Number.isFinite(max) && max >= safeMin ? max : safeMin;
    if (this.exports && Number.isFinite(value)) {
      return this.exports.clamp_f64(value, safeMin, safeMax);
    }
    if (this.exports && Number.isNaN(value)) {
      return this.exports.clamp_f64(value, safeMin, safeMax);
    }
    const base = Number.isFinite(value) ? value : safeMin;
    return Math.max(safeMin, Math.min(safeMax, base));
  }

  public clampLaneIndex(lane: number): number {
    const intLane = Number.isFinite(lane) ? Math.trunc(lane) : 0;
    if (this.exports) {
      return this.exports.clamp_lane_index(intLane);
    }
    return Math.max(-4, Math.min(3, intLane));
  }

  public advanceGaitPhase(phase: number, speed: number, cadenceIntervalMs: number = 300): number {
    const safePhase = Number.isFinite(phase) ? phase : 0;
    const safeSpeed = Number.isFinite(speed) ? Math.max(0, speed) : 0;
    const safeCadenceInv = 1 / Math.max(60, Number.isFinite(cadenceIntervalMs) ? cadenceIntervalMs : 300);

    if (this.exports) {
      return this.exports.advance_gait_phase(safePhase, safeSpeed, safeCadenceInv * 16.6667);
    }
    const raw = safePhase + safeSpeed * safeCadenceInv * 16.6667;
    return Number.isFinite(raw) ? raw - Math.floor(raw) : 0;
  }

  public advanceBiometricGaitPhase(phase: number, strideFrequencyHz: number, dtSec: number): number {
    const safePhase = Number.isFinite(phase) ? phase - Math.floor(phase) : 0;
    const safeFreq = Number.isFinite(strideFrequencyHz) ? Math.max(0, strideFrequencyHz) : 0;
    const safeDt = Number.isFinite(dtSec) ? Math.max(0, Math.min(0.1, dtSec)) : 0;
    if (safeFreq <= 0 || safeDt <= 0) {
      return safePhase;
    }

    if (this.exports) {
      return this.exports.advance_gait_phase(safePhase, safeFreq, safeDt);
    }
    const raw = safePhase + safeFreq * safeDt;
    return Number.isFinite(raw) ? raw - Math.floor(raw) : 0;
  }
}

export * from './WasmAssembler';
export * from './PolyglotMathWasm';
export * from './PolyglotGraphicsWasm';
export * from './PolyglotSoundWasm';
