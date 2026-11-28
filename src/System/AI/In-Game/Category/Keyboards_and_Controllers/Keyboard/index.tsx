/**
 * System/AI/In-Game/Category/Keyboards_and_Controllers/Keyboard/index.tsx
 * Unified Keyboard Layout AI Resolver combining Primary and Secondary layouts
 * plus shared accessibility, cruise-control, view, pause, and lane-step commands.
 */

export * from './Primary';
export * from './Secondary';

import type { KeyboardLayoutMode } from '../../../../../Logic/types';
import {
  PRIMARY_KEYBOARD_DATA,
  evaluatePrimaryContinuousKeys,
  resolvePrimaryLayoutAction,
  ContinuousKeyboardState
} from './Primary';
import {
  SECONDARY_KEYBOARD_DATA,
  evaluateSecondaryContinuousKeys,
  resolveSecondaryLayoutAction
} from './Secondary';

export type SharedDiscreteCommand =
  | 'exit_menu'
  | 'toggle_pause'
  | 'hud_info'
  | 'rider_info'
  | 'goat_info'
  | 'scan_opponents'
  | 'toggle_view'
  | 'cruise_decrease'
  | 'cruise_increase'
  | 'steer_lane_left'
  | 'steer_lane_right'
  | 'multi_tap_place_position'
  | 'bleat'
  | null;

export function getKeyboardLayoutProfile(layoutMode: KeyboardLayoutMode) {
  return layoutMode === 'secondary' ? SECONDARY_KEYBOARD_DATA : PRIMARY_KEYBOARD_DATA;
}

export function getControlHintsForLayout(layoutMode: KeyboardLayoutMode): string[] {
  return getKeyboardLayoutProfile(layoutMode).hints;
}

export function evaluateContinuousControlInput(
  layoutMode: KeyboardLayoutMode,
  activeKeys: Set<string>
): ContinuousKeyboardState {
  return layoutMode === 'secondary'
    ? evaluateSecondaryContinuousKeys(activeKeys)
    : evaluatePrimaryContinuousKeys(activeKeys);
}

export function resolveDiscreteKeyboardCommand(
  layoutMode: KeyboardLayoutMode,
  e: {
    code: string;
    key: string;
    shiftKey: boolean;
    ctrlKey: boolean;
    metaKey: boolean;
    repeat?: boolean;
  }
): { command: SharedDiscreteCommand; tapKey?: 'a' | 'u' } {
  const isRepeat = !!e.repeat;

  if ((e.code === 'Escape' || e.key === 'Escape') && !isRepeat) {
    return { command: 'exit_menu' };
  }
  if ((e.code === 'Digit7' || e.key === '7' || e.key === '&') && e.shiftKey && !isRepeat) {
    return { command: 'toggle_pause' };
  }
  if ((e.code === 'Digit3' || e.key === '3') && !e.shiftKey && !isRepeat) {
    return { command: 'hud_info' };
  }
  if ((e.code === 'KeyR' || e.key === 'R') && e.shiftKey && !isRepeat) {
    return { command: 'rider_info' };
  }
  if ((e.code === 'KeyR' || e.key === 'r') && !e.shiftKey && !e.ctrlKey && !e.metaKey && !isRepeat) {
    return { command: 'goat_info' };
  }
  if ((e.code === 'KeyO' || e.key === 'o' || e.key === 'O') && !isRepeat) {
    return { command: 'scan_opponents' };
  }
  if ((e.code === 'KeyV' || e.key === 'v' || e.key === 'V') && !e.shiftKey && !isRepeat) {
    return { command: 'toggle_view' };
  }
  if ((e.code === 'BracketLeft' || e.key === '[') && !isRepeat) {
    return { command: 'cruise_decrease' };
  }
  if ((e.code === 'BracketRight' || e.key === ']') && !isRepeat) {
    return { command: 'cruise_increase' };
  }

  // Steer left/right discrete lane taps (works immediately across welcome & active play)
  const isLeft =
    e.code === 'ArrowLeft' ||
    e.key === 'ArrowLeft' ||
    (layoutMode === 'secondary' && (e.code === 'KeyA' || e.key === 'a' || e.key === 'A'));
  if (isLeft && !isRepeat) {
    return { command: 'steer_lane_left' };
  }

  const isRight =
    e.code === 'ArrowRight' ||
    e.key === 'ArrowRight' ||
    (layoutMode === 'secondary' && (e.code === 'KeyD' || e.key === 'd' || e.key === 'D'));
  if (isRight && !isRepeat) {
    return { command: 'steer_lane_right' };
  }

  if (layoutMode === 'primary' && !isRepeat) {
    const act = resolvePrimaryLayoutAction(e);
    if (act === 'multi_tap_a') return { command: 'multi_tap_place_position', tapKey: 'a' };
    if (act === 'bleat') return { command: 'bleat' };
  }

  if (layoutMode === 'secondary' && !isRepeat) {
    const act = resolveSecondaryLayoutAction(e);
    if (act === 'multi_tap_u') return { command: 'multi_tap_place_position', tapKey: 'u' };
    if (act === 'bleat') return { command: 'bleat' };
  }

  return { command: null };
}

export const KEYBOARD_SUBSYSTEM_DATA = {
  Primary: PRIMARY_KEYBOARD_DATA,
  Secondary: SECONDARY_KEYBOARD_DATA,
  getKeyboardLayoutProfile,
  getControlHintsForLayout,
  evaluateContinuousControlInput,
  resolveDiscreteKeyboardCommand
};
