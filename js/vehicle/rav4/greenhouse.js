// [TRACE: ARCHITECTURE.md]
/**
 * Greenhouse: A/B/D pillars, windshield, quarter glass, roof band, roof cap,
 * rear spoiler. Door glass and the tailgate window are cut from the same
 * greenSection surface in closures.js.
 */

import { bodyPaint, sashMat, glassMat, windshieldMat, taillightMat } from './materials.js';
import {
    ROOF_EDGE_Y, ROOF_CROWN, B_PILLAR_X, REAR_DOOR_X,
    greenSection, sideTag, beltY, dPillarLineX, tailgateHalfUpper, roofEdgeY, roofBandY
} from './spec.js';
import { makePatch, makeRingCap, sampleOutline, sweepFrames, fullLoopSpans } from './skin.js';
import { sweepEndCaps } from './geoHelpers.js';

const G = greenSection;
const HALF_PI = Math.PI / 2;
export const GREEN_REF_Y = 1.30;

const SASH_PROFILE = [[-0.017, -0.012], [0.017, -0.012], [0.017, 0.004], [-0.017, 0.004]];

/** Belt-to-roof-band patch on the greenhouse surface. */
export function greenPatch(spans, mat, extra = {}) {
    return makePatch({
        section: G,
        spans,
        yLo: (ref) => beltY(ref.x),
        yHi: (ref) => roofBandY(ref.at(roofBandY(ref.x)).x),
        refY: GREEN_REF_Y,
        mat,
        ...extra
    });
}

/** Recessed glass + black sash ring swept around its exact outline. */
export function framedGlass(parent, spans, name, extra = {}, mat = glassMat) {
    const glass = greenPatch(spans, mat, { offset: -0.006, name, ...extra });
    glass.mesh.castShadow = false;
    parent.add(glass.mesh);
    const frame = sweepFrames(glass.outline(0.006), SASH_PROFILE, sashMat, true);
    frame.name = `${name}_sash`;
    parent.add(frame);
    return glass;
}

export const frontDoorGlassSpans = (s) => [{
    seg: 'side', side: s, from: B_PILLAR_X[1], to: (sec) => sec.xF - sec.rF - 0.04
}];
export const rearDoorGlassSpans = (s) => [{
    seg: 'side', side: s, from: REAR_DOOR_X[0], to: B_PILLAR_X[0]
}];
export const tailgateUpperSpans = () => [{
    seg: 'rear', from: (sec) => -tailgateHalfUpper(sec), to: (sec) => tailgateHalfUpper(sec)
}];

export function buildGreenhouse(bodyGroup) {
    const g = new THREE.Group();
    g.name = 'greenhouse';
    bodyGroup.add(g);

    for (const s of [1, -1]) buildPillars(g, s);

    framedGlass(g, [{ seg: 'front', from: -9, to: 9 }], 'windshield', {
        // Base sinks just under the hood line: the hood crown is zero at its
        // outer corners, so any lift here shows as a gap at the A-pillar feet.
        yLo: 1.028,
        gapLo: 0
    }, windshieldMat);
    buildRoof(g);
    buildSpoiler(g);
    buildWipers(g);
    return g;
}

function buildPillars(parent, s) {
    const tag = sideTag(s);

    // A-pillar: front corner + short flank strip, body color
    parent.add(greenPatch([
        { seg: 'cornerF', side: s, from: 0, to: HALF_PI },
        {
            seg: 'side', side: s,
            from: (sec) => sec.xF - sec.rF,
            to: (sec) => sec.xF - sec.rF - 0.04
        }
    ], bodyPaint, {
        name: `aPillar_${tag}`,
        // Foot seats on the cowl/fender line instead of a shut-line gap above it.
        yLo: (ref) => beltY(ref.x) - 0.003,
        gapLo: 0
    }).mesh);

    // B-pillar: blacked-out between door sashes
    parent.add(greenPatch([
        { seg: 'side', side: s, from: B_PILLAR_X[1], to: B_PILLAR_X[0] }
    ], sashMat, { name: `bPillar_${tag}`, offset: -0.004 }).mesh);

    // Signature XA30 quarter window, rear edge raked forward
    framedGlass(parent, [
        { seg: 'side', side: s, from: REAR_DOOR_X[0], to: (sec) => dPillarLineX(sec.y) }
    ], `quarterGlass_${tag}`);

    // Wide body-color D-pillar wrapping the rear corner to the tailgate
    parent.add(greenPatch([
        { seg: 'side', side: s, from: (sec) => dPillarLineX(sec.y), to: -9 },
        { seg: 'cornerR', side: s, from: HALF_PI, to: Math.PI },
        {
            seg: 'rear',
            from: (sec) => s * (sec.hw - sec.rR),
            to: (sec) => s * tailgateHalfUpper(sec)
        }
    ], bodyPaint, { name: `dPillar_${tag}` }).mesh);
}

function buildRoof(parent) {
    // Roof band: drip-rail strip tying every pillar and frame to the roof
    const band = makePatch({
        section: G,
        spans: fullLoopSpans(),
        yLo: (ref) => roofBandY(ref.x),
        yHi: (ref) => roofEdgeY(ref.x),
        refY: 1.63,
        range: [0, 0],
        gapLo: 0,
        gapHi: 0,
        mat: bodyPaint,
        name: 'roofBand'
    });
    parent.add(band.mesh);
    // Pillars, frames and tailgate stop 4 mm under the band; without a flange
    // behind that shut line the slit looked clean through the car to the sky.
    const flange = makePatch({
        section: G,
        spans: fullLoopSpans(),
        yLo: (ref) => roofBandY(ref.x) - 0.02,
        yHi: (ref) => roofBandY(ref.x) + 0.008,
        refY: 1.63,
        range: [0, 0],
        gapLo: 0,
        gapHi: 0,
        offset: -0.016,
        mat: sashMat,
        name: 'roofBandFlange'
    });
    parent.add(flange.mesh);

    const frames = sampleOutline(G, fullLoopSpans(), ROOF_EDGE_Y, 0.03, roofEdgeY);
    frames.pop();
    const sec = G(ROOF_EDGE_Y);
    const roof = makeRingCap(
        frames.map(f => f.p), sec.xR + 0.5, sec.xF - 0.35, ROOF_CROWN, bodyPaint, 8
    );
    roof.name = 'roof';
    parent.add(roof);
    parent.add(buildMoonroof(sec.hw));
}

/** Limited power moonroof: tinted panel draped on the roof crown. */
function buildMoonroof(roofHalf) {
    const geo = new THREE.PlaneGeometry(0.72, 0.84, 12, 14);
    geo.rotateX(-HALF_PI);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const r = Math.min(1, Math.abs(pos.getZ(i)) / roofHalf);
        const x = pos.getX(i) - 0.50;
        pos.setY(i, roofEdgeY(x) + ROOF_CROWN * (1 - Math.pow(r, 2.2)) + 0.003);
    }
    geo.computeVertexNormals();
    const g = new THREE.Group();
    g.name = 'moonroof';
    const glass = new THREE.Mesh(geo, sashMat);
    glass.position.x = -0.50;
    g.add(glass);
    return g;
}

/** Integrated roof spoiler swept along the rear roof edge + LED 3rd brake light. */
function buildSpoiler(parent) {
    const spans = [
        { seg: 'cornerR', side: -1, from: 2.55, to: Math.PI },
        { seg: 'rear', from: -9, to: 9 },
        { seg: 'cornerR', side: 1, from: Math.PI, to: 2.55 }
    ];
    const frames = sampleOutline(G, spans, ROOF_EDGE_Y, 0.025, (x) => roofEdgeY(x) - 0.004);
    const profile = [[-0.03, -0.004], [0.03, -0.004], [0.022, 0.055], [-0.004, 0.066]];
    const spoiler = sweepFrames(frames, profile, bodyPaint, false);
    spoiler.name = 'spoiler';
    parent.add(spoiler);
    // Open sweep ends showed the wing as a hollow shell from the side.
    spoiler.add(sweepEndCaps(spoiler, profile.length));

    const yTop = roofEdgeY(-2.1);
    const sec = G(yTop);
    const brake = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.022, 0.36), taillightMat);
    brake.position.set(sec.xR - sec.bR - 0.058, yTop, 0);
    brake.name = 'thirdBrakeLight';
    parent.add(brake);
}

function buildWipers(parent) {
    // Parked blades rest on the glass just above the cowl
    const sec = G(1.06);
    for (const [z, len] of [[0.28, 0.60], [-0.30, 0.52]]) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.012, len), sashMat);
        blade.position.set(sec.xF + sec.bF * 0.8 + 0.004, 1.062, z);
        blade.rotation.z = 0.86;
        blade.name = 'wiper';
        parent.add(blade);
    }
}
