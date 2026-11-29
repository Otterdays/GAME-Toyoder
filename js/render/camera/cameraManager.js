// [TRACE: ROADMAP.md]
/**
 * Drive Camera Rig — Chase / FPV Cabin / Hood / Arcade / Free Orbit.
 * Owns camera juice state (speed FOV, shake, chase pullback, smoothed look target).
 * Reads car pose + physics outputs; never mutates gameplay state.
 */

import { camera, orbitControls } from '../../engine.js';
import { DRIVER_EYE } from '../../car.js';
import {
    carSpeed, carAngle, lateralG, boostActive, isBrakingState, slideAngle
} from '../../physics.js';

// Model forward is +X while highway forward is +Z; offset aligns nose to +Z
export const MODEL_YAW_OFFSET = -Math.PI / 2;
export const CAM_NAMES = ['Chase', 'FPV Cabin', 'Hood', 'Arcade', 'Orbit'];
const CAM_ORBIT = 4;

// Driver eye point from the cabin package (LHD: driver sits at -Z).
const fpvOffset = new THREE.Vector3(DRIVER_EYE.x, DRIVER_EYE.y, DRIVER_EYE.z);
const hoodOffset = new THREE.Vector3(0.95, 1.32, 0);
const arcadeOffset = new THREE.Vector3(0, 17, -4.5);

let activeCam = 0;
let camShake = 0;
let currentFov = 48;
let chasePullback = 0;
const smoothLookAt = new THREE.Vector3();
const _rot = new THREE.Euler();
const _target = new THREE.Vector3();
const _look = new THREE.Vector3();

function syncBadge() {
    document.getElementById('camBadge').textContent = CAM_NAMES[activeCam];
}

export function cycleCamera() {
    activeCam = (activeCam + 1) % CAM_NAMES.length;
    syncBadge();
}

export function resetCameraMode() {
    activeCam = 0;
    syncBadge();
}

export function setFovImmediate(fov) {
    currentFov = fov;
    camera.fov = fov;
    camera.updateProjectionMatrix();
}

export function addCamShake(amount, mode = 'max') {
    camShake = mode === 'set' ? amount : Math.max(camShake, amount);
}

/** Snap behind the car on spawn/reset so there is no jarring whip. */
export function snapChaseCamera(z) {
    camShake = 0;
    camera.position.set(0, 3.3, z - 8.0);
    smoothLookAt.set(0, 1.3, z + 4.0);
    camera.lookAt(smoothLookAt);
}

function updateFov(dt, speedNorm) {
    const baseFov = activeCam === 1 ? 58 : activeCam === 2 ? 54 : 48;
    const targetFov = baseFov + speedNorm * 14 + (boostActive ? 6 : 0);
    currentFov = THREE.MathUtils.lerp(currentFov, targetFov, Math.min(1, dt * 6.0));
    if (Math.abs(camera.fov - currentFov) > 0.05) {
        camera.fov = currentFov;
        camera.updateProjectionMatrix();
    }
}

function computeShake(dt, onShoulder) {
    camShake = Math.max(0, camShake - dt * 3.8);
    const rumble = (onShoulder && Math.abs(carSpeed) > 0.05 ? 0.035 : 0)
        + (boostActive ? 0.018 : 0);
    const total = camShake * 0.22 + rumble;
    return { x: (Math.random() - 0.5) * total, y: (Math.random() - 0.5) * total };
}

// Spring-damped chase with accel pullback and drift swing
function chaseCam(carPos, dt, speedNorm, shake) {
    const accelPull = boostActive ? 1.15 : (isBrakingState ? -0.65 : speedNorm * 0.65);
    chasePullback = THREE.MathUtils.lerp(chasePullback, accelPull, Math.min(1, dt * 5.0));
    const chaseDist = 7.6 + chasePullback;
    _target.set(-chaseDist, 3.05 + speedNorm * 0.25, slideAngle * 2.4)
        .applyEuler(_rot).add(carPos);
    camera.position.lerp(_target, Math.min(1, dt * 8.5));
    camera.position.x += shake.x;
    camera.position.y += shake.y;

    _look.set(5.5 + speedNorm * 4.0, 1.35, -slideAngle * 1.2).applyEuler(_rot).add(carPos);
    smoothLookAt.lerp(_look, Math.min(1, dt * 11.0));
    camera.lookAt(smoothLookAt);
}

// Rigid mounts: FPV cabin (with G-force roll) and hood cam
function mountedCam(carPos, offset, look, shake, shakeScale) {
    camera.position.copy(offset).applyEuler(_rot).add(carPos);
    camera.position.x += shake.x * shakeScale;
    camera.position.y += shake.y * shakeScale;
    camera.lookAt(_look.copy(look).applyEuler(_rot).add(carPos));
}

export function updateDriveCamera(carGroup, dt, onShoulder) {
    const carPos = carGroup.position;
    if (activeCam === CAM_ORBIT) {
        orbitControls.enabled = true;
        orbitControls.target.copy(carPos).add(_look.set(0, 1.2, 0));
        orbitControls.update();
        return;
    }
    orbitControls.enabled = false;

    const speedNorm = Math.min(1, Math.abs(carSpeed) / 0.52);
    updateFov(dt, speedNorm);
    const shake = computeShake(dt, onShoulder);
    _rot.set(0, carAngle + MODEL_YAW_OFFSET, 0);

    if (activeCam === 0) {
        chaseCam(carPos, dt, speedNorm, shake);
    } else if (activeCam === 1) {
        const look = new THREE.Vector3(14, 1.24, DRIVER_EYE.z - slideAngle * 1.8);
        mountedCam(carPos, fpvOffset, look, shake, 0.4);
        camera.rotation.z += lateralG * 0.12;
    } else if (activeCam === 2) {
        mountedCam(carPos, hoodOffset, new THREE.Vector3(18, 1.18, -slideAngle * 1.6), shake, 0.5);
    } else if (activeCam === 3) {
        _target.copy(carPos).add(arcadeOffset);
        camera.position.lerp(_target, Math.min(1, dt * 7.0));
        camera.lookAt(carPos.x, carPos.y, carPos.z + 5.0);
    }
}
