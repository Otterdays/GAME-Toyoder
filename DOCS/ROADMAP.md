<!-- PRESERVATION RULE: Never delete or replace content. Append or annotate only. -->
# ROADMAP — Toyoder Car Game

> **North star:** A modular, expandable browser car game — garage fantasy, arcade driving feel, drift scoring juice — where every domain is a folder you can grow without touching unrelated code.

---

## Doc Audit (2026-05-19)

| Doc | Status | Notes |
|-----|--------|-------|
| `SUMMARY.md` | ✅ Accurate | Reflects 8-file `js/` layout and prototype status |
| `ARCHITECTURE.md` | ✅ Accurate | Module graph matches runtime; missing target folder tree |
| `AGENTS.md` | ✅ Accurate | Run commands, boundaries, conventions current |
| `SBOM.md` | ✅ Accurate | CDN + npx serve documented |
| `STYLE_GUIDE.md` | ⚠️ Watch | `car.js` / `environment.js` near 400-line cap |
| `CHANGELOG.md` | ✅ Accurate | Unreleased block covers shipped prototype features |
| `SCRATCHPAD.md` | ⚠️ Stale tasks | Legacy `main.js` note may be outdated — verify before delete |
| **This file** | 🆕 New | Master expansion plan |

**Gap:** No phased plan for folder split, gameplay modes, or multi-vehicle support. This roadmap fills that.

---

## Modularity Principles

1. **One concern per file** — target ≤400 lines; split at ~300 when adding features.
2. **Folders = domains** — `vehicle/`, `world/`, `gameplay/` never import sideways without a facade.
3. **Thin orchestrators** — `main.js`, mode controllers, and UI shells wire modules; they don't hold logic.
4. **Data vs behavior** — specs/palettes/configs live in `js/data/`; logic stays in domain modules.
5. **Expansion slots** — every section below has an `_expansion/` or stub file reserved for future work.
6. **Public API only** — cross-domain calls go through named exports; no reaching into module internals.

---

## Target Folder Tree

Current flat `js/*.js` → phased migration to:

```
js/
├── main.js                      # Bootstrap only (~80 lines max)
│
├── core/                        # App lifecycle — no game content
│   ├── gameLoop.js              # rAF tick, dt clamp, phase dispatch
│   ├── state.js                 # Mode enum + transitions (menu/garage/drive/…)
│   ├── input.js                 # Keyboard, future gamepad
│   ├── events.js                # Lightweight pub/sub bus
│   └── _expansion/
│       └── saveLoad.js          # LocalStorage profiles, settings
│
├── render/                      # Everything Three.js scene-level
│   ├── engine.js                # Scene, renderer, resize, pixel ratio
│   ├── lighting.js              # Sun, ambient, shadow config
│   ├── atmosphere.js            # Fog, sky gradient, post-FX hooks
│   ├── timeOfDay.js             # DAY / SUNSET / NIGHT presets
│   └── camera/
│       ├── cameraManager.js     # Active cam dispatch
│       ├── chaseCam.js
│       ├── fpvCam.js
│       ├── arcadeCam.js
│       └── orbitCam.js
│
├── vehicle/                     # All cars — start RAV4, add more later
│   ├── registry.js              # `registerVehicle(id, factory)` 
│   ├── rav4/
│   │   ├── buildRav4.js         # Assembly entry
│   │   ├── body.js              # Shell mesh groups
│   │   ├── wheels.js            # Spin + steer visuals
│   │   ├── lights.js            # Head/taill/indicators/hazards
│   │   ├── doors.js             # Pivot groups + animation
│   │   ├── interior.js          # Cabin, dash, seats (FPV detail)
│   │   └── materials.js         # Shared mats + paint slot
│   ├── customization/
│   │   ├── paint.js
│   │   ├── suspension.js
│   │   ├── tint.js
│   │   └── accessories.js       # Rack, spare, future body kits
│   └── _expansion/
│       ├── wrx/                 # Second vehicle template
│       └── damage.js            # Panel dents, broken lights
│
├── physics/                     # Motion + forces — renderer-agnostic
│   ├── driveModel.js            # Accel, brake, drag, max speed
│   ├── steering.js              # Speed-sensitive turn rate
│   ├── drift.js                 # Handbrake, slide angle, multiplier decay
│   ├── transmission.js          # Gear tables, RPM, auto-shift
│   ├── forces.js                # lateralG, weight transfer hooks
│   └── _expansion/
│       ├── surfaceGrip.js       # Grass vs asphalt vs wet
│       └── aiDriver.js          # Ghost / traffic AI kinematics
│
├── world/                       # Environment generation + collision
│   ├── chunkManager.js          # Stream in/out by car Z
│   ├── biomes/
│   │   ├── highway.js           # Current infinite road (default)
│   │   └── _expansion/
│   │       ├── cityLoop.js
│   │       ├── mountainPass.js
│   │       └── parkingLot.js    # Tight drift arena
│   ├── props/
│   │   ├── trees.js
│   │   ├── streetlights.js
│   │   ├── barriers.js
│   │   └── cones.js             # Destructible + scoring
│   ├── collision/
│   │   ├── coneHits.js
│   │   ├── barrierHits.js
│   │   └── nearMiss.js
│   └── _expansion/
│       ├── traffic.js           # Moving NPC cars
│       └── destructibles.js     # Crates, signs, fences
│
├── vfx/                         # Visual feedback — pooled, capped
│   ├── pools.js                 # Shared particle pool utils
│   ├── smoke.js
│   ├── exhaust.js
│   ├── sparks.js
│   ├── skidmarks.js
│   └── _expansion/
│       ├── weather/
│       │   ├── rain.js
│       │   └── snow.js
│       └── nitroFlame.js
│
├── audio/                       # Web Audio — procedural first
│   ├── context.js               # AudioContext singleton + unlock
│   ├── engineSound.js
│   ├── tireScreech.js
│   ├── horn.js
│   ├── radio.js                 # Synthwave loop
│   ├── ambient.js               # Wind, road hum
│   └── _expansion/
│       └── sfxPack.js           # Sample-based upgrade path
│
├── gameplay/                    # Rules, scoring, mode logic
│   ├── modes/
│   │   ├── garageMode.js        # View + customize, no physics
│   │   ├── freeDrive.js         # Current drive loop rules
│   │   └── _expansion/
│   │       ├── timeTrial.js
│   │       ├── driftZone.js     # Scored arena with gates
│   │       └── challenge.js     # Daily seed runs
│   ├── scoring/
│   │   ├── driftScore.js
│   │   ├── combo.js
│   │   ├── nearMissBonus.js
│   │   └── _expansion/
│   │       └── leaderboards.js  # Local + optional online
│   └── _expansion/
│       ├── progression.js       # Unlock paints, rims, maps
│       └── achievements.js
│
├── ui/                          # DOM only — no Three.js
│   ├── bind.js                  # Central initUI wiring
│   ├── hud/
│   │   ├── speedometer.js
│   │   ├── tachometer.js
│   │   ├── gearDisplay.js
│   │   ├── driftCombo.js
│   │   └── damageFlash.js
│   ├── garage/
│   │   ├── tuningPanel.js
│   │   ├── paintPicker.js
│   │   └── accessoryToggles.js
│   ├── menu/
│   │   └── mainMenu.js
│   └── _expansion/
│       ├── pauseMenu.js
│       └── mapSelect.js
│
└── data/                        # Pure config — no side effects
    ├── paintPalettes.js
    ├── rav4Specs.js             # Mass, gears, visual offsets
    ├── biomeConfigs.js
    └── _expansion/
        ├── challengeSeeds.js
        └── audioPresets.js
```

---

## Phase Overview

```mermaid
gantt
    title Toyoder Roadmap Phases
    dateFormat YYYY-MM-DD
    section Foundation
    Phase 0 Prototype           :done, p0, 2026-05-01, 2026-05-19
    Phase 1 Folder Split          :p1, 2026-05-20, 2026-06-02
    section Core Game Feel
    Phase 2 Vehicle Depth         :p2, 2026-06-03, 2026-06-20
    Phase 3 World Variety         :p3, 2026-06-21, 2026-07-10
    section Game Modes
    Phase 4 Gameplay Modes        :p4, 2026-07-11, 2026-07-31
    Phase 5 Progression & Polish  :p5, 2026-08-01, 2026-08-31
    section Scale
    Phase 6 Multi-Vehicle         :p6, 2026-09-01, 2026-09-30
```

| Phase | Name | Goal | Exit criteria |
|-------|------|------|---------------|
| **0** | Prototype ✅ | Prove fun in browser | Garage + drive + drift + HUD |
| **1** | Folder Split | Enforce domain boundaries | Flat `js/` migrated; `main.js` <100 lines |
| **2** | Vehicle Depth | RAV4 feels alive | Interior FPV, exhaust, surface grip stub |
| **3** | World Variety | Places to drive | 2 biomes + parking drift arena |
| **4** | Gameplay Modes | Reasons to replay | Time trial + drift zone modes |
| **5** | Progression & Polish | Retention + juice | Unlocks, achievements, weather rain |
| **6** | Multi-Vehicle | Platform not one car | Vehicle registry + 2nd car template |

---

## Domain Sections (Granular Backlog)

Each domain: **Now** → **Next** → **Expansion slot** (empty bucket for later).

---

### 1. Core (`js/core/`)

| | |
|---|---|
| **Now** | Mode flags + input + loop live in `main.js` |
| **Next** | Extract `gameLoop.js`, `state.js`, `input.js`, `events.js` |
| **Expansion** | `saveLoad.js` — garage config, best drift score, key binds |

**Tasks**
- [ ] `state.js` — enum: `MENU`, `GARAGE`, `DRIVE`, `PAUSE`; single `transitionTo(mode)` API
- [ ] `events.js` — `on('driftStart')`, `emit('collision')` decouple HUD from physics
- [ ] `input.js` — action map `{ accelerate: ['w','ArrowUp'], … }` for rebind later
- [ ] `_expansion/saveLoad.js` — serialize paint index, suspension, tint, high scores

---

### 2. Render (`js/render/`)

| | |
|---|---|
| **Now** | `engine.js` owns scene, camera, lights, time-of-day, OrbitControls |
| **Next** | Split lighting, atmosphere, timeOfDay; extract 4 camera modules |
| **Expansion** | Post-processing (bloom, motion blur), dynamic skybox |

**Tasks**
- [ ] `lighting.js` — sun + ambient + shadow camera setup
- [ ] `timeOfDay.js` — move `TIME_MODES`, `setTimeOfDay`, `getTimeModeName`
- [ ] `camera/cameraManager.js` — `setMode('chase'|'fpv'|'arcade'|'orbit')`
- [ ] `_expansion/atmosphere.js` — fog density per time-of-day, rain darkening

---

### 3. Vehicle (`js/vehicle/`)

| | |
|---|---|
| **Now** | Monolithic `car.js` — mesh, materials, doors, customization API |
| **Next** | Split into `rav4/*` + `customization/*`; add `registry.js` stub |
| **Expansion** | Second vehicle folder, damage system, wheel swap rims |

**Tasks**
- [ ] `rav4/body.js` — shell, bumpers, glass, rack mesh
- [ ] `rav4/wheels.js` — FL/FR/RL/RR groups, spin + steer hooks
- [ ] `rav4/lights.js` — head/taill/emissive; hazard blink exported
- [ ] `rav4/doors.js` — pivots, open/close, animate
- [ ] `rav4/interior.js` — dash, steering wheel, seat (FPV polish)
- [ ] `customization/paint.js` — wrap `setPaint`, read from `data/paintPalettes.js`
- [ ] `registry.js` — `buildVehicle('rav4-v6')` factory pattern
- [ ] `_expansion/damage.js` — cone hit → panel flash, headlight crack

**RAV4 part checklist (granular mesh ownership)**

| Part | Owner file | Customizable |
|------|------------|--------------|
| Body shell | `body.js` | Paint |
| Hood / tailgate | `body.js` | — |
| Bumpers | `body.js` | Future body kit slot |
| Windows | `body.js` | Tint (`tint.js`) |
| Wheels ×4 | `wheels.js` | Future rim catalog |
| Headlights | `lights.js` | On/off (H key) |
| Taillights | `lights.js` | Always on emissive |
| Indicators | `lights.js` | Hazard (F key) |
| Doors L/R | `doors.js` | Open in garage |
| Roof rack | `accessories.js` | Toggle |
| Spare tire cover | `accessories.js` | Toggle |
| Interior / dash | `interior.js` | Future trim colors |

---

### 4. Physics (`js/physics/`)

| | |
|---|---|
| **Now** | Single `physics.js` — drive, drift, gears, scoring exports |
| **Next** | Split drive / steering / drift / transmission / forces |
| **Expansion** | Surface grip, weight transfer, AI ghost driver |

**Tasks**
- [ ] `driveModel.js` — `MAX_SPEED`, `ACCEL`, `BRAKE`, `DRAG`
- [ ] `steering.js` — speed-sensitive `TURN_BASE`, return visual steer angle
- [ ] `drift.js` — handbrake, slide angle, multiplier decay, `driftActive`
- [ ] `transmission.js` — gear table, RPM, auto-shift, export `currentGear`
- [ ] `forces.js` — `lateralG` calc; hook for future roll in FPV cam
- [ ] `_expansion/surfaceGrip.js` — grass multiplier when off-road

**Tuning data** → move constants to `data/rav4Specs.js`:

```js
// data/rav4Specs.js (target)
export const RAV4_V6 = {
  mass: 1.0,
  maxSpeed: 0.42,
  gears: [/* … */],
  driftMultiplierCap: 8
};
```

---

### 5. World (`js/world/`)

| | |
|---|---|
| **Now** | `environment.js` — highway chunks, trees, lights, cones, collisions |
| **Next** | `chunkManager` + `biomes/highway` + prop modules + collision split |
| **Expansion** | City loop, mountain pass, traffic, destructibles |

**Tasks**
- [ ] `chunkManager.js` — `updateEnvironment(carZ)`, chunk pool Map
- [ ] `biomes/highway.js` — current road segment builder
- [ ] `props/cones.js` — spawn, knock-over physics, cone array export
- [ ] `collision/nearMiss.js` — proximity bonus (already in main loop)
- [ ] `biomes/_expansion/parkingLot.js` — 200×200 asphalt, cone slalom layout
- [ ] `_expansion/traffic.js` — lane-following NPCs, no AI pathfinding v1

**Biome expansion slots**

| Biome ID | Feel | Priority |
|----------|------|----------|
| `highway` | Infinite cruise + drift | ✅ Live |
| `parkingLot` | Tight cones, low speed skill | P3 |
| `cityLoop` | Stoplights, intersections | P5 |
| `mountainPass` | Hairpins, cliff barriers | P6 |

---

### 6. VFX (`js/vfx/`)

| | |
|---|---|
| **Now** | `particles.js` — smoke, exhaust puff, sparks, skidmarks |
| **Next** | Split by effect; shared `pools.js` |
| **Expansion** | Weather particles, nitro flame, lens dirt |

**Tasks**
- [ ] `pools.js` — generic acquire/release for mesh particles
- [ ] `smoke.js` / `exhaust.js` / `sparks.js` / `skidmarks.js` — one file each
- [ ] `_expansion/weather/rain.js` — screen-space streaks + wet skid boost

---

### 7. Audio (`js/audio/`)

| | |
|---|---|
| **Now** | `audio.js` — engine, screech, horn, radio |
| **Next** | Split by sound type; `context.js` for AudioContext unlock |
| **Expansion** | Sample packs, positional audio, UI click sounds |

**Tasks**
- [ ] `context.js` — lazy init, resume on first user gesture
- [ ] `engineSound.js` — RPM + load mapping (already procedural)
- [ ] `ambient.js` — tire rumble scaled by speed
- [ ] `_expansion/sfxPack.js` — optional MP3/OGG layer over synth

---

### 8. Gameplay (`js/gameplay/`)

| | |
|---|---|
| **Now** | Drift score + near-miss wired in `main.js` + `physics.js` |
| **Next** | Extract mode controllers + scoring modules |
| **Expansion** | Time trial, drift zone, progression, achievements |

**Tasks**
- [ ] `modes/garageMode.js` — enter/exit hooks (move from `main.js`)
- [ ] `modes/freeDrive.js` — current drive rules as a mode class
- [ ] `scoring/driftScore.js` — move `addDriftPoints`, multiplier logic
- [ ] `scoring/nearMissBonus.js` — cone proximity reward
- [ ] `_expansion/modes/timeTrial.js` — checkpoints + ghost replay stub
- [ ] `_expansion/modes/driftZone.js` — gated sectors, score per zone
- [ ] `_expansion/progression.js` — unlock paint at score thresholds

**Mode expansion slots**

| Mode | Description | Unlock |
|------|-------------|--------|
| Free Drive | Current highway cruise | Default |
| Garage | Customize, orbit cam | Default |
| Drift Zone | Parking lot, cone gates | 5,000 drift pts |
| Time Trial | Sector times on highway | 10,000 drift pts |
| Challenge | Daily seed layout | Weekly rotation |

---

### 9. UI (`js/ui/`)

| | |
|---|---|
| **Now** | `ui.js` — all DOM bindings + HUD updates |
| **Next** | Split hud/, garage/, menu/; CSS stays in `index.html` for now |
| **Expansion** | Pause menu, map select, settings panel |

**Tasks**
- [ ] `hud/speedometer.js` — `#speedValue` update
- [ ] `hud/tachometer.js` — `#rpmBar` + redline pulse
- [ ] `hud/driftCombo.js` — `#comboVal` pop animations
- [ ] `garage/tuningPanel.js` — sliders, checkboxes, door buttons
- [ ] `menu/mainMenu.js` — scene/drive buttons
- [ ] `_expansion/pauseMenu.js` — ESC overlay instead of instant menu

**Future:** extract CSS to `css/tokens.css` + `css/hud.css` when `index.html` styling exceeds ~400 lines.

---

### 10. Data (`js/data/`)

| | |
|---|---|
| **Now** | `COLOR_PALETTE` inside `ui.js` |
| **Next** | Centralize all tunable numbers and catalogs |
| **Expansion** | Challenge seeds, locale strings, audio presets |

**Tasks**
- [ ] `paintPalettes.js` — move from `ui.js`
- [ ] `rav4Specs.js` — physics + visual defaults
- [ ] `biomeConfigs.js` — chunk size, road width, tree density per biome

---

## Phase 1 Migration Order (Safe Split Sequence)

Migrate in dependency order — each step keeps the game runnable:

```
Step 1  js/data/paintPalettes.js          ← zero deps
Step 2  js/core/input.js                  ← zero deps
Step 3  js/core/state.js                  ← zero deps
Step 4  js/render/timeOfDay.js            ← from engine.js
Step 5  js/render/lighting.js             ← from engine.js
Step 6  js/render/camera/*.js             ← from main.js
Step 7  js/physics/*.js                   ← split physics.js
Step 8  js/vfx/*.js                       ← split particles.js
Step 9  js/audio/*.js                     ← split audio.js
Step 10 js/vehicle/rav4/*.js              ← split car.js
Step 11 js/world/*.js                     ← split environment.js
Step 12 js/gameplay/*.js                  ← extract from main.js
Step 13 js/ui/**/*.js                     ← split ui.js
Step 14 js/core/gameLoop.js               ← thin main.js last
```

After each step: load game, smoke-test garage + 30s drive.

---

## "Dope Ass" Feature Tier List

Prioritized by impact vs effort. All must respect module boundaries.

### Tier S — High impact, fits current architecture

| Feature | Domain | Module home |
|---------|--------|-------------|
| Parking lot drift arena | world | `biomes/parkingLot.js` |
| FPV interior detail | vehicle | `rav4/interior.js` |
| Exhaust pops on rev | vfx + audio | `exhaust.js`, `engineSound.js` |
| Wet road = longer skids | physics + vfx | `surfaceGrip.js`, `skidmarks.js` |
| Pause menu overlay | ui + core | `pauseMenu.js`, `state.js` |

### Tier A — Medium effort, strong replay value

| Feature | Domain | Module home |
|---------|--------|-------------|
| Time trial checkpoints | gameplay | `modes/timeTrial.js` |
| Drift zone gates | gameplay + world | `modes/driftZone.js` |
| Local high score board | gameplay + core | `leaderboards.js`, `saveLoad.js` |
| Rain weather pass | vfx + render | `weather/rain.js`, `atmosphere.js` |
| Rim / wheel style picker | vehicle + data | `wheels.js`, `paintPalettes.js` |

### Tier B — Larger scope, platform-building

| Feature | Domain | Module home |
|---------|--------|-------------|
| Second vehicle (WRX template) | vehicle | `registry.js`, `vehicle/wrx/` |
| Traffic cars | world | `traffic.js` |
| Ghost replay | gameplay + core | `timeTrial.js`, `saveLoad.js` |
| Achievement popups | gameplay + ui | `achievements.js` |
| Sample-based engine audio | audio | `sfxPack.js` |

---

## Dependency Rules (Hard)

```
core/       → imports nothing from gameplay, vehicle, world
data/       → imports nothing (pure JSON-like exports)
render/     → imports core/, data/
vehicle/    → imports render/engine (scene only), data/
physics/    → imports data/ only
world/      → imports render/, vfx/, data/
vfx/        → imports render/engine
audio/      → imports core/events (optional), data/
gameplay/   → imports physics/, world/, vehicle/, core/events
ui/         → imports gameplay/, vehicle/, render/, audio/ (API calls only)
main.js     → imports core/, wires init
```

**Forbidden:** `physics/` importing `vehicle/` meshes. Collision uses position + radius, not mesh refs.

---

## Success Metrics

| Milestone | Metric |
|-----------|--------|
| Phase 1 done | No file >400 lines; 20+ modules |
| Phase 2 done | FPV shows dash; exhaust visible in garage rev |
| Phase 3 done | Biome switcher in menu; 2 playable maps |
| Phase 4 done | 3 modes selectable from menu |
| Phase 5 done | 5 unlockable paints; rain toggle in garage |
| Phase 6 done | 2 vehicles in registry; swap without reload |

---

## Related Docs

- [ARCHITECTURE.md](ARCHITECTURE.md) — current runtime graph (update after Phase 1)
- [SUMMARY.md](SUMMARY.md) — project status snapshot
- [AGENTS.md](../AGENTS.md) — agent conventions (update folder tree after Phase 1)
- [STYLE_GUIDE.md](STYLE_GUIDE.md) — line/file limits enforced during splits


<!-- [AMENDED 2026-11-29]: Progress note -->
> [AMENDED 2026-11-29]: Phase 1 progress — `js/core/state.js` (MODES enum + `game` flags), `js/core/gameLoop.js`, `js/gameplay/modes.js` (transitions), `js/gameplay/driveStep.js`, and `js/render/camera/cameraManager.js` extracted; `main.js` is now 61 lines (bootstrap only). Remaining: per-camera files, `events.js`, `transitionTo(mode)` single API (currently one exported function per mode).
