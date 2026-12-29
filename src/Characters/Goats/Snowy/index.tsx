import { GoatCharacteristics, AudioParams } from '../../../System/Logic/types';
import { computeBiometricGaitFrequencies } from '../../../System/Engine/Science/Physics/General';

export const GOAT_DESCRIPTION = {
  name: "Snowy",
  gender: "female",
  color: "White",
  hornColor: "Cream",
  eyeColor: "Amber",
  text: [
    "Snowy is a nimble and energetic female goat, a true masterpiece of agility and form. Perfect for riders who value a responsive and exceptionally lively companion through the most complex courses.",
    "Her small stature allows for precision strafing between obstacles with extreme accuracy. Her scientific dimensions follow an optimized small-breed template for high-frequency rhythmic gaiting, following the power of science, not pseudoscience."
  ]
};

export const GOAT_DIMENSIONS = {
  length: "8.5 feet",
  height: "5.5 feet",
  chest: "62 inches",
  width: "38 inches",
  size: "small"
};

export const GAIT_FREQUENCIES = computeBiometricGaitFrequencies(GOAT_DIMENSIONS);
export const AUDIO_PARAMS = { baseFreq: 230, duration: 0.55, fmRate: 16, fmDepth: 0.04, oscType: 'sawtooth' };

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

export const SNOWY_DATA: GoatCharacteristics = {
  ...GOAT_DESCRIPTION,
  ...GOAT_DIMENSIONS,
  size: GOAT_DIMENSIONS.size as any,
  description: GOAT_DESCRIPTION.text as any,
  audio: AUDIO_PARAMS as AudioParams,
  gait: GAIT_FREQUENCIES as any
};

/**
 * Resolves descriptive coat, horn, and eye strings into accurate hex colors.
 */
export function resolveGoatHexPalette(char: GoatCharacteristics) {
  const name = (char.name || '').toLowerCase();
  const coatStr = (char.color || '').toLowerCase();
  const hornStr = (char.hornColor || '').toLowerCase();
  const eyeStr = (char.eyeColor || '').toLowerCase();

  const resolveCoat = (): { primary: string; secondary: string; ear: string; pattern?: 'spotted' | 'tricolor' | 'dappled' | 'cosmic' | 'obsidian_flare' } => {
    if (name === 'hyperion' || coatStr.includes('obsidian & solar')) {
      return { primary: '#111827', secondary: '#F97316', ear: '#374151', pattern: 'obsidian_flare' };
    }
    if (name === 'aether' || coatStr.includes('nebula violet')) {
      return { primary: '#4C1D95', secondary: '#CBD5E1', ear: '#6D28D9', pattern: 'cosmic' };
    }
    if (coatStr.includes('spotted') || name === 'freckles') {
      return { primary: '#FAF5EE', secondary: '#7C2D12', ear: '#F3E8D2', pattern: 'spotted' };
    }
    if (coatStr.includes('tri-color') || name === 'patches') {
      return { primary: '#FFFFFF', secondary: '#78350F', ear: '#334155', pattern: 'tricolor' };
    }
    if (coatStr.includes('dappled brown') || name === 'willow') {
      return { primary: '#8D5524', secondary: '#C68642', ear: '#6B3E1B', pattern: 'dappled' };
    }
    if (coatStr.includes('white/grey') || name === 'alpine') {
      return { primary: '#F1F5F9', secondary: '#94A3B8', ear: '#CBD5E1' };
    }
    if (coatStr.includes('reddish-brown') || name === 'ruby') {
      return { primary: '#9A3412', secondary: '#7C2D12', ear: '#B45309' };
    }
    if (coatStr.includes('deep purple') || name === 'luna') {
      return { primary: '#3B0764', secondary: '#7E22CE', ear: '#581C87' };
    }
    if (coatStr.includes('charcoal') || name === 'shadow') {
      return { primary: '#334155', secondary: '#1E293B', ear: '#475569' };
    }
    if (coatStr.includes('jet black') || name === 'obsidian') {
      return { primary: '#0F172A', secondary: '#1E293B', ear: '#1E293B' };
    }
    if (coatStr.includes('silver') || name === 'quicksilver') {
      return { primary: '#CBD5E1', secondary: '#94A3B8', ear: '#E2E8F0' };
    }
    if (coatStr.includes('golden') || name === 'aurum') {
      return { primary: '#F59E0B', secondary: '#FDE68A', ear: '#D97706' };
    }
    if (coatStr.includes('cream') || name === 'bella') {
      return { primary: '#FEF3C7', secondary: '#FDE68A', ear: '#F5D0FE' };
    }
    if (coatStr.includes('orange') || name === 'ginger') {
      return { primary: '#EA580C', secondary: '#FDBA74', ear: '#C2410C' };
    }
    if (coatStr.includes('tan') || name === 'dusty') {
      return { primary: '#D2B48C', secondary: '#A67B5B', ear: '#C2A077' };
    }
    if (coatStr.includes('brown') || name === 'goliath') {
      return { primary: '#78350F', secondary: '#5C290D', ear: '#92400E' };
    }
    if (coatStr.includes('grey') || name === 'thunder') {
      return { primary: '#94A3B8', secondary: '#64748B', ear: '#78909C' };
    }
    return { primary: '#FFFFFF', secondary: '#E2E8F0', ear: '#FCE4EC' };
  };

  const resolveHorn = (): { color: string; hasHorns: boolean; curved: boolean } => {
    if (hornStr === 'none') return { color: 'transparent', hasHorns: false, curved: false };
    if (hornStr.includes('curved black')) return { color: '#111827', hasHorns: true, curved: true };
    if (hornStr.includes('supernova gold') || hornStr.includes('gold')) return { color: '#FACC15', hasHorns: true, curved: hornStr.includes('gold') };
    if (hornStr.includes('pearly') || hornStr.includes('pearl')) return { color: '#F1F5F9', hasHorns: true, curved: false };
    if (hornStr.includes('ivory')) return { color: '#FFFFF0', hasHorns: true, curved: true };
    if (hornStr.includes('dark brown')) return { color: '#451A03', hasHorns: true, curved: false };
    if (hornStr.includes('tan')) return { color: '#D2B48C', hasHorns: true, curved: false };
    if (hornStr.includes('grey')) return { color: '#64748B', hasHorns: true, curved: false };
    if (hornStr.includes('silver')) return { color: '#E2E8F0', hasHorns: true, curved: false };
    if (hornStr.includes('white')) return { color: '#F8FAFC', hasHorns: true, curved: false };
    if (hornStr.includes('black')) return { color: '#111827', hasHorns: true, curved: true };
    if (hornStr.includes('budding')) return { color: '#A16207', hasHorns: true, curved: false };
    return { color: '#FFF9E3', hasHorns: true, curved: false };
  };

  const resolveEye = (): string => {
    if (eyeStr.includes('solar flare')) return '#FF6B00';
    if (eyeStr.includes('cosmic blue') || eyeStr.includes('ice blue')) return '#38BDF8';
    if (eyeStr.includes('blue')) return '#3B82F6';
    if (eyeStr.includes('violet')) return '#A855F7';
    if (eyeStr.includes('dark red')) return '#DC2626';
    if (eyeStr.includes('green')) return '#22C55E';
    if (eyeStr.includes('hazel')) return '#A16207';
    if (eyeStr.includes('brown')) return '#78350F';
    if (eyeStr.includes('black')) return '#0F172A';
    if (eyeStr.includes('golden')) return '#FACC15';
    return '#FBBF24';
  };

  return {
    coat: resolveCoat(),
    horn: resolveHorn(),
    eye: resolveEye()
  };
}

export const renderSnowy = (
  ctx: CanvasRenderingContext2D,
  char: GoatCharacteristics,
  sizeScale: number,
  bobOffset: number
) => {
  const palette = resolveGoatHexPalette(char);
  const goatColor = palette.coat.primary;
  const secondaryColor = palette.coat.secondary;
  const earColor = palette.coat.ear;

  // Neck
  ctx.fillStyle = goatColor;
  ctx.beginPath();
  ctx.moveTo(-100 * sizeScale, 150);
  ctx.lineTo(-60 * sizeScale, -150 * sizeScale);
  ctx.lineTo(60 * sizeScale, -150 * sizeScale);
  ctx.lineTo(100 * sizeScale, 150);
  ctx.fill();

  // Pattern details (spots / tricolor / dappled / cosmic / solar flare)
  if (palette.coat.pattern === 'spotted' || palette.coat.pattern === 'dappled') {
    ctx.fillStyle = secondaryColor;
    const spots = [
      { x: -35, y: 10, r: 18 },
      { x: 25, y: -50, r: 16 },
      { x: -18, y: -115, r: 13 },
      { x: 32, y: 40, r: 20 }
    ];
    spots.forEach(s => {
      ctx.beginPath();
      ctx.arc(s.x * sizeScale, s.y * sizeScale, s.r * sizeScale, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (palette.coat.pattern === 'tricolor') {
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.ellipse(-38 * sizeScale, -10 * sizeScale, 32 * sizeScale, 55 * sizeScale, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.ellipse(40 * sizeScale, 35 * sizeScale, 28 * sizeScale, 45 * sizeScale, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (palette.coat.pattern === 'cosmic' || palette.coat.pattern === 'obsidian_flare') {
    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = Math.max(2, 3 * sizeScale);
    ctx.beginPath();
    ctx.moveTo(-40 * sizeScale, 40 * sizeScale);
    ctx.lineTo(0, -100 * sizeScale);
    ctx.lineTo(40 * sizeScale, 40 * sizeScale);
    ctx.stroke();
  }

  // Head & Ears (independent articulation driven by biometric gait bobOffset while neck stays anchored)
  const earBob = Math.max(-14, Math.min(14, bobOffset * 0.45));
  ctx.save();
  ctx.translate(0, earBob);

  // Head
  ctx.fillStyle = goatColor;
  ctx.beginPath();
  ctx.ellipse(0, -180 * sizeScale, 80 * sizeScale, 100 * sizeScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Muzzle / blaze subtle outline for dark coats so silhouette pops cleanly
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = Math.max(1.5, 2 * sizeScale);
  ctx.stroke();

  // Ears
  ctx.fillStyle = earColor;
  ctx.beginPath();
  ctx.ellipse(-90 * sizeScale, -230 * sizeScale, 30 * sizeScale, 60 * sizeScale, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(90 * sizeScale, -230 * sizeScale, 30 * sizeScale, 60 * sizeScale, 0.5, 0, Math.PI * 2);
  ctx.fill();

  // Horns (if any — e.g. Shadow has 'None', Willow has 'Budding')
  if (palette.horn.hasHorns) {
    const hornHeight = (char.hornColor || '').toLowerCase().includes('budding') ? -295 : -380;
    if (palette.horn.curved) {
      ctx.strokeStyle = palette.horn.color;
      ctx.lineWidth = Math.max(8, 18 * sizeScale);
      ctx.beginPath();
      ctx.arc(-55 * sizeScale, -255 * sizeScale, 42 * sizeScale, Math.PI, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(55 * sizeScale, -255 * sizeScale, 42 * sizeScale, Math.PI * 1.1, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = palette.horn.color;
      ctx.beginPath();
      ctx.moveTo(-40 * sizeScale, -250 * sizeScale);
      ctx.lineTo(-75 * sizeScale, hornHeight * sizeScale);
      ctx.lineTo(-20 * sizeScale, -270 * sizeScale);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(40 * sizeScale, -250 * sizeScale);
      ctx.lineTo(75 * sizeScale, hornHeight * sizeScale);
      ctx.lineTo(20 * sizeScale, -270 * sizeScale);
      ctx.fill();
    }
  }

  // Eyes (with slight subtle glow contrast against dark coats)
  ctx.fillStyle = palette.eye;
  ctx.beginPath();
  ctx.arc(-30 * sizeScale, -210 * sizeScale, 8 * sizeScale, 0, Math.PI * 2);
  ctx.arc(30 * sizeScale, -210 * sizeScale, 8 * sizeScale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};
