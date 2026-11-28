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

export const INTERSTITIAL_AD_GENERAL_DATA = {
  DEFAULT_INTERSTITIAL_AD_CONFIG,
  resolveInterstitialConfig,
  shouldTriggerInterstitialAd
};
