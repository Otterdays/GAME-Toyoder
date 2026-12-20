// [TRACE: ROADMAP.md]
/**
 * Profile & High Score Persistence
 * Saves garage customization and personal driving records to localStorage.
 * Zero Three.js or DOM dependencies so contract tests run cleanly.
 */

const STORAGE_KEY = 'toyoder.profile.v1';
const VALID_TIMES = new Set(['DAY', 'DUSK', 'NIGHT', 'DAWN']);

export const PROFILE_DEFAULTS = Object.freeze({
    garage: Object.freeze({
        paintIndex: 0,
        wheelStyle: 0,
        suspension: 0.11,
        tint: 0.55,
        spareTire: true,
        roofRack: true,
        underglowColor: 0,
        underglowMode: 0,
        timeOfDay: 'DAY'
    }),
    records: Object.freeze({
        bestFreeRoamScore: 0,
        bestTimeTrialScore: 0,
        bestDistanceM: 0,
        bestTopSpeedKmh: 0
    })
});

function clampInt(val, min, max, fallback) {
    if (!Number.isFinite(val)) return fallback;
    return Math.min(max, Math.max(min, Math.round(val)));
}

function clampFloat(val, min, max, fallback) {
    if (!Number.isFinite(val)) return fallback;
    return Math.min(max, Math.max(min, val));
}

function sanitizeGarage(raw) {
    const g = { ...PROFILE_DEFAULTS.garage };
    if (!raw || typeof raw !== 'object') return g;
    g.paintIndex = clampInt(raw.paintIndex, 0, 20, g.paintIndex);
    g.wheelStyle = clampInt(raw.wheelStyle, 0, 10, g.wheelStyle);
    g.suspension = clampFloat(raw.suspension, -0.15, 0.15, g.suspension);
    g.tint = clampFloat(raw.tint, 0.15, 0.95, g.tint);
    if (typeof raw.spareTire === 'boolean') g.spareTire = raw.spareTire;
    if (typeof raw.roofRack === 'boolean') g.roofRack = raw.roofRack;
    g.underglowColor = clampInt(raw.underglowColor, 0, 20, g.underglowColor);
    g.underglowMode = clampInt(raw.underglowMode, 0, 10, g.underglowMode);
    if (VALID_TIMES.has(raw.timeOfDay)) g.timeOfDay = raw.timeOfDay;
    return g;
}

function sanitizeRecords(raw) {
    const r = { ...PROFILE_DEFAULTS.records };
    if (!raw || typeof raw !== 'object') return r;
    r.bestFreeRoamScore = clampInt(raw.bestFreeRoamScore, 0, 1e9, 0);
    r.bestTimeTrialScore = clampInt(raw.bestTimeTrialScore, 0, 1e9, 0);
    r.bestDistanceM = clampInt(raw.bestDistanceM, 0, 1e9, 0);
    r.bestTopSpeedKmh = clampInt(raw.bestTopSpeedKmh, 0, 999, 0);
    return r;
}

const profile = {
    garage: { ...PROFILE_DEFAULTS.garage },
    records: { ...PROFILE_DEFAULTS.records }
};

function load() {
    try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        if (!raw || typeof raw !== 'object') return;
        profile.garage = sanitizeGarage(raw.garage);
        profile.records = sanitizeRecords(raw.records);
    } catch (err) {
        // NOTE: private mode / corrupt JSON — fall back to defaults, never crash boot.
        console.warn('[saveLoad] load failed, using defaults', err);
    }
}

function save() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch (err) {
        console.warn('[saveLoad] save failed', err);
    }
}

export function getProfile() {
    return {
        garage: { ...profile.garage },
        records: { ...profile.records }
    };
}

export function updateGarageProfile(patch) {
    profile.garage = sanitizeGarage({ ...profile.garage, ...patch });
    save();
    return { ...profile.garage };
}

/**
 * Compares a finished run against stored records and persists any new personal bests.
 */
export function recordRunStats({ isTimeTrial = false, score = 0, distanceM = 0, topSpeedKmh = 0 }) {
    const cleanScore = Math.max(0, Math.floor(score));
    const cleanDist = Math.max(0, Math.floor(distanceM));
    const cleanSpeed = Math.max(0, Math.round(topSpeedKmh));

    const scoreKey = isTimeTrial ? 'bestTimeTrialScore' : 'bestFreeRoamScore';
    const newBestScore = cleanScore > 0 && cleanScore > profile.records[scoreKey];
    const newBestDistance = cleanDist > 0 && cleanDist > profile.records.bestDistanceM;
    const newBestSpeed = cleanSpeed > 0 && cleanSpeed > profile.records.bestTopSpeedKmh;

    if (newBestScore) profile.records[scoreKey] = cleanScore;
    if (newBestDistance) profile.records.bestDistanceM = cleanDist;
    if (newBestSpeed) profile.records.bestTopSpeedKmh = cleanSpeed;

    if (newBestScore || newBestDistance || newBestSpeed) save();
    return {
        newBestScore,
        newBestDistance,
        newBestSpeed,
        records: { ...profile.records }
    };
}

export function resetProfile() {
    profile.garage = { ...PROFILE_DEFAULTS.garage };
    profile.records = { ...PROFILE_DEFAULTS.records };
    save();
    return getProfile();
}

load();
