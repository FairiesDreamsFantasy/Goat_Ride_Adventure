/**
 * System/AI/In-Game/Category/UI/Menu_Bar/General/index.tsx
 * Centralized AI Governance for Top Menu Bar ("Visuals Preferences", "Toolbox", "View")
 *
 * Centralizes visual mode options, monochrome phosphor options, Pixelations Full-Color default rules,
 * Dot Matrix toggle logic, BGM track selection options, and sound volume clamping.
 */

import type {
  MonochromeVariant,
  VisualColorMode,
  VisualDimensionMode,
  VisualPreferences
} from '../../../../../../Logic/types';
import type { BgmTrackMode } from '../../../../../../Sound/BGM/BGMManager';

export type MenuBarOpenId = 'visuals' | 'toolbox' | 'view' | null;

export const DEFAULT_VISUAL_PREFERENCES: VisualPreferences = {
  dimensionMode: '3d',
  colorMode: 'full_color',
  monochromeVariant: 'p1_green_phosphor',
  dotMatrix: false
};

export const DIMENSION_OPTIONS: Array<{ id: VisualDimensionMode; label: string }> = [
  { id: '2d', label: '2-D' },
  { id: '3d', label: '3-D' },
  { id: '2d_3d_mix', label: '2-D/3-D Mix' },
  { id: 'simulated_3d', label: 'Simulated 3-D' },
  { id: 'polygons', label: 'Polygons' },
  { id: 'pixelations', label: 'Pixelations' }
];

export const COLOR_OPTIONS: Array<{ id: VisualColorMode; label: string }> = [
  { id: 'full_color', label: 'Full Color' },
  { id: 'grayscale', label: 'Grayscale' },
  { id: 'monochrome', label: 'Monochrome' },
  { id: 'high_contrast', label: 'High Contrast' }
];

export const MONOCHROME_OPTIONS: Array<{ id: MonochromeVariant; label: string }> = [
  { id: 'p1_green_phosphor', label: 'Mono Green CRT' },
  { id: 'amber_crt', label: 'Mono Amber CRT' },
  { id: 'high_contrast_bw', label: 'High-Contrast B&W' },
  { id: 'paper_white', label: 'Paper White' }
];

export const BGM_TRACK_OPTIONS: Array<{ id: BgmTrackMode; label: string; announcement: string }> = [
  {
    id: 'original_procedural',
    label: 'Original Ambience',
    announcement: 'BGM track set to Original Ambience from GitHub main.'
  },
  {
    id: 'biome_synth',
    label: 'Biome Synth',
    announcement: 'BGM track set to Biome Scale Synth.'
  }
];

export function applyDimensionSelection(
  prev: VisualPreferences,
  dim: VisualDimensionMode
): { nextPrefs: VisualPreferences; announcement: string } {
  // When Pixelations is selected, Full Color is default automatically
  const nextColor = dim === 'pixelations' ? 'full_color' : prev.colorMode;
  const nextPrefs: VisualPreferences = {
    ...prev,
    dimensionMode: dim,
    colorMode: nextColor,
    dotMatrix: dim === 'pixelations' ? prev.dotMatrix : false
  };
  const label = DIMENSION_OPTIONS.find(d => d.id === dim)?.label || dim;
  const announcement =
    dim === 'pixelations'
      ? 'Visuals set to Pixelations with Full Color default. Dot Matrix option unlocked.'
      : `Visuals geometry set to ${label}.`;

  return { nextPrefs, announcement };
}

export function applyColorSelection(
  prev: VisualPreferences,
  colorMode: VisualColorMode
): { nextPrefs: VisualPreferences; announcement: string } {
  const nextPrefs: VisualPreferences = { ...prev, colorMode };
  const label = COLOR_OPTIONS.find(c => c.id === colorMode)?.label || colorMode;
  const announcement =
    colorMode === 'monochrome'
      ? 'Monochrome color mode active. Phosphor profile options available.'
      : `Visuals color mode set to ${label}.`;

  return { nextPrefs, announcement };
}

export function applyMonochromeVariantSelection(
  prev: VisualPreferences,
  variant: MonochromeVariant
): { nextPrefs: VisualPreferences; announcement: string } {
  const nextPrefs: VisualPreferences = {
    ...prev,
    colorMode: 'monochrome',
    monochromeVariant: variant
  };
  const label = MONOCHROME_OPTIONS.find(m => m.id === variant)?.label || variant;
  return {
    nextPrefs,
    announcement: `Monochrome profile set to ${label}.`
  };
}

export function toggleDotMatrixSelection(
  prev: VisualPreferences
): { nextPrefs: VisualPreferences; announcement: string } {
  const nextDot = !prev.dotMatrix;
  return {
    nextPrefs: { ...prev, dotMatrix: nextDot },
    announcement: nextDot ? 'Dot Matrix raster enabled.' : 'Dot Matrix raster disabled.'
  };
}

export function buildVisualsSummaryLabel(prefs: VisualPreferences): string {
  const dimLabel = DIMENSION_OPTIONS.find(d => d.id === prefs.dimensionMode)?.label || '3-D';
  const colorLabel = COLOR_OPTIONS.find(c => c.id === prefs.colorMode)?.label || 'Full Color';
  return `Visuals Preferences (${dimLabel} • ${colorLabel})`;
}

export function clampMasterVolumePercent(nextPct: number): number {
  return Math.max(0, Math.min(100, Math.round(nextPct)));
}

export const MENU_BAR_GENERAL_DATA = {
  DEFAULT_VISUAL_PREFERENCES,
  DIMENSION_OPTIONS,
  COLOR_OPTIONS,
  MONOCHROME_OPTIONS,
  BGM_TRACK_OPTIONS,
  applyDimensionSelection,
  applyColorSelection,
  applyMonochromeVariantSelection,
  toggleDotMatrixSelection,
  buildVisualsSummaryLabel,
  clampMasterVolumePercent
};
