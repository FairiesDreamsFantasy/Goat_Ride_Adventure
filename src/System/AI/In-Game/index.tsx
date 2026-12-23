/**
 * In-Game AI Core Subsystem
 * Unifies Pseudorandom Functions, Opponents Engine, Drift Guard, Animations,
 * Goat Animal AI, Rider AI, Accessibility Narrations & Places, Procedural Visuals,
 * and centralized player kinematics.
 */

export * from './Category/Pseudorandom_Functions';
export * from './Runtimes';

export {
  DRIFT_GUARD_CONFIG,
  clampLaneToBounds,
  laneToX,
  xToLane,
  checkLaneConflict,
  findSafestAdjacentLane,
  calculateSteerVelocity,
  applyDriftGuard,
  DRIFT_GUARD_DATA
} from './Drift_Guard';
export type { DriftGuardResult } from './Drift_Guard';

export {
  GAIT_PROFILES,
  getGaitProfile,
  calculateGallopPhases,
  evaluateBiometricGoatGait,
  calculateStumbleWobble,
  calculateOpponentAnimationPose,
  calculateStumbleSpeedMultiplier,
  ANIMATIONS_DATA
} from './Animations';
export type { GoatGaitConfig, OpponentAnimationPose } from './Animations';

export {
  GOAT_BREED_KINEMATICS,
  GOAT_TEMPERAMENTS,
  getGoatKinematics,
  getGoatTemperament,
  calculateGoatJumpVelocity,
  evaluateBleatEvent,
  GOAT_DATA
} from './Category/Animal/Goat';
export type { GoatKinematicSpec, GoatTemperamentSpec } from './Category/Animal/Goat';

import type { GoatCharacteristics, RiderCharacter } from '../../Logic/types';
import {
  computeBiometricPlayerKinematics,
  type BiometricPlayerKinematics
} from '../../Engine/Science/Physics/General';

export * from './Category/Rider';
export * from './Category/Accessibility';
export * from './Category/Visuals/Animations';
export * from './Category';

export interface PlayerGoatModifiers {
  speed: number;
  jump: number;
  maxSpeed: number;
  jumpEnergy: number;
}

/**
 * Centralized goat kinematics calibration for size-tier registry compatibility.
 */
export function resolvePlayerGoatModifiers(size: string): PlayerGoatModifiers {
  let speed = 1.0;
  let jump = 1.0;
  let jumpEnergy = 0.55;

  if (size === 'small') {
    speed = 1.2;
    jump = 0.9;
    jumpEnergy = 0.48;
  } else if (size === 'large') {
    speed = 0.8;
    jump = 1.3;
    jumpEnergy = 0.55;
  } else if (size === 'largest') {
    speed = 0.5;
    jump = 0.92;
    jumpEnergy = 0.62;
  } else if (size === 'giant') {
    speed = 0.4;
    jump = 1.5;
    jumpEnergy = 0.55;
  }

  return {
    speed,
    jump,
    maxSpeed: Number((5 * speed).toFixed(2)),
    jumpEnergy
  };
}

/**
 * Full biometric player kinematics derived from goat dimensions and mounted rider payload mass.
 */
export function resolveBiometricGoatKinematics(
  characteristics: GoatCharacteristics,
  rider?: RiderCharacter | null
): BiometricPlayerKinematics {
  return computeBiometricPlayerKinematics(characteristics, rider);
}
