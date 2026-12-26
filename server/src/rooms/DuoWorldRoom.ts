import { Room, Client } from '@colyseus/core';
import {
  WorldState,
  PlayerState,
  ResourceState,
  BuildingState,
  EnemyState,
} from '../schema/WorldState.js';
import { getTerrainHeight, WATER_LEVEL } from '../../../shared/worldGen.js';
import { ITEMS, RECIPES } from '../../../shared/items.js';
import { ItemId } from '../../../shared/types.js';

export class DuoWorldRoom extends Room<WorldState> {
  maxClients = 2;
  private inventories = new Map<string, Map<ItemId, number>>();

  onCreate(options: { roomCode?: string }) {
    this.setState(new WorldState());
    this.state.roomCode = options.roomCode || 'DUO-0000';
    this.setMetadata({ roomCode: this.state.roomCode });

    this.populateWorld();

    // Simulation tick at 10Hz
    this.setSimulationInterval((deltaTime) => this.update(deltaTime), 100);

    this.onMessage('start_game', () => {
      this.broadcast('start_game');
    });

    this.onMessage('move', (client, data: { x: number; y: number; z: number; rotation: number; animState: string }) => {
      const p = this.state.players.get(client.sessionId);
      if (!p || p.downed) return;
      p.x = data.x;
      p.y = data.y;
      p.z = data.z;
      p.rotation = data.rotation;
      p.animState = data.animState;
    });

    this.onMessage('gather', (client, data: { resourceId: string }) => {
      const p = this.state.players.get(client.sessionId);
      const res = this.state.resources.get(data.resourceId);
      if (!p || !res || p.downed) return;

      const dist = Math.hypot(p.x - res.x, p.z - res.z);
      if (dist > 5.0) return;

      const rewardMap: Record<string, ItemId> = {
        tree: 'wood',
        rock: 'stone',
        bush: 'berries',
        herb: 'medicinal_herb',
        mineral: 'rare_mineral',
        crate: 'fiber',
      };
      const item = rewardMap[res.type] || 'wood';
      this.addItem(client.sessionId, item, 2);
      this.syncInventory(client);
      client.send('toast', `+2 ${ITEMS[item].name}`);

      res.hp -= 1;
      if (res.hp <= 0) {
        this.state.resources.delete(data.resourceId);
      }
    });

    this.onMessage('craft', (client, data: { recipeId: string }) => {
      const recipe = RECIPES.find((r) => r.id === data.recipeId);
      if (!recipe) return;

      const inv = this.inventories.get(client.sessionId);
      if (!inv) return;

      for (const ing of recipe.ingredients) {
        if ((inv.get(ing.item) || 0) < ing.qty) {
          client.send('toast', 'Not enough materials!');
          return;
        }
      }

      for (const ing of recipe.ingredients) {
        inv.set(ing.item, (inv.get(ing.item) || 0) - ing.qty);
      }
      this.addItem(client.sessionId, recipe.result, recipe.resultQty);
      this.syncInventory(client);
      client.send('toast', `Crafted ${ITEMS[recipe.result].name}!`);

      if (recipe.result === 'escape_beacon' && this.state.storyChapter < 5) {
        this.state.storyChapter = 5;
      }
    });

    this.onMessage('place_building', (client, data: { type: string; x: number; y: number; z: number; rotation: number }) => {
      const inv = this.inventories.get(client.sessionId);
      if (!inv || (inv.get(data.type as ItemId) || 0) < 1) return;

      inv.set(data.type as ItemId, (inv.get(data.type as ItemId) || 0) - 1);
      this.syncInventory(client);

      const b = new BuildingState();
      b.id = 'bld_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
      b.type = data.type;
      b.x = data.x;
      b.y = data.y;
      b.z = data.z;
      b.rotation = data.rotation;
      b.ownerId = client.sessionId;
      this.state.buildings.set(b.id, b);

      if (data.type === 'campfire' && this.state.storyChapter === 1) {
        this.state.storyChapter = 2;
      }
    });

    this.onMessage('use_item', (client, data: { item: ItemId }) => {
      const p = this.state.players.get(client.sessionId);
      if (!p || p.downed) return;
      const def = ITEMS[data.item];
      if (!def) return;

      if (data.item === 'water' && p.y <= WATER_LEVEL + 0.6) {
        p.thirst = Math.min(100, p.thirst + 30);
        return;
      }

      const inv = this.inventories.get(client.sessionId);
      if (!inv || (inv.get(data.item) || 0) < 1) return;
      inv.set(data.item, (inv.get(data.item) || 0) - 1);
      this.syncInventory(client);

      p.hunger = Math.min(100, p.hunger + (def.hungerRestore || 0));
      p.thirst = Math.min(100, p.thirst + (def.thirstRestore || 0));
      p.health = Math.min(100, p.health + (def.healthRestore || 0));
    });

    this.onMessage('attack', (client, data: { enemyId: string }) => {
      const p = this.state.players.get(client.sessionId);
      const enemy = this.state.enemies.get(data.enemyId);
      if (!p || !enemy || p.downed) return;
      if (Math.hypot(p.x - enemy.x, p.z - enemy.z) > 4.5) return;

      enemy.hp -= 15;
      if (enemy.hp <= 0) {
        this.state.enemies.delete(data.enemyId);
        this.addItem(client.sessionId, 'meat', 2);
        this.syncInventory(client);
        client.send('toast', '+2 Raw Meat');
      }
    });

    this.onMessage('revive_partner', (client) => {
      const p = this.state.players.get(client.sessionId);
      if (!p || p.downed) return;
      this.state.players.forEach((other, id) => {
        if (id !== client.sessionId && other.downed) {
          if (Math.hypot(p.x - other.x, p.z - other.z) < 4.5) {
            other.downed = false;
            other.health = 50;
            this.broadcast('toast', `${other.name} was revived!`);
          }
        }
      });
    });

    this.onMessage('activate_escape', () => {
      this.broadcast('victory');
    });
  }

  onJoin(client: Client, options: { playerName?: string; color?: string }) {
    const p = new PlayerState();
    p.id = client.sessionId;
    p.name = options.playerName || `Survivor ${this.clients.length}`;
    p.color = options.color || '#38bdf8';
    p.x = this.clients.length === 1 ? -2 : 2;
    p.z = 18;
    p.y = getTerrainHeight(p.x, p.z);
    this.state.players.set(client.sessionId, p);

    const inv = new Map<ItemId, number>();
    inv.set('berries', 3);
    inv.set('water', 1);
    this.inventories.set(client.sessionId, inv);
    this.syncInventory(client);
  }

  async onLeave(client: Client, consented: boolean) {
    try {
      if (!consented) {
        await this.allowReconnection(client, 60);
      } else {
        this.state.players.delete(client.sessionId);
        this.inventories.delete(client.sessionId);
      }
    } catch {
      this.state.players.delete(client.sessionId);
      this.inventories.delete(client.sessionId);
    }
  }

  private addItem(sessionId: string, item: ItemId, qty: number) {
    const inv = this.inventories.get(sessionId);
    if (!inv) return;
    inv.set(item, (inv.get(item) || 0) + qty);
  }

  private syncInventory(client: Client) {
    const inv = this.inventories.get(client.sessionId);
    if (!inv) return;
    const arr: { item: ItemId; qty: number }[] = [];
    inv.forEach((qty, item) => {
      if (qty > 0) arr.push({ item, qty });
    });
    client.send('inventory_sync', arr);
  }

  private populateWorld() {
    for (let i = 0; i < 70; i++) {
      const angle = (i / 70) * Math.PI * 2 + (i % 5);
      const r = 12 + ((i * 17) % 85);
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const y = getTerrainHeight(x, z);
      if (y <= WATER_LEVEL + 0.3) continue;

      const types = ['tree', 'tree', 'rock', 'bush', 'herb', 'mineral', 'crate'];
      const res = new ResourceState();
      res.id = `res_${i}`;
      res.type = types[i % types.length];
      res.x = x;
      res.y = y;
      res.z = z;
      res.hp = 3;
      res.maxHp = 3;
      this.state.resources.set(res.id, res);
    }

    const enemyTypes = ['deer', 'wolf', 'boar', 'deer', 'wolf'];
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const x = Math.cos(angle) * 45;
      const z = Math.sin(angle) * 45;
      const e = new EnemyState();
      e.id = `enemy_${i}`;
      e.type = enemyTypes[i % enemyTypes.length];
      e.x = x;
      e.z = z;
      e.y = getTerrainHeight(x, z);
      e.hp = 30;
      e.maxHp = 30;
      this.state.enemies.set(e.id, e);
    }
  }

  private update(deltaTimeMs: number) {
    const dt = deltaTimeMs / 1000;

    // Day/Night cycle
    this.state.timeOfDay += dt * 0.08;
    if (this.state.timeOfDay >= 24) {
      this.state.timeOfDay -= 24;
      this.state.dayCount += 1;
    }

    // Player survival stats
    this.state.players.forEach((p) => {
      if (p.downed) return;
      p.hunger = Math.max(0, p.hunger - 0.3 * dt);
      p.thirst = Math.max(0, p.thirst - 0.45 * dt);
      if (p.hunger <= 0 || p.thirst <= 0) {
        p.health = Math.max(0, p.health - 1.2 * dt);
      }
      if (p.health <= 0) {
        p.downed = true;
      }
    });

    // Simple Enemy AI
    const isNight = this.state.timeOfDay < 6 || this.state.timeOfDay > 19.5;
    this.state.enemies.forEach((e) => {
      let nearestPlayer: PlayerState | null = null;
      let nearestDist = 18;
      this.state.players.forEach((p) => {
        if (p.downed) return;
        const d = Math.hypot(p.x - e.x, p.z - e.z);
        if (d < nearestDist) {
          nearestDist = d;
          nearestPlayer = p;
        }
      });

      if (nearestPlayer && (e.type === 'wolf' || e.type === 'boar' || isNight)) {
        const target = nearestPlayer as PlayerState;
        const dx = target.x - e.x;
        const dz = target.z - e.z;
        const dist = Math.hypot(dx, dz);
        e.rotation = Math.atan2(dx, dz);
        if (dist > 1.8) {
          e.state = 'chase';
          e.x += (dx / dist) * 3.2 * dt;
          e.z += (dz / dist) * 3.2 * dt;
          e.y = getTerrainHeight(e.x, e.z);
        } else {
          e.state = 'attack';
          target.health = Math.max(0, target.health - 4 * dt);
          if (target.health <= 0) target.downed = true;
        }
      } else {
        e.state = 'patrol';
      }
    });
  }
}
