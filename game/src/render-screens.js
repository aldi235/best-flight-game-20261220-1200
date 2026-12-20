// Menu screens: career chart + contract book + fuel planner, hangar with
// 5 aircraft / 24 refits / 28 feats, flight-recorder debrief + turnaround.

import { W, H, drawAircraftSprite } from './render-scene.js';
import { panel, text, roundRect } from './render-cockpit.js';
import { CONTRACTS, FRONTS, STRIPS, stripById, frontById, contractDistanceKm, contractBearingDeg } from './data-contracts.js';
import { AIRCRAFT, REFITS, REFIT_CATEGORIES, PARTS, effectiveStats, repairBill } from './data-aircraft.js';
import { FEATS, earnedFeats } from './data-feats.js';
import { PEAKS, LAKES, GLACIERS } from './world-terrain.js';
import { fuelPlan } from './flight-physics.js';
import { rankTitle, seasonProgress } from './career.js';

export const BUTTONS = {
  takeoff: { x: 1010, y: 606, w: 226, h: 48, label: '▶ TAKE OFF  (Enter)' },
  hangar: { x: 770, y: 606, w: 226, h: 48, label: 'HANGAR  (Tab)' },
  backCareer: { x: 24, y: 656, w: 210, h: 44, label: '◀ CONTRACTS (Tab)' },
  repair: { x: 700, y: 606, w: 250, h: 50, label: 'REPAIR ALL  (R)' },
  next: { x: 972, y: 606, w: 264, h: 50, label: 'NEXT CONTRACT  (Enter)' },
};
export function drawButton(ctx, b, primary, t = 0) {
  roundRect(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fillStyle = primary ? '#e8452c' : 'rgba(22,44,64,0.92)'; ctx.fill();
  ctx.strokeStyle = primary ? '#ffb59d' : 'rgba(140,200,235,0.6)'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 6, 16.5, '#ffffff', 'center', 800);
}
function backdrop(ctx, title, subtitle, career) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#10273d'); g.addColorStop(0.6, '#173a56'); g.addColorStop(1, '#0d1d2c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Faint contour rings.
  ctx.strokeStyle = 'rgba(120,190,230,0.09)'; ctx.lineWidth = 1.4;
  for (let i = 1; i < 9; i++) { ctx.beginPath(); ctx.ellipse(1120, 40, i * 92, i * 58, 0.4, 0, 7); ctx.stroke(); }
  text(ctx, title, 28, 46, 34, '#ffffff', 'left', 900);
  text(ctx, subtitle, 30, 72, 15.5, '#a9cde4');
  if (career) {
    const prog = seasonProgress(career);
    panel(ctx, 846, 14, 406, 66);
    text(ctx, `${rankTitle(career)} · ${career.credits.toLocaleString('en-US')} cr`, 866, 42, 19, '#ffd24a', 'left', 800);
    text(ctx, `Season ${prog.done}/16 delivered (${prog.pct}%) · ${earnedFeats(career.stats).length}/28 feats · ${career.refits.length}/24 refits`, 866, 66, 14.5, '#cfe8f8');
  }
}

// ---- Career: chart + contract book + fuel planner ----
export function chartXY(x, z, box) {
  return { x: box.x + (x + 7200) / 14400 * box.w, y: box.y + box.h - (z + 5600) / 12800 * box.h };
}
export function drawChart(ctx, box, selected, career) {
  panel(ctx, box.x - 8, box.y - 30, box.w + 16, box.h + 42, 0.9);
  text(ctx, 'ICEFIELD CHART — 14 strips · 12 peaks · 5 glaciers · 6 lakes', box.x, box.y - 10, 14.5, '#8fb8d4', 'left', 800);
  const g = ctx.createLinearGradient(0, box.y, 0, box.y + box.h);
  g.addColorStop(0, '#274b3a'); g.addColorStop(1, '#3d5c46');
  ctx.fillStyle = g; ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
  for (const L of LAKES) {
    const p = chartXY(L.x, L.z, box);
    ctx.fillStyle = '#40b2c4';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, L.rx / 14400 * box.w, L.rz / 12800 * box.h, -L.rot, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(220,242,252,0.95)'; ctx.lineCap = 'round';
  for (const gl of GLACIERS) {
    const a = chartXY(gl.x1, gl.z1, box), b = chartXY(gl.x2, gl.z2, box);
    ctx.lineWidth = gl.w / 14400 * box.w * 0.85;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  for (const peak of PEAKS) {
    const p = chartXY(peak.x, peak.z, box), s = 7 + peak.h / 190;
    ctx.fillStyle = '#e9f2f8';
    ctx.beginPath(); ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x - s * 0.8, p.y + s * 0.6); ctx.lineTo(p.x + s * 0.8, p.y + s * 0.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = '600 9.5px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(peak.name, p.x, p.y + s * 0.6 + 11);
  }
  // Selected route.
  const a = chartXY(stripById(selected.from).x, stripById(selected.from).z, box);
  const b = chartXY(stripById(selected.to).x, stripById(selected.to).z, box);
  ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.moveTo(a.x, a.y);
  ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 34, b.x, b.y); ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < selected.rings; i++) {
    const t = (i + 1) / (selected.rings + 1);
    const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * 34;
    ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.stroke();
  }
  for (const s of STRIPS) {
    const p = chartXY(s.x, s.z, box);
    const isEnd = s.id === selected.from || s.id === selected.to;
    ctx.fillStyle = isEnd ? '#ffb020' : '#ffffff';
    ctx.beginPath(); ctx.arc(p.x, p.y, isEnd ? 6 : 4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#10273d'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = isEnd ? '#ffd24a' : 'rgba(255,255,255,0.92)';
    ctx.font = `${isEnd ? 800 : 700} 11px system-ui`; ctx.textAlign = 'left';
    ctx.fillText(s.code, p.x + 8, p.y + 4);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(140,200,235,0.5)'; ctx.strokeRect(box.x, box.y, box.w, box.h);
  text(ctx, 'N ↑', box.x + box.w - 34, box.y + 22, 15, '#ffffff', 'left', 800);
}

export function drawCareer(ctx, state) {
  const { career, selectedIdx, plane } = state;
  const sel = CONTRACTS[selectedIdx];
  backdrop(ctx, 'KESTREL LINE', '16 contracts · 5 aircraft · 24 refits · 28 feats — glacier freight over the Patagonian icefields', career);
  drawChart(ctx, { x: 28, y: 122, w: 552, h: 392 }, sel, career);
  // Contract book.
  panel(ctx, 604, 92, 652, 430, 0.9);
  text(ctx, 'CONTRACT BOOK — ↑↓ choose · 4 weather fronts', 622, 118, 15, '#8fb8d4', 'left', 800);
  CONTRACTS.forEach((c, i) => {
    const y = 142 + i * 23.4;
    const front = frontById(c.front);
    if (i === selectedIdx) { roundRect(ctx, 614, y - 15, 632, 23, 6); ctx.fillStyle = 'rgba(232,69,44,0.32)'; ctx.fill();
      ctx.strokeStyle = '#ff8a6a'; ctx.stroke(); }
    ctx.fillStyle = front.tint; ctx.beginPath(); ctx.arc(630, y - 4, 5.5, 0, 7); ctx.fill();
    const done = career.done[c.n];
    text(ctx, `${c.n}. ${c.name}`, 644, y, 15, i === selectedIdx ? '#ffffff' : '#d7e9f5', 'left', i === selectedIdx ? 800 : 600);
    text(ctx, `${stripById(c.from).code}→${stripById(c.to).code}`, 916, y, 13.5, '#9fc6de');
    text(ctx, `${c.kg}kg`, 992, y, 13.5, '#9fc6de');
    text(ctx, `${c.pay}cr`, 1052, y, 13.5, '#ffd24a', 'left', 700);
    text(ctx, done ? `✓ ${done.grade}` : `${c.rings}◎`, 1128, y, 13.5, done ? '#4ade80' : '#7fa8c4', 'left', 700);
    text(ctx, front.name.split(' ')[0], 1180, y, 12, front.tint);
  });
  // Fuel planner strip.
  panel(ctx, 20, 536, 1240, 156, 0.92);
  const stats = effectiveStats(plane, career.refits);
  const km = contractDistanceKm(sel) * 7;
  const chartKm = contractDistanceKm(sel);
  const plan = fuelPlan(chartKm, stats, sel.kg, frontById(sel.front).windKt);
  const front = frontById(sel.front);
  text(ctx, `#${sel.n} ${sel.name} — ${stripById(sel.from).name} → ${stripById(sel.to).name}`, 40, 566, 20, '#ffffff', 'left', 800);
  text(ctx, sel.brief, 40, 590, 15, '#cfe8f8');
  text(ctx, `Cargo: ${sel.cargo} (${sel.kg}/${stats.cargoKg} kg) · Hazard: ${sel.hazard}`, 40, 614, 14.5, '#9fc6de');
  text(ctx, `${front.name}: wind ${front.windKt}kt g${front.windKt + front.gustKt} · icing ${Math.round(front.icing * 100)}% · vis ${front.visKm}km`, 40, 634, 13.5, front.tint);
  // Fuel bar.
  text(ctx, `FUEL PLANNER  ${km.toFixed(0)} km · bearing ${String(Math.round(contractBearingDeg(sel))).padStart(3, '0')}° · need ${plan.neededGal.toFixed(0)} gal`, 40, 656, 14.5, '#8fb8d4', 'left', 800);
  ctx.fillStyle = '#0b1622'; roundRect(ctx, 40, 662, 420, 13, 7); ctx.fill();
  const needFrac = Math.min(1, plan.neededGal / stats.fuelGal);
  ctx.fillStyle = plan.ok ? '#ffb020' : '#ff5040'; roundRect(ctx, 40, 662, 420 * needFrac, 13, 7); ctx.fill();
  ctx.fillStyle = '#4ade80'; if (plan.ok) ctx.fillRect(40 + 420 * needFrac, 662, 420 * (1 - needFrac), 14);
  text(ctx, `reserve ${plan.reservePct}% — ${plan.verdict}`, 476, 674, 15, plan.ok ? '#4ade80' : '#ff8a76', 'left', 800);
  text(ctx, `${plane.name} · cruise ${Math.round(stats.cruiseKt)}kt · climb ${Math.round(stats.climbFpm)}fpm · stall ${Math.round(stats.stallKt)}kt`, 40, 688, 0.1, '#7fa8c4');
  if (sel.kg > stats.cargoKg) text(ctx, '⚠ OVER CARGO LIMIT — pick a bigger aircraft or cargo refit', 476, 656, 14.5, '#ff8a76', 'left', 800);
  drawButton(ctx, BUTTONS.hangar, false);
  drawButton(ctx, BUTTONS.takeoff, true);
  // Season log mini.
  if (career.log.length) {
    const last = career.log[0];
    text(ctx, `Last: #${last.contractN} ${last.delivered ? `delivered grade ${last.grade} (+${last.pay}cr)` : last.outcome}`, 28, 700, 13.5, '#7fa8c4');
  }
}

// ---- Hangar: aircraft, refits, feats ----
export function drawHangar(ctx, state) {
  const { career, plane, hangarSel } = state;
  backdrop(ctx, 'HANGAR', '5 aircraft · 24 refits in 6 categories · 28 feats — ←→ aircraft, ↑↓ refit, Enter buy/fit', career);
  AIRCRAFT.forEach((p, i) => {
    const x = 20 + i * 252, y = 92, w = 240, h = 238;
    const owned = career.ownedPlanes.includes(p.id);
    const active = plane.id === p.id;
    panel(ctx, x, y, w, h, active ? 0.96 : 0.86);
    if (active) { ctx.strokeStyle = p.accent; ctx.lineWidth = 3; roundRect(ctx, x, y, w, h, 12); ctx.stroke(); }
    ctx.fillStyle = p.accent; roundRect(ctx, x, y, w, 34, 10); ctx.fill();
    text(ctx, p.name, x + 14, y + 23, 18, '#ffffff', 'left', 900);
    text(ctx, active ? 'ACTIVE' : owned ? 'OWNED' : `${p.price} cr`, x + w - 14, y + 23, 13.5, '#ffffff', 'right', 800);
    ctx.save(); ctx.beginPath(); ctx.rect(x + 3, y + 36, w - 6, 104); ctx.clip();
    drawAircraftSprite(ctx, x + w / 2, y + 96, 84, i % 2 ? 7 : -7, 0, p, { gearDown: true, flaps: 1, throttle: 0.25 }, state.t);
    ctx.restore();
    text(ctx, p.role, x + w / 2, y + 152, 14, '#ffd24a', 'center', 700);
    const rows = [['Cruise', `${p.cruiseKt} kt`, p.cruiseKt / 160], ['Climb', `${p.climbFpm} fpm`, p.climbFpm / 1200],
      ['Fuel', `${p.fuelGal} gal`, p.fuelGal / 100], ['Cargo', `${p.cargoKg} kg`, p.cargoKg / 750],
      ['Ice tol', `${Math.round(p.iceTol * 100)}%`, p.iceTol], ['Stall', `${p.stallKt} kt`, 1 - p.stallKt / 80]];
    rows.forEach(([label, val, frac], j) => {
      const ry = y + 172 + j * 0; // compact two-column stat grid below
    });
    rows.forEach(([label, val, frac], j) => {
      const col = j % 2, row = Math.floor(j / 2);
      const sx = x + 14 + col * 116, sy = y + 176 + row * 20;
      text(ctx, label, sx, sy, 12, '#8fb8d4', 'left', 700);
      text(ctx, val, sx + 104, sy, 12.5, '#ffffff', 'right', 700);
      ctx.fillStyle = '#0b1622'; ctx.fillRect(sx, sy + 4, 104, 5);
      ctx.fillStyle = p.accent; ctx.fillRect(sx, sy + 4, 104 * Math.max(0.04, Math.min(1, frac)), 5);
    });
  });
  // Refits grid (left) + feats (right).
  panel(ctx, 20, 342, 788, 302, 0.9);
  text(ctx, 'REFITS — 24 across Engine · Airframe · De-ice · Avionics · Cargo · Survival', 38, 368, 15, '#8fb8d4', 'left', 800);
  REFITS.forEach((r, i) => {
    const col = Math.floor(i / 6), row = i % 6;
    const x = 38 + col * 192, y = 392 + row * 40;
    const owned = career.refits.includes(r.id);
    if (i === hangarSel) { roundRect(ctx, x - 6, y - 17, 186, 36, 7); ctx.fillStyle = 'rgba(232,69,44,0.3)'; ctx.fill();
      ctx.strokeStyle = '#ff8a6a'; ctx.stroke(); }
    text(ctx, `${owned ? '✓' : '·'} ${r.name}`, x, y, 13.5, owned ? '#4ade80' : '#eaf6ff', 'left', 700);
    text(ctx, owned ? r.cat : `${r.cost} cr · ${r.cat}`, x + 14, y + 16, 11.5, '#8fb8d4');
  });
  const selRefit = REFITS[hangarSel];
  text(ctx, `${selRefit.name}: ${selRefit.effect}`, 38, 634, 14.5, '#ffd24a', 'left', 700);
  panel(ctx, 824, 342, 436, 302, 0.9);
  const earned = new Set(earnedFeats(career.stats).map((f) => f.id));
  text(ctx, `FEATS ${earned.size}/28`, 842, 368, 15, '#8fb8d4', 'left', 800);
  FEATS.forEach((f, i) => {
    const col = Math.floor(i / 14), row = i % 14;
    const x = 842 + col * 214, y = 390 + row * 16.8;
    text(ctx, `${earned.has(f.id) ? '★' : '☆'} ${f.name}`, x, y, 12.5, earned.has(f.id) ? '#ffd24a' : '#7fa8c4', 'left', earned.has(f.id) ? 800 : 600);
  });
  text(ctx, 'Season log', 842, 632, 13, '#8fb8d4', 'left', 800);
  career.log.slice(0, 1).forEach((e) => {
    text(ctx, `#${e.contractN} ${e.delivered ? `grade ${e.grade} +${e.pay}cr` : e.outcome}`, 930, 632, 13, '#cfe8f8');
  });
  drawButton(ctx, BUTTONS.backCareer, false);
  text(ctx, `Credits ${career.credits.toLocaleString('en-US')} cr — Enter buys selected refit / aircraft`, 640, 684, 14.5, '#9fc6de', 'center', 700);
}

// ---- Debrief: flight recorder + turnaround ----
export function drawDebrief(ctx, state) {
  const { career, result, f } = state;
  backdrop(ctx, result.delivered ? 'DELIVERED' : 'SORTIE OVER', `Contract #${result.contract.n} ${result.contract.name} — flight recorder debrief`, career);
  // Grade medallion.
  panel(ctx, 28, 96, 300, 300, 0.92);
  const gradeColour = { S: '#ffd24a', A: '#4ade80', B: '#7ee2ff', C: '#ffb35c', D: '#ff8a5c', F: '#ff5040' }[result.grade] || '#fff';
  ctx.beginPath(); ctx.arc(178, 218, 84, 0, 7);
  ctx.fillStyle = '#0b1622'; ctx.fill(); ctx.strokeStyle = gradeColour; ctx.lineWidth = 6; ctx.stroke();
  text(ctx, result.grade, 178, 252, 96, gradeColour, 'center', 900);
  text(ctx, result.delivered ? `Landing score ${result.score}/100` : result.outcome, 178, 338, 18, '#ffffff', 'center', 800);
  text(ctx, result.delivered ? `sink ${Math.round(Math.abs(result.sinkFpm))} fpm · centreline ${result.centreM.toFixed(1)} m` : 'cargo lost — insurance covers the airframe', 178, 366, 14, '#9fc6de', 'center');
  // Recorder trace.
  panel(ctx, 348, 96, 584, 300, 0.92);
  text(ctx, 'FLIGHT RECORDER — altitude (green) · speed (cyan) · rings (gold)', 368, 124, 14.5, '#8fb8d4', 'left', 800);
  const gx = 372, gy = 140, gw = 536, gh = 196;
  ctx.strokeStyle = 'rgba(140,200,235,0.25)';
  for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(gx, gy + gh * i / 4); ctx.lineTo(gx + gw, gy + gh * i / 4); ctx.stroke(); }
  const trace = result.trace;
  if (trace.length > 1) {
    const maxAlt = Math.max(600, ...trace.map((p) => p.altFt));
    const drawLine = (get, max, colour) => {
      ctx.strokeStyle = colour; ctx.lineWidth = 2.6; ctx.beginPath();
      trace.forEach((p, i) => {
        const x = gx + i / (trace.length - 1) * gw;
        const y = gy + gh - Math.min(1, get(p) / max) * gh;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.stroke();
    };
    drawLine((p) => p.altFt, maxAlt, '#4ade80');
    drawLine((p) => p.speedKt, 180, '#7ee2ff');
    trace.forEach((p, i) => {
      if (p.ring) { const x = gx + i / (trace.length - 1) * gw;
        ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.arc(x, gy + 14, 5, 0, 7); ctx.fill(); }
    });
  }
  const statsRows = [
    ['Rings', `${result.ringsTaken}/${result.ringsTotal}`], ['Distance', `${result.distanceKm.toFixed(1)} km`],
    ['Air time', `${Math.floor(result.airborneSec / 60)}m ${Math.round(result.airborneSec % 60)}s`],
    ['Max altitude', `${Math.round(result.maxAltFt).toLocaleString('en-US')} ft`],
    ['Fuel left', `${result.fuelLeftPct}%`], ['Max icing', `${Math.round(result.maxIcing)}%`],
  ];
  statsRows.forEach(([k, v], i) => {
    const x = 368 + (i % 3) * 192, y = 362 + Math.floor(i / 3) * 24;
    text(ctx, k, x, y, 13, '#8fb8d4', 'left', 700);
    text(ctx, v, x + 168, y, 15, '#ffffff', 'right', 800);
  });
  // Pay + damage / turnaround.
  panel(ctx, 952, 96, 300, 300, 0.92);
  text(ctx, 'PAY & TURNAROUND', 972, 124, 14.5, '#8fb8d4', 'left', 800);
  result.payLines.forEach(([k, v], i) => {
    text(ctx, k, 972, 152 + i * 24, 14.5, '#cfe8f8');
    text(ctx, v, 1232, 152 + i * 24, 14.5, '#ffd24a', 'right', 700);
  });
  const bill = repairBill(career.damage);
  text(ctx, `Damage now — repair bill ${bill} cr`, 972, 152 + result.payLines.length * 24 + 12, 14.5, bill ? '#ff8a76' : '#4ade80', 'left', 800);
  PARTS.forEach((p, i) => {
    const y = 196 + result.payLines.length * 24 + i * 19;
    if (y > 388) return;
    const dmg = career.damage[p.id] || 0;
    text(ctx, p.name, 972, y, 13, '#dfeef8');
    ctx.fillStyle = '#0b1622'; ctx.fillRect(1052, y - 10, 110, 9);
    ctx.fillStyle = dmg > 55 ? '#ff5040' : dmg > 25 ? '#ffb020' : '#4ade80';
    ctx.fillRect(1052, y - 10, 110 * (1 - dmg / 100), 9);
    text(ctx, `${100 - dmg}%`, 1232, y, 12.5, '#9fc6de', 'right');
  });
  if (result.newFeats.length) {
    panel(ctx, 28, 412, 1224, 64, 0.92);
    text(ctx, `★ NEW FEATS: ${result.newFeats.join(' · ')}`, 640, 452, 19, '#ffd24a', 'center', 800);
  }
  panel(ctx, 28, 492, 1224, 92, 0.88);
  text(ctx, 'Turnaround: repair damage before the next sortie — hurt parts cut power, lift and radio range.', 48, 526, 15.5, '#cfe8f8');
  text(ctx, `Credits ${career.credits.toLocaleString('en-US')} cr · Season ${seasonProgress(career).done}/16 · ${rankTitle(career)}`, 48, 554, 15.5, '#9fc6de');
  drawButton(ctx, BUTTONS.repair, false);
  drawButton(ctx, BUTTONS.next, true);
}
