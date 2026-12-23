import {
  buildWasmV1Module,
  instantiateWasmV1Exports,
  WASM_OP,
  WASM_VALTYPE,
  encodeF64Le
} from '../../../Engine/Assembly/Web_Assembly/General';

export interface AiWasmExports {
  clamp_ai_f64: (val: number, min: number, max: number) => number;
  compute_threat_f64: (dz: number, speed: number, lanePenalty: number) => number;
}

export const AI_WASM_BINARY = buildWasmV1Module(
  [
    { params: [WASM_VALTYPE.F64, WASM_VALTYPE.F64, WASM_VALTYPE.F64], results: [WASM_VALTYPE.F64] }
  ],
  [
    {
      name: 'clamp_ai_f64',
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
    {
      name: 'compute_threat_f64',
      typeIndex: 0,
      body: [
        // clamp( (speed * 60) / max(30, abs(dz)) * lanePenalty, 0, 1 )
        WASM_OP.LOCAL_GET, 1,
        WASM_OP.F64_CONST, ...encodeF64Le(60),
        WASM_OP.F64_MUL,
        WASM_OP.LOCAL_GET, 0,
        WASM_OP.F64_ABS,
        WASM_OP.F64_CONST, ...encodeF64Le(30),
        WASM_OP.F64_MAX,
        WASM_OP.F64_DIV,
        WASM_OP.LOCAL_GET, 2,
        WASM_OP.F64_MUL,
        WASM_OP.F64_CONST, ...encodeF64Le(0),
        WASM_OP.F64_MAX,
        WASM_OP.F64_CONST, ...encodeF64Le(1),
        WASM_OP.F64_MIN
      ]
    }
  ]
);

export class AiPredictionWasmKernel {
  private readonly exports: AiWasmExports | null;

  constructor() {
    this.exports = instantiateWasmV1Exports<AiWasmExports>(AI_WASM_BINARY);
  }

  public isActive(): boolean {
    return this.exports !== null;
  }

  public clampScalar(val: number, min: number, max: number): number {
    if (this.exports) {
      return this.exports.clamp_ai_f64(val, min, max);
    }
    const clean = Number.isFinite(val) ? val : min;
    return Math.max(min, Math.min(max, clean));
  }

  public computeThreat(dz: number, speed: number, lanePenalty: number = 1.0): number {
    if (this.exports && Number.isFinite(dz) && Number.isFinite(speed) && Number.isFinite(lanePenalty)) {
      return this.exports.compute_threat_f64(dz, speed, lanePenalty);
    }
    const denom = Math.max(30, Math.abs(Number.isFinite(dz) ? dz : 999));
    return Math.max(0, Math.min(1, ((Math.max(0, speed) * 60) / denom) * lanePenalty));
  }
}
