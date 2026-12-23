import { CMemoryArena, fnv1aChecksum32, sanitizeIeee754Scalar } from '../../../Engine/Assembly/C/General';

/**
 * C-modeled Biomechanical Pose Transform Arena
 * Stores contiguous IEEE-754 pose vectors [headBob, bodySway, legSwing, leanRad]
 * without per-frame heap object allocations.
 */
export class CAnimationPoseArena {
  private readonly arena: CMemoryArena;
  private readonly offset: number;
  private readonly maxEntities: number;

  constructor(maxEntities: number = 16) {
    this.maxEntities = Math.max(1, maxEntities);
    this.arena = new CMemoryArena(this.maxEntities * 32 + 64);
    this.offset = this.arena.callocAligned(this.maxEntities * 4, 8);
  }

  public writePose(slotIndex: number, headBob: number, bodySway: number, legSwing: number, leanRad: number): number {
    const idx = Math.max(0, Math.min(this.maxEntities - 1, Math.trunc(slotIndex))) * 4;
    this.arena.writeF64(this.offset, idx + 0, sanitizeIeee754Scalar(headBob, 0, -64, 64));
    this.arena.writeF64(this.offset, idx + 1, sanitizeIeee754Scalar(bodySway, 0, -64, 64));
    this.arena.writeF64(this.offset, idx + 2, sanitizeIeee754Scalar(legSwing, 0, -Math.PI, Math.PI));
    this.arena.writeF64(this.offset, idx + 3, sanitizeIeee754Scalar(leanRad, 0, -0.75, 0.75));
    return this.arena.computeArenaChecksum(this.offset + this.maxEntities * 32);
  }

  public readPose(slotIndex: number): { headBob: number; bodySway: number; legSwing: number; leanRad: number } {
    const idx = Math.max(0, Math.min(this.maxEntities - 1, Math.trunc(slotIndex))) * 4;
    return {
      headBob: this.arena.readF64(this.offset, idx + 0),
      bodySway: this.arena.readF64(this.offset, idx + 1),
      legSwing: this.arena.readF64(this.offset, idx + 2),
      leanRad: this.arena.readF64(this.offset, idx + 3)
    };
  }

  public computePoseTag(slotIndex: number): number {
    const p = this.readPose(slotIndex);
    const buf = new Float64Array([p.headBob, p.bodySway, p.legSwing, p.leanRad]);
    return fnv1aChecksum32(new Uint8Array(buf.buffer));
  }
}
