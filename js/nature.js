// =====================================================================
//  NATURE & MATERIALS: procedural PBR textures, wind-swayed grass,
//  leafy trees, bamboo, ferns, rocks, flowers, props, ambience
// =====================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { QUALITY } from './fx.js';

export const WIND = { value: 0 };
let seed = 12345; export const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export const rr = (a, b) => a + rand() * (b - a);
const pick = a => a[Math.floor(rand() * a.length)];

// ---------------------------------------------------------------- noise
const P = new Uint8Array(512); { const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
const fade = t => t * t * (3 - 2 * t);
export function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const h = (a, b) => P[(P[a & 255] + b) & 255] / 255;
  const u = fade(xf), v = fade(yf); const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export function fbm(x, y, o = 4) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2; a *= 0.5; } return s / (1 - Math.pow(0.5, o)); }

// ---------------------------------------------------------------- textures
const TEX = {};
function cvs(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, srgb = true, rep = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
// normal map from a grayscale height canvas
function normalFrom(hc, strength = 2) {
  const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data; const [c, x] = cvs(w, h); const img = x.createImageData(w, h), d = img.data;
  const H = (i, j) => src[(((j + h) % h) * w + ((i + w) % w)) * 4] / 255;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const dx = (H(i + 1, j) - H(i - 1, j)) * strength, dy = (H(i, j + 1) - H(i, j - 1)) * strength; const L = Math.hypot(dx, dy, 1); const k = (j * w + i) * 4;
    d[k] = (-dx / L * 0.5 + 0.5) * 255; d[k + 1] = (dy / L * 0.5 + 0.5) * 255; d[k + 2] = (1 / L * 0.5 + 0.5) * 255; d[k + 3] = 255; }
  x.putImageData(img, 0, 0); return tex(c, false);
}
// pixel noise layer painted into a canvas (tileable-ish because noise wraps at 256)
function noiseLayer(x, w, h, scale, cols, alpha = 1, oct = 4) {
  const img = x.getImageData(0, 0, w, h), d = img.data; const ca = cols.map(c => new THREE.Color(c));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = fbm(i / w * scale, j / h * scale, oct); const t = Math.min(0.999, Math.max(0, n)) * (ca.length - 1); const k = Math.floor(t), f = t - k; const c0 = ca[k], c1 = ca[k + 1] || c0;
    const o = (j * w + i) * 4; d[o] = d[o] * (1 - alpha) + (c0.r + (c1.r - c0.r) * f) * 255 * alpha; d[o + 1] = d[o + 1] * (1 - alpha) + (c0.g + (c1.g - c0.g) * f) * 255 * alpha; d[o + 2] = d[o + 2] * (1 - alpha) + (c0.b + (c1.b - c0.b) * f) * 255 * alpha; d[o + 3] = 255; }
  x.putImageData(img, 0, 0);
}
function speckle(x, w, h, n, cols, s0 = 1, s1 = 3) { for (let i = 0; i < n; i++) { x.fillStyle = pick(cols); x.globalAlpha = rr(0.2, 0.8); const s = rr(s0, s1); x.fillRect(rand() * w, rand() * h, s, s); } x.globalAlpha = 1; }

export function T(name) { if (TEX[name]) return TEX[name]; const f = MAKERS[name]; TEX[name] = f(); return TEX[name]; }
const MAKERS = {
  grass() { const S = 512; const [c, x] = cvs(S, S); noiseLayer(x, S, S, 6, ['#3e5a22', '#55752c', '#6c8a36', '#7f9a44']);
    for (let i = 0; i < 9000; i++) { const px = rand() * S, py = rand() * S, l = rr(3, 9), a = rr(-0.5, 0.5); x.strokeStyle = pick(['#2f4a1a', '#4e6e28', '#86a24a', '#9db35a', '#5f7f30']); x.globalAlpha = rr(0.3, 0.8); x.lineWidth = rr(0.6, 1.6); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.sin(a) * l, py - Math.cos(a) * l); x.stroke(); }
    x.globalAlpha = 1; speckle(x, S, S, 400, ['#6b5636', '#4a3a24'], 1, 2.5); return { map: tex(c) }; },
  dirt() { const S = 512; const [c, x] = cvs(S, S); noiseLayer(x, S, S, 8, ['#4a3523', '#5e4630', '#735a3e', '#86704f']); speckle(x, S, S, 2500, ['#3a2a1a', '#9a8466', '#2e2216', '#b3a080'], 1, 3);
    const [hc, hx] = cvs(S, S); hx.fillStyle = '#808080'; hx.fillRect(0, 0, S, S); for (let i = 0; i < 900; i++) { hx.fillStyle = rand() > 0.5 ? '#c0c0c0' : '#404040'; hx.beginPath(); hx.arc(rand() * S, rand() * S, rr(1, 4), 0, 7); hx.fill(); }
    return { map: tex(c), normalMap: normalFrom(hc, 3) }; },
  cobble() { const S = 512; const [c, x] = cvs(S, S), [hc, hx] = cvs(S, S); x.fillStyle = '#4a4236'; x.fillRect(0, 0, S, S); hx.fillStyle = '#202020'; hx.fillRect(0, 0, S, S);
    const rows = 8; for (let r = 0; r < rows; r++) { let px = (r % 2) * 20 - 30; const ph = S / rows; while (px < S + 40) { const w = rr(44, 70); const cx = px + w / 2, cy = r * ph + ph / 2;
        for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { const g = x.createRadialGradient(cx + ox - 8, cy + oy - 8, 2, cx + ox, cy + oy, w * 0.6); const base = new THREE.Color(pick(['#8f8778', '#a39a88', '#7d766a', '#9c927d', '#b0a68f', '#857b6b'])); g.addColorStop(0, '#' + base.clone().offsetHSL(0, 0, 0.08).getHexString()); g.addColorStop(1, '#' + base.clone().offsetHSL(0, 0, -0.1).getHexString());
          x.fillStyle = g; rrect(x, cx + ox - w / 2 + 3, cy + oy - ph / 2 + 3, w - 6, ph - 6, 12); x.fill(); const hg = hx.createRadialGradient(cx + ox, cy + oy, 2, cx + ox, cy + oy, w * 0.55); hg.addColorStop(0, '#ffffff'); hg.addColorStop(1, '#707070'); hx.fillStyle = hg; rrect(hx, cx + ox - w / 2 + 3, cy + oy - ph / 2 + 3, w - 6, ph - 6, 12); hx.fill(); }
        px += w; } }
    speckle(x, S, S, 3000, ['#5a5246', '#c8bea8', '#6e6a5e'], 1, 2.5); return { map: tex(c), normalMap: normalFrom(hc, 4), roughness: 0.85 }; },
  flagstone() { const S = 512; const [c, x] = cvs(S, S), [hc, hx] = cvs(S, S); x.fillStyle = '#3a352c'; x.fillRect(0, 0, S, S); hx.fillStyle = '#000'; hx.fillRect(0, 0, S, S);
    const n = 4; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const s = S / n, x0 = i * s + rr(-6, 6), y0 = j * s + rr(-6, 6); const base = new THREE.Color(pick(['#8a8579', '#979080', '#7c786e', '#a19986'])); x.fillStyle = '#' + base.getHexString(); rrect(x, x0 + 4, y0 + 4, s - 8, s - 8, 6); x.fill(); hx.fillStyle = '#d0d0d0'; rrect(hx, x0 + 4, y0 + 4, s - 8, s - 8, 6); hx.fill(); }
    noiseLayer(x, S, S, 10, ['#00000000', '#00000000'], 0); speckle(x, S, S, 5000, ['#5f5a50', '#b8b0a0', '#6a6458', '#463f35'], 1, 3); return { map: tex(c), normalMap: normalFrom(hc, 5), roughness: 0.8 }; },
  plaster() { const S = 256; const [c, x] = cvs(S, S); noiseLayer(x, S, S, 10, ['#efe9de', '#f3eee6', '#e9e2d6', '#f5f1ea']); speckle(x, S, S, 800, ['#cfc4ae', '#fffaf0'], 1, 2);
    const [hc, hx] = cvs(S, S); noiseLayer(hx, S, S, 24, ['#707070', '#909090']); return { map: tex(c), normalMap: normalFrom(hc, 1.2), roughness: 0.92 }; },
  wood() { const S = 512; const [c, x] = cvs(S, S), [hc, hx] = cvs(S, S); const planks = 6, pw = S / planks;
    for (let i = 0; i < planks; i++) { const base = new THREE.Color(pick(['#7a5232', '#8a5e3a', '#6e4a2c', '#94683f'])); x.fillStyle = '#' + base.getHexString(); x.fillRect(i * pw, 0, pw, S);
      for (let k = 0; k < 60; k++) { x.strokeStyle = '#' + base.clone().offsetHSL(0, 0, rr(-0.08, 0.06)).getHexString(); x.globalAlpha = 0.5; x.lineWidth = rr(0.5, 2); const xx = i * pw + rand() * pw; x.beginPath(); x.moveTo(xx, 0); x.bezierCurveTo(xx + rr(-4, 4), S * 0.3, xx + rr(-4, 4), S * 0.6, xx + rr(-3, 3), S); x.stroke(); }
      x.globalAlpha = 1; x.fillStyle = '#2a1a10'; x.fillRect(i * pw, 0, 2, S); hx.fillStyle = '#b0b0b0'; hx.fillRect(i * pw + 2, 0, pw - 2, S); hx.fillStyle = '#202020'; hx.fillRect(i * pw, 0, 2, S); }
    return { map: tex(c), normalMap: normalFrom(hc, 2), roughness: 0.75 }; },
  rooftile() { const S = 512; const [c, x] = cvs(S, S), [hc, hx] = cvs(S, S); const rows = 8, cols = 8, rh = S / rows, cw = S / cols;
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols + 1; k++) { const ox = (r % 2) * cw / 2 + k * cw - cw / 2, oy = r * rh; const g = x.createLinearGradient(ox, 0, ox + cw, 0); const v = rr(-0.06, 0.06); g.addColorStop(0, `rgb(${110 + v * 200},${110 + v * 200},${110 + v * 200})`); g.addColorStop(0.5, `rgb(${235 + v * 100},${235 + v * 100},${235 + v * 100})`); g.addColorStop(1, `rgb(${90 + v * 200},${90 + v * 200},${90 + v * 200})`);
      x.fillStyle = g; rrect(x, ox + 1, oy, cw - 2, rh + 4, 8); x.fill(); hx.fillStyle = g; rrect(hx, ox + 1, oy, cw - 2, rh + 4, 8); hx.fill(); x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillRect(ox, oy + rh - 3, cw, 3); }
    speckle(x, S, S, 1500, ['rgba(0,0,0,0.3)', 'rgba(255,255,255,0.2)'], 1, 3); return { map: tex(c), normalMap: normalFrom(hc, 3), roughness: 0.7, tint: true }; },
  bark() { const S = 256; const [c, x] = cvs(S, S), [hc, hx] = cvs(S, S); x.fillStyle = '#3e2e22'; x.fillRect(0, 0, S, S); hx.fillStyle = '#808080'; hx.fillRect(0, 0, S, S);
    for (let i = 0; i < 260; i++) { const xx = rand() * S; x.strokeStyle = pick(['#2a1e16', '#5a4636', '#4a382a', '#6b5847']); x.lineWidth = rr(1, 4); x.beginPath(); x.moveTo(xx, -10); x.bezierCurveTo(xx + rr(-8, 8), S * 0.3, xx + rr(-8, 8), S * 0.7, xx + rr(-6, 6), S + 10); x.stroke(); hx.strokeStyle = rand() > 0.5 ? '#202020' : '#e0e0e0'; hx.lineWidth = x.lineWidth; hx.beginPath(); hx.moveTo(xx, -10); hx.lineTo(xx + rr(-6, 6), S + 10); hx.stroke(); }
    return { map: tex(c), normalMap: normalFrom(hc, 3), roughness: 0.95 }; },
  stone() { const S = 512; const [c, x] = cvs(S, S); noiseLayer(x, S, S, 8, ['#5d5a52', '#77736a', '#8e897d', '#a29c8e', '#6b675e'], 1, 5); speckle(x, S, S, 3000, ['#4a463f', '#b8b1a2', '#3a3731'], 1, 3);
    const [hc, hx] = cvs(S, S); noiseLayer(hx, S, S, 12, ['#202020', '#808080', '#f0f0f0'], 1, 5); return { map: tex(c), normalMap: normalFrom(hc, 4), roughness: 0.9 }; },
  cliff() { const S = 512; const [c, x] = cvs(S, S); noiseLayer(x, S, S, 5, ['#4e4639', '#6b604f', '#857a66', '#5d5446'], 1, 5);
    for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(30,24,18,0.6)'; x.lineWidth = rr(1, 3); const y0 = rand() * S; x.beginPath(); x.moveTo(0, y0); for (let k = 1; k <= 8; k++) x.lineTo(k * S / 8, y0 + rr(-10, 10)); x.stroke(); }
    const [hc, hx] = cvs(S, S); noiseLayer(hx, S, S, 9, ['#101010', '#909090', '#ffffff'], 1, 5); return { map: tex(c), normalMap: normalFrom(hc, 5), roughness: 0.95 }; },
  asphalt() { const S = 512; const [c, x] = cvs(S, S); noiseLayer(x, S, S, 12, ['#1d1f24', '#26292f', '#2f323a', '#22252b'], 1, 4); speckle(x, S, S, 6000, ['#3a3e46', '#14161a', '#50545c'], 1, 2);
    const [rc, rx] = cvs(S, S); noiseLayer(rx, S, S, 4, ['#202020', '#202020', '#c0c0c0', '#ffffff'], 1, 4); // roughness: dark = shiny puddles
    const [hc, hx] = cvs(S, S); noiseLayer(hx, S, S, 40, ['#606060', '#a0a0a0'], 1, 2); return { map: tex(c), roughnessMap: tex(rc, false), normalMap: normalFrom(hc, 1.5), roughness: 1, metalness: 0.05 }; },
  metalpanel() { const S = 512; const [c, x] = cvs(S, S), [hc, hx] = cvs(S, S); noiseLayer(x, S, S, 6, ['#5a606c', '#6a717e', '#7a8190'], 1, 3); hx.fillStyle = '#909090'; hx.fillRect(0, 0, S, S);
    for (let i = 0; i <= 4; i++) for (const [a, b] of [[i * S / 4, 0]]) { x.fillStyle = '#2a2e36'; x.fillRect(a - 2, 0, 4, S); x.fillRect(0, a - 2, S, 4); hx.fillStyle = '#000'; hx.fillRect(a - 2, 0, 4, S); hx.fillRect(0, a - 2, S, 4); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (const [ox, oy] of [[10, 10], [S / 4 - 10, 10], [10, S / 4 - 10], [S / 4 - 10, S / 4 - 10]]) { x.fillStyle = '#9aa2b0'; x.beginPath(); x.arc(i * S / 4 + ox, j * S / 4 + oy, 3, 0, 7); x.fill(); hx.fillStyle = '#fff'; hx.beginPath(); hx.arc(i * S / 4 + ox, j * S / 4 + oy, 3, 0, 7); hx.fill(); }
    speckle(x, S, S, 2000, ['rgba(20,20,20,0.4)', 'rgba(200,200,210,0.3)', 'rgba(110,70,40,0.25)'], 1, 4); return { map: tex(c), normalMap: normalFrom(hc, 3), roughness: 0.45, metalness: 0.7 }; },
  // ---- alpha cards
  leaves() { return leafCard(['#2f5a1e', '#3f6e24', '#4f8030', '#5f9036', '#6fa040', '#3a641f'], 170, 7, 4); },
  leavesAutumn() { return leafCard(['#4f7a2a', '#7a8a2a', '#9a7a22', '#5a7a2e'], 170, 7, 4); },
  blossom() { return leafCard(['#f7c6d4', '#f2a8bf', '#fbd9e3', '#e993ad', '#ffffff', '#f5b8c9'], 260, 5, 4); },
  pine() { const S = 256; const [c, x] = cvs(S, S); for (let b = 0; b < 9; b++) { const y0 = 20 + b * 26, sx = S / 2; x.strokeStyle = '#3a2a1a'; x.lineWidth = 2; x.beginPath(); x.moveTo(sx, y0); x.lineTo(sx + rr(-90, 90), y0 + 40); x.stroke(); }
    for (let i = 0; i < 2600; i++) { const a = rand() * 6.28, r = Math.sqrt(rand()) * 118; const px = S / 2 + Math.cos(a) * r, py = S / 2 + Math.sin(a) * r * 0.95; x.strokeStyle = pick(['#1f3a22', '#2a4a2a', '#345a30', '#3f6a38', '#1a3020']); x.lineWidth = 1.4; x.beginPath(); x.moveTo(px, py); x.lineTo(px + rr(-5, 5), py + rr(2, 8)); x.stroke(); }
    return { map: tex(c, true, false), alpha: true }; },
  bambooLeaves() { const S = 256; const [c, x] = cvs(S, S); for (let i = 0; i < 70; i++) { const px = rand() * S, py = rand() * S, a = rr(-0.9, 0.9) + Math.PI / 2, l = rr(26, 48); x.save(); x.translate(px, py); x.rotate(a); const g = x.createLinearGradient(0, 0, l, 0); const col = pick(['#4f7a2a', '#5f8a30', '#6e9a3a', '#3e6a24', '#88a84a']); g.addColorStop(0, col); g.addColorStop(1, '#' + new THREE.Color(col).offsetHSL(0, 0, -0.08).getHexString()); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.45, -5, l, 0); x.quadraticCurveTo(l * 0.45, 5, 0, 0); x.fill(); x.restore(); }
    return { map: tex(c, true, false), alpha: true }; },
  bamboo() { const [c, x] = cvs(64, 512); const g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, '#5f6e2a'); g.addColorStop(0.45, '#a8b158'); g.addColorStop(1, '#4e5a22'); x.fillStyle = g; x.fillRect(0, 0, 64, 512);
    for (let i = 0; i < 4; i++) { const y = i * 128 + 120; x.fillStyle = '#3c4416'; x.fillRect(0, y, 64, 5); x.fillStyle = '#c4c878'; x.fillRect(0, y + 5, 64, 2); } speckle(x, 64, 512, 300, ['rgba(60,60,20,0.4)', 'rgba(200,200,120,0.3)'], 1, 3); return { map: tex(c) }; },
  fern() { const S = 256; const [c, x] = cvs(S / 2, S); x.strokeStyle = '#3a5a1c'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(S / 4, S); x.lineTo(S / 4, 6); x.stroke();
    for (let i = 0; i < 30; i++) { const y = S - 12 - i * 8, l = (1 - i / 32) * 54 + 6; for (const sgn of [-1, 1]) { x.save(); x.translate(S / 4, y); x.rotate(sgn * (1.25 - i * 0.008)); const col = pick(['#4a7a26', '#5a8a2e', '#3e6c20', '#6a9a36']); x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.5, -4.5, l, 0); x.quadraticCurveTo(l * 0.5, 4.5, 0, 0); x.fill(); x.restore(); } }
    return { map: tex(c, true, false), alpha: true }; },
  flowers() { const S = 256; const [c, x] = cvs(S, S); for (let i = 0; i < 14; i++) { const px = 10 + rand() * (S - 20), top = rr(30, 150); x.strokeStyle = '#3e6a22'; x.lineWidth = 2; x.beginPath(); x.moveTo(px, S); x.quadraticCurveTo(px + rr(-12, 12), (S + top) / 2, px + rr(-6, 6), top); x.stroke(); const col = pick(['#ff7aa0', '#ffd34d', '#ffffff', '#b68cff', '#ff9d4d', '#ff5a6e']); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; x.fillStyle = col; x.beginPath(); x.ellipse(px + Math.cos(a) * 6, top + Math.sin(a) * 6, 6, 3.5, a, 0, 7); x.fill(); } x.fillStyle = '#ffde59'; x.beginPath(); x.arc(px, top, 3, 0, 7); x.fill(); }
    return { map: tex(c, true, false), alpha: true }; },
  shaft() { const [c, x] = cvs(64, 256); const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,245,220,0)'); g.addColorStop(0.25, 'rgba(255,245,220,0.55)'); g.addColorStop(1, 'rgba(255,245,220,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 256); const h = x.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(0.5, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = h; x.fillRect(0, 0, 64, 256); return { map: tex(c, true, false) }; },
  glow() { const [c, x] = cvs(64, 64); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return { map: tex(c, true, false) }; },
  leafSprite() { const [c, x] = cvs(32, 32); x.fillStyle = '#7a8a30'; x.beginPath(); x.ellipse(16, 16, 13, 6, 0.6, 0, 7); x.fill(); x.strokeStyle = '#4a5a1a'; x.beginPath(); x.moveTo(5, 23); x.lineTo(27, 9); x.stroke(); return { map: tex(c, true, false), alpha: true }; },
  smoke() { const [c, x] = cvs(128, 128); for (let i = 0; i < 40; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); const px = 64 + rr(-25, 25), py = 64 + rr(-25, 25), r = rr(18, 40); const gg = x.createRadialGradient(px, py, 0, px, py, r); gg.addColorStop(0, 'rgba(255,255,255,0.12)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gg; x.fillRect(0, 0, 128, 128); } return { map: tex(c, true, false) }; },
};
function rrect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.lineTo(a + w - r, b); x.quadraticCurveTo(a + w, b, a + w, b + r); x.lineTo(a + w, b + h - r); x.quadraticCurveTo(a + w, b + h, a + w - r, b + h); x.lineTo(a + r, b + h); x.quadraticCurveTo(a, b + h, a, b + h - r); x.lineTo(a, b + r); x.quadraticCurveTo(a, b, a + r, b); x.closePath(); }
function leafCard(cols, n, size, lobes) { const S = 256; const [c, x] = cvs(S, S);
  for (let i = 0; i < n; i++) { const a = rand() * 6.28, r = Math.pow(rand(), 0.7) * 112; const px = S / 2 + Math.cos(a) * r, py = S / 2 + Math.sin(a) * r; const col = new THREE.Color(pick(cols)); const shade = 1 - r / 150 * 0.35; col.multiplyScalar(0.75 + 0.35 * (1 - (py / S)) ); x.save(); x.translate(px, py); x.rotate(rand() * 6.28); const s = rr(size * 0.8, size * 1.5);
    x.fillStyle = '#' + col.getHexString(); x.beginPath(); x.ellipse(0, 0, s * 1.7, s, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(20,40,10,0.35)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(-s * 1.6, 0); x.lineTo(s * 1.6, 0); x.stroke(); x.restore(); }
  return { map: tex(c, true, false), alpha: true }; }

// ---------------------------------------------------------------- materials
const SMC = {}; export function SM(o) { const k = JSON.stringify(o); if (!SMC[k]) SMC[k] = new THREE.MeshStandardMaterial(o); return SMC[k]; }
const MATS = {};
export function mat(name, o = {}) {
  const key = name + JSON.stringify(o); if (MATS[key]) return MATS[key];
  const t = T(name); const m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap || null, roughnessMap: t.roughnessMap || null, roughness: t.roughness != null ? t.roughness : 0.9, metalness: t.metalness || 0 });
  if (t.alpha) { m.alphaTest = 0.45; m.side = THREE.DoubleSide; }
  if (o.color) m.color.set(o.color); if (o.repeat) { /* repeat is set per mesh via uv scaling helpers */ }
  if (o.emissive) m.emissive.set(o.emissive); if (o.roughness != null) m.roughness = o.roughness; if (o.metalness != null) m.metalness = o.metalness; if (o.vertexColors) m.vertexColors = true;
  if (o.normalScale != null && m.normalMap) m.normalScale.set(o.normalScale, o.normalScale);
  MATS[key] = m; return m;
}
// scale a geometry's UVs (instead of per-texture repeat so textures can be shared)
export function uvScale(geo, su, sv = su) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); uv.needsUpdate = true; return geo; }
// box with world-scaled UVs on every face
export function boxGeo(w, h, d, unit = 2) { const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv, pos = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    let u, v; if (ax > 0.5) { u = pz; v = py; } else if (ay > 0.5) { u = px; v = pz; } else { u = px; v = py; } uv.setXY(i, u / unit, v / unit); } return g; }
export function mesh(geo, m, x = 0, y = 0, z = 0, shadow = true) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; return o; }

// wind sway for instanced vegetation; weight grows with local height
export function addWind(m, amp = 0.15, h = 1, freq = 1.6) {
  m.onBeforeCompile = (sh) => { sh.uniforms.uTime = WIND;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 wp0 = modelMatrix * ${'#ifdef USE_INSTANCING'.length ? '' : ''}vec4(0.0,0.0,0.0,1.0);
        #ifdef USE_INSTANCING
          wp0 = modelMatrix * instanceMatrix * vec4(0.0,0.0,0.0,1.0);
        #endif
        float k = clamp(position.y / ${h.toFixed(2)}, 0.0, 1.5); k *= k;
        float s = sin(uTime * ${freq.toFixed(2)} + wp0.x * 0.35 + wp0.z * 0.27) + 0.5 * sin(uTime * ${(freq * 2.3).toFixed(2)} + wp0.x * 0.9);
        transformed.x += s * ${amp.toFixed(3)} * k; transformed.z += cos(uTime * ${(freq * 0.8).toFixed(2)} + wp0.z * 0.4) * ${(amp * 0.6).toFixed(3)} * k; }`); };
  m.customProgramCacheKey = () => 'wind' + amp + h + freq; return m;
}
function depthFor(m) { return new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: m.map, alphaTest: 0.45 }); }

// ---------------------------------------------------------------- geometry kits
function bake(g, m4) { const c = g.clone(); c.applyMatrix4(m4); return c; }
const M4 = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1, sy = s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, sy, s));
// leaf-card cloud: cards with normals pointing away from the centre (soft, fluffy shading)
function foliageCloud(cx, cy, cz, rx, ry, rz, n, size) {
  const out = []; for (let i = 0; i < n; i++) { const u = rand() * 2 - 1, a = rand() * 6.28, r = Math.cbrt(rand()); const px = cx + Math.sqrt(1 - u * u) * Math.cos(a) * rx * r, py = cy + u * ry * r, pz = cz + Math.sqrt(1 - u * u) * Math.sin(a) * rz * r;
    const g = new THREE.PlaneGeometry(size * rr(0.8, 1.2), size * rr(0.8, 1.2)); g.applyMatrix4(M4(px, py, pz, rand() * 6.28, rand() * 6.28, rand() * 6.28));
    const pos = g.attributes.position, nor = g.attributes.normal; for (let k = 0; k < pos.count; k++) { const v = new THREE.Vector3(pos.getX(k) - cx, (pos.getY(k) - cy) * 1.2 + ry * 0.3, pos.getZ(k) - cz).normalize(); nor.setXYZ(k, v.x, v.y, v.z); }
    out.push(g); } return out; }
function branch(x0, y0, z0, x1, y1, z1, r0, r1, seg = 6) { const v = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0); const L = v.length(); const g = new THREE.CylinderGeometry(r1, r0, L, seg, 1, true); g.translate(0, L / 2, 0); uvScale(g, 1, L / 1.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x0, y0, z0), q, new THREE.Vector3(1, 1, 1))); return g; }

const KITS = {};
function kit(kind) {
  if (KITS[kind]) return KITS[kind];
  let wood = [], leaf = [], leafMat = 'leaves', woodMat = 'bark', leafSize = 1.5;
  if (kind === 'broad' || kind === 'blossom' || kind === 'broad2') {
    const H = kind === 'blossom' ? 2.4 : rr(3.0, 3.6); wood.push(branch(0, 0, 0, 0.15, H, 0.05, 0.32, 0.2, 8));
    const crowns = kind === 'blossom' ? [[0.1, H + 0.6, 0, 2.0, 1.2, 2.0], [1.3, H + 0.2, 0.6, 1.3, 0.9, 1.2], [-1.2, H + 0.3, -0.5, 1.4, 0.9, 1.3]] : [[0.15, H + 1.4, 0, 2.2, 1.7, 2.2], [1.4, H + 0.7, 0.6, 1.5, 1.2, 1.4], [-1.3, H + 0.9, -0.6, 1.6, 1.2, 1.5], [0.2, H + 2.6, -0.3, 1.4, 1.1, 1.4]];
    crowns.forEach(([x, y, z, a, b, c], i) => { if (i) wood.push(branch(0.1, H * 0.75, 0, x * 0.8, y - 0.3, z * 0.8, 0.14, 0.06, 5)); leaf.push(...foliageCloud(x, y, z, a, b, c, kind === 'blossom' ? 18 : 20, kind === 'blossom' ? 1.6 : 1.85)); });
    if (kind === 'blossom') leafMat = 'blossom';
  } else if (kind === 'pine') {
    const H = 9; wood.push(branch(0, 0, 0, 0, H, 0, 0.3, 0.06, 7)); leafMat = 'pine';
    for (let l = 0; l < 9; l++) { const y = 1.8 + l * 0.85, r = (1 - l / 9) * 2.6 + 0.4; const n = 7 + Math.round(r * 2); for (let k = 0; k < n; k++) { const a = k / n * 6.28 + l, g = new THREE.PlaneGeometry(r * 1.3, r * 1.0); g.translate(r * 0.55, 0, 0); g.applyMatrix4(M4(0, y, 0, 0, a, -0.45 + rr(-0.1, 0.1))); const pos = g.attributes.position, nor = g.attributes.normal; for (let i = 0; i < pos.count; i++) { const v = new THREE.Vector3(pos.getX(i), 0.6, pos.getZ(i)).normalize(); nor.setXYZ(i, v.x, v.y, v.z); } leaf.push(g); } }
    leaf.push(...foliageCloud(0, H - 0.2, 0, 0.5, 0.9, 0.5, 6, 1.2));
  } else if (kind === 'bush') {
    leaf.push(...foliageCloud(0, 0.55, 0, 1.0, 0.65, 1.0, 16, 1.0)); leafSize = 1;
  } else if (kind === 'bamboo') {
    woodMat = 'bamboo'; leafMat = 'bambooLeaves';
    const n = 9; for (let i = 0; i < n; i++) { const a = rand() * 6.28, r = rr(0, 1.1), x = Math.cos(a) * r, z = Math.sin(a) * r, H = rr(8, 12.5), lx = x + rr(-0.7, 0.7) + x * 0.4, lz = z + rr(-0.7, 0.7) + z * 0.4;
      const g = new THREE.CylinderGeometry(0.07, 0.09, H, 7, 1, true); g.translate(0, H / 2, 0); uvScale(g, 1, H / 3); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(lx - x, H, lz - z).normalize()); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1, 1, 1))); wood.push(g);
      for (let k = 0; k < 7; k++) { const t = rr(0.45, 1.0), px = x + (lx - x) * t, py = H * t, pz = z + (lz - z) * t; const lg = new THREE.PlaneGeometry(1.8, 1.4); lg.applyMatrix4(M4(px + rr(-0.5, 0.5), py, pz + rr(-0.5, 0.5), rr(-0.5, 0.5), rand() * 6.28, rr(-0.4, 0.4))); const pos = lg.attributes.position, nor = lg.attributes.normal; for (let j = 0; j < pos.count; j++) { const v = new THREE.Vector3(pos.getX(j) - x, 1.2, pos.getZ(j) - z).normalize(); nor.setXYZ(j, v.x, v.y, v.z); } leaf.push(lg); } }
  } else if (kind === 'fern') {
    leafMat = 'fern'; const n = 11; for (let i = 0; i < n; i++) { const L = rr(0.9, 1.4); const g = new THREE.PlaneGeometry(0.5, L, 1, 6); g.translate(0, L / 2, 0); const pos = g.attributes.position; for (let k = 0; k < pos.count; k++) { const y = pos.getY(k), t = y / L; pos.setZ(k, t * t * L * 0.75); pos.setY(k, y * (1 - t * 0.35)); } g.computeVertexNormals();
      const nor = g.attributes.normal; for (let k = 0; k < nor.count; k++) nor.setXYZ(k, 0, 1, 0); g.applyMatrix4(M4(0, 0, 0, -0.25 + rr(-0.15, 0.15), i / n * 6.28 + rr(-0.2, 0.2), 0)); leaf.push(g); }
  } else if (kind === 'flowers') {
    leafMat = 'flowers'; for (let i = 0; i < 3; i++) { const g = new THREE.PlaneGeometry(0.9, 0.9); g.translate(0, 0.45, 0); g.rotateY(i / 3 * Math.PI); const nor = g.attributes.normal; for (let k = 0; k < nor.count; k++) nor.setXYZ(k, 0, 1, 0); leaf.push(g); }
  }
  const strip = g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; };
  KITS[kind] = { wood: wood.length ? mergeGeometries(wood.map(strip)) : null, leaf: leaf.length ? mergeGeometries(leaf.map(strip)) : null, woodMat, leafMat };
  return KITS[kind];
}

// ---------------------------------------------------------------- forest (instancing)
export class Forest {
  constructor() { this.items = {}; }
  add(kind, x, z, s = 1, y = 0) { (this.items[kind] = this.items[kind] || []).push([x, y, z, s, rand() * 6.28]); }
  build(parent, shadows = true) {
    const o = new THREE.Object3D();
    for (const kind in this.items) {
      // several variants per kind so the trees aren't clones
      const variants = kind === 'fern' || kind === 'flowers' || kind === 'bush' ? 2 : 3;
      const list = this.items[kind];
      for (let v = 0; v < variants; v++) {
        delete KITS[kind]; const K = kit(kind); const sub = list.filter((_, i) => i % variants === v); if (!sub.length) continue;
        const parts = [];
        if (K.wood) parts.push([K.wood, mat(K.woodMat), true]);
        if (K.leaf) { const lm = addWind(mat(K.leafMat).clone(), kind === 'fern' ? 0.06 : kind === 'bamboo' ? 0.25 : kind === 'flowers' ? 0.04 : 0.08, kind === 'bamboo' ? 10 : kind === 'pine' ? 8 : kind === 'fern' || kind === 'flowers' ? 1 : 5, kind === 'bamboo' ? 0.9 : 1.4); parts.push([K.leaf, lm, kind !== 'flowers']); }
        for (const [geo, m, cast] of parts) {
          const im = new THREE.InstancedMesh(geo, m, sub.length);
          sub.forEach(([x, y, z, s, r], i) => { o.position.set(x, y, z); o.rotation.set(0, r, 0); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
          im.castShadow = shadows && cast && kind !== 'fern'; im.receiveShadow = true; if (m.alphaTest) im.customDepthMaterial = depthFor(m);
          if (m.alphaTest) { const col = new THREE.Color(); for (let i = 0; i < sub.length; i++) { col.setHSL(rr(-0.02, 0.03), 0, rr(0.85, 1.12)); col.setRGB(col.l || rr(0.85, 1.1), rr(0.88, 1.1), rr(0.82, 1.05)); im.setColorAt(i, col); } }
          im.computeBoundingSphere(); parent.add(im);
        }
      }
    }
  }
}

// ---------------------------------------------------------------- grass field (chunked, wind)
export function grassField(parent, x0, z0, x1, z1, density, maskFn, o = {}) {
  const q = QUALITY === 'high' ? 0.7 : QUALITY === 'mid' ? 0.42 : 0.2; density *= q;
  // clump of blades
  const blades = []; const nb = 9; for (let i = 0; i < nb; i++) { const h = rr(0.22, 0.55) * (o.h || 1), w = rr(0.018, 0.034), lean = rr(-0.35, 0.35), a = rand() * 6.28, ox = rr(-0.3, 0.3), oz = rr(-0.3, 0.3);
    const g = new THREE.BufferGeometry(); const P = [], N = [], U = [], C = []; const segs = 3;
    for (let s = 0; s <= segs; s++) { const t = s / segs, ww = w * (1 - t * 0.92), y = h * t, bend = lean * t * t; for (const side of [-1, 1]) { P.push(side * ww, y, bend * h); N.push(0, 1, 0.3); U.push(side * 0.5 + 0.5, t); C.push(t, t, t); } }
    const idx = []; for (let s = 0; s < segs; s++) { const k = s * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(idx);
    g.applyMatrix4(M4(ox, 0, oz, 0, a, 0)); blades.push(g.toNonIndexed()); }
  const clump = mergeGeometries(blades);
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, side: THREE.DoubleSide, vertexColors: true });
  const base = new THREE.Color(o.base || '#2e4a16'), tip = new THREE.Color(o.tip || '#9cb04a');
  m.onBeforeCompile = (sh) => { sh.uniforms.uTime = WIND; sh.uniforms.uBase = { value: base }; sh.uniforms.uTip = { value: tip };
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp0 = modelMatrix * instanceMatrix * vec4(0.0,0.0,0.0,1.0);
      float k = position.y * position.y * 2.2;
      float s = sin(uTime * 1.9 + wp0.x * 0.45 + wp0.z * 0.3) * 0.7 + sin(uTime * 4.1 + wp0.x * 1.7 + wp0.z) * 0.25;
      transformed.x += s * 0.16 * k; transformed.z += cos(uTime * 1.3 + wp0.z * 0.5) * 0.08 * k;`);
    sh.fragmentShader = 'uniform vec3 uBase; uniform vec3 uTip;\n' + sh.fragmentShader.replace('#include <color_fragment>', `diffuseColor.rgb = mix(uBase, uTip, vColor.r) * (vInstanceTint);`).replace('void main() {', 'varying vec3 vInstanceTint;\nvoid main() {');
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vInstanceTint;\nvoid main() {\n #ifdef USE_INSTANCING_COLOR\n vInstanceTint = instanceColor;\n #else\n vInstanceTint = vec3(1.0);\n #endif');
  };
  m.customProgramCacheKey = () => 'grass' + (o.base || '') + (o.tip || '');
  const CH = 16; const dummy = new THREE.Object3D(); const col = new THREE.Color();
  for (let cx = x0; cx < x1; cx += CH) for (let cz = z0; cz < z1; cz += CH) {
    const pts = []; const n = Math.round(CH * CH * density);
    for (let i = 0; i < n; i++) { const x = cx + rand() * CH, z = cz + rand() * CH; const d = maskFn(x, z); if (d <= 0 || rand() > d) continue; pts.push([x, z]); }
    if (!pts.length) continue;
    const im = new THREE.InstancedMesh(clump, m, pts.length);
    pts.forEach(([x, z], i) => { const patch = fbm(x * 0.08, z * 0.08, 3); dummy.position.set(x, o.y || 0, z); dummy.rotation.set(0, rand() * 6.28, 0); const s = (0.6 + patch * 0.9) * rr(0.8, 1.2); dummy.scale.set(s, s * rr(0.8, 1.3), s); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
      const v = 0.75 + patch * 0.45; col.setRGB(v * rr(0.95, 1.08), v * rr(0.95, 1.05), v * rr(0.85, 1.0)); im.setColorAt(i, col); });
    im.receiveShadow = true; im.castShadow = false; im.computeBoundingSphere(); im.userData.cull = true; im.userData.noAO = true; im.userData.cx = cx + CH / 2; im.userData.cz = cz + CH / 2; parent.add(im);
  }
}

// ---------------------------------------------------------------- terrain
export function terrain(size, segs, heightFn, colorFn, matName = 'grass', uvUnit = 6) {
  const g = new THREE.PlaneGeometry(size, size, segs, segs); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, cols = []; const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, heightFn(x, z)); colorFn(x, z, c); cols.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); uvScale(g, size / uvUnit);
  const m = mat(matName, { vertexColors: true }); const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o;
}
// flat textured strip/plane laid on the ground (roads, plazas)
export function groundPatch(x, z, w, d, matName, unit = 3, y = 0.02, color) { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); uvScale(g, w / unit, d / unit); const m = color ? mat(matName, { color }) : mat(matName); const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; o.renderOrder = -1; m.polygonOffset = true; m.polygonOffsetFactor = -1; return o; }
export function groundDisc(x, z, r, matName, unit = 3, y = 0.03, color) { const g = new THREE.CircleGeometry(r, 48); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - 0.5) * 2 * r / unit, (uv.getY(i) - 0.5) * 2 * r / unit); const m = color ? mat(matName, { color }) : mat(matName); const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; return o; }

// ---------------------------------------------------------------- rocks
const ROCKG = []; function rockGeo() { if (ROCKG.length < 4) { const g = new THREE.IcosahedronGeometry(1, 3); const p = g.attributes.position; const sx = rr(0.8, 1.3), sy = rr(0.55, 0.85), sz = rr(0.8, 1.2), off = rr(0, 50);
    for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)); const n = fbm(v.x * 1.3 + off, v.z * 1.3 + v.y * 0.7 + off, 4); v.multiplyScalar(0.75 + n * 0.55); v.x *= sx; v.y *= sy; v.z *= sz; p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); const cols = []; for (let i = 0; i < p.count; i++) { const ny = g.attributes.normal.getY(i); const moss = Math.max(0, ny - 0.55) * 1.8; cols.push(1 - moss * 0.55, 1 - moss * 0.25, 1 - moss * 0.7); } g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); ROCKG.push(g); } return ROCKG[Math.floor(rand() * ROCKG.length)]; }
export function rock(x, z, s = 1, y = 0, moss = true) { const m = mesh(rockGeo(), mat('stone', { vertexColors: moss }), x, y + s * 0.3, z); m.scale.setScalar(s); m.rotation.y = rand() * 6.28; return m; }
export function steppingStone(x, z, s = 0.8) { const g = new THREE.CylinderGeometry(1, 1.05, 0.2, 9); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const r = 0.85 + vnoise(a * 2 + x, z) * 0.3; if (Math.hypot(p.getX(i), p.getZ(i)) > 0.1) { p.setX(i, Math.cos(a) * r); p.setZ(i, Math.sin(a) * r); } } g.computeVertexNormals(); const m = mesh(g, mat('stone'), x, 0.06, z); m.scale.set(s * rr(0.9, 1.3), 1, s * rr(0.8, 1.1)); m.rotation.y = rand() * 3; return m; }

// ---------------------------------------------------------------- props
export function barrel(x, z, y = 0) { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(0.38 + Math.sin(t * Math.PI) * 0.07, t * 1.0)); } const g = new THREE.LatheGeometry(pts, 18); uvScale(g, 3, 1);
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.add(mesh(g, mat('wood', { color: '#b08060' }))); const top = mesh(new THREE.CircleGeometry(0.38, 18), mat('wood', { color: '#9a7050' }), 0, 1.0, 0); top.rotation.x = -Math.PI / 2; grp.add(top);
  [0.12, 0.88].forEach(yy => { const r = mesh(new THREE.TorusGeometry(0.4 + Math.sin(yy * Math.PI) * 0.07, 0.022, 6, 24), SM({ color: '#3a3a3a', metalness: 0.8, roughness: 0.4 }), 0, yy, 0); r.rotation.x = Math.PI / 2; grp.add(r); }); grp.rotation.y = rand() * 3; return grp; }
export function parasol(x, z, col = '#c8352a', h = 2.6) { const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, h, 6), mat('wood', { color: '#6a4a30' }), 0, h / 2, 0));
  const fab = SM({ color: col, roughness: 0.85, side: THREE.DoubleSide }); const cg = new THREE.ConeGeometry(1.5, 0.55, 16, 2, true); const p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const r = Math.hypot(p.getX(i), p.getZ(i)); const k = 1 - 0.06 * Math.abs(Math.cos(a * 8)); p.setX(i, Math.cos(a) * r * k); p.setZ(i, Math.sin(a) * r * k); } cg.computeVertexNormals();
  grp.add(mesh(cg, fab, 0, h, 0)); grp.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), mat('wood', { color: '#3a2a1a' }), 0, h + 0.3, 0)); return grp; }
export function lantern(x, y, z, col = '#ff9a3a', glowOnly = false) { const grp = new THREE.Group(); grp.position.set(x, y, z); const lm = SM({ color: '#ffd9a8', emissive: col, emissiveIntensity: 2.2, roughness: 0.6 });
  const g = new THREE.SphereGeometry(0.19, 14, 10); g.scale(1, 1.25, 1); grp.add(mesh(g, lm, 0, 0, 0, false)); grp.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 10), SM({ color: '#2a2018' }), 0, 0.25, 0, false)); grp.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 10), SM({ color: '#2a2018' }), 0, -0.25, 0, false));
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T('glow').map, color: col, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.set(1.3, 1.3, 1); grp.add(s); return grp; }
export function stoneLantern(x, z) { const grp = new THREE.Group(); grp.position.set(x, 0, z); const st = mat('stone', { color: '#c8c0b0' });
  grp.add(mesh(boxGeo(0.7, 0.25, 0.7, 1), st, 0, 0.12, 0)); grp.add(mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.9, 8), st, 0, 0.7, 0)); grp.add(mesh(boxGeo(0.55, 0.45, 0.55, 1), st, 0, 1.35, 0)); grp.add(mesh(new THREE.ConeGeometry(0.6, 0.4, 4), st, 0, 1.78, 0)).rotation.y = Math.PI / 4;
  grp.add(mesh(boxGeo(0.3, 0.25, 0.6, 1), SM({ color: '#ffcf8a', emissive: '#ff9a3a', emissiveIntensity: 2.5 }), 0, 1.35, 0, false)); return grp; }
export function crateBox(x, z, y = 0, s = 1) { const g = boxGeo(s, s, s, s); return mesh(g, mat('wood', { color: '#c09060' }), x, y + s / 2, z); }
export function sack(x, z) { const g = new THREE.SphereGeometry(0.35, 12, 8); g.scale(1, 1.3, 0.85); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.max(p.getY(i), -0.3)); g.computeVertexNormals(); const m = mesh(g, SM({ color: '#c8b088', roughness: 1 }), x, 0.38, z); m.rotation.y = rand() * 3; return m; }
export function hedge(x, z, w, d, h = 1.1) { const f = new Forest(); const n = Math.max(1, Math.round(Math.max(w, d) / 1.1)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; f.add('bush', x - w / 2 + w * t * (w > d ? 1 : 0) + (w > d ? 0 : w / 2), z - d / 2 + d * t * (d >= w ? 1 : 0) + (d >= w ? 0 : d / 2), h * rr(0.9, 1.1)); } return f; }

// ---------------------------------------------------------------- ambience: falling leaves, dust motes, light shafts
export function ambience(parent, center, o = {}) {
  const grp = new THREE.Group(); parent.add(grp);
  const n = o.leaves || 0; let leaves = null;
  if (n) { const g = new THREE.PlaneGeometry(0.12, 0.12); const m = new THREE.MeshStandardMaterial({ map: T(o.petals ? 'blossom' : 'leafSprite').map, alphaTest: 0.4, side: THREE.DoubleSide, color: o.petals ? '#ffd0dc' : '#b0a050' }); leaves = new THREE.InstancedMesh(g, m, n); leaves.frustumCulled = false; leaves.userData.p = []; for (let i = 0; i < n; i++) leaves.userData.p.push([rr(-25, 25), rr(0, 12), rr(-25, 25), rr(0, 6.28), rr(0.4, 1.0)]); grp.add(leaves); }
  const dn = o.dust || 0; let dust = null;
  if (dn) { const g = new THREE.BufferGeometry(); const p = new Float32Array(dn * 3); for (let i = 0; i < dn; i++) { p[i * 3] = rr(-20, 20); p[i * 3 + 1] = rr(0.3, 6); p[i * 3 + 2] = rr(-20, 20); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); dust = new THREE.Points(g, new THREE.PointsMaterial({ map: T('glow').map, color: o.dustCol || '#fff2c8', size: 0.09, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending })); dust.frustumCulled = false; grp.add(dust); }
  const shafts = [];
  if (o.shafts && o.sunDir) { const sm = new THREE.MeshBasicMaterial({ map: T('shaft').map, transparent: true, opacity: o.shaftOpacity || 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, color: o.shaftCol || '#ffe6b8', fog: false });
    for (const [x, z, w] of o.shafts) { const L = 26; const g = new THREE.PlaneGeometry(w, L); const m = new THREE.Mesh(g, sm); const dir = o.sunDir.clone().normalize(); m.position.set(x + dir.x * L * 0.35, dir.y * L * 0.35 + 1, z + dir.z * L * 0.35); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); m.rotateY(rand() * 3); grp.add(m); shafts.push(m); const m2 = m.clone(); m2.rotateY(Math.PI / 2); grp.add(m2); } }
  // rain (city)
  let rain = null; if (o.rain) { const rn = QUALITY === 'high' ? 2500 : 900; const g = new THREE.BufferGeometry(); const p = new Float32Array(rn * 6); for (let i = 0; i < rn; i++) { const x = rr(-30, 30), y = rr(0, 25), z = rr(-30, 30); p.set([x, y, z, x + 0.04, y + 0.6, z], i * 6); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#9fb4ff', transparent: true, opacity: 0.35, depthWrite: false })); rain.frustumCulled = false; grp.add(rain); }
  const dm = new THREE.Object3D();
  return { grp, update(t, dt, focus) {
    if (leaves) { const P = leaves.userData.p; for (let i = 0; i < P.length; i++) { const p = P[i]; p[1] -= dt * p[4] * 0.8; p[0] += Math.sin(t * 1.3 + i) * dt * 0.6 + dt * 0.4; p[3] += dt * 2; if (p[1] < 0) { p[1] = rr(6, 12); p[0] = rr(-25, 25); p[2] = rr(-25, 25); } dm.position.set(focus.x + p[0], p[1], focus.z + p[2]); dm.rotation.set(p[3], p[3] * 0.7, p[3] * 0.3); dm.updateMatrix(); leaves.setMatrixAt(i, dm.matrix); } leaves.instanceMatrix.needsUpdate = true; }
    if (dust) { dust.position.set(focus.x, Math.sin(t * 0.3) * 0.2, focus.z); dust.rotation.y = t * 0.02; }
    if (rain) { rain.position.set(focus.x, -((t * 22) % 25) + 0, focus.z); }
  } };
}
