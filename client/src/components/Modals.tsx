import React from 'react';
import { X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { ITEMS, RECIPES } from '@shared/items';
import { BuildingType, GraphicsQuality, ItemId } from '@shared/types';
import { t } from '../utils/i18n';

interface ModalsProps {
  onCraft: (recipeId: string) => void;
  onUseItem: (item: ItemId) => void;
}

export const Modals: React.FC<ModalsProps> = ({ onCraft, onUseItem }) => {
  const activeModal = useGameStore((s) => s.activeModal);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const language = useGameStore((s) => s.language);
  const setLanguage = useGameStore((s) => s.setLanguage);
  const inventory = useGameStore((s) => s.inventory);
  const graphicsQuality = useGameStore((s) => s.graphicsQuality);
  const setGraphicsQuality = useGameStore((s) => s.setGraphicsQuality);
  const cameraSensitivity = useGameStore((s) => s.cameraSensitivity);
  const setCameraSensitivity = useGameStore((s) => s.setCameraSensitivity);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const setSoundEnabled = useGameStore((s) => s.setSoundEnabled);
  const setPlacingBuilding = useGameStore((s) => s.setPlacingBuilding);

  if (activeModal === 'none') return null;

  const getQty = (id: ItemId) => inventory.find((s) => s.item === id)?.qty || 0;

  return (
    <div className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-white/15 rounded-2xl w-full max-w-lg max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <h2 className="text-lg font-bold text-white">
            {activeModal === 'inventory' && t(language, 'inventory')}
            {activeModal === 'crafting' && t(language, 'crafting')}
            {activeModal === 'settings' && t(language, 'settings')}
          </h2>
          <button
            onClick={() => setActiveModal('none')}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-3">
          {activeModal === 'inventory' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {inventory.length === 0 && (
                <div className="col-span-full text-center text-slate-400 py-8 text-sm">
                  Inventory is empty. Gather wood, stone, and berries!
                </div>
              )}
              {inventory.map((slot) => {
                const def = ITEMS[slot.item];
                if (!def) return null;
                return (
                  <div
                    key={slot.item}
                    className="bg-slate-800/80 border border-white/10 rounded-xl p-3 flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-2xl">{def.icon}</span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-700 text-sky-300">
                        x{slot.qty}
                      </span>
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {language === 'ar' ? def.nameAr : def.name}
                      </div>
                      <div className="text-[11px] text-slate-400 line-clamp-2">
                        {language === 'ar' ? def.descriptionAr : def.description}
                      </div>
                    </div>
                    {(def.category === 'consumable' || def.category === 'tool' || def.category === 'building') && (
                      <button
                        onClick={() => {
                          if (def.category === 'building') {
                            setPlacingBuilding(def.id as BuildingType);
                            setActiveModal('none');
                          } else {
                            onUseItem(def.id);
                          }
                        }}
                        className="w-full py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold active:scale-95"
                      >
                        {def.category === 'building' ? t(language, 'place') : t(language, 'use')}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {activeModal === 'crafting' && (
            <div className="space-y-2.5">
              {RECIPES.map((recipe) => {
                const resDef = ITEMS[recipe.result];
                const canCraft = recipe.ingredients.every((ing) => getQty(ing.item) >= ing.qty);
                return (
                  <div
                    key={recipe.id}
                    className="bg-slate-800/80 border border-white/10 rounded-xl p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{resDef.icon}</span>
                      <div>
                        <div className="text-sm font-bold text-white">
                          {language === 'ar' ? resDef.nameAr : resDef.name}
                        </div>
                        <div className="flex flex-wrap gap-2 mt-1">
                          {recipe.ingredients.map((ing) => {
                            const have = getQty(ing.item);
                            const ok = have >= ing.qty;
                            return (
                              <span
                                key={ing.item}
                                className={`text-[11px] px-1.5 py-0.5 rounded ${
                                  ok ? 'bg-emerald-900/60 text-emerald-300' : 'bg-rose-900/50 text-rose-300'
                                }`}
                              >
                                {ITEMS[ing.item].icon} {have}/{ing.qty}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                    <button
                      disabled={!canCraft}
                      onClick={() => onCraft(recipe.id)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                        canCraft
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white active:scale-95'
                          : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {t(language, 'craft')}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {activeModal === 'settings' && (
            <div className="space-y-4 text-sm">
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">
                  {t(language, 'graphics')}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      onClick={() => setGraphicsQuality(q)}
                      className={`py-2 rounded-xl font-bold capitalize border ${
                        graphicsQuality === q
                          ? 'bg-sky-600 border-sky-400 text-white'
                          : 'bg-slate-800 border-white/10 text-slate-300'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">
                  {t(language, 'sensitivity')}: {cameraSensitivity.toFixed(1)}x
                </label>
                <input
                  type="range"
                  min="0.4"
                  max="2.5"
                  step="0.1"
                  value={cameraSensitivity}
                  onChange={(e) => setCameraSensitivity(parseFloat(e.target.value))}
                  className="w-full accent-sky-500"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-semibold">{t(language, 'language')}</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setLanguage('en')}
                    className={`px-3 py-1.5 rounded-lg font-bold ${
                      language === 'en' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    English
                  </button>
                  <button
                    onClick={() => setLanguage('ar')}
                    className={`px-3 py-1.5 rounded-lg font-bold ${
                      language === 'ar' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    العربية
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-semibold">{t(language, 'sound')}</span>
                <button
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className={`px-4 py-1.5 rounded-lg font-bold ${
                    soundEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  {soundEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
