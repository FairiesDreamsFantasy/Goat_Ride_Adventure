/**
 * System/Dom/Engine/index.tsx
 * Unified DOM Engine Facade
 *
 * Orchestrates DOM lifecycle hooks, canvas DPI measurement, modal focus-trap
 * registration, scroll-lock arbitration, and live ARIA state broadcasting.
 */

export * from './General';
export * from './Runtimes';

import {
  DOM_ENGINE_GENERAL_DATA,
  DomFocusCoordinator,
  DomScrollLockController,
  focusGameStageSafely,
  isEditableTarget,
  preventGameScrollKey,
  syncDocumentScreenTitle
} from './General';
import { DOM_ELEMENT_IDS, getViewportMetrics, ViewportMetrics } from '../General';
import { sharedDomRuntimePipeline } from './Runtimes';

export interface CanvasMetrics {
  cssWidth: number;
  cssHeight: number;
  bufferWidth: number;
  bufferHeight: number;
  dpr: number;
}

export class DomEngine {
  private static initialized = false;
  private static activeScreenTag = 'landing';

  static boot(): void {
    if (this.initialized) return;
    this.initialized = true;
    DomFocusCoordinator.captureCurrentFocus();
  }

  static isBooted(): boolean {
    return this.initialized;
  }

  static measureAndSyncCanvas(canvas: HTMLCanvasElement | null | undefined): CanvasMetrics {
    if (!canvas || typeof canvas.getBoundingClientRect !== 'function') {
      return {
        cssWidth: 800,
        cssHeight: 500,
        bufferWidth: 800,
        bufferHeight: 500,
        dpr: 1
      };
    }
    const rect = canvas.getBoundingClientRect();
    const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const vp = sharedDomRuntimePipeline.evaluateViewport(rect.width || 800, rect.height || 500, rawDpr);
    const cssWidth = vp.width;
    const cssHeight = vp.height;
    const dpr = vp.dpr;
    const bufferWidth = Math.max(1, Math.floor(cssWidth * dpr));
    const bufferHeight = Math.max(1, Math.floor(cssHeight * dpr));

    if (canvas.width !== bufferWidth || canvas.height !== bufferHeight) {
      canvas.width = bufferWidth;
      canvas.height = bufferHeight;
    }

    return { cssWidth, cssHeight, bufferWidth, bufferHeight, dpr };
  }

  static setActiveScreen(screenName: string, docSubtitle?: string): void {
    this.activeScreenTag = screenName;
    if (docSubtitle !== undefined) {
      syncDocumentScreenTitle(docSubtitle);
    }
  }

  static getActiveScreen(): string {
    return this.activeScreenTag;
  }

  static enterModalContext(modalId: string, modalRoot?: HTMLElement | null): () => void {
    DomFocusCoordinator.captureCurrentFocus();
    DomScrollLockController.acquire(modalId, `Modal:${modalId}`);
    if (modalRoot) {
      DomFocusCoordinator.focusFirstDescendant(modalRoot);
    }

    return () => {
      DomScrollLockController.release(modalId);
      if (this.activeScreenTag === 'play_area') {
        focusGameStageSafely();
      }
    };
  }

  static getViewport(): ViewportMetrics {
    return getViewportMetrics();
  }

  static handleGlobalKeyGuard(event: KeyboardEvent): {
    isEditable: boolean;
    scrollPrevented: boolean;
  } {
    const scrollPrevented = preventGameScrollKey(event);
    const isEditable = isEditableTarget();
    return { isEditable, scrollPrevented };
  }

  static restoreStageFocus(containerEl?: HTMLElement | null): boolean {
    return focusGameStageSafely(containerEl);
  }

  static getDiagnostics() {
    return {
      booted: this.initialized,
      activeScreenTag: this.activeScreenTag,
      activeScrollLocks: DomScrollLockController.getActiveLockCount(),
      focusHistoryDepth: DomFocusCoordinator.getFocusHistory().length,
      stageElementId: DOM_ELEMENT_IDS.GAME_CONTAINER
    };
  }
}

export const DOM_ENGINE_DATA = {
  ...DOM_ENGINE_GENERAL_DATA,
  DomEngine
};

export default DOM_ENGINE_DATA;
