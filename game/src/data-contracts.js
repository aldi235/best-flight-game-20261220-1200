// Kestrel Line contract book: 16 glacier-freight sorties across 4 Patagonian
// weather fronts, flying between 14 named airstrips and waypoints.
// Coordinates are metres on the icefield chart (x east, z north).

export const FRONTS = [
  { id: 'calm',   name: 'Austral Calm',    season: 'Late summer', windKt: 6,  gustKt: 4,  icing: 0.05, visKm: 40, tint: '#7ec8e8', blurb: 'Glass air over the lakes. Learn the line.' },
  { id: 'williwaw', name: 'Williwaw Season', season: 'Autumn',    windKt: 18, gustKt: 16, icing: 0.25, visKm: 22, tint: '#e8a35c', blurb: 'Katabatic gusts pour off the ice cap.' },
  { id: 'white',  name: 'Whiteout Front',  season: 'Deep winter', windKt: 24, gustKt: 20, icing: 0.8,  visKm: 6,  tint: '#b8c8dc', blurb: 'Carb ice, rime ice, and no horizon at all.' },
  { id: 'aurora', name: 'Aurora Dusk',     season: 'Spring thaw', windKt: 12, gustKt: 9,  icing: 0.4,  visKm: 16, tint: '#8a7ee0', blurb: 'Last light, first meltwater, green fire overhead.' },
];

export const STRIPS = [
  { id: 'calafate', name: 'El Calafate',   code: 'CAL', x: -5200, z: -4200, elevFt: 670,  rwyHdg: 70,  surface: 'gravel' },
  { id: 'chalten',  name: 'El Chaltén',    code: 'CHT', x: -4600, z: 3800,  elevFt: 1320, rwyHdg: 40,  surface: 'grass' },
  { id: 'perito',   name: 'Perito Moreno', code: 'PMO', x: -2400, z: -1400, elevFt: 980,  rwyHdg: 115, surface: 'ice' },
  { id: 'upsala',   name: 'Upsala Camp',   code: 'UPS', x: -800,  z: 900,   elevFt: 1450, rwyHdg: 20,  surface: 'snow' },
  { id: 'viedma',   name: 'Lago Viedma',   code: 'VIE', x: 600,   z: 2600,  elevFt: 820,  rwyHdg: 95,  surface: 'gravel' },
  { id: 'spegazzini', name: 'Spegazzini',  code: 'SPE', x: 1500,  z: -600,  elevFt: 1100, rwyHdg: 150, surface: 'ice' },
  { id: 'onelli',   name: 'Onelli Bay',    code: 'ONE', x: 2600,  z: 1400,  elevFt: 760,  rwyHdg: 60,  surface: 'grass' },
  { id: 'argentino', name: 'Lago Argentino', code: 'ARG', x: 3400, z: -2600, elevFt: 640,  rwyHdg: 80,  surface: 'gravel' },
  { id: 'fitz',     name: 'Fitz Roy Refuge', code: 'FIT', x: -3400, z: 5200, elevFt: 2100, rwyHdg: 10,  surface: 'snow' },
  { id: 'torre',    name: 'Cerro Torre Hut', code: 'TOR', x: -1800, z: 4600, elevFt: 1950, rwyHdg: 175, surface: 'snow' },
  { id: 'grey',     name: 'Grey Glacier',  code: 'GRE', x: 4200,  z: 3200,  elevFt: 1180, rwyHdg: 130, surface: 'ice' },
  { id: 'paine',    name: 'Torres del Paine', code: 'PAI', x: 5400, z: 800,  elevFt: 900,  rwyHdg: 55,  surface: 'gravel' },
  { id: 'estancia', name: 'Estancia Cristina', code: 'EST', x: 800, z: -3400, elevFt: 720,  rwyHdg: 100, surface: 'grass' },
  { id: 'bahia',    name: 'Bahía Onelli Relay', code: 'BAH', x: 4600, z: -1200, elevFt: 680, rwyHdg: 35, surface: 'gravel' },
];

export function stripById(id) { return STRIPS.find((s) => s.id === id); }
export function frontById(id) { return FRONTS.find((f) => f.id === id); }

export const CONTRACTS = [
  { n: 1,  name: 'First Ice Mail',        from: 'calafate', to: 'perito',    front: 'calm',     cargo: 'mail sacks + film reels', kg: 180, pay: 420,  rings: 4, hazard: 'lake thermals',      brief: 'The season opener. Easy air, short hop, coffee at the far end.' },
  { n: 2,  name: 'Calving Watch Film',    from: 'perito',   to: 'spegazzini', front: 'calm',    cargo: 'camera crew + batteries', kg: 260, pay: 560,  rings: 5, hazard: 'calving spray',      brief: 'Hold the rings low over the ice tongue for the film crew.' },
  { n: 3,  name: 'Estancia Vaccine Run',  from: 'estancia', to: 'argentino', front: 'calm',     cargo: 'vaccine cold-boxes',      kg: 140, pay: 610,  rings: 5, hazard: 'condor traffic',     brief: 'Cold-chain boxes. Land gentle or the serum is soup.' },
  { n: 4,  name: 'Chaltén Bread & Bolts', from: 'calafate', to: 'chalten',   front: 'calm',     cargo: 'flour, bolts, rope',      kg: 320, pay: 780,  rings: 6, hazard: 'valley sink',        brief: 'The long north leg. Watch the fuel planner before you go.' },
  { n: 5,  name: 'Williwaw Post',         from: 'chalten',  to: 'viedma',    front: 'williwaw', cargo: 'post + stove parts',      kg: 210, pay: 920,  rings: 6, hazard: 'katabatic gusts',    brief: 'Gusts spill off the cap without warning. Keep speed on.' },
  { n: 6,  name: 'Upsala Survey Crates',  from: 'upsala',   to: 'onelli',    front: 'williwaw', cargo: 'survey crates',           kg: 380, pay: 1040, rings: 6, hazard: 'crosswind strip',    brief: 'Heavy crates, narrow grass. Crab it in or go around.' },
  { n: 7,  name: 'Ranger Relief',         from: 'viedma',   to: 'grey',      front: 'williwaw', cargo: 'rangers + rations',       kg: 300, pay: 1180, rings: 7, hazard: 'rotor turbulence',   brief: 'Two rangers ride along. They will grade your landing.' },
  { n: 8,  name: 'Paine Generator',       from: 'grey',     to: 'paine',     front: 'williwaw', cargo: 'generator + fuel drums',  kg: 460, pay: 1320, rings: 7, hazard: 'heavy + gusty',      brief: 'Near max cargo. The climb out will be honest work.' },
  { n: 9,  name: 'Whiteout Medicine',     from: 'calafate', to: 'upsala',    front: 'white',    cargo: 'medicine + oxygen',       kg: 190, pay: 1500, rings: 7, hazard: 'carb icing',         brief: 'A climber needs oxygen tonight. Ice will try to stop you.' },
  { n: 10, name: 'Torre Hut Resupply',    from: 'chalten',  to: 'torre',     front: 'white',    cargo: 'food + white gas',        kg: 240, pay: 1680, rings: 6, hazard: 'whiteout approach',  brief: 'The hut strip is a rumour in blowing snow. Trust the rings.' },
  { n: 11, name: 'Fitz Roy Weather Kit',  from: 'torre',    to: 'fitz',      front: 'white',    cargo: 'anemometers + mast',      kg: 270, pay: 1850, rings: 6, hazard: 'rime icing',         brief: 'High, cold, and the mast makes you draggy. De-ice early.' },
  { n: 12, name: 'Bahía Relay Batteries', from: 'argentino', to: 'bahia',    front: 'white',    cargo: 'relay batteries',         kg: 350, pay: 1980, rings: 7, hazard: 'divert-or-push',     brief: 'The front is closing. Radio will offer you a divert. Choose.' },
  { n: 13, name: 'Aurora Film Charter',   from: 'paine',    to: 'onelli',    front: 'aurora',   cargo: 'film crew + tripods',     kg: 290, pay: 2100, rings: 7, hazard: 'dusk + melt fog',    brief: 'Chase the green fire at last light. Fog off the melt lakes.' },
  { n: 14, name: 'Thaw Water Samples',    from: 'onelli',   to: 'spegazzini', front: 'aurora',  cargo: 'sample bottles (fragile)', kg: 160, pay: 2240, rings: 7, hazard: 'fragile cargo',      brief: 'Glass bottles of glacier water. Butter the landing.' },
  { n: 15, name: 'Cristina Sheep Serum',  from: 'bahia',    to: 'estancia',  front: 'aurora',   cargo: 'serum + fencing wire',    kg: 410, pay: 2380, rings: 8, hazard: 'bird strike risk',   brief: 'Geese move at dusk. One through the prop ends the season.' },
  { n: 16, name: 'The Kestrel Line',      from: 'fitz',     to: 'calafate',  front: 'aurora',   cargo: 'the season ledger',       kg: 120, pay: 3000, rings: 9, hazard: 'everything at once', brief: 'Fly the whole line home under the aurora. Bring the ledger.' },
];

export function contractDistanceKm(c) {
  const a = stripById(c.from), b = stripById(c.to);
  return Math.hypot(b.x - a.x, b.z - a.z) / 1000;
}
export function contractBearingDeg(c) {
  const a = stripById(c.from), b = stripById(c.to);
  return (Math.atan2(b.x - a.x, b.z - a.z) * 180 / Math.PI + 360) % 360;
}
export function contractsInFront(frontId) { return CONTRACTS.filter((c) => c.front === frontId); }
