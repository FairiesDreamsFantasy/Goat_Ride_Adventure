import { GoatCharacteristics, AudioParams } from '../../../System/Logic/types';
import { computeBiometricGaitFrequencies } from '../../../System/Engine/Science/Physics/General';

export const GOAT_DESCRIPTION = { name: "Luna", gender: "female", color: "Deep Purple", hornColor: "Pearly", eyeColor: "Violet", text: ["Luna is a mystical-looking goat with a coat that parece to shimmer like midnight mist under a full moon.", "She is exceptionally quiet and smooth, making her a favorite for artistic riders who value a silent, fluid motion through the course."] };

export const GOAT_DIMENSIONS = { length: "8.6 feet", height: "5.6 feet", chest: "63 inches", width: "39 inches", size: "small" };

export const GAIT_FREQUENCIES = computeBiometricGaitFrequencies(GOAT_DIMENSIONS);
export const AUDIO_PARAMS = { baseFreq: 270, duration: 0.65, fmRate: 15, fmDepth: 0.04, oscType: 'sine', secondOscType: 'triangle' };

export const GOAT_ANIMATIONS = {
  twoD: {},
  threeD: {},
  polygons: {},
  pixelations: {},
  geometry: {},
  colorPalette: {
    pattern: { active: 'solid' },
    texture: { active: 'smooth' }
  },
  movements: {
    walk: { looping: true },
    trot: { looping: true },
    canter: { looping: true },
    gallop: { looping: true },
    jump: { looping: true },
    viriable: { looping: true }
  },
  parts: {
    body: {
      neck: { flex: 0.5 },
      tail: { wag: 0.1 },
      legs: {
        front: {
          left: { hoof: { clop: true } },
          right: { hoof: { clop: true } }
        },
        rear: {
          left: { hoof: { clop: true } },
          right: { hoof: { clop: true } }
        },
        back: { articulation: 0.8 }
      }
    },
    bodyLegs: {
      front: {
        right: { hoof: { clop: true } }
      }
    },
    head: {
      ears: { left: { rot: 0 }, right: { rot: 0 } },
      horns: { left: { length: 10 }, right: { length: 10 } },
      eyes: { left: { blink: false }, right: { blink: false } },
      nose: { moisture: 0.8 }
    }
  }
} as const;

export const LUNA_DATA: GoatCharacteristics = {
  ...GOAT_DESCRIPTION,
  ...GOAT_DIMENSIONS,
  size: GOAT_DIMENSIONS.size as any,
  description: GOAT_DESCRIPTION.text as any,
  audio: AUDIO_PARAMS as AudioParams,
  gait: GAIT_FREQUENCIES as any
};
