<!-- PRESERVATION RULE: Never delete or replace content. Append or annotate only. -->
# SCRATCHPAD

## Latest Action Checkpoint (2026-12-23 — AI Highway Traffic Polish)
- [x] Upgraded `js/world/traffic.js`: added 3rd vehicle silhouette (`pickup` alongside `suv` and `sedan`), front/rear dark bumpers, ground contact shadows, spinning wheels (`w.rotation.x`), additive night headlight beam pools controlled by `isNight`, and guaranteed non-overlapping lane spacing (`MIN_LANE_GAP_M = 28`, cross-lane stagger `14 m`).
- [x] Re-exported `getTrafficSnapshot` and `MIN_LANE_GAP_M` from `js/environment.js`, and wired `getCurrentTimeKey() === 'NIGHT'` into `updateTraffic(...)` in `js/gameplay/driveStep.js`.
- [x] Fixed >100-char line style debt in `js/world/traffic.js`.
- [x] Added `traffic_spacing_and_variety_test` contract test in `tests.html`.
- **Executed** (`http://localhost:5000/tests` + `http://localhost:5000/`): `tests.html` 27/27 → 31/31 (100%, 0 failures, 0 console errors; includes 3 concurrent rain/wet-road tests); Drive Mode verified 182 km/h / Gear 5 / `DIST: 0.06 km` / `SCORE: 150` with AI traffic rendered cleanly ahead.

## Latest Action Checkpoint (2026-12-23 — Dynamic Rain Weather & Wet-Road Physics)
- [x] Added pooled rain VFX (`js/vfx/rain.js`): 900 `LineSegments` rain streaks tracking the active anchor with speed-tilted streaking and zero per-frame allocations.
- [x] Added wet-road physics (`setWetRoad`/`isWetRoad` in `js/physics.js`): 28% reduced brake bite, longer drift hold window (`0.44s`), wider slip angle, and gentler hydroplane drag.
- [x] Added wet asphalt sheen (`setRoadWetness` in `js/world/materials.js` re-exported from `js/environment.js`), rear tire water spray (`spawnWaterSpray` in `js/particles.js`), rain atmosphere mist/dimming (`setWeatherRain` in `js/engine.js`), and procedural rain ambience audio (`setRainAmbience` in `js/audio.js`).
- [x] Added persistent `weather` setting (`dry` | `rain`) in `js/settings.js`, segmented Weather control in `#settingsPanel`, and quick `#weatherBtn` toggle in Garage Tuning (`index.html`, `js/ui.js`, `js/ui/settingsPanel.js`).
- [x] Added 3 contract tests in `tests.html`: `rain_weather_vfx_contract_test`, `wet_road_physics_contract_test`, `water_spray_lifecycle_test`.
- **Executed** (`http://localhost:64532/tests` + `http://localhost:64532/`): `tests.html` 30/30 passed (0 failures, 0 console errors); verified Garage rain toggle and Drive Mode (162 km/h with rain streaks, wet asphalt reflections, and rear tire spray) via screenshot inspection.
- Out-of-Scope Observation: `js/audio.js` is now ~508 lines (over the 400-line target) — splitting into `js/audio/` modules per `ROADMAP.md` Phase 1 is a good next refactor.

## Latest Action Checkpoint (2026-12-16 — V6 Engine & Rev Audio Overhaul)
- [x] Rebuilt V6 synth in `js/audio.js`: 3-oscillator harmonic stack (1× fundamental 56→266 Hz, 1.5× fifth detuned +6c, 2× octave for laptop speaker clarity), soft-clip `WaveShaperNode`, RPM-tracking bandpass intake noise roar, louder balanced gain (`0.18`→`0.40`), fixed `linearRampToValueAtTime` vs `setTargetAtTime` race, added `unlockAudio()` on first gesture.
- [x] Added 0.42s minimum rev blip in `js/ui.js` & `js/core/gameLoop.js` so single click on `#revEngineBtn` or pressing `W`/`ArrowUp` in Garage delivers a full V6 rev + cabin tach jump + lift-off exhaust pop.
- **Executed** (`http://localhost:5000/tests` + `http://localhost:5000/`): `tests.html` 26/26 → 27/27 (`audio_v6_synth_contract_test`), 0 console errors.

## Latest Action Checkpoint (2026-12-16 — Persistence, Dual V6 Exhaust VFX/Audio, HUD Juice)
- [x] Added `js/core/saveLoad.js` (`toyoder.profile.v1`): persists garage customization (paint, wheels, suspension, tint, accessories, underglow color/mode, time of day) and personal best records (`bestTimeTrialScore`, `bestFreeRoamScore`, `bestDistanceM`, `bestTopSpeedKmh`).
- [x] Wired Main Menu Personal Bests strip (`#menuRecords`) and Time Trial Game Over summary (`#newBestBadge`, `#finalDistVal`, `#finalSpeedVal`) in `index.html`, `js/ui.js`, and `js/gameplay/modes.js`.
- [x] Added dual-tailpipe V6 exhaust flames (`spawnExhaustFlame` in `js/particles.js`), V6 backfire pop audio (`playExhaustPop` in `js/audio.js`), world-aligned rear exhaust direction, and **Hold to Rev V6 Engine** button (`#revEngineBtn`) in Garage with torque rock + lift-off pop (`js/core/gameLoop.js`).
- [x] Upgraded Drive HUD: live distance odometer (`#distanceVal`), 5s near-miss streak multiplier (up to 5x) with dynamic popup text, and `< 10s` red urgency pulse (`.timer-urgent`) on Time Trial clock (`js/gameplay/driveStep.js`).
- [x] Added 3 contract tests in `tests.html`: `profile_persistence_contract_test`, `high_score_records_contract_test`, `exhaust_flame_lifecycle_test`.
- **Executed** (`http://localhost:5000/tests` + `http://localhost:5000/`): `tests.html` 23/23 → 26/26 (0 failures, 0 console errors); verified paint persistence across reload, `#revEngineBtn`, V6 boost drive (224 km/h, 0.02 km odometer), and `#menuRecords` display.

## Latest Action Checkpoint (2026-11-28 — World Overhaul)
- Split monolithic `js/environment.js` into `js/world/` domain modules (`materials.js`, `props.js`, `traffic.js`, `skyAndGarage.js`, `chunkManager.js`) behind a clean `js/environment.js` facade (matching `DOCS/ROADMAP.md`).
- Added procedural CanvasTexture asphalt (grain + worn tire tracks + shoulder markings) and varied grass, gravel shoulders, detailed guardrails with posts & amber reflectors, alpine pines + broadleaf trees + boulders, overhead highway gantries with glowing signs, distant snow-capped mountain ridges, and night streetlamp ground light pools.
- Added moving AI highway traffic (`js/world/traffic.js`) with headlights/taillights, collision bounce/sparks, and high-speed near-miss bonus (+250 pts / +5s).
- Added living sky (time-of-day Sun/Moon disc + drifting low-poly clouds) and circular showroom turntable floor for Main Menu & View Garage (`js/world/skyAndGarage.js`).
- Added `updateLightingAnchor(carZ)` in `js/engine.js` so directional shadows and starfield track the car down the infinite highway.

## Latest Action Checkpoint (2026-11-28 — Gameplay Feel & Controls Overhaul)
- Extracted unified input manager `js/core/input.js` (WASD + Arrow keys normalized, Gamepad API support, repeat-strobe guard, window-blur key clear, preventDefault for Space/Arrows).
- Rebuilt `js/physics.js`: smooth analog-feel steering with fast counter-steer, V6 torque curve, brake-to-reverse gating, momentum-based drift with exit mini-boost, 5-speed auto gearbox, V6 Sport Boost (`Shift`), framerate-independent `dt` movement.
- Fixed critical bugs: car nose alignment (`-Math.PI/2` offset so RAV4 drives nose-first down `+Z` highway), missing `trimMat` crash in `environment.js`, missing `headlightMat` import in `main.js`, broken Arrow keys, wheel roll axis in `wheels.js`, and near-miss per-frame spam.
- Added guardrail soft-bounce with sparks and shoulder rumble in `environment.js`.
- Upgraded `js/main.js` camera rig: dynamic speed/boost FOV, spring-damped Chase cam with drift swing & accel pullback, new Hood cam, camera shake, `R` quick-reset, and in-cabin steering wheel rotation.
- Upgraded `js/audio.js` with dual-oscillator V6 growl, upshift pitch kick, modulated drift screech, collision thud, and near-miss chime; added V6 Boost bar to `index.html` & `js/ui.js`.

## Active Tasks
- [x] Initial workspace audit and review code (index.html, main.js)
- [x] Reviewing game and proposing 10 "dope ass" features
- [x] Awaiting user feedback/approval on the implementation plan
- [x] Deconstructing main.js into modern ES6 modules in `js/`
- [x] Implementing the 10 features & HUD UI overlay
- [x] Remove legacy root `main.js` after team review
- [x] Add automated tests (upgraded with full 3D interactive debugger)
- [x] Documenting overhaul in walkthrough and updating changelog

## Blockers
None

## Last 5 Actions
1. Audited all DOCS/ files against current codebase (2026-05-19).
2. Created `DOCS/ROADMAP.md` — 6 phases, 10 domain sections, target folder tree.
3. Linked ROADMAP from SUMMARY, ARCHITECTURE, and AGENTS.md.
4. Defined Phase 1 migration order (14 safe split steps).
5. Tier-ranked dope-ass feature backlog (S/A/B) mapped to module homes.

## Last 5 Actions (Cont.)
1. Split monolithic `car.js` into `js/vehicle/rav4/` (7 modules) + `customization/` (4 modules).
2. Enhanced FPV interior: instrument cluster glow, center stack screen, leather seats, headliner.
3. Added body detail: side cladding, V6 badge, roof rack crossbars.
4. Fixed wheel spin bug (was rotating brake rotor, not tire spin group).
5. Wired garage UI: rim styles, underglow, back door; fixed drive-mode door close.

## Latest Action Checkpoint (2026-05-19)
1. Complete integration of `js/ui.js` event bindings: wired backdoor, rim styling, and underglow cycling.
2. Formulate arcade **Traffic Time Trial** mode in `js/main.js` with dynamic countdowns, penalties (-5s), near-miss boosts (+5s), and game-over scores.

## Latest Action Checkpoint (2026-05-19 — Visual Pass)
1. Smooth rounded body via `geoHelpers.js` beveled extrusions + sphere blends.
2. Limited roof rack: aluminum rails, chrome crossbars, end caps, rubber pads.
3. Round headlights/taillights, fog lights, dual V6 exhaust, chrome belt molding.
4. Premium interior curves + moonroof glass; glossier Limited paint materials.
3. Fully upgrade `tests.html` using Three.js and OrbitControls CDNs.
4. Embed interactive **3D Visual Debugger Canvas Widget** reparenting the live renderer inside diagnostic suite cards.
5. Code 12 comprehensive automated integration test assertions verifying PBR paint, suspension range limits, window tint opacity, accessories visibility, backdoor hinge rotation pivots, underglow indexes, and wheels configuration.

## Next Up (from ROADMAP Phase 1)
- [ ] Extract `js/core/input.js` and `js/core/state.js` from `main.js`
- [ ] Split `js/physics.js` into drive / steering / drift / transmission
- [ ] Split `js/environment.js` into world/ chunk modules

## Out-of-Scope Observations
- Root `main.js` (~594 lines) is unused legacy — `index.html` loads `js/main.js`.
- [AMENDED 2026-05-19]: `js/car.js` is now a ~40-line facade; largest vehicle file is `body.js` (~180 lines). `js/environment.js` (~353 lines) still approaches 400-line cap.

## [AMENDED 2026-05-20]: Alignments, Dimensions, and Tires Overhaul
- Active: Overhauling wheel, tire, and panel dimensions to match 2012 Toyota RAV4 engineering standards.
- Progress:
  - [x] Adjust wheels and tire geometries in `wheels.js`
  - [/] Adjust body panels, greenhouse, spare tire, and B-pillars in `body.js`
  - [ ] Adjust roof rack and fender flares in `limitedTrim.js`
  - [ ] Run diagnostic unit tests in `tests.html`

## [AMENDED 2026-11-28]: 2012 Toyota RAV4 V6 Limited (XA30) Model Overhaul
- Completed full visual & dimensional rebuild of the 2012 RAV4 model (`L=4.44m`, `W=1.84m`, `H=1.69m`, wheelbase `2.66m`):
  - [x] Fixed `addMesh` rotation clobbering bug in `js/vehicle/rav4/geoHelpers.js` and added `meshExtrudedProfile` + `meshFenderArch`.
  - [x] Added procedural studio `PMREMGenerator` environment map and ACES Filmic tone mapping in `js/engine.js` so metallic paints/chrome render with realistic reflections.
  - [x] Rebuilt `body.js` with real wheel-well cutouts, sloping XA30 hood, tapered greenhouse with flush trapezoidal front door glass & rear quarter windows, 3-bar chrome Toyota grille, rear spoiler + 3rd brake light, color-matched hard-shell spare tire cover, and dual V6 exhaust tips.
  - [x] Rebuilt `wheels.js` with Lathe 225/65R17 tires aligned on Z-axis, static brake rotors/calipers, and 4 detailed rim styles.
  - [x] Rebuilt `lights.js` (swept projector headlights, vertical red/clear wraparound taillights), `limitedTrim.js` (flush silver roof rails & crossbars, fender flares, mirrors with LED signals, chrome handles/beltline, recessed fogs), and `interior.js` (scaled to 1.69m cabin).
  - [x] Synced Garage/Menu/FPV/Hood camera offsets and tailpipe world coordinates in `js/main.js`.
  - [x] Verified Front 3/4, Side, and Rear 3/4 views in browser (0 console errors) and all 7 vehicle/customization tests in `tests.html`.
- Out-of-Scope Observation: The 5 legacy physics tests in `tests.html` still pass `{ 'w': true }` instead of the updated `{ throttle: 1 }` input object from the earlier input refactor.




## [AMENDED 2026-11-28]: Parametric Part-Based RAV4 Rebuild
- Root cause of misfit parts: every panel was an independent box with hand-tuned offsets (detached D-pillar, overhanging roof, gaps). Replaced with one parametric section surface (`spec.js`/`skin.js`); all panels, glass, lights and trims are cut from it.
- [x] Lower body, greenhouse, closures, lights, fascia, trim rebuilt as named separate parts.
- [x] Doors/tailgate re-parented to hinge pivots; rear doors are separate pivots (`rearDoorPivotL/R`) — not yet bound to UI.
- [x] Verified in browser: front/side/rear/top/FPV views, doors + tailgate open, drive mode loads with no errors.
- [x] `tests.html`: 34 pass. New contracts: dimensional envelope (L 4.653 / W 1.819 / H 1.748 / WB 2.660 m) and 8.0 mm shut lines.
- Open: 5 legacy physics tests still fail (pre-existing — they pass `{ 'w': true }` instead of `{ throttle: 1 }`).
- Open: rear-door UI toggles; door-aperture jamb surfaces (inner shell is open where doors swing).
- Assumed (not source-confirmed): US XA30 back door hinged on the passenger side; Limited arch lips body-color (no Sport flares).
- Style debt (pre-existing): >100-char lines in `interior.js`, `wheels.js`, `buildRav4.js`.

## [AMENDED 2026-11-28]: Quality Pass 2 (rear doors UI + refinement)
- [x] Rear door toggles + Close All wired (`doors.js` → `car.js` → `ui.js`, `index.html` door grid); verified via real UI clicks.
- [x] Flank relief, sloped roof, hood creases, jambs/sills/B-pillar, side markers, headlight internals, clear-coat paint, wheel/tire detail.
- [x] Fixed shut-line gap scaling bug in `skin.js` (`insetSpanEnds`).
- [x] `tests.html` 44/44 pass (legacy physics tests updated to current input API; new rear-door contract test).
- Budget: car ≈ 186k triangles / 538 meshes / ~312 draw calls. Next perf step if needed: merge static body meshes per material.
- Open: door aperture surfaces above the belt (pillar inner faces) are single-skin; interior is still the legacy box-built cabin.

## [AMENDED 2026-11-29]: Side mirror rebuild
- [x] `buildMirror` moved from `limitedTrim.js` to new `sideMirror.js` (parametric superellipse shell, recessed glass, signal lens on shell surface); `closures.js` import updated.
- [x] Verified in browser: both sides, front + rear close-ups, no console errors; `tests.html` 15/15 pass.
- Added `toyoder-alt` (port 5003) to `.claude/launch.json` — port 5000 held by another session's server.
- [x] 2026-11-29: Grab handles (`cabinShell.js` `buildGrabHandle`) re-anchored to headliner edge; verified interior + exterior-through-glass views.

## [AMENDED 2026-11-29]: Interior rebuild (Toyota RAV4 rebuild session)
- [x] New `js/vehicle/rav4/cabin/` modules replace the legacy box cabin; `interior.js` is now an orchestrator.
- [x] Frame-handedness bug fixed (LHD driver at -Z; door pivots, side tags, rear-door test).
- [x] Live cluster needles wired: `main.js` → `updateCabinGauges(speedKmh, rpmRatio)`.
- [x] `tests.html` 18/18 pass (3 new cabin contract tests).
- [x] Verified visually: driver FPV, rear-seat view, open-door card, top/side cutaways, centre stack close-up, drive-mode FPV with needles moving.
- Budget: cabin ≈ 62k triangles / ~206 meshes (car total ≈ 176k tris).
- TODO: confirm US XA30 back-door hinge side from a primary source (geometry hinges at -Z = driver side; earlier note claimed passenger side).
- Note: other sessions edit this folder concurrently ("Mirrors": `sideMirror.js` + grab handles in `cabinShell.js`; "World scenery": `js/world/`). Coordinate before touching shared files.


## [AMENDED 2026-11-29]: World Scenery + Settings/Pause Pass
- [x] 3 Sonnet idea agents (terrain / sky / roadside-perf) → synthesized; forest conflict resolved by taking pooled two-band forest placed on terrain height.
- [x] Sky dome, terrain, backdrop ranges, instanced forest + ground cover, merged chunk kits, km markers, snow poles.
- [x] Less fog + view distance setting; settings panel (main + pause), pause menu (Esc/P).
- Executed: browser load 0 console errors; Day/Dusk/Night screenshots; drive ~450 m → geometry count flat 593→596; pause freezes sim; settings persist; tests.html 18/18.
- Measured (Far, Day, 800×400 pane): ~945 draw calls incl. shadow pass, ~552k tris, ~70 fps.
- Open: `main.js` now 544 lines (>400 cap, was 482) — extract mode transitions to `js/core/state.js` (ROADMAP Phase 1).
- Open: Ultra on weak GPUs may be heavy (~12 chunks × ~25k tris forest) — Scenery Low halves it.
- Open: time of day not persisted across reloads (only graphics settings are).
- Style debt (pre-existing): `traffic.js:85` >100 chars.

## [AMENDED 2026-11-29]: Test-suite mandate
- [x] `AGENTS.md` now has a **Testing — Required for Every Change** section: run `tests.html` before/after each change, add/update ≥1 contract test per feature or fix, never weaken tests, report counts as executed. Includes test template + headless result-readout snippet.
- Suite at time of writing: 19/19 pass (user screenshot).

## [AMENDED 2026-11-29]: Rear floor "hollow" fix
- [x] Root cause: exterior `wheelWells` liner (r = ARCH_R - 0.012, inner wall z 0.56) visible through cargo floor; cabin box tubs covered only z 0.58-0.78.
- [x] `cabinShell.js` `wheelTub(s)`: arch-profile ExtrudeGeometry, z 0.525-0.83, carpet; cargo deck widened to 1.48 m.
- [x] Contract test `cabin_floor_closed_test`: down-rays x -0.55..-1.80, |z| <= 0.72 must first hit `cabinInterior`.
- Executed: tests.html 19/19; 925/925 rays on trim; with tubs hidden 118 leak (test catches regression); in-app cargo view shows closed carpeted floor.
- [x] 2026-11-29: windshieldMat, cowl span/height, front grab-handle clamp (all handle verts >=27 mm inside skin, executed check), spare emblem orientation. tests.html 19/19.
- Open: no tests.html contract yet for "interior trim stays inside greenhouse skin" (skipped: tests.html being edited by another session).


## [AMENDED 2026-11-29]: main.js Split (closes the 544-line debt above)
- [x] `main.js` 544 → 61 lines; new `core/state.js` (27), `core/gameLoop.js` (72), `gameplay/modes.js` (168), `gameplay/driveStep.js` (159), `render/camera/cameraManager.js` (135). All functions < 50 lines, lines ≤ 100.
- Executed (browser): boot MENU; Garage (orbit on) → Esc → MENU; Drive moves car 66 m in 2.5 s; C cycles all 5 cams; Esc pause freezes sim; P resumes; Time Trial → pause → Restart (timer reset 45s); forced timeout → GAME_OVER panel; exit → MENU. Drift visuals (skids/smoke/score/cam swing) OK. 0 console errors. `tests.html` 19/19.
- Intentional behavior change: Main Menu hides `#info` / `#controls` uniformly.
- ROADMAP Phase 1 partially done: `state.js` + `gameLoop.js` exist; camera is one `cameraManager.js` (not yet 4 per-cam files); `events.js` bus still open.


## [AMENDED 2026-11-29]: Underglow refactor + visual upgrade
- [x] New `js/vehicle/customization/underglow/` (presets, glowShader, underglowKit, index) + `vehicle/rav4/underglowLayout.js`; underglow code removed from `rav4/lights.js`; facades (`buildRav4.js`, `car.js`) rewired; `ui/underglowControls.js` (colour + mode buttons, swatch); tick in `core/gameLoop.js`.
- [x] r128 gaps hit + fixed: no `BufferGeometry.applyQuaternion`, no `Object3D.removeFromParent`.
- Executed: `tests.html` 20/20 (new `underglow_kit_contract_test`: OFF state, wrap, mode→uniform, remount with a different layout keeps selection). Visual: garage night Static/Chase/Rainbow, drive mode night on road; no new console errors.
- Added `toyoder-glow` (port 5007) to `.claude/launch.json` — 5000/5003 held by other sessions.
- Open: fill PointLight still throws a specular streak on the glossy showroom floor at low camera angles (toned down, not removed). Option: drop the light and fake wheel/tire bounce in the pool shader.
- Assumed: daytime glow is subtle by nature (additive on bright asphalt); no time-of-day scaling added.
- [x] 2026-11-29: A-pillar/windshield base seated on hood; binnacle back wall + driver dash profile closed. Verified exterior + driver-eye views; tests.html 20/20.

## [AMENDED 2026-11-29]: Plate / seam / spoiler fixes
- [x] `licensePlate.js` (new): plate = makePatch on lowerSection rear (conforms to bulge), bezel sweep, canvas face. PLATE {z 0.448, y 0.69}. Spare y 0.95 -> 0.985 (`SPARE_Y` in closures.js).
- [x] `closures.js` `buildTailgateSeamBacking`: sashMat flanges at offset -0.016 behind tailgate side/top/bottom shut lines (body side, stay when tailgate opens).
- [x] `greenhouse.js` `roofBandFlange`: full-loop flange behind roof-band seam (slit was see-through end to end).
- [x] `geoHelpers.js` `sweepEndCaps`; spoiler capped.
- [x] Tests: `tailgate_seam_closed_test` (1606 rays; 198 + 16 leak with flanges hidden), `license_plate_fit_test`, `spoiler_watertight_test`.
- Executed: tests.html 23/23; in-app views of plate, D-pillar/tailgate seam, spoiler end.
- Open: plate location (right of spare) unconfirmed vs real XA30 — web search inconclusive. Tailgate edges are zero-thickness when open (pre-existing).
