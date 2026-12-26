import React from 'react';
import { useGameStore } from '../store/useGameStore';

export const WorldObjects: React.FC = () => {
  const resources = useGameStore((s) => s.resources);
  const buildings = useGameStore((s) => s.buildings);
  const enemies = useGameStore((s) => s.enemies);

  return (
    <group>
      {/* Resource Nodes */}
      {resources.map((r) => {
        if (r.type === 'tree') {
          return (
            <group key={r.id} position={[r.x, r.y, r.z]}>
              <mesh position={[0, 1.5, 0]} castShadow>
                <cylinderGeometry args={[0.25, 0.35, 3, 7]} />
                <meshStandardMaterial color="#5c3a21" roughness={0.9} />
              </mesh>
              <mesh position={[0, 3.6, 0]} castShadow>
                <coneGeometry args={[1.6, 3.2, 7]} />
                <meshStandardMaterial color="#1e5631" roughness={0.85} />
              </mesh>
              <mesh position={[0, 4.8, 0]} castShadow>
                <coneGeometry args={[1.1, 2.2, 7]} />
                <meshStandardMaterial color="#2e7d32" roughness={0.85} />
              </mesh>
            </group>
          );
        }
        if (r.type === 'rock') {
          return (
            <mesh key={r.id} position={[r.x, r.y + 0.45, r.z]} castShadow>
              <dodecahedronGeometry args={[0.85, 0]} />
              <meshStandardMaterial color="#64748b" roughness={0.9} />
            </mesh>
          );
        }
        if (r.type === 'mineral') {
          return (
            <mesh key={r.id} position={[r.x, r.y + 0.5, r.z]} castShadow>
              <octahedronGeometry args={[0.7, 0]} />
              <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.6} roughness={0.2} />
            </mesh>
          );
        }
        if (r.type === 'bush') {
          return (
            <group key={r.id} position={[r.x, r.y + 0.4, r.z]}>
              <mesh castShadow>
                <sphereGeometry args={[0.65, 8, 6]} />
                <meshStandardMaterial color="#15803d" roughness={0.9} />
              </mesh>
              <mesh position={[0.3, 0.25, 0.3]}>
                <sphereGeometry args={[0.12, 6, 6]} />
                <meshStandardMaterial color="#ef4444" />
              </mesh>
            </group>
          );
        }
        if (r.type === 'herb') {
          return (
            <mesh key={r.id} position={[r.x, r.y + 0.25, r.z]}>
              <coneGeometry args={[0.35, 0.6, 5]} />
              <meshStandardMaterial color="#4ade80" emissive="#166534" emissiveIntensity={0.2} />
            </mesh>
          );
        }
        // Crate in Abandoned Settlement
        return (
          <mesh key={r.id} position={[r.x, r.y + 0.45, r.z]} castShadow>
            <boxGeometry args={[0.9, 0.9, 0.9]} />
            <meshStandardMaterial color="#92400e" roughness={0.8} />
          </mesh>
        );
      })}

      {/* Placed Buildings */}
      {buildings.map((b) => (
        <group key={b.id} position={[b.x, b.y, b.z]} rotation={[0, b.rotation, 0]}>
          {b.type === 'foundation' && (
            <mesh position={[0, 0.15, 0]} receiveShadow castShadow>
              <boxGeometry args={[3, 0.3, 3]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
          )}
          {b.type === 'wall' && (
            <mesh position={[0, 1.25, 0]} castShadow>
              <boxGeometry args={[3, 2.5, 0.25]} />
              <meshStandardMaterial color="#92400e" />
            </mesh>
          )}
          {b.type === 'door' && (
            <group>
              <mesh position={[-1, 1.25, 0]} castShadow>
                <boxGeometry args={[1, 2.5, 0.25]} />
                <meshStandardMaterial color="#92400e" />
              </mesh>
              <mesh position={[1, 1.25, 0]} castShadow>
                <boxGeometry args={[1, 2.5, 0.25]} />
                <meshStandardMaterial color="#92400e" />
              </mesh>
              <mesh position={[0, 2.2, 0]} castShadow>
                <boxGeometry args={[1, 0.6, 0.25]} />
                <meshStandardMaterial color="#92400e" />
              </mesh>
            </group>
          )}
          {b.type === 'roof' && (
            <mesh position={[0, 2.55, 0]} castShadow>
              <boxGeometry args={[3.2, 0.2, 3.2]} />
              <meshStandardMaterial color="#451a03" />
            </mesh>
          )}
          {b.type === 'campfire' && (
            <group>
              <mesh position={[0, 0.2, 0]}>
                <coneGeometry args={[0.45, 0.8, 6]} />
                <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={1.5} />
              </mesh>
              <pointLight position={[0, 1.2, 0]} color="#fb923c" intensity={4} distance={14} />
            </group>
          )}
          {b.type === 'basic_shelter' && (
            <mesh position={[0, 1.1, 0]} castShadow>
              <coneGeometry args={[2.2, 2.2, 4]} />
              <meshStandardMaterial color="#b45309" />
            </mesh>
          )}
          {b.type === 'storage_box' && (
            <mesh position={[0, 0.45, 0]} castShadow>
              <boxGeometry args={[1.1, 0.8, 0.8]} />
              <meshStandardMaterial color="#854d0e" />
            </mesh>
          )}
          {b.type === 'crafting_bench' && (
            <mesh position={[0, 0.5, 0]} castShadow>
              <boxGeometry args={[1.6, 0.9, 0.9]} />
              <meshStandardMaterial color="#a16207" />
            </mesh>
          )}
          {b.type === 'water_collector' && (
            <mesh position={[0, 0.7, 0]} castShadow>
              <cylinderGeometry args={[0.6, 0.5, 1.4, 8]} />
              <meshStandardMaterial color="#0284c7" />
            </mesh>
          )}
          {b.type === 'spike_wall' && (
            <mesh position={[0, 0.7, 0]} castShadow>
              <coneGeometry args={[0.6, 1.5, 5]} />
              <meshStandardMaterial color="#713f12" />
            </mesh>
          )}
          {b.type === 'escape_beacon' && (
            <group>
              <mesh position={[0, 1.5, 0]} castShadow>
                <cylinderGeometry args={[0.3, 0.6, 3, 8]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.7} roughness={0.2} />
              </mesh>
              <mesh position={[0, 3.2, 0]}>
                <sphereGeometry args={[0.4, 12, 12]} />
                <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={2} />
              </mesh>
              <pointLight position={[0, 3.5, 0]} color="#4ade80" intensity={6} distance={20} />
            </group>
          )}
        </group>
      ))}

      {/* Wildlife & Night Enemies */}
      {enemies.map((e) => {
        const color =
          e.type === 'deer'
            ? '#b45309'
            : e.type === 'wolf'
            ? '#64748b'
            : e.type === 'boar'
            ? '#451a03'
            : '#7e22ce';
        return (
          <group key={e.id} position={[e.x, e.y + 0.5, e.z]} rotation={[0, e.rotation, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.7, 0.65, 1.2]} />
              <meshStandardMaterial
                color={color}
                emissive={e.type === 'shadow_stalker' ? '#581c87' : '#000000'}
                emissiveIntensity={e.type === 'shadow_stalker' ? 0.8 : 0}
              />
            </mesh>
            <mesh position={[0, 0.35, 0.65]} castShadow>
              <boxGeometry args={[0.4, 0.4, 0.4]} />
              <meshStandardMaterial color={color} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};
