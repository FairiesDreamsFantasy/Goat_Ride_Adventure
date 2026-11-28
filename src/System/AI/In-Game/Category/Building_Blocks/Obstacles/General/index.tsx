/**
 * System/AI/In-Game/Category/Building_Blocks/Obstacles/General/index.tsx
 * Calibrated In-Game AI Subsystem for Obstacle Spawning & Collision/Jump Detection
 *
 * Replaces hardcoded obstacle arrays & collision magic constants in useGameEngine.ts and Levels/General
 * with OBSTACLE_SPECS physical dimensions, Science Physics bounding checks, and adaptive telemetry.
 */

import { OBSTACLE_SPECS, getObstacleSpec } from '../../../../../../Building_Blocks/Obstacles/General';
import { PhysicsCalculator, BoundingBox } from '../../../../../../Engine/Science/Physics/General';
import { hashSeed, pseudoRandomRange } from '../../../Pseudorandom_Functions/General';

export interface AISpawnObstacleParams {
  levelNumber: number;
  distance: number;
  preferredLane?: number;
  playerStyle?: 'aggressive' | 'steady' | 'cautious';
}

export interface AISpawnedObstacle {
  xOffset: number;
  type: string;
  width: number;
  height: number;
  boundingRadius: number;
}

export interface ObstacleDetectionInput {
  playerX: number;
  playerY: number;
  playerZ: number;
  obstacle: {
    x: number;
    z: number;
    width?: number;
    height?: number;
    type: string;
    cleared?: boolean;
  };
  frameCount: number;
  comboCount: number;
  hasApiKey: boolean;
}

export interface ObstacleDetectionResult {
  nextObstacleX: number;
  nextObstacleZ: number;
  collided: boolean;
  clearedNow: boolean;
  bonusPoints: bigint;
  nextComboCount: number;
  shouldEmitApproachAudio: boolean;
  approachPan: number;
  approachDz: number;
}

/**
 * Dynamically spawns an obstacle calibrated from OBSTACLE_SPECS and player AI telemetry.
 */
export function spawnObstacleWithAI(params: AISpawnObstacleParams): AISpawnedObstacle {
  const { levelNumber, distance, preferredLane, playerStyle } = params;
  const seed = hashSeed(Math.floor(distance), levelNumber, 8888);
  const specKeys = Object.keys(OBSTACLE_SPECS);
  const typeIndex = Math.floor(pseudoRandomRange(seed, 0, specKeys.length));
  const selectedType = specKeys[typeIndex] || 'log';
  const spec = getObstacleSpec(selectedType);

  const widthRoll = pseudoRandomRange(seed + 1, 0, 1);
  let width = 1;
  let laneIdx = Math.floor(pseudoRandomRange(seed + 2, 0, 8)) - 4;

  // Adaptive AI pressure: occasionally align lane obstacles with player's preferred lane at higher levels
  if (
    typeof preferredLane === 'number' &&
    levelNumber >= 2 &&
    pseudoRandomRange(seed + 3, 0, 1) < (playerStyle === 'aggressive' ? 0.35 : 0.2)
  ) {
    laneIdx = Math.max(-4, Math.min(3, Math.round(preferredLane)));
  }

  let xOffset = laneIdx * 100;
  const multiLaneThreshold = Math.max(0.88, 0.95 - Math.min(0.06, levelNumber * 0.002));
  const mediumWallThreshold = Math.max(0.76, 0.85 - Math.min(0.08, levelNumber * 0.002));

  if (widthRoll > multiLaneThreshold) {
    width = 8;
    xOffset = -50;
  } else if (widthRoll > mediumWallThreshold) {
    width = 3;
  }

  return {
    xOffset,
    type: spec.type,
    width,
    height: spec.height,
    boundingRadius: spec.boundingRadius
  };
}

/**
 * Calibrates AI lateral obstacle sway, bounding-box collision, jump clearance, combo bonus, and approach pan.
 */
export function evaluateObstacleDetection(input: ObstacleDetectionInput): ObstacleDetectionResult {
  const { playerX, playerY, playerZ, obstacle, frameCount, comboCount, hasApiKey } = input;
  const spec = getObstacleSpec(obstacle.type);

  let nextObstacleX = obstacle.x;
  let nextObstacleZ = obstacle.z;

  if (hasApiKey && !obstacle.cleared) {
    nextObstacleX = Math.max(
      -400,
      Math.min(300, obstacle.x + Math.sin((frameCount + obstacle.z) * 0.04) * 1.5)
    );
  }

  const obstacleLaneSpan = (obstacle.width || 1) * 100;
  const playerBox: BoundingBox = {
    x: playerX,
    y: playerY,
    z: playerZ,
    width: 36,
    height: 0.35,
    depth: Math.max(30, spec.boundingRadius * 0.9)
  };
  const obstacleBox: BoundingBox = {
    x: nextObstacleX,
    y: 0,
    z: obstacle.z,
    width: obstacleLaneSpan,
    height: 0.4,
    depth: Math.max(40, spec.boundingRadius)
  };

  const dx = playerX - nextObstacleX;
  const obsDz = obstacle.z - playerZ;
  const laneMatch = Math.abs(dx) < obstacleLaneSpan / 2;

  let collided = false;
  let clearedNow = false;
  let bonusPoints = 0n;
  let nextComboCount = comboCount;

  // Ground collision check via Science/Physics AABB & vertical height threshold
  if (
    !obstacle.cleared &&
    laneMatch &&
    playerY < 0.2 &&
    (PhysicsCalculator.checkCollision(playerBox, obstacleBox) || Math.abs(obsDz) < Math.max(35, spec.boundingRadius * 0.9))
  ) {
    collided = true;
    nextObstacleZ = obstacle.z - 100;
  }

  // Mid-air hurdle clear check calibrated to obstacle physical score
  if (!collided && !obstacle.cleared && Math.abs(obsDz) < 100 && playerY > 0.1 && laneMatch) {
    clearedNow = true;
    nextComboCount = comboCount + 1;
    let baseBonus = BigInt(spec.clearedScore || 10);
    if (nextComboCount === 3 || nextComboCount === 4) {
      baseBonus = 20n;
    } else if (nextComboCount >= 5) {
      baseBonus = 40n;
    }
    bonusPoints = baseBonus;
  }

  const shouldEmitApproachAudio =
    !obstacle.cleared && !clearedNow && obsDz > 0 && obsDz < 1000 && frameCount % 10 === 0;
  const approachPan = Math.max(-1, Math.min(1, (nextObstacleX - playerX) / 400));

  return {
    nextObstacleX,
    nextObstacleZ,
    collided,
    clearedNow,
    bonusPoints,
    nextComboCount,
    shouldEmitApproachAudio,
    approachPan,
    approachDz: obsDz
  };
}

export const OBSTACLES_AI_GENERAL_DATA = {
  spawnObstacleWithAI,
  evaluateObstacleDetection
};
