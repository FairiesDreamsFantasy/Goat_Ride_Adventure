/**
 * System/AI/In-Game/Category/Sound/SFX/General/index.tsx
 * Spatial Audio Panning & Doppler Sound Effect Calculations
 */

export interface SfxSpatialModel {
  pan: number;
  dopplerPitchRatio: number;
  gain: number;
}

export function calculateSfxSpatialTelemetry(distanceZ: number, offsetX: number): SfxSpatialModel {
  const clampedX = Math.max(-1000, Math.min(1000, offsetX));
  const pan = Number((clampedX / 500).toFixed(2));
  const absDz = Math.abs(distanceZ);
  const gain = Number(Math.max(0.1, 1.0 - absDz / 2000).toFixed(2));
  const dopplerPitchRatio = Number((1.0 + (distanceZ > 0 ? 0.05 : -0.05)).toFixed(3));

  return { pan, dopplerPitchRatio, gain };
}

export const SOUND_SFX_GENERAL_DATA = {
  calculateSfxSpatialTelemetry
};
