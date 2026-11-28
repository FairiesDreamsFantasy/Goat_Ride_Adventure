/**
 * System/Dom/index.tsx
 * Centralized DOM Management Subsystem
 * Unifies DOM policies (General/), the DOM lifecycle/focus/scroll engine (Engine/),
 * toolbar-to-stage focus handoff, and cross-screen DOM arbitration.
 */

export * from './General';
export * from './Engine';

import {
  GAME_SCROLL_GUARD_KEYS,
  INTERACTIVE_FORM_TAG_NAMES,
  DOM_ELEMENT_IDS,
  GENERAL_DOM_DATA
} from './General';
import {
  DomEngine,
  DOM_ENGINE_DATA,
  DomFocusCoordinator,
  DomScrollLockController,
  focusGameStageSafely,
  isEditableTarget,
  preventGameScrollKey
} from './Engine';

/**
 * Checks if the active element is a form input field that requires native arrow/text keys.
 */
export function isEditableFormControl(el?: Element | null): boolean {
  return isEditableTarget(el);
}

/**
 * Prevents page scrolling when pressing navigation or jump keys inside the game stage.
 */
export function guardGameKeyScrolling(e: KeyboardEvent): boolean {
  return preventGameScrollKey(e);
}

/**
 * Restores focus cleanly to the game container without scrolling the viewport.
 */
export function restoreGameFocus(containerEl?: HTMLElement | null): boolean {
  return focusGameStageSafely(containerEl);
}

/**
 * Releases transient pointer focus from toolbar buttons/sliders back onto the game canvas container
 * so arrow keys and Spacebar immediately control the goat again.
 */
export function releaseToolbarControlFocus(
  target: EventTarget | null,
  containerEl?: HTMLElement | null,
  forceRestore: boolean = true
): void {
  if (target && target instanceof HTMLElement && forceRestore) {
    target.blur();
    focusGameStageSafely(containerEl);
  }
}

/**
 * Safely attaches click/pointer blur protection onto an element so keyboard stage focus is retained.
 */
export function handoffPointerToGameStage(
  eventTarget: EventTarget | null,
  containerEl?: HTMLElement | null
): void {
  if (eventTarget && eventTarget instanceof HTMLElement) {
    DomFocusCoordinator.captureCurrentFocus();
    eventTarget.blur();
  }
  focusGameStageSafely(containerEl ?? null);
}

export const DOM_SYSTEM_DATA = {
  ...GENERAL_DOM_DATA,
  ...DOM_ENGINE_DATA,
  DOM_ELEMENT_IDS,
  GAME_SCROLL_GUARD_KEYS,
  INTERACTIVE_FORM_TAG_NAMES,
  DomEngine,
  DomFocusCoordinator,
  DomScrollLockController,
  isEditableFormControl,
  guardGameKeyScrolling,
  restoreGameFocus,
  releaseToolbarControlFocus,
  handoffPointerToGameStage
};

export default DOM_SYSTEM_DATA;
