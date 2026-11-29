// [TRACE: ui.js]
/**
 * User Interface & HUD Module
 * Manages glassmorphic HUD gauges, customization menus, drift combos,
 * and time-of-day selectors.
 */

import { setPaint, setSuspension, setWindowTint, toggleAccessories, toggleLeftDoor, toggleRightDoor, toggleBackDoor, toggleRearLeftDoor, toggleRearRightDoor, closeAllDoors, doorStateL, doorStateR, doorStateB, doorStateRL, doorStateRR, setWheelStyle, WHEEL_STYLE_NAMES, activeWheelStyle } from './car.js';
import { initUnderglowControls } from './ui/underglowControls.js';
import { setTimeOfDay, getTimeModeName } from './engine.js';
import { toggleRadio } from './audio.js';

// Elements Cache
const speedValue = document.getElementById('speedValue');
const rpmBar = document.getElementById('rpmBar');
const boostBar = document.getElementById('boostBar');
const gearVal = document.getElementById('gearVal');
const timeBadge = document.getElementById('timeBadge');
const scoreVal = document.getElementById('scoreVal');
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
    });

    document.getElementById('wheelStyleBtn').addEventListener('click', () => {
        const nextStyle = (activeWheelStyle + 1) % WHEEL_STYLE_NAMES.length;
        setWheelStyle(nextStyle);
        document.getElementById('wheelStyleBtn').textContent = `🛞 Wheel Style: ${WHEEL_STYLE_NAMES[nextStyle]}`;
    });

    document.getElementById('suspensionSlider').addEventListener('input', (e) => {
        const height = parseFloat(e.target.value);
        setSuspension(height);
    });

    document.getElementById('tintSlider').addEventListener('input', (e) => {
        const tint = parseFloat(e.target.value);
        setWindowTint(tint);
    });

    initUnderglowControls();

    const checkRack = document.getElementById('checkRack');
    const checkTire = document.getElementById('checkTire');
    const updateAcc = () => toggleAccessories(checkTire.checked, checkRack.checked);
    checkRack.addEventListener('change', updateAcc);
    checkTire.addEventListener('change', updateAcc);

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
}

export const TIME_ORDER = ['DAY', 'DUSK', 'NIGHT', 'DAWN'];
const timeListeners = new Set();

/** Single entry point for time-of-day changes; keeps garage button + HUD badge in sync. */
export function applyTimeOfDay(key) {
    setTimeOfDay(key);
    const btn = document.getElementById('timeBtn');
    btn.setAttribute('data-time', key);
    btn.textContent = `🌅 Vibe: ${getTimeModeName()}`;
    timeBadge.textContent = getTimeModeName();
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
 * Near miss message popup
 */
export function showNearMissCombo() {
    const popup = document.createElement('div');
    popup.className = 'near-miss-popup';
    popup.textContent = '+150 NEAR MISS! ⚡';
    document.body.appendChild(popup);

    setTimeout(() => {
        popup.remove();
    }, 1100);
}
