import { RiderCharacter } from '../../../System/Logic/types';

export const RIDER_DESCRIPTION = {
  name: 'Steven',
  bio: `Steven is a short man who became an ambassador for other people who experience growth problems. He has a tall woman who is his long-term partner. During the era of his childhood; his mother was a heavy smoker, and he can't stand the smell of tobacco. None the less; exposure to 2nd-hand smoke has caused him to have extreme growth problems. His father has been trying to find him a school to attend, but his concerns,--regarding bullying and violence has caused Steven to undergo schooling elsewhere. When his mother was in the hospital, Steven has figured out why smoking is such a bad practice. He studied anti-smoking campaigns. After he finished school; he started working as a welder,--after he joined the military... serving his country. Today; he has a successful family, and he has a daughter, Ashley! She is a successful daughter who literally became a tall girl when his partner has participated in yoga classes, and meditation (Japanese or Chinese style meditation). Steven is still an avid cowboy, and his daughter will be a future cowgirl.`,
  ethnicity: 'Black (light skin)',
  hairColor: 'brown',
  eyeColor: 'green',
  hasEyebrows: true,
  hasBeard: true,
  babylonFree: true
};

export const RIDER_DIMENSIONS = {
  height: '2.5 feet',
  isDwarf: true,
  attire: {
    summer: 'blue shirt and blue shorts that passes his knees',
    winter: 'blue sweater with blue pants'
  },
  hasPOV: true,
  hasRiderView: true
};

export const RIDER_ANIMATION_SPECS = { idle: 'standard', mount: 'classic' };

export const RIDER_ANIMATIONS = {
  specs: RIDER_ANIMATION_SPECS,
  twoD: {},
  threeD: {},
  polygons: {},
  pixelations: {},
  geometry: {},
  colorPalette: {},
  movements: {},
  parts: {}
} as const;

export const STEVEN_DATA: RiderCharacter = {
  id: 'steven',
  ...RIDER_DESCRIPTION,
  ...RIDER_DIMENSIONS
};
