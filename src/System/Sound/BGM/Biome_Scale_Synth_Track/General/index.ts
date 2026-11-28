/**
 * Biome Scale Synth Track
 * System/Sound/BGM/Biome_Scale_Synth_Track/General/index.ts
 *
 * Preserves the stepped synthesizer track in its own dedicated directory,
 * driven non-hardcoded by System/AI/In-Game/Category/Sound/BGM.
 */

import { SFXManager } from '../../../SFX/SFXManager';
import { resolveBgmSynthesisProfile } from '../../../../AI/In-Game/Category/Sound/BGM';

export class BiomeScaleSynthTrackPlayer {
  private static loopTimer: ReturnType<typeof setInterval> | null = null;
  private static stepIndex = 0;
  private static currentType: string | null = null;
  private static currentLevel = 1;
  private static paused = false;

  static playTheme(type: string, level: number = 1): void {
    if (this.currentType === type && this.currentLevel === level && this.loopTimer) {
      return;
    }
    this.stop();
    this.currentType = type;
    this.currentLevel = level;
    this.stepIndex = 0;
    this.paused = false;

    const cfg = resolveBgmSynthesisProfile(type, level, 'biome_synth');
    this.loopTimer = setInterval(() => {
      if (this.paused || typeof document === 'undefined' || document.hidden) return;
      try {
        const ctx = SFXManager.getContext();
        if (ctx.state !== 'running') return;
        const masterOut = SFXManager.getMasterOutput();
        const now = ctx.currentTime;
        const freq = cfg.notes[this.stepIndex % cfg.notes.length];
        this.stepIndex++;

        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = cfg.wave;
        osc.frequency.setValueAtTime(freq, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(cfg.filterCutoffHz, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(cfg.gainPeak, now + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + (cfg.tempoMs / 1000) * 0.9);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(masterOut);

        osc.start(now);
        osc.stop(now + (cfg.tempoMs / 1000) * 0.95);
      } catch {
        // AudioContext might not be resumed before user interaction
      }
    }, cfg.tempoMs);
  }

  static setPaused(isPaused: boolean): void {
    this.paused = isPaused;
  }

  static stop(): void {
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    this.currentType = null;
  }
}
