// [TRACE: ARCHITECTURE.md]
/**
 * 2012 Toyota RAV4 V6 Limited (XA30) — single source of truth for body geometry.
 *
 * Frame: +X forward, +Y up (ground = 0), +Z = vehicle RIGHT (passenger side, US).
 * NOTE: the frame is right-handed (forward x up = +Z), so -Z is the driver side.
 * Every panel, glass, light and trim is cut from the sections defined here, so
 * parts meet by construction instead of by hand-tuned offsets.
 *
 * A "section" is the body's horizontal cross-section at height y: a rounded
 * rectangle {xF, xR, hw, rF, rR} with plan-view bulge bF/bR on the front/rear
 * faces. The lower body and the greenhouse share hw / xR / rR so the beltline,
 * D-pillars and tailgate stay continuous.
 *
 * Reference data: wheelbase 2660 mm, track 1560 mm, width 1815 mm,
 * height ~1695 mm (no rails), length ~4600 mm incl. spare, 225/65R17 tires.
 */

export const AXLE_F = 1.36;
export const AXLE_R = -1.30;
export const WHEEL_R = 0.365;
export const TRACK_HALF = 0.78;

export const ARCH_R = 0.44;
export const ARCH_CY = 0.37;
export const SILL_Y = 0.28;
export const ROCKER_TOP = 0.37;
export const CLADDING_TOP = 0.47;

export const COWL_X = 0.86;
export const ROOF_BAND_Y = 1.615;
export const ROOF_EDGE_Y = 1.645;
export const ROOF_CROWN = 0.032;
export const HOOD_CROWN = 0.034;

/** Shut-line half gap: every panel edge is pulled back by this much. */
export const GAP = 0.004;

/** Closure split stations (x) along the body side. */
export const FENDER_FRONT_X = 1.80;
export const FRONT_DOOR_X = [-0.10, 0.80];
export const REAR_DOOR_X = [-1.02, -0.10];
export const B_PILLAR_X = [-0.14, -0.06];
export const REAR_BUMPER_X = -1.78;
export const TAILLIGHT_SIDE_X = -1.97;
export const REAR_BUMPER_TOP = 0.60;
export const GRILLE_HALF = 0.46;
export const HEADLIGHT_LOW = 0.738;

/** Part-name side suffix: +Z is the vehicle's right, -Z its left (driver, US). */
export const sideTag = (s) => (s > 0 ? 'R' : 'L');

export const TAILPIPE_Z = 0.46;
export const TAILPIPE_LOCAL = Object.freeze({ x: -2.20, y: 0.27, z: -TAILPIPE_Z });

/** Monotone cubic Hermite through [[x, y], ...] (xs ascending); clamps outside. */
export function curve(table) {
    const xs = table.map(p => p[0]);
    const ys = table.map(p => p[1]);
    const n = xs.length;
    const m = xs.map((_, i) => {
        if (i === 0) return (ys[1] - ys[0]) / (xs[1] - xs[0]);
        if (i === n - 1) return (ys[i] - ys[i - 1]) / (xs[i] - xs[i - 1]);
        const d0 = (ys[i] - ys[i - 1]) / (xs[i] - xs[i - 1]);
        const d1 = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
        return d0 * d1 <= 0 ? 0 : (d0 + d1) / 2;
    });
    return (x) => {
        if (x <= xs[0]) return ys[0];
        if (x >= xs[n - 1]) return ys[n - 1];
        let i = 0;
        while (x > xs[i + 1]) i++;
        const h = xs[i + 1] - xs[i];
        const t = (x - xs[i]) / h;
        const t2 = t * t;
        const t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i]
            + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
    };
}

export function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
}

export const lerp = (a, b, t) => a + (b - a) * t;

// --- Shared profiles (functions of height y) ---------------------------------

/** Half width: rocker tuck -> max shoulder -> greenhouse tumblehome. */
export const halfWidth = curve([
    [0.28, 0.842], [0.36, 0.873], [0.46, 0.884], [0.62, 0.886], [0.86, 0.884],
    [1.04, 0.876], [1.20, 0.848], [1.45, 0.785], [1.645, 0.718]
]);

/** Rear face: protruding bumper, step at y≈0.60, near-vertical tailgate. */
export const rearX = curve([
    [0.28, -2.10], [0.36, -2.165], [0.46, -2.185], [0.57, -2.182], [0.63, -2.135],
    [0.80, -2.125], [1.06, -2.11], [1.40, -2.075], [1.645, -2.025]
]);

export const rearRadius = curve([[0.28, 0.16], [0.60, 0.18], [1.05, 0.20], [1.645, 0.24]]);

/** Lower nose in side view: chin tuck, bumper face, raked up to hood edge. */
const lowerFrontX = curve([
    [0.28, 2.07], [0.36, 2.16], [0.46, 2.215], [0.60, 2.225], [0.72, 2.205],
    [0.82, 2.165], [0.92, 2.10], [1.05, 2.02]
]);
const lowerFrontR = curve([[0.28, 0.36], [0.95, 0.40]]);

/** Windshield line (greenhouse front face) and A-pillar corner radius. */
const windshieldX = curve([[1.035, 0.92], [1.30, 0.62], [1.50, 0.385], [1.645, 0.225]]);
const greenFrontR = curve([[1.035, 0.075], [1.645, 0.095]]);
const windshieldBulge = curve([[1.035, 0.02], [1.645, 0.06]]);

/** Beltline: nearly flat, rising gently toward the D-pillar (x descending). */
const beltCurve = curve([[-2.3, 1.08], [-1.9, 1.075], [-1.0, 1.055], [0.0, 1.045], [0.86, 1.035]]);
export const beltY = (x) => beltCurve(x);

/** Hood/fender top edge: cowl (1.035) falling to the nose (≈0.90). */
const hoodCurve = curve([[0.86, 1.035], [1.40, 1.012], [1.88, 0.962], [2.26, 0.895]]);
export const hoodEdgeY = (x) => hoodCurve(x);

/** Top of the lower body at plan position x. */
export const lowerTopY = (x) => (x >= COWL_X ? hoodEdgeY(x) : beltY(x));

/** Bottom of the side skin with wheel-arch cut-outs. */
export function archY(x) {
    for (const ax of [AXLE_F, AXLE_R]) {
        const dx = x - ax;
        if (Math.abs(dx) < ARCH_R) return ARCH_CY + Math.sqrt(ARCH_R * ARCH_R - dx * dx);
    }
    return -Infinity;
}

/** Roof edge drops ~3 cm behind the B-pillar, so the DLO top line descends rearward. */
export const ROOF_DROP = 0.03;
export const roofEdgeY = (x) => ROOF_EDGE_Y - ROOF_DROP * smoothstep(-0.4, -2.0, x);
export const roofBandY = (x) => roofEdgeY(x) - (ROOF_EDGE_Y - ROOF_BAND_Y);

/** Quarter-window rear edge (D-pillar front line), raked forward at the top. */
export function dPillarLineX(y) {
    const top = roofBandY(-1.70);
    const t = Math.max(0, Math.min(1, (y - 1.07) / (top - 1.07)));
    return lerp(-1.84, -1.64, t);
}

/**
 * Sculpted flank relief (metres along the outward normal), side-facing only:
 * blistered wheel-arch fenders, a crisp shoulder character line through the
 * door handles, and a shallow scallop along the lower doors. Fades to zero at
 * the beltline so the greenhouse seam stays exact.
 */
export function flankRelief(x, y, nx, nz) {
    const side = nz * nz;
    if (side < 0.02) return 0;
    let r = 0;
    for (const ax of [AXLE_F, AXLE_R]) {
        const dx = x - ax;
        const dy = y - ARCH_CY;
        const ring = Math.exp(-(((Math.hypot(dx, dy) - (ARCH_R + 0.075)) / 0.11) ** 2));
        r += 0.021 * ring * smoothstep(-0.12, 0.10, dy);
    }
    const yc = 0.935 + 0.03 * smoothstep(1.2, -2.0, x);
    const d = y - yc;
    r += d < 0 ? 0.011 * Math.max(0, 1 + d / 0.17) : 0.011 * Math.max(0, 1 - d / 0.045);
    const between = smoothstep(AXLE_R + ARCH_R + 0.04, AXLE_R + ARCH_R + 0.30, x)
        * smoothstep(AXLE_F - ARCH_R - 0.04, AXLE_F - ARCH_R - 0.30, x);
    r -= 0.013 * between * Math.exp(-(((y - 0.585) / 0.075) ** 2));
    const beltFade = 1 - smoothstep(0.93, 1.015, y);
    const floorFade = smoothstep(0.30, 0.40, y);
    return r * side * beltFade * floorFade;
}

// --- Sections ----------------------------------------------------------------

export function lowerSection(y) {
    return {
        y,
        xF: lowerFrontX(y),
        xR: rearX(y),
        hw: halfWidth(y),
        rF: lowerFrontR(y),
        rR: rearRadius(y),
        bF: 0.05,
        bR: 0.03,
        relief: flankRelief
    };
}

export function greenSection(y) {
    return {
        y,
        xF: windshieldX(y),
        xR: rearX(y),
        hw: halfWidth(y),
        rF: greenFrontR(y),
        rR: rearRadius(y),
        bF: windshieldBulge(y),
        bR: 0.03
    };
}

/** Returns a section function shrunk uniformly inward by d (inner shells). */
export function insetSection(sectionFn, d) {
    return (y) => {
        const s = sectionFn(y);
        return { ...s, xF: s.xF - d, xR: s.xR + d, hw: s.hw - d, rF: s.rF - d, rR: s.rR - d };
    };
}

/** Tailgate half-width in the greenhouse: rear straight minus D-pillar strip. */
export const tailgateHalfUpper = (sec) => sec.hw - sec.rR - 0.056;

/** Lower tailgate half-width, derived so the belt seam meets the upper exactly. */
export const TAILGATE_HALF_LOW = tailgateHalfUpper(greenSection(beltY(-2.1)));
