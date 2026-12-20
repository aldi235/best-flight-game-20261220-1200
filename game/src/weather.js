// Weather fronts: wind, gusts, icing, visibility and the divert-or-push call.

import { valueNoise } from './world-terrain.js';

export function makeWeather(front, seed) {
  return {
    front, seed,
    windFromDeg: (seed * 47 + front.windKt * 9) % 360,
    windKt: front.windKt, gustKt: front.gustKt,
    icingRate: front.icing, visKm: front.visKm,
    divertOffered: false, divertResolved: false,
  };
}
// Gust field: smooth noise over space/time, stronger near peaks and fronts.
export function gustAt(w, x, z, t) {
  const n = valueNoise(x / 1400 + t * 0.05, z / 1400 - t * 0.03);
  const cell = valueNoise(x / 3200 - w.seed, z / 3200 + t * 0.02);
  return (n - 0.5) * 2 * w.gustKt * (0.4 + cell);
}
export function windVector(w, t) {
  const rad = (w.windFromDeg + 180) * Math.PI / 180; // blowing toward
  const kt = w.windKt + Math.sin(t * 0.23 + w.seed) * w.gustKt * 0.35;
  return { eastKt: Math.sin(rad) * kt, northKt: Math.cos(rad) * kt, kt };
}
export function crosswindKt(w, runwayHdgDeg) {
  const diff = (w.windFromDeg - runwayHdgDeg) * Math.PI / 180;
  return Math.abs(Math.sin(diff)) * w.windKt;
}
export function headwindKt(w, runwayHdgDeg) {
  const diff = (w.windFromDeg - runwayHdgDeg) * Math.PI / 180;
  return Math.cos(diff) * w.windKt;
}
// Icing accretes in cloud bands; de-ice tolerance and altitude shape it.
export function icingDelta(w, altFt, iceTol, dt, inCloud) {
  if (!inCloud && w.icingRate < 0.3) return -dt * 0.25; // sublimation in clear air
  const band = altFt > 3500 && altFt < 9500 ? 1 : 0.35;
  return w.icingRate * band * (1 - iceTol * 0.75) * dt * 1.6;
}
export function cloudBaseFt(front) {
  return { calm: 9000, williwaw: 7000, white: 4200, aurora: 6500 }[front.id] || 7000;
}
export function skyPalette(front) {
  return {
    calm:     { top: '#2e6fb8', mid: '#7ec8e8', horizon: '#dff2f7', sun: '#fff3c4', fog: [196, 226, 238] },
    williwaw: { top: '#3a5a8c', mid: '#c98d54', horizon: '#f4d9ae', sun: '#ffd9a0', fog: [226, 199, 160] },
    white:    { top: '#5a6d82', mid: '#93a7ba', horizon: '#d7e2ec', sun: '#e8eef4', fog: [205, 218, 230] },
    aurora:   { top: '#141a3d', mid: '#3d3a7a', horizon: '#e88a5c', sun: '#ffb37a', fog: [120, 110, 160] },
  }[front.id];
}
export function divertStripFor(contract, strips) {
  // Nearest strip to the route midpoint that is neither end.
  const a = strips.find((s) => s.id === contract.from);
  const b = strips.find((s) => s.id === contract.to);
  const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
  let best = null, bestD = 1e9;
  for (const s of strips) {
    if (s.id === contract.from || s.id === contract.to) continue;
    const d = Math.hypot(s.x - mx, s.z - mz);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}
export function weatherSummaryLine(w) {
  return `${w.front.name} · wind ${String(Math.round(w.windFromDeg)).padStart(3, '0')}°/${Math.round(w.windKt)}kt gust ${Math.round(w.windKt + w.gustKt)} · vis ${w.visKm}km · icing ${Math.round(w.icingRate * 100)}%`;
}
