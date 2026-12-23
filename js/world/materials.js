// [TRACE: ROADMAP.md]
/**
 * Procedural World Materials & Canvas Textures
 * Generates tiled asphalt with worn tire tracks, gravel shoulders, and varied grass
 * with zero external image dependencies.
 */

function makeAsphaltTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#25262b';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle aggregate grain
    for (let i = 0; i < 4200; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const v = 28 + Math.floor(Math.random() * 34);
        ctx.fillStyle = `rgb(${v},${v},${v + 3})`;
        ctx.fillRect(x, y, 2, 2);
    }

    // Subtle worn tire track bands in each lane
    ctx.fillStyle = 'rgba(12, 12, 16, 0.24)';
    [54, 86, 170, 202].forEach(x => ctx.fillRect(x - 8, 0, 16, 256));

    // Rumble strip shoulder edges
    ctx.fillStyle = 'rgba(235, 235, 240, 0.78)';
    ctx.fillRect(8, 0, 5, 256);
    ctx.fillRect(243, 0, 5, 256);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 14);
    tex.anisotropy = 4;
    return tex;
}

function makeGrassTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#2c5526';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 3000; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const g = 68 + Math.floor(Math.random() * 36);
        const r = 34 + Math.floor(Math.random() * 22);
        ctx.fillStyle = `rgb(${r},${g},30)`;
        ctx.fillRect(x, y, 3, 3);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(24, 12);
    return tex;
}

export function makeSignTexture(title, subtitle) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0e5a36';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 112);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 62);

    ctx.fillStyle = '#d8ffea';
    ctx.font = 'bold 26px monospace';
    ctx.fillText(subtitle, 256, 100);

    return new THREE.CanvasTexture(canvas);
}

// polygonOffset keeps stacked ground layers (terrain < shoulder < road < dashes) stable
export const roadMat = new THREE.MeshStandardMaterial({
    map: makeAsphaltTexture(),
    roughness: 0.82,
    metalness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
});

export const shoulderMat = new THREE.MeshStandardMaterial({
    color: 0x3b3934,
    roughness: 0.95,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
});

export const grassMat = new THREE.MeshStandardMaterial({
    map: makeGrassTexture(),
    roughness: 0.94
});

// NOTE: separate from grassMat — vertexColors on a geometry without a color attribute
// renders black, and terrain is the only ground mesh carrying baked tints.
export const terrainMat = new THREE.MeshStandardMaterial({
    map: grassMat.map,
    vertexColors: true,
    roughness: 0.95
});

export const snowPoleMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.5
});

export const barrierMat = new THREE.MeshStandardMaterial({
    color: 0xa6adb5,
    metalness: 0.78,
    roughness: 0.32
});

export const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c22,
    roughness: 0.68
});

export const dashMat = new THREE.MeshStandardMaterial({
    color: 0xffd84a,
    emissive: 0x665200,
    roughness: 0.75,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4
});

export const reflectorMat = new THREE.MeshStandardMaterial({
    color: 0xff9900,
    emissive: 0xff6600,
    emissiveIntensity: 0.6,
    roughness: 0.3
});

export const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b301c, roughness: 0.95 });
export const pineDarkMat = new THREE.MeshStandardMaterial({ color: 0x194222, roughness: 0.88 });
export const pineMidMat = new THREE.MeshStandardMaterial({ color: 0x24592c, roughness: 0.88 });
export const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f6b28, roughness: 0.86 });
export const rockMat = new THREE.MeshStandardMaterial({ color: 0x5c6066, roughness: 0.92 });
export const mountainMat = new THREE.MeshStandardMaterial({
    color: 0x3d4b59,
    roughness: 0.95,
    flatShading: true
});
export const snowCapMat = new THREE.MeshStandardMaterial({
    color: 0xdce6f0,
    roughness: 0.85,
    flatShading: true
});

export const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffeaad,
    emissiveIntensity: 0.0
});

export const lampPoolMat = new THREE.MeshBasicMaterial({
    color: 0xffdf99,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
});

export const coneOrange = new THREE.MeshStandardMaterial({ color: 0xff5500, roughness: 0.48 });
export const coneWhite = new THREE.MeshStandardMaterial({
    color: 0xf4f4f4,
    emissive: 0x333333,
    roughness: 0.35
});

/** Shift asphalt/shoulder sheen for wet rain driving. */
export function setRoadWetness(isWet) {
    roadMat.roughness = isWet ? 0.22 : 0.82;
    roadMat.metalness = isWet ? 0.46 : 0.06;
    roadMat.color.setHex(isWet ? 0xaab4c0 : 0xffffff);
    shoulderMat.color.setHex(isWet ? 0x262624 : 0x3b3934);
    shoulderMat.roughness = isWet ? 0.55 : 0.95;
}
