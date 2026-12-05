import { computeBiometricGaitFrequencies } from '../../../../../System/Engine/Science/Physics/General';
import { GOAT_DIMENSIONS } from '../../Dimensions';

export const GAIT_FREQUENCIES = computeBiometricGaitFrequencies(GOAT_DIMENSIONS);
export const AUDIO_PARAMS = { baseFreq: 68, duration: 2.0, fmRate: 6, fmDepth: 0.16, oscType: 'sawtooth', secondOscType: 'square', secondOscFreqRatio: 0.5, pitchSweepRatio: 1.45, filterFreq: 400, filterType: 'lowpass' };
