/**
 * Procedural Places & Biome Narration Registry
 * System/AI/In-Game/Category/Accessibility/Narrations/Places/index.tsx
 *
 * Replaces hardcoded string literals with procedural telemetry-driven environmental synthesis.
 * Houses the dynamic level welcome message and place info builders for all 25 environments.
 */

import { PLACES_ARRAY } from '../../../../../../../World/_Wildcard_/Levels/General';

export interface BiomeAcousticProfile {
  reverberationDecaySec: number;
  highFrequencyDampening: number;
  absorptionCoefficient: number;
  ambientHumHz: number;
  echoDelayMs: number;
}

export interface BiomeNarrationModel {
  id: string;
  biomeName: string;
  elevationMeters: [number, number];
  acousticProfile: BiomeAcousticProfile;
  surfaceType:
    | 'limestone_rock'
    | 'dense_moss'
    | 'synthetic_alloy'
    | 'volcanic_ash'
    | 'crystalline_ice'
    | 'granite'
    | 'packed_earth'
    | 'arid_sand'
    | 'asphalt_grid'
    | 'permafrost';
  landmarks: string[];
  scientificNote: string;
  generateAtmosphereDescription: (level: number, progressFraction: number) => string;
  generateLandmarkDescription: (waypointDistanceMeters: number, elevation: number) => string;
}

interface BiomeSpecSeed {
  id: string;
  biomeName: string;
  elevationMeters: [number, number];
  surfaceType: BiomeNarrationModel['surfaceType'];
  acousticProfile: BiomeAcousticProfile;
  landmarks: string[];
  scientificNote: string;
}

const BIOME_SEEDS: BiomeSpecSeed[] = [
  {
    id: 'farm',
    biomeName: 'Countryside Farm Pastures',
    elevationMeters: [120, 240],
    surfaceType: 'packed_earth',
    acousticProfile: { reverberationDecaySec: 0.45, highFrequencyDampening: 0.52, absorptionCoefficient: 0.58, ambientHumHz: 96, echoDelayMs: 80 },
    landmarks: ['red timber barns', 'fields of clover', 'rustic wooden picket fences'],
    scientificNote: 'Open turf scatters high-frequency hoof clicks while soft soil absorbs primary thump resonance.'
  },
  {
    id: 'jungle',
    biomeName: 'Primeval Jungle Forest',
    elevationMeters: [300, 750],
    surfaceType: 'dense_moss',
    acousticProfile: { reverberationDecaySec: 0.65, highFrequencyDampening: 0.72, absorptionCoefficient: 0.68, ambientHumHz: 145, echoDelayMs: 95 },
    landmarks: ['thick emerald canopy', 'cascading vines', 'moss-covered fallen logs'],
    scientificNote: 'Humid foliage attenuates upper harmonics rapidly while trapping mid-band cadence echoes.'
  },
  {
    id: 'desert',
    biomeName: 'Sun-Drenched Desert Canyon',
    elevationMeters: [420, 880],
    surfaceType: 'arid_sand',
    acousticProfile: { reverberationDecaySec: 0.75, highFrequencyDampening: 0.62, absorptionCoefficient: 0.78, ambientHumHz: 74, echoDelayMs: 130 },
    landmarks: ['sweeping sand dunes', 'prickly cacti ridges', 'weathered sandstone ledges'],
    scientificNote: 'Loose silica grains lengthen hoof decay while warm air layers curve distant sound waves upward.'
  },
  {
    id: 'city',
    biomeName: 'Midnight Metropolis',
    elevationMeters: [25, 110],
    surfaceType: 'asphalt_grid',
    acousticProfile: { reverberationDecaySec: 1.55, highFrequencyDampening: 0.32, absorptionCoefficient: 0.16, ambientHumHz: 64, echoDelayMs: 140 },
    landmarks: ['asphalt avenues', 'neon towers', 'protective concrete street rails'],
    scientificNote: 'Smooth masonry facades create crisp flutter reflections along parallel corridor geometry.'
  },
  {
    id: 'mountain',
    biomeName: 'Alpine Mountain Pass',
    elevationMeters: [2100, 3800],
    surfaceType: 'granite',
    acousticProfile: { reverberationDecaySec: 1.4, highFrequencyDampening: 0.28, absorptionCoefficient: 0.35, ambientHumHz: 82, echoDelayMs: 180 },
    landmarks: ['sheer granite cliff faces', 'windswept pines', 'high alpine ridge crests'],
    scientificNote: 'Thin high-altitude air reduces damping while distant valley walls return broad acoustic reflections.'
  },
  {
    id: 'cave',
    biomeName: 'Subterranean Caverns',
    elevationMeters: [-150, 80],
    surfaceType: 'limestone_rock',
    acousticProfile: { reverberationDecaySec: 3.4, highFrequencyDampening: 0.18, absorptionCoefficient: 0.08, ambientHumHz: 48, echoDelayMs: 310 },
    landmarks: ['limestone stalactites', 'dark basalt stone ledges', 'echoing underground chambers'],
    scientificNote: 'Dense stone boundaries reflect over ninety percent of acoustic energy for extended decay.'
  },
  {
    id: 'europe',
    biomeName: 'European Cobblestone Valley',
    elevationMeters: [180, 460],
    surfaceType: 'granite',
    acousticProfile: { reverberationDecaySec: 0.9, highFrequencyDampening: 0.4, absorptionCoefficient: 0.42, ambientHumHz: 88, echoDelayMs: 115 },
    landmarks: ['historic stone walls', 'rolling meadows', 'cobblestone country lanes'],
    scientificNote: 'Textured granite cobbles produce bright staccato hoof contacts with mild meadow roll-off.'
  },
  {
    id: 'china',
    biomeName: 'Highland Terraces of China',
    elevationMeters: [950, 1850],
    surfaceType: 'packed_earth',
    acousticProfile: { reverberationDecaySec: 1.25, highFrequencyDampening: 0.36, absorptionCoefficient: 0.34, ambientHumHz: 92, echoDelayMs: 165 },
    landmarks: ['misty bamboo groves', 'terraced valleys', 'carved timber mountain gates'],
    scientificNote: 'Stepped agricultural terraces break up lateral reflections into warm cascading echoes.'
  },
  {
    id: 'vietnam',
    biomeName: 'Emerald Karst Deltas of Vietnam',
    elevationMeters: [80, 620],
    surfaceType: 'dense_moss',
    acousticProfile: { reverberationDecaySec: 1.05, highFrequencyDampening: 0.6, absorptionCoefficient: 0.52, ambientHumHz: 118, echoDelayMs: 135 },
    landmarks: ['towering limestone karsts', 'emerald foliage', 'narrow timber river crossings'],
    scientificNote: 'Moist valley air blends soft vegetative absorption with crisp limestone cliff slap-back.'
  },
  {
    id: 'thailand',
    biomeName: 'Golden Plains & Shrines of Thailand',
    elevationMeters: [110, 480],
    surfaceType: 'packed_earth',
    acousticProfile: { reverberationDecaySec: 0.85, highFrequencyDampening: 0.54, absorptionCoefficient: 0.48, ambientHumHz: 108, echoDelayMs: 110 },
    landmarks: ['sunlit tropical plains', 'carved stone arches', 'dense bamboo borders'],
    scientificNote: 'Warm tropical thermals carry mid-range vocalizations cleanly down open trail lanes.'
  },
  {
    id: 'philippines',
    biomeName: 'Coastal Island Ridges of the Philippines',
    elevationMeters: [40, 520],
    surfaceType: 'volcanic_ash',
    acousticProfile: { reverberationDecaySec: 0.78, highFrequencyDampening: 0.48, absorptionCoefficient: 0.46, ambientHumHz: 104, echoDelayMs: 105 },
    landmarks: ['palm coastal corridors', 'volcanic stone paths', 'breezy ocean overlooks'],
    scientificNote: 'Porous volcanic rock softens sharp transients while coastal breezes modulate ambient noise.'
  },
  {
    id: 'australia',
    biomeName: 'Red Ochre Outback',
    elevationMeters: [220, 560],
    surfaceType: 'arid_sand',
    acousticProfile: { reverberationDecaySec: 0.6, highFrequencyDampening: 0.58, absorptionCoefficient: 0.72, ambientHumHz: 76, echoDelayMs: 90 },
    landmarks: ['red ochre tracks', 'eucalyptus scrub', 'sun-baked sandstone outcrops'],
    scientificNote: 'Wide flat horizons minimize lateral reflections and emphasize direct ground-borne hoof thumps.'
  },
  {
    id: 'new_zealand',
    biomeName: 'Emerald Fjordland Valleys',
    elevationMeters: [340, 1750],
    surfaceType: 'granite',
    acousticProfile: { reverberationDecaySec: 1.35, highFrequencyDampening: 0.3, absorptionCoefficient: 0.36, ambientHumHz: 86, echoDelayMs: 175 },
    landmarks: ['glaciated valley walls', 'clear alpine rivers', 'fern-lined mountain passes'],
    scientificNote: 'Steep U-shaped glacial valleys reflect clean low-frequency cadence along the corridor.'
  },
  {
    id: 'argentina',
    biomeName: 'Patagonian Andean Foothills',
    elevationMeters: [680, 2400],
    surfaceType: 'arid_sand',
    acousticProfile: { reverberationDecaySec: 1.15, highFrequencyDampening: 0.38, absorptionCoefficient: 0.44, ambientHumHz: 79, echoDelayMs: 155 },
    landmarks: ['sweeping steppe trails', 'granite peaks', 'brisk southern crosswinds'],
    scientificNote: 'Fast dry steppe winds shift pitch shimmer across open gravel and sand tracks.'
  },
  {
    id: 'montana',
    biomeName: 'Big Sky Montana Rockies',
    elevationMeters: [1300, 2700],
    surfaceType: 'packed_earth',
    acousticProfile: { reverberationDecaySec: 1.2, highFrequencyDampening: 0.34, absorptionCoefficient: 0.39, ambientHumHz: 84, echoDelayMs: 160 },
    landmarks: ['ponderosa pine timberlands', 'granite bluffs', 'open mountain meadows'],
    scientificNote: 'Timber stands scatter high transients while granite ridges sustain warm mid-frequency echo.'
  },
  {
    id: 'nebula_plains',
    biomeName: 'Nebula Plains',
    elevationMeters: [1200, 1600],
    surfaceType: 'crystalline_ice',
    acousticProfile: { reverberationDecaySec: 1.85, highFrequencyDampening: 0.15, absorptionCoefficient: 0.22, ambientHumHz: 110, echoDelayMs: 190 },
    landmarks: ['cosmic stardust tracks', 'violet horizon flares', 'quantum beacon arches'],
    scientificNote: 'Low-friction crystalline planes preserve high harmonics with shimmering binaural overtones.'
  },
  {
    id: 'crystal_canyon',
    biomeName: 'Prismatic Crystal Canyon',
    elevationMeters: [600, 1300],
    surfaceType: 'limestone_rock',
    acousticProfile: { reverberationDecaySec: 2.9, highFrequencyDampening: 0.12, absorptionCoefficient: 0.1, ambientHumHz: 132, echoDelayMs: 265 },
    landmarks: ['resonant quartz spires', 'prismatic canyon walls', 'mineral bridge spans'],
    scientificNote: 'Faceted mineral spires focus ringing standing waves across narrow canyon lanes.'
  },
  {
    id: 'lava_lake',
    biomeName: 'Obsidian Lava Lake Causeway',
    elevationMeters: [180, 620],
    surfaceType: 'volcanic_ash',
    acousticProfile: { reverberationDecaySec: 1.9, highFrequencyDampening: 0.26, absorptionCoefficient: 0.24, ambientHumHz: 54, echoDelayMs: 210 },
    landmarks: ['volcanic basalt causeways', 'rising thermal updrafts', 'glowing magma basins'],
    scientificNote: 'Thermal density gradients accelerate sound waves aloft while obsidian decking locks sharp rhythm.'
  },
  {
    id: 'steam_station',
    biomeName: 'Steam Station Platforms',
    elevationMeters: [90, 260],
    surfaceType: 'synthetic_alloy',
    acousticProfile: { reverberationDecaySec: 1.7, highFrequencyDampening: 0.35, absorptionCoefficient: 0.18, ambientHumHz: 68, echoDelayMs: 185 },
    landmarks: ['riveted iron bridges', 'pressurized brass manifolds', 'vented steam walkways'],
    scientificNote: 'Hollow metallic catwalks resonate strongly around fundamental hoof strike frequencies.'
  },
  {
    id: 'ghost_grove',
    biomeName: 'Moonlit Ghost Grove',
    elevationMeters: [160, 420],
    surfaceType: 'dense_moss',
    acousticProfile: { reverberationDecaySec: 1.6, highFrequencyDampening: 0.58, absorptionCoefficient: 0.62, ambientHumHz: 94, echoDelayMs: 195 },
    landmarks: ['silver willow canopies', 'cool nocturnal mist', 'quiet moss-bound trails'],
    scientificNote: 'Cool evening mist softens mid-band decay while wet moss quiets ground strike noise.'
  },
  {
    id: 'pixel_peaks',
    biomeName: 'Pixel Peaks Summit',
    elevationMeters: [1900, 3200],
    surfaceType: 'granite',
    acousticProfile: { reverberationDecaySec: 1.3, highFrequencyDampening: 0.22, absorptionCoefficient: 0.28, ambientHumHz: 124, echoDelayMs: 150 },
    landmarks: ['terraced voxel cliffs', 'stepped stone ledges', 'crisp alpine skyways'],
    scientificNote: 'Orthogonal step geometry generates distinct periodic diffraction echoes during rapid gallops.'
  },
  {
    id: 'cyber_city',
    biomeName: 'Cyber City',
    elevationMeters: [40, 350],
    surfaceType: 'synthetic_alloy',
    acousticProfile: { reverberationDecaySec: 2.1, highFrequencyDampening: 0.45, absorptionCoefficient: 0.12, ambientHumHz: 60, echoDelayMs: 220 },
    landmarks: ['elevated transit decking', 'holographic billboards', 'cybernetic lane rails'],
    scientificNote: 'Steel alloy plates reflect bright synthetic frequencies across elevated multi-lane decks.'
  },
  {
    id: 'glitch_glade',
    biomeName: 'Glitch Glade Corridor',
    elevationMeters: [300, 720],
    surfaceType: 'synthetic_alloy',
    acousticProfile: { reverberationDecaySec: 1.95, highFrequencyDampening: 0.19, absorptionCoefficient: 0.2, ambientHumHz: 138, echoDelayMs: 205 },
    landmarks: ['shimmering emerald prisms', 'digital forest arches', 'phase-shifted trails'],
    scientificNote: 'Modulated reflective boundaries produce subtle stereo shimmer cues aligned with obstacle lanes.'
  },
  {
    id: 'ice_glacier',
    biomeName: 'Ice Glacier Monolith',
    elevationMeters: [1500, 2900],
    surfaceType: 'permafrost',
    acousticProfile: { reverberationDecaySec: 2.4, highFrequencyDampening: 0.14, absorptionCoefficient: 0.14, ambientHumHz: 72, echoDelayMs: 245 },
    landmarks: ['slick glacial trails', 'frozen cavernous arches', 'deep permafrost ice walls'],
    scientificNote: 'Animal traffic compresses snow pack and increases thermal conductivity, channeling cold deep into permafrost.'
  },
  {
    id: 'dungeon',
    biomeName: 'Ancient Stone-Forged Dungeon',
    elevationMeters: [-220, -40],
    surfaceType: 'limestone_rock',
    acousticProfile: { reverberationDecaySec: 3.1, highFrequencyDampening: 0.2, absorptionCoefficient: 0.09, ambientHumHz: 44, echoDelayMs: 290 },
    landmarks: ['hard stone flooring', 'vertical ceiling vent shafts', 'narrow chasm bridges above deep pits'],
    scientificNote: 'Alternating high ceilings, overhead vent shafts, and deep pit chasms reshape acoustic pressure waves along the stone route.'
  }
];

function buildBiomeModel(seed: BiomeSpecSeed): BiomeNarrationModel {
  return {
    id: seed.id,
    biomeName: seed.biomeName,
    elevationMeters: seed.elevationMeters,
    acousticProfile: seed.acousticProfile,
    surfaceType: seed.surfaceType,
    landmarks: seed.landmarks,
    scientificNote: seed.scientificNote,
    generateAtmosphereDescription: (level, progress) => {
      const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));
      const landmarksText = seed.landmarks.join(', ');
      return `Sector ${level} in ${seed.biomeName} featuring ${landmarksText}. Course progress ${pct} percent.`;
    },
    generateLandmarkDescription: (dist, elevation) => {
      const feature = seed.landmarks[Math.abs(Math.round(dist)) % seed.landmarks.length];
      return `Passing ${feature} at ${Math.round(dist)} meters, elevation ${Math.round(elevation)} meters.`;
    }
  };
}

export const BIOME_NARRATION_REGISTRY: Record<string, BiomeNarrationModel> = BIOME_SEEDS.reduce(
  (acc, seed) => {
    acc[seed.id] = buildBiomeModel(seed);
    return acc;
  },
  {} as Record<string, BiomeNarrationModel>
);

// Preserve backwards-compatible keys expected by earlier modules
BIOME_NARRATION_REGISTRY.mountain_pass = BIOME_NARRATION_REGISTRY.mountain;
BIOME_NARRATION_REGISTRY.jungle_forest = BIOME_NARRATION_REGISTRY.jungle;
BIOME_NARRATION_REGISTRY.cavern_caves = BIOME_NARRATION_REGISTRY.cave;

/**
 * Resolves biome model cleanly by level number or explicit environment id.
 */
export function resolveBiomeForLevel(level: number, explicitEnv?: string): BiomeNarrationModel {
  if (explicitEnv && BIOME_NARRATION_REGISTRY[explicitEnv]) {
    return BIOME_NARRATION_REGISTRY[explicitEnv];
  }
  const index = Math.abs(Math.floor(level - 1)) % BIOME_SEEDS.length;
  return BIOME_NARRATION_REGISTRY[BIOME_SEEDS[index].id];
}

/**
 * Procedurally generates non-hardcoded level welcome message for Level 1..400+
 * Housed cleanly in System/AI/In-Game/Category/Accessibility/Narrations/Places.
 */
export function generateLevelWelcomeMessage(params: {
  level: number;
  environment: string;
  goatName?: string;
  riderName?: string;
  courseLengthFeet?: number;
}): string {
  const { level, environment, goatName, riderName, courseLengthFeet } = params;
  const biome = resolveBiomeForLevel(level, environment);
  const placeCfg = PLACES_ARRAY[Math.abs(level - 1) % PLACES_ARRAY.length];
  const surfaceLabel = biome.surfaceType.replace(/_/g, ' ');
  const landmarkLine = biome.landmarks.join(', ');
  const pairLine =
    riderName && goatName
      ? `${riderName} riding ${goatName}`
      : goatName
        ? `riding ${goatName}`
        : 'ready to gallop';
  const lengthNote = courseLengthFeet
    ? `Course distance ${courseLengthFeet.toLocaleString()} feet.`
    : '';

  return `Level ${level}, ${biome.biomeName}, inspired by ${placeCfg.name}. ${pairLine} on ${surfaceLabel} terrain beside ${landmarkLine}. ${biome.scientificNote} ${lengthNote}`.trim();
}

/**
 * Procedurally generates rich Place Info announcement (triggered by "a-a" or "u-u").
 */
export function generateEnvironmentNarration(
  level: number,
  progressFraction: number,
  z: number,
  explicitEnv?: string
): string {
  const biome = resolveBiomeForLevel(level, explicitEnv);
  const placeCfg = PLACES_ARRAY[Math.abs(level - 1) % PLACES_ARRAY.length];
  const elevation =
    biome.elevationMeters[0] +
    (biome.elevationMeters[1] - biome.elevationMeters[0]) * Math.abs(Math.sin(z * 0.001));
  return `Place info: ${biome.generateAtmosphereDescription(level, progressFraction)} Inspired by ${placeCfg.name}. Elevation ${Math.round(elevation)} meters. Surface: ${biome.surfaceType.replace(/_/g, ' ')}. Acoustic decay ${biome.acousticProfile.reverberationDecaySec.toFixed(1)} seconds.`;
}

export const PLACES_DATA = {
  BIOME_NARRATION_REGISTRY,
  resolveBiomeForLevel,
  generateEnvironmentNarration,
  generateLevelWelcomeMessage
};

export default PLACES_DATA;
