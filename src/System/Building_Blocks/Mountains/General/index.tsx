/**
 * System/Building_Blocks/Mountains/General/index.tsx
 * Mountain Range Peak & Elevation Specifications
 */

export function getMountainBuildingBlockSpec() {
  return {
    peakHeightMeters: 4500,
    slopeAngleDegrees: 55,
    snowCapElevation: 3200
  };
}

export const MOUNTAINS_GENERAL_DATA = {
  getMountainBuildingBlockSpec
};
