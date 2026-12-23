/**
 * In-Game AI Machine Learning Engine (Lightweight Online Classifier & Predictor)
 * Analyzes real-time player telemetry to update behavioral models.
 * Calculates lane preference histograms, reaction distance regressions, and speed profiles.
 * Opponents align their weight vectors to match or counter player behaviors.
 */

import { sharedAiRuntimePipeline } from '../System/AI/In-Game/Runtimes';

export interface PlayerFeatures {
  laneChoices: number[]; // Historgrams of lanes visited
  reactionDistances: number[]; // List of distances at which player jumped
  speeds: number[]; // Velocity values
  totalJumps: number;
  totalCrashes: number;
}

export interface AIRuntimeState {
  playerPreferredLane: number;
  averageReactionDistance: number;
  playerStyle: 'aggressive' | 'steady' | 'cautious';
  cooperationFactor: number; // Opponent grouping level
}

export class PredictorEngine {
  private static features: PlayerFeatures = {
    laneChoices: new Array(8).fill(0), // 8 lanes
    reactionDistances: [],
    speeds: [],
    totalJumps: 0,
    totalCrashes: 0
  };

  /**
   * Logs a lane choice action from the player and updates the histogram
   * @param lane (from -4 to 3)
   */
  static recordLane(lane: number) {
    const idx = Math.min(7, Math.max(0, lane + 4));
    this.features.laneChoices[idx]++;
    sharedAiRuntimePipeline.recordLane(lane);
  }

  /**
   * Logs speed values to track long-term rider profile
   */
  static recordSpeed(speed: number) {
    this.features.speeds.push(speed);
    if (this.features.speeds.length > 200) {
      this.features.speeds.shift();
    }
    sharedAiRuntimePipeline.recordSpeed(speed);
  }

  /**
   * Records reaction distance (z distance to upcoming obstacle when jump was initiated)
   */
  static recordJump(dist: number) {
    this.features.totalJumps++;
    if (dist > 50 && dist < 1000) {
      this.features.reactionDistances.push(dist);
      if (this.features.reactionDistances.length > 50) {
        this.features.reactionDistances.shift();
      }
      sharedAiRuntimePipeline.recordJump(dist);
    }
  }

  /**
   * Records standard foul event to compute performance model
   */
  static recordCrash() {
    this.features.totalCrashes++;
  }

  /**
   * Evaluates obstacle threat urgency via the 7-runtime AI stack.
   */
  static evaluateThreat(dz: number, speed: number, sameLane: boolean): number {
    return sharedAiRuntimePipeline.evaluateThreat(dz, speed, sameLane);
  }

  /**
   * Computes the trained weight vectors and returns model parameters
   */
  static getModel(): AIRuntimeState {
    const runtimeModel = sharedAiRuntimePipeline.evaluateModel(
      this.features.totalJumps,
      this.features.totalCrashes
    );

    let maxIdx = 0;
    let maxVal = -1;
    for (let i = 0; i < 8; i++) {
      if (this.features.laneChoices[i] > maxVal) {
        maxVal = this.features.laneChoices[i];
        maxIdx = i;
      }
    }
    const histogramLane = maxIdx - 4;
    const playerPreferredLane = maxVal > 0 ? histogramLane : runtimeModel.preferredLane;

    return {
      playerPreferredLane,
      averageReactionDistance: runtimeModel.averageReactionDistance,
      playerStyle: runtimeModel.playerStyle,
      cooperationFactor: runtimeModel.cooperationFactor
    };
  }
}
