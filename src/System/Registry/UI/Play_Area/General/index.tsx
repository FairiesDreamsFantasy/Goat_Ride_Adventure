/**
 * System/Registry/UI/Play_Area/General/index.tsx
 * Canonical UI Registry for the Focused Play Area, Menu Bar, and HUD
 *
 * Governs non-scrollable stage layout (`overflow-hidden`), Menu Bar hierarchy
 * above `.HUD_Bar`, Visuals Preferences profiles, Keyboard layouts, and Camera views.
 */

import { DOM_ELEMENT_IDS } from '../../../../Dom';
import type {
  KeyboardLayoutMode,
  RiderCharacter,
  ViewMode,
  VisualPreferences,
} from '../../../../Logic/types';
import {
  BGM_TRACK_OPTIONS,
  COLOR_OPTIONS,
  DEFAULT_VISUAL_PREFERENCES,
  DIMENSION_OPTIONS,
  MONOCHROME_OPTIONS,
  resolveCameraPerspectiveCapability,
  type CameraPerspectiveCapability,
} from '../../../../AI/In-Game';

export interface PlayAreaRegistrySpec {
  readonly screenId: 'play_area';
  readonly scrollPolicy: 'overflow-hidden';
  readonly stageContainerId: string;
  readonly canvasId: string;
  readonly menuBarId: string;
  readonly menuBarPlacement: 'above-hud-bar';
  readonly supportedViewModes: ReadonlyArray<ViewMode>;
  readonly supportedLayouts: ReadonlyArray<KeyboardLayoutMode>;
  readonly defaultVisualPreferences: VisualPreferences;
  readonly maxSupportedLevels: 400;
  readonly pauseKeyCombo: 'Shift+7';
  readonly menuTopLevelTriggerIds: ReadonlyArray<string>;
}

export const PLAY_AREA_REGISTRY: PlayAreaRegistrySpec = {
  screenId: 'play_area',
  scrollPolicy: 'overflow-hidden',
  stageContainerId: DOM_ELEMENT_IDS.GAME_CONTAINER,
  canvasId: DOM_ELEMENT_IDS.GAME_CANVAS,
  menuBarId: DOM_ELEMENT_IDS.MENU_BAR,
  menuBarPlacement: 'above-hud-bar',
  supportedViewModes: ['POV', 'Rider'],
  supportedLayouts: ['primary', 'secondary'],
  defaultVisualPreferences: DEFAULT_VISUAL_PREFERENCES,
  maxSupportedLevels: 400,
  pauseKeyCombo: 'Shift+7',
  menuTopLevelTriggerIds: [
    DOM_ELEMENT_IDS.MENU_VISUALS_BTN,
    DOM_ELEMENT_IDS.MENU_TOOLBOX_BTN,
    DOM_ELEMENT_IDS.MENU_VIEW_BTN,
    DOM_ELEMENT_IDS.MENU_EXIT_BTN,
  ],
};

export function getPlayAreaVisualOptionsCatalog() {
  return {
    dimensions: DIMENSION_OPTIONS,
    colors: COLOR_OPTIONS,
    monochromeProfiles: MONOCHROME_OPTIONS,
    bgmTracks: BGM_TRACK_OPTIONS,
  };
}

export function resolvePlayAreaCameraPolicy(
  rider: RiderCharacter | null,
  requestedView: ViewMode
): CameraPerspectiveCapability {
  return resolveCameraPerspectiveCapability(rider, requestedView);
}

export const REGISTRY_UI_PLAY_AREA_DATA = {
  PLAY_AREA_REGISTRY,
  getPlayAreaVisualOptionsCatalog,
  resolvePlayAreaCameraPolicy,
};
