// [TRACE: engine.js]
/**
 * Three.js Engine Setup & Atmospheric Controller
 * Handles scene, rendering, lighting, camera, time-of-day atmosphere (eased),
 * and graphics settings (view distance, fog, shadows, render scale).
 */

export const scene = new THREE.Scene();

export const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    1400
);

export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.appendChild(renderer.domElement);

export const orbitControls = new THREE.OrbitControls(camera, renderer.domElement);
orbitControls.enableDamping = true;
orbitControls.dampingFactor = 0.05;
orbitControls.minDistance = 3.5;
orbitControls.maxDistance = 45;
orbitControls.maxPolarAngle = Math.PI / 2.05;

// Lights
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffffff, 1.2);
sunLight.position.set(15, 25, 10);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048;
sunLight.shadow.mapSize.height = 2048;
sunLight.shadow.camera.near = 0.5;
sunLight.shadow.camera.far = 150;
sunLight.shadow.camera.left = -25;
sunLight.shadow.camera.right = 25;
sunLight.shadow.camera.top = 25;
sunLight.shadow.camera.bottom = -25;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);
scene.add(sunLight.target);

// Subtle fill light for dark sides
const fillLight = new THREE.DirectionalLight(0xaaccff, 0.3);
fillLight.position.set(-15, 10, -10);
scene.add(fillLight);

// Time of Day definitions. sky.horizon doubles as fog color so terrain melts into the dome.
export const TIME_MODES = {
    DAY: {
        name: 'Sunny Day', ambientColor: 0xfff4e0, ambientIntensity: 0.7,
        sunColor: 0xfff8e7, sunIntensity: 1.3, fogDensity: 0.010, sunPos: [15, 25, 10],
        sky: {
            zenith: 0x2f6fc4, horizon: 0xb7d3ea, glow: 0xfff2d6, exponent: 0.45,
            glowStrength: 0.8, stars: 0, cloudLit: 0xffffff, cloudShade: 0xc5d0de,
            cloudOpacity: 0.85, ground: 0x5a5f52
        }
    },
    DUSK: {
        name: 'Golden Dusk', ambientColor: 0xffa07a, ambientIntensity: 0.5,
        sunColor: 0xff8c00, sunIntensity: 0.8, fogDensity: 0.014, sunPos: [25, 8, -5],
        sky: {
            zenith: 0x2a2f66, horizon: 0xf0915f, glow: 0xffb25a, exponent: 0.55,
            glowStrength: 1.2, stars: 0.08, cloudLit: 0xffc49a, cloudShade: 0x7a4a6e,
            cloudOpacity: 0.9, ground: 0x3b2b2e
        }
    },
    NIGHT: {
        name: 'Midnight Highway', ambientColor: 0x0a102d, ambientIntensity: 0.15,
        sunColor: 0x8899aa, sunIntensity: 0.1, fogDensity: 0.022, sunPos: [-10, 20, -10],
        sky: {
            zenith: 0x020309, horizon: 0x0f1730, glow: 0x4a5c88, exponent: 0.35,
            glowStrength: 0.35, stars: 1.0, cloudLit: 0x3a4566, cloudShade: 0x161b2e,
            cloudOpacity: 0.55, ground: 0x06070b
        }
    },
    DAWN: {
        name: 'Misty Dawn', ambientColor: 0xe8afb0, ambientIntensity: 0.55,
        sunColor: 0xffdac1, sunIntensity: 0.7, fogDensity: 0.018, sunPos: [-25, 6, 5],
        sky: {
            zenith: 0x6f8fc0, horizon: 0xf3c6b8, glow: 0xffe2b5, exponent: 0.6,
            glowStrength: 1.0, stars: 0.12, cloudLit: 0xfff0e6, cloudShade: 0xc79aa6,
            cloudOpacity: 0.8, ground: 0x4d4448
        }
    }
};

// Live, eased atmosphere state. Fog/background/dome share these Color instances.
export const atmo = {
    zenith: new THREE.Color(), horizon: new THREE.Color(), glow: new THREE.Color(),
    cloudLit: new THREE.Color(), cloudShade: new THREE.Color(),
    exponent: 0.5, glowStrength: 1, stars: 0, cloudOpacity: 0.8
};
scene.fog = new THREE.FogExp2(0xffffff, 0.01);
scene.fog.color = atmo.horizon;
scene.background = atmo.horizon;

const gfx = { fogScale: 0.3, streamDistance: 840, rain: false };
let currentTimeKey = 'DAY';
let target = null;
const _c = new THREE.Color();
const COLOR_KEYS = ['zenith', 'horizon', 'glow', 'cloudLit', 'cloudShade'];
const NUM_KEYS = ['exponent', 'glowStrength', 'stars', 'cloudOpacity'];

// NOTE: (d·density)² ≈ 3 gives ~95% fog at the streamed edge, hiding chunk pop-in
// even when the user drags the fog slider to 0.
function effectiveFogDensity(base) {
    const floor = 1.75 / gfx.streamDistance;
    const rainBoost = gfx.rain ? 1.55 : 1.0;
    return Math.max(base * gfx.fogScale * rainBoost, floor);
}

export function setWeatherRain(active) {
    gfx.rain = Boolean(active);
}

const envCache = {};
const toCss = (h) => '#' + new THREE.Color(h).getHexString();

function buildEnvMap(key) {
    if (envCache[key]) return envCache[key];
    const s = TIME_MODES[key].sky;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0.0, toCss(s.zenith));
    grad.addColorStop(0.45, toCss(s.horizon));
    grad.addColorStop(0.5, toCss(s.glow));
    grad.addColorStop(0.53, toCss(s.ground));
    grad.addColorStop(1.0, toCss(new THREE.Color(s.ground).multiplyScalar(0.4).getHex()));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
    // Softbox highlight strip for crisp body-line reflections
    ctx.globalAlpha = key === 'NIGHT' ? 0.25 : 0.85;
    ctx.fillStyle = key === 'NIGHT' ? toCss(s.glow) : '#ffffff';
    ctx.fillRect(24, 16, 208, 14);

    const tex = new THREE.CanvasTexture(canvas);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    const pmrem = new THREE.PMREMGenerator(renderer);
    envCache[key] = pmrem.fromEquirectangular(tex).texture;
    tex.dispose();
    pmrem.dispose();
    return envCache[key];
}

/** Switch time of day; colors/lights ease via updateAtmosphere unless instant. */
export function setTimeOfDay(modeKey, instant = false) {
    if (!TIME_MODES[modeKey]) return;
    currentTimeKey = modeKey;
    target = TIME_MODES[modeKey];
    scene.environment = buildEnvMap(modeKey);
    sunLight.position.set(...target.sunPos);
    if (instant) updateAtmosphere(0, true);
}

/** Frame-rate independent easing toward the target mode (~1.2 s settle). */
export function updateAtmosphere(dt, snap = false) {
    if (!target) return;
    const k = snap ? 1 : 1 - Math.exp(-dt * 2.5);
    const s = target.sky;
    for (const key of COLOR_KEYS) atmo[key].lerp(_c.setHex(s[key]), k);
    for (const key of NUM_KEYS) atmo[key] += (s[key] - atmo[key]) * k;
    const fogTarget = effectiveFogDensity(target.fogDensity);
    scene.fog.density += (fogTarget - scene.fog.density) * k;
    const rainDim = gfx.rain ? 0.72 : 1.0;
    const rainSunDim = gfx.rain ? 0.48 : 1.0;
    ambientLight.color.lerp(_c.setHex(target.ambientColor), k);
    ambientLight.intensity += (target.ambientIntensity * rainDim - ambientLight.intensity) * k;
    sunLight.color.lerp(_c.setHex(target.sunColor), k);
    sunLight.intensity += (target.sunIntensity * rainSunDim - sunLight.intensity) * k;
}

setTimeOfDay('DAY', true);

export function getTimeModeName() {
    return TIME_MODES[currentTimeKey].name;
}

export function getCurrentTimeKey() {
    return currentTimeKey;
}

// Keep directional shadow frustum centered on the car along the highway
export function updateLightingAnchor(anchorZ) {
    const mode = TIME_MODES[currentTimeKey];
    if (!mode) return;
    sunLight.position.set(mode.sunPos[0], mode.sunPos[1], mode.sunPos[2] + anchorZ);
    sunLight.target.position.set(0, 0, anchorZ);
    sunLight.target.updateMatrixWorld();
}

// --- Graphics settings hooks (called by settings subscribers) ---

let renderScale = 1;

export function setViewDistance(cameraFar, streamDistance) {
    camera.far = cameraFar;
    camera.updateProjectionMatrix();
    gfx.streamDistance = streamDistance;
    if (target) scene.fog.density = effectiveFogDensity(target.fogDensity);
}

/** pct 0..100 of the time-of-day base fog density (auto floor still applies). */
export function setFogScale(pct) {
    gfx.fogScale = Math.max(0, pct) / 100;
    if (target) scene.fog.density = effectiveFogDensity(target.fogDensity);
}

export function setShadowsEnabled(enabled) {
    if (sunLight.castShadow === enabled) return;
    sunLight.castShadow = enabled;
    renderer.shadowMap.enabled = enabled;
    // NOTE: materials cache shadow-sampling programs; force recompile on toggle.
    scene.traverse((o) => {
        if (!o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) m.needsUpdate = true;
    });
}

export function setRenderScale(pct) {
    renderScale = Math.min(1, Math.max(0.5, pct / 100));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2) * renderScale);
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// Window resize handler helper
export function resizeEngine() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2) * renderScale);
    renderer.setSize(window.innerWidth, window.innerHeight);
}
