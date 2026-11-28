/**
 * System/AI/In-Game/Category/Places/General/index.tsx
 * Geographical Telemetry & Biome Environmental Mapping
 */

export interface PlaceTelemetry {
  biomeName: string;
  acousticReverbSeconds: number;
  terrainCharacteristics: string;
}

export function resolvePlaceTelemetry(environment: string): PlaceTelemetry {
  const profiles: Record<string, PlaceTelemetry> = {
    farm: { biomeName: 'Rolling Agricultural Farmland', acousticReverbSeconds: 0.8, terrainCharacteristics: 'Grassy loam and gravel pathways' },
    jungle: { biomeName: 'Tropical Rainforest Canopy', acousticReverbSeconds: 2.2, terrainCharacteristics: 'Dense foliage and moist humus' },
    desert: { biomeName: 'Arid Dune Expanse', acousticReverbSeconds: 0.4, terrainCharacteristics: 'Fine silica sand and sandstone' },
    city: { biomeName: 'Cybernetic Metropolitan Plaza', acousticReverbSeconds: 1.6, terrainCharacteristics: 'Reinforced concrete and asphalt' },
    mountain: { biomeName: 'Alpine Ridgeline', acousticReverbSeconds: 2.8, terrainCharacteristics: 'Granite bedrock and packed snow' },
    cave: { biomeName: 'Subterranean Crystal Cavern', acousticReverbSeconds: 3.5, terrainCharacteristics: 'Damp limestone and crystalline formations' }
  };

  return (
    profiles[environment] || {
      biomeName: environment.toUpperCase().replace(/_/g, ' '),
      acousticReverbSeconds: 1.2,
      terrainCharacteristics: 'Balanced natural substrate'
    }
  );
}

export const PLACES_GENERAL_DATA = {
  resolvePlaceTelemetry
};
