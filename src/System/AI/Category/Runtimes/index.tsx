/**
 * System/AI/Category/Runtimes/index.tsx
 * Category-Level Multi-Runtime Arbitration (C, C++, C#, Rust, Go, R, WebAssembly)
 * Coordinates rider/category telemetry checks with the In-Game multi-runtime pipeline.
 */

export * from '../../In-Game/Runtimes';

import { sharedAiRuntimePipeline } from '../../In-Game/Runtimes';

export function evaluateCategoryRiderCalibration(riderHeightInches: number, speedMph: number) {
  const safeHeight = Number.isFinite(riderHeightInches) ? Math.max(36, Math.min(90, riderHeightInches)) : 66;
  const safeSpeed = Number.isFinite(speedMph) ? Math.max(0, speedMph) : 0;
  const threatBias = sharedAiRuntimePipeline.evaluateThreat(Math.max(120, 420 - safeHeight * 2), safeSpeed / 10, true);
  return {
    riderHeightInches: safeHeight,
    threatBias,
    wasmActive: sharedAiRuntimePipeline.isWasmActive()
  };
}
