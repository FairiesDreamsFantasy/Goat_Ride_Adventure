import { computeBiometricGaitFrequencies } from '../../../../../System/Engine/Science/Physics/General';
import { GOAT_DIMENSIONS } from '../../Dimensions';

export const GAIT_FREQUENCIES = computeBiometricGaitFrequencies(GOAT_DIMENSIONS);
export const AUDIO_PARAMS = { baseFreq: 200, duration: 1.05, fmRate: 12, fmDepth: 0.04, oscType: 'triangle', secondOscType: 'sawtooth', secondOscFreqRatio: 3.0, filterFreq: 1100, filterType: 'peaking', filterQ: 6 };
