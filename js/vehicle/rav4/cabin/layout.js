// [TRACE: ARCHITECTURE.md]
/**
 * Cabin package stations (metres, body frame: +X forward, +Y up).
 *
 * FIXME(frame): the body frame is right-handed, so +Z is the vehicle's RIGHT
 * (forward x up = +Z). The 2012 US RAV4 is left-hand drive, so the driver sits
 * at -Z. Earlier docs labelled +Z as "left"; DRIVER_Z is the corrected truth.
 */

export const DRIVER_Z = -0.38;
export const PASSENGER_Z = 0.38;

export const FLOOR_Y = 0.40;
export const CABIN_HALF = 0.79;

/** Front seat H-point and driver eye point (drives the FPV camera). */
export const FRONT_H = Object.freeze({ x: 0.0, y: 0.64 });
// NOTE: eye-to-hub ~0.53 m and rim bottom clear of the cushion, per the
// cabin_package_test raycast; the eye sits in line with the B-pillar.
export const DRIVER_EYE = Object.freeze({ x: -0.14, y: 1.32, z: DRIVER_Z });

/** Steering wheel hub and column rake (rad from vertical, top toward driver). */
export const WHEEL_HUB = Object.freeze({ x: 0.36, y: 0.975, z: DRIVER_Z });
export const COLUMN_RAKE = 0.40;
export const WHEEL_RADIUS = 0.186;

/**
 * Instrument cluster face centre (inside the binnacle). Placed on the eye ray
 * through the upper opening of the wheel, as in the real car.
 */
export const CLUSTER = Object.freeze({ x: 0.585, y: 1.015, z: DRIVER_Z });

/** Rear 60/40 bench. */
export const REAR_H = Object.freeze({ x: -0.78, y: 0.72 });
export const REAR_HALF = 0.69;

/** Cargo deck height above the bumper step. */
export const CARGO_Y = 0.63;
