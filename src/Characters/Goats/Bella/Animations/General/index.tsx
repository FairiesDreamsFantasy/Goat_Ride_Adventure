import { computeBiometricGaitFrequencies } from '../../../../../System/Engine/Science/Physics/General';
import { GOAT_DIMENSIONS } from '../../Dimensions';

export const GAIT_FREQUENCIES = computeBiometricGaitFrequencies(GOAT_DIMENSIONS);
export const AUDIO_PARAMS = { baseFreq: 330, duration: 0.45, fmRate: 18, fmDepth: 0.03, oscType: 'sine', secondOscType: 'triangle', secondOscFreqRatio: 2.0 };
