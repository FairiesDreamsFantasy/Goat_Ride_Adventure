/**
 * System/AI/In-Game/Category/UI/Rider_Selection_Screen/General/index.tsx
 * Centralized AI Governance for Rider Selection Screen
 *
 * Supplies rider roster loading, telemetry formatting, giant-breed advisory copy,
 * accessible labels, and deterministic initial selection scoring.
 */

import { ALL_RIDERS } from '../../../../../../../Characters/Riders';
import type { RiderCharacter } from '../../../../../../Logic/types';

export interface RiderDisplayTelemetry {
  capabilitiesLabel: string;
  swatchEyeColor: string;
  advisoryTitle: string;
  advisoryDescription: string;
}

export const RIDER_SELECTION_ADVISORY = {
  subtitle:
    'Each character is unique. However; we don\'t do stereotypes here because, its associated with "Babylon". We promise!',
  scientificTitle: 'Scientific Advisory: Giant Breed Compatibility',
  scientificBody:
    'All goats in our care have been scientifically bred to "Giant Breed" proportions (reaching 5.5 - 8.5 feet in height). This craftsmanship ensures that riders of all heights, from dwarf to 6\'2", can be accommodated with realistic anatomical precision and safe riding geometry.'
};

export function getRiderCatalog(): RiderCharacter[] {
  return ALL_RIDERS;
}

export function recommendInitialRiderIndex(preferredId?: string): number {
  if (!preferredId) return 0;
  const idx = ALL_RIDERS.findIndex(r => r.id === preferredId);
  return idx >= 0 ? idx : 0;
}

export function getRiderDisplayTelemetry(rider: RiderCharacter): RiderDisplayTelemetry {
  const parts: string[] = [];
  if (rider.hasPOV) parts.push('POV');
  if (rider.hasRiderView) parts.push('Rider View');

  return {
    capabilitiesLabel: parts.join(' / ') || 'POV',
    swatchEyeColor: rider.eyeColor.split(' ')[0] || 'currentColor',
    advisoryTitle: RIDER_SELECTION_ADVISORY.scientificTitle,
    advisoryDescription: RIDER_SELECTION_ADVISORY.scientificBody
  };
}

export function buildRiderAriaLabel(rider: RiderCharacter): string {
  return `Select ${rider.name}, ${rider.height}, ${rider.ethnicity}`;
}

export const RIDER_SELECTION_GENERAL_DATA = {
  RIDER_SELECTION_ADVISORY,
  getRiderCatalog,
  recommendInitialRiderIndex,
  getRiderDisplayTelemetry,
  buildRiderAriaLabel
};
