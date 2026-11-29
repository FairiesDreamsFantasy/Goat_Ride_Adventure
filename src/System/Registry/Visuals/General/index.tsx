/**
 * System/Registry/Visuals/General/index.tsx
 * Unified Visuals Registry Aggregator & Boot Verification
 */

export * from '../Animations';
export * from '../Resolutions';

import { VISUAL_ANIMATIONS_REGISTRY } from '../Animations';
import { PIXEL_RESOLUTION_CATALOG, QUALITY_SCALE_PROFILES } from '../Resolutions';

export interface VisualsRegistryVerificationReport {
  valid: boolean;
  modeCount: number;
  resolutionCount: number;
  qualityProfileCount: number;
  issues: string[];
}

export function verifyVisualsRegistryIntegrity(): VisualsRegistryVerificationReport {
  const issues: string[] = [];

  if (!VISUAL_ANIMATIONS_REGISTRY.babylonFree) {
    issues.push('Visuals pipeline must remain Babylon-free.');
  }
  if (VISUAL_ANIMATIONS_REGISTRY.modes.length < 10) {
    issues.push('Visuals mode catalog incomplete.');
  }
  if (PIXEL_RESOLUTION_CATALOG.length < 16) {
    issues.push(`Expected at least 16 pixel resolution profiles, found ${PIXEL_RESOLUTION_CATALOG.length}.`);
  }
  if (QUALITY_SCALE_PROFILES.length < 7) {
    issues.push(`Expected 7 quality scale profiles, found ${QUALITY_SCALE_PROFILES.length}.`);
  }

  return {
    valid: issues.length === 0,
    modeCount: VISUAL_ANIMATIONS_REGISTRY.modes.length,
    resolutionCount: PIXEL_RESOLUTION_CATALOG.length,
    qualityProfileCount: QUALITY_SCALE_PROFILES.length,
    issues,
  };
}

export const REGISTRY_VISUALS_GENERAL_DATA = {
  verifyVisualsRegistryIntegrity,
};
