import { CMemoryArena, fnv1aChecksum32 } from '../../../Engine/Assembly/C/General';

/**
 * C-modeled AI Feature Histogram & Obstacle Threat Bitmask Arena
 * Maintains an 8-lane visit frequency table inside a fixed Int32Array arena
 * and encodes upcoming 8-lane obstacle occupancy as an 8-bit hardware mask.
 */
export class CAiFeatureArena {
  private readonly arena: CMemoryArena;
  private readonly laneOffset: number;
  private readonly maskOffset: number;

  constructor() {
    this.arena = new CMemoryArena(1024);
    this.laneOffset = this.arena.callocAligned(8, 4);
    this.maskOffset = this.arena.callocAligned(4, 4);
  }

  public recordLaneVisit(lane: number): number {
    const idx = Math.max(0, Math.min(7, Math.round(lane) + 4));
    const next = this.arena.readI32(this.laneOffset, idx) + 1;
    this.arena.writeI32(this.laneOffset, idx, next);
    return next;
  }

  public getPreferredLane(): number {
    let bestIdx = 4;
    let bestVal = -1;
    for (let i = 0; i < 8; i++) {
      const val = this.arena.readI32(this.laneOffset, i);
      if (val > bestVal) {
        bestVal = val;
        bestIdx = i;
      }
    }
    return bestIdx - 4;
  }

  public encodeObstacleMask(occupiedLanes: number[]): number {
    let mask = 0;
    for (let i = 0; i < occupiedLanes.length; i++) {
      const bit = Math.max(0, Math.min(7, Math.round(occupiedLanes[i]) + 4));
      mask |= 1 << bit;
    }
    this.arena.writeI32(this.maskOffset, 0, mask);
    return mask;
  }

  public computeModelChecksum(): number {
    return fnv1aChecksum32(new Uint8Array([this.arena.readI32(this.maskOffset, 0) & 0xff, this.getPreferredLane() + 4]));
  }
}
