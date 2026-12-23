<!-- PRESERVATION RULE: Never delete or replace content. Append or annotate only. -->
# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- [AMENDED 2026-12-23]: **AI Highway Traffic Polish** (`js/world/traffic.js`, `js/gameplay/driveStep.js`): added pickup truck body type (now sedan / SUV / pickup), bumpers, contact shadows, spinning wheels, night headlight ground beam pools, and non-overlapping lane spawn spacing (`MIN_LANE_GAP_M = 28`).
- [AMENDED 2026-12-23]: **Dynamic Rain Weather & Wet-Road Physics** (`js/vfx/rain.js`, `js/physics.js`, `js/particles.js`, `js/world/materials.js`, `js/engine.js`, `js/audio.js`, `js/settings.js`): toggleable **Dry / Rain** weather in Garage Tuning and Settings (persisted to `localStorage`), featuring pooled speed-streaked 3D rain, glossy wet asphalt reflections, rear-tire water spray plumes, overcast mist/lighting shift, procedural rain ambience, and wet-road physics (reduced braking bite and wider, longer momentum drifts).
- [AMENDED 2026-12-16]: **Upgraded 3.5L V6 engine & rev synth** (`js/audio.js`): 3-harmonic V6 stack + soft-clip exhaust rasp + RPM-tracking intake air roar; Garage rev works via click, hold, or `W`/`↑` key with live tach needle and lift-off exhaust pop.
- [AMENDED 2026-12-16]: **Garage persistence & Personal Bests** (`js/core/saveLoad.js`): paint, rims, suspension, tint, accessories, underglow, and time-of-day now save automatically across reloads; Main Menu displays Best Time Trial, Best Free Roam, and Top Speed records; Time Trial Game Over shows `NEW PERSONAL BEST` badge plus run distance and top speed.
- [AMENDED 2026-12-16]: **Dual V6 exhaust flames, backfire pops & Garage Rev**: twin tailpipes now shoot world-aligned exhaust puffs and additive blue/orange flames under V6 Sport Boost, crackle with procedural backfire pops on boost lift-off, and Garage includes a **Hold to Rev V6 Engine** button with subtle torque rock and lift-off pop.
- [AMENDED 2026-12-16]: **Drive HUD juice**: live distance odometer (`km`), 5-second near-miss streak multiplier (up to `x5` with dynamic popup points), and low-time red pulse under 10s in Time Trial.
- [AMENDED 2026-11-29]: **Underglow overhaul**: soft rounded-body ground glow (replaces flat ellipse) with light spill past the sills, visible LED tubes under sills and bumpers, 8 colours (adds Ice Blue, Ultra Violet, Race Red, Pure White), and animation modes Static / Breathe / Chase / Rainbow. Garage row now shows a live colour swatch plus a mode button. Underglow fades with fog instead of brightening haze.
- [AMENDED 2026-11-29]: **Cabin rebuilt** (`js/vehicle/rav4/cabin/`): lofted two-tier XA30 instrument panel (charcoal upper, Ash lower, silver tier strip, stacked gloveboxes, outboard + centre vents, defroster grille, tweeters); hooded three-ring Optitron cluster with canvas-drawn dials and **live speedo / tach needles**; centre stack with JBL nav screen, hazard switch, rotary climate panel; leather 3-spoke wheel (switch pads, airbag pad + emblem) on a raked column with stalks; console with shifter gate, cupholders, hand brake and armrest box; bolstered Ash-leather front buckets with perforated two-tone inserts and power-seat shields; 60/40 rear bench with three headrests; carpeted floor with toe board, tunnel and mats; headliner with moonroof shade, visors, mirror, overhead console; A/B/D-pillar and cargo trims cut from the body surfaces; hanging front belts; pedals; door cards with pad, armrest, switches, handle, speaker and pocket (swing with each door).
- [AMENDED 2026-11-28]: Garage **Cabin Interactions** grid: Front Left / Front Right / Rear Left / Rear Right / Back Door toggles with pressed-state highlighting, plus Close All. Rear doors stop at ~67° to clear the arch.
- [AMENDED 2026-11-28]: Body-side door jambs, recessed lower B-pillars, door sills with chrome scuff plates, US-spec amber/red side markers, crowned hood with twin character creases.

### Changed
- [AMENDED 2026-11-29]: A-pillar feet and windshield base now seat on the hood (no shut-line gap; the hood crown is zero at its outer corners, so the old 4–6 mm lift showed as a gap).
- [AMENDED 2026-11-29]: Instrument binnacle closed: back wall follows the hood's full arch, and the driver-zone dash top stays level up to it instead of dropping into an open pocket that looked see-through from outside.
- [AMENDED 2026-11-29]: Windshield gets its own clear, non-metallic `windshieldMat` (was the tinted, 0.85-metalness side glass, which washed the dark dash out to a pale sheet). Side-glass tint slider unaffected.
- [AMENDED 2026-11-29]: Cowl panel narrowed to the windshield base and dropped below the hood edge; its ends no longer show as grey triangles at the A-pillar feet.
- [AMENDED 2026-11-29]: Front grab handle clamped onto the straight roof side (was inside the windshield corner and poked through the A-pillar).
- [AMENDED 2026-11-29]: Spare-tire-cover Toyota emblem rotated a quarter-turn; it was standing on its side.
- [AMENDED 2026-11-29]: Agent workflow: `tests.html` is now the mandatory contract suite for every change (see `AGENTS.md` → Testing).
- [AMENDED 2026-11-29]: FPV camera now uses the cabin's `DRIVER_EYE` (exported via `car.js`), seated left-hand-drive behind the new wheel; eye-to-wheel ~0.6 m with the cluster read through the wheel's upper opening.
- [AMENDED 2026-11-29]: Interior grab handles: were thick dark U-tubes floating ~7 cm below the headliner; now slim grey stowed grips with pivot bases, anchored to the headliner edge (same inset section as the liner) and tilted to the roof-side curve.
- [AMENDED 2026-11-29]: Side mirrors rebuilt (`vehicle/rav4/sideMirror.js`): rounded-trapezoid color-keyed shell domed forward, recessed rounded mirror glass with black bezel (new `mirrorGlassMat`), black window sail + stalk, thin amber signal strip wrapped on the lower-outboard shell. Replaces the half-sphere / flat-disc mirror.
- [AMENDED 2026-11-28]: Sculpted flanks via `flankRelief` in `spec.js`: blistered wheel-arch fenders, shoulder character line through the handles, lower-door scallop; base width re-tuned so overall width stays 1.826 m.
- [AMENDED 2026-11-28]: Roof edge / window top line now descends ~3 cm toward the D-pillar; roof band, rails, moonroof, spoiler and tailgate glass follow it.
- [AMENDED 2026-11-28]: Clear-coat paint (`MeshPhysicalMaterial`), chrome reflector headlights with black lower bezel, projector domes, gasketed recess and curved amber signal strip; larger swept headlight opening.
- [AMENDED 2026-11-28]: Wheels: 225/65R17 tire with rounded shoulders and four tread grooves; dished, tapered, bevelled cast spokes; Toyota center caps.

### Fixed
- [AMENDED 2026-11-29]: **Licence plate** was a flat box on the bulged tailgate (edges floated off the panel), half hidden behind the spare and over-sized recess. Now cut from the tailgate skin itself (`licensePlate.js`, 12"x6", flush within 0.03 mm) with a swept black bezel and a printed face; spare raised to 0.985 m so the plate clears the tire disc.
- [AMENDED 2026-11-29]: **See-through shut lines.** The 8 mm tailgate gaps (D-pillars, roof band, bumper) and the 4 mm slit under the roof band looked straight through the cabin/car as light slivers. Dark body flanges now sit behind them (`tailgateSeamBacking`, `roofBandFlange`).
- [AMENDED 2026-11-29]: **Roof spoiler looked hollow** end-on: open sweep ends now capped (`sweepEndCaps` in `geoHelpers.js`); spoiler is watertight.
- [AMENDED 2026-11-29]: **Hollow-looking rear floor.** The exterior wheel-well liner (dark half-cylinder, z 0.56-0.90) poked through the cargo floor beside the rear seat; the old box tubs only spanned z 0.58-0.78. Replaced with carpeted arch-shaped wheel tubs extruded from the real arch radius out to the body side; new `cabin_floor_closed_test` (925 down-rays must hit cabin trim; 118 leak without the tubs).
- [AMENDED 2026-11-29]: **Left/right were mirrored.** The body frame is right-handed (+Z = vehicle right), but parts were named as if +Z were left: the car was right-hand drive and the "Front Left" button opened the right door. Driver, FPV eye and side tags (`sideTag` in `spec.js`) now follow the true sides; door pivots/swing signs and the rear-door test were corrected.
- [AMENDED 2026-11-28]: Shut-line gaps were trimmed as an arc-length fraction at one reference height, so the bumper/fender gap widened to 14 mm+ low on the body. Gaps are now cut in absolute metres on every row (constant 8 mm).
- [AMENDED 2026-11-28]: `tests.html` physics tests used the retired `{ 'w': true }` input shape; updated to `{ throttle, brake, steer, handbrake }`. Suite: 44/44 pass.

### Changed
- [AMENDED 2026-11-28]: **RAV4 body rebuilt as separate, connected parts.** Every panel is now cut from one parametric XA30 surface (`js/vehicle/rav4/spec.js` + `skin.js`): front bumper, fenders, hood, cowl, rockers, front/rear doors, quarters, rear bumper, tailgate, A/B/D pillars, windshield, door/quarter/rear glass with black sashes, roof band, roof, moonroof and spoiler. Panels meet at real 8 mm shut lines over a dark inner shell (no overlaps, no floating pillars).
- [AMENDED 2026-11-28]: Doors and tailgate are modelled in body space and re-parented to hinge pivots, so they sit flush when closed and swing about real hinge lines; each door carries skin, cladding, shut faces, door card, chrome belt molding, glass, handle (front doors also carry the color-keyed mirror). Rear doors are now separate hinged parts.
- [AMENDED 2026-11-28]: Back door re-hinged on the passenger (right) side per US-spec XA30; hard-shell spare depth trimmed so overall length ≈ 4.65 m (spec 4.62 m).
- [AMENDED 2026-11-28]: Headlights, taillights (red / clear reverse / red bands), grille, lower intake and fog lamps conform to the bumper surface. Wheels moved to spec track (1.56 m); default rim is now the Limited 17-in. 6-spoke. Cargo deck + wheel tubs added to interior.
- [AMENDED 2026-11-28]: `tests.html` — new *XA30 Dimensional Envelope* and *Panel Shut Lines* contract tests; tailgate swing test now asserts the free edge swings rearward instead of a positive yaw sign.

### Removed
- [AMENDED 2026-11-28]: Box-based body helpers in `geoHelpers.js` (`sculptBodyShell`, `buildCurvedTrapezoid`, `buildCurvedFrontShape`, `frontNoseSweepX`, `meshExtrudedProfile`, `meshFenderArch`) — superseded by `skin.js`.

### Added
- [AMENDED 2026-11-28]: World overhaul under `js/world/` — procedural textured asphalt & grass, gravel shoulders, detailed guardrails with amber reflectors, alpine pine & broadleaf trees, boulders, overhead highway gantries, snow-capped mountain ridges, night streetlamp light pools, moving AI highway traffic with collision & near-miss scoring, living sky (Sun/Moon + drifting clouds), garage showroom turntable floor, and car-tracking directional shadows.
- [AMENDED 2026-11-28]: Unified input manager (`js/core/input.js`) with normalized WASD/Arrow keys, standard Gamepad API support, repeat-strobe protection, and window-blur key clearing.
- [AMENDED 2026-11-28]: V6 Sport Boost (`Shift`) with recharging HUD boost bar, Hood camera mode (`C`), quick car reset (`R`), guardrail soft-bounce physics, and collision/near-miss audio SFX.
- [AMENDED 2026-05-19]: Interactive **3D Visual Debugger Canvas Widget** in `tests.html` which reparents the live Three.js renderer inside a card panel, featuring sandbox manual buttons for real-time validation.
- [AMENDED 2026-05-19]: 12 automated unit and integration tests verifying paint colors, suspension ranges, window tint opacity, spare tire/rack accessories visibility, backdoor hinge tailgate pivots, underglow color cycles, automatic gearbox ratios, and drift handbrakes.
- [AMENDED 2026-05-19]: Dedicated **Traffic Time Trial** game mode with dynamic countdown timers, cone collision penalties (-5s), near-miss bonuses (+5s), and game over overlay summaries.
- [AMENDED 2026-05-19]: Main menu slowly rotates the RAV4 3D model for a premium rotating automotive showcase.
- Proposed implementation plan for 10 new gameplay features.
- ES6 module architecture under `js/` (engine, car, physics, environment, particles, audio, ui, main).
- Glassmorphic HUD: speed, gear, RPM tachometer, drift combo popups, score badge.
- Garage tuning panel: paint palette, suspension slider, window tint, spare tire / roof rack toggles, door controls.
- Drive Mode: arcade physics, handbrake drift, 4-speed auto gearbox, lateral G-force.
- Four camera modes: Chase, FPV Cabin, Arcade top-down, Orbit (C key).
- Procedural infinite highway with chunk streaming, trees, streetlights, and traffic cones.
- Web Audio synthesizers: engine hum, tire screech, dual-tone horn, synthwave radio.
- Particle effects: tire smoke, impact sparks, skidmark trails.
- Day/night/sunset time-of-day cycle.
- `start.bat` launcher for local static server.
- `AGENTS.md` and `DOCS/ARCHITECTURE.md`.

### Changed
- [AMENDED 2026-11-28]: Overhauled 2012 Toyota RAV4 V6 Limited (XA30) 3D model to true-to-scale proportions (`4.44m × 1.84m × 1.69m`, `2.66m` wheelbase) with sculpted wheel-well cutouts, tapered greenhouse and flush trapezoidal windows, 225/65R17 Lathe tires and 4 rim styles, swept headlights, vertical red/clear taillights, 3-bar chrome Toyota grille, flush silver roof rails, color-matched hard-shell spare tire cover, scaled cabin interior, and studio reflection environment map.
- `index.html` now loads `js/main.js` as ES module entry; UI redesigned with glassmorphism design tokens.
- Root `main.js` superseded by modular `js/` — retained as legacy reference only.
- Refactored `car.js` into `js/vehicle/rav4/` domain modules with `car.js` facade.

### Fixed
- [AMENDED 2026-11-28]: Fixed car facing sideways on highway (aligned `+X` mesh forward to `+Z` highway heading), broken Arrow key lookups, missing `trimMat` crash in `environment.js`, missing `headlightMat` import in `main.js`, near-miss per-frame spam, and wheel spin axis.
- Wheel visual spin now rotates tire spin group instead of static brake rotor.
- Drive mode entry closes all doors via `closeAllDoors()` instead of broken toggle check.


## [Unreleased] — [AMENDED 2026-11-29]: World Scenery, View Distance & Settings

### Added
- Rolling valley terrain with ditches, hills and ridged walls; layered distant mountain ranges with snow and atmospheric haze.
- Dense instanced forests out to ~170 m, grass tufts, bushes, wildflower patches, boulders, red/white snow poles, kilometre marker posts.
- Gradient sky dome with sun/moon glow, soft sprite clouds with parallax, twinkling stars; time-of-day changes now fade smoothly.
- **Settings** panel (Main Menu + Pause Menu): View Distance (Near/Far/Ultra), Fog, Scenery density, Time of Day, Render Scale, Shadows, FPS meter. Persisted in localStorage.
- **Pause Menu** in Drive / Time Trial (Esc or P): Resume, Restart Run, Settings, Exit.

### Changed
- Much less fog and longer view (default 840 m streamed, up to 1200 m on Ultra; camera far 900–1900).
- Esc in Drive Mode now pauses instead of exiting straight to the menu.
- Car reflections tinted per time of day.

### Fixed
- World chunks leaked ~140 GPU geometries each on removal; now 0 (shared kits + pooled forests).
- Clouds were parented to the car's Z and never moved past it.


### Changed
- [AMENDED 2026-11-29]: `js/main.js` split into `core/state.js`, `core/gameLoop.js`, `gameplay/modes.js`, `gameplay/driveStep.js`, `render/camera/cameraManager.js` (no gameplay change intended).
- [AMENDED 2026-11-29]: Main Menu now consistently hides the garage info box and "drag to rotate" hint (previously they lingered after leaving the garage, and the orbit hint showed on boot where orbit is disabled).
