// [TRACE: ui.js]
/** Garage underglow controls: colour cycle (with live swatch) and animation mode. */

import {
    setUnderglow, setUnderglowMode, UNDERGLOW_COLORS, UNDERGLOW_MODES,
    activeUnderglowIndex, activeUnderglowMode
} from '../car.js';

const MODE_ICONS = ['✨', '🌬️', '🔁', '🌈'];

const hexCss = (hex) => `#${hex.toString(16).padStart(6, '0')}`;

export function syncUnderglowControls() {
    const cfg = UNDERGLOW_COLORS[activeUnderglowIndex];
    const on = activeUnderglowIndex !== 0;
    const swatch = document.getElementById('underglowSwatch');
    const modeIdx = activeUnderglowMode;
    document.getElementById('underglowName').textContent = cfg.name;
    document.getElementById('underglowBtn').setAttribute('aria-pressed', String(on));
    swatch.style.background = on ? hexCss(cfg.hex) : '';
    swatch.style.boxShadow = on ? `0 0 8px ${hexCss(cfg.hex)}` : '';
    const modeBtn = document.getElementById('underglowModeBtn');
    modeBtn.disabled = !on;
    modeBtn.textContent = `${MODE_ICONS[modeIdx] || '✨'} ${UNDERGLOW_MODES[modeIdx].name}`;
}

export function initUnderglowControls(onChange) {
    document.getElementById('underglowBtn').addEventListener('click', () => {
        setUnderglow(activeUnderglowIndex + 1);
        syncUnderglowControls();
        onChange?.(activeUnderglowIndex, activeUnderglowMode);
    });
    document.getElementById('underglowModeBtn').addEventListener('click', () => {
        setUnderglowMode(activeUnderglowMode + 1);
        syncUnderglowControls();
        onChange?.(activeUnderglowIndex, activeUnderglowMode);
    });
    syncUnderglowControls();
}
