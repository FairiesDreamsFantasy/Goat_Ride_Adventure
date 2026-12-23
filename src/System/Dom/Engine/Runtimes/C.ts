import { CMemoryArena, fnv1aChecksum32, sanitizeIeee754Scalar } from '../../../Engine/Assembly/C/General';

/**
 * C-modeled DOM Viewport Metrics & Scroll-Guard Bitmask Arena
 */
export class CDomViewportArena {
  private readonly arena: CMemoryArena;
  private readonly metricsOffset: number;
  private readonly maskOffset: number;

  constructor() {
    this.arena = new CMemoryArena(1024);
    this.metricsOffset = this.arena.callocAligned(6, 8);
    this.maskOffset = this.arena.callocAligned(4, 4);
  }

  public storeViewport(width: number, height: number, dpr: number, isPortrait: boolean, activeLockCount: number): number {
    const cleanW = sanitizeIeee754Scalar(width, 1024, 1, 16384);
    const cleanH = sanitizeIeee754Scalar(height, 768, 1, 16384);
    const cleanDpr = sanitizeIeee754Scalar(dpr, 1, 1, 2);
    const aspect = cleanW / Math.max(1, cleanH);

    this.arena.writeF64(this.metricsOffset, 0, cleanW);
    this.arena.writeF64(this.metricsOffset, 1, cleanH);
    this.arena.writeF64(this.metricsOffset, 2, cleanDpr);
    this.arena.writeF64(this.metricsOffset, 3, aspect);
    this.arena.writeI32(this.maskOffset, 0, (isPortrait ? 1 : 0) | ((activeLockCount & 0xff) << 1));

    const bytes = new Uint8Array([
      Math.round(cleanW) & 0xff,
      Math.round(cleanH) & 0xff,
      isPortrait ? 1 : 0,
      activeLockCount & 0xff
    ]);
    return fnv1aChecksum32(bytes);
  }

  public readMetrics(): { width: number; height: number; dpr: number; aspect: number; flags: number } {
    return {
      width: this.arena.readF64(this.metricsOffset, 0),
      height: this.arena.readF64(this.metricsOffset, 1),
      dpr: this.arena.readF64(this.metricsOffset, 2),
      aspect: this.arena.readF64(this.metricsOffset, 3),
      flags: this.arena.readI32(this.maskOffset, 0)
    };
  }
}
