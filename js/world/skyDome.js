// [TRACE: ROADMAP.md]
/**
 * Gradient Sky Dome & Twinkling Starfield
 * Camera-centered dome whose horizon color IS the fog color (shared THREE.Color),
 * so fogged terrain dissolves seamlessly into the sky. Stars ride on the dome.
 */

import { scene, camera, renderer, atmo } from '../engine.js';

// NOTE: no <tonemapping_fragment> on purpose — r128 applies fog after tone mapping,
// so an un-tonemapped dome horizon matches fogged geometry exactly.
const SKY_VERT = `
varying vec3 vDir;
void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const SKY_FRAG = `
uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uGlow; uniform vec3 uSunDir;
uniform float uExponent; uniform float uGlowStrength;
varying vec3 vDir;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
    vec3 dir = normalize(vDir);
    float h = max(dir.y, 0.0);
    vec3 col = mix(uHorizon, uZenith, pow(h, uExponent));
    float s = max(dot(dir, uSunDir), 0.0);
    float halo = pow(s, 6.0) * 0.35 + pow(s, 48.0) * 0.65;
    float band = (1.0 - h) * pow(s, 3.0) * 0.4;
    float above = smoothstep(-0.02, 0.06, dir.y);
    col += uGlow * (halo + band) * uGlowStrength * above;
    col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
}`;

const uniforms = {
    uZenith: { value: atmo.zenith },
    uHorizon: { value: atmo.horizon },
    uGlow: { value: atmo.glow },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uExponent: { value: 0.5 },
    uGlowStrength: { value: 1 }
};

// Radius 450 stays inside the smallest camera.far (900); depthTest off means
// everything else paints over it regardless of distance.
export const dome = new THREE.Mesh(
    new THREE.SphereGeometry(450, 48, 24),
    new THREE.ShaderMaterial({
        uniforms,
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
        fog: false
    })
);
dome.renderOrder = -1000;
dome.frustumCulled = false;
scene.add(dome);

const STAR_VERT = `
attribute float aSize; attribute float aPhase; attribute vec3 aColor;
uniform float uTime; uniform float uPixelRatio;
varying float vTw; varying float vH; varying vec3 vColor;
void main() {
    vH = normalize(position).y;
    vColor = aColor;
    vTw = 0.6 + 0.4 * sin(uTime * (1.5 + aPhase * 2.0) + aPhase * 6.2831);
    gl_PointSize = aSize * uPixelRatio;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const STAR_FRAG = `
uniform float uOpacity;
varying float vTw; varying float vH; varying vec3 vColor;
void main() {
    float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
    a *= uOpacity * vTw * smoothstep(0.02, 0.18, vH);
    gl_FragColor = vec4(vColor, a);
}`;

const STAR_TINTS = [0xffffff, 0xcfe0ff, 0xfff0d0];

function buildStarGeometry(count) {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const tmp = new THREE.Color();
    for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const y = Math.random();
        const r = Math.sqrt(1 - y * y) * 420;
        pos.set([r * Math.cos(theta), y * 420, r * Math.sin(theta)], i * 3);
        tmp.setHex(STAR_TINTS[i % 3]).toArray(col, i * 3);
        size[i] = 1.2 + Math.pow(Math.random(), 4) * 2.8;
        phase[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    return geo;
}

const stars = new THREE.Points(
    buildStarGeometry(1200),
    new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uOpacity: { value: 0 },
            uPixelRatio: { value: renderer.getPixelRatio() }
        },
        vertexShader: STAR_VERT,
        fragmentShader: STAR_FRAG,
        transparent: true,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending
    })
);
stars.frustumCulled = false;
dome.add(stars);

let time = 0;

/** Re-center dome on camera and aim the glow at the visible sun/moon disc. */
export function updateSkyDome(sunWorldPos, dt) {
    dome.position.copy(camera.position);
    uniforms.uSunDir.value.copy(sunWorldPos).sub(camera.position).normalize();
    uniforms.uExponent.value = atmo.exponent;
    uniforms.uGlowStrength.value = atmo.glowStrength;

    time += dt;
    const su = stars.material.uniforms;
    su.uTime.value = time;
    su.uOpacity.value = atmo.stars;
    su.uPixelRatio.value = renderer.getPixelRatio();
    stars.visible = atmo.stars > 0.01;
}
