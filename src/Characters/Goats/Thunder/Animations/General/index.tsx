import { computeBiometricGaitFrequencies } from '../../../../../System/Engine/Science/Physics/General';
import { GOAT_DIMENSIONS } from '../../Dimensions';

export const GAIT_FREQUENCIES = computeBiometricGaitFrequencies(GOAT_DIMENSIONS);
export const AUDIO_PARAMS = { baseFreq: 125, duration: 0.95, fmRate: 8, fmDepth: 0.12, oscType: 'sawtooth', secondOscType: 'triangle', secondOscFreqRatio: 1.5, filterFreq: 350, filterType: 'lowpass' };
