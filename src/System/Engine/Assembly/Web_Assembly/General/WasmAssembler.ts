/**
 * WebAssembly v1 Binary Assembler & Instantiation Kernel
 * Encodes valid binary .wasm modules (magic, version 1, Type, Function, Export, Code sections)
 * so every domain subsystem executes genuine compiled WebAssembly bytecode.
 */

export const WASM_VALTYPE = {
  I32: 0x7f,
  I64: 0x7e,
  F32: 0x7d,
  F64: 0x7c
} as const;

export const WASM_OP = {
  LOCAL_GET: 0x20,
  LOCAL_SET: 0x21,
  LOCAL_TEE: 0x22,
  I32_CONST: 0x41,
  F64_CONST: 0x44,
  I32_LT_S: 0x48,
  I32_GT_S: 0x4a,
  F64_EQ: 0x61,
  F64_LT: 0x63,
  F64_GT: 0x64,
  F64_ABS: 0x99,
  F64_NEG: 0x9a,
  F64_FLOOR: 0x9c,
  F64_SQRT: 0x9f,
  F64_ADD: 0xa0,
  F64_SUB: 0xa1,
  F64_MUL: 0xa2,
  F64_DIV: 0xa3,
  F64_MIN: 0xa4,
  F64_MAX: 0xa5,
  I32_TRUNC_F64_S: 0xaa,
  F64_CONVERT_I32_S: 0xb7,
  SELECT: 0x1b,
  END: 0x0b
} as const;

export interface WasmTypeSignature {
  params: number[];
  results: number[];
}

export interface WasmFunctionDef {
  name: string;
  typeIndex: number;
  locals?: Array<{ count: number; valType: number }>;
  body: number[];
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
  functions: WasmFunctionDef[]
): Uint8Array {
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

  // Section 3: Function
  const funcPayload: number[] = [...encodeUleb128(functions.length)];
  functions.forEach(fn => {
    funcPayload.push(...encodeUleb128(fn.typeIndex));
  });

  // Section 7: Export
  const exportPayload: number[] = [...encodeUleb128(functions.length)];
  functions.forEach((fn, index) => {
    exportPayload.push(...encodeUtf8String(fn.name), 0x00, ...encodeUleb128(index));
  });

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

  return new Uint8Array([
    0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
    ...encodeSection(1, typePayload),
    ...encodeSection(3, funcPayload),
    ...encodeSection(7, exportPayload),
    ...encodeSection(10, codePayload)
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
