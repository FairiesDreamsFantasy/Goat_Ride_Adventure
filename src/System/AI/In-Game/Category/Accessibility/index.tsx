/**
 * Accessibility AI Subsystem Entry Point
 * System/AI/In-Game/Category/Accessibility/index.tsx
 *
 * Coordinates non-visual spatial acoustics, dynamic screen reader synthesis,
 * welcome messages, discrete announcement rate-limiting, and environmental state querying.
 */

import {
  NARRATIONS_DATA,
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
  calculateLanePan
} from './Narrations';
import {
  PLACES_DATA,
  resolveBiomeForLevel,
  generateEnvironmentNarration,
  generateLevelWelcomeMessage
} from './Narrations/Places';
import { ComputerOpponent, GoatCharacteristics, RiderCharacter } from '../../../../Logic/types';

export interface AccessibilityTelemetryState {
  level: number;
  environment?: string;
  progressFraction: number;
  distanceFeet?: number;
  remainingFeet?: number;
  x?: number;
  z: number;
  playerLane: number;
  speed: number;
  cruiseControl?: boolean;
  score: number | bigint;
  topScore?: bigint;
  riderWeightKg: number;
  goatGallopRateHz: number;
  goat?: GoatCharacteristics;
  rider?: RiderCharacter | null;
  nearestObstacle: {
    type: string;
    distance: number;
    lane: number;
  } | null;
  opponents: Array<{
    name: string;
    distanceDelta: number;
    lane: number;
    isDrafting: boolean;
  }>;
}

export class AccessibilityEngine {
  private lastAnnouncedScore: number = 0;

  /**
   * Level Welcome Message housed inside System/AI/In-Game/Category/Accessibility
   */
  public generateWelcomeMessage(params: {
    level: number;
    environment: string;
    goatName?: string;
    riderName?: string;
    courseLengthFeet?: number;
  }): string {
    return generateLevelWelcomeMessage(params);
  }

  /**
   * Place Info Announcement ("a-a" in Standard, "u-u" in Secondary)
   */
  public generatePlaceInfo(state: Pick<AccessibilityTelemetryState, 'level' | 'environment' | 'progressFraction' | 'z'>): string {
    return generateEnvironmentNarration(state.level, state.progressFraction, state.z, state.environment);
  }

  /**
   * Position Info Announcement ("a-a-a" in Standard, "u-u-u" in Secondary)
   */
  public generatePositionInfo(
    distanceFeet: number,
    remainingFeet: number,
    laneNumber: number,
    x: number,
    z: number
  ): string {
    return generatePositionNarration(distanceFeet, remainingFeet, laneNumber, x, z);
  }

  /**
   * HUD Info Announcement ("3" key)
   */
  public generateHudInfo(
    level: number,
    score: bigint | number,
    topScore: bigint | number,
    speedUnits: number,
    cruiseControl: boolean
  ): string {
    return generateHudNarration(level, score, topScore, speedUnits, cruiseControl);
  }

  /**
   * Goat Info Announcement ("r" key)
   */
  public generateGoatInfo(goat: GoatCharacteristics): string {
    return generateGoatInfoNarration(goat);
  }

  /**
   * Rider Description Announcement ("Shift+R")
   */
  public generateRiderInfo(rider: RiderCharacter | null | undefined): string {
    return generateRiderDescriptionNarration(rider);
  }

  /**
   * Opponent Proximity Scan ("O" key)
   */
  public generateOpponentScan(
    opponents: ComputerOpponent[],
    playerZ: number,
    hasApiKey: boolean = false
  ): string {
    return generateOpponentScanSummary(opponents, playerZ, hasApiKey);
  }

  /**
   * Legacy compatibility handlers
   */
  public handleKeyB(state: AccessibilityTelemetryState): string {
    return generateEnvironmentNarration(state.level, state.progressFraction, state.z, state.environment);
  }

  public handleKeyA(state: AccessibilityTelemetryState): string {
    return generateAheadHazardsNarration(
      state.z,
      state.nearestObstacle ? state.nearestObstacle.distance : null,
      state.nearestObstacle ? state.nearestObstacle.type : null
    );
  }

  public handleKeyW(state: AccessibilityTelemetryState): string {
    return generateWeatherKineticsNarration(state.level, state.riderWeightKg, state.goatGallopRateHz);
  }

  public handleKeyC(state: AccessibilityTelemetryState): string {
    return generateCourseStatusNarration(state.level, state.progressFraction, state.speed, Number(state.score));
  }

  public handleKeyO(state: AccessibilityTelemetryState): string {
    if (!state.opponents || state.opponents.length === 0) {
      return 'No opponents in immediate sensor range.';
    }
    const closest = state.opponents.reduce((prev, curr) =>
      Math.abs(curr.distanceDelta) < Math.abs(prev.distanceDelta) ? curr : prev
    );
    return generateOpponentNarration({
      name: closest.name,
      distanceDeltaMeters: closest.distanceDelta,
      opponentLane: closest.lane,
      playerLane: state.playerLane,
      isDrafting: closest.isDrafting
    });
  }

  public checkScoreAnnouncement(currentScore: number): string | null {
    if (currentScore > this.lastAnnouncedScore) {
      const delta = currentScore - this.lastAnnouncedScore;
      this.lastAnnouncedScore = currentScore;
      return generateScoreNarration(delta, currentScore);
    }
    return null;
  }
}

export const accessibilityEngine = new AccessibilityEngine();

export const ACCESSIBILITY_DATA = {
  AccessibilityEngine,
  accessibilityEngine,
  NARRATIONS: NARRATIONS_DATA,
  PLACES: PLACES_DATA,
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
  generateEnvironmentNarration,
  generateLevelWelcomeMessage,
  resolveBiomeForLevel,
  calculateLanePan
};

export * from './Narrations';
export * from './Narrations/Places';

export default ACCESSIBILITY_DATA;
