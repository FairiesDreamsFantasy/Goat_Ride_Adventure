/**
 * System/Registry/AI/In-Game/General/index.tsx
 * Canonical In-Game AI Registry: Drift Guard, Opponent Decisions,
 * Biomechanical Goat Kinematics, Level Progression & Sub-Module Catalog
 */

import {
  DRIFT_GUARD_CONFIG,
  GAIT_PROFILES,
  GOAT_BREED_KINEMATICS,
  GOAT_TEMPERAMENTS,
  resolvePlayerGoatModifiers,
  calculateLevelParameters,
  type PlayerGoatModifiers,
  type GoatGaitConfig,
  type GoatKinematicSpec,
  type GoatTemperamentSpec,
} from '../../../../AI/In-Game';

export interface AiCategoryModuleDescriptor {
  readonly id: string;
  readonly folder: string;
  readonly deterministic: boolean;
}

export const AI_IN_GAME_MODULES: ReadonlyArray<AiCategoryModuleDescriptor> = [
  { id: 'pseudorandom_opponents', folder: 'System/AI/In-Game/Category/Pseudorandom_Functions/Opponents', deterministic: true },
  { id: 'drift_guard', folder: 'System/AI/In-Game/Drift_Guard', deterministic: true },
  { id: 'animations', folder: 'System/AI/In-Game/Animations', deterministic: true },
  { id: 'animal_goat', folder: 'System/AI/In-Game/Category/Animal/Goat', deterministic: true },
  { id: 'rider', folder: 'System/AI/In-Game/Category/Rider', deterministic: true },
  { id: 'accessibility', folder: 'System/AI/In-Game/Category/Accessibility', deterministic: true },
  { id: 'obstacles', folder: 'System/AI/In-Game/Category/Building_Blocks/Obstacles', deterministic: true },
  { id: 'audio_radar', folder: 'System/AI/In-Game/Category/Building_Blocks/Flooring/Accessibility/Radar', deterministic: true },
  { id: 'dom_coordinator', folder: 'System/AI/In-Game/Category/DOM', deterministic: true },
  { id: 'keyboards_controllers', folder: 'System/AI/In-Game/Category/Keyboards_and_Controllers', deterministic: true },
  { id: 'levels', folder: 'System/AI/In-Game/Category/Levels', deterministic: true },
  { id: 'places', folder: 'System/AI/In-Game/Category/Places', deterministic: true },
  { id: 'sound_bgm', folder: 'System/AI/In-Game/Category/Sound/BGM', deterministic: true },
  { id: 'sound_sfx', folder: 'System/AI/In-Game/Category/Sound/SFX', deterministic: true },
  { id: 'ui_coordination', folder: 'System/AI/In-Game/Category/UI', deterministic: true },
  { id: 'visuals_animations', folder: 'System/AI/In-Game/Category/Visuals/Animations', deterministic: true },
  { id: 'world', folder: 'System/AI/In-Game/Category/World', deterministic: true },
  { id: 'items', folder: 'System/AI/In-Game/Category/Items', deterministic: true },
];

export type GoatSizeClass = 'small' | 'standard' | 'large' | 'largest' | 'giant';

export const PLAYER_GOAT_SIZE_CALIBRATION: Readonly<Record<GoatSizeClass, PlayerGoatModifiers>> = {
  small: resolvePlayerGoatModifiers('small'),
  standard: resolvePlayerGoatModifiers('standard'),
  large: resolvePlayerGoatModifiers('large'),
  largest: resolvePlayerGoatModifiers('largest'),
  giant: resolvePlayerGoatModifiers('giant'),
};

export interface AiInGameRegistryVerificationReport {
  valid: boolean;
  moduleCount: number;
  laneCount: number;
  gaitProfileCount: number;
  breedKinematicCount: number;
  temperamentCount: number;
  issues: string[];
}

export function getRegisteredGaitProfiles(): Readonly<Record<string, GoatGaitConfig>> {
  return GAIT_PROFILES;
}

export function getRegisteredGoatBreedKinematics(): Readonly<Record<string, GoatKinematicSpec>> {
  return GOAT_BREED_KINEMATICS;
}

export function getRegisteredGoatTemperaments(): Readonly<Record<string, GoatTemperamentSpec>> {
  return GOAT_TEMPERAMENTS;
}

export function verifyAiInGameRegistryIntegrity(): AiInGameRegistryVerificationReport {
  const issues: string[] = [];
  const laneSpan = DRIFT_GUARD_CONFIG.MAX_LANE - DRIFT_GUARD_CONFIG.MIN_LANE + 1;

  if (laneSpan !== 8 || DRIFT_GUARD_CONFIG.TOTAL_LANES !== 8) {
    issues.push(`Drift Guard must enforce 8 lanes (-4..3); got span=${laneSpan}.`);
  }
  const gaitKeys = Object.keys(GAIT_PROFILES);
  if (gaitKeys.length < 5) {
    issues.push(`Expected 5 gait size profiles, found ${gaitKeys.length}.`);
  }
  const level400 = calculateLevelParameters(400);
  if (level400.levelNumber !== 400 || level400.courseLengthFeet <= 10000) {
    issues.push('Level 400 scaling failed bounds verification.');
  }
  if (AI_IN_GAME_MODULES.length < 18) {
    issues.push('In-Game AI module catalog incomplete.');
  }

  return {
    valid: issues.length === 0,
    moduleCount: AI_IN_GAME_MODULES.length,
    laneCount: DRIFT_GUARD_CONFIG.TOTAL_LANES,
    gaitProfileCount: gaitKeys.length,
    breedKinematicCount: Object.keys(GOAT_BREED_KINEMATICS).length,
    temperamentCount: Object.keys(GOAT_TEMPERAMENTS).length,
    issues,
  };
}

export const REGISTRY_AI_IN_GAME_DATA = {
  AI_IN_GAME_MODULES,
  DRIFT_GUARD_CONFIG,
  PLAYER_GOAT_SIZE_CALIBRATION,
  getRegisteredGaitProfiles,
  getRegisteredGoatBreedKinematics,
  getRegisteredGoatTemperaments,
  verifyAiInGameRegistryIntegrity,
};
