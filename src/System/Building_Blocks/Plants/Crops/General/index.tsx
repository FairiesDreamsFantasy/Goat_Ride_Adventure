/**
 * System/Building_Blocks/Plants/Crops/General/index.tsx
 * Agricultural Crop Row Parameters
 */

export function getCropRowSpec() {
  return {
    rowSpacingMeters: 1.2,
    yieldMultiplier: 1.5,
    ripenessColor: '#fbc02d'
  };
}

export const CROPS_GENERAL_DATA = {
  getCropRowSpec
};
