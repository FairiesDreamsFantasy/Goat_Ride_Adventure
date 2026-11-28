/**
 * System/Building_Blocks/Caves/General/index.tsx
 * Stalactite & Cavern Acoustics Specifications
 */

export function getCaveBuildingBlockSpec() {
  return {
    stalactiteDensity: 40,
    echoDecaySeconds: 3.2,
    wallColor: '#37474f'
  };
}

export const CAVES_GENERAL_DATA = {
  getCaveBuildingBlockSpec
};
