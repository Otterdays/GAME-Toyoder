// [TRACE: ARCHITECTURE.md]
/**
 * Centre console: shifter gate + cupholders ahead, hand-brake lever, and the
 * leather-lidded armrest storage box between the front seats.
 */

import {
    darkTrimMat, pianoBlackMat, silverTrimMat, ventMat, steeringLeatherMat, seatLeatherMat,
    SEAT_TONE
} from './cabinMats.js';
import { slab, tube, place } from './cabinGeo.js';
import { FLOOR_Y, DRIVER_Z } from './layout.js';

function cupholder(g, x, y, z) {
    const cupGeo = new THREE.CylinderGeometry(0.037, 0.034, 0.07, 24, 1, true);
    const cup = new THREE.Mesh(cupGeo, ventMat);
    place(g, cup, x, y - 0.035, z);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(0.034, 20), ventMat);
    place(g, floor, x, y - 0.069, z, -Math.PI / 2, 0, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.003, 6, 24), silverTrimMat);
    place(g, ring, x, y + 0.001, z, Math.PI / 2, 0, 0);
}

function buildShifter(g) {
    const top = 0.726;
    place(g, slab(0.18, 0.008, 0.12, 0.012, silverTrimMat, { seg: 3 }), 0.31, top - 0.004, 0);
    place(g, slab(0.16, 0.01, 0.10, 0.01, pianoBlackMat, { seg: 3 }), 0.31, top, 0);
    // Gated slot (P-R-N-D-S) offset toward the driver, as on the XA30
    const slotZ = DRIVER_Z * 0.05;
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.003, 0.012), ventMat);
    place(g, slot, 0.31, top + 0.005, slotZ);
    g.add(tube([
        new THREE.Vector3(0.335, top, slotZ),
        new THREE.Vector3(0.325, top + 0.06, slotZ),
        new THREE.Vector3(0.315, top + 0.10, slotZ)
    ], 0.008, silverTrimMat, 8));
    const knob = slab(0.05, 0.075, 0.045, 0.02, steeringLeatherMat, { seg: 6 });
    place(g, knob, 0.31, top + 0.135, slotZ, 0, 0, 0.12);
    const button = slab(0.012, 0.02, 0.018, 0.004, silverTrimMat, { seg: 2 });
    place(g, button, 0.284, top + 0.15, slotZ, 0, 0, 0.12);
}

export function buildConsole(parent) {
    const g = new THREE.Group();
    g.name = 'centerConsole';
    parent.add(g);

    // Front tray rises out of the centre stack's base
    place(g, slab(0.32, 0.30, 0.24, 0.03, darkTrimMat, { seg: 5 }), 0.27, FLOOR_Y + 0.17, 0);
    buildShifter(g);
    for (const z of [-0.055, 0.055]) cupholder(g, 0.175, 0.722, z);

    // Hand-brake lever with its boot, beside the armrest box
    place(g, slab(0.13, 0.28, 0.24, 0.03, darkTrimMat, { seg: 4 }), 0.05, FLOOR_Y + 0.14, 0);
    const lever = slab(0.20, 0.03, 0.035, 0.012, steeringLeatherMat, { seg: 4 });
    place(g, lever, 0.03, 0.735, -0.06, 0, 0, -0.22);
    place(g, slab(0.08, 0.02, 0.05, 0.01, darkTrimMat, { seg: 3 }), 0.09, 0.69, -0.06);

    // Armrest storage box with leather lid
    place(g, slab(0.34, 0.36, 0.24, 0.035, darkTrimMat, { seg: 5 }), -0.17, FLOOR_Y + 0.18, 0);
    const lidTone = new THREE.Color(SEAT_TONE.bolster);
    const lid = slab(0.34, 0.055, 0.225, 0.025, seatLeatherMat, {
        seg: 6, tone: () => lidTone.getHex()
    });
    place(g, lid, -0.17, FLOOR_Y + 0.385, 0);
    place(g, slab(0.03, 0.012, 0.06, 0.005, silverTrimMat, { seg: 2 }), -0.005, FLOOR_Y + 0.38, 0);
    return g;
}
