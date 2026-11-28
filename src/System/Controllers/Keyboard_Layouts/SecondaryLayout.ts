/**
 * System Controllers - Secondary Keyboard Layout
 * WASD alternative control options and reassigned secondary accessibility keys mapping.
 */

export const SecondaryLayout = {
  movement: {
    UP: 'w',
    DOWN: 's',
    LEFT: 'a',
    RIGHT: 'd',
    JUMP: 'e'
  },
  speed: {
    DECREASE_OR_STOP: '[',
    INCREASE: ']'
  },
  accessibility: {
    PLACE_INFO: 'u-u',       // Double-tap u
    POSITION_INFO: 'u-u-u',  // Triple-tap u
    HUD_INFO: '3',
    GOAT_INFO: 'r',          // Shared across layouts
    RIDER_INFO: 'Shift+R',   // Shared across layouts
    SCAN_OPPONENTS: 'o',
    BLEAT: 'j'               // Reassigned from s (s brakes in secondary)
  },
  system: {
    TOGGLE_PAUSE: 'Shift+7',
    TOGGLE_VIEW: 'v',
    BACK_TO_MENU: 'Escape'
  }
};
