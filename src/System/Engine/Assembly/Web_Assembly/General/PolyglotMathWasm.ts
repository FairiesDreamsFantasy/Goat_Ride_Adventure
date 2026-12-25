/**
 * PolyglotMathWasm — Live WebAssembly v1 Linear-Memory Math & Biomechanics Kernel
 * Exact binary mirror of `src/System/Engine/Assembly/C/General/math_science_kernel.c`
 *
 * Exports (all executed natively inside WebAssembly with shared 64KB linear memory):
 * - memory (WebAssembly.Memory, 1 page = 65536 bytes)
 * - fnv1a_32(ptr: i32, len: i32) -> i32
 * - clamp_f64(x: f64, lo: f64, hi: f64) -> f64
 * - sin_f64(x: f64) -> f64
 * - cos_f64(x: f64) -> f64
 * - exp_f64(x: f64) -> f64
 * - ln_f64(x: f64) -> f64
 * - froude_gait_step(legLenM: f64, speedMps: f64, totalMassKg: f64, outPtr: i32) -> void
 */

import {
  WASM_OP,
  WASM_VALTYPE,
  buildCosF64Body,
  buildExpF64Body,
  buildLnF64Body,
  buildSinF64Body,
  buildWasmV1Module,
  encodeMemArg,
  encodeUleb128,
  f64Const,
  i32Const,
  instantiateWasmV1Exports
} from './WasmAssembler';

export interface PolyglotMathWasmExports {
  memory: WebAssembly.Memory;
  fnv1a_32: (ptr: number, len: number) => number;
  clamp_f64: (x: number, lo: number, hi: number) => number;
  sin_f64: (x: number) => number;
  cos_f64: (x: number) => number;
  exp_f64: (x: number) => number;
  ln_f64: (x: number) => number;
  froude_gait_step: (legLenM: number, speedMps: number, totalMassKg: number, outPtr: number) => void;
}

export interface FroudeGaitWasmResult {
  froudeNumber: number;
  strideFrequencyHz: number;
  dualThumpOffsetMs: number;
  hoofFundamentalHz: number;
  impactScale: number;
  executedInWasm: boolean;
}

// Memory layout inside page 0 (65,536 bytes):
// [0..255]: scratch f64 output slots (froude_gait_step writes 5 f64s = 40 bytes at offset 0)
// [256..65535]: byte staging area for FNV-1a linear-memory checksums
const FROUDE_OUT_OFFSET = 0;
const HASH_SCRATCH_OFFSET = 256;
const HASH_SCRATCH_CAPACITY = 65536 - HASH_SCRATCH_OFFSET;

// Function indices
const FN_CLAMP = 0;
const FN_FNV1A = 1;
const FN_SIN = 2;
const FN_COS = 3;
const FN_EXP = 4;
const FN_LN = 5;
const FN_FROUDE = 6;

const POLYGLOT_MATH_WASM_BINARY = buildWasmV1Module(
  [
    // 0: (f64, f64, f64) -> f64
    { params: [WASM_VALTYPE.F64, WASM_VALTYPE.F64, WASM_VALTYPE.F64], results: [WASM_VALTYPE.F64] },
    // 1: (i32, i32) -> i32
    { params: [WASM_VALTYPE.I32, WASM_VALTYPE.I32], results: [WASM_VALTYPE.I32] },
    // 2: (f64) -> f64
    { params: [WASM_VALTYPE.F64], results: [WASM_VALTYPE.F64] },
    // 3: (f64, f64, f64, i32) -> void
    {
      params: [WASM_VALTYPE.F64, WASM_VALTYPE.F64, WASM_VALTYPE.F64, WASM_VALTYPE.I32],
      results: []
    }
  ],
  [
    // 0: clamp_f64(x, lo, hi)
    {
      name: 'clamp_f64',
      typeIndex: 0,
      body: [
        WASM_OP.LOCAL_GET, 0,
        WASM_OP.LOCAL_GET, 1,
        WASM_OP.LOCAL_GET, 0,
        WASM_OP.LOCAL_GET, 0,
        WASM_OP.F64_EQ,
        WASM_OP.SELECT,
        WASM_OP.LOCAL_GET, 1,
        WASM_OP.F64_MAX,
        WASM_OP.LOCAL_GET, 2,
        WASM_OP.F64_MIN
      ]
    },
    // 1: fnv1a_32(ptr, len) -> i32
    {
      name: 'fnv1a_32',
      typeIndex: 1,
      locals: [{ count: 2, valType: WASM_VALTYPE.I32 }], // 2=hash, 3=i
      body: [
        ...i32Const(0x811c9dc5 | 0),
        WASM_OP.LOCAL_SET, 2,
        ...i32Const(0),
        WASM_OP.LOCAL_SET, 3,
        WASM_OP.BLOCK, WASM_VALTYPE.VOID,
          WASM_OP.LOOP, WASM_VALTYPE.VOID,
            WASM_OP.LOCAL_GET, 3,
            WASM_OP.LOCAL_GET, 1,
            WASM_OP.I32_GE_U,
            WASM_OP.BR_IF, 1,

            WASM_OP.LOCAL_GET, 2,
            WASM_OP.LOCAL_GET, 0,
            WASM_OP.LOCAL_GET, 3,
            WASM_OP.I32_ADD,
            WASM_OP.I32_LOAD8_U, ...encodeMemArg(0, 0),
            WASM_OP.I32_XOR,
            ...i32Const(0x01000193),
            WASM_OP.I32_MUL,
            WASM_OP.LOCAL_SET, 2,

            WASM_OP.LOCAL_GET, 3,
            ...i32Const(1),
            WASM_OP.I32_ADD,
            WASM_OP.LOCAL_SET, 3,
            WASM_OP.BR, 0,
          WASM_OP.END,
        WASM_OP.END,
        WASM_OP.LOCAL_GET, 2
      ]
    },
    // 2: sin_f64(x)
    {
      name: 'sin_f64',
      typeIndex: 2,
      locals: [{ count: 4, valType: WASM_VALTYPE.F64 }], // 1=r, 2=r2, 3=term, 4=sum
      body: buildSinF64Body(0, 1, 2, 3, 4)
    },
    // 3: cos_f64(x)
    {
      name: 'cos_f64',
      typeIndex: 2,
      body: buildCosF64Body(0, FN_SIN)
    },
    // 4: exp_f64(x)
    {
      name: 'exp_f64',
      typeIndex: 2,
      locals: [
        { count: 2, valType: WASM_VALTYPE.I32 }, // 1=k, 2=i
        { count: 4, valType: WASM_VALTYPE.F64 }  // 3=r, 4=term, 5=sum, 6=pow2
      ],
      body: buildExpF64Body(0, 1, 3, 4, 5, 6, 2)
    },
    // 5: ln_f64(x)
    {
      name: 'ln_f64',
      typeIndex: 2,
      locals: [
        { count: 1, valType: WASM_VALTYPE.I32 }, // 1=k
        { count: 4, valType: WASM_VALTYPE.F64 }  // 2=t, 3=t2, 4=term, 5=sum
      ],
      body: buildLnF64Body(0, 1, 2, 3, 4, 5)
    },
    // 6: froude_gait_step(legLenM=0, speedMps=1, totalMassKg=2, outPtr=3)
    {
      name: 'froude_gait_step',
      typeIndex: 3,
      locals: [{ count: 8, valType: WASM_VALTYPE.F64 }],
      // 4=L, 5=v, 6=m, 7=fr, 8=speedDrive, 9=strideHz, 10=dualMs, 11=tmp
      body: [
        // L = clamp(legLenM, 0.2, 2.5)
        WASM_OP.LOCAL_GET, 0, ...f64Const(0.2), ...f64Const(2.5),
        WASM_OP.CALL, ...encodeUleb128(FN_CLAMP), WASM_OP.LOCAL_SET, 4,
        // v = clamp(speedMps, 0.0, 45.0)
        WASM_OP.LOCAL_GET, 1, ...f64Const(0.0), ...f64Const(45.0),
        WASM_OP.CALL, ...encodeUleb128(FN_CLAMP), WASM_OP.LOCAL_SET, 5,
        // m = clamp(totalMassKg, 15.0, 2000.0)
        WASM_OP.LOCAL_GET, 2, ...f64Const(15.0), ...f64Const(2000.0),
        WASM_OP.CALL, ...encodeUleb128(FN_CLAMP), WASM_OP.LOCAL_SET, 6,

        // fr = (v * v) / (9.80665 * L)
        WASM_OP.LOCAL_GET, 5, WASM_OP.LOCAL_GET, 5, WASM_OP.F64_MUL,
        ...f64Const(9.80665), WASM_OP.LOCAL_GET, 4, WASM_OP.F64_MUL,
        WASM_OP.F64_DIV,
        WASM_OP.LOCAL_SET, 7,

        // speedDrive = 1.15 + 3.2 * (1.0 - exp(-0.14 * v))
        ...f64Const(1.15),
        ...f64Const(3.2),
        ...f64Const(1.0),
        ...f64Const(-0.14), WASM_OP.LOCAL_GET, 5, WASM_OP.F64_MUL,
        WASM_OP.CALL, ...encodeUleb128(FN_EXP),
        WASM_OP.F64_SUB,
        WASM_OP.F64_MUL,
        WASM_OP.F64_ADD,
        WASM_OP.LOCAL_SET, 8,

        // massFactor = exp(-0.22 * ln(m / 280.0))
        ...f64Const(-0.22),
        WASM_OP.LOCAL_GET, 6, ...f64Const(280.0), WASM_OP.F64_DIV,
        WASM_OP.CALL, ...encodeUleb128(FN_LN),
        WASM_OP.F64_MUL,
        WASM_OP.CALL, ...encodeUleb128(FN_EXP),
        WASM_OP.LOCAL_SET, 11,

        // strideHz = v < 0.05 ? 0.0 : clamp(speedDrive * massFactor, 0.45, 4.6)
        ...f64Const(0.0),
        WASM_OP.LOCAL_GET, 8, WASM_OP.LOCAL_GET, 11, WASM_OP.F64_MUL,
        ...f64Const(0.45), ...f64Const(4.6),
        WASM_OP.CALL, ...encodeUleb128(FN_CLAMP),
        WASM_OP.LOCAL_GET, 5, ...f64Const(0.05), WASM_OP.F64_LT,
        WASM_OP.SELECT,
        WASM_OP.LOCAL_SET, 9,

        // dualMs = strideHz > 0 ? clamp((1000 / strideHz) * (0.18 + 0.26 * exp(-0.16 * v)), 42, 420) : 0
        WASM_OP.LOCAL_GET, 9, ...f64Const(0.0), WASM_OP.F64_GT,
        WASM_OP.IF, WASM_VALTYPE.VOID,
          ...f64Const(1000.0), WASM_OP.LOCAL_GET, 9, WASM_OP.F64_DIV,
          ...f64Const(0.18),
          ...f64Const(0.26),
          ...f64Const(-0.16), WASM_OP.LOCAL_GET, 5, WASM_OP.F64_MUL,
          WASM_OP.CALL, ...encodeUleb128(FN_EXP),
          WASM_OP.F64_MUL,
          WASM_OP.F64_ADD,
          WASM_OP.F64_MUL,
          ...f64Const(42.0), ...f64Const(420.0),
          WASM_OP.CALL, ...encodeUleb128(FN_CLAMP),
          WASM_OP.LOCAL_SET, 10,
        WASM_OP.ELSE,
          ...f64Const(0.0),
          WASM_OP.LOCAL_SET, 10,
        WASM_OP.END,

        // out[0] = fr
        WASM_OP.LOCAL_GET, 3, WASM_OP.LOCAL_GET, 7, WASM_OP.F64_STORE, ...encodeMemArg(3, 0),
        // out[1] = strideHz
        WASM_OP.LOCAL_GET, 3, WASM_OP.LOCAL_GET, 9, WASM_OP.F64_STORE, ...encodeMemArg(3, 8),
        // out[2] = dualMs
        WASM_OP.LOCAL_GET, 3, WASM_OP.LOCAL_GET, 10, WASM_OP.F64_STORE, ...encodeMemArg(3, 16),

        // out[3] = clamp(105.0 * exp(0.28 * ln(280.0 / m)), 24.0, 180.0)
        WASM_OP.LOCAL_GET, 3,
        ...f64Const(105.0),
        ...f64Const(0.28),
        ...f64Const(280.0), WASM_OP.LOCAL_GET, 6, WASM_OP.F64_DIV,
        WASM_OP.CALL, ...encodeUleb128(FN_LN),
        WASM_OP.F64_MUL,
        WASM_OP.CALL, ...encodeUleb128(FN_EXP),
        WASM_OP.F64_MUL,
        ...f64Const(24.0), ...f64Const(180.0),
        WASM_OP.CALL, ...encodeUleb128(FN_CLAMP),
        WASM_OP.F64_STORE, ...encodeMemArg(3, 24),

        // out[4] = clamp(0.45 + 0.55 * (1.0 - exp(-0.15 * v)), 0.45, 1.15)
        WASM_OP.LOCAL_GET, 3,
        ...f64Const(0.45),
        ...f64Const(0.55),
        ...f64Const(1.0),
        ...f64Const(-0.15), WASM_OP.LOCAL_GET, 5, WASM_OP.F64_MUL,
        WASM_OP.CALL, ...encodeUleb128(FN_EXP),
        WASM_OP.F64_SUB,
        WASM_OP.F64_MUL,
        WASM_OP.F64_ADD,
        ...f64Const(0.45), ...f64Const(1.15),
        WASM_OP.CALL, ...encodeUleb128(FN_CLAMP),
        WASM_OP.F64_STORE, ...encodeMemArg(3, 32)
      ]
    }
  ],
  {
    memory: { initialPages: 1, maxPages: 4, exportName: 'memory' }
  }
);

export class PolyglotMathWasmKernel {
  private readonly exports: PolyglotMathWasmExports | null;
  private readonly u8View: Uint8Array | null;
  private readonly f64View: Float64Array | null;

  constructor() {
    this.exports = instantiateWasmV1Exports<PolyglotMathWasmExports>(POLYGLOT_MATH_WASM_BINARY);
    if (this.exports && this.exports.memory) {
      this.u8View = new Uint8Array(this.exports.memory.buffer);
      this.f64View = new Float64Array(this.exports.memory.buffer);
    } else {
      this.u8View = null;
      this.f64View = null;
    }
  }

  public isActive(): boolean {
    return this.exports !== null;
  }

  public getBinaryByteLength(): number {
    return POLYGLOT_MATH_WASM_BINARY.byteLength;
  }

  public clamp(x: number, lo: number, hi: number): number {
    if (this.exports) {
      return this.exports.clamp_f64(x, lo, hi);
    }
    if (!Number.isFinite(x)) return lo;
    return Math.min(hi, Math.max(lo, x));
  }

  public sin(x: number): number {
    if (this.exports) return this.exports.sin_f64(x);
    return Number.isFinite(x) ? Math.sin(x) : 0;
  }

  public cos(x: number): number {
    if (this.exports) return this.exports.cos_f64(x);
    return Number.isFinite(x) ? Math.cos(x) : 1;
  }

  public exp(x: number): number {
    if (this.exports) return this.exports.exp_f64(x);
    return Number.isFinite(x) ? Math.exp(Math.max(-80, Math.min(80, x))) : 1;
  }

  public ln(x: number): number {
    if (this.exports) return this.exports.ln_f64(x);
    return Number.isFinite(x) && x > 0 ? Math.log(x) : 0;
  }

  public fnv1a32(bytes: Uint8Array, length: number = bytes.length): number {
    const bound = Math.max(0, Math.min(bytes.length, length));
    if (this.exports && this.u8View && bound <= HASH_SCRATCH_CAPACITY) {
      this.u8View.set(bound === bytes.length ? bytes : bytes.subarray(0, bound), HASH_SCRATCH_OFFSET);
      return this.exports.fnv1a_32(HASH_SCRATCH_OFFSET, bound) >>> 0;
    }
    let hash = 0x811c9dc5;
    for (let i = 0; i < bound; i++) {
      hash ^= bytes[i];
      hash = Math.imul(hash, 0x01000193);
    }
    return hash >>> 0;
  }

  public froudeGaitStep(legLenM: number, speedMps: number, totalMassKg: number): FroudeGaitWasmResult {
    if (this.exports && this.f64View) {
      this.exports.froude_gait_step(legLenM, speedMps, totalMassKg, FROUDE_OUT_OFFSET);
      return {
        froudeNumber: this.f64View[0],
        strideFrequencyHz: this.f64View[1],
        dualThumpOffsetMs: this.f64View[2],
        hoofFundamentalHz: this.f64View[3],
        impactScale: this.f64View[4],
        executedInWasm: true
      };
    }

    const L = Math.max(0.2, Math.min(2.5, Number.isFinite(legLenM) ? legLenM : 0.72));
    const v = Math.max(0, Math.min(45, Number.isFinite(speedMps) ? speedMps : 0));
    const m = Math.max(15, Math.min(2000, Number.isFinite(totalMassKg) ? totalMassKg : 120));
    const fr = (v * v) / (9.80665 * L);
    const speedDrive = 1.15 + 3.2 * (1 - Math.exp(-0.14 * v));
    const strideHz = v < 0.05 ? 0 : Math.max(0.45, Math.min(4.6, speedDrive * Math.pow(m / 280, -0.22)));
    const dualMs = strideHz > 0 ? Math.max(42, Math.min(420, (1000 / strideHz) * (0.18 + 0.26 * Math.exp(-0.16 * v)))) : 0;
    const pitchHz = Math.max(24, Math.min(180, 105 * Math.pow(280 / m, 0.28)));
    const impactScale = Math.max(0.45, Math.min(1.15, 0.45 + 0.55 * (1 - Math.exp(-0.15 * v))));
    return {
      froudeNumber: fr,
      strideFrequencyHz: strideHz,
      dualThumpOffsetMs: dualMs,
      hoofFundamentalHz: pitchHz,
      impactScale,
      executedInWasm: false
    };
  }
}

export const sharedPolyglotMathWasm = new PolyglotMathWasmKernel();
