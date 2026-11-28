/**
 * System/Building_Blocks/Bricks/General/index.tsx
 * Masonry Brick Geometry & Mortar Joint Parameters
 */

export function getBrickBuildingBlockSpec() {
  return {
    brickWidthCm: 20,
    brickHeightCm: 7,
    mortarThicknessMm: 10,
    color: '#b71c1c'
  };
}

export const BRICKS_GENERAL_DATA = {
  getBrickBuildingBlockSpec
};
