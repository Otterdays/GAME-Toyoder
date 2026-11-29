// [TRACE: ARCHITECTURE.md]
/**
 * Cabin materials for the 2012 RAV4 Limited in its two-tone "Ash" trim:
 * charcoal anti-glare upper dash, light ash lower panels and leather, silver
 * accent trim, plus canvas-drawn faces for the Optitron cluster and nav screen.
 */

// NOTE: the scene's PMREM environment is unoccluded; under a roof the cabin
// receives far less sky light, so damp reflections to keep trims their colour.
export const CABIN_ENV = 0.35;
const std = (opts) => new THREE.MeshStandardMaterial({
    side: THREE.DoubleSide, envMapIntensity: CABIN_ENV, ...opts
});

export const dashTopMat = std({ color: 0x1b1c20, roughness: 0.9 });
export const dashLowerMat = std({ color: 0x4b4945, roughness: 0.8 });
export const softTrimMat = std({ color: 0x5e5b56, roughness: 0.86 });
export const darkTrimMat = std({ color: 0x24262b, roughness: 0.7, metalness: 0.05 });
export const pianoBlackMat = std({ color: 0x07080a, roughness: 0.18, metalness: 0.3 });
export const silverTrimMat = std({ color: 0xaeb2b8, roughness: 0.32, metalness: 0.85 });
export const carpetMat = std({ color: 0x2b2b2d, roughness: 1.0 });
export const headlinerMat = std({ color: 0x8b8780, roughness: 0.96 });
export const steeringLeatherMat = std({ color: 0x1d1d20, roughness: 0.62, metalness: 0.02 });
export const ventMat = std({ color: 0x0c0d10, roughness: 0.75 });
export const pedalMat = std({ color: 0x2a2c30, roughness: 0.5, metalness: 0.6 });
export const beltMat = std({ color: 0x3a3b3e, roughness: 0.85 });

/** Ash leather with per-vertex tone so perforated inserts read darker. */
export const seatLeatherMat = std({ color: 0xffffff, roughness: 0.55, vertexColors: true });
// NOTE: values are linear (no sRGB output) under strong ambient; ~60% of the
// swatch hex keeps Ash leather from blowing out to white.
export const SEAT_TONE = Object.freeze({
    bolster: 0x6a6660, insert: 0x55524d, stitch: 0x3a3936
});

function canvasTexture(size, draw) {
    const c = document.createElement('canvas');
    c.width = size[0];
    c.height = size[1];
    draw(c.getContext('2d'), c.width, c.height);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
}

/**
 * Optitron dial face: black until lit, white ticks + numerals, red zone.
 * opts: { from, to, labels[], majorEvery, red, label }
 */
export function dialTexture(opts) {
    return canvasTexture([256, 256], (g, w) => {
        const c = w / 2;
        g.fillStyle = '#030405';
        g.fillRect(0, 0, w, w);
        const ring = g.createRadialGradient(c, c, c * 0.84, c, c, c);
        ring.addColorStop(0, 'rgba(40,180,255,0.0)');
        ring.addColorStop(1, 'rgba(40,180,255,0.55)');
        g.fillStyle = ring;
        g.beginPath();
        g.arc(c, c, c, 0, Math.PI * 2);
        g.fill();
        const a0 = Math.PI * 0.75;
        const sweep = Math.PI * 1.5;
        const n = opts.ticks;
        for (let i = 0; i <= n; i++) {
            const a = a0 + (sweep * i) / n;
            const major = i % opts.majorEvery === 0;
            const red = opts.red !== undefined && i / n >= opts.red;
            g.strokeStyle = red ? '#ff3b30' : '#f4f8ff';
            g.lineWidth = major ? 4 : 2;
            const r0 = c * (major ? 0.72 : 0.79);
            g.beginPath();
            g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
            g.lineTo(c + Math.cos(a) * c * 0.88, c + Math.sin(a) * c * 0.88);
            g.stroke();
        }
        g.fillStyle = '#eaf2ff';
        g.font = `bold ${opts.font || 22}px Arial`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        opts.labels.forEach((txt, i) => {
            const a = a0 + (sweep * i) / (opts.labels.length - 1);
            g.fillText(txt, c + Math.cos(a) * c * 0.56, c + Math.sin(a) * c * 0.56);
        });
        g.font = '14px Arial';
        g.fillStyle = '#7fd4ff';
        g.fillText(opts.label, c, c * 1.42);
    });
}

/** Limited JBL navigation screen: dusk map with route line and status bar. */
export function navTexture() {
    return canvasTexture([256, 160], (g, w, h) => {
        g.fillStyle = '#0d1a26';
        g.fillRect(0, 0, w, h);
        g.strokeStyle = '#24425c';
        g.lineWidth = 6;
        for (const [x0, y0, x1, y1] of [[0, 40, 256, 70], [60, 0, 90, 160], [170, 0, 150, 160],
            [0, 120, 256, 105]]) {
            g.beginPath();
            g.moveTo(x0, y0);
            g.lineTo(x1, y1);
            g.stroke();
        }
        g.strokeStyle = '#38b6ff';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(128, 150);
        g.lineTo(122, 98);
        g.lineTo(158, 58);
        g.lineTo(162, 0);
        g.stroke();
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.moveTo(128, 128);
        g.lineTo(120, 146);
        g.lineTo(136, 146);
        g.fill();
        g.fillStyle = 'rgba(0,0,0,0.6)';
        g.fillRect(0, 0, w, 22);
        g.fillStyle = '#cfe8ff';
        g.font = '13px Arial';
        g.fillText('JBL  |  FM 101.1', 8, 15);
        g.fillText('12:00', w - 44, 15);
    });
}

/** Small amber multi-information display (clock / outside temp / compass). */
export function mfdTexture() {
    return canvasTexture([128, 40], (g, w, h) => {
        g.fillStyle = '#050403';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#ffb347';
        g.font = 'bold 18px Arial';
        g.textBaseline = 'middle';
        g.fillText('12:00', 8, h / 2);
        g.font = '14px Arial';
        g.fillText('72°F  N', 66, h / 2);
    });
}

export function litMat(texture, intensity = 0.9) {
    return new THREE.MeshStandardMaterial({
        map: texture,
        emissive: 0xffffff,
        emissiveMap: texture,
        emissiveIntensity: intensity,
        roughness: 0.35
    });
}
