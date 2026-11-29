// [TRACE: ARCHITECTURE.md]
/**
 * Lower body: front bumper, fenders, hood, cowl, rockers, quarters, rear
 * bumper, inner shells, wheel-well liners. Doors/tailgate live in closures.js
 * but are cut from the same section surface, so every seam lines up.
 */

import { bodyPaint, trimMat, innerShellMat, rubberMat } from './materials.js';
import {
    AXLE_F, AXLE_R, ARCH_R, ARCH_CY, SILL_Y, ROCKER_TOP, COWL_X, GAP, HOOD_CROWN,
    FENDER_FRONT_X, FRONT_DOOR_X, REAR_DOOR_X, REAR_BUMPER_X, REAR_BUMPER_TOP,
    TAILLIGHT_SIDE_X, TAILGATE_HALF_LOW, HEADLIGHT_LOW, GRILLE_HALF,
    lowerSection, greenSection, insetSection, archY, beltY, hoodEdgeY, smoothstep, sideTag
} from './spec.js';
import { makePatch, makeCap, frontHalfWidthAt, sweepFrames, sectionPoint } from './skin.js';

const S = lowerSection;
const HALF_PI = Math.PI / 2;

/** Hood/fender top for a column, solved on the actual (raked) section. */
export function hoodTop(ref) {
    let y = 0.95;
    for (let i = 0; i < 4; i++) y = hoodEdgeY(ref.at(y).x);
    return y;
}

export const lowerTop = (ref) => (ref.x >= COWL_X - 0.02 ? hoodTop(ref) : beltY(ref.x));
export const sideBottom = (floor) => (ref) => Math.max(floor, archY(ref.x));

/** Headlight lower edge: flat beside the grille, sweeping up along the fender. */
export function headlightLow(ref) {
    const qx = smoothstep(2.25, FENDER_FRONT_X, ref.x);
    const qz = Math.max(0, Math.min(1, (Math.abs(ref.z) - GRILLE_HALF) / (0.884 - GRILLE_HALF)));
    const q = 0.5 * qx + 0.5 * qz;
    return HEADLIGHT_LOW + 0.105 * Math.pow(q, 1.4);
}

/** Wrap from the side of one flank, around the nose, to the other flank. */
export function frontWrapSpans(sideX) {
    return [
        { seg: 'side', side: -1, from: sideX, to: 9 },
        { seg: 'cornerF', side: -1, from: HALF_PI, to: 0 },
        { seg: 'front', from: -9, to: 9 },
        { seg: 'cornerF', side: 1, from: 0, to: HALF_PI },
        { seg: 'side', side: 1, from: 9, to: sideX }
    ];
}

export function rearWrapSpans(sideX) {
    return [
        { seg: 'side', side: -1, from: sideX, to: -9 },
        { seg: 'cornerR', side: -1, from: HALF_PI, to: Math.PI },
        { seg: 'rear', from: -9, to: 9 },
        { seg: 'cornerR', side: 1, from: Math.PI, to: HALF_PI },
        { seg: 'side', side: 1, from: -9, to: sideX }
    ];
}

function part(parent, name) {
    const g = new THREE.Group();
    g.name = name;
    parent.add(g);
    return g;
}

export function buildLowerBody(bodyGroup) {
    const shell = part(bodyGroup, 'lowerBody');
    buildInnerShell(shell);
    buildFrontBumper(shell);
    for (const s of [1, -1]) buildFlank(shell, s);
    buildRearBumper(shell);
    buildHood(shell);
    buildCowl(shell);
    buildWheelWells(shell);
    return shell;
}

/** Dark inner skin: shows through shut lines; open where doors/tailgate swing. */
function buildInnerShell(parent) {
    const inner = insetSection(S, 0.016);
    const g = part(parent, 'innerShell');
    const common = { section: inner, mat: innerShellMat, range: [0, 0], gapLo: 0, gapHi: 0 };
    const frontSpans = frontWrapSpans(FRONT_DOOR_X[1]);
    g.add(makePatch({ ...common, spans: frontSpans, yLo: sideBottom(0.30), yHi: lowerTop }).mesh);
    for (const s of [1, -1]) {
        g.add(makePatch({
            ...common,
            spans: [
                { seg: 'side', side: s, from: REAR_DOOR_X[0], to: -9 },
                { seg: 'cornerR', side: s, from: HALF_PI, to: Math.PI },
                { seg: 'rear', from: s * 9, to: s * TAILGATE_HALF_LOW }
            ],
            yLo: sideBottom(0.30),
            yHi: lowerTop
        }).mesh);
        g.add(makePatch({
            ...common,
            spans: [{ seg: 'side', side: s, from: REAR_DOOR_X[0], to: FRONT_DOOR_X[1] }],
            yLo: sideBottom(SILL_Y),
            yHi: ROCKER_TOP + 0.05
        }).mesh);
    }
    g.add(makePatch({
        ...common,
        spans: [{ seg: 'rear', from: -TAILGATE_HALF_LOW, to: TAILGATE_HALF_LOW }],
        yLo: 0.30,
        yHi: REAR_BUMPER_TOP + 0.02
    }).mesh);

    // Flat underbody tray between the wheels
    const tray = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.26), innerShellMat);
    tray.rotation.x = Math.PI / 2;
    tray.position.set(-0.02, 0.29, 0);
    g.add(tray);
}

function buildFrontBumper(parent) {
    const g = part(parent, 'frontBumper');
    const bumper = makePatch({
        section: S,
        spans: frontWrapSpans(FENDER_FRONT_X),
        yLo: 0.30,
        yHi: headlightLow,
        gapLo: 0,
        mat: bodyPaint,
        name: 'frontBumperCover'
    });
    g.add(bumper.mesh);
    g.userData.surface = bumper;
}

function buildFlank(parent, s) {
    const tag = sideTag(s);
    const g = part(parent, `flank_${tag}`);

    g.add(makePatch({
        section: S,
        spans: [{ seg: 'side', side: s, from: FENDER_FRONT_X, to: FRONT_DOOR_X[1] }],
        yLo: sideBottom(ROCKER_TOP),
        yHi: hoodTop,
        mat: bodyPaint,
        name: `fender_${tag}`
    }).mesh);

    g.add(makePatch({
        section: S,
        spans: [{ seg: 'side', side: s, from: AXLE_F - ARCH_R, to: AXLE_R + ARCH_R }],
        yLo: SILL_Y,
        yHi: ROCKER_TOP,
        gapLo: 0,
        mat: trimMat,
        name: `rocker_${tag}`
    }).mesh);

    g.add(makePatch({
        section: S,
        spans: [{ seg: 'side', side: s, from: REAR_DOOR_X[0], to: TAILLIGHT_SIDE_X }],
        yLo: (ref) => (ref.x < REAR_BUMPER_X
            ? REAR_BUMPER_TOP
            : Math.max(ROCKER_TOP, archY(ref.x))),
        yHi: (ref) => beltY(ref.x),
        mat: bodyPaint,
        name: `quarter_${tag}`
    }).mesh);

    for (const ax of [AXLE_F, AXLE_R]) g.add(archLip(ax, s));
}

/** Subtle rolled wheel-arch lip that follows the flank surface. */
function archLip(ax, s) {
    const frames = [];
    const N = 28;
    for (let i = 0; i <= N; i++) {
        const a = Math.PI * (i / N);
        const x = ax + ARCH_R * Math.cos(a);
        const y = ARCH_CY + ARCH_R * Math.sin(a);
        const p = sectionPoint(S(y), 'side', s, x);
        frames.push({
            p: new THREE.Vector3(p.x, y, p.z),
            n: new THREE.Vector3(p.nx, 0, p.nz)
        });
    }
    const profile = [[-0.004, -0.01], [0.03, -0.004], [0.032, 0.008], [0.0, 0.012]];
    const lip = sweepFrames(frames, profile.map(([a, o]) => [a * s, o]), bodyPaint);
    lip.name = 'archLip';
    return lip;
}

function buildRearBumper(parent) {
    const g = part(parent, 'rearBumper');
    const cover = makePatch({
        section: S,
        spans: rearWrapSpans(REAR_BUMPER_X),
        yLo: 0.30,
        yHi: REAR_BUMPER_TOP,
        gapLo: 0,
        mat: bodyPaint,
        name: 'rearBumperCover'
    });
    g.add(cover.mesh);

    // Dark lower valance and rubber step pad, laid onto the cover surface
    g.add(makePatch({
        section: S,
        spans: [{ seg: 'rear', from: -0.80, to: 0.80 }],
        yLo: 0.30,
        yHi: 0.385,
        offset: 0.003,
        gapLo: 0,
        mat: trimMat,
        name: 'rearValance'
    }).mesh);
    g.add(makePatch({
        section: S,
        spans: [{ seg: 'rear', from: -0.56, to: 0.56 }],
        yLo: 0.565,
        yHi: REAR_BUMPER_TOP,
        offset: 0.003,
        mat: rubberMat,
        name: 'stepPad'
    }).mesh);
    g.userData.surface = cover;
}

function buildHood(parent) {
    const tipX = solveHoodTip();
    const columns = [];
    const N = 44;
    for (let i = 0; i <= N; i++) {
        const k = i / N;
        const x = COWL_X + (tipX - COWL_X) * (1 - Math.pow(1 - k, 1.6));
        const y = hoodEdgeY(x);
        const half = Math.max(0, frontHalfWidthAt(S(y), x) - GAP * 2);
        columns.push({ x, y, half });
    }
    // Crowned hood with two raised character creases running back from the
    // headlights (XA30 facelift), fading out toward the nose.
    const crown = (t, c) => {
        const ridge = Math.max(0, 1 - t * t);
        const nose = 1 - smoothstep(tipX - 0.25, tipX, c.x) * 0.6;
        const crease = Math.exp(-(((Math.abs(t) - 0.56) / 0.07) ** 2));
        const creaseFade = smoothstep(COWL_X, COWL_X + 0.25, c.x)
            * (1 - smoothstep(tipX - 0.2, tipX, c.x));
        return HOOD_CROWN * ridge * nose + 0.006 * crease * creaseFade;
    };
    const hood = makeCap(columns, 48, crown, bodyPaint);
    hood.name = 'hood';
    parent.add(hood);
}

function solveHoodTip() {
    let x = 2.15;
    for (let i = 0; i < 8; i++) {
        const sec = S(hoodEdgeY(x));
        x = sec.xF + sec.bF;
    }
    return x - GAP;
}

/** Black cowl panel bridging hood rear edge to the windshield base. */
function buildCowl(parent) {
    // Span only the windshield's straight base, so the ends tuck under the
    // A-pillar feet instead of poking out onto the fenders.
    const base = greenSection(1.035);
    const span = 2 * (base.hw - base.rF - 0.015);
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, span), trimMat);
    cowl.position.set(COWL_X + 0.04, 1.023, 0);   // top 1.033 < hood edge 1.035
    cowl.name = 'cowl';
    parent.add(cowl);
}

/** Half-tube liners + inner walls so arches read as deep, dark wells. */
function buildWheelWells(parent) {
    const g = part(parent, 'wheelWells');
    for (const ax of [AXLE_F, AXLE_R]) {
        for (const s of [1, -1]) {
            const r = ARCH_R - 0.012;
            const liner = new THREE.Mesh(
                new THREE.CylinderGeometry(r, r, 0.34, 28, 1, true, -HALF_PI, Math.PI),
                innerShellMat
            );
            liner.rotation.x = -HALF_PI;
            liner.position.set(ax, ARCH_CY, s * 0.73);
            g.add(liner);
            const wall = new THREE.Mesh(new THREE.CircleGeometry(r, 28, 0, Math.PI), innerShellMat);
            wall.position.set(ax, ARCH_CY, s * 0.56);
            g.add(wall);
        }
    }
}
