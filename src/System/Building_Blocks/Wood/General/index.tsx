/**
 * System/Building_Blocks/Wood/General/index.tsx
 * Timber & Grain Architecture Specifications
 */

export function getWoodBuildingBlockSpec() {
  return {
    tensileStrengthMpa: 45,
    moistureContentPct: 12,
    color: '#8d6e63'
  };
}

export const WOOD_GENERAL_DATA = {
  getWoodBuildingBlockSpec
};
