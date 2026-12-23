// [TRACE: ROADMAP.md]
/**
 * Procedural AI Highway Traffic
 * Spawns stylized cruising sedans, SUVs, and pickups across both lanes with
 * spinning wheels, contact shadows, night headlight pools, safe non-overlapping
 * lane spacing, collision response, and near-miss scoring.
 */

import { scene } from '../engine.js';
import { spawnSparks } from '../particles.js';

const TRAFFIC_COUNT = 5;
const SPAWN_AHEAD_MIN = 85;
const SPAWN_AHEAD_MAX = 280;
const DESPAWN_BEHIND = 45;
const WHEEL_RADIUS = 0.34;
const LANES = [-2.8, 2.8];

export const MIN_LANE_GAP_M = 28;
const MIN_CROSS_LANE_GAP_M = 14;

const PAINT_PALETTE = [
    0xd93829, 0x2b6cb0, 0xe2e8f0, 0xf6ad55, 0x2f855a, 0x718096, 0x805ad5
];
const BODY_TYPES = ['suv', 'sedan', 'pickup'];

const glassMat = new THREE.MeshStandardMaterial({
    color: 0x111827, roughness: 0.15, metalness: 0.8
});
const trimDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1c1e24, roughness: 0.78, metalness: 0.15
});
const wheelMat = new THREE.MeshStandardMaterial({ color: 0x161618, roughness: 0.85 });
const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, emissive: 0xfff5cc, emissiveIntensity: 2.2
});
const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff1122, emissive: 0xff0022, emissiveIntensity: 1.8
});
const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x050608, transparent: true, opacity: 0.42, depthWrite: false
});
const headBeamMat = new THREE.MeshBasicMaterial({
    color: 0xfff0c2, transparent: true, opacity: 0.0, depthWrite: false,
    blending: THREE.AdditiveBlending
});

const vehicles = [];

const VEHICLE_SPECS = {
    sedan: { len: 4.2, bodyH: 0.60, cabinH: 0.56, cabinLen: 2.15, cabinZ: -0.18 },
    suv: { len: 4.45, bodyH: 0.78, cabinH: 0.68, cabinLen: 2.7, cabinZ: -0.22 },
    pickup: { len: 4.85, bodyH: 0.74, cabinH: 0.64, cabinLen: 1.75, cabinZ: 0.42 }
};

function addChassisDetails(g, spec, bodyMat) {
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.86, spec.bodyH, spec.len), bodyMat);
    lower.position.y = WHEEL_RADIUS + spec.bodyH * 0.5;
    lower.castShadow = true;
    g.add(lower);

    const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.66, spec.cabinH, spec.cabinLen),
        bodyMat
    );
    cabin.position.set(0, WHEEL_RADIUS + spec.bodyH + spec.cabinH * 0.45, spec.cabinZ);
    cabin.castShadow = true;
    g.add(cabin);

    const glass = new THREE.Mesh(
        new THREE.BoxGeometry(1.69, spec.cabinH * 0.72, spec.cabinLen * 0.86),
        glassMat
    );
    glass.position.copy(cabin.position);
    g.add(glass);

    // Bumpers add visual weight and separate lower body from ground shadow
    for (const dir of [1, -1]) {
        const bumper = new THREE.Mesh(
            new THREE.BoxGeometry(1.9, 0.2, 0.14),
            trimDarkMat
        );
        bumper.position.set(0, WHEEL_RADIUS + 0.12, dir * (spec.len * 0.5 + 0.02));
        g.add(bumper);
    }

    // Contact shadow anchored just above asphalt
    const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(2.15, spec.len + 0.4),
        shadowMat
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    g.add(shadow);
}

function addWheelsAndLights(g, spec) {
    const wheelGeo = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.24, 12);
    const hubGeo = new THREE.BoxGeometry(0.26, 0.12, 0.42);
    const axleZ = spec.len * 0.31;
    const wheels = [];

    for (const [wx, wz] of [
        [-0.9, axleZ], [0.9, axleZ], [-0.9, -axleZ], [0.9, -axleZ]
    ]) {
        const w = new THREE.Group();
        w.position.set(wx, WHEEL_RADIUS, wz);
        const tire = new THREE.Mesh(wheelGeo, wheelMat);
        tire.rotation.z = Math.PI / 2;
        const hub = new THREE.Mesh(hubGeo, trimDarkMat);
        w.add(tire, hub);
        g.add(w);
        wheels.push(w);
    }

    for (const lx of [-0.62, 0.62]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), headMat);
        hl.position.set(lx, 0.72, spec.len * 0.5 + 0.03);
        g.add(hl);

        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.08), tailMat);
        tl.position.set(lx, 0.74, -spec.len * 0.5 - 0.03);
        g.add(tl);

        const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 7.5), headBeamMat);
        beam.rotation.x = -Math.PI / 2;
        beam.position.set(lx * 0.9, 0.035, spec.len * 0.5 + 3.9);
        g.add(beam);
    }
    return wheels;
}

function createTrafficMesh(colorHex, bodyType) {
    const g = new THREE.Group();
    const spec = VEHICLE_SPECS[bodyType] || VEHICLE_SPECS.sedan;
    const bodyMat = new THREE.MeshStandardMaterial({
        color: colorHex, metalness: 0.62, roughness: 0.30
    });
    addChassisDetails(g, spec, bodyMat);
    if (bodyType === 'pickup') {
        const bed = new THREE.Mesh(
            new THREE.BoxGeometry(1.52, 0.14, 1.85),
            trimDarkMat
        );
        bed.position.set(0, WHEEL_RADIUS + spec.bodyH + 0.02, -1.32);
        g.add(bed);
    }
    const wheels = addWheelsAndLights(g, spec);
    return { mesh: g, wheels };
}

function hasClearance(lane, z, self) {
    for (const other of vehicles) {
        if (other === self) continue;
        const dz = Math.abs(other.mesh.position.z - z);
        const sameLane = Math.abs(other.mesh.position.x - lane) < 0.5;
        if (sameLane && dz < MIN_LANE_GAP_M) return false;
        if (!sameLane && dz < MIN_CROSS_LANE_GAP_M) return false;
    }
    return true;
}

function placeAhead(car, playerZ, extraOffset = 0) {
    let lane = Math.random() < 0.5 ? LANES[0] : LANES[1];
    let z = playerZ + SPAWN_AHEAD_MIN
        + Math.random() * (SPAWN_AHEAD_MAX - SPAWN_AHEAD_MIN)
        + extraOffset;

    for (let attempt = 0; attempt < 12; attempt++) {
        if (hasClearance(lane, z, car)) break;
        if (attempt % 2 === 1) lane = lane === LANES[0] ? LANES[1] : LANES[0];
        z += MIN_LANE_GAP_M * 0.65;
    }

    car.mesh.position.set(lane, 0.01, z);
    car.mesh.rotation.y = 0;
    car.speed = lane < 0 ? (11 + Math.random() * 5) : (14 + Math.random() * 6);
    car.nearMissed = false;
    car.hitCooldown = 0;
}

export function initTraffic(playerZ = 0) {
    clearTraffic();
    for (let i = 0; i < TRAFFIC_COUNT; i++) {
        const color = PAINT_PALETTE[i % PAINT_PALETTE.length];
        const bodyType = BODY_TYPES[i % BODY_TYPES.length];
        const { mesh, wheels } = createTrafficMesh(color, bodyType);
        scene.add(mesh);

        const entry = {
            mesh, wheels, bodyType, speed: 13, nearMissed: false, hitCooldown: 0
        };
        placeAhead(entry, playerZ, i * 48);
        vehicles.push(entry);
    }
}

export function updateTraffic(playerPos, playerSpeed, dt, isNight = false) {
    let hitTraffic = false;
    let trafficNearMiss = false;
    let pushAngle = 0;

    if (vehicles.length === 0) initTraffic(playerPos.z);

    const targetBeam = isNight ? 0.24 : 0.0;
    if (Math.abs(headBeamMat.opacity - targetBeam) > 0.005) {
        headBeamMat.opacity += (targetBeam - headBeamMat.opacity) * Math.min(1, dt * 6);
    }

    for (const v of vehicles) {
        v.mesh.position.z += v.speed * dt;
        const spinDelta = (v.speed / WHEEL_RADIUS) * dt;
        for (const w of v.wheels) w.rotation.x += spinDelta;
        if (v.hitCooldown > 0) v.hitCooldown -= dt;

        const relZ = v.mesh.position.z - playerPos.z;
        if (relZ < -DESPAWN_BEHIND || relZ > SPAWN_AHEAD_MAX + 90) {
            placeAhead(v, playerPos.z);
            continue;
        }

        const dx = playerPos.x - v.mesh.position.x;
        const dz = playerPos.z - v.mesh.position.z;

        if (v.hitCooldown <= 0 && Math.abs(dx) < 1.85 && Math.abs(dz) < 4.1) {
            hitTraffic = true;
            v.hitCooldown = 0.7;
            v.nearMissed = true;
            const side = dx >= 0 ? 1 : -1;
            playerPos.x += side * 0.65;
            pushAngle = side * 0.12;
            spawnSparks(
                new THREE.Vector3(
                    (playerPos.x + v.mesh.position.x) * 0.5,
                    0.8,
                    (playerPos.z + v.mesh.position.z) * 0.5
                ),
                18
            );
            continue;
        }

        if (
            !v.nearMissed &&
            Math.abs(playerSpeed) > 0.22 &&
            Math.abs(dx) >= 1.85 && Math.abs(dx) < 3.45 &&
            Math.abs(dz) < 3.6
        ) {
            v.nearMissed = true;
            trafficNearMiss = true;
        }
    }

    return { hitTraffic, trafficNearMiss, pushAngle };
}

/** Read-only snapshot of active traffic for deterministic testing. */
export function getTrafficSnapshot() {
    return vehicles.map((v) => ({
        x: v.mesh.position.x,
        z: v.mesh.position.z,
        speed: v.speed,
        bodyType: v.bodyType,
        wheelAngle: v.wheels[0] ? v.wheels[0].rotation.x : 0
    }));
}

export function clearTraffic() {
    for (const v of vehicles) scene.remove(v.mesh);
    vehicles.length = 0;
}
