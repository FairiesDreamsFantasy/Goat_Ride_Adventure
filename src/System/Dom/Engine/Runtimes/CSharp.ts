import { CSharpObjectPool, CSharpWatchdogTimer } from '../../../Engine/Assembly/C/C_Sharp/General';

/**
 * C#-modeled Pooled Viewport Plan & Resize Burst Watchdog
 */
export interface CSharpViewportRecord {
  width: number;
  height: number;
  dpr: number;
  isCompactLandscape: boolean;
  isPortrait: boolean;
}

export class CSharpDomEventPool {
  private readonly pool: CSharpObjectPool<CSharpViewportRecord>;
  private readonly watchdog: CSharpWatchdogTimer;

  constructor() {
    this.watchdog = new CSharpWatchdogTimer(50, 10);
    this.pool = new CSharpObjectPool<CSharpViewportRecord>(
      () => ({
        width: 1024,
        height: 768,
        dpr: 1,
        isCompactLandscape: false,
        isPortrait: false
      }),
      (r) => {
        r.isCompactLandscape = false;
        r.isPortrait = false;
      },
      4,
      24
    );
  }

  public buildPlan(width: number, height: number, dpr: number, nowMs: number): CSharpViewportRecord {
    this.watchdog.sampleTick(nowMs);
    const slot = this.pool.acquire();
    slot.width = width;
    slot.height = height;
    slot.dpr = dpr;
    slot.isPortrait = height > width;
    slot.isCompactLandscape = !slot.isPortrait && height <= 520;
    const copy = { ...slot };
    this.pool.release(slot);
    return copy;
  }
}
