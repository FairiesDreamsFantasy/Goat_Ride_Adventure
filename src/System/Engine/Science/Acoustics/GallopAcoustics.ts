/**
 * System/Engine/Science/Acoustics/GallopAcoustics.ts
 * Rhythm-based dual-thump gallop timing tied to goat biomechanics, rider payload, and Froude gait regime.
 */

import {
  computeBiometricGaitKinematics,
  type GaitRegime,
  type GoatBiometricSpecInput,
  type RiderBiometricSpecInput
} from '../Physics/General';

export interface GallopRhythmConfig {
  strideFrequencyHz: number;
  clopIntervalMs: number;
  dualThumpOffsetMs: number;
  pitchHz: number;
  hoofSecondaryHz?: number;
  impactScale?: number;
  gaitState?: GaitRegime;
}

/**
 * Calculates equine/caprine dual-thump gallop timing based on speed (m/s) and total mass (kg).
 */
export function calculateGallopRhythm(speedMps: number, goatMassKg: number): GallopRhythmConfig {
  const safeSpeed = Math.max(0.1, Number.isFinite(speedMps) ? speedMps : 0.1);
  const safeMass = Math.max(18, Number.isFinite(goatMassKg) ? goatMassKg : 65);

  // Quarter-power allometric stride scaling calibrated across small breeds to giant colossi
  const massFactor = Math.pow(safeMass / 280.0, -0.22);
  const speedDrive = 1.15 + 3.2 * (1 - Math.exp(-0.14 * safeSpeed));
  const strideFrequencyHz = Math.max(0.45, Math.min(4.6, speedDrive * massFactor));
  const periodMs = 1000.0 / strideFrequencyHz;

  // Dual hoof coupling tightens smoothly from ~0.44 in slow walk toward ~0.18 in fast gallop
  const dualFraction = 0.18 + 0.26 * Math.exp(-0.16 * safeSpeed);
  const dualThumpOffsetMs = Math.max(42, Math.min(420, periodMs * dualFraction));

  // Hoof-ground impact resonance scales inversely with M^0.28 without artificial 80 Hz floor cutoff
  const pitchHz = Math.max(26, Math.min(180, 105 * Math.pow(280 / safeMass, 0.28)));

  return {
    strideFrequencyHz: Number(strideFrequencyHz.toFixed(4)),
    clopIntervalMs: Number(periodMs.toFixed(2)),
    dualThumpOffsetMs: Number(dualThumpOffsetMs.toFixed(2)),
    pitchHz: Number(pitchHz.toFixed(2)),
    hoofSecondaryHz: Number((pitchHz * 1.11).toFixed(2)),
    impactScale: Number(Math.max(0.45, Math.min(1.15, 0.45 + 0.55 * (1 - Math.exp(-0.15 * safeSpeed)))).toFixed(3))
  };
}

/**
 * Computes full biometric gallop acoustics directly from goat dimensions, mounted rider, and game speed.
 */
export function calculateBiometricGallopRhythm(
  speedUnits: number,
  goat: GoatBiometricSpecInput,
  rider?: RiderBiometricSpecInput | null
): GallopRhythmConfig {
  const kin = computeBiometricGaitKinematics(goat, speedUnits, rider);
  return {
    strideFrequencyHz: kin.strideFrequencyHz,
    clopIntervalMs: kin.clopIntervalMs,
    dualThumpOffsetMs: kin.dualThumpOffsetMs,
    pitchHz: kin.hoofFundamentalHz,
    hoofSecondaryHz: kin.hoofSecondaryHz,
    impactScale: kin.hoofImpactScale,
    gaitState: kin.gaitState
  };
}

export const GALLOP_ACOUSTICS_DATA = {
  calculateGallopRhythm,
  calculateBiometricGallopRhythm
};

export default GALLOP_ACOUSTICS_DATA;
