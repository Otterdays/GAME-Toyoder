// [TRACE: physics.js]
/**
 * Arcade Physics & Drift Engine
 * Smooth speed-sensitive steering, V6 torque curve, brake-to-reverse gating,
 * momentum-based handbrake drifting, V6 Sport Boost, and 5-speed auto gearbox.
 */

// Physics Constants
const MAX_SPEED = 0.52;           // Normal top speed (~182 km/h)
const BOOST_MAX_SPEED = 0.64;     // V6 Sport Boost top speed (~224 km/h)
const REVERSE_MAX_SPEED = 0.18;   // Reverse cap (~63 km/h)
const BASE_ACCEL = 0.019;         // Low-end V6 launch torque
const BOOST_ACCEL_MULT = 1.45;    // Extra thrust while boosting
const BRAKE_FORCE = 0.036;        // Progressive disc braking
const ENGINE_DRAG = 0.0065;       // Coasting rolling + aero drag
const TURN_BASE = 0.052;          // Base yaw rate
const STEER_RESPONSE = 9.5;       // Keyboard turn-in smoothness
const STEER_RETURN = 12.0;        // Self-centering speed
const REVERSE_HOLD_DELAY = 0.18;  // Pause at 0 before engaging Reverse
const BOOST_DRAIN_RATE = 0.34;    // Full tank lasts ~3s
const BOOST_REGEN_RATE = 0.14;    // Passive recharge rate

// Exported State Variables
export let carSpeed = 0;
export let carAngle = 0;
export let driftActive = false;
export let driftMultiplier = 1;
export let driftScore = 0;
export let currentRpm = 900;
export let currentGear = 'D';
export let lateralG = 0;
export let boostEnergy = 1.0;     // 0.0 - 1.0
export let boostActive = false;
export let isBrakingState = false;
export let steerInput = 0;        // Smoothed -1..+1
export let slideAngle = 0;        // Drift slip angle (rad)
export let gearShiftPulse = 0;    // Brief 0..1 pulse on upshift

let reverseHoldTimer = 0;
let lastGearIndex = 0;
let driftHoldTimer = 0;
let driftDir = 0;
let wetRoad = false;

/** Toggle wet asphalt physics (reduced brake bite, wider/longer momentum drifts). */
export function setWetRoad(active) {
    wetRoad = Boolean(active);
}

export function isWetRoad() {
    return wetRoad;
}

// 2012 RAV4 V6 5-speed automatic ratios
const GEARS = [
    { maxSpeed: 0.12 }, // 1st
    { maxSpeed: 0.23 }, // 2nd
    { maxSpeed: 0.35 }, // 3rd
    { maxSpeed: 0.47 }, // 4th
    { maxSpeed: 0.68 }  // 5th (Overdrive / Boost)
];

/**
 * Reset physics state on drive mode start or car reset
 */
export function resetPhysics(startAngle = 0) {
    carSpeed = 0;
    carAngle = startAngle;
    slideAngle = 0;
    steerInput = 0;
    driftActive = false;
    driftScore = 0;
    driftMultiplier = 1;
    currentRpm = 900;
    currentGear = 'D';
    lateralG = 0;
    boostEnergy = 1.0;
    boostActive = false;
    isBrakingState = false;
    reverseHoldTimer = 0;
    lastGearIndex = 0;
    driftHoldTimer = 0;
    driftDir = 0;
    gearShiftPulse = 0;
}

/**
 * Apply external collision impact (cone hit or guardrail scrape)
 */
export function applyImpact(speedKeepRatio = 0.78, angleNudge = 0) {
    carSpeed *= speedKeepRatio;
    carAngle += angleNudge;
    slideAngle *= 0.5;
}

/**
 * Grant a small burst of boost energy (e.g. on near-miss or drift exit)
 */
export function addBoostEnergy(amount) {
    boostEnergy = Math.min(1.0, boostEnergy + amount);
}

/**
 * Step car physics using normalized input state (keyboard + optional gamepad)
 */
export function stepPhysics(input, dt) {
    const dt60 = dt * 60;
    const throttle = input.throttle || 0;
    const brake = input.brake || 0;
    const rawSteer = input.steer || 0; // +1 left, -1 right
    const handbrake = Boolean(input.handbrake);
    const wantsBoost = Boolean(input.boost) && throttle > 0.1 && carSpeed >= 0;

    // 1. V6 Sport Boost resource
    if (wantsBoost && boostEnergy > 0.04) {
        boostActive = true;
        boostEnergy = Math.max(0, boostEnergy - BOOST_DRAIN_RATE * dt);
    } else {
        boostActive = false;
        const regen = driftActive ? BOOST_REGEN_RATE * 2.2 : BOOST_REGEN_RATE;
        boostEnergy = Math.min(1.0, boostEnergy + regen * dt);
    }

    const activeMaxSpeed = boostActive ? BOOST_MAX_SPEED : MAX_SPEED;

    // 2. Throttle, Progressive Braking & Reverse Gating
    isBrakingState = false;
    if (brake > 0.05 && carSpeed > 0.01) {
        // Braking from forward motion (reduced bite on wet asphalt)
        isBrakingState = true;
        reverseHoldTimer = 0;
        const brakeGrip = wetRoad ? 0.72 : 1.0;
        carSpeed = Math.max(0, carSpeed - BRAKE_FORCE * brakeGrip * brake * dt60);
    } else if (throttle > 0.05) {
        reverseHoldTimer = 0;
        if (carSpeed < -0.01) {
            // Braking out of reverse
            isBrakingState = true;
            const brakeGrip = wetRoad ? 0.72 : 1.0;
            carSpeed = Math.min(0, carSpeed + BRAKE_FORCE * brakeGrip * throttle * dt60);
        } else {
            // V6 torque curve: punchy launch, tapers smoothly near top speed
            const speedRatio = Math.min(1, carSpeed / activeMaxSpeed);
            const torqueCurve = 1.15 - speedRatio * 0.65;
            const boostMult = boostActive ? BOOST_ACCEL_MULT : 1.0;
            carSpeed = Math.min(
                activeMaxSpeed,
                carSpeed + BASE_ACCEL * throttle * torqueCurve * boostMult * dt60
            );
        }
    } else if (brake > 0.05 && carSpeed <= 0.01) {
        // Brief pause at standstill before engaging Reverse
        reverseHoldTimer += dt;
        isBrakingState = true;
        if (reverseHoldTimer >= REVERSE_HOLD_DELAY || carSpeed < -0.005) {
            carSpeed = Math.max(
                -REVERSE_MAX_SPEED,
                carSpeed - BASE_ACCEL * 0.65 * brake * dt60
            );
        }
    } else {
        reverseHoldTimer = 0;
        // Natural coasting drag (slightly stronger above normal top speed)
        const drag = carSpeed > MAX_SPEED ? ENGINE_DRAG * 2.2 : ENGINE_DRAG;
        carSpeed *= Math.pow(1 - drag, dt60);
        if (Math.abs(carSpeed) < 0.0008) carSpeed = 0;
    }

    // 3. Smooth Analog-Feel Steering with Fast Counter-Steer
    let steerLerpSpeed = STEER_RETURN;
    if (Math.abs(rawSteer) > 0.05) {
        const isCounterSteer = rawSteer * steerInput < 0;
        steerLerpSpeed = isCounterSteer ? STEER_RESPONSE * 1.65 : STEER_RESPONSE;
    }
    steerInput = THREE.MathUtils.lerp(steerInput, rawSteer, Math.min(1, dt * steerLerpSpeed));
    if (Math.abs(steerInput) < 0.005 && Math.abs(rawSteer) < 0.05) steerInput = 0;

    // 4. Expressive Momentum-Based Drifting
    const absSpeed = Math.abs(carSpeed);
    const canDrift = absSpeed > 0.13 && carSpeed > 0;
    const initiatingDrift = handbrake && canDrift && Math.abs(steerInput) > 0.12;

    if (initiatingDrift) {
        if (!driftActive) {
            driftDir = Math.sign(steerInput);
        }
        driftActive = true;
        driftHoldTimer = wetRoad ? 0.44 : 0.28; // Longer slide window in rain
    } else if (driftActive) {
        // Stay in drift while maintaining slip angle and speed
        const holdingSlide = canDrift && (Math.abs(slideAngle) > 0.14 || Math.abs(steerInput) > 0.25);
        if (holdingSlide && driftHoldTimer > 0) {
            driftHoldTimer -= dt * (handbrake ? 0.2 : (wetRoad ? 0.7 : 1.0));
        } else {
            driftActive = false;
            driftHoldTimer = 0;
            // Mini-boost reward for exiting a clean drift
            if (Math.abs(slideAngle) > 0.2 && throttle > 0.5) {
                carSpeed = Math.min(activeMaxSpeed, carSpeed + 0.025);
                addBoostEnergy(0.08);
            }
        }
    }

    if (driftActive) {
        // Allow player to widen or tighten the drift angle smoothly (wider on wet road)
        const wetSlip = wetRoad ? 1.18 : 1.0;
        const targetSlide = ((driftDir * 0.42) + (steerInput * 0.28)) * wetSlip;
        const clampedSlide = THREE.MathUtils.clamp(targetSlide, -0.82, 0.82);
        const slipLerp = wetRoad ? 4.4 : 5.2;
        slideAngle = THREE.MathUtils.lerp(slideAngle, clampedSlide, Math.min(1, dt * slipLerp));
        // Gentle handbrake speed scrub (even lower drag while hydroplaning)
        const driftDrag = handbrake ? (wetRoad ? 0.0042 : 0.006) : 0.0025;
        carSpeed *= Math.pow(1 - driftDrag, dt60);
    } else {
        const settleRate = wetRoad ? 4.6 : 6.5;
        slideAngle = THREE.MathUtils.lerp(slideAngle, 0, Math.min(1, dt * settleRate));
        if (Math.abs(slideAngle) < 0.004) slideAngle = 0;
    }

    // 5. Speed-Sensitive Turning Rate
    // Smooth ramp-up from standstill + planted stability at highway speeds
    const lowSpeedAuthority = Math.min(1, absSpeed / 0.06);
    const highSpeedStability = 1.0 - Math.min(1, absSpeed / BOOST_MAX_SPEED) * 0.46;
    const driftTurnBonus = driftActive ? 1.28 : 1.0;
    const turnRate = TURN_BASE * lowSpeedAuthority * highSpeedStability * driftTurnBonus;

    if (absSpeed > 0.002) {
        const sign = carSpeed >= 0 ? 1 : -1;
        carAngle += steerInput * turnRate * sign * dt60;
    }

    // 6. Transmission & RPM Simulation
    gearShiftPulse = Math.max(0, gearShiftPulse - dt * 4.5);
    calculateGearAndRpm(dt, throttle);

    // 7. Lateral G-Force (drives body roll & FPV lean)
    const speedFactor = Math.min(1, absSpeed / MAX_SPEED);
    const rawLatG = (steerInput * 0.85 + slideAngle * 0.9) * speedFactor * (driftActive ? 1.45 : 1.1);
    lateralG = THREE.MathUtils.lerp(lateralG, rawLatG, Math.min(1, dt * 9.0));

    // Visual front wheel angle (counter-steers naturally during drift)
    const visualSteer = steerInput * 0.48;

    // Movement vector: heading minus slip offset gives realistic tail-out drift trajectory
    const travelHeading = carAngle - slideAngle * 0.55;
    const dx = Math.sin(travelHeading) * carSpeed * dt60;
    const dz = Math.cos(travelHeading) * carSpeed * dt60;

    return { dx, dz, visualSteer, carAngle };
}

/**
 * 5-speed automatic gearbox with smooth RPM interpolation and upshift kick
 */
function calculateGearAndRpm(dt, throttle) {
    if (Math.abs(carSpeed) < 0.002) {
        const idleTarget = 900 + throttle * 1400;
        currentRpm = THREE.MathUtils.lerp(currentRpm, idleTarget, Math.min(1, dt * 8));
        currentGear = 'D';
        lastGearIndex = 0;
        return;
    }

    if (carSpeed < 0) {
        const revTarget = 1100 + Math.abs(carSpeed / REVERSE_MAX_SPEED) * 3400;
        currentRpm = THREE.MathUtils.lerp(currentRpm, revTarget, Math.min(1, dt * 10));
        currentGear = 'R';
        lastGearIndex = 0;
        return;
    }

    let gearIndex = GEARS.length - 1;
    for (let i = 0; i < GEARS.length; i++) {
        if (carSpeed <= GEARS[i].maxSpeed) {
            gearIndex = i;
            break;
        }
    }

    // Detect upshift for subtle audio/pitch kick
    if (gearIndex > lastGearIndex) {
        gearShiftPulse = 1.0;
    }
    lastGearIndex = gearIndex;
    currentGear = (gearIndex + 1).toString();

    const minSpeed = gearIndex > 0 ? GEARS[gearIndex - 1].maxSpeed * 0.72 : 0;
    const maxSpeed = GEARS[gearIndex].maxSpeed;
    const ratio = THREE.MathUtils.clamp((carSpeed - minSpeed) / (maxSpeed - minSpeed), 0, 1);

    const targetRpm = Math.min(6500, 1700 + ratio * 4600 + (boostActive ? 350 : 0));
    currentRpm = THREE.MathUtils.lerp(currentRpm, targetRpm, Math.min(1, dt * 14));
}

export function resetDriftScore() {
    driftScore = 0;
    driftMultiplier = 1;
}

export function addDriftPoints(pts, multIncrease = 0) {
    driftScore += Math.floor(pts);
    driftMultiplier = Math.max(1, Math.min(10, driftMultiplier + multIncrease));
}
