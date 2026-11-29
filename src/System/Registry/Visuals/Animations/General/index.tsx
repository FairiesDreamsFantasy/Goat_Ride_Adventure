/**
 * System/Registry/Visuals/Animations/General/index.tsx
 * Canonical Visual Rendering Modes, Gait Oscillation & Color Palette Registry
 */

import { GAIT_PROFILES, type GoatGaitConfig } from '../../../../AI/In-Game/Animations';

export type VisualRenderingModeId =
  | '2d'
  | '3d'
  | '2d_3d_mix'
  | 'simulated_3d'
  | 'polygons'
  | 'pixelations'
  | 'dot_matrix'
  | 'full_color'
  | 'grayscale'
  | 'monochrome';

export interface VisualModeRegistryEntry {
  readonly id: VisualRenderingModeId;
  readonly label: string;
  readonly category: 'geometry' | 'raster' | 'palette';
  readonly modulePath: string;
}

export const VISUAL_MODE_REGISTRY: ReadonlyArray<VisualModeRegistryEntry> = [
  { id: '2d', label: '2-D', category: 'geometry', modulePath: 'System/Visuals/2-D' },
  { id: '3d', label: '3-D', category: 'geometry', modulePath: 'System/Visuals/3-D' },
  { id: '2d_3d_mix', label: '2-D/3-D Mix', category: 'geometry', modulePath: 'System/Visuals/Engine' },
  { id: 'simulated_3d', label: 'Simulated 3-D', category: 'geometry', modulePath: 'System/Visuals/Renderer' },
  { id: 'polygons', label: 'Polygons', category: 'geometry', modulePath: 'System/Visuals/Polygons' },
  { id: 'pixelations', label: 'Pixelations', category: 'raster', modulePath: 'System/Visuals/Pixelations' },
  { id: 'dot_matrix', label: 'Dot Matrix', category: 'raster', modulePath: 'System/AI/In-Game/Category/Visuals/Animations/Pixelations/Dot_Matrix' },
  { id: 'full_color', label: 'Full Color', category: 'palette', modulePath: 'System/AI/In-Game/Category/Visuals/Animations/Color_Palette' },
  { id: 'grayscale', label: 'Grayscale', category: 'palette', modulePath: 'System/Visuals/Grayscale' },
  { id: 'monochrome', label: 'Monochrome', category: 'palette', modulePath: 'System/Visuals/Color_Palette' },
];

export interface VisualAnimationsRegistrySpec {
  readonly modes: ReadonlyArray<VisualModeRegistryEntry>;
  readonly gaitProfiles: Readonly<Record<string, GoatGaitConfig>>;
  readonly supportsPerspectiveCamera: true;
  readonly babylonFree: true;
}

export const VISUAL_ANIMATIONS_REGISTRY: VisualAnimationsRegistrySpec = {
  modes: VISUAL_MODE_REGISTRY,
  gaitProfiles: GAIT_PROFILES,
  supportsPerspectiveCamera: true,
  babylonFree: true,
};

export function getVisualModeEntry(modeId: VisualRenderingModeId): VisualModeRegistryEntry | null {
  return VISUAL_MODE_REGISTRY.find((mode) => mode.id === modeId) ?? null;
}

export const REGISTRY_VISUALS_ANIMATIONS_DATA = {
  VISUAL_MODE_REGISTRY,
  VISUAL_ANIMATIONS_REGISTRY,
  getVisualModeEntry,
};
