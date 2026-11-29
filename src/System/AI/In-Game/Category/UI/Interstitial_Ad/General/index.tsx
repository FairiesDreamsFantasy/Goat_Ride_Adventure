/**
 * System/AI/In-Game/Category/UI/Interstitial_Ad/General/index.tsx
 * Centralized AI Governance & Metadata for Interstitial Advertisements
 *
 * Replaces hardcoded Revive Adserver parameters, countdown timers,
 * and level transition rules inside components/InterstitialAd.tsx.
 */

export interface InterstitialAdConfig {
  durationSeconds: number;
  screenReaderSilent: boolean;
  headerTitle: string;
  skipButtonLabel: string;
  reviveZoneId: string;
  reviveId: string;
  reviveScriptSrc: string;
  minLevelForTrigger: number;
}

export const DEFAULT_INTERSTITIAL_AD_CONFIG: InterstitialAdConfig = {
  durationSeconds: 30,
  screenReaderSilent: true,
  headerTitle: 'FDF ARCADE INTERSTITIAL AD',
  skipButtonLabel: 'Skip / Close Ad',
  reviveZoneId: '14',
  reviveId: 'fe1f19a638c05881542e31deb5ef01ad',
  reviveScriptSrc: '//ads.fairiesdreamsfantasy.com/adserver/www/delivery/asyncjs.php',
  minLevelForTrigger: 2
};

export function resolveInterstitialConfig(level?: number): InterstitialAdConfig {
  return {
    ...DEFAULT_INTERSTITIAL_AD_CONFIG,
    headerTitle:
      typeof level === 'number' && level > 1
        ? `FDF ARCADE INTERSTITIAL AD • LEVEL ${level}`
        : DEFAULT_INTERSTITIAL_AD_CONFIG.headerTitle
  };
}

export function shouldTriggerInterstitialAd(nextLevel: number, previousLevel: number): boolean {
  return nextLevel !== previousLevel && nextLevel >= DEFAULT_INTERSTITIAL_AD_CONFIG.minLevelForTrigger;
}

export interface InterstitialViewportGeometry {
  viewportWidth: number;
  viewportHeight: number;
  outerGutterPx: number;
  modalMaxWidthPx: number;
  modalMaxHeightPx: number;
  adSlotMinHeightPx: number;
  verticalSectionGapPx: number;
}

export interface InterstitialCountdownProgress {
  remainingRatio: number;
  elapsedRatio: number;
  remainingPercent: number;
}

/**
 * Computes mathematically symmetric outer gutters, modal bounding box,
 * and responsive ad-slot minimum height so the modal stays strictly centered
 * inside the active viewport without vertical bias or overflow.
 */
export function computeInterstitialViewportGeometry(
  viewportWidth: number = typeof window !== 'undefined' ? window.innerWidth : 1280,
  viewportHeight: number = typeof window !== 'undefined' ? window.innerHeight : 720
): InterstitialViewportGeometry {
  const safeW = Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : 1280;
  const safeH = Number.isFinite(viewportHeight) && viewportHeight > 0 ? viewportHeight : 720;

  const minDim = Math.min(safeW, safeH);
  const outerGutterPx = Math.max(16, Math.min(32, Math.round(minDim * 0.04)));
  const modalMaxWidthPx = Math.min(680, Math.max(280, Math.round(safeW - outerGutterPx * 2)));
  const modalMaxHeightPx = Math.max(300, Math.round(safeH - outerGutterPx * 2));
  const verticalSectionGapPx = Math.max(14, Math.min(24, Math.round(safeH * 0.025)));

  // Scale ad slot proportionally on shorter viewports while maintaining 250px on standard desktops
  const adSlotMinHeightPx = Math.max(140, Math.min(250, Math.round(modalMaxHeightPx * 0.42)));

  return {
    viewportWidth: safeW,
    viewportHeight: safeH,
    outerGutterPx,
    modalMaxWidthPx,
    modalMaxHeightPx,
    adSlotMinHeightPx,
    verticalSectionGapPx
  };
}

export function computeInterstitialProgress(
  secondsLeft: number,
  durationSeconds: number
): InterstitialCountdownProgress {
  const safeDuration = Number.isFinite(durationSeconds) && durationSeconds > 0 ? durationSeconds : 30;
  const clampedLeft = Number.isFinite(secondsLeft) ? Math.max(0, Math.min(safeDuration, secondsLeft)) : 0;
  const remainingRatio = clampedLeft / safeDuration;
  const elapsedRatio = 1 - remainingRatio;

  return {
    remainingRatio,
    elapsedRatio,
    remainingPercent: Math.round(remainingRatio * 1000) / 10
  };
}

export const INTERSTITIAL_AD_GENERAL_DATA = {
  DEFAULT_INTERSTITIAL_AD_CONFIG,
  resolveInterstitialConfig,
  shouldTriggerInterstitialAd,
  computeInterstitialViewportGeometry,
  computeInterstitialProgress
};
