/**
 * System Controllers - Default (Standard) Keyboard Layout
 * Standard retro mappings including movement arrows, multi-tap place/position keys,
 * shared goat/rider inspection triggers, cruise control brackets, and game state controls.
 */

export const DefaultLayout = {
  movement: {
    UP: 'ArrowUp',
    DOWN: 'ArrowDown',
    LEFT: 'ArrowLeft',
    RIGHT: 'ArrowRight',
    JUMP: ' ' // Space key
  },
  speed: {
    DECREASE_OR_STOP: '[',
    INCREASE: ']'
  },
  accessibility: {
    PLACE_INFO: 'a-a',       // Double-tap a
    POSITION_INFO: 'a-a-a',  // Triple-tap a
    HUD_INFO: '3',           // Moved from b
    GOAT_INFO: 'r',          // Moved from c (Shared across layouts)
    RIDER_INFO: 'Shift+R',   // Shared across layouts
    SCAN_OPPONENTS: 'o',
    BLEAT: 's'
  },
  system: {
    TOGGLE_PAUSE: 'Shift+7',
    TOGGLE_VIEW: 'v',
    BACK_TO_MENU: 'Escape'
  }
};
