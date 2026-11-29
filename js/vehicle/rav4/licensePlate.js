// [TRACE: ARCHITECTURE.md]
/**
 * Rear licence plate (US 12" x 6") on the tailgate, right of the spare tire.
 * The tailgate face is bulged, so a flat box placed on its tangent floats
 * off the panel at the edges; the plate is cut from the skin surface itself
 * and framed by a black bezel swept around its exact outline.
 */

import { lowerSection } from './spec.js';
import { makePatch, sweepFrames } from './skin.js';
import { sashMat } from './materials.js';

/** Plate centre (z, y) and size; z/y chosen to clear the spare tire disc. */
export const PLATE = Object.freeze({ w: 0.305, h: 0.152, z: 0.448, y: 0.69 });

const LIFT = 0.004;
const BEZEL = [[-0.007, -0.006], [0.007, -0.006], [0.007, 0.005], [-0.007, 0.005]];

function plateTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, '#f4f7fb');
    sky.addColorStop(1, '#dfe6ef');
    g.fillStyle = sky;
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = '#1d3f7a';
    g.lineWidth = 8;
    g.strokeRect(10, 10, 492, 236);
    g.fillStyle = '#1d3f7a';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 34px Arial';
    g.fillText('TOYODER', 256, 46);
    g.fillStyle = '#12203a';
    g.font = 'bold 118px Arial';
    g.fillText('RAV 4V6', 256, 140);
    g.fillStyle = '#b3242b';
    g.font = 'bold 26px Arial';
    g.fillText('2012 LIMITED', 256, 218);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
}

/** Adds plate + bezel to the tailgate content group (so it swings with it). */
export function buildLicensePlate(parent) {
    const mat = new THREE.MeshStandardMaterial({
        map: plateTexture(), roughness: 0.45, metalness: 0.1
    });
    const plate = makePatch({
        section: lowerSection,
        spans: [{ seg: 'rear', from: PLATE.z - PLATE.w / 2, to: PLATE.z + PLATE.w / 2 }],
        yLo: PLATE.y - PLATE.h / 2,
        yHi: PLATE.y + PLATE.h / 2,
        refY: PLATE.y,
        range: [0, 0], gapLo: 0, gapHi: 0,
        offset: LIFT, mat, name: 'licensePlate'
    });
    parent.add(plate.mesh);
    const bezel = sweepFrames(plate.outline(), BEZEL, sashMat, true);
    bezel.name = 'licensePlateBezel';
    parent.add(bezel);
    return plate;
}
