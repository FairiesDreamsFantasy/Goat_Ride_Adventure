import { computeBiometricGaitFrequencies } from '../../../../../System/Engine/Science/Physics/General';
import { GOAT_DIMENSIONS } from '../../Dimensions';

export const GAIT_FREQUENCIES = computeBiometricGaitFrequencies(GOAT_DIMENSIONS);
export const AUDIO_PARAMS = { baseFreq: 140, duration: 1.8, fmRate: 10, fmDepth: 0.08, oscType: 'sine', secondOscType: 'triangle', secondOscFreqRatio: 3.0, pitchSweepRatio: 1.25 };
