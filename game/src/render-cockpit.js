// Cockpit panel with seven lit gauges, HUD tapes, damage board and warnings.

import { W, H, shade } from './render-scene.js';
import { PARTS } from './data-aircraft.js';
import { compassLabel, clamp } from './flight-physics.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function panel(ctx, x, y, w, h, alpha = 0.82) {
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = `rgba(10,22,34,${alpha})`; ctx.fill();
  ctx.strokeStyle = 'rgba(140,200,235,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
}
export function text(ctx, str, x, y, size = 15, colour = '#eaf6ff', align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.fillStyle = colour; ctx.fillText(str, x, y);
}

function gauge(ctx, cx, cy, r, label, valueText, frac, colour, warn) {
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7);
  ctx.fillStyle = '#0b1622'; ctx.fill();
  ctx.strokeStyle = warn ? '#ff5040' : 'rgba(150,205,240,0.7)'; ctx.lineWidth = warn ? 3 : 2; ctx.stroke();
  // Tick arc.
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    ctx.strokeStyle = i >= 8 ? '#ff7a5c' : '#9fc6de'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 7), cy + Math.sin(a) * (r - 7));
    ctx.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2));
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = colour; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r - 10), cy + Math.sin(a) * (r - 10)); ctx.stroke();
  ctx.fillStyle = '#dfeef8'; ctx.beginPath(); ctx.arc(cx, cy, 3.6, 0, 7); ctx.fill();
  text(ctx, label, cx, cy + r * 0.52, 10.5, '#8fb8d4', 'center', 700);
  text(ctx, valueText, cx, cy + r * 0.52 + 15, 13.5, warn ? '#ff8a76' : '#ffffff', 'center', 800);
}

function attitudeBall(ctx, cx, cy, r, pitchDeg, rollDeg) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
  ctx.translate(cx, cy); ctx.rotate(-rollDeg * Math.PI / 180);
  const off = pitchDeg * 1.5;
  ctx.fillStyle = '#3d8fd1'; ctx.fillRect(-r, -r + off, r * 2, r);
  ctx.fillStyle = '#7a5a38'; ctx.fillRect(-r, off, r * 2, r);
  ctx.fillStyle = '#fff'; ctx.fillRect(-r, off - 1.2, r * 2, 2.4);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.6;
  for (const d of [-20, -10, 10, 20]) {
    ctx.beginPath(); ctx.moveTo(-r * 0.36, off + d * 1.5); ctx.lineTo(r * 0.36, off + d * 1.5); ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7);
  ctx.strokeStyle = 'rgba(150,205,240,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  // Fixed aircraft symbol.
  ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - r * 0.62, cy); ctx.lineTo(cx - r * 0.18, cy);
  ctx.lineTo(cx, cy + 5); ctx.lineTo(cx + r * 0.18, cy); ctx.lineTo(cx + r * 0.62, cy); ctx.stroke();
  text(ctx, 'ATTITUDE', cx, cy + r + 15, 10.5, '#8fb8d4', 'center', 700);
}

export function drawCockpit(ctx, state) {
  const { f, plane, stats, contract } = state;
  const altFt = Math.round(f.altM * 3.28084);
  // Windscreen pillars + glareshield.
  ctx.fillStyle = '#141c24';
  ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, 300); ctx.lineTo(150, 470); ctx.lineTo(210, H); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(W, H); ctx.lineTo(W, 300); ctx.lineTo(W - 150, 470); ctx.lineTo(W - 210, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(plane.accent, 0.5);
  ctx.fillRect(0, 468, 150, 7); ctx.fillRect(W - 150, 468, 150, 7);
  // Main panel.
  const py = 512;
  const grad = ctx.createLinearGradient(0, py, 0, H);
  grad.addColorStop(0, '#232f3a'); grad.addColorStop(1, '#111922');
  ctx.fillStyle = grad; ctx.fillRect(120, py, W - 240, H - py);
  ctx.strokeStyle = 'rgba(160,210,245,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(120, py); ctx.lineTo(W - 120, py); ctx.stroke();
  // Yoke.
  ctx.save(); ctx.translate(430, 668); ctx.rotate(f.rollDeg * Math.PI / 180 * 0.7);
  ctx.strokeStyle = '#0c1116'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-72, -16); ctx.quadraticCurveTo(0, 22, 72, -16); ctx.stroke();
  ctx.strokeStyle = '#39434d'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-72, -16); ctx.quadraticCurveTo(0, 22, 72, -16); ctx.stroke();
  ctx.restore();
  // Seven gauges + attitude.
  const gy = 584, r = 45;
  gauge(ctx, 218, gy, r, 'AIRSPEED KT', String(Math.round(f.speedKt)), f.speedKt / 180, '#7ee2ff', f.speedKt < stats.stallKt && !f.onGround);
  attitudeBall(ctx, 340, gy - 6, 52, f.pitchDeg, f.rollDeg);
  gauge(ctx, 462, gy, r, 'ALTITUDE FT', altFt.toLocaleString('en-US'), altFt / 12000, '#aef2b0', false);
  gauge(ctx, 584, gy, r, 'HEADING', `${String(Math.round(f.headingDeg)).padStart(3, '0')}° ${compassLabel(f.headingDeg)}`, f.headingDeg / 360, '#ffd24a', false);
  gauge(ctx, 706, gy, r, 'VERT SPEED', `${f.vsiFpm >= 0 ? '+' : ''}${Math.round(f.vsiFpm)}`, 0.5 + f.vsiFpm / 4000, '#c9a8ff', f.vsiFpm < -1100);
  gauge(ctx, 828, gy, r, 'FUEL GAL', f.fuelGal.toFixed(0), f.fuelGal / stats.fuelGal, '#ffb35c', f.fuelGal / stats.fuelGal < 0.16);
  gauge(ctx, 950, gy, r, 'ENG HEAT', `${Math.round(f.heat * 100)}%`, f.heat, '#ff8a5c', f.heat > 0.88);
  gauge(ctx, 1072, gy, r, 'ICING', `${Math.round(f.icingPct)}%`, f.icingPct / 100, '#9fe8ff', f.icingPct > 45);
  // Throttle / flaps / gear quadrant.
  panel(ctx, 1168, 528, 96, 168, 0.55);
  text(ctx, 'THR', 1216, 550, 11, '#8fb8d4', 'center', 700);
  ctx.fillStyle = '#0b1622'; ctx.fillRect(1204, 560, 24, 78);
  ctx.fillStyle = '#ffb020'; ctx.fillRect(1204, 560 + (1 - f.throttle) * 78, 24, f.throttle * 78);
  text(ctx, `${Math.round(f.throttle * 100)}%`, 1216, 656, 13, '#fff', 'center', 800);
  text(ctx, `FLAP ${f.flaps}${f.flapsJammed ? ' JAM' : ''}`, 1216, 676, 11.5, f.flapsJammed ? '#ff8a76' : '#cfe8f8', 'center', 700);
  text(ctx, f.gearDown ? 'GEAR ▼' : 'GEAR ▲', 1216, 692, 11.5, f.gearDown ? '#7ee2a0' : '#ffd24a', 'center', 700);
  // Placard.
  text(ctx, `${plane.name} · ${contract ? contract.name : ''}`, 218, 700, 12.5, '#9fc6de', 'center', 700);
}

export function drawHud(ctx, state) {
  const { f, stats, contract, nextRing, rings, destStrip, weather, message, subMessage, divertOffer } = state;
  const altFt = Math.round(f.altM * 3.28084);
  // Top strip: ALT / SPD / HDG big and explicit.
  panel(ctx, 16, 14, 520, 62);
  text(ctx, `ALT ${altFt.toLocaleString('en-US')} ft`, 34, 54, 27, '#aef2b0', 'left', 800);
  text(ctx, `SPD ${Math.round(f.speedKt)} kt`, 238, 54, 27, '#7ee2ff', 'left', 800);
  text(ctx, `HDG ${String(Math.round(f.headingDeg)).padStart(3, '0')}°`, 408, 54, 27, '#ffd24a', 'left', 800);
  // Objective panel.
  panel(ctx, W - 436, 14, 420, 96);
  const target = nextRing < rings.length ? `RING ${nextRing + 1} / ${rings.length}` : `LAND ${destStrip.code} ${destStrip.name}`;
  text(ctx, `▸ ${target}`, W - 416, 46, 21, '#ffb020', 'left', 800);
  if (contract) text(ctx, `#${contract.n} ${contract.name} · ${contract.kg} kg · ${contract.pay} cr`, W - 416, 72, 15, '#eaf6ff');
  text(ctx, weather ? weatherLine(weather) : '', W - 416, 94, 13.5, '#9fc6de');
  // Damage board.
  panel(ctx, 16, 88, 196, 196);
  text(ctx, 'AIRFRAME', 30, 112, 13, '#8fb8d4', 'left', 800);
  PARTS.forEach((p, i) => {
    const y = 132 + i * 20, dmg = f.damage[p.id] || 0;
    text(ctx, p.name, 30, y, 13, '#dfeef8');
    ctx.fillStyle = '#0b1622'; ctx.fillRect(104, y - 10, 62, 9);
    ctx.fillStyle = dmg > 55 ? '#ff5040' : dmg > 25 ? '#ffb020' : '#4ade80';
    ctx.fillRect(104, y - 10, 62 * (1 - dmg / 100), 9);
    text(ctx, `${100 - dmg}%`, 172, y, 12, '#9fc6de');
  });
  // Fuel + icing mini-bars under damage.
  const fuelPct = Math.round(f.fuelGal / stats.fuelGal * 100);
  text(ctx, `FUEL ${fuelPct}%`, 30, 268, 13, fuelPct < 16 ? '#ff8a76' : '#dfeef8', 'left', 700);
  text(ctx, `ICE ${Math.round(f.icingPct)}%`, 118, 268, 13, f.icingPct > 45 ? '#ff8a76' : '#dfeef8', 'left', 700);
  // Centre messages / warnings.
  if (message) {
    ctx.font = '800 30px system-ui'; ctx.textAlign = 'center';
    const w = ctx.measureText(message).width + 44;
    panel(ctx, W / 2 - w / 2, 96, w, subMessage ? 76 : 52, 0.78);
    text(ctx, message, W / 2, 132, 30, state.messageColour || '#ffffff', 'center', 800);
    if (subMessage) text(ctx, subMessage, W / 2, 160, 16, '#cfe8f8', 'center', 600);
  }
  if (divertOffer) {
    panel(ctx, W / 2 - 330, 186, 660, 92, 0.9);
    ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 2.4; roundRect(ctx, W / 2 - 330, 186, 660, 92, 12); ctx.stroke();
    text(ctx, `📻 RADIO: front closing — divert to ${divertOffer.code} ${divertOffer.name}?`, W / 2, 222, 20, '#ffd24a', 'center', 800);
    text(ctx, 'Y = divert (safe, half pay)    N = push on (full pay, full weather)', W / 2, 252, 16.5, '#eaf6ff', 'center', 700);
  }
  // Stall / terrain warnings.
  const warnings = [];
  if (!f.onGround && f.speedKt < stats.stallKt * 1.08) warnings.push('STALL');
  if (f.carbIce) warnings.push('CARB ICE — press H');
  if (f.icingPct > 55) warnings.push('SEVERE ICING — press I');
  if (f.heat > 0.9) warnings.push('ENGINE HOT');
  if (fuelPct < 10 && !f.onGround) warnings.push('LOW FUEL');
  warnings.forEach((wmsg, i) => {
    const blink = Math.sin(performance.now() / 160) > -0.2;
    if (!blink) return;
    panel(ctx, W / 2 - 150, 292 + i * 40, 300, 34, 0.85);
    text(ctx, `⚠ ${wmsg}`, W / 2, 315 + i * 40, 17, '#ff8a76', 'center', 800);
  });
  // Controls hint.
  text(ctx, 'W/S throttle · ←→ bank · ↑↓ pitch · F flaps · G gear · C camera · P assist · M mute', W / 2, H - 10, 13.5, 'rgba(230,244,255,0.85)', 'center', 600);
}
function weatherLine(w) {
  return `${w.front.name} · wind ${String(Math.round(w.windFromDeg)).padStart(3, '0')}°/${Math.round(w.windKt)}kt g${Math.round(w.windKt + w.gustKt)} · vis ${w.visKm}km`;
}
