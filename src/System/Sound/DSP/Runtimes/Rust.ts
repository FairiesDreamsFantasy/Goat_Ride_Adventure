import { RustBorrowCell, RustResult, Ok, Err, isErr } from '../../../Engine/Rust/General';

/**
 * Rust-modeled Web Audio Parameter Invariant Validator
 * Prevents WebKit/Safari InvalidStateError and RangeError on AudioParam scheduling
 * (e.g. exponentialRampToValueAtTime(0) throws, invalid buffer offsets throw on iOS).
 */
export interface RustCheckedAudioParams {
  frequencyHz: number;
  gain: number;
  pan: number;
  durationSec: number;
}

export class RustAudioSafetyValidator {
  private readonly cell: RustBorrowCell<RustCheckedAudioParams>;

  constructor() {
    this.cell = new RustBorrowCell<RustCheckedAudioParams>({
      frequencyHz: 440,
      gain: 0.25,
      pan: 0,
      durationSec: 0.1
    });
  }

  public validateVoiceParams(
    frequencyHz: number,
    gain: number,
    pan: number,
    durationSec: number,
    sampleRate: number = 44100
  ): RustResult<RustCheckedAudioParams, string> {
    const borrow = this.cell.tryBorrowMut();
    if (isErr(borrow)) return Err(borrow.error);
    const { value, release } = borrow.value;
    try {
      const nyquist = Math.max(4000, (Number.isFinite(sampleRate) ? sampleRate : 44100) * 0.48);
      value.frequencyHz = Number.isFinite(frequencyHz) ? Math.max(16, Math.min(nyquist, frequencyHz)) : 440;
      // Exponential ramps require strictly positive values >= 0.0001
      value.gain = Number.isFinite(gain) ? Math.max(0.0001, Math.min(1.0, gain)) : 0.0001;
      value.pan = Number.isFinite(pan) ? Math.max(-1, Math.min(1, pan)) : 0;
      value.durationSec = Number.isFinite(durationSec) ? Math.max(0.01, Math.min(10, durationSec)) : 0.1;
      return Ok({ ...value });
    } finally {
      release();
    }
  }

  public clampNoiseOffset(offsetSec: number, bufferDurationSec: number): number {
    const safeBuf = Number.isFinite(bufferDurationSec) ? Math.max(0.05, bufferDurationSec) : 2.0;
    const raw = Number.isFinite(offsetSec) ? Math.max(0, offsetSec) : 0;
    return Math.min(raw, Math.max(0, safeBuf - 0.02));
  }
}
