import { CppFrameRingBuffer, executeWithStabilityGuard } from '../../../Engine/Assembly/C/C_Plus_Plus/General';

/**
 * C++-modeled Pose Exponential Smoother & RAII Rollback Guard
 */
export type CppPoseSample = {
  headBob: number;
  bodySway: number;
  legSwing: number;
};

export class CppPoseSmoother {
  private readonly history: CppFrameRingBuffer<CppPoseSample>;
  private current: CppPoseSample = { headBob: 0, bodySway: 0, legSwing: 0 };
  private readonly alpha: number;

  constructor(alpha: number = 0.45, historySize: number = 24) {
    this.alpha = Math.max(0.05, Math.min(1.0, alpha));
    this.history = new CppFrameRingBuffer<CppPoseSample>(historySize);
  }

  public smooth(targetHeadBob: number, targetBodySway: number, targetLegSwing: number): CppPoseSample {
    const candidate: CppPoseSample = { ...this.current };
    const guard = executeWithStabilityGuard(
      candidate,
      (pose) => {
        pose.headBob = pose.headBob + (targetHeadBob - pose.headBob) * this.alpha;
        pose.bodySway = pose.bodySway + (targetBodySway - pose.bodySway) * this.alpha;
        pose.legSwing = pose.legSwing + (targetLegSwing - pose.legSwing) * this.alpha;
      },
      (p) => Number.isFinite(p.headBob) && Number.isFinite(p.bodySway) && Number.isFinite(p.legSwing)
    );

    if (guard.ok) {
      this.current = candidate;
      this.history.push(candidate);
    }
    return this.current;
  }
}
