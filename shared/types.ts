export type BiomeId =
  | 'dense_forest'
  | 'rocky_mountains'
  | 'river_valley'
  | 'abandoned_settlement'
  | 'dark_forest'
  | 'beach';

export type ResourceType =
  | 'wood'
  | 'stone'
  | 'fiber'
  | 'berries'
  | 'mushrooms'
  | 'water'
  | 'meat'
  | 'medicinal_herb'
  | 'rare_mineral';

export type ToolType =
  | 'wooden_axe'
  | 'stone_pickaxe'
  | 'spear'
  | 'water_container';

export type BuildingType =
  | 'foundation'
  | 'wall'
  | 'door'
  | 'roof'
  | 'campfire'
  | 'storage_box'
  | 'crafting_bench'
  | 'water_collector'
  | 'spike_wall'
  | 'basic_shelter'
  | 'escape_beacon';

export type ItemId =
  | ResourceType
  | ToolType
  | BuildingType
  | 'cooked_meat'
  | 'bandage'
  | 'ancient_map'
  | 'beacon_core';

export interface ItemDef {
  id: ItemId;
  name: string;
  nameAr: string;
  category: 'resource' | 'tool' | 'consumable' | 'building' | 'quest';
  description: string;
  descriptionAr: string;
  maxStack: number;
  icon: string;
  hungerRestore?: number;
  thirstRestore?: number;
  healthRestore?: number;
}

export interface Recipe {
  id: string;
  result: ItemId;
  resultQty: number;
  ingredients: { item: ItemId; qty: number }[];
  requiresBench?: boolean;
  unlockedByDefault: boolean;
}

export type PlayerAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'gather'
  | 'attack'
  | 'crouch'
  | 'swim'
  | 'downed';

export type WeatherType = 'clear' | 'rain' | 'fog' | 'storm';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type Language = 'en' | 'ar';

export interface StoryChapter {
  id: number;
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  objectives: {
    id: string;
    label: string;
    labelAr: string;
    target: number;
  }[];
}
