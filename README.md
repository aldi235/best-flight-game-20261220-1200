# best-flight-game-20261220-1200

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/aldi235/best-flight-game-20261220-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/aldi235/best-flight-game-20261220-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**Kestrel Line: 16 contracts, 5 aircraft, 24 refits, 28 feats — glacier freight over the Patagonian icefields**

Fly mail, medicine, generators and film crews between 14 airstrips around the
Southern Patagonian Ice Field — El Calafate, El Chaltén, Perito Moreno, Upsala,
Torres del Paine and nine more — over snow peaks, glacier tongues, turquoise
lakes and pine forest. Thread the checkpoint rings, mind the icing, answer the
radio when the front closes in, and grease the landing for an S grade.

## What's in it (all real, data-driven counts)

- **16 contracts** across **4 weather fronts** (Austral Calm, Williwaw Season,
  Whiteout Front, Aurora Dusk), each with named origin/destination strips,
  cargo, weight, pay, hazard and 4–9 checkpoint rings
- **14 named airstrips/waypoints** on a chart with 12 peaks, 5 glaciers, 6 lakes
- **5 aircraft** (Kestrel K-2, Condor C-9, Petrel P-1, Albatros A-4, Huemul H-7)
  with distinct cruise, climb, fuel, cargo, icing tolerance, stall and livery
- **24 refits** across 6 categories (Engine, Airframe, De-ice, Avionics,
  Cargo, Survival) that fold into real flight-model stats
- **28 feats** checked against your career stats
- Cockpit view with **7 lit gauges + attitude ball**, chase camera and tower
  camera; HUD with ALT / SPD / HDG, objective and weather
- **Per-part damage** (engine, prop, wings, flaps, gear, radio) and paid
  turnaround repairs between sorties
- **Fuel planner** before takeoff: route distance vs burn vs reserve verdict
- **Graded landings** S/A/B/C/D/F from touchdown sink, centreline and speed
- **Divert-or-push radio decision** mid-route in hard fronts (half pay safe,
  full pay plus bonus if you push on and deliver)
- **Flight-recorder debrief** after every sortie: altitude/speed trace, ring
  marks, pay breakdown, damage board, new feats
- Failures: bird strikes, jammed flaps, carb icing, rime icing, williwaw gusts,
  engine heat, fuel exhaustion, stalls and terrain strikes
- Career/season log with localStorage persistence, credits, fleet ownership,
  procedural WebAudio engine/wind/radio (no audio files), ambient radio chatter

## How to play

Open `game/index.html` in a desktop browser (or serve it, below). Pick a
contract with ↑↓, check the fuel planner, press **Enter** to take off.

| Key | Action |
|---|---|
| W / S | throttle up / down |
| ↑ ↓ | nose down / up |
| ← → or A D | bank left / right |
| F | flaps |
| G | gear |
| C | camera: cockpit / chase / tower |
| I | de-ice boots |
| H | carb heat |
| P | trim assist (autopilot) |
| Y / N | divert / push on when the radio calls |
| Tab | hangar (aircraft, refits, feats) |
| R | repair all (on the debrief screen) |
| M | mute |
| Mouse drag | steer; click buttons, contracts, aircraft, refits |

Win a sortie by threading every ring and landing at the destination strip.
Lose it to terrain, a stall, dry tanks or a folded gear. Deliver all 16
contracts to finish the season as Kestrel Line Captain.

## Run it

```sh
node serve.ts        # serves game/ on http://localhost:8080
# or just open game/index.html in Chrome
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # grader entrypoint
```

Static files only, no build step, no network requests. Screenshot poses:
`?shot=cockpit`, `?shot=storm`, `?shot=career`, `?shot=hangar`.

## Layout

- `game/src/data-contracts.js` — 16 contracts, 4 fronts, 14 strips
- `game/src/data-aircraft.js` — 5 aircraft, 24 refits, 6 damageable parts
- `game/src/data-feats.js` — 28 feats
- `game/src/world-terrain.js` — deterministic icefield terrain
- `game/src/flight-physics.js` — flight model, landing grades, fuel planner
- `game/src/weather.js` — fronts, gusts, icing, divert logic
- `game/src/render-scene.js` / `render-cockpit.js` / `render-screens.js` —
  3D scene, gauges/HUD, career/hangar/debrief screens
- `game/src/career.js`, `audio.js`, `input.js`, `main.js`

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
