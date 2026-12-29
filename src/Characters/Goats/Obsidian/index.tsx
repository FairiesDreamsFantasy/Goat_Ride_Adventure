import { GoatCharacteristics, AudioParams } from '../../../System/Logic/types';
import { computeBiometricGaitFrequencies } from '../../../System/Engine/Science/Physics/General';

export const GOAT_DESCRIPTION = { name: "Obsidian", gender: "male", color: "Jet Black", hornColor: "Obsidian", eyeColor: "Dark Red", text: ["Obsidian is a formidable male goat with a coat as dark as a moonless night, reflecting a sharp, obsidian sheen.", "He is built for endurance and power, keeping a steady pace through the most overwhelming environments. His muscular density and heavy-set frame provide unmatched kinetic momentum."] };

export const GOAT_DIMENSIONS = { length: "9.2 feet", height: "6.1 feet", chest: "72 inches", width: "43 inches", size: "large" };

export const GAIT_FREQUENCIES = computeBiometricGaitFrequencies(GOAT_DIMENSIONS);
export const AUDIO_PARAMS = { baseFreq: 110, duration: 0.75, fmRate: 13, fmDepth: 0.09, oscType: 'sawtooth', secondOscType: 'square', secondOscFreqRatio: 3.0, filterFreq: 750, filterType: 'peaking', filterQ: 8 };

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

export const OBSIDIAN_DATA: GoatCharacteristics = {
  ...GOAT_DESCRIPTION,
  ...GOAT_DIMENSIONS,
  size: GOAT_DIMENSIONS.size as any,
  description: GOAT_DESCRIPTION.text as any,
  audio: AUDIO_PARAMS as AudioParams,
  gait: GAIT_FREQUENCIES as any
};
