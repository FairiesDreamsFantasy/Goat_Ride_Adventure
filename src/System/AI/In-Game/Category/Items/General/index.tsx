/**
 * System/AI/In-Game/Category/Items/General/index.tsx
 * Collectible Treat Items & Speed Bonus Mechanics
 */

export interface ItemSpec {
  id: string;
  name: string;
  points: number;
  speedBoost: number;
}

export function getCatalogItemSpec(itemId: string): ItemSpec {
  const items: Record<string, ItemSpec> = {
    apple: { id: 'apple', name: 'Crisp Orchard Apple', points: 25, speedBoost: 0.4 },
    carrot: { id: 'carrot', name: 'Sweet Garden Carrot', points: 30, speedBoost: 0.5 },
    sugar_cube: { id: 'sugar_cube', name: 'Energy Sugar Cube', points: 50, speedBoost: 0.8 }
  };
  return items[itemId] || { id: itemId, name: 'Golden Treat', points: 25, speedBoost: 0.4 };
}

export const ITEMS_GENERAL_DATA = {
  getCatalogItemSpec
};
