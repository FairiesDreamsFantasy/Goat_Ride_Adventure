import { computeBiometricGaitFrequencies } from '../../../../../System/Engine/Science/Physics/General';
import { GOAT_DIMENSIONS } from '../../Dimensions';

export const GAIT_FREQUENCIES = computeBiometricGaitFrequencies(GOAT_DIMENSIONS);
export const AUDIO_PARAMS = { baseFreq: 110, duration: 0.75, fmRate: 13, fmDepth: 0.09, oscType: 'sawtooth', secondOscType: 'square', secondOscFreqRatio: 3.0, filterFreq: 750, filterType: 'peaking', filterQ: 8 };
