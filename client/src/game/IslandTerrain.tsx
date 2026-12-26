import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getBiomeAt, getTerrainHeight, ISLAND_RADIUS, WATER_LEVEL } from '@shared/worldGen';
import { useGameStore } from '../store/useGameStore';

export const IslandTerrain: React.FC = () => {
  const weather = useGameStore((s) => s.weather);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const graphicsQuality = useGameStore((s) => s.graphicsQuality);

  const rainRef = useRef<THREE.Points>(null);

  const terrainGeo = useMemo(() => {
    const segs = graphicsQuality === 'high' ? 140 : graphicsQuality === 'medium' ? 100 : 70;
    const size = ISLAND_RADIUS * 2.2;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const cBeach = new THREE.Color('#d9c28f');
    const cForest = new THREE.Color('#3b7a47');
    const cMountain = new THREE.Color('#6b7280');
    const cRiver = new THREE.Color('#4a8c57');
    const cSettlement = new THREE.Color('#786c58');
    const cDarkForest = new THREE.Color('#1f3b2c');
    const cSnow = new THREE.Color('#cbd5e1');

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const biome = getBiomeAt(x, z);
      let col = cForest;
      if (y < 0.6) col = cBeach;
      else if (biome === 'rocky_mountains') col = y > 10 ? cSnow : cMountain;
      else if (biome === 'river_valley') col = cRiver;
      else if (biome === 'abandoned_settlement') col = cSettlement;
      else if (biome === 'dark_forest') col = cDarkForest;

      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [graphicsQuality]);

  // Rain particles
  const rainGeo = useMemo(() => {
    const count = graphicsQuality === 'low' ? 300 : 800;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 60;
      positions[i * 3 + 1] = Math.random() * 25;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [graphicsQuality]);

  useFrame((_, delta) => {
    if (rainRef.current && (weather === 'rain' || weather === 'storm')) {
      const pos = rainRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const pPos = useGameStore.getState().playerPos;
      rainRef.current.position.set(pPos[0], 0, pPos[2]);
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - delta * 24;
        if (y < 0) y = 25;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
  });

  // Day/Night sky & light calculation
  const isNight = timeOfDay < 6 || timeOfDay > 19.5;
  const sunAngle = ((timeOfDay - 6) / 14) * Math.PI;
  const sunY = Math.sin(sunAngle) * 80;
  const sunX = Math.cos(sunAngle) * 80;
  const sunIntensity = isNight ? 0.15 : Math.max(0.25, Math.sin(sunAngle) * 1.4);
  const ambientIntensity = isNight ? 0.25 : 0.65;
  const skyColor = isNight
    ? '#0a1020'
    : weather === 'storm'
    ? '#2c3545'
    : weather === 'rain' || weather === 'fog'
    ? '#64748b'
    : timeOfDay < 7.5 || timeOfDay > 17.5
    ? '#f97316'
    : '#60a5fa';

  return (
    <group>
      <color attach="background" args={[skyColor]} />
      <fog attach="fog" args={[skyColor, weather === 'fog' ? 12 : 45, weather === 'fog' ? 60 : 145]} />

      <ambientLight intensity={ambientIntensity} color={isNight ? '#6366f1' : '#fffbeb'} />
      <directionalLight
        position={[sunX, Math.max(10, sunY), 30]}
        intensity={sunIntensity}
        castShadow={graphicsQuality !== 'low'}
        shadow-mapSize-width={graphicsQuality === 'high' ? 2048 : 1024}
        shadow-mapSize-height={graphicsQuality === 'high' ? 2048 : 1024}
        shadow-camera-far={160}
        shadow-camera-left={-60}
        shadow-camera-right={60}
        shadow-camera-top={60}
        shadow-camera-bottom={-60}
      />

      {/* Island Terrain */}
      <mesh geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.9} metalness={0.05} />
      </mesh>

      {/* Ocean & River Water Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_LEVEL, 0]} receiveShadow>
        <planeGeometry args={[ISLAND_RADIUS * 3.5, ISLAND_RADIUS * 3.5]} />
        <meshStandardMaterial
          color="#0284c7"
          transparent
          opacity={0.78}
          roughness={0.15}
          metalness={0.35}
        />
      </mesh>

      {/* Rain / Storm Particles */}
      {(weather === 'rain' || weather === 'storm') && (
        <points ref={rainRef} geometry={rainGeo}>
          <pointsMaterial color="#bae6fd" size={0.18} transparent opacity={0.65} />
        </points>
      )}
    </group>
  );
};
