// [TRACE: ROADMAP.md]
/** Primitive mesh helpers (body surfaces live in skin.js; sweep caps here). */

export function roundedRectShape(halfW, halfH, radius) {
    const r = Math.min(radius, halfW, halfH);
    const shape = new THREE.Shape();
    shape.moveTo(-halfW + r, -halfH);
    shape.lineTo(halfW - r, -halfH);
    shape.quadraticCurveTo(halfW, -halfH, halfW, -halfH + r);
    shape.lineTo(halfW, halfH - r);
    shape.quadraticCurveTo(halfW, halfH, halfW - r, halfH);
    shape.lineTo(-halfW + r, halfH);
    shape.quadraticCurveTo(-halfW, halfH, -halfW, halfH - r);
    shape.lineTo(-halfW, -halfH + r);
    shape.quadraticCurveTo(-halfW, -halfH, -halfW + r, -halfH);
    return shape;
}

export function meshBeveledPanel(width, height, depth, mat, bevel = 0.05) {
    const geo = new THREE.ExtrudeGeometry(roundedRectShape(width / 2, height / 2, bevel), {
        depth,
        bevelEnabled: true,
        bevelThickness: bevel * 0.7,
        bevelSize: bevel * 0.7,
        bevelSegments: 4,
        curveSegments: 8
    });
    geo.translate(0, 0, -depth / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}

export function meshSoftBox(w, h, d, mat, seg = 2) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d, seg, seg, seg), mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}

export function meshTube(radius, length, mat, radialSeg = 14) {
    const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, length, radialSeg),
        mat
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}

/** Positions a mesh and only overrides rotation when explicit angles are passed. */
export function addMesh(group, mesh, x, y, z, rx, ry, rz) {
    mesh.position.set(x, y, z);
    if (rx !== undefined) mesh.rotation.x = rx;
    if (ry !== undefined) mesh.rotation.y = ry;
    if (rz !== undefined) mesh.rotation.z = rz;
    group.add(mesh);
    return mesh;
}

/**
 * Flat end caps for an open sweepFrames() tube whose profile has P points, so
 * a swept part (spoiler, lip) reads solid end-on instead of as a hollow shell.
 * Each cap is a fan from the end ring's centroid, wound to face away from the
 * tube (normals point out of the end).
 */
export function sweepEndCaps(sweep, P, mat = sweep.material) {
    const src = sweep.geometry.attributes.position;
    const rings = src.count / P;
    const ringPts = (r) => {
        const pts = [];
        for (let j = 0; j < P; j++) {
            pts.push(new THREE.Vector3().fromBufferAttribute(src, r * P + j));
        }
        return pts;
    };
    const centroid = (pts) => pts
        .reduce((acc, p) => acc.add(p), new THREE.Vector3())
        .divideScalar(pts.length);
    const pos = [];
    const idx = [];
    for (const [end, inner] of [[0, 1], [rings - 1, rings - 2]]) {
        const pts = ringPts(end);
        const c = centroid(pts);
        const out = c.clone().sub(centroid(ringPts(inner)));
        const n = new THREE.Vector3();
        for (let j = 0; j < P; j++) {
            const a = pts[j].clone().sub(c);
            n.add(a.cross(pts[(j + 1) % P].clone().sub(c)));
        }
        const flip = n.dot(out) < 0;
        const base = pos.length / 3;
        pos.push(c.x, c.y, c.z);
        for (const p of pts) pos.push(p.x, p.y, p.z);
        for (let j = 0; j < P; j++) {
            const a = base + 1 + j;
            const b = base + 1 + ((j + 1) % P);
            if (flip) idx.push(base, b, a);
            else idx.push(base, a, b);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.name = `${sweep.name || 'sweep'}_caps`;
    return mesh;
}
