export * from '../Play_Area';
export * from '../Landing_Page';
export * from '../Ads';
export * from '../Rider_Selection';
export * from '../Goat_Selection';
export * from '../Game_Over';
export * from '../Screen_Reader';

import { LANDING_PAGE_REGISTRY } from '../Landing_Page';
import { RIDER_SELECTION_REGISTRY } from '../Rider_Selection';
import { GOAT_SELECTION_REGISTRY } from '../Goat_Selection';
import { INTERSTITIAL_AD_REGISTRY } from '../Ads';
import { PLAY_AREA_REGISTRY } from '../Play_Area';
import { GAME_OVER_REGISTRY } from '../Game_Over';
import { SCREEN_READER_REGISTRY } from '../Screen_Reader';

export type RegisteredUiScreenId =
  | 'landing'
  | 'rider_selection'
  | 'goat_selection'
  | 'interstitial_ad'
  | 'play_area'
  | 'game_over';

export interface UiRegistrySummaryEntry {
  screenId: RegisteredUiScreenId;
  scrollPolicy: 'overflow-y-auto' | 'overflow-hidden';
  modulePath: string;
}

export interface UiRegistryVerificationReport {
  valid: boolean;
  screenCount: number;
  issues: string[];
}

export const UI_REGISTRY_CATALOG: ReadonlyArray<UiRegistrySummaryEntry> = [
  {
    screenId: LANDING_PAGE_REGISTRY.screenId,
    scrollPolicy: LANDING_PAGE_REGISTRY.scrollPolicy,
    modulePath: 'System/Registry/UI/Landing_Page',
  },
  {
    screenId: RIDER_SELECTION_REGISTRY.screenId,
    scrollPolicy: RIDER_SELECTION_REGISTRY.scrollPolicy,
    modulePath: 'System/Registry/UI/Rider_Selection',
  },
  {
    screenId: GOAT_SELECTION_REGISTRY.screenId,
    scrollPolicy: GOAT_SELECTION_REGISTRY.scrollPolicy,
    modulePath: 'System/Registry/UI/Goat_Selection',
  },
  {
    screenId: INTERSTITIAL_AD_REGISTRY.screenId,
    scrollPolicy: 'overflow-hidden',
    modulePath: 'System/Registry/UI/Ads/Interstitial_Ad',
  },
  {
    screenId: PLAY_AREA_REGISTRY.screenId,
    scrollPolicy: PLAY_AREA_REGISTRY.scrollPolicy,
    modulePath: 'System/Registry/UI/Play_Area',
  },
  {
    screenId: GAME_OVER_REGISTRY.screenId,
    scrollPolicy: GAME_OVER_REGISTRY.scrollPolicy,
    modulePath: 'System/Registry/UI/Game_Over',
  },
];

export function getUiRegistryEntry(screenId: RegisteredUiScreenId): UiRegistrySummaryEntry | null {
  return UI_REGISTRY_CATALOG.find((entry) => entry.screenId === screenId) ?? null;
}

export function getScrollPolicyForScreen(
  screenId: RegisteredUiScreenId
): 'overflow-y-auto' | 'overflow-hidden' {
  return getUiRegistryEntry(screenId)?.scrollPolicy ?? 'overflow-y-auto';
}

export function verifyUiRegistryIntegrity(): UiRegistryVerificationReport {
  const issues: string[] = [];

  if (PLAY_AREA_REGISTRY.scrollPolicy !== 'overflow-hidden') {
    issues.push('Play Area must enforce overflow-hidden.');
  }
  if (LANDING_PAGE_REGISTRY.scrollPolicy !== 'overflow-y-auto') {
    issues.push('Landing Page must enforce overflow-y-auto.');
  }
  if (RIDER_SELECTION_REGISTRY.scrollPolicy !== 'overflow-y-auto') {
    issues.push('Rider Selection must enforce overflow-y-auto.');
  }
  if (GOAT_SELECTION_REGISTRY.scrollPolicy !== 'overflow-y-auto') {
    issues.push('Goat Selection must enforce overflow-y-auto.');
  }
  if (INTERSTITIAL_AD_REGISTRY.portalTarget !== 'document.body') {
    issues.push('Interstitial Ad must mount via document.body portal.');
  }
  if (SCREEN_READER_REGISTRY.suppressesInterstitialNarration !== true) {
    issues.push('Screen Reader policy must suppress interstitial narration.');
  }

  return {
    valid: issues.length === 0,
    screenCount: UI_REGISTRY_CATALOG.length,
    issues,
  };
}

export const REGISTRY_UI_GENERAL_DATA = {
  UI_REGISTRY_CATALOG,
  getUiRegistryEntry,
  getScrollPolicyForScreen,
  verifyUiRegistryIntegrity,
};
