import { GoChannel, GoContext, goDeferRecover } from '../../../Engine/Go/General';

/**
 * Go-modeled Non-Blocking Focus Handoff & Screen Transition Channel Coordinator
 */
export interface GoDomAction {
  type: 'screen_change' | 'focus_stage' | 'release_toolbar';
  targetId: string;
  timestampMs: number;
}

export class GoDomEventCoordinator {
  private readonly actionChan: GoChannel<GoDomAction>;

  constructor() {
    this.actionChan = new GoChannel<GoDomAction>(16, true);
  }

  public sendAction(type: GoDomAction['type'], targetId: string): boolean {
    return this.actionChan.trySend({
      type,
      targetId,
      timestampMs: typeof performance !== 'undefined' ? performance.now() : Date.now()
    }).sent;
  }

  public drainActions(): GoDomAction[] {
    const { cancel } = GoContext.withTimeout(4);
    const res = goDeferRecover<GoDomAction[]>(
      () => this.actionChan.drain(),
      [],
      cancel
    );
    return res.value;
  }
}
