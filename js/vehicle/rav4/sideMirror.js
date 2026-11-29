// [TRACE: ARCHITECTURE.md]
/**
 * Door-mounted, color-keyed side mirror (2012 RAV4 Limited): rounded-trapezoid
 * shell that domes forward, recessed glass facing rearward, black sail + stalk,
 * and a turn-signal lens wrapped on the outboard-lower shell.
 *
 * Shell is a parametric surface P(t, d): t walks a superellipse outline in the
 * (u = outboard, v = up) plane, d ∈ [0, 1] runs from the glass rim to the nose.
 */

import {
    bodyPaint, sashMat, mirrorGlassMat, indicatorMatL, indicatorMatR
} from './materials.js';
import { halfWidth } from './spec.js';

const W = 0.19;          // outline width (outboard extent)
const H = 0.125;         // outline height at center
const DEPTH = 0.10;      // rim-to-nose depth (forward)
const N_EXP = 3.4;       // superellipse exponent: higher = squarer corners
const TAPER = 0.14;      // outboard side taller than inboard (trapezoid)
const DOME = 2.6;        // nose bluntness
const RECESS = 0.012;    // glass inset behind the rim
const CENTER = { x: 0.645, y: 1.152, z: 0.972 };
const YAW = 0.10;        // outboard end swept slightly rearward

/** Outline point at angle t, scaled by k. Returns [u, v]. */
function outline(t, k) {
    const c = Math.cos(t);
    const sn = Math.sin(t);
    const u = Math.sign(c) * Math.pow(Math.abs(c), 2 / N_EXP) * (W / 2);
    let v = Math.sign(sn) * Math.pow(Math.abs(sn), 2 / N_EXP) * (H / 2);
    v *= 1 + TAPER * (u / (W / 2));
    // Nose sits a touch high and outboard, like the real shell.
    return [u * k + 0.008 * (1 - k), v * k + 0.006 * (1 - k)];
}

function shellPoint(t, d) {
    const k = Math.pow(1 - Math.pow(Math.min(d, 1), DOME), 1 / DOME);
    const [u, v] = outline(t, k);
    return [u, v, d * DEPTH];
}

function rimPoint(t, a) {
    const [u, v] = outline(t, 1 - 0.075 * a);
    return [u, v, RECESS * a];
}

/**
 * Tessellate fn(t, a) over a grid. Local (u, v, w) maps to group space as
 * (x = w, y = v, z = s·u). `offset` pushes along the outward normal.
 */
function surface(fn, [t0, t1], [a0, a1], nt, na, s, mat, offset = 0) {
    const pos = [];
    const nrm = [];
    const idx = [];
    const e = 1e-4;
    const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
    for (let j = 0; j <= na; j++) {
        const a = a0 + (a1 - a0) * (j / na);
        for (let i = 0; i <= nt; i++) {
            const t = t0 + (t1 - t0) * (i / nt);
            const p = fn(t, a);
            const dt = sub(fn(t + e, a), fn(t - e, a));
            const da = sub(fn(t, Math.min(a + e, a1)), fn(t, Math.max(a - e, a0)));
            let n = [
                dt[1] * da[2] - dt[2] * da[1],
                dt[2] * da[0] - dt[0] * da[2],
                dt[0] * da[1] - dt[1] * da[0]
            ];
            let len = Math.hypot(n[0], n[1], n[2]);
            if (len < 1e-12) { n = [0, 0, 1]; len = 1; }
            n = n.map((c) => c / len);
            // Orient away from the shell axis (u = v = 0) or, at the nose, forward.
            if (n[0] * p[0] + n[1] * p[1] + n[2] * 0.02 < 0) n = n.map((c) => -c);
            pos.push(p[2] + n[2] * offset, p[1] + n[1] * offset, s * (p[0] + n[0] * offset));
            nrm.push(n[2], n[1], s * n[0]);
        }
    }
    const row = nt + 1;
    for (let j = 0; j < na; j++) {
        for (let i = 0; i < nt; i++) {
            const a = j * row + i;
            idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    geo.setIndex(alignWinding(idx, pos, nrm));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    return mesh;
}

/** Flip all triangles if their geometric facing disagrees with the normals. */
function alignWinding(idx, pos, nrm) {
    let vote = 0;
    for (let f = 0; f < idx.length; f += 3) {
        const [a, b, c] = [idx[f] * 3, idx[f + 1] * 3, idx[f + 2] * 3];
        const ab = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]];
        const ac = [pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]];
        const gx = ab[1] * ac[2] - ab[2] * ac[1];
        const gy = ab[2] * ac[0] - ab[0] * ac[2];
        const gz = ab[0] * ac[1] - ab[1] * ac[0];
        vote += Math.sign(gx * nrm[a] + gy * nrm[a + 1] + gz * nrm[a + 2]);
    }
    if (vote >= 0) return idx;
    const out = idx.slice();
    for (let f = 0; f < out.length; f += 3) [out[f + 1], out[f + 2]] = [out[f + 2], out[f + 1]];
    return out;
}

function buildGlass(s) {
    const shape = new THREE.Shape();
    const N = 64;
    for (let i = 0; i < N; i++) {
        const [u, v] = outline((i / N) * Math.PI * 2, 0.925);
        if (i === 0) shape.moveTo(s * u, v);
        else shape.lineTo(s * u, v);
    }
    const glass = new THREE.Mesh(new THREE.ShapeGeometry(shape), mirrorGlassMat);
    glass.rotation.y = -Math.PI / 2;   // +Z face → -X (rearward); shape x → +Z
    glass.position.x = RECESS - 0.001;
    glass.name = 'mirrorGlass';
    return glass;
}

/** Black triangular sail filling the front corner of the door window. */
function buildSail(s) {
    const shape = new THREE.Shape();
    shape.moveTo(0.60, 1.040);
    shape.lineTo(0.795, 1.040);
    shape.lineTo(0.795, 1.185);
    shape.quadraticCurveTo(0.70, 1.10, 0.60, 1.040);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.016, bevelEnabled: false });
    const sail = new THREE.Mesh(geo, sashMat);
    sail.position.z = s * (halfWidth(1.10) - 0.014) - 0.008;
    sail.name = 'mirrorSail';
    return sail;
}

/** Door-mounted color-keyed mirror (moves with the front door). */
export function buildMirror(doorContent, s) {
    const g = new THREE.Group();
    g.name = 'sideMirror';
    g.add(buildSail(s));

    const baseZ = halfWidth(1.10);
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.03, 1), sashMat);
    const reach = CENTER.z - W * 0.30 - baseZ;
    stalk.scale.z = reach;
    stalk.position.set(0.675, 1.098, s * (baseZ + reach / 2));
    stalk.castShadow = true;
    g.add(stalk);

    const head = new THREE.Group();
    head.name = 'mirrorHead';
    head.position.set(CENTER.x, CENTER.y, s * CENTER.z);
    head.rotation.y = -s * YAW;
    const TAU = Math.PI * 2;
    head.add(surface(shellPoint, [0, TAU], [0, 1], 64, 14, s, bodyPaint));
    head.add(surface(rimPoint, [0, TAU], [0, 1], 64, 2, s, sashMat));
    head.add(buildGlass(s));

    const lens = surface(
        shellPoint, [-1.40, -0.12], [0.52, 0.62], 28, 3, s,
        s > 0 ? indicatorMatR : indicatorMatL, 0.0015
    );
    lens.name = 'mirrorSignal';
    head.add(lens);
    g.add(head);

    doorContent.add(g);
    return g;
}
