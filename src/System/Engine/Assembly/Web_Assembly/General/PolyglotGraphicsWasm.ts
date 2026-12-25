/**
 * PolyglotGraphicsWasm — Live WebAssembly v1 Linear-Memory 3D Projection & Gait Kernel
 * Exact binary mirror of the graphics section in `graphics_audio_kernel.cpp` and `MathScienceKernel.cs`.
 *
 * Shared 2-page WebAssembly.Memory (131,072 bytes):
 * - [0..63]: single-point projection output (6 f64 = 48 bytes)
 * - [64..127]: gait pose output (4 f64 = 32 bytes)
 * - [256..49407]: batch input vertices (up to 2,048 points * 3 f64 = 24 bytes each)
 * - [49408..131071]: batch output projected points (up to 1,700+ points * 6 f64 = 48 bytes each)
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
  f64Const,
  i32Const,
  instantiateWasmV1Exports
} from './WasmAssembler';

export interface PolyglotGraphicsWasmExports {
  memory: WebAssembly.Memory;
  sin_f64: (x: number) => number;
  cos_f64: (x: number) => number;
  exp_f64: (x: number) => number;
  curve_offset_f64: (z: number, playerZ: number, level: number) => number;
  project_point_3d: (
    worldX: number,
    worldY: number,
    worldZ: number,
    playerX: number,
    playerZ: number,
    level: number,
    fov: number,
    maxDist: number,
    horizonYOffset: number,
    outPtr: number
  ) => number;
  project_batch_3d: (
    inPtr: number,
    outPtr: number,
    count: number,
    playerX: number,
    playerZ: number,
    level: number,
    fov: number,
    maxDist: number,
    horizonYOffset: number
  ) => number;
  compute_gait_pose_f64: (
    phaseRad: number,
    amplitudePx: number,
    headBobMul: number,
    speedNorm: number,
    legSwingRad: number,
    airAtten: number,
    stumbleTimer: number,
    stumbleMax: number,
    outPtr: number
  ) => void;
}

export interface WasmProjectedPoint {
  screenX: number;
  screenY: number;
  perspective: number;
  depthZ: number;
  curveX: number;
  visible: boolean;
}

export interface WasmGaitPose {
  headBob: number;
  bodySway: number;
  legSwing: number;
  stumbleWobble: number;
}

const SINGLE_PROJ_OUT = 0;       // 6 f64s = 48 bytes
const GAIT_POSE_OUT = 64;        // 4 f64s = 32 bytes
const BATCH_IN_OFFSET = 256;     // stride 24 bytes (3 f64s)
const BATCH_OUT_OFFSET = 32768;  // stride 48 bytes (6 f64s)
const MAX_BATCH_POINTS = 1280;   // 1280 * 24 = 30720 <= 32512; 1280 * 48 = 61440 <= 98304

const FN_SIN = 0;
const FN_COS = 1;
const FN_EXP = 2;
const FN_CURVE = 3;
const FN_PROJECT_ONE = 4;

const POLYGLOT_GRAPHICS_WASM_BINARY = buildWasmV1Module(
  [
    // 0: (f64) -> f64
    { params: [WASM_VALTYPE.F64], results: [WASM_VALTYPE.F64] },
    // 1: (f64, f64, f64) -> f64
    { params: [WASM_VALTYPE.F64, WASM_VALTYPE.F64, WASM_VALTYPE.F64], results: [WASM_VALTYPE.F64] },
    // 2: project_point_3d (9 f64, 1 i32) -> i32
    {
      params: [
        WASM_VALTYPE.F64, WASM_VALTYPE.F64, WASM_VALTYPE.F64,
        WASM_VALTYPE.F64, WASM_VALTYPE.F64, WASM_VALTYPE.F64,
        WASM_VALTYPE.F64, WASM_VALTYPE.F64, WASM_VALTYPE.F64,
        WASM_VALTYPE.I32
      ],
      results: [WASM_VALTYPE.I32]
    },
    // 3: project_batch_3d (3 i32, 6 f64) -> i32
    {
      params: [
        WASM_VALTYPE.I32, WASM_VALTYPE.I32, WASM_VALTYPE.I32,
        WASM_VALTYPE.F64, WASM_VALTYPE.F64, WASM_VALTYPE.F64,
        WASM_VALTYPE.F64, WASM_VALTYPE.F64, WASM_VALTYPE.F64
      ],
      results: [WASM_VALTYPE.I32]
    },
    // 4: compute_gait_pose_f64 (8 f64, 1 i32) -> void
    {
      params: [
        WASM_VALTYPE.F64, WASM_VALTYPE.F64, WASM_VALTYPE.F64, WASM_VALTYPE.F64,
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
    // 3: curve_offset_f64(z=0, playerZ=1, level=2) -> f64
    {
      name: 'curve_offset_f64',
      typeIndex: 1,
      body: [
        WASM_OP.LOCAL_GET, 2,
        ...f64Const(1.0),
        WASM_OP.F64_LE,
        WASM_OP.IF, WASM_VALTYPE.VOID,
          ...f64Const(0.0),
          WASM_OP.RETURN,
        WASM_OP.END,

        // (sin(z * 0.001) - sin(playerZ * 0.001)) * min(800, level * 20)
        WASM_OP.LOCAL_GET, 0,
        ...f64Const(0.001),
        WASM_OP.F64_MUL,
        WASM_OP.CALL, ...encodeUleb128(FN_SIN),

        WASM_OP.LOCAL_GET, 1,
        ...f64Const(0.001),
        WASM_OP.F64_MUL,
        WASM_OP.CALL, ...encodeUleb128(FN_SIN),

        WASM_OP.F64_SUB,

        WASM_OP.LOCAL_GET, 2,
        ...f64Const(20.0),
        WASM_OP.F64_MUL,
        ...f64Const(800.0),
        WASM_OP.F64_MIN,

        WASM_OP.F64_MUL
      ]
    },
    // 4: project_point_3d(wx=0, wy=1, wz=2, px=3, pz=4, level=5, fov=6, maxDist=7, horizonY=8, outPtr=9) -> i32 visible
    {
      name: 'project_point_3d',
      typeIndex: 2,
      locals: [{ count: 3, valType: WASM_VALTYPE.F64 }], // 10=dz, 11=curveX, 12=persp
      body: [
        // dz = wz - pz
        WASM_OP.LOCAL_GET, 2,
        WASM_OP.LOCAL_GET, 4,
        WASM_OP.F64_SUB,
        WASM_OP.LOCAL_TEE, 10,

        // if dz <= 0.5 || dz >= maxDist -> write invisible record & return 0
        ...f64Const(0.5),
        WASM_OP.F64_LE,
        WASM_OP.LOCAL_GET, 10,
        WASM_OP.LOCAL_GET, 7,
        WASM_OP.F64_GE,
        WASM_OP.I32_OR,
        WASM_OP.IF, WASM_VALTYPE.VOID,
          WASM_OP.LOCAL_GET, 9, ...f64Const(0), WASM_OP.F64_STORE, ...encodeMemArg(3, 0),
          WASM_OP.LOCAL_GET, 9, ...f64Const(0), WASM_OP.F64_STORE, ...encodeMemArg(3, 8),
          WASM_OP.LOCAL_GET, 9, ...f64Const(0), WASM_OP.F64_STORE, ...encodeMemArg(3, 16),
          WASM_OP.LOCAL_GET, 9, WASM_OP.LOCAL_GET, 10, WASM_OP.F64_STORE, ...encodeMemArg(3, 24),
          WASM_OP.LOCAL_GET, 9, ...f64Const(0), WASM_OP.F64_STORE, ...encodeMemArg(3, 32),
          WASM_OP.LOCAL_GET, 9, ...f64Const(0), WASM_OP.F64_STORE, ...encodeMemArg(3, 40),
          ...i32Const(0),
          WASM_OP.RETURN,
        WASM_OP.END,

        // curveX = curve_offset_f64(wz, pz, level)
        WASM_OP.LOCAL_GET, 2,
        WASM_OP.LOCAL_GET, 4,
        WASM_OP.LOCAL_GET, 5,
        WASM_OP.CALL, ...encodeUleb128(FN_CURVE),
        WASM_OP.LOCAL_SET, 11,

        // persp = fov / dz
        WASM_OP.LOCAL_GET, 6,
        WASM_OP.LOCAL_GET, 10,
        WASM_OP.F64_DIV,
        WASM_OP.LOCAL_SET, 12,

        // out[0] = (wx + curveX - px) * persp
        WASM_OP.LOCAL_GET, 9,
        WASM_OP.LOCAL_GET, 0,
        WASM_OP.LOCAL_GET, 11,
        WASM_OP.F64_ADD,
        WASM_OP.LOCAL_GET, 3,
        WASM_OP.F64_SUB,
        WASM_OP.LOCAL_GET, 12,
        WASM_OP.F64_MUL,
        WASM_OP.F64_STORE, ...encodeMemArg(3, 0),

        // out[1] = horizonY - wy * persp
        WASM_OP.LOCAL_GET, 9,
        WASM_OP.LOCAL_GET, 8,
        WASM_OP.LOCAL_GET, 1,
        WASM_OP.LOCAL_GET, 12,
        WASM_OP.F64_MUL,
        WASM_OP.F64_SUB,
        WASM_OP.F64_STORE, ...encodeMemArg(3, 8),

        // out[2] = persp
        WASM_OP.LOCAL_GET, 9, WASM_OP.LOCAL_GET, 12, WASM_OP.F64_STORE, ...encodeMemArg(3, 16),
        // out[3] = dz
        WASM_OP.LOCAL_GET, 9, WASM_OP.LOCAL_GET, 10, WASM_OP.F64_STORE, ...encodeMemArg(3, 24),
        // out[4] = curveX
        WASM_OP.LOCAL_GET, 9, WASM_OP.LOCAL_GET, 11, WASM_OP.F64_STORE, ...encodeMemArg(3, 32),
        // out[5] = 1.0 (visible)
        WASM_OP.LOCAL_GET, 9, ...f64Const(1.0), WASM_OP.F64_STORE, ...encodeMemArg(3, 40),

        ...i32Const(1)
      ]
    },
    // 5: project_batch_3d(inPtr=0, outPtr=1, count=2, px=3, pz=4, level=5, fov=6, maxDist=7, horizonY=8) -> visibleCount
    {
      name: 'project_batch_3d',
      typeIndex: 3,
      locals: [{ count: 4, valType: WASM_VALTYPE.I32 }], // 9=i, 10=visibleCount, 11=src, 12=dst
      body: [
        ...i32Const(0), WASM_OP.LOCAL_SET, 9,
        ...i32Const(0), WASM_OP.LOCAL_SET, 10,
        WASM_OP.BLOCK, WASM_VALTYPE.VOID,
          WASM_OP.LOOP, WASM_VALTYPE.VOID,
            WASM_OP.LOCAL_GET, 9,
            WASM_OP.LOCAL_GET, 2,
            WASM_OP.I32_GE_S,
            WASM_OP.BR_IF, 1,

            // src = inPtr + i * 24; dst = outPtr + i * 48
            WASM_OP.LOCAL_GET, 0,
            WASM_OP.LOCAL_GET, 9, ...i32Const(24), WASM_OP.I32_MUL,
            WASM_OP.I32_ADD, WASM_OP.LOCAL_SET, 11,

            WASM_OP.LOCAL_GET, 1,
            WASM_OP.LOCAL_GET, 9, ...i32Const(48), WASM_OP.I32_MUL,
            WASM_OP.I32_ADD, WASM_OP.LOCAL_SET, 12,

            // visibleCount += project_point_3d(src[0], src[1], src[2], px, pz, level, fov, maxDist, horizonY, dst)
            WASM_OP.LOCAL_GET, 10,
            WASM_OP.LOCAL_GET, 11, WASM_OP.F64_LOAD, ...encodeMemArg(3, 0),
            WASM_OP.LOCAL_GET, 11, WASM_OP.F64_LOAD, ...encodeMemArg(3, 8),
            WASM_OP.LOCAL_GET, 11, WASM_OP.F64_LOAD, ...encodeMemArg(3, 16),
            WASM_OP.LOCAL_GET, 3,
            WASM_OP.LOCAL_GET, 4,
            WASM_OP.LOCAL_GET, 5,
            WASM_OP.LOCAL_GET, 6,
            WASM_OP.LOCAL_GET, 7,
            WASM_OP.LOCAL_GET, 8,
            WASM_OP.LOCAL_GET, 12,
            WASM_OP.CALL, ...encodeUleb128(FN_PROJECT_ONE),
            WASM_OP.I32_ADD,
            WASM_OP.LOCAL_SET, 10,

            WASM_OP.LOCAL_GET, 9, ...i32Const(1), WASM_OP.I32_ADD, WASM_OP.LOCAL_SET, 9,
            WASM_OP.BR, 0,
          WASM_OP.END,
        WASM_OP.END,
        WASM_OP.LOCAL_GET, 10
      ]
    },
    // 6: compute_gait_pose_f64(phase=0, amp=1, bobMul=2, speedNorm=3, legSwingRad=4, airAtten=5, stumTimer=6, stumMax=7, outPtr=8)
    {
      name: 'compute_gait_pose_f64',
      typeIndex: 4,
      locals: [{ count: 3, valType: WASM_VALTYPE.F64 }], // 9=clampedSpeed, 10=t, 11=wobble
      body: [
        // clampedSpeed = min(1.4, max(0, speedNorm))
        WASM_OP.LOCAL_GET, 3,
        ...f64Const(0.0), WASM_OP.F64_MAX,
        ...f64Const(1.4), WASM_OP.F64_MIN,
        WASM_OP.LOCAL_SET, 9,

        // out[0] = headBob = sin(phase) * amp * bobMul * clampedSpeed * airAtten
        WASM_OP.LOCAL_GET, 8,
        WASM_OP.LOCAL_GET, 0, WASM_OP.CALL, ...encodeUleb128(FN_SIN),
        WASM_OP.LOCAL_GET, 1, WASM_OP.F64_MUL,
        WASM_OP.LOCAL_GET, 2, WASM_OP.F64_MUL,
        WASM_OP.LOCAL_GET, 9, WASM_OP.F64_MUL,
        WASM_OP.LOCAL_GET, 5, WASM_OP.F64_MUL,
        WASM_OP.F64_STORE, ...encodeMemArg(3, 0),

        // out[1] = bodySway = cos(phase * 0.5) * (amp * 0.62) * bobMul * clampedSpeed * airAtten
        WASM_OP.LOCAL_GET, 8,
        WASM_OP.LOCAL_GET, 0, ...f64Const(0.5), WASM_OP.F64_MUL, WASM_OP.CALL, ...encodeUleb128(FN_COS),
        WASM_OP.LOCAL_GET, 1, ...f64Const(0.62), WASM_OP.F64_MUL, WASM_OP.F64_MUL,
        WASM_OP.LOCAL_GET, 2, WASM_OP.F64_MUL,
        WASM_OP.LOCAL_GET, 9, WASM_OP.F64_MUL,
        WASM_OP.LOCAL_GET, 5, WASM_OP.F64_MUL,
        WASM_OP.F64_STORE, ...encodeMemArg(3, 8),

        // out[2] = legSwing = sin(phase) * legSwingRad * 2.2 * (speedNorm > 0.005 ? airAtten : 0)
        WASM_OP.LOCAL_GET, 8,
        WASM_OP.LOCAL_GET, 0, WASM_OP.CALL, ...encodeUleb128(FN_SIN),
        WASM_OP.LOCAL_GET, 4, WASM_OP.F64_MUL,
        ...f64Const(2.2), WASM_OP.F64_MUL,
        WASM_OP.LOCAL_GET, 5,
        ...f64Const(0.0),
        WASM_OP.LOCAL_GET, 3, ...f64Const(0.005), WASM_OP.F64_GT,
        WASM_OP.SELECT,
        WASM_OP.F64_MUL,
        WASM_OP.F64_STORE, ...encodeMemArg(3, 16),

        // wobble = stumTimer > 0 ? exp(-0.8*t) * sin(t*8) * 0.35 : 0
        ...f64Const(0.0), WASM_OP.LOCAL_SET, 11,
        WASM_OP.LOCAL_GET, 6, ...f64Const(0.0), WASM_OP.F64_GT,
        WASM_OP.IF, WASM_VALTYPE.VOID,
          WASM_OP.LOCAL_GET, 7,
          WASM_OP.LOCAL_GET, 6,
          WASM_OP.F64_SUB,
          ...f64Const(10.0),
          WASM_OP.F64_DIV,
          WASM_OP.LOCAL_TEE, 10,
          ...f64Const(-0.8), WASM_OP.F64_MUL,
          WASM_OP.CALL, ...encodeUleb128(FN_EXP),
          WASM_OP.LOCAL_GET, 10, ...f64Const(8.0), WASM_OP.F64_MUL,
          WASM_OP.CALL, ...encodeUleb128(FN_SIN),
          WASM_OP.F64_MUL,
          ...f64Const(0.35), WASM_OP.F64_MUL,
          WASM_OP.LOCAL_SET, 11,
        WASM_OP.END,
        WASM_OP.LOCAL_GET, 8, WASM_OP.LOCAL_GET, 11, WASM_OP.F64_STORE, ...encodeMemArg(3, 24)
      ]
    }
  ],
  {
    memory: { initialPages: 2, maxPages: 8, exportName: 'memory' }
  }
);

export class PolyglotGraphicsWasmKernel {
  private readonly exports: PolyglotGraphicsWasmExports | null;
  private readonly f64View: Float64Array | null;

  constructor() {
    this.exports = instantiateWasmV1Exports<PolyglotGraphicsWasmExports>(POLYGLOT_GRAPHICS_WASM_BINARY);
    this.f64View = this.exports?.memory ? new Float64Array(this.exports.memory.buffer) : null;
  }

  public isActive(): boolean {
    return this.exports !== null;
  }

  public getBinaryByteLength(): number {
    return POLYGLOT_GRAPHICS_WASM_BINARY.byteLength;
  }

  public getMaxBatchSize(): number {
    return MAX_BATCH_POINTS;
  }

  public curveOffset(z: number, playerZ: number, level: number): number {
    if (this.exports) {
      return this.exports.curve_offset_f64(z, playerZ, level);
    }
    if (level <= 1) return 0;
    const amp = Math.min(800, level * 20);
    return (Math.sin(z * 0.001) - Math.sin(playerZ * 0.001)) * amp;
  }

  public projectPoint(
    worldX: number,
    worldY: number,
    worldZ: number,
    playerX: number,
    playerZ: number,
    level: number,
    fov: number,
    maxDist: number,
    horizonYOffset: number = 0
  ): WasmProjectedPoint {
    if (this.exports && this.f64View) {
      const visible = this.exports.project_point_3d(
        worldX, worldY, worldZ,
        playerX, playerZ, level,
        fov, maxDist, horizonYOffset,
        SINGLE_PROJ_OUT
      );
      return {
        screenX: this.f64View[0],
        screenY: this.f64View[1],
        perspective: this.f64View[2],
        depthZ: this.f64View[3],
        curveX: this.f64View[4],
        visible: visible === 1
      };
    }

    const dz = worldZ - playerZ;
    if (dz <= 0.5 || dz >= maxDist) {
      return { screenX: 0, screenY: 0, perspective: 0, depthZ: dz, curveX: 0, visible: false };
    }
    const curveX = this.curveOffset(worldZ, playerZ, level);
    const persp = fov / dz;
    return {
      screenX: (worldX + curveX - playerX) * persp,
      screenY: horizonYOffset - worldY * persp,
      perspective: persp,
      depthZ: dz,
      curveX,
      visible: true
    };
  }

  /**
   * Projects a flat Float64Array of [x, y, z, ...] triples inside WASM linear memory
   * into a Float64Array slice of [screenX, screenY, perspective, depthZ, curveX, visible].
   */
  public projectBatch(
    xyzInput: Float64Array,
    pointCount: number,
    playerX: number,
    playerZ: number,
    level: number,
    fov: number,
    maxDist: number,
    horizonYOffset: number = 0,
    outTarget?: Float64Array
  ): { visibleCount: number; output: Float64Array } {
    const safeCount = Math.max(0, Math.min(pointCount, Math.floor(xyzInput.length / 3), MAX_BATCH_POINTS));
    const outLen = safeCount * 6;
    const output = outTarget && outTarget.length >= outLen ? outTarget : new Float64Array(outLen);

    if (safeCount === 0) {
      return { visibleCount: 0, output };
    }

    if (this.exports && this.f64View) {
      const inBase = BATCH_IN_OFFSET >>> 3;
      const outBase = BATCH_OUT_OFFSET >>> 3;
      this.f64View.set(xyzInput.subarray(0, safeCount * 3), inBase);
      const visibleCount = this.exports.project_batch_3d(
        BATCH_IN_OFFSET,
        BATCH_OUT_OFFSET,
        safeCount,
        playerX,
        playerZ,
        level,
        fov,
        maxDist,
        horizonYOffset
      );
      output.set(this.f64View.subarray(outBase, outBase + outLen), 0);
      return { visibleCount, output };
    }

    let visibleCount = 0;
    for (let i = 0; i < safeCount; i++) {
      const p = this.projectPoint(
        xyzInput[i * 3],
        xyzInput[i * 3 + 1],
        xyzInput[i * 3 + 2],
        playerX,
        playerZ,
        level,
        fov,
        maxDist,
        horizonYOffset
      );
      const o = i * 6;
      output[o] = p.screenX;
      output[o + 1] = p.screenY;
      output[o + 2] = p.perspective;
      output[o + 3] = p.depthZ;
      output[o + 4] = p.curveX;
      output[o + 5] = p.visible ? 1 : 0;
      if (p.visible) visibleCount++;
    }
    return { visibleCount, output };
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
    if (this.exports && this.f64View) {
      this.exports.compute_gait_pose_f64(
        phaseRad, amplitudePx, headBobMul, speedNorm,
        legSwingRad, airAtten, stumbleTimer, stumbleMax,
        GAIT_POSE_OUT
      );
      const base = GAIT_POSE_OUT >>> 3;
      return {
        headBob: this.f64View[base],
        bodySway: this.f64View[base + 1],
        legSwing: this.f64View[base + 2],
        stumbleWobble: this.f64View[base + 3]
      };
    }
    const clampedSpeed = Math.min(1.4, Math.max(0, speedNorm));
    const t = stumbleTimer > 0 ? (stumbleMax - stumbleTimer) / 10 : 0;
    return {
      headBob: Math.sin(phaseRad) * amplitudePx * headBobMul * clampedSpeed * airAtten,
      bodySway: Math.cos(phaseRad * 0.5) * (amplitudePx * 0.62) * headBobMul * clampedSpeed * airAtten,
      legSwing: Math.sin(phaseRad) * legSwingRad * 2.2 * (speedNorm > 0.005 ? airAtten : 0),
      stumbleWobble: stumbleTimer > 0 ? Math.exp(-0.8 * t) * Math.sin(t * 8) * 0.35 : 0
    };
  }
}

export const sharedPolyglotGraphicsWasm = new PolyglotGraphicsWasmKernel();
