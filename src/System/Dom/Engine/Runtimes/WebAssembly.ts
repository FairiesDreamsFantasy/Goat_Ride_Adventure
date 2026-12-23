import {
  buildWasmV1Module,
  instantiateWasmV1Exports,
  WASM_OP,
  WASM_VALTYPE,
  encodeF64Le
} from '../../../Engine/Assembly/Web_Assembly/General';

export interface DomWasmExports {
  clamp_viewport_f64: (val: number, min: number, max: number) => number;
  compute_aspect_f64: (width: number, height: number) => number;
}

export const DOM_WASM_BINARY = buildWasmV1Module(
  [
    { params: [WASM_VALTYPE.F64, WASM_VALTYPE.F64, WASM_VALTYPE.F64], results: [WASM_VALTYPE.F64] },
    { params: [WASM_VALTYPE.F64, WASM_VALTYPE.F64], results: [WASM_VALTYPE.F64] }
  ],
  [
    {
      name: 'clamp_viewport_f64',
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
      name: 'compute_aspect_f64',
      typeIndex: 1,
      body: [
        WASM_OP.LOCAL_GET, 0,
        WASM_OP.F64_CONST, ...encodeF64Le(1),
        WASM_OP.F64_MAX,
        WASM_OP.LOCAL_GET, 1,
        WASM_OP.F64_CONST, ...encodeF64Le(1),
        WASM_OP.F64_MAX,
        WASM_OP.F64_DIV
      ]
    }
  ]
);

export class DomBoundsWasmKernel {
  private readonly exports: DomWasmExports | null;

  constructor() {
    this.exports = instantiateWasmV1Exports<DomWasmExports>(DOM_WASM_BINARY);
  }

  public isActive(): boolean {
    return this.exports !== null;
  }

  public clampCoord(val: number, min: number, max: number): number {
    if (this.exports) {
      return this.exports.clamp_viewport_f64(val, min, max);
    }
    const clean = Number.isFinite(val) ? val : min;
    return Math.max(min, Math.min(max, clean));
  }

  public computeAspect(width: number, height: number): number {
    if (this.exports && Number.isFinite(width) && Number.isFinite(height)) {
      return this.exports.compute_aspect_f64(width, height);
    }
    return Math.max(1, width || 1) / Math.max(1, height || 1);
  }
}
