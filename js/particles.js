// [TRACE: particles.js]
/**
 * Particles & Visual Effects Module
 * Spawns smoke, impact sparks, and creates skidmark trails for drifts.
 */

import { scene } from './engine.js';

// Particle collections
const smokeParticles = [];
const sparkParticles = [];
const flameParticles = [];
const skidmarks = [];

const MAX_SKIDMARKS = 220; // Maintain performance
const smokeGeometry = new THREE.SphereGeometry(0.18, 5, 5);
const smokeMaterial = new THREE.MeshLambertMaterial({
    color: 0xdddddd,
    transparent: true,
    opacity: 0.35,
    depthWrite: false
});

const sparkGeometry = new THREE.BoxGeometry(0.08, 0.08, 0.08);
const sparkMaterial = new THREE.MeshBasicMaterial({
    color: 0xffaa44,
    transparent: true,
    opacity: 0.9
});

const flameGeometry = new THREE.SphereGeometry(0.11, 6, 6);
const flameCoreMat = new THREE.MeshBasicMaterial({
    color: 0x66eeff,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false
});
const flameHotMat = new THREE.MeshBasicMaterial({
    color: 0xff6611,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false
});

const skidMaterial = new THREE.MeshBasicMaterial({
    color: 0x111111,
    transparent: true,
    opacity: 0.45,
    depthWrite: false
});

const sprayMaterial = new THREE.MeshBasicMaterial({
    color: 0xd0e6fa,
    transparent: true,
    opacity: 0.28,
    depthWrite: false
});

/**
 * Spawns cool misty tire water spray behind wheels on wet asphalt
 */
export function spawnWaterSpray(pos, speedRatio = 0.5) {
    const mesh = new THREE.Mesh(smokeGeometry, sprayMaterial.clone());
    mesh.position.copy(pos);
    mesh.position.y = 0.14;
    const startScale = 0.45 + speedRatio * 0.45;
    mesh.scale.set(startScale, startScale, startScale);
    scene.add(mesh);

    smokeParticles.push({
        mesh,
        life: 0.42,
        vel: new THREE.Vector3(
            (Math.random() - 0.5) * 0.65,
            0.35 + speedRatio * 0.75 + Math.random() * 0.35,
            (Math.random() - 0.5) * 0.65
        ),
        scaleGrowth: 1.1 + speedRatio * 1.1
    });
}

/**
 * Spawns tire smoke at a specific wheel position
 */
export function spawnSmoke(pos) {
    const mesh = new THREE.Mesh(smokeGeometry, smokeMaterial.clone());
    mesh.position.copy(pos);
    mesh.position.y = 0.15; // Ground offset
    scene.add(mesh);

    smokeParticles.push({
        mesh,
        life: 1.0, // Remaining lifetime factor
        vel: new THREE.Vector3(
            (Math.random() - 0.5) * 0.4,
            0.5 + Math.random() * 0.5,
            (Math.random() - 0.5) * 0.4
        ),
        scaleGrowth: 1.5 + Math.random() * 2.0
    });
}

/**
 * Spawns a small, light exhaust puff from the tailpipe
 */
export function spawnExhaustPuff(pos, revRatio, backwardDir = null) {
    const mesh = new THREE.Mesh(smokeGeometry, smokeMaterial.clone());
    mesh.position.copy(pos);
    scene.add(mesh);

    const size = 0.35 + revRatio * 0.45;
    mesh.scale.set(size, size, size);

    const speed = 1.2 + Math.random() * 0.8 + revRatio * 1.4;
    const vx = backwardDir ? backwardDir.x * speed : -speed;
    const vz = backwardDir ? backwardDir.z * speed : (Math.random() - 0.5) * 0.3;

    smokeParticles.push({
        mesh,
        life: 0.65, // Shorter lifetime
        vel: new THREE.Vector3(
            vx + (Math.random() - 0.5) * 0.25,
            0.2 + Math.random() * 0.4,
            vz + (Math.random() - 0.5) * 0.25
        ),
        scaleGrowth: 0.8 + revRatio * 0.8
    });
}

/**
 * Spawns an additive V6 exhaust flame burst (boost jet or backfire pop)
 */
export function spawnExhaustFlame(pos, backwardDir = null, intense = false) {
    const count = intense ? 2 : 1;
    for (let i = 0; i < count; i++) {
        const baseMat = (i === 0 && intense) ? flameCoreMat : flameHotMat;
        const mesh = new THREE.Mesh(flameGeometry, baseMat.clone());
        mesh.position.copy(pos);
        const startScale = intense ? (0.85 + Math.random() * 0.4) : (0.55 + Math.random() * 0.3);
        mesh.scale.set(startScale, startScale, startScale);
        scene.add(mesh);

        const speed = (intense ? 5.5 : 3.6) + Math.random() * 2.0;
        const bx = backwardDir ? backwardDir.x : -1;
        const bz = backwardDir ? backwardDir.z : 0;

        flameParticles.push({
            mesh,
            life: 1.0,
            vel: new THREE.Vector3(
                bx * speed + (Math.random() - 0.5) * 0.4,
                0.15 + Math.random() * 0.35,
                bz * speed + (Math.random() - 0.5) * 0.4
            )
        });
    }
}

/**
 * Spawns high-velocity sparks at impact point
 */
export function spawnSparks(pos, count = 12) {
    for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(sparkGeometry, sparkMaterial);
        mesh.position.copy(pos);
        scene.add(mesh);

        sparkParticles.push({
            mesh,
            life: 1.0,
            vel: new THREE.Vector3(
                (Math.random() - 0.5) * 6,
                2 + Math.random() * 6,
                (Math.random() - 0.5) * 6
            )
        });
    }
}

/**
 * Lays down a segment of skidmark between a wheel's last position and current position
 */
export function addSkidmarkSegment(pos1, pos2) {
    if (pos1.distanceTo(pos2) < 0.05) return;

    // Calculate midpoint, angle, and length of segment
    const mid = new THREE.Vector3().addVectors(pos1, pos2).multiplyScalar(0.5);
    const dist = pos1.distanceTo(pos2);
    const angle = Math.atan2(pos2.x - pos1.x, pos2.z - pos1.z);

    const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.3, dist + 0.05), skidMaterial);
    mark.rotation.x = -Math.PI / 2;
    mark.rotation.z = angle;
    mark.position.set(mid.x, 0.015, mid.z); // Slightly higher than road
    scene.add(mark);

    skidmarks.push(mark);

    // Limit pool to prevent memory leaks
    if (skidmarks.length > MAX_SKIDMARKS) {
        const old = skidmarks.shift();
        scene.remove(old);
        old.geometry.dispose();
    }
}

/**
 * Updates active particle physics and decays lifetimes
 */
export function updateParticles(dt) {
    // 1. Smoke Update
    for (let i = smokeParticles.length - 1; i >= 0; i--) {
        const p = smokeParticles[i];
        p.life -= dt * 1.5; // Decays in ~0.66s

        if (p.life <= 0) {
            scene.remove(p.mesh);
            p.mesh.material.dispose();
            smokeParticles.splice(i, 1);
        } else {
            p.mesh.position.addScaledVector(p.vel, dt);
            // Rise slowing down
            p.vel.y *= 0.98;
            p.mesh.material.opacity = p.life * 0.35;
            const size = 1.0 + (1.0 - p.life) * p.scaleGrowth;
            p.mesh.scale.set(size, size, size);
        }
    }

    // 2. Sparks Update
    for (let i = sparkParticles.length - 1; i >= 0; i--) {
        const p = sparkParticles[i];
        p.life -= dt * 2.0; // Decays in 0.5s

        if (p.life <= 0) {
            scene.remove(p.mesh);
            sparkParticles.splice(i, 1);
        } else {
            p.mesh.position.addScaledVector(p.vel, dt);
            // Gravity influence
            p.vel.y -= 9.8 * dt;
            // Dampen horizontal speed
            p.vel.x *= 0.97;
            p.vel.z *= 0.97;
        }
    }

    // 3. Exhaust Flames Update
    for (let i = flameParticles.length - 1; i >= 0; i--) {
        const p = flameParticles[i];
        p.life -= dt * 6.5; // Snappy ~0.15s flash

        if (p.life <= 0) {
            scene.remove(p.mesh);
            p.mesh.material.dispose();
            flameParticles.splice(i, 1);
        } else {
            p.mesh.position.addScaledVector(p.vel, dt);
            p.mesh.material.opacity = p.life * 0.95;
            const s = Math.max(0.1, p.life * 1.15);
            p.mesh.scale.set(s, s, s);
        }
    }
}

export function getActiveParticleCounts() {
    return {
        smoke: smokeParticles.length,
        sparks: sparkParticles.length,
        flames: flameParticles.length,
        skidmarks: skidmarks.length
    };
}

/**
 * Resets/cleans up skidmarks from the track
 */
export function clearSkidmarks() {
    skidmarks.forEach(m => {
        scene.remove(m);
        m.geometry.dispose();
    });
    skidmarks.length = 0;
}
