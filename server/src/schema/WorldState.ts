import { Schema, MapSchema, type } from '@colyseus/schema';

export class PlayerState extends Schema {
  @type('string') id: string = '';
  @type('string') name: string = 'Survivor';
  @type('string') color: string = '#38bdf8';
  @type('number') x: number = 0;
  @type('number') y: number = 3;
  @type('number') z: number = 18;
  @type('number') rotation: number = 0;
  @type('string') animState: string = 'idle';
  @type('number') health: number = 100;
  @type('number') hunger: number = 100;
  @type('number') thirst: number = 100;
  @type('number') stamina: number = 100;
  @type('number') temperature: number = 24;
  @type('boolean') downed: boolean = false;
}

export class BuildingState extends Schema {
  @type('string') id: string = '';
  @type('string') type: string = '';
  @type('number') x: number = 0;
  @type('number') y: number = 0;
  @type('number') z: number = 0;
  @type('number') rotation: number = 0;
  @type('string') ownerId: string = '';
}

export class ResourceState extends Schema {
  @type('string') id: string = '';
  @type('string') type: string = 'tree';
  @type('number') x: number = 0;
  @type('number') y: number = 0;
  @type('number') z: number = 0;
  @type('number') hp: number = 3;
  @type('number') maxHp: number = 3;
}

export class EnemyState extends Schema {
  @type('string') id: string = '';
  @type('string') type: string = 'deer';
  @type('number') x: number = 0;
  @type('number') y: number = 0;
  @type('number') z: number = 0;
  @type('number') rotation: number = 0;
  @type('number') hp: number = 30;
  @type('number') maxHp: number = 30;
  @type('string') state: string = 'patrol';
}

export class WorldState extends Schema {
  @type('string') roomCode: string = '';
  @type('number') timeOfDay: number = 9.0;
  @type('number') dayCount: number = 1;
  @type('string') weather: string = 'clear';
  @type('number') storyChapter: number = 1;

  @type({ map: PlayerState }) players = new MapSchema<PlayerState>();
  @type({ map: BuildingState }) buildings = new MapSchema<BuildingState>();
  @type({ map: ResourceState }) resources = new MapSchema<ResourceState>();
  @type({ map: EnemyState }) enemies = new MapSchema<EnemyState>();
}
