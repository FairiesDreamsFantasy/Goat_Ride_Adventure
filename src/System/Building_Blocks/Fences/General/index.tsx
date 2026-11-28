/**
 * System/Building_Blocks/Fences/General/index.tsx
 * Picket & Barbed Wire Fence Specifications
 */

export function getFenceBuildingBlockSpec() {
  return {
    heightMeters: 1.4,
    postSpacingMeters: 2.5,
    material: 'treated_wood'
  };
}

export const FENCES_GENERAL_DATA = {
  getFenceBuildingBlockSpec
};
