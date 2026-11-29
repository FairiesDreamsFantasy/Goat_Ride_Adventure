/**
 * System/Maintenance/General/index.tsx
 * Unified System Maintenance Subsystem Entry & Boot Verification
 */

export * from '../Updater';
export * from '../Engine';
export * from '../Version';

import {
  defaultMaintenanceEngine,
  type MaintenanceSweepReport,
} from '../Engine';
import { SYSTEM_VERSION_MANIFEST } from '../Version';

export interface MaintenanceVerificationReport {
  valid: boolean;
  appVersion: string;
  sweep: MaintenanceSweepReport;
  issues: string[];
}

export function verifyMaintenanceSubsystem(): MaintenanceVerificationReport {
  const sweep = defaultMaintenanceEngine.executeDiagnosticSweep(SYSTEM_VERSION_MANIFEST.appVersion);
  return {
    valid: sweep.overallStatus === 'healthy' && sweep.issues.length === 0,
    appVersion: SYSTEM_VERSION_MANIFEST.appVersion,
    sweep,
    issues: sweep.issues,
  };
}

export const SYSTEM_MAINTENANCE_DATA = {
  verifyMaintenanceSubsystem,
  defaultMaintenanceEngine,
};
