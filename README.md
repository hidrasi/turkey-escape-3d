# Gobble Escape — A Thanksgiving Turkey Run

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/hidrasi/turkey-escape-3d/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/hidrasi/turkey-escape-3d/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

An entry for [Make the best turkey escape game](https://make.fun/bounty/turkey-run-game-01).

## The game

Tom the turkey just heard the dinner bell — and it is ringing for **him**. Outrun
Farmer Bram across the farmyard, through the cornfield and past the kitchen ovens to
the Safe Forest, 1,800 metres away.

- **3D, built in code, maximum graphics** — Three.js (vendored under
  `game/vendor/`), dusk lighting with 4096 px PCF soft shadows and fog, a
  procedural dusk environment map for PBR speculars, a fenced farm track, a
  red barn, autumn trees, hay bales, a scarecrow and the forest gate. The
  post-processing chain (vendored Three.js passes) adds UnrealBloom glow on
  the sun, the oven mouth and the corn rings, and Bokeh depth of field whose
  focus tracks the turkey — Tom stays sharp while the farm melts behind him.
  ACES tone mapping throughout; the HUD is DOM, so it is never blurred.
- **A built turkey and a visible threat** — Tom has a fanned tail, a red wattle,
  flapping wings and stepping legs; Farmer Bram chases behind with his straw hat
  and a carving fork, closing in the whole run.
- **Three stages** — Farmyard (500 m), Cornfield (600 m), Kitchen Run (700 m).
  Obstacles get denser and the farmer faster as the run goes on.
- **Dodge, jump, sprint** — jump the fences, run around the hay bales and ovens,
  dodge the swinging carving knives, wade the mud puddles, grab corn for points
  and gap, and spend stamina on sprints when the farmer falls behind.
- **Complete** — title screen, HUD (score, distance, stage, hearts, stamina and
  the farmer gap meter), caught / escaped end screens with restart, and
  synthesized WebAudio sound: gobbles, footsteps, farmer shouts, wind, pickups.
- **Controls** — ← → / A D to steer, SPACE / click to jump, SHIFT to sprint,
  mouse drag to steer, C for the close camera, M to mute, P to pause.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: everything the game loads is a file under `game/`.

## Layout

- `game/index.html` — the page, HUD and menus
- `game/src/config.js` — tuning constants and stage definitions
- `game/src/random.js` — seeded random numbers for the track layout
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/turkey.js` — the turkey mesh and its run animation
- `game/src/farmer.js` — Farmer Bram and his run animation
- `game/src/farmyard.js` — the farm at dusk: barn, fences, trees, oven, knife, corn
- `game/src/obstacles.js` — track generation and collision tests
- `game/src/stages.js` — stage progression across the escape
- `game/src/controls.js` — keyboard and mouse input
- `game/src/hud.js` — HUD and menus
- `game/src/game.js` — the chase loop, physics, camera and stages, plus the
  maximum-quality renderer: shadows, lights, environment map and the
  bloom / depth-of-field post-processing chain
- `game/src/environment.js` — procedural dusk environment map (canvas sky
  through a PMREM) for PBR speculars
- `game/src/bot.js` — the autopilot that plays a full run
- `game/src/shots.js` — posed scenes for the screenshots
- `game/src/main.js` — bootstrap
- `game/vendor/three.module.min.js` — vendored Three.js r160
- `game/vendor/jsm/postprocessing/` + `game/vendor/jsm/shaders/` — vendored
  Three.js r160 post-processing passes (EffectComposer, RenderPass,
  BokehPass, UnrealBloomPass, OutputPass) — no CDN, no network
- `screenshots/` — 1-play (cover), 2-title, 3-hazard, 4-end

## License

MIT — see `LICENSE`.
