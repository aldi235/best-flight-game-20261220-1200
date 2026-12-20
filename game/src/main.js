// Kestrel Line — 16 contracts, 5 aircraft, 24 refits, 28 feats.
// Glacier freight over the Patagonian icefields: thread the rings, mind the
// icing, answer the radio, and grade the landing.

import { CONTRACTS, STRIPS, stripById, frontById } from './data-contracts.js';
import { AIRCRAFT, REFITS, aircraftById, effectiveStats, repairBill } from './data-aircraft.js';
import { featById } from './data-feats.js';
import { terrainHeight } from './world-terrain.js';
import { makeWeather, windVector, gustAt, icingDelta, cloudBaseFt, divertStripFor } from './weather.js';
import { makeFlightState, stepFlight, stallSpeedKt, gradeLanding, landingDamage, ringPositions, clamp, headingDiffDeg, FT_PER_M } from './flight-physics.js';
import { loadCareer, saveCareer, recordSortie, newlyEarnedFeats, syncDerivedStats } from './career.js';
import { drawScene, W, H } from './render-scene.js';
import { drawCockpit, drawHud } from './render-cockpit.js';
import { drawCareer, drawHangar, drawDebrief, BUTTONS } from './render-screens.js';
import { Input } from './input.js';
import { KestrelAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const audio = new KestrelAudio();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const S = {
  screen: 'career', career: loadCareer(), selectedIdx: 0, hangarSel: 0,
  t: 0, cameraMode: 'cockpit', assist: false,
  contract: null, plane: null, stats: null, weather: null, f: null,
  rings: [], nextRing: 0, destStrip: null, divertOffer: null,
  message: '', subMessage: '', messageColour: '#fff', messageUntil: 0,
  result: null, sortie: null, lastTs: 0, traceTimer: 0,
};
S.plane = aircraftById(S.career.planeId) || AIRCRAFT[0];

function say(message, sub = '', colour = '#ffffff', seconds = 3.2) {
  S.message = message; S.subMessage = sub; S.messageColour = colour;
  S.messageUntil = S.t + seconds;
}
function inButton(click, b) { return click && click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h; }

// ---------- sortie lifecycle ----------
function startSortie(contract) {
  S.contract = contract;
  S.plane = aircraftById(S.career.planeId) || AIRCRAFT[0];
  S.stats = effectiveStats(S.plane, S.career.refits);
  const front = frontById(contract.front);
  S.weather = makeWeather(front, contract.n * 13 + 7);
  S.destStrip = stripById(contract.to);
  S.f = makeFlightState(stripById(contract.from), S.stats);
  S.f.damage = { ...S.career.damage };
  S.rings = ringPositions(stripById(contract.from), S.destStrip, contract.rings);
  S.nextRing = 0;
  S.divertOffer = null;
  S.assist = false;
  S.cameraMode = 'cockpit';
  S.sortie = {
    startedAt: S.t, diverted: false, pushed: false, divertDone: false,
    maxIcing: 0, iceShedPeak: 0, carbCured: false, birdHit: false,
    flapJamAnnounced: false, failureTimer: 26 + contract.n * 3,
    damageAtStart: { ...S.f.damage }, ringsTaken: 0,
  };
  S.screen = 'flight';
  say(`#${contract.n} ${contract.name}`, `${stripById(contract.from).name} → ${S.destStrip.name} · W throttle · pull ↓ to rotate`, '#ffd24a', 4.5);
  audio.ensure(); audio.radioCall();
  setStatus(`Sortie started: ${contract.name}`);
}
// Ambient radio chatter from the other strips — the line feels inhabited.
const CHATTER = [
  'CAL tower: condor traffic over the lake, keep it low',
  'CHT: williwaw picking up on the ridge, mind the rotor',
  'PMO: calving front active, spray to two hundred feet',
  'UPS: survey team asks for batteries on the next run',
  'VIE: geese moving along the shore at dusk',
  'PAI: generator humming again, thanks Kestrel',
  'GRE: icebergs drifting into the bay, pretty as postcards',
  'EST: sheep serum arrived cold, estancia sends thanks',
];
function maybeChatter(dt) {
  S.chatterTimer = (S.chatterTimer ?? 18) - dt;
  if (S.chatterTimer < 0 && !S.divertOffer && S.t >= S.messageUntil) {
    S.chatterTimer = 24 + (S.contract.n * 7) % 18;
    say('📻 ' + CHATTER[(S.contract.n + Math.floor(S.t / 30)) % CHATTER.length], '', '#a9cde4', 3.4);
    audio.radioCall();
  }
}
// Ice and snow shedding off the wings when icing is heavy or boots cycle.
function updateIceParticles(dt) {
  S.particles = S.particles || [];
  if (S.f.icingPct > 34 && !S.f.onGround && Math.random() < dt * 22) {
    S.particles.push({ x: 300 + Math.random() * 680, y: 300 + Math.random() * 130,
      vx: -60 - Math.random() * 90, vy: 26 + Math.random() * 40, life: 1 });
  }
  for (const p of S.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 0.9; }
  S.particles = S.particles.filter((p) => p.life > 0);
}
function drawIceParticles() {
  if (!S.particles) return;
  ctx.fillStyle = 'rgba(230,246,255,0.85)';
  for (const p of S.particles) { ctx.beginPath(); ctx.arc(p.x, p.y, 2.6 * p.life + 0.8, 0, 7); ctx.fill(); }
}
function setStatus(msg) {
  const el = document.getElementById('status');
  if (el) el.textContent = msg;
}

function finishSortie(delivered, outcome, gradeInfo = null) {
  const f = S.f, c = S.contract, career = S.career;
  const grade = gradeInfo ? gradeInfo.grade : 'F';
  const score = gradeInfo ? gradeInfo.score : 0;
  const payLines = [];
  let pay = 0;
  if (delivered) {
    const gradeMult = { S: 1.35, A: 1.18, B: 1, C: 0.82, D: 0.62, F: 0.4 }[grade];
    const base = Math.round(c.pay * gradeMult * (S.sortie.diverted ? 0.5 : 1));
    payLines.push([`Contract (${grade} ×${gradeMult}${S.sortie.diverted ? ', divert half' : ''})`, `${base} cr`]);
    pay += base;
    const ringBonus = S.sortie.ringsTaken * 35;
    payLines.push([`Rings ${S.sortie.ringsTaken}/${S.rings.length}`, `${ringBonus} cr`]);
    pay += ringBonus;
    if (S.sortie.pushed) { payLines.push(['Push-on bonus', '180 cr']); pay += 180; }
    if (S.stats.flags.recorder) { const b = Math.round(pay * 0.1); payLines.push(['Recorder bonus +10%', `${b} cr`]); pay += b; }
    if (S.stats.flags.coldbox && /serum|vaccine|medicine/i.test(c.cargo)) {
      const b = Math.round(c.pay * 0.15); payLines.push(['Cold-box bonus +15%', `${b} cr`]); pay += b;
    }
    payLines.push(['TOTAL', `${pay} cr`]);
  } else {
    payLines.push(['Contract', '0 cr'], ['Insurance tow', '-150 cr']);
    pay = -150;
  }
  career.credits = Math.max(0, career.credits + pay);
  career.damage = { ...f.damage };
  // Career stats for feats.
  const st = career.stats;
  const fuelPct = Math.round(f.fuelGal / S.stats.fuelGal * 100);
  st.ringsTotal += S.sortie.ringsTaken;
  if (S.sortie.ringsTaken === S.rings.length && delivered) st.perfectRings++;
  st.maxIceShed = Math.max(st.maxIceShed, S.sortie.iceShedPeak);
  if (S.sortie.carbCured) st.carbCures++;
  if (S.sortie.birdHit) st.birdStrikes++;
  if (delivered) {
    if (!st.frontsDone.includes(c.front)) st.frontsDone.push(c.front);
    if (grade === 'S') st.bestGrade = 'S';
    if (grade === 'S' || grade === 'A') st.aLandings++;
    st.bestCentreM = Math.min(st.bestCentreM, gradeInfo.centreM);
    st.bestSinkFpm = Math.min(st.bestSinkFpm, Math.abs(gradeInfo.sinkFpm));
    st.minFuelPct = Math.min(st.minFuelPct, fuelPct);
    if (fuelPct >= 20) st.reserveLandings++;
    st.heaviestKg = Math.max(st.heaviestKg, c.kg);
    if (/fragile|glass/i.test(c.cargo + c.hazard) && (grade === 'S' || grade === 'A')) st.fragileA++;
    if (S.sortie.diverted) st.diverts++;
    if (S.sortie.pushed) st.pushes++;
    if (f.flapsJammed) st.flaplessLandings++;
    const tookDamage = Object.keys(f.damage).some((k) => f.damage[k] > S.sortie.damageAtStart[k]);
    if (!tookDamage) st.cleanSorties++;
  }
  recordSortie(career, { contractN: c.n, delivered, grade, score, pay: Math.max(0, pay), outcome });
  const newFeats = newlyEarnedFeats(career).map((id) => featById(id).name);
  saveCareer(career);
  S.result = {
    contract: c, delivered, outcome, grade, score, pay, payLines, newFeats,
    sinkFpm: gradeInfo ? gradeInfo.sinkFpm : 0, centreM: gradeInfo ? gradeInfo.centreM : 0,
    ringsTaken: S.sortie.ringsTaken, ringsTotal: S.rings.length,
    distanceKm: f.distanceKm, airborneSec: f.airborneSec, maxAltFt: f.maxAltFt,
    fuelLeftPct: fuelPct, maxIcing: S.sortie.maxIcing, trace: f.trace,
  };
  S.screen = 'debrief';
  if (delivered) audio.fanfare(); else audio.crash();
  audio.setFlight(0, 0, false);
  setStatus(delivered ? `Delivered, grade ${grade}` : outcome);
}

// ---------- flight update ----------
function assistControls() {
  const f = S.f;
  if (f.carbIce) { f.carbIce = false; S.sortie.carbCured = true; }
  if (f.icingPct > 52) { S.sortie.iceShedPeak = Math.max(S.sortie.iceShedPeak, f.icingPct); f.icingPct = Math.max(0, f.icingPct - 46); }
  let target;
  if (S.nextRing < S.rings.length) {
    target = { x: S.rings[S.nextRing].x, z: S.rings[S.nextRing].z, altM: S.rings[S.nextRing].altM };
  } else {
    // Line up on the runway axis: aim at an approach fix off the nearer end,
    // then at the strip centre once established on final.
    const rh = S.destStrip.rwyHdg * Math.PI / 180;
    const along = (f.x - S.destStrip.x) * Math.sin(rh) + (f.z - S.destStrip.z) * Math.cos(rh);
    const centreDist = Math.hypot(f.x - S.destStrip.x, f.z - S.destStrip.z);
    const fixAlong = centreDist < 520 ? 0 : (along > 0 ? 780 : -780);
    target = { x: S.destStrip.x + Math.sin(rh) * fixAlong, z: S.destStrip.z + Math.cos(rh) * fixAlong,
      altM: S.destStrip.elevFt / FT_PER_M + 6 };
  }
  const dx = target.x - f.x, dz = target.z - f.z;
  const dist = Math.hypot(dx, dz);
  const wantHdg = (Math.atan2(dx, dz) * 180 / Math.PI + 360) % 360;
  const hdgErr = headingDiffDeg(wantHdg, f.headingDeg);
  const rollTarget = clamp(hdgErr * 1.1, -46, 46);
  const roll = clamp((rollTarget - f.rollDeg) / 16, -1, 1);
  let pitch = 0, throttleDelta = 0;
  const finalLeg = S.nextRing >= S.rings.length;
  if (f.onGround) {
    throttleDelta = f.throttle < 0.98 ? 1 : 0;
    pitch = f.speedKt > stallSpeedKt(S.stats, f) * 1.18 ? 0.75 : 0;
  } else {
    const altErr = target.altM - f.altM;
    let wantPitch = clamp(altErr / 16, -7, 13);
    if (finalLeg) {
      // Glide slope to the strip, then a gentle flare over the threshold.
      const glideAltM = S.destStrip.elevFt / FT_PER_M + Math.min(260, dist * 0.13);
      wantPitch = -6 + clamp((glideAltM - f.altM) / 13, -7, 9);
      if (dist < 180) wantPitch = Math.max(wantPitch, -4);
      if (f.altM < S.destStrip.elevFt / FT_PER_M + 78) wantPitch = Math.max(wantPitch, -2.5);
    }
    pitch = clamp((wantPitch - f.pitchDeg) / 7, -1, 1);
    const wantSpeed = Math.abs(hdgErr) > 55 ? S.stats.stallKt * 1.7 : finalLeg && dist < 950 ? Math.max(62, S.stats.stallKt * 1.32) : S.stats.cruiseKt * 1.08;
    throttleDelta = clamp((wantSpeed - f.speedKt) / 16, -1, 1);
    if (finalLeg && dist < 1700) { f.gearDown = true; if (!f.flapsJammed) f.flaps = 2; }
    else if (f.altM * FT_PER_M > S.destStrip.elevFt + 700) f.gearDown = false;
  }
  return { pitch, roll, throttleDelta, brake: false };
}

function updateFlight(dt) {
  const f = S.f, c = S.contract;
  const slowMo = S.divertOffer ? 0.32 : 1;
  dt *= slowMo;
  const controls = S.assist ? assistControls() : input.flightControls();
  const wv = windVector(S.weather, S.t);
  const gust = f.onGround ? 0 : gustAt(S.weather, f.x, f.z, S.t);
  const { stalled } = stepFlight(f, S.stats, controls, { windVec: wv }, dt);
  if (!f.onGround) {
    f.rollDeg = clamp(f.rollDeg + gust * dt * 0.55, -64, 64);
    f.altM += gust * dt * 0.14;
  }
  // Icing.
  const inCloud = Math.abs(f.altM * FT_PER_M - cloudBaseFt(S.weather.front)) < 2400 || S.weather.front.id === 'white';
  if (!f.onGround) {
    const before = f.icingPct;
    f.icingPct = clamp(f.icingPct + icingDelta(S.weather, f.altM * FT_PER_M, S.stats.iceTol, dt, inCloud), 0, 100);
    S.sortie.maxIcing = Math.max(S.sortie.maxIcing, f.icingPct);
    if (f.icingPct > 78 && before <= 78) { f.damage.wings = Math.min(100, f.damage.wings + 6); say('ICE SHEDDING OFF THE WINGS', 'press I for boots', '#9fe8ff'); }
    if (S.weather.front.icing > 0.5 && !f.carbIce && f.throttle < 0.55 && Math.random() < dt * 0.012) {
      f.carbIce = true; say('CARB ICING — power fading', 'press H for carb heat', '#ff8a76'); audio.alarm();
    }
  }
  // Random failures, seeded by contract so they feel authored, not spammy.
  S.sortie.failureTimer -= dt;
  if (S.sortie.failureTimer < 0 && !f.onGround) {
    S.sortie.failureTimer = 55 + (c.n * 17) % 40;
    const kind = (c.n + Math.floor(S.t / 60)) % 3;
    if (kind === 0 && !S.sortie.birdHit) {
      S.sortie.birdHit = true; f.birdHit = true;
      f.damage.prop = Math.min(100, f.damage.prop + 14);
      f.damage.engine = Math.min(100, f.damage.engine + 5);
      say('BIRD STRIKE!', 'prop damaged — vibration through the yoke', '#ff8a76'); audio.alarm();
    } else if (kind === 1 && !f.flapsJammed) {
      f.flapsJammed = true; f.damage.flaps = Math.min(100, f.damage.flaps + 18);
      say('FLAPS JAMMED', `stuck at ${f.flaps} — land faster, longer roll`, '#ffb35c'); audio.alarm();
    } else if (!f.carbIce) {
      f.carbIce = true; say('CARB ICING — power fading', 'press H for carb heat', '#ff8a76'); audio.alarm();
    }
  }
  // Rings.
  if (S.nextRing < S.rings.length) {
    const ring = S.rings[S.nextRing];
    const d = Math.hypot(f.x - ring.x, f.z - ring.z, (f.altM - ring.altM) * 0.55);
    if (d < ring.r + 105) {
      ring.taken = true; S.nextRing++; S.sortie.ringsTaken++;
      f.trace.push({ altFt: f.altM * FT_PER_M, speedKt: f.speedKt, ring: true });
      say(S.nextRing >= S.rings.length ? 'ALL RINGS — land it' : `RING ${S.nextRing} ✓`,
        S.nextRing >= S.rings.length ? `${S.destStrip.code} ${S.destStrip.name} ahead` : '', '#4ade80', 1.8);
      audio.ringChime();
    }
  }
  // Divert-or-push radio call at mid-route in hard fronts.
  const routeFrac = S.nextRing / Math.max(1, S.rings.length);
  if (!S.sortie.divertDone && !S.divertOffer && routeFrac >= 0.45 && !f.onGround &&
      (S.weather.front.id === 'white' || S.weather.front.id === 'williwaw' || c.n === 12)) {
    S.divertOffer = divertStripFor(c, STRIPS);
    audio.radioCall();
  }
  // Recorder trace.
  S.traceTimer -= dt;
  if (S.traceTimer < 0) {
    S.traceTimer = 0.6;
    f.trace.push({ altFt: f.altM * FT_PER_M, speedKt: f.speedKt });
    if (f.trace.length > 420) f.trace.shift();
  }
  maybeChatter(dt);
  updateIceParticles(dt);
  audio.setFlight(f.throttle, f.speedKt, !f.onGround);
  checkGroundContact(stalled);
}

function checkGroundContact(stalled) {
  const f = S.f;
  const groundM = terrainHeight(f.x, f.z);
  const dest = S.destStrip;
  const destDist = Math.hypot(f.x - dest.x, f.z - dest.z);
  const destGroundM = dest.elevFt / FT_PER_M;
  if (!f.onGround && S.nextRing >= S.rings.length && destDist < 470 && f.altM <= destGroundM + 58 && f.vsiFpm < 60 && f.gearDown) {
    touchdown(dest, destDist);
    return;
  }
  if (!f.onGround && f.altM <= groundM + 2.5) {
    // Gentle arrival on any strip still counts as a (poor) landing.
    let nearest = null, nd = 1e9;
    for (const s of STRIPS) { const d = Math.hypot(f.x - s.x, f.z - s.z); if (d < nd) { nd = d; nearest = s; } }
    if (nd < 430 && f.vsiFpm > -950 && f.speedKt < 108 && S.nextRing >= S.rings.length && nearest.id === dest.id) {
      touchdown(dest, nd);
    } else if (f.airborneSec < 3.5 && f.vsiFpm > -500) {
      f.altM = groundM + 2.6; // just lifted off — let the climb establish
    } else if (nd < 430 && f.vsiFpm > -700 && f.speedKt < 100) {
      f.onGround = true; f.altM = nearest.elevFt / FT_PER_M + 1.2;
      say(`Down at ${nearest.code} ${nearest.name}`, 'not the contract strip — take off again', '#ffb35c');
      audio.touchdown();
    } else {
      const why = f.fuelGal <= 0 ? 'Fuel exhaustion — dead-stick into the ice'
        : stalled ? 'Stalled into the terrain' : 'Terrain strike';
      f.damage = { engine: 72, prop: 88, wings: 64, flaps: 40, gear: 90, radio: 35 };
      finishSortie(false, why);
    }
    return;
  }
  if (f.onGround) {
    f.altM = Math.max(f.altM, groundM + 1.2);
    if (f.speedKt < 2 && f.fuelGal <= 0 && f.airborneSec > 5) finishSortie(false, 'Stranded with dry tanks');
  }
}

function touchdown(dest, destDist) {
  const f = S.f;
  const hdg = dest.rwyHdg * Math.PI / 180;
  const rx = Math.cos(hdg), rz = -Math.sin(hdg);
  const centreM = Math.abs((f.x - dest.x) * rx + (f.z - dest.z) * rz);
  const info = gradeLanding(f.vsiFpm, centreM, f.speedKt, S.stats.stallKt);
  const dmg = landingDamage(info.grade, f.vsiFpm, f.gearDown, dest.surface, S.stats.flags.ski, S.stats.flags.bush);
  for (const k in dmg) f.damage[k] = Math.min(100, f.damage[k] + dmg[k]);
  audio.touchdown();
  if (info.grade === 'F' && f.vsiFpm < -950) {
    finishSortie(false, 'Hard arrival — gear folded', { ...info, sinkFpm: f.vsiFpm, centreM });
    return;
  }
  finishSortie(true, 'Delivered', { ...info, sinkFpm: f.vsiFpm, centreM });
}

// ---------- input per screen ----------
function handleKeys(keys) {
  for (const k of keys) {
    if (k === 'm') { const muted = audio.toggleMute(); say(muted ? 'Muted' : 'Sound on', '', '#cfe8f8', 1.2); }
    if (S.screen === 'career') {
      if (k === 'ArrowDown') S.selectedIdx = Math.min(CONTRACTS.length - 1, S.selectedIdx + 1);
      if (k === 'ArrowUp') S.selectedIdx = Math.max(0, S.selectedIdx - 1);
      if (k === 'Tab' || k === 'h') { S.screen = 'hangar'; }
      if (k === 'Enter') startSortie(CONTRACTS[S.selectedIdx]);
    } else if (S.screen === 'hangar') {
      if (k === 'Tab' || k === 'Escape') S.screen = 'career';
      if (k === 'ArrowDown') S.hangarSel = Math.min(REFITS.length - 1, S.hangarSel + 1);
      if (k === 'ArrowUp') S.hangarSel = Math.max(0, S.hangarSel - 1);
      if (k === 'ArrowRight' || k === 'ArrowLeft') cycleAircraft(k === 'ArrowRight' ? 1 : -1);
      if (k === 'Enter') buySelectedRefit();
    } else if (S.screen === 'flight') {
      const f = S.f;
      if (k === 'c') S.cameraMode = S.cameraMode === 'cockpit' ? 'chase' : S.cameraMode === 'chase' ? 'tower' : 'cockpit';
      if (k === 'p') { S.assist = !S.assist; say(S.assist ? 'TRIM ASSIST ON' : 'TRIM ASSIST OFF', S.assist ? 'the line flies itself — watch the gauges' : 'you have the aircraft', '#7ee2ff', 2); }
      if (k === 'f' && !f.flapsJammed) f.flaps = (f.flaps + 1) % 3;
      if (k === 'g' && !f.onGround) f.gearDown = !f.gearDown;
      if (k === 'i') {
        const shed = Math.min(f.icingPct, S.stats.flags.ice || S.career.refits.includes('ice-boots') ? 70 : 38);
        S.sortie.iceShedPeak = Math.max(S.sortie.iceShedPeak, f.icingPct);
        f.icingPct = Math.max(0, f.icingPct - shed);
        say('DE-ICE BOOTS CYCLED', `icing now ${Math.round(f.icingPct)}%`, '#9fe8ff', 1.8);
      }
      if (k === 'h' && f.carbIce) {
        f.carbIce = false; S.sortie.carbCured = true;
        say('CARB HEAT — power back', '', '#4ade80', 1.8);
      }
      if (S.divertOffer && (k === 'y' || k === 'n')) resolveDivert(k === 'y');
      if (k === 'Escape') { S.screen = 'career'; audio.setFlight(0, 0, false); }
    } else if (S.screen === 'debrief') {
      if (k === 'r') repairAll();
      if (k === 'Enter' || k === 'Escape') {
        S.selectedIdx = Math.min(CONTRACTS.length - 1, S.contract.n);
        S.screen = 'career';
      }
    }
  }
}
function resolveDivert(accept) {
  const offer = S.divertOffer;
  S.divertOffer = null;
  S.sortie.divertDone = true;
  if (accept) {
    S.sortie.diverted = true;
    S.destStrip = offer;
    // Remaining rings re-aim at the divert strip.
    const remaining = S.rings.length - S.nextRing;
    const fresh = ringPositions({ x: S.f.x, z: S.f.z }, offer, Math.max(1, remaining - 1));
    S.rings = [...S.rings.slice(0, S.nextRing), ...fresh];
    say(`DIVERTING ${offer.code} ${offer.name}`, 'half pay, whole aircraft', '#ffd24a', 3.5);
  } else {
    S.sortie.pushed = true;
    say('PUSHING ON', 'full pay — full weather', '#ff8a5c', 3);
  }
  audio.radioCall();
}
function cycleAircraft(dir) {
  const idx = AIRCRAFT.findIndex((p) => p.id === S.plane.id);
  const next = AIRCRAFT[(idx + dir + AIRCRAFT.length) % AIRCRAFT.length];
  if (S.career.ownedPlanes.includes(next.id)) {
    S.plane = next; S.career.planeId = next.id; saveCareer(S.career);
  } else if (S.career.credits >= next.price) {
    S.career.credits -= next.price;
    S.career.ownedPlanes.push(next.id);
    S.plane = next; S.career.planeId = next.id;
    syncDerivedStats(S.career); newlyEarnedFeats(S.career); saveCareer(S.career);
    say(`${next.name} joins the fleet`, '', '#ffd24a', 2.5);
  } else {
    S.plane = next; // preview only; career keeps the owned active plane
    say(`${next.name} — ${next.price} cr`, `you hold ${S.career.credits} cr`, '#ffb35c', 2);
    setTimeout(() => { S.plane = aircraftById(S.career.planeId); }, 2600);
  }
}
function buySelectedRefit() {
  const r = REFITS[S.hangarSel];
  if (S.career.refits.includes(r.id)) return;
  if (S.career.credits < r.cost) { say(`Need ${r.cost} cr`, `you hold ${S.career.credits} cr`, '#ffb35c', 2); return; }
  S.career.credits -= r.cost;
  S.career.refits.push(r.id);
  syncDerivedStats(S.career); newlyEarnedFeats(S.career); saveCareer(S.career);
  audio.ringChime();
}
function repairAll() {
  const bill = repairBill(S.career.damage);
  if (bill === 0) return;
  const paid = Math.min(bill, S.career.credits);
  S.career.credits -= paid;
  if (paid >= bill) S.career.damage = { engine: 0, prop: 0, wings: 0, flaps: 0, gear: 0, radio: 0 };
  else for (const k in S.career.damage) S.career.damage[k] = Math.round(S.career.damage[k] * (1 - paid / bill));
  saveCareer(S.career);
  audio.ringChime();
}
function handleClick(click) {
  if (!click) return;
  audio.ensure();
  if (S.screen === 'career') {
    if (inButton(click, BUTTONS.takeoff)) startSortie(CONTRACTS[S.selectedIdx]);
    else if (inButton(click, BUTTONS.hangar)) S.screen = 'hangar';
    else if (click.x > 604 && click.y > 112 && click.y < 522) {
      S.selectedIdx = clamp(Math.floor((click.y - 112) / 24.2), 0, 15);
    }
  } else if (S.screen === 'hangar') {
    if (inButton(click, BUTTONS.backCareer)) S.screen = 'career';
    else if (click.y > 92 && click.y < 330) {
      const idx = clamp(Math.floor((click.x - 20) / 252), 0, 4);
      const target = AIRCRAFT[idx];
      const cur = AIRCRAFT.findIndex((p) => p.id === S.plane.id);
      cycleAircraft((idx - cur + AIRCRAFT.length) % AIRCRAFT.length > 2 ? -1 : 1);
      if (S.career.ownedPlanes.includes(target.id)) { S.plane = target; S.career.planeId = target.id; saveCareer(S.career); }
    } else if (click.x > 20 && click.x < 808 && click.y > 374 && click.y < 640) {
      const col = clamp(Math.floor((click.x - 32) / 192), 0, 3);
      const row = clamp(Math.floor((click.y - 374) / 40), 0, 5);
      S.hangarSel = col * 6 + row;
    }
  } else if (S.screen === 'debrief') {
    if (inButton(click, BUTTONS.repair)) repairAll();
    else if (inButton(click, BUTTONS.next)) { S.selectedIdx = Math.min(15, S.contract.n); S.screen = 'career'; }
  }
}

// ---------- screenshot poses ----------
function demoCareer() {
  const c = loadCareer();
  c.credits = 6840; c.ownedPlanes = ['kestrel', 'condor', 'albatros']; c.planeId = 'kestrel';
  c.refits = REFITS.slice(0, 11).map((r) => r.id);
  c.done = { 1: { grade: 'S', score: 95 }, 2: { grade: 'A', score: 86 }, 3: { grade: 'A', score: 83 },
    4: { grade: 'B', score: 74 }, 5: { grade: 'A', score: 88 }, 6: { grade: 'B', score: 71 } };
  c.log = [{ contractN: 6, delivered: true, grade: 'B', pay: 1040, outcome: 'Delivered' }];
  Object.assign(c.stats, { delivered: 6, bestGrade: 'S', aLandings: 4, ringsTotal: 31,
    frontsDone: ['calm', 'williwaw'], ownedPlanes: 3, refitsOwned: 11, peakCredits: 7200, cleanSorties: 2 });
  c.damage = { engine: 4, prop: 9, wings: 12, flaps: 0, gear: 16, radio: 0 };
  return c;
}
function poseFlight(contractN, frac, altM, cameraMode, mutate) {
  const contract = CONTRACTS[contractN - 1];
  S.career = demoCareer();
  S.plane = aircraftById('kestrel');
  S.stats = effectiveStats(S.plane, S.career.refits);
  S.contract = contract;
  S.weather = makeWeather(frontById(contract.front), contract.n * 13 + 7);
  S.destStrip = stripById(contract.to);
  const from = stripById(contract.from);
  S.rings = ringPositions(from, S.destStrip, contract.rings);
  S.nextRing = Math.min(contract.rings - 1, Math.floor(contract.rings * frac));
  for (let i = 0; i < S.nextRing; i++) S.rings[i].taken = true;
  const ring = S.rings[S.nextRing];
  const prev = S.nextRing > 0 ? S.rings[S.nextRing - 1] : { x: from.x, z: from.z, altM };
  S.f = makeFlightState(from, S.stats);
  S.f.x = prev.x + (ring.x - prev.x) * 0.16;
  S.f.z = prev.z + (ring.z - prev.z) * 0.16;
  S.f.altM = altM;
  S.f.headingDeg = (Math.atan2(ring.x - S.f.x, ring.z - S.f.z) * 180 / Math.PI + 360) % 360;
  S.f.speedKt = 116; S.f.throttle = 0.78; S.f.pitchDeg = 3; S.f.rollDeg = -7;
  S.f.vsiFpm = 420; S.f.gearDown = false; S.f.onGround = false;
  S.f.fuelGal = S.stats.fuelGal * 0.68; S.f.heat = 0.62;
  S.f.damage = { engine: 4, prop: 9, wings: 12, flaps: 0, gear: 16, radio: 0 };
  S.sortie = { ringsTaken: S.nextRing, diverted: false, pushed: false, maxIcing: 0 };
  S.cameraMode = cameraMode;
  S.screen = 'flight';
  if (mutate) mutate();
}
function applyShot(name) {
  S.t = 12.4;
  if (name === 'cockpit') {
    poseFlight(2, 0.4, 935, 'cockpit', () => {
      S.f.pitchDeg = -3; S.f.rollDeg = -4;
      say('RING 2 ✓', 'Spegazzini ahead — film crew aboard, ice tongue below', '#4ade80', 99);
    });
  } else if (name === 'storm') {
    poseFlight(10, 0.5, 980, 'chase', () => {
      S.f.icingPct = 62; S.f.rollDeg = 16; S.f.speedKt = 98; S.f.vsiFpm = -380;
      S.f.damage = { engine: 18, prop: 26, wings: 34, flaps: 22, gear: 16, radio: 8 };
      S.divertOffer = stripById('viedma');
      say('WHITEOUT FRONT', 'rime ice building — boots ready on I', '#9fe8ff', 99);
    });
  } else if (name === 'career') {
    S.career = demoCareer(); S.plane = aircraftById('kestrel');
    S.selectedIdx = 8; S.screen = 'career';
  } else if (name === 'hangar') {
    S.career = demoCareer(); S.plane = aircraftById('kestrel');
    S.hangarSel = 8; S.screen = 'hangar';
  }
}

// ---------- main loop ----------
function render() {
  if (S.screen === 'career') drawCareer(ctx, S);
  else if (S.screen === 'hangar') drawHangar(ctx, S);
  else if (S.screen === 'debrief') drawDebrief(ctx, S);
  else if (S.screen === 'flight') {
    drawScene(ctx, { f: S.f, plane: S.plane, front: S.weather.front, rings: S.rings,
      nextRing: S.nextRing, destStrip: S.destStrip, cameraMode: S.cameraMode, t: S.t });
    drawIceParticles();
    if (S.cameraMode === 'cockpit') drawCockpit(ctx, S);
    drawHud(ctx, { ...S, message: S.t < S.messageUntil ? S.message : '', subMessage: S.t < S.messageUntil ? S.subMessage : '' });
  }
  if ((S.screen === 'career' || S.screen === 'hangar') && S.t < S.messageUntil && S.message) {
    ctx.font = '800 19px system-ui'; ctx.textAlign = 'center';
    const w = ctx.measureText(S.message).width + 40;
    ctx.fillStyle = 'rgba(10,22,34,0.9)';
    ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 640, w, 40, 10); ctx.fill();
    ctx.fillStyle = S.messageColour; ctx.fillText(S.message, W / 2, 667);
  }
}
function frame(ts) {
  const dt = Math.min(0.05, S.lastTs ? (ts - S.lastTs) / 1000 : 0.016);
  S.lastTs = ts;
  if (!shot) {
    S.t += dt;
    handleKeys(input.consumePressed());
    handleClick(input.consumeClick());
    if (S.screen === 'flight') updateFlight(dt);
  }
  render();
  requestAnimationFrame(frame);
}
if (shot) applyShot(shot);
window.__kestrel = S;
window.__kestrelStart = (n) => startSortie(CONTRACTS[n - 1]);
requestAnimationFrame(frame);
