/**
 * System/Registry/Sound/General/index.tsx
 * Unified Sound Registry Aggregator & Boot Verification
 */

export * from '../SFX';
export * from '../BGM';
export * from '../HD';

import { SFX_REGISTRY_SPEC } from '../SFX';
import { BGM_REGISTRY_SPEC } from '../BGM';
import { HD_AUDIO_REGISTRY_SPEC } from '../HD';

export interface SoundRegistryVerificationReport {
  valid: boolean;
  environmentCount: number;
  eqBandCount: number;
  trackModeCount: number;
  spatialFormatCount: number;
  issues: string[];
}

export function verifySoundRegistryIntegrity(): SoundRegistryVerificationReport {
  const issues: string[] = [];
  const envKeys = Object.keys(SFX_REGISTRY_SPEC.acousticEnvironments);

  for (const requiredEnv of ['cave', 'forest', 'mountain', 'city']) {
    if (!envKeys.includes(requiredEnv)) {
      issues.push(`Missing acoustic environment "${requiredEnv}" in Sound/SFX registry.`);
    }
  }
  if (SFX_REGISTRY_SPEC.eqBandCount < 9) {
    issues.push(`Expected at least 9 EQ bands, found ${SFX_REGISTRY_SPEC.eqBandCount}.`);
  }
  if (BGM_REGISTRY_SPEC.defaultTrackMode !== 'original_procedural') {
    issues.push('Default BGM mode must remain original_procedural.');
  }
  if (!HD_AUDIO_REGISTRY_SPEC.hdAudio || HD_AUDIO_REGISTRY_SPEC.dspConfig.sampleRate < 44100) {
    issues.push('HD audio sample rate must be >= 44100 Hz.');
  }

  return {
    valid: issues.length === 0,
    environmentCount: envKeys.length,
    eqBandCount: SFX_REGISTRY_SPEC.eqBandCount,
    trackModeCount: BGM_REGISTRY_SPEC.trackModes.length,
    spatialFormatCount: HD_AUDIO_REGISTRY_SPEC.supportedSpatialFormats.length,
    issues,
  };
}

export const REGISTRY_SOUND_GENERAL_DATA = {
  verifySoundRegistryIntegrity,
};
