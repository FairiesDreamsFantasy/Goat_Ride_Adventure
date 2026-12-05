import { computeBiometricGaitFrequencies } from '../../../../../System/Engine/Science/Physics/General';
import { GOAT_DIMENSIONS } from '../../Dimensions';

export const GAIT_FREQUENCIES = computeBiometricGaitFrequencies(GOAT_DIMENSIONS);
export const AUDIO_PARAMS = { baseFreq: 350, duration: 0.42, fmRate: 32, fmDepth: 0.05, oscType: 'sine', pitchSweepRatio: 1.35 };
