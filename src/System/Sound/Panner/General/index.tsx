/**
 * Audio Panner General Module
 */

import { sharedSoundRuntimePipeline } from '../../DSP/Runtimes';

export interface PannerConfig {
  panningModel: PanningModelType;
  distanceModel: DistanceModelType;
  refDistance: number;
  maxDistance: number;
  rolloffFactor: number;
}

export const DEFAULT_PANNER_CONFIG: PannerConfig = {
  panningModel: 'equalpower',
  distanceModel: 'inverse',
  refDistance: 1,
  maxDistance: 10000,
  rolloffFactor: 1,
};

export class PannerEngine {
  constructor(public config: PannerConfig = DEFAULT_PANNER_CONFIG) {}

  calculatePosition(x: number, y: number, z: number) {
    const pan = sharedSoundRuntimePipeline.clampPan(x / 400);
    return { x, y, z, pan };
  }
}
