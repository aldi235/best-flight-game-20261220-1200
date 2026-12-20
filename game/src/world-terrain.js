// Deterministic Patagonian icefield: snow peaks, glacier tongues, turquoise
// lakes, a braided river, pine forest and 14 airstrips. Pure functions of
// (x,z) so every run — and every screenshot — sees the same world.

import { STRIPS } from './data-contracts.js';

// Named summits ringing the chart (x, z, height m, radius m).
export const PEAKS = [
  { name: 'Cerro Torre', x: -2600, z: 5600, h: 1650, r: 1500 },
  { name: 'Fitz Roy', x: -4200, z: 6200, h: 1900, r: 1700 },
  { name: 'Cerro Solo', x: -900, z: 5400, h: 1200, r: 1200 },
  { name: 'Paine Grande', x: 6200, z: 2200, h: 1750, r: 1600 },
  { name: 'Cuernos', x: 5600, z: 3400, h: 1400, r: 1200 },
  { name: 'Cerro Castillo', x: 1800, z: 5200, h: 1100, r: 1300 },
  { name: 'Monte Spegazzini', x: 900, z: -2200, h: 950, r: 1100 },
  { name: 'Cerro Cristal', x: -5200, z: 900, h: 1050, r: 1300 },
  { name: 'Cerro Moyano', x: -1600, z: -4200, h: 900, r: 1200 },
  { name: 'Cerro Buenos Aires', x: 3000, z: -4600, h: 850, r: 1100 },
  { name: 'Cerro Frías', x: -6200, z: -2600, h: 800, r: 1000 },
  { name: 'Cerro Pietrobelli', x: 6800, z: -800, h: 950, r: 1150 },
];

// Glacier tongues flowing off the ice cap (capsule segments).
export const GLACIERS = [
  { name: 'Perito Moreno tongue', x1: -3400, z1: -600, x2: -1500, z2: -1100, w: 620 },
  { name: 'Upsala tongue', x1: -1600, z1: 1800, x2: 200, z2: 1200, w: 700 },
  { name: 'Spegazzini tongue', x1: 600, z1: -1600, x2: 1900, z2: -300, w: 560 },
  { name: 'Grey tongue', x1: 3400, z1: 4200, x2: 4500, z2: 2900, w: 640 },
  { name: 'Viedma tongue', x1: -600, z1: 3600, x2: 900, z2: 2900, w: 600 },
];

// Turquoise glacial lakes (ellipses).
export const LAKES = [
  { name: 'Lago Argentino', x: 2600, z: -3200, rx: 2400, rz: 900, rot: 0.2 },
  { name: 'Lago Viedma', x: 1400, z: 3400, rx: 1900, rz: 750, rot: -0.15 },
  { name: 'Lago Onelli', x: 3300, z: 1100, rx: 1100, rz: 620, rot: 0.4 },
  { name: 'Lago Grey', x: 5200, z: 2400, rx: 900, rz: 1400, rot: 0.1 },
  { name: 'Lago del Desierto', x: -5200, z: 5200, rx: 700, rz: 1200, rot: 0.3 },
  { name: 'Laguna Capri', x: -3600, z: 3000, rx: 650, rz: 420, rot: -0.3 },
];

function hash2(x, z) {
  let h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return h - Math.floor(h);
}
export function valueNoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi), b = hash2(xi + 1, zi), c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function distToSegment(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1, dz = z2 - z1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - (x1 + dx * t), pz - (z1 + dz * t));
}
export function inLake(x, z) {
  for (const L of LAKES) {
    const c = Math.cos(-L.rot), s = Math.sin(-L.rot);
    const dx = x - L.x, dz = z - L.z;
    const lx = dx * c - dz * s, lz = dx * s + dz * c;
    if ((lx / L.rx) ** 2 + (lz / L.rz) ** 2 < 1) return L;
  }
  return null;
}
export function onGlacier(x, z) {
  for (const g of GLACIERS) if (distToSegment(x, z, g.x1, g.z1, g.x2, g.z2) < g.w) return g;
  return null;
}
export function riverDistance(x, z) {
  // Río de las Vueltas: a braided line from Chaltén down to Argentino.
  const pts = [[-4400, 4200], [-3200, 2600], [-2400, 900], [-1400, -500], [-200, -1900], [1200, -2700], [2600, -3200]];
  let best = 1e9;
  for (let i = 0; i < pts.length - 1; i++) best = Math.min(best, distToSegment(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]));
  return best;
}
export function nearestStrip(x, z) {
  let best = null, bestD = 1e9;
  for (const s of STRIPS) { const d = Math.hypot(x - s.x, z - s.z); if (d < bestD) { bestD = d; best = s; } }
  return { strip: best, dist: bestD };
}

// Terrain height in metres. Flattened near airstrips so strips sit level.
const heightMemo = new Map();
const kindMemo = new Map();
export function terrainHeight(x, z) {
  const key = Math.round(x) + ',' + Math.round(z);
  const hit = heightMemo.get(key);
  if (hit !== undefined) return hit;
  const value = computeTerrainHeight(x, z);
  if (heightMemo.size > 60000) heightMemo.clear();
  heightMemo.set(key, value);
  return value;
}
function computeTerrainHeight(x, z) {
  let h = 120 + valueNoise(x / 2600, z / 2600) * 260 + valueNoise(x / 700, z / 700) * 90;
  for (const p of PEAKS) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.r * 1.6) {
      const t = Math.max(0, 1 - d / (p.r * 1.6));
      h += p.h * t * t * (0.75 + 0.45 * valueNoise(x / 380 + p.x, z / 380));
    }
  }
  const g = onGlacier(x, z);
  if (g) h = Math.min(h, 330 + valueNoise(x / 500, z / 500) * 40);
  if (inLake(x, z)) h = Math.min(h, 190);
  if (riverDistance(x, z) < 130) h = Math.min(h, 215);
  const near = nearestStrip(x, z);
  if (near.dist < 700) {
    const t = Math.max(0, Math.min(1, (near.dist - 260) / 440));
    h = (near.strip.elevFt * 0.3048) * (1 - t) + h * t;
  }
  return h;
}

// Surface classification drives the ground palette.
export function surfaceKind(x, z, h) {
  const key = Math.round(x) + ',' + Math.round(z);
  const hit = kindMemo.get(key);
  if (hit !== undefined) return hit;
  const value = computeSurfaceKind(x, z, h);
  if (kindMemo.size > 60000) kindMemo.clear();
  kindMemo.set(key, value);
  return value;
}
function computeSurfaceKind(x, z, h) {
  if (inLake(x, z)) return 'lake';
  if (onGlacier(x, z)) return 'glacier';
  if (riverDistance(x, z) < 110) return 'river';
  if (h > 1050) return 'snow';
  if (h > 780) return 'rock';
  const n = valueNoise(x / 900 + 40, z / 900);
  if (n > 0.62 && h < 620) return 'forest';
  if (n < 0.3) return 'steppe';
  return 'grass';
}

export const SURFACE_COLOURS = {
  lake: [64, 178, 196], glacier: [205, 232, 244], river: [84, 190, 205],
  snow: [240, 246, 252], rock: [112, 104, 102], forest: [34, 78, 48],
  steppe: [150, 132, 88], grass: [82, 122, 66],
};

// Deterministic scatter: pines, rocks, icebergs for near-ground detail.
export function scatterPoints(cx, cz, radius, cell, seed) {
  const out = [];
  const x0 = Math.floor((cx - radius) / cell), x1 = Math.floor((cx + radius) / cell);
  const z0 = Math.floor((cz - radius) / cell), z1 = Math.floor((cz + radius) / cell);
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
    const r = hash2(i * 3 + seed, j * 7 - seed);
    if (r < 0.45) continue;
    const x = i * cell + hash2(i, j + seed) * cell;
    const z = j * cell + hash2(i + seed, j) * cell;
    out.push({ x, z, r });
  }
  return out;
}
export function windsockPhase(t, windKt) { return Math.sin(t * (0.6 + windKt * 0.05)) * 0.4; }
