// [TRACE: ARCHITECTURE.md]
/**
 * Leather 3-spoke steering wheel (split lower spoke, audio + phone switches,
 * airbag pad with Toyota emblem) on a raked column with its shroud and stalks.
 * The rim group turns about the column axis with the visual steer angle.
 */

import {
    steeringLeatherMat, darkTrimMat, silverTrimMat, pianoBlackMat
} from './cabinMats.js';
import { slab, tube } from './cabinGeo.js';
import { WHEEL_HUB, COLUMN_RAKE, WHEEL_RADIUS } from './layout.js';
import { buildToyotaEmblem } from '../limitedTrim.js';

/** Steering-wheel turns per radian of road-wheel angle (visual, not 1:1 real). */
export const STEER_VISUAL_RATIO = 3.2;

const deg = (d) => (d * Math.PI) / 180;

function spoke(g, angle, r0, r1, width) {
    const len = r1 - r0;
    const mid = (r0 + r1) / 2;
    const s = slab(len, width, 0.02, 0.008, steeringLeatherMat, { seg: 4 });
    s.position.set(Math.cos(angle) * mid, Math.sin(angle) * mid, -0.008);
    s.rotation.z = angle;
    g.add(s);
    return s;
}

function switchCluster(g, xSign) {
    const plate = slab(0.05, 0.034, 0.006, 0.006, pianoBlackMat, { seg: 3 });
    plate.position.set(xSign * 0.118, 0.004, 0.006);
    g.add(plate);
    for (const [dx, dy] of [[-0.012, 0.007], [0.012, 0.007], [-0.012, -0.007], [0.012, -0.007]]) {
        const b = slab(0.016, 0.009, 0.005, 0.002, darkTrimMat, { seg: 2 });
        b.position.set(xSign * 0.118 + dx, 0.004 + dy, 0.011);
        g.add(b);
    }
}

function buildWheel() {
    const wheel = new THREE.Group();
    wheel.name = 'steeringWheel';
    const rim = new THREE.Mesh(
        new THREE.TorusGeometry(WHEEL_RADIUS, 0.0175, 16, 80), steeringLeatherMat
    );
    rim.castShadow = true;
    wheel.add(rim);

    const pad = slab(0.15, 0.125, 0.055, 0.03, steeringLeatherMat, {
        seg: 8,
        deform: (p, h) => {
            if (p.z <= 0) return;
            p.z += 0.01 * (1 - (p.x / h.x) ** 2) * (1 - (p.y / h.y) ** 2);
        }
    });
    wheel.add(pad);
    const emblem = buildToyotaEmblem(0.022);
    emblem.position.set(0, 0.012, 0.04);
    wheel.add(emblem);

    const r0 = 0.06;
    const r1 = WHEEL_RADIUS - 0.004;
    spoke(wheel, deg(-6), r0, r1, 0.05);
    spoke(wheel, deg(186), r0, r1, 0.05);
    spoke(wheel, deg(252), 0.05, r1, 0.03);
    spoke(wheel, deg(288), 0.05, r1, 0.03);
    // Silver bezels framing the spoke switch panels (Limited trim)
    for (const xs of [1, -1]) {
        const inlay = slab(0.07, 0.006, 0.006, 0.002, silverTrimMat, { seg: 2 });
        inlay.position.set(xs * 0.118, -0.019, 0.006);
        wheel.add(inlay);
        switchCluster(wheel, xs);
    }
    return wheel;
}

/** Fixed column shroud + light/wiper stalks (do not turn with the wheel). */
function buildColumn(pivot) {
    const shroud = slab(0.11, 0.095, 0.24, 0.035, darkTrimMat, { seg: 6 });
    shroud.position.set(0, -0.012, -0.15);
    pivot.add(shroud);
    for (const xs of [1, -1]) {
        pivot.add(tube([
            new THREE.Vector3(xs * 0.05, -0.005, -0.075),
            new THREE.Vector3(xs * 0.11, -0.012, -0.065),
            new THREE.Vector3(xs * 0.165, -0.02, -0.055)
        ], 0.0065, pianoBlackMat, 6));
    }
}

export function buildSteering(parent) {
    const pivot = new THREE.Group();
    pivot.name = 'steeringColumn';
    pivot.position.set(WHEEL_HUB.x, WHEEL_HUB.y, WHEEL_HUB.z);
    // Wheel plane leans its top toward the driver by the column rake.
    const toDriver = new THREE.Vector3(-Math.cos(COLUMN_RAKE), Math.sin(COLUMN_RAKE), 0);
    pivot.lookAt(pivot.position.clone().add(toDriver));
    pivot.add(buildWheel());
    buildColumn(pivot);
    parent.add(pivot);
    return pivot;
}

/** visualSteer: road-wheel angle (rad, +left). Left turn = CCW seen by driver. */
export function setSteeringAngle(root, visualSteer) {
    const wheel = root.getObjectByName('steeringWheel');
    if (wheel) wheel.rotation.z = visualSteer * STEER_VISUAL_RATIO;
}
