/**
 * System/AI/In-Game/Category/DOM/General/index.tsx
 * Intelligent DOM Arbitration & Focus Routing Subsystem
 *
 * Bridges UI states (Landing, Rider Select, Goat Select, Play Area, Interstitial Ad, Modal)
 * with System/Dom/Engine so focus, Escape resolution, viewport layout classes, and scroll guards
 * are governed dynamically without hardcoded per-component DOM hacks.
 */

import {
  DomEngine,
  DOM_ELEMENT_IDS,
  DomFocusCoordinator,
  getViewportMetrics,
  guardGameKeyScrolling,
  isEditableFormControl,
  releaseToolbarControlFocus,
  restoreGameFocus,
  sharedDomRuntimePipeline,
  ViewportMetrics
} from '../../../../../Dom';

export type ActiveDomScreen =
  | 'landing'
  | 'rider_selection'
  | 'goat_selection'
  | 'play_area'
  | 'interstitial_ad'
  | 'settings_modal'
  | 'game_over';

export interface DomEscapeDecision {
  action: 'close_modal' | 'close_menu_bar' | 'exit_to_menu' | 'noop';
  restoreStageFocus: boolean;
}

export interface AdaptivePlayViewportPlan {
  isPortrait: boolean;
  frameClassName: string;
  shouldShowPortraitHelper: boolean;
  metrics: ViewportMetrics;
}

export class AIDomCoordinator {
  static activateScreen(screen: ActiveDomScreen): void {
    DomEngine.boot();
    const titleMap: Record<ActiveDomScreen, string> = {
      landing: 'Home',
      rider_selection: 'Choose Rider',
      goat_selection: 'Pick A Goat',
      play_area: 'Play Area',
      interstitial_ad: 'Advertisement',
      settings_modal: 'Settings',
      game_over: 'Game Over'
    };
    DomEngine.setActiveScreen(screen, titleMap[screen]);
    if (screen === 'play_area') {
      restoreGameFocus();
    }
  }

  static evaluateEscapeHierarchy(context: {
    hasOpenModal: boolean;
    hasOpenMenuBarPopover: boolean;
    activeScreen: ActiveDomScreen;
  }): DomEscapeDecision {
    if (context.hasOpenModal) {
      return { action: 'close_modal', restoreStageFocus: context.activeScreen === 'play_area' };
    }
    if (context.hasOpenMenuBarPopover) {
      return { action: 'close_menu_bar', restoreStageFocus: true };
    }
    if (context.activeScreen === 'play_area') {
      return { action: 'exit_to_menu', restoreStageFocus: false };
    }
    return { action: 'noop', restoreStageFocus: false };
  }

  static computePlayViewportPlan(rotateView: boolean): AdaptivePlayViewportPlan {
    const metrics = getViewportMetrics();
    const vpEval = sharedDomRuntimePipeline.evaluateViewport(
      metrics.width,
      metrics.height,
      metrics.devicePixelRatio
    );
    const isPortrait = vpEval.isPortrait;
    const frameClassName = isPortrait
      ? rotateView
        ? 'origin-top-left rotate-90 w-[84vh] h-[100vw] absolute left-[100vw] top-0 z-50'
        : 'flex-none h-auto w-full aspect-[16/10] max-h-[45vh]'
      : 'flex-1 min-h-0';

    return {
      isPortrait,
      frameClassName,
      shouldShowPortraitHelper: isPortrait && !rotateView,
      metrics
    };
  }

  static arbitrateToolbarInteraction(
    target: EventTarget | null,
    stageEl?: HTMLElement | null,
    keepFocusInPlace: boolean = false
  ): void {
    if (!keepFocusInPlace) {
      releaseToolbarControlFocus(target, stageEl, true);
    }
  }

  static handlePlayStageKeyDown(event: KeyboardEvent): {
    shouldIgnoreForForm: boolean;
    scrollGuarded: boolean;
  } {
    const scrollGuarded = guardGameKeyScrolling(event);
    const isEscape = event.code === 'Escape' || event.key === 'Escape';
    const shouldIgnoreForForm = isEditableFormControl() && !isEscape;
    return { shouldIgnoreForForm, scrollGuarded };
  }

  static captureAndFocusById(id: string): boolean {
    DomFocusCoordinator.captureCurrentFocus();
    return DomFocusCoordinator.focusById(id, true);
  }
}

export const AI_DOM_GENERAL_DATA = {
  DOM_ELEMENT_IDS,
  AIDomCoordinator,
  restoreGameFocus,
  releaseToolbarControlFocus,
  getViewportMetrics
};
