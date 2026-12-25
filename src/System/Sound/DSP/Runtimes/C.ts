import {
  CMemoryArena,
  sanitizeIeee754Scalar
} from '../../../Engine/Assembly/C/General';
import {
  sharedPolyglotMathWasm,
  sharedPolyglotSoundWasm
} from '../../../Engine/Assembly/Web_Assembly/General';

/**
 * C-modeled Audio DSP PCM Scratch Arena & Nyquist Clamp backed by live WebAssembly linear memory.
 */
export class CSoundDspArena {
  private readonly arena: CMemoryArena;
  private readonly telemetryOffset: number;
  private readonly pcmScratch: Float32Array;

  constructor(bufferFrames: number = 2048) {
    this.arena = new CMemoryArena(1024);
    this.telemetryOffset = this.arena.callocAligned(8, 8);
    this.pcmScratch = new Float32Array(Math.max(128, bufferFrames));
  }

  public clampNyquistFrequency(freqHz: number, sampleRate: number = 44100): number {
    const nyquistSafe = Math.max(1000, sanitizeIeee754Scalar(sampleRate, 44100, 8000, 192000) * 0.48);
    return sanitizeIeee754Scalar(freqHz, 440, 16, nyquistSafe);
  }

  public processPcmLimiter(buffer: Float32Array, drive: number = 1.0): { peak: number; rms: number; checksum: number } {
    const safeDrive = sanitizeIeee754Scalar(drive, 1.0, 0.1, 4.0);
    const stats = sharedPolyglotSoundWasm.limitPcm(buffer, safeDrive);
    const copyLen = Math.min(buffer.length, this.pcmScratch.length);
    if (copyLen > 0) {
      this.pcmScratch.set(buffer.subarray(0, copyLen), 0);
    }
    this.arena.writeF64(this.telemetryOffset, 0, stats.peak);
    this.arena.writeF64(this.telemetryOffset, 1, stats.rms);

    return {
      peak: stats.peak,
      rms: stats.rms,
      checksum: sharedPolyglotMathWasm.fnv1a32(
        new Uint8Array(this.pcmScratch.buffer, 0, Math.min(64, this.pcmScratch.byteLength))
      )
    };
  }
}
