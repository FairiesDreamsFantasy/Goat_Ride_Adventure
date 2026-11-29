/**
 * System/Registry/Sound/SFX/General/index.tsx
 * Canonical SFX Acoustics, Sabine Reverberation, Spatial Panner & EQ Registry
 */

import {
  ACOUSTIC_ENVIRONMENTS,
  calculateSabineRT60,
  getAcousticEnvironment,
  type AcousticEnvironmentConfig,
} from '../../../../Engine/Science/Acoustics';
import { DEFAULT_EQ_CONFIG, type EQBand } from '../../../../Sound/Equalizer/General';
import { DEFAULT_PANNER_CONFIG, type PannerConfig } from '../../../../Sound/Panner/General';
import { calculateSfxSpatialTelemetry, type SfxSpatialModel } from '../../../../AI/In-Game/Category/Sound/SFX';

export interface SfxRegistrySpec {
  readonly masterDefaultVolume: number;
  readonly compressor: {
    readonly thresholdDb: number;
    readonly kneeDb: number;
    readonly ratio: number;
    readonly attackSec: number;
    readonly releaseSec: number;
  };
  readonly panner: PannerConfig;
  readonly eqBandCount: number;
  readonly eqBands: ReadonlyArray<EQBand>;
  readonly acousticEnvironments: Readonly<Record<string, AcousticEnvironmentConfig>>;
}

export const SFX_REGISTRY_SPEC: SfxRegistrySpec = {
  masterDefaultVolume: 0.95,
  compressor: {
    thresholdDb: -20,
    kneeDb: 30,
    ratio: 12,
    attackSec: 0.003,
    releaseSec: 0.25,
  },
  panner: DEFAULT_PANNER_CONFIG,
  eqBandCount: DEFAULT_EQ_CONFIG.bands.length,
  eqBands: DEFAULT_EQ_CONFIG.bands,
  acousticEnvironments: ACOUSTIC_ENVIRONMENTS,
};

export function resolveSfxEnvironmentProfile(environmentKey: string): AcousticEnvironmentConfig {
  return getAcousticEnvironment(environmentKey);
}

export function computeEnvironmentRT60(environmentKey: string): number {
  const env = getAcousticEnvironment(environmentKey);
  return Number(
    calculateSabineRT60(env.roomVolumeM3, env.surfaceAreaM2, env.absorptionCoefficient).toFixed(3)
  );
}

export function evaluateObstacleSpatialCue(distanceZ: number, offsetX: number): SfxSpatialModel {
  return calculateSfxSpatialTelemetry(distanceZ, offsetX);
}

export const REGISTRY_SOUND_SFX_DATA = {
  SFX_REGISTRY_SPEC,
  resolveSfxEnvironmentProfile,
  computeEnvironmentRT60,
  evaluateObstacleSpatialCue,
};
