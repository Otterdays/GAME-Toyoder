// [TRACE: ROADMAP.md]
/**
 * Rain Weather VFX Module
 * Pooled LineSegments rain volume that tracks the active anchor (car or origin)
 * with zero per-frame geometry allocations.
 */

import { scene } from '../engine.js';

const DROP_COUNT = 900;
const BOX_X = 46;
const BOX_Y = 24;
const BOX_Z = 56;
const DROP_LEN = 1.05;
const FALL_SPEED = 24.0;
const WIND_X = -1.6;

const positions = new Float32Array(DROP_COUNT * 2 * 3);
const velocities = new Float32Array(DROP_COUNT);
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

const material = new THREE.LineBasicMaterial({
    color: 0xc2daf2,
    transparent: true,
    opacity: 0.42,
    depthWrite: false
});

const rainMesh = new THREE.LineSegments(geometry, material);
rainMesh.frustumCulled = false;
rainMesh.visible = false;
scene.add(rainMesh);

let active = false;
let initialized = false;
const lastAnchor = new THREE.Vector3(0, 0, 0);

function resetDrop(i, ax, ay, az, randomY = false) {
    const base = i * 6;
    const x = ax + (Math.random() - 0.5) * BOX_X;
    const y = randomY ? ay + Math.random() * BOX_Y : ay + BOX_Y + Math.random() * 2;
    const z = az + (Math.random() - 0.5) * BOX_Z;
    const spd = FALL_SPEED + Math.random() * 8.0;
    velocities[i] = spd;

    positions[base] = x;
    positions[base + 1] = y;
    positions[base + 2] = z;
    positions[base + 3] = x + WIND_X * 0.04;
    positions[base + 4] = y - DROP_LEN;
    positions[base + 5] = z;
}

function ensureInit(anchor) {
    if (initialized) return;
    initialized = true;
    const ax = anchor ? anchor.x : 0;
    const ay = anchor ? anchor.y : 0;
    const az = anchor ? anchor.z : 0;
    for (let i = 0; i < DROP_COUNT; i++) resetDrop(i, ax, ay, az, true);
    geometry.attributes.position.needsUpdate = true;
}

export function setRainActive(next) {
    active = Boolean(next);
    rainMesh.visible = active;
    if (active) ensureInit(lastAnchor);
}

export function isRainActive() {
    return active;
}

/**
 * Advance rain streaks around anchorPos; tilts slightly back with forward car speed.
 */
export function updateRain(dt, anchorPos, carSpeed = 0) {
    if (!active) return;
    ensureInit(anchorPos);

    const ax = anchorPos ? anchorPos.x : 0;
    const ay = anchorPos ? anchorPos.y : 0;
    const az = anchorPos ? anchorPos.z : 0;
    lastAnchor.set(ax, ay, az);

    const halfX = BOX_X * 0.5;
    const halfZ = BOX_Z * 0.5;
    // Forward speed streaks rain past the windshield/chase cam for stronger sense of pace
    const streakZ = -Math.min(1.6, Math.abs(carSpeed) * 2.4);
    const streakX = WIND_X * 0.05;

    for (let i = 0; i < DROP_COUNT; i++) {
        const base = i * 6;
        let x = positions[base] + WIND_X * dt;
        let y = positions[base + 1] - velocities[i] * dt;
        let z = positions[base + 2];

        // Wrap drops that fall below ground or drift out of the moving anchor box
        if (y < ay - 0.5) y += BOX_Y + 1.5;
        if (x < ax - halfX) x += BOX_X;
        else if (x > ax + halfX) x -= BOX_X;
        if (z < az - halfZ) z += BOX_Z;
        else if (z > az + halfZ) z -= BOX_Z;

        positions[base] = x;
        positions[base + 1] = y;
        positions[base + 2] = z;
        positions[base + 3] = x + streakX;
        positions[base + 4] = y - DROP_LEN;
        positions[base + 5] = z + streakZ;
    }
    geometry.attributes.position.needsUpdate = true;
}

export function getRainStats() {
    return { active, dropCount: DROP_COUNT, visible: rainMesh.visible };
}
