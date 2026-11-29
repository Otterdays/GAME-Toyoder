// [TRACE: ARCHITECTURE.md]
/**
 * Closures: front doors, rear doors, side-hinged tailgate + spare tire.
 * Each closure is modelled in body coordinates from the shared surface, then
 * re-parented under its hinge pivot via a counter-offset "content" group, so a
 * closed door sits exactly in its opening and swings about its real hinge.
 */

import {
    bodyPaint, trimMat, chromeMat, interiorMat, sashMat, rubberMat
} from './materials.js';
import {
    ROCKER_TOP, CLADDING_TOP, FRONT_DOOR_X, REAR_DOOR_X, REAR_BUMPER_TOP, B_PILLAR_X,
    TAILGATE_HALF_LOW, lowerSection, halfWidth, rearX, beltY, archY, tailgateHalfUpper,
    roofBandY, sideTag
} from './spec.js';
import { makePatch, sweepFrames, placeOnSurface } from './skin.js';
import { framedGlass, greenPatch, frontDoorGlassSpans, rearDoorGlassSpans } from './greenhouse.js';
import { buildToyotaEmblem } from './limitedTrim.js';
import { buildMirror } from './sideMirror.js';
import { doorPivotL, doorPivotR, doorPivotB, rearDoorPivotL, rearDoorPivotR } from './doors.js';
import { buildDoorTrim } from './cabin/doorTrim.js';
import { buildLicensePlate } from './licensePlate.js';

const S = lowerSection;
const GLASS_LO = 1.12;
const GLASS_HI = roofBandY(-2.05) - 0.022;
const TG_STRIP = 0.045;
// NOTE: raised from 0.95 so the plate (right of it) clears the tire disc.
const SPARE_Y = 0.985;
/** Half-width of the dark flange behind each tailgate shut line. */
const SEAM_BACK = 0.03;
const JAMB = [[-0.002, -0.004], [0.002, -0.004], [0.002, -0.09], [-0.002, -0.09]];

export let spareTireCoverObj = null;

function hingeContent(pivot, hinge, bodyGroup, name) {
    pivot.position.copy(hinge);
    pivot.name = name;
    const content = new THREE.Group();
    content.position.copy(hinge).negate();
    pivot.add(content);
    bodyGroup.add(pivot);
    return content;
}

export function buildClosures(bodyGroup) {
    for (const s of [1, -1]) {
        const tag = sideTag(s);
        const front = hingeContent(
            s > 0 ? doorPivotR : doorPivotL,
            new THREE.Vector3(FRONT_DOOR_X[1], 0.70, s * halfWidth(0.70)),
            bodyGroup, `frontDoor_${tag}`
        );
        buildDoor(front, s, FRONT_DOOR_X, 0.11, frontDoorGlassSpans(s));
        buildAperture(bodyGroup, s, FRONT_DOOR_X);
        buildMirror(front, s);

        const rear = hingeContent(
            s > 0 ? rearDoorPivotR : rearDoorPivotL,
            new THREE.Vector3(REAR_DOOR_X[1], 0.70, s * halfWidth(0.70)),
            bodyGroup, `rearDoor_${tag}`
        );
        buildDoor(rear, s, REAR_DOOR_X, 0.15, rearDoorGlassSpans(s));
        buildAperture(bodyGroup, s, REAR_DOOR_X);
        buildLowerBPillar(bodyGroup, s);
    }

    const hingeY = 0.86;
    const tailgate = hingeContent(
        doorPivotB,
        new THREE.Vector3(rearX(hingeY), hingeY, -TAILGATE_HALF_LOW),
        bodyGroup, 'tailgate'
    );
    buildTailgate(tailgate);
    buildTailgateSeamBacking(bodyGroup);
}

/**
 * Dark body flange behind the tailgate's shut lines. Without it the 8 mm gap
 * between tailgate and D-pillars / roof band / bumper looked straight through
 * the cabin (seat trim and windshield showed as light slivers).
 */
function buildTailgateSeamBacking(bodyGroup) {
    const g = new THREE.Group();
    g.name = 'tailgateSeamBacking';
    const opts = { range: [0, 0], gapLo: 0, gapHi: 0, offset: -0.016, mat: sashMat };
    const yBelt = (ref) => beltY(ref.x);
    for (const s of [1, -1]) {
        const edge = (sec) => tailgateHalfUpper(sec);
        g.add(greenPatch([{
            seg: 'rear',
            from: (sec) => s * (edge(sec) - SEAM_BACK),
            to: (sec) => s * (edge(sec) + SEAM_BACK)
        }], sashMat, { ...opts, yLo: (ref) => beltY(ref.x) - 0.02 }).mesh);
        g.add(makePatch({
            section: S, refY: 0.85, yLo: REAR_BUMPER_TOP - 0.02, yHi: yBelt, ...opts,
            spans: [{
                seg: 'rear', from: s * (TAILGATE_HALF_LOW - SEAM_BACK),
                to: s * (TAILGATE_HALF_LOW + SEAM_BACK)
            }]
        }).mesh);
    }
    const across = (pad) => [{
        seg: 'rear',
        from: (sec) => -(tailgateHalfUpper(sec) + pad),
        to: (sec) => tailgateHalfUpper(sec) + pad
    }];
    g.add(greenPatch(across(SEAM_BACK), sashMat, {
        ...opts, yLo: (ref) => roofBandY(ref.x) - 0.03, yHi: (ref) => roofBandY(ref.x) + 0.006
    }).mesh);
    g.add(makePatch({
        section: S, refY: 0.85, ...opts,
        yLo: REAR_BUMPER_TOP - 0.02, yHi: REAR_BUMPER_TOP + 0.03,
        spans: [{
            seg: 'rear', from: -(TAILGATE_HALF_LOW + SEAM_BACK), to: TAILGATE_HALF_LOW + SEAM_BACK
        }]
    }).mesh);
    bodyGroup.add(g);
}

/**
 * Body-side door aperture: a painted jamb wall traced exactly along the door
 * opening (front edge, sill, rear edge), visible only when the door is open.
 */
function buildAperture(bodyGroup, s, xRange) {
    const opening = makePatch({
        section: S,
        spans: [{ seg: 'side', side: s, from: xRange[1], to: xRange[0] }],
        yLo: (ref) => Math.max(ROCKER_TOP, archY(ref.x)),
        yHi: (ref) => beltY(ref.x),
        range: [0, 0], gapLo: 0, gapHi: 0, mat: bodyPaint
    });
    const path = [];
    const N = 16;
    for (let j = N; j >= 0; j--) path.push(opening.evalAt(0, j / N));
    for (let i = 1; i <= 32; i++) path.push(opening.evalAt(i / 32, 0));
    for (let j = 1; j <= N; j++) path.push(opening.evalAt(1, j / N));
    const jamb = sweepFrames(path, JAMB, bodyPaint, false);
    jamb.name = `doorJamb_${sideTag(s)}`;
    bodyGroup.add(jamb);
}

/** Structural B-pillar below the belt, recessed behind the closed doors. */
function buildLowerBPillar(bodyGroup, s) {
    bodyGroup.add(makePatch({
        section: S,
        spans: [{ seg: 'side', side: s, from: B_PILLAR_X[1], to: B_PILLAR_X[0] }],
        yLo: ROCKER_TOP,
        yHi: (ref) => beltY(ref.x),
        offset: -0.075,
        mat: bodyPaint,
        name: `bPillarLower_${sideTag(s)}`
    }).mesh);
}

/** One side door: skin, cladding, shut faces, card, belt molding, glass, handle. */
function buildDoor(content, s, xRange, handleU, glassSpans) {
    const spans = [{ seg: 'side', side: s, from: xRange[1], to: xRange[0] }];
    const bottom = (ref) => Math.max(ROCKER_TOP, archY(ref.x));
    const top = (ref) => beltY(ref.x);

    const skin = makePatch({
        section: S, spans, yLo: bottom, yHi: top, mat: bodyPaint, name: 'doorSkin'
    });
    content.add(skin.mesh);

    content.add(makePatch({
        section: S, spans, yLo: bottom, yHi: CLADDING_TOP,
        offset: 0.004, mat: trimMat, name: 'doorCladding'
    }).mesh);

    const shut = [[-0.002, 0.0], [0.002, 0.0], [0.002, -0.065], [-0.002, -0.065]];
    content.add(sweepFrames(skin.outline(), shut, bodyPaint, true));

    const card = makePatch({
        section: S, spans, yLo: bottom, yHi: top, offset: -0.065,
        range: [0.01, -0.01], mat: interiorMat, name: 'doorCard'
    });
    content.add(card.mesh);
    const front = xRange === FRONT_DOOR_X;
    buildDoorTrim(content, card, { front, driver: front && s < 0 });

    const belt = [];
    for (let i = 0; i <= 30; i++) belt.push(skin.evalAt(i / 30, 1));
    const molding = [[-0.006, -0.002], [0.006, -0.002], [0.006, 0.007], [-0.006, 0.007]];
    content.add(sweepFrames(belt, molding, chromeMat, false));

    framedGlass(content, glassSpans, 'doorGlass');

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.022), chromeMat);
    content.add(placeOnSurface(handle, skin.evalAt(handleU, 0.82), 0.006));
}

function buildTailgate(content) {
    const lowSpans = [{ seg: 'rear', from: -TAILGATE_HALF_LOW, to: TAILGATE_HALF_LOW }];
    const lower = makePatch({
        section: S, spans: lowSpans, yLo: REAR_BUMPER_TOP, yHi: (ref) => beltY(ref.x),
        refY: 0.85, mat: bodyPaint, name: 'tailgateSkin'
    });
    content.add(lower.mesh);
    content.add(makePatch({
        section: S, spans: lowSpans, yLo: REAR_BUMPER_TOP, yHi: (ref) => beltY(ref.x),
        refY: 0.85, offset: -0.06, range: [0.02, -0.02], mat: trimMat, name: 'tailgateInner'
    }).mesh);

    buildTailgateUpper(content);
    buildSpare(content);
    buildTailgateHardware(content, lower);
}

function buildTailgateUpper(content) {
    const full = [{
        seg: 'rear', from: (sec) => -tailgateHalfUpper(sec), to: (sec) => tailgateHalfUpper(sec)
    }];
    content.add(greenPatch(full, bodyPaint, { yHi: GLASS_LO, name: 'tailgateBelt' }).mesh);
    content.add(greenPatch(full, bodyPaint, { yLo: GLASS_HI, name: 'tailgateHeader' }).mesh);
    for (const s of [1, -1]) {
        content.add(greenPatch([{
            seg: 'rear',
            from: (sec) => s * (tailgateHalfUpper(sec) - TG_STRIP),
            to: (sec) => s * tailgateHalfUpper(sec)
        }], bodyPaint, {
            yLo: GLASS_LO, yHi: GLASS_HI, gapLo: 0, gapHi: 0, name: 'tailgateStile'
        }).mesh);
    }
    const glass = framedGlass(content, [{
        seg: 'rear',
        from: (sec) => -(tailgateHalfUpper(sec) - TG_STRIP),
        to: (sec) => tailgateHalfUpper(sec) - TG_STRIP
    }], 'rearGlass', { yLo: GLASS_LO, yHi: GLASS_HI, range: [0, 0], gapLo: 0, gapHi: 0 });

    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.016, 0.014), sashMat);
    content.add(placeOnSurface(wiper, glass.evalAt(0.42, 0.12), 0.02));
    wiper.rotateZ(0.35);
}

/** Color-keyed hard-shell spare tire cover (Limited), hung on the tailgate. */
function buildSpare(content) {
    const sec = S(SPARE_Y);
    const faceX = sec.xR - sec.bR;
    spareTireCoverObj = new THREE.Group();
    spareTireCoverObj.name = 'spareTireCover';
    spareTireCoverObj.position.set(faceX - 0.012, SPARE_Y, 0);
    spareTireCoverObj.rotation.z = Math.PI / 2;

    // Depth budget ~0.21 m behind the tailgate (overall length ≈ 4.6 m with spare)
    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.02, 20), trimMat);
    spareTireCoverObj.add(mount);

    const tireGeo = new THREE.CylinderGeometry(0.345, 0.345, 0.15, 40, 1, true);
    const tire = new THREE.Mesh(tireGeo, rubberMat);
    tire.position.y = 0.085;
    spareTireCoverObj.add(tire);

    const shellGeo = new THREE.CylinderGeometry(0.335, 0.358, 0.14, 48, 1, true);
    const shell = new THREE.Mesh(shellGeo, bodyPaint);
    shell.position.y = 0.095;
    spareTireCoverObj.add(shell);

    const rise = 0.03;
    const domeR = (0.335 * 0.335 + rise * rise) / (2 * rise);
    const domeA = Math.asin(0.335 / domeR);
    const dome = new THREE.Mesh(
        new THREE.SphereGeometry(domeR, 48, 6, 0, Math.PI * 2, 0, domeA),
        bodyPaint
    );
    dome.position.y = 0.165 - domeR * Math.cos(domeA);
    spareTireCoverObj.add(dome);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.007, 8, 48), chromeMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.165 + rise * (1 - (0.24 / 0.335) ** 2) + 0.002;
    spareTireCoverObj.add(ring);

    const emblem = buildToyotaEmblem(0.07);
    // Quarter-turn in its own plane first: the cover is rolled 90° about Z,
    // which would otherwise stand the emblem's long axis upright.
    emblem.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    emblem.position.y = 0.165 + rise + 0.004;
    spareTireCoverObj.add(emblem);

    content.add(spareTireCoverObj);
}

function buildTailgateHardware(content, lower) {
    buildLicensePlate(content);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.022), chromeMat);
    content.add(placeOnSurface(handle, lower.evalAt(0.87, 0.62), 0.01));

    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.028, 0.008), chromeMat);
    content.add(placeOnSurface(badge, lower.evalAt(0.12, 0.30), 0.008));
    const v6 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.028, 0.008), chromeMat);
    content.add(placeOnSurface(v6, lower.evalAt(0.13, 0.20), 0.008));
}
