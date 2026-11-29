export * from '../Goats';
export * from '../Riders';

import {
  verifyGoatRegistryIntegrity,
  type GoatRegistryVerificationReport,
} from '../Goats';
import {
  verifyRiderRegistryIntegrity,
  type RiderRegistryVerificationReport,
} from '../Riders';

export interface CharacterRegistryVerificationSummary {
  allValid: boolean;
  goats: GoatRegistryVerificationReport;
  riders: RiderRegistryVerificationReport;
}

export function verifyCharacterRegistries(): CharacterRegistryVerificationSummary {
  const goats = verifyGoatRegistryIntegrity();
  const riders = verifyRiderRegistryIntegrity();
  return {
    allValid: goats.valid && riders.valid,
    goats,
    riders,
  };
}
