// [TRACE: ROADMAP.md]
/**
 * Pause Menu Overlay (Drive / Time Trial)
 * Pure DOM: shows/hides the pause panel and forwards button presses to callbacks
 * owned by main.js, which holds the actual paused game state.
 */

import { openSettings } from './settingsPanel.js';

const $ = (id) => document.getElementById(id);

export function initPauseMenu({ onResume, onRestart, onExit }) {
    $('pauseResumeBtn').addEventListener('click', () => onResume());
    $('pauseRestartBtn').addEventListener('click', () => onRestart());
    $('pauseExitBtn').addEventListener('click', () => onExit());
    $('pauseSettingsBtn').addEventListener('click', () => {
        $('pausePanel').style.display = 'none';
        openSettings(() => {
            $('pausePanel').style.display = 'block';
        });
    });
}

export function showPauseMenu(visible) {
    $('pausePanel').style.display = visible ? 'block' : 'none';
    $('pauseBackdrop').style.display = visible ? 'block' : 'none';
    if (!visible) $('settingsPanel').style.display = 'none';
}
