/**
 * System/Building_Blocks/Plants/General/index.tsx
 * Botanical Asset Specifications & Ecological Rendering Parameters
 */

export interface PlantBuildingBlockSpec {
  species: string;
  chlorophyllHue: string;
  collisionRadius: number;
}

export function resolvePlantBlockSpec(type: string): PlantBuildingBlockSpec {
  return {
    species: type,
    chlorophyllHue: '#2e7d32',
    collisionRadius: 35
  };
}

export const PLANTS_GENERAL_DATA = {
  resolvePlantBlockSpec
};
