// [TRACE: ROADMAP.md]
/** Shared RAV4 PBR materials — 2012 V6 Limited clearcoat and trim finishes. */

/** Two-layer automotive paint: metallic base coat under a glossy clear coat. */
export const bodyPaint = new THREE.MeshPhysicalMaterial({
    color: 0x121418,
    metalness: 0.78,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05
});

export const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1e2026,
    metalness: 0.15,
    roughness: 0.78
});

export const grilleMat = new THREE.MeshStandardMaterial({
    color: 0x101216,
    metalness: 0.25,
    roughness: 0.65
});

export const interiorMat = new THREE.MeshStandardMaterial({
    color: 0x22242c,
    roughness: 0.84
});

export const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x4a3424,
    roughness: 0.58,
    metalness: 0.06
});

export const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1d2b38,
    transparent: true,
    opacity: 0.58,
    roughness: 0.06,
    metalness: 0.85
});

// NOTE: windshield is legally untinted and far less mirror-like than the side
// glass; sharing glassMat washed the dark dash out to a pale sheet.
export const windshieldMat = new THREE.MeshStandardMaterial({
    color: 0x2a3a46,
    transparent: true,
    opacity: 0.22,
    roughness: 0.05,
    metalness: 0.0,
    envMapIntensity: 0.6,
    side: THREE.DoubleSide
});

export const wheelMat = new THREE.MeshStandardMaterial({
    color: 0x18191c,
    roughness: 0.88,
    metalness: 0.05
});

export const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd8dce2,
    metalness: 0.82,
    roughness: 0.2
});

export const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xeef2f6,
    metalness: 0.94,
    roughness: 0.08
});

// NOTE: darker than chrome so the mirror face reads as glass, not a white disc.
export const mirrorGlassMat = new THREE.MeshStandardMaterial({
    color: 0x6f7c88,
    metalness: 1.0,
    roughness: 0.03
});

export const rackMat = new THREE.MeshStandardMaterial({
    color: 0xc4c8d0,
    metalness: 0.8,
    roughness: 0.26
});

export const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x16171a,
    roughness: 0.92
});

export const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xf8fbff,
    emissive: 0xfff8dc,
    emissiveIntensity: 0.15,
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.88
});

/** Chrome reflector bowl seen through the clear headlight lens. */
export const headlightHousingMat = new THREE.MeshStandardMaterial({
    color: 0xe8edf3,
    metalness: 0.9,
    roughness: 0.22,
    emissive: 0x30343a
});

/** Black inner bezel / lamp masking. */
export const lampBezelMat = new THREE.MeshStandardMaterial({
    color: 0x15171b,
    metalness: 0.4,
    roughness: 0.45
});

export const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xd91414,
    emissive: 0xaa0808,
    emissiveIntensity: 0.35,
    roughness: 0.14,
    metalness: 0.15
});

export const reverseLightMat = new THREE.MeshStandardMaterial({
    color: 0xeef2f5,
    emissive: 0xffffff,
    emissiveIntensity: 0.08,
    roughness: 0.12,
    metalness: 0.2
});

export const indicatorMatL = new THREE.MeshStandardMaterial({
    color: 0xffaa00,
    emissive: 0xff7700,
    emissiveIntensity: 0
});

export const indicatorMatR = new THREE.MeshStandardMaterial({
    color: 0xffaa00,
    emissive: 0xff7700,
    emissiveIntensity: 0
});

export const clusterGlowMat = new THREE.MeshStandardMaterial({
    color: 0x00ffcc,
    emissive: 0x00aa88,
    emissiveIntensity: 0.55,
    roughness: 0.25
});

/** Near-black inner skin seen through shut lines, arches and the underbody. */
export const innerShellMat = new THREE.MeshStandardMaterial({
    color: 0x0b0c0e,
    roughness: 0.95,
    metalness: 0.0,
    side: THREE.DoubleSide
});

/** Black window frit / door sash / seals. */
export const sashMat = new THREE.MeshStandardMaterial({
    color: 0x0e0f12,
    roughness: 0.55,
    metalness: 0.2,
    side: THREE.DoubleSide
});

// NOTE: body surfaces are single-skin patches; render both faces so the cabin
// view (FPV) and open doors never see through the shell.
[bodyPaint, trimMat, grilleMat, chromeMat, rackMat, rubberMat, glassMat, interiorMat]
    .forEach((m) => { m.side = THREE.DoubleSide; });
