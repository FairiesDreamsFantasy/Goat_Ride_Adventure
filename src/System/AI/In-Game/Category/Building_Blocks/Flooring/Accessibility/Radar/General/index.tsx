/**
 * System/AI/In-Game/Category/Building_Blocks/Flooring/Accessibility/Radar/General/index.tsx
 * Audio Radar & Surface Flooring Telemetry for Accessibility
 */

export interface RadarTelemetry {
  nearestObstacleDistance: number;
  relativeBearing: string;
  surfaceFriction: number;
}

export function evaluateAudioRadarScan(
  playerZ: number,
  playerX: number,
  obstacles: Array<{ x: number; z: number }>
): RadarTelemetry {
  const ahead = obstacles.filter(o => o.z > playerZ);
  if (ahead.length === 0) {
    return { nearestObstacleDistance: 9999, relativeBearing: 'Clear ahead', surfaceFriction: 1.0 };
  }
  ahead.sort((a, b) => (a.z - playerZ) - (b.z - playerZ));
  const nearest = ahead[0];
  const dz = Math.round(nearest.z - playerZ);
  const dx = nearest.x - playerX;
  const bearing = Math.abs(dx) < 40 ? 'Directly ahead' : dx < 0 ? 'Slightly left' : 'Slightly right';

  return {
    nearestObstacleDistance: dz,
    relativeBearing: bearing,
    surfaceFriction: 0.95
  };
}

export const RADAR_GENERAL_DATA = {
  evaluateAudioRadarScan
};
