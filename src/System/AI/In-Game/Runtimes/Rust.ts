import {
  RustBorrowCell,
  RustResult,
  Ok,
  Err,
  checkedDiv,
  isErr
} from '../../../Engine/Rust/General';

/**
 * Rust-modeled Time-To-Collision (TTC) & Threat Bounding Verifier
 */
export interface RustThreatAssessment {
  timeToCollisionSec: number;
  urgencyScore: number;
  requiresJumpOrSteer: boolean;
}

export class RustAiThreatAssessor {
  private readonly cell: RustBorrowCell<RustThreatAssessment>;

  constructor() {
    this.cell = new RustBorrowCell<RustThreatAssessment>({
      timeToCollisionSec: 99,
      urgencyScore: 0,
      requiresJumpOrSteer: false
    });
  }

  public assess(dz: number, speedUnitsPerSec: number, sameLane: boolean): RustResult<RustThreatAssessment, string> {
    const borrow = this.cell.tryBorrowMut();
    if (isErr(borrow)) {
      return Err(borrow.error);
    }
    const { value, release } = borrow.value;
    try {
      const safeDz = Number.isFinite(dz) ? Math.max(0, dz) : 9999;
      const safeSpd = Number.isFinite(speedUnitsPerSec) ? Math.max(0.05, speedUnitsPerSec) : 0.05;
      const ttcRes = checkedDiv(safeDz, safeSpd * 120);
      const ttc = ttcRes.ok ? Math.min(99, ttcRes.value) : 99;
      const laneMul = sameLane ? 1.0 : 0.25;
      const urgency = Math.max(0, Math.min(1, (1 / Math.max(0.15, ttc)) * 0.45 * laneMul));

      value.timeToCollisionSec = ttc;
      value.urgencyScore = urgency;
      value.requiresJumpOrSteer = sameLane && safeDz > 0 && safeDz < 360;
      return Ok({ ...value });
    } finally {
      release();
    }
  }
}
