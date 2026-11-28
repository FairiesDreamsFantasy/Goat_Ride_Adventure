/**
 * System/Building_Blocks/Rocks/General/index.tsx
 * Natural Boulder & Rock Obstacle Parameters
 */

export function getRockBuildingBlockSpec() {
  return {
    averageDiameter: 85,
    hardness: 8,
    color: '#455a64'
  };
}

export const ROCKS_GENERAL_DATA = {
  getRockBuildingBlockSpec
};
