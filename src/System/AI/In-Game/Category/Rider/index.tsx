/**
 * Rider Kinematics & AI Handling Profile Registry
 * Scientific data model governing rider mass distribution, center-of-gravity shifts,
 * biomechanical balance compensation, and aerodynamic posture.
 */

import type { RiderCharacter } from '../../../../Logic/types';
import { computeRiderBiometricModel } from '../../../../Engine/Science/Physics/General';

export interface RiderBiomechanicalProfile {
  id: string;
  name: string;
  massKg: number;
  centerOfGravityHeightM: number;
  aerodynamicDragCoefficient: number;
  balanceRecoveryHz: number;
  leanAngleMaxDeg: number;
  gripRetentionFactor: number;
}

export const RIDER_PROFILES: Record<string, RiderBiomechanicalProfile> = {
  jockey_standard: {
    id: 'jockey_standard',
    name: 'Standard Scientific Jockey',
    massKg: 52.0,
    centerOfGravityHeightM: 0.65,
    aerodynamicDragCoefficient: 0.42,
    balanceRecoveryHz: 4.8,
    leanAngleMaxDeg: 34.0,
    gripRetentionFactor: 0.94
  },
  featherweight_scout: {
    id: 'featherweight_scout',
    name: 'Featherweight Alpine Scout',
    massKg: 46.5,
    centerOfGravityHeightM: 0.58,
    aerodynamicDragCoefficient: 0.38,
    balanceRecoveryHz: 5.5,
    leanAngleMaxDeg: 38.0,
    gripRetentionFactor: 0.91
  },
  heavy_cavalry: {
    id: 'heavy_cavalry',
    name: 'Reinforced Endurance Rider',
    massKg: 68.0,
    centerOfGravityHeightM: 0.72,
    aerodynamicDragCoefficient: 0.49,
    balanceRecoveryHz: 3.9,
    leanAngleMaxDeg: 28.0,
    gripRetentionFactor: 0.98
  }
};

/**
 * Computes a dynamic biomechanical profile from any RiderCharacter's stature and dwarf-stature body ratio.
 */
export function resolveRiderBiometricProfile(rider?: RiderCharacter | null): RiderBiomechanicalProfile {
  if (!rider) {
    return RIDER_PROFILES.jockey_standard;
  }
  const bio = computeRiderBiometricModel(rider);
  const recoveryBase = Math.max(3.4, Math.min(6.2, 5.4 * Math.pow(52 / bio.massKg, 0.22)));
  return {
    id: rider.id || 'dynamic_rider',
    name: rider.name || 'Rider',
    massKg: bio.massKg,
    centerOfGravityHeightM: bio.centerOfGravityHeightM,
    aerodynamicDragCoefficient: Number((0.36 + bio.dragAreaM2 * 0.25).toFixed(3)),
    balanceRecoveryHz: Number(recoveryBase.toFixed(2)),
    leanAngleMaxDeg: Number((34 * Math.pow(52 / bio.massKg, 0.14)).toFixed(2)),
    gripRetentionFactor: rider.isDwarf ? 0.96 : 0.94
  };
}

/**
 * Calculates dynamic rider lean angle based on lane change velocity and cornering curvature.
 */
export function calculateRiderDynamicLean(
  steerVelocity: number,
  curvature: number,
  rider: RiderBiomechanicalProfile = RIDER_PROFILES.jockey_standard
): number {
  const dynamicFactor = (steerVelocity * 4.2) + (curvature * 12.0);
  const clamped = Math.max(-rider.leanAngleMaxDeg, Math.min(rider.leanAngleMaxDeg, dynamicFactor));
  return clamped;
}

/**
 * Calculates effective combined mass and inertia for goat-rider coupling.
 */
export function calculateRiderSystemInertia(
  goatMassKg: number,
  rider: RiderBiomechanicalProfile = RIDER_PROFILES.jockey_standard
): number {
  return goatMassKg + (rider.massKg * rider.gripRetentionFactor);
}

export const RIDER_DATA = {
  RIDER_PROFILES,
  resolveRiderBiometricProfile,
  calculateRiderDynamicLean,
  calculateRiderSystemInertia
};

export default RIDER_DATA;
