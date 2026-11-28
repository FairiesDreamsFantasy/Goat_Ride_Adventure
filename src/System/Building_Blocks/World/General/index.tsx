/**
 * System/Building_Blocks/World/General/index.tsx
 * World Horizon & Terrain Topology Specs
 */

export function getWorldTopologySpec() {
  return {
    horizonDistance: 15000,
    curvatureScale: 0.0002
  };
}

export const BUILDING_BLOCKS_WORLD_GENERAL_DATA = {
  getWorldTopologySpec
};
