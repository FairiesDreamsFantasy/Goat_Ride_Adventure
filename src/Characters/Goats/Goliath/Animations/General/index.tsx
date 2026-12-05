import { computeBiometricGaitFrequencies } from '../../../../../System/Engine/Science/Physics/General';
import { GOAT_DIMENSIONS } from '../../Dimensions';

export const GAIT_FREQUENCIES = computeBiometricGaitFrequencies(GOAT_DIMENSIONS);
export const AUDIO_PARAMS = { baseFreq: 85, duration: 1.3, fmRate: 7, fmDepth: 0.15, oscType: 'sawtooth', secondOscType: 'sine', secondOscFreqRatio: 0.5, filterFreq: 180, filterType: 'lowpass' };
