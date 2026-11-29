// [TRACE: ARCHITECTURE.md]
/**
 * Underglow presets — vehicle-agnostic colour and animation tables.
 * Index 0 must stay OFF: UI cycling and tests treat it as the disabled state.
 */

export const UNDERGLOW_COLORS = [
    { name: 'OFF', hex: 0x000000, intensity: 0.0, opacity: 0.0 },
    { name: 'Neon Cyan', hex: 0x00ffcc, intensity: 1.6, opacity: 0.9 },
    { name: 'Hot Pink', hex: 0xff007f, intensity: 1.6, opacity: 0.9 },
    { name: 'Lime Green', hex: 0x39ff14, intensity: 1.5, opacity: 0.85 },
    { name: 'Amber Glow', hex: 0xffaa00, intensity: 1.5, opacity: 0.85 },
    { name: 'Ice Blue', hex: 0x3a8dff, intensity: 1.8, opacity: 0.95 },
    { name: 'Ultra Violet', hex: 0x8a2bff, intensity: 1.9, opacity: 1.0 },
    { name: 'Race Red', hex: 0xff1a1a, intensity: 1.6, opacity: 0.9 },
    { name: 'Pure White', hex: 0xe8f0ff, intensity: 1.3, opacity: 0.7 }
];

/** Shader mode ids — keep in sync with MODE_* constants in glowShader.js. */
export const UNDERGLOW_MODES = [
    { name: 'Static', id: 0 },
    { name: 'Breathe', id: 1 },
    { name: 'Chase', id: 2 },
    { name: 'Rainbow', id: 3 }
];
