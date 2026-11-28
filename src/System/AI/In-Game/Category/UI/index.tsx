/**
 * System/AI/In-Game/Category/UI/index.tsx
 * Unified In-Game AI UI Registry combining Interstitial_Ad, Rider_Selection_Screen,
 * Goat_Selection_Screen, Play_Area, Menu_Bar, and Modal governance modules.
 */

export * from './Interstitial_Ad';
export * from './Rider_Selection_Screen';
export * from './Goat_Selection_Screen';
export * from './Play_Area';
export * from './Menu_Bar';
export * from './Modal';

import { AI_INTERSTITIAL_AD_DATA } from './Interstitial_Ad';
import { AI_RIDER_SELECTION_DATA } from './Rider_Selection_Screen';
import { AI_GOAT_SELECTION_DATA } from './Goat_Selection_Screen';
import { AI_PLAY_AREA_DATA } from './Play_Area';
import { AI_MENU_BAR_DATA } from './Menu_Bar';
import { AI_MODAL_DATA } from './Modal';

export const AI_UI_DATA = {
  Interstitial_Ad: AI_INTERSTITIAL_AD_DATA,
  Rider_Selection_Screen: AI_RIDER_SELECTION_DATA,
  Goat_Selection_Screen: AI_GOAT_SELECTION_DATA,
  Play_Area: AI_PLAY_AREA_DATA,
  Menu_Bar: AI_MENU_BAR_DATA,
  Modal: AI_MODAL_DATA
};

export default AI_UI_DATA;
