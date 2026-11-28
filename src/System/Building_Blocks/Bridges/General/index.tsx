/**
 * System/Building_Blocks/Bridges/General/index.tsx
 * Suspension & Arch Bridge Span Specifications
 */

export function getBridgeBuildingBlockSpec() {
  return {
    spanLengthMeters: 120,
    loadCapacityTons: 45,
    railingHeightCm: 110
  };
}

export const BRIDGES_GENERAL_DATA = {
  getBridgeBuildingBlockSpec
};
