import React, { useRef, useState } from 'react';
import { useGameStore } from '../store/useGameStore';

interface MobileControlsProps {
  onGather: () => void;
  onAttack: () => void;
  onInteract: () => void;
  onPlaceBuilding: () => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  onGather,
  onAttack,
  onInteract,
  onPlaceBuilding,
}) => {
  const setJoystick = useGameStore((s) => s.setJoystick);
  const requestJump = useGameStore((s) => s.requestJump);
  const isSprinting = useGameStore((s) => s.isSprinting);
  const setIsSprinting = useGameStore((s) => s.setIsSprinting);
  const isCrouching = useGameStore((s) => s.isCrouching);
  const setIsCrouching = useGameStore((s) => s.setIsCrouching);
  const placingBuilding = useGameStore((s) => s.placingBuilding);
  const setPlacingBuilding = useGameStore((s) => s.setPlacingBuilding);
  const rotateBuilding = useGameStore((s) => s.rotateBuilding);

  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const baseRef = useRef<HTMLDivElement>(null);
  const touchIdRef = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (touchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    touchIdRef.current = touch.identifier;
    updateJoystick(touch.clientX, touch.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === touchIdRef.current) {
        updateJoystick(touch.clientX, touch.clientY);
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === touchIdRef.current) {
        touchIdRef.current = null;
        setKnobPos({ x: 0, y: 0 });
        setJoystick(0, 0);
      }
    }
  };

  const updateJoystick = (clientX: number, clientY: number) => {
    if (!baseRef.current) return;
    const rect = baseRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width / 2 - 16;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    setKnobPos({ x: dx, y: dy });
    setJoystick(dx / maxR, dy / maxR);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex items-end justify-between p-4 sm:p-6">
      {/* Left: Virtual Movement Joystick */}
      <div
        ref={baseRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="pointer-events-auto relative h-28 w-28 sm:h-32 sm:w-32 rounded-full bg-slate-900/50 border-2 border-white/20 backdrop-blur-sm flex items-center justify-center touch-none"
      >
        <div
          className="h-12 w-12 rounded-full bg-sky-400/80 border-2 border-white shadow-lg"
          style={{ transform: `translate(${knobPos.x}px, ${knobPos.y}px)` }}
        />
      </div>

      {/* Right: Action Buttons */}
      <div className="pointer-events-auto flex flex-col items-end gap-2">
        {placingBuilding ? (
          <div className="flex gap-2 mb-2">
            <button
              onClick={rotateBuilding}
              className="px-4 py-3 rounded-xl bg-amber-500/90 text-white font-bold text-sm shadow-lg active:scale-95"
            >
              ↻ Rotate
            </button>
            <button
              onClick={onPlaceBuilding}
              className="px-4 py-3 rounded-xl bg-emerald-500/90 text-white font-bold text-sm shadow-lg active:scale-95"
            >
              ✓ Place
            </button>
            <button
              onClick={() => setPlacingBuilding(null)}
              className="px-3 py-3 rounded-xl bg-rose-600/90 text-white font-bold text-sm shadow-lg active:scale-95"
            >
              ✕
            </button>
          </div>
        ) : null}

        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => setIsCrouching(!isCrouching)}
            className={`h-12 w-12 sm:h-14 sm:w-14 rounded-full font-bold text-xs border border-white/25 backdrop-blur-md active:scale-90 ${
              isCrouching ? 'bg-amber-500/80 text-white' : 'bg-slate-900/60 text-slate-200'
            }`}
          >
            Crouch
          </button>
          <button
            onClick={() => setIsSprinting(!isSprinting)}
            className={`h-12 w-12 sm:h-14 sm:w-14 rounded-full font-bold text-xs border border-white/25 backdrop-blur-md active:scale-90 ${
              isSprinting ? 'bg-sky-500/80 text-white' : 'bg-slate-900/60 text-slate-200'
            }`}
          >
            Sprint
          </button>
          <button
            onClick={requestJump}
            className="h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-slate-900/60 text-white font-bold text-xs border border-white/25 backdrop-blur-md active:scale-90"
          >
            Jump
          </button>

          <button
            onClick={onGather}
            className="h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-emerald-600/80 text-white font-bold text-xs border-2 border-emerald-300/50 shadow-lg active:scale-90"
          >
            Gather
          </button>
          <button
            onClick={onAttack}
            className="h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-rose-600/80 text-white font-bold text-xs border-2 border-rose-300/50 shadow-lg active:scale-90"
          >
            Attack
          </button>
          <button
            onClick={onInteract}
            className="h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-amber-600/80 text-white font-bold text-xs border-2 border-amber-300/50 shadow-lg active:scale-90"
          >
            Interact
          </button>
        </div>
      </div>
    </div>
  );
};
