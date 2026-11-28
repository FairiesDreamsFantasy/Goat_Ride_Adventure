/**
 * System/Building_Blocks/Plants/Grass/General/index.tsx
 * Turf Density & Blade Curvature Parameters
 */

export function getGrassPatchSpec() {
  return {
    bladeDensity: 120,
    averageHeightCm: 15,
    tintColor: '#4caf50'
  };
}

export const GRASS_GENERAL_DATA = {
  getGrassPatchSpec
};
