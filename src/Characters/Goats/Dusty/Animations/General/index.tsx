import { computeBiometricGaitFrequencies } from '../../../../../System/Engine/Science/Physics/General';
import { GOAT_DIMENSIONS } from '../../Dimensions';

export const GAIT_FREQUENCIES = computeBiometricGaitFrequencies(GOAT_DIMENSIONS);
export const AUDIO_PARAMS = { baseFreq: 175, duration: 0.85, fmRate: 13, fmDepth: 0.07, oscType: 'sawtooth', filterFreq: 550, filterType: 'bandpass', filterQ: 4 };
