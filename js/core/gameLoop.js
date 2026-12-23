// [TRACE: ROADMAP.md]
/**
 * Core Game Loop — rAF tick, dt clamp, and per-mode phase dispatch.
 * Shared ambient systems (particles, doors, sky, exhaust) run every unpaused frame;
 * the drive step runs only in DRIVE; garage orbits; menu/game-over turntable.
 */

import { scene, camera, renderer, orbitControls, updateAtmosphere } from '../engine.js';
import { animateDoors, updateHazards, updateUnderglow, updateCabinGauges } from '../car.js';
import { updateParticles, spawnExhaustPuff, spawnExhaustFlame } from '../particles.js';
import { updateEngineSound, playExhaustPop, setRainAmbience } from '../audio.js';
import { currentRpm, boostActive, carSpeed } from '../physics.js';
import { updateRain, isRainActive } from '../vfx/rain.js';
import { updateCones, updateSky } from '../environment.js';
import { tickFps } from '../ui/settingsPanel.js';
import { game, MODES } from './state.js';
import { stepDrive } from '../gameplay/driveStep.js';
import { endTimeTrial } from '../gameplay/modes.js';

const MAX_DT = 0.05;
const TAILPIPES_LOCAL = [
    new THREE.Vector3(-2.22, 0.27, -0.46),
    new THREE.Vector3(-2.22, 0.27, 0.46)
];
const _tailpipe = new THREE.Vector3();
const _backDir = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const clock = new THREE.Clock();
let car = null;
let exhaustTimer = 0;
let flameTimer = 0;
let wasBoosting = false;
let wasGarageRev = false;

function getRearDirection() {
    car.bodyGroup.getWorldQuaternion(_quat);
    return _backDir.set(-1, 0, 0).applyQuaternion(_quat).normalize();
}

function emitDualPop(intensity = 1.0) {
    const dir = getRearDirection();
    for (const local of TAILPIPES_LOCAL) {
        _tailpipe.copy(local).applyMatrix4(car.bodyGroup.matrixWorld);
        spawnExhaustFlame(_tailpipe, dir, true);
    }
    playExhaustPop(intensity);
}

function updateGarageRev(dt) {
    if (game.garageRevBlipTimer > 0) {
        game.garageRevBlipTimer = Math.max(0, game.garageRevBlipTimer - dt);
    }
    const revving = game.garageRevActive || game.garageRevBlipTimer > 0;
    const target = revving ? 0.96 : 0.14;
    const rate = revving ? 8.5 : 4.2;
    game.garageRevRpm = THREE.MathUtils.lerp(game.garageRevRpm, target, Math.min(1, dt * rate));

    // Subtle V6 torque rock when blipping throttle in showroom
    const torqueRoll = revving
        ? 0.018 * Math.sin(clock.getElapsedTime() * 24) + 0.014
        : 0;
    car.bodyGroup.rotation.x = THREE.MathUtils.lerp(
        car.bodyGroup.rotation.x, torqueRoll, Math.min(1, dt * 10)
    );

    updateCabinGauges(0, game.garageRevRpm);
    if (revving || game.garageRevRpm > 0.16) {
        updateEngineSound(game.garageRevRpm, revving ? 0.95 : 0.12, false, 0);
    }
    if (wasGarageRev && !revving && game.garageRevRpm > 0.55) {
        emitDualPop(0.95);
    }
    wasGarageRev = revving;
}

function updateExhaust(dt, driving) {
    const inGarage = game.mode === MODES.GARAGE;
    const rpmRatio = driving ? (currentRpm / 6500) : (inGarage ? game.garageRevRpm : 0.14);
    const dir = getRearDirection();

    exhaustTimer += dt;
    const spawnDelay = boostActive ? 0.045 : (0.22 - rpmRatio * 0.15);
    if (exhaustTimer >= spawnDelay) {
        exhaustTimer = 0;
        for (const local of TAILPIPES_LOCAL) {
            _tailpipe.copy(local).applyMatrix4(car.bodyGroup.matrixWorld);
            spawnExhaustPuff(_tailpipe, boostActive ? 1.0 : rpmRatio, dir);
        }
    }

    if (driving && boostActive) {
        flameTimer += dt;
        if (flameTimer >= 0.032) {
            flameTimer = 0;
            for (const local of TAILPIPES_LOCAL) {
                _tailpipe.copy(local).applyMatrix4(car.bodyGroup.matrixWorld);
                spawnExhaustFlame(_tailpipe, dir, true);
            }
        }
    } else if (driving && wasBoosting && rpmRatio > 0.6) {
        emitDualPop(1.0);
    }
    wasBoosting = driving && boostActive;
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
    if (isRainActive()) {
        updateRain(dt, car.carGroup.position, driving ? carSpeed : 0);
        const rainLevel = driving ? Math.min(1.0, 0.45 + Math.abs(carSpeed) * 0.9) : 0.35;
        setRainAmbience(true, rainLevel);
    }
    if (game.hazards) updateHazards(totalTime);
    updateUnderglow(totalTime);
    updateExhaust(dt, driving);

    if (driving) {
        if (stepDrive(car, dt).timeUp) endTimeTrial();
    } else if (game.mode === MODES.GARAGE) {
        updateGarageRev(dt);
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
