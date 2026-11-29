/**
 * System/Maintenance/Engine/General/index.tsx
 * System Maintenance Cycle Engine, Diagnostic Sweeps, & Health Telemetry
 */

import { SYSTEM_VERSION_MANIFEST } from '../../Version';
import { runUpdaterPreflight, type UpdaterPreflightReport } from '../../Updater';

export type SubsystemHealthStatus = 'healthy' | 'degraded' | 'fault';

export interface SubsystemHealthCheck {
  subsystem: string;
  status: SubsystemHealthStatus;
  latencyMs: number;
  details: string;
}

export interface MaintenanceSweepReport {
  sweepId: number;
  executedAtIso: string;
  appVersion: string;
  overallStatus: SubsystemHealthStatus;
  checks: SubsystemHealthCheck[];
  updaterPreflight: UpdaterPreflightReport;
  issues: string[];
}

export class SystemMaintenanceEngine {
  private sweepCount: number = 0;
  private lastSweep: MaintenanceSweepReport | null = null;
  private readonly sweepIntervalMs: number;

  constructor(sweepIntervalMs: number = 60000) {
    this.sweepIntervalMs = Math.max(1000, sweepIntervalMs);
  }

  public getSweepIntervalMs(): number {
    return this.sweepIntervalMs;
  }

  public getSweepCount(): number {
    return this.sweepCount;
  }

  public getLastSweep(): MaintenanceSweepReport | null {
    return this.lastSweep;
  }

  public executeDiagnosticSweep(
    targetVersion: string = SYSTEM_VERSION_MANIFEST.appVersion
  ): MaintenanceSweepReport {
    const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.sweepCount += 1;

    const updaterPreflight = runUpdaterPreflight(targetVersion);
    const elapsedMs = Number(
      Math.max(0.01, (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startMs).toFixed(2)
    );

    const checks: SubsystemHealthCheck[] = [
      {
        subsystem: 'Maintenance/Version',
        status: SYSTEM_VERSION_MANIFEST.appVersion === '1.0.6' ? 'healthy' : 'degraded',
        latencyMs: elapsedMs,
        details: `Version ${SYSTEM_VERSION_MANIFEST.appVersion} (${SYSTEM_VERSION_MANIFEST.schemaBounds.maxLevels} levels)`,
      },
      {
        subsystem: 'Maintenance/Updater/Ping',
        status: updaterPreflight.ping.reachable ? 'healthy' : 'fault',
        latencyMs: updaterPreflight.ping.avgRttMs,
        details: `avg=${updaterPreflight.ping.avgRttMs}ms jitter=${updaterPreflight.ping.jitterMs}ms`,
      },
      {
        subsystem: 'Maintenance/Updater/Handshake',
        status: updaterPreflight.handshakeVerified ? 'healthy' : 'fault',
        latencyMs: elapsedMs,
        details: `digest=${updaterPreflight.handshake.digestHex}`,
      },
      {
        subsystem: 'Maintenance/Updater/Validator',
        status: updaterPreflight.bundleReport.valid ? 'healthy' : 'fault',
        latencyMs: elapsedMs,
        details: `checksum=${updaterPreflight.bundleReport.manifestChecksum}`,
      },
    ];

    const hasFault = checks.some((c) => c.status === 'fault') || updaterPreflight.issues.length > 0;
    const hasDegraded = checks.some((c) => c.status === 'degraded');
    const overallStatus: SubsystemHealthStatus = hasFault
      ? 'fault'
      : hasDegraded
        ? 'degraded'
        : 'healthy';

    const report: MaintenanceSweepReport = {
      sweepId: this.sweepCount,
      executedAtIso: new Date().toISOString(),
      appVersion: SYSTEM_VERSION_MANIFEST.appVersion,
      overallStatus,
      checks,
      updaterPreflight,
      issues: [...updaterPreflight.issues],
    };

    this.lastSweep = report;
    return report;
  }
}

export const defaultMaintenanceEngine = new SystemMaintenanceEngine();

export const MAINTENANCE_ENGINE_DATA = {
  SystemMaintenanceEngine,
  defaultMaintenanceEngine,
};
