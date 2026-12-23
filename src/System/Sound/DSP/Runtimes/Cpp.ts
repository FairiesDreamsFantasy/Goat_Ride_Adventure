import { CppFrameRingBuffer, executeWithStabilityGuard } from '../../../Engine/Assembly/C/C_Plus_Plus/General';

/**
 * C++-modeled Audio Voice Onset Ring Buffer & Gain Ramp Smoother
 */
export type CppVoiceOnset = {
  tag: string;
  timeSec: number;
  gain: number;
};

export class CppVoiceRingScheduler {
  private readonly onsets: CppFrameRingBuffer<CppVoiceOnset>;
  private smoothedGain: number = 0.95;

  constructor(capacity: number = 48) {
    this.onsets = new CppFrameRingBuffer<CppVoiceOnset>(capacity);
  }

  public registerVoice(tag: string, timeSec: number, gain: number): CppVoiceOnset {
    const entry: CppVoiceOnset = { tag, timeSec, gain };
    const guard = executeWithStabilityGuard(
      entry,
      (e) => {
        e.timeSec = Number.isFinite(e.timeSec) ? Math.max(0, e.timeSec) : 0;
        e.gain = Number.isFinite(e.gain) ? Math.max(0.0001, Math.min(1, e.gain)) : 0.1;
      },
      (e) => Number.isFinite(e.timeSec) && Number.isFinite(e.gain)
    );
    if (guard.ok) {
      this.onsets.push(entry);
      this.smoothedGain = this.smoothedGain * 0.8 + entry.gain * 0.2;
    }
    return entry;
  }

  public countActiveSince(cutoffTimeSec: number): number {
    const all = this.onsets.toArray();
    let active = 0;
    for (let i = 0; i < all.length; i++) {
      if (all[i].timeSec >= cutoffTimeSec) active++;
    }
    return active;
  }
}
