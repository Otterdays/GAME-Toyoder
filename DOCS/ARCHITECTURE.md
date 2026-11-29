<!-- PRESERVATION RULE: Never delete or replace content. Append or annotate only. -->
# ARCHITECTURE

## System Overview

Toyoder is a single-page web app with no backend. Three.js renders a procedural RAV4 and infinite highway in a canvas; HTML/CSS overlays provide the menu, garage tuning panel, and drive HUD.

## Module Dependency Graph

```mermaid
flowchart TD
    HTML[index.html] --> MAIN[js/main.js]
    MAIN --> ENGINE[js/engine.js]
    MAIN --> CAR[js/car.js]
    MAIN --> PHYSICS[js/physics.js]
    MAIN --> ENV[js/environment.js]
    MAIN --> PARTS[js/particles.js]
    MAIN --> AUDIO[js/audio.js]
    MAIN --> UI[js/ui.js]
    CAR --> ENGINE
    ENV --> ENGINE
    ENV --> PARTS
    PARTS --> ENGINE
    UI --> CAR
    UI --> ENGINE
    UI --> AUDIO
    CDN[Three.js r128 CDN] --> ENGINE
```

## Game Modes

| Mode | State flags | UI visible | Camera |
|------|-------------|------------|--------|
| Main Menu | `viewMode=false`, `driveMode=false` | `#menu` | Orbit disabled |
| View Garage | `viewMode=true` | `#info`, `#customPanel`, `#viewCabinPanel` | OrbitControls |
| Drive Mode | `driveMode=true` | `#hudPanel` | Chase / FPV / Arcade / Orbit (C key) |

Mode transitions are handled in `js/main.js` (`enterViewMode`, `enterDriveMode`, `showMainMenu`).

## Game Loop (`js/main.js`)

Each frame via `requestAnimationFrame`:

1. Update particles, cones, door animations, hazard blinkers
2. If Drive Mode: step physics → move car → wheel visuals → skidmarks/smoke → engine audio → environment chunks → collision checks → camera rig → HUD
3. If View Mode: update OrbitControls
4. Render scene

## Key Subsystems

### Engine (`js/engine.js`)
Scene, perspective camera, WebGL renderer with shadows, ambient + directional sun, OrbitControls, resize handler, and day/night/sunset lighting presets.

### Car (`js/car.js`)
Procedural RAV4 mesh groups (body, wheels, lights, doors, rack, spare tire). Exports customization: paint palette, suspension height, window tint, accessory toggles, door open/close.

### Physics (`js/physics.js`)
Arcade model: acceleration, drag, speed-sensitive steering, handbrake drift with slide angle, virtual 4-speed auto gearbox, RPM, lateral G, drift score and multiplier.

### Environment (`js/environment.js`)
Chunk-based infinite highway (120-unit segments, 3 visible). Each chunk: grass, road, barriers, dashed lines, trees, streetlights. Traffic cones with collision and near-miss scoring.

### Particles (`js/particles.js`)
Pooled smoke spheres, impact sparks, and skidmark segment trails capped at 220 segments.

### Audio (`js/audio.js`)
Web Audio API synthesizers: engine hum (filter + oscillator), tire screech, dual-tone horn, procedural synthwave radio loop.

### UI (`js/ui.js`)
Binds DOM controls to car/engine/audio APIs. Updates speed, RPM bar, gear, drift combo popups, time badge, and score display.

## External Dependencies

All runtime deps load from CDN in `index.html`:

- Three.js r128
- OrbitControls (three@0.128.0 examples)
- Google Fonts: Outfit, Share Tech Mono

Dev server: `npx serve` (via `start.bat`).

## Legacy Note

Root `main.js` (~594 lines) is the pre-modularization monolith. `index.html` loads `js/main.js` only. Root file retained for reference; candidates for removal after team review.

## Target Architecture

[AMENDED 2026-05-19]: The flat `js/*.js` layout is Phase 0. The planned domain folder tree (core, render, vehicle, physics, world, vfx, audio, gameplay, ui, data) is documented in [ROADMAP.md](ROADMAP.md) with a safe 14-step migration sequence.

[AMENDED 2026-05-19]: **Vehicle domain migrated.** `js/car.js` is now a facade; implementation lives in `js/vehicle/rav4/` (materials, body, wheels, doors, lights, interior, buildRav4) and `js/vehicle/customization/` (paint, suspension, tint, accessories).

## Vehicle Geometry Pipeline

[AMENDED 2026-11-28]: The RAV4 body is generated, not hand-placed.

- `js/vehicle/rav4/spec.js` — single source of truth: axle/track/arch dimensions, panel split stations, and height-indexed profiles (half-width, nose, windshield, rear face, belt, hood edge). A *section* is the body's rounded-rect cross-section at height `y`; lower body (`lowerSection`) and greenhouse (`greenSection`) share half-width, rear face and rear radius so belt/D-pillar/tailgate seams are continuous.
- `js/vehicle/rav4/skin.js` — surface engine. `makePatch` cuts a region of a section surface from an ordered span list (`front`/`cornerF`/`side`/`cornerR`/`rear`) plus bottom/top height functions, shrinking edges by `GAP` to form shut lines. Patches expose `evalAt(u, v)` frames (position/normal/tangent) and `outline()` loops for placing hardware and sweeping trims (`sweepFrames`). `makeCap` / `makeRingCap` build the hood and roof.
- Part modules: `lowerBody.js` (bumpers, fenders, hood, cowl, rockers, quarters, inner shell, wheel wells), `greenhouse.js` (pillars, windshield, quarter glass, roof, moonroof, spoiler), `closures.js` (doors, tailgate, spare), `lights.js`, `fascia.js`, `limitedTrim.js`; `body.js` assembles them.
- Closures are built in body coordinates inside a counter-offset `content` group under their hinge pivot (`doors.js`), so closed parts align exactly and open about the true hinge.
- Coordinate frame: +X forward, +Y up, +Z vehicle left (US driver side).
  - [AMENDED 2026-11-29]: **Correction:** the frame is right-handed, so +Z is the vehicle's **right** (forward × up = +Z) and the US driver sits at **-Z**. Use `sideTag(s)` from `spec.js` for part-name suffixes.

## Cabin Pipeline

[AMENDED 2026-11-29]: `interior.js` orchestrates `js/vehicle/rav4/cabin/`:

- `layout.js` — package stations: `DRIVER_Z` (-Z, LHD), floor, H-points, `DRIVER_EYE` (drives the FPV camera in `main.js`), wheel hub + column rake, cluster centre, rear bench.
- `cabinMats.js` — Ash two-tone materials (env-map intensity damped to stand in for roof occlusion; colours ~60% of swatch because output is linear) and canvas textures for dials, nav screen and the multi-info display.
- `cabinGeo.js` — `slab` (rounded, deformable, vertex-toned upholstery primitive; radius clamped to the thinnest half-dimension), `loft`, `tube`, `strap`, `faceInward` (cabin-facing frame on door cards).
- `dashboard.js` (panel loft from a side-view profile morphed per zone + centre stack + pedals), `gauges.js` (`updateGauges` live needles), `steering.js`, `console.js`, `seats.js`, `cabinShell.js` (floor, sills, headliner, pillar/cargo trims cut from `lowerSection` / `greenSection`, overhead, belts).
- `doorTrim.js` is called from `closures.js` so door-card dressing lives in each door's hinge content group.
- Contracts in `tests.html`: `cabin_lhd_test`, `cabin_gauge_test`, `cabin_package_test` (per-vertex containment inside the skin, rim clearance raycast, eye-to-wheel reach).


## World & Atmosphere Pipeline

[AMENDED 2026-11-29]: Scenery overhaul (designed with 3 parallel Sonnet idea agents: terrain, sky, roadside/perf).

- `engine.js` — `TIME_MODES[*].sky` palettes; live `atmo` Colors shared by `scene.fog.color`, `scene.background` and the dome uniforms (fog == horizon by construction). `updateAtmosphere(dt)` eases between modes (~1.2 s). Per-mode cached PMREM env map. Graphics hooks: `setViewDistance`, `setFogScale` (with auto fog floor `1.75 / streamDistance` that hides chunk pop-in), `setShadowsEnabled`, `setRenderScale`.
- `world/skyDome.js` — camera-centred gradient ShaderMaterial dome (r=450, depthTest off, renderOrder -1000, no tone mapping so it matches r128 post-tonemap fog) + twinkling star Points.
- `world/skyAndGarage.js` — eased sun/moon disc; world-space sprite clouds recycled around the car (fixes old clouds-glued-to-car bug).
- `world/terrain.js` — deterministic value-noise heightfield (`terrainHeight(x,z)`), analytic normals + vertex tints → seam-free chunks; flat/sunken corridor for |x| < 12.
- `world/backdrop.js` — 3 ridge curtains per side on a fixed 15 m world grid, unlit with self-computed haze from live fog; reach set from settings.
- `world/geoKit.js` — chunk furniture merged once and shared (never disposed); `chunkRng` seeded per chunk.
- `world/forest.js` — pooled InstancedMesh sets (near/far trees, tufts, bushes, flowers, rocks) placed on terrain; `frustumCulled=false` (r128 instancing culls by base geometry).
- `world/chunkManager.js` — chunks own only their terrain geometry (disposed on release); forests return to pool. Verified: `renderer.info.memory.geometries` flat while driving.
- `settings.js` — localStorage-backed settings store (`subscribeSettings`); `ui/settingsPanel.js` applies it to engine + world; `ui/pauseMenu.js` overlay; `main.js` owns `paused` state (Esc / P in drive).


## App Layer Split (main.js → bootstrap)

[AMENDED 2026-11-29]: `main.js` (544 lines) split along ROADMAP Phase 1 boundaries; now 61 lines.

| Module | Owns |
|--------|------|
| `js/main.js` | Build car, wire input/UI/settings/pause callbacks, start loop |
| `js/core/state.js` | `MODES` enum (MENU / GARAGE / DRIVE / GAME_OVER) + `game` flags (paused, timeTrial, timeRemaining, hazards). Zero deps |
| `js/core/gameLoop.js` | rAF tick, dt clamp, paused short-circuit, per-mode dispatch, exhaust puffs |
| `js/gameplay/modes.js` | All transitions + side effects (`setPanels`, showroom staging, pause, Esc routing, `endTimeTrial`, `restartRun`, `resetCarOnRoad`) |
| `js/gameplay/driveStep.js` | One drive frame: physics → pose/suspension → skids → audio → world → impacts/scoring → camera → HUD → trial clock. Returns `{ timeUp }` so modes own Game Over |
| `js/render/camera/cameraManager.js` | Chase/FPV/Hood/Arcade/Orbit rig, speed FOV, shake, `cycleCamera`, `snapChaseCamera` |

Import direction: `main → core/gameLoop → gameplay/{modes, driveStep} → render/camera, engine, world…`; `driveStep` never imports `modes` (no cycle). `driveMode`/`viewMode` booleans replaced by `game.mode`.


## Underglow System (vehicle-agnostic)

[AMENDED 2026-11-29]: Underglow moved out of `vehicle/rav4/lights.js` into a reusable kit.

| Module | Owns |
|--------|------|
| `vehicle/customization/underglow/presets.js` | `UNDERGLOW_COLORS` (index 0 = OFF), `UNDERGLOW_MODES` (Static / Breathe / Chase / Rainbow) |
| `vehicle/customization/underglow/glowShader.js` | Shared GLSL `ugTint()` (all modes, perimeter-angle based) used by both materials; additive ground-pool shader (rounded-box SDF footprint, exp falloff past the sills, edge hotspot, dither, fog fades to black); LED-strip shader (white-hot facing-ratio core); `sampleTint` CPU mirror for the PointLight |
| `vehicle/customization/underglow/underglowKit.js` | `createUnderglowKit(layout)` → `{ pool, strips, lights, uniforms, attach, apply, update, dispose }` |
| `vehicle/customization/underglow/index.js` | Selection state (`activeUnderglowIndex`, `activeUnderglowMode`) + `mountUnderglow(groundParent, bodyParent, layout)`, `setUnderglow`, `setUnderglowMode`, `updateUnderglow(t)` |
| `vehicle/rav4/underglowLayout.js` | RAV4 mounting points derived from `spec.js` (`lowerSection(SILL_Y)`, axles, arch radius) |

**Adding a car:** write `<car>/underglowLayout.js` returning the layout schema documented at the top of `underglowKit.js` (footprint, falloff, spread, groundY, stripRadius, strips[], lights[]), then call `mountUnderglow(carGroup, bodyGroup, layout)` in that car's build. Remounting disposes the old kit and re-applies the current colour/mode.

Invariants: pool + fill light ride `carGroup` (ground level); strips ride `bodyGroup` (follow ride height). Fill lights are never removed/hidden while a kit is mounted (intensity 0 when OFF) so the scene light count — and every compiled shader — stays stable. Ticked from `core/gameLoop.js` via `updateUnderglow(totalTime)` (no-op when OFF).
