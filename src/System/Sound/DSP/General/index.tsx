/**
 * Digital Signal Processing (DSP) General Module
 */

import { sharedSoundRuntimePipeline } from '../Runtimes';

export interface DSPConfig {
  sampleRate: number;
  bufferSize: number;
  channels: number;
}

export const DEFAULT_DSP_CONFIG: DSPConfig = {
  sampleRate: 44100,
  bufferSize: 2048,
  channels: 2,
};

export class DSPEngine {
  constructor(public config: DSPConfig = DEFAULT_DSP_CONFIG) {}

  process(buffer: Float32Array, drive: number = 1.0) {
    sharedSoundRuntimePipeline.processDspBuffer(buffer, drive);
    return buffer;
  }

  clampFrequency(freqHz: number): number {
    return sharedSoundRuntimePipeline.prepareVoice(
      'ui',
      freqHz,
      0.5,
      0,
      0.1,
      0,
      this.config.sampleRate
    ).params.frequencyHz;
  }
}
