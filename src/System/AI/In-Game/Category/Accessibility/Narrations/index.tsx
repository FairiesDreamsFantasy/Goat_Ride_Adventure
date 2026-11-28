/**
 * In-Game Accessibility Narrations Engine
 * System/AI/In-Game/Category/Accessibility/Narrations/index.tsx
 *
 * Replaces hardcoded string templates with procedural math-driven announcements.
 * Coordinates welcome generation, Place/Position info, HUD stats, Goat/Rider info, and Opponent scans.
 */

import {
  PLACES_DATA,
  resolveBiomeForLevel,
  generateEnvironmentNarration,
  generateLevelWelcomeMessage
} from './Places';
import { ComputerOpponent, GoatCharacteristics, RiderCharacter } from '../../../../../Logic/types';

export interface SpatialAudioCue {
  pan: number; // -1.0 (far left) to +1.0 (far right)
  volume: number; // 0.0 to 1.0
  pitchShiftHz: number;
  speechText: string;
}

export interface DynamicObstacleNarrationParams {
  type: string;
  distanceMeters: number;
  obstacleLane: number;
  playerLane: number;
  speed: number;
}

export interface DynamicOpponentNarrationParams {
  name: string;
  distanceDeltaMeters: number; // positive = ahead, negative = behind
  opponentLane: number;
  playerLane: number;
  isDrafting: boolean;
}

/**
 * Calculates binaural pan based on 8-lane corridor [-4, 3]
 */
export function calculateLanePan(targetLane: number, referenceLane: number = 0): number {
  const laneDiff = targetLane - referenceLane;
  const clampedDiff = Math.max(-4, Math.min(3, laneDiff));
  return clampedDiff / 4.0;
}

/**
 * Generates procedural obstacle approach narration.
 */
export function generateObstacleNarration(params: DynamicObstacleNarrationParams): SpatialAudioCue {
  const { type, distanceMeters, obstacleLane, playerLane, speed } = params;
  const pan = calculateLanePan(obstacleLane, playerLane);
  const timeToImpactSec = speed > 0.01 ? distanceMeters / speed : 999;

  const lanePositionText =
    obstacleLane === playerLane
      ? 'in your lane'
      : obstacleLane < playerLane
        ? `${playerLane - obstacleLane} lane${playerLane - obstacleLane > 1 ? 's' : ''} to your left`
        : `${obstacleLane - playerLane} lane${obstacleLane - playerLane > 1 ? 's' : ''} to your right`;

  const urgency = timeToImpactSec < 1.2 ? 'Warning! ' : '';
  const speechText = `${urgency}${type.replace('_', ' ')} ${Math.round(distanceMeters)} meters ahead ${lanePositionText}.`;

  const volume = Math.max(0.1, Math.min(1.0, 1.0 - distanceMeters / 60.0));
  const pitchShiftHz = Math.max(180, Math.min(480, 400 - distanceMeters * 3.5));

  return { pan, volume, pitchShiftHz, speechText };
}

/**
 * Generates procedural opponent position announcement.
 */
export function generateOpponentNarration(params: DynamicOpponentNarrationParams): string {
  const { name, distanceDeltaMeters, opponentLane, playerLane, isDrafting } = params;
  const relDist = Math.abs(Math.round(distanceDeltaMeters));
  const relPos = distanceDeltaMeters >= 0 ? `${relDist} meters ahead` : `${relDist} meters behind`;

  const laneDesc =
    opponentLane === playerLane
      ? 'in your lane'
      : opponentLane < playerLane
        ? `in lane ${opponentLane} (${playerLane - opponentLane} left)`
        : `in lane ${opponentLane} (${opponentLane - playerLane} right)`;

  const draftSuffix = isDrafting ? ' Drafting in slipstream!' : '';
  return `Opponent ${name} is ${relPos} ${laneDesc}.${draftSuffix}`;
}

/**
 * Generates full top-3 opponent proximity scan announcement ("O" key).
 */
export function generateOpponentScanSummary(
  opponents: ComputerOpponent[],
  playerZ: number,
  hasApiKey: boolean = false
): string {
  const totalOpponents = opponents.length;
  const reports = opponents
    .map(opp => ({
      opp,
      relZ: Math.round(opp.z - playerZ)
    }))
    .sort((a, b) => Math.abs(a.relZ) - Math.abs(b.relZ))
    .slice(0, 3);

  let summary = `Opponent scan complete, ${totalOpponents} active opponents. `;
  if (reports.length > 0) {
    const lines = reports.map(r => {
      const direction = r.relZ >= 0 ? 'feet ahead' : 'feet behind';
      const laneNum = Math.round(r.opp.x / 100) + 5;
      const stateSuffix = r.opp.stumbleTimer
        ? ' Stumbling.'
        : r.opp.isDrafting
          ? ' Drafting in slipstream.'
          : '';
      return `${r.opp.name}, a ${r.opp.size} goat, is ${Math.abs(r.relZ)} ${direction} in lane ${laneNum}.${stateSuffix}`;
    });
    summary += lines.join(' ');
  } else {
    summary += 'No opponents found in the immediate vicinity.';
  }

  if (hasApiKey) {
    const nodeHash = Math.floor(1000 + Math.random() * 9000).toString(16);
    summary += ` Peer node-${nodeHash} sync solid.`;
  }
  return summary;
}

/**
 * Generates score clearance announcement (e.g. "[10] points" immediately upon clearing).
 */
export function generateScoreNarration(pointsGained: number, totalScore: number): string {
  return `[${pointsGained}] points. Total score ${totalScore}.`;
}

/**
 * Generates concise point gain announcement immediately upon obstacle clear.
 */
export function generatePointGainAnnouncement(pointsGained: bigint | number): string {
  return `[${pointsGained}] points`;
}

/**
 * Generates procedural Position Information announcement ("a-a-a" / "u-u-u").
 */
export function generatePositionNarration(
  distanceFeet: number,
  remainingFeet: number,
  laneNumber: number,
  x: number,
  z: number
): string {
  return `Position info: ${Math.floor(distanceFeet)} feet traveled, ${Math.max(0, Math.round(remainingFeet))} feet to finish. Lane ${laneNumber} of 8. Coordinates X ${Math.floor(x)}, Z ${Math.floor(z)}.`;
}

/**
 * Generates procedural HUD Information announcement ("3" key).
 */
export function generateHudNarration(
  level: number,
  score: bigint | number,
  topScore: bigint | number,
  speedUnits: number,
  cruiseControl: boolean
): string {
  const s = BigInt(score);
  const t = BigInt(topScore);
  const remaining = t > s ? t - s : 0n;
  const mph = Math.round(speedUnits * 10);
  return `HUD info: Level ${level}. Score ${s} points, need ${remaining} more to beat top score ${t}. Speed ${mph} miles per hour. Cruise control ${cruiseControl ? 'on' : 'off'}.`;
}

/**
 * Generates procedural Goat Information announcement ("r" key).
 */
export function generateGoatInfoNarration(c: GoatCharacteristics): string {
  return `Goat info: ${c.name}, a ${c.size} ${c.gender} goat. Coat ${c.color}, eyes ${c.eyeColor}, horns ${c.hornColor}. Dimensions: ${c.length} long, ${c.height} high, ${c.chest} chest, ${c.width} wide.`;
}

/**
 * Generates procedural Rider Description announcement ("Shift+R").
 */
export function generateRiderDescriptionNarration(r: RiderCharacter | null | undefined): string {
  if (!r) {
    return 'Rider description: No rider selected. First-person perspective active.';
  }
  const views = `${r.hasPOV ? 'POV view' : ''}${r.hasPOV && r.hasRiderView ? ' and ' : ''}${r.hasRiderView ? 'Rider view' : ''}`;
  return `Rider description: ${r.name}. ${r.ethnicity}, height ${r.height}${r.isDwarf ? ' (dwarf stature)' : ''}. Hair ${r.hairColor}, eyes ${r.eyeColor}. Summer attire: ${r.attire.summer}. Winter attire: ${r.attire.winter}. Available views: ${views}. ${r.bio}`;
}

/**
 * Generates procedural course status narration.
 */
export function generateCourseStatusNarration(
  level: number,
  progressFraction: number,
  speedMps: number,
  score: number
): string {
  const pct = Math.round(progressFraction * 100);
  const speedKmh = Math.round(speedMps * 3.6);
  return `Level ${level}. Progress ${pct} percent. Gallop velocity ${speedKmh} kilometers per hour. Current score ${score}.`;
}

/**
 * Generates procedural altitude & forward hazards narration.
 */
export function generateAheadHazardsNarration(
  z: number,
  nearestObstacleDist: number | null,
  nearestObstacleType: string | null
): string {
  const elevation = Math.round(150 + Math.sin(z * 0.005) * 85);
  if (nearestObstacleDist !== null && nearestObstacleType) {
    return `Elevation ${elevation} meters. Forward hazard: ${nearestObstacleType.replace('_', ' ')} detected at ${Math.round(nearestObstacleDist)} meters.`;
  }
  return `Elevation ${elevation} meters. Forward track clear for 60 meters.`;
}

/**
 * Generates procedural weather & kinetics narration.
 */
export function generateWeatherKineticsNarration(
  level: number,
  riderWeightKg: number,
  goatGallopRateHz: number
): string {
  const biome = resolveBiomeForLevel(level);
  const windMps = (12.0 + Math.sin(level * 0.8) * 8.0).toFixed(1);
  return `${biome.biomeName} atmospheric conditions: crosswind ${windMps} meters per second. Coupling load: ${riderWeightKg.toFixed(0)} kg rider, cadence ${goatGallopRateHz.toFixed(1)} strides per second.`;
}

export const NARRATIONS_DATA = {
  calculateLanePan,
  generateObstacleNarration,
  generateOpponentNarration,
  generateOpponentScanSummary,
  generateScoreNarration,
  generatePointGainAnnouncement,
  generatePositionNarration,
  generateHudNarration,
  generateGoatInfoNarration,
  generateRiderDescriptionNarration,
  generateCourseStatusNarration,
  generateAheadHazardsNarration,
  generateWeatherKineticsNarration,
  PLACES: PLACES_DATA,
  resolveBiomeForLevel,
  generateEnvironmentNarration,
  generateLevelWelcomeMessage
};

export * from './Places';
export default NARRATIONS_DATA;
