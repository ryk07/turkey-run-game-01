# Gobble Dash — The Great Turkey Escape

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/ryk07/turkey-run-game-01/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/ryk07/turkey-run-game-01/reward.svg)](https://make.fun/c/turkey-run-game-01)

Thanksgiving is coming — and **you** are the dinner. Gobble Dash is a
complete, original turkey escape game that runs offline in a desktop
browser from static files: no build step, no network request, no library.

## How to play

Serve `game/` with any static server (or `node serve.ts`) and open
`game/index.html`:

- **SPACE / click** — jump (press twice for a double jump)
- **DOWN** — duck under low branches
- **SHIFT** — golden-feather dash (brief invincibility + burst of speed)
- **P** — pause, **M** — mute, **R** — restart

Outrun the farmer through three stages — the **farmyard**, **the barn**
and **the kitchen** — dodge fences, hay bales, pumpkins, puddles, falling
carving knives and the oven itself, grab corn for points, golden feathers
for dashes and pumpkin pie for an extra life. When the farmer spots you
he chases: dash away or lose a life. Reach the forest gate **1500m**
away and the turkey escapes.

## What is inside

- `game/index.html` + `game/src/` — the game, plain canvas 2D, split into
  files with one job each: `config` (tuning), `random` (seeded RNG),
  `audio` (synthesised WebAudio sounds), `input` (keyboard/mouse/touch),
  `world` (physics, spawning, the farmer chase, collisions), `render`
  (all the art, the HUD and the screens), `shots` (deterministic staged
  scenes for the screenshots), `main` (the frame loop).
- `screenshots/` — four real renders of the game: the farmer chase at
  full tilt (cover), the title screen, the kitchen stage and the escape.
- `main.ts` — the hand-in program (Node 22, stdlib only): copies `game/`
  and `screenshots/` to `/output` and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## Screenshots

The game stages its own screenshot scenes deterministically:
`game/index.html?shot=chase|title|kitchen|escaped&seed=7` plays the real
rules forward from a fresh world with a simple autopilot, so the same
seed always gives the same frame.

## Entry

Built for the [make.fun turkey escape game bounty](https://make.fun/c/turkey-run-game-01)
(`turkey-run-game-01`) as `@ryk07`.
