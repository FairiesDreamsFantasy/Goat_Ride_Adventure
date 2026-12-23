import {
  RustBorrowCell,
  RustResult,
  Ok,
  Err,
  checkedDiv,
  isErr
} from '../../../Engine/Rust/General';

/**
 * Rust-modeled Safe Surface Dimension & Aspect Validator
 */
export interface RustValidatedDimensions {
  width: number;
  height: number;
  dpr: number;
  aspectRatio: number;
}

export class RustResolutionValidator {
  private readonly cell: RustBorrowCell<RustValidatedDimensions>;

  constructor() {
    this.cell = new RustBorrowCell<RustValidatedDimensions>({
      width: 800,
      height: 500,
      dpr: 1,
      aspectRatio: 1.6
    });
  }

  public validate(cssWidth: number, cssHeight: number, dpr: number): RustResult<RustValidatedDimensions, string> {
    const borrow = this.cell.tryBorrowMut();
    if (isErr(borrow)) {
      return Err(borrow.error);
    }
    const { value, release } = borrow.value;
    try {
      const safeW = Number.isFinite(cssWidth) ? Math.max(64, Math.min(4096, cssWidth)) : 800;
      const safeH = Number.isFinite(cssHeight) ? Math.max(64, Math.min(4096, cssHeight)) : 500;
      const safeDpr = Number.isFinite(dpr) ? Math.max(1, Math.min(2, dpr)) : 1;

      const ratio = checkedDiv(safeW, safeH);
      if (!ratio.ok) {
        return Err('InvalidAspectDenominator');
      }

      value.width = safeW;
      value.height = safeH;
      value.dpr = safeDpr;
      value.aspectRatio = ratio.value;
      return Ok({ ...value });
    } finally {
      release();
    }
  }
}
