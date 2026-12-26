import { create } from 'zustand';
import {
  BuildingType,
  GraphicsQuality,
  ItemId,
  Language,
  PlayerAnimState,
  WeatherType,
} from '@shared/types';

export interface InventorySlot {
  item: ItemId;
  qty: number;
}

export interface WorldBuilding {
  id: string;
  type: BuildingType;
  x: number;
  y: number;
  z: number;
  rotation: number;
  ownerId: string;
}

export interface WorldResource {
  id: string;
  type: 'tree' | 'rock' | 'bush' | 'herb' | 'mineral' | 'crate';
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
}

export interface WorldEnemy {
  id: string;
  type: 'deer' | 'wolf' | 'boar' | 'shadow_stalker';
  x: number;
  y: number;
  z: number;
  rotation: number;
  hp: number;
  maxHp: number;
  state: 'patrol' | 'chase' | 'attack' | 'flee';
}

export interface RemotePlayer {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  rotation: number;
  animState: PlayerAnimState;
  health: number;
  downed: boolean;
  color: string;
}

interface GameState {
  screen: 'menu' | 'lobby' | 'playing' | 'victory';
  setScreen: (screen: 'menu' | 'lobby' | 'playing' | 'victory') => void;

  // Localization & Settings
  language: Language;
  setLanguage: (lang: Language) => void;
  graphicsQuality: GraphicsQuality;
  setGraphicsQuality: (q: GraphicsQuality) => void;
  cameraSensitivity: number;
  setCameraSensitivity: (v: number) => void;
  soundEnabled: boolean;
  setSoundEnabled: (v: boolean) => void;

  // Auth & Multiplayer
  playerName: string;
  setPlayerName: (name: string) => void;
  playerColor: string;
  setPlayerColor: (c: string) => void;
  roomCode: string;
  setRoomCode: (code: string) => void;
  isConnected: boolean;
  setIsConnected: (v: boolean) => void;
  isOfflineSolo: boolean;
  setIsOfflineSolo: (v: boolean) => void;
  partner: RemotePlayer | null;
  setPartner: (p: RemotePlayer | null) => void;

  // Local Player Stats
  health: number;
  maxHealth: number;
  hunger: number;
  thirst: number;
  stamina: number;
  temperature: number;
  downed: boolean;
  reviveProgress: number;
  setStats: (partial: Partial<Pick<GameState, 'health' | 'hunger' | 'thirst' | 'stamina' | 'temperature' | 'downed' | 'reviveProgress'>>) => void;

  // Player Transform & Anim
  playerPos: [number, number, number];
  setPlayerPos: (pos: [number, number, number]) => void;
  playerRot: number;
  setPlayerRot: (rot: number) => void;
  animState: PlayerAnimState;
  setAnimState: (anim: PlayerAnimState) => void;
  equippedTool: ItemId | null;
  setEquippedTool: (tool: ItemId | null) => void;

  // Inventory & Building
  inventory: InventorySlot[];
  addItem: (item: ItemId, qty: number) => void;
  removeItem: (item: ItemId, qty: number) => boolean;
  setInventory: (inv: InventorySlot[]) => void;

  placingBuilding: BuildingType | null;
  setPlacingBuilding: (b: BuildingType | null) => void;
  buildingRotation: number;
  rotateBuilding: () => void;

  // World State
  timeOfDay: number; // 0..24
  dayCount: number;
  weather: WeatherType;
  setWorldTime: (timeOfDay: number, dayCount: number, weather: WeatherType) => void;

  buildings: WorldBuilding[];
  setBuildings: (b: WorldBuilding[]) => void;
  addBuilding: (b: WorldBuilding) => void;

  resources: WorldResource[];
  setResources: (r: WorldResource[]) => void;

  enemies: WorldEnemy[];
  setEnemies: (e: WorldEnemy[]) => void;

  // Story
  storyChapter: number;
  storyProgress: Record<string, number>;
  setStory: (chapter: number, progress: Record<string, number>) => void;

  // UI Modals
  activeModal: 'none' | 'inventory' | 'crafting' | 'settings' | 'map';
  setActiveModal: (m: 'none' | 'inventory' | 'crafting' | 'settings' | 'map') => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Mobile Controls
  joystick: { x: number; y: number };
  setJoystick: (x: number, y: number) => void;
  isSprinting: boolean;
  setIsSprinting: (v: boolean) => void;
  isCrouching: boolean;
  setIsCrouching: (v: boolean) => void;
  jumpRequested: boolean;
  requestJump: () => void;
  clearJump: () => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  screen: 'menu',
  setScreen: (screen) => set({ screen }),

  language: 'en',
  setLanguage: (language) => set({ language }),
  graphicsQuality: 'medium',
  setGraphicsQuality: (graphicsQuality) => set({ graphicsQuality }),
  cameraSensitivity: 1.0,
  setCameraSensitivity: (cameraSensitivity) => set({ cameraSensitivity }),
  soundEnabled: true,
  setSoundEnabled: (soundEnabled) => set({ soundEnabled }),

  playerName: 'Survivor 1',
  setPlayerName: (playerName) => set({ playerName }),
  playerColor: '#38bdf8',
  setPlayerColor: (playerColor) => set({ playerColor }),
  roomCode: '',
  setRoomCode: (roomCode) => set({ roomCode }),
  isConnected: false,
  setIsConnected: (isConnected) => set({ isConnected }),
  isOfflineSolo: false,
  setIsOfflineSolo: (isOfflineSolo) => set({ isOfflineSolo }),
  partner: null,
  setPartner: (partner) => set({ partner }),

  health: 100,
  maxHealth: 100,
  hunger: 100,
  thirst: 100,
  stamina: 100,
  temperature: 24,
  downed: false,
  reviveProgress: 0,
  setStats: (partial) => set(partial),

  playerPos: [0, 3, 18],
  setPlayerPos: (playerPos) => set({ playerPos }),
  playerRot: 0,
  setPlayerRot: (playerRot) => set({ playerRot }),
  animState: 'idle',
  setAnimState: (animState) => set({ animState }),
  equippedTool: null,
  setEquippedTool: (equippedTool) => set({ equippedTool }),

  inventory: [
    { item: 'berries', qty: 3 },
    { item: 'water', qty: 1 },
  ],
  addItem: (item, qty) =>
    set((state) => {
      const existing = state.inventory.find((s) => s.item === item);
      if (existing) {
        return {
          inventory: state.inventory.map((s) =>
            s.item === item ? { ...s, qty: s.qty + qty } : s
          ),
        };
      }
      return { inventory: [...state.inventory, { item, qty }] };
    }),
  removeItem: (item, qty) => {
    const state = get();
    const existing = state.inventory.find((s) => s.item === item);
    if (!existing || existing.qty < qty) return false;
    set({
      inventory: state.inventory
        .map((s) => (s.item === item ? { ...s, qty: s.qty - qty } : s))
        .filter((s) => s.qty > 0),
    });
    return true;
  },
  setInventory: (inventory) => set({ inventory }),

  placingBuilding: null,
  setPlacingBuilding: (placingBuilding) => set({ placingBuilding }),
  buildingRotation: 0,
  rotateBuilding: () =>
    set((s) => ({ buildingRotation: (s.buildingRotation + Math.PI / 2) % (Math.PI * 2) })),

  timeOfDay: 9.0,
  dayCount: 1,
  weather: 'clear',
  setWorldTime: (timeOfDay, dayCount, weather) => set({ timeOfDay, dayCount, weather }),

  buildings: [],
  setBuildings: (buildings) => set({ buildings }),
  addBuilding: (b) => set((s) => ({ buildings: [...s.buildings, b] })),

  resources: [],
  setResources: (resources) => set({ resources }),

  enemies: [],
  setEnemies: (enemies) => set({ enemies }),

  storyChapter: 1,
  storyProgress: {},
  setStory: (storyChapter, storyProgress) => set({ storyChapter, storyProgress }),

  activeModal: 'none',
  setActiveModal: (activeModal) => set({ activeModal }),
  toastMessage: null,
  showToast: (msg) => {
    set({ toastMessage: msg });
    setTimeout(() => {
      if (get().toastMessage === msg) set({ toastMessage: null });
    }, 3000);
  },

  joystick: { x: 0, y: 0 },
  setJoystick: (x, y) => set({ joystick: { x, y } }),
  isSprinting: false,
  setIsSprinting: (isSprinting) => set({ isSprinting }),
  isCrouching: false,
  setIsCrouching: (isCrouching) => set({ isCrouching }),
  jumpRequested: false,
  requestJump: () => set({ jumpRequested: true }),
  clearJump: () => set({ jumpRequested: false }),
}));
