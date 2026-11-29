// [TRACE: ROADMAP.md]
/**
 * Layered Distant Mountain Ranges
 * Three vertex-colored "curtain" ridgelines per side on a fixed 15 m world grid,
 * rebuilt as the car crosses cells (true parallax, endless). Unfogged material with
 * its own haze computed from the live scene fog so ranges stay visible yet blend.
 */

import { scene } from '../engine.js';
import { valueNoise } from './terrain.js';

const { smoothstep } = THREE.MathUtils;
const STEP = 15;
const BEHIND = 14;
const MAX_AHEAD = 110;
const COLS = BEHIND + MAX_AHEAD + 1;

const LAYERS = [
    { x: 215, base: 28, amp: 46, freq: 0.0042, col: new THREE.Color(0x34424f) },
    { x: 305, base: 52, amp: 82, freq: 0.0027, col: new THREE.Color(0x4a5b6c) },
    { x: 420, base: 85, amp: 125, freq: 0.0018, col: new THREE.Color(0x5f7185) }
];
const SNOW = new THREE.Color(0xeef3f8);
const mat = new THREE.MeshBasicMaterial({
    vertexColors: true, fog: false, side: THREE.DoubleSide
});

const curtains = [];
const _c = new THREE.Color();
let reach = 840;
let lastCell = null;
let lastFogKey = '';

function makeCurtain(li, side) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COLS * 9), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(COLS * 9), 3));
    const idx = [];
    for (let c = 0; c < COLS - 1; c++) {
        for (let r = 0; r < 2; r++) {
            const a = c * 3 + r;
            const b = a + 3;
            idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
    }
    geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);
    curtains.push({ mesh, li, side });
}
LAYERS.forEach((_, li) => {
    makeCurtain(li, -1);
    makeCurtain(li, 1);
});

function ridgeHeight(L, li, side, wz) {
    const k = side * 17.3 + li * 5.1;
    const t = wz * L.freq;
    const r1 = 1 - Math.abs(valueNoise(t, k));
    const r2 = 1 - Math.abs(valueNoise(t * 2.7, k + 3.3));
    return L.base + L.amp * (0.62 * r1 * r1 + 0.28 * r2 * r2 + 0.1 * valueNoise(t * 7.1, k));
}

// Same law as FogExp2 on a compressed distance: far layers always hazier than near hills.
function haze(dist, density) {
    const d = 120 + Math.max(0, dist - 120) * 0.35;
    return 1 - Math.exp(-Math.pow(density * d, 2));
}

function rebuildCurtain(cv, cell, carZ, fog) {
    const L = LAYERS[cv.li];
    const g = cv.mesh.geometry;
    const pos = g.attributes.position;
    const col = g.attributes.color;
    const snowLine = L.base + L.amp * 0.62;
    // Unlit material: approximate scene light from horizon luminance (night ≈ 0.25)
    const fc = fog.color;
    const light = Math.min(1, Math.max(0.12, (0.3 * fc.r + 0.59 * fc.g + 0.11 * fc.b) * 3));
    for (let c = 0; c < COLS; c++) {
        const wz = (cell + c - BEHIND) * STEP;
        const dz = wz - carZ;
        const fade = 1 - smoothstep(dz, reach - 280, reach);
        const h = ridgeHeight(L, cv.li, cv.side, wz) * fade;
        const x = cv.side * (L.x + 30 * valueNoise(wz * 0.006, cv.li * 9.7));
        const hz = haze(Math.hypot(x, dz), fog.density);
        const snow = smoothstep(h, snowLine, snowLine + 18);
        for (let r = 0; r < 3; r++) {
            const y = r === 0 ? -10 : (r === 1 ? h * 0.55 : h);
            pos.setXYZ(c * 3 + r, x + cv.side * r * 8, y, wz);
            _c.copy(L.col);
            if (r === 2) _c.lerp(SNOW, snow);
            _c.multiplyScalar(light);
            _c.lerp(fog.color, Math.min(1, hz + (r === 0 ? 0.12 : 0)));
            col.setXYZ(c * 3 + r, _c.r, _c.g, _c.b);
        }
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
}

/** Streamed reach in metres; ridgelines sink to zero height before this distance. */
export function setBackdropReach(meters) {
    reach = Math.min(meters, MAX_AHEAD * STEP);
    lastCell = null;
}

export function updateBackdrop(carZ) {
    const fog = scene.fog;
    if (!fog) return;
    const cell = Math.floor(carZ / STEP);
    // NOTE: fog eases in place during time-of-day changes; re-tint when it moves.
    const fogKey = fog.color.getHex() + ':' + fog.density.toFixed(5);
    if (cell === lastCell && fogKey === lastFogKey) return;
    lastCell = cell;
    lastFogKey = fogKey;
    for (const cv of curtains) {
        cv.mesh.visible = true;
        rebuildCurtain(cv, cell, carZ, fog);
    }
}

export function hideBackdrop() {
    for (const cv of curtains) cv.mesh.visible = false;
    lastCell = null;
}
