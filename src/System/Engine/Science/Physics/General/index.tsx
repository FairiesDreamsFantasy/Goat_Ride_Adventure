/**
 * Science - Physics General Sub-Engine
 * High-performance bounding box/cylinder collision calculators, speed gates, and jump dynamics.
 */

export interface BoundingBox {
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  depth: number;
}

export class PhysicsCalculator {
  public static GRAVITY = -9.81; // m/s^2 Standard

  /**
   * Calculates vertical position during a jump arc using kinematics
   */
  public static getJumpHeight(initialVelocityY: number, timeElapsed: number): number {
    return (initialVelocityY * timeElapsed) + (0.5 * this.GRAVITY * timeElapsed * timeElapsed);
  }

  /**
   * Performs an Axis-Aligned Bounding Box (AABB) intersection check
   */
  public static checkCollision(box1: BoundingBox, box2: BoundingBox): boolean {
    return (
      Math.abs(box1.x - box2.x) * 2 < (box1.width + box2.width) &&
      Math.abs(box1.y - box2.y) * 2 < (box1.height + box2.height) &&
      Math.abs(box1.z - box2.z) * 2 < (box1.depth + box2.depth)
    );
  }
}

export const PHYSICAL_CONSTANTS = {
  GRAVITY_MPS2: 9.80665,
  FEET_TO_METERS: 0.3048,
  INCHES_TO_METERS: 0.0254,
  TISSUE_DENSITY_KG_M3: 985,
  GAME_SPEED_UNIT_TO_MPS: 4.4704, // 1.0 game unit = 10 MPH = 4.4704 m/s
  WORLD_GRAVITY_UNITS_PER_SEC2: 54.0, // Equivalent to 0.015 per 60Hz frame (0.015 * 60 * 60)
} as const;

export type GaitRegime = 'rest' | 'walk' | 'trot' | 'canter' | 'gallop';

export interface GoatBiometricSpecInput {
  height: string;
  length: string;
  chest: string;
  width: string;
  size?: string;
}

export interface RiderBiometricSpecInput {
  height?: string;
  isDwarf?: boolean;
}

export interface GoatBiometricModel {
  heightMeters: number;
  lengthMeters: number;
  chestMeters: number;
  widthMeters: number;
  legLengthMeters: number;
  bodyMassKg: number;
  pendulumNaturalHz: number;
  statureToLengthRatio: number;
}

export interface RiderBiometricModel {
  heightMeters: number;
  massKg: number;
  dragAreaM2: number;
  centerOfGravityHeightM: number;
}

export interface BiometricGaitKinematics {
  gaitState: GaitRegime;
  froudeNumber: number;
  dimensionlessSpeed: number;
  velocityMps: number;
  totalMassKg: number;
  riderLoadRatio: number;
  strideFrequencyHz: number;
  clopIntervalMs: number;
  dualPhaseFraction: number;
  dualThumpOffsetMs: number;
  hoofFundamentalHz: number;
  hoofSecondaryHz: number;
  hoofImpactScale: number;
  headBobAmplitudeMultiplier: number;
  legSwingRadians: number;
}

export interface BiometricPlayerKinematics {
  biometrics: GoatBiometricModel;
  riderBiometrics: RiderBiometricModel;
  totalMassKg: number;
  riderMassPenalty: number;
  accelMultiplier: number;
  maxSpeedUnits: number;
  jumpVelocityUnitsPerSec: number;
  gravityUnitsPerSec2: number;
}

function clampFinite(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function parseImperialLengthMeters(rawSpec: string | undefined, fallbackMeters: number = 1.65): number {
  if (!rawSpec) return fallbackMeters;
  const primaryOnly = rawSpec.replace(/\([^)]*\)/g, ' ');
  const normalized = primaryOnly.trim().toLowerCase();
  if (!normalized || normalized.includes('variable') || normalized === 'n/a') {
    return fallbackMeters;
  }

  let totalInches = 0;
  const feetMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:feet|foot|ft|')(?=$|\s|\d|"|\b)/);
  const inchMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:inches|inch|in|")(?=$|\s|\b)/);

  if (feetMatch) {
    totalInches += Number(feetMatch[1]) * 12;
  }
  if (inchMatch) {
    totalInches += Number(inchMatch[1]);
  }
  if (!feetMatch && !inchMatch) {
    const bareNumber = normalized.match(/(\d+(?:\.\d+)?)/);
    if (bareNumber) {
      totalInches = normalized.includes('cm')
        ? Number(bareNumber[1]) / 2.54
        : normalized.includes('m') && !normalized.includes('mm')
          ? Number(bareNumber[1]) / PHYSICAL_CONSTANTS.INCHES_TO_METERS
          : Number(bareNumber[1]);
    }
  }

  const meters = totalInches * PHYSICAL_CONSTANTS.INCHES_TO_METERS;
  return Number.isFinite(meters) && meters > 0.05 ? Number(meters.toFixed(4)) : fallbackMeters;
}

export function computeGoatBiometricModel(dim: GoatBiometricSpecInput): GoatBiometricModel {
  const heightMeters = parseImperialLengthMeters(dim.height, 1.6764);
  const lengthMeters = parseImperialLengthMeters(dim.length, 2.5908);
  const chestMeters = parseImperialLengthMeters(dim.chest, 1.6256);
  const widthMeters = parseImperialLengthMeters(dim.width, 0.9906);

  // Alexander & Jayes effective limb pendulum length (~62% of shoulder/withers height)
  const legLengthMeters = Math.max(0.35, heightMeters * 0.62);

  // Ellipsoid thoracic volume allometry -> anatomical body mass (kg)
  const thoracicRadiusM = chestMeters / (2 * Math.PI);
  const trunkLengthM = lengthMeters * 0.62;
  const widthEccentricity = clampFinite(widthMeters / Math.max(0.15, 2 * thoracicRadiusM), 0.72, 1.38);
  const bodyVolumeM3 = Math.PI * thoracicRadiusM * thoracicRadiusM * trunkLengthM * (0.72 + 0.18 * widthEccentricity);
  const bodyMassKg = Math.max(25, bodyVolumeM3 * PHYSICAL_CONSTANTS.TISSUE_DENSITY_KG_M3);

  // Simple physical pendulum stride frequency baseline (Hz)
  const pendulumNaturalHz = (1 / (2 * Math.PI)) * Math.sqrt(PHYSICAL_CONSTANTS.GRAVITY_MPS2 / legLengthMeters);
  const statureToLengthRatio = lengthMeters > 0 ? heightMeters / lengthMeters : 0.65;

  return {
    heightMeters: Number(heightMeters.toFixed(4)),
    lengthMeters: Number(lengthMeters.toFixed(4)),
    chestMeters: Number(chestMeters.toFixed(4)),
    widthMeters: Number(widthMeters.toFixed(4)),
    legLengthMeters: Number(legLengthMeters.toFixed(4)),
    bodyMassKg: Number(bodyMassKg.toFixed(2)),
    pendulumNaturalHz: Number(pendulumNaturalHz.toFixed(4)),
    statureToLengthRatio: Number(statureToLengthRatio.toFixed(4)),
  };
}

export function computeRiderBiometricModel(rider?: RiderBiometricSpecInput | null): RiderBiometricModel {
  const heightMeters = parseImperialLengthMeters(rider?.height, 1.70);
  // Allometric body mass using healthy BMI ~21.8 kg/m^2, adjusted for achondroplasia trunk-to-height proportions
  const trunkScale = rider?.isDwarf ? 1.65 : 1.0;
  const massKg = clampFinite(21.8 * heightMeters * heightMeters * trunkScale, 18.0, 120.0);
  const dragAreaM2 = Number((0.34 * Math.pow(massKg / 65.0, 0.67)).toFixed(4));
  const centerOfGravityHeightM = Number((heightMeters * (rider?.isDwarf ? 0.36 : 0.38)).toFixed(4));

  return {
    heightMeters: Number(heightMeters.toFixed(4)),
    massKg: Number(massKg.toFixed(2)),
    dragAreaM2,
    centerOfGravityHeightM,
  };
}

export function classifyGaitRegime(froudeNumber: number, speedUnits: number): GaitRegime {
  if (speedUnits <= 0.02) return 'rest';
  if (froudeNumber < 0.45) return 'walk';
  if (froudeNumber < 1.8) return 'trot';
  if (froudeNumber < 4.5) return 'canter';
  return 'gallop';
}

export function computeBiometricGaitKinematics(
  dim: GoatBiometricSpecInput,
  speedUnits: number,
  rider?: RiderBiometricSpecInput | null
): BiometricGaitKinematics {
  const bio = computeGoatBiometricModel(dim);
  const riderBio = computeRiderBiometricModel(rider);
  const totalMassKg = bio.bodyMassKg + riderBio.massKg;
  const riderLoadRatio = riderBio.massKg / totalMassKg;
  const massLoadAttenuation = Math.pow(bio.bodyMassKg / totalMassKg, 0.25);

  const safeSpeed = Math.max(0, Number.isFinite(speedUnits) ? speedUnits : 0);
  const velocityMps = safeSpeed * PHYSICAL_CONSTANTS.GAME_SPEED_UNIT_TO_MPS;
  const froudeNumber = (velocityMps * velocityMps) / (PHYSICAL_CONSTANTS.GRAVITY_MPS2 * bio.legLengthMeters);
  const dimensionlessSpeed = Math.sqrt(Math.max(0, froudeNumber));
  const gaitState = classifyGaitRegime(froudeNumber, safeSpeed);

  // C^1 smooth quadruped stride frequency derived from pendular natural frequency + dimensionless speed u
  const strideFrequencyHz =
    gaitState === 'rest'
      ? 0
      : bio.pendulumNaturalHz * (1.75 + 5.6 * (1 - Math.exp(-0.58 * dimensionlessSpeed))) * massLoadAttenuation;

  const clopIntervalMs = strideFrequencyHz > 0 ? 1000 / strideFrequencyHz : 0;

  // Dual hoof timing smoothly tightens from 4-beat walk (0.48) -> trot (0.35) -> canter (0.26) -> gallop (0.17)
  const dualPhaseFraction = 0.17 + 0.31 * Math.exp(-0.48 * dimensionlessSpeed);
  const dualThumpOffsetMs = clopIntervalMs > 0 ? clampFinite(clopIntervalMs * dualPhaseFraction, 42, 420) : 0;

  // Hoof-ground impact acoustic fundamental scales inversely with M^0.28 and subtly rises with speed energy
  const speedResonanceFactor = 0.92 + 0.18 * (1 - Math.exp(-0.4 * dimensionlessSpeed));
  const hoofFundamentalHz = clampFinite(
    105 * Math.pow(280 / totalMassKg, 0.28) * speedResonanceFactor,
    26,
    165
  );
  const hoofSecondaryHz = hoofFundamentalHz * (1.09 + 0.04 * (bio.legLengthMeters / (bio.legLengthMeters + 1.0)));
  const hoofImpactScale = clampFinite(0.45 + 0.55 * (1 - Math.exp(-0.55 * dimensionlessSpeed)), 0.4, 1.15);

  // Head bob and leg swing amplitudes normalized by physical stature & gait energy
  const headBobAmplitudeMultiplier = clampFinite(
    (0.65 + 0.75 * (1 - Math.exp(-0.6 * dimensionlessSpeed))) * (1.1 - 0.15 * Math.min(1, bio.legLengthMeters / 3.5)),
    0.4,
    1.5
  );
  const legSwingRadians = clampFinite(0.18 + 0.38 * (1 - Math.exp(-0.65 * dimensionlessSpeed)), 0.12, 0.58);

  return {
    gaitState,
    froudeNumber: Number(froudeNumber.toFixed(4)),
    dimensionlessSpeed: Number(dimensionlessSpeed.toFixed(4)),
    velocityMps: Number(velocityMps.toFixed(3)),
    totalMassKg: Number(totalMassKg.toFixed(2)),
    riderLoadRatio: Number(riderLoadRatio.toFixed(4)),
    strideFrequencyHz: Number(strideFrequencyHz.toFixed(4)),
    clopIntervalMs: Number(clopIntervalMs.toFixed(2)),
    dualPhaseFraction: Number(dualPhaseFraction.toFixed(4)),
    dualThumpOffsetMs: Number(dualThumpOffsetMs.toFixed(2)),
    hoofFundamentalHz: Number(hoofFundamentalHz.toFixed(2)),
    hoofSecondaryHz: Number(hoofSecondaryHz.toFixed(2)),
    hoofImpactScale: Number(hoofImpactScale.toFixed(3)),
    headBobAmplitudeMultiplier: Number(headBobAmplitudeMultiplier.toFixed(3)),
    legSwingRadians: Number(legSwingRadians.toFixed(3)),
  };
}

export function computeBiometricGaitFrequencies(dim: GoatBiometricSpecInput): {
  walk: number;
  trot: number;
  canter: number;
  gallop: number;
  viriable: number;
  interval: number;
} {
  const bio = computeGoatBiometricModel(dim);
  const evalAtFr = (fr: number) => {
    const u = Math.sqrt(fr);
    return Number((bio.pendulumNaturalHz * (1.75 + 5.6 * (1 - Math.exp(-0.58 * u)))).toFixed(3));
  };
  const walk = evalAtFr(0.25);
  const trot = evalAtFr(1.0);
  const canter = evalAtFr(2.8);
  const gallop = evalAtFr(6.0);
  const viriable = evalAtFr(1.8);
  // Nominal cruise-trot period baseline in ms (live engine dynamically modulates by speed)
  const interval = Math.round(1000 / Math.max(0.4, trot));
  return { walk, trot, canter, gallop, viriable, interval };
}

export function computeBiometricPlayerKinematics(
  dim: GoatBiometricSpecInput,
  rider?: RiderBiometricSpecInput | null
): BiometricPlayerKinematics {
  const biometrics = computeGoatBiometricModel(dim);
  const riderBiometrics = computeRiderBiometricModel(rider);
  const totalMassKg = biometrics.bodyMassKg + riderBiometrics.massKg;
  const riderMassPenalty = Math.pow(biometrics.bodyMassKg / totalMassKg, 0.35);

  // Sprint top speed balances agile short-limbed fast-twitch agility against colossal stride reach:
  // - Standard nimble breeds (~0.98-1.05m leg): ~5.6-6.1 units (56-61 MPH)
  // - Heavy large breeds (~1.08-1.23m leg): ~4.0-4.7 units (40-47 MPH)
  // - Giant breeds (~1.6m leg, Goliath): ~2.95 units (30 MPH)
  // - Titanic colossi (~3.5-4.0m leg, Hyperion/Aether): ~3.6-3.95 units (36-40 MPH)
  const isColossus = biometrics.heightMeters >= 4.0; // >13 ft colossi regain stride-length speed
  const legNorm = biometrics.legLengthMeters / 1.05;
  const slenderness = clampFinite(biometrics.heightMeters / Math.max(0.4, biometrics.chestMeters), 0.75, 1.35);
  const baseMaxSpeedUnits = isColossus
    ? clampFinite(2.4 + 0.38 * biometrics.legLengthMeters * (0.9 + 0.1 * slenderness), 2.8, 4.3)
    : clampFinite(5.75 * Math.pow(legNorm, -1.22) * (0.88 + 0.14 * slenderness), 2.75, 6.25);

  const maxSpeedUnits = Number((baseMaxSpeedUnits * (0.94 + 0.06 * riderMassPenalty)).toFixed(2));
  const accelMultiplier = Number((clampFinite(1.18 * Math.pow(legNorm, -0.75), 0.55, 1.35) * riderMassPenalty).toFixed(3));

  // Calibrated jump launch velocity (units/s) scaled from leg extension, slenderness & payload mass
  const baseJumpPerFrame = clampFinite(
    0.43 + 0.25 * (1 - Math.exp(-Math.max(0, biometrics.legLengthMeters - 0.95) * 1.4)) * (0.85 + 0.2 * slenderness),
    0.41,
    0.76
  );
  const jumpVelocityUnitsPerSec = Number((baseJumpPerFrame * 60.0 * riderMassPenalty).toFixed(3));

  return {
    biometrics,
    riderBiometrics,
    totalMassKg: Number(totalMassKg.toFixed(2)),
    riderMassPenalty: Number(riderMassPenalty.toFixed(4)),
    accelMultiplier,
    maxSpeedUnits,
    jumpVelocityUnitsPerSec,
    gravityUnitsPerSec2: PHYSICAL_CONSTANTS.WORLD_GRAVITY_UNITS_PER_SEC2,
  };
}

