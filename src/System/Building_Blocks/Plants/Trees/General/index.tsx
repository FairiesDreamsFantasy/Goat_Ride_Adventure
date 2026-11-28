/**
 * System/Building_Blocks/Plants/Trees/General/index.tsx
 * Arboricultural Geometry & Canopy Height Parameters
 */

export function getTreeGeometrySpec(heightMeters: number) {
  return {
    trunkDiameter: 1.8,
    canopyHeight: heightMeters,
    barkColor: '#5d4037'
  };
}

export const TREES_GENERAL_DATA = {
  getTreeGeometrySpec
};
