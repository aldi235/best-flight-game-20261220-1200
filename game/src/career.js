// Career persistence: credits, fleet, refits, season log, feats (localStorage).

import { freshCareerStats, earnedFeats } from './data-feats.js';

const KEY = 'kestrel-line-career-v1';

export function freshCareer() {
  return {
    credits: 1500, planeId: 'kestrel', ownedPlanes: ['kestrel'], refits: [],
    done: {}, log: [], stats: freshCareerStats(), featsSeen: [],
    damage: { engine: 0, prop: 0, wings: 0, flaps: 0, gear: 0, radio: 0 },
  };
}
export function loadCareer() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshCareer();
    const c = Object.assign(freshCareer(), JSON.parse(raw));
    c.stats = Object.assign(freshCareerStats(), c.stats);
    return c;
  } catch { return freshCareer(); }
}
export function saveCareer(c) {
  try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* private mode */ }
}
export function resetCareer() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  return freshCareer();
}
export function syncDerivedStats(c) {
  c.stats.ownedPlanes = c.ownedPlanes.length;
  c.stats.refitsOwned = c.refits.length;
  c.stats.peakCredits = Math.max(c.stats.peakCredits, c.credits);
  c.stats.delivered = Object.keys(c.done).length;
  return c;
}
export function newlyEarnedFeats(c) {
  const earned = earnedFeats(syncDerivedStats(c).stats).map((f) => f.id);
  const fresh = earned.filter((id) => !c.featsSeen.includes(id));
  c.featsSeen = [...new Set([...c.featsSeen, ...earned])];
  return fresh;
}
export function recordSortie(c, entry) {
  c.log.unshift(entry);
  c.log = c.log.slice(0, 24);
  if (entry.delivered) {
    const prev = c.done[entry.contractN];
    if (!prev || entry.score > prev.score) c.done[entry.contractN] = { grade: entry.grade, score: entry.score };
  }
  syncDerivedStats(c);
}
export function seasonProgress(c) {
  const done = Object.keys(c.done).length;
  return { done, total: 16, pct: Math.round(done / 16 * 100) };
}
export function rankTitle(c) {
  const d = Object.keys(c.done).length;
  if (d >= 16) return 'Kestrel Line Captain';
  if (d >= 12) return 'Icefield Captain';
  if (d >= 8) return 'Line Pilot';
  if (d >= 4) return 'Glacier Pilot';
  if (d >= 1) return 'Bush Pilot';
  return 'Ramp Hand';
}
