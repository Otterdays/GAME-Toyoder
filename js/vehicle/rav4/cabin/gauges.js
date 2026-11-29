// [TRACE: ARCHITECTURE.md]
/**
 * Three-ring Optitron cluster (tach | speedo | fuel) under a hooded binnacle,
 * aimed at the driver's eye point. Needles are live: updateGauges() drives them
 * from the physics speed and RPM.
 */

import { dashTopMat, pianoBlackMat, silverTrimMat, dialTexture, litMat } from './cabinMats.js';
import { CLUSTER, DRIVER_EYE } from './layout.js';

const A0 = Math.PI * 0.75;
const SWEEP = Math.PI * 1.5;
const SPEED_MAX_MPH = 140;
const RPM_MAX = 7000;

const needleMat = new THREE.MeshStandardMaterial({
    color: 0xff5a1f, emissive: 0xff3b0a, emissiveIntensity: 1.1, roughness: 0.4
});

const needles = { speed: null, tach: null, fuel: null };

const DIALS = [
    {
        key: 'tach', x: -0.108, r: 0.052,
        face: { ticks: 28, majorEvery: 4, red: 6 / 7, font: 24, label: 'x1000 r/min',
            labels: ['0', '1', '2', '3', '4', '5', '6', '7'] }
    },
    {
        key: 'speed', x: 0, r: 0.066,
        face: { ticks: 28, majorEvery: 4, font: 19, label: 'MPH',
            labels: ['0', '20', '40', '60', '80', '100', '120', '140'] }
    },
    {
        key: 'fuel', x: 0.106, r: 0.046,
        face: { ticks: 8, majorEvery: 4, font: 26, label: 'FUEL', labels: ['E', '½', 'F'] }
    }
];

/** Plane angle for a dial fraction f (canvas sweeps clockwise; plane is CCW). */
const angleFor = (f) => -(A0 + SWEEP * THREE.MathUtils.clamp(f, 0, 1));

function buildDial(cfg) {
    const g = new THREE.Group();
    g.position.x = cfg.x;
    const face = new THREE.Mesh(new THREE.CircleGeometry(cfg.r, 40), litMat(dialTexture(cfg.face)));
    g.add(face);
    const ringGeo = new THREE.TorusGeometry(cfg.r + 0.003, 0.0035, 8, 40);
    const ring = new THREE.Mesh(ringGeo, silverTrimMat);
    ring.position.z = 0.002;
    g.add(ring);

    const pivot = new THREE.Group();
    pivot.position.z = 0.004;
    const needle = new THREE.Mesh(new THREE.BoxGeometry(cfg.r * 0.86, 0.0035, 0.002), needleMat);
    needle.position.x = cfg.r * 0.36;
    pivot.add(needle);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.004, 16), pianoBlackMat);
    cap.rotation.x = Math.PI / 2;
    pivot.add(cap);
    g.add(pivot);
    needles[cfg.key] = pivot;
    return g;
}

/** Hooded binnacle shell: an open half-cylinder stretched wide over the dials. */
function buildBinnacle() {
    const g = new THREE.Group();
    const L = Math.PI * 1.12;
    const shell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.13, 0.11, 40, 1, true, Math.PI - L / 2, L),
        dashTopMat
    );
    shell.rotation.x = Math.PI / 2;
    shell.scale.set(1.5, 1, 1);
    shell.position.set(0, -0.01, 0.045);
    g.add(shell);
    const lip = new THREE.Mesh(
        new THREE.TorusGeometry(0.13, 0.006, 8, 40, L),
        dashTopMat
    );
    lip.rotation.z = Math.PI / 2 - L / 2;
    // Stretch in the parent frame (scale-before-rotate would skew the arc).
    const lipFrame = new THREE.Group();
    lipFrame.scale.set(1.5, 1, 1);
    lipFrame.position.set(0, -0.01, 0.1);
    lipFrame.add(lip);
    g.add(lipFrame);
    // Back wall follows the hood's full arch (half-ellipse 0.195 x 0.13 about
    // y = -0.01) down to the dash; a plain 0.16-tall plane left the top of the
    // hood open, so the binnacle read as see-through from the windshield.
    const RX = 0.13 * 1.5;
    const shape = new THREE.Shape();
    shape.moveTo(-RX, -0.09);
    shape.lineTo(RX, -0.09);
    shape.lineTo(RX, -0.01);
    shape.absellipse(0, -0.01, RX, 0.13, 0, Math.PI, false);
    shape.lineTo(-RX, -0.09);
    const back = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), dashTopMat);
    back.position.set(0, 0.0, -0.004);
    g.add(back);
    return g;
}

export function buildCluster(parent) {
    const g = new THREE.Group();
    g.name = 'instrumentCluster';
    g.position.set(CLUSTER.x, CLUSTER.y, CLUSTER.z);
    // Aim the face (+Z) at the driver's eye so the dials read square-on.
    g.lookAt(new THREE.Vector3(DRIVER_EYE.x, DRIVER_EYE.y, DRIVER_EYE.z));
    parent.add(g);
    g.add(buildBinnacle());
    for (const cfg of DIALS) g.add(buildDial(cfg));
    updateGauges(0, 0.13, 0.78);
    return g;
}

/** speedKmh: road speed; rpmRatio: rpm / 6500 as used by the HUD; fuel 0..1. */
export function updateGauges(speedKmh, rpmRatio, fuel) {
    if (needles.speed) needles.speed.rotation.z = angleFor(speedKmh / 1.609 / SPEED_MAX_MPH);
    if (needles.tach) needles.tach.rotation.z = angleFor((rpmRatio * 6500) / RPM_MAX);
    if (needles.fuel && fuel !== undefined) needles.fuel.rotation.z = angleFor(fuel);
}

export function gaugeNeedleAngles() {
    return {
        speed: needles.speed ? needles.speed.rotation.z : null,
        tach: needles.tach ? needles.tach.rotation.z : null
    };
}

export { angleFor as gaugeAngleFor };
