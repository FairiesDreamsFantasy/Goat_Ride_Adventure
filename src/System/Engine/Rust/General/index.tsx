/**
 * System Engine — Rust / General Module
 * Implements deterministic Rust-modeled safety primitives for runtime game stability:
 * - Algebraic Result<T, E> and Option<T> error-free control flow
 * - Aliasing-XOR-Mutability Borrow Checker (RustBorrowCell<T>)
 * - Checked & saturating arithmetic (no NaN, overflow, or division by zero)
 * - Bounded fixed-capacity vector buffers (RustFixedVec<T>)
 * - Epoch-sealed kinematic & opponent state validation (RustEngineStabilizer)
 */

import { fnv1aChecksum32, sanitizeIeee754Scalar } from '../../Assembly/C/General';

export type RustResult<T, E> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

export type RustOption<T> =
  | { readonly some: true; readonly value: T }
  | { readonly some: false };

export function Ok<T>(value: T): RustResult<T, never> {
  return { ok: true, value };
}

export function Err<E>(error: E): RustResult<never, E> {
  return { ok: false, error };
}

export function Some<T>(value: T): RustOption<T> {
  return { some: true, value };
}

export const None: RustOption<never> = Object.freeze({ some: false });

export function isOk<T, E>(res: RustResult<T, E>): res is { readonly ok: true; readonly value: T } {
  return res.ok === true;
}

export function isErr<T, E>(res: RustResult<T, E>): res is { readonly ok: false; readonly error: E } {
  return res.ok === false;
}

export function unwrapOr<T, E>(res: RustResult<T, E>, fallback: T): T {
  return isOk(res) ? res.value : fallback;
}

export function mapResult<T, U, E>(res: RustResult<T, E>, fn: (v: T) => U): RustResult<U, E> {
  return isOk(res) ? Ok(fn(res.value)) : Err(res.error);
}

export type RustMathError = 'NonFiniteOperand' | 'DivisionByZero' | 'OutOfBounds';

export function saturatingAdd(a: number, b: number, maxCap: number = Number.MAX_SAFE_INTEGER): number {
  const cleanA = sanitizeIeee754Scalar(a, 0, -maxCap, maxCap);
  const cleanB = sanitizeIeee754Scalar(b, 0, -maxCap, maxCap);
  const sum = cleanA + cleanB;
  if (!Number.isFinite(sum)) return cleanA >= 0 ? maxCap : -maxCap;
  return Math.max(-maxCap, Math.min(maxCap, sum));
}

export function saturatingSub(a: number, b: number, minFloor: number = 0, maxCap: number = Number.MAX_SAFE_INTEGER): number {
  const cleanA = sanitizeIeee754Scalar(a, minFloor, minFloor, maxCap);
  const cleanB = sanitizeIeee754Scalar(b, 0, 0, maxCap);
  const diff = cleanA - cleanB;
  if (!Number.isFinite(diff) || diff < minFloor) return minFloor;
  return Math.min(maxCap, diff);
}

export function checkedDiv(numerator: number, denominator: number): RustResult<number, RustMathError> {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator)) {
    return Err('NonFiniteOperand');
  }
  if (Math.abs(denominator) < 1e-12) {
    return Err('DivisionByZero');
  }
  const quotient = numerator / denominator;
  if (!Number.isFinite(quotient)) {
    return Err('NonFiniteOperand');
  }
  return Ok(quotient);
}

export type RustBorrowError = 'AlreadyMutablyBorrowed' | 'SharedBorrowsActive' | 'NoActiveBorrow';

/**
 * Runtime Borrow Checker enforcing Rust's aliasing XOR mutability invariant:
 * - Multiple concurrent immutable borrows are allowed when no mutable borrow is active.
 * - Only one exclusive mutable borrow is allowed when zero shared or mutable borrows are active.
 */
export class RustBorrowCell<T> {
  private value: T;
  private sharedCount: number = 0;
  private mutBorrowed: boolean = false;

  constructor(initialValue: T) {
    this.value = initialValue;
  }

  public tryBorrow(): RustResult<{ readonly ref: Readonly<T>; readonly release: () => void }, RustBorrowError> {
    if (this.mutBorrowed) {
      return Err('AlreadyMutablyBorrowed');
    }
    this.sharedCount++;
    let released = false;
    return Ok({
      ref: this.value as Readonly<T>,
      release: () => {
        if (!released && this.sharedCount > 0) {
          this.sharedCount--;
          released = true;
        }
      }
    });
  }

  public tryBorrowMut(): RustResult<{ readonly value: T; readonly release: () => void }, RustBorrowError> {
    if (this.mutBorrowed) {
      return Err('AlreadyMutablyBorrowed');
    }
    if (this.sharedCount > 0) {
      return Err('SharedBorrowsActive');
    }
    this.mutBorrowed = true;
    let released = false;
    return Ok({
      value: this.value,
      release: () => {
        if (!released) {
          this.mutBorrowed = false;
          released = true;
        }
      }
    });
  }

  public getBorrowState(): { sharedCount: number; mutBorrowed: boolean } {
    return { sharedCount: this.sharedCount, mutBorrowed: this.mutBorrowed };
  }
}

/**
 * Bounded fixed-capacity vector preventing unbounded memory growth and out-of-bounds panics.
 */
export class RustFixedVec<T> {
  private readonly items: T[] = [];
  private readonly maxCapacity: number;

  constructor(maxCapacity: number) {
    this.maxCapacity = Math.max(1, Math.floor(maxCapacity));
  }

  public push(item: T): RustResult<number, 'CapacityExceeded'> {
    if (this.items.length >= this.maxCapacity) {
      return Err('CapacityExceeded');
    }
    this.items.push(item);
    return Ok(this.items.length);
  }

  public pushTruncatingOldest(item: T): void {
    if (this.items.length >= this.maxCapacity) {
      this.items.shift();
    }
    this.items.push(item);
  }

  public get(index: number): RustOption<T> {
    if (!Number.isInteger(index) || index < 0 || index >= this.items.length) {
      return None;
    }
    return Some(this.items[index]);
  }

  public len(): number {
    return this.items.length;
  }

  public capacity(): number {
    return this.maxCapacity;
  }

  public clear(): void {
    this.items.length = 0;
  }

  public asSlice(): readonly T[] {
    return this.items;
  }
}

export interface RustKinematicsState {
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
  maxSpeedCap: number;
}

export interface RustOpponentSnapshot {
  x: number;
  y: number;
  z: number;
  vy?: number;
  speed: number;
}

export interface RustStabilizedState {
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
  epoch: number;
  stateDigest: number;
  invariantViolationsRepaired: number;
  rollbackApplied: boolean;
}

export type RustInvariantError = RustBorrowError | 'NonFiniteUnrecoverable';

export class RustEngineStabilizer {
  private readonly stateCell: RustBorrowCell<RustKinematicsState>;
  private readonly digestHistory: RustFixedVec<number>;
  private readonly scratchBuffer: ArrayBuffer = new ArrayBuffer(80);
  private readonly scratchF64: Float64Array = new Float64Array(this.scratchBuffer);
  private readonly scratchU8: Uint8Array = new Uint8Array(this.scratchBuffer);
  private epoch: number = 0;
  private lastVerifiedSnapshot: RustKinematicsState;

  constructor() {
    const initial: RustKinematicsState = {
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      speed: 0,
      targetSpeed: 0,
      rotation: 0,
      distance: 0,
      maxSpeedCap: 5
    };
    this.stateCell = new RustBorrowCell<RustKinematicsState>({ ...initial });
    this.lastVerifiedSnapshot = { ...initial };
    this.digestHistory = new RustFixedVec<number>(64);
  }

  public stabilizeSimulationState(
    candidate: RustKinematicsState
  ): RustResult<RustStabilizedState, RustInvariantError> {
    const borrowRes = this.stateCell.tryBorrowMut();
    if (isErr(borrowRes)) {
      return Err(borrowRes.error);
    }

    const { value: slot, release } = borrowRes.value;
    try {
      let violations = 0;
      const safeCap = sanitizeIeee754Scalar(candidate.maxSpeedCap, 5, 0.5, 100);
      const speedUpper = safeCap * 1.25;

      const repair = (val: number, fallback: number, min: number, max: number): number => {
        const clean = sanitizeIeee754Scalar(val, fallback, min, max);
        if (clean !== val || !Number.isFinite(val)) {
          violations++;
        }
        return clean;
      };

      const nextX = repair(candidate.x, this.lastVerifiedSnapshot.x, -420, 420);
      const nextY = repair(candidate.y, this.lastVerifiedSnapshot.y, 0, 200);
      const nextZ = repair(candidate.z, this.lastVerifiedSnapshot.z, 0, Number.MAX_SAFE_INTEGER);
      const nextVx = repair(candidate.vx, 0, -250, 250);
      const nextVy = repair(candidate.vy, 0, -25, 25);
      const nextVz = repair(candidate.vz, 0, -250, 250);
      const nextSpeed = repair(candidate.speed, this.lastVerifiedSnapshot.speed, 0, speedUpper);
      const nextTargetSpeed = repair(candidate.targetSpeed, 0, 0, speedUpper);
      const nextRotation = repair(candidate.rotation, 0, -0.35, 0.35);
      const nextDistance = repair(candidate.distance, this.lastVerifiedSnapshot.distance, 0, Number.MAX_SAFE_INTEGER);

      // Verify monotonic division invariant for distance-to-speed telemetry
      const speedRatioCheck = checkedDiv(nextSpeed, speedUpper);
      const rollbackApplied = !speedRatioCheck.ok;

      if (rollbackApplied) {
        Object.assign(slot, this.lastVerifiedSnapshot);
      } else {
        slot.x = nextX;
        slot.y = nextY;
        slot.z = nextZ;
        slot.vx = nextVx;
        slot.vy = nextVy;
        slot.vz = nextVz;
        slot.speed = nextSpeed;
        slot.targetSpeed = nextTargetSpeed;
        slot.rotation = nextRotation;
        slot.distance = nextDistance;
        slot.maxSpeedCap = safeCap;
        this.lastVerifiedSnapshot = { ...slot };
      }

      this.scratchF64[0] = slot.x;
      this.scratchF64[1] = slot.y;
      this.scratchF64[2] = slot.z;
      this.scratchF64[3] = slot.vx;
      this.scratchF64[4] = slot.vy;
      this.scratchF64[5] = slot.vz;
      this.scratchF64[6] = slot.speed;
      this.scratchF64[7] = slot.targetSpeed;
      this.scratchF64[8] = slot.rotation;
      this.scratchF64[9] = slot.distance;

      const stateDigest = fnv1aChecksum32(this.scratchU8, 80);
      this.digestHistory.pushTruncatingOldest(stateDigest);
      this.epoch = saturatingAdd(this.epoch, 1);

      return Ok({
        x: slot.x,
        y: slot.y,
        z: slot.z,
        vx: slot.vx,
        vy: slot.vy,
        vz: slot.vz,
        speed: slot.speed,
        targetSpeed: slot.targetSpeed,
        rotation: slot.rotation,
        distance: slot.distance,
        epoch: this.epoch,
        stateDigest,
        invariantViolationsRepaired: violations,
        rollbackApplied
      });
    } finally {
      release();
    }
  }

  /**
   * Bounds and repairs opponent kinematic fields so AI racers stay strictly finite
   * within track elevation and lateral corridors.
   */
  public stabilizeOpponent(opp: RustOpponentSnapshot, maxOpponentSpeed: number = 20): number {
    let repairs = 0;
    const check = (val: number, fallback: number, min: number, max: number): number => {
      const clean = sanitizeIeee754Scalar(val, fallback, min, max);
      if (clean !== val || !Number.isFinite(val)) repairs++;
      return clean;
    };

    opp.x = check(opp.x, 0, -420, 420);
    opp.y = check(opp.y, 0, 0, 200);
    opp.z = check(opp.z, 0, -1000, Number.MAX_SAFE_INTEGER);
    opp.vy = check(opp.vy ?? 0, 0, -25, 25);
    opp.speed = check(opp.speed, 1.5, 0, Math.max(2, maxOpponentSpeed));
    return repairs;
  }

  public getEpoch(): number {
    return this.epoch;
  }

  public getRecentDigests(): readonly number[] {
    return this.digestHistory.asSlice();
  }
}
