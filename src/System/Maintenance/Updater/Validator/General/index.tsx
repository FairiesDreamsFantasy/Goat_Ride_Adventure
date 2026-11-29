/**
 * System/Maintenance/Updater/Validator/General/index.tsx
 * Production Bundle Threshold Validation, SemVer Upgrade Safety & Checksum Audits
 */

import { SYSTEM_VERSION_MANIFEST, compareSemVer, parseSemVer } from '../../../Version';
import { fnv1a32Hex } from '../../Handshake';

export interface BundleAssetMetrics {
  indexHtmlBytes: number;
  assetsIndexHtmlBytes: number;
  entryJsBytes: number;
  vendorJsBytes: number;
  assetsJsIndexHtmlBytes: number;
  styleCssBytes: number;
  assetsCssIndexHtmlBytes: number;
  rootHtmlHasKeywordsMeta: boolean;
  assetsHtmlHaveKeywordsMeta: boolean;
  usesRelativeBasePaths: boolean;
}

export interface BundleValidationReport {
  valid: boolean;
  issues: string[];
  manifestChecksum: string;
}

export const REQUIRED_BUNDLE_THRESHOLDS = {
  indexHtmlMinBytes: 500,
  directoryGuardMinBytes: 200,
  entryJsMinBytes: 100000,
  vendorJsMinBytes: 50000,
  styleCssMinBytes: 10000,
} as const;

export const DEFAULT_VERIFIED_BUNDLE_METRICS: BundleAssetMetrics = {
  indexHtmlBytes: 965,
  assetsIndexHtmlBytes: 384,
  entryJsBytes: 424737,
  vendorJsBytes: 109522,
  assetsJsIndexHtmlBytes: 390,
  styleCssBytes: 50318,
  assetsCssIndexHtmlBytes: 390,
  rootHtmlHasKeywordsMeta: true,
  assetsHtmlHaveKeywordsMeta: false,
  usesRelativeBasePaths: true,
};

export function computePayloadChecksum(payload: string): string {
  return fnv1a32Hex(payload);
}

export function validateSemVerUpgrade(
  candidateVersion: string,
  currentVersion: string = SYSTEM_VERSION_MANIFEST.appVersion
): { allowed: boolean; delta: -1 | 0 | 1; reason?: string } {
  try {
    const parsedCandidate = parseSemVer(candidateVersion);
    const parsedCurrent = parseSemVer(currentVersion);
    const delta = compareSemVer(parsedCandidate.raw, parsedCurrent.raw);
    if (delta < 0) {
      return {
        allowed: false,
        delta,
        reason: `DOWNGRADE_REJECTED:${parsedCandidate.raw}<${parsedCurrent.raw}`,
      };
    }
    return { allowed: true, delta };
  } catch (err) {
    return {
      allowed: false,
      delta: -1,
      reason: err instanceof Error ? err.message : 'INVALID_VERSION',
    };
  }
}

export function validateBundleManifest(
  metrics: BundleAssetMetrics = DEFAULT_VERIFIED_BUNDLE_METRICS
): BundleValidationReport {
  const issues: string[] = [];

  if (metrics.indexHtmlBytes < REQUIRED_BUNDLE_THRESHOLDS.indexHtmlMinBytes) {
    issues.push(`index.html below ${REQUIRED_BUNDLE_THRESHOLDS.indexHtmlMinBytes} bytes`);
  }
  if (metrics.assetsIndexHtmlBytes < REQUIRED_BUNDLE_THRESHOLDS.directoryGuardMinBytes) {
    issues.push(`Assets/index.html below ${REQUIRED_BUNDLE_THRESHOLDS.directoryGuardMinBytes} bytes`);
  }
  if (metrics.entryJsBytes < REQUIRED_BUNDLE_THRESHOLDS.entryJsMinBytes) {
    issues.push(`Assets/JS/index.js below ${REQUIRED_BUNDLE_THRESHOLDS.entryJsMinBytes} bytes`);
  }
  if (metrics.vendorJsBytes < REQUIRED_BUNDLE_THRESHOLDS.vendorJsMinBytes) {
    issues.push(`Assets/JS/vendor.js below ${REQUIRED_BUNDLE_THRESHOLDS.vendorJsMinBytes} bytes`);
  }
  if (metrics.assetsJsIndexHtmlBytes < REQUIRED_BUNDLE_THRESHOLDS.directoryGuardMinBytes) {
    issues.push(`Assets/JS/index.html below ${REQUIRED_BUNDLE_THRESHOLDS.directoryGuardMinBytes} bytes`);
  }
  if (metrics.styleCssBytes < REQUIRED_BUNDLE_THRESHOLDS.styleCssMinBytes) {
    issues.push(`Assets/CSS/style.css below ${REQUIRED_BUNDLE_THRESHOLDS.styleCssMinBytes} bytes`);
  }
  if (metrics.assetsCssIndexHtmlBytes < REQUIRED_BUNDLE_THRESHOLDS.directoryGuardMinBytes) {
    issues.push(`Assets/CSS/index.html below ${REQUIRED_BUNDLE_THRESHOLDS.directoryGuardMinBytes} bytes`);
  }
  if (!metrics.rootHtmlHasKeywordsMeta) {
    issues.push('Root index.html missing required Goat, Ride, Adventure keywords meta tag');
  }
  if (metrics.assetsHtmlHaveKeywordsMeta) {
    issues.push('Directory guard Assets/**/index.html must not contain keywords meta tag');
  }
  if (!metrics.usesRelativeBasePaths) {
    issues.push('Production bundle must use relative ./ asset paths');
  }

  const manifestChecksum = computePayloadChecksum(
    [
      metrics.indexHtmlBytes,
      metrics.assetsIndexHtmlBytes,
      metrics.entryJsBytes,
      metrics.vendorJsBytes,
      metrics.assetsJsIndexHtmlBytes,
      metrics.styleCssBytes,
      metrics.assetsCssIndexHtmlBytes,
      metrics.rootHtmlHasKeywordsMeta ? 1 : 0,
      metrics.assetsHtmlHaveKeywordsMeta ? 1 : 0,
      metrics.usesRelativeBasePaths ? 1 : 0,
    ].join(':')
  );

  return {
    valid: issues.length === 0,
    issues,
    manifestChecksum,
  };
}

export const MAINTENANCE_UPDATER_VALIDATOR_DATA = {
  REQUIRED_BUNDLE_THRESHOLDS,
  DEFAULT_VERIFIED_BUNDLE_METRICS,
  computePayloadChecksum,
  validateSemVerUpgrade,
  validateBundleManifest,
};
