import { computeBiometricGaitFrequencies } from '../../../../../System/Engine/Science/Physics/General';
import { GOAT_DIMENSIONS } from '../../Dimensions';

export const GAIT_FREQUENCIES = computeBiometricGaitFrequencies(GOAT_DIMENSIONS);
export const AUDIO_PARAMS = { baseFreq: 150, duration: 0.7, fmRate: 22, fmDepth: 0.12, oscType: 'sawtooth', secondOscType: 'sawtooth', secondOscFreqRatio: 1.01 };
