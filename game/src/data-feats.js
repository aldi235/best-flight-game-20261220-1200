// 28 feats of the Kestrel Line, checked against career + sortie stats.

export const FEATS = [
  { id: 'first-ice',    name: 'First Ice',          cond: 'Deliver your first contract',            test: (c) => c.delivered >= 1 },
  { id: 'mail-run',     name: 'Mail Runner',        cond: 'Deliver 4 contracts',                    test: (c) => c.delivered >= 4 },
  { id: 'half-line',    name: 'Half the Line',      cond: 'Deliver 8 contracts',                    test: (c) => c.delivered >= 8 },
  { id: 'full-season',  name: 'Full Season',        cond: 'Deliver all 16 contracts',               test: (c) => c.delivered >= 16 },
  { id: 'butter',       name: 'Butter',             cond: 'Land with an S grade',                   test: (c) => c.bestGrade === 'S' },
  { id: 'greased',      name: 'Greased It',         cond: 'Land with A or better, 5 times',         test: (c) => c.aLandings >= 5 },
  { id: 'centreline',   name: 'On the Line',        cond: 'Touch down within 2 m of centreline',    test: (c) => c.bestCentreM <= 2 },
  { id: 'feather',      name: 'Feather',            cond: 'Touch down under 60 fpm sink',           test: (c) => c.bestSinkFpm <= 60 },
  { id: 'ring-master',  name: 'Ring Master',        cond: 'Thread every ring on one sortie',        test: (c) => c.perfectRings >= 1 },
  { id: 'threader',     name: 'Needle Threader',    cond: 'Thread 50 rings in a career',            test: (c) => c.ringsTotal >= 50 },
  { id: 'williwaw',     name: 'Williwaw Rider',     cond: 'Deliver in the Williwaw Season',         test: (c) => c.frontsDone.includes('williwaw') },
  { id: 'whiteout',     name: 'Whiteout Ghost',     cond: 'Deliver in the Whiteout Front',          test: (c) => c.frontsDone.includes('white') },
  { id: 'aurora',       name: 'Aurora Chaser',      cond: 'Deliver under the Aurora Dusk',          test: (c) => c.frontsDone.includes('aurora') },
  { id: 'divert-wise',  name: 'Wise Divert',        cond: 'Accept a radio divert and deliver',      test: (c) => c.diverts >= 1 },
  { id: 'push-on',      name: 'Push On',            cond: 'Refuse a divert and still deliver',      test: (c) => c.pushes >= 1 },
  { id: 'ice-shed',     name: 'Ice Shedder',        cond: 'Shed 60% icing and land safely',         test: (c) => c.maxIceShed >= 60 },
  { id: 'carb-cure',    name: 'Carb Whisperer',     cond: 'Cure carb icing in flight',              test: (c) => c.carbCures >= 1 },
  { id: 'bird-dodge',   name: 'Goose Dodge',        cond: 'Survive a bird strike',                  test: (c) => c.birdStrikes >= 1 },
  { id: 'flapless',     name: 'Flapless Wonder',    cond: 'Land with jammed flaps',                 test: (c) => c.flaplessLandings >= 1 },
  { id: 'fumes',        name: 'On Fumes',           cond: 'Land with under 5% fuel',                test: (c) => c.minFuelPct <= 5 },
  { id: 'planner',      name: 'Fuel Planner',       cond: 'Land with 20%+ reserve, 5 times',        test: (c) => c.reserveLandings >= 5 },
  { id: 'heavy',        name: 'Heavy Lifter',       cond: 'Deliver a 450 kg+ load',                 test: (c) => c.heaviestKg >= 450 },
  { id: 'fragile',      name: 'Glass Hands',        cond: 'Deliver fragile cargo with A or better', test: (c) => c.fragileA >= 1 },
  { id: 'fleet',        name: 'Fleet of Five',      cond: 'Own all 5 aircraft',                     test: (c) => c.ownedPlanes >= 5 },
  { id: 'refitter',     name: 'Refitter',           cond: 'Fit 10 refits',                          test: (c) => c.refitsOwned >= 10 },
  { id: 'full-kit',     name: 'Full Kit',           cond: 'Fit all 24 refits',                      test: (c) => c.refitsOwned >= 24 },
  { id: 'rich',         name: 'Icefield Rich',      cond: 'Hold 10,000 credits at once',            test: (c) => c.peakCredits >= 10000 },
  { id: 'untouched',    name: 'Untouched',          cond: 'Deliver with zero damage taken',         test: (c) => c.cleanSorties >= 1 },
];

export function freshCareerStats() {
  return { delivered: 0, bestGrade: '-', aLandings: 0, bestCentreM: 999, bestSinkFpm: 9999,
    perfectRings: 0, ringsTotal: 0, frontsDone: [], diverts: 0, pushes: 0, maxIceShed: 0,
    carbCures: 0, birdStrikes: 0, flaplessLandings: 0, minFuelPct: 100, reserveLandings: 0,
    heaviestKg: 0, fragileA: 0, ownedPlanes: 1, refitsOwned: 0, peakCredits: 0, cleanSorties: 0 };
}
export function earnedFeats(stats) { return FEATS.filter((f) => { try { return f.test(stats); } catch { return false; } }); }
export function featById(id) { return FEATS.find((f) => f.id === id); }
