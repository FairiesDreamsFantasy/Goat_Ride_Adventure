/**
 * System/Engine/Science/Acoustics/WavePropagation.ts
 * Scientific sound wave physics: inverse square law attenuation, frequency oscillators,
 * and Doppler shift velocity calculations for moving obstacles and opponents.
 */

export const SPEED_OF_SOUND_MPS = 343.0; // meters per second at 20°C

export interface WavePropagationState {
  frequencyHz: number;
  amplitude: number;
  distanceMeters: number;
}

/**
 * Calculates amplitude attenuation over distance using the Inverse Square Law
 * with atmospheric absorption scaling.
 */
export function calculateDistanceAttenuation(
  initialAmplitude: number,
  distanceMeters: number,
  atmosphericAbsorptionFactor: number = 0.002
): number {
  if (distanceMeters <= 1.0) return initialAmplitude;
  const inverseSquare = 1.0 / (distanceMeters * distanceMeters);
  const atmosphericLoss = Math.exp(-atmosphericAbsorptionFactor * distanceMeters);
  return Math.max(0.0, initialAmplitude * inverseSquare * atmosphericLoss * 100.0);
}

/**
 * Calculates Doppler shifted frequency when source and listener are in motion.
 * f_observed = f_source * (v_sound ± v_listener) / (v_sound ∓ v_source)
 */
export function calculateDopplerShift(
  sourceFrequencyHz: number,
  sourceVelocityMps: number,
  listenerVelocityMps: number,
  isApproaching: boolean
): number {
  const v = SPEED_OF_SOUND_MPS;
  const numerator = isApproaching ? (v + listenerVelocityMps) : (v - listenerVelocityMps);
  const denominator = isApproaching ? (v - sourceVelocityMps) : (v + sourceVelocityMps);
  if (denominator <= 1.0) return sourceFrequencyHz * 2.0; // avoid division by zero or negative
  return sourceFrequencyHz * (numerator / denominator);
}

/**
 * Generates a pure sine wave sample value at time t for frequency oscillators.
 */
export function generateSineSample(timeSec: number, frequencyHz: number, amplitude: number): number {
  return Math.sin(2.0 * Math.PI * frequencyHz * timeSec) * amplitude;
}

export const WAVE_PROPAGATION_DATA = {
  SPEED_OF_SOUND_MPS,
  calculateDistanceAttenuation,
  calculateDopplerShift,
  generateSineSample
};

export default WAVE_PROPAGATION_DATA;
