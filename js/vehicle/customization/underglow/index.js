// [TRACE: ARCHITECTURE.md]
/**
 * Underglow customization facade — owns the user's colour/mode selection and
 * applies it to whichever vehicle kit is mounted. Selection survives a car
 * swap: mounting a new kit re-applies the current state.
 */

import { UNDERGLOW_COLORS, UNDERGLOW_MODES } from './presets.js';
import { createUnderglowKit } from './underglowKit.js';

export { UNDERGLOW_COLORS, UNDERGLOW_MODES };

export let activeUnderglowIndex = 0;
export let activeUnderglowMode = 0;

let kit = null;

const wrap = (i, n) => ((i % n) + n) % n;

function applyState() {
    if (!kit) return;
    kit.apply(UNDERGLOW_COLORS[activeUnderglowIndex]);
    kit.update(kit.uniforms.uTime.value, UNDERGLOW_MODES[activeUnderglowMode].id);
}

/**
 * Builds and mounts the kit for a vehicle. groundParent carries the floor pool
 * and fill lights (follows the chassis); bodyParent carries the LED strips
 * (follows ride height).
 */
export function mountUnderglow(groundParent, bodyParent, layout) {
    if (kit) kit.dispose();
    kit = createUnderglowKit(layout);
    kit.attach(groundParent, bodyParent);
    applyState();
    return kit;
}

export function unmountUnderglow() {
    if (kit) kit.dispose();
    kit = null;
}

export function setUnderglow(index) {
    activeUnderglowIndex = wrap(index, UNDERGLOW_COLORS.length);
    applyState();
}

export function setUnderglowMode(index) {
    activeUnderglowMode = wrap(index, UNDERGLOW_MODES.length);
    applyState();
}

/** Per-frame tick; cheap no-op while OFF. */
export function updateUnderglow(t) {
    if (!kit || activeUnderglowIndex === 0) return;
    kit.update(t, UNDERGLOW_MODES[activeUnderglowMode].id);
}

export function getUnderglowKit() {
    return kit;
}
