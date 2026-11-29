/**
 * System/Registry/Sound/BGM/General/index.tsx
 * Canonical BGM Track Modes, Overwhelming Ambient Policy & Scale Archetype Registry
 */

import {
  resolveAmbientDroneProfile,
  resolveBgmSynthesisProfile,
  type AmbientDroneProfile,
  type BgmSynthesisProfile,
  type BgmTrackMode,
} from '../../../../AI/In-Game/Category/Sound/BGM';

export type BgmScaleArchetype =
  | 'major_pentatonic'
  | 'minor_pentatonic'
  | 'dorian_folk'
  | 'phrygian_arid'
  | 'lydian_cosmos'
  | 'aeolian_deep';

export interface BgmTrackModeDescriptor {
  readonly id: BgmTrackMode;
  readonly label: string;
  readonly folder: string;
  readonly isDefault: boolean;
}

export interface BgmRegistrySpec {
  readonly defaultTrackMode: BgmTrackMode;
  readonly trackModes: ReadonlyArray<BgmTrackModeDescriptor>;
  readonly scaleArchetypes: ReadonlyArray<BgmScaleArchetype>;
  readonly overwhelmingAmbientMaxOscillators: number;
}

export const BGM_REGISTRY_SPEC: BgmRegistrySpec = {
  defaultTrackMode: 'original_procedural',
  trackModes: [
    {
      id: 'original_procedural',
      label: 'Original Procedural Ambient',
      folder: 'System/Sound/BGM/Original_Procedural_Track',
      isDefault: true,
    },
    {
      id: 'biome_synth',
      label: 'Biome Scale Synthesizer',
      folder: 'System/Sound/BGM/Biome_Scale_Synth_Track',
      isDefault: false,
    },
  ],
  scaleArchetypes: [
    'major_pentatonic',
    'minor_pentatonic',
    'dorian_folk',
    'phrygian_arid',
    'lydian_cosmos',
    'aeolian_deep',
  ],
  overwhelmingAmbientMaxOscillators: 6,
};

export function getRegisteredBgmProfile(
  environment: string,
  level: number = 1,
  mode: BgmTrackMode = BGM_REGISTRY_SPEC.defaultTrackMode
): BgmSynthesisProfile {
  return resolveBgmSynthesisProfile(environment, level, mode);
}

export function getRegisteredAmbientDroneProfile(
  level: number,
  environment: string,
  hasApiKey: boolean,
  rollSeed: number
): AmbientDroneProfile {
  return resolveAmbientDroneProfile(level, environment, hasApiKey, rollSeed);
}

export const REGISTRY_SOUND_BGM_DATA = {
  BGM_REGISTRY_SPEC,
  getRegisteredBgmProfile,
  getRegisteredAmbientDroneProfile,
};
