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
import { sharedPolyglotMathWasm } from '../../Assembly/Web_Assembly/General/PolyglotMathWasm';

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
  const res = sharedPolyglotMathWasm.froudeGaitStep(0.75, safeSpeed, safeMass);
  const periodMs = res.strideFrequencyHz > 0 ? 1000.0 / res.strideFrequencyHz : 0;

  return {
    strideFrequencyHz: Number(res.strideFrequencyHz.toFixed(4)),
    clopIntervalMs: Number(periodMs.toFixed(2)),
    dualThumpOffsetMs: Number(res.dualThumpOffsetMs.toFixed(2)),
    pitchHz: Number(res.hoofFundamentalHz.toFixed(2)),
    hoofSecondaryHz: Number((res.hoofFundamentalHz * 1.11).toFixed(2)),
    impactScale: Number(res.impactScale.toFixed(3))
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
