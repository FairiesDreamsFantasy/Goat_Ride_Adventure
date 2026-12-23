import { GoChannel, GoContext, goDeferRecover } from '../../../Engine/Go/General';

/**
 * Go-modeled Concurrent AI Event & Opponent Evaluation Coordinator
 */
export interface GoAiTelemetryEvent {
  kind: 'lane' | 'speed' | 'jump' | 'crash';
  value: number;
  timestampMs: number;
}

export class GoAiCoordinator {
  private readonly eventChan: GoChannel<GoAiTelemetryEvent>;

  constructor(capacity: number = 64) {
    this.eventChan = new GoChannel<GoAiTelemetryEvent>(capacity, true);
  }

  public enqueue(kind: GoAiTelemetryEvent['kind'], value: number): boolean {
    return this.eventChan.trySend({
      kind,
      value: Number.isFinite(value) ? value : 0,
      timestampMs: typeof performance !== 'undefined' ? performance.now() : Date.now()
    }).sent;
  }

  public flushBatch(): GoAiTelemetryEvent[] {
    const { cancel } = GoContext.withTimeout(6);
    const result = goDeferRecover<GoAiTelemetryEvent[]>(
      () => this.eventChan.drain(),
      [],
      cancel
    );
    return result.value;
  }
}
