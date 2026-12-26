import React from 'react';
import { Backpack, Hammer, Settings, Sun, Moon, CloudRain } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { STORY_CHAPTERS } from '@shared/items';
import { t } from '../utils/i18n';

export const GameHUD: React.FC = () => {
  const language = useGameStore((s) => s.language);
  const health = useGameStore((s) => s.health);
  const hunger = useGameStore((s) => s.hunger);
  const thirst = useGameStore((s) => s.thirst);
  const stamina = useGameStore((s) => s.stamina);
  const temperature = useGameStore((s) => s.temperature);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const dayCount = useGameStore((s) => s.dayCount);
  const weather = useGameStore((s) => s.weather);
  const downed = useGameStore((s) => s.downed);
  const partner = useGameStore((s) => s.partner);
  const storyChapter = useGameStore((s) => s.storyChapter);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const toastMessage = useGameStore((s) => s.toastMessage);
  const playerPos = useGameStore((s) => s.playerPos);

  const chapter = STORY_CHAPTERS.find((c) => c.id === storyChapter) || STORY_CHAPTERS[0];
  const isNight = timeOfDay < 6 || timeOfDay > 19.5;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-2">
        {/* Left: Survival Stats */}
        <div className="pointer-events-auto bg-slate-950/70 backdrop-blur-md border border-white/15 rounded-xl p-2.5 w-48 sm:w-56 space-y-1.5 shadow-xl">
          <StatBar label={t(language, 'health')} value={health} color="bg-rose-500" />
          <StatBar label={t(language, 'hunger')} value={hunger} color="bg-amber-500" />
          <StatBar label={t(language, 'thirst')} value={thirst} color="bg-sky-400" />
          <StatBar label={t(language, 'stamina')} value={stamina} color="bg-emerald-400" />
          <div className="flex justify-between text-[11px] text-slate-300 pt-0.5">
            <span>{t(language, 'temp')}: {Math.round(temperature)}°C</span>
            <span>
              {t(language, 'day')} {dayCount} • {Math.floor(timeOfDay)}:00
            </span>
          </div>
        </div>

        {/* Center: Story Objective */}
        <div className="hidden md:flex flex-col items-center bg-slate-950/70 backdrop-blur-md border border-white/15 rounded-xl px-4 py-2 max-w-md text-center shadow-xl">
          <div className="text-xs font-bold text-amber-400 uppercase tracking-wider">
            {language === 'ar' ? chapter.titleAr : chapter.title}
          </div>
          <div className="text-xs text-slate-200 mt-0.5">
            {language === 'ar' ? chapter.descriptionAr : chapter.description}
          </div>
        </div>

        {/* Right: Mini-map / Weather / Menu Buttons */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5 bg-slate-950/70 backdrop-blur-md border border-white/15 rounded-xl px-2.5 py-1.5">
            {weather === 'rain' || weather === 'storm' ? (
              <CloudRain className="w-4 h-4 text-sky-400" />
            ) : isNight ? (
              <Moon className="w-4 h-4 text-indigo-300" />
            ) : (
              <Sun className="w-4 h-4 text-amber-400" />
            )}
            <span className="text-xs font-mono text-slate-200">
              {Math.round(playerPos[0])}, {Math.round(playerPos[2])}
            </span>
          </div>

          <div className="flex gap-1.5">
            <button
              onClick={() => setActiveModal('inventory')}
              className="p-2.5 rounded-xl bg-slate-950/75 border border-white/15 text-white hover:bg-slate-800 active:scale-95"
              title={t(language, 'inventory')}
            >
              <Backpack className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveModal('crafting')}
              className="p-2.5 rounded-xl bg-slate-950/75 border border-white/15 text-white hover:bg-slate-800 active:scale-95"
              title={t(language, 'crafting')}
            >
              <Hammer className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveModal('settings')}
              className="p-2.5 rounded-xl bg-slate-950/75 border border-white/15 text-white hover:bg-slate-800 active:scale-95"
              title={t(language, 'settings')}
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>

          {partner && (
            <div className="bg-slate-950/70 backdrop-blur-md border border-white/15 rounded-lg px-2.5 py-1 text-xs text-slate-200">
              🤝 {partner.name}: {Math.round(partner.health)} HP {partner.downed ? '🆘' : ''}
            </div>
          )}
        </div>
      </div>

      {/* Center Alerts */}
      <div className="flex flex-col items-center gap-2 mb-24">
        {downed && (
          <div className="px-4 py-2 rounded-xl bg-rose-600/90 text-white font-bold text-sm animate-pulse shadow-lg">
            {t(language, 'downedMsg')}
          </div>
        )}
        {toastMessage && (
          <div className="px-4 py-2 rounded-xl bg-slate-900/90 border border-white/20 text-white text-sm font-medium shadow-lg">
            {toastMessage}
          </div>
        )}
      </div>
    </div>
  );
};

const StatBar: React.FC<{ label: string; value: number; color: string }> = ({
  label,
  value,
  color,
}) => (
  <div className="space-y-0.5">
    <div className="flex justify-between text-[10px] font-semibold text-slate-200">
      <span>{label}</span>
      <span>{Math.round(value)}%</span>
    </div>
    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
      <div
        className={`h-full ${color} transition-all duration-200`}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  </div>
);
