import { RustBorrowCell, RustResult, Ok, Err, isErr } from '../../../Engine/Rust/General';

/**
 * Rust-modeled Biomechanical Pose Bounds Verifier
 */
export interface RustCheckedPose {
  headBob: number;
  bodySway: number;
  legSwing: number;
  leanRad: number;
}

export class RustBiomechPoseVerifier {
  private readonly cell: RustBorrowCell<RustCheckedPose>;

  constructor() {
    this.cell = new RustBorrowCell<RustCheckedPose>({
      headBob: 0,
      bodySway: 0,
      legSwing: 0,
      leanRad: 0
    });
  }

  public verify(headBob: number, bodySway: number, legSwing: number, leanRad: number): RustResult<RustCheckedPose, string> {
    const borrow = this.cell.tryBorrowMut();
    if (isErr(borrow)) {
      return Err(borrow.error);
    }
    const { value, release } = borrow.value;
    try {
      const clamp = (v: number, lo: number, hi: number): number =>
        Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0;

      value.headBob = clamp(headBob, -48, 48);
      value.bodySway = clamp(bodySway, -48, 48);
      value.legSwing = clamp(legSwing, -1.5, 1.5);
      value.leanRad = clamp(leanRad, -0.65, 0.65);
      return Ok({ ...value });
    } finally {
      release();
    }
  }
}
