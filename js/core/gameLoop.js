// [TRACE: ROADMAP.md]
/**
 * Core Game Loop — rAF tick, dt clamp, and per-mode phase dispatch.
 * Shared ambient systems (particles, doors, sky, exhaust) run every unpaused frame;
 * the drive step runs only in DRIVE; garage orbits; menu/game-over turntable.
 */

import { scene, camera, renderer, orbitControls, updateAtmosphere } from '../engine.js';
import { animateDoors, updateHazards, updateUnderglow } from '../car.js';
import { updateParticles, spawnExhaustPuff } from '../particles.js';
import { currentRpm, boostActive } from '../physics.js';
import { updateCones, updateSky } from '../environment.js';
import { tickFps } from '../ui/settingsPanel.js';
import { game, MODES } from './state.js';
import { stepDrive } from '../gameplay/driveStep.js';
import { endTimeTrial } from '../gameplay/modes.js';

const MAX_DT = 0.05;
const TAILPIPE_LOCAL = new THREE.Vector3(-2.22, 0.27, -0.46);
const _tailpipe = new THREE.Vector3();
const clock = new THREE.Clock();
let car = null;
let exhaustTimer = 0;

function updateExhaust(dt, driving) {
    const rpmRatio = driving ? (currentRpm / 6500) : 0.14;
    exhaustTimer += dt;
    const spawnDelay = boostActive ? 0.05 : (0.22 - rpmRatio * 0.15);
    if (exhaustTimer < spawnDelay) return;
    exhaustTimer = 0;
    _tailpipe.copy(TAILPIPE_LOCAL).applyMatrix4(car.bodyGroup.matrixWorld);
    spawnExhaustPuff(_tailpipe, boostActive ? 1.0 : rpmRatio);
}

function tick() {
    requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), MAX_DT);
    const totalTime = clock.getElapsedTime();
    const driving = game.mode === MODES.DRIVE;
    tickFps(dt);

    // Paused: freeze simulation, keep sky alive behind the overlay
    if (game.paused) {
        updateAtmosphere(dt);
        updateSky(car.carGroup.position.z, 0);
        renderer.render(scene, camera);
        return;
    }

    updateParticles(dt);
    updateCones(dt);
    animateDoors(dt);
    updateAtmosphere(dt);
    updateSky(driving ? car.carGroup.position.z : 0, dt);
    if (game.hazards) updateHazards(totalTime);
    updateUnderglow(totalTime);
    updateExhaust(dt, driving);

    if (driving) {
        if (stepDrive(car, dt).timeUp) endTimeTrial();
    } else if (game.mode === MODES.GARAGE) {
        orbitControls.update();
    } else {
        car.carGroup.rotation.y += 0.003;
    }

    renderer.render(scene, camera);
}

export function startGameLoop(carRef) {
    car = carRef;
    tick();
}
