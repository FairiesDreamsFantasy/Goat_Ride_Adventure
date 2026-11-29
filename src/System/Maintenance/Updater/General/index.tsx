/**
 * System/Maintenance/Updater/General/index.tsx
 * Unified Updater Orchestrator (Ping -> Handshake -> Validator)
 */

export * from '../Validator';
export * from '../Ping';
export * from '../Handshake';

import { SYSTEM_VERSION_MANIFEST } from '../../Version';
import { pingLocalLoopback, type PingResult } from '../Ping';
import {
  createHandshakeChallenge,
  negotiateHandshake,
  verifyHandshakeResponse,
  type HandshakeResponse,
} from '../Handshake';
import {
  DEFAULT_VERIFIED_BUNDLE_METRICS,
  validateBundleManifest,
  validateSemVerUpgrade,
  type BundleAssetMetrics,
  type BundleValidationReport,
} from '../Validator';

export interface UpdaterPreflightReport {
  ready: boolean;
  ping: PingResult;
  handshake: HandshakeResponse;
  handshakeVerified: boolean;
  bundleReport: BundleValidationReport;
  upgradeAllowed: boolean;
  issues: string[];
}

export function runUpdaterPreflight(
  targetVersion: string = SYSTEM_VERSION_MANIFEST.appVersion,
  bundleMetrics: BundleAssetMetrics = DEFAULT_VERIFIED_BUNDLE_METRICS
): UpdaterPreflightReport {
  const issues: string[] = [];
  const ping = pingLocalLoopback('local://maintenance-updater', 3);
  if (!ping.reachable) {
    issues.push('Updater loopback probe unreachable.');
  }

  const challenge = createHandshakeChallenge(`${targetVersion}:${ping.avgRttMs}`);
  const handshake = negotiateHandshake(challenge, targetVersion);
  const handshakeVerified = verifyHandshakeResponse(challenge, handshake);
  if (!handshakeVerified) {
    issues.push(handshake.reason ?? 'Updater handshake verification failed.');
  }

  const upgradeCheck = validateSemVerUpgrade(targetVersion);
  if (!upgradeCheck.allowed && upgradeCheck.reason) {
    issues.push(upgradeCheck.reason);
  }

  const bundleReport = validateBundleManifest(bundleMetrics);
  if (!bundleReport.valid) {
    issues.push(...bundleReport.issues);
  }

  return {
    ready: issues.length === 0,
    ping,
    handshake,
    handshakeVerified,
    bundleReport,
    upgradeAllowed: upgradeCheck.allowed,
    issues,
  };
}

export const MAINTENANCE_UPDATER_DATA = {
  runUpdaterPreflight,
};
