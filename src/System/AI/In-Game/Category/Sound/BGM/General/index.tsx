/**
 * System/AI/In-Game/Category/Sound/BGM/General/index.tsx
 * Procedural BGM Calibration & Harmonic Synthesis AI Engine
 * Eliminates hardcoded BGM note arrays by generating equal-temperament harmonic scales
 * and ambient overtone profiles from biome acoustics and level kinematics.
 */

import { hashSeed, pseudoRandomRange } from '../../../Pseudorandom_Functions/General';
import { getAcousticEnvironment } from '../../../../../../Engine/Science/Acoustics';

export type BgmTrackMode = 'original_procedural' | 'biome_synth';

export interface BgmSynthesisProfile {
  trackMode: BgmTrackMode;
  environment: string;
  level: number;
  notes: number[];
  tempoMs: number;
  wave: OscillatorType;
  filterCutoffHz: number;
  gainPeak: number;
}

export interface AmbientDroneProfile {
  baseHz: number;
  harmonics: number[];
  ultraDeepHz: number | null;
  fifthSubHz: number | null;
}

const SCALE_INTERVALS: Record<string, number[]> = {
  major_pentatonic: [0, 2, 4, 7, 9, 7],
  minor_pentatonic: [0, 3, 5, 7, 10, 7],
  dorian_folk: [0, 2, 3, 7, 9, 5],
  phrygian_arid: [0, 1, 5, 7, 8, 5],
  lydian_cosmos: [0, 2, 6, 7, 9, 11],
  aeolian_deep: [0, 2, 3, 5, 7, 3]
};

function midiToHz(midiNote: number): number {
  return Number((440 * Math.pow(2, (midiNote - 69) / 12)).toFixed(2));
}

function classifyAcousticKey(env: string): string {
  const e = (env || 'farm').toLowerCase();
  if (e === 'cave' || e === 'dungeon' || e === 'crystal_canyon') return 'cave';
  if (e === 'city' || e === 'cyber_city' || e === 'steam_station') return 'city';
  if (e === 'jungle' || e === 'vietnam' || e === 'thailand' || e === 'philippines' || e === 'ghost_grove') return 'forest';
  return 'mountain';
}

function resolveScaleArchetype(env: string): keyof typeof SCALE_INTERVALS {
  const e = (env || 'farm').toLowerCase();
  if (e === 'desert' || e === 'lava_lake' || e === 'australia') return 'phrygian_arid';
  if (e === 'nebula_plains' || e === 'crystal_canyon' || e === 'ice_glacier' || e === 'glitch_glade') return 'lydian_cosmos';
  if (e === 'cave' || e === 'dungeon' || e === 'ghost_grove') return 'aeolian_deep';
  if (e === 'city' || e === 'cyber_city' || e === 'steam_station') return 'minor_pentatonic';
  if (e === 'jungle' || e === 'vietnam' || e === 'thailand' || e === 'philippines') return 'dorian_folk';
  return 'major_pentatonic';
}

export function resolveBgmSynthesisProfile(
  env: string,
  level: number = 1,
  trackMode: BgmTrackMode = 'original_procedural'
): BgmSynthesisProfile {
  const acoustic = getAcousticEnvironment(classifyAcousticKey(env));
  const seed = hashSeed(level, env.length, 44100);
  const archetype = resolveScaleArchetype(env);
  const intervals = SCALE_INTERVALS[archetype];

  const baseMidiShift = Math.round(pseudoRandomRange(seed, -4, 5));
  const rootMidi = archetype === 'aeolian_deep' ? 50 + baseMidiShift : 57 + baseMidiShift;
  const notes = intervals.map(semitones => midiToHz(rootMidi + semitones));

  const tempoMs = Math.round(
    Math.max(240, Math.min(680, 320 + acoustic.rt60DecaySec * 45 + (level % 3) * 18))
  );

  let wave: OscillatorType = 'triangle';
  if (archetype === 'lydian_cosmos' || archetype === 'aeolian_deep') wave = 'sine';
  else if (archetype === 'minor_pentatonic') wave = 'sawtooth';

  return {
    trackMode,
    environment: env || 'farm',
    level,
    notes,
    tempoMs,
    wave,
    filterCutoffHz: Math.round(700 + (1 - acoustic.absorptionCoefficient) * 650),
    gainPeak: 0.026
  };
}

export function resolveAmbientDroneProfile(
  level: number,
  env: string,
  hasApiKey: boolean,
  rollSeed: number
): AmbientDroneProfile {
  const acoustic = getAcousticEnvironment(classifyAcousticKey(env));
  const rootShift = (level % 5) * 2.5 + (1 - acoustic.absorptionCoefficient) * 8;
  const baseHz = 38 + rootShift + pseudoRandomRange(rollSeed, 0, 10);

  const harmonics = [
    baseHz,
    baseHz * 2 + pseudoRandomRange(rollSeed + 1, 0, 5),
    baseHz * 3 + pseudoRandomRange(rollSeed + 2, 0, 10),
    baseHz * 4 + pseudoRandomRange(rollSeed + 3, 0, 20),
    baseHz * 6 + pseudoRandomRange(rollSeed + 4, 0, 30)
  ];

  const ultraDeepHz =
    pseudoRandomRange(rollSeed + 5, 0, 1) > 0.8
      ? 30 + pseudoRandomRange(rollSeed + 6, 0, 10)
      : null;

  const fifthSubHz = hasApiKey
    ? baseHz * 1.5 + pseudoRandomRange(rollSeed + 7, 0, 5)
    : null;

  return {
    baseHz,
    harmonics,
    ultraDeepHz,
    fifthSubHz
  };
}

export const SOUND_BGM_GENERAL_DATA = {
  resolveBgmSynthesisProfile,
  resolveAmbientDroneProfile
};
