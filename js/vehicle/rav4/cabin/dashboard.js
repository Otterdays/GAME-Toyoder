// [TRACE: ARCHITECTURE.md]
/**
 * XA30 two-tier instrument panel, lofted across the cabin from one side-view
 * profile that morphs per zone: a cluster pocket + knee bolster for the
 * driver, recessed face behind the centre stack, and the passenger's stacked
 * upper/lower gloveboxes. Charcoal upper, ash lower, silver accent strip.
 */

import {
    dashTopMat, dashLowerMat, darkTrimMat, pianoBlackMat, silverTrimMat, ventMat,
    pedalMat, navTexture, mfdTexture, litMat
} from './cabinMats.js';
import { slab, loft, tube, place } from './cabinGeo.js';
import { DRIVER_Z, CABIN_HALF } from './layout.js';
import { smoothstep } from '../spec.js';

const V2 = (x, y) => new THREE.Vector2(x, y);
const SPLIT = 7;

/** Passenger / generic side-view profile, windshield base -> firewall. */
const BASE = [
    V2(0.885, 1.034), V2(0.80, 1.058), V2(0.68, 1.085), V2(0.56, 1.098), V2(0.495, 1.090),
    V2(0.465, 1.060), V2(0.455, 1.010), V2(0.452, 0.975), V2(0.425, 0.955), V2(0.405, 0.930),
    V2(0.405, 0.860), V2(0.425, 0.790), V2(0.48, 0.725), V2(0.60, 0.68), V2(0.72, 0.66)
];

/**
 * Driver: top stays level up to the binnacle's back wall (x ≈ 0.63), then
 * drops behind the dials; face recedes for the column. The old early drop
 * at x 0.72 left an open pocket visible through the windshield.
 */
const DRIVER = [
    V2(0.885, 1.034), V2(0.80, 1.058), V2(0.70, 1.062), V2(0.645, 1.052), V2(0.625, 0.975),
    V2(0.590, 0.938), V2(0.560, 0.930), V2(0.535, 0.905), V2(0.515, 0.875), V2(0.505, 0.850),
    V2(0.500, 0.815), V2(0.475, 0.770), V2(0.51, 0.715), V2(0.60, 0.68), V2(0.72, 0.66)
];

/** Centre: face set back so the centre stack stands proud of it. */
const CENTRE = BASE.map((p, i) => (i >= 6 && i <= 11 ? V2(p.x + 0.06, p.y) : p.clone()));

function weights(z) {
    const wD = 1 - smoothstep(0.15, 0.23, Math.abs(z - DRIVER_Z));
    const wC = (1 - smoothstep(0.13, 0.20, Math.abs(z))) * (1 - wD);
    const wE = smoothstep(0.62, 0.76, Math.abs(z));
    return { wD, wC, wE };
}

/** Side-view profile at station z (blended zones, outboard ends pulled in). */
export function dashProfile(z) {
    const { wD, wC, wE } = weights(z);
    const wB = 1 - wD - wC;
    return BASE.map((b, i) => {
        const x = b.x * wB + DRIVER[i].x * wD + CENTRE[i].x * wC;
        const y = b.y * wB + DRIVER[i].y * wD + CENTRE[i].y * wC;
        const pull = i >= 5 && i <= 11 ? 0.03 * wE : 0;
        return new THREE.Vector3(x + pull, y, z);
    });
}

/** Rearmost face x at height y for station z (to seat trim on the panel). */
function faceX(z, y) {
    const pr = dashProfile(z);
    for (let i = 4; i < 12; i++) {
        const a = pr[i];
        const b = pr[i + 1];
        if ((y <= a.y && y >= b.y) || (y >= a.y && y <= b.y)) {
            const t = (y - a.y) / (b.y - a.y || 1);
            return a.x + (b.x - a.x) * t;
        }
    }
    return pr[8].x;
}

export function buildDashboard(parent) {
    const g = new THREE.Group();
    g.name = 'dashboard';
    parent.add(g);
    const rows = [];
    const N = 80;
    for (let i = 0; i <= N; i++) rows.push(dashProfile(-CABIN_HALF + (2 * CABIN_HALF * i) / N));
    g.add(loft(rows.map(r => r.slice(0, SPLIT + 1)), dashTopMat, 'dashUpper'));
    g.add(loft(rows.map(r => r.slice(SPLIT)), dashLowerMat, 'dashLower'));
    for (const s of [1, -1]) g.add(endCap(s));

    buildDashTrim(g);
    buildCenterStack(g);
    buildPedals(g);
    return g;
}

/** Flat end plate closing the loft against the door (seen with doors open). */
function endCap(s) {
    const pr = dashProfile(s * CABIN_HALF);
    const shape = new THREE.Shape(pr.map(p => new THREE.Vector2(p.x, p.y)));
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), dashLowerMat);
    mesh.position.z = s * CABIN_HALF;
    mesh.name = 'dashEndCap';
    return mesh;
}

/** Rectangular louvred vent facing +Z in its own frame. */
function vent(w, h) {
    const g = new THREE.Group();
    g.add(slab(w, h, 0.012, 0.008, ventMat, { seg: 4 }));
    const bezel = slab(w + 0.012, h + 0.012, 0.006, 0.006, silverTrimMat, { seg: 4 });
    bezel.position.z = -0.004;
    g.add(bezel);
    for (let k = -1; k <= 1; k++) {
        const louvre = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.004, 0.01), darkTrimMat);
        louvre.position.set(0, (k * h) / 4, 0.004);
        louvre.rotation.x = -0.25;
        g.add(louvre);
    }
    g.name = 'vent';
    return g;
}

/** Thin dark shut line laid on the panel face at (y, z0..z1) or (y0..y1, z). */
function seam(g, y0, y1, z0, z1) {
    const horizontal = Math.abs(y1 - y0) < 1e-4;
    const len = horizontal ? Math.abs(z1 - z0) : Math.abs(y1 - y0);
    const geo = horizontal
        ? new THREE.BoxGeometry(0.004, 0.003, len)
        : new THREE.BoxGeometry(0.004, len, 0.003);
    const ym = (y0 + y1) / 2;
    const zm = (z0 + z1) / 2;
    const m = new THREE.Mesh(geo, ventMat);
    m.position.set(faceX(zm, ym) - 0.002, ym, zm);
    g.add(m);
}

function buildDashTrim(g) {
    // Outboard vents at both panel ends, aimed rearward
    for (const z of [-0.70, 0.70]) {
        place(g, vent(0.12, 0.06), faceX(z, 1.03) - 0.006, 1.03, z, 0, -Math.PI / 2, 0);
    }
    // Defroster grille strip along the windshield base
    const defrost = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.003, 1.15), ventMat);
    place(g, defrost, 0.83, 1.052, 0, 0, 0, -0.24);
    // Dash-top tweeters
    for (const z of [-0.66, 0.66]) {
        const tw = new THREE.Mesh(new THREE.CircleGeometry(0.028, 20), ventMat);
        place(g, tw, 0.78, 1.0635, z, -Math.PI / 2, 0, 0);
    }

    // Passenger stacked gloveboxes + silver accent strip on the tier break
    seam(g, 0.985, 0.985, 0.21, 0.60);
    seam(g, 1.045, 1.045, 0.21, 0.60);
    seam(g, 0.985, 1.045, 0.21, 0.21);
    seam(g, 0.985, 1.045, 0.60, 0.60);
    seam(g, 0.80, 0.80, 0.20, 0.62);
    seam(g, 0.80, 0.90, 0.20, 0.20);
    seam(g, 0.80, 0.90, 0.62, 0.62);
    const latch = slab(0.012, 0.018, 0.09, 0.005, silverTrimMat, { seg: 3 });
    place(g, latch, faceX(0.41, 0.885) - 0.006, 0.885, 0.41);
    const strip = [];
    for (let z = 0.17; z <= 0.765; z += 0.03) {
        const p = dashProfile(z)[8];
        strip.push(new THREE.Vector3(p.x - 0.004, p.y, z));
    }
    g.add(tube(strip, 0.0055, silverTrimMat, 6));

    // Multi-information display pod on the dash top centre
    const pod = slab(0.09, 0.05, 0.21, 0.02, dashTopMat, { seg: 5 });
    place(g, pod, 0.545, 1.11, 0);
    const mfd = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.035), litMat(mfdTexture(), 0.8));
    place(g, mfd, 0.499, 1.116, 0, 0, -Math.PI / 2, 0);

    // Driver knee-bolster seam and hood-release / fuse-lid shut lines
    seam(g, 0.79, 0.79, DRIVER_Z - 0.16, DRIVER_Z + 0.14);
}

/** Stack face plane: rear of the piano-black face slab (x = -0.033 - 0.004). */
const STACK_FACE_X = -0.0375;

function onStack(stack, obj, y, z, lift = 0) {
    obj.rotation.y = -Math.PI / 2;
    obj.position.set(STACK_FACE_X - lift, y, z);
    stack.add(obj);
    return obj;
}

/** Centre stack: vents + hazard, JBL nav, rotary climate, cubby. */
function buildCenterStack(g) {
    const stack = new THREE.Group();
    stack.name = 'centerStack';
    stack.position.set(0.47, 0.86, 0);
    stack.rotation.z = -0.20;
    g.add(stack);
    stack.add(slab(0.06, 0.44, 0.30, 0.02, darkTrimMat, { seg: 6 }));
    const surround = slab(0.008, 0.43, 0.29, 0.012, silverTrimMat, { seg: 4 });
    surround.position.x = -0.03;
    stack.add(surround);
    const face = slab(0.008, 0.40, 0.265, 0.01, pianoBlackMat, { seg: 4 });
    face.position.x = -0.033;
    stack.add(face);

    for (const z of [-0.07, 0.07]) onStack(stack, vent(0.10, 0.045), 0.155, z, 0.004);
    const hazard = slab(0.024, 0.024, 0.01, 0.004, new THREE.MeshStandardMaterial({
        color: 0xb3121a, roughness: 0.4
    }), { seg: 3 });
    onStack(stack, hazard, 0.155, 0, 0.004);

    const screenGeo = new THREE.PlaneGeometry(0.185, 0.112);
    const screen = new THREE.Mesh(screenGeo, litMat(navTexture(), 0.75));
    onStack(stack, screen, 0.035, 0, 0.002);
    for (const z of [-0.118, 0.118]) {
        for (let k = 0; k < 3; k++) {
            const b = slab(0.022, 0.016, 0.008, 0.004, darkTrimMat, { seg: 3 });
            onStack(stack, b, 0.075 - k * 0.04, z, 0.003);
        }
    }

    const hvac = slab(0.25, 0.075, 0.012, 0.012, silverTrimMat, { seg: 4 });
    onStack(stack, hvac, -0.10, 0, 0.002);
    for (const z of [-0.085, 0, 0.085]) {
        const knobGeo = new THREE.CylinderGeometry(0.024, 0.026, 0.024, 28);
        const knob = new THREE.Mesh(knobGeo, pianoBlackMat);
        knob.rotation.x = Math.PI / 2;
        const holder = new THREE.Group();
        holder.add(knob);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0025, 6, 28), silverTrimMat);
        ring.position.z = 0.012;
        holder.add(ring);
        onStack(stack, holder, -0.10, z, 0.018);
    }
    const cubby = slab(0.18, 0.04, 0.01, 0.008, ventMat, { seg: 3 });
    onStack(stack, cubby, -0.175, 0, 0.001);
}

/** Two-pedal automatic: brake, accelerator, dead pedal (outboard = -Z). */
function buildPedals(g) {
    const pad = (w, h, x, y, z, rz) => {
        const p = slab(0.012, h, w, 0.004, pedalMat, { seg: 3 });
        return place(g, p, x, y, z, 0, 0, rz);
    };
    pad(0.11, 0.07, 0.56, 0.53, DRIVER_Z + 0.06, -0.35);
    pad(0.05, 0.13, 0.60, 0.51, DRIVER_Z + 0.19, -0.55);
    pad(0.07, 0.15, 0.58, 0.47, DRIVER_Z - 0.20, -0.9);
    g.add(tube([
        new THREE.Vector3(0.56, 0.56, DRIVER_Z + 0.06),
        new THREE.Vector3(0.62, 0.66, DRIVER_Z + 0.06),
        new THREE.Vector3(0.66, 0.72, DRIVER_Z + 0.06)
    ], 0.008, pedalMat, 6));
}
