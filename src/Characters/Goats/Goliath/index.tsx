import { GoatCharacteristics, AudioParams } from '../../../System/Logic/types';
import { computeBiometricGaitFrequencies } from '../../../System/Engine/Science/Physics/General';

export const GOAT_DESCRIPTION = { name: "Goliath", gender: "male", color: "Brown", hornColor: "Ivory", eyeColor: "Green", text: ["Goliath is the largest goat in the stables, a literal giant among his kin and a pinnacle of power. Riding him provides a commanding, high-altitude perspective of the world.", "While his gallop follows slow, heavy 500ms rhythmic intervals, his massive frame can push through obstacles that would stop others cold. He is the ultimate choice for those who value momentum over speed."] };

export const GOAT_DIMENSIONS = { length: "12 feet", height: "8.5 feet", chest: "90 inches", width: "55 inches", size: "largest" };

export const GAIT_FREQUENCIES = computeBiometricGaitFrequencies(GOAT_DIMENSIONS);
export const AUDIO_PARAMS = { baseFreq: 85, duration: 1.3, fmRate: 7, fmDepth: 0.15, oscType: 'sawtooth', secondOscType: 'sine', secondOscFreqRatio: 0.5, filterFreq: 180, filterType: 'lowpass' };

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

export const GOLIATH_DATA: GoatCharacteristics = {
  ...GOAT_DESCRIPTION,
  ...GOAT_DIMENSIONS,
  size: GOAT_DIMENSIONS.size as any,
  description: GOAT_DESCRIPTION.text as any,
  audio: AUDIO_PARAMS as AudioParams,
  gait: GAIT_FREQUENCIES as any
};
