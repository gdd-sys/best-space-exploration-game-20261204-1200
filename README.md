# Aurora Drift

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/gdd-sys/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/gdd-sys/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

A complete, original space exploration game for the
[make.fun](https://make.fun/c/best-space-exploration-game-20261204-1200) bounty
“best-space-exploration-game-20261204-1200”.

You fly a survey ship through the Vela Reach, a seeded star system with five
planets, a ringed storm giant, drifting asteroids, salvage crates and fuel
canisters — and one lost colony ship, the Aurora, whose beacon only answers
once the other five bodies are charted.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts` and open
http://localhost:8080). No network, no build step, no files outside `game/`.

- **W / ↑** thrust · **A/D / ←/→** steer · **S / ↓** brake
- **E / Space** scan pulse — reveals bodies in range
- Fly close and **slow** to survey a body (hold steady for 2 s)
- **F** at Haven Ring docks and trades salvage for fuel and hull repairs
- **Click** the map to set a nav marker · **P** pause · **M** mute

Fuel burns while you thrust and the map is big, so every route is a
decision: detour for a fuel canister, or push on to the next planet and hope
the station is still in reach? Asteroids cost 12 hull a hit. Survey all six
bodies — five planets and the derelict Aurora — to chart the Reach and win.
Run out of fuel adrift, or lose your hull, and the mission is lost.

## What is in the game

- Inertial flight with thrust, drift, braking and a visible engine flame
- A scan that answers: contacts appear in the discovery log with Sol timestamps
- A discovery log (right panel) recording every survey, pickup, strike and dock
- Resource loop: fuel, hull and salvage, with refuel/repair trading at the station
- A minimap of the whole system, a nav marker, and a mission clock
- Synthesised WebAudio sound (thrust hum, scan ping, pickup chimes, discovery
  arpeggio, damage thud) — no audio files
- Screenshots staged by `?shot=start|play|scan|win` (with `&seed=N`), driven
  through the world's own rules by a simple autopilot

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with `vendor/makefun-game.ts`
- `game/index.html` — the page; `game/src/` is the game, one job per file:
  `config.js` (tuning and the star system), `random.js` (seeded RNG),
  `world.js` (physics, scanning, surveys, resources, log), `input.js`
  (keyboard and mouse), `audio.js` (synthesised sound), `render.js`
  (canvas, HUD, log, minimap, screens), `shots.js` (screenshot scenes),
  `main.js` (boot and the one loop)
- `screenshots/` — four real renders of the game's own code
- `serve.ts` — a tiny static server for local play

## License

MIT — see `LICENSE`.
