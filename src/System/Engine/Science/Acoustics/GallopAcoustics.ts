/**
 * System/Engine/Science/Acoustics/GallopAcoustics.ts
 * Rhythm-based dual-thump gallop timing tied to goat size and gait frequency.
 */

export interface GallopRhythmConfig {
  strideFrequencyHz: number;
  clopIntervalMs: number;
  dualThumpOffsetMs: number;
  pitchHz: number;
}

/**
 * Calculates equine/caprine dual-thump gallop timing based on speed and goat mass.
 */
export function calculateGallopRhythm(speedMps: number, goatMassKg: number): GallopRhythmConfig {
  // Heavier goats have deeper pitch and slightly slower stride frequency
  const massFactor = Math.pow(goatMassKg / 50.0, -0.25);
  const strideFrequencyHz = Math.max(1.2, Math.min(4.5, (speedMps * 0.18) * massFactor));
  const periodMs = 1000.0 / strideFrequencyHz;
  const dualThumpOffsetMs = periodMs * 0.22; // Natural dual hoof fall cadence
  const pitchHz = Math.max(80, Math.min(240, 160 - (goatMassKg * 0.5)));

  return {
    strideFrequencyHz,
    clopIntervalMs: periodMs,
    dualThumpOffsetMs,
    pitchHz
  };
}

export const GALLOP_ACOUSTICS_DATA = {
  calculateGallopRhythm
};

export default GALLOP_ACOUSTICS_DATA;
