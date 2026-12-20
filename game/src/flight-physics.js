// Arcade-but-honest flight model: energy, stall, flaps, gear, icing drag,
// per-part damage effects, graded touchdowns and the fuel planner.

export const FT_PER_M = 3.28084;
export const KT_PER_MS = 1.94384;

export function makeFlightState(strip, stats) {
  const hdg = strip.rwyHdg * Math.PI / 180;
  return {
    x: strip.x - Math.sin(hdg) * 260, z: strip.z - Math.cos(hdg) * 260,
    altM: strip.elevFt / FT_PER_M + 1.2,
    headingDeg: strip.rwyHdg, pitchDeg: 0, rollDeg: 0,
    speedKt: 0, throttle: 0, vsiFpm: 0,
    flaps: 0, gearDown: true, onGround: true,
    fuelGal: stats.fuelGal, heat: 0.25, icingPct: 0,
    carbIce: false, flapsJammed: false, birdHit: false,
    damage: { engine: 0, prop: 0, wings: 0, flaps: 0, gear: 0, radio: 0 },
    airborneSec: 0, distanceKm: 0, maxAltFt: 0, trace: [],
  };
}

export function stallSpeedKt(stats, f) {
  return stats.stallKt * (1 + f.icingPct / 160) * (1 - f.flaps * 0.09) * (1 + f.damage.wings / 300);
}
export function dragFactor(f) {
  return 1 + (f.gearDown ? 0.1 : 0) + f.flaps * 0.13 + f.icingPct / 220 + Math.abs(f.rollDeg) / 260;
}

// One physics step. controls: {pitch -1..1, roll -1..1, throttleDelta, brake}
export function stepFlight(f, stats, controls, weather, dt) {
  const dmgPower = 1 - f.damage.engine / 160 - f.damage.prop / 220;
  const carbLoss = f.carbIce ? 0.45 : 1;
  f.throttle = clamp(f.throttle + controls.throttleDelta * dt * 0.8, 0, 1);
  if (f.fuelGal <= 0) f.throttle = 0;

  const targetKt = f.throttle * stats.cruiseKt * 1.22 * dmgPower * carbLoss;
  const pitchDrag = Math.sin(f.pitchDeg * Math.PI / 180) * 46;
  const accel = (targetKt - f.speedKt) * 0.34 - pitchDrag * 0.35 - (controls.brake && f.onGround ? 26 : 0);
  f.speedKt = Math.max(0, f.speedKt + accel * dt / dragFactor(f));

  if (f.onGround) {
    f.pitchDeg = approach(f.pitchDeg, controls.pitch > 0.3 && f.speedKt > stallSpeedKt(stats, f) * 1.05 ? 9 : 0, dt * 40);
    f.rollDeg = approach(f.rollDeg, 0, dt * 60);
    if (f.speedKt > stallSpeedKt(stats, f) * 1.12 && controls.pitch > 0.25) f.onGround = false;
  } else {
    f.rollDeg = clamp(f.rollDeg + controls.roll * dt * 95, -58, 58);
    if (Math.abs(controls.roll) < 0.05) f.rollDeg = approach(f.rollDeg, 0, dt * 34);
    f.pitchDeg = clamp(f.pitchDeg + controls.pitch * dt * 26, -24, 22);
    if (Math.abs(controls.pitch) < 0.05) f.pitchDeg = approach(f.pitchDeg, 2, dt * 7);
    const turnRate = Math.tan(f.rollDeg * Math.PI / 180) * 19 * (110 / Math.max(50, f.speedKt));
    f.headingDeg = (f.headingDeg + turnRate * dt + 360) % 360;
  }

  const stalled = !f.onGround && f.speedKt < stallSpeedKt(stats, f);
  const climbFpm = f.onGround ? 0
    : Math.sin(f.pitchDeg * Math.PI / 180) * f.speedKt * 88 * (stats.climbFpm / 780)
      - (stalled ? 1500 : 0) - f.icingPct * 4.5;
  f.vsiFpm = climbFpm;
  f.altM += climbFpm / FT_PER_M / 60 * dt;

  const hdg = f.headingDeg * Math.PI / 180;
  const ms = f.speedKt / KT_PER_MS * 1.55;
  const wv = weather ? weather.windVec : { eastKt: 0, northKt: 0 };
  f.x += (Math.sin(hdg) * ms + wv.eastKt / KT_PER_MS * (f.onGround ? 0 : 1)) * dt;
  f.z += (Math.cos(hdg) * ms + wv.northKt / KT_PER_MS * (f.onGround ? 0 : 1)) * dt;
  f.distanceKm += ms * dt / 1000;
  if (!f.onGround) f.airborneSec += dt;
  f.maxAltFt = Math.max(f.maxAltFt, f.altM * FT_PER_M);

  // Fuel burn and engine heat.
  const burnGalPerHour = (9 + f.throttle * 24) * stats.burn * 5; // chart time is compressed
  f.fuelGal = Math.max(0, f.fuelGal - burnGalPerHour / 3600 * dt);
  const heatTarget = 0.18 + f.throttle * 0.72 * stats.cooling + (f.speedKt < 60 && f.throttle > 0.8 ? 0.16 : 0);
  f.heat = approach(f.heat, heatTarget, dt * 0.05);
  return { stalled, climbFpm };
}

export function gradeLanding(sinkFpm, centreM, speedKt, stallKt) {
  const sink = Math.abs(sinkFpm);
  let score = 100 - sink / 24 - Math.min(30, centreM * 1.7) - Math.max(0, speedKt - stallKt * 1.35) * 0.5;
  score = Math.max(0, Math.round(score));
  const grade = score >= 92 ? 'S' : score >= 80 ? 'A' : score >= 64 ? 'B' : score >= 46 ? 'C' : score >= 28 ? 'D' : 'F';
  return { score, grade };
}
export function landingDamage(grade, sinkFpm, gearDown, surface, hasSki, hasBush) {
  const sink = Math.abs(sinkFpm);
  const d = { engine: 0, prop: 0, wings: 0, flaps: 0, gear: 0, radio: 0 };
  if (!gearDown) { d.prop += 34; d.engine += 16; d.wings += 10; }
  if (sink > 420) { d.gear += (sink - 420) / 22; d.wings += (sink - 420) / 60; }
  if ((surface === 'snow' || surface === 'ice') && !hasSki) d.gear += 7;
  if (surface === 'grass' && !hasBush) d.gear += 3;
  if (grade === 'F') { d.gear += 22; d.prop += 12; d.radio += 6; }
  for (const k in d) d[k] = Math.round(d[k]);
  return d;
}

// Fuel planner: route distance vs burn vs reserve, shown before takeoff.
export function fuelPlan(chartKm, stats, loadKg, headwindKt) {
  const contractKm = chartKm * 7; // chart is compressed; route distance is 7x
  const groundKt = Math.max(55, stats.cruiseKt - headwindKt * 0.7);
  const hours = contractKm / groundKt * 1.852 + 0.18; // km->nm handled by 1.852 inverse approx below
  const routeHours = contractKm / 1.852 / groundKt + 0.4; // taxi, climb, circuit
  const burnPerHour = 30 * stats.burn * (1 + loadKg / 2600);
  const neededGal = routeHours * burnPerHour;
  const reserveGal = stats.fuelGal - neededGal;
  return {
    hours: routeHours, neededGal, reserveGal,
    reservePct: Math.round(reserveGal / stats.fuelGal * 100),
    verdict: reserveGal < 0 ? 'NOT ENOUGH FUEL' : reserveGal / stats.fuelGal < 0.18 ? 'TIGHT — thin reserve' : 'Comfortable reserve',
    ok: reserveGal >= 0,
  };
}
export function ringPositions(fromStrip, toStrip, count) {
  const rings = [];
  for (let i = 0; i < count; i++) {
    const t = (i + 1) / (count + 1);
    const bend = Math.sin(t * Math.PI) * 620 * ((i % 2 === 0) ? 1 : -1) * 0.55;
    const dx = toStrip.x - fromStrip.x, dz = toStrip.z - fromStrip.z;
    const len = Math.hypot(dx, dz) || 1;
    rings.push({
      x: fromStrip.x + dx * t + (-dz / len) * bend,
      z: fromStrip.z + dz * t + (dx / len) * bend,
      altM: 345 + Math.sin(t * Math.PI) * 290 + (i % 3) * 55,
      r: 95, taken: false,
    });
  }
  return rings;
}
export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
export function approach(v, target, step) { return v < target ? Math.min(target, v + step) : Math.max(target, v - step); }
export function headingDiffDeg(a, b) { let d = (a - b) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; }
export function compassLabel(deg) {
  const pts = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return pts[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}
