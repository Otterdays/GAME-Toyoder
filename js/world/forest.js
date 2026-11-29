// [TRACE: ROADMAP.md]
/**
 * Instanced Forest & Ground Cover
 * Pooled per-chunk InstancedMesh sets: near (detailed, shadow-casting) and far (cheap)
 * pines/broadleaf, plus grass tufts, bushes, wildflowers and boulders. Everything sits
 * on terrainHeight(). Pool reuse means zero per-chunk allocation and zero leaks.
 */

import { chunkRng, mergeParts, xform } from './geoKit.js';
import { terrainHeight } from './terrain.js';
import { rockMat } from './materials.js';

const TRUNK = 0x4b301c;
const PD = 0x194222;
const PM = 0x24592c;
const LEAF = 0x2f6b28;
const cyl = (a, b, h, s, open = false) => new THREE.CylinderGeometry(a, b, h, s, 1, open);

const GEO = {
    pineNear: mergeParts([
        { geo: cyl(0.16, 0.26, 2, 6), m: xform(0, 1, 0), color: TRUNK },
        { geo: new THREE.ConeGeometry(1.55, 2.3, 7), m: xform(0, 2.6, 0), color: PD },
        { geo: new THREE.ConeGeometry(1.22, 2.0, 7), m: xform(0, 3.9, 0), color: PM },
        { geo: new THREE.ConeGeometry(0.82, 1.7, 7), m: xform(0, 5.0, 0), color: PD }
    ], true),
    pineFar: mergeParts([
        { geo: cyl(0.2, 0.26, 1.6, 4, true), m: xform(0, 0.8, 0), color: TRUNK },
        { geo: new THREE.ConeGeometry(1.5, 3.2, 5, 1, true), m: xform(0, 3.0, 0), color: PD },
        { geo: new THREE.ConeGeometry(1.0, 2.4, 5, 1, true), m: xform(0, 4.4, 0), color: PM }
    ], true),
    broadNear: mergeParts([
        { geo: cyl(0.18, 0.3, 2.5, 7), m: xform(0, 1.25, 0), color: TRUNK },
        { geo: new THREE.DodecahedronGeometry(1.5, 0), m: xform(0, 3.5, 0), color: LEAF },
        { geo: new THREE.DodecahedronGeometry(1.05, 0), m: xform(-0.7, 3.1, 0.4), color: LEAF },
        { geo: new THREE.DodecahedronGeometry(1.1, 0), m: xform(0.75, 3.2, -0.35), color: LEAF }
    ], true),
    broadFar: mergeParts([
        { geo: cyl(0.2, 0.28, 2.4, 4, true), m: xform(0, 1.2, 0), color: TRUNK },
        { geo: new THREE.IcosahedronGeometry(1.7, 0), m: xform(0, 3.4, 0), color: LEAF }
    ], true),
    tuft: mergeParts([0, 2.09, 4.19].map((ry) => ({
        geo: new THREE.ConeGeometry(0.06, 0.55, 3, 1, true),
        m: xform(Math.sin(ry) * 0.06, 0.26, Math.cos(ry) * 0.06, 1, ry, 0.35),
        color: 0x3f7a2e
    })), true),
    bush: mergeParts([{
        geo: new THREE.IcosahedronGeometry(0.7, 0),
        m: xform(0, 0.38, 0, new THREE.Vector3(1, 0.65, 1)), color: 0x2a5a26
    }], true),
    flower: mergeParts([{
        geo: new THREE.OctahedronGeometry(0.07, 0), m: xform(0, 0.32, 0), color: 0xffffff
    }], true),
    rock: new THREE.DodecahedronGeometry(0.95, 0)
};

const nearMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
const farMat = new THREE.MeshLambertMaterial({ vertexColors: true });

// [geoKey, material, capacity, castsShadow]
const SLOTS = {
    pineNear: ['pineNear', nearMat, 160, true],
    broadNear: ['broadNear', nearMat, 160, true],
    pineFar: ['pineFar', farMat, 460, false],
    broadFar: ['broadFar', farMat, 460, false],
    tufts: ['tuft', farMat, 520, false],
    bushes: ['bush', farMat, 70, false],
    flowers: ['flower', farMat, 260, false],
    rocks: ['rock', rockMat, 16, true]
};
const KEYS = Object.keys(SLOTS);
const WHITE = new THREE.Color(1, 1, 1);
const pool = [];

function makeInst([geoKey, mat, max, shadow]) {
    const m = new THREE.InstancedMesh(GEO[geoKey], mat, max);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.setColorAt(0, WHITE);                 // allocate instanceColor before first compile
    m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;                // r128 culls by base-geometry sphere only
    m.castShadow = shadow;
    m.receiveShadow = true;
    m.userData.castsShadow = shadow;
    return m;
}

function acquireSet() {
    if (pool.length) return pool.pop();
    const set = { group: new THREE.Group() };
    for (const k of KEYS) {
        set[k] = makeInst(SLOTS[k]);
        set.group.add(set[k]);
    }
    return set;
}

export function releaseForest(set) {
    if (set.group.parent) set.group.parent.remove(set.group);
    pool.push(set);
}

/** Only chunks near the car cast shadows (shadow camera is a ±25 m box). */
export function setForestShadows(set, on) {
    for (const k of KEYS) set[k].castShadow = on && set[k].userData.castsShadow;
}

const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _c = new THREE.Color();

function place(mesh, x, lz, zOff, sc, sy, color) {
    const i = mesh.count;
    if (i >= mesh.instanceMatrix.count) return;
    _q.setFromAxisAngle(_up, (x * 12.9898 + lz * 78.233) % (Math.PI * 2));
    const y = terrainHeight(x, lz + zOff) - 0.08;
    mesh.setMatrixAt(i, _m.compose(_p.set(x, y, lz), _q, _s.set(sc, sy, sc)));
    mesh.setColorAt(i, color);
    mesh.count = i + 1;
}

function scatterTrees(set, rand, zOff, density) {
    const bands = [
        { d0: 10.5, d1: 26, cell: 5.0, p: 0.62, near: true },
        { d0: 26, d1: 165, cell: 8.0, p: 0.58, near: false }
    ];
    for (const b of bands) {
        for (let z = -60 + b.cell / 2; z < 60; z += b.cell) {
            for (const side of [-1, 1]) {
                for (let d = b.d0; d < b.d1; d += b.cell) {
                    if (rand() > b.p * density) continue;
                    const x = side * (d + rand() * b.cell * 0.85);
                    const lz = z + (rand() - 0.5) * b.cell * 0.85;
                    const pine = rand() < (b.near ? 0.66 : 0.78);
                    const key = (pine ? 'pine' : 'broad') + (b.near ? 'Near' : 'Far');
                    const s = 0.8 + rand() * 0.65;
                    const v = 0.8 + rand() * 0.32;
                    const blue = pine ? 0.95 : 0.8 + rand() * 0.25;
                    _c.setRGB(v * (0.9 + rand() * 0.15), v, v * blue);
                    place(set[key], x, lz, zOff, s, s * (0.85 + rand() * 0.35), _c);
                }
            }
        }
    }
}

const FLOWERS = [0xffd84a, 0xf4f4f4, 0x9a6bd8, 0xd8453a].map((h) => new THREE.Color(h));

// Dense near the shoulder, thinning outward (exponential falloff)
function edgeX(rand, max) {
    const side = rand() < 0.5 ? -1 : 1;
    return side * (8.9 + Math.min(-Math.log(1 - rand()) * 8, max));
}

function scatterCover(set, rand, zOff, density) {
    const n = (count) => Math.round(count * density);
    for (let i = 0; i < n(480); i++) {
        const s = 0.7 + rand() * 0.7;
        _c.setRGB(0.85 + rand() * 0.3, 0.9 + rand() * 0.2, 0.8);
        place(set.tufts, edgeX(rand, 36), (rand() - 0.5) * 120, zOff, s, s, _c);
    }
    for (let i = 0; i < n(60); i++) {
        const s = 0.7 + rand() * 0.8;
        _c.setRGB(0.85 + rand() * 0.3, 0.9 + rand() * 0.25, 0.85);
        place(set.bushes, edgeX(rand, 30), (rand() - 0.5) * 120, zOff, s, s, _c);
    }
    for (let c = 0; c < n(9); c++) {
        const cx = edgeX(rand, 18);
        const cz = (rand() - 0.5) * 110;
        const col = FLOWERS[Math.floor(rand() * FLOWERS.length)];
        for (let k = 0; k < 26; k++) {
            const a = rand() * 6.283;
            const r = Math.sqrt(rand()) * 2.6;
            const x = cx + Math.cos(a) * r;
            if (Math.abs(x) > 8.9) place(set.flowers, x, cz + Math.sin(a) * r, zOff, 1, 1, col);
        }
    }
    for (let i = 0; i < n(12); i++) {
        const s = 0.6 + rand() * 1.1;
        _c.setScalar(0.85 + rand() * 0.3);
        place(set.rocks, edgeX(rand, 60), (rand() - 0.5) * 120, zOff, s * 1.2, s * 0.7, _c);
    }
}

/** Build (or reuse) a forest set for one chunk. density ∈ (0, 1]. */
export function buildForest(chunkIndex, zOffset, density = 1) {
    const set = acquireSet();
    for (const k of KEYS) set[k].count = 0;
    set.group.position.set(0, 0, zOffset);
    scatterTrees(set, chunkRng(chunkIndex, 0xF0E5), zOffset, density);
    scatterCover(set, chunkRng(chunkIndex, 0xC0C0), zOffset, density);
    for (const k of KEYS) {
        set[k].instanceMatrix.needsUpdate = true;
        set[k].instanceColor.needsUpdate = true;
    }
    return set;
}
