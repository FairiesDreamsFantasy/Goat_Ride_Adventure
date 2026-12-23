/**
 * System/Sound/BGM/BGMManager.ts
 * Coordinates non-hardcoded BGM playback across dedicated track folders:
 * - Original_Procedural_Track (default — GitHub main pure ambient behavior, no ascending overlapping tones)
 * - Biome_Scale_Synth_Track (optional stepped harmonic synth driven by System/AI/In-Game/Category/Sound/BGM)
 */

import { OriginalProceduralTrackPlayer, TrackType } from './Original_Procedural_Track';
import { BiomeScaleSynthTrackPlayer } from './Biome_Scale_Synth_Track';
import { BgmTrackMode } from '../../AI/In-Game/Category/Sound/BGM';
import { sharedSoundRuntimePipeline } from '../DSP/Runtimes';

export type { TrackType, BgmTrackMode };

export class BGMManager {
  private static trackMode: BgmTrackMode = 'original_procedural';
  private static currentType: TrackType | null = null;
  private static currentLevel = 1;
  private static isPlaying = false;

  static getTrackMode(): BgmTrackMode {
    return this.trackMode;
  }

  static setTrackMode(mode: BgmTrackMode) {
    if (this.trackMode === mode) return;
    this.trackMode = mode;
    sharedSoundRuntimePipeline.dispatchBgmEvent(`mode:${mode}`);
    if (this.isPlaying && this.currentType) {
      const activeType = this.currentType;
      const activeLvl = this.currentLevel;
      this.stop();
      this.playTheme(activeType, activeLvl);
    }
  }

  static playTheme(type: TrackType, level: number = 1) {
    this.currentType = type;
    this.currentLevel = level;
    this.isPlaying = true;

    OriginalProceduralTrackPlayer.stop();
    BiomeScaleSynthTrackPlayer.stop();
    sharedSoundRuntimePipeline.dispatchBgmEvent(`play:${type}:L${level}`);

    if (this.trackMode === 'biome_synth') {
      BiomeScaleSynthTrackPlayer.playTheme(type, level);
    } else {
      OriginalProceduralTrackPlayer.playTheme(type);
    }
  }

  static setPaused(isPaused: boolean) {
    sharedSoundRuntimePipeline.dispatchBgmEvent(isPaused ? 'pause' : 'resume');
    OriginalProceduralTrackPlayer.setPaused(isPaused);
    BiomeScaleSynthTrackPlayer.setPaused(isPaused);
  }

  static stop() {
    sharedSoundRuntimePipeline.dispatchBgmEvent('stop');
    OriginalProceduralTrackPlayer.stop();
    BiomeScaleSynthTrackPlayer.stop();
    this.isPlaying = false;
  }
}
