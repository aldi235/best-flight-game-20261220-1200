// Five airframes, 24 refits in 6 categories, and the 6 damageable parts.

export const AIRCRAFT = [
  { id: 'kestrel', name: 'Kestrel K-2',   role: 'the line workhorse', accent: '#e8452c', cruiseKt: 118, climbFpm: 780,  fuelGal: 62,  cargoKg: 420, iceTol: 0.55, stallKt: 48, price: 0,    blurb: 'High wing, honest manners, paint like a warning flag.' },
  { id: 'condor',  name: 'Condor C-9',    role: 'heavy hauler',       accent: '#f2a81d', cruiseKt: 104, climbFpm: 610,  fuelGal: 96,  cargoKg: 720, iceTol: 0.45, stallKt: 55, price: 2600, blurb: 'Carries the generator and the kitchen sink. Climbs like it too.' },
  { id: 'petrel',  name: 'Petrel P-1',    role: 'fast courier',       accent: '#2ca8e8', cruiseKt: 152, climbFpm: 980,  fuelGal: 48,  cargoKg: 240, iceTol: 0.35, stallKt: 58, price: 3400, blurb: 'Slippery and quick. Small tanks, big opinions about ice.' },
  { id: 'albatros', name: 'Albatros A-4', role: 'ice specialist',     accent: '#37c978', cruiseKt: 112, climbFpm: 720,  fuelGal: 78,  cargoKg: 480, iceTol: 0.9,  stallKt: 50, price: 5200, blurb: 'Boots, props and pitot all heated. Laughs at the whiteout.' },
  { id: 'huemul',  name: 'Huemul H-7',    role: 'STOL mountain goat', accent: '#b45ce8', cruiseKt: 96,  climbFpm: 1150, fuelGal: 70,  cargoKg: 520, iceTol: 0.65, stallKt: 38, price: 7400, blurb: 'Lands on a picnic blanket, climbs like a startled deer.' },
];

export const REFIT_CATEGORIES = ['Engine', 'Airframe', 'De-ice', 'Avionics', 'Cargo', 'Survival'];

export const REFITS = [
  { id: 'eng-turbo',    cat: 'Engine',   name: 'Turbo-normaliser',     cost: 900,  effect: '+18% climb at altitude',      stat: 'climb', mult: 1.18 },
  { id: 'eng-prop',     cat: 'Engine',   name: 'Three-blade prop',     cost: 650,  effect: '+6 kt cruise, quieter',       stat: 'cruise', add: 6 },
  { id: 'eng-cooling',  cat: 'Engine',   name: 'Cowl flap kit',        cost: 420,  effect: 'engine heat builds 40% slower', stat: 'cooling', mult: 0.6 },
  { id: 'eng-mixture',  cat: 'Engine',   name: 'Lean-mixture gauge',   cost: 380,  effect: 'fuel burn −12%',              stat: 'burn', mult: 0.88 },
  { id: 'air-vortex',   cat: 'Airframe', name: 'Vortex generators',    cost: 540,  effect: 'stall speed −6 kt',           stat: 'stall', add: -6 },
  { id: 'air-ski',      cat: 'Airframe', name: 'Wheel-skis',           cost: 780,  effect: 'snow/ice landings forgiven',  stat: 'ski', add: 1 },
  { id: 'air-bush',     cat: 'Airframe', name: 'Bush tyres',           cost: 460,  effect: 'rough strips, softer touchdown', stat: 'bush', add: 1 },
  { id: 'air-fairing',  cat: 'Airframe', name: 'Speed fairings',       cost: 590,  effect: '+4 kt, less drag in climb',   stat: 'cruise', add: 4 },
  { id: 'ice-boots',    cat: 'De-ice',   name: 'Pneumatic boots',      cost: 980,  effect: 'wing ice sheds on demand (I)', stat: 'ice', add: 0.3 },
  { id: 'ice-prop',     cat: 'De-ice',   name: 'Heated prop',          cost: 720,  effect: 'prop ice never bites',        stat: 'ice', add: 0.15 },
  { id: 'ice-carb',     cat: 'De-ice',   name: 'Carb heat upgrade',    cost: 500,  effect: 'carb icing cured faster',     stat: 'carb', add: 1 },
  { id: 'ice-pitot',    cat: 'De-ice',   name: 'Heated pitot + AoA',   cost: 430,  effect: 'airspeed never lies',         stat: 'pitot', add: 1 },
  { id: 'avi-gps',      cat: 'Avionics', name: 'Icefield GPS',         cost: 860,  effect: 'rings + strip always marked', stat: 'gps', add: 1 },
  { id: 'avi-radar',    cat: 'Avionics', name: 'Weather radar pod',    cost: 1100, effect: 'gust cells painted ahead',    stat: 'radar', add: 1 },
  { id: 'avi-radio',    cat: 'Avionics', name: 'Long-range radio',     cost: 470,  effect: 'divert offers come earlier',  stat: 'radio', add: 1 },
  { id: 'avi-recorder', cat: 'Avionics', name: 'Flight recorder',      cost: 640,  effect: 'debrief trace +10% pay bonus', stat: 'recorder', add: 1 },
  { id: 'car-pod',      cat: 'Cargo',    name: 'Belly cargo pod',      cost: 820,  effect: '+120 kg cargo',               stat: 'cargo', add: 120 },
  { id: 'car-net',      cat: 'Cargo',    name: 'Cargo nets + rails',   cost: 340,  effect: 'fragile cargo survives B landings', stat: 'net', add: 1 },
  { id: 'car-rack',     cat: 'Cargo',    name: 'External rack',        cost: 610,  effect: '+80 kg, −3 kt cruise',       stat: 'cargo', add: 80 },
  { id: 'car-coldbox',  cat: 'Cargo',    name: 'Powered cold-box',     cost: 560,  effect: 'serum contracts pay +15%',    stat: 'coldbox', add: 1 },
  { id: 'sur-raft',     cat: 'Survival', name: 'Lake raft + beacon',   cost: 690,  effect: 'ditching is survivable',      stat: 'raft', add: 1 },
  { id: 'sur-heater',   cat: 'Survival', name: 'Cabin heater',         cost: 390,  effect: 'crew morale, steadier hands', stat: 'heater', add: 1 },
  { id: 'sur-kit',     cat: 'Survival', name: 'Glacier survival kit', cost: 520,  effect: 'forced landing keeps cargo',  stat: 'kit', add: 1 },
  { id: 'sur-flares',   cat: 'Survival', name: 'Flare + smoke kit',    cost: 310,  effect: 'rescue finds you: half repair bill', stat: 'flares', add: 1 },
];

export const PARTS = [
  { id: 'engine', name: 'Engine', repairPerPct: 9 },
  { id: 'prop',   name: 'Propeller', repairPerPct: 6 },
  { id: 'wings',  name: 'Wings', repairPerPct: 7 },
  { id: 'flaps',  name: 'Flaps', repairPerPct: 4 },
  { id: 'gear',   name: 'Gear', repairPerPct: 5 },
  { id: 'radio',  name: 'Radio', repairPerPct: 3 },
];

export function aircraftById(id) { return AIRCRAFT.find((a) => a.id === id); }
export function refitById(id) { return REFITS.find((r) => r.id === id); }
export function refitsInCategory(cat) { return REFITS.filter((r) => r.cat === cat); }

// Fold owned refits into an effective stat block for one airframe.
export function effectiveStats(plane, ownedRefits) {
  const s = { cruiseKt: plane.cruiseKt, climbFpm: plane.climbFpm, fuelGal: plane.fuelGal,
    cargoKg: plane.cargoKg, iceTol: plane.iceTol, stallKt: plane.stallKt,
    cooling: 1, burn: 1, flags: {} };
  for (const id of ownedRefits) {
    const r = refitById(id); if (!r) continue;
    if (r.stat === 'cruise') s.cruiseKt += r.add;
    else if (r.stat === 'climb') s.climbFpm *= r.mult;
    else if (r.stat === 'cooling') s.cooling *= r.mult;
    else if (r.stat === 'burn') s.burn *= r.mult;
    else if (r.stat === 'stall') s.stallKt += r.add;
    else if (r.stat === 'ice') s.iceTol = Math.min(1, s.iceTol + r.add);
    else if (r.stat === 'cargo') s.cargoKg += r.add;
    else s.flags[r.stat] = true;
  }
  return s;
}
export function repairBill(damage) {
  let total = 0;
  for (const p of PARTS) total += Math.round((damage[p.id] || 0) * p.repairPerPct);
  return total;
}
export function worstPart(damage) {
  let worst = PARTS[0], worstVal = -1;
  for (const p of PARTS) if ((damage[p.id] || 0) > worstVal) { worstVal = damage[p.id]; worst = p; }
  return { part: worst, pct: worstVal };
}
