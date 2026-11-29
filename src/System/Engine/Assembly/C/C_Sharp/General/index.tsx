/**
 * System Engine — Assembly / C / C_Sharp General Module
 * Implements .NET/CLR-inspired generic object pooling, monotonic frame-budget
 * watchdog timers, and strict managed invariant sanitization.
 */

import { sanitizeIeee754Scalar } from '../../General';

export interface ManagedKinematicsInput {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  speed: number;
  targetSpeed: number;
  rotation: number;
  distance: number;
  maxSpeedCap?: number;
}

export interface ManagedKinematicsOutput {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  speed: number;
  targetSpeed: number;
  rotation: number;
  distance: number;
  repairedFields: number;
}

export interface WatchdogStatus {
  elapsedMs: number;
  budgetExceeded: boolean;
  stalledFrames: number;
  recoveryRecommended: boolean;
}

/**
 * Managed Object Pool reducing GC pressure during per-frame telemetry and
 * collision envelope inspection.
 */
export class CSharpObjectPool<T> {
  private readonly stack: T[] = [];
  private readonly factory: () => T;
  private readonly resetFn: (item: T) => void;
  private readonly maxCapacity: number;
  private totalCreated: number = 0;

  constructor(
    factory: () => T,
    resetFn: (item: T) => void,
    prewarmCount: number = 16,
    maxCapacity: number = 256
  ) {
    this.factory = factory;
    this.resetFn = resetFn;
    this.maxCapacity = Math.max(4, maxCapacity);
    const warm = Math.min(Math.max(0, prewarmCount), this.maxCapacity);
    for (let i = 0; i < warm; i++) {
      this.stack.push(this.factory());
      this.totalCreated++;
    }
  }

  public acquire(): T {
    if (this.stack.length > 0) {
      return this.stack.pop() as T;
    }
    this.totalCreated++;
    return this.factory();
  }

  public release(item: T): void {
    this.resetFn(item);
    if (this.stack.length < this.maxCapacity) {
      this.stack.push(item);
    }
  }

  public getAvailableCount(): number {
    return this.stack.length;
  }

  public getTotalCreatedCount(): number {
    return this.totalCreated;
  }
}

/**
 * Monotonic Stopwatch-style frame-budget watchdog detecting slow frames and
 * triggering graceful step clamping before physics or audio glitches occur.
 */
export class CSharpWatchdogTimer {
  private lastTickMs: number | null = null;
  private stalledFrames: number = 0;
  private readonly frameBudgetMs: number;
  private readonly stallThresholdFrames: number;

  constructor(frameBudgetMs: number = 33.34, stallThresholdFrames: number = 5) {
    this.frameBudgetMs = sanitizeIeee754Scalar(frameBudgetMs, 33.34, 8, 250);
    this.stallThresholdFrames = Math.max(1, Math.floor(stallThresholdFrames));
  }

  public sampleTick(nowMs: number): WatchdogStatus {
    const cleanNow = Number.isFinite(nowMs) ? nowMs : 0;
    if (this.lastTickMs === null) {
      this.lastTickMs = cleanNow;
      return {
        elapsedMs: 16.67,
        budgetExceeded: false,
        stalledFrames: 0,
        recoveryRecommended: false
      };
    }

    const rawElapsed = Math.max(0, cleanNow - this.lastTickMs);
    this.lastTickMs = cleanNow;

    const budgetExceeded = rawElapsed > this.frameBudgetMs;
    if (budgetExceeded) {
      this.stalledFrames++;
    } else {
      this.stalledFrames = Math.max(0, this.stalledFrames - 1);
    }

    return {
      elapsedMs: rawElapsed,
      budgetExceeded,
      stalledFrames: this.stalledFrames,
      recoveryRecommended: this.stalledFrames >= this.stallThresholdFrames
    };
  }

  public reset(): void {
    this.lastTickMs = null;
    this.stalledFrames = 0;
  }
}

/**
 * Validates and repairs managed kinematic fields so NaN, -0, negative distances,
 * underground elevations, or runaway velocities are corrected deterministically.
 */
export class CSharpManagedStateSanitizer {
  public static sanitize(input: ManagedKinematicsInput): ManagedKinematicsOutput {
    const speedCap = sanitizeIeee754Scalar(input.maxSpeedCap ?? 30, 30, 1, 100);
    let repairedFields = 0;

    const checkAndClamp = (val: number, fallback: number, min: number, max: number): number => {
      const cleaned = sanitizeIeee754Scalar(val, fallback, min, max);
      if (cleaned !== val || !Number.isFinite(val)) {
        repairedFields++;
      }
      return cleaned;
    };

    const x = checkAndClamp(input.x, 0, -500, 500);
    const y = checkAndClamp(input.y, 0, 0, 200);
    const z = checkAndClamp(input.z, 0, 0, Number.MAX_SAFE_INTEGER);
    const vx = checkAndClamp(input.vx, 0, -250, 250);
    const vy = checkAndClamp(input.vy, 0, -25, 25);
    const vz = checkAndClamp(input.vz, 0, -250, 250);
    const speed = checkAndClamp(input.speed, 0, 0, speedCap);
    const targetSpeed = checkAndClamp(input.targetSpeed, 0, 0, speedCap);
    const rotation = checkAndClamp(input.rotation, 0, -0.35, 0.35);
    const distance = checkAndClamp(input.distance, 0, 0, Number.MAX_SAFE_INTEGER);

    return {
      x,
      y,
      z,
      vx,
      vy,
      vz,
      speed,
      targetSpeed,
      rotation,
      distance,
      repairedFields
    };
  }
}
