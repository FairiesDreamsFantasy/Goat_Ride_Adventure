/**
 * System/Registry/UI/Goat_Selection/General/index.tsx
 * Canonical UI Registry for the Goat Selection Screen
 *
 * Bridges UI grid presentation with the 18-goat catalog (16 standard + 2 unlockable)
 * in System/Registry/Characters/Goats and GOAT_SELECTION_COPY rules.
 */

import { DOM_ELEMENT_IDS } from '../../../../Dom';
import { GOAT_SELECTION_COPY } from '../../../../AI/In-Game';
import {
  getRegisteredGoats,
  getRegisteredGoatById,
  type GoatRegistryEntry,
} from '../../../Characters/Goats';

export interface GoatSelectionRegistrySpec {
  readonly screenId: 'goat_selection';
  readonly containerClassName: 'Goat_Selection';
  readonly scrollPolicy: 'overflow-y-auto';
  readonly rideNowButtonId: string;
  readonly baseGridGoatCount: 16;
  readonly maxRosterGoatCount: 18;
  readonly gridColumnsDesktop: 4;
  readonly defaultGoatId: 'white_standard';
  readonly copy: typeof GOAT_SELECTION_COPY;
}

export const GOAT_SELECTION_REGISTRY: GoatSelectionRegistrySpec = {
  screenId: 'goat_selection',
  containerClassName: 'Goat_Selection',
  scrollPolicy: 'overflow-y-auto',
  rideNowButtonId: DOM_ELEMENT_IDS.GOAT_RIDE_NOW_BTN,
  baseGridGoatCount: 16,
  maxRosterGoatCount: 18,
  gridColumnsDesktop: 4,
  defaultGoatId: 'white_standard',
  copy: GOAT_SELECTION_COPY,
};

export function getGoatSelectionRegistryEntries(
  includeLockedPremium: boolean = false
): GoatRegistryEntry[] {
  return getRegisteredGoats(includeLockedPremium);
}

export function resolveDefaultGoatSelectionEntry(): GoatRegistryEntry | null {
  return getRegisteredGoatById(GOAT_SELECTION_REGISTRY.defaultGoatId);
}

export const REGISTRY_UI_GOAT_SELECTION_DATA = {
  GOAT_SELECTION_REGISTRY,
  getGoatSelectionRegistryEntries,
  resolveDefaultGoatSelectionEntry,
};
