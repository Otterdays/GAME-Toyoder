// [TRACE: ARCHITECTURE.md]
/**
 * 2012 RAV4 swept headlights and vertical wraparound taillights, cut from the
 * same lower-body surface as the bumpers/fenders they sit between, plus
 * hazard flashing. Underglow lives in customization/underglow/.
 */

import {
    headlightMat, headlightHousingMat, taillightMat, reverseLightMat,
    indicatorMatL, indicatorMatR, chromeMat, lampBezelMat
} from './materials.js';
import {
    FENDER_FRONT_X, GRILLE_HALF, TAILLIGHT_SIDE_X, TAILGATE_HALF_LOW, REAR_BUMPER_TOP,
    lowerSection, beltY, lerp, sideTag
} from './spec.js';
import { makePatch, sweepFrames, placeOnSurface } from './skin.js';
import { headlightLow, hoodTop } from './lowerBody.js';

export { headlightMat, taillightMat };

const S = lowerSection;
const HALF_PI = Math.PI / 2;
const GASKET = [[-0.003, -0.02], [0.003, -0.02], [0.003, 0.0], [-0.003, 0.0]];

const clearLensMat = new THREE.MeshStandardMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.16,
    roughness: 0.04,
    metalness: 0.3,
    depthWrite: false
});

function headlightSpans(s) {
    const spans = [
        { seg: 'front', from: GRILLE_HALF, to: 9 },
        { seg: 'cornerF', side: 1, from: 0, to: HALF_PI },
        { seg: 'side', side: 1, from: 9, to: FENDER_FRONT_X }
    ];
    if (s > 0) return spans;
    return [
        { seg: 'side', side: -1, from: FENDER_FRONT_X, to: 9 },
        { seg: 'cornerF', side: -1, from: HALF_PI, to: 0 },
        { seg: 'front', from: -9, to: -GRILLE_HALF }
    ];
}

/** Swept XA30 headlight: recessed housing, flush clear lens, optics, amber signal. */
function buildHeadlight(parent, s) {
    const g = new THREE.Group();
    g.name = `headlight_${sideTag(s)}`;
    parent.add(g);
    const spans = headlightSpans(s);
    const base = { section: S, spans, yLo: headlightLow, yHi: hoodTop };
    const housing = makePatch({
        ...base, offset: -0.018, mat: headlightHousingMat, name: 'reflectorBowl'
    });
    g.add(housing.mesh);
    g.add(makePatch({
        ...base,
        yHi: (ref) => lerp(headlightLow(ref), hoodTop(ref), 0.3),
        offset: -0.015,
        mat: lampBezelMat,
        name: 'lowerBezel'
    }).mesh);
    // Gasket wall closes the recess between body opening and reflector bowl
    g.add(sweepFrames(housing.outline(0.018), GASKET, lampBezelMat, true));

    const lens = makePatch({ ...base, offset: 0.002, mat: clearLensMat, name: 'lens' });
    lens.mesh.castShadow = false;
    lens.mesh.renderOrder = 2;
    g.add(lens.mesh);

    const uOf = (u) => (s > 0 ? u : 1 - u);
    for (const [u, r] of [[0.16, 0.038], [0.35, 0.046]]) {
        const frame = housing.evalAt(uOf(u), 0.56);
        const cup = new THREE.Mesh(new THREE.TorusGeometry(r, 0.009, 10, 28), lampBezelMat);
        g.add(placeOnSurface(cup, frame, 0.003));
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.82, 0.004, 8, 28), chromeMat);
        g.add(placeOnSurface(ring, frame, 0.006));
        const projector = new THREE.Mesh(
            new THREE.SphereGeometry(r * 0.7, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
            headlightMat
        );
        projector.rotation.x = Math.PI / 2;
        const holder = new THREE.Group();
        holder.add(projector);
        g.add(placeOnSurface(holder, frame, 0.0));
    }

    // Amber turn signal: curved strip following the outer reflector bowl
    const strip = [];
    for (let i = 0; i <= 12; i++) strip.push(housing.evalAt(uOf(0.56 + 0.3 * (i / 12)), 0.5, 0.008));
    g.add(sweepFrames(strip, [[-0.014, 0], [0.014, 0], [0.014, 0.004], [-0.014, 0.004]],
        s > 0 ? indicatorMatR : indicatorMatL));

    const trim = [];
    for (let i = 0; i <= 24; i++) trim.push(housing.evalAt(i / 24, 0.9, 0.006));
    g.add(sweepFrames(trim, [[-0.003, 0], [0.003, 0], [0.003, 0.003], [-0.003, 0.003]], chromeMat));
}

function taillightSpans(s) {
    const spans = [
        { seg: 'side', side: s, from: TAILLIGHT_SIDE_X, to: -9 },
        { seg: 'cornerR', side: s, from: HALF_PI, to: Math.PI },
        { seg: 'rear', from: (sec) => s * (sec.hw - sec.rR), to: s * TAILGATE_HALF_LOW }
    ];
    return spans;
}

/** Tall vertical wraparound taillight: red / clear reverse / red bands. */
function buildTaillight(parent, s) {
    const g = new THREE.Group();
    g.name = `taillight_${sideTag(s)}`;
    parent.add(g);
    const spans = taillightSpans(s);
    const band = (f0, f1, mat, name) => makePatch({
        section: S,
        spans,
        refY: 0.85,
        yLo: (ref) => lerp(REAR_BUMPER_TOP, beltY(ref.x), f0),
        yHi: (ref) => lerp(REAR_BUMPER_TOP, beltY(ref.x), f1),
        gapLo: f0 === 0 ? 0.004 : 0.0015,
        gapHi: f1 === 1 ? 0.004 : 0.0015,
        offset: 0.004,
        mat,
        name
    });
    g.add(makePatch({
        section: S, spans, refY: 0.85, yLo: REAR_BUMPER_TOP, yHi: (ref) => beltY(ref.x),
        mat: lampBezelMat, name: 'housing'
    }).mesh);
    g.add(band(0.56, 1, taillightMat, 'tailUpper').mesh);
    const clear = band(0.33, 0.56, reverseLightMat, 'reverse');
    g.add(clear.mesh);
    g.add(band(0, 0.33, taillightMat, 'tailLower').mesh);

    const amber = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.03, 0.008),
        s > 0 ? indicatorMatR : indicatorMatL
    );
    g.add(placeOnSurface(amber, clear.evalAt(0.55, 0.5), 0.003));
}

export function buildExteriorLights(bodyGroup) {
    const g = new THREE.Group();
    g.name = 'exteriorLights';
    bodyGroup.add(g);
    for (const s of [1, -1]) {
        buildHeadlight(g, s);
        buildTaillight(g, s);
    }
}

export function updateHazards(t) {
    const isFlashing = Math.floor(t * 2.2) % 2 === 0;
    const intensity = isFlashing ? 2.5 : 0;
    indicatorMatL.emissiveIntensity = intensity;
    indicatorMatR.emissiveIntensity = intensity;
}
