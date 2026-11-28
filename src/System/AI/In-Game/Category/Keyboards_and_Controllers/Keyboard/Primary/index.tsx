/**
 * System/AI/In-Game/Category/Keyboards_and_Controllers/Keyboard/Primary/index.tsx
 * AI Profile for Primary (Standard) Keyboard Layout
 * Links directly to Controllers/Keyboard_Layouts/DefaultLayout without hardcoded duplication.
 */

import { DefaultLayout } from '../../../../../../Controllers/Keyboard_Layouts/DefaultLayout';

export interface ContinuousKeyboardState {
  steerLeft: boolean;
  steerRight: boolean;
  accelPressed: boolean;
  brakePressed: boolean;
  wantsJump: boolean;
}

export const PRIMARY_KEYBOARD_HINTS: string[] = [
  'Arrows: Move | Space: Jump | S: Bleat',
  '[: Dec/Stop Cruise | ]: Inc Cruise | 3: HUD',
  'A-A: Place Info | A-A-A: Position | R: Goat | Shift+R: Rider',
  'O: Opponents | V: View | Shift+7: Pause | Esc: Menu'
];

export function evaluatePrimaryContinuousKeys(activeKeys: Set<string>): ContinuousKeyboardState {
  return {
    steerLeft: activeKeys.has(DefaultLayout.movement.LEFT),
    steerRight: activeKeys.has(DefaultLayout.movement.RIGHT),
    accelPressed: activeKeys.has(DefaultLayout.movement.UP),
    brakePressed: activeKeys.has(DefaultLayout.movement.DOWN),
    wantsJump: activeKeys.has('Space') || activeKeys.has(DefaultLayout.movement.JUMP)
  };
}

export function resolvePrimaryLayoutAction(e: {
  code: string;
  key: string;
  shiftKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
}): 'multi_tap_a' | 'bleat' | null {
  if ((e.code === 'KeyA' || e.key === 'a' || e.key === 'A') && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
    return 'multi_tap_a';
  }
  if ((e.code === 'KeyS' || e.key === 's' || e.key === 'S') && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
    return 'bleat';
  }
  return null;
}

export const PRIMARY_KEYBOARD_DATA = {
  id: 'primary' as const,
  label: 'Standard',
  layout: DefaultLayout,
  hints: PRIMARY_KEYBOARD_HINTS,
  evaluateContinuousKeys: evaluatePrimaryContinuousKeys,
  resolveLayoutAction: resolvePrimaryLayoutAction
};
