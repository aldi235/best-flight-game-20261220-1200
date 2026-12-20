// 3D scene renderer on 2D canvas: projected terrain mesh, peaks, glaciers,
// lakes, forest, airstrips, rings, clouds, aurora and the chase aircraft.

import { terrainHeight, surfaceKind, SURFACE_COLOURS, PEAKS, scatterPoints } from './world-terrain.js';
import { STRIPS } from './data-contracts.js';
import { skyPalette, cloudBaseFt } from './weather.js';

export const W = 1280, H = 720;
const FOCAL = 880;

export function makeCamera(f, mode, destStrip) {
  if (mode === 'chase') {
    const h = f.headingDeg * Math.PI / 180;
    return { x: f.x - Math.sin(h) * 46, z: f.z - Math.cos(h) * 46, altM: f.altM + 13,
      headingDeg: f.headingDeg, pitchDeg: f.pitchDeg * 0.55 - 4, rollDeg: f.rollDeg * 0.55 };
  }
  if (mode === 'tower' && destStrip) {
    const dx = f.x - destStrip.x, dz = f.z - destStrip.z;
    return { x: destStrip.x + 90, z: destStrip.z - 60, altM: destStrip.elevFt * 0.3048 + 42,
      headingDeg: (Math.atan2(dx, dz) * 180 / Math.PI + 360) % 360,
      pitchDeg: Math.max(-8, Math.min(24, Math.atan2(f.altM - destStrip.elevFt * 0.3048, Math.hypot(dx, dz)) * 180 / Math.PI)),
      rollDeg: 0 };
  }
  return { x: f.x, z: f.z, altM: f.altM + 2.2, headingDeg: f.headingDeg, pitchDeg: f.pitchDeg, rollDeg: f.rollDeg };
}

export function project(cam, x, y, z) {
  const h = cam.headingDeg * Math.PI / 180;
  const dx = x - cam.x, dz = z - cam.z, dy = y - cam.altM;
  let fwd = dx * Math.sin(h) + dz * Math.cos(h);
  let right = dx * Math.cos(h) - dz * Math.sin(h);
  let up = dy;
  const p = cam.pitchDeg * Math.PI / 180;
  const fwd2 = fwd * Math.cos(p) + up * Math.sin(p);
  const up2 = -fwd * Math.sin(p) + up * Math.cos(p);
  fwd = fwd2; up = up2;
  const r = cam.rollDeg * Math.PI / 180;
  const right2 = right * Math.cos(r) - up * Math.sin(r);
  const up3 = right * Math.sin(r) + up * Math.cos(r);
  if (fwd < 4) return null;
  return { x: W / 2 + right2 / fwd * FOCAL, y: H / 2 - up3 / fwd * FOCAL, fwd, scale: FOCAL / fwd };
}

function mixFog(col, fog, dist, visM) {
  const t = Math.max(0, Math.min(0.92, dist / visM));
  return `rgb(${Math.round(col[0] + (fog[0] - col[0]) * t)},${Math.round(col[1] + (fog[1] - col[1]) * t)},${Math.round(col[2] + (fog[2] - col[2]) * t)})`;
}
function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

export function drawSky(ctx, front, t, cam) {
  const pal = skyPalette(front);
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.72);
  g.addColorStop(0, pal.top); g.addColorStop(0.55, pal.mid); g.addColorStop(1, pal.horizon);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Sun disc + glow, fixed bearing so it swings as you turn.
  const sun = project({ ...cam, altM: 0 }, cam.x + Math.sin(2.2) * 30000, 5200, cam.z + Math.cos(2.2) * 30000);
  if (sun && sun.y > -160 && sun.y < H) {
    const rg = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 190);
    rg.addColorStop(0, pal.sun); rg.addColorStop(0.18, pal.sun + 'cc'); rg.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(sun.x, sun.y, 190, 0, 7); ctx.fill();
    ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.arc(sun.x, sun.y, 30, 0, 7); ctx.fill();
  }
  if (front.id === 'aurora') drawAurora(ctx, t);
  if (front.id === 'white') drawBlowingSnow(ctx, t);
}
export function drawAurora(ctx, t) {
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = -40; x <= W + 40; x += 32) {
      const y = 60 + band * 44 + Math.sin(x / 210 + t * 0.35 + band * 1.7) * 34 + Math.sin(x / 67 + t * 0.8) * 9;
      x === -40 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = band === 1 ? 'rgba(90,255,170,0.5)' : 'rgba(60,220,190,0.34)';
    ctx.lineWidth = 26 - band * 6; ctx.lineCap = 'round'; ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 173) % W, y = (i * 97) % 300;
    if ((i * 31) % 5) ctx.fillRect(x, y, 2, 2);
  }
}
export function drawBlowingSnow(ctx, t) {
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
  for (let i = 0; i < 130; i++) {
    const x = ((i * 211 + t * 620) % (W + 120)) - 60;
    const y = (i * 137 + t * 260) % H;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 22, y + 7); ctx.stroke();
  }
}

export function drawTerrain(ctx, cam, front) {
  const pal = skyPalette(front);
  const visM = front.visKm * 1000 * 0.62;
  const cell = 270, n = 24;
  const heightCache = new Map();
  const cachedHeight = (x, z) => { const k = x + ',' + z; let v = heightCache.get(k); if (v === undefined) { v = terrainHeight(x, z); heightCache.set(k, v); } return v; };
  const cx = Math.round(cam.x / cell) * cell, cz = Math.round(cam.z / cell) * cell;
  const quads = [];
  for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
    const x = cx + i * cell, z = cz + j * cell;
    const d = Math.hypot(x + cell / 2 - cam.x, z + cell / 2 - cam.z);
    if (d > visM + 1600) continue;
    quads.push({ x, z, d });
  }
  quads.sort((a, b) => b.d - a.d);
  for (const q of quads) {
    const corners = [[q.x, q.z], [q.x + cell, q.z], [q.x + cell, q.z + cell], [q.x, q.z + cell]];
    const pts = [];
    let ok = true, hSum = 0;
    for (const [x, z] of corners) {
      const h = cachedHeight(x, z); hSum += h;
      const p = project(cam, x, h, z);
      if (!p) { ok = false; break; }
      pts.push(p);
    }
    if (!ok) continue;
    if (pts.every((p) => p.x < -260) || pts.every((p) => p.x > W + 260) || pts.every((p) => p.y > H + 200)) continue;
    const mx = q.x + cell / 2, mz = q.z + cell / 2, mh = hSum / 4;
    const kind = surfaceKind(mx, mz, mh);
    let col = SURFACE_COLOURS[kind].slice();
    // Slope shading from height gradient toward the sun.
    const shade = Math.max(0.62, Math.min(1.18, 1 + (cachedHeight(mx + 160, mz) - cachedHeight(mx - 160, mz)) / 420));
    const vary = 0.92 + ((Math.sin(mx * 12.9898 + mz * 78.233) * 43758.5453) % 1 + 1) % 1 * 0.16;
    col = col.map((v) => Math.min(255, v * shade * vary));
    if (kind === 'glacier') { const crack = Math.sin(mx / 90 + mz / 140) > 0.86; if (crack) col = [150, 196, 222]; }
    poly(ctx, pts, mixFog(col, pal.fog, q.d, visM));
    if (kind === 'lake' && q.d < 5200) { // sun glitter
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      const c = project(cam, mx, mh + 2, mz);
      if (c) ctx.fillRect(c.x - 14 * c.scale * 8, c.y, 28 * c.scale * 8, Math.max(1, c.scale * 3));
    }
  }
}

export function drawDistantPeaks(ctx, cam, front) {
  const pal = skyPalette(front);
  for (const peak of PEAKS) {
    const d = Math.hypot(peak.x - cam.x, peak.z - cam.z);
    if (d < 5200) continue;
    const top = project(cam, peak.x, peak.h * 0.82 + 260, peak.z);
    const left = project(cam, peak.x - peak.r, 200, peak.z);
    const right = project(cam, peak.x + peak.r, 200, peak.z);
    if (!top || !left || !right) continue;
    const t = Math.max(0, Math.min(0.85, d / (front.visKm * 620)));
    const base = [96, 110, 132];
    const col = `rgb(${base.map((v, i) => Math.round(v + (pal.fog[i] - v) * t)).join(',')})`;
    poly(ctx, [left, top, right], col);
    const snowL = { x: top.x + (left.x - top.x) * 0.34, y: top.y + (left.y - top.y) * 0.34 };
    const snowR = { x: top.x + (right.x - top.x) * 0.34, y: top.y + (right.y - top.y) * 0.34 };
    poly(ctx, [snowL, top, snowR], `rgba(246,250,255,${0.95 - t * 0.6})`);
  }
}

export function drawForestAndRocks(ctx, cam, front) {
  const pts = scatterPoints(cam.x, cam.z, 3400, 240, 7);
  const items = [];
  for (const p of pts) {
    const h = terrainHeight(p.x, p.z);
    const kind = surfaceKind(p.x, p.z, h);
    if (kind !== 'forest' && kind !== 'grass') continue;
    const pr = project(cam, p.x, h, p.z);
    if (pr && pr.fwd < 3600) items.push({ p, h, pr });
  }
  items.sort((a, b) => b.pr.fwd - a.pr.fwd);
  for (const { p, h, pr } of items.slice(0, 260)) {
    const s = Math.max(2, pr.scale * (16 + p.r * 12));
    ctx.fillStyle = p.r > 0.8 ? '#274d33' : '#356b43';
    ctx.beginPath();
    ctx.moveTo(pr.x, pr.y - s * 1.9); ctx.lineTo(pr.x - s * 0.55, pr.y); ctx.lineTo(pr.x + s * 0.55, pr.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a3826'; ctx.fillRect(pr.x - s * 0.07, pr.y - s * 0.18, s * 0.14, s * 0.2);
  }
}

export function drawStrip(ctx, cam, strip, t, isDest, windKt) {
  const hdg = strip.rwyHdg * Math.PI / 180;
  const fx = Math.sin(hdg), fz = Math.cos(hdg), rx = Math.cos(hdg), rz = -Math.sin(hdg);
  const y = strip.elevFt * 0.3048 + 1;
  const corner = (along, side) => project(cam, strip.x + fx * along + rx * side, y, strip.z + fz * along + rz * side);
  const pts = [corner(-380, -20), corner(380, -20), corner(380, 20), corner(-380, 20)];
  if (pts.some((p) => !p)) return;
  poly(ctx, pts, strip.surface === 'ice' || strip.surface === 'snow' ? '#cfe0ea' : '#4c4a44');
  // Centreline dashes + threshold bars.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(1, pts[0].scale * 2.2);
  for (let a = -330; a < 340; a += 62) {
    const p1 = corner(a, 0), p2 = corner(a + 34, 0);
    if (p1 && p2) { ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); }
  }
  for (const side of [-14, -7, 0, 7, 14]) {
    const p1 = corner(-368, side), p2 = corner(-318, side);
    if (p1 && p2) { ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); }
  }
  // Edge lights.
  for (let a = -360; a <= 360; a += 90) for (const side of [-23, 23]) {
    const p = corner(a, side);
    if (p) { ctx.fillStyle = isDest ? '#ffd24a' : '#cfe8ff'; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.4, p.scale * 2.4), 0, 7); ctx.fill(); }
  }
  // Hangar + windsock + beacon.
  drawHangar(ctx, cam, strip.x + rx * 95, strip.z + rz * 95, y, hdg);
  const sockBase = project(cam, strip.x + rx * 52, y, strip.z + rz * 52);
  const sockTop = project(cam, strip.x + rx * 52, y + 11, strip.z + rz * 52);
  if (sockBase && sockTop) {
    ctx.strokeStyle = '#e8e8e8'; ctx.lineWidth = Math.max(1, sockBase.scale * 1.4);
    ctx.beginPath(); ctx.moveTo(sockBase.x, sockBase.y); ctx.lineTo(sockTop.x, sockTop.y); ctx.stroke();
    const flap = Math.sin(t * (1 + windKt * 0.09)) * 0.25;
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath(); ctx.moveTo(sockTop.x, sockTop.y);
    ctx.lineTo(sockTop.x + sockTop.scale * 26, sockTop.y + sockTop.scale * (4 + flap * 10));
    ctx.lineTo(sockTop.x, sockTop.y + sockTop.scale * 7); ctx.closePath(); ctx.fill();
  }
  const beacon = project(cam, strip.x - rx * 70, y + 16, strip.z - rz * 70);
  if (beacon && Math.sin(t * 2.4) > 0) {
    ctx.fillStyle = 'rgba(80,255,140,0.9)'; ctx.beginPath(); ctx.arc(beacon.x, beacon.y, Math.max(2, beacon.scale * 3), 0, 7); ctx.fill();
  }
  // Name plate when close enough to read.
  const label = project(cam, strip.x, y + 46, strip.z);
  if (label && label.fwd < 6500) {
    ctx.font = `700 ${Math.max(11, Math.min(19, label.scale * 17))}px system-ui`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(8,20,32,0.62)';
    const text = `${strip.code} ${strip.name}`;
    const w = ctx.measureText(text).width + 14;
    ctx.fillRect(label.x - w / 2, label.y - 15, w, 21);
    ctx.fillStyle = isDest ? '#ffd24a' : '#eaf6ff'; ctx.fillText(text, label.x, label.y);
  }
}
function drawHangar(ctx, cam, x, z, y, hdg) {
  const fx = Math.sin(hdg), fz = Math.cos(hdg), rx = Math.cos(hdg), rz = -Math.sin(hdg);
  const pt = (a, s, h) => project(cam, x + fx * a + rx * s, y + h, z + fz * a + rz * s);
  const roof = [pt(-42, -20, 15), pt(42, -20, 15), pt(42, 20, 15), pt(-42, 20, 15)];
  const wall = [pt(-42, 20, 0), pt(42, 20, 0), pt(42, 20, 15), pt(-42, 20, 15)];
  const end = [pt(42, -20, 0), pt(42, 20, 0), pt(42, 20, 15), pt(42, -20, 15)];
  if ([...roof, ...wall, ...end].some((p) => !p)) return;
  poly(ctx, wall, '#7a4a34'); poly(ctx, end, '#8c5a3e'); poly(ctx, roof, '#b8452c');
}

export function drawRings(ctx, cam, rings, nextIdx, t) {
  rings.forEach((ring, i) => {
    const c = project(cam, ring.x, ring.altM, ring.z);
    if (!c) return;
    const pts = [];
    for (let a = 0; a <= 24; a++) {
      const th = a / 24 * Math.PI * 2;
      const p = project(cam, ring.x + Math.cos(th) * ring.r, ring.altM + Math.sin(th) * ring.r, ring.z);
      if (p) pts.push(p);
    }
    if (pts.length < 8) return;
    const isNext = i === nextIdx;
    ctx.beginPath();
    pts.forEach((p, j) => j === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.closePath();
    ctx.strokeStyle = ring.taken ? 'rgba(90,230,140,0.55)' : isNext ? '#ffb020' : 'rgba(120,220,255,0.75)';
    ctx.lineWidth = isNext ? 6 + Math.sin(t * 5) * 1.6 : 3.4;
    ctx.stroke();
    if (isNext) {
      ctx.strokeStyle = 'rgba(255,176,32,0.3)'; ctx.lineWidth = 15; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '800 17px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(`RING ${i + 1}`, c.x, c.y - ring.r * c.scale - 12);
    }
  });
}

export function drawClouds(ctx, cam, front, t) {
  const baseM = cloudBaseFt(front) * 0.3048;
  const dark = front.id === 'white' || front.id === 'aurora';
  for (let i = 0; i < 42; i++) {
    const gx = Math.floor(cam.x / 2600) + (i % 7) - 3;
    const gz = Math.floor(cam.z / 2600) + Math.floor(i / 7) - 3;
    const x = gx * 2600 + ((i * 977) % 1800) + t * front.windKt * 1.4 % 2600;
    const z = gz * 2600 + ((i * 613) % 1800);
    const y = baseM + (i % 5) * 130;
    const p = project(cam, x, y, z);
    if (!p || p.fwd > 15000) continue;
    const s = p.scale * (190 + (i % 4) * 80);
    ctx.fillStyle = dark ? 'rgba(96,108,128,0.5)' : 'rgba(255,255,255,0.55)';
    for (const [ox, oy, r] of [[-0.5, 0.08, 0.55], [0, -0.12, 0.8], [0.55, 0.05, 0.6], [0.15, 0.16, 0.7]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * s, p.y + oy * s * 0.4, r * s, r * s * 0.34, 0, 0, 7); ctx.fill();
    }
  }
}

// Rear three-quarter aircraft for chase/tower views, drawn in screen space.
export function drawAircraftSprite(ctx, x, y, size, rollDeg, pitchDeg, plane, f, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rollDeg * Math.PI / 180 * 0.85);
  const s = size / 100;
  ctx.scale(s, s * 0.8 * (1 - Math.abs(pitchDeg) / 160));
  // Shadow-side wing, far wing, fuselage, tail, prop disc.
  ctx.fillStyle = shade(plane.accent, 0.72);
  wingPath(ctx, -1, f); ctx.fill();
  ctx.fillStyle = plane.accent;
  wingPath(ctx, 1, f); ctx.fill();
  const body = ctx.createLinearGradient(0, -34, 0, 40);
  body.addColorStop(0, '#f4f6f8'); body.addColorStop(0.55, '#c9d2da'); body.addColorStop(1, '#8d9aa6');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -58); ctx.quadraticCurveTo(17, -30, 15, 6); ctx.quadraticCurveTo(13, 34, 6, 52);
  ctx.lineTo(-6, 52); ctx.quadraticCurveTo(-13, 34, -15, 6); ctx.quadraticCurveTo(-17, -30, 0, -58);
  ctx.fill();
  ctx.fillStyle = plane.accent; ctx.fillRect(-15, 2, 30, 9); // cheatline
  // Canopy with pilot silhouette.
  ctx.fillStyle = '#17384f';
  ctx.beginPath(); ctx.ellipse(0, -22, 10.5, 17, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(160,220,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-3.4, -28, 4.4, 9, -0.3, 0, 7); ctx.fill();
  ctx.fillStyle = '#0d2436'; ctx.beginPath(); ctx.arc(0, -16, 5.2, 0, 7); ctx.fill();
  // Tailplane + fin.
  ctx.fillStyle = plane.accent;
  ctx.beginPath(); ctx.moveTo(-40, 50); ctx.lineTo(40, 50); ctx.lineTo(30, 60); ctx.lineTo(-30, 60); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-3, 34); ctx.lineTo(3, 34); ctx.lineTo(4, 58); ctx.lineTo(-4, 58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '800 8px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(plane.name.split(' ')[1] || '', 0, 56);
  // Prop disc + spinner (nose is away in chase view, disc rims the cowling).
  ctx.strokeStyle = 'rgba(30,36,44,0.26)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(0, -56, 31, 8, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  const pa = t * (4 + f.throttle * 26);
  ctx.beginPath(); ctx.moveTo(Math.cos(pa) * -38, -56 + Math.sin(pa) * 10); ctx.lineTo(Math.cos(pa) * 38, -56 - Math.sin(pa) * 10); ctx.stroke();
  // Gear + cargo pod.
  if (f.gearDown) {
    ctx.strokeStyle = '#2c343c'; ctx.lineWidth = 4;
    for (const gx of [-17, 17]) { ctx.beginPath(); ctx.moveTo(gx * 0.5, 26); ctx.lineTo(gx, 44); ctx.stroke();
      ctx.fillStyle = '#1c2126'; ctx.beginPath(); ctx.ellipse(gx, 48, 6, 9, 0, 0, 7); ctx.fill(); }
  }
  ctx.fillStyle = shade(plane.accent, 0.85);
  ctx.beginPath(); ctx.ellipse(0, 34, 11, 15, 0, 0, 7); ctx.fill();
  // Nav lights.
  ctx.fillStyle = '#ff4040'; ctx.beginPath(); ctx.arc(-118, 8, 4, 0, 7); ctx.fill();
  ctx.fillStyle = '#40ff80'; ctx.beginPath(); ctx.arc(118, 8, 4, 0, 7); ctx.fill();
  ctx.restore();
}
function wingPath(ctx, side, f) {
  ctx.beginPath();
  ctx.moveTo(side * 10, -8);
  ctx.lineTo(side * 122, 4 + (side < 0 ? 3 : 0));
  ctx.lineTo(side * 122, 15);
  ctx.lineTo(side * 12, 16 + f.flaps * 5);
  ctx.closePath();
}
export function shade(hex, mult) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) * mult), g = Math.min(255, ((n >> 8) & 255) * mult), b = Math.min(255, (n & 255) * mult);
  return `rgb(${r|0},${g|0},${b|0})`;
}

export function drawScene(ctx, state) {
  const { f, plane, front, rings, nextRing, destStrip, cameraMode, t } = state;
  const cam = makeCamera(f, cameraMode, destStrip);
  drawSky(ctx, front, t, cam);
  drawDistantPeaks(ctx, cam, front);
  drawTerrain(ctx, cam, front);
  for (const strip of STRIPS) {
    const d = Math.hypot(strip.x - cam.x, strip.z - cam.z);
    if (d < 9500) drawStrip(ctx, cam, strip, t, destStrip && strip.id === destStrip.id, front.windKt);
  }
  drawForestAndRocks(ctx, cam, front);
  drawRings(ctx, cam, rings, nextRing, t);
  drawClouds(ctx, cam, front, t);
  if (cameraMode === 'chase') {
    drawAircraftSprite(ctx, W / 2, H * 0.64 + Math.sin(t * 2.1) * 3, 228, f.rollDeg, f.pitchDeg, plane, f, t);
  } else if (cameraMode === 'tower') {
    const p = project(cam, f.x, f.altM, f.z);
    if (p) drawAircraftSprite(ctx, p.x, p.y, Math.max(26, Math.min(260, p.scale * 260)), f.rollDeg, f.pitchDeg, plane, f, t);
  }
  return cam;
}
