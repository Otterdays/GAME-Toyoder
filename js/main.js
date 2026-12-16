// [TRACE: main.js]
/**
 * Bootstrap — builds the car, wires input + UI to the mode layer, starts the loop.
 * Game state: core/state.js · Transitions: gameplay/modes.js
 * Drive frame: gameplay/driveStep.js · Camera: render/camera/cameraManager.js
 * Loop: core/gameLoop.js
 */

import { resizeEngine } from './engine.js';
import { buildCar, headlightMat, updateHazards } from './car.js';
import { startHorn, stopHorn, unlockAudio } from './audio.js';
import { initUI } from './ui.js';
import { initInput } from './core/input.js';
import { game, isDriving } from './core/state.js';
import { startGameLoop } from './core/gameLoop.js';
import { cycleCamera } from './render/camera/cameraManager.js';
import { initSettingsPanel, openSettings } from './ui/settingsPanel.js';
import { initPauseMenu } from './ui/pauseMenu.js';
import {
    initModes, enterDriveMode, enterViewMode, enterTimeTrialMode, showMainMenu,
    resetCarOnRoad, setPaused, togglePause, handleEscape, restartRun
} from './gameplay/modes.js';

const car = buildCar();
initModes(car);

initInput({
    onEscape: handleEscape,
    onPause: togglePause,
    onHeadlights: () => {
        headlightMat.emissiveIntensity = headlightMat.emissiveIntensity > 0 ? 0 : 3.2;
    },
    onCycleCamera: cycleCamera,
    onResetCar: () => resetCarOnRoad(false),
    onHazards: () => {
        game.hazards = !game.hazards;
        if (!game.hazards) updateHazards(0);
    },
    onHornStart: startHorn,
    onHornStop: stopHorn
}, isDriving);

initUI(enterDriveMode, enterViewMode, enterTimeTrialMode, showMainMenu);
initSettingsPanel();
initPauseMenu({
    onResume: () => setPaused(false),
    onRestart: restartRun,
    onExit: showMainMenu
});

const menu = document.getElementById('menu');
document.getElementById('menuSettingsBtn').addEventListener('click', () => {
    menu.style.display = 'none';
    openSettings(() => {
        menu.style.display = 'block';
    });
});

showMainMenu();
window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });
window.addEventListener('resize', resizeEngine);
startGameLoop(car);
