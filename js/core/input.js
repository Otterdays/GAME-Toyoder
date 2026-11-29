// [TRACE: ROADMAP.md]
/**
 * Unified Input Manager (Keyboard + Gamepad)
 * Normalizes WASD/Arrows, prevents page scroll & repeat-strobing,
 * clears stuck keys on window blur, and polls standard gamepads.
 */

const keys = Object.create(null);
const PREVENT_KEYS = new Set([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
const GAMEPAD_DEADZONE = 0.12;

let isDriveActive = () => false;
let actionCallbacks = {};

export function clearInputs() {
    for (const k of Object.keys(keys)) {
        keys[k] = false;
    }
    actionCallbacks.onHornStop?.();
}

export function initInput(callbacks, isDriveModeFn) {
    actionCallbacks = callbacks || {};
    isDriveActive = isDriveModeFn || (() => false);

    window.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase();
        if (isDriveActive() && PREVENT_KEYS.has(key)) {
            e.preventDefault();
        }
        keys[key] = true;

        if (e.repeat) return;

        if (key === 'escape') actionCallbacks.onEscape?.();
        if (key === 'p' && isDriveActive()) actionCallbacks.onPause?.();
        if (key === 'h' && isDriveActive()) actionCallbacks.onHeadlights?.();
        if (key === 'c' && isDriveActive()) actionCallbacks.onCycleCamera?.();
        if (key === 'r' && isDriveActive()) actionCallbacks.onResetCar?.();
        if (key === 'f') actionCallbacks.onHazards?.();
        if (key === 'b') actionCallbacks.onHornStart?.();
    });

    window.addEventListener('keyup', (e) => {
        const key = e.key.toLowerCase();
        keys[key] = false;
        if (key === 'b') actionCallbacks.onHornStop?.();
    });

    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) clearInputs();
    });
}

function readGamepad() {
    if (!navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    for (const pad of pads) {
        if (pad && pad.connected) return pad;
    }
    return null;
}

/**
 * Returns normalized driving controls:
 * throttle: 0..1, brake: 0..1, steer: -1..+1 (+1 left, -1 right),
 * handbrake: boolean, boost: boolean
 */
export function getDriveInput() {
    let throttle = (keys['w'] || keys['arrowup']) ? 1 : 0;
    let brake = (keys['s'] || keys['arrowdown']) ? 1 : 0;
    let steer = 0;
    if (keys['a'] || keys['arrowleft']) steer += 1;
    if (keys['d'] || keys['arrowright']) steer -= 1;
    let handbrake = Boolean(keys[' ']);
    let boost = Boolean(keys['shift']);

    const pad = readGamepad();
    if (pad) {
        const axisX = pad.axes[0] || 0;
        if (Math.abs(axisX) > GAMEPAD_DEADZONE) {
            const norm = (Math.abs(axisX) - GAMEPAD_DEADZONE) / (1 - GAMEPAD_DEADZONE);
            steer = -Math.sign(axisX) * Math.min(1, norm);
        }
        const r2 = pad.buttons[7]?.value || (pad.buttons[0]?.pressed ? 1 : 0);
        const l2 = pad.buttons[6]?.value || (pad.buttons[1]?.pressed ? 1 : 0);
        if (r2 > 0.05) throttle = Math.max(throttle, r2);
        if (l2 > 0.05) brake = Math.max(brake, l2);
        if (pad.buttons[2]?.pressed || pad.buttons[4]?.pressed) handbrake = true;
        if (pad.buttons[3]?.pressed || pad.buttons[5]?.pressed) boost = true;
    }

    return { throttle, brake, steer, handbrake, boost };
}
