import { CSharpObjectPool, CSharpWatchdogTimer } from '../../../Engine/Assembly/C/C_Sharp/General';

/**
 * C#-modeled GPU Backing Surface Pool & iOS WebKit Jetsam VRAM Watchdog
 */
export interface CSharpSurfaceBudgetRecord {
  targetWidth: number;
  targetHeight: number;
  effectiveDpr: number;
  estimatedMb: number;
  cappedForJetsamSafety: boolean;
}

export class CSharpSurfacePoolGuard {
  private readonly pool: CSharpObjectPool<CSharpSurfaceBudgetRecord>;
  private readonly watchdog: CSharpWatchdogTimer;
  private readonly maxSurfaceMb: number;

  constructor(maxSurfaceMb: number = 24) {
    this.maxSurfaceMb = Math.max(8, maxSurfaceMb);
    this.watchdog = new CSharpWatchdogTimer(33.34, 8);
    this.pool = new CSharpObjectPool<CSharpSurfaceBudgetRecord>(
      () => ({
        targetWidth: 800,
        targetHeight: 500,
        effectiveDpr: 1,
        estimatedMb: 1.6,
        cappedForJetsamSafety: false
      }),
      (r) => {
        r.cappedForJetsamSafety = false;
      },
      4,
      32
    );
  }

  public enforceBudget(cssWidth: number, cssHeight: number, requestedDpr: number, timestampMs: number): CSharpSurfaceBudgetRecord {
    this.watchdog.sampleTick(timestampMs);
    const rec = this.pool.acquire();

    let safeDpr = Math.max(1, Math.min(2, Number.isFinite(requestedDpr) ? requestedDpr : 1));
    let w = Math.max(1, Math.floor(cssWidth * safeDpr));
    let h = Math.max(1, Math.floor(cssHeight * safeDpr));
    let capped = requestedDpr > 2;

    const maxBytes = this.maxSurfaceMb * 1024 * 1024;
    if (w * h * 4 > maxBytes) {
      const shrink = Math.sqrt(maxBytes / (w * h * 4));
      w = Math.max(1, Math.floor(w * shrink));
      h = Math.max(1, Math.floor(h * shrink));
      safeDpr = Math.max(1, safeDpr * shrink);
      capped = true;
    }

    rec.targetWidth = w;
    rec.targetHeight = h;
    rec.effectiveDpr = safeDpr;
    rec.estimatedMb = Number(((w * h * 4) / (1024 * 1024)).toFixed(2));
    rec.cappedForJetsamSafety = capped;

    const out = { ...rec };
    this.pool.release(rec);
    return out;
  }
}
