// [TRACE: ROADMAP.md]
/**
 * Per-frame Drive Simulation Step
 * Physics → car pose → suspension visuals → skids/smoke/screech → audio/lights →
 * world streaming → collisions/scoring → camera → HUD → time-trial clock.
 * Returns { timeUp } so the mode layer owns the Game Over transition.
 */

import { updateLightingAnchor, getCurrentTimeKey } from '../engine.js';
import {
    taillightMat, spinWheels, steerFrontWheels, updateSteeringWheel, updateCabinGauges
} from '../car.js';
import { addSkidmarkSegment, spawnSmoke } from '../particles.js';
import {
    updateEngineSound, setScreech, playCollisionSound, playNearMissSound
} from '../audio.js';
import {
    stepPhysics, applyImpact, addBoostEnergy,
    carSpeed, carAngle, driftActive, driftScore, driftMultiplier,
    currentRpm, currentGear, lateralG, boostEnergy, boostActive,
    isBrakingState, slideAngle, gearShiftPulse, addDriftPoints
} from '../physics.js';
import { updateEnvironment, checkCollisions, updateTraffic } from '../environment.js';
import {
    updateHUD, updateHUDScore, flashDamageIndicator, showNearMissCombo
} from '../ui.js';
import { getDriveInput } from '../core/input.js';
import { game } from '../core/state.js';
import {
    MODEL_YAW_OFFSET, updateDriveCamera, addCamShake
} from '../render/camera/cameraManager.js';

const RPM_MAX = 6500;
const lastWheelRL = new THREE.Vector3();
const lastWheelRR = new THREE.Vector3();
const curRL = new THREE.Vector3();
const curRR = new THREE.Vector3();
let bodyPitch = 0;
let lastSpeed = 0;

/** Clear visual carry-over (pitch, skid trail anchors) after a spawn/reset. */
export function resetDriveState(car) {
    bodyPitch = 0;
    lastSpeed = 0;
    car.carGroup.updateMatrixWorld(true);
    lastWheelRL.copy(car.wheelRL.position).applyMatrix4(car.carGroup.matrixWorld);
    lastWheelRR.copy(car.wheelRR.position).applyMatrix4(car.carGroup.matrixWorld);
}

function applyPoseAndSuspension(car, dt, dx, dz, visualSteer) {
    // Move vehicle and align local +X nose to travel heading
    car.carGroup.position.x += dx;
    car.carGroup.position.z += dz;
    car.carGroup.rotation.y = carAngle + MODEL_YAW_OFFSET;

    steerFrontWheels(visualSteer);
    spinWheels(carSpeed, dt);
    updateSteeringWheel(car.bodyGroup, visualSteer);

    // Roll around local +X, pitch around local +Z
    car.bodyGroup.rotation.x = THREE.MathUtils.clamp(lateralG * 0.14, -0.14, 0.14);
    const accelDelta = (carSpeed - lastSpeed) / Math.max(dt, 0.008);
    const targetPitch = THREE.MathUtils.clamp(accelDelta * 0.045, -0.075, 0.075);
    bodyPitch = THREE.MathUtils.lerp(bodyPitch, targetPitch, Math.min(1, dt * 10.0));
    car.bodyGroup.rotation.z = bodyPitch;
    lastSpeed = carSpeed;
}

function updateSkids(car, dt) {
    car.carGroup.updateMatrixWorld(true);
    curRL.copy(car.wheelRL.position).applyMatrix4(car.carGroup.matrixWorld);
    curRR.copy(car.wheelRR.position).applyMatrix4(car.carGroup.matrixWorld);

    const isSliding = (driftActive || Math.abs(slideAngle) > 0.18) && Math.abs(carSpeed) > 0.08;
    if (isSliding) {
        addSkidmarkSegment(lastWheelRL, curRL);
        addSkidmarkSegment(lastWheelRR, curRR);
        spawnSmoke(curRL);
        spawnSmoke(curRR);
        setScreech(true, Math.min(1.0, Math.abs(slideAngle) / 0.55));
        addDriftPoints(Math.abs(carSpeed) * 380 * driftMultiplier * dt, dt * 0.45);
        updateHUDScore(driftScore);
    } else {
        setScreech(false);
    }
    lastWheelRL.copy(curRL);
    lastWheelRR.copy(curRR);
    return isSliding;
}

function adjustTrialClock(delta) {
    if (game.timeTrial && game.timeTrialActive) {
        game.timeRemaining = Math.max(0.0, game.timeRemaining + delta);
    }
}

function resolveImpacts(carPos, dt) {
    const {
        hasCollided, nearMissTriggered, barrierScraped, barrierAngleNudge, onShoulder
    } = checkCollisions(carPos, carSpeed, carAngle);
    const { hitTraffic, trafficNearMiss, pushAngle } = updateTraffic(carPos, carSpeed, dt);

    if (barrierScraped) {
        applyImpact(0.92, barrierAngleNudge);
        addCamShake(0.55);
        playCollisionSound(0.6);
    }
    if (hasCollided || hitTraffic) {
        const nudge = hitTraffic ? pushAngle : (Math.random() - 0.5) * 0.08;
        applyImpact(hitTraffic ? 0.58 : 0.76, nudge);
        addCamShake(1.0, 'set');
        playCollisionSound(hitTraffic ? 1.25 : 1.0);
        flashDamageIndicator();
        addDriftPoints(0, -driftMultiplier + 1);
        adjustTrialClock(-5.0);
    } else if (nearMissTriggered || trafficNearMiss) {
        playNearMissSound();
        showNearMissCombo();
        addBoostEnergy(trafficNearMiss ? 0.28 : 0.18);
        addDriftPoints(trafficNearMiss ? 250 : 150, 1.0);
        updateHUDScore(driftScore);
        adjustTrialClock(5.0);
    }
    return onShoulder;
}

function tickTrialClock(dt) {
    if (!(game.timeTrial && game.timeTrialActive)) return false;
    game.timeRemaining = Math.max(0, game.timeRemaining - dt);
    document.getElementById('trialTimerVal').textContent = game.timeRemaining.toFixed(1) + 's';
    return game.timeRemaining <= 0;
}

export function stepDrive(car, dt) {
    const input = getDriveInput();
    const { dx, dz, visualSteer } = stepPhysics(input, dt);
    applyPoseAndSuspension(car, dt, dx, dz, visualSteer);
    const isSliding = updateSkids(car, dt);

    const rpmRatio = currentRpm / RPM_MAX;
    updateEngineSound(rpmRatio, Math.max(0.08, input.throttle), boostActive, gearShiftPulse);
    taillightMat.emissiveIntensity = isBrakingState ? 2.8 : 0.35;

    const carPos = car.carGroup.position;
    updateEnvironment(carPos.z, getCurrentTimeKey() === 'NIGHT');
    updateLightingAnchor(carPos.z);

    const onShoulder = resolveImpacts(carPos, dt);
    updateDriveCamera(car.carGroup, dt, onShoulder);

    const speedKmh = Math.abs(Math.round(carSpeed * 350));
    updateCabinGauges(speedKmh, rpmRatio);
    updateHUD(
        speedKmh, rpmRatio, currentGear, isSliding,
        Math.floor(driftScore), Math.floor(driftMultiplier),
        boostEnergy, boostActive
    );
    return { timeUp: tickTrialClock(dt) };
}
