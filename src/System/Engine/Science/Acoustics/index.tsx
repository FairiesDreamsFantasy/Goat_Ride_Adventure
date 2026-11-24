/**
 * System/Engine/Science/Acoustics/index.tsx
 * Acoustics Sub-Engine Entry Point
 * Unifies Sabine reverberation, wave propagation physics, binaural spatial panning,
 * and rhythm gallop acoustics.
 */

export * from './ReverberationEngine';
export * from './WavePropagation';
export * from './BinauralPanner';
export * from './GallopAcoustics';
export * from './General';

import { REVERBERATION_ENGINE_DATA } from './ReverberationEngine';
import { WAVE_PROPAGATION_DATA } from './WavePropagation';
import { BINAURAL_PANNER_DATA } from './BinauralPanner';
import { GALLOP_ACOUSTICS_DATA } from './GallopAcoustics';
import { GENERAL_ACOUSTICS_DATA } from './General';

export const ACOUSTICS_ENGINE_DATA = {
  Reverberation: REVERBERATION_ENGINE_DATA,
  WavePropagation: WAVE_PROPAGATION_DATA,
  BinauralPanner: BINAURAL_PANNER_DATA,
  GallopAcoustics: GALLOP_ACOUSTICS_DATA,
  General: GENERAL_ACOUSTICS_DATA
};

export default ACOUSTICS_ENGINE_DATA;
