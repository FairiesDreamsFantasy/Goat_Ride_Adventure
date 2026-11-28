/**
 * System/AI/In-Game/Category/UI/Play_Area/General/index.tsx
 * Centralized AI Governance for Play Area HUD, Camera Perspectives, and Controls Hints
 *
 * Replaces hardcoded BigInt score formatting, HUD presentation transforms,
 * camera perspective gating, and layout hints inside PlayAreaView.tsx.
 */

import type {
  KeyboardLayoutMode,
  RiderCharacter,
  ViewMode
} from '../../../../../../Logic/types';
import { SFXManager } from '../../../../../../Sound/SFX/SFXManager';
import { getControlHintsForLayout } from '../../../Keyboards_and_Controllers';

export interface PlayAreaHudModel {
  levelText: string;
  formattedScore: string;
  formattedTopScore: string;
  speedMph: number;
  cruiseActive: boolean;
  cruiseLabel: string;
  isPaused: boolean;
  pauseBadgeText: string;
}

export interface CameraPerspectiveCapability {
  canUseRiderView: boolean;
  resolvedViewLabel: string;
  unavailableReason: string;
}

export interface PlayAreaInitialSettings {
  announcePoints: boolean;
  keyboardLayout: KeyboardLayoutMode;
  viewMode: ViewMode;
  defaultMasterVolumePercent: number;
}

export function getDefaultPlayAreaSettings(): PlayAreaInitialSettings {
  return {
    announcePoints: true,
    keyboardLayout: 'primary',
    viewMode: 'POV',
    defaultMasterVolumePercent: Math.round(SFXManager.getMasterVolume() * 100)
  };
}

export function formatScoreBigInt(score: bigint): string {
  const s = score.toString();
  if (s.length <= 3) return s;
  if (s.length <= 6) return (Number(score) / 1000).toFixed(1) + 'K';
  if (s.length <= 9) return Number(score / 1000000n).toFixed(1) + 'M';
  if (s.length <= 12) return Number(score / 1000000000n).toFixed(1) + 'B';
  if (s.length <= 15) return Number(score / 1000000000000n).toFixed(1) + 'T';
  return s.slice(0, 3) + '...' + (s.length - 3) + ' digits';
}

export function resolveCameraPerspectiveCapability(
  rider: RiderCharacter | null,
  currentViewMode: ViewMode
): CameraPerspectiveCapability {
  const canUseRiderView = !rider || rider.hasRiderView;
  return {
    canUseRiderView,
    resolvedViewLabel: canUseRiderView ? currentViewMode : 'POV Only',
    unavailableReason: `${rider?.name || 'This rider'} only supports first-person POV view.`
  };
}

export function buildPlayAreaHudModel(params: {
  level: number;
  score: bigint;
  topScore: bigint;
  speed: number;
  cruiseControl: boolean;
  isPaused: boolean;
}): PlayAreaHudModel {
  return {
    levelText: `Level: ${params.level}`,
    formattedScore: formatScoreBigInt(params.score),
    formattedTopScore: formatScoreBigInt(params.topScore),
    speedMph: Math.round(params.speed * 10),
    cruiseActive: params.cruiseControl,
    cruiseLabel: `CRUISE: ${params.cruiseControl ? 'ON' : 'OFF'}`,
    isPaused: params.isPaused,
    pauseBadgeText: 'PAUSED (SHIFT+7)'
  };
}

export function resolvePlayAreaControlHints(layoutMode: KeyboardLayoutMode): string[] {
  return getControlHintsForLayout(layoutMode);
}

export const PLAY_AREA_GENERAL_DATA = {
  getDefaultPlayAreaSettings,
  formatScoreBigInt,
  resolveCameraPerspectiveCapability,
  buildPlayAreaHudModel,
  resolvePlayAreaControlHints
};
