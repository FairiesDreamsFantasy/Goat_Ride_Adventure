/**
 * System/Building_Blocks/Tunnels/General/index.tsx
 * Subterranean Tunnel Bore & Clearance Specifications
 */

export function getTunnelBuildingBlockSpec() {
  return {
    boreDiameterMeters: 12,
    lightingIntervalMeters: 25,
    acousticDamping: 0.85
  };
}

export const TUNNELS_GENERAL_DATA = {
  getTunnelBuildingBlockSpec
};
