import React from 'react';
import { Canvas } from '@react-three/fiber';
import { IslandTerrain } from './IslandTerrain';
import { WorldObjects } from './WorldObjects';
import { PlayerController } from './PlayerController';
import { CharacterModel } from './CharacterModel';
import { useGameStore } from '../store/useGameStore';

interface GameSceneProps {
  onSyncMove?: (x: number, y: number, z: number, rot: number, anim: string) => void;
}

export const GameScene: React.FC<GameSceneProps> = ({ onSyncMove }) => {
  const graphicsQuality = useGameStore((s) => s.graphicsQuality);
  const partner = useGameStore((s) => s.partner);

  const dpr: [number, number] =
    graphicsQuality === 'high' ? [1, 2] : graphicsQuality === 'medium' ? [0.85, 1.5] : [0.65, 1.0];

  return (
    <div className="w-full h-full absolute inset-0">
      <Canvas
        shadows={graphicsQuality !== 'low'}
        dpr={dpr}
        camera={{ fov: 55, near: 0.2, far: 250, position: [0, 8, 25] }}
        gl={{ antialias: graphicsQuality !== 'low', powerPreference: 'high-performance' }}
      >
        <IslandTerrain />
        <WorldObjects />
        <PlayerController onSyncMove={onSyncMove} />

        {partner && (
          <CharacterModel
            position={[partner.x, partner.y, partner.z]}
            rotation={partner.rotation}
            animState={partner.animState}
            color={partner.color}
            name={partner.name}
            downed={partner.downed}
          />
        )}
      </Canvas>
    </div>
  );
};
