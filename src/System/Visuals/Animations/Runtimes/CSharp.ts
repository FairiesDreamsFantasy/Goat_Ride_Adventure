import { CSharpObjectPool } from '../../../Engine/Assembly/C/C_Sharp/General';

/**
 * C#-modeled Pooled Visual Pose Frame Allocator
 */
export interface VisualPoseFrame {
  headBob: number;
  bodySway: number;
  legSwing: number;
  leanRad: number;
  digest: number;
}

export class CSharpPoseFramePool {
  private readonly pool: CSharpObjectPool<VisualPoseFrame>;

  constructor() {
    this.pool = new CSharpObjectPool<VisualPoseFrame>(
      () => ({ headBob: 0, bodySway: 0, legSwing: 0, leanRad: 0, digest: 0 }),
      (p) => {
        p.headBob = 0;
        p.bodySway = 0;
        p.legSwing = 0;
        p.leanRad = 0;
        p.digest = 0;
      },
      8,
      64
    );
  }

  public rentPose(headBob: number, bodySway: number, legSwing: number, leanRad: number, digest: number): VisualPoseFrame {
    const item = this.pool.acquire();
    item.headBob = headBob;
    item.bodySway = bodySway;
    item.legSwing = legSwing;
    item.leanRad = leanRad;
    item.digest = digest;
    const copy = { ...item };
    this.pool.release(item);
    return copy;
  }
}
