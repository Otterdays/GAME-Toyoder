// [TRACE: ROADMAP.md]
/**
 * Roadside Signage — overhead highway gantries and kilometre marker posts.
 * Trees, rocks, lamps and rails moved to forest.js / geoKit.js (instanced/merged);
 * distant mountains moved to backdrop.js.
 */

import { barrierMat, trimMat, makeSignTexture } from './materials.js';
import { GANTRY_GEO } from './geoKit.js';

const SIGN_POOL = [
    ['TOYODER EXPRESSWAY', 'MT. HARUNA  12 KM  ▲'],
    ['SCENIC OVERLOOK', 'EXIT 24  •  DRIFT ZONE'],
    ['PACIFIC COAST HWY', 'MIDNIGHT LOOP  8 KM  ▲'],
    ['V6 LIMITED RUNWAY', 'KEEP CLEAR  •  180 KM/H']
];

const signMaterials = SIGN_POOL.map(([t, s]) => new THREE.MeshStandardMaterial({
    map: makeSignTexture(t, s),
    emissive: 0x103320,
    emissiveIntensity: 0.25,
    roughness: 0.5
}));

export function createHighwayGantry(z, chunkIndex) {
    const g = new THREE.Group();
    g.position.set(0, 0, z);

    const frame = new THREE.Mesh(GANTRY_GEO.frame, barrierMat);
    frame.castShadow = true;
    g.add(frame);

    // Box face index 5 (-Z) faces the oncoming driver; other faces stay dark trim.
    const signIdx = Math.abs(chunkIndex) % signMaterials.length;
    const signBoard = new THREE.Mesh(
        GANTRY_GEO.board,
        [trimMat, trimMat, trimMat, trimMat, trimMat, signMaterials[signIdx]]
    );
    signBoard.position.set(0, 6.3, 0);
    g.add(signBoard);
    return g;
}

export function updateSignGlow(isNight) {
    for (const mat of signMaterials) {
        mat.emissiveIntensity = isNight ? 0.75 : 0.18;
    }
}

// --- Kilometre markers (one per 1000 m). Small LRU so textures never pile up. ---
const kmCache = new Map();

function kmMaterial(km) {
    if (kmCache.has(km)) return kmCache.get(km);
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 96;
    const x = c.getContext('2d');
    x.fillStyle = '#0e5a36';
    x.fillRect(0, 0, 64, 96);
    x.strokeStyle = '#fff';
    x.lineWidth = 4;
    x.strokeRect(4, 4, 56, 88);
    x.fillStyle = '#fff';
    x.textAlign = 'center';
    x.font = 'bold 18px sans-serif';
    x.fillText('KM', 32, 34);
    x.font = `bold ${km >= 100 ? 22 : 30}px monospace`;
    x.fillText(String(km), 32, 74);
    const mat = new THREE.MeshStandardMaterial({
        map: new THREE.CanvasTexture(c), roughness: 0.5, side: THREE.DoubleSide
    });
    kmCache.set(km, mat);
    if (kmCache.size > 4) {
        const [k, m] = kmCache.entries().next().value;
        m.map.dispose();
        m.dispose();
        kmCache.delete(k);
    }
    return mat;
}

/** Adds a km post if a 1000 m boundary falls inside this chunk. */
export function addKmMarker(group, zOffset) {
    const kmZ = Math.ceil((zOffset - 60) / 1000) * 1000;
    if (kmZ < 1000 || kmZ >= zOffset + 60) return;
    const g = new THREE.Group();
    g.position.set(8.2, 0, kmZ);
    const post = new THREE.Mesh(GANTRY_GEO.signPost, barrierMat);
    post.position.y = 1.2;
    post.castShadow = true;
    const plate = new THREE.Mesh(GANTRY_GEO.kmPlate, kmMaterial(kmZ / 1000));
    plate.position.set(0, 2.1, -0.06);
    plate.rotation.y = Math.PI;
    g.add(post, plate);
    group.add(g);
}
