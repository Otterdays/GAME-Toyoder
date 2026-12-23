// [TRACE: ROADMAP.md]
/**
 * Settings Panel — DOM wiring for js/settings.js, plus the subscriber that
 * applies settings to the renderer (engine.js) and world streaming (environment.js).
 * Opened from both the Main Menu and the Pause Menu.
 */

import {
    getSettings, updateSettings, resetSettings, subscribeSettings,
    VIEW_DISTANCES, SCENERY_LEVELS, WEATHER_MODES
} from '../settings.js';
import {
    setViewDistance, setFogScale, setShadowsEnabled, setRenderScale, setWeatherRain,
    TIME_MODES, getCurrentTimeKey
} from '../engine.js';
import { setWorldDetail, setBackdropReach, setRoadWetness } from '../environment.js';
import { setWetRoad } from '../physics.js';
import { setRainActive } from '../vfx/rain.js';
import { setRainAmbience } from '../audio.js';
import { applyTimeOfDay, onTimeOfDayChange, TIME_ORDER } from '../ui.js';

const CHUNK_SIZE = 120;
const TIME_LABELS = { DAY: 'Day', DUSK: 'Dusk', NIGHT: 'Night', DAWN: 'Dawn' };
const $ = (id) => document.getElementById(id);

let onCloseCb = null;
let fpsVisible = false;

function buildSegmented(containerId, options, onPick) {
    const box = $(containerId);
    box.innerHTML = '';
    for (const [key, label] of options) {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.key = key;
        b.textContent = label;
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', () => onPick(key));
        box.appendChild(b);
    }
}

function syncSegmented(containerId, activeKey) {
    for (const b of $(containerId).children) {
        b.setAttribute('aria-pressed', String(b.dataset.key === activeKey));
    }
}

function applyToSystems(s) {
    const vd = VIEW_DISTANCES[s.viewDistance];
    setViewDistance(vd.cameraFar, vd.chunksAhead * CHUNK_SIZE);
    setFogScale(s.fog);
    setShadowsEnabled(s.shadows);
    setRenderScale(s.renderScale);
    setWorldDetail(vd.chunksAhead, SCENERY_LEVELS[s.scenery].density);
    // Ranges reach past the streamed terrain but stay inside the far plane
    setBackdropReach(Math.min(vd.chunksAhead * CHUNK_SIZE + 400, vd.cameraFar * 0.85));
    const isRain = s.weather === 'rain';
    setRainActive(isRain);
    setWetRoad(isRain);
    setRoadWetness(isRain);
    setWeatherRain(isRain);
    if (!isRain) setRainAmbience(false);
    const weatherBtn = $('weatherBtn');
    if (weatherBtn) {
        weatherBtn.textContent = isRain ? '🌧️ Weather: Rain' : '☀️ Weather: Dry';
        weatherBtn.setAttribute('aria-pressed', String(isRain));
    }
    fpsVisible = s.showFps;
    $('fpsMeter').style.display = s.showFps ? 'block' : 'none';
}

function syncControls(s) {
    syncSegmented('setViewDistance', s.viewDistance);
    syncSegmented('setScenery', s.scenery);
    syncSegmented('setWeather', s.weather);
    $('setFog').value = s.fog;
    $('setFogOut').textContent = `${s.fog}%`;
    $('setRenderScale').value = s.renderScale;
    $('setRenderScaleOut').textContent = `${s.renderScale}%`;
    $('setShadows').checked = s.shadows;
    $('setFps').checked = s.showFps;
}

function wireInputs() {
    buildSegmented('setViewDistance',
        Object.entries(VIEW_DISTANCES).map(([k, v]) => [k, v.label]),
        (k) => updateSettings({ viewDistance: k }));
    buildSegmented('setScenery',
        Object.entries(SCENERY_LEVELS).map(([k, v]) => [k, v.label]),
        (k) => updateSettings({ scenery: k }));
    buildSegmented('setWeather',
        Object.entries(WEATHER_MODES).map(([k, v]) => [k, v.label]),
        (k) => updateSettings({ weather: k }));
    buildSegmented('setTime',
        TIME_ORDER.map((k) => [k, TIME_LABELS[k] || TIME_MODES[k].name]),
        (k) => applyTimeOfDay(k));
    syncSegmented('setTime', getCurrentTimeKey());
    onTimeOfDayChange((k) => syncSegmented('setTime', k));

    // Live label while dragging, commit (persist + apply) on change
    $('setFog').addEventListener('input', (e) => {
        $('setFogOut').textContent = `${e.target.value}%`;
        setFogScale(Number(e.target.value));
    });
    $('setFog').addEventListener('change', (e) => updateSettings({ fog: Number(e.target.value) }));
    $('setRenderScale').addEventListener('input', (e) => {
        $('setRenderScaleOut').textContent = `${e.target.value}%`;
    });
    $('setRenderScale').addEventListener('change',
        (e) => updateSettings({ renderScale: Number(e.target.value) }));
    $('setShadows').addEventListener('change',
        (e) => updateSettings({ shadows: e.target.checked }));
    $('setFps').addEventListener('change', (e) => updateSettings({ showFps: e.target.checked }));
    $('setResetBtn').addEventListener('click', () => resetSettings());
    $('setCloseBtn').addEventListener('click', () => closeSettings());
}

export function initSettingsPanel() {
    wireInputs();
    subscribeSettings((s) => {
        applyToSystems(s);
        syncControls(s);
    });
}

export function openSettings(onClose) {
    onCloseCb = onClose || null;
    syncControls(getSettings());
    $('settingsPanel').style.display = 'block';
}

export function closeSettings() {
    $('settingsPanel').style.display = 'none';
    const cb = onCloseCb;
    onCloseCb = null;
    cb?.();
}

export function isSettingsOpen() {
    return $('settingsPanel').style.display === 'block';
}

// --- FPS meter (sampled twice a second to stay cheap) ---
let fpsFrames = 0;
let fpsTime = 0;

export function tickFps(dt) {
    if (!fpsVisible) return;
    fpsFrames++;
    fpsTime += dt;
    if (fpsTime >= 0.5) {
        $('fpsMeter').textContent = `${Math.round(fpsFrames / fpsTime)} FPS`;
        fpsFrames = 0;
        fpsTime = 0;
    }
}
