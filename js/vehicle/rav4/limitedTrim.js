// [TRACE: ARCHITECTURE.md]
/**
 * 2012 RAV4 V6 Limited trim: roof rails + crossbars seated on the roof crown,
 * Toyota emblem builder. (Side mirrors live in sideMirror.js.)
 */

import { trimMat, chromeMat, rackMat } from './materials.js';
import { ROOF_EDGE_Y, ROOF_CROWN, greenSection, roofEdgeY } from './spec.js';

export let roofRackObj = null;

/** Height of the roof crown at (x, z), matching makeRingCap's profile. */
function roofYAt(x, z) {
    const half = greenSection(ROOF_EDGE_Y).hw;
    const r = Math.min(1, Math.abs(z) / half);
    return roofEdgeY(x) + ROOF_CROWN * (1 - Math.pow(r, 2.2));
}

export function buildRoofRack(bodyGroup) {
    roofRackObj = new THREE.Group();
    roofRackObj.name = 'limitedRoofRack';
    const railZ = greenSection(ROOF_EDGE_Y).hw - 0.13;
    const x0 = -1.80;
    const x1 = 0.02;
    const rise = 0.05;

    for (const s of [1, -1]) {
        const z = s * railZ;
        const at = (x, lift) => new THREE.Vector3(x, roofYAt(x, z) + lift, z);
        const path = new THREE.CatmullRomCurve3([
            at(x0, 0.008), at(x0 + 0.12, rise), at((x0 + x1) / 2, rise + 0.004),
            at(x1 - 0.12, rise), at(x1, 0.008)
        ]);
        const rail = new THREE.Mesh(new THREE.TubeGeometry(path, 64, 0.017, 12, false), rackMat);
        rail.castShadow = true;
        rail.name = 'roofRail';
        roofRackObj.add(rail);
        for (const x of [x0 + 0.04, x1 - 0.04]) {
            const foot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.024, 0.05), trimMat);
            foot.position.copy(at(x, 0.008));
            roofRackObj.add(foot);
        }
    }

    for (const x of [-0.30, -1.32]) {
        const y = roofYAt(x, railZ) + rise + 0.006;
        const barGeo = new THREE.CylinderGeometry(0.014, 0.014, railZ * 2, 12);
        const bar = new THREE.Mesh(barGeo, trimMat);
        bar.rotation.x = Math.PI / 2;
        bar.position.set(x, y + 0.012, 0);
        bar.castShadow = true;
        roofRackObj.add(bar);
        for (const s of [1, -1]) {
            const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.045), rackMat);
            clamp.position.set(x, y, s * railZ);
            roofRackObj.add(clamp);
        }
    }
    bodyGroup.add(roofRackObj);
}

/** Toyota 3-oval emblem lying in the XY plane, facing +Z. */
export function buildToyotaEmblem(scale) {
    const g = new THREE.Group();
    g.name = 'toyotaEmblem';
    const outer = new THREE.Mesh(new THREE.TorusGeometry(scale, scale * 0.16, 8, 24), chromeMat);
    outer.scale.set(1.35, 0.92, 1);
    g.add(outer);
    const ringGeo = (r) => new THREE.TorusGeometry(scale * r, scale * 0.13, 8, 20);
    const innerV = new THREE.Mesh(ringGeo(0.72), chromeMat);
    innerV.scale.set(0.45, 0.92, 1);
    g.add(innerV);
    const innerH = new THREE.Mesh(ringGeo(0.65), chromeMat);
    innerH.scale.set(1.05, 0.38, 1);
    innerH.position.y = scale * 0.24;
    g.add(innerH);
    return g;
}
