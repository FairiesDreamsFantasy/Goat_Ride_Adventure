/**
 * System/Dom/Engine/General/index.tsx
 * Core DOM Engine Primitives
 *
 * Provides Focus History Stack, Modal Scroll Lock reference counting,
 * Safe ARIA Attribute & Title orchestration, Canvas DPR scaling helper,
 * and keyboard focus-trap cycle handling.
 */

import {
  DOM_ELEMENT_IDS,
  GAME_SCROLL_GUARD_KEYS,
  INTERACTIVE_FORM_TAG_NAMES,
  getDomElementByIdSafe,
  queryFocusableDescendants
} from '../../General';
import { sharedDomRuntimePipeline } from '../Runtimes';

export interface DomFocusSnapshot {
  elementId: string | null;
  tagName: string | null;
  timestampMs: number;
}

export interface DomScrollLockTicket {
  id: string;
  reason: string;
  acquiredAtMs: number;
}

export class DomFocusCoordinator {
  private static focusHistory: DomFocusSnapshot[] = [];
  private static readonly MAX_HISTORY = 24;

  static captureCurrentFocus(): DomFocusSnapshot {
    if (typeof document === 'undefined') {
      return { elementId: null, tagName: null, timestampMs: Date.now() };
    }
    const active = document.activeElement as HTMLElement | null;
    const snap: DomFocusSnapshot = {
      elementId: active?.id || null,
      tagName: active?.tagName || null,
      timestampMs: Date.now()
    };
    sharedDomRuntimePipeline.recordFocus(snap);
    this.focusHistory.push(snap);
    if (this.focusHistory.length > this.MAX_HISTORY) {
      this.focusHistory.shift();
    }
    return snap;
  }

  static focusElementSafely(el: HTMLElement | null | undefined, preventScroll: boolean = true): boolean {
    if (!el || typeof el.focus !== 'function') return false;
    try {
      el.focus({ preventScroll });
      return true;
    } catch {
      try {
        el.focus();
        return true;
      } catch {
        return false;
      }
    }
  }

  static focusById(id: string, preventScroll: boolean = true): boolean {
    return this.focusElementSafely(getDomElementByIdSafe(id), preventScroll);
  }

  static focusFirstDescendant(root: ParentNode | null | undefined): boolean {
    const focusables = queryFocusableDescendants(root);
    if (focusables.length === 0) return false;
    return this.focusElementSafely(focusables[0], true);
  }

  static trapTabCycleWithin(root: ParentNode | null | undefined, event: KeyboardEvent): boolean {
    if (event.key !== 'Tab' || !root) return false;
    const focusables = queryFocusableDescendants(root);
    if (focusables.length === 0) return false;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;

    if (event.shiftKey && active === first) {
      event.preventDefault();
      this.focusElementSafely(last, true);
      return true;
    }
    if (!event.shiftKey && active === last) {
      event.preventDefault();
      this.focusElementSafely(first, true);
      return true;
    }
    return false;
  }

  static getFocusHistory(): ReadonlyArray<DomFocusSnapshot> {
    return this.focusHistory;
  }
}

export class DomScrollLockController {
  private static activeLocks = new Map<string, DomScrollLockTicket>();
  private static previousBodyOverflow: string | null = null;

  static acquire(id: string, reason: string): DomScrollLockTicket {
    const ticket: DomScrollLockTicket = { id, reason, acquiredAtMs: Date.now() };
    const currentOverflow =
      typeof document !== 'undefined' && document.body ? document.body.style.overflow : null;
    sharedDomRuntimePipeline.acquireScrollLock(id, currentOverflow);
    if (this.activeLocks.size === 0 && typeof document !== 'undefined' && document.body) {
      this.previousBodyOverflow = currentOverflow;
      document.body.style.overflow = 'hidden';
    }
    this.activeLocks.set(id, ticket);
    return ticket;
  }

  static release(id: string): boolean {
    const removed = this.activeLocks.delete(id);
    const lockRes = sharedDomRuntimePipeline.releaseScrollLock(id);
    if (this.activeLocks.size === 0 && typeof document !== 'undefined' && document.body) {
      if (this.previousBodyOverflow !== null) {
        document.body.style.overflow = this.previousBodyOverflow;
        this.previousBodyOverflow = null;
      } else if (lockRes.ok && lockRes.value.shouldRestoreBody) {
        document.body.style.overflow = lockRes.value.restoreOverflow;
      } else {
        document.body.style.overflow = '';
      }
    }
    return removed;
  }

  static getActiveLockCount(): number {
    return this.activeLocks.size;
  }

  static releaseAll(): void {
    this.activeLocks.clear();
    if (typeof document !== 'undefined' && document.body) {
      document.body.style.overflow = this.previousBodyOverflow || '';
    }
    this.previousBodyOverflow = null;
  }
}

export function isEditableTarget(el?: Element | null): boolean {
  const target = el ?? (typeof document !== 'undefined' ? document.activeElement : null);
  if (!target) return false;
  if (INTERACTIVE_FORM_TAG_NAMES.has(target.tagName)) return true;
  return (target as HTMLElement).isContentEditable === true;
}

export function preventGameScrollKey(event: KeyboardEvent): boolean {
  if (GAME_SCROLL_GUARD_KEYS.has(event.code) || GAME_SCROLL_GUARD_KEYS.has(event.key)) {
    if (!isEditableTarget()) {
      event.preventDefault();
      return true;
    }
  }
  return false;
}

export function syncDocumentScreenTitle(sectionTitle: string): void {
  if (typeof document === 'undefined') return;
  const trimmed = sectionTitle.trim();
  document.title = trimmed
    ? `${trimmed} | Goat Ride Adventure`
    : 'Goat Ride Adventure';
}

export function bindWindowListeners(
  listeners: Array<{
    type: string;
    handler: EventListenerOrEventListenerObject;
    options?: AddEventListenerOptions | boolean;
  }>
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  listeners.forEach(item => {
    window.addEventListener(item.type, item.handler, item.options);
  });
  return () => {
    listeners.forEach(item => {
      window.removeEventListener(item.type, item.handler, item.options);
    });
  };
}

export function focusGameStageSafely(containerEl?: HTMLElement | null): boolean {
  const target = containerEl ?? getDomElementByIdSafe(DOM_ELEMENT_IDS.GAME_CONTAINER);
  return DomFocusCoordinator.focusElementSafely(target, true);
}

export const DOM_ENGINE_GENERAL_DATA = {
  DomFocusCoordinator,
  DomScrollLockController,
  isEditableTarget,
  preventGameScrollKey,
  syncDocumentScreenTitle,
  bindWindowListeners,
  focusGameStageSafely
};
