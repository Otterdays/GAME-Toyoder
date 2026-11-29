// [TRACE: ROADMAP.md]
/**
 * Living Sky & Garage Showroom Stage
 * Sun/Moon disc that eases between time modes, world-space sprite clouds that
 * recycle around the player (real parallax), and the turntable showroom floor.
 */

import { scene, getCurrentTimeKey, atmo } from '../engine.js';
import { updateSkyDome } from './skyDome.js';

const CLOUD_COUNT = 26;
const CLOUD_BEHIND = 220;
const CLOUD_SPAN = 820;
const CLOUD_X = 420;

const SUN_STATES = {
    NIGHT: { color: 0xdde8ff, pos: [-70, 95, 220], scale: 0.75 },
    DUSK: { color: 0xff7733, pos: [90, 28, 260], scale: 1.35 },
    DAWN: { color: 0xffc999, pos: [-95, 26, 260], scale: 1.2 },
    DAY: { color: 0xfff6d1, pos: [75, 110, 240], scale: 1.0 }
};

let celestialMesh = null;
let celestialMat = null;
const sunLocal = new THREE.Vector3(75, 110, 240);
const sunWorld = new THREE.Vector3();
const _v = new THREE.Vector3();
const _col = new THREE.Color();
const clouds = [];

let showroomGroup = null;

function makePuffTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.7)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
}

function buildCloud(tex) {
    const opts = { map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: false };
    const lit = new THREE.SpriteMaterial(opts);
    const shade = new THREE.SpriteMaterial(opts);
    const group = new THREE.Group();
    const n = 7 + Math.floor(Math.random() * 5);
    for (let i = 0; i < n; i++) {
        const top = i >= n * 0.4;
        const s = new THREE.Sprite(top ? lit : shade);
        const w = 16 + Math.random() * 20;
        s.scale.set(w, w * 0.55, 1);
        s.position.set(
            (Math.random() - 0.5) * 48,
            top ? 2 + Math.random() * 5 : -1 - Math.random() * 2,
            (Math.random() - 0.5) * 16
        );
        group.add(s);
    }
    group.position.set(
        (Math.random() - 0.5) * CLOUD_X * 2,
        60 + Math.random() * 40,
        -CLOUD_BEHIND + Math.random() * CLOUD_SPAN
    );
    scene.add(group);
    return { group, lit, shade, drift: 1.2 + Math.random() * 1.8 };
}

function buildSky() {
    celestialMat = new THREE.MeshBasicMaterial({ color: 0xfff6d1, fog: false, toneMapped: false });
    celestialMesh = new THREE.Mesh(new THREE.SphereGeometry(14, 18, 18), celestialMat);
    scene.add(celestialMesh);

    const tex = makePuffTexture();
    for (let i = 0; i < CLOUD_COUNT; i++) clouds.push(buildCloud(tex));
}

function updateClouds(anchorZ, dt) {
    const fadeStart = CLOUD_SPAN * 0.45;
    const fadeEnd = CLOUD_SPAN * 0.7;
    for (const c of clouds) {
        const p = c.group.position;
        p.x += c.drift * dt;
        if (p.x > CLOUD_X) p.x = -CLOUD_X;
        if (p.z < anchorZ - CLOUD_BEHIND) p.z += CLOUD_SPAN;
        else if (p.z > anchorZ - CLOUD_BEHIND + CLOUD_SPAN) p.z -= CLOUD_SPAN;
        const d = Math.hypot(p.x, p.z - anchorZ);
        const fade = 1 - THREE.MathUtils.smoothstep(d, fadeStart, fadeEnd);
        c.lit.opacity = c.shade.opacity = atmo.cloudOpacity * fade;
        c.lit.color.copy(atmo.cloudLit);
        c.shade.color.copy(atmo.cloudShade);
    }
}
function buildShowroom() {
    showroomGroup = new THREE.Group();

    // Matte dark studio floor
    const floor = new THREE.Mesh(
        new THREE.CircleGeometry(22, 48),
        new THREE.MeshStandardMaterial({ color: 0x141720, roughness: 0.55, metalness: 0.35 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    floor.receiveShadow = true;
    showroomGroup.add(floor);

    // Elevated turntable plinth
    const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(4.3, 4.6, 0.08, 48),
        new THREE.MeshStandardMaterial({ color: 0x1d2230, roughness: 0.35, metalness: 0.6 })
    );
    plinth.position.y = -0.04;
    plinth.receiveShadow = true;
    showroomGroup.add(plinth);

    // Glowing cyan accent ring
    const ring = new THREE.Mesh(
        new THREE.RingGeometry(4.25, 4.42, 64),
        new THREE.MeshBasicMaterial({
            color: 0x00ffcc,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.75
        })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.005;
    showroomGroup.add(ring);

    // Subtle outer grid ring
    const outerRing = new THREE.Mesh(
        new THREE.RingGeometry(7.2, 7.28, 64),
        new THREE.MeshBasicMaterial({
            color: 0xffffff,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.14
        })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.002;
    showroomGroup.add(outerRing);

    scene.add(showroomGroup);
}

buildSky();
buildShowroom();

export function setShowroomVisible(visible) {
    if (showroomGroup) showroomGroup.visible = visible;
}

export function updateSky(anchorZ, dt) {
    if (!celestialMesh) return;
    const st = SUN_STATES[getCurrentTimeKey()] || SUN_STATES.DAY;
    const k = 1 - Math.exp(-dt * 2.5);

    // Disc eases so the sun visibly sets/rises when the vibe changes
    sunLocal.lerp(_v.set(...st.pos), k);
    celestialMat.color.lerp(_col.setHex(st.color), k);
    const sc = celestialMesh.scale.x + (st.scale - celestialMesh.scale.x) * k;
    celestialMesh.scale.setScalar(sc);
    celestialMesh.position.set(sunLocal.x, sunLocal.y, sunLocal.z + anchorZ);

    sunWorld.copy(celestialMesh.position);
    updateSkyDome(sunWorld, dt);
    updateClouds(anchorZ, dt);
}
