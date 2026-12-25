import {
  buildWasmV1Module,
  instantiateWasmV1Exports,
  sharedPolyglotSoundWasm,
  WASM_OP,
  WASM_VALTYPE,
  encodeF64Le,
  type WasmLimiterStats
} from '../../../Engine/Assembly/Web_Assembly/General';

export interface SoundDspWasmExports {
  clamp_pan_f64: (pan: number) => number;
  clamp_freq_f64: (freq: number, nyquist: number) => number;
  soft_clip_f64: (sample: number, drive: number) => number;
}

export const SOUND_DSP_WASM_BINARY = buildWasmV1Module(
  [
    { params: [WASM_VALTYPE.F64], results: [WASM_VALTYPE.F64] },
    { params: [WASM_VALTYPE.F64, WASM_VALTYPE.F64], results: [WASM_VALTYPE.F64] }
  ],
  [
    {
      name: 'clamp_pan_f64',
      typeIndex: 0,
      body: [
        WASM_OP.LOCAL_GET, 0,
        WASM_OP.F64_CONST, ...encodeF64Le(0),
        WASM_OP.LOCAL_GET, 0,
        WASM_OP.LOCAL_GET, 0,
        WASM_OP.F64_EQ,
        WASM_OP.SELECT,
        WASM_OP.F64_CONST, ...encodeF64Le(-1),
        WASM_OP.F64_MAX,
        WASM_OP.F64_CONST, ...encodeF64Le(1),
        WASM_OP.F64_MIN
      ]
    },
    {
      name: 'clamp_freq_f64',
      typeIndex: 1,
      body: [
        WASM_OP.LOCAL_GET, 0,
        WASM_OP.F64_CONST, ...encodeF64Le(440),
        WASM_OP.LOCAL_GET, 0,
        WASM_OP.LOCAL_GET, 0,
        WASM_OP.F64_EQ,
        WASM_OP.SELECT,
        WASM_OP.F64_CONST, ...encodeF64Le(16),
        WASM_OP.F64_MAX,
        WASM_OP.LOCAL_GET, 1,
        WASM_OP.F64_MIN
      ]
    },
    {
      name: 'soft_clip_f64',
      typeIndex: 1,
      locals: [{ count: 1, valType: WASM_VALTYPE.F64 }],
      body: [
        // x = sample * drive; return x / (1 + abs(x))
        WASM_OP.LOCAL_GET, 0,
        WASM_OP.LOCAL_GET, 1,
        WASM_OP.F64_MUL,
        WASM_OP.LOCAL_TEE, 2,
        WASM_OP.F64_CONST, ...encodeF64Le(1),
        WASM_OP.LOCAL_GET, 2,
        WASM_OP.F64_ABS,
        WASM_OP.F64_ADD,
        WASM_OP.F64_DIV
      ]
    }
  ]
);

export class AudioDspWasmKernel {
  private readonly exports: SoundDspWasmExports | null;

  constructor() {
    this.exports = instantiateWasmV1Exports<SoundDspWasmExports>(SOUND_DSP_WASM_BINARY);
  }

  public isActive(): boolean {
    return this.exports !== null;
  }

  public clampPan(pan: number): number {
    if (this.exports) {
      return this.exports.clamp_pan_f64(pan);
    }
    const clean = Number.isFinite(pan) ? pan : 0;
    return Math.max(-1, Math.min(1, clean));
  }

  public clampFrequency(freq: number, nyquist: number = 21168): number {
    const safeNyq = Number.isFinite(nyquist) && nyquist > 100 ? nyquist : 21168;
    if (this.exports) {
      return this.exports.clamp_freq_f64(freq, safeNyq);
    }
    const clean = Number.isFinite(freq) ? freq : 440;
    return Math.max(16, Math.min(safeNyq, clean));
  }

  public softClipSample(sample: number, drive: number = 1.0): number {
    if (this.exports && Number.isFinite(sample) && Number.isFinite(drive)) {
      return this.exports.soft_clip_f64(sample, drive);
    }
    const s = Number.isFinite(sample) ? sample * drive : 0;
    return s / (1 + Math.abs(s));
  }

  public isPolyglotSoundWasmActive(): boolean {
    return sharedPolyglotSoundWasm.isActive();
  }

  public sabineRT60(volumeM3: number, surfaceAreaM2: number, absorptionAlpha: number): number {
    return sharedPolyglotSoundWasm.sabineRT60(volumeM3, surfaceAreaM2, absorptionAlpha);
  }

  public binauralGains(pan: number): { leftGain: number; rightGain: number; pan: number } {
    return sharedPolyglotSoundWasm.binauralGains(pan);
  }

  public dopplerFreq(baseFreq: number, sourceVelToward: number, soundSpeed: number = 343): number {
    return sharedPolyglotSoundWasm.dopplerFreq(baseFreq, sourceVelToward, soundSpeed);
  }

  public processBiquad(
    samples: Float32Array,
    b0: number,
    b1: number,
    b2: number,
    a1: number,
    a2: number,
    state?: { z1: number; z2: number }
  ): Float32Array {
    return sharedPolyglotSoundWasm.processBiquad(samples, b0, b1, b2, a1, a2, state);
  }

  public limitPcm(samples: Float32Array, drive: number = 1.0): WasmLimiterStats {
    return sharedPolyglotSoundWasm.limitPcm(samples, drive);
  }

  public synthHoofClop(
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
