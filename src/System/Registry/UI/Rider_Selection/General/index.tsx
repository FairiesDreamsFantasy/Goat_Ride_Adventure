/**
 * System/Registry/UI/Rider_Selection/General/index.tsx
 * Canonical UI Registry for the Rider Selection Screen
 *
 * Bridges UI metadata with the 37-rider catalog in System/Registry/Characters/Riders
 * and RIDER_SELECTION_ADVISORY rules.
 */

import { DOM_ELEMENT_IDS } from '../../../../Dom';
import { RIDER_SELECTION_ADVISORY } from '../../../../AI/In-Game';
import {
  getRegisteredRiders,
  getRegisteredRiderById,
  type RiderRegistryEntry,
} from '../../../Characters/Riders';

export interface RiderSelectionRegistrySpec {
  readonly screenId: 'rider_selection';
  readonly scrollPolicy: 'overflow-y-auto';
  readonly nextButtonId: string;
  readonly expectedMinimumRiders: 37;
  readonly defaultRiderId: 'steven';
  readonly supportsBabylonFreeAudit: true;
  readonly scientificAdvisoryTitle: string;
  readonly scientificAdvisoryBody: string;
}

export const RIDER_SELECTION_REGISTRY: RiderSelectionRegistrySpec = {
  screenId: 'rider_selection',
  scrollPolicy: 'overflow-y-auto',
  nextButtonId: DOM_ELEMENT_IDS.RIDER_NEXT_BTN,
  expectedMinimumRiders: 37,
  defaultRiderId: 'steven',
  supportsBabylonFreeAudit: true,
  scientificAdvisoryTitle: RIDER_SELECTION_ADVISORY.scientificTitle,
  scientificAdvisoryBody: RIDER_SELECTION_ADVISORY.scientificBody,
};

export function getRiderSelectionRegistryEntries(): RiderRegistryEntry[] {
  return getRegisteredRiders();
}

export function resolveDefaultRiderSelectionEntry(): RiderRegistryEntry | null {
  return getRegisteredRiderById(RIDER_SELECTION_REGISTRY.defaultRiderId) ?? getRegisteredRiders()[0] ?? null;
}

export const REGISTRY_UI_RIDER_SELECTION_DATA = {
  RIDER_SELECTION_REGISTRY,
  getRiderSelectionRegistryEntries,
  resolveDefaultRiderSelectionEntry,
};
