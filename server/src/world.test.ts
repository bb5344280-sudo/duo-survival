import { describe, it, expect } from 'vitest';
import { getBiomeAt, getTerrainHeight, ISLAND_RADIUS } from '../../shared/worldGen.js';
import { ITEMS, RECIPES, STORY_CHAPTERS } from '../../shared/items.js';

describe('DUO SURVIVAL Shared World & Gameplay Logic', () => {
  it('generates deterministic terrain height above water at spawn', () => {
    const h1 = getTerrainHeight(0, 18);
    const h2 = getTerrainHeight(0, 18);
    expect(h1).toBe(h2);
    expect(h1).toBeGreaterThan(0);
  });

  it('classifies all 5 island biomes + beach', () => {
    expect(getBiomeAt(0, 18)).toBe('dense_forest');
    expect(getBiomeAt(10, -50)).toBe('rocky_mountains');
    expect(getBiomeAt(40, 40)).toBe('abandoned_settlement');
    expect(getBiomeAt(-45, -35)).toBe('dark_forest');
    expect(getBiomeAt(0, 0)).toBe('river_valley');
    expect(getBiomeAt(ISLAND_RADIUS - 2, 0)).toBe('beach');
  });

  it('has valid crafting recipes referencing defined items', () => {
    expect(RECIPES.length).toBeGreaterThanOrEqual(6);
    for (const r of RECIPES) {
      expect(ITEMS[r.result]).toBeDefined();
      for (const ing of r.ingredients) {
        expect(ITEMS[ing.item]).toBeDefined();
        expect(ing.qty).toBeGreaterThan(0);
      }
    }
  });

  it('has 5 story chapters ending with Escape', () => {
    expect(STORY_CHAPTERS.length).toBe(5);
    expect(STORY_CHAPTERS[4].title).toContain('Escape');
  });
});
