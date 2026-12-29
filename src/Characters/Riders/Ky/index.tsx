import { RiderCharacter } from '../../../System/Logic/types';

export const RIDER_DESCRIPTION = {
  name: 'Ky',
  bio: `This White lady is an avid cowgirl, and she is a skilled carpenter who fulljoy building things, and she has been riding horses, water buffalos, mules, draft horses, sheep, ostriches, cows, reindeer, and even goats since a very young girl! She has been using her equestrian skills as she competes via these riding sports what she participate/play. Her mother was a skilled welder who works in a factory, and she works via the construction industry. She has been updating her skills for a long time. Unfortunately, she isn't able to have children because, she was born with a mysterious birth defect. Perhaps her mother must've tried to avoid alcoholic beverages, but a rival man who was involved in spiking someone's beverage is a known enemy who was a troublemaker.`,
  ethnicity: 'White',
  hairColor: 'Yellow',
  eyeColor: 'Blue',
  hasEyebrows: true,
  hasBeard: false,
  babylonFree: true
};

export const RIDER_DIMENSIONS = {
  height: '5 feet (4 feet 12 inches)',
  attire: {
    summer: 'Green shirt, white skirt attachment with long shorts connected to it, white socks, and blue shoes',
    winter: 'Green sweater, heavy trousers, white socks, and blue boots'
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

export const KY_DATA: RiderCharacter = {
  id: 'ky',
  ...RIDER_DESCRIPTION,
  ...RIDER_DIMENSIONS
};
