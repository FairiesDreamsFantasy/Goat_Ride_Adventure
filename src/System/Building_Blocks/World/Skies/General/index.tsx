/**
 * System/Building_Blocks/World/Skies/General/index.tsx
 * Atmospheric Skybox & Lighting Specifications
 */

export function getSkyboxAtmosphereSpec(environment: string) {
  return {
    atmosphereType: environment,
    zenithColor: '#1a237e',
    horizonColor: '#90caf9'
  };
}

export const SKIES_GENERAL_DATA = {
  getSkyboxAtmosphereSpec
};
