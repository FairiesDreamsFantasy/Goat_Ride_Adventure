import { CSharpObjectPool, CSharpWatchdogTimer } from '../../../Engine/Assembly/C/C_Sharp/General';

/**
 * C#-modeled Web Audio Voice Pool & iOS Polyphony Budget Watchdog
 */
export interface CSharpVoiceDescriptor {
  kind: 'gallop' | 'bleat' | 'ambient' | 'obstacle' | 'ui';
  frequencyHz: number;
  pan: number;
  gain: number;
}

export class CSharpAudioVoicePool {
  private readonly pool: CSharpObjectPool<CSharpVoiceDescriptor>;
  private readonly watchdog: CSharpWatchdogTimer;
  private activeVoiceCount: number = 0;
  private readonly maxConcurrentVoices: number;

  constructor(maxConcurrentVoices: number = 36) {
    this.maxConcurrentVoices = Math.max(8, maxConcurrentVoices);
    this.watchdog = new CSharpWatchdogTimer(25, 12);
    this.pool = new CSharpObjectPool<CSharpVoiceDescriptor>(
      () => ({ kind: 'ui', frequencyHz: 440, pan: 0, gain: 0.2 }),
      (v) => {
        v.frequencyHz = 440;
        v.pan = 0;
        v.gain = 0.2;
      },
      8,
      48
    );
  }

  public tryAllocateVoice(
    kind: CSharpVoiceDescriptor['kind'],
    frequencyHz: number,
    pan: number,
    gain: number
  ): { allowed: boolean; descriptor: CSharpVoiceDescriptor } {
    this.watchdog.sampleTick(typeof performance !== 'undefined' ? performance.now() : Date.now());
    const slot = this.pool.acquire();
    slot.kind = kind;
    slot.frequencyHz = frequencyHz;
    slot.pan = pan;
    slot.gain = gain;
    const allowed = this.activeVoiceCount < this.maxConcurrentVoices;
    if (allowed) {
      this.activeVoiceCount++;
    }
    const copy = { ...slot };
    this.pool.release(slot);
    return { allowed, descriptor: copy };
  }

  public releaseVoice(): void {
    if (this.activeVoiceCount > 0) {
      this.activeVoiceCount--;
    }
  }

  public getActiveVoiceCount(): number {
    return this.activeVoiceCount;
  }
}
