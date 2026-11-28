/**
 * System/AI/In-Game/Category/Sound/BGM/index.tsx
 * Calibrates procedural BGM track selection and non-hardcoded acoustic synthesis.
 */

export * from './General';
import { SOUND_BGM_GENERAL_DATA } from './General';

export const AI_SOUND_BGM_DATA = {
  ...SOUND_BGM_GENERAL_DATA
};

export default AI_SOUND_BGM_DATA;
