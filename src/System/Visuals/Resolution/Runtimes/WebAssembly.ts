import {
  buildWasmV1Module,
  instantiateWasmV1Exports,
  WASM_OP,
  WASM_VALTYPE,
  encodeSleb128
} from '../../../Engine/Assembly/Web_Assembly/General';

export interface ResolutionWasmExports {
  clamp_dpr_f64: (dpr: number, minDpr: number, maxDpr: number) => number;
  scale_pixel_dim: (cssDim: number, dpr: number) => number;
}

export const RESOLUTION_WASM_BINARY = buildWasmV1Module(
  [
    { params: [WASM_VALTYPE.F64, WASM_VALTYPE.F64, WASM_VALTYPE.F64], results: [WASM_VALTYPE.F64] },
    { params: [WASM_VALTYPE.I32, WASM_VALTYPE.F64], results: [WASM_VALTYPE.I32] }
  ],
  [
    {
      name: 'clamp_dpr_f64',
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
      name: 'scale_pixel_dim',
      typeIndex: 1,
      locals: [{ count: 1, valType: WASM_VALTYPE.I32 }],
      body: [
        WASM_OP.LOCAL_GET, 0,
        WASM_OP.F64_CONVERT_I32_S,
        WASM_OP.LOCAL_GET, 1,
        WASM_OP.F64_MUL,
        WASM_OP.I32_TRUNC_F64_S,
        WASM_OP.LOCAL_SET, 2,
        // if (dim < 1) 1 else dim
        WASM_OP.I32_CONST, 1,
        WASM_OP.LOCAL_GET, 2,
        WASM_OP.LOCAL_GET, 2,
        WASM_OP.I32_CONST, 1,
        WASM_OP.I32_LT_S,
        WASM_OP.SELECT,
        WASM_OP.LOCAL_SET, 2,
        // if (dim > 4096) 4096 else dim
        WASM_OP.I32_CONST, ...encodeSleb128(4096),
        WASM_OP.LOCAL_GET, 2,
        WASM_OP.LOCAL_GET, 2,
        WASM_OP.I32_CONST, ...encodeSleb128(4096),
        WASM_OP.I32_GT_S,
        WASM_OP.SELECT
      ]
    }
  ]
);

export class ResolutionWasmKernel {
  private readonly exports: ResolutionWasmExports | null;

  constructor() {
    this.exports = instantiateWasmV1Exports<ResolutionWasmExports>(RESOLUTION_WASM_BINARY);
  }

  public isActive(): boolean {
    return this.exports !== null;
  }

  public clampDpr(dpr: number, minDpr: number = 1, maxDpr: number = 2): number {
    if (this.exports) {
      return this.exports.clamp_dpr_f64(dpr, minDpr, maxDpr);
    }
    const clean = Number.isFinite(dpr) ? dpr : minDpr;
    return Math.max(minDpr, Math.min(maxDpr, clean));
  }

  public scalePixelDimension(cssDim: number, dpr: number): number {
    const intCss = Math.max(1, Math.min(4096, Math.round(Number.isFinite(cssDim) ? cssDim : 1)));
    const safeDpr = this.clampDpr(dpr, 1, 2);
    if (this.exports) {
      return this.exports.scale_pixel_dim(intCss, safeDpr);
    }
    return Math.max(1, Math.min(4096, Math.floor(intCss * safeDpr)));
  }
}
