// [TRACE: audio.js]
/**
 * Synthesized Web Audio API Sound Engine
 * Dual-oscillator V6 engine growl, dynamic tire screech, dual-tone horn,
 * impact/near-miss SFX, and procedural Synthwave Radio loop.
 */

let audioCtx = null;
let engineOsc = null;
let engineOsc2 = null; // Fifth harmonic for V6 character
let engineFilter = null;
let engineGain = null;

let screechOsc = null;
let screechFilter = null;
let screechGain = null;

// Horn nodes
let hornGain = null;
let hornOsc1 = null;
let hornOsc2 = null;

// Procedural Radio state
let radioEnabled = false;
let radioInterval = null;
const radioTempo = 115; // BPM
let radioStep = 0;

const synthScale = [110.00, 130.81, 146.83, 164.81, 196.00, 220.00, 261.63, 293.66];

function initContext() {
    if (!audioCtx) {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtor) return;
        audioCtx = new AudioCtor();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
    }
}

/**
 * Initializes the dual-oscillator V6 engine synthesizer
 */
export function startEngineSound() {
    initContext();
    if (!audioCtx || engineOsc) return;

    engineFilter = audioCtx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.Q.setValueAtTime(2.2, audioCtx.currentTime);
    engineFilter.frequency.setValueAtTime(190, audioCtx.currentTime);

    engineGain = audioCtx.createGain();
    engineGain.gain.setValueAtTime(0.0, audioCtx.currentTime);

    engineOsc = audioCtx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.setValueAtTime(42, audioCtx.currentTime);

    engineOsc2 = audioCtx.createOscillator();
    engineOsc2.type = 'triangle';
    engineOsc2.frequency.setValueAtTime(63, audioCtx.currentTime);

    const osc2Gain = audioCtx.createGain();
    osc2Gain.gain.setValueAtTime(0.55, audioCtx.currentTime);

    engineOsc.connect(engineFilter);
    engineOsc2.connect(osc2Gain);
    osc2Gain.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(audioCtx.destination);

    engineOsc.start();
    engineOsc2.start();

    engineGain.gain.linearRampToValueAtTime(0.16, audioCtx.currentTime + 0.25);
}

/**
 * Stop/mute engine sound
 */
export function stopEngineSound() {
    if (!engineGain || !audioCtx) return;
    const g = engineGain;
    const o1 = engineOsc;
    const o2 = engineOsc2;
    engineOsc = null;
    engineOsc2 = null;
    engineGain = null;
    engineFilter = null;

    g.gain.cancelScheduledValues(audioCtx.currentTime);
    g.gain.linearRampToValueAtTime(0.0, audioCtx.currentTime + 0.18);
    setTimeout(() => {
        try { o1?.stop(); o2?.stop(); } catch (_) {}
    }, 220);
}

/**
 * Updates engine sound pitch/filter/volume based on RPM, throttle load, and boost
 */
export function updateEngineSound(rpmRatio, loadRatio, isBoosting = false, shiftPulse = 0) {
    if (!audioCtx || !engineOsc || !engineGain) return;
    const now = audioCtx.currentTime;

    const shiftDip = 1.0 - shiftPulse * 0.14;
    const pitch = (38 + rpmRatio * 105 + (isBoosting ? 18 : 0)) * shiftDip;
    engineOsc.frequency.setTargetAtTime(pitch, now, 0.045);
    if (engineOsc2) {
        engineOsc2.frequency.setTargetAtTime(pitch * 1.5, now, 0.045);
    }

    const filterFreq = 150 + rpmRatio * 480 + loadRatio * 160 + (isBoosting ? 240 : 0);
    engineFilter.frequency.setTargetAtTime(filterFreq, now, 0.06);

    const targetVol = 0.10 + loadRatio * 0.10 + (isBoosting ? 0.05 : 0);
    engineGain.gain.setTargetAtTime(targetVol, now, 0.05);
}

/**
 * Start/stop or modulate drift tire screech sound
 */
export function setScreech(active, intensity = 1.0) {
    if (!active) {
        if (!screechOsc || !audioCtx) return;
        const g = screechGain;
        const o = screechOsc;
        screechOsc = null;
        screechFilter = null;
        screechGain = null;
        g.gain.linearRampToValueAtTime(0.0, audioCtx.currentTime + 0.08);
        setTimeout(() => {
            try { o.stop(); } catch (_) {}
        }, 100);
        return;
    }

    initContext();
    if (!audioCtx) return;
    const clamped = Math.max(0.2, Math.min(1.0, intensity));

    if (!screechOsc) {
        screechGain = audioCtx.createGain();
        screechGain.gain.setValueAtTime(0.0, audioCtx.currentTime);

        screechFilter = audioCtx.createBiquadFilter();
        screechFilter.type = 'bandpass';
        screechFilter.Q.setValueAtTime(4.0, audioCtx.currentTime);
        screechFilter.frequency.setValueAtTime(980, audioCtx.currentTime);

        screechOsc = audioCtx.createOscillator();
        screechOsc.type = 'sawtooth';
        screechOsc.frequency.setValueAtTime(840, audioCtx.currentTime);

        screechOsc.connect(screechFilter);
        screechFilter.connect(screechGain);
        screechGain.connect(audioCtx.destination);
        screechOsc.start();
    }

    const now = audioCtx.currentTime;
    screechGain.gain.setTargetAtTime(0.025 + clamped * 0.035, now, 0.04);
    screechOsc.frequency.setTargetAtTime(760 + clamped * 220, now, 0.05);
    screechFilter.frequency.setTargetAtTime(880 + clamped * 320, now, 0.05);
}

/**
 * Short impact thud on cone hit or guardrail scrape
 */
export function playCollisionSound(strength = 1.0) {
    initContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140 * strength, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.14);

    gain.gain.setValueAtTime(Math.min(0.28, 0.16 * strength), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
}

/**
 * Crisp two-tone chime on near-miss bonus
 */
export function playNearMissSound() {
    initContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    [587.33, 880.0].forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        const start = now + idx * 0.055;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.09, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + 0.17);
    });
}

/**
 * Start the RAV4's classic dual-tone horn
 */
export function startHorn() {
    initContext();
    if (!audioCtx || hornOsc1) return;

    hornGain = audioCtx.createGain();
    hornGain.gain.setValueAtTime(0.26, audioCtx.currentTime);

    hornOsc1 = audioCtx.createOscillator();
    hornOsc1.type = 'sawtooth';
    hornOsc1.frequency.setValueAtTime(415, audioCtx.currentTime);

    hornOsc2 = audioCtx.createOscillator();
    hornOsc2.type = 'sawtooth';
    hornOsc2.frequency.setValueAtTime(466, audioCtx.currentTime);

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1500, audioCtx.currentTime);

    hornOsc1.connect(filter);
    hornOsc2.connect(filter);
    filter.connect(hornGain);
    hornGain.connect(audioCtx.destination);

    hornOsc1.start();
    hornOsc2.start();
}

/**
 * Release the horn
 */
export function stopHorn() {
    if (!hornOsc1 || !audioCtx) return;
    const g = hornGain;
    const o1 = hornOsc1;
    const o2 = hornOsc2;
    hornOsc1 = null;
    hornOsc2 = null;

    g.gain.linearRampToValueAtTime(0.0, audioCtx.currentTime + 0.05);
    setTimeout(() => {
        try { o1.stop(); o2.stop(); } catch (_) {}
    }, 80);
}

function playSynthNote(freq, dur, type = 'triangle', vol = 0.05) {
    if (!audioCtx || audioCtx.state === 'suspended') return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
}

function radioSequenceStep() {
    const step16 = radioStep % 16;
    const bassNotes = [
        synthScale[0], synthScale[0], synthScale[0], synthScale[0],
        synthScale[2], synthScale[2], synthScale[2], synthScale[2],
        synthScale[3], synthScale[3], synthScale[3], synthScale[3],
        synthScale[1], synthScale[1], synthScale[1], synthScale[1]
    ];
    const bassFreq = bassNotes[Math.floor(radioStep / 4) % bassNotes.length];

    if (step16 % 2 === 0) {
        playSynthNote(bassFreq * 0.5, 0.35, 'sawtooth', 0.08);
    }
    if (step16 % 4 === 0 || step16 % 4 === 3) {
        const melIdx = (radioStep * 3) % synthScale.length;
        const melodyFreq = synthScale[melIdx] * (step16 > 8 ? 2.0 : 1.0);
        playSynthNote(melodyFreq, 0.45, 'triangle', 0.06);
    }
    if (step16 === 4 || step16 === 12) {
        playSynthNote(220, 0.15, 'sawtooth', 0.03);
    }
    radioStep++;
}

export function toggleRadio(forceState) {
    initContext();
    radioEnabled = forceState !== undefined ? forceState : !radioEnabled;

    if (radioEnabled) {
        if (radioInterval) clearInterval(radioInterval);
        radioStep = 0;
        const stepDur = (60 / radioTempo) / 2;
        radioInterval = setInterval(radioSequenceStep, stepDur * 1000);
    } else if (radioInterval) {
        clearInterval(radioInterval);
        radioInterval = null;
    }
    return radioEnabled;
}
