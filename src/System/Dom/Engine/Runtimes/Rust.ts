import { RustBorrowCell, RustResult, Ok, Err, isErr } from '../../../Engine/Rust/General';

/**
 * Rust-modeled Exclusive Scroll-Lock & Safe Element Focus Verifier
 */
export interface RustDomLockState {
  activeLockIds: string[];
  previousOverflow: string | null;
}

export class RustDomScrollLockVerifier {
  private readonly cell: RustBorrowCell<RustDomLockState>;

  constructor() {
    this.cell = new RustBorrowCell<RustDomLockState>({
      activeLockIds: [],
      previousOverflow: null
    });
  }

  public acquireLock(id: string, currentOverflow: string | null): RustResult<{ shouldLockBody: boolean; lockCount: number }, string> {
    const borrow = this.cell.tryBorrowMut();
    if (isErr(borrow)) return Err(borrow.error);
    const { value, release } = borrow.value;
    try {
      const wasEmpty = value.activeLockIds.length === 0;
      if (wasEmpty) {
        value.previousOverflow = currentOverflow;
      }
      if (!value.activeLockIds.includes(id)) {
        value.activeLockIds.push(id);
      }
      return Ok({ shouldLockBody: wasEmpty, lockCount: value.activeLockIds.length });
    } finally {
      release();
    }
  }

  public releaseLock(id: string): RustResult<{ shouldRestoreBody: boolean; restoreOverflow: string }, string> {
    const borrow = this.cell.tryBorrowMut();
    if (isErr(borrow)) return Err(borrow.error);
    const { value, release } = borrow.value;
    try {
      const idx = value.activeLockIds.indexOf(id);
      if (idx >= 0) {
        value.activeLockIds.splice(idx, 1);
      }
      const shouldRestoreBody = value.activeLockIds.length === 0;
      const restoreOverflow = value.previousOverflow || '';
      if (shouldRestoreBody) {
        value.previousOverflow = null;
      }
      return Ok({ shouldRestoreBody, restoreOverflow });
    } finally {
      release();
    }
  }
}
