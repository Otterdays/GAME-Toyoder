// [TRACE: ARCHITECTURE.md]
/**
 * Cabin geometry primitives: upholstered rounded slabs (seats, armrests,
 * consoles) with deformation + per-vertex tone, lofts for the dashboard, and
 * tube paths for rims, belts and posts.
 */

const tmp = new THREE.Vector3();

/** Averages normals of coincident vertices so welded seams shade smoothly. */
export function weldNormals(geo) {
    geo.computeVertexNormals();
    const pos = geo.attributes.position;
    const nrm = geo.attributes.normal;
    const groups = new Map();
    for (let i = 0; i < pos.count; i++) {
        const k = `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`;
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(i);
    }
    for (const ids of groups.values()) {
        if (ids.length < 2) continue;
        tmp.set(0, 0, 0);
        for (const i of ids) tmp.x += nrm.getX(i), tmp.y += nrm.getY(i), tmp.z += nrm.getZ(i);
        tmp.normalize();
        for (const i of ids) nrm.setXYZ(i, tmp.x, tmp.y, tmp.z);
    }
    nrm.needsUpdate = true;
    return geo;
}

/**
 * Rounded slab (w along X, h along Y, d along Z) with corner radius r.
 * opts.deform(p, half) mutates each vertex; opts.tone(p, half) -> hex colour.
 */
export function slab(w, h, d, rIn, mat, opts = {}) {
    const seg = opts.seg || 10;
    const geo = new THREE.BoxGeometry(w, h, d, seg, seg, seg);
    const half = new THREE.Vector3(w / 2, h / 2, d / 2);
    // A radius beyond the thinnest half-dimension would inflate the slab past
    // its stated size (thin faces would swallow parts mounted on them).
    const r = Math.min(rIn, half.x, half.y, half.z);
    const inner = new THREE.Vector3(
        Math.max(0, half.x - r), Math.max(0, half.y - r), Math.max(0, half.z - r)
    );
    const pos = geo.attributes.position;
    const colors = opts.tone ? [] : null;
    const p = new THREE.Vector3();
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
        p.fromBufferAttribute(pos, i);
        const q = new THREE.Vector3(
            THREE.MathUtils.clamp(p.x, -inner.x, inner.x),
            THREE.MathUtils.clamp(p.y, -inner.y, inner.y),
            THREE.MathUtils.clamp(p.z, -inner.z, inner.z)
        );
        const dir = p.clone().sub(q);
        if (dir.lengthSq() > 1e-12) p.copy(q).addScaledVector(dir.normalize(), r);
        if (opts.deform) opts.deform(p, half);
        pos.setXYZ(i, p.x, p.y, p.z);
        if (colors) {
            c.setHex(opts.tone(p, half));
            colors.push(c.r, c.g, c.b);
        }
    }
    if (colors) geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    weldNormals(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}

/**
 * Lofts a surface through rows of points (each row the same length). Rows run
 * across the part (e.g. dashboard stations in z), points along its profile.
 */
export function loft(rows, mat, name) {
    const cols = rows[0].length;
    const positions = [];
    for (const row of rows) for (const p of row) positions.push(p.x, p.y, p.z);
    const idx = [];
    for (let i = 0; i < rows.length - 1; i++) {
        for (let j = 0; j < cols - 1; j++) {
            const a = i * cols + j;
            const b = (i + 1) * cols + j;
            idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (name) mesh.name = name;
    return mesh;
}

/** Smooth tube through points (seat-belt webbing, headrest posts, rims). */
export function tube(points, radius, mat, radial = 8, closed = false) {
    const path = new THREE.CatmullRomCurve3(points, closed);
    const segs = Math.max(8, points.length * 6);
    const geo = new THREE.TubeGeometry(path, segs, radius, radial, closed);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    return mesh;
}

/** Flat webbing strip through points; 'face' is the strip's facing direction. */
export function strap(points, width, face, mat) {
    const positions = [];
    const idx = [];
    for (let i = 0; i < points.length; i++) {
        const prev = points[Math.max(0, i - 1)];
        const next = points[Math.min(points.length - 1, i + 1)];
        const t = next.clone().sub(prev).normalize();
        const side = new THREE.Vector3().crossVectors(t, face).normalize();
        const a = points[i].clone().addScaledVector(side, width / 2);
        const b = points[i].clone().addScaledVector(side, -width / 2);
        positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
        if (i > 0) {
            const k = (i - 1) * 2;
            idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
}

/**
 * Orients obj on a door-card frame facing the cabin: local +Z = inward,
 * +Y = up, +X = forward (independent of which side the door is on).
 */
export function faceInward(obj, frame, lift = 0) {
    const inward = frame.n.clone().negate();
    inward.y = 0;
    inward.normalize();
    const y = new THREE.Vector3(0, 1, 0);
    const x = new THREE.Vector3().crossVectors(y, inward).normalize();
    if (x.x < 0) x.negate();
    const z = new THREE.Vector3().crossVectors(x, y).normalize();
    obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    // Mirror on the side where the right-handed basis points outboard, so the
    // part's +Z always faces the cabin (renderer flips winding for det < 0).
    if (z.dot(inward) < 0) obj.scale.z *= -1;
    obj.position.copy(frame.p).addScaledVector(inward, lift);
    return obj;
}

export function place(parent, obj, x, y, z, rx = 0, ry = 0, rz = 0) {
    obj.position.set(x, y, z);
    obj.rotation.set(rx, ry, rz);
    parent.add(obj);
    return obj;
}
