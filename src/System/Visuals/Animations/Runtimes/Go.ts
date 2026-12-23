import { GoChannel, GoContext, goDeferRecover } from '../../../Engine/Go/General';

/**
 * Go-modeled Render Stage Animation Pipeline Coordinator
 */
export type AnimationRenderStage =
  | 'background'
  | 'track'
  | 'obstacles'
  | 'opponents'
  | 'player_goat'
  | 'rider_overlay'
  | 'hud_overlay';

export interface GoAnimationPassRecord {
  stage: AnimationRenderStage;
  frameCount: number;
  headBob: number;
}

export class GoRenderPassScheduler {
  private readonly stageChan: GoChannel<GoAnimationPassRecord>;

  constructor() {
    this.stageChan = new GoChannel<GoAnimationPassRecord>(16, true);
  }

  public schedulePass(stage: AnimationRenderStage, frameCount: number, headBob: number): boolean {
    return this.stageChan.trySend({ stage, frameCount, headBob }).sent;
  }

  public flushPasses(): GoAnimationPassRecord[] {
    const { cancel } = GoContext.withTimeout(4);
    const out = goDeferRecover<GoAnimationPassRecord[]>(
      () => this.stageChan.drain(),
      [],
      cancel
    );
    return out.value;
  }
}
