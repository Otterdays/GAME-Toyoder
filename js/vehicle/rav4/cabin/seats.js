// [TRACE: ARCHITECTURE.md]
/**
 * Limited Ash-leather seating: bolstered front buckets with perforated
 * inserts, adjustable headrests, power-seat side shields, and a 60/40 split
 * rear bench with three headrests. Upholstery is sculpted by vertex
 * deformation; the insert / bolster / stitching tones are vertex colours.
 */

import {
    seatLeatherMat, SEAT_TONE, darkTrimMat, silverTrimMat, carpetMat
} from './cabinMats.js';
import { slab, tube } from './cabinGeo.js';
import { FRONT_H, REAR_H, REAR_HALF, DRIVER_Z, PASSENGER_Z, FLOOR_Y } from './layout.js';
import { smoothstep } from '../spec.js';

const BACK_PANEL = 0x3d3b38;

/** Tone by lateral position: insert inside, stitch band, bolster outside. */
const toneAcross = (side, inner = 0.5) => {
    if (side < inner) return SEAT_TONE.insert;
    if (side < inner + 0.06) return SEAT_TONE.stitch;
    return SEAT_TONE.bolster;
};

function cushion(w, d, sideFn) {
    return slab(w, 0.12, d, 0.04, seatLeatherMat, {
        seg: 14,
        deform: (p, h) => {
            if (p.y <= 0) return;
            const side = sideFn(p, h);
            p.y += 0.034 * smoothstep(0.62, 0.92, side)
                + 0.012 * smoothstep(0.45, 0.95, p.x / h.x)
                - 0.006 * (1 - smoothstep(0.48, 0.58, side));
        },
        tone: (p, h) => (p.y > h.y * 0.3 ? toneAcross(sideFn(p, h)) : SEAT_TONE.bolster)
    });
}

function backrest(height, d, sideFn, bolster = 0.05) {
    return slab(0.12, height, d, 0.04, seatLeatherMat, {
        seg: 14,
        deform: (p, h) => {
            const ny = p.y / h.y;
            p.z *= 1 - 0.10 * smoothstep(0.2, 1, ny);
            if (p.x <= 0) return;
            const side = sideFn(p, h);
            p.x += bolster * smoothstep(0.58, 0.92, side) * (1 - 0.5 * smoothstep(0.4, 1, ny))
                + 0.016 * Math.exp(-(((ny + 0.35) / 0.25) ** 2)) * (side < 0.5 ? 1 : 0);
        },
        tone: (p, h) => {
            if (p.x < -h.x * 0.4) return BACK_PANEL;
            return p.x > h.x * 0.3 ? toneAcross(sideFn(p, h)) : SEAT_TONE.bolster;
        }
    });
}

function headrest(width) {
    return slab(0.085, 0.165, width, 0.04, seatLeatherMat, {
        seg: 8,
        deform: (p, h) => {
            if (p.x > 0) p.x += 0.012 * (1 - (p.z / h.z) ** 2);
        },
        tone: () => SEAT_TONE.bolster
    });
}

/** Places a part along the reclined backrest line from its bottom pivot. */
function alongBack(obj, base, recline, dist) {
    obj.position.set(base.x - Math.sin(recline) * dist, base.y + Math.cos(recline) * dist, 0);
    obj.rotation.z = recline;
    return obj;
}

function headrestWithPosts(g, base, recline, top, z, width) {
    const hr = alongBack(headrest(width), base, recline, top + 0.13);
    hr.position.z = z;
    g.add(hr);
    for (const dz of [-0.065, 0.065]) {
        const a = alongBack(new THREE.Object3D(), base, recline, top - 0.04).position;
        const b = alongBack(new THREE.Object3D(), base, recline, top + 0.08).position;
        g.add(tube([
            new THREE.Vector3(a.x, a.y, z + dz), new THREE.Vector3(b.x, b.y, z + dz)
        ], 0.006, silverTrimMat, 6));
    }
}

function buildFrontSeat(parent, zc) {
    const out = Math.sign(zc);
    const g = new THREE.Group();
    g.name = zc === DRIVER_Z ? 'driverSeat' : 'passengerSeat';
    g.position.set(FRONT_H.x, 0, zc);
    parent.add(g);
    const sideFn = (p, h) => Math.abs(p.z) / h.z;

    const c = cushion(0.48, 0.52, sideFn);
    c.position.set(0.12, FRONT_H.y - 0.045, 0);
    c.rotation.z = 0.09;
    g.add(c);

    const recline = 0.36;
    const base = { x: -0.10, y: FRONT_H.y - 0.02 };
    g.add(alongBack(backrest(0.62, 0.52, sideFn), base, recline, 0.31));
    headrestWithPosts(g, base, recline, 0.62, 0, 0.26);

    const shield = slab(0.40, 0.10, 0.022, 0.012, darkTrimMat, { seg: 4 });
    shield.position.set(0.08, FRONT_H.y - 0.12, out * 0.27);
    g.add(shield);
    for (const [dx, w] of [[0.13, 0.07], [0.04, 0.028]]) {
        const sw = slab(w, 0.018, 0.01, 0.005, silverTrimMat, { seg: 3 });
        sw.position.set(dx, FRONT_H.y - 0.12, out * 0.284);
        g.add(sw);
    }
    const riser = slab(0.40, 0.15, 0.42, 0.03, darkTrimMat, { seg: 4 });
    riser.position.set(0.08, FLOOR_Y + 0.09, 0);
    g.add(riser);
    for (const dz of [-0.17, 0.17]) {
        const rail = slab(0.60, 0.02, 0.03, 0.006, darkTrimMat, { seg: 2 });
        rail.position.set(0.06, FLOOR_Y + 0.012, dz);
        g.add(rail);
    }
}

/** 60/40 bench: 40 on the driver side (-Z), 60 with fold-down armrest (+Z). */
function buildRearBench(parent) {
    const g = new THREE.Group();
    g.name = 'rearBench';
    g.position.set(REAR_H.x, 0, 0);
    parent.add(g);
    const seats = [-0.44, 0, 0.44];
    const split = -REAR_HALF + 0.4 * 2 * REAR_HALF;
    const recline = 0.40;
    const base = { x: -0.10, y: REAR_H.y - 0.02 };

    for (const [z0, z1] of [[-REAR_HALF, split - 0.004], [split + 0.004, REAR_HALF]]) {
        const w = z1 - z0;
        const zc = (z0 + z1) / 2;
        const sideFn = (p) => {
            const zw = p.z + zc;
            const dz = Math.min(...seats.map(s => Math.abs(zw - s)));
            return Math.max(dz / 0.21, smoothstep(REAR_HALF - 0.08, REAR_HALF, Math.abs(zw)));
        };
        const c = cushion(0.48, w, sideFn);
        c.position.set(0.14, REAR_H.y - 0.07, zc);
        c.rotation.z = 0.07;
        g.add(c);
        const b = alongBack(backrest(0.60, w, sideFn, 0.025), base, recline, 0.30);
        b.position.z = zc;
        g.add(b);
    }
    for (const z of seats) headrestWithPosts(g, base, recline, 0.60, z, z === 0 ? 0.20 : 0.25);

    // Fold-down centre armrest seam in the 60 back + carpeted riser below
    const seam = slab(0.004, 0.40, 0.25, 0.002, darkTrimMat, { seg: 2 });
    alongBack(seam, base, recline, 0.32);
    seam.position.x += 0.065 * Math.cos(recline);
    seam.position.z = 0.0;
    g.add(seam);
    const riser = slab(0.42, REAR_H.y - FLOOR_Y - 0.12, 2 * REAR_HALF, 0.02, carpetMat, { seg: 3 });
    riser.position.set(0.12, (REAR_H.y - 0.13 + FLOOR_Y) / 2, 0);
    g.add(riser);
}

export function buildSeats(parent) {
    const g = new THREE.Group();
    g.name = 'seats';
    parent.add(g);
    buildFrontSeat(g, DRIVER_Z);
    buildFrontSeat(g, PASSENGER_Z);
    buildRearBench(g);
    return g;
}
