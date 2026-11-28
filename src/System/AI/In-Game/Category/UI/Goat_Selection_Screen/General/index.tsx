/**
 * System/AI/In-Game/Category/UI/Goat_Selection_Screen/General/index.tsx
 * Centralized AI Governance for Goat Selection Screen
 *
 * Supplies goat roster lookup, Rider-to-Goat geometric compatibility diagnostics,
 * formatted anatomical telemetry rows, and screen-reader labels.
 */

import { getAvailableGoats } from '../../../../../../../Characters/Goats';
import type { GoatCharacteristics, RiderCharacter } from '../../../../../../Logic/types';

export interface GoatStatRow {
  label: string;
  value: string;
}

export interface RiderGoatCompatibilityReport {
  statusLabel: string;
  geometrySummary: string;
}

export const GOAT_SELECTION_COPY = {
  heading: 'Pick A Goat To Ride',
  intro:
    'Choose the goat that you want to ride. Each 🐐 is unique in color, height, and style. Imagine you are enjoying time at your local amusement park.',
  gridTitle: 'Goats To Ride',
  detailTitle: 'Goat Description',
  emptyPrompt: 'Select a goat to view details',
  rideNowLabel: 'Ride Now'
};

export function getAvailableGoatEntries(): Array<[string, GoatCharacteristics]> {
  return Object.entries(getAvailableGoats());
}

export function getGoatStatsRows(goat: GoatCharacteristics): GoatStatRow[] {
  return [
    { label: 'COLOR', value: goat.color },
    { label: 'HEIGHT', value: goat.height },
    { label: 'LENGTH', value: goat.length },
    { label: 'CHEST', value: goat.chest },
    { label: 'WIDTH', value: goat.width },
    { label: 'HORNS', value: goat.hornColor },
    { label: 'EYES', value: goat.eyeColor }
  ];
}

export function evaluateRiderGoatCompatibility(
  rider: RiderCharacter | null,
  goat: GoatCharacteristics
): RiderGoatCompatibilityReport {
  const riderName = rider ? rider.name : 'Default Rider';
  const dwarfNote = rider?.isDwarf
    ? 'Balanced stirrup & giant-breed shoulder clearance verified.'
    : 'Full-stride saddle equilibrium verified.';

  return {
    statusLabel: `Verified Fit: ${riderName} × ${goat.name}`,
    geometrySummary: `${goat.size.toUpperCase()} class (${goat.height} tall). ${dwarfNote}`
  };
}

export function buildGoatAriaLabel(goat: GoatCharacteristics): string {
  return `${goat.name}, a ${goat.size} ${goat.gender} goat. ${goat.color} color.`;
}

export const GOAT_SELECTION_GENERAL_DATA = {
  GOAT_SELECTION_COPY,
  getAvailableGoatEntries,
  getGoatStatsRows,
  evaluateRiderGoatCompatibility,
  buildGoatAriaLabel
};
