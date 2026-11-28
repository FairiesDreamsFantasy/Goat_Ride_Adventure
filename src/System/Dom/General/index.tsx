/**
 * System/Dom/General/index.tsx
 * General DOM policies, element identifier registries, focusable query selectors,
 * keyboard scroll-prevention guards, and cross-browser viewport metrics.
 */

export const GAME_SCROLL_GUARD_KEYS = new Set<string>([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
  ' ',
  'PageUp',
  'PageDown',
  'Home',
  'End'
]);

export const INTERACTIVE_FORM_TAG_NAMES = new Set<string>([
  'INPUT',
  'SELECT',
  'TEXTAREA'
]);

export const FOCUSABLE_ELEMENT_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(', ');

export const DOM_ELEMENT_IDS = {
  GAME_CONTAINER: 'game-container',
  GAME_CANVAS: 'gameCanvas',
  INTERSTITIAL_AD: 'Interstitial_Ad',
  ADVERTISEMENT_SLOT: 'Advertisement',
  MENU_BAR: 'game-menu-bar',
  MENU_VISUALS_BTN: 'menu-visuals-preferences-btn',
  MENU_TOOLBOX_BTN: 'menu-toolbox-btn',
  MENU_VIEW_BTN: 'menu-view-btn',
  MENU_EXIT_BTN: 'menu-exit-btn',
  MENU_SOUND_SLIDER: 'menu-sound-level',
  MENU_POINTS_BTN: 'menu-toggle-points-btn',
  MENU_LAYOUT_BTN: 'menu-toggle-layout-btn',
  ROTATE_LAYOUT_BTN: 'rotate-layout-btn',
  RIDER_NEXT_BTN: 'rider-next-btn',
  GOAT_RIDE_NOW_BTN: 'ride-now-btn',
  SETTINGS_MODAL_ROOT: 'settings-modal-root',
  GAME_OVER_BOX: 'Game_Over_Box',
  LIVE_REGION: 'accessibility-live-region'
} as const;

export type DomElementId = (typeof DOM_ELEMENT_IDS)[keyof typeof DOM_ELEMENT_IDS];

export interface ViewportMetrics {
  width: number;
  height: number;
  isPortrait: boolean;
  isMobileWidth: boolean;
  devicePixelRatio: number;
  aspectRatio: number;
}

export function getViewportMetrics(): ViewportMetrics {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 720,
      isPortrait: false,
      isMobileWidth: false,
      devicePixelRatio: 1,
      aspectRatio: 16 / 9
    };
  }
  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);
  return {
    width,
    height,
    isPortrait: height > width,
    isMobileWidth: width < 768,
    devicePixelRatio: window.devicePixelRatio || 1,
    aspectRatio: Number((width / height).toFixed(3))
  };
}

export function getDomElementByIdSafe<T extends HTMLElement = HTMLElement>(id: string): T | null {
  if (typeof document === 'undefined') return null;
  return document.getElementById(id) as T | null;
}

export function queryFocusableDescendants(root: ParentNode | null | undefined): HTMLElement[] {
  if (!root || typeof (root as ParentNode).querySelectorAll !== 'function') {
    return [];
  }
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_ELEMENT_SELECTOR)).filter(
    el => el.offsetParent !== null || el === document.activeElement
  );
}

export const GENERAL_DOM_DATA = {
  GAME_SCROLL_GUARD_KEYS,
  INTERACTIVE_FORM_TAG_NAMES,
  FOCUSABLE_ELEMENT_SELECTOR,
  DOM_ELEMENT_IDS,
  getViewportMetrics,
  getDomElementByIdSafe,
  queryFocusableDescendants
};

export default GENERAL_DOM_DATA;
