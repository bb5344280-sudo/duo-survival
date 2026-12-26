import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { PlayerAnimState } from '@shared/types';
import { Html } from '@react-three/drei';

interface CharacterModelProps {
  position: [number, number, number];
  rotation: number;
  animState: PlayerAnimState;
  color: string;
  name?: string;
  downed?: boolean;
  equippedTool?: string | null;
}

export const CharacterModel: React.FC<CharacterModelProps> = ({
  position,
  rotation,
  animState,
  color,
  name,
  downed,
  equippedTool,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const bodyRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.position.lerp(new THREE.Vector3(...position), 0.35);
      // Smooth rotation
      const targetQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotation);
      groupRef.current.quaternion.slerp(targetQuat, 0.25);
    }

    if (!leftLegRef.current || !rightLegRef.current || !leftArmRef.current || !rightArmRef.current || !bodyRef.current) {
      return;
    }

    if (downed || animState === 'downed') {
      bodyRef.current.rotation.x = Math.PI / 2;
      bodyRef.current.position.y = 0.35;
      return;
    }

    bodyRef.current.rotation.x = animState === 'crouch' ? 0.35 : 0;
    bodyRef.current.position.y = animState === 'crouch' ? -0.25 : 0;

    if (animState === 'walk' || animState === 'run') {
      const speed = animState === 'run' ? 12 : 7;
      const amp = animState === 'run' ? 0.75 : 0.45;
      leftLegRef.current.rotation.x = Math.sin(t * speed) * amp;
      rightLegRef.current.rotation.x = -Math.sin(t * speed) * amp;
      leftArmRef.current.rotation.x = -Math.sin(t * speed) * amp;
      rightArmRef.current.rotation.x = Math.sin(t * speed) * amp;
    } else if (animState === 'gather' || animState === 'attack') {
      rightArmRef.current.rotation.x = -1.2 + Math.sin(t * 14) * 0.9;
      leftArmRef.current.rotation.x = -0.3;
      leftLegRef.current.rotation.x = 0;
      rightLegRef.current.rotation.x = 0;
    } else if (animState === 'jump') {
      leftLegRef.current.rotation.x = 0.4;
      rightLegRef.current.rotation.x = -0.3;
      leftArmRef.current.rotation.x = -0.8;
      rightArmRef.current.rotation.x = -0.8;
    } else {
      // Idle breathing
      leftLegRef.current.rotation.x = 0;
      rightLegRef.current.rotation.x = 0;
      leftArmRef.current.rotation.x = Math.sin(t * 2) * 0.05;
      rightArmRef.current.rotation.x = -Math.sin(t * 2) * 0.05;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {name && (
        <Html position={[0, 2.35, 0]} center distanceFactor={14}>
          <div className="px-2 py-0.5 rounded bg-black/60 text-white text-xs font-semibold whitespace-nowrap backdrop-blur-sm border border-white/15">
            {name} {downed ? '🆘' : ''}
          </div>
        </Html>
      )}
      <group ref={bodyRef}>
        {/* Head */}
        <mesh position={[0, 1.55, 0]} castShadow>
          <boxGeometry args={[0.38, 0.38, 0.38]} />
          <meshStandardMaterial color="#f1c27d" />
        </mesh>
        {/* Torso */}
        <mesh position={[0, 1.05, 0]} castShadow>
          <boxGeometry args={[0.5, 0.62, 0.28]} />
          <meshStandardMaterial color={color} />
        </mesh>
        {/* Backpack */}
        <mesh position={[0, 1.1, -0.2]} castShadow>
          <boxGeometry args={[0.36, 0.45, 0.16]} />
          <meshStandardMaterial color="#78350f" />
        </mesh>
        {/* Left Arm */}
        <mesh ref={leftArmRef} position={[-0.35, 1.05, 0]} castShadow>
          <boxGeometry args={[0.16, 0.55, 0.16]} />
          <meshStandardMaterial color={color} />
        </mesh>
        {/* Right Arm + Tool */}
        <group position={[0.35, 1.05, 0]}>
          <mesh ref={rightArmRef} castShadow>
            <boxGeometry args={[0.16, 0.55, 0.16]} />
            <meshStandardMaterial color={color} />
            {equippedTool && (
              <mesh position={[0, -0.28, 0.25]} rotation={[Math.PI / 3, 0, 0]}>
                <cylinderGeometry args={[0.03, 0.03, 0.7, 6]} />
                <meshStandardMaterial color="#92400e" />
              </mesh>
            )}
          </mesh>
        </group>
        {/* Left Leg */}
        <mesh ref={leftLegRef} position={[-0.14, 0.42, 0]} castShadow>
          <boxGeometry args={[0.2, 0.62, 0.2]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        {/* Right Leg */}
        <mesh ref={rightLegRef} position={[0.14, 0.42, 0]} castShadow>
          <boxGeometry args={[0.2, 0.62, 0.2]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
      </group>
    </group>
  );
};
