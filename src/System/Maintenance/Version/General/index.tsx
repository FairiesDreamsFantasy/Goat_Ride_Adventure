/**
 * System/Maintenance/Version/General/index.tsx
 * Canonical Semantic Versioning Engine & Schema Compatibility Matrix
 * Synced to Goat Ride Adventure Version 1.0.6.
 */

export type ReleaseChannel = 'production' | 'staging' | 'development';

export interface SemanticVersion {
  major: number;
  minor: number;
  patch: number;
  prerelease: string | null;
  raw: string;
}

export interface SystemVersionManifest {
  readonly appTitle: 'Goat Ride Adventure';
  readonly appVersion: string;
  readonly channel: ReleaseChannel;
  readonly minCompatibleVersion: string;
  readonly protocolRevision: number;
  readonly schemaBounds: {
    readonly maxLevels: number;
    readonly totalLanes: number;
    readonly standardGoats: number;
    readonly unlockableGoats: number;
    readonly totalGoats: number;
    readonly totalRiders: number;
  };
}

export const SYSTEM_VERSION_MANIFEST: SystemVersionManifest = {
  appTitle: 'Goat Ride Adventure',
  appVersion: '1.0.6',
  channel: 'production',
  minCompatibleVersion: '1.0.0',
  protocolRevision: 6,
  schemaBounds: {
    maxLevels: 400,
    totalLanes: 8,
    standardGoats: 16,
    unlockableGoats: 2,
    totalGoats: 18,
    totalRiders: 37,
  },
};

export function parseSemVer(version: string): SemanticVersion {
  const cleaned = (version || '').trim().replace(/^v/i, '');
  const match = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(cleaned);
  if (!match) {
    throw new Error(`Invalid semantic version string: "${version}"`);
  }
  return {
    major: Number.parseInt(match[1], 10),
    minor: Number.parseInt(match[2], 10),
    patch: Number.parseInt(match[3], 10),
    prerelease: match[4] ?? null,
    raw: `${match[1]}.${match[2]}.${match[3]}${match[4] ? `-${match[4]}` : ''}`,
  };
}

/**
 * Compares two semantic versions: returns -1 if a < b, 0 if equal, 1 if a > b.
 */
export function compareSemVer(a: string, b: string): -1 | 0 | 1 {
  const va = parseSemVer(a);
  const vb = parseSemVer(b);

  if (va.major !== vb.major) return va.major < vb.major ? -1 : 1;
  if (va.minor !== vb.minor) return va.minor < vb.minor ? -1 : 1;
  if (va.patch !== vb.patch) return va.patch < vb.patch ? -1 : 1;

  if (va.prerelease === vb.prerelease) return 0;
  if (va.prerelease === null) return 1;
  if (vb.prerelease === null) return -1;
  return va.prerelease < vb.prerelease ? -1 : 1;
}

export function isVersionCompatible(
  candidateVersion: string,
  minVersion: string = SYSTEM_VERSION_MANIFEST.minCompatibleVersion,
  currentVersion: string = SYSTEM_VERSION_MANIFEST.appVersion
): boolean {
  const candidate = parseSemVer(candidateVersion);
  const current = parseSemVer(currentVersion);
  return candidate.major === current.major && compareSemVer(candidate.raw, minVersion) >= 0;
}

export function formatVersionBanner(manifest: SystemVersionManifest = SYSTEM_VERSION_MANIFEST): string {
  return `${manifest.appTitle} v${manifest.appVersion} (${manifest.channel}, rev ${manifest.protocolRevision})`;
}

export const MAINTENANCE_VERSION_DATA = {
  SYSTEM_VERSION_MANIFEST,
  parseSemVer,
  compareSemVer,
  isVersionCompatible,
  formatVersionBanner,
};
