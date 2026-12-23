import {
  buildWasmV1Module,
  instantiateWasmV1Exports,
  WASM_OP,
  WASM_VALTYPE
} from '../../../Engine/Assembly/Web_Assembly/General';

export interface AnimationWasmExports {
  clamp_pose_f64: (val: number, min: number, max: number) => number;
  lerp_f64: (a: number, b: number, t: number) => number;
}

export const ANIMATION_WASM_BINARY = buildWasmV1Module(
  [
    { params: [WASM_VALTYPE.F64, WASM_VALTYPE.F64, WASM_VALTYPE.F64], results: [WASM_VALTYPE.F64] }
  ],
  [
    {
      name: 'clamp_pose_f64',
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
      name: 'lerp_f64',
      typeIndex: 0,
      body: [
        // a + (b - a) * t
        WASM_OP.LOCAL_GET, 0,
        WASM_OP.LOCAL_GET, 1,
        WASM_OP.LOCAL_GET, 0,
        WASM_OP.F64_SUB,
        WASM_OP.LOCAL_GET, 2,
        WASM_OP.F64_MUL,
        WASM_OP.F64_ADD
      ]
    }
  ]
);

export class AnimationWasmKernel {
  private readonly exports: AnimationWasmExports | null;

  constructor() {
    this.exports = instantiateWasmV1Exports<AnimationWasmExports>(ANIMATION_WASM_BINARY);
  }

  public isActive(): boolean {
    return this.exports !== null;
  }

  public clampPose(val: number, min: number, max: number): number {
    if (this.exports) {
      return this.exports.clamp_pose_f64(val, min, max);
    }
    const clean = Number.isFinite(val) ? val : 0;
    return Math.max(min, Math.min(max, clean));
  }

  public lerp(a: number, b: number, t: number): number {
    const cleanT = this.clampPose(t, 0, 1);
    if (this.exports && Number.isFinite(a) && Number.isFinite(b)) {
      return this.exports.lerp_f64(a, b, cleanT);
    }
    const safeA = Number.isFinite(a) ? a : 0;
    const safeB = Number.isFinite(b) ? b : 0;
    return safeA + (safeB - safeA) * cleanT;
  }
}
