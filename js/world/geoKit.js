// [TRACE: ROADMAP.md]
/**
 * Shared Geometry Kit
 * Static chunk furniture (lane dashes, guardrails, lamps, road planes, snow poles,
 * cones, gantries) is merged ONCE at module load and shared by every chunk mesh.
 * Shared geometries are never disposed — chunks only own their terrain + km signs.
 */

const H = 60;               // CHUNK_SIZE / 2
const FLAT = -Math.PI / 2;

/** mulberry32 seeded by chunk index + feature salt → deterministic per chunk. */
export function chunkRng(chunkIndex, salt = 0) {
    let a = (Math.imul(chunkIndex | 0, 0x9E3779B1) ^ salt) >>> 0;
    return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), a | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const _q = new THREE.Quaternion();
const _e = new THREE.Euler();

export function xform(x, y, z, s = 1, ry = 0, rx = 0) {
    const sv = typeof s === 'number' ? new THREE.Vector3(s, s, s) : s;
    _q.setFromEuler(_e.set(rx, ry, 0));
    return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q, sv);
}

function pushAll(dst, src) {
    for (let i = 0; i < src.length; i++) dst.push(src[i]);
}

/** Merge [{geo, m, color}] into one non-indexed geometry, optionally baking vertex colors. */
export function mergeParts(parts, withColor = false) {
    const pos = [];
    const nrm = [];
    const uv = [];
    const col = [];
    const c = new THREE.Color();
    for (const { geo, m, color } of parts) {
        const g = geo.index ? geo.toNonIndexed() : geo.clone();
        if (m) g.applyMatrix4(m);
        pushAll(pos, g.attributes.position.array);
        pushAll(nrm, g.attributes.normal.array);
        if (g.attributes.uv) pushAll(uv, g.attributes.uv.array);
        if (withColor) {
            c.set(color);
            for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
        }
        g.dispose();
        geo.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    if (uv.length * 3 === pos.length * 2) {
        out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    }
    if (withColor) out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    out.computeBoundingSphere();
    return out;
}

function dashKit() {
    const p = [];
    for (let i = 0; i < 15; i++) {
        const m = xform(0, 0.015, -H + i * 8 + 4, 1, 0, FLAT);
        p.push({ geo: new THREE.PlaneGeometry(0.24, 3.4), m });
    }
    return mergeParts(p);
}

function railKit() {
    const rails = [];
    const posts = [];
    const studs = [];
    for (const sx of [-6, 6]) {
        rails.push({ geo: new THREE.BoxGeometry(0.12, 0.34, 120), m: xform(sx, 0.52, 0) });
        const out = sx > 0 ? 0.08 : -0.08;
        const inward = sx > 0 ? -0.07 : 0.07;
        for (let i = 0; i < 12; i++) {
            const z = -H + i * 10 + 5;
            posts.push({ geo: new THREE.BoxGeometry(0.1, 0.65, 0.1), m: xform(sx + out, 0.32, z) });
            if (i % 2 === 0) {
                const m = xform(sx + inward, 0.56, z);
                studs.push({ geo: new THREE.BoxGeometry(0.04, 0.12, 0.24), m });
            }
        }
    }
    return { rails: mergeParts(rails), posts: mergeParts(posts), studs: mergeParts(studs) };
}

// Matches the legacy lamp layout: every 40 m, alternating sides.
const LAMPS = [{ x: 6.8, z: -50 }, { x: -6.8, z: -10 }, { x: 6.8, z: 30 }];

function lampKit() {
    const metal = [];
    const heads = [];
    const bulbs = [];
    const pools = [];
    for (const { x, z } of LAMPS) {
        const d = x > 0 ? -1 : 1;
        metal.push({ geo: new THREE.CylinderGeometry(0.08, 0.13, 6.8, 6), m: xform(x, 3.4, z) });
        const armM = xform(x + d * 1.05, 6.75, z);
        metal.push({ geo: new THREE.BoxGeometry(2.1, 0.08, 0.08), m: armM });
        heads.push({ geo: new THREE.BoxGeometry(0.42, 0.14, 0.52), m: xform(x + d * 2, 6.68, z) });
        bulbs.push({ geo: new THREE.SphereGeometry(0.14, 6, 6), m: xform(x + d * 2, 6.56, z) });
        const pm = xform(x + d * 2.6, 0.018, z, 1, 0, FLAT);
        pools.push({ geo: new THREE.CircleGeometry(3.4, 14), m: pm });
    }
    return {
        metal: mergeParts(metal), heads: mergeParts(heads),
        bulbs: mergeParts(bulbs), pools: mergeParts(pools)
    };
}

// Red/white alpine snow poles on the outer shoulder every 30 m (baked vertex colors).
function snowPoleKit() {
    const p = [];
    for (const sx of [-8.6, 8.6]) {
        for (let z = -H + 15; z < H; z += 30) {
            for (let s = 0; s < 6; s++) {
                const geo = new THREE.CylinderGeometry(0.035, 0.035, 0.3, 5);
                const color = s % 2 === 0 ? 0xd8302a : 0xf2f2f2;
                p.push({ geo, m: xform(sx, 0.15 + s * 0.3, z), color });
            }
        }
    }
    return mergeParts(p, true);
}

function planeKit(w, x, y) {
    return mergeParts([{ geo: new THREE.PlaneGeometry(w, 120), m: xform(x, y, 0, 1, 0, FLAT) }]);
}

export const KIT = {
    road: planeKit(12, 0, 0.006),
    shoulders: mergeParts([-7.4, 7.4].map((x) => ({
        geo: new THREE.PlaneGeometry(2.8, 120), m: xform(x, 0.003, 0, 1, 0, FLAT)
    }))),
    dashes: dashKit(),
    ...railKit(),
    lamp: lampKit(),
    snowPoles: snowPoleKit()
};

export const CONE_GEO = {
    base: new THREE.BoxGeometry(0.48, 0.03, 0.48),
    body: new THREE.CylinderGeometry(0.04, 0.18, 0.55, 10),
    stripe: new THREE.CylinderGeometry(0.08, 0.12, 0.15, 10)
};

export const GANTRY_GEO = {
    frame: mergeParts([
        { geo: new THREE.CylinderGeometry(0.18, 0.22, 6.6, 8), m: xform(-6.8, 3.3, 0) },
        { geo: new THREE.CylinderGeometry(0.18, 0.22, 6.6, 8), m: xform(6.8, 3.3, 0) },
        { geo: new THREE.BoxGeometry(14.0, 0.28, 0.28), m: xform(0, 6.5, 0) }
    ]),
    board: new THREE.BoxGeometry(7.2, 1.8, 0.14),
    signPost: new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6),
    kmPlate: new THREE.PlaneGeometry(0.6, 0.9)
};
