import { GoChannel, GoContext, goDeferRecover } from '../../../Engine/Go/General';

/**
 * Go-modeled Non-Blocking Audio & TTS Event Channel Coordinator
 */
export interface GoAudioEvent {
  channel: 'sfx' | 'bgm' | 'tts';
  action: string;
  timestampMs: number;
}

export class GoAudioDispatchPipeline {
  private readonly eventChan: GoChannel<GoAudioEvent>;
  private activeContext = GoContext.withCancel();

  constructor(capacity: number = 64) {
    this.eventChan = new GoChannel<GoAudioEvent>(capacity, true);
  }

  public dispatch(channel: GoAudioEvent['channel'], action: string): boolean {
    if (this.activeContext.ctx.isCancelled()) {
      this.activeContext = GoContext.withCancel();
    }
    return this.eventChan.trySend({
      channel,
      action,
      timestampMs: typeof performance !== 'undefined' ? performance.now() : Date.now()
    }).sent;
  }

  public cancelAll(): void {
    this.activeContext.cancel('audio pipeline reset');
    this.eventChan.drain();
  }

  public runSafeAudio<T>(fn: () => T, fallback: T): T {
    return goDeferRecover(fn, fallback).value;
  }
}
