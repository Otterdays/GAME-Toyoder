<!-- PRESERVATION RULE: Never delete or replace content. Append or annotate only. -->
# SUMMARY

## Project Status Overview
- **Project Name:** Toyoder
- **Platform:** Web (HTML5, Three.js r128, ES6 modules)
- **Concept:** 2012 Toyota RAV4 V6 Limited simulator — View Garage + Drive Mode.
- **Status:** Feature-complete prototype. Modular `js/` architecture, glassmorphic HUD, arcade drift physics, procedural highway, Web Audio synth, and garage customization (paint, suspension, tint, accessories, doors).

## Quick Links
- [index.html](../index.html) — UI shell + CDN entry
- [js/main.js](../js/main.js) — game loop entry point
- [AGENTS.md](../AGENTS.md) — AI agent instructions
- [ARCHITECTURE](ARCHITECTURE.md) — module map and game loop
- [ROADMAP](ROADMAP.md) — phased modular expansion plan
- [SCRATCHPAD](SCRATCHPAD.md)
- [STYLE_GUIDE](STYLE_GUIDE.md)
- [SBOM](SBOM.md)
- [CHANGELOG](CHANGELOG.md)

## Module Map
| File | Role |
|------|------|
| `js/car.js` | Vehicle facade — stable import path |
| `js/vehicle/rav4/` | RAV4 parts: body, wheels, doors, lights, interior, materials |
| `js/vehicle/customization/` | Paint, suspension, tint, accessories |
| `js/engine.js` | Three.js scene, renderer, lights, day/night |
| `js/physics.js` | Arcade driving and drift scoring |
| `js/environment.js` | Infinite highway chunks and cones |
| `js/particles.js` | Smoke, sparks, skidmarks, exhaust |
| `js/audio.js` | Engine, horn, screech, synthwave radio |
| `js/ui.js` | HUD and garage panel bindings |
| `js/main.js` | Modes, input, camera, game loop |

## Run
```batch
start.bat
```
Opens `http://localhost:5000` (requires static server for ES6 modules).
