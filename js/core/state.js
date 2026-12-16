// [TRACE: ROADMAP.md]
/**
 * Game State — single source of truth for the app mode and run flags.
 * Zero dependencies. Transitions (DOM, scene, audio side effects) live in
 * gameplay/modes.js; this module only holds and names the state.
 */

export const MODES = Object.freeze({
    MENU: 'MENU',          // landing menu, car on turntable
    GARAGE: 'GARAGE',      // View Garage & Tuning (orbit camera)
    DRIVE: 'DRIVE',        // Free Roam or Time Trial
    GAME_OVER: 'GAME_OVER' // time trial ended; turntable idle behind the panel
});

export const TIME_TRIAL_SECONDS = 45.0;

export const game = {
    mode: MODES.MENU,
    paused: false,
    timeTrial: false,
    timeTrialActive: false,
    timeRemaining: TIME_TRIAL_SECONDS,
    hazards: false,
    garageRevActive: false,
    garageRevBlipTimer: 0,
    garageRevRpm: 0.14,
    runDistanceM: 0,
    runTopSpeedKmh: 0,
    nearMissStreak: 0,
    nearMissStreakTimer: 0
};

export const isDriving = () => game.mode === MODES.DRIVE;
export const isGarage = () => game.mode === MODES.GARAGE;
