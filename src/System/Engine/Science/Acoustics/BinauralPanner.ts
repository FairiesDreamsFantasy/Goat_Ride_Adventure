/**
 * System/Engine/Science/Acoustics/BinauralPanner.ts
 * Spatial audio panning and angle-to-gain conversion for non-visual and sound-sensitive players.
 */

export interface BinauralPanResult {
  leftGain: number;
  rightGain: number;
  pan: number; // -1.0 (left) to +1.0 (right)
}

/**
 * Calculates equal-power stereo panning from directional pan factor (-1.0 to +1.0).
 */
export function calculateBinauralGains(pan: number): BinauralPanResult {
  const clampedPan = Math.max(-1.0, Math.min(1.0, pan));
  // Equal power panning law
  const angle = (clampedPan + 1.0) * 0.25 * Math.PI;
  const leftGain = Math.cos(angle);
  const rightGain = Math.sin(angle);
  return {
    leftGain,
    rightGain,
    pan: clampedPan
  };
}

/**
 * Calculates pan factor from 8-lane relative position.
 */
export function calculateLanePanFactor(targetLane: number, playerLane: number = 0): number {
  const diff = targetLane - playerLane;
  const clamped = Math.max(-4, Math.min(3, diff));
  return clamped / 4.0; // maps -4..+3 to -1.0..+0.75
}

export const BINAURAL_PANNER_DATA = {
  calculateBinauralGains,
  calculateLanePanFactor
};

export default BINAURAL_PANNER_DATA;
