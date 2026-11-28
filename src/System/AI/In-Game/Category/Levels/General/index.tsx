/**
 * System/AI/In-Game/Category/Levels/General/index.tsx
 * Algorithmic Level Progression & Scaling Mathematics
 */

export interface LevelProgressionModel {
  levelNumber: number;
  difficultyMultiplier: number;
  obstacleSpawnIntervalFeet: number;
  courseLengthFeet: number;
}

export function calculateLevelParameters(level: number): LevelProgressionModel {
  const clamped = Math.max(1, Math.min(400, level));
  return {
    levelNumber: clamped,
    difficultyMultiplier: Number((1.0 + (clamped - 1) * 0.05).toFixed(3)),
    obstacleSpawnIntervalFeet: Math.max(150, 450 - clamped * 0.6),
    courseLengthFeet: 10000 + clamped * 500
  };
}

export const LEVELS_GENERAL_DATA = {
  calculateLevelParameters
};
