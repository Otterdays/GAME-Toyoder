// [TRACE: ARCHITECTURE.md]
/**
 * 2009–2012 XA30 facelift fascia: slim chrome-barred upper grille between the
 * headlights, wide trapezoidal lower intake, round fog lamps, front emblem,
 * dual V6 exhaust tips. All pieces conform to the bumper surface.
 */

import { grilleMat, chromeMat, trimMat, sashMat } from './materials.js';
import { GRILLE_HALF, HEADLIGHT_LOW, TAILPIPE_LOCAL, lowerSection } from './spec.js';
import { makePatch, sweepFrames, placeOnSurface, sectionPoint } from './skin.js';
import { hoodTop } from './lowerBody.js';
import { buildToyotaEmblem } from './limitedTrim.js';

const S = lowerSection;

const fogMat = new THREE.MeshStandardMaterial({
    color: 0xffffee,
    emissive: 0xfff8cc,
    emissiveIntensity: 0.25,
    roughness: 0.12,
    metalness: 0.15
});

const BAR = [[-0.006, 0], [0.006, 0], [0.006, 0.008], [-0.006, 0.008]];

export function buildFascia(bodyGroup) {
    const g = new THREE.Group();
    g.name = 'fascia';
    bodyGroup.add(g);
    buildUpperGrille(g);
    buildLowerIntake(g);
    for (const s of [1, -1]) {
        buildFogLamp(g, s);
        buildSideMarkers(g, s);
    }
    buildExhaust(g);
}

function buildUpperGrille(parent) {
    const grille = makePatch({
        section: S,
        spans: [{ seg: 'front', from: -GRILLE_HALF, to: GRILLE_HALF }],
        yLo: HEADLIGHT_LOW,
        yHi: hoodTop,
        offset: -0.014,
        mat: grilleMat,
        name: 'upperGrille'
    });
    parent.add(grille.mesh);

    for (const v of [0.34, 0.68]) {
        const pts = [];
        for (let i = 0; i <= 20; i++) pts.push(grille.evalAt(0.03 + 0.94 * (i / 20), v, 0.006));
        parent.add(sweepFrames(pts, BAR, chromeMat));
    }
    const surround = sweepFrames(grille.outline(0.012), BAR, chromeMat, true);
    surround.name = 'grilleSurround';
    parent.add(surround);

    const emblem = buildToyotaEmblem(0.062);
    parent.add(placeOnSurface(emblem, grille.evalAt(0.5, 0.52), 0.024));
}

function buildLowerIntake(parent) {
    const intake = makePatch({
        section: S,
        spans: [{ seg: 'front', from: -0.53, to: 0.53 }],
        yLo: 0.355,
        yHi: (ref) => 0.565 - Math.max(0, Math.abs(ref.z) - 0.34) * 1.05,
        offset: 0.002,
        mat: grilleMat,
        name: 'lowerIntake'
    });
    parent.add(intake.mesh);
    const pts = [];
    for (let i = 0; i <= 20; i++) pts.push(intake.evalAt(0.16 + 0.68 * (i / 20), 0.5, 0.004));
    parent.add(sweepFrames(pts, [[-0.012, 0], [0.012, 0], [0.012, 0.01], [-0.012, 0.01]], trimMat));
}

/** Round fog lamp seated in a dark pocket at the intake's outer corner. */
function buildFogLamp(parent, s) {
    const y = 0.455;
    const sec = S(y);
    const p = sectionPoint(sec, 'cornerF', s, 0.32);
    const frame = {
        p: new THREE.Vector3(p.x, y, p.z),
        n: new THREE.Vector3(p.nx, 0, p.nz),
        t: new THREE.Vector3(-p.nz, 0, p.nx)
    };
    const pocket = new THREE.Mesh(new THREE.CircleGeometry(0.068, 28), sashMat);
    parent.add(placeOnSurface(pocket, frame, 0.003));
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.008, 8, 24), chromeMat);
    parent.add(placeOnSurface(bezel, frame, 0.008));
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.042, 24), fogMat);
    parent.add(placeOnSurface(lens, frame, 0.005));
}

const markerAmber = new THREE.MeshStandardMaterial({
    color: 0xffa21a, emissive: 0xff7a00, emissiveIntensity: 0.25, roughness: 0.2
});
const markerRed = new THREE.MeshStandardMaterial({
    color: 0xc8121a, emissive: 0x7a0508, emissiveIntensity: 0.25, roughness: 0.2
});

/** US-spec side markers: amber in the front bumper wrap, red in the rear. */
function buildSideMarkers(parent, s) {
    const place = (seg, theta, y, mat, w) => {
        const p = sectionPoint(S(y), seg, s, theta);
        const frame = {
            p: new THREE.Vector3(p.x, y, p.z),
            n: new THREE.Vector3(p.nx, 0, p.nz),
            t: new THREE.Vector3(p.nz * s, 0, -p.nx * s)
        };
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(w, 0.022, 0.006), mat);
        lamp.name = 'sideMarker';
        parent.add(placeOnSurface(lamp, frame, 0.003));
    };
    place('cornerF', 1.25, 0.58, markerAmber, 0.06);
    place('cornerR', 1.95, 0.49, markerRed, 0.06);
}

function buildExhaust(parent) {
    for (const s of [1, -1]) {
        const z = s * Math.abs(TAILPIPE_LOCAL.z);
        const tipGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.16, 20, 1, true);
        const tip = new THREE.Mesh(tipGeo, chromeMat);
        tip.rotation.z = Math.PI / 2;
        tip.position.set(TAILPIPE_LOCAL.x + 0.08, TAILPIPE_LOCAL.y, z);
        tip.name = 'exhaustTip';
        parent.add(tip);
        const bore = new THREE.Mesh(new THREE.CircleGeometry(0.036, 16), sashMat);
        bore.rotation.y = -Math.PI / 2;
        bore.position.set(TAILPIPE_LOCAL.x + 0.03, TAILPIPE_LOCAL.y, z);
        parent.add(bore);
    }
}
