import { CMemoryArena, fnv1aChecksum32, sanitizeIeee754Scalar } from '../../../Engine/Assembly/C/General';

/**
 * C-modeled Resolution Surface Memory Arena
 * Aligns 2D canvas backing stores to 16-byte / 64-byte hardware cache boundaries
 * and calculates exact RGBA8 VRAM footprint for GPU surface allocation.
 */
export interface CAlignedSurfaceLayout {
  alignedWidth: number;
  alignedHeight: number;
  strideBytes: number;
  vramBytes: number;
  checksum: number;
}

export class CResolutionSurfaceArena {
  private readonly arena: CMemoryArena;
  private readonly offset: number;

  constructor() {
    this.arena = new CMemoryArena(1024);
    this.offset = this.arena.callocAligned(8, 8);
  }

  public alignSurface(rawWidth: number, rawHeight: number, alignmentPx: number = 8): CAlignedSurfaceLayout {
    const cleanW = Math.max(1, Math.round(sanitizeIeee754Scalar(rawWidth, 800, 1, 8192)));
    const cleanH = Math.max(1, Math.round(sanitizeIeee754Scalar(rawHeight, 500, 1, 8192)));
    const align = Math.max(1, Math.trunc(alignmentPx));

    const alignedWidth = Math.ceil(cleanW / align) * align;
    const alignedHeight = Math.ceil(cleanH / align) * align;
    const strideBytes = Math.ceil((alignedWidth * 4) / 64) * 64;
    const vramBytes = strideBytes * alignedHeight;

    this.arena.writeI32(this.offset, 0, alignedWidth);
    this.arena.writeI32(this.offset, 1, alignedHeight);
    this.arena.writeI32(this.offset, 2, strideBytes);
    this.arena.writeI32(this.offset, 3, vramBytes);

    const bytes = new Uint8Array([
      alignedWidth & 0xff,
      (alignedWidth >> 8) & 0xff,
      alignedHeight & 0xff,
      (alignedHeight >> 8) & 0xff
    ]);
    return {
      alignedWidth,
      alignedHeight,
      strideBytes,
      vramBytes,
      checksum: fnv1aChecksum32(bytes)
    };
  }
}
