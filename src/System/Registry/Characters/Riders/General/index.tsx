/**
 * System/Registry/Characters/Riders/General/index.tsx
 * Canonical Character Registry for all 37 Rider Profiles (3 Core + 33 Roster + Generic POV)
 *
 * Centralizes biometric height parsing, camera perspective capability verification
 * (POV vs Rider View), Babylon-free integrity checks, and rider catalog queries.
 */

import { ALL_RIDERS } from '../../../../../Characters/Riders';
import type { RiderCharacter, ViewMode } from '../../../../Logic/types';

export type RiderRegistryClassification = 'core' | 'roster' | 'universal_pov';

export interface RiderRegistryEntry {
  id: string;
  classification: RiderRegistryClassification;
  data: RiderCharacter;
  heightInches: number | null;
  cameraModes: ReadonlyArray<ViewMode>;
  babylonFreeVerified: boolean;
}

export interface RiderRegistryFilter {
  requiresRiderView?: boolean;
  dwarfOnly?: boolean;
  classification?: RiderRegistryClassification;
}

export interface RiderRegistryVerificationReport {
  valid: boolean;
  totalRegistered: number;
  coreCount: number;
  rosterCount: number;
  universalPovCount: number;
  issues: string[];
}

const CORE_RIDER_IDS = new Set<string>(['steven', 'ky', 'alexander']);

export function parseRiderHeightInches(heightSpec: string): number | null {
  const normalized = heightSpec.trim().toLowerCase();
  if (!normalized || normalized.includes('variable') || normalized === 'n/a') {
    return null;
  }

  let totalInches = 0;
  const feetMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:feet|foot|ft|')\b/);
  const inchMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:inches|inch|in|")\b/);

  if (feetMatch) {
    totalInches += Number(feetMatch[1]) * 12;
  }
  if (inchMatch) {
    totalInches += Number(inchMatch[1]);
  }
  if (!feetMatch && !inchMatch) {
    const bareNumber = normalized.match(/(\d+(?:\.\d+)?)/);
    if (bareNumber) {
      totalInches = Number(bareNumber[1]);
    }
  }

  return totalInches > 0 && Number.isFinite(totalInches)
    ? Number(totalInches.toFixed(2))
    : null;
}

function classifyRider(id: string): RiderRegistryClassification {
  if (id === 'pov') return 'universal_pov';
  if (CORE_RIDER_IDS.has(id)) return 'core';
  return 'roster';
}

function buildCameraModes(rider: RiderCharacter): ReadonlyArray<ViewMode> {
  const modes: ViewMode[] = [];
  if (rider.hasPOV) modes.push('POV');
  if (rider.hasRiderView) modes.push('Rider');
  return modes.length > 0 ? modes : ['POV'];
}

export const RIDER_REGISTRY_CATALOG: ReadonlyArray<RiderRegistryEntry> = ALL_RIDERS.map((rider) => ({
  id: rider.id,
  classification: classifyRider(rider.id),
  data: rider,
  heightInches: parseRiderHeightInches(rider.height),
  cameraModes: buildCameraModes(rider),
  babylonFreeVerified: rider.babylonFree === true,
}));

const RIDER_BY_ID_MAP = new Map<string, RiderRegistryEntry>(
  RIDER_REGISTRY_CATALOG.map((entry) => [entry.id, entry])
);

export function getRegisteredRiders(): RiderRegistryEntry[] {
  return [...RIDER_REGISTRY_CATALOG];
}

export function getRegisteredRiderById(id: string): RiderRegistryEntry | null {
  return RIDER_BY_ID_MAP.get(id) ?? null;
}

export function getSupportedViewModesForRider(id: string): ViewMode[] {
  const entry = getRegisteredRiderById(id);
  return entry ? [...entry.cameraModes] : ['POV'];
}

export function queryRidersByCapability(filter: RiderRegistryFilter): RiderRegistryEntry[] {
  return RIDER_REGISTRY_CATALOG.filter((entry) => {
    if (filter.requiresRiderView && !entry.data.hasRiderView) return false;
    if (filter.dwarfOnly && !entry.data.isDwarf) return false;
    if (filter.classification && entry.classification !== filter.classification) return false;
    return true;
  });
}

export function verifyRiderRegistryIntegrity(): RiderRegistryVerificationReport {
  const issues: string[] = [];
  const seenIds = new Set<string>();
  let coreCount = 0;
  let rosterCount = 0;
  let universalPovCount = 0;

  for (const entry of RIDER_REGISTRY_CATALOG) {
    if (entry.classification === 'core') coreCount += 1;
    else if (entry.classification === 'universal_pov') universalPovCount += 1;
    else rosterCount += 1;

    if (!entry.id || seenIds.has(entry.id)) {
      issues.push(`Invalid or duplicate rider ID: "${entry.id}".`);
    }
    seenIds.add(entry.id);

    if (!entry.data.name.trim() || !entry.data.bio.trim()) {
      issues.push(`Rider "${entry.id}" is missing name or biography.`);
    }
    if (!entry.babylonFreeVerified) {
      issues.push(`Rider "${entry.id}" failed babylonFree verification.`);
    }
    if (!entry.data.hasPOV) {
      issues.push(`Rider "${entry.id}" must support first-person POV.`);
    }
  }

  return {
    valid: issues.length === 0 && coreCount === 3 && universalPovCount === 1 && RIDER_REGISTRY_CATALOG.length >= 37,
    totalRegistered: RIDER_REGISTRY_CATALOG.length,
    coreCount,
    rosterCount,
    universalPovCount,
    issues,
  };
}

export const REGISTRY_CHARACTERS_RIDERS_DATA = {
  RIDER_REGISTRY_CATALOG,
  parseRiderHeightInches,
  getRegisteredRiders,
  getRegisteredRiderById,
  getSupportedViewModesForRider,
  queryRidersByCapability,
  verifyRiderRegistryIntegrity,
};
