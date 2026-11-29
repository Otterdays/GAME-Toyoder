// [TRACE: ARCHITECTURE.md]
/**
 * Underglow GLSL — one tint/animation function shared by the ground pool and
 * the LED strips, so every animation mode stays in phase across both surfaces.
 * Positions are car-local plan coordinates (x forward, z right) in metres.
 */

export const MODE_STATIC = 0;
export const MODE_BREATHE = 1;
export const MODE_CHASE = 2;
export const MODE_RAINBOW = 3;

const BREATHE_RATE = 2.2;
const RAINBOW_RATE = 0.08;

/** Uniform set shared by reference between both materials. */
export function createGlowUniforms(footprint) {
    return {
        uColor: { value: new THREE.Color(0x000000) },
        uMode: { value: MODE_STATIC },
        uTime: { value: 0 },
        uLevel: { value: 0 },
        uCenter: { value: new THREE.Vector2(footprint.cx, 0) },
        uHalf: { value: new THREE.Vector2(footprint.halfLength, footprint.halfWidth) }
    };
}

const TINT_GLSL = /* glsl */`
uniform vec3 uColor;
uniform float uMode;
uniform float uTime;
uniform float uLevel;
uniform vec2 uCenter;
uniform vec2 uHalf;

vec3 ugHue(float h) {
    return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
}

// 0..1 around the body perimeter, normalised so a long car still reads evenly.
float ugPerimeter(vec2 p) {
    vec2 q = (p - uCenter) / uHalf;
    return atan(q.y, q.x) / 6.2831853 + 0.5;
}

vec3 ugTint(vec2 p) {
    float a = ugPerimeter(p);
    vec3 c = uColor;
    float b = 1.0;
    if (uMode > 0.5 && uMode < 1.5) {
        b = 0.55 + 0.45 * sin(uTime * ${BREATHE_RATE.toFixed(2)});
    } else if (uMode > 1.5 && uMode < 2.5) {
        // Two comets orbit the car; exp tail keeps a lit trail behind each head.
        float ph = fract(a * 2.0 - uTime * 0.45);
        b = 0.18 + 1.15 * exp(-ph * 5.0);
    } else if (uMode > 2.5) {
        c = ugHue(fract(a + uTime * ${RAINBOW_RATE.toFixed(2)}));
    }
    return c * b * uLevel;
}
`;

const FOG_GLSL = /* glsl */`
uniform vec3 fogColor;
uniform float fogDensity;
varying float vFogDepth;
// Additive glow must fade to black (not fog colour) or it would brighten haze.
float ugFogFade() {
    float f = fogDensity * vFogDepth;
    return exp(-f * f);
}
`;

const POOL_VERT = /* glsl */`
varying vec2 vPlan;
varying float vFogDepth;
void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    // Plane lies in local XY, rotated flat: local (x, y) -> car plan (x, -z).
    vPlan = vec2(position.x, -position.y);
    vec4 mv = viewMatrix * world;
    vFogDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
}
`;

const POOL_FRAG = /* glsl */`
${TINT_GLSL}
${FOG_GLSL}
uniform vec2 uFoot;
uniform float uRadius;
uniform float uFalloff;
uniform vec2 uQuad;
varying vec2 vPlan;

float ugRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
    vec2 p = vPlan - uCenter;
    float d = ugRoundBox(p, uFoot, uRadius);
    // Under the body the floor is shaded by the chassis; light spills out past the sills.
    float inner = mix(0.35, 0.85, smoothstep(-0.8, 0.0, d));
    float outer = exp(-max(d, 0.0) / uFalloff);
    float glow = d > 0.0 ? outer : inner;
    glow += 0.55 * exp(-pow((d + 0.1) / 0.14, 2.0));
    vec2 e = abs(p) / uQuad;
    glow *= 1.0 - smoothstep(0.7, 1.0, max(e.x, e.y));
    vec3 col = ugTint(vPlan) * glow * ugFogFade();
    // Ordered noise breaks up 8-bit banding in the long falloff.
    float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    gl_FragColor = vec4(col + (n - 0.5) / 255.0, 1.0);
}
`;

const STRIP_VERT = /* glsl */`
varying vec2 vPlan;
varying vec3 vNormal;
varying vec3 vView;
varying float vFogDepth;
void main() {
    vPlan = position.xz;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = -mv.xyz;
    vFogDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
}
`;

const STRIP_FRAG = /* glsl */`
${TINT_GLSL}
${FOG_GLSL}
varying vec3 vNormal;
varying vec3 vView;
varying vec2 vPlan;
void main() {
    vec3 tint = ugTint(vPlan);
    // Facing-ratio core: the tube centre reads white-hot like a real LED diffuser.
    float core = pow(abs(dot(normalize(vNormal), normalize(vView))), 3.0);
    float lum = max(tint.r, max(tint.g, tint.b));
    vec3 col = tint * 1.6 + vec3(core * 0.75 * lum);
    gl_FragColor = vec4(col * ugFogFade(), 1.0);
}
`;

function fogUniforms() {
    return {
        fogColor: { value: new THREE.Color() },
        fogDensity: { value: 0 },
        fogNear: { value: 1 },
        fogFar: { value: 2000 }
    };
}

export function createPoolMaterial(shared, layout, quad) {
    const { footprint } = layout;
    return new THREE.ShaderMaterial({
        uniforms: {
            ...shared,
            ...fogUniforms(),
            uFoot: { value: new THREE.Vector2(footprint.halfLength, footprint.halfWidth) },
            uRadius: { value: footprint.radius },
            uFalloff: { value: layout.falloff },
            uQuad: { value: new THREE.Vector2(quad.x, quad.y) }
        },
        vertexShader: POOL_VERT,
        fragmentShader: POOL_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -4,
        fog: true
    });
}

export function createStripMaterial(shared) {
    return new THREE.ShaderMaterial({
        uniforms: { ...shared, ...fogUniforms() },
        vertexShader: STRIP_VERT,
        fragmentShader: STRIP_FRAG,
        fog: true
    });
}

/** CPU mirror of ugTint at the perimeter midpoint, for the real PointLight. */
export function sampleTint(base, mode, t, out) {
    if (mode === MODE_RAINBOW) {
        return out.setHSL((0.5 + t * RAINBOW_RATE) % 1, 1, 0.5);
    }
    out.copy(base);
    if (mode === MODE_BREATHE) out.multiplyScalar(0.55 + 0.45 * Math.sin(t * BREATHE_RATE));
    else if (mode === MODE_CHASE) out.multiplyScalar(0.75);
    return out;
}
