/**
 * System/Building_Blocks/Stones/General/index.tsx
 * Carved Stone Block Specs
 */

export function getStoneBuildingBlockSpec() {
  return {
    densityKgM3: 2600,
    roughness: 0.7,
    color: '#78909c'
  };
}

export const STONES_GENERAL_DATA = {
  getStoneBuildingBlockSpec
};
