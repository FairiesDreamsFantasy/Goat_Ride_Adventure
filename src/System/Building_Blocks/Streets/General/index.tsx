/**
 * System/Building_Blocks/Streets/General/index.tsx
 * Asphalt Lane & Road Marking Specifications
 */

export function getStreetBuildingBlockSpec() {
  return {
    laneWidthMeters: 3.5,
    asphaltFriction: 0.88,
    markingColor: '#ffeb3b'
  };
}

export const STREETS_GENERAL_DATA = {
  getStreetBuildingBlockSpec
};
