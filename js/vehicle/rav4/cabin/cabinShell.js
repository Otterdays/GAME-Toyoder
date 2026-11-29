// [TRACE: ARCHITECTURE.md]
/**
 * Cabin shell trim: carpeted floor with toe board and tunnel, floor mats,
 * sills, headliner + moonroof shade, pillar trims cut from the same body
 * surfaces as the exterior, cargo-area side trim, wheel tubs, visors,
 * rear-view mirror, overhead console, grab handles and hanging seat belts.
 */

import {
    carpetMat, headlinerMat, softTrimMat, darkTrimMat, silverTrimMat, beltMat,
    pianoBlackMat, CABIN_ENV
} from './cabinMats.js';
import { slab, loft, tube, strap, place } from './cabinGeo.js';
import { FLOOR_Y, CARGO_Y, CABIN_HALF } from './layout.js';
import {
    greenSection, lowerSection, insetSection, roofBandY, beltY, halfWidth, dPillarLineX,
    tailgateHalfUpper, B_PILLAR_X, REAR_DOOR_X, ROCKER_TOP, TAILGATE_HALF_LOW,
    AXLE_R, ARCH_R, ARCH_CY
} from '../spec.js';
import { makePatch, makeRingCap, sampleOutline, fullLoopSpans } from '../skin.js';
import { greenPatch } from '../greenhouse.js';

const HALF_PI = Math.PI / 2;
/** Wheel tub span across the car: inboard of the liner wall, inside the skin. */
const TUB_INNER_Z = 0.525;
const TUB_OUTER_Z = 0.83;
const matMat = new THREE.MeshStandardMaterial({
    color: 0x19191b, roughness: 1, envMapIntensity: CABIN_ENV
});
const mirrorMat = new THREE.MeshStandardMaterial({
    color: 0xcfd6de, metalness: 1, roughness: 0.05
});
// NOTE: grey a shade darker than the headliner, as on the XA30 Limited.
const gripMat = new THREE.MeshStandardMaterial({
    color: 0x6f6b64, roughness: 0.7, envMapIntensity: CABIN_ENV
});
const lensMat = new THREE.MeshStandardMaterial({
    color: 0xf2efe6, emissive: 0xfff4d8, emissiveIntensity: 0.15, roughness: 0.3,
    envMapIntensity: CABIN_ENV
});

/** Floor side profile (x, y): rear riser, flat pan, toe board up to firewall. */
const FLOOR_PROFILE = [
    [-0.98, CARGO_Y - 0.01], [-0.96, FLOOR_Y + 0.02], [-0.90, FLOOR_Y], [0.48, FLOOR_Y],
    [0.56, FLOOR_Y + 0.03], [0.63, FLOOR_Y + 0.12], [0.70, FLOOR_Y + 0.24], [0.74, 0.66]
];

function buildFloor(g) {
    const rows = [];
    for (let i = 0; i <= 40; i++) {
        const z = -CABIN_HALF + (2 * CABIN_HALF * i) / 40;
        const hump = 0.05 * Math.exp(-((z / 0.13) ** 2));
        rows.push(FLOOR_PROFILE.map(([x, y]) => new THREE.Vector3(x, y + hump, z)));
    }
    g.add(loft(rows, carpetMat, 'carpet'));
    for (const z of [-0.44, 0.44]) {
        place(g, slab(0.44, 0.008, 0.44, 0.03, matMat, { seg: 3 }), 0.30, FLOOR_Y + 0.006, z);
        place(g, slab(0.34, 0.008, 0.46, 0.03, matMat, { seg: 3 }), -0.24, FLOOR_Y + 0.006, z);
    }
}

function buildSills(g) {
    for (const s of [1, -1]) {
        const z = s * 0.755;
        place(g, slab(1.86, 0.10, 0.10, 0.02, darkTrimMat, { seg: 4 }), -0.12, 0.455, z);
        for (const [x, w] of [[0.38, 0.70], [-0.58, 0.66]]) {
            place(g, slab(w, 0.006, 0.06, 0.003, silverTrimMat, { seg: 2 }), x, 0.507, z);
        }
    }
}

function buildHeadliner(g) {
    const lineY = (x) => roofBandY(x) - 0.028;
    const sec = insetSection(greenSection, 0.035);
    const frames = sampleOutline(sec, fullLoopSpans(), lineY(0), 0.04, lineY);
    frames.pop();
    const s0 = sec(lineY(0));
    const ring = frames.map(f => f.p);
    const liner = makeRingCap(ring, s0.xR + 0.5, s0.xF - 0.35, 0.024, headlinerMat, 8);
    liner.name = 'headliner';
    g.add(liner);

    // Closed moonroof sunshade outline and dome light
    const y = lineY(-0.5) + 0.016;
    for (const [x, len, along] of [[-0.08, 0.72, 'z'], [-0.92, 0.72, 'z'], [-0.5, 0.84, 'x']]) {
        const geo = along === 'z'
            ? new THREE.BoxGeometry(0.006, 0.004, len) : new THREE.BoxGeometry(len, 0.004, 0.006);
        for (const z of along === 'z' ? [0] : [-0.36, 0.36]) {
            place(g, new THREE.Mesh(geo, darkTrimMat), x, y, z);
        }
    }
    place(g, slab(0.12, 0.02, 0.16, 0.01, lensMat, { seg: 3 }), -1.10, lineY(-1.1) + 0.012, 0);
}

function pillarTrims(g) {
    for (const s of [1, -1]) {
        g.add(greenPatch([
            { seg: 'cornerF', side: s, from: 0, to: HALF_PI },
            {
                seg: 'side', side: s,
                from: (sec) => sec.xF - sec.rF,
                to: (sec) => sec.xF - sec.rF - 0.05
            }
        ], headlinerMat, { offset: -0.022, name: 'aPillarTrim' }).mesh);
        const bSpan = {
            seg: 'side', side: s, from: B_PILLAR_X[1] + 0.01, to: B_PILLAR_X[0] - 0.01
        };
        g.add(greenPatch([bSpan],
            headlinerMat, { offset: -0.04, name: 'bPillarTrim' }).mesh);
        g.add(makePatch({
            section: lowerSection,
            spans: [bSpan],
            yLo: ROCKER_TOP + 0.12, yHi: (ref) => beltY(ref.x),
            offset: -0.11, range: [0, 0], mat: softTrimMat, name: 'bPillarLowerTrim'
        }).mesh);
        g.add(greenPatch([
            { seg: 'side', side: s, from: (sec) => dPillarLineX(sec.y), to: -9 },
            { seg: 'cornerR', side: s, from: HALF_PI, to: Math.PI },
            {
                seg: 'rear',
                from: (sec) => s * (sec.hw - sec.rR),
                to: (sec) => s * tailgateHalfUpper(sec)
            }
        ], headlinerMat, { offset: -0.026, name: 'dPillarTrim' }).mesh);
        g.add(makePatch({
            section: lowerSection,
            spans: [
                { seg: 'side', side: s, from: REAR_DOOR_X[0] - 0.012, to: -9 },
                { seg: 'cornerR', side: s, from: HALF_PI, to: Math.PI },
                {
                    seg: 'rear', from: (sec) => s * (sec.hw - sec.rR), to: s * TAILGATE_HALF_LOW
                }
            ],
            yLo: CARGO_Y, yHi: (ref) => beltY(ref.x), refY: 0.85,
            offset: -0.06, range: [0, 0], mat: softTrimMat, name: 'cargoSideTrim'
        }).mesh);
        buildBelt(g, s);
    }
}

/** Front belt hanging from the B-pillar D-ring down to the sill retractor. */
function buildBelt(g, s) {
    const x = (B_PILLAR_X[0] + B_PILLAR_X[1]) / 2;
    const zAt = (y) => s * (halfWidth(y) - 0.085);
    const pts = [1.40, 1.15, 0.85, 0.55].map(y => new THREE.Vector3(x, y, zAt(y)));
    g.add(strap(pts, 0.046, new THREE.Vector3(0, 0, s), beltMat));
    place(g, slab(0.06, 0.035, 0.012, 0.008, darkTrimMat, { seg: 3 }), x, 1.41, zAt(1.41));
}

/**
 * Carpeted rear wheel tub: the arch profile extruded across the car so it fully
 * encloses the exterior wheel-well liner (radius ARCH_R - 0.012 about the rear
 * axle, inner wall at |z| = 0.56). Without it the dark liner shows through the
 * cargo floor and beside the rear seat.
 */
function wheelTub(s) {
    const r = ARCH_R + 0.015;
    // Chord just above the cabin floor, so the bevelled base stays on the carpet.
    const a0 = Math.asin((FLOOR_Y + 0.05 - ARCH_CY) / r);
    const shape = new THREE.Shape();
    shape.moveTo(AXLE_R + r * Math.cos(a0), ARCH_CY + r * Math.sin(a0));
    shape.absarc(AXLE_R, ARCH_CY, r, a0, Math.PI - a0, false);
    shape.closePath();
    const depth = TUB_OUTER_Z - TUB_INNER_Z;
    const geo = new THREE.ExtrudeGeometry(shape, {
        depth, curveSegments: 40, bevelEnabled: true,
        bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3
    });
    const tub = new THREE.Mesh(geo, carpetMat);
    tub.name = 'wheelTub';
    tub.castShadow = true;
    tub.receiveShadow = true;
    tub.position.z = s > 0 ? TUB_INNER_Z : -TUB_OUTER_Z;
    return tub;
}

function buildCargo(g) {
    // Deck runs forward under the rear backrest to meet the floor riser.
    place(g, slab(1.11, 0.03, 1.48, 0.01, carpetMat, { seg: 3 }), -1.515, CARGO_Y, 0);
    for (const s of [1, -1]) g.add(wheelTub(s));
    for (const z of [-0.45, 0.45]) {
        place(g, new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.004, 6, 16), silverTrimMat),
            -1.95, CARGO_Y + 0.02, z, Math.PI / 2, 0, 0);
    }
}

function buildOverhead(g) {
    const header = (x) => roofBandY(x) - 0.04;
    // Sun visors folded up against the headliner
    for (const s of [1, -1]) {
        const visor = slab(0.17, 0.026, 0.36, 0.012, headlinerMat, { seg: 4 });
        place(g, visor, 0.20, header(0.2), s * 0.37);
        place(g, slab(0.10, 0.004, 0.16, 0.002, darkTrimMat, { seg: 2 }), 0.20,
            header(0.2) - 0.014, s * 0.37);
    }
    // Overhead console with map lamps + moonroof switch
    place(g, slab(0.20, 0.035, 0.17, 0.012, darkTrimMat, { seg: 4 }), 0.12, header(0.12), 0);
    for (const z of [-0.05, 0.05]) {
        const lamp = slab(0.05, 0.006, 0.05, 0.004, lensMat, { seg: 2 });
        place(g, lamp, 0.12, header(0.12) - 0.019, z);
    }
    // Rear-view mirror on its windshield stalk
    const m = new THREE.Group();
    m.add(slab(0.03, 0.065, 0.25, 0.02, darkTrimMat, { seg: 4 }));
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.235, 0.052), mirrorMat);
    glass.rotation.y = -HALF_PI;
    glass.position.x = -0.0155;
    m.add(glass);
    place(g, m, 0.23, 1.49, 0, 0, 0, 0.12);
    g.add(tube([new THREE.Vector3(0.24, 1.52, 0), new THREE.Vector3(0.29, 1.555, 0)], 0.007,
        pianoBlackMat, 6));
    // Grab handles above the passenger and rear doors
    for (const [x, s] of [[0.30, 1], [-0.55, 1], [-0.55, -1]]) buildGrabHandle(g, x, s);
}

const GRIP_HALF = 0.122;                           // base centre 0.105 + half base 0.017

/**
 * Stowed assist grip: two pivot bases screwed into the headliner edge and a
 * slim grip folded up against the roof-side curve. Anchored to the headliner
 * outline (same inset section the liner is built from) so it never floats.
 */
function buildGrabHandle(g, xWant, s) {
    let y = roofBandY(xWant) - 0.028;             // headliner edge height (buildHeadliner)
    const sec = insetSection(greenSection, 0.035)(y);
    // Keep the whole grip on the straight roof side: forward of xF - rF the
    // outline turns into the windshield corner and the grip pokes outside.
    const x = Math.min(xWant, sec.xF - sec.rF - GRIP_HALF - 0.03);
    y = roofBandY(x) - 0.028;
    const edgeZ = insetSection(greenSection, 0.035)(y).hw;
    const z = s * (edgeZ - 0.035);
    const tilt = s * 0.55;                         // follows the roof-side curve
    const h = new THREE.Group();
    h.name = 'grabHandle';
    for (const dx of [-0.105, 0.105]) {
        place(h, slab(0.034, 0.016, 0.03, 0.006, gripMat, { seg: 3 }), dx, -0.008, 0);
    }
    const P = (px, py, pz) => new THREE.Vector3(px, py, pz);
    const grip = tube([
        P(-0.105, -0.012, 0), P(-0.098, -0.024, -s * 0.004), P(-0.07, -0.030, -s * 0.010),
        P(0, -0.031, -s * 0.012),
        P(0.07, -0.030, -s * 0.010), P(0.098, -0.024, -s * 0.004), P(0.105, -0.012, 0)
    ], 0.0075, gripMat, 8);
    grip.scale.z = 1.6;                            // flattened oval grip section
    h.add(grip);
    place(g, h, x, y, z, tilt, 0, 0);
}

export function buildCabinShell(parent) {
    const g = new THREE.Group();
    g.name = 'cabinShell';
    parent.add(g);
    buildFloor(g);
    buildSills(g);
    buildHeadliner(g);
    pillarTrims(g);
    buildCargo(g);
    buildOverhead(g);
    return g;
}
