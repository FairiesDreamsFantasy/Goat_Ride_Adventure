/**
 * System/Registry/Sound/HD/General/index.tsx
 * High-Definition Audio, Spatial Format & DSP Buffer Registry
 */

import { SoundSystem } from '../../../../Sound/SoundSystem';
import { DEFAULT_DSP_CONFIG, type DSPConfig } from '../../../../Sound/DSP/General';

export interface HdAudioRegistrySpec {
  readonly surroundSound: boolean;
  readonly hdAudio: boolean;
  readonly threeDAudio: boolean;
  readonly supportedSpatialFormats: ReadonlyArray<string>;
  readonly supportedSoundCards: ReadonlyArray<string>;
  readonly dspConfig: DSPConfig;
  readonly nyquistFrequencyHz: number;
  readonly bufferLatencyMs: number;
}

export const HD_AUDIO_REGISTRY_SPEC: HdAudioRegistrySpec = {
  surroundSound: SoundSystem.surroundSound,
  hdAudio: SoundSystem.hdAudio,
  threeDAudio: SoundSystem.threeDAudio,
  supportedSpatialFormats: [...SoundSystem.majorSoundSystems],
  supportedSoundCards: [...SoundSystem.soundCards],
  dspConfig: DEFAULT_DSP_CONFIG,
  nyquistFrequencyHz: DEFAULT_DSP_CONFIG.sampleRate / 2,
  bufferLatencyMs: Number(
    ((DEFAULT_DSP_CONFIG.bufferSize / DEFAULT_DSP_CONFIG.sampleRate) * 1000).toFixed(2)
  ),
};

export function getHdAudioCapabilities(): HdAudioRegistrySpec {
  return HD_AUDIO_REGISTRY_SPEC;
}

export const REGISTRY_SOUND_HD_DATA = {
  HD_AUDIO_REGISTRY_SPEC,
  getHdAudioCapabilities,
};
