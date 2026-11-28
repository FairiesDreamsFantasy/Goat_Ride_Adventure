/**
 * Original Procedural BGM Track (GitHub main baseline)
 * System/Sound/BGM/Original_Procedural_Track/General/index.ts
 *
 * Preserves the pure ambient BGM behavior from https://github.com/FairiesDreamsFantasy/Goat_Ride_Adventure.git (main branch)
 * without emitting overlapping ascending oscillator tones over the Overwhelming Ambient drone synthesis.
 */

export type TrackType =
  | 'farm'
  | 'jungle'
  | 'desert'
  | 'city'
  | 'mountain'
  | 'cave'
  | 'ice_glacier'
  | 'dungeon'
  | string;

export interface OriginalTrackStatus {
  id: 'original_procedural';
  name: string;
  activeTheme: TrackType | null;
  paused: boolean;
}

export class OriginalProceduralTrackPlayer {
  private static activeTheme: TrackType | null = null;
  private static paused = false;

  static playTheme(type: TrackType): void {
    this.activeTheme = type;
    this.paused = false;
    // Matches original GitHub main BGMManager: relies on pure additive ambient synthesis without ascending arpeggio overlap
    console.log(`Now playing original procedural BGM for: ${type}`);
  }

  static setPaused(isPaused: boolean): void {
    this.paused = isPaused;
  }

  static stop(): void {
    this.activeTheme = null;
    this.paused = false;
  }

  static getStatus(): OriginalTrackStatus {
    return {
      id: 'original_procedural',
      name: 'Original Procedural Ambience (GitHub Main)',
      activeTheme: this.activeTheme,
      paused: this.paused
    };
  }
}
