# Toyoder — Agent Instructions

## Overview

Toyoder is a browser-based 3D simulator of the **2012 Toyota RAV4 V6 Limited**. It uses **Three.js (r128)** via CDN, **ES6 modules** in `js/`, and a glassmorphic HTML/CSS HUD in `index.html`. No build step or npm dependencies are required for runtime.

## Run & Validate

```batch
start.bat
```

Opens `http://localhost:5000` via `npx serve`. ES6 modules require a static server — do not open `index.html` directly from the file system.

Manual alternative:

```batch
npx -y serve -l 5000 .
```

No linter or bundler. Tests live in the browser suite `tests.html` (see **Testing** below).
Validate every change by running the suite AND loading the app to exercise View Garage and
Drive Mode.

## Testing — Required for Every Change

`tests.html` (served at `http://localhost:5000/tests`) is the project's contract suite: it
imports the real `js/` modules, runs every test, shows a PASSED/FAILED badge per test, a
console log, and a live 3D visual debugger with sandbox buttons.

**Rules for all agents:**

1. **Run the suite before and after every change** that touches `js/` or `index.html`.
   Record the before/after counts (e.g. `19/19 → 21/21`). A change is not done until
   failures = 0.
2. **Every feature or fix adds or updates at least one test** in the `tests` array of
   `tests.html`. Bug fixes: write the failing test first, see it fail, then fix (R5/R6).
3. **Tests encode contracts** — name the guarantee in `desc` (input X → output Y, real-world
   spec value, invariant). Assert behavior/outputs, not incidental implementation details.
4. **Never delete or weaken a test to make it pass.** If a contract changes on purpose,
   update the assertion and note why in `DOCS/CHANGELOG.md`.
5. **Use the visual debugger** for anything geometric or visual (doors, paint, lights,
   body panels): add a sandbox button when a manual check is useful.
6. **Report results** in `DOCS/SCRATCHPAD.md` and your final message with the tag
   *executed* (actually ran) vs *inspected* (only read).

**Test shape** (append to the `tests` array; `assert` throws on failure and logs to the panel):

```js
{
    id: 'unique_snake_id',
    name: 'Human Readable Name',
    desc: 'Contract: given X, expect Y.',
    run: () => {
        resetPhysics();                 // reset any shared state you touch
        stepPhysics({ throttle: 1 }, 1 / 60);
        assert(carSpeed > 0, `Speed positive under throttle. Found: ${carSpeed}`);
    }
}
```

Import any new module exports at the top of the `<script type="module">` block. Keep tests
deterministic: no `Math.random` without seeding, no wall-clock timing, reset state first.

**Reading results headlessly** (browser tool / devtools console on `/tests`, after the run):

```js
({ total: statTotal.textContent, passed: statPassed.textContent,
   failed: statFailed.textContent,
   failures: [...document.querySelectorAll('.badge-failed')]
     .map(b => b.closest('.test-item').querySelector('.test-name').textContent) })
```

Also check the browser console for module-load errors — a broken import shows 0 tests,
not failures.

## Project Structure

```
index.html          # UI shell, CSS design tokens, CDN script tags
js/
  main.js           # Game loop, modes, input, camera rig (entry point)
  car.js            # Vehicle facade — import from here
  vehicle/
    rav4/           # body, wheels, doors, lights, interior, materials, buildRav4
    customization/  # paint, suspension, tint, accessories
  engine.js         # Three.js scene, renderer, lights, day/night cycle
  physics.js        # Arcade driving, drift scoring, gears, RPM
  environment.js    # Chunk-based highway, cones, collisions
  particles.js      # Smoke, sparks, skidmarks, exhaust
  audio.js          # Web Audio synth (engine, horn, screech, radio)
  ui.js             # HUD bindings, garage tuning controls
DOCS/               # Status and architecture docs (append-only)
start.bat           # Local dev server launcher
```

## Module Boundaries

| Module | Owns | Imports from |
|--------|------|--------------|
| `main.js` | Game states, keyboard, camera modes, animate loop | All other `js/` modules |
| `engine.js` | Scene, camera, renderer, OrbitControls, lighting, time-of-day | — |
| `car.js` | Vehicle mesh, materials, door animation, customization API | `engine.js` |
| `physics.js` | Speed, steering, drift, gears, G-force | — |
| `environment.js` | Road chunks, trees, streetlights, cone physics | `engine.js`, `particles.js` |
| `particles.js` | VFX pools and skidmark trails | `engine.js` |
| `audio.js` | Procedural sound synthesis | — |
| `ui.js` | DOM event wiring, HUD updates | `car.js`, `engine.js`, `audio.js` |

**Rule:** Keep cross-module coupling through exported functions. Do not reach into another module's internal state.

## Conventions

- **Naming:** `camelCase` for JS; `UPPER_SNAKE_CASE` for constants; trace tag `// [TRACE: filename.md]`
- **Limits:** 100 chars/line, ~50 lines/function, ~400 lines/file (see `DOCS/STYLE_GUIDE.md`)
- **Comments:** WHY only — prefixes `TODO:`, `FIXME:`, `NOTE:`
- **Dependencies:** CDN-only (Three.js r128). Do not add npm packages without updating `DOCS/SBOM.md` and user approval
- **Paths:** Use forward slashes in code even on Windows

## Docs Workflow

Before coding, read in order: `DOCS/SUMMARY.md` → `DOCS/SBOM.md` → `DOCS/SCRATCHPAD.md` → `DOCS/STYLE_GUIDE.md`.

During work, append to status docs — never delete existing doc content:

- `DOCS/SCRATCHPAD.md` — active tasks, blockers, last actions
- `DOCS/CHANGELOG.md` — user-visible changes (Keep a Changelog format)
- `DOCS/SBOM.md` — any new CDN or package dependency

Architecture changes go in `DOCS/ARCHITECTURE.md`. Expansion planning lives in `DOCS/ROADMAP.md` — follow its folder tree and phase order when splitting modules.

## Do

- Edit files under `js/` and `index.html` for feature work
- Match existing glassmorphism UI patterns and design tokens in `index.html`
- Fail fast at async/I/O boundaries with try/catch
- Keep changes scoped to the current task

## Don't

- Modify or rely on root `main.js` (legacy, unused)
- Hardcode secrets, API keys, or environment-specific URLs
- Add npm dependencies without SBOM update and justification
- Delete or replace content in `DOCS/` files — append or annotate only
- Commit unless explicitly asked

## Git

Conventional Commits: `feat(scope):`, `fix(scope):`, `docs(scope):`, `refactor(scope):`, `chore(scope):`, `test(scope):`

Branches: `feature/`, `fix/`, `chore/`, `docs/`

## Controls Reference

| Key | Action |
|-----|--------|
| W / ↑ | Accelerate |
| S / ↓ | Brake / reverse |
| A / ← | Steer left |
| D / → | Steer right |
| Space | Handbrake (drift) |
| C | Cycle camera (Drive Mode) |
| H | Toggle headlights |
| F | Hazard lights |
| B | Horn |
| Esc / P | Pause menu (Drive Mode); Esc returns to menu from Garage |
