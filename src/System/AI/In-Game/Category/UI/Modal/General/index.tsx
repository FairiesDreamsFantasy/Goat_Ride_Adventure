/**
 * System/AI/In-Game/Category/UI/Modal/General/index.tsx
 * Centralized AI Governance for Modal Dialogs (Settings Modal, Game Over Overlay)
 *
 * Centralizes modal session tracking, courtesy safeguard checks, Settings copy,
 * and Game Over presentation copy/configuration.
 */

import { validateAICourtesy } from '../../../../../../Logic/CourtesySafeguards';

export type ModalId = 'settings' | 'game_over' | null;

export interface ModalSession {
  id: Exclude<ModalId, null>;
  openedAt: number;
  closeAndRestoreFocus: (restoreFn?: () => void) => void;
}

export const DEFAULT_SETTINGS_MODAL_COPY = {
  title: 'Settings',
  sectionHeading: 'AI Settings',
  keyLabel: 'External API Key (Gemini/OpenAI/Claude)',
  keyPlaceholder: 'Paste your secret key here...',
  safeguardTitle: '⚠️ Safe AI Usage Safeguards Agreement',
  safeguardIntro:
    'By activating external linguistic engines, you pledge to treat AI strictly as a tool, not a burden on RAM/CPU or society.',
  safeguardBullets: [
    'Strict zero-tolerance on sexualized or erotic topics, fetishism, and bestiality',
    'No self-harm, weapons, violence, terrorism, child spanking, drug cartels, tobacco, or greed promotion',
    'Lightweight locally-run algorithms ensuring safety and mental peace.'
  ],
  footerQuote:
    '"This interface enables high-fidelity connectivity for cloud-based linguistics and heuristic systems, bridging the gap between local simulation and distributed intelligence."'
};

export const DEFAULT_GAME_OVER_CONFIG = {
  heading: 'GAME OVER',
  visualPlaceholder: 'Visual representation of Game Over',
  message: 'Your adventure ends here. You may restart the level if you wish.',
  playAgainLabel: 'Play Again',
  borderColor: 'LightBlue',
  textColor: 'LightBlue',
  backgroundColor: '#000000'
};

export function validateApiKeyForModal(apiKey: string) {
  return validateAICourtesy(apiKey);
}

export function createModalSession(
  id: Exclude<ModalId, null>,
  onCaptureFocus?: () => void
): ModalSession {
  onCaptureFocus?.();
  return {
    id,
    openedAt: Date.now(),
    closeAndRestoreFocus: (restoreFn?: () => void) => {
      restoreFn?.();
    }
  };
}

export const MODAL_GENERAL_DATA = {
  DEFAULT_SETTINGS_MODAL_COPY,
  DEFAULT_GAME_OVER_CONFIG,
  validateApiKeyForModal,
  createModalSession
};
