import { BiomeId } from './types';

export const ISLAND_RADIUS = 120;
export const WATER_LEVEL = 0.0;

// Simple deterministic 2D hash & value noise
function hash2D(x: number, z: number): number {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm(x: number, z: number, octaves = 4): number {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1.0;
  for (let i = 0; i < octaves; i++) {
    value += amplitude * smoothNoise(x * frequency, z * frequency);
    frequency *= 2.02;
    amplitude *= 0.5;
  }
  return value;
}

/**
 * Determines the biome at world coordinates (x, z).
 * - Center/South-West: Dense Forest
 * - North: Rocky Mountains
 * - East-West diagonal: River Valley
 * - South-East: Abandoned Settlement
 * - North-West: Dark Forest
 */
export function getBiomeAt(x: number, z: number): BiomeId {
  const dist = Math.sqrt(x * x + z * z);
  if (dist > ISLAND_RADIUS - 14) return 'beach';

  // River Valley runs roughly along z = 0.35 * x
  const riverDist = Math.abs(z - 0.35 * x);
  if (riverDist < 14 && dist < ISLAND_RADIUS - 16) {
    return 'river_valley';
  }

  // Rocky Mountains in the North (z < -28)
  if (z < -28 && x > -30) {
    return 'rocky_mountains';
  }

  // Dark Forest in the North-West (x < -25, z < -10)
  if (x < -25 && z < -10) {
    return 'dark_forest';
  }

  // Abandoned Settlement in the South-East (x > 25, z > 20)
  if (x > 25 && z > 20) {
    return 'abandoned_settlement';
  }

  return 'dense_forest';
}

/**
 * Deterministic terrain height at (x, z).
 */
export function getTerrainHeight(x: number, z: number): number {
  const dist = Math.sqrt(x * x + z * z);
  const falloff = Math.max(0, 1 - Math.pow(dist / ISLAND_RADIUS, 2.4));

  const baseNoise = fbm(x * 0.025 + 10.5, z * 0.025 + 10.5, 4);
  let height = (baseNoise * 12 - 1.5) * falloff;

  const biome = getBiomeAt(x, z);

  // Carve river channel in River Valley
  const riverDist = Math.abs(z - 0.35 * x);
  if (riverDist < 12 && dist < ISLAND_RADIUS - 12) {
    const riverDepth = Math.cos((riverDist / 12) * (Math.PI / 2)) * 3.8;
    height -= riverDepth;
  }

  // Elevate Rocky Mountains
  if (biome === 'rocky_mountains') {
    const mountainNoise = fbm(x * 0.04 + 50, z * 0.04 + 50, 3);
    height += mountainNoise * 16 * falloff;
  }

  // Flatten Abandoned Settlement slightly for ruins
  if (biome === 'abandoned_settlement') {
    height = height * 0.45 + 2.2;
  }

  // Ocean floor outside island
  if (dist >= ISLAND_RADIUS) {
    height = -3.0;
  }

  return height;
}
