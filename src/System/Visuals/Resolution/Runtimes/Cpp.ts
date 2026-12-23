import { CppFrameRingBuffer, executeWithStabilityGuard } from '../../../Engine/Assembly/C/C_Plus_Plus/General';

/**
 * C++-modeled Resolution Hysteresis Ring Cache & RAII Aspect Lock
 */
export type CppResolutionSnapshot = {
  cssWidth: number;
  cssHeight: number;
  dpr: number;
  aspectRatio: number;
};

export class CppResolutionCache {
  private readonly history: CppFrameRingBuffer<CppResolutionSnapshot>;
  private lastStable: CppResolutionSnapshot = {
    cssWidth: 800,
    cssHeight: 500,
    dpr: 1,
    aspectRatio: 1.6
  };

  constructor(capacity: number = 16) {
    this.history = new CppFrameRingBuffer<CppResolutionSnapshot>(capacity);
  }

  public stabilizeLayout(cssWidth: number, cssHeight: number, dpr: number): CppResolutionSnapshot {
    const draft: CppResolutionSnapshot = { ...this.lastStable };
    const guard = executeWithStabilityGuard(
      draft,
      (target) => {
        const w = Math.max(64, Math.min(8192, Number.isFinite(cssWidth) ? cssWidth : 800));
        const h = Math.max(64, Math.min(8192, Number.isFinite(cssHeight) ? cssHeight : 500));
        const d = Math.max(1, Math.min(2, Number.isFinite(dpr) ? dpr : 1));
        target.cssWidth = w;
        target.cssHeight = h;
        target.dpr = d;
        target.aspectRatio = w / h;
      },
      (cand) => Number.isFinite(cand.aspectRatio) && cand.aspectRatio > 0.05 && cand.aspectRatio < 20
    );

    if (guard.ok) {
      this.lastStable = draft;
      this.history.push(draft);
    }
    return this.lastStable;
  }

  public getHistoryCount(): number {
    return this.history.size();
  }
}
