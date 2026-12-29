import { RiderCharacter } from '../../../System/Logic/types';

export const RIDER_DESCRIPTION = {
  name: 'Alexander',
  bio: `An American Ex-Pat who now lives in South America as a way to start his new life in Argentina. His family has successfully moved to this nation,--after a bigot has been convicted of hate crimes. They fought for a powerful injunction that caused a corrupted law enforcement system to dissolve completely,--causing a shock to the system. Alexander is stuck with riding a llama,--until he can ride a goat like usual. However; his mother has been traveling across south America to educate other ex-pats about harmful effects of bigotry.`,
  ethnicity: 'White/Black (Rastafarian only)/Mexican/Asian/South American',
  hairColor: 'black',
  eyeColor: 'green (left), blue (right)',
  hasEyebrows: true,
  hasBeard: false,
  babylonFree: true
};

export const RIDER_DIMENSIONS = {
  height: '3 feet 2 inches',
  attire: {
    summer: 'Brown shirt, white pants, and yellow shoes',
    winter: 'Brown coat, white insulated pants, and yellow boots'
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

export const ALEXANDER_DATA: RiderCharacter = {
  id: 'alexander',
  ...RIDER_DESCRIPTION,
  ...RIDER_DIMENSIONS
};
