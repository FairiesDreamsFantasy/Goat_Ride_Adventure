import { GoatCharacteristics, AudioParams } from '../../../System/Logic/types';
import { computeBiometricGaitFrequencies } from '../../../System/Engine/Science/Physics/General';

export const GOAT_DESCRIPTION = { name: "Patches", gender: "female", color: "Tri-color", hornColor: "Cream", eyeColor: "Brown", text: ["Patches is a friendly tri-color goat with a design that celebrates variation and artistic contrast.", "Riders appreciate her steady temperament and rhythmic, predictable gait when the course gets overwhelming. She is the reliable anchor of any herd."] };

export const GOAT_DIMENSIONS = { length: "8.3 feet", height: "5.4 feet", chest: "61 inches", width: "37 inches", size: "small" };

export const GAIT_FREQUENCIES = computeBiometricGaitFrequencies(GOAT_DIMENSIONS);
export const AUDIO_PARAMS = { baseFreq: 195, duration: 0.78, fmRate: 11, fmDepth: 0.16, oscType: 'sawtooth', pitchSweepRatio: 0.65 };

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

export const PATCHES_DATA: GoatCharacteristics = {
  ...GOAT_DESCRIPTION,
  ...GOAT_DIMENSIONS,
  size: GOAT_DIMENSIONS.size as any,
  description: GOAT_DESCRIPTION.text as any,
  audio: AUDIO_PARAMS as AudioParams,
  gait: GAIT_FREQUENCIES as any
};
