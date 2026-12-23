// [TRACE: ui.js]
/**
 * User Interface & HUD Module
 * Manages glassmorphic HUD gauges, customization menus, drift combos,
 * and time-of-day selectors.
 */

import {
    setPaint, setSuspension, setWindowTint, toggleAccessories,
    toggleLeftDoor, toggleRightDoor, toggleBackDoor, toggleRearLeftDoor, toggleRearRightDoor,
    closeAllDoors, doorStateL, doorStateR, doorStateB, doorStateRL, doorStateRR,
    setWheelStyle, WHEEL_STYLE_NAMES, activeWheelStyle, setUnderglow, setUnderglowMode
} from './car.js';
import { initUnderglowControls, syncUnderglowControls } from './ui/underglowControls.js';
import { setTimeOfDay, getTimeModeName } from './engine.js';
import { toggleRadio, startEngineSound, stopEngineSound } from './audio.js';
import { getProfile, updateGarageProfile } from './core/saveLoad.js';
import { getSettings, updateSettings } from './settings.js';
import { game } from './core/state.js';

// Elements Cache
const speedValue = document.getElementById('speedValue');
const rpmBar = document.getElementById('rpmBar');
const boostBar = document.getElementById('boostBar');
const gearVal = document.getElementById('gearVal');
const timeBadge = document.getElementById('timeBadge');
const scoreVal = document.getElementById('scoreVal');
const distanceVal = document.getElementById('distanceVal');
const comboVal = document.getElementById('comboVal');

// Color palettes for the customizable side garage
export const COLOR_PALETTE = [
    { name: 'Midnight Black Metallic', hex: 0x0a0a0a, metal: 0.9, rough: 0.15 },
    { name: 'Barcelona Red Metallic', hex: 0xcc2200, metal: 0.85, rough: 0.2 },
    { name: 'Blueprint Blue Metallic', hex: 0x1a3a6e, metal: 0.9, rough: 0.12 },
    { name: 'Blizzard Pearl White', hex: 0xf3f3f5, metal: 0.35, rough: 0.35 },
    { name: 'Forest Green Metallic', hex: 0x1f3c25, metal: 0.88, rough: 0.18 },
    { name: 'Classic Silver Metallic', hex: 0xa8a9ad, metal: 0.95, rough: 0.1 }
];

let activeColorIndex = 0;

/**
 * Initializes the Tuning garage & hud event bindings
 */
export function initUI(onEnterDrive, onEnterView, onEnterTimeTrial, onExitToMenu) {
    // 1. Scene / Mode Switch hooks
    document.getElementById('sceneBtn').addEventListener('click', () => onEnterView());
    document.getElementById('driveBtn').addEventListener('click', () => onEnterDrive(false));
    document.getElementById('timeTrialBtn').addEventListener('click', () => onEnterTimeTrial());

    // Navigation and exit anchors
    document.getElementById('garageExitBtn').addEventListener('click', () => onExitToMenu());
    document.getElementById('hudExitBtn').addEventListener('click', () => onExitToMenu());
    document.getElementById('exitTrialBtn').addEventListener('click', () => onExitToMenu());
    document.getElementById('retryTrialBtn').addEventListener('click', () => onEnterTimeTrial());

    // 2. Garage Customizer listeners
    document.getElementById('paintBtn').addEventListener('click', () => {
        activeColorIndex = (activeColorIndex + 1) % COLOR_PALETTE.length;
        const color = COLOR_PALETTE[activeColorIndex];
        setPaint(color.hex, color.metal, color.rough);
        document.getElementById('paintName').textContent = color.name;
        updateGarageProfile({ paintIndex: activeColorIndex });
    });

    document.getElementById('wheelStyleBtn').addEventListener('click', () => {
        const nextStyle = (activeWheelStyle + 1) % WHEEL_STYLE_NAMES.length;
        setWheelStyle(nextStyle);
        const label = `🛞 Wheel Style: ${WHEEL_STYLE_NAMES[nextStyle]}`;
        document.getElementById('wheelStyleBtn').textContent = label;
        updateGarageProfile({ wheelStyle: nextStyle });
    });

    document.getElementById('suspensionSlider').addEventListener('input', (e) => {
        const height = parseFloat(e.target.value);
        setSuspension(height);
        updateGarageProfile({ suspension: height });
    });

    document.getElementById('tintSlider').addEventListener('input', (e) => {
        const tint = parseFloat(e.target.value);
        setWindowTint(tint);
        updateGarageProfile({ tint });
    });

    initUnderglowControls((underglowColor, underglowMode) => {
        updateGarageProfile({ underglowColor, underglowMode });
    });

    const checkRack = document.getElementById('checkRack');
    const checkTire = document.getElementById('checkTire');
    const updateAcc = () => {
        toggleAccessories(checkTire.checked, checkRack.checked);
        updateGarageProfile({ spareTire: checkTire.checked, roofRack: checkRack.checked });
    };
    checkRack.addEventListener('change', updateAcc);
    checkTire.addEventListener('change', updateAcc);

    // Hold-or-click to rev V6 in garage (also works with W / Up Arrow in Garage)
    const revBtn = document.getElementById('revEngineBtn');
    if (revBtn) {
        let revStopTimer = null;
        const startRev = () => {
            if (revStopTimer) {
                clearTimeout(revStopTimer);
                revStopTimer = null;
            }
            game.garageRevActive = true;
            game.garageRevBlipTimer = Math.max(game.garageRevBlipTimer, 0.42);
            revBtn.setAttribute('aria-pressed', 'true');
            startEngineSound();
        };
        const stopRev = () => {
            if (!game.garageRevActive) return;
            game.garageRevActive = false;
            revBtn.setAttribute('aria-pressed', 'false');
            if (revStopTimer) clearTimeout(revStopTimer);
            revStopTimer = setTimeout(() => {
                revStopTimer = null;
                const stillRevving = game.garageRevActive || game.garageRevBlipTimer > 0;
                if (!stillRevving && game.mode !== 'DRIVE') stopEngineSound();
            }, 1100);
        };
        revBtn.addEventListener('pointerdown', startRev);
        revBtn.addEventListener('pointerup', stopRev);
        revBtn.addEventListener('pointerleave', stopRev);
        revBtn.addEventListener('pointercancel', stopRev);

        window.addEventListener('keydown', (e) => {
            if (game.mode !== 'GARAGE' || e.repeat) return;
            if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') startRev();
        });
        window.addEventListener('keyup', (e) => {
            if (game.mode !== 'GARAGE') return;
            if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') stopRev();
        });
    }

    // 3. Doors toggle in View Mode
    const doorButtons = [
        ['doorLBtn', toggleLeftDoor, doorStateL],
        ['doorRBtn', toggleRightDoor, doorStateR],
        ['doorRLBtn', toggleRearLeftDoor, doorStateRL],
        ['doorRRBtn', toggleRearRightDoor, doorStateRR],
        ['doorBBtn', toggleBackDoor, doorStateB]
    ];
    const syncDoorButtons = () => {
        doorButtons.forEach(([id, , state]) => {
            document.getElementById(id).setAttribute('aria-pressed', String(state.open));
        });
    };
    doorButtons.forEach(([id, toggle]) => {
        document.getElementById(id).addEventListener('click', () => {
            toggle();
            syncDoorButtons();
        });
    });
    // NOTE: drive mode closes all doors; resync pressed states on garage entry.
    document.getElementById('sceneBtn').addEventListener('click', syncDoorButtons);
    document.getElementById('doorAllBtn').addEventListener('click', () => {
        closeAllDoors();
        syncDoorButtons();
    });

    // 4. Radio Station Toggle
    document.getElementById('radioBtn').addEventListener('click', () => {
        const radioActive = toggleRadio();
        const btn = document.getElementById('radioBtn');
        btn.textContent = radioActive ? '📻 Radio: Synthwave ON' : '📻 Radio: OFF';
        btn.style.background = radioActive ? '#ff5500' : 'rgba(255,255,255,0.15)';
    });

    // 5. Day/Night Selector
    document.getElementById('timeBtn').addEventListener('click', () => {
        const current = document.getElementById('timeBtn').getAttribute('data-time') || 'DAY';
        const nextIdx = (TIME_ORDER.indexOf(current) + 1) % TIME_ORDER.length;
        applyTimeOfDay(TIME_ORDER[nextIdx]);
    });

    // 6. Weather Toggle (Dry / Rain)
    const weatherBtn = document.getElementById('weatherBtn');
    if (weatherBtn) {
        weatherBtn.addEventListener('click', () => {
            const next = getSettings().weather === 'rain' ? 'dry' : 'rain';
            updateSettings({ weather: next });
        });
    }

    restoreGarageProfile();
    refreshMenuRecords();
}

function restoreGarageProfile() {
    const g = getProfile().garage;
    activeColorIndex = g.paintIndex % COLOR_PALETTE.length;
    const color = COLOR_PALETTE[activeColorIndex];
    setPaint(color.hex, color.metal, color.rough);
    document.getElementById('paintName').textContent = color.name;

    const wheelIdx = g.wheelStyle % WHEEL_STYLE_NAMES.length;
    setWheelStyle(wheelIdx);
    document.getElementById('wheelStyleBtn').textContent =
        `🛞 Wheel Style: ${WHEEL_STYLE_NAMES[wheelIdx]}`;

    setSuspension(g.suspension);
    document.getElementById('suspensionSlider').value = String(g.suspension);

    setWindowTint(g.tint);
    document.getElementById('tintSlider').value = String(g.tint);

    document.getElementById('checkTire').checked = g.spareTire;
    document.getElementById('checkRack').checked = g.roofRack;
    toggleAccessories(g.spareTire, g.roofRack);

    setUnderglow(g.underglowColor);
    setUnderglowMode(g.underglowMode);
    syncUnderglowControls();

    applyTimeOfDay(g.timeOfDay, false);
}

export function refreshMenuRecords() {
    const el = document.getElementById('menuRecords');
    if (!el) return;
    const r = getProfile().records;
    const hasAny = r.bestTimeTrialScore > 0 || r.bestFreeRoamScore > 0 || r.bestTopSpeedKmh > 0;
    el.style.display = hasAny ? 'grid' : 'none';
    if (!hasAny) return;
    document.getElementById('recTrialVal').textContent = r.bestTimeTrialScore.toLocaleString();
    document.getElementById('recRoamVal').textContent = r.bestFreeRoamScore.toLocaleString();
    document.getElementById('recSpeedVal').textContent = `${r.bestTopSpeedKmh} km/h`;
}

export const TIME_ORDER = ['DAY', 'DUSK', 'NIGHT', 'DAWN'];
const timeListeners = new Set();

/** Single entry point for time-of-day changes; keeps garage button + HUD badge in sync. */
export function applyTimeOfDay(key, persist = true) {
    setTimeOfDay(key);
    const btn = document.getElementById('timeBtn');
    btn.setAttribute('data-time', key);
    btn.textContent = `🌅 Vibe: ${getTimeModeName()}`;
    timeBadge.textContent = getTimeModeName();
    if (persist) updateGarageProfile({ timeOfDay: key });
    for (const fn of timeListeners) fn(key);
}

export function onTimeOfDayChange(fn) {
    timeListeners.add(fn);
}

/**
 * Updates dynamic speed, RPM, V6 boost bar, and drift combo HUD elements
 */
export function updateHUD(
    speedKmh, rpmRatio, gearStr, isDrifting, driftPoints, driftMult,
    boostRatio = 1.0, isBoosting = false
) {
    if (speedValue) {
        speedValue.textContent = Math.round(speedKmh);
    }
    if (gearVal) {
        gearVal.textContent = gearStr;
    }

    // Tachometer RPM visual bar
    if (rpmBar) {
        const percentage = Math.min(100, Math.round(rpmRatio * 100));
        rpmBar.style.width = `${percentage}%`;
        if (rpmRatio > 0.85) {
            rpmBar.style.background = '#ff003c';
        } else if (rpmRatio > 0.65) {
            rpmBar.style.background = '#ff8800';
        } else {
            rpmBar.style.background = '#00ffcc';
        }
    }

    // V6 Sport Boost bar
    if (boostBar) {
        const boostPct = Math.max(0, Math.min(100, Math.round(boostRatio * 100)));
        boostBar.style.width = `${boostPct}%`;
        boostBar.style.background = isBoosting ? '#ff007f' : '#ff8800';
        boostBar.style.boxShadow = isBoosting
            ? '0 0 12px #ff007f'
            : '0 0 6px rgba(255, 136, 0, 0.5)';
    }

    // Drift Overlay alerts
    if (comboVal) {
        if (isDrifting && driftPoints > 0) {
            comboVal.innerHTML = `<span class="drift-txt">DRIFTING!</span> +${driftPoints} <span class="mult-txt">x${driftMult}</span>`;
            comboVal.style.opacity = 1;
            comboVal.classList.add('pulse');
        } else {
            comboVal.style.opacity = 0;
            comboVal.classList.remove('pulse');
        }
    }
}

/**
 * Accumulates drift score in HUD
 */
export function updateHUDScore(totalScore) {
    if (scoreVal) {
        scoreVal.textContent = totalScore.toLocaleString();
    }
}

export function updateDistanceHUD(meters) {
    if (distanceVal) {
        distanceVal.textContent = (meters / 1000).toFixed(2) + ' km';
    }
}

/**
 * Visual impact warning for collisions
 */
export function flashDamageIndicator() {
    const splash = document.createElement('div');
    splash.style.position = 'fixed';
    splash.style.top = 0;
    splash.style.left = 0;
    splash.style.width = '100vw';
    splash.style.height = '100vh';
    splash.style.background = 'rgba(255, 0, 60, 0.28)';
    splash.style.pointerEvents = 'none';
    splash.style.zIndex = '9999';
    splash.style.transition = 'opacity 0.25s ease-out';
    document.body.appendChild(splash);

    setTimeout(() => {
        splash.style.opacity = 0;
        setTimeout(() => splash.remove(), 250);
    }, 50);
}

/**
 * Near miss message popup with dynamic points and streak badge
 */
export function showNearMissCombo(points = 150, label = 'NEAR MISS!', streak = 1) {
    const popup = document.createElement('div');
    popup.className = 'near-miss-popup';
    const streakTxt = streak > 1 ? ` (x${streak} STREAK)` : '';
    popup.textContent = `+${points} ${label}${streakTxt} ⚡`;
    document.body.appendChild(popup);

    setTimeout(() => {
        popup.remove();
    }, 1100);
}
