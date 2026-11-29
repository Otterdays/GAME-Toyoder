// [TRACE: ARCHITECTURE.md]
/**
 * Underglow kit — builds the glow hardware for ANY vehicle from a plain layout
 * object, so new cars only describe where their sills and bumpers are.
 *
 * Layout schema (car-local metres, +X forward, +Y up, +Z right):
 *   footprint: { cx, halfLength, halfWidth, radius }  body plan at sill height
 *   falloff:   metres for the glow to drop to 1/e outside the body edge
 *   spread:    metres the ground quad extends past the footprint
 *   groundY:   pool height above the car origin
 *   stripRadius: LED tube radius
 *   strips:    [{ from: [x, y, z], to: [x, y, z] }]  tubes, body-mounted
 *   lights:    [{ pos: [x, y, z], distance, decay }]  real-light fill
 */

import {
    createGlowUniforms, createPoolMaterial, createStripMaterial, sampleTint
} from './glowShader.js';

const STRIP_SEGMENTS = 10;

function buildPool(layout, shared) {
    const { footprint, spread } = layout;
    const quad = {
        x: footprint.halfLength + spread,
        y: footprint.halfWidth + spread
    };
    const mat = createPoolMaterial(shared, layout, quad);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(quad.x * 2, quad.y * 2), mat);
    mesh.name = 'underglowPool';
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(footprint.cx, layout.groundY, 0);
    mesh.renderOrder = 1;
    mesh.frustumCulled = false;
    return mesh;
}

/** Tube baked at its car-local position so the shader reads plan xz directly. */
function buildStripGeometry({ from, to }, radius) {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const len = a.distanceTo(b);
    const geo = new THREE.CylinderGeometry(radius, radius, len, STRIP_SEGMENTS, 1);
    const dir = b.clone().sub(a).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    geo.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q));
    const mid = a.add(b).multiplyScalar(0.5);
    geo.translate(mid.x, mid.y, mid.z);
    return geo;
}

function buildStrips(layout, shared) {
    const group = new THREE.Group();
    group.name = 'underglowStrips';
    const mat = createStripMaterial(shared);
    for (const strip of layout.strips) {
        const mesh = new THREE.Mesh(buildStripGeometry(strip, layout.stripRadius), mat);
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        group.add(mesh);
    }
    return group;
}

function buildLights(layout) {
    return layout.lights.map(({ pos, distance, decay = 1.5 }) => {
        const light = new THREE.PointLight(0x000000, 0, distance, decay);
        light.position.set(...pos);
        light.name = 'underglowLight';
        return light;
    });
}

/**
 * @returns kit with attach(groundParent, bodyParent), apply(colorCfg),
 *          update(t, modeId) and dispose().
 */
export function createUnderglowKit(layout) {
    const shared = createGlowUniforms(layout.footprint);
    const pool = buildPool(layout, shared);
    const strips = buildStrips(layout, shared);
    const lights = buildLights(layout);
    const base = new THREE.Color();
    const scratch = new THREE.Color();
    let lightPeak = 0;
    let mode = 0;

    function update(t, modeId = mode) {
        mode = modeId;
        shared.uTime.value = t;
        shared.uMode.value = modeId;
        if (lightPeak <= 0) return;
        sampleTint(base, modeId, t, scratch);
        for (const light of lights) {
            light.color.copy(scratch);
            light.intensity = lightPeak;
        }
    }

    return {
        pool,
        strips,
        lights,
        uniforms: shared,
        // NOTE: lights stay in the scene at intensity 0 when OFF; toggling
        // visibility would change the light count and recompile every shader.
        attach(groundParent, bodyParent = groundParent) {
            groundParent.add(pool);
            lights.forEach((l) => groundParent.add(l));
            bodyParent.add(strips);
        },
        apply(cfg) {
            const on = cfg.intensity > 0;
            base.setHex(cfg.hex);
            shared.uColor.value.setHex(cfg.hex);
            shared.uLevel.value = cfg.opacity;
            lightPeak = cfg.intensity;
            pool.visible = on;
            strips.visible = on;
            lights.forEach((l) => { l.intensity = 0; });
            if (on) update(shared.uTime.value);
        },
        update,
        dispose() {
            // NOTE: r128 has no Object3D.removeFromParent.
            [pool, strips, ...lights].forEach((o) => o.parent && o.parent.remove(o));
            pool.geometry.dispose();
            pool.material.dispose();
            strips.children.forEach((m) => m.geometry.dispose());
            strips.children[0]?.material.dispose();
        }
    };
}
