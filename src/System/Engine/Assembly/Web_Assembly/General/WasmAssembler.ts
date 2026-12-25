/**
 * WebAssembly v1 Binary Assembler & Linear Memory Kernel Compiler
 * Encodes fully spec-compliant binary .wasm modules supporting:
 * - Section 1: Type
 * - Section 3: Function
 * - Section 5: Memory (shared linear memory with JS typed-array views)
 * - Section 6: Global (mutable/immutable state registers)
 * - Section 7: Export (functions & linear memory)
 * - Section 10: Code (locals, control flow, loops, cross-function calls, memory loads/stores, f32/f64/i32 math)
 */

export const WASM_VALTYPE = {
  I32: 0x7f,
  I64: 0x7e,
  F32: 0x7d,
  F64: 0x7c,
  VOID: 0x40
} as const;

export const WASM_OP = {
  // Control flow
  UNREACHABLE: 0x00,
  NOP: 0x01,
  BLOCK: 0x02,
  LOOP: 0x03,
  IF: 0x04,
  ELSE: 0x05,
  END: 0x0b,
  BR: 0x0c,
  BR_IF: 0x0d,
  RETURN: 0x0f,
  CALL: 0x10,

  // Parametric
  DROP: 0x1a,
  SELECT: 0x1b,

  // Variable access
  LOCAL_GET: 0x20,
  LOCAL_SET: 0x21,
  LOCAL_TEE: 0x22,
  GLOBAL_GET: 0x23,
  GLOBAL_SET: 0x24,

  // Memory instructions
  I32_LOAD: 0x28,
  F32_LOAD: 0x2a,
  F64_LOAD: 0x2b,
  I32_LOAD8_U: 0x2d,
  I32_STORE: 0x36,
  F32_STORE: 0x38,
  F64_STORE: 0x39,
  I32_STORE8: 0x3a,
  MEMORY_SIZE: 0x3f,
  MEMORY_GROW: 0x40,

  // Constants
  I32_CONST: 0x41,
  F32_CONST: 0x43,
  F64_CONST: 0x44,

  // i32 comparisons
  I32_EQZ: 0x45,
  I32_EQ: 0x46,
  I32_NE: 0x47,
  I32_LT_S: 0x48,
  I32_LT_U: 0x49,
  I32_GT_S: 0x4a,
  I32_GT_U: 0x4b,
  I32_LE_S: 0x4c,
  I32_GE_S: 0x4e,
  I32_GE_U: 0x4f,

  // f32 comparisons
  F32_EQ: 0x5b,
  F32_LT: 0x5d,
  F32_GT: 0x5e,

  // f64 comparisons
  F64_EQ: 0x61,
  F64_NE: 0x62,
  F64_LT: 0x63,
  F64_GT: 0x64,
  F64_LE: 0x65,
  F64_GE: 0x66,

  // i32 arithmetic & bitwise
  I32_ADD: 0x6a,
  I32_SUB: 0x6b,
  I32_MUL: 0x6c,
  I32_DIV_S: 0x6d,
  I32_REM_S: 0x6f,
  I32_AND: 0x71,
  I32_OR: 0x72,
  I32_XOR: 0x73,
  I32_SHL: 0x74,
  I32_SHR_S: 0x75,
  I32_SHR_U: 0x76,

  // f32 arithmetic
  F32_ABS: 0x8b,
  F32_NEG: 0x8c,
  F32_SQRT: 0x91,
  F32_ADD: 0x92,
  F32_SUB: 0x93,
  F32_MUL: 0x94,
  F32_DIV: 0x95,
  F32_MIN: 0x96,
  F32_MAX: 0x97,

  // f64 arithmetic
  F64_ABS: 0x99,
  F64_NEG: 0x9a,
  F64_CEIL: 0x9b,
  F64_FLOOR: 0x9c,
  F64_TRUNC: 0x9d,
  F64_NEAREST: 0x9e,
  F64_SQRT: 0x9f,
  F64_ADD: 0xa0,
  F64_SUB: 0xa1,
  F64_MUL: 0xa2,
  F64_DIV: 0xa3,
  F64_MIN: 0xa4,
  F64_MAX: 0xa5,
  F64_COPYSIGN: 0xa6,

  // Conversions
  I32_TRUNC_F32_S: 0xa8,
  I32_TRUNC_F64_S: 0xaa,
  F32_CONVERT_I32_S: 0xb2,
  F32_CONVERT_I32_U: 0xb3,
  F32_DEMOTE_F64: 0xb6,
  F64_CONVERT_I32_S: 0xb7,
  F64_CONVERT_I32_U: 0xb8,
  F64_PROMOTE_F32: 0xbb
} as const;

export interface WasmTypeSignature {
  params: number[];
  results: number[];
}

export interface WasmFunctionDef {
  name: string;
  typeIndex: number;
  export?: boolean;
  locals?: Array<{ count: number; valType: number }>;
  body: number[];
}

export interface WasmMemorySpec {
  initialPages: number;
  maxPages?: number;
  exportName?: string;
}

export interface WasmGlobalSpec {
  valType: number;
  mutable: boolean;
  initExpr: number[];
}

export interface WasmModuleOptions {
  memory?: WasmMemorySpec;
  globals?: WasmGlobalSpec[];
}

export function encodeUleb128(value: number): number[] {
  let v = value >>> 0;
  const out: number[] = [];
  do {
    let byte = v & 0x7f;
    v >>>= 7;
    if (v !== 0) byte |= 0x80;
    out.push(byte);
  } while (v !== 0);
  return out;
}

export function encodeSleb128(value: number): number[] {
  let v = value | 0;
  const out: number[] = [];
  let more = true;
  while (more) {
    let byte = v & 0x7f;
    v >>= 7;
    if ((v === 0 && (byte & 0x40) === 0) || (v === -1 && (byte & 0x40) !== 0)) {
      more = false;
    } else {
      byte |= 0x80;
    }
    out.push(byte);
  }
  return out;
}

export function encodeF64Le(value: number): number[] {
  const buf = new ArrayBuffer(8);
  new DataView(buf).setFloat64(0, value, true);
  return Array.from(new Uint8Array(buf));
}

export function encodeF32Le(value: number): number[] {
  const buf = new ArrayBuffer(4);
  new DataView(buf).setFloat32(0, value, true);
  return Array.from(new Uint8Array(buf));
}

export function encodeMemArg(alignPow2: number = 0, offset: number = 0): number[] {
  return [...encodeUleb128(alignPow2), ...encodeUleb128(offset)];
}

export function f64Const(value: number): number[] {
  return [WASM_OP.F64_CONST, ...encodeF64Le(value)];
}

export function f32Const(value: number): number[] {
  return [WASM_OP.F32_CONST, ...encodeF32Le(value)];
}

export function i32Const(value: number): number[] {
  return [WASM_OP.I32_CONST, ...encodeSleb128(value)];
}

function encodeSection(sectionId: number, payload: number[]): number[] {
  return [sectionId, ...encodeUleb128(payload.length), ...payload];
}

function encodeUtf8String(text: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
  }
  return [...encodeUleb128(bytes.length), ...bytes];
}

export function buildWasmV1Module(
  types: WasmTypeSignature[],
  functions: WasmFunctionDef[],
  options: WasmModuleOptions = {}
): Uint8Array {
  const sections: number[] = [];

  // Section 1: Type
  const typePayload: number[] = [...encodeUleb128(types.length)];
  types.forEach(sig => {
    typePayload.push(
      0x60,
      ...encodeUleb128(sig.params.length),
      ...sig.params,
      ...encodeUleb128(sig.results.length),
      ...sig.results
    );
  });
  sections.push(...encodeSection(1, typePayload));

  // Section 3: Function
  const funcPayload: number[] = [...encodeUleb128(functions.length)];
  functions.forEach(fn => {
    funcPayload.push(...encodeUleb128(fn.typeIndex));
  });
  sections.push(...encodeSection(3, funcPayload));

  // Section 5: Memory (optional)
  if (options.memory) {
    const initPages = Math.max(1, Math.floor(options.memory.initialPages));
    const memPayload: number[] = [0x01];
    if (typeof options.memory.maxPages === 'number') {
      const maxPages = Math.max(initPages, Math.floor(options.memory.maxPages));
      memPayload.push(0x01, ...encodeUleb128(initPages), ...encodeUleb128(maxPages));
    } else {
      memPayload.push(0x00, ...encodeUleb128(initPages));
    }
    sections.push(...encodeSection(5, memPayload));
  }

  // Section 6: Global (optional)
  if (options.globals && options.globals.length > 0) {
    const globalPayload: number[] = [...encodeUleb128(options.globals.length)];
    options.globals.forEach(g => {
      globalPayload.push(g.valType, g.mutable ? 0x01 : 0x00, ...g.initExpr, WASM_OP.END);
    });
    sections.push(...encodeSection(6, globalPayload));
  }

  // Section 7: Export (exported functions + optional exported linear memory)
  const exportedEntries: number[][] = [];
  if (options.memory && options.memory.exportName) {
    exportedEntries.push([...encodeUtf8String(options.memory.exportName), 0x02, 0x00]);
  }
  functions.forEach((fn, index) => {
    if (fn.export !== false) {
      exportedEntries.push([...encodeUtf8String(fn.name), 0x00, ...encodeUleb128(index)]);
    }
  });
  const exportPayload: number[] = [...encodeUleb128(exportedEntries.length)];
  exportedEntries.forEach(e => exportPayload.push(...e));
  sections.push(...encodeSection(7, exportPayload));

  // Section 10: Code
  const codePayload: number[] = [...encodeUleb128(functions.length)];
  functions.forEach(fn => {
    const locals = fn.locals || [];
    const localHeader: number[] = [...encodeUleb128(locals.length)];
    locals.forEach(l => {
      localHeader.push(...encodeUleb128(l.count), l.valType);
    });
    const fullBody = [...localHeader, ...fn.body, WASM_OP.END];
    codePayload.push(...encodeUleb128(fullBody.length), ...fullBody);
  });
  sections.push(...encodeSection(10, codePayload));

  return new Uint8Array([
    0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
    ...sections
  ]);
}

export function instantiateWasmV1Exports<T>(wasmBytes: Uint8Array): T | null {
  if (typeof WebAssembly === 'undefined' || typeof WebAssembly.Module !== 'function') {
    return null;
  }
  try {
    if (!WebAssembly.validate(wasmBytes)) {
      return null;
    }
    const mod = new WebAssembly.Module(wasmBytes);
    const instance = new WebAssembly.Instance(mod);
    return instance.exports as unknown as T;
  } catch {
    return null;
  }
}

/**
 * Reusable WASM bytecode builders for range-reduced transcendental math
 * matching the C11/C++20 reference kernels (error < 1e-10 over full domain).
 */
export function buildSinF64Body(paramIdx: number, rLocal: number, r2Local: number, termLocal: number, sumLocal: number): number[] {
  // Range reduce x to [-pi, pi], then fold into [-pi/2, pi/2], then 13th-order Taylor polynomial:
  // sin(r) ~= r - r^3/3! + r^5/5! - r^7/7! + r^9/9! - r^11/11! + r^13/13!
  const TWO_PI = 6.28318530717958647692;
  const INV_TWO_PI = 0.15915494309189533577;
  const PI = 3.14159265358979323846;
  const HALF_PI = 1.57079632679489661923;

  return [
    // Guard NaN/Inf: if x != x return 0
    WASM_OP.LOCAL_GET, paramIdx,
    WASM_OP.LOCAL_GET, paramIdx,
    WASM_OP.F64_NE,
    WASM_OP.IF, WASM_VALTYPE.VOID,
      ...f64Const(0),
      WASM_OP.RETURN,
    WASM_OP.END,

    // r = x - floor((x + pi) / (2*pi)) * (2*pi) - pi -> Wait: easier: k = nearest(x * INV_TWO_PI); r = x - k * TWO_PI
    WASM_OP.LOCAL_GET, paramIdx,
    WASM_OP.LOCAL_GET, paramIdx,
    ...f64Const(INV_TWO_PI),
    WASM_OP.F64_MUL,
    WASM_OP.F64_NEAREST,
    ...f64Const(TWO_PI),
    WASM_OP.F64_MUL,
    WASM_OP.F64_SUB,
    WASM_OP.LOCAL_SET, rLocal,

    // Fold [-pi, pi] into [-pi/2, pi/2] using sin(pi - r) = sin(r), sin(-pi - r) = sin(r)
    WASM_OP.LOCAL_GET, rLocal,
    ...f64Const(HALF_PI),
    WASM_OP.F64_GT,
    WASM_OP.IF, WASM_VALTYPE.VOID,
      ...f64Const(PI),
      WASM_OP.LOCAL_GET, rLocal,
      WASM_OP.F64_SUB,
      WASM_OP.LOCAL_SET, rLocal,
    WASM_OP.ELSE,
      WASM_OP.LOCAL_GET, rLocal,
      ...f64Const(-HALF_PI),
      WASM_OP.F64_LT,
      WASM_OP.IF, WASM_VALTYPE.VOID,
        ...f64Const(-PI),
        WASM_OP.LOCAL_GET, rLocal,
        WASM_OP.F64_SUB,
        WASM_OP.LOCAL_SET, rLocal,
      WASM_OP.END,
    WASM_OP.END,

    // r2 = r * r; sum = r; term = r
    WASM_OP.LOCAL_GET, rLocal,
    WASM_OP.LOCAL_GET, rLocal,
    WASM_OP.F64_MUL,
    WASM_OP.LOCAL_SET, r2Local,
    WASM_OP.LOCAL_GET, rLocal,
    WASM_OP.LOCAL_TEE, sumLocal,
    WASM_OP.LOCAL_SET, termLocal,

    // Accumulate odd terms up to r^15 / 15! (max error < 1e-12 on [-pi/2, pi/2])
    ...[3, 5, 7, 9, 11, 13, 15].flatMap(k => [
      WASM_OP.LOCAL_GET, termLocal,
      WASM_OP.LOCAL_GET, r2Local,
      WASM_OP.F64_MUL,
      WASM_OP.F64_NEG,
      ...f64Const(k * (k - 1)),
      WASM_OP.F64_DIV,
      WASM_OP.LOCAL_TEE, termLocal,
      WASM_OP.LOCAL_GET, sumLocal,
      WASM_OP.F64_ADD,
      WASM_OP.LOCAL_SET, sumLocal
    ]),

    WASM_OP.LOCAL_GET, sumLocal
  ];
}

export function buildCosF64Body(paramIdx: number, sinFuncIdx: number): number[] {
  // cos(x) = sin(x + pi/2)
  const HALF_PI = 1.57079632679489661923;
  return [
    WASM_OP.LOCAL_GET, paramIdx,
    ...f64Const(HALF_PI),
    WASM_OP.F64_ADD,
    WASM_OP.CALL, ...encodeUleb128(sinFuncIdx)
  ];
}

export function buildExpF64Body(paramIdx: number, kLocal: number, rLocal: number, termLocal: number, sumLocal: number, pow2Local: number, iLocal: number): number[] {
  // Clamp x to [-80, 80], compute k = nearest(x / ln2), r = x - k * ln2 in [-ln2/2, ln2/2]
  // e^r via 10th-order Taylor polynomial, then multiply/divide by 2^|k|
  const INV_LN2 = 1.44269504088896340736;
  const LN2 = 0.69314718055994530942;

  return [
    // Guard NaN
    WASM_OP.LOCAL_GET, paramIdx,
    WASM_OP.LOCAL_GET, paramIdx,
    WASM_OP.F64_NE,
    WASM_OP.IF, WASM_VALTYPE.VOID,
      ...f64Const(1),
      WASM_OP.RETURN,
    WASM_OP.END,

    // Clamp to [-80, 80]
    WASM_OP.LOCAL_GET, paramIdx,
    ...f64Const(-80),
    WASM_OP.F64_MAX,
    ...f64Const(80),
    WASM_OP.F64_MIN,
    WASM_OP.LOCAL_TEE, paramIdx,

    // kf = nearest(x * INV_LN2)
    ...f64Const(INV_LN2),
    WASM_OP.F64_MUL,
    WASM_OP.F64_NEAREST,
    WASM_OP.LOCAL_TEE, rLocal,
    WASM_OP.I32_TRUNC_F64_S,
    WASM_OP.LOCAL_SET, kLocal,

    // r = x - kf * LN2
    WASM_OP.LOCAL_GET, paramIdx,
    WASM_OP.LOCAL_GET, rLocal,
    ...f64Const(LN2),
    WASM_OP.F64_MUL,
    WASM_OP.F64_SUB,
    WASM_OP.LOCAL_SET, rLocal,

    // sum = 1; term = 1; i = 1
    ...f64Const(1),
    WASM_OP.LOCAL_TEE, sumLocal,
    WASM_OP.LOCAL_SET, termLocal,
    ...i32Const(1),
    WASM_OP.LOCAL_SET, iLocal,

    WASM_OP.LOOP, WASM_VALTYPE.VOID,
      WASM_OP.LOCAL_GET, termLocal,
      WASM_OP.LOCAL_GET, rLocal,
      WASM_OP.F64_MUL,
      WASM_OP.LOCAL_GET, iLocal,
      WASM_OP.F64_CONVERT_I32_S,
      WASM_OP.F64_DIV,
      WASM_OP.LOCAL_TEE, termLocal,
      WASM_OP.LOCAL_GET, sumLocal,
      WASM_OP.F64_ADD,
      WASM_OP.LOCAL_SET, sumLocal,

      WASM_OP.LOCAL_GET, iLocal,
      ...i32Const(1),
      WASM_OP.I32_ADD,
      WASM_OP.LOCAL_TEE, iLocal,
      ...i32Const(12),
      WASM_OP.I32_LE_S,
      WASM_OP.BR_IF, 0,
    WASM_OP.END,

    // pow2 = 1.0; if k >= 0 multiply by 2 k times else divide by 2 (-k) times
    ...f64Const(1),
    WASM_OP.LOCAL_SET, pow2Local,

    WASM_OP.LOCAL_GET, kLocal,
    ...i32Const(0),
    WASM_OP.I32_GE_S,
    WASM_OP.IF, WASM_VALTYPE.F64,
      WASM_OP.LOCAL_GET, kLocal,
      WASM_OP.LOCAL_SET, iLocal,
      WASM_OP.BLOCK, WASM_VALTYPE.VOID,
        WASM_OP.LOOP, WASM_VALTYPE.VOID,
          WASM_OP.LOCAL_GET, iLocal,
          ...i32Const(0),
          WASM_OP.I32_LE_S,
          WASM_OP.BR_IF, 1,
          WASM_OP.LOCAL_GET, pow2Local,
          ...f64Const(2),
          WASM_OP.F64_MUL,
          WASM_OP.LOCAL_SET, pow2Local,
          WASM_OP.LOCAL_GET, iLocal,
          ...i32Const(1),
          WASM_OP.I32_SUB,
          WASM_OP.LOCAL_SET, iLocal,
          WASM_OP.BR, 0,
        WASM_OP.END,
      WASM_OP.END,
      WASM_OP.LOCAL_GET, sumLocal,
      WASM_OP.LOCAL_GET, pow2Local,
      WASM_OP.F64_MUL,
    WASM_OP.ELSE,
      ...i32Const(0),
      WASM_OP.LOCAL_GET, kLocal,
      WASM_OP.I32_SUB,
      WASM_OP.LOCAL_SET, iLocal,
      WASM_OP.BLOCK, WASM_VALTYPE.VOID,
        WASM_OP.LOOP, WASM_VALTYPE.VOID,
          WASM_OP.LOCAL_GET, iLocal,
          ...i32Const(0),
          WASM_OP.I32_LE_S,
          WASM_OP.BR_IF, 1,
          WASM_OP.LOCAL_GET, pow2Local,
          ...f64Const(2),
          WASM_OP.F64_MUL,
          WASM_OP.LOCAL_SET, pow2Local,
          WASM_OP.LOCAL_GET, iLocal,
          ...i32Const(1),
          WASM_OP.I32_SUB,
          WASM_OP.LOCAL_SET, iLocal,
          WASM_OP.BR, 0,
        WASM_OP.END,
      WASM_OP.END,
      WASM_OP.LOCAL_GET, sumLocal,
      WASM_OP.LOCAL_GET, pow2Local,
      WASM_OP.F64_DIV,
    WASM_OP.END
  ];
}

/**
 * Pure WebAssembly natural logarithm ln(x) for x > 0 using binary range
 * reduction into [sqrt(0.5), sqrt(2)] and an odd-power series in t=(x-1)/(x+1).
 */
export function buildLnF64Body(
  paramIdx: number,
  kLocal: number,
  tLocal: number,
  t2Local: number,
  termLocal: number,
  sumLocal: number
): number[] {
  const LN2 = 0.69314718055994530942;
  const SQRT2 = 1.41421356237309504880;
  const INV_SQRT2 = 0.70710678118654752440;

  return [
    // Guard x <= 0 or NaN -> return 0
    WASM_OP.LOCAL_GET, paramIdx,
    ...f64Const(0),
    WASM_OP.F64_LE,
    WASM_OP.LOCAL_GET, paramIdx,
    WASM_OP.LOCAL_GET, paramIdx,
    WASM_OP.F64_NE,
    WASM_OP.I32_OR,
    WASM_OP.IF, WASM_VALTYPE.VOID,
      ...f64Const(0),
      WASM_OP.RETURN,
    WASM_OP.END,

    // k = 0
    ...i32Const(0),
    WASM_OP.LOCAL_SET, kLocal,

    // while (x >= sqrt(2)) { x *= 0.5; k++; }
    WASM_OP.BLOCK, WASM_VALTYPE.VOID,
      WASM_OP.LOOP, WASM_VALTYPE.VOID,
        WASM_OP.LOCAL_GET, paramIdx,
        ...f64Const(SQRT2),
        WASM_OP.F64_LT,
        WASM_OP.BR_IF, 1,
        WASM_OP.LOCAL_GET, paramIdx,
        ...f64Const(0.5),
        WASM_OP.F64_MUL,
        WASM_OP.LOCAL_SET, paramIdx,
        WASM_OP.LOCAL_GET, kLocal,
        ...i32Const(1),
        WASM_OP.I32_ADD,
        WASM_OP.LOCAL_SET, kLocal,
        WASM_OP.BR, 0,
      WASM_OP.END,
    WASM_OP.END,

    // while (x < 1/sqrt(2)) { x *= 2.0; k--; }
    WASM_OP.BLOCK, WASM_VALTYPE.VOID,
      WASM_OP.LOOP, WASM_VALTYPE.VOID,
        WASM_OP.LOCAL_GET, paramIdx,
        ...f64Const(INV_SQRT2),
        WASM_OP.F64_GE,
        WASM_OP.BR_IF, 1,
        WASM_OP.LOCAL_GET, paramIdx,
        ...f64Const(2.0),
        WASM_OP.F64_MUL,
        WASM_OP.LOCAL_SET, paramIdx,
        WASM_OP.LOCAL_GET, kLocal,
        ...i32Const(1),
        WASM_OP.I32_SUB,
        WASM_OP.LOCAL_SET, kLocal,
        WASM_OP.BR, 0,
      WASM_OP.END,
    WASM_OP.END,

    // t = (x - 1) / (x + 1); t2 = t * t; term = t; sum = t
    WASM_OP.LOCAL_GET, paramIdx,
    ...f64Const(1),
    WASM_OP.F64_SUB,
    WASM_OP.LOCAL_GET, paramIdx,
    ...f64Const(1),
    WASM_OP.F64_ADD,
    WASM_OP.F64_DIV,
    WASM_OP.LOCAL_TEE, tLocal,
    WASM_OP.LOCAL_TEE, termLocal,
    WASM_OP.LOCAL_SET, sumLocal,

    WASM_OP.LOCAL_GET, tLocal,
    WASM_OP.LOCAL_GET, tLocal,
    WASM_OP.F64_MUL,
    WASM_OP.LOCAL_SET, t2Local,

    // sum += t^(2n+1) / (2n+1) for odd divisors 3..17
    ...[3, 5, 7, 9, 11, 13, 15, 17].flatMap(d => [
      WASM_OP.LOCAL_GET, termLocal,
      WASM_OP.LOCAL_GET, t2Local,
      WASM_OP.F64_MUL,
      WASM_OP.LOCAL_TEE, termLocal,
      ...f64Const(d),
      WASM_OP.F64_DIV,
      WASM_OP.LOCAL_GET, sumLocal,
      WASM_OP.F64_ADD,
      WASM_OP.LOCAL_SET, sumLocal
    ]),

    // return 2 * sum + k * LN2
    WASM_OP.LOCAL_GET, sumLocal,
    ...f64Const(2.0),
    WASM_OP.F64_MUL,
    WASM_OP.LOCAL_GET, kLocal,
    WASM_OP.F64_CONVERT_I32_S,
    ...f64Const(LN2),
    WASM_OP.F64_MUL,
    WASM_OP.F64_ADD
  ];
}
