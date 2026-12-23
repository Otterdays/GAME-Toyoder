// [TRACE: audio.js]
/**
 * Synthesized Web Audio API Sound Engine
 * Dual-oscillator V6 engine growl, dynamic tire screech, dual-tone horn,
 * impact/near-miss SFX, and procedural Synthwave Radio loop.
 */

let audioCtx = null;
let engineOsc = null;
let engineOsc2 = null; // 1.5x fifth harmonic (V6 uneven-bank growl)
let engineOsc3 = null; // 2.0x octave harmonic (midrange presence on laptop speakers)
let intakeNoise = null;
let intakeFilter = null;
let intakeGain = null;
let engineFilter = null;
let engineGain = null;
let lastEnginePitch = 0;

let screechOsc = null;
let screechFilter = null;
let screechGain = null;

// Ambient rain bed nodes
let rainNoise = null;
let rainFilter = null;
let rainGain = null;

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

function makeDriveCurve(amount = 18) {
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
        const x = (i * 2) / n - 1;
        curve[i] = ((Math.PI + amount) * x) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
}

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

/** Resume Web Audio on first user interaction so engine/rev never start muted. */
export function unlockAudio() {
    initContext();
}

/**
 * Initializes the multi-layer 3.5L V6 engine synthesizer (3 harmonics + intake roar)
 */
export function startEngineSound() {
    initContext();
    if (!audioCtx || engineOsc) return;
    const now = audioCtx.currentTime;

    const shaper = audioCtx.createWaveShaper();
    shaper.curve = makeDriveCurve(16);
    shaper.oversample = '2x';

    engineFilter = audioCtx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.Q.setValueAtTime(2.6, now);
    engineFilter.frequency.setValueAtTime(340, now);

    engineGain = audioCtx.createGain();
    engineGain.gain.setValueAtTime(0.001, now);

    engineOsc = audioCtx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.setValueAtTime(62, now);

    engineOsc2 = audioCtx.createOscillator();
    engineOsc2.type = 'sawtooth';
    engineOsc2.detune.setValueAtTime(6, now);
    engineOsc2.frequency.setValueAtTime(93, now);

    engineOsc3 = audioCtx.createOscillator();
    engineOsc3.type = 'triangle';
    engineOsc3.frequency.setValueAtTime(124, now);

    const osc2Gain = audioCtx.createGain();
    osc2Gain.gain.setValueAtTime(0.55, now);
    const osc3Gain = audioCtx.createGain();
    osc3Gain.gain.setValueAtTime(0.45, now);

    // Looping intake / exhaust air roar
    const bufLen = audioCtx.sampleRate;
    const noiseBuf = audioCtx.createBuffer(1, bufLen, audioCtx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;
    intakeNoise = audioCtx.createBufferSource();
    intakeNoise.buffer = noiseBuf;
    intakeNoise.loop = true;

    intakeFilter = audioCtx.createBiquadFilter();
    intakeFilter.type = 'bandpass';
    intakeFilter.Q.setValueAtTime(1.8, now);
    intakeFilter.frequency.setValueAtTime(380, now);

    intakeGain = audioCtx.createGain();
    intakeGain.gain.setValueAtTime(0.02, now);

    engineOsc.connect(shaper);
    engineOsc2.connect(osc2Gain);
    osc2Gain.connect(shaper);
    engineOsc3.connect(osc3Gain);
    osc3Gain.connect(shaper);
    shaper.connect(engineFilter);
    engineFilter.connect(engineGain);

    intakeNoise.connect(intakeFilter);
    intakeFilter.connect(intakeGain);
    intakeGain.connect(engineGain);
    engineGain.connect(audioCtx.destination);

    engineOsc.start(now);
    engineOsc2.start(now);
    engineOsc3.start(now);
    intakeNoise.start(now);

    lastEnginePitch = 62;
    engineGain.gain.setTargetAtTime(0.20, now, 0.08);
}

/**
 * Stop/mute engine sound
 */
export function stopEngineSound() {
    if (!engineGain || !audioCtx) return;
    const now = audioCtx.currentTime;
    const g = engineGain;
    const nodes = [engineOsc, engineOsc2, engineOsc3, intakeNoise];
    engineOsc = null;
    engineOsc2 = null;
    engineOsc3 = null;
    intakeNoise = null;
    intakeFilter = null;
    intakeGain = null;
    engineGain = null;
    engineFilter = null;
    lastEnginePitch = 0;

    g.gain.cancelScheduledValues(now);
    g.gain.setValueAtTime(Math.max(0.001, g.gain.value), now);
    g.gain.linearRampToValueAtTime(0.0, now + 0.18);
    setTimeout(() => {
        for (const n of nodes) {
            try { n?.stop(); } catch (_) {}
        }
    }, 220);
}

/**
 * Updates engine sound pitch/filter/volume based on RPM, throttle load, and boost
 */
export function updateEngineSound(rpmRatio, loadRatio, isBoosting = false, shiftPulse = 0) {
    if (!audioCtx || !engineOsc || !engineGain) return;
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const now = audioCtx.currentTime;
    const rpm = Math.max(0, Math.min(1.15, rpmRatio));
    const load = Math.max(0, Math.min(1.0, loadRatio));

    const shiftDip = 1.0 - shiftPulse * 0.14;
    const pitch = (56 + rpm * 210 + (isBoosting ? 28 : 0)) * shiftDip;
    lastEnginePitch = pitch;

    engineOsc.frequency.setTargetAtTime(pitch, now, 0.035);
    if (engineOsc2) engineOsc2.frequency.setTargetAtTime(pitch * 1.5, now, 0.035);
    if (engineOsc3) engineOsc3.frequency.setTargetAtTime(pitch * 2.0, now, 0.035);

    const filterFreq = 260 + rpm * 1250 + load * 420 + (isBoosting ? 480 : 0);
    engineFilter.frequency.setTargetAtTime(filterFreq, now, 0.045);

    if (intakeFilter && intakeGain) {
        intakeFilter.frequency.setTargetAtTime(320 + rpm * 1200, now, 0.05);
        const airVol = 0.015 + load * 0.11 + (isBoosting ? 0.07 : 0);
        intakeGain.gain.setTargetAtTime(airVol, now, 0.05);
    }

    const targetVol = 0.18 + load * 0.15 + rpm * 0.06 + (isBoosting ? 0.07 : 0);
    engineGain.gain.setTargetAtTime(targetVol, now, 0.04);
}

export function getAudioDebugState() {
    return {
        running: Boolean(engineOsc),
        contextState: audioCtx ? audioCtx.state : 'uninitialized',
        pitchHz: lastEnginePitch
    };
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
 * Start/stop or modulate soft procedural rain ambience (louder with highway speed)
 */
export function setRainAmbience(active, intensity = 0.5) {
    if (!active) {
        if (!rainNoise || !audioCtx) return;
        const g = rainGain;
        const n = rainNoise;
        rainNoise = null;
        rainFilter = null;
        rainGain = null;
        const now = audioCtx.currentTime;
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(Math.max(0.001, g.gain.value), now);
        g.gain.linearRampToValueAtTime(0.0, now + 0.25);
        setTimeout(() => {
            try { n.stop(); } catch (_) {}
        }, 280);
        return;
    }

    initContext();
    if (!audioCtx || audioCtx.state === 'suspended') return;
    const level = Math.max(0.2, Math.min(1.0, intensity));

    if (!rainNoise) {
        const len = audioCtx.sampleRate * 2;
        const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i++) {
            const white = Math.random() * 2 - 1;
            last = (last + 0.04 * white) / 1.04;
            data[i] = last * 2.2 + white * 0.16;
        }
        rainNoise = audioCtx.createBufferSource();
        rainNoise.buffer = buf;
        rainNoise.loop = true;

        rainFilter = audioCtx.createBiquadFilter();
        rainFilter.type = 'bandpass';
        rainFilter.Q.setValueAtTime(0.65, audioCtx.currentTime);
        rainFilter.frequency.setValueAtTime(1100, audioCtx.currentTime);

        rainGain = audioCtx.createGain();
        rainGain.gain.setValueAtTime(0.001, audioCtx.currentTime);

        rainNoise.connect(rainFilter);
        rainFilter.connect(rainGain);
        rainGain.connect(audioCtx.destination);
        rainNoise.start();
    }

    const now = audioCtx.currentTime;
    rainGain.gain.setTargetAtTime(0.025 + level * 0.04, now, 0.15);
    rainFilter.frequency.setTargetAtTime(950 + level * 650, now, 0.15);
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
 * Short V6 exhaust backfire pop on high-RPM lift-off or garage rev peak
 */
export function playExhaustPop(intensity = 1.0) {
    initContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const level = Math.max(0.3, Math.min(1.4, intensity));

    // Punchy sub-thump
    const osc = audioCtx.createOscillator();
    const oscGain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165 * level, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.075);
    oscGain.gain.setValueAtTime(0.16 * level, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(oscGain);
    oscGain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.09);

    // Filtered crackle burst
    const len = Math.floor(audioCtx.sampleRate * 0.055);
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = buf;
    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(620, now);
    bp.Q.setValueAtTime(1.6, now);
    const nGain = audioCtx.createGain();
    nGain.gain.setValueAtTime(0.14 * level, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(audioCtx.destination);
    noise.start(now);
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
