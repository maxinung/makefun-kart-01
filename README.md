# POP! GRAND PRIX

![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)
![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/maxinung/makefun-kart-01/rank.svg)
![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/maxinung/makefun-kart-01/reward.svg)

A refined soda-diner 3D kart racer (deep teal, cream, coral and amber) set inside a giant soda bottling plant.
Eight karts, three laps, drift-boost cornering, item crates that favour
whoever is losing, fizz boost pads, and a narrow conveyor shortcut
through the east wiggle for drivers feeling brave.

## Play

Serve the `game/` folder with any static file server and open it in a
desktop browser. Everything runs locally; the game makes no network
requests and every model, texture, sound and tune is generated in code
(three.js is vendored under `game/vendor/`; the Racing Sans One and
Barlow Condensed typefaces are vendored under `game/fonts/` with their
SIL Open Font Licenses).

- **W / ↑** accelerate, **S / ↓** brake and reverse
- **A D / ← →** steer
- **SHIFT** drift — hold through a bend, release for a boost
- **E** use the item you are carrying
- **R** respawn, **P** pause, **M** mute

Items: Soda Burst (speed), Bubble Shield (blocks one hit), Syrup Slick
(dropped hazard), Bottle Cap (homing projectile). A hit spins a kart
exactly once; the bubble eats the hit instead.

## Layout

- `game/src/track-shape.js` — circuit geometry and lap maths
- `game/src/track-mesh.js`, `factory-scenery.js`, `canvas-textures.js` — the plant
- `game/src/materials-and-light.js` — lacquer/metal/glass finishes, layered daylight
- `game/src/kart-model.js`, `kart-physics.js`, `rival-driver.js` — karts and driving
- `game/src/item-system.js`, `race-director.js`, `hud-view.js` — race rules and HUD
- `game/src/sound-synth.js`, `visual-effects.js`, `keyboard-input.js` — feel
- `main.ts` — copies `game/` and `screenshots/` to the output folder and
  writes `dossier.json` through the vendored kit library

MIT licensed; see `LICENSE`.

## Built for make.fun

Entered in [best-kart-racer-game-20261222-1600](https://make.fun/competitions/best-kart-racer-game-20261222-1600) on [make.fun](https://make.fun/?ref=d14sycdw).
