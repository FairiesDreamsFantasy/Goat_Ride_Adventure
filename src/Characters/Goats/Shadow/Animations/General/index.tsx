import { computeBiometricGaitFrequencies } from '../../../../../System/Engine/Science/Physics/General';
import { GOAT_DIMENSIONS } from '../../Dimensions';

export const GAIT_FREQUENCIES = computeBiometricGaitFrequencies(GOAT_DIMENSIONS);
export const AUDIO_PARAMS = { baseFreq: 180, duration: 0.5, fmRate: 28, fmDepth: 0.07, oscType: 'triangle', secondOscType: 'sawtooth', secondOscFreqRatio: 2.0 };
