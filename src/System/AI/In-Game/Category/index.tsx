/**
 * System/AI/In-Game/Category/index.tsx
 * Unified Category Entry Point coordinating Animal, Rider, Accessibility,
 * Visuals, Pseudorandom Functions, Sound/BGM, Building_Blocks/Obstacles,
 * DOM, Keyboards_and_Controllers, and UI.
 */

export * from './Animal/Goat';
export * from './Rider';
export * from './Accessibility';
export * from './Visuals/Animations';
export * from './Pseudorandom_Functions';
export * from './Sound/BGM';
export * from './Building_Blocks/Obstacles';
export * from './DOM';
export * from './Keyboards_and_Controllers';
export * from './UI';

export * from './Levels';
export * from './Places';
export * from './Sound/SFX';
export * from './World';
export * from './Items';
export * from './Building_Blocks/Flooring/Accessibility/Radar';

export { GOAT_DATA as ANIMAL_GOAT_DATA } from './Animal/Goat';
export { default as RIDER_DATA } from './Rider';
export { default as ACCESSIBILITY_DATA } from './Accessibility';
export { default as VISUALS_DATA } from './Visuals/Animations';
export { PSEUDORANDOM_FUNCTIONS_DATA as PSEUDORANDOM_DATA } from './Pseudorandom_Functions';
export { AI_SOUND_BGM_DATA } from './Sound/BGM';
export { AI_OBSTACLES_DATA } from './Building_Blocks/Obstacles';
export { AI_DOM_DATA } from './DOM';
export { AI_KEYBOARDS_AND_CONTROLLERS_DATA } from './Keyboards_and_Controllers';
export { AI_UI_DATA } from './UI';
export { AI_LEVELS_DATA } from './Levels';
export { AI_PLACES_DATA } from './Places';
export { AI_SOUND_SFX_DATA } from './Sound/SFX';
export { AI_WORLD_DATA } from './World';
export { AI_ITEMS_DATA } from './Items';
export { AI_RADAR_DATA } from './Building_Blocks/Flooring/Accessibility/Radar';


