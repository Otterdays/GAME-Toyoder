// [TRACE: ROADMAP.md]
/**
 * Procedural Valley Terrain
 * Deterministic value-noise heightfield: flat road corridor, drainage ditches,
 * rolling hills, and ridged valley walls. Heights/normals depend only on world
 * (x, z) so chunk seams are continuous in position, normal, color, and UV.
 */

const { smoothstep, lerp } = THREE.MathUtils;

export const TERRAIN_HALF_W = 200;
const SEG_X = 48;
const SEG_Z = 24;
const EPS = 0.75;
const _n = new THREE.Vector3();

/** Integer hash → [0,1). Stable across runs and browsers. */
export function hash2(ix, iz) {
    let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iz | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smoothed value noise in [-1,1], C1-continuous. */
export function valueNoise(x, z) {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uz = fz * fz * (3 - 2 * fz);
    const a = hash2(ix, iz);
    const b = hash2(ix + 1, iz);
    const c = hash2(ix, iz + 1);
    const d = hash2(ix + 1, iz + 1);
    return lerp(lerp(a, b, ux), lerp(c, d, ux), uz) * 2 - 1;
}

function fbm(x, z, octaves) {
    let sum = 0;
    let amp = 0.5;
    let norm = 0;
    for (let o = 0; o < octaves; o++) {
        sum += amp * valueNoise(x, z);
        norm += amp;
        amp *= 0.5;
        x = x * 2.03 + 17.1;
        z = z * 2.03 - 9.7;
    }
    return sum / norm;
}

/** Ground height at world (x, z). ≈0 for |x| < 12 so road/shoulders sit flush. */
export function terrainHeight(x, z) {
    const ax = Math.abs(x);
    const side = x < 0 ? -1 : 1;
    const ditch = -0.4 * Math.exp(-((ax - 13.5) ** 2) / 1.6);
    const edge = 18 + 3 * valueNoise(z * 0.004, side * 31.7);
    const near = smoothstep(ax, edge, edge + 28);
    const rolling = fbm(x * 0.017, z * 0.017, 3) * 7 + 1.2;
    const r = 1 - Math.abs(fbm(x * 0.0065 + 40, z * 0.0065, 3));
    const outer = 1 - 0.7 * smoothstep(ax, 125, TERRAIN_HALF_W);
    const wall = smoothstep(ax, 45, 110) * outer * (10 + 22 * r * r);
    // NOTE: sink 6 cm under the paved corridor so road/shoulder planes never z-fight
    // with terrain at long view distances (depth precision drops with camera.far).
    const paved = -0.06 * (1 - smoothstep(ax, 8.8, 10.2));
    return ditch + near * rolling + wall + paved;
}

// Tint multiplied over the grass texture: dry straw patches, olive slopes, alpine grey.
function shadeGround(x, z, h, ny, out, k) {
    const dry = smoothstep(valueNoise(x * 0.021 + 91.3, z * 0.021), 0.1, 0.65);
    const rock = smoothstep(1 - ny, 0.12, 0.35);
    const alp = smoothstep(h, 16, 30);
    const mott = 0.9 + 0.1 * valueNoise(x * 0.13, z * 0.13 + 7.7);
    let r = lerp(1.0, 1.22, dry);
    let g = lerp(1.0, 1.06, dry);
    let b = lerp(1.0, 0.62, dry);
    r = lerp(r, 1.15, rock);
    g = lerp(g, 0.74, rock);
    b = lerp(b, 0.78, rock);
    r = lerp(r, 1.25, alp);
    g = lerp(g, 0.95, alp);
    b = lerp(b, 1.35, alp);
    out[k] = r * mott;
    out[k + 1] = g * mott;
    out[k + 2] = b * mott;
}

/** Chunk heightfield in chunk-local Z (mesh is positioned at z = zOffset). */
export function buildTerrainGeometry(zOffset, size) {
    const geo = new THREE.PlaneGeometry(2, size, SEG_X, SEG_Z);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const nrm = geo.attributes.normal;
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
        // Columns packed near the road, spread out toward the valley walls
        const u = pos.getX(i);
        const x = Math.sign(u) * TERRAIN_HALF_W * Math.pow(Math.abs(u), 1.7);
        const lz = pos.getZ(i);
        const wz = lz + zOffset;
        const h = terrainHeight(x, wz);
        pos.setXYZ(i, x, h, lz);
        uv.setXY(i, x / 340 + 0.5, 0.5 - lz / size);
        const dx = terrainHeight(x + EPS, wz) - terrainHeight(x - EPS, wz);
        const dz = terrainHeight(x, wz + EPS) - terrainHeight(x, wz - EPS);
        _n.set(-dx, 2 * EPS, -dz).normalize();
        nrm.setXYZ(i, _n.x, _n.y, _n.z);
        shadeGround(x, wz, h, _n.y, col, i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeBoundingSphere();
    return geo;
}
