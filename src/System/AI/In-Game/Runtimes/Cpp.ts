import { CppFrameRingBuffer, executeWithStabilityGuard } from '../../../Engine/Assembly/C/C_Plus_Plus/General';

/**
 * C++-modeled AI Reaction & Speed Sliding Window + RAII Decision Guard
 */
export interface CppAiTelemetrySample {
  reactionDistance: number;
  speed: number;
}

export class CppAiTelemetryWindow {
  private readonly distanceRing: CppFrameRingBuffer<number>;
  private readonly speedRing: CppFrameRingBuffer<number>;

  constructor(capacity: number = 64) {
    this.distanceRing = new CppFrameRingBuffer<number>(capacity);
    this.speedRing = new CppFrameRingBuffer<number>(capacity);
  }

  public pushReactionDistance(dist: number): void {
    const box = { value: dist };
    const guard = executeWithStabilityGuard(
      box,
      (b) => {
        if (!Number.isFinite(b.value) || b.value <= 50 || b.value >= 1000) {
          throw new RangeError('Out-of-range reaction sample');
        }
      },
      (b) => Number.isFinite(b.value)
    );
    if (guard.ok) {
      this.distanceRing.push(box.value);
    }
  }

  public pushSpeed(speed: number): void {
    if (Number.isFinite(speed) && speed >= 0 && speed <= 100) {
      this.speedRing.push(speed);
    }
  }

  public getDistances(): number[] {
    return this.distanceRing.toArray();
  }

  public getSpeeds(): number[] {
    return this.speedRing.toArray();
  }
}
