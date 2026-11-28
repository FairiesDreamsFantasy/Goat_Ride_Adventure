/**
 * System/AI/In-Game/Category/World/General/index.tsx
 * World Environment Topography & Global Physics Scaling
 */

export interface WorldEnvironmentSpec {
  environmentId: string;
  gravityMultiplier: number;
  fogDensity: number;
}

export function resolveWorldEnvironmentSpec(envId: string): WorldEnvironmentSpec {
  return {
    environmentId: envId,
    gravityMultiplier: 1.0,
    fogDensity: envId === 'cave' || envId === 'dungeon' ? 0.04 : 0.012
  };
}

export const WORLD_GENERAL_DATA = {
  resolveWorldEnvironmentSpec
};
