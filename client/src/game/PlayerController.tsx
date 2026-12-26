import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { getTerrainHeight, ISLAND_RADIUS, WATER_LEVEL } from '@shared/worldGen';
import { useGameStore } from '../store/useGameStore';
import { CharacterModel } from './CharacterModel';
import { soundEngine } from '../utils/audio';

interface PlayerControllerProps {
  onSyncMove?: (x: number, y: number, z: number, rot: number, anim: string) => void;
}

export const PlayerController: React.FC<PlayerControllerProps> = ({ onSyncMove }) => {
  const { camera } = useThree();
  const keys = useRef<Record<string, boolean>>({});
  const velY = useRef(0);
  const isGrounded = useRef(true);
  const camYaw = useRef(0);
  const camPitch = useRef(0.45);
  const lastSync = useRef(0);
  const stepTimer = useRef(0);

  const playerPos = useGameStore((s) => s.playerPos);
  const playerRot = useGameStore((s) => s.playerRot);
  const animState = useGameStore((s) => s.animState);
  const playerColor = useGameStore((s) => s.playerColor);
  const playerName = useGameStore((s) => s.playerName);
  const downed = useGameStore((s) => s.downed);
  const equippedTool = useGameStore((s) => s.equippedTool);
  const placingBuilding = useGameStore((s) => s.placingBuilding);
  const buildingRotation = useGameStore((s) => s.buildingRotation);

  // Keyboard listeners for desktop testing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keys.current[e.code] = true;
      if (e.code === 'Space') useGameStore.getState().requestJump();
      if (e.code === 'KeyR' && useGameStore.getState().placingBuilding) {
        useGameStore.getState().rotateBuilding();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Touch drag on right side of screen for camera rotation
  useEffect(() => {
    let lastX = 0;
    let lastY = 0;
    let activeTouchId: number | null = null;

    const onTouchStart = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        if (touch.clientX > window.innerWidth * 0.4 && activeTouchId === null) {
          activeTouchId = touch.identifier;
          lastX = touch.clientX;
          lastY = touch.clientY;
        }
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        if (touch.identifier === activeTouchId) {
          const sens = useGameStore.getState().cameraSensitivity * 0.005;
          camYaw.current -= (touch.clientX - lastX) * sens;
          camPitch.current = Math.max(0.15, Math.min(1.2, camPitch.current + (touch.clientY - lastY) * sens));
          lastX = touch.clientX;
          lastY = touch.clientY;
        }
      }
    };
    const onTouchEnd = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === activeTouchId) {
          activeTouchId = null;
        }
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd);
    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const state = useGameStore.getState();

    // Calculate input vector
    let ix = state.joystick.x;
    let iy = state.joystick.y;
    if (keys.current['KeyW'] || keys.current['ArrowUp']) iy -= 1;
    if (keys.current['KeyS'] || keys.current['ArrowDown']) iy += 1;
    if (keys.current['KeyA'] || keys.current['ArrowLeft']) ix -= 1;
    if (keys.current['KeyD'] || keys.current['ArrowRight']) ix += 1;

    const len = Math.hypot(ix, iy);
    if (len > 1) {
      ix /= len;
      iy /= len;
    }

    const sprinting = (state.isSprinting || keys.current['ShiftLeft']) && state.stamina > 5 && len > 0.1;
    const crouching = state.isCrouching || keys.current['KeyC'];

    let [px, py, pz] = state.playerPos;
    let newRot = state.playerRot;
    let newAnim = state.animState;

    if (!state.downed) {
      const speed = crouching ? 3.2 : sprinting ? 9.5 : 5.8;
      if (len > 0.08) {
        // Move relative to camera yaw
        const forward = new THREE.Vector3(-Math.sin(camYaw.current), 0, -Math.cos(camYaw.current));
        const right = new THREE.Vector3(Math.cos(camYaw.current), 0, -Math.sin(camYaw.current));
        const moveVec = new THREE.Vector3()
          .addScaledVector(right, ix)
          .addScaledVector(forward, -iy)
          .normalize();

        px += moveVec.x * speed * dt;
        pz += moveVec.z * speed * dt;
        newRot = Math.atan2(moveVec.x, moveVec.z);

        // Keep inside island bounds
        const dist = Math.hypot(px, pz);
        if (dist > ISLAND_RADIUS - 2) {
          px = (px / dist) * (ISLAND_RADIUS - 2);
          pz = (pz / dist) * (ISLAND_RADIUS - 2);
        }

        newAnim = crouching ? 'crouch' : sprinting ? 'run' : 'walk';

        stepTimer.current += dt * (sprinting ? 2.2 : 1.4);
        if (stepTimer.current > 0.5 && isGrounded.current) {
          stepTimer.current = 0;
          soundEngine.playStep();
        }
      } else {
        newAnim = crouching ? 'crouch' : 'idle';
      }

      // Jump & Gravity
      const groundY = Math.max(WATER_LEVEL - 0.6, getTerrainHeight(px, pz));
      if (state.jumpRequested && isGrounded.current) {
        velY.current = 8.5;
        isGrounded.current = false;
      }
      state.clearJump();

      velY.current -= 22 * dt;
      py += velY.current * dt;

      if (py <= groundY) {
        py = groundY;
        velY.current = 0;
        isGrounded.current = true;
      } else {
        newAnim = 'jump';
      }

      if (py < WATER_LEVEL - 0.1) {
        newAnim = 'swim';
      }
    } else {
      newAnim = 'downed';
    }

    state.setPlayerPos([px, py, pz]);
    state.setPlayerRot(newRot);
    state.setAnimState(newAnim);

    // Offline solo survival stats simulation
    if (state.isOfflineSolo) {
      const nextStamina = sprinting
        ? Math.max(0, state.stamina - 18 * dt)
        : Math.min(100, state.stamina + 12 * dt);
      const nextHunger = Math.max(0, state.hunger - 0.35 * dt);
      const nextThirst = Math.max(0, state.thirst - 0.5 * dt);
      let nextHealth = state.health;
      if (nextHunger <= 0 || nextThirst <= 0) {
        nextHealth = Math.max(0, nextHealth - 1.5 * dt);
      }
      state.setStats({
        stamina: nextStamina,
        hunger: nextHunger,
        thirst: nextThirst,
        health: nextHealth,
        downed: nextHealth <= 0,
      });

      // Advance day/night cycle slowly in solo
      let nextTime = state.timeOfDay + dt * 0.08;
      let nextDay = state.dayCount;
      if (nextTime >= 24) {
        nextTime -= 24;
        nextDay += 1;
      }
      state.setWorldTime(nextTime, nextDay, state.weather);
    }

    // Third-person camera follow
    const camDist = 8.5;
    const targetCamX = px + Math.sin(camYaw.current) * Math.cos(camPitch.current) * camDist;
    const targetCamY = py + 2.0 + Math.sin(camPitch.current) * camDist;
    const targetCamZ = pz + Math.cos(camYaw.current) * Math.cos(camPitch.current) * camDist;

    camera.position.lerp(new THREE.Vector3(targetCamX, targetCamY, targetCamZ), 0.18);
    camera.lookAt(px, py + 1.4, pz);

    // Network sync at ~15Hz
    const now = performance.now();
    if (onSyncMove && now - lastSync.current > 65) {
      lastSync.current = now;
      onSyncMove(px, py, pz, newRot, newAnim);
    }
  });

  // Building placement preview position (3 units in front of player)
  const previewX = playerPos[0] + Math.sin(playerRot) * 3.2;
  const previewZ = playerPos[2] + Math.cos(playerRot) * 3.2;
  const previewY = getTerrainHeight(previewX, previewZ);

  return (
    <group>
      <CharacterModel
        position={playerPos}
        rotation={playerRot}
        animState={animState}
        color={playerColor}
        name={playerName}
        downed={downed}
        equippedTool={equippedTool}
      />

      {placingBuilding && (
        <mesh position={[previewX, previewY + 0.6, previewZ]} rotation={[0, buildingRotation, 0]}>
          <boxGeometry args={[2.2, 1.2, 2.2]} />
          <meshStandardMaterial color="#38bdf8" transparent opacity={0.45} wireframe />
        </mesh>
      )}
    </group>
  );
};
