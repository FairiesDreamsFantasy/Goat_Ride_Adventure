import { CMemoryArena, fnv1aChecksum32, sanitizeIeee754Scalar } from '../../../Engine/Assembly/C/General';

/**
 * C-modeled Audio DSP PCM Scratch Arena & Nyquist Clamp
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
    const len = buffer.length;
    const safeDrive = sanitizeIeee754Scalar(drive, 1.0, 0.1, 4.0);
    let peak = 0;
    let sumSq = 0;

    for (let i = 0; i < len; i++) {
      const s = Number.isFinite(buffer[i]) ? buffer[i] * safeDrive : 0;
      const clipped = s / (1 + Math.abs(s));
      buffer[i] = clipped;
      if (i < this.pcmScratch.length) {
        this.pcmScratch[i] = clipped;
      }
      const absVal = Math.abs(clipped);
      if (absVal > peak) peak = absVal;
      sumSq += clipped * clipped;
    }

    const rms = len > 0 ? Math.sqrt(sumSq / len) : 0;
    this.arena.writeF64(this.telemetryOffset, 0, peak);
    this.arena.writeF64(this.telemetryOffset, 1, rms);

    return {
      peak,
      rms,
      checksum: fnv1aChecksum32(new Uint8Array(this.pcmScratch.buffer, 0, Math.min(64, this.pcmScratch.byteLength)))
    };
  }
}
