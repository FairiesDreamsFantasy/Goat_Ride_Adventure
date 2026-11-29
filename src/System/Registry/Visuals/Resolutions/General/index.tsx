/**
 * System/Registry/Visuals/Resolutions/General/index.tsx
 * Canonical Resolution Grid & Quality Scaling Registry (SD through 8192K)
 */

import {
  SD,
  HD,
  UHD,
  Low,
  Medium,
  High,
  Very_High,
  Ultra_High,
  Very_Low,
  Ultra_Low,
  Res2K,
  Res4K,
  Res8K,
  Res16K,
  Res32K,
  Res64K,
  Res128K,
  Res256K,
  Res512K,
  Res1024K,
  Res2048K,
  Res4096K,
  Res8192K,
} from '../../../../Visuals/Resolution';

export interface PixelResolutionProfile {
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly aspectRatio: number;
}

export interface QualityScaleProfile {
  readonly label: string;
  readonly scale: number;
}

function toPixelProfile(spec: { width: number; height: number; label: string }): PixelResolutionProfile {
  return {
    label: spec.label,
    width: spec.width,
    height: spec.height,
    aspectRatio: Number((spec.width / spec.height).toFixed(4)),
  };
}

export const PIXEL_RESOLUTION_CATALOG: ReadonlyArray<PixelResolutionProfile> = [
  toPixelProfile(SD),
  toPixelProfile(HD),
  toPixelProfile(Res2K),
  toPixelProfile(UHD),
  toPixelProfile(Res4K),
  toPixelProfile(Res8K),
  toPixelProfile(Res16K),
  toPixelProfile(Res32K),
  toPixelProfile(Res64K),
  toPixelProfile(Res128K),
  toPixelProfile(Res256K),
  toPixelProfile(Res512K),
  toPixelProfile(Res1024K),
  toPixelProfile(Res2048K),
  toPixelProfile(Res4096K),
  toPixelProfile(Res8192K),
];

export const QUALITY_SCALE_PROFILES: ReadonlyArray<QualityScaleProfile> = [
  Ultra_Low,
  Very_Low,
  Low,
  Medium,
  High,
  Very_High,
  Ultra_High,
];

export function getResolutionByLabel(label: string): PixelResolutionProfile | null {
  const normalized = label.trim().toLowerCase();
  return (
    PIXEL_RESOLUTION_CATALOG.find((res) => res.label.toLowerCase() === normalized) ?? null
  );
}

export function getQualityScaleByLabel(label: string): QualityScaleProfile | null {
  const normalized = label.trim().toLowerCase();
  return QUALITY_SCALE_PROFILES.find((q) => q.label.toLowerCase() === normalized) ?? null;
}

export const REGISTRY_VISUALS_RESOLUTIONS_DATA = {
  PIXEL_RESOLUTION_CATALOG,
  QUALITY_SCALE_PROFILES,
  getResolutionByLabel,
  getQualityScaleByLabel,
};
