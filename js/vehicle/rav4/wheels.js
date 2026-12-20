// [TRACE: ROADMAP.md]
/** 2012 RAV4 225/65R17 wheel assembly — Lathe tire, rotor/caliper, 4 rim styles. */

import { wheelMat, rimMat, chromeMat } from './materials.js';
import { AXLE_F, AXLE_R, WHEEL_R, TRACK_HALF } from './spec.js';
import { buildToyotaEmblem } from './limitedTrim.js';

export const WHEEL_STYLE_NAMES = [
    'Limited 6-Spoke',
    'Dark Sport 10-Spoke',
    'Midnight Black Chrome',
    'Rugged Off-Road'
];

export let wheelFL = null;
export let wheelFR = null;
export let wheelRL = null;
export let wheelRR = null;
export let activeWheelStyle = 0;

/**
 * 225/65R17 tire (outer R 0.365 m, section 0.225 m) revolved about Z:
 * rounded shoulders, bulged sidewalls, four circumferential tread grooves.
 */
function createTireGeometry() {
    const R = 0.365;
    const pts = [[0.216, -0.100], [0.250, -0.112], [0.300, -0.117], [0.338, -0.112],
        [0.356, -0.100], [0.363, -0.090]];
    const grooves = [-0.068, -0.024, 0.024, 0.068];
    const tread = [-0.088];
    grooves.forEach((g) => tread.push(g - 0.006, g - 0.004, g + 0.004, g + 0.006));
    tread.push(0.088);
    tread.forEach((z) => {
        const inGroove = grooves.some((g) => Math.abs(z - g) < 0.0045);
        pts.push([inGroove ? R - 0.009 : R, z]);
    });
    pts.push([0.363, 0.090], [0.356, 0.100], [0.338, 0.112], [0.300, 0.117],
        [0.250, 0.112], [0.216, 0.100]);
    const geo = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 64);
    geo.rotateX(Math.PI / 2);
    return geo;
}

const sharedTireGeo = createTireGeometry();

/** Tapered spoke outline: narrow at the hub, flaring toward the rim. */
function spokeGeometry(r0, r1, w0, w1) {
    const sh = new THREE.Shape();
    sh.moveTo(r0, -w0 / 2);
    sh.lineTo(r1, -w1 / 2);
    sh.quadraticCurveTo(r1 + 0.012, 0, r1, w1 / 2);
    sh.lineTo(r0, w0 / 2);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
        depth: 0.022, bevelEnabled: true, bevelThickness: 0.005,
        bevelSize: 0.004, bevelSegments: 2, curveSegments: 6
    });
    geo.translate(0, 0, -0.011);
    return geo;
}

/**
 * Rim: barrel, outer lip, dished tapered spokes, hub, 5 lug nuts, emblem cap.
 * Spokes are dished inboard toward the rim like a cast alloy face.
 */
function addSpokeRim(styleGroup, count, mat, outerR, spokeWidth, sideSign) {
    const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(outerR, outerR, 0.19, 48, 1, true),
        barrelMat
    );
    barrel.rotation.x = Math.PI / 2;
    styleGroup.add(barrel);

    const lip = new THREE.Mesh(new THREE.TorusGeometry(outerR - 0.004, 0.011, 10, 64), mat);
    lip.position.z = sideSign * 0.088;
    styleGroup.add(lip);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.072, 0.045, 24), mat);
    hub.rotation.x = Math.PI / 2;
    hub.position.z = sideSign * 0.08;
    styleGroup.add(hub);

    const geo = spokeGeometry(0.05, outerR - 0.01, spokeWidth * 0.7, spokeWidth * 1.45);
    for (let i = 0; i < count; i++) {
        const holder = new THREE.Group();
        holder.rotation.z = (i / count) * Math.PI * 2 + Math.PI / 2;
        holder.position.z = sideSign * 0.083;
        const spoke = new THREE.Mesh(geo, mat);
        spoke.rotation.y = sideSign * 0.10;
        spoke.castShadow = true;
        holder.add(spoke);
        styleGroup.add(holder);
    }

    for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const lugGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 0.02, 6);
        const lug = new THREE.Mesh(lugGeo, chromeMat);
        lug.rotation.x = Math.PI / 2;
        lug.position.set(Math.cos(a) * 0.042, Math.sin(a) * 0.042, sideSign * 0.104);
        styleGroup.add(lug);
    }

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.012, 24), capMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.z = sideSign * 0.106;
    styleGroup.add(cap);
    const emblem = buildToyotaEmblem(0.012);
    emblem.position.z = sideSign * 0.113;
    if (sideSign < 0) emblem.rotation.y = Math.PI;
    styleGroup.add(emblem);
}

const std = (color, metalness, roughness) => new THREE.MeshStandardMaterial({
    color, metalness, roughness
});
const barrelMat = new THREE.MeshStandardMaterial({
    color: 0x3b3f46, metalness: 0.7, roughness: 0.52, side: THREE.DoubleSide
});
const backingMat = std(0x1b1d22, 0.4, 0.75);
const capMat = std(0x2a2d33, 0.6, 0.35);
const rotorMat = std(0x8a8e96, 0.75, 0.35);
const caliperMat = std(0x444852, 0.5, 0.45);
const sportRimMat = std(0x3a3e46, 0.75, 0.32);
const blackChromeRimMat = std(0x1a1c22, 0.94, 0.08);
const offRoadRimMat = std(0x4e525a, 0.65, 0.42);

function createWheel(sideSign) {
    const wg = new THREE.Group();

    // Non-spinning brake rotor + dust shield + caliper behind rim face
    const dustShield = new THREE.Mesh(
        new THREE.CylinderGeometry(0.196, 0.196, 0.008, 36), backingMat
    );
    dustShield.rotation.x = Math.PI / 2;
    dustShield.position.z = -sideSign * 0.024;
    wg.add(dustShield);

    const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.024, 40), rotorMat);
    rotor.rotation.x = Math.PI / 2;
    rotor.position.z = sideSign * 0.015;
    wg.add(rotor);

    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.11, 0.055), caliperMat);
    caliper.position.set(-0.12, 0.04, sideSign * 0.02);
    wg.add(caliper);

    const spinGroup = new THREE.Group();
    spinGroup.name = 'spinGroup';
    wg.add(spinGroup);

    const tire = new THREE.Mesh(sharedTireGeo, wheelMat);
    tire.castShadow = true;
    tire.receiveShadow = true;
    spinGroup.add(tire);

    for (let s = 0; s < 4; s++) {
        const sg = new THREE.Group();
        sg.name = `style_${s}`;
        sg.visible = s === 0;
        spinGroup.add(sg);
    }

    // Style 0: 2012 RAV4 Limited 17-in. 6-spoke alloy (per Toyota brochure)
    addSpokeRim(spinGroup.getObjectByName('style_0'), 6, rimMat, 0.218, 0.046, sideSign);
    // Style 1: Dark Sport 10-Spoke
    const style = (i) => spinGroup.getObjectByName(`style_${i}`);
    addSpokeRim(style(1), 10, sportRimMat, 0.218, 0.022, sideSign);
    // Style 2: Midnight Black Chrome 5-Spoke
    addSpokeRim(style(2), 5, blackChromeRimMat, 0.218, 0.054, sideSign);
    // Style 3: Rugged Off-Road 6-Spoke with beadlock ring
    const sg3 = spinGroup.getObjectByName('style_3');
    addSpokeRim(sg3, 6, offRoadRimMat, 0.212, 0.044, sideSign);
    const bead = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.016, 8, 24), rimMat);
    bead.position.z = sideSign * 0.095;
    sg3.add(bead);

    return wg;
}

export function mountWheels(carGroup) {
    const positions = [
        { wheel: 'wheelFL', x: AXLE_F, z: TRACK_HALF, side: 1 },
        { wheel: 'wheelFR', x: AXLE_F, z: -TRACK_HALF, side: -1 },
        { wheel: 'wheelRL', x: AXLE_R, z: TRACK_HALF, side: 1 },
        { wheel: 'wheelRR', x: AXLE_R, z: -TRACK_HALF, side: -1 }
    ];

    positions.forEach(({ wheel, x, z, side }) => {
        const w = createWheel(side);
        w.position.set(x, WHEEL_R, z);
        carGroup.add(w);
        if (wheel === 'wheelFL') wheelFL = w;
        if (wheel === 'wheelFR') wheelFR = w;
        if (wheel === 'wheelRL') wheelRL = w;
        if (wheel === 'wheelRR') wheelRR = w;
    });
}

export function setWheelStyle(styleId) {
    activeWheelStyle = styleId % WHEEL_STYLE_NAMES.length;
    [wheelFL, wheelFR, wheelRL, wheelRR].forEach(w => {
        if (!w) return;
        const spinG = w.getObjectByName('spinGroup');
        if (!spinG) return;
        for (let s = 0; s < 4; s++) {
            const sg = spinG.getObjectByName(`style_${s}`);
            if (sg) sg.visible = s === activeWheelStyle;
        }
    });
}

export function spinWheels(speed) {
    const spinRate = speed * 6.5;
    [wheelFL, wheelFR, wheelRL, wheelRR].forEach(w => {
        if (!w) return;
        const spinG = w.getObjectByName('spinGroup');
        if (spinG) spinG.rotation.z -= spinRate;
    });
}

export function steerFrontWheels(angle) {
    if (wheelFL) wheelFL.rotation.y = angle;
    if (wheelFR) wheelFR.rotation.y = angle;
}
