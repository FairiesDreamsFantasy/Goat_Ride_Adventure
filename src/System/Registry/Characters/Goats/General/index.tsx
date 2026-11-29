/**
 * System/Registry/Characters/Goats/General/index.tsx
 * Canonical Character Registry for all 18 Goat Breeds (16 Base + 2 Premium)
 *
 * Provides deterministic dimension parsing (inches & SI meters), gait frequency
 * kinematics, acoustic resonance summaries, and runtime integrity verification.
 */

import { ALL_GOATS, getAvailableGoats } from '../../../../../Characters/Goats';
import { HYPERION_DATA } from '../../../../../Characters/Goats/Hyperion/goatData';
import { AETHER_DATA } from '../../../../../Characters/Goats/Aether/goatData';
import type { GoatCharacteristics } from '../../../../Logic/types';

export type GoatRegistryTier = 'standard' | 'premium';

export interface GoatRegistryEntry {
  id: string;
  tier: GoatRegistryTier;
  unlockedByDefault: boolean;
  data: GoatCharacteristics;
  heightInches: number;
  heightMeters: number;
  lengthInches: number;
  chestInches: number;
  widthInches: number;
  massClassRank: number;
  gallopHz: number;
  acousticFundamentalHz: number;
}

export interface GoatKinematicBaseline {
  id: string;
  name: string;
  size: GoatCharacteristics['size'];
  statureToLengthRatio: number;
  gallopHz: number;
  walkHz: number;
  froudeCadenceIndex: number;
  dominantAudioHz: number;
}

export interface GoatRegistryVerificationReport {
  valid: boolean;
  totalRegistered: number;
  standardCount: number;
  premiumCount: number;
  issues: string[];
}

const SIZE_RANK_MAP: Record<GoatCharacteristics['size'], number> = {
  small: 1,
  medium: 2,
  large: 3,
  giant: 4,
  largest: 5,
};

const INCHES_TO_METERS = 0.0254;
const GRAVITY_MPS2 = 9.80665;

export function parseImperialDimensionInches(rawSpec: string): number {
  const normalized = rawSpec.trim().toLowerCase();
  if (!normalized) return 0;

  let totalInches = 0;
  const feetMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:feet|foot|ft)\b/);
  const inchMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:inches|inch|in)\b/);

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

  return Number.isFinite(totalInches) ? Number(totalInches.toFixed(3)) : 0;
}

function buildGoatEntry(
  id: string,
  data: GoatCharacteristics,
  tier: GoatRegistryTier
): GoatRegistryEntry {
  const heightInches = parseImperialDimensionInches(data.height);
  const lengthInches = parseImperialDimensionInches(data.length);
  const chestInches = parseImperialDimensionInches(data.chest);
  const widthInches = parseImperialDimensionInches(data.width);
  const heightMeters = Number((heightInches * INCHES_TO_METERS).toFixed(4));

  return {
    id,
    tier,
    unlockedByDefault: tier === 'standard',
    data,
    heightInches,
    heightMeters,
    lengthInches,
    chestInches,
    widthInches,
    massClassRank: SIZE_RANK_MAP[data.size] ?? 2,
    gallopHz: data.gait?.gallop ?? 2.5,
    acousticFundamentalHz: data.audio?.baseFreq ?? 200,
  };
}

export const ALL_REGISTERED_GOATS_MAP: Record<string, GoatCharacteristics> = {
  ...ALL_GOATS,
  hyperion_behemoth: HYPERION_DATA,
  aether_colossus: AETHER_DATA,
};

export const GOAT_REGISTRY_CATALOG: ReadonlyArray<GoatRegistryEntry> = [
  ...Object.entries(ALL_GOATS).map(([id, data]) => buildGoatEntry(id, data, 'standard')),
  buildGoatEntry('hyperion_behemoth', HYPERION_DATA, 'premium'),
  buildGoatEntry('aether_colossus', AETHER_DATA, 'premium'),
];

const GOAT_BY_ID_MAP = new Map<string, GoatRegistryEntry>(
  GOAT_REGISTRY_CATALOG.map((entry) => [entry.id, entry])
);

export function getRegisteredGoats(includeLockedPremium: boolean = true): GoatRegistryEntry[] {
  if (includeLockedPremium) {
    return [...GOAT_REGISTRY_CATALOG];
  }
  const availableMap = getAvailableGoats();
  return GOAT_REGISTRY_CATALOG.filter((entry) => entry.id in availableMap);
}

export function getRegisteredGoatById(id: string): GoatRegistryEntry | null {
  return GOAT_BY_ID_MAP.get(id) ?? null;
}

export function queryGoatsBySize(size: GoatCharacteristics['size']): GoatRegistryEntry[] {
  return GOAT_REGISTRY_CATALOG.filter((entry) => entry.data.size === size);
}

export function computeGoatKinematicBaseline(id: string): GoatKinematicBaseline | null {
  const entry = getRegisteredGoatById(id);
  if (!entry) return null;

  const legSpanMeters = Math.max(0.25, entry.heightMeters * 0.62);
  const walkHz = entry.data.gait?.walk ?? 1.2;
  const froudeCadenceIndex = Number(
    (entry.gallopHz * Math.sqrt(legSpanMeters / GRAVITY_MPS2)).toFixed(4)
  );
  const statureToLengthRatio =
    entry.lengthInches > 0
      ? Number((entry.heightInches / entry.lengthInches).toFixed(4))
      : 1;

  return {
    id: entry.id,
    name: entry.data.name,
    size: entry.data.size,
    statureToLengthRatio,
    gallopHz: entry.gallopHz,
    walkHz,
    froudeCadenceIndex,
    dominantAudioHz: entry.acousticFundamentalHz,
  };
}

export function verifyGoatRegistryIntegrity(): GoatRegistryVerificationReport {
  const issues: string[] = [];
  const seenNames = new Set<string>();
  let standardCount = 0;
  let premiumCount = 0;

  for (const entry of GOAT_REGISTRY_CATALOG) {
    if (entry.tier === 'standard') standardCount += 1;
    else premiumCount += 1;

    if (!entry.data.name.trim()) {
      issues.push(`Goat "${entry.id}" is missing a valid name.`);
    }
    if (seenNames.has(entry.data.name)) {
      issues.push(`Duplicate goat name detected: "${entry.data.name}".`);
    }
    seenNames.add(entry.data.name);

    if (entry.heightInches <= 0 || entry.lengthInches <= 0) {
      issues.push(`Goat "${entry.id}" has non-positive biometric dimensions.`);
    }
    if (!entry.data.description || entry.data.description.length === 0) {
      issues.push(`Goat "${entry.id}" is missing descriptive lines.`);
    }
  }

  return {
    valid: issues.length === 0 && standardCount === 16 && premiumCount === 2,
    totalRegistered: GOAT_REGISTRY_CATALOG.length,
    standardCount,
    premiumCount,
    issues,
  };
}

export const REGISTRY_CHARACTERS_GOATS_DATA = {
  ALL_REGISTERED_GOATS_MAP,
  GOAT_REGISTRY_CATALOG,
  parseImperialDimensionInches,
  getRegisteredGoats,
  getRegisteredGoatById,
  queryGoatsBySize,
  computeGoatKinematicBaseline,
  verifyGoatRegistryIntegrity,
};
