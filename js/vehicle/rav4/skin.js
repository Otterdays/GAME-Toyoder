// [TRACE: ARCHITECTURE.md]
/**
 * Surface engine: turns spec.js sections into meshes.
 *
 * A patch is a region of a section surface described by an ordered list of
 * spans around the plan outline plus bottom/top height functions. Adjacent
 * patches that share a boundary value produce coincident edges, minus GAP,
 * which yields real shut lines instead of overlapping boxes.
 *
 * Span: { seg, side, from, to } where seg is one of
 *   'front'   t = signed z on the front face
 *   'cornerF' t = angle 0 (facing +X) .. PI/2 (facing side)
 *   'side'    t = x along the flank
 *   'cornerR' t = angle PI/2 (facing side) .. PI (facing -X)
 *   'rear'    t = signed z on the rear face
 * from/to may be numbers or functions of the section (for raked boundaries).
 */

import { GAP, lerp } from './spec.js';

const STEP = 0.028;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Point + outward horizontal normal on a section outline (incl. relief). */
export function sectionPoint(sec, seg, side, t) {
    const p = outlinePoint(sec, seg, side, t);
    if (!sec.relief) return p;
    const r = sec.relief(p.x, sec.y, p.nx, p.nz);
    p.x += p.nx * r;
    p.z += p.nz * r;
    return p;
}

function outlinePoint(sec, seg, side, t) {
    const s = side || 1;
    if (seg === 'front' || seg === 'rear') {
        const isF = seg === 'front';
        const half = sec.hw - (isF ? sec.rF : sec.rR);
        const z = clamp(t, -half, half);
        const u = z / half;
        const b = isF ? sec.bF : sec.bR;
        const w = 1 - u * u;
        const dxdz = b * 2 * w * (-2 * u) / half;
        const dir = isF ? 1 : -1;
        const x = (isF ? sec.xF : sec.xR) + dir * b * w * w;
        const len = Math.hypot(1, dxdz);
        return { x, z, nx: dir / len, nz: -dir * dxdz / len };
    }
    if (seg === 'side') {
        const x = clamp(t, sec.xR + sec.rR, sec.xF - sec.rF);
        return { x, z: s * sec.hw, nx: 0, nz: s };
    }
    const isF = seg === 'cornerF';
    const r = isF ? sec.rF : sec.rR;
    const cx = isF ? sec.xF - sec.rF : sec.xR + sec.rR;
    const cz = s * (sec.hw - r);
    const c = Math.cos(t);
    const sn = Math.sin(t);
    return { x: cx + r * c, z: cz + s * r * sn, nx: c, nz: s * sn };
}

const resolve = (v, sec) => (typeof v === 'function' ? v(sec) : v);

/** Pulls the first span's start and the last span's end inward by g metres. */
function insetSpanEnds(spans, g, refSec) {
    const out = spans.map(sp => ({ ...sp }));
    const shift = (span, key, sign) => {
        const v = span[key];
        const dir = Math.sign(resolve(span.to, refSec) - resolve(span.from, refSec)) || 1;
        const unit = (sec) => {
            if (span.seg === 'cornerF') return sec.rF;
            if (span.seg === 'cornerR') return sec.rR;
            return 1;
        };
        span[key] = (sec) => resolve(v, sec) + (sign * dir * g) / unit(sec);
    };
    shift(out[0], 'from', 1);
    shift(out[out.length - 1], 'to', -1);
    return out;
}

function spanPoint(section, span, f, y) {
    const sec = section(y);
    const t = lerp(resolve(span.from, sec), resolve(span.to, sec), f);
    return sectionPoint(sec, span.seg, span.side, t);
}

/** Arc-length table of the span list measured on the reference section. */
function buildArcTable(section, spans, refY) {
    const fine = [];
    let d = 0;
    let prev = null;
    spans.forEach((span, k) => {
        const N = 48;
        for (let i = 0; i <= N; i++) {
            const p = spanPoint(section, span, i / N, refY);
            if (prev) d += Math.hypot(p.x - prev.x, p.z - prev.z);
            fine.push({ k, f: i / N, x: p.x, z: p.z, d });
            prev = p;
        }
    });
    return { fine, length: d };
}

function locate(table, target) {
    const { fine } = table;
    for (let j = 0; j < fine.length - 1; j++) {
        const a = fine[j];
        const b = fine[j + 1];
        if (a.k !== b.k || target > b.d) continue;
        const t = b.d > a.d ? (target - a.d) / (b.d - a.d) : 0;
        return { k: a.k, f: lerp(a.f, b.f, clamp(t, 0, 1)) };
    }
    const last = fine[fine.length - 1];
    return { k: last.k, f: last.f };
}

/**
 * Builds a surface patch.
 * opts: section, spans, yLo(ref), yHi(ref), mat, offset, range [a, b] (metres
 * along the outline; b <= 0 counts from the end), gapLo/gapHi, refY.
 * ref passed to yLo/yHi: { x, z, d, u, at(y) -> point on this column }.
 */
export function makePatch(opts) {
    const {
        section, yLo, yHi, mat, offset = 0, refY = 0.75,
        gapLo = GAP, gapHi = GAP, name
    } = opts;
    // Default shut lines are cut in true metres on every row (not as a
    // fraction of arc length), so gaps stay constant where spans stretch.
    const range = opts.range || [0, 0];
    const spans = opts.range ? opts.spans : insetSpanEnds(opts.spans, GAP, section(refY));
    const table = buildArcTable(section, spans, refY);
    const a = range[0];
    const b = range[1] <= 0 ? table.length + range[1] : range[1];

    const columnAt = (u) => {
        const loc = locate(table, lerp(a, b, u));
        const span = spans[loc.k];
        const at = (y) => spanPoint(section, span, loc.f, y);
        const p0 = at(refY);
        const ref = { x: p0.x, z: p0.z, d: lerp(a, b, u), u, at };
        const y0 = (typeof yLo === 'function' ? yLo(ref) : yLo) + gapLo;
        const y1 = (typeof yHi === 'function' ? yHi(ref) : yHi) - gapHi;
        return { at, y0, y1: Math.max(y0, y1) };
    };

    const pointAt = (col, v, extra = 0) => {
        const y = lerp(col.y0, col.y1, v);
        const p = col.at(y);
        const o = offset + extra;
        return new THREE.Vector3(p.x + p.nx * o, y, p.z + p.nz * o);
    };

    const cols = Math.max(2, Math.ceil((b - a) / STEP));
    const colData = [];
    let maxH = 0;
    for (let i = 0; i <= cols; i++) {
        const c = columnAt(i / cols);
        colData.push(c);
        maxH = Math.max(maxH, c.y1 - c.y0);
    }
    const rows = Math.max(1, Math.ceil(maxH / STEP));

    const positions = [];
    const uvs = [];
    for (let i = 0; i <= cols; i++) {
        for (let j = 0; j <= rows; j++) {
            const p = pointAt(colData[i], j / rows);
            positions.push(p.x, p.y, p.z);
            uvs.push(i / cols, j / rows);
        }
    }
    const geo = gridGeometry(positions, uvs, cols, rows);
    orientOutward(geo, colData, pointAt);

    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (name) mesh.name = name;

    /** Surface frame at (u, v): position, outward normal, tangent along u. */
    const evalAt = (u, v, extra = 0) => {
        const uc = clamp(u, 0, 1);
        const back = uc + 0.01 > 1;
        const c = columnAt(uc);
        const c2 = columnAt(back ? uc - 0.01 : uc + 0.01);
        const p = pointAt(c, v, extra);
        const vb = v + 0.02 > 1;
        const pv = pointAt(c, vb ? v - 0.02 : v + 0.02, extra);
        const pu = pointAt(c2, v, extra);
        const raw = c.at(p.y);
        const tu = pu.sub(p).normalize();
        if (back) tu.negate();
        const tv = pv.sub(p).normalize();
        if (vb) tv.negate();
        const n = new THREE.Vector3(raw.nx, 0, raw.nz);
        if (tv.lengthSq() > 0) n.sub(tv.clone().multiplyScalar(n.dot(tv))).normalize();
        return { p, n, t: tu };
    };

    /** Closed boundary loop (for frames / seals), optional outward lift. */
    const outline = (lift = 0) => {
        const pts = [];
        const add = (i, v) => pts.push(evalAt(i / cols, v, lift));
        for (let i = 0; i <= cols; i++) add(i, 0);
        for (let j = 1; j <= rows; j++) add(cols, j / rows);
        for (let i = cols - 1; i >= 0; i--) add(i, 1);
        for (let j = rows - 1; j >= 1; j--) add(0, j / rows);
        return pts;
    };

    return { mesh, evalAt, outline, length: b - a };
}

function gridGeometry(positions, uvs, cols, rows) {
    const idx = [];
    const id = (i, j) => i * (rows + 1) + j;
    for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
            idx.push(id(i, j), id(i + 1, j), id(i, j + 1));
            idx.push(id(i + 1, j), id(i + 1, j + 1), id(i, j + 1));
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
}

/** Flips triangle winding if the patch's computed normals face inward. */
function orientOutward(geo, colData, pointAt) {
    const mid = colData[Math.floor(colData.length / 2)];
    const raw = mid.at(lerp(mid.y0, mid.y1, 0.5));
    const nrm = geo.attributes.normal;
    const n = nrm.count;
    let dot = 0;
    for (let i = 0; i < n; i++) {
        dot += nrm.getX(i) * raw.nx + nrm.getZ(i) * raw.nz;
    }
    if (dot >= 0) return;
    flipWinding(geo);
}

export function flipWinding(geo) {
    const index = geo.index.array;
    for (let i = 0; i < index.length; i += 3) {
        const t = index[i + 1];
        index[i + 1] = index[i + 2];
        index[i + 2] = t;
    }
    geo.index.needsUpdate = true;
    geo.computeVertexNormals();
}

/**
 * Sweeps a 2D profile [[across, out], ...] along a path of surface frames
 * {p, n}. 'out' follows the surface normal; 'across' lies in the surface.
 */
export function sweepFrames(frames, profile, mat, closed = false) {
    const N = frames.length;
    const P = profile.length;
    const positions = [];
    for (let i = 0; i < N; i++) {
        const prev = frames[closed ? (i - 1 + N) % N : Math.max(0, i - 1)].p;
        const next = frames[closed ? (i + 1) % N : Math.min(N - 1, i + 1)].p;
        const t = next.clone().sub(prev).normalize();
        const n = frames[i].n.clone();
        n.sub(t.clone().multiplyScalar(n.dot(t))).normalize();
        const across = new THREE.Vector3().crossVectors(n, t);
        for (const [pa, po] of profile) {
            const v = frames[i].p.clone()
                .addScaledVector(across, pa)
                .addScaledVector(n, po);
            positions.push(v.x, v.y, v.z);
        }
    }
    const idx = [];
    const segs = closed ? N : N - 1;
    for (let i = 0; i < segs; i++) {
        const i2 = (i + 1) % N;
        for (let j = 0; j < P; j++) {
            const j2 = (j + 1) % P;
            idx.push(i * P + j, i2 * P + j, i * P + j2);
            idx.push(i2 * P + j, i2 * P + j2, i * P + j2);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    return mesh;
}

/** Places obj on a surface frame: local +Z = normal, local +X = tangent. */
export function placeOnSurface(obj, frame, lift = 0) {
    const z = frame.n.clone().normalize();
    const x = frame.t.clone().sub(z.clone().multiplyScalar(frame.t.dot(z))).normalize();
    const y = new THREE.Vector3().crossVectors(z, x);
    obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    obj.position.copy(frame.p).addScaledVector(z, lift);
    return obj;
}

/** Half-width of a section's plan outline at station x (front portion). */
export function frontHalfWidthAt(sec, x) {
    const cx = sec.xF - sec.rF;
    if (x <= cx) return sec.hw;
    if (x <= sec.xF) {
        const dx = x - cx;
        return sec.hw - sec.rF + Math.sqrt(Math.max(0, sec.rF * sec.rF - dx * dx));
    }
    const k = Math.min(1, (x - sec.xF) / sec.bF);
    const u2 = Math.max(0, 1 - Math.sqrt(k));
    return Math.sqrt(u2) * (sec.hw - sec.rF);
}

/**
 * Cap built from rows of (x, halfWidth, yEdge) columns: used for the hood.
 * crownFn(t) returns the rise above the edge at normalized lateral t in [-1, 1].
 */
export function makeCap(columns, rowsAcross, crownFn, mat) {
    const positions = [];
    const uvs = [];
    const cols = columns.length - 1;
    for (let i = 0; i <= cols; i++) {
        const c = columns[i];
        for (let j = 0; j <= rowsAcross; j++) {
            const t = -1 + (2 * j) / rowsAcross;
            positions.push(c.x, c.y + crownFn(t, c), t * c.half);
            uvs.push(i / cols, j / rowsAcross);
        }
    }
    const geo = gridGeometry(positions, uvs, cols, rowsAcross);
    const ny = geo.attributes.normal;
    let up = 0;
    for (let i = 0; i < ny.count; i++) up += ny.getY(i);
    if (up < 0) flipWinding(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}

/**
 * Closed ring cap fanned toward a longitudinal spine (roof). ring: Vector3[]
 * at constant y; crown rises toward the spine.
 */
export function makeRingCap(ring, spineX0, spineX1, crown, mat, rowsIn = 8) {
    const positions = [];
    const N = ring.length;
    for (let i = 0; i < N; i++) {
        const p = ring[i];
        const sx = clamp(p.x, spineX0, spineX1);
        for (let j = 0; j <= rowsIn; j++) {
            const r = 1 - j / rowsIn;
            const k = 1 - Math.pow(r, 2.2);
            positions.push(lerp(sx, p.x, r), p.y + crown * k, lerp(0, p.z, r));
        }
    }
    const idx = [];
    const id = (i, j) => i * (rowsIn + 1) + j;
    for (let i = 0; i < N; i++) {
        const i2 = (i + 1) % N;
        for (let j = 0; j < rowsIn; j++) {
            idx.push(id(i, j), id(i2, j), id(i, j + 1));
            idx.push(id(i2, j), id(i2, j + 1), id(i, j + 1));
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    let up = 0;
    for (let i = 0; i < geo.attributes.normal.count; i++) up += geo.attributes.normal.getY(i);
    if (up < 0) flipWinding(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}

/** Samples a span list on one section into evenly spaced points (ring paths). */
export function sampleOutline(section, spans, y, step = 0.03, yFn = null) {
    const table = buildArcTable(section, spans, y);
    const n = Math.max(2, Math.ceil(table.length / step));
    const out = [];
    for (let i = 0; i <= n; i++) {
        const loc = locate(table, (table.length * i) / n);
        let yy = y;
        let p = spanPoint(section, spans[loc.k], loc.f, yy);
        for (let k = 0; yFn && k < 3; k++) {
            yy = yFn(p.x);
            p = spanPoint(section, spans[loc.k], loc.f, yy);
        }
        out.push({ p: new THREE.Vector3(p.x, yy, p.z), n: new THREE.Vector3(p.nx, 0, p.nz) });
    }
    return out;
}

/** Full closed loop of spans around a section (front -> left -> rear -> right). */
export function fullLoopSpans(sideStartX = 9, sideEndX = -9) {
    return [
        { seg: 'front', from: -9, to: 9 },
        { seg: 'cornerF', side: 1, from: 0, to: Math.PI / 2 },
        { seg: 'side', side: 1, from: sideStartX, to: sideEndX },
        { seg: 'cornerR', side: 1, from: Math.PI / 2, to: Math.PI },
        { seg: 'rear', from: 9, to: -9 },
        { seg: 'cornerR', side: -1, from: Math.PI, to: Math.PI / 2 },
        { seg: 'side', side: -1, from: sideEndX, to: sideStartX },
        { seg: 'cornerF', side: -1, from: Math.PI / 2, to: 0 }
    ];
}
