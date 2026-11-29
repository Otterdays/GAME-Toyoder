// [TRACE: ROADMAP.md]
/**
 * Procedural AI Highway Traffic
 * Spawns stylized cruising vehicles across both lanes with glowing headlights/taillights,
 * smooth recycling ahead of the player, collision response, and near-miss scoring.
 */

import { scene } from '../engine.js';
import { spawnSparks } from '../particles.js';

const TRAFFIC_COUNT = 5;
const SPAWN_AHEAD_MIN = 85;
const SPAWN_AHEAD_MAX = 280;
const DESPAWN_BEHIND = 45;

const PAINT_PALETTE = [0xd93829, 0x2b6cb0, 0xe2e8f0, 0xf6ad55, 0x2f855a, 0x718096, 0x805ad5];

const glassMat = new THREE.MeshStandardMaterial({
    color: 0x111827, roughness: 0.15, metalness: 0.8
});
const wheelMat = new THREE.MeshStandardMaterial({ color: 0x161618, roughness: 0.85 });
const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, emissive: 0xfff5cc, emissiveIntensity: 2.2
});
const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff1122, emissive: 0xff0022, emissiveIntensity: 1.8
});

const vehicles = [];

function createTrafficMesh(colorHex, isSuv) {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
        color: colorHex, metalness: 0.65, roughness: 0.28
    });

    const len = isSuv ? 4.4 : 4.2;
    const bodyH = isSuv ? 0.78 : 0.62;
    const cabinH = isSuv ? 0.68 : 0.56;
    const cabinLen = isSuv ? 2.6 : 2.1;

    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.86, bodyH, len), bodyMat);
    lower.position.y = 0.34 + bodyH * 0.5;
    lower.castShadow = true;
    g.add(lower);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, cabinH, cabinLen), bodyMat);
    cabin.position.set(0, 0.34 + bodyH + cabinH * 0.45, -0.2);
    cabin.castShadow = true;
    g.add(cabin);

    const glass = new THREE.Mesh(
        new THREE.BoxGeometry(1.69, cabinH * 0.72, cabinLen * 0.86),
        glassMat
    );
    glass.position.copy(cabin.position);
    g.add(glass);

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10);
    for (const [wx, wz] of [[-0.9, 1.3], [0.9, 1.3], [-0.9, -1.3], [0.9, -1.3]]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, 0.34, wz);
        g.add(w);
    }

    // Headlights (+Z front) & Taillights (-Z rear)
    for (const lx of [-0.62, 0.62]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), headMat);
        hl.position.set(lx, 0.72, len * 0.5 + 0.02);
        g.add(hl);

        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.08), tailMat);
        tl.position.set(lx, 0.74, -len * 0.5 - 0.02);
        g.add(tl);
    }

    return g;
}

function placeAhead(car, playerZ, extraOffset = 0) {
    // Lane -2.8 (right) cruises same direction; Lane +2.8 (left) cruises faster or slower
    const lane = Math.random() < 0.5 ? -2.8 : 2.8;
    const z = playerZ + SPAWN_AHEAD_MIN + Math.random() * (SPAWN_AHEAD_MAX - SPAWN_AHEAD_MIN) + extraOffset;
    car.mesh.position.set(lane, 0.01, z);
    car.mesh.rotation.y = 0; // Facing +Z
    car.speed = lane < 0 ? (11 + Math.random() * 5) : (14 + Math.random() * 6);
    car.nearMissed = false;
    car.hitCooldown = 0;
}

export function initTraffic(playerZ = 0) {
    clearTraffic();
    for (let i = 0; i < TRAFFIC_COUNT; i++) {
        const color = PAINT_PALETTE[i % PAINT_PALETTE.length];
        const isSuv = i % 3 === 0;
        const mesh = createTrafficMesh(color, isSuv);
        scene.add(mesh);

        const entry = { mesh, speed: 13, nearMissed: false, hitCooldown: 0 };
        placeAhead(entry, playerZ, i * 48);
        vehicles.push(entry);
    }
}

export function updateTraffic(playerPos, playerSpeed, dt) {
    let hitTraffic = false;
    let trafficNearMiss = false;
    let pushAngle = 0;

    if (vehicles.length === 0) {
        initTraffic(playerPos.z);
    }

    for (const v of vehicles) {
        v.mesh.position.z += v.speed * dt;
        if (v.hitCooldown > 0) v.hitCooldown -= dt;

        // Recycle vehicles far behind or way too far ahead
        const relZ = v.mesh.position.z - playerPos.z;
        if (relZ < -DESPAWN_BEHIND || relZ > SPAWN_AHEAD_MAX + 90) {
            placeAhead(v, playerPos.z);
            continue;
        }

        const dx = playerPos.x - v.mesh.position.x;
        const dz = playerPos.z - v.mesh.position.z;

        // Oriented bounding box check (car ~2.0m wide, ~4.5m long)
        if (v.hitCooldown <= 0 && Math.abs(dx) < 1.85 && Math.abs(dz) < 4.1) {
            hitTraffic = true;
            v.hitCooldown = 0.7;
            v.nearMissed = true;
            // Push player sideways out of overlap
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

        // High-speed near-miss pass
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

export function clearTraffic() {
    for (const v of vehicles) {
        scene.remove(v.mesh);
    }
    vehicles.length = 0;
}
