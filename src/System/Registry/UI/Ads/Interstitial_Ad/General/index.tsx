/**
 * System/Registry/UI/Ads/Interstitial_Ad/General/index.tsx
 * Canonical UI Registry for the Portal-Mounted Interstitial Ad Overlay
 *
 * Enforces scientific 100dvh symmetric viewport centering, document.body portal
 * placement, scroll locking, Tab focus trapping, and zero TTS/aria-live silence.
 */

import { DOM_ELEMENT_IDS } from '../../../../../Dom';
import {
  DEFAULT_INTERSTITIAL_AD_CONFIG,
  computeInterstitialProgress,
  computeInterstitialViewportGeometry,
  resolveInterstitialConfig,
  shouldTriggerInterstitialAd,
  type InterstitialAdConfig,
  type InterstitialCountdownProgress,
  type InterstitialViewportGeometry,
} from '../../../../../AI/In-Game';

export interface InterstitialAdRegistrySpec {
  readonly screenId: 'interstitial_ad';
  readonly containerId: string;
  readonly adSlotId: string;
  readonly portalTarget: 'document.body';
  readonly layoutStrategy: '100dvh-symmetric-grid-place-items-center';
  readonly scrollLockPolicy: 'body-and-root-locked';
  readonly screenReaderSilencePolicy: 'zero-tts-zero-aria-live';
  readonly escapeDismissEnabled: true;
  readonly restoresFocusTargetId: string;
  readonly defaultConfig: InterstitialAdConfig;
}

export const INTERSTITIAL_AD_REGISTRY: InterstitialAdRegistrySpec = {
  screenId: 'interstitial_ad',
  containerId: DOM_ELEMENT_IDS.INTERSTITIAL_AD,
  adSlotId: DOM_ELEMENT_IDS.ADVERTISEMENT_SLOT,
  portalTarget: 'document.body',
  layoutStrategy: '100dvh-symmetric-grid-place-items-center',
  scrollLockPolicy: 'body-and-root-locked',
  screenReaderSilencePolicy: 'zero-tts-zero-aria-live',
  escapeDismissEnabled: true,
  restoresFocusTargetId: DOM_ELEMENT_IDS.GAME_CONTAINER,
  defaultConfig: DEFAULT_INTERSTITIAL_AD_CONFIG,
};

export function getInterstitialAdRegistrySnapshot(
  viewportWidth?: number,
  viewportHeight?: number,
  level?: number
): {
  spec: InterstitialAdRegistrySpec;
  config: InterstitialAdConfig;
  geometry: InterstitialViewportGeometry;
} {
  return {
    spec: INTERSTITIAL_AD_REGISTRY,
    config: resolveInterstitialConfig(level),
    geometry: computeInterstitialViewportGeometry(viewportWidth, viewportHeight),
  };
}

export function evaluateInterstitialCountdownProgress(
  secondsLeft: number,
  durationSeconds: number = DEFAULT_INTERSTITIAL_AD_CONFIG.durationSeconds
): InterstitialCountdownProgress {
  return computeInterstitialProgress(secondsLeft, durationSeconds);
}

export { shouldTriggerInterstitialAd };

export const REGISTRY_UI_INTERSTITIAL_AD_DATA = {
  INTERSTITIAL_AD_REGISTRY,
  getInterstitialAdRegistrySnapshot,
  evaluateInterstitialCountdownProgress,
  shouldTriggerInterstitialAd,
};
