/**
 * System/Building_Blocks/Sidewalks/General/index.tsx
 * Concrete Pavement & Curb Specifications
 */

export function getSidewalkBuildingBlockSpec() {
  return {
    curbHeightCm: 15,
    slabWidthMeters: 2.0,
    color: '#cfd8dc'
  };
}

export const SIDEWALKS_GENERAL_DATA = {
  getSidewalkBuildingBlockSpec
};
