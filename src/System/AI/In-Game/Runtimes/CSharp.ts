import { CSharpObjectPool, CSharpWatchdogTimer } from '../../../Engine/Assembly/C/C_Sharp/General';

/**
 * C#-modeled Pooled AI Decision & Telemetry Evaluation Cache
 */
export interface CSharpAiDecisionSnapshot {
  preferredLane: number;
  averageReactionDistance: number;
  playerStyle: 'aggressive' | 'steady' | 'cautious';
  cooperationFactor: number;
}

export class CSharpAiDecisionPool {
  private readonly pool: CSharpObjectPool<CSharpAiDecisionSnapshot>;
  private readonly watchdog: CSharpWatchdogTimer;

  constructor() {
    this.watchdog = new CSharpWatchdogTimer(40, 6);
    this.pool = new CSharpObjectPool<CSharpAiDecisionSnapshot>(
      () => ({
        preferredLane: 0,
        averageReactionDistance: 280,
        playerStyle: 'steady',
        cooperationFactor: 1
      }),
      (r) => {
        r.preferredLane = 0;
        r.averageReactionDistance = 280;
        r.playerStyle = 'steady';
        r.cooperationFactor = 1;
      },
      4,
      32
    );
  }

  public allocateModel(
    preferredLane: number,
    averageReactionDistance: number,
    playerStyle: 'aggressive' | 'steady' | 'cautious',
    cooperationFactor: number,
    nowMs: number
  ): CSharpAiDecisionSnapshot {
    this.watchdog.sampleTick(nowMs);
    const slot = this.pool.acquire();
    slot.preferredLane = preferredLane;
    slot.averageReactionDistance = averageReactionDistance;
    slot.playerStyle = playerStyle;
    slot.cooperationFactor = cooperationFactor;
    const copy = { ...slot };
    this.pool.release(slot);
    return copy;
  }
}
