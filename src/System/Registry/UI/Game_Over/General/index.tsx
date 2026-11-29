/**
 * System/Registry/UI/Game_Over/General/index.tsx
 * Canonical UI Registry for the Game Over Overlay & Screen
 */

import { DOM_ELEMENT_IDS } from '../../../../Dom';
import { DEFAULT_GAME_OVER_CONFIG } from '../../../../AI/In-Game';

export interface GameOverRegistrySpec {
  readonly screenId: 'game_over';
  readonly boxElementId: string;
  readonly scrollPolicy: 'overflow-hidden';
  readonly heading: string;
  readonly message: string;
  readonly playAgainLabel: string;
  readonly config: typeof DEFAULT_GAME_OVER_CONFIG;
}

export const GAME_OVER_REGISTRY: GameOverRegistrySpec = {
  screenId: 'game_over',
  boxElementId: DOM_ELEMENT_IDS.GAME_OVER_BOX,
  scrollPolicy: 'overflow-hidden',
  heading: DEFAULT_GAME_OVER_CONFIG.heading,
  message: DEFAULT_GAME_OVER_CONFIG.message,
  playAgainLabel: DEFAULT_GAME_OVER_CONFIG.playAgainLabel,
  config: DEFAULT_GAME_OVER_CONFIG,
};

export function getGameOverRegistry(): GameOverRegistrySpec {
  return GAME_OVER_REGISTRY;
}

export const REGISTRY_UI_GAME_OVER_DATA = {
  GAME_OVER_REGISTRY,
  getGameOverRegistry,
};
