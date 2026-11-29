/**
 * System/Registry/UI/Landing_Page/General/index.tsx
 * Canonical UI Registry for the Landing Page Screen (Version 1.0.6)
 *
 * Governs Landing Page screen metadata, scroll policy, portal/arcade navigation
 * invariants, Settings modal trigger policy, and production bundle asset rules.
 */

import { DOM_ELEMENT_IDS } from '../../../../Dom';
import { DEFAULT_SETTINGS_MODAL_COPY } from '../../../../AI/In-Game';

export interface LandingPageNavigationLink {
  label: string;
  href: string;
  external: boolean;
}

export interface LandingPageRegistrySpec {
  readonly screenId: 'landing';
  readonly appVersion: '1.0.6';
  readonly title: 'Goat Ride Adventure';
  readonly scrollPolicy: 'overflow-y-auto';
  readonly rootRelativeHref: './';
  readonly settingsModalRootId: string;
  readonly apiKeyStorageKey: 'FDF_AI_API_KEY';
  readonly headerNavId: 'Navigation';
  readonly removesFooterDownloads: true;
  readonly removesPortableDownloads: true;
  readonly navigationLinks: ReadonlyArray<LandingPageNavigationLink>;
  readonly settingsModalTitle: string;
}

export const LANDING_PAGE_NAVIGATION_LINKS: ReadonlyArray<LandingPageNavigationLink> = [
  { label: 'Go to fairiesdreamsfantasy.com', href: 'https://fairiesdreamsfantasy.com', external: true },
  { label: '<Back To Fairies Dreams & Fantasy Arcade', href: 'https://arcade.fairiesdreamsfantasy.com', external: true },
  { label: 'Browse', href: 'https://arcade.fairiesdreamsfantasy.com/Browse/index.html', external: true },
  { label: 'The Fairies Dreams & Fantasy Arcade Blog', href: 'https://arcade.fairiesdreamsfantasy.com/Blog', external: true },
  { label: 'The Fairies Dreams & Fantasy Wiki', href: 'https://wiki.fairiesdreamsfantasy.com', external: true },
  { label: 'The Fairies Dreams & Fantasy News', href: 'https://news.fairiesdreamsfantasy.com', external: true },
  { label: 'Fairies Dreams & Fantasy Premium', href: 'https://premium.fairiesdreamsfantasy.com', external: true },
  { label: 'The Fairies Dreams & Fantasy Channel', href: 'https://channel.fairiesdreamsfantasy.com', external: true },
  { label: 'Classifieds', href: 'https://classifieds.fairiesdreamsfantasy.com', external: true },
];

export const LANDING_PAGE_REGISTRY: LandingPageRegistrySpec = {
  screenId: 'landing',
  appVersion: '1.0.6',
  title: 'Goat Ride Adventure',
  scrollPolicy: 'overflow-y-auto',
  rootRelativeHref: './',
  settingsModalRootId: DOM_ELEMENT_IDS.SETTINGS_MODAL_ROOT,
  apiKeyStorageKey: 'FDF_AI_API_KEY',
  headerNavId: 'Navigation',
  removesFooterDownloads: true,
  removesPortableDownloads: true,
  navigationLinks: LANDING_PAGE_NAVIGATION_LINKS,
  settingsModalTitle: DEFAULT_SETTINGS_MODAL_COPY.title,
};

export function getLandingPageRegistry(): LandingPageRegistrySpec {
  return LANDING_PAGE_REGISTRY;
}

export const REGISTRY_UI_LANDING_PAGE_DATA = {
  LANDING_PAGE_NAVIGATION_LINKS,
  LANDING_PAGE_REGISTRY,
  getLandingPageRegistry,
};
