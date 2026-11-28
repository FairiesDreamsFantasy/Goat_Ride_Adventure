/**
 * System/AI/In-Game/Category/Keyboards_and_Controllers/Keyboard/Secondary/index.tsx
 * AI Profile for Secondary (WASD + E + J/U) Keyboard Layout
 * Links directly to Controllers/Keyboard_Layouts/SecondaryLayout without hardcoded duplication.
 */

import { SecondaryLayout } from '../../../../../../Controllers/Keyboard_Layouts/SecondaryLayout';
import type { ContinuousKeyboardState } from '../Primary';

export const SECONDARY_KEYBOARD_HINTS: string[] = [
  'WASD: Move/Brake | E/Space: Jump | J: Bleat',
  '[: Dec/Stop Cruise | ]: Inc Cruise | 3: HUD',
  'U-U: Place Info | U-U-U: Position | R: Goat | Shift+R: Rider',
  'O: Opponents | V: View | Shift+7: Pause | Esc: Menu'
];

export function evaluateSecondaryContinuousKeys(activeKeys: Set<string>): ContinuousKeyboardState {
  return {
    steerLeft:
      activeKeys.has('ArrowLeft') ||
      activeKeys.has('KeyA') ||
      activeKeys.has(SecondaryLayout.movement.LEFT),
    steerRight:
      activeKeys.has('ArrowRight') ||
      activeKeys.has('KeyD') ||
      activeKeys.has(SecondaryLayout.movement.RIGHT),
    accelPressed:
      activeKeys.has('ArrowUp') ||
      activeKeys.has('KeyW') ||
      activeKeys.has(SecondaryLayout.movement.UP),
    brakePressed:
      activeKeys.has('ArrowDown') ||
      activeKeys.has('KeyS') ||
      activeKeys.has(SecondaryLayout.movement.DOWN),
    wantsJump:
      activeKeys.has('Space') ||
      activeKeys.has(' ') ||
      activeKeys.has('KeyE') ||
      activeKeys.has(SecondaryLayout.movement.JUMP)
  };
}

export function resolveSecondaryLayoutAction(e: {
  code: string;
  key: string;
  shiftKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
}): 'multi_tap_u' | 'bleat' | null {
  if ((e.code === 'KeyU' || e.key === 'u' || e.key === 'U') && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
    return 'multi_tap_u';
  }
  if ((e.code === 'KeyJ' || e.key === 'j' || e.key === 'J') && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
    return 'bleat';
  }
  return null;
}

export const SECONDARY_KEYBOARD_DATA = {
  id: 'secondary' as const,
  label: 'Secondary',
  layout: SecondaryLayout,
  hints: SECONDARY_KEYBOARD_HINTS,
  evaluateContinuousKeys: evaluateSecondaryContinuousKeys,
  resolveLayoutAction: resolveSecondaryLayoutAction
};
