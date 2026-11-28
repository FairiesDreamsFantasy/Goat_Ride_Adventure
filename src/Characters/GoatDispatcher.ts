import { GoatCharacteristics } from '../System/Logic/types';
import { renderSnowy } from './Goats/Snowy/GoatVisuals';
import { renderThunder } from './Goats/Thunder/GoatVisuals';

export type GoatRenderFn = (ctx: CanvasRenderingContext2D, char: GoatCharacteristics, sizeScale: number, bobOffset: number) => void;

export const GOAT_VISUALS: Record<string, GoatRenderFn> = {
  white_standard: renderSnowy,
  mountain_ram: renderThunder,
  charcoal_dweller: renderSnowy,
  fancy_doe: renderSnowy,
  brown_giant: renderThunder,
  spotted_leaper: renderSnowy,
  black_knight: renderSnowy,
  ginger_snap: renderSnowy,
  silver_streak: renderSnowy,
  patchwork_pal: renderSnowy,
  dusty_trail: renderSnowy,
  midnight_mist: renderSnowy,
  golden_horn: renderThunder,
  alpine_spirit: renderSnowy,
  forest_fawn: renderSnowy,
  ruby_raider: renderSnowy,
  hyperion_behemoth: renderThunder,
  aether_colossus: renderThunder
};

/**
 * Resolves a GoatVisuals renderer by explicit goatId or GoatCharacteristics name.
 */
export function resolveGoatVisualRenderer(goatId: string | undefined, char: GoatCharacteristics): GoatRenderFn {
  if (goatId && GOAT_VISUALS[goatId]) {
    return GOAT_VISUALS[goatId];
  }
  const size = (char.size || '').toLowerCase();
  if (size === 'largest' || size === 'giant') {
    return renderThunder;
  }
  return renderSnowy;
}
