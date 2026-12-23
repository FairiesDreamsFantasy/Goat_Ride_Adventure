import { GoChannel, GoContext, goDeferRecover } from '../../../Engine/Go/General';

/**
 * Go-modeled Non-Blocking Resize & Orientation Invalidation Pipeline
 */
export interface GoResizeEvent {
  width: number;
  height: number;
  dpr: number;
  timestampMs: number;
}

export class GoResizeScheduler {
  private readonly resizeChan: GoChannel<GoResizeEvent>;
  private lastEmittedMs: number = 0;

  constructor(capacity: number = 8) {
    this.resizeChan = new GoChannel<GoResizeEvent>(capacity, true);
  }

  public publishResize(event: GoResizeEvent): boolean {
    const res = this.resizeChan.trySend(event);
    return res.sent;
  }

  public consumeLatest(minDebounceMs: number = 16): GoResizeEvent | null {
    const { ctx, cancel } = GoContext.withTimeout(8);
    const outcome = goDeferRecover<GoResizeEvent | null>(
      () => {
        const items = this.resizeChan.drain();
        if (items.length === 0 || ctx.isCancelled()) return null;
        const latest = items[items.length - 1];
        if (latest.timestampMs - this.lastEmittedMs < minDebounceMs && items.length === 1) {
          return latest;
        }
        this.lastEmittedMs = latest.timestampMs;
        return latest;
      },
      null,
      cancel
    );
    return outcome.value;
  }
}
