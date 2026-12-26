import React, { useState } from 'react';
import { useGameStore, WorldResource } from './store/useGameStore';
import { GameScene } from './game/GameScene';
import { GameHUD } from './components/GameHUD';
import { MobileControls } from './components/MobileControls';
import { Modals } from './components/Modals';
import { colyseusManager } from './network/colyseusClient';
import { getTerrainHeight, WATER_LEVEL } from '@shared/worldGen';
import { ITEMS, RECIPES } from '@shared/items';
import { ItemId } from '@shared/types';
import { t } from './utils/i18n';
import { soundEngine } from './utils/audio';

const COLORS = ['#38bdf8', '#f43f5e', '#10b981', '#f59e0b', '#a855f7'];

function generateOfflineResources(): WorldResource[] {
  const list: WorldResource[] = [];
  for (let i = 0; i < 65; i++) {
    const angle = (i / 65) * Math.PI * 2 + (i % 5);
    const r = 12 + ((i * 17) % 85);
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    const y = getTerrainHeight(x, z);
    if (y <= WATER_LEVEL + 0.3) continue;
    const types: WorldResource['type'][] = ['tree', 'tree', 'rock', 'bush', 'herb', 'mineral'];
    const type = types[i % types.length];
    list.push({ id: `res_${i}`, type, x, y, z, hp: 3, maxHp: 3 });
  }
  return list;
}

export function App() {
  const screen = useGameStore((s) => s.screen);
  const setScreen = useGameStore((s) => s.setScreen);
  const language = useGameStore((s) => s.language);
  const setLanguage = useGameStore((s) => s.setLanguage);
  const playerName = useGameStore((s) => s.playerName);
  const setPlayerName = useGameStore((s) => s.setPlayerName);
  const playerColor = useGameStore((s) => s.playerColor);
  const setPlayerColor = useGameStore((s) => s.setPlayerColor);
  const roomCode = useGameStore((s) => s.roomCode);
  const partner = useGameStore((s) => s.partner);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const [joinCode, setJoinCode] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const startSolo = () => {
    const store = useGameStore.getState();
    store.setIsOfflineSolo(true);
    store.setIsConnected(false);
    store.setResources(generateOfflineResources());
    store.setScreen('playing');
  };

  const handleCreateWorld = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      await colyseusManager.createPrivateWorld(playerName, playerColor);
      setScreen('lobby');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not connect to multiplayer server.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinWorld = async () => {
    if (!joinCode.trim()) return;
    setErrorMsg(null);
    setLoading(true);
    try {
      await colyseusManager.joinPrivateWorld(joinCode, playerName, playerColor);
      setScreen('lobby');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not join world.');
    } finally {
      setLoading(false);
    }
  };

  const handleGather = () => {
    const state = useGameStore.getState();
    const [px, , pz] = state.playerPos;
    let closest: WorldResource | null = null;
    let minDist = 4.2;
    for (const r of state.resources) {
      const d = Math.hypot(r.x - px, r.z - pz);
      if (d < minDist) {
        minDist = d;
        closest = r;
      }
    }
    if (!closest) {
      state.showToast('Move closer to a tree, rock, bush, or crate.');
      return;
    }

    if (closest.type === 'tree') soundEngine.playChop();
    else if (closest.type === 'rock' || closest.type === 'mineral') soundEngine.playMine();
    else soundEngine.playGather();

    if (state.isOfflineSolo) {
      const rewardMap: Record<WorldResource['type'], ItemId> = {
        tree: 'wood',
        rock: 'stone',
        bush: 'berries',
        herb: 'medicinal_herb',
        mineral: 'rare_mineral',
        crate: 'fiber',
      };
      const item = rewardMap[closest.type];
      state.addItem(item, 2);
      state.showToast(`+2 ${ITEMS[item].name}`);
      state.setResources(state.resources.filter((r) => r.id !== closest!.id));
    } else {
      colyseusManager.sendGather(closest.id);
    }
  };

  const handleAttack = () => {
    const state = useGameStore.getState();
    const [px, , pz] = state.playerPos;
    const target = state.enemies.find((e) => Math.hypot(e.x - px, e.z - pz) < 4.0);
    soundEngine.playHit();
    if (target && !state.isOfflineSolo) {
      colyseusManager.sendAttack(target.id);
    }
  };

  const handleInteract = () => {
    const state = useGameStore.getState();
    const [px, py, pz] = state.playerPos;

    // Revive downed partner
    if (state.partner && state.partner.downed) {
      const d = Math.hypot(state.partner.x - px, state.partner.z - pz);
      if (d < 4.0) {
        if (!state.isOfflineSolo) colyseusManager.sendRevive();
        state.showToast('Reviving partner...');
        return;
      }
    }

    // Activate Escape Beacon if nearby
    const beacon = state.buildings.find(
      (b) => b.type === 'escape_beacon' && Math.hypot(b.x - px, b.z - pz) < 4.5
    );
    if (beacon) {
      if (state.isOfflineSolo) setScreen('victory');
      else colyseusManager.sendActivateEscape();
      return;
    }

    // Drink water if near river/ocean
    if (py <= WATER_LEVEL + 0.5) {
      if (state.isOfflineSolo) {
        state.setStats({ thirst: Math.min(100, state.thirst + 30) });
        state.showToast('Drank fresh water (+30 Thirst)');
      } else {
        colyseusManager.sendUseItem('water');
      }
    }
  };

  const handleCraft = (recipeId: string) => {
    const state = useGameStore.getState();
    soundEngine.playCraft();
    if (state.isOfflineSolo) {
      const recipe = RECIPES.find((r) => r.id === recipeId);
      if (!recipe) return;
      for (const ing of recipe.ingredients) {
        state.removeItem(ing.item, ing.qty);
      }
      state.addItem(recipe.result, recipe.resultQty);
      state.showToast(`Crafted ${ITEMS[recipe.result].name}!`);
    } else {
      colyseusManager.sendCraft(recipeId);
    }
  };

  const handleUseItem = (item: ItemId) => {
    const state = useGameStore.getState();
    const def = ITEMS[item];
    if (!def) return;
    if (def.category === 'tool') {
      state.setEquippedTool(item);
      state.showToast(`Equipped ${def.name}`);
      state.setActiveModal('none');
      return;
    }
    if (state.isOfflineSolo) {
      if (state.removeItem(item, 1)) {
        state.setStats({
          hunger: Math.min(100, state.hunger + (def.hungerRestore || 0)),
          thirst: Math.min(100, state.thirst + (def.thirstRestore || 0)),
          health: Math.min(100, state.health + (def.healthRestore || 0)),
        });
        state.showToast(`Used ${def.name}`);
      }
    } else {
      colyseusManager.sendUseItem(item);
    }
  };

  const handlePlaceBuilding = () => {
    const state = useGameStore.getState();
    if (!state.placingBuilding) return;
    const [px, , pz] = state.playerPos;
    const bx = px + Math.sin(state.playerRot) * 3.2;
    const bz = pz + Math.cos(state.playerRot) * 3.2;
    const by = getTerrainHeight(bx, bz);

    if (state.isOfflineSolo) {
      state.removeItem(state.placingBuilding, 1);
      state.addBuilding({
        id: 'bld_' + Date.now(),
        type: state.placingBuilding,
        x: bx,
        y: by,
        z: bz,
        rotation: state.buildingRotation,
        ownerId: 'solo',
      });
      state.setPlacingBuilding(null);
      soundEngine.playCraft();
    } else {
      colyseusManager.sendPlaceBuilding(state.placingBuilding, bx, by, bz, state.buildingRotation);
      state.setPlacingBuilding(null);
    }
  };

  if (screen === 'playing') {
    return (
      <div className="relative w-full h-full bg-slate-950 overflow-hidden">
        <GameScene
          onSyncMove={
            useGameStore.getState().isOfflineSolo
              ? undefined
              : (x, y, z, r, a) => colyseusManager.sendMove(x, y, z, r, a)
          }
        />
        <GameHUD />
        <MobileControls
          onGather={handleGather}
          onAttack={handleAttack}
          onInteract={handleInteract}
          onPlaceBuilding={handlePlaceBuilding}
        />
        <Modals onCraft={handleCraft} onUseItem={handleUseItem} />
      </div>
    );
  }

  if (screen === 'victory') {
    return (
      <div className="w-full h-full bg-gradient-to-b from-emerald-950 to-slate-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="text-6xl mb-4">🚁</div>
        <h1 className="text-3xl font-black text-emerald-400 mb-2">
          {t(language, 'escapeVictory')}
        </h1>
        <button
          onClick={() => {
            colyseusManager.leave();
            setScreen('menu');
          }}
          className="mt-6 px-6 py-3 rounded-xl bg-emerald-600 text-white font-bold"
        >
          Back to Menu
        </button>
      </div>
    );
  }

  if (screen === 'lobby') {
    return (
      <div className="w-full h-full bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 flex items-center justify-center p-4">
        <div className="bg-slate-900/90 border border-white/15 rounded-2xl p-6 w-full max-w-md space-y-5 shadow-2xl">
          <h2 className="text-2xl font-black text-white text-center">{t(language, 'lobby')}</h2>

          <div className="bg-slate-800/80 border border-sky-500/30 rounded-xl p-4 text-center">
            <div className="text-xs text-slate-400 uppercase font-bold">{t(language, 'inviteCode')}</div>
            <div className="text-3xl font-mono font-black text-sky-400 tracking-widest mt-1">{roomCode}</div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between bg-slate-800/60 p-3 rounded-xl border border-white/10">
              <span className="font-bold text-white">{playerName}</span>
              <span className="text-xs px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                {t(language, 'ready')}
              </span>
            </div>
            <div className="flex items-center justify-between bg-slate-800/60 p-3 rounded-xl border border-white/10">
              <span className="font-bold text-white">{partner ? partner.name : t(language, 'player2')}</span>
              <span
                className={`text-xs px-2 py-1 rounded font-bold ${
                  partner ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {partner ? t(language, 'ready') : t(language, 'waitingPartner')}
              </span>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => {
                colyseusManager.leave();
                setScreen('menu');
              }}
              className="flex-1 py-3 rounded-xl bg-slate-800 text-slate-300 font-bold"
            >
              {t(language, 'leaveLobby')}
            </button>
            <button
              onClick={() => colyseusManager.sendStartGame()}
              className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-lg"
            >
              {t(language, 'startGame')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main Menu
  return (
    <div className="w-full h-full bg-gradient-to-br from-slate-950 via-emerald-950/40 to-slate-950 flex items-center justify-center p-4">
      <div className="bg-slate-900/85 backdrop-blur-xl border border-white/15 rounded-3xl p-6 sm:p-8 w-full max-w-md space-y-5 shadow-2xl">
        <div className="text-center">
          <h1 className="text-4xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-emerald-400">
            {t(language, 'title')}
          </h1>
          <p className="text-xs text-slate-400 mt-1">{t(language, 'subtitle')}</p>
        </div>

        {/* Survivor Name & Color */}
        <div className="space-y-2">
          <input
            type="text"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder={t(language, 'enterName')}
            className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white text-sm focus:outline-none focus:border-sky-500"
          />
          <div className="flex items-center justify-between px-1">
            <span className="text-xs text-slate-400 font-semibold">{t(language, 'character')}:</span>
            <div className="flex gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setPlayerColor(c)}
                  className={`w-6 h-6 rounded-full border-2 ${
                    playerColor === c ? 'border-white scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs text-center">
            {errorMsg}
          </div>
        )}

        <div className="space-y-2.5">
          <button
            disabled={loading}
            onClick={handleCreateWorld}
            className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold shadow-lg active:scale-98"
          >
            {loading ? t(language, 'connecting') : t(language, 'createWorld')}
          </button>

          <div className="flex gap-2">
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              placeholder={t(language, 'enterCode')}
              className="flex-1 px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white text-sm uppercase"
            />
            <button
              disabled={loading}
              onClick={handleJoinWorld}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm"
            >
              {t(language, 'joinWorld')}
            </button>
          </div>

          <button
            onClick={startSolo}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm border border-white/10"
          >
            {t(language, 'playSolo')}
          </button>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/10">
          <button
            onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
            className="text-xs font-bold text-sky-400 hover:underline"
          >
            {language === 'en' ? 'العربية' : 'English'}
          </button>
          <button
            onClick={() => setActiveModal('settings')}
            className="text-xs font-bold text-slate-400 hover:text-white"
          >
            {t(language, 'settings')}
          </button>
        </div>
      </div>
      <Modals onCraft={handleCraft} onUseItem={handleUseItem} />
    </div>
  );
}

export default App;
