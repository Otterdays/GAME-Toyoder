// [TRACE: ROADMAP.md]
/**
 * Procedural Highway Chunk Manager & Destructible Cones
 * Streams 120 m chunks (count from settings) built from shared merged kits,
 * a seam-continuous terrain heightfield, and a pooled instanced forest.
 * Chunks own only their terrain geometry; everything else is shared or pooled.
 */

import { scene } from '../engine.js';
import { spawnSparks } from '../particles.js';
import {
    roadMat, shoulderMat, terrainMat, dashMat, trimMat, barrierMat, reflectorMat,
    bulbMat, lampPoolMat, coneOrange, coneWhite, snowPoleMat
} from './materials.js';
import { KIT, CONE_GEO } from './geoKit.js';
import { buildTerrainGeometry, terrainHeight } from './terrain.js';
import { buildForest, releaseForest, setForestShadows } from './forest.js';
import { updateBackdrop, hideBackdrop } from './backdrop.js';
import { createHighwayGantry, updateSignGlow, addKmMarker } from './props.js';

export const CHUNK_SIZE = 120;

let chunksAhead = 7;
let sceneryDensity = 1.0;

const activeChunks = new Map();
export const cones = [];

function addKit(group, geo, mat, z, cast = false, receive = false) {
    const m = new THREE.Mesh(geo, mat);
    m.position.z = z;
    m.castShadow = cast;
    m.receiveShadow = receive;
    group.add(m);
    return m;
}

function createChunk(chunkIndex) {
    const group = new THREE.Group();
    const zOffset = chunkIndex * CHUNK_SIZE;

    const terrainGeo = buildTerrainGeometry(zOffset, CHUNK_SIZE);
    addKit(group, terrainGeo, terrainMat, zOffset, false, true);

    addKit(group, KIT.shoulders, shoulderMat, zOffset, false, true);
    addKit(group, KIT.road, roadMat, zOffset, false, true);
    addKit(group, KIT.dashes, dashMat, zOffset);
    addKit(group, KIT.rails, barrierMat, zOffset, true, true);
    addKit(group, KIT.posts, trimMat, zOffset);
    addKit(group, KIT.studs, reflectorMat, zOffset);
    addKit(group, KIT.lamp.metal, barrierMat, zOffset, true);
    addKit(group, KIT.lamp.heads, trimMat, zOffset);
    addKit(group, KIT.lamp.bulbs, bulbMat, zOffset);
    addKit(group, KIT.lamp.pools, lampPoolMat, zOffset);
    addKit(group, KIT.snowPoles, snowPoleMat, zOffset, true);

    // Overhead highway gantry every 2 chunks (skip chunk 0 launch zone)
    if (chunkIndex !== 0 && Math.abs(chunkIndex) % 2 === 1) {
        group.add(createHighwayGantry(zOffset + 15, chunkIndex));
    }
    addKmMarker(group, zOffset);

    const forest = buildForest(chunkIndex, zOffset, sceneryDensity);
    group.add(forest.group);

    spawnConesInChunk(zOffset);
    scene.add(group);
    return { group, forest, owned: [terrainGeo] };
}

function releaseChunk(entry) {
    scene.remove(entry.group);
    releaseForest(entry.forest);
    for (const r of entry.owned) r.dispose();
}

function spawnConesInChunk(zCenter) {
    for (let i = 0; i < 3; i++) {
        const laneX = Math.random() < 0.5 ? -2.8 : 2.8;
        const z = zCenter - CHUNK_SIZE / 2 + Math.random() * CHUNK_SIZE;
        if (z > -8 && z < 28) continue;

        const cone = new THREE.Group();
        cone.position.set(laneX, 0.02, z);

        const base = new THREE.Mesh(CONE_GEO.base, trimMat);
        base.position.y = 0.015;
        base.castShadow = true;
        const body = new THREE.Mesh(CONE_GEO.body, coneOrange);
        body.position.y = 0.3;
        body.castShadow = true;
        const stripe = new THREE.Mesh(CONE_GEO.stripe, coneWhite);
        stripe.position.y = 0.32;
        cone.add(base, body, stripe);

        scene.add(cone);
        cones.push({
            mesh: cone,
            hit: false,
            nearMissed: false,
            velocity: new THREE.Vector3(),
            rotSpeed: new THREE.Vector3(),
            radius: 0.38,
            originalZ: z
        });
    }
}

/** Settings hook: stream depth (chunks ahead) and scenery density (0..1]. */
export function setWorldDetail(ahead, density) {
    chunksAhead = ahead;
    if (density !== sceneryDensity) {
        sceneryDensity = density;
        // Rebuild forests lazily: drop chunks; updateEnvironment recreates them next frame.
        for (const entry of activeChunks.values()) releaseChunk(entry);
        activeChunks.clear();
    }
}

export function updateEnvironment(carZ, isNight) {
    const currentChunkIndex = Math.round(carZ / CHUNK_SIZE);

    bulbMat.emissiveIntensity = isNight ? 2.2 : 0.0;
    lampPoolMat.opacity = isNight ? 0.22 : 0.0;
    lampPoolMat.visible = isNight;
    updateSignGlow(isNight);

    const minIdx = currentChunkIndex - 1;
    const maxIdx = currentChunkIndex + chunksAhead;

    // Release first so the forest pool peaks at the live chunk count
    for (const [idx, entry] of activeChunks) {
        if (idx < minIdx || idx > maxIdx) {
            releaseChunk(entry);
            activeChunks.delete(idx);
            pruneCones(carZ);
        }
    }
    for (let idx = minIdx; idx <= maxIdx; idx++) {
        if (!activeChunks.has(idx)) activeChunks.set(idx, createChunk(idx));
        setForestShadows(activeChunks.get(idx).forest, Math.abs(idx - currentChunkIndex) <= 1);
    }
    updateBackdrop(carZ);
}

function pruneCones(carZ) {
    for (let i = cones.length - 1; i >= 0; i--) {
        if (Math.abs(cones[i].originalZ - carZ) > CHUNK_SIZE * 4) {
            scene.remove(cones[i].mesh);
            cones.splice(i, 1);
        }
    }
}

export function checkCollisions(carPos, carSpeed, carAngle) {
    const carRadius = 1.65;
    let hasCollided = false;
    let nearMissTriggered = false;
    let barrierScraped = false;
    let barrierAngleNudge = 0;
    const onShoulder = Math.abs(carPos.x) > 4.35;

    const maxRoadX = 4.95;
    if (Math.abs(carPos.x) > maxRoadX) {
        const side = Math.sign(carPos.x);
        carPos.x = side * maxRoadX;
        barrierScraped = Math.abs(carSpeed) > 0.04;
        barrierAngleNudge = -side * 0.08;
        if (barrierScraped) {
            spawnSparks(new THREE.Vector3(side * 5.8, 0.55, carPos.z), 8);
        }
    }

    for (const cone of cones) {
        if (cone.hit) continue;
        const dist = carPos.distanceTo(cone.mesh.position);

        if (dist < carRadius) {
            cone.hit = true;
            cone.nearMissed = true;
            hasCollided = true;

            const speedScale = Math.max(Math.abs(carSpeed) * 38, 12);
            cone.velocity.set(
                Math.sin(carAngle) * speedScale + (Math.random() - 0.5) * 5,
                4 + Math.random() * 8,
                Math.cos(carAngle) * speedScale + (Math.random() - 0.5) * 5
            );
            cone.rotSpeed.set(
                (Math.random() - 0.5) * 15,
                (Math.random() - 0.5) * 15,
                (Math.random() - 0.5) * 15
            );
            spawnSparks(cone.mesh.position, 15);
            continue;
        }

        if (!cone.nearMissed && dist >= carRadius && dist < 2.9 && Math.abs(carSpeed) > 0.16) {
            cone.nearMissed = true;
            nearMissTriggered = true;
        }
    }

    return { hasCollided, nearMissTriggered, barrierScraped, barrierAngleNudge, onShoulder };
}

export function updateCones(dt) {
    for (const cone of cones) {
        if (!cone.hit) continue;
        const pos = cone.mesh.position;
        const vel = cone.velocity;

        vel.y -= 9.8 * dt * 1.5;
        vel.x *= Math.pow(0.98, dt * 60);
        vel.z *= Math.pow(0.98, dt * 60);
        pos.addScaledVector(vel, dt);

        // Knocked cones can land off-road on hills or in the ditch
        const ground = Math.abs(pos.x) < 8.8 ? 0 : terrainHeight(pos.x, pos.z);
        const floor = ground + 0.02;
        if (pos.y <= floor) {
            pos.y = floor;
            vel.y = vel.y < -1.0 ? -vel.y * 0.45 : 0;
            cone.rotSpeed.multiplyScalar(0.75);
        }

        cone.mesh.rotation.x += cone.rotSpeed.x * dt;
        cone.mesh.rotation.y += cone.rotSpeed.y * dt;
        cone.mesh.rotation.z += cone.rotSpeed.z * dt;
    }
}

export function clearAllEnvironment() {
    for (const c of cones) scene.remove(c.mesh);
    cones.length = 0;

    for (const entry of activeChunks.values()) releaseChunk(entry);
    activeChunks.clear();
    hideBackdrop();
}
