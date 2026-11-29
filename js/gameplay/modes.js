// [TRACE: ROADMAP.md]
/**
 * Mode Transitions — Menu / Garage / Drive / Game Over, plus Pause and Esc routing.
 * Owns every side effect of switching modes (HUD panels, scene staging, camera,
 * audio). State itself lives in core/state.js.
 */

import { camera, orbitControls, updateLightingAnchor } from '../engine.js';
import { closeAllDoors } from '../car.js';
import { clearSkidmarks } from '../particles.js';
import { startEngineSound, stopEngineSound, setScreech } from '../audio.js';
import { resetPhysics, resetDriftScore, driftScore } from '../physics.js';
import { clearAllEnvironment, initTraffic, setShowroomVisible } from '../environment.js';
import { updateHUDScore } from '../ui.js';
import { clearInputs } from '../core/input.js';
import { game, MODES, TIME_TRIAL_SECONDS } from '../core/state.js';
import { closeSettings, isSettingsOpen } from '../ui/settingsPanel.js';
import { showPauseMenu } from '../ui/pauseMenu.js';
import {
    MODEL_YAW_OFFSET, setFovImmediate, snapChaseCamera, resetCameraMode
} from '../render/camera/cameraManager.js';
import { resetDriveState } from './driveStep.js';

const $ = (id) => document.getElementById(id);
let car = null;

export function initModes(carRef) {
    car = carRef;
}

function blurActiveControl() {
    document.activeElement?.blur?.();
}

// One place that decides which overlay panels each mode shows
function setPanels(p) {
    $('menu').style.display = p.menu ? 'block' : 'none';
    $('info').style.display = p.info ? 'block' : 'none';
    $('controls').style.display = p.info ? 'block' : 'none';
    $('customPanel').style.display = p.custom ? 'block' : 'none';
    $('hudPanel').style.display = p.hud ? 'flex' : 'none';
    $('viewCabinPanel').style.display = p.hud ? 'flex' : 'none';
    $('trialTimerPanel').style.display = p.timer ? 'flex' : 'none';
    $('gameOverPanel').style.display = 'none';
}

function leaveDrive() {
    blurActiveControl();
    clearInputs();
    game.paused = false;
    showPauseMenu(false);
    game.timeTrial = false;
    game.timeTrialActive = false;
    stopEngineSound();
    setScreech(false);
}

// Showroom staging shared by Menu and Garage
function stageShowroom(fov) {
    car.carGroup.position.set(0, 0.01, 0);
    car.bodyGroup.rotation.set(0, 0, 0);
    clearAllEnvironment();
    setShowroomVisible(true);
    updateLightingAnchor(0);
    setFovImmediate(fov);
}

export function resetCarOnRoad(fullReset = false) {
    const keepZ = fullReset ? 0 : car.carGroup.position.z;
    car.carGroup.position.set(0, 0.01, keepZ);
    car.carGroup.rotation.set(0, MODEL_YAW_OFFSET, 0);
    car.bodyGroup.rotation.set(0, 0, 0);
    resetPhysics(0);
    snapChaseCamera(keepZ);
    resetDriveState(car);
}

export function enterViewMode() {
    leaveDrive();
    game.mode = MODES.GARAGE;
    setPanels({ info: true, custom: true });
    car.carGroup.rotation.set(0, 0, 0);
    stageShowroom(45);
    orbitControls.enabled = true;
    orbitControls.target.set(0, 0.9, 0);
    camera.position.set(5.4, 2.2, 4.8);
}

export function enterDriveMode(isTimeTrial = false) {
    leaveDrive();
    game.mode = MODES.DRIVE;
    game.timeTrial = isTimeTrial;
    game.timeTrialActive = isTimeTrial;
    game.timeRemaining = TIME_TRIAL_SECONDS;
    setPanels({ hud: true, timer: isTimeTrial });
    $('trialTimerVal').textContent = TIME_TRIAL_SECONDS.toFixed(1) + 's';

    orbitControls.enabled = false;
    resetCameraMode();
    closeAllDoors();
    clearSkidmarks();
    clearAllEnvironment();
    setShowroomVisible(false);
    resetCarOnRoad(true);
    initTraffic(0);
    resetDriftScore();
    updateHUDScore(0);
    setFovImmediate(48);
    startEngineSound();
}

export function enterTimeTrialMode() {
    enterDriveMode(true);
}

export function showMainMenu() {
    leaveDrive();
    game.mode = MODES.MENU;
    setPanels({ menu: true });
    stageShowroom(45);
    orbitControls.enabled = false;
    camera.position.set(5.6, 2.3, 4.6);
    camera.lookAt(new THREE.Vector3(0, 0.85, 0));
}

export function endTimeTrial() {
    game.timeTrialActive = false;
    game.mode = MODES.GAME_OVER;
    clearInputs();
    stopEngineSound();
    setScreech(false);
    $('gameOverPanel').style.display = 'block';
    $('finalScoreVal').textContent = Math.floor(driftScore).toLocaleString();
}

export function restartRun() {
    enterDriveMode(game.timeTrial);
}

// --- Pause (Drive only) ---

export function setPaused(next) {
    if (game.mode !== MODES.DRIVE || game.paused === next) return;
    game.paused = next;
    blurActiveControl();
    clearInputs();
    showPauseMenu(next);
    if (next) {
        stopEngineSound();
        setScreech(false);
    } else {
        startEngineSound();
    }
}

export function togglePause() {
    setPaused(!game.paused);
}

export function handleEscape() {
    if (isSettingsOpen()) {
        closeSettings();
    } else if (game.mode === MODES.DRIVE) {
        togglePause();
    } else if (game.mode === MODES.GARAGE) {
        showMainMenu();
    }
}
