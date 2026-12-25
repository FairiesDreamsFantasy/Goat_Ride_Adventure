/**
 * System/Engine/Science/Acoustics/ReverberationEngine.ts
 * Scientific acoustic reverberation calculator using Sabine's formula (RT60)
 * and environmental absorption coefficients for Cave, Forest, Mountain, and City.
 */

import { sharedPolyglotSoundWasm } from '../../Assembly/Web_Assembly/General/PolyglotSoundWasm';

export interface AcousticEnvironmentConfig {
  name: string;
  absorptionCoefficient: number;
  roomVolumeM3: number;
  surfaceAreaM2: number;
  rt60DecaySec: number;
  highFrequencyDampening: number;
  reflectionDelayMs: number;
}

export const ACOUSTIC_ENVIRONMENTS: Record<string, AcousticEnvironmentConfig> = {
  cave: {
    name: 'Subterranean Cave',
    absorptionCoefficient: 0.08,
    roomVolumeM3: 15000.0,
    surfaceAreaM2: 3200.0,
    rt60DecaySec: 3.4,
    highFrequencyDampening: 0.18,
    reflectionDelayMs: 310
  },
  forest: {
    name: 'Primeval Jungle Forest',
    absorptionCoefficient: 0.68,
    roomVolumeM3: 50000.0,
    surfaceAreaM2: 12000.0,
    rt60DecaySec: 0.65,
    highFrequencyDampening: 0.72,
    reflectionDelayMs: 95
  },
  mountain: {
    name: 'Alpine Mountain Pass',
    absorptionCoefficient: 0.35,
    roomVolumeM3: 100000.0,
    surfaceAreaM2: 25000.0,
    rt60DecaySec: 1.4,
    highFrequencyDampening: 0.28,
    reflectionDelayMs: 180
  },
  city: {
    name: 'Cyber City Canyon',
    absorptionCoefficient: 0.15,
    roomVolumeM3: 30000.0,
    surfaceAreaM2: 8500.0,
    rt60DecaySec: 2.1,
    highFrequencyDampening: 0.45,
    reflectionDelayMs: 220
  }
};

/**
 * Calculates Sabine's reverberation time RT60 (in seconds)
 * RT60 = (0.161 * V) / (S * alpha)
 */
export function calculateSabineRT60(volumeM3: number, surfaceAreaM2: number, absorptionAlpha: number): number {
  if (!Number.isFinite(surfaceAreaM2) || surfaceAreaM2 <= 0) return 1.0;
  return sharedPolyglotSoundWasm.sabineRT60(volumeM3, surfaceAreaM2, absorptionAlpha);
}

/**
 * Resolves acoustic environment configuration by key or biome name.
 */
export function getAcousticEnvironment(key: string): AcousticEnvironmentConfig {
  return ACOUSTIC_ENVIRONMENTS[key] || ACOUSTIC_ENVIRONMENTS.mountain;
}

export const REVERBERATION_ENGINE_DATA = {
  ACOUSTIC_ENVIRONMENTS,
  calculateSabineRT60,
  getAcousticEnvironment
};

export default REVERBERATION_ENGINE_DATA;
