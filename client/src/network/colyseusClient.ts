/// <reference types="vite/client" />
import { Client, Room } from 'colyseus.js';
import { useGameStore } from '../store/useGameStore';
import { BuildingType, ItemId, PlayerAnimState, WeatherType } from '@shared/types';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'ws://localhost:2567';

class ColyseusManager {
  private client: Client;
  private room: Room | null = null;

  constructor() {
    this.client = new Client(SERVER_URL);
  }

  async createPrivateWorld(playerName: string, color: string): Promise<string> {
    const code = 'DUO-' + Math.floor(1000 + Math.random() * 9000);
    this.room = await this.client.create('duo_world', {
      roomCode: code,
      playerName,
      color,
    });
    this.bindRoomEvents();
    useGameStore.getState().setRoomCode(code);
    useGameStore.getState().setIsConnected(true);
    useGameStore.getState().setIsOfflineSolo(false);
    return code;
  }

  async joinPrivateWorld(roomCode: string, playerName: string, color: string): Promise<void> {
    const code = roomCode.trim().toUpperCase();
    this.room = await this.client.join('duo_world', {
      roomCode: code,
      playerName,
      color,
    });
    this.bindRoomEvents();
    useGameStore.getState().setRoomCode(code);
    useGameStore.getState().setIsConnected(true);
    useGameStore.getState().setIsOfflineSolo(false);
  }

  private bindRoomEvents() {
    if (!this.room) return;
    const room = this.room;

    room.onStateChange((state: any) => {
      const store = useGameStore.getState();

      // Sync world time & weather
      store.setWorldTime(state.timeOfDay ?? 9, state.dayCount ?? 1, (state.weather as WeatherType) ?? 'clear');
      store.setStory(state.storyChapter ?? 1, {});

      // Sync players
      if (state.players) {
        let foundPartner = false;
        state.players.forEach((p: any, sessionId: string) => {
          if (sessionId === room.sessionId) {
            store.setStats({
              health: p.health,
              hunger: p.hunger,
              thirst: p.thirst,
              stamina: p.stamina,
              temperature: p.temperature,
              downed: p.downed,
            });
          } else {
            foundPartner = true;
            store.setPartner({
              id: sessionId,
              name: p.name,
              x: p.x,
              y: p.y,
              z: p.z,
              rotation: p.rotation,
              animState: p.animState as PlayerAnimState,
              health: p.health,
              downed: p.downed,
              color: p.color,
            });
          }
        });
        if (!foundPartner) store.setPartner(null);
      }

      // Sync buildings
      if (state.buildings) {
        const bList: any[] = [];
        state.buildings.forEach((b: any, id: string) => {
          bList.push({
            id,
            type: b.type as BuildingType,
            x: b.x,
            y: b.y,
            z: b.z,
            rotation: b.rotation,
            ownerId: b.ownerId,
          });
        });
        store.setBuildings(bList);
      }

      // Sync resources
      if (state.resources) {
        const rList: any[] = [];
        state.resources.forEach((r: any, id: string) => {
          rList.push({
            id,
            type: r.type,
            x: r.x,
            y: r.y,
            z: r.z,
            hp: r.hp,
            maxHp: r.maxHp,
          });
        });
        store.setResources(rList);
      }

      // Sync enemies
      if (state.enemies) {
        const eList: any[] = [];
        state.enemies.forEach((e: any, id: string) => {
          eList.push({
            id,
            type: e.type,
            x: e.x,
            y: e.y,
            z: e.z,
            rotation: e.rotation,
            hp: e.hp,
            maxHp: e.maxHp,
            state: e.state,
          });
        });
        store.setEnemies(eList);
      }
    });

    room.onMessage('start_game', () => {
      useGameStore.getState().setScreen('playing');
    });

    room.onMessage('inventory_sync', (inv: { item: ItemId; qty: number }[]) => {
      useGameStore.getState().setInventory(inv);
    });

    room.onMessage('toast', (msg: string) => {
      useGameStore.getState().showToast(msg);
    });

    room.onMessage('victory', () => {
      useGameStore.getState().setScreen('victory');
    });

    room.onLeave(() => {
      useGameStore.getState().setIsConnected(false);
    });
  }

  sendMove(x: number, y: number, z: number, rotation: number, animState: string) {
    this.room?.send('move', { x, y, z, rotation, animState });
  }

  sendStartGame() {
    this.room?.send('start_game');
  }

  sendGather(resourceId: string) {
    this.room?.send('gather', { resourceId });
  }

  sendCraft(recipeId: string) {
    this.room?.send('craft', { recipeId });
  }

  sendPlaceBuilding(type: BuildingType, x: number, y: number, z: number, rotation: number) {
    this.room?.send('place_building', { type, x, y, z, rotation });
  }

  sendAttack(enemyId: string) {
    this.room?.send('attack', { enemyId });
  }

  sendUseItem(item: ItemId) {
    this.room?.send('use_item', { item });
  }

  sendRevive() {
    this.room?.send('revive_partner');
  }

  sendActivateEscape() {
    this.room?.send('activate_escape');
  }

  leave() {
    this.room?.leave();
    this.room = null;
    useGameStore.getState().setIsConnected(false);
    useGameStore.getState().setPartner(null);
  }
}

export const colyseusManager = new ColyseusManager();
