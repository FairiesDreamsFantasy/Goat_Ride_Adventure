import { CppFrameRingBuffer, executeWithStabilityGuard } from '../../../Engine/Assembly/C/C_Plus_Plus/General';

/**
 * C++-modeled DOM Focus History Ring Buffer & RAII Overflow Guard
 */
export type CppDomFocusEntry = {
  elementId: string | null;
  tagName: string | null;
  timestampMs: number;
};

export class CppFocusRingHistory {
  private readonly ring: CppFrameRingBuffer<CppDomFocusEntry>;

  constructor(capacity: number = 24) {
    this.ring = new CppFrameRingBuffer<CppDomFocusEntry>(capacity);
  }

  public push(entry: CppDomFocusEntry): void {
    const guardObj = { ...entry };
    const guard = executeWithStabilityGuard(
      guardObj,
      (e) => {
        e.timestampMs = Number.isFinite(e.timestampMs) ? e.timestampMs : Date.now();
      },
      (e) => Number.isFinite(e.timestampMs)
    );
    if (guard.ok) {
      this.ring.push(guardObj);
    }
  }

  public list(): CppDomFocusEntry[] {
    return this.ring.toArray();
  }
}
