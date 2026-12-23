// [TRACE: ROADMAP.md]
/**
 * Graphics & World Settings Store
 * Single source of truth for user-tunable settings, persisted to localStorage.
 * Consumers subscribe; this module owns no Three.js state.
 */

const STORAGE_KEY = 'toyoder.settings.v1';

// NOTE: chunksAhead × 120m chunk = streamed distance; cameraFar must exceed it plus sky dome.
export const VIEW_DISTANCES = {
    near: { label: 'Near', chunksAhead: 4, cameraFar: 900 },
    far: { label: 'Far', chunksAhead: 7, cameraFar: 1400 },
    ultra: { label: 'Ultra', chunksAhead: 10, cameraFar: 1900 }
};

export const SCENERY_LEVELS = {
    low: { label: 'Low', density: 0.4 },
    medium: { label: 'Medium', density: 0.7 },
    high: { label: 'High', density: 1.0 }
};

export const WEATHER_MODES = {
    dry: { label: 'Dry' },
    rain: { label: 'Rain' }
};

export const DEFAULTS = Object.freeze({
    viewDistance: 'far',
    fog: 30,            // percent of the time-of-day base fog density
    scenery: 'high',
    weather: 'dry',
    shadows: true,
    renderScale: 100,   // percent of device pixel ratio (capped at 2)
    showFps: false
});

const state = { ...DEFAULTS };
const listeners = new Set();

function sanitize(raw) {
    const s = { ...DEFAULTS };
    if (!raw || typeof raw !== 'object') return s;
    if (VIEW_DISTANCES[raw.viewDistance]) s.viewDistance = raw.viewDistance;
    if (SCENERY_LEVELS[raw.scenery]) s.scenery = raw.scenery;
    if (WEATHER_MODES[raw.weather]) s.weather = raw.weather;
    if (Number.isFinite(raw.fog)) s.fog = Math.min(100, Math.max(0, raw.fog));
    if (Number.isFinite(raw.renderScale)) {
        s.renderScale = Math.min(100, Math.max(50, raw.renderScale));
    }
    if (typeof raw.shadows === 'boolean') s.shadows = raw.shadows;
    if (typeof raw.showFps === 'boolean') s.showFps = raw.showFps;
    return s;
}

function load() {
    try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        Object.assign(state, sanitize(raw));
    } catch (err) {
        // NOTE: private mode / corrupt JSON — fall back to defaults, never crash boot.
        console.warn('[settings] load failed, using defaults', err);
    }
}

function save() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
        console.warn('[settings] save failed', err);
    }
}

export function getSettings() {
    return { ...state };
}

export function updateSettings(patch) {
    Object.assign(state, sanitize({ ...state, ...patch }));
    save();
    for (const fn of listeners) fn(getSettings());
}

export function resetSettings() {
    updateSettings({ ...DEFAULTS });
}

/** Calls fn immediately with current settings, then on every change. */
export function subscribeSettings(fn) {
    listeners.add(fn);
    fn(getSettings());
    return () => listeners.delete(fn);
}

load();
