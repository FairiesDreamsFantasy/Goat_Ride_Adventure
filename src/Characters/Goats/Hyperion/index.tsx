import { GoatCharacteristics, AudioParams } from '../../../System/Logic/types';
import { computeBiometricGaitFrequencies } from '../../../System/Engine/Science/Physics/General';

export const GOAT_DESCRIPTION = {
  name: 'Hyperion',
  color: 'Glistening Obsidian & Solar Flare',
  gender: 'male',
  text: [
    'Hyperion is an ultra-dimensional giant breed goat unlocked exclusively via active AI connectivity.',
    'With armor plating and crystalline horns, he is engineered dynamically to sustain speeds beyond fixed barriers.',
    'Perfect for highly refined cybernetic gameplay.'
  ]
};

export const GOAT_DIMENSIONS = {
  length: '25.0 feet',
  height: '18.5 feet',
  chest: '180 inches',
  width: '95 inches',
  hornColor: 'Supernova Gold',
  eyeColor: 'Solar Flare Orange',
  size: 'largest'
};

export const GAIT_FREQUENCIES = computeBiometricGaitFrequencies(GOAT_DIMENSIONS);
export const AUDIO_PARAMS = { baseFreq: 68, duration: 2.0, fmRate: 6, fmDepth: 0.16, oscType: 'sawtooth', secondOscType: 'square', secondOscFreqRatio: 0.5, pitchSweepRatio: 1.45, filterFreq: 400, filterType: 'lowpass' };

export const GOAT_ANIMATIONS = {
  twoD: {},
  threeD: {},
  polygons: {},
  pixelations: {},
  geometry: {},
  colorPalette: {
    pattern: {},
    texture: {}
  },
  movements: {
    walk: {},
    trot: {},
    canter: {},
    gallop: {},
    jump: {},
    viriable: {}
  },
  parts: {
    body: {
      neck: {},
      tail: {},
      legs: {
        front: { left: { hoof: {} }, right: { hoof: {} } },
        rear: { left: { hoof: {} }, right: { hoof: {} } },
        back: {}
      }
    },
    head: {
      ears: { left: {}, right: {} },
      horns: { left: {}, right: {} },
      eyes: { left: {}, right: {} },
      nose: {}
    }
  }
} as const;

export const HYPERION_DATA: GoatCharacteristics = {
  ...GOAT_DESCRIPTION,
  ...GOAT_DIMENSIONS,
  size: GOAT_DIMENSIONS.size as any,
  description: GOAT_DESCRIPTION.text as any,
  audio: AUDIO_PARAMS as AudioParams,
  gait: GAIT_FREQUENCIES as any
};
