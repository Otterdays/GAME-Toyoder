// [TRACE: ARCHITECTURE.md]
/**
 * Door-card dressing, swept on the card surface so it follows each door's
 * tumblehome: charcoal upper pad, padded armrest, pull cup, silver inner
 * handle, window switches, speaker and map pocket. Built inside the door's
 * hinge content group, so it swings with the door.
 */

import {
    dashTopMat, softTrimMat, darkTrimMat, silverTrimMat, pianoBlackMat, ventMat, SEAT_TONE,
    CABIN_ENV
} from './cabinMats.js';
import { slab, faceInward } from './cabinGeo.js';
import { sweepFrames } from '../skin.js';

const armrestMat = new THREE.MeshStandardMaterial({
    color: SEAT_TONE.bolster, roughness: 0.6, side: THREE.DoubleSide, envMapIntensity: CABIN_ENV
});

/** Card frame at parameter u and absolute height y (v solved per column). */
function atY(card, u, y, extra = 0) {
    const y0 = card.evalAt(u, 0).p.y;
    const y1 = card.evalAt(u, 1).p.y;
    const v = THREE.MathUtils.clamp((y - y0) / Math.max(1e-4, y1 - y0), 0, 1);
    return card.evalAt(u, v, extra);
}

function sweepAlong(card, u0, u1, yFn, profile, mat, name) {
    const frames = [];
    for (let i = 0; i <= 24; i++) {
        const u = u0 + ((u1 - u0) * i) / 24;
        frames.push(atY(card, u, yFn(u)));
    }
    const m = sweepFrames(frames, profile, mat, false);
    m.name = name;
    return m;
}

const PAD = [[-0.035, 0], [0.035, 0], [0.035, -0.02], [-0.035, -0.02]];
const ARMREST = [
    [-0.028, 0], [0.028, 0], [0.034, -0.05], [0.024, -0.078], [-0.024, -0.078], [-0.034, -0.05]
];

function stick(content, obj, frame, lift) {
    content.add(faceInward(obj, frame, lift));
    return obj;
}

/**
 * card: patch from makePatch (u = 0 at the door's front edge). opts:
 * { front: bool, driver: bool }.
 */
export function buildDoorTrim(content, card, opts) {
    card.mesh.material = softTrimMat;
    const top = (u) => card.evalAt(u, 1).p.y - 0.036;
    content.add(sweepAlong(card, 0.02, 0.98, top, PAD, dashTopMat, 'doorUpperPad'));

    const armY = opts.front ? 0.84 : 0.85;
    const [a0, a1] = opts.front ? [0.08, 0.80] : [0.10, 0.78];
    content.add(sweepAlong(card, a0, a1, () => armY, ARMREST, armrestMat, 'doorArmrest'));

    // Pull cup under the pad, silver inner handle near the leading edge
    stick(content, slab(0.11, 0.035, 0.04, 0.012, darkTrimMat, { seg: 3 }),
        atY(card, 0.60, 0.92), 0.02);
    stick(content, slab(0.12, 0.04, 0.012, 0.01, ventMat, { seg: 3 }),
        atY(card, 0.13, 0.945), 0.006);
    stick(content, slab(0.10, 0.016, 0.012, 0.006, silverTrimMat, { seg: 3 }),
        atY(card, 0.13, 0.945), 0.014);

    // Window switch panel on the armrest top (driver gets all four)
    const panelFrame = atY(card, 0.20, armY + 0.032);
    stick(content, slab(opts.driver ? 0.13 : 0.06, 0.012, 0.05, 0.006, pianoBlackMat, { seg: 3 }),
        panelFrame, 0.045);
    const n = opts.driver ? 4 : 1;
    for (let k = 0; k < n; k++) {
        const sw = slab(0.022, 0.012, 0.018, 0.004, darkTrimMat, { seg: 2 });
        const f = atY(card, 0.20 + (k - (n - 1) / 2) * 0.035, armY + 0.04);
        stick(content, sw, f, 0.045);
    }

    // Speaker grille low and forward; map pocket / bottle holder behind it
    const spk = new THREE.Group();
    spk.add(new THREE.Mesh(new THREE.CircleGeometry(0.065, 28), ventMat));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.004, 6, 28), silverTrimMat);
    spk.add(ring);
    stick(content, spk, atY(card, opts.front ? 0.17 : 0.22, 0.58), 0.006);
    const pocketW = opts.front ? 0.40 : 0.22;
    stick(content, slab(pocketW, 0.10, 0.03, 0.012, darkTrimMat, { seg: 3 }),
        atY(card, opts.front ? 0.58 : 0.62, 0.52), 0.016);
}
