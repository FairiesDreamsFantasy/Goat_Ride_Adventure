import {
  Obstacle,
  PlayerState,
  ComputerOpponent,
  TreatItem,
  RiderCharacter,
  ViewMode,
  VisualMode,
  VisualPreferences
} from '../Logic/types';
import { resolveGoatVisualRenderer } from '../../Characters/GoatDispatcher';
import { resolveGoatHexPalette } from '../../Characters/Goats/Snowy/GoatVisuals';
import { calculateOpponentAnimationPose, evaluateBiometricGoatGait } from '../AI/In-Game/Animations';
import { calculateRiderDynamicLean, resolveRiderBiometricProfile } from '../AI/In-Game/Category/Rider';
import {
  MONOCHROME_PROFILES,
  PIXELATION_PROFILES,
  DOT_MATRIX_DATA
} from '../AI/In-Game/Category/Visuals/Animations';
import { sharedResolutionRuntimePipeline } from './Resolution/Runtimes';
import { sharedAnimationRuntimePipeline } from './Animations/Runtimes';
import { sharedPolyglotGraphicsWasm } from '../Engine/Assembly/Web_Assembly/General';

export interface RenderOptions {
  viewMode?: ViewMode;
  visualMode?: VisualMode;
  visualPreferences?: VisualPreferences;
  countdownText?: string | null;
  rider?: RiderCharacter | null;
  hasApiKey?: boolean;
}

let pixelOffscreenCanvas: HTMLCanvasElement | null = null;

interface CachedCanvasLayout {
  cssWidth: number;
  cssHeight: number;
  dpr: number;
  dirty: boolean;
}

const canvasLayoutCache = new WeakMap<HTMLCanvasElement, CachedCanvasLayout>();
const observedCanvases = new WeakSet<HTMLCanvasElement>();

function getCachedCanvasLayout(canvas: HTMLCanvasElement): { cssWidth: number; cssHeight: number; dpr: number } {
  let cached = canvasLayoutCache.get(canvas);

  if (typeof window !== 'undefined' && !observedCanvases.has(canvas)) {
    observedCanvases.add(canvas);
    const markDirty = () => {
      const entry = canvasLayoutCache.get(canvas);
      if (entry) entry.dirty = true;
    };
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(markDirty);
      ro.observe(canvas);
    }
    window.addEventListener('resize', markDirty, { passive: true });
    window.addEventListener('orientationchange', markDirty, { passive: true });
  }

  if (!cached || cached.dirty) {
    const rect = canvas.getBoundingClientRect();
    const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    sharedResolutionRuntimePipeline.notifyResize(rect.width || 800, rect.height || 500, rawDpr);
    const resolved = sharedResolutionRuntimePipeline.resolveSurface(
      rect.width || 800,
      rect.height || 500,
      rawDpr
    );
    cached = {
      cssWidth: resolved.cssWidth,
      cssHeight: resolved.cssHeight,
      dpr: resolved.dpr,
      dirty: false
    };
    canvasLayoutCache.set(canvas, cached);
  }

  return cached;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const maybeRoundRect = (ctx as CanvasRenderingContext2D & {
    roundRect?: (x: number, y: number, w: number, h: number, radii?: number | number[]) => void;
  }).roundRect;
  if (typeof maybeRoundRect === 'function') {
    maybeRoundRect.call(ctx, x, y, w, h, r);
    return;
  }
  const radius = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function resolveVisualPrefs(options: RenderOptions): VisualPreferences {
  if (options.visualPreferences) {
    return options.visualPreferences;
  }
  const vm = options.visualMode || 'standard';
  if (vm === 'grayscale') {
    return { dimensionMode: '3d', colorMode: 'grayscale', monochromeVariant: 'high_contrast_bw', dotMatrix: false };
  }
  if (vm === 'monochrome_green') {
    return { dimensionMode: '3d', colorMode: 'monochrome', monochromeVariant: 'p1_green_phosphor', dotMatrix: false };
  }
  if (vm === 'monochrome_amber') {
    return { dimensionMode: '3d', colorMode: 'monochrome', monochromeVariant: 'amber_crt', dotMatrix: false };
  }
  if (vm === 'high_contrast') {
    return { dimensionMode: '3d', colorMode: 'high_contrast', monochromeVariant: 'high_contrast_bw', dotMatrix: false };
  }
  if (vm === 'pixelated') {
    return { dimensionMode: 'pixelations', colorMode: 'full_color', monochromeVariant: 'p1_green_phosphor', dotMatrix: false };
  }
  return { dimensionMode: '3d', colorMode: 'full_color', monochromeVariant: 'p1_green_phosphor', dotMatrix: false };
}

function getEnvironment(level: number, hasApiKey?: boolean) {
  const envs = [
    'farm', 'jungle', 'desert', 'city', 'mountain', 'cave',
    'europe', 'china', 'vietnam', 'thailand', 'philippines',
    'australia', 'new_zealand', 'argentina', 'montana',
    'nebula_plains', 'crystal_canyon', 'lava_lake', 'steam_station', 'ghost_grove',
    'pixel_peaks', 'cyber_city', 'glitch_glade', 'ice_glacier', 'dungeon'
  ];
  if (hasApiKey && level > 25) {
    const premiumEnvs = [
      'nebula_plains', 'cyber_city', 'glitch_glade', 'lava_lake',
      'steam_station', 'crystal_canyon', 'ice_glacier', 'dungeon'
    ];
    return premiumEnvs[(level - 26) % premiumEnvs.length];
  }
  return envs[(level - 1) % envs.length];
}

function resolveRiderHairHex(hairColor: string): string {
  const c = (hairColor || '').toLowerCase();
  if (c.includes('blonde')) return '#FDE047';
  if (c.includes('auburn')) return '#9A3412';
  if (c.includes('red') || c.includes('ginger')) return '#DC2626';
  if (c.includes('purple')) return '#A855F7';
  if (c.includes('white')) return '#F8FAFC';
  if (c.includes('grey') || c.includes('salt')) return '#94A3B8';
  if (c.includes('brown')) return '#5C290D';
  if (c.includes('shaved')) return '#D2B48C';
  return '#18181B';
}

function resolveRiderAttireHex(attireSummer: string): string {
  const s = (attireSummer || '').toLowerCase();
  if (s.includes('indigo') || s.includes('kimono')) return '#3730A3';
  if (s.includes('kente') || s.includes('vibrant')) return '#EAB308';
  if (s.includes('white') || s.includes('jalabiya')) return '#F1F5F9';
  if (s.includes('green') || s.includes('explorer') || s.includes('hemp')) return '#15803D';
  if (s.includes('ocean') || s.includes('blue')) return '#0284C7';
  return '#EC4899';
}

function computeVisualGaitMotion(player: PlayerState, frameCount: number, amplitudePx: number) {
  const phaseRad =
    typeof player.gaitPhase === 'number' && Number.isFinite(player.gaitPhase)
      ? player.gaitPhase * Math.PI * 2
      : frameCount * Math.max(0.05, player.speed * 0.1);
  const gaitEval = evaluateBiometricGoatGait(player.characteristics, player.speed, player.rider);
  const airAttenuation = player.isJumping ? 0.25 : 1.0;
  const speedNorm = Math.min(1.4, player.speed / 3.5);
  const wasmPose = sharedPolyglotGraphicsWasm.computeGaitPose(
    phaseRad,
    amplitudePx,
    gaitEval.headBobAmplitudeMultiplier,
    speedNorm,
    gaitEval.legSwingRadians,
    airAttenuation,
    0,
    0
  );

  const stabilized = sharedAnimationRuntimePipeline.stabilizePlayerPose(
    wasmPose.headBob,
    wasmPose.bodySway,
    wasmPose.legSwing,
    player.rotation,
    frameCount
  );
  return {
    headBob: stabilized.headBob,
    bodySway: stabilized.bodySway,
    legSwing: stabilized.legSwing
  };
}

function drawRiderOverlay(
  ctx: CanvasRenderingContext2D,
  rider: RiderCharacter,
  player: PlayerState,
  bobOffset: number,
  w: number,
  h: number
) {
  const dwarfScale = rider.isDwarf ? 0.78 : 1.0;
  const riderProfile = resolveRiderBiometricProfile(rider);
  const leanDeg = calculateRiderDynamicLean(player.rotation * 12, 0, riderProfile);
  const leanRad = (leanDeg * Math.PI) / 180;

  ctx.save();
  ctx.translate(w / 2, h - 115 + bobOffset * 0.45);
  ctx.rotate(leanRad * 0.35);
  ctx.scale(dwarfScale, dwarfScale);

  const jacketColor = resolveRiderAttireHex(rider.attire?.summer || '');
  const hairColor = resolveRiderHairHex(rider.hairColor || '');

  // Shoulders / Torso seen from rear-mounted rider camera
  ctx.fillStyle = jacketColor;
  ctx.beginPath();
  drawRoundedRectPath(ctx, -48, -68, 96, 95, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Head
  ctx.fillStyle = hairColor;
  ctx.beginPath();
  ctx.arc(0, -96, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Scarf / Collar accent
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(-16, -72, 32, 8);

  // Subtle name badge
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(-44, 10, 88, 18);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(rider.name.toUpperCase(), 0, 19);

  ctx.restore();
}

export function renderFrame(
  canvas: HTMLCanvasElement,
  player: PlayerState,
  level: number,
  obstacles: Obstacle[] = [],
  frameCount: number = 0,
  opponents: ComputerOpponent[] = [],
  treats: TreatItem[] = [],
  options: RenderOptions = {}
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { cssWidth: w, cssHeight: h, dpr } = getCachedCanvasLayout(canvas);
  const targetWidth = Math.max(1, Math.floor(w * dpr));
  const targetHeight = Math.max(1, Math.floor(h * dpr));

  if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
  }

  const visualMode: VisualMode = options.visualMode || 'standard';
  const visualPrefs = resolveVisualPrefs(options);
  const viewMode: ViewMode = options.viewMode || player.viewMode || 'POV';
  const hasApiKey = options.hasApiKey ?? (typeof window !== 'undefined' && !!localStorage.getItem('FDF_AI_API_KEY'));

  ctx.save();
  ctx.scale(dpr, dpr);

  // Apply canvas filter strictly from VisualPreferences colorMode (Pixelations stays Full Color by default!)
  const hasFilterSupport = 'filter' in ctx;
  if (hasFilterSupport) {
    if (visualPrefs.colorMode === 'grayscale') {
      ctx.filter = 'grayscale(100%) contrast(115%)';
    } else if (visualPrefs.colorMode === 'high_contrast') {
      ctx.filter = 'contrast(165%) saturate(135%) brightness(108%)';
    } else if (visualPrefs.colorMode === 'monochrome') {
      if (visualPrefs.monochromeVariant === 'p1_green_phosphor') {
        ctx.filter = 'grayscale(100%) sepia(100%) hue-rotate(70deg) saturate(260%) contrast(120%)';
      } else if (visualPrefs.monochromeVariant === 'amber_crt') {
        ctx.filter = 'grayscale(100%) sepia(100%) hue-rotate(8deg) saturate(300%) contrast(118%)';
      } else if (visualPrefs.monochromeVariant === 'paper_white') {
        ctx.filter = 'grayscale(100%) contrast(115%) brightness(112%) sepia(14%)';
      } else {
        ctx.filter = 'grayscale(100%) contrast(210%) brightness(108%)';
      }
    } else if (ctx.filter !== 'none') {
      ctx.filter = 'none';
    }
  }

  // Scientific Path Curvature — computed in WebAssembly v1 relative to player.z so road/obstacles stay locked together
  const relativeCurveAt = (z: number) => sharedPolyglotGraphicsWasm.curveOffset(z, player.z, level);

  const env = getEnvironment(level, hasApiKey);
  let cameraMode: 'normal' | 'pits' | 'tunnel' = 'normal';
  if (env === 'dungeon') {
    const cycleZ = player.z % 9000;
    if (cycleZ >= 3000 && cycleZ < 6000) {
      cameraMode = 'pits';
    } else if (cycleZ >= 6000 && cycleZ < 9000) {
      cameraMode = 'tunnel';
    }
  }

  // A. SIDEWAYS TUNNEL GRAPHICS SHIFT
  if (cameraMode === 'tunnel') {
    ctx.fillStyle = '#424242';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#212121';
    ctx.fillRect(0, 0, w, h * 0.25);

    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.25);
    ctx.lineTo(w, h * 0.25);
    ctx.stroke();

    ctx.strokeStyle = '#353535';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const wallScroll = player.z * 0.15;
    for (let sx = 0; sx <= w + 40; sx += 40) {
      const carveY = h * 0.48 + Math.sin((sx + wallScroll) * 0.005) * 50 + Math.cos((sx + wallScroll) * 0.012) * 20;
      if (sx === 0) ctx.moveTo(sx, carveY);
      else ctx.lineTo(sx, carveY);
    }
    ctx.stroke();

    ctx.fillStyle = '#37474F';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);

    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 2;
    const tileScroll = (player.z * 1.5) % 200;
    for (let fx = -tileScroll; fx < w; fx += 200) {
      ctx.beginPath();
      ctx.moveTo(fx, h * 0.72);
      ctx.lineTo(fx, h);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.lineTo(w, h * 0.72);
    ctx.stroke();

    obstacles.forEach(obs => {
      const obsX = w / 2 + (obs.z - player.z) * 1.2;
      const obsLaneOffset = (obs.x / 400) * 80;
      const obsY = h * 0.72 + obsLaneOffset;

      if (obsX > -200 && obsX < w + 200) {
        ctx.save();
        ctx.translate(obsX, obsY);
        if (obs.type === 'log') {
          ctx.fillStyle = '#5D4037';
          ctx.fillRect(-20, -10, 40, 20);
          ctx.strokeStyle = '#3E2723';
          ctx.strokeRect(-20, -10, 40, 20);
        } else if (obs.type === 'rock') {
          ctx.fillStyle = '#757575';
          ctx.beginPath();
          ctx.moveTo(-20, 0);
          ctx.lineTo(0, -25);
          ctx.lineTo(20, 0);
          ctx.fill();
        } else if (obs.type === 'bush') {
          ctx.fillStyle = '#2E7D32';
          ctx.beginPath();
          ctx.ellipse(0, -10, 25, 20, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#8B4513';
          ctx.fillRect(-15, -30, 30, 30);
        }
        ctx.restore();
      }
    });

    opponents.forEach(opp => {
      const oppX = w / 2 + (opp.z - player.z) * 1.2;
      const oppLaneOffset = (opp.x / 400) * 80;
      const oppY = h * 0.72 + oppLaneOffset - opp.y * 1.2;

      if (oppX > -100 && oppX < w + 100) {
        ctx.save();
        ctx.translate(oppX, oppY);
        const actualSize = 25 * (opp.size === 'small' ? 0.75 : opp.size === 'largest' ? 1.4 : 1.1);
        const pose = calculateOpponentAnimationPose(opp, frameCount, actualSize);

        ctx.fillStyle = opp.color || '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(0, 0, actualSize * 0.6, actualSize * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = opp.color || '#FFFFFF';
        ctx.lineWidth = Math.max(1.5, actualSize * 0.08);
        ctx.beginPath();
        ctx.moveTo(-actualSize * 0.3, actualSize * 0.2);
        ctx.lineTo(-actualSize * 0.3 + pose.leadLegOffset * 0.5, actualSize * 0.6);
        ctx.moveTo(actualSize * 0.3, actualSize * 0.2);
        ctx.lineTo(actualSize * 0.3 + pose.trailLegOffset * 0.5, actualSize * 0.6);
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(actualSize * 0.4, -actualSize * 0.22 + pose.headBobOffset * 0.2, actualSize * 0.22, actualSize * 0.14, -Math.PI / 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#B8860B';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(actualSize * 0.35, -actualSize * 0.3);
        ctx.quadraticCurveTo(actualSize * 0.45, -actualSize * 0.55, actualSize * 0.55, -actualSize * 0.45);
        ctx.stroke();

        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(-20, -actualSize * 0.8 - 10, 40, 10);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(opp.name, 0, -actualSize * 0.8 - 3);
        ctx.restore();
      }
    });

    const pLaneOffset = (player.x / 400) * 80;
    const pY = h * 0.72 + pLaneOffset - player.y * 1.2;
    ctx.save();
    ctx.translate(w / 2, pY);

    const { headBob, bodySway, legSwing } = computeVisualGaitMotion(player, frameCount, 5.5);

    const pScale = 30 * (player.characteristics.size === 'small' ? 0.75 : (player.characteristics.size === 'largest' || player.characteristics.size === 'giant') ? 1.4 : 1.1);
    const goatPalette = resolveGoatHexPalette(player.characteristics);
    const bodyColor = goatPalette.coat.primary;
    ctx.fillStyle = bodyColor;

    ctx.beginPath();
    ctx.ellipse(0, bodySway, pScale * 0.6, pScale * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();

    const pLegOffset = legSwing * (pScale * 0.35);
    ctx.strokeStyle = bodyColor;
    ctx.lineWidth = Math.max(2, pScale * 0.08);
    ctx.beginPath();
    ctx.moveTo(-pScale * 0.3, pScale * 0.2 + bodySway);
    ctx.lineTo(-pScale * 0.3 + pLegOffset, pScale * 0.65 + bodySway);
    ctx.moveTo(pScale * 0.3, pScale * 0.2 + bodySway);
    ctx.lineTo(pScale * 0.3 - pLegOffset, pScale * 0.65 + bodySway);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(pScale * 0.45, -pScale * 0.25 + headBob, pScale * 0.25, pScale * 0.16, -Math.PI / 6, 0, Math.PI * 2);
    ctx.fill();

    if (goatPalette.horn.hasHorns) {
      ctx.strokeStyle = goatPalette.horn.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(pScale * 0.4, -pScale * 0.38 + headBob);
      ctx.quadraticCurveTo(pScale * 0.5, -pScale * 0.65 + headBob, pScale * 0.6, -pScale * 0.55 + headBob);
      ctx.stroke();
    }

    ctx.fillStyle = goatPalette.eye;
    ctx.beginPath();
    ctx.arc(pScale * 0.5, -pScale * 0.28 + headBob, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawVisualOverlays(ctx, w, h, frameCount, visualMode, visualPrefs, options.countdownText);
    ctx.restore();
    return;
  }

  // B. FACE-TO-CAMERA PIT BRIDGE ROTATED VIEW LINK
  if (cameraMode === 'pits') {
    ctx.fillStyle = '#030305';
    ctx.fillRect(0, 0, w, h);

    const ceilingHeight = h * (0.15 + Math.sin(player.z * 0.0004) * 0.04);
    ctx.fillStyle = '#0d0d12';
    ctx.fillRect(0, 0, w, ceilingHeight);

    const shaftSpacing = 2000;
    const nextShaftZ = Math.floor(player.z / shaftSpacing) * shaftSpacing + shaftSpacing;
    const dzShaft = nextShaftZ - player.z;
    if (dzShaft > 0 && dzShaft < 3000) {
      const perspective = 400 / dzShaft;
      const screenX = w / 2 + (relativeCurveAt(nextShaftZ) - player.x) * perspective;
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      ctx.beginPath();
      ctx.moveTo(screenX - 80 * perspective, ceilingHeight);
      ctx.lineTo(screenX + 80 * perspective, ceilingHeight);
      ctx.lineTo(screenX + 240 * perspective, h);
      ctx.lineTo(screenX - 240 * perspective, h);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.fillStyle = '#263238';

    const xHorizonL = (-150 + relativeCurveAt(player.z + 3000) - player.x) * 0.05;
    const xHorizonR = (150 + relativeCurveAt(player.z + 3000) - player.x) * 0.05;
    const xBottomL = (-150 - player.x) * 10;
    const xBottomR = (150 - player.x) * 10;

    ctx.beginPath();
    ctx.moveTo(xHorizonL, 0);
    ctx.lineTo(xHorizonR, 0);
    ctx.lineTo(xBottomR, h / 2);
    ctx.lineTo(xBottomL, h / 2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#455A64';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(xHorizonL, 0); ctx.lineTo(xBottomL, h / 2);
    ctx.moveTo(xHorizonR, 0); ctx.lineTo(xBottomR, h / 2);
    ctx.stroke();

    ctx.strokeStyle = '#050508';
    ctx.lineWidth = 1;
    for (let depthY = 10; depthY < h / 2; depthY += 20) {
      ctx.beginPath();
      ctx.moveTo(-w / 2, depthY);
      ctx.lineTo(xBottomL + (xHorizonL - xBottomL) * (depthY / (h / 2)), depthY);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(xBottomR + (xHorizonR - xBottomR) * (depthY / (h / 2)), depthY);
      ctx.lineTo(w / 2, depthY);
      ctx.stroke();
    }
    ctx.restore();

    obstacles.forEach(obs => {
      const camZ = player.z + 1000;
      const dz = camZ - obs.z;
      if (dz > 0 && dz < 2000) {
        const perspective = 400 / dz;
        const dx = obs.x + relativeCurveAt(obs.z) - player.x;
        const screenX = w / 2 - dx * perspective;
        const screenY = h / 2 + (h / 4 * perspective);
        const size = 50 * perspective;
        const halfVisualWidth = ((obs.width || 1) * 100 / 2) * perspective;

        ctx.save();
        ctx.translate(screenX, screenY);
        if (obs.type === 'log') {
          ctx.fillStyle = '#5D4037';
          ctx.fillRect(-halfVisualWidth, -size * 0.5, halfVisualWidth * 2, size * 0.5);
        } else if (obs.type === 'rock') {
          ctx.fillStyle = '#757575';
          ctx.beginPath();
          ctx.moveTo(-halfVisualWidth, 0);
          ctx.lineTo(0, -size * 0.7);
          ctx.lineTo(halfVisualWidth, 0);
          ctx.fill();
        } else {
          ctx.fillStyle = '#1B5E20';
          ctx.beginPath();
          ctx.ellipse(0, -size * 0.3, halfVisualWidth, size * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    });

    opponents.forEach(opp => {
      const camZ = player.z + 1000;
      const dz = camZ - opp.z;
      if (dz > 0 && dz < 2500) {
        const perspective = 400 / dz;
        const dx = opp.x + relativeCurveAt(opp.z) - player.x;
        const screenX = w / 2 - dx * perspective;
        const screenY = h / 2 + (opp.y * perspective) + (10 * perspective);
        const size = 35 * perspective;
        const heightScale = opp.size === 'small' ? 0.75 : opp.size === 'largest' ? 1.4 : 1.1;
        const actualSize = size * heightScale;

        ctx.save();
        ctx.translate(screenX, screenY);
        ctx.fillStyle = opp.color || '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(0, -actualSize * 0.2, actualSize * 0.4, actualSize * 0.25, 0, 0, Math.PI * 2);
        ctx.fill();

        const legOffset = Math.sin(frameCount * 0.2 + opp.z) * (actualSize * 0.15);
        ctx.strokeStyle = opp.color || '#FFFFFF';
        ctx.lineWidth = Math.max(1.5, 2 * perspective);
        ctx.beginPath();
        ctx.moveTo(-actualSize * 0.2, 0);
        ctx.lineTo(-actualSize * 0.2, actualSize * 0.3 + legOffset);
        ctx.moveTo(actualSize * 0.2, 0);
        ctx.lineTo(actualSize * 0.2, actualSize * 0.3 - legOffset);
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(0, -actualSize * 0.55, actualSize * 0.25, actualSize * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#B8860B';
        ctx.beginPath();
        ctx.moveTo(-actualSize * 0.15, -actualSize * 0.8);
        ctx.quadraticCurveTo(-actualSize * 0.25, -actualSize * 1.1, -actualSize * 0.35, -actualSize * 1.0);
        ctx.moveTo(actualSize * 0.15, -actualSize * 0.8);
        ctx.quadraticCurveTo(actualSize * 0.25, -actualSize * 1.1, actualSize * 0.35, -actualSize * 1.0);
        ctx.stroke();

        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(-22 * perspective, -actualSize * 1.2, 44 * perspective, 10 * perspective);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `bold ${Math.max(6, 7 * perspective)}px monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(opp.name, 0, -actualSize * 1.2 + 6 * perspective);
        ctx.restore();
      }
    });

    ctx.save();
    const { headBob, bodySway } = computeVisualGaitMotion(player, frameCount, 14.0);
    ctx.translate(w / 2 + bodySway, h - 160 + headBob);
    ctx.rotate(-player.rotation * 1.5 + bodySway * 0.02);

    const sizeScale = player.characteristics.size === 'small' ? 1.6 : (player.characteristics.size === 'largest' || player.characteristics.size === 'giant') ? 2.8 : player.characteristics.size === 'large' ? 2.2 : 1.9;
    const renderGoat = resolveGoatVisualRenderer(player.goatId, player.characteristics);
    renderGoat(ctx, player.characteristics, sizeScale, headBob);
    ctx.restore();

    if (viewMode === 'Rider' && options.rider && options.rider.hasRiderView) {
      drawRiderOverlay(ctx, options.rider, player, headBob, w, h);
    }

    drawVisualOverlays(ctx, w, h, frameCount, visualMode, visualPrefs, options.countdownText);
    ctx.restore();
    return;
  }

  // C. STANDARD / DIMENSION MODES (2-D, 3-D, 2-D/3-D Mix, Simulated 3-D, Polygons, Pixelations)
  ctx.fillStyle = getSkyColor(env);
  ctx.fillRect(0, 0, w, h);

  if (visualPrefs.dimensionMode === '2d') {
    // Pure Orthographic 2-D Top-Lane Projection
    const groundColor = getGroundColor(env);
    ctx.fillStyle = groundColor;
    ctx.fillRect(0, h * 0.16, w, h * 0.84);

    // Flat horizontal 8-lane tracks
    const laneTop = h * 0.22;
    const laneAreaH = h * 0.68;
    const laneStep = laneAreaH / 8;
    for (let i = 0; i <= 8; i++) {
      const ly = laneTop + i * laneStep;
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, ly);
      ctx.lineTo(w, ly);
      ctx.stroke();
    }

    // Flat 2D scrolling distance stripes
    const scrollX = (player.z * 0.8) % 160;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    for (let sx = -scrollX; sx < w; sx += 160) {
      ctx.fillRect(sx, laneTop, 16, laneAreaH);
    }

    const mapLaneY = (xVal: number) => {
      const normalized = Math.max(-4, Math.min(3.5, xVal / 100));
      return laneTop + ((normalized + 4) / 8) * laneAreaH + laneStep * 0.45;
    };

    obstacles.forEach(obs => {
      const dz = obs.z - player.z;
      const ox = w * 0.28 + dz * 0.52;
      const oy = mapLaneY(obs.x);
      if (ox > -80 && ox < w + 80) {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.fillStyle = obs.type === 'rock' ? '#757575' : obs.type === 'bush' ? '#2E7D32' : '#795548';
        ctx.fillRect(-18, -16, 36, 32);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-18, -16, 36, 32);
        ctx.restore();
      }
    });

    treats.forEach(t => {
      if (t.collected) return;
      const dz = t.z - player.z;
      const tx = w * 0.28 + dz * 0.52;
      const ty = mapLaneY(t.x);
      if (tx > -60 && tx < w + 60) {
        ctx.fillStyle = t.spec?.color || '#FFD700';
        ctx.beginPath();
        ctx.arc(tx, ty, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    opponents.forEach(opp => {
      const dz = opp.z - player.z;
      const ox = w * 0.28 + dz * 0.52;
      const oy = mapLaneY(opp.x) - opp.y * 28;
      if (ox > -80 && ox < w + 80) {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.fillStyle = opp.color || '#FFFFFF';
        ctx.fillRect(-18, -12, 36, 20);
        ctx.fillStyle = '#FFF';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(opp.name, 0, -18);
        ctx.restore();
      }
    });

    // Player Goat in 2D orthographic plane
    const py = mapLaneY(player.x) - player.y * 45;
    const goatPalette2D = resolveGoatHexPalette(player.characteristics);
    ctx.save();
    ctx.translate(w * 0.28, py);
    ctx.fillStyle = goatPalette2D.coat.primary;
    ctx.fillRect(-24, -14, 48, 24);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.strokeRect(-24, -14, 48, 24);
    ctx.fillStyle = goatPalette2D.eye;
    ctx.beginPath();
    ctx.arc(16, -5, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawVisualOverlays(ctx, w, h, frameCount, visualMode, visualPrefs, options.countdownText);
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(w / 2, h / 2);

  // Horizon Ground (modulated for Simulated 3-D scanlines or Polygons tessellation)
  if (visualPrefs.dimensionMode === 'simulated_3d') {
    const stripCount = 16;
    const stripH = (h / 2) / stripCount;
    for (let s = 0; s < stripCount; s++) {
      const isAlt = (Math.floor(player.z / 90) + s) % 2 === 0;
      ctx.fillStyle = getGroundColor(env);
      ctx.fillRect(-w / 2, s * stripH, w, stripH + 1);
      if (isAlt) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
        ctx.fillRect(-w / 2, s * stripH, w, stripH + 1);
      }
    }
  } else if (visualPrefs.dimensionMode === 'polygons') {
    ctx.fillStyle = getGroundColor(env);
    ctx.fillRect(-w / 2, 0, w, h / 2);
    const cols = 8;
    const rows = 5;
    const cellW = w / cols;
    const cellH = (h / 2) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = -w / 2 + c * cellW;
        const py = r * cellH;
        const shade = ((r + c + Math.floor(player.z / 200)) % 2 === 0) ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.12)';
        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + cellW, py);
        ctx.lineTo(px + cellW * 0.5, py + cellH);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  } else {
    ctx.fillStyle = getGroundColor(env);
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0);
    ctx.lineTo(w / 2, 0);
    ctx.lineTo(w / 2, h / 2);
    ctx.lineTo(-w / 2, h / 2);
    ctx.fill();
  }

  if (env === 'dungeon') {
    const ceilingHeight = h * (0.12 + Math.sin(player.z * 0.0005) * 0.04);
    ctx.fillStyle = '#1c1c22';
    ctx.fillRect(-w / 2, -h / 2, w, ceilingHeight);

    const shaftSpacing = 2000;
    const nextShaftZ = Math.floor(player.z / shaftSpacing) * shaftSpacing;
    for (let offsetZ = -shaftSpacing; offsetZ <= shaftSpacing * 2; offsetZ += shaftSpacing) {
      const shaftZ = nextShaftZ + offsetZ;
      const dz = shaftZ - player.z;
      if (dz > 0 && dz < 3000) {
        const perspective = 400 / dz;
        const screenX = (relativeCurveAt(shaftZ) - player.x) * perspective;
        const shaftWidth = 140 * perspective;
        ctx.fillStyle = '#060609';
        ctx.fillRect(screenX - shaftWidth / 2, -h / 2, shaftWidth, ceilingHeight + h / 2);
        ctx.strokeStyle = '#2b2b35';
        ctx.lineWidth = Math.max(1, 1.5 * perspective);
        ctx.beginPath();
        for (let gx = -shaftWidth / 2; gx <= shaftWidth / 2; gx += 15 * perspective) {
          ctx.moveTo(screenX + gx, -h / 2);
          ctx.lineTo(screenX + gx, -h / 2 + ceilingHeight);
        }
        ctx.stroke();
      }
    }
  }

  // Grid with 8 Lanes and Relative Path Curves
  ctx.strokeStyle = visualMode === 'high_contrast' ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.16)';
  ctx.lineWidth = visualMode === 'high_contrast' ? 2 : 1;

  for (let laneIdx = -4; laneIdx <= 4; laneIdx++) {
    const laneX = laneIdx * 100;
    const xHorizon = (laneX + relativeCurveAt(player.z + 5000) - player.x) * 0.05;
    const xBottom = (laneX - player.x) * 10;

    ctx.beginPath();
    ctx.moveTo(xHorizon, 0);
    ctx.lineTo(xBottom, h / 2);
    ctx.stroke();
  }

  // Draw Obstacles in 3D perspective via WebAssembly v1 linear-memory projection
  obstacles.forEach(obs => {
    const proj = sharedPolyglotGraphicsWasm.projectPoint(
      obs.x,
      h / 4,
      obs.z,
      player.x,
      player.z,
      level,
      400,
      2000,
      h / 2
    );

    if (proj.visible) {
      const obstacleWidthInUnits = (obs.width || 1) * 100;
      const perspective = proj.perspective;
      const screenX = proj.screenX;
      const screenY = proj.screenY;

      const size = 50 * perspective;
      const halfVisualWidth = (obstacleWidthInUnits / 2) * perspective;

      ctx.save();
      ctx.translate(screenX, screenY);

      if (obs.type === 'log') {
        ctx.fillStyle = '#5D4037';
        ctx.fillRect(-halfVisualWidth, 0, halfVisualWidth * 2, size * 0.5);
        ctx.strokeStyle = '#3E2723';
        ctx.strokeRect(-halfVisualWidth, 0, halfVisualWidth * 2, size * 0.5);
      } else if (obs.type === 'rock') {
        ctx.fillStyle = '#757575';
        ctx.beginPath();
        ctx.moveTo(-halfVisualWidth, size * 0.5);
        ctx.lineTo(0, -size * 0.2);
        ctx.lineTo(halfVisualWidth, size * 0.5);
        ctx.fill();
      } else if (obs.type === 'bush') {
        ctx.fillStyle = '#2E7D32';
        ctx.beginPath();
        ctx.ellipse(0, size * 0.2, halfVisualWidth, size, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1B5E20';
        ctx.beginPath();
        ctx.ellipse(halfVisualWidth * 0.3, size * 0.1, halfVisualWidth * 0.6, size * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (obs.type === 'fence') {
        ctx.strokeStyle = '#A1887F';
        ctx.lineWidth = Math.max(1.5, 4 * perspective);
        ctx.strokeRect(-halfVisualWidth, 0, halfVisualWidth * 2, size * 0.3);
        ctx.beginPath();
        const posts = obs.width || 1;
        for (let pIdx = 0; pIdx <= posts; pIdx++) {
          const px = -halfVisualWidth + pIdx * ((halfVisualWidth * 2) / posts);
          ctx.moveTo(px, 0);
          ctx.lineTo(px, size * 0.5);
        }
        ctx.stroke();
      } else {
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(-halfVisualWidth, 0, halfVisualWidth * 2, size);
      }

      ctx.restore();
    }
  });

  // Draw Treats aligned to curved track via WebAssembly v1 projection
  treats.forEach(treat => {
    if (treat.collected) return;
    const proj = sharedPolyglotGraphicsWasm.projectPoint(
      treat.x,
      0,
      treat.z,
      player.x,
      player.z,
      level,
      400,
      2500,
      0
    );

    if (proj.visible) {
      const perspective = proj.perspective;
      const screenX = proj.screenX;
      const screenY = proj.screenY;
      const size = 30 * perspective;
      const bounce = Math.sin(frameCount * 0.1) * 10 * perspective;

      ctx.save();
      ctx.translate(screenX, screenY - bounce - size);

      ctx.fillStyle = treat.spec?.color || '#F59E0B';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `${Math.max(10, size * 0.6)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(treat.spec?.iconSymbol || '★', 0, 0);

      ctx.restore();
    }
  });

  // Draw Computer Opponents with WebAssembly v1 projection & biomechanical animation poses
  opponents.forEach(opp => {
    const proj = sharedPolyglotGraphicsWasm.projectPoint(
      opp.x,
      opp.y + 35,
      opp.z,
      player.x,
      player.z,
      level,
      400,
      2500,
      0
    );

    if (proj.visible) {
      const perspective = proj.perspective;
      const screenX = proj.screenX;
      const screenY = proj.screenY;

      const size = 35 * perspective;
      const heightScale = opp.size === 'small' ? 0.75 : (opp.size === 'largest' || opp.size === 'giant') ? 1.4 : 1.1;
      const actualSize = size * heightScale;

      const pose = calculateOpponentAnimationPose(opp, frameCount, actualSize);
      const stumbleWobble = pose.wobbleOffset * (6 * perspective);

      ctx.save();
      ctx.translate(screenX, screenY + stumbleWobble);
      ctx.rotate(pose.bankingAngle * 0.5);

      ctx.fillStyle = opp.color || '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(0, 0, actualSize * 0.5, actualSize * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = opp.color || '#FFFFFF';
      ctx.lineWidth = Math.max(1, 2.5 * perspective);
      ctx.beginPath();
      ctx.moveTo(-actualSize * 0.3, actualSize * 0.2);
      ctx.lineTo(-actualSize * 0.3 + pose.leadLegOffset * 0.6, actualSize * 0.5);
      ctx.moveTo(actualSize * 0.3, actualSize * 0.2);
      ctx.lineTo(actualSize * 0.3 + pose.trailLegOffset * 0.6, actualSize * 0.5);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(actualSize * 0.4, -actualSize * 0.2 + pose.headBobOffset * 0.25, actualSize * 0.22, actualSize * 0.14, -Math.PI / 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#B8860B';
      ctx.lineWidth = Math.max(0.8, 1.5 * perspective);
      ctx.beginPath();
      ctx.moveTo(actualSize * 0.35, -actualSize * 0.35);
      ctx.quadraticCurveTo(actualSize * 0.45, -actualSize * 0.65, actualSize * 0.55, -actualSize * 0.55);
      ctx.stroke();

      const isStumbling = !!(opp.stumbleTimer && opp.stumbleTimer > 0);
      ctx.fillStyle = isStumbling ? 'rgba(185, 28, 28, 0.85)' : opp.isDrafting ? 'rgba(217, 119, 6, 0.85)' : 'rgba(23, 23, 23, 0.7)';
      const labelW = (opp.isDrafting ? 55 : 45) * perspective;
      const labelH = 12 * perspective;
      ctx.fillRect(-labelW / 2, -actualSize * 0.9, labelW, labelH);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `bold ${Math.max(7, Math.floor(7.5 * perspective))}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const displayText = isStumbling ? `${opp.name} !` : opp.isDrafting ? `${opp.name} *` : opp.name;
      ctx.fillText(displayText, 0, -actualSize * 0.9 + labelH / 2);

      ctx.restore();
    }
  });

  ctx.restore();

  // Draw Player Goat (POV vs Rider camera offset)
  const { headBob, bodySway } = computeVisualGaitMotion(player, frameCount, 17.5);

  const isRiderViewActive = viewMode === 'Rider' && !!(options.rider && options.rider.hasRiderView);
  const viewScaleModifier = isRiderViewActive ? 0.82 : 1.0;
  const cameraElevation =
    (player.characteristics.size === 'small'
      ? 100
      : (player.characteristics.size === 'largest' || player.characteristics.size === 'giant')
        ? 250
        : player.characteristics.size === 'large'
          ? 200
          : 150) * (isRiderViewActive ? 0.9 : 1.0);

  ctx.save();
  ctx.translate(w / 2 + bodySway, h - cameraElevation + headBob - (player.y * 85));
  ctx.rotate(player.rotation * 1.2 + bodySway * 0.015);

  const sizeScale =
    (player.characteristics.size === 'small'
      ? 1.5
      : (player.characteristics.size === 'largest' || player.characteristics.size === 'giant')
        ? 2.8
        : player.characteristics.size === 'large'
          ? 2.2
          : 1.8) * viewScaleModifier;
  const renderGoat = resolveGoatVisualRenderer(player.goatId, player.characteristics);
  renderGoat(ctx, player.characteristics, sizeScale, headBob);
  ctx.restore();

  if (isRiderViewActive && options.rider) {
    drawRiderOverlay(ctx, options.rider, player, headBob - player.y * 85, w, h);
  }

  // Overlays (Cameo Statue)
  drawCameos(ctx, w, h, player, relativeCurveAt);

  // Pixelated (Full Color default + optional Dot Matrix) / Monochrome glow / Countdown overlays
  drawVisualOverlays(ctx, w, h, frameCount, visualMode, visualPrefs, options.countdownText);

  ctx.restore();
}

function drawVisualOverlays(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frameCount: number,
  visualMode: VisualMode,
  visualPrefs: VisualPreferences,
  countdownText?: string | null
) {
  // 1. Pixelations pass (downsampled mosaic keeping Full Color by default, plus optional Dot Matrix)
  if (visualPrefs.dimensionMode === 'pixelations' || visualMode === 'pixelated') {
    const profile = PIXELATION_PROFILES.arcade_classic;
    if (typeof document !== 'undefined') {
      if (!pixelOffscreenCanvas) {
        pixelOffscreenCanvas = document.createElement('canvas');
      }
      const pw = Math.max(120, Math.min(320, Math.round(profile.targetHorizontalPixels * 0.7)));
      const ph = Math.max(75, Math.min(200, Math.round(pw * (h / Math.max(1, w)))));
      pixelOffscreenCanvas.width = pw;
      pixelOffscreenCanvas.height = ph;
      const pctx = pixelOffscreenCanvas.getContext('2d');
      if (pctx) {
        pctx.imageSmoothingEnabled = false;
        pctx.clearRect(0, 0, pw, ph);
        pctx.drawImage(ctx.canvas, 0, 0, pw, ph);
        const prevSmoothing = ctx.imageSmoothingEnabled;
        const prevFilter = ctx.filter;
        ctx.filter = 'none';
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(pixelOffscreenCanvas, 0, 0, w, h);
        ctx.imageSmoothingEnabled = prevSmoothing;
        ctx.filter = prevFilter;
      }
    }

    if (visualPrefs.dotMatrix) {
      ctx.filter = 'none';
      const pitchX = Math.max(5, Math.round(DOT_MATRIX_DATA.DEFAULT_DOT_MATRIX_CONFIG.dotPitchPx));
      const pitchY = pitchX;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
      for (let y = 0; y < h; y += pitchY) {
        ctx.fillRect(0, y, w, 1.5);
      }
      for (let x = 0; x < w; x += pitchX) {
        ctx.fillRect(x, 0, 1.5, h);
      }
    }
  } else if (visualPrefs.dimensionMode === '2d_3d_mix') {
    // Stylized 2D/3D hybrid scan border frame
    ctx.filter = 'none';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, w - 16, h - 16);
  } else if (visualPrefs.dimensionMode === 'polygons') {
    ctx.filter = 'none';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.fillRect(0, 0, w, h);
  }

  ctx.filter = 'none';

  // 2. Monochrome Phosphor tint glow overlay
  if (visualPrefs.colorMode === 'monochrome') {
    const profile =
      MONOCHROME_PROFILES[visualPrefs.monochromeVariant] || MONOCHROME_PROFILES.p1_green_phosphor;
    ctx.fillStyle = profile.glowColor.replace('0.4', '0.07').replace('0.5', '0.06');
    ctx.fillRect(0, 0, w, h);
  }

  if (countdownText) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(0, 0, w, h);

    const pulse = 1 + Math.sin(frameCount * 0.25) * 0.04;
    ctx.translate(w / 2, h / 2);
    ctx.scale(pulse, pulse);

    ctx.fillStyle = countdownText === 'GO!' ? '#34D399' : '#FBBF24';
    ctx.font = '900 72px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(countdownText, 0, 0);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(countdownText === 'GO!' ? 'GALLOP ENGAGED' : 'GET READY TO RIDE', 0, 56);
    ctx.restore();
  }
}

function getSkyColor(env: string) {
  switch (env) {
    case 'farm': return '#7DD3FC';
    case 'europe': return '#A5C1DC';
    case 'china': return '#D32F2F';
    case 'vietnam': return '#66BB6A';
    case 'thailand': return '#FFB300';
    case 'philippines': return '#0288D1';
    case 'australia': return '#FF7043';
    case 'new_zealand': return '#43A047';
    case 'argentina': return '#81D4FA';
    case 'montana': return '#90A4AE';
    case 'desert': return '#F4A460';
    case 'city': return '#1a1a2e';
    case 'mountain': return '#87CEEB';
    case 'cave': return '#050508';
    case 'jungle': return '#228B22';
    case 'ice_glacier': return '#E0F7FA';
    case 'dungeon': return '#111115';
    case 'nebula_plains': return '#1B0B3B';
    case 'crystal_canyon': return '#3B0764';
    case 'lava_lake': return '#450A0A';
    case 'steam_station': return '#27272A';
    case 'ghost_grove': return '#0F172A';
    case 'pixel_peaks': return '#1D4ED8';
    case 'cyber_city': return '#090D16';
    case 'glitch_glade': return '#064E3B';
    default: return '#87CEEB';
  }
}

function getGroundColor(env: string) {
  switch (env) {
    case 'farm': return '#4ADE80';
    case 'europe': return '#455A64';
    case 'china': return '#8D6E63';
    case 'vietnam': return '#1B5E20';
    case 'thailand': return '#F9A825';
    case 'philippines': return '#01579B';
    case 'australia': return '#BF360C';
    case 'new_zealand': return '#2E7D32';
    case 'argentina': return '#E1F5FE';
    case 'montana': return '#546E7A';
    case 'desert': return '#EDC9AF';
    case 'city': return '#333333';
    case 'mountain': return '#A9A9A9';
    case 'cave': return '#2B1B17';
    case 'jungle': return '#006400';
    case 'ice_glacier': return '#E2E8F0';
    case 'dungeon': return '#2c3539';
    case 'nebula_plains': return '#2E1065';
    case 'crystal_canyon': return '#6D28D9';
    case 'lava_lake': return '#991B1B';
    case 'steam_station': return '#52525B';
    case 'ghost_grove': return '#1E293B';
    case 'pixel_peaks': return '#475569';
    case 'cyber_city': return '#111827';
    case 'glitch_glade': return '#065F46';
    default: return '#4ADE80';
  }
}

function drawCameos(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  player: PlayerState,
  relativeCurveAt: (z: number) => number
) {
  const statue = { x: 100, z: 500 };
  const dx = statue.x + relativeCurveAt(statue.z) - player.x;
  const dz = statue.z - player.z;

  if (dz > 0 && dz < 2000) {
    const perspective = 1000 / dz;
    const screenX = w / 2 + dx * perspective;
    const screenY = h / 2 + 100 * perspective;
    const size = 100 * perspective;

    ctx.save();
    ctx.translate(screenX, screenY);

    ctx.fillStyle = '#A9A9A9';
    ctx.fillRect(-size, -size, size * 2, size / 2);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-size / 2, -size * 2, size, size);
    ctx.fillStyle = '#87CEEB';
    ctx.beginPath();
    ctx.arc(0, -size * 2.5, size / 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = `${Math.max(10, size / 2)}px monospace`;
    ctx.fillText('ABIGAY STATUE - FACING NORTH', -size, -size * 3);

    ctx.restore();
  }
}
