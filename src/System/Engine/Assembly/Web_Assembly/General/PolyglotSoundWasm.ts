/**
 * PolyglotSoundWasm — Live WebAssembly v1 Linear-Memory Acoustics & PCM DSP Kernel
 * Exact binary mirror of the audio DSP kernels in `math_science_kernel.c`,
 * `graphics_audio_kernel.cpp`, and `MathScienceKernel.cs`.
 *
 * Shared 2-page WebAssembly.Memory (131,072 bytes):
 * - [0..63]: scalar output buffer (binaural gains, limiter [peak, rms], biquad state [z1, z2])
 * - [256..131071]: Float32 PCM buffer (~32,704 samples @ 48kHz)
 */

import {
  WASM_OP,
  WASM_VALTYPE,
  buildCosF64Body,
  buildExpF64Body,
  buildSinF64Body,
  buildWasmV1Module,
  encodeMemArg,
  encodeUleb128,
  f32Const,
  f64Const,
  i32Const,
  instantiateWasmV1Exports
} from './WasmAssembler';

export interface PolyglotSoundWasmExports {
  memory: WebAssembly.Memory;
  sin_f64: (x: number) => number;
  cos_f64: (x: number) => number;
  exp_f64: (x: number) => number;
  sabine_rt60_f64: (volumeM3: number, surfaceAreaM2: number, absorptionAlpha: number) => number;
  binaural_gains_f64: (pan: number, outPtr: number) => void;
  doppler_freq_f64: (baseFreq: number, sourceVelToward: number, soundSpeed: number) => number;
  biquad_process_f32: (
    ptr: number,
    count: number,
    b0: number,
    b1: number,
    b2: number,
    a1: number,
    a2: number,
    statePtr: number
  ) => void;
  pcm_limiter_f32: (ptr: number, count: number, drive: number, statsPtr: number) => void;
  synth_hoof_clop_f32: (
    outPtr: number,
    count: number,
    sampleRate: number,
    startFreqHz: number,
    decaySec: number,
    hardness: number,
    seed: number
  ) => void;
}

export interface WasmLimiterStats {
  peak: number;
  rms: number;
  executedInWasm: boolean;
}

const BINAURAL_OUT_OFFSET = 0;    // 2 f64s = 16 bytes
const BIQUAD_STATE_OFFSET = 16;   // 2 f64s = 16 bytes
const LIMITER_STATS_OFFSET = 32;  // 2 f32s = 8 bytes
const PCM_BUFFER_OFFSET = 256;    // Float32 samples
const MAX_PCM_SAMPLES = 32000;

const FN_SIN = 0;
const FN_COS = 1;
const FN_EXP = 2;

const POLYGLOT_SOUND_WASM_BINARY = buildWasmV1Module(
  [
    // 0: (f64) -> f64
    { params: [WASM_VALTYPE.F64], results: [WASM_VALTYPE.F64] },
    // 1: (f64, f64, f64) -> f64
    { params: [WASM_VALTYPE.F64, WASM_VALTYPE.F64, WASM_VALTYPE.F64], results: [WASM_VALTYPE.F64] },
    // 2: (f64, i32) -> void
    { params: [WASM_VALTYPE.F64, WASM_VALTYPE.I32], results: [] },
    // 3: biquad_process_f32(ptr, count, b0, b1, b2, a1, a2, statePtr) -> void
    {
      params: [
        WASM_VALTYPE.I32, WASM_VALTYPE.I32,
        WASM_VALTYPE.F64, WASM_VALTYPE.F64, WASM_VALTYPE.F64,
        WASM_VALTYPE.F64, WASM_VALTYPE.F64,
        WASM_VALTYPE.I32
      ],
      results: []
    },
    // 4: pcm_limiter_f32(ptr, count, drive, statsPtr) -> void
    {
      params: [WASM_VALTYPE.I32, WASM_VALTYPE.I32, WASM_VALTYPE.F32, WASM_VALTYPE.I32],
      results: []
    },
    // 5: synth_hoof_clop_f32(outPtr, count, sampleRate, startFreqHz, decaySec, hardness, seed) -> void
    {
      params: [
        WASM_VALTYPE.I32, WASM_VALTYPE.I32,
        WASM_VALTYPE.F64, WASM_VALTYPE.F64, WASM_VALTYPE.F64, WASM_VALTYPE.F64,
        WASM_VALTYPE.I32
      ],
      results: []
    }
  ],
  [
    // 0: sin_f64
    {
      name: 'sin_f64',
      typeIndex: 0,
      locals: [{ count: 4, valType: WASM_VALTYPE.F64 }],
      body: buildSinF64Body(0, 1, 2, 3, 4)
    },
    // 1: cos_f64
    {
      name: 'cos_f64',
      typeIndex: 0,
      body: buildCosF64Body(0, FN_SIN)
    },
    // 2: exp_f64
    {
      name: 'exp_f64',
      typeIndex: 0,
      locals: [
        { count: 2, valType: WASM_VALTYPE.I32 },
        { count: 4, valType: WASM_VALTYPE.F64 }
      ],
      body: buildExpF64Body(0, 1, 3, 4, 5, 6, 2)
    },
    // 3: sabine_rt60_f64(volumeM3=0, surfaceAreaM2=1, absorptionAlpha=2)
    {
      name: 'sabine_rt60_f64',
      typeIndex: 1,
      body: [
        // 0.161 * clamp(v, 1, 1e8) / (clamp(s, 1, 1e7) * clamp(a, 0.01, 1.0))
        ...f64Const(0.161),
        WASM_OP.LOCAL_GET, 0, ...f64Const(1.0), WASM_OP.F64_MAX, ...f64Const(1e8), WASM_OP.F64_MIN,
        WASM_OP.F64_MUL,
        WASM_OP.LOCAL_GET, 1, ...f64Const(1.0), WASM_OP.F64_MAX, ...f64Const(1e7), WASM_OP.F64_MIN,
        WASM_OP.LOCAL_GET, 2, ...f64Const(0.01), WASM_OP.F64_MAX, ...f64Const(1.0), WASM_OP.F64_MIN,
        WASM_OP.F64_MUL,
        WASM_OP.F64_DIV
      ]
    },
    // 4: binaural_gains_f64(pan=0, outPtr=1)
    {
      name: 'binaural_gains_f64',
      typeIndex: 2,
      locals: [{ count: 1, valType: WASM_VALTYPE.F64 }], // 2=theta
      body: [
        // p = clamp(pan, -1, 1), theta = (p + 1) * 0.25 * PI
        WASM_OP.LOCAL_GET, 0,
        ...f64Const(-1.0),
        WASM_OP.LOCAL_GET, 0, WASM_OP.LOCAL_GET, 0, WASM_OP.F64_EQ, WASM_OP.SELECT,
        ...f64Const(-1.0), WASM_OP.F64_MAX,
        ...f64Const(1.0), WASM_OP.F64_MIN,
        ...f64Const(1.0), WASM_OP.F64_ADD,
        ...f64Const(0.25 * 3.14159265358979323846), WASM_OP.F64_MUL,
        WASM_OP.LOCAL_SET, 2,

        // out[0] = cos(theta)
        WASM_OP.LOCAL_GET, 1,
        WASM_OP.LOCAL_GET, 2, WASM_OP.CALL, ...encodeUleb128(FN_COS),
        WASM_OP.F64_STORE, ...encodeMemArg(3, 0),
        // out[1] = sin(theta)
        WASM_OP.LOCAL_GET, 1,
        WASM_OP.LOCAL_GET, 2, WASM_OP.CALL, ...encodeUleb128(FN_SIN),
        WASM_OP.F64_STORE, ...encodeMemArg(3, 8)
      ]
    },
    // 5: doppler_freq_f64(baseFreq=0, sourceVelToward=1, soundSpeed=2)
    {
      name: 'doppler_freq_f64',
      typeIndex: 1,
      locals: [{ count: 1, valType: WASM_VALTYPE.F64 }], // 3=c
      body: [
        // c = clamp(soundSpeed, 50, 2000)
        WASM_OP.LOCAL_GET, 2, ...f64Const(50.0), WASM_OP.F64_MAX, ...f64Const(2000.0), WASM_OP.F64_MIN,
        WASM_OP.LOCAL_TEE, 3,
        // base * (c / clamp(c - v, 20, 4000))
        WASM_OP.LOCAL_GET, 3, WASM_OP.LOCAL_GET, 1, WASM_OP.F64_SUB,
        ...f64Const(20.0), WASM_OP.F64_MAX, ...f64Const(4000.0), WASM_OP.F64_MIN,
        WASM_OP.F64_DIV,
        WASM_OP.LOCAL_GET, 0, ...f64Const(20.0), WASM_OP.F64_MAX, ...f64Const(20000.0), WASM_OP.F64_MIN,
        WASM_OP.F64_MUL
      ]
    },
    // 6: biquad_process_f32(ptr=0, count=1, b0=2, b1=3, b2=4, a1=5, a2=6, statePtr=7)
    {
      name: 'biquad_process_f32',
      typeIndex: 3,
      locals: [
        { count: 2, valType: WASM_VALTYPE.I32 }, // 8=i, 9=addr
        { count: 4, valType: WASM_VALTYPE.F64 }  // 10=z1, 11=z2, 12=x, 13=y
      ],
      body: [
        WASM_OP.LOCAL_GET, 7, WASM_OP.F64_LOAD, ...encodeMemArg(3, 0), WASM_OP.LOCAL_SET, 10,
        WASM_OP.LOCAL_GET, 7, WASM_OP.F64_LOAD, ...encodeMemArg(3, 8), WASM_OP.LOCAL_SET, 11,
        ...i32Const(0), WASM_OP.LOCAL_SET, 8,

        WASM_OP.BLOCK, WASM_VALTYPE.VOID,
          WASM_OP.LOOP, WASM_VALTYPE.VOID,
            WASM_OP.LOCAL_GET, 8, WASM_OP.LOCAL_GET, 1, WASM_OP.I32_GE_S, WASM_OP.BR_IF, 1,

            WASM_OP.LOCAL_GET, 0, WASM_OP.LOCAL_GET, 8, ...i32Const(2), WASM_OP.I32_SHL, WASM_OP.I32_ADD,
            WASM_OP.LOCAL_TEE, 9,
            WASM_OP.F32_LOAD, ...encodeMemArg(2, 0),
            WASM_OP.F64_PROMOTE_F32,
            WASM_OP.LOCAL_SET, 12,

            // y = b0 * x + z1
            WASM_OP.LOCAL_GET, 2, WASM_OP.LOCAL_GET, 12, WASM_OP.F64_MUL,
            WASM_OP.LOCAL_GET, 10, WASM_OP.F64_ADD,
            WASM_OP.LOCAL_SET, 13,

            // z1 = b1 * x - a1 * y + z2
            WASM_OP.LOCAL_GET, 3, WASM_OP.LOCAL_GET, 12, WASM_OP.F64_MUL,
            WASM_OP.LOCAL_GET, 5, WASM_OP.LOCAL_GET, 13, WASM_OP.F64_MUL,
            WASM_OP.F64_SUB,
            WASM_OP.LOCAL_GET, 11, WASM_OP.F64_ADD,
            WASM_OP.LOCAL_SET, 10,

            // z2 = b2 * x - a2 * y
            WASM_OP.LOCAL_GET, 4, WASM_OP.LOCAL_GET, 12, WASM_OP.F64_MUL,
            WASM_OP.LOCAL_GET, 6, WASM_OP.LOCAL_GET, 13, WASM_OP.F64_MUL,
            WASM_OP.F64_SUB,
            WASM_OP.LOCAL_SET, 11,

            // samples[i] = f32(clamp(y, -1.5, 1.5))
            WASM_OP.LOCAL_GET, 9,
            WASM_OP.LOCAL_GET, 13, ...f64Const(-1.5), WASM_OP.F64_MAX, ...f64Const(1.5), WASM_OP.F64_MIN,
            WASM_OP.F32_DEMOTE_F64,
            WASM_OP.F32_STORE, ...encodeMemArg(2, 0),

            WASM_OP.LOCAL_GET, 8, ...i32Const(1), WASM_OP.I32_ADD, WASM_OP.LOCAL_SET, 8,
            WASM_OP.BR, 0,
          WASM_OP.END,
        WASM_OP.END,

        WASM_OP.LOCAL_GET, 7, WASM_OP.LOCAL_GET, 10, WASM_OP.F64_STORE, ...encodeMemArg(3, 0),
        WASM_OP.LOCAL_GET, 7, WASM_OP.LOCAL_GET, 11, WASM_OP.F64_STORE, ...encodeMemArg(3, 8)
      ]
    },
    // 7: pcm_limiter_f32(ptr=0, count=1, drive=2, statsPtr=3)
    {
      name: 'pcm_limiter_f32',
      typeIndex: 4,
      locals: [
        { count: 2, valType: WASM_VALTYPE.I32 }, // 4=i, 5=addr
        { count: 3, valType: WASM_VALTYPE.F32 }, // 6=peak, 7=s, 8=y
        { count: 1, valType: WASM_VALTYPE.F64 }  // 9=sumSq
      ],
      body: [
        // d = clamp(drive, 0.1, 4.0) (NaN -> 1.0)
        WASM_OP.LOCAL_GET, 2,
        ...f32Const(1.0),
        WASM_OP.LOCAL_GET, 2, WASM_OP.LOCAL_GET, 2, WASM_OP.F32_EQ,
        WASM_OP.SELECT,
        ...f32Const(0.1), WASM_OP.F32_MAX,
        ...f32Const(4.0), WASM_OP.F32_MIN,
        WASM_OP.LOCAL_SET, 2,

        ...f32Const(0.0), WASM_OP.LOCAL_SET, 6,
        ...f64Const(0.0), WASM_OP.LOCAL_SET, 9,
        ...i32Const(0), WASM_OP.LOCAL_SET, 4,

        WASM_OP.BLOCK, WASM_VALTYPE.VOID,
          WASM_OP.LOOP, WASM_VALTYPE.VOID,
            WASM_OP.LOCAL_GET, 4, WASM_OP.LOCAL_GET, 1, WASM_OP.I32_GE_S, WASM_OP.BR_IF, 1,

            WASM_OP.LOCAL_GET, 0, WASM_OP.LOCAL_GET, 4, ...i32Const(2), WASM_OP.I32_SHL, WASM_OP.I32_ADD,
            WASM_OP.LOCAL_TEE, 5,
            WASM_OP.F32_LOAD, ...encodeMemArg(2, 0),
            WASM_OP.LOCAL_TEE, 7,

            // clean NaN to 0
            ...f32Const(0.0),
            WASM_OP.LOCAL_GET, 7, WASM_OP.LOCAL_GET, 7, WASM_OP.F32_EQ,
            WASM_OP.SELECT,
            WASM_OP.LOCAL_GET, 2, WASM_OP.F32_MUL,
            WASM_OP.LOCAL_TEE, 7,

            // y = s / (1 + |s|)
            ...f32Const(1.0), WASM_OP.LOCAL_GET, 7, WASM_OP.F32_ABS, WASM_OP.F32_ADD,
            WASM_OP.F32_DIV,
            WASM_OP.LOCAL_SET, 8,

            WASM_OP.LOCAL_GET, 5, WASM_OP.LOCAL_GET, 8, WASM_OP.F32_STORE, ...encodeMemArg(2, 0),

            // peak = max(peak, |y|)
            WASM_OP.LOCAL_GET, 6, WASM_OP.LOCAL_GET, 8, WASM_OP.F32_ABS, WASM_OP.F32_MAX,
            WASM_OP.LOCAL_SET, 6,

            // sumSq += y * y
            WASM_OP.LOCAL_GET, 9,
            WASM_OP.LOCAL_GET, 8, WASM_OP.F64_PROMOTE_F32,
            WASM_OP.LOCAL_GET, 8, WASM_OP.F64_PROMOTE_F32,
            WASM_OP.F64_MUL,
            WASM_OP.F64_ADD,
            WASM_OP.LOCAL_SET, 9,

            WASM_OP.LOCAL_GET, 4, ...i32Const(1), WASM_OP.I32_ADD, WASM_OP.LOCAL_SET, 4,
            WASM_OP.BR, 0,
          WASM_OP.END,
        WASM_OP.END,

        // stats[0] = peak
        WASM_OP.LOCAL_GET, 3, WASM_OP.LOCAL_GET, 6, WASM_OP.F32_STORE, ...encodeMemArg(2, 0),
        // stats[1] = count > 0 ? sqrt(sumSq / count) : 0
        WASM_OP.LOCAL_GET, 1, ...i32Const(0), WASM_OP.I32_GT_S,
        WASM_OP.IF, WASM_VALTYPE.VOID,
          WASM_OP.LOCAL_GET, 3,
          WASM_OP.LOCAL_GET, 9, WASM_OP.LOCAL_GET, 1, WASM_OP.F64_CONVERT_I32_S, WASM_OP.F64_DIV,
          WASM_OP.F64_SQRT, WASM_OP.F32_DEMOTE_F64,
          WASM_OP.F32_STORE, ...encodeMemArg(2, 4),
        WASM_OP.ELSE,
          WASM_OP.LOCAL_GET, 3, ...f32Const(0.0), WASM_OP.F32_STORE, ...encodeMemArg(2, 4),
        WASM_OP.END
      ]
    },
    // 8: synth_hoof_clop_f32(outPtr=0, count=1, sr=2, f0=3, tau=4, hard=5, seed=6)
    {
      name: 'synth_hoof_clop_f32',
      typeIndex: 5,
      locals: [
        { count: 2, valType: WASM_VALTYPE.I32 }, // 7=i, 8=rng
        { count: 6, valType: WASM_VALTYPE.F64 }  // 9=phase, 10=t, 11=env, 12=instFreq, 13=thump, 14=mixed
      ],
      body: [
        // Clamp parameters
        WASM_OP.LOCAL_GET, 2, ...f64Const(8000.0), WASM_OP.F64_MAX, ...f64Const(192000.0), WASM_OP.F64_MIN, WASM_OP.LOCAL_SET, 2,
        WASM_OP.LOCAL_GET, 3, ...f64Const(24.0), WASM_OP.F64_MAX, ...f64Const(260.0), WASM_OP.F64_MIN, WASM_OP.LOCAL_SET, 3,
        WASM_OP.LOCAL_GET, 4, ...f64Const(0.02), WASM_OP.F64_MAX, ...f64Const(0.25), WASM_OP.F64_MIN, WASM_OP.LOCAL_SET, 4,
        WASM_OP.LOCAL_GET, 5, ...f64Const(0.0), WASM_OP.F64_MAX, ...f64Const(1.0), WASM_OP.F64_MIN, WASM_OP.LOCAL_SET, 5,

        // rng = seed == 0 ? 0x12345678 : seed
        ...i32Const(0x12345678),
        WASM_OP.LOCAL_GET, 6,
        WASM_OP.LOCAL_GET, 6, WASM_OP.I32_EQZ,
        WASM_OP.SELECT,
        WASM_OP.LOCAL_SET, 8,

        ...f64Const(0.0), WASM_OP.LOCAL_SET, 9,
        ...i32Const(0), WASM_OP.LOCAL_SET, 7,

        WASM_OP.BLOCK, WASM_VALTYPE.VOID,
          WASM_OP.LOOP, WASM_VALTYPE.VOID,
            WASM_OP.LOCAL_GET, 7, WASM_OP.LOCAL_GET, 1, WASM_OP.I32_GE_S, WASM_OP.BR_IF, 1,

            // t = i / sr
            WASM_OP.LOCAL_GET, 7, WASM_OP.F64_CONVERT_I32_S,
            WASM_OP.LOCAL_GET, 2, WASM_OP.F64_DIV,
            WASM_OP.LOCAL_SET, 10,

            // env = exp(-t / (tau * 0.34))
            WASM_OP.LOCAL_GET, 10, WASM_OP.F64_NEG,
            WASM_OP.LOCAL_GET, 4, ...f64Const(0.34), WASM_OP.F64_MUL,
            WASM_OP.F64_DIV,
            WASM_OP.CALL, ...encodeUleb128(FN_EXP),
            WASM_OP.LOCAL_SET, 11,

            // instFreq = f0 * (0.22 + 0.78 * exp(-t / (tau * 0.22)))
            WASM_OP.LOCAL_GET, 3,
            ...f64Const(0.22),
            ...f64Const(0.78),
            WASM_OP.LOCAL_GET, 10, WASM_OP.F64_NEG,
            WASM_OP.LOCAL_GET, 4, ...f64Const(0.22), WASM_OP.F64_MUL,
            WASM_OP.F64_DIV,
            WASM_OP.CALL, ...encodeUleb128(FN_EXP),
            WASM_OP.F64_MUL,
            WASM_OP.F64_ADD,
            WASM_OP.F64_MUL,
            WASM_OP.LOCAL_SET, 12,

            // phase += (2*PI * instFreq) / sr
            WASM_OP.LOCAL_GET, 9,
            ...f64Const(6.28318530717958647692), WASM_OP.LOCAL_GET, 12, WASM_OP.F64_MUL,
            WASM_OP.LOCAL_GET, 2, WASM_OP.F64_DIV,
            WASM_OP.F64_ADD,
            WASM_OP.LOCAL_TEE, 9,

            // thump = sin(phase) * env * (0.55 + 0.35 * hard)
            WASM_OP.CALL, ...encodeUleb128(FN_SIN),
            WASM_OP.LOCAL_GET, 11, WASM_OP.F64_MUL,
            ...f64Const(0.55), ...f64Const(0.35), WASM_OP.LOCAL_GET, 5, WASM_OP.F64_MUL, WASM_OP.F64_ADD,
            WASM_OP.F64_MUL,
            WASM_OP.LOCAL_SET, 13,

            // LCG: rng = rng * 1664525 + 1013904223
            WASM_OP.LOCAL_GET, 8, ...i32Const(1664525), WASM_OP.I32_MUL, ...i32Const(1013904223), WASM_OP.I32_ADD,
            WASM_OP.LOCAL_TEE, 8,

            // white = ((rng & 0xFFFF) / 32767.5) - 1.0
            ...i32Const(0xffff), WASM_OP.I32_AND,
            WASM_OP.F64_CONVERT_I32_U,
            ...f64Const(32767.5), WASM_OP.F64_DIV,
            ...f64Const(1.0), WASM_OP.F64_SUB,

            // grain = white * exp(-t / (tau * 0.14)) * (0.18 + 0.28 * hard)
            WASM_OP.LOCAL_GET, 10, WASM_OP.F64_NEG,
            WASM_OP.LOCAL_GET, 4, ...f64Const(0.14), WASM_OP.F64_MUL,
            WASM_OP.F64_DIV,
            WASM_OP.CALL, ...encodeUleb128(FN_EXP),
            WASM_OP.F64_MUL,
            ...f64Const(0.18), ...f64Const(0.28), WASM_OP.LOCAL_GET, 5, WASM_OP.F64_MUL, WASM_OP.F64_ADD,
            WASM_OP.F64_MUL,

            // mixed = thump + grain
            WASM_OP.LOCAL_GET, 13, WASM_OP.F64_ADD,
            WASM_OP.LOCAL_SET, 14,

            // out[i] = f32(mixed / (1 + |mixed|))
            WASM_OP.LOCAL_GET, 0, WASM_OP.LOCAL_GET, 7, ...i32Const(2), WASM_OP.I32_SHL, WASM_OP.I32_ADD,
            WASM_OP.LOCAL_GET, 14,
            ...f64Const(1.0), WASM_OP.LOCAL_GET, 14, WASM_OP.F64_ABS, WASM_OP.F64_ADD,
            WASM_OP.F64_DIV,
            WASM_OP.F32_DEMOTE_F64,
            WASM_OP.F32_STORE, ...encodeMemArg(2, 0),

            WASM_OP.LOCAL_GET, 7, ...i32Const(1), WASM_OP.I32_ADD, WASM_OP.LOCAL_SET, 7,
            WASM_OP.BR, 0,
          WASM_OP.END,
        WASM_OP.END
      ]
    }
  ],
  {
    memory: { initialPages: 2, maxPages: 8, exportName: 'memory' }
  }
);

export class PolyglotSoundWasmKernel {
  private readonly exports: PolyglotSoundWasmExports | null;
  private readonly f64View: Float64Array | null;
  private readonly f32View: Float32Array | null;

  constructor() {
    this.exports = instantiateWasmV1Exports<PolyglotSoundWasmExports>(POLYGLOT_SOUND_WASM_BINARY);
    if (this.exports?.memory) {
      this.f64View = new Float64Array(this.exports.memory.buffer);
      this.f32View = new Float32Array(this.exports.memory.buffer);
    } else {
      this.f64View = null;
      this.f32View = null;
    }
  }

  public isActive(): boolean {
    return this.exports !== null;
  }

  public getBinaryByteLength(): number {
    return POLYGLOT_SOUND_WASM_BINARY.byteLength;
  }

  public sabineRT60(volumeM3: number, surfaceAreaM2: number, absorptionAlpha: number): number {
    if (this.exports) {
      return this.exports.sabine_rt60_f64(volumeM3, surfaceAreaM2, absorptionAlpha);
    }
    const v = Math.max(1, Math.min(1e8, Number.isFinite(volumeM3) ? volumeM3 : 1));
    const s = Math.max(1, Math.min(1e7, Number.isFinite(surfaceAreaM2) ? surfaceAreaM2 : 1));
    const a = Math.max(0.01, Math.min(1, Number.isFinite(absorptionAlpha) ? absorptionAlpha : 0.3));
    return (0.161 * v) / (s * a);
  }

  public binauralGains(pan: number): { leftGain: number; rightGain: number; pan: number } {
    const clampedPan = Math.max(-1, Math.min(1, Number.isFinite(pan) ? pan : 0));
    if (this.exports && this.f64View) {
      this.exports.binaural_gains_f64(clampedPan, BINAURAL_OUT_OFFSET);
      return {
        leftGain: this.f64View[0],
        rightGain: this.f64View[1],
        pan: clampedPan
      };
    }
    const angle = (clampedPan + 1) * 0.25 * Math.PI;
    return {
      leftGain: Math.cos(angle),
      rightGain: Math.sin(angle),
      pan: clampedPan
    };
  }

  public dopplerFreq(baseFreq: number, sourceVelToward: number, soundSpeed: number = 343): number {
    if (this.exports) {
      return this.exports.doppler_freq_f64(baseFreq, sourceVelToward, soundSpeed);
    }
    const c = Math.max(50, Math.min(2000, soundSpeed));
    const denom = Math.max(20, Math.min(4000, c - sourceVelToward));
    return Math.max(20, Math.min(20000, baseFreq)) * (c / denom);
  }

  public processBiquad(
    samples: Float32Array,
    b0: number,
    b1: number,
    b2: number,
    a1: number,
    a2: number,
    state: { z1: number; z2: number } = { z1: 0, z2: 0 }
  ): Float32Array {
    const count = Math.min(samples.length, MAX_PCM_SAMPLES);
    if (this.exports && this.f32View && this.f64View && count > 0) {
      const pcmBase = PCM_BUFFER_OFFSET >>> 2;
      const stateBase = BIQUAD_STATE_OFFSET >>> 3;
      this.f32View.set(samples.subarray(0, count), pcmBase);
      this.f64View[stateBase] = state.z1;
      this.f64View[stateBase + 1] = state.z2;
      this.exports.biquad_process_f32(
        PCM_BUFFER_OFFSET,
        count,
        b0, b1, b2, a1, a2,
        BIQUAD_STATE_OFFSET
      );
      samples.set(this.f32View.subarray(pcmBase, pcmBase + count), 0);
      state.z1 = this.f64View[stateBase];
      state.z2 = this.f64View[stateBase + 1];
      return samples;
    }

    let { z1, z2 } = state;
    for (let i = 0; i < count; i++) {
      const x = samples[i];
      const y = b0 * x + z1;
      z1 = b1 * x - a1 * y + z2;
      z2 = b2 * x - a2 * y;
      samples[i] = Math.max(-1.5, Math.min(1.5, y));
    }
    state.z1 = z1;
    state.z2 = z2;
    return samples;
  }

  public limitPcm(samples: Float32Array, drive: number = 1.0): WasmLimiterStats {
    const count = Math.min(samples.length, MAX_PCM_SAMPLES);
    if (this.exports && this.f32View && count > 0) {
      const pcmBase = PCM_BUFFER_OFFSET >>> 2;
      const statsBase = LIMITER_STATS_OFFSET >>> 2;
      this.f32View.set(samples.subarray(0, count), pcmBase);
      this.exports.pcm_limiter_f32(PCM_BUFFER_OFFSET, count, drive, LIMITER_STATS_OFFSET);
      samples.set(this.f32View.subarray(pcmBase, pcmBase + count), 0);
      return {
        peak: this.f32View[statsBase],
        rms: this.f32View[statsBase + 1],
        executedInWasm: true
      };
    }

    const safeDrive = Number.isFinite(drive) ? Math.max(0.1, Math.min(4, drive)) : 1;
    let peak = 0;
    let sumSq = 0;
    for (let i = 0; i < count; i++) {
      const raw = Number.isFinite(samples[i]) ? samples[i] * safeDrive : 0;
      const y = raw / (1 + Math.abs(raw));
      samples[i] = y;
      const ay = Math.abs(y);
      if (ay > peak) peak = ay;
      sumSq += y * y;
    }
    return {
      peak,
      rms: count > 0 ? Math.sqrt(sumSq / count) : 0,
      executedInWasm: false
    };
  }

  public synthHoofClop(
    sampleCount: number,
    sampleRate: number,
    startFreqHz: number,
    decaySec: number,
    hardness: number,
    seed: number = 0x12345678
  ): Float32Array {
    const count = Math.max(0, Math.min(Math.floor(sampleCount), MAX_PCM_SAMPLES));
    const out = new Float32Array(count);
    if (count === 0) return out;

    if (this.exports && this.f32View) {
      this.exports.synth_hoof_clop_f32(
        PCM_BUFFER_OFFSET,
        count,
        sampleRate,
        startFreqHz,
        decaySec,
        hardness,
        seed >>> 0
      );
      const pcmBase = PCM_BUFFER_OFFSET >>> 2;
      out.set(this.f32View.subarray(pcmBase, pcmBase + count), 0);
      return out;
    }

    const sr = Math.max(8000, Math.min(192000, sampleRate));
    const f0 = Math.max(24, Math.min(260, startFreqHz));
    const tau = Math.max(0.02, Math.min(0.25, decaySec));
    const hard = Math.max(0, Math.min(1, hardness));
    let phase = 0;
    let rng = (seed >>> 0) || 0x12345678;
    for (let i = 0; i < count; i++) {
      const t = i / sr;
      const env = Math.exp(-t / (tau * 0.34));
      const instFreq = f0 * (0.22 + 0.78 * Math.exp(-t / (tau * 0.22)));
      phase += (Math.PI * 2 * instFreq) / sr;
      const thump = Math.sin(phase) * env * (0.55 + 0.35 * hard);
      rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
      const white = ((rng & 0xffff) / 32767.5) - 1;
      const grain = white * Math.exp(-t / (tau * 0.14)) * (0.18 + 0.28 * hard);
      const mixed = thump + grain;
      out[i] = mixed / (1 + Math.abs(mixed));
    }
    return out;
  }
}

export const sharedPolyglotSoundWasm = new PolyglotSoundWasmKernel();
