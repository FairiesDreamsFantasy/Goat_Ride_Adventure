import { GoatCharacteristics, AudioParams } from '../../../System/Logic/types';
import { computeBiometricGaitFrequencies } from '../../../System/Engine/Science/Physics/General';
import { resolveGoatHexPalette } from '../Snowy';

export const GOAT_DESCRIPTION = { name: "Thunder", gender: "male", color: "Grey", hornColor: "Black", eyeColor: "Brown", text: ["Thunder is a powerful Mountain Ram with a dominant, regal presence. He handles steep inclines and rocky terrain with the grace of a seasoned alpinist.", "His large chest and sturdy frame provide an incredibly stable ride. While his gallop is slower and more deliberate, each thump is a testament to his immense power and craftsmanship. His horns are scientifically reinforced for high-impact durability."] };

export const GOAT_DIMENSIONS = { length: "9.2 feet", height: "6.5 feet", chest: "72 inches", width: "45 inches", size: "large" };

export const GAIT_FREQUENCIES = computeBiometricGaitFrequencies(GOAT_DIMENSIONS);
export const AUDIO_PARAMS = { baseFreq: 125, duration: 0.95, fmRate: 8, fmDepth: 0.12, oscType: 'sawtooth', secondOscType: 'triangle', secondOscFreqRatio: 1.5, filterFreq: 350, filterType: 'lowpass' };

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

export const THUNDER_DATA: GoatCharacteristics = {
  ...GOAT_DESCRIPTION,
  ...GOAT_DIMENSIONS,
  size: GOAT_DIMENSIONS.size as any,
  description: GOAT_DESCRIPTION.text as any,
  audio: AUDIO_PARAMS as AudioParams,
  gait: GAIT_FREQUENCIES as any
};

export const renderThunder = (ctx: CanvasRenderingContext2D, char: GoatCharacteristics, sizeScale: number, bobOffset: number) => {
  const palette = resolveGoatHexPalette(char);
  const goatColor = palette.coat.primary;

  // Neck (Thicker for Ram / Titan breeds)
  ctx.fillStyle = goatColor;
  ctx.beginPath();
  ctx.moveTo(-120 * sizeScale, 150);
  ctx.lineTo(-80 * sizeScale, -150 * sizeScale);
  ctx.lineTo(80 * sizeScale, -150 * sizeScale);
  ctx.lineTo(120 * sizeScale, 150);
  ctx.fill();

  if (palette.coat.pattern === 'obsidian_flare' || palette.coat.pattern === 'cosmic') {
    ctx.strokeStyle = palette.coat.secondary;
    ctx.lineWidth = Math.max(2, 4 * sizeScale);
    ctx.beginPath();
    ctx.moveTo(-60 * sizeScale, 40 * sizeScale);
    ctx.lineTo(0, -110 * sizeScale);
    ctx.lineTo(60 * sizeScale, 40 * sizeScale);
    ctx.stroke();
  }

  // Head & Horns articulated gently via gait bobOffset
  const earBob = Math.max(-14, Math.min(14, bobOffset * 0.4));
  ctx.save();
  ctx.translate(0, earBob);

  // Head
  ctx.fillStyle = goatColor;
  ctx.beginPath();
  ctx.ellipse(0, -180 * sizeScale, 100 * sizeScale, 120 * sizeScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = Math.max(1.5, 2 * sizeScale);
  ctx.stroke();

  // Powerful Curved Horns
  ctx.strokeStyle = palette.horn.color === 'transparent' ? '#111827' : palette.horn.color;
  ctx.lineWidth = 36 * sizeScale;
  ctx.beginPath();
  ctx.arc(-80 * sizeScale, -250 * sizeScale, 60 * sizeScale, Math.PI, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(80 * sizeScale, -250 * sizeScale, 60 * sizeScale, Math.PI, Math.PI * 2);
  ctx.stroke();

  // Eyes
  ctx.fillStyle = palette.eye;
  ctx.beginPath();
  ctx.arc(-40 * sizeScale, -210 * sizeScale, 10 * sizeScale, 0, Math.PI * 2);
  ctx.arc(40 * sizeScale, -210 * sizeScale, 10 * sizeScale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};
