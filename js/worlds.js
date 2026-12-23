// =====================================================================
//  WORLDS: Hometown, The Wild Dimension, Mekatron + interiors (3D)
// =====================================================================
import * as THREE from 'three';
import { toon, texMat, canvas, box } from './chars.js';
import { SM, T, mat, mesh, boxGeo, uvScale, Forest, grassField, terrain, groundPatch, groundDisc, rock as natRock, steppingStone, barrel, parasol, lantern, stoneLantern, crateBox, sack, fbm, rand, rr } from './nature.js';
import { QUALITY } from './fx.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const R = (x, a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
const rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// shared animated water material
let WATER = null;
function waterMat(col = '#2a5a66') {
  if (!WATER) { const t = new THREE.TextureLoader().load('assets/tex/waternormals.jpg'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6);
    WATER = new THREE.MeshStandardMaterial({ color: col, roughness: 0.04, metalness: 0.2, normalMap: t, normalScale: new THREE.Vector2(0.35, 0.35), transparent: true, opacity: 0.92 }); }
  return WATER;
}
export function animateWater(t) { if (WATER) { WATER.normalMap.offset.set(t * 0.012, t * 0.007); } }

// paints a house façade (high-res) onto canvas
function facade(W, H, o, isFront) {
  const S = 64, cw = Math.round(W * S), ch = Math.round(H * S); const c = document.createElement('canvas'); c.width = cw; c.height = ch; const x = c.getContext('2d');
  const base = T('plaster').map.image; const pat = x.createPattern(base, 'repeat'); x.fillStyle = pat; x.fillRect(0, 0, cw, ch);
  x.fillStyle = o.wall || '#fff3dc'; x.globalAlpha = 0.55; x.globalCompositeOperation = 'multiply'; x.fillRect(0, 0, cw, ch); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
  // dirt near the ground
  const gg = x.createLinearGradient(0, ch * 0.75, 0, ch); gg.addColorStop(0, 'rgba(60,45,30,0)'); gg.addColorStop(1, 'rgba(60,45,30,0.35)'); x.fillStyle = gg; x.fillRect(0, 0, cw, ch);
  if (o.timber) { x.fillStyle = o.timber; for (let i = 0; i <= W; i += 1.5) x.fillRect(i * S - 6, 0, 12, ch); x.fillRect(0, 0, cw, 12); x.fillRect(0, ch * 0.5, cw, 10); }
  const stone = o.base || '#8a7a66'; x.fillStyle = stone; x.fillRect(0, ch - 0.45 * S, cw, 0.45 * S); x.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < cw; i += 26) x.fillRect(i, ch - 0.45 * S, 2, 0.45 * S); x.fillRect(0, ch - 0.45 * S, cw, 3);
  const win = (cx, cy, w, h) => { x.fillStyle = '#3a2a1e'; x.fillRect(cx - w / 2 - 7, cy - h / 2 - 7, w + 14, h + 14);
    const g = x.createLinearGradient(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2); g.addColorStop(0, o.glass || '#a9cbe0'); g.addColorStop(0.5, '#4a6a80'); g.addColorStop(0.55, '#d8ecf6'); g.addColorStop(1, '#2e4658'); x.fillStyle = g; x.fillRect(cx - w / 2, cy - h / 2, w, h);
    x.fillStyle = '#3a2a1e'; x.fillRect(cx - 3, cy - h / 2, 6, h); x.fillRect(cx - w / 2, cy - 3, w, 6); x.fillStyle = 'rgba(255,240,210,0.25)'; x.fillRect(cx - w / 2 + 4, cy - h / 2 + 4, w * 0.3, h * 0.25);
    x.fillStyle = '#e8dcc8'; x.fillRect(cx - w / 2 - 10, cy + h / 2 + 6, w + 20, 8);
    if (o.flowers) { for (let k = 0; k < 9; k++) { x.fillStyle = ['#e85a7a', '#ffd34d', '#ffffff', '#b68cff', '#4a7a26', '#4a7a26'][k % 6]; x.beginPath(); x.arc(cx - w / 2 + k * w / 8, cy + h / 2 + 2, 6, 0, 7); x.fill(); } } };
  if (isFront) { const dw = 1.15 * S, dh = 2.15 * S, dx = cw / 2; x.fillStyle = '#2a1e14'; x.fillRect(dx - dw / 2 - 8, ch - dh - 8, dw + 16, dh + 8);
      if (o.glassDoor) { const g = x.createLinearGradient(0, ch - dh, 0, ch); g.addColorStop(0, '#9fc4d8'); g.addColorStop(1, '#3e5a6a'); x.fillStyle = g; x.fillRect(dx - dw / 2, ch - dh, dw, dh); x.fillStyle = '#2a2a2a'; x.fillRect(dx - 3, ch - dh, 6, dh); }
      else { const wp = x.createPattern(T('wood').map.image, 'repeat'); x.fillStyle = wp; x.fillRect(dx - dw / 2, ch - dh, dw, dh); x.fillStyle = o.door || '#7a4a28'; x.globalAlpha = 0.5; x.fillRect(dx - dw / 2, ch - dh, dw, dh); x.globalAlpha = 1; x.fillStyle = '#d8b04a'; x.beginPath(); x.arc(dx + dw * 0.32, ch - dh * 0.48, 5, 0, 7); x.fill(); }
      const wy = ch - 1.75 * S; win(cw * 0.2, wy, 1.2 * S, 1.0 * S); win(cw * 0.8, wy, 1.2 * S, 1.0 * S);
  } else { win(cw / 2, ch - 1.75 * S, 1.1 * S, 0.95 * S); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, normalMap: T('plaster').normalMap, roughness: 0.9 });
}

// merge every non-moving mesh that shares a material into one draw call (huge speed-up)
let BCACHE = {};
function mergeStatic(b) {
  const keep = new Set(); const mark = o => { if (o && o.traverse) o.traverse(x => keep.add(x)); };
  for (const d of b.dyn) for (const k of ['mesh', 'g', 'bars', 'scr', 'core', 'clock']) mark(d[k]);
  for (const p of b.portals) mark(p.g);
  b.g.traverse(o => { if (o.userData.keep) mark(o); });
  b.g.updateMatrixWorld(true);
  const buckets = new Map();
  b.g.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || keep.has(o) || Array.isArray(o.material) || o.userData.water || o.material.transparent || o.userData.noMerge) return;
    let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) vis = false; if (!vis) return;
    const k = o.material.uuid + (o.castShadow ? 'c' : 'n') + (o.receiveShadow ? 'r' : ''); if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(o); });
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    const m0 = list[0].material, useCol = !!m0.vertexColors;
    const geos = list.map(o => { let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
      for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].concat(useCol ? ['color'] : []).includes(name)) g.deleteAttribute(name);
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      if (useCol && !g.attributes.color) { const c = new Float32Array(g.attributes.position.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
      g.morphAttributes = {}; return g; });
    let merged; try { merged = mergeGeometries(geos); } catch (e) { merged = null; } if (!merged) continue;
    const mm = new THREE.Mesh(merged, m0); mm.castShadow = list[0].castShadow; mm.receiveShadow = list[0].receiveShadow; mm.renderOrder = list[0].renderOrder;
    for (const o of list) o.parent && o.parent.remove(o);
    b.g.add(mm);
  }
}

// ---------------------------------------------------------------- builder
class Builder {
  constructor(id, o) {
    this.id = id; this.g = new THREE.Group(); this.colliders = []; this.water = []; this.doors = []; this.portals = []; this.acts = [];
    this.npcs = []; this.pickups = []; this.enemies = []; this.dyn = []; this.spawn = o.spawn || [0, 0, 0]; this.bounds = o.bounds || 48;
    this.sky = o.sky || ['#8fd0ff', '#e8f6ff']; this.fog = o.fog || '#cfeaff'; this.ground = o.ground; this.interior = !!o.interior; this.music = o.music || 'home';
    this.light = o.light || 'day'; this.exits = []; this.vehicles = []; this.labels = [];
    this.forest = new Forest(); this.clear = []; this.style = o.style || 'home'; this.cityLights = []; this.anims = [];
  }
  add(m) { this.g.add(m); return m; }
  col(x, z, w, d, top = 99, o = {}) { const c = Object.assign({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, top }, o); this.colliders.push(c); return c; }
  circ(x, z, r, top = 99, o = {}) { const c = Object.assign({ cx: x, cz: z, r, top }, o); this.colliders.push(c); return c; }
  noGrass(x, z, w, d) { this.clear.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 }); }
  noGrassR(x, z, r) { this.clear.push({ cx: x, cz: z, r }); }
  // roads / paths
  plane(x, z, w, d, color, y = 0.01) {
    let m; const s = this.style;
    if (color === '#f2c94c') { m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: '#d8b03a', roughness: 0.6, emissive: '#3a2a00' })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.035, z); m.receiveShadow = true; return this.add(m); }
    if (s === 'home') m = groundPatch(x, z, w, d, 'cobble', 2.4, y + 0.01);
    else if (s === 'wild') { m = groundPatch(x, z, w, d, 'dirt', 3, y + 0.01); this.pathStones(x, z, w, d); }
    else if (s === 'robot') m = groundPatch(x, z, w, d, color === '#5b7fb8' ? 'metalpanel' : 'asphalt', color === '#5b7fb8' ? 4 : 6, y + 0.01);
    else m = groundPatch(x, z, w, d, 'flagstone', 3, y + 0.01);
    if (color === '#5b7fb8' && s === 'wild') { m.material = mat('flagstone', { color: '#b8c0d0' }); }
    this.noGrass(x, z, w + 0.4, d + 0.4); return this.add(m);
  }
  pathStones(x, z, w, d) { const long = d > w; const L = long ? d : w; for (let t = -L / 2; t < L / 2; t += rr(1.1, 1.5)) { const px = long ? x + rr(-w * 0.25, w * 0.25) : x + t, pz = long ? z + t : z + rr(-d * 0.25, d * 0.25); this.add(steppingStone(px, pz, rr(0.45, 0.7))); } }
  disc(x, z, r, color, y = 0.02) { const s = this.style; const m = groundDisc(x, z, r, s === 'robot' ? 'metalpanel' : s === 'wild' ? 'dirt' : 'flagstone', s === 'robot' ? 4 : 2.6, y + 0.012, s === 'robot' ? (color === '#58c8ff' ? '#9fe8ff' : '#a0a8b8') : color === '#7cc46b' ? '#6a8a4a' : undefined);
    if (color === '#58c8ff') { m.material = new THREE.MeshStandardMaterial({ color: '#1a3a5a', emissive: '#2a9fff', emissiveIntensity: 0.6, roughness: 0.3 }); }
    if (color === '#7cc46b') { m.material = mat('grass'); }
    this.noGrassR(x, z, r + 0.3); return this.add(m); }
  groundPlane(size, color) {
    const s = this.style; const B = 50;
    const hf = (x, z) => { const d = Math.max(Math.abs(x), Math.abs(z)); const rise = smooth(B + 4, B + 70, d); return rise * (6 + fbm(x * 0.02 + 3, z * 0.02, 4) * 46) + (d < B ? (fbm(x * 0.15, z * 0.15, 2) - 0.5) * 0.05 : 0) - 0.02; };
    const cf = (x, z, c) => { const n = fbm(x * 0.05, z * 0.05, 3), d = Math.max(Math.abs(x), Math.abs(z)); const hi = smooth(B + 25, B + 90, d);
      if (s === 'robot') c.setRGB(0.5 + n * 0.2, 0.52 + n * 0.2, 0.58 + n * 0.2); else c.setRGB(0.85 + n * 0.35 + hi * 0.15, 0.95 + n * 0.25 - hi * 0.15, 0.7 + n * 0.25 + hi * 0.05); };
    const t = terrain(460, 150, hf, cf, s === 'robot' ? 'asphalt' : 'grass', s === 'robot' ? 8 : 5); this.add(t); this.terrain = t; this.hf = hf;
  }
  waterRect(x, z, w, d) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), waterMat(this.style === 'robot' ? '#0e1a2a' : '#1f4a52')); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.05, z); m.userData.water = true; this.add(m);
    const bed = groundPatch(x, z, w + 0.6, d + 0.6, this.style === 'robot' ? 'metalpanel' : 'stone', 3, -0.005); this.add(bed);
    [[x, z - d / 2, w + 0.8, 0.4], [x, z + d / 2, w + 0.8, 0.4], [x - w / 2, z, 0.4, d], [x + w / 2, z, 0.4, d]].forEach(([a, c, ww, dd]) => this.add(mesh(boxGeo(ww, 0.25, dd, 1), mat(this.style === 'robot' ? 'metalpanel' : 'stone'), a, 0.12, c)));
    this.water.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 }); this.noGrass(x, z, w + 1, d + 1); }
  waterDisc(x, z, r) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), waterMat()); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.06, z); m.userData.water = true; this.add(m);
    const bank = groundDisc(x, z, r + 1.2, 'dirt', 2, 0.015, '#8a7a60'); this.add(bank);
    for (let i = 0; i < Math.round(r * 3.2); i++) { const a = i / Math.round(r * 3.2) * 6.28 + rr(-0.05, 0.05); this.add(natRock(x + Math.cos(a) * (r + rr(0.1, 0.6)), z + Math.sin(a) * (r + rr(0.1, 0.6)), rr(0.25, 0.55), -0.1)); }
    for (let i = 0; i < r * 1.5; i++) { const a = rand() * 6.28; this.forest.add(rand() > 0.5 ? 'fern' : 'flowers', x + Math.cos(a) * (r + rr(1.2, 2.2)), z + Math.sin(a) * (r + rr(1.2, 2.2)), rr(0.6, 1)); }
    // reeds
    const reeds = []; for (let i = 0; i < r * 10; i++) { const a = rand() * 6.28, rd = r - rr(0, 0.8); reeds.push([x + Math.cos(a) * rd, z + Math.sin(a) * rd]); }
    const rg = new THREE.CylinderGeometry(0.012, 0.02, 1.2, 4); rg.translate(0, 0.6, 0); const im = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ color: '#6a7a3a', roughness: 0.8 }), reeds.length); const o = new THREE.Object3D(); reeds.forEach(([a, c], i) => { o.position.set(a, 0, c); o.rotation.set(rr(-0.15, 0.15), 0, rr(-0.15, 0.15)); o.scale.set(1, rr(0.6, 1.4), 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); this.add(im);
    this.water.push({ cx: x, cz: z, r }); this.noGrassR(x, z, r + 1.3); }
  tree(x, z, kind = 'round', s = 1) {
    if (kind === 'metal') { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.add(mesh(new THREE.CylinderGeometry(0.12, 0.2, 3.2, 8), mat('metalpanel'), 0, 1.6, 0));
      const m = mesh(new THREE.OctahedronGeometry(1.0, 0), new THREE.MeshStandardMaterial({ color: '#1a4a6a', emissive: '#29b6ff', emissiveIntensity: 1.4, roughness: 0.2, metalness: 0.5, flatShading: true }), 0, 3.4, 0); g.add(m); this.add(g); this.circ(x, z, 0.4 * s); return g; }
    const k = kind === 'pine' ? 'pine' : kind === 'blossom' ? 'blossom' : 'broad'; this.forest.add(k, x, z, s * rr(0.9, 1.15)); this.circ(x, z, 0.45 * s); this.noGrassR(x, z, 0.6);
    for (let i = 0; i < 3; i++) { const a = rand() * 6.28; this.forest.add(rand() > 0.5 ? 'fern' : 'bush', x + Math.cos(a) * rr(1, 2.2), z + Math.sin(a) * rr(1, 2.2), rr(0.5, 0.9)); }
  }
  rock(x, z, s = 1, top) { const m = natRock(x, z, s * 1.1); this.add(m); this.circ(x, z, s * 0.9, top != null ? top : s * 1.3); return m; }
  flowers(x, z, w, d, n = 40) { const k = Math.max(3, Math.round(n / 5)); for (let i = 0; i < k; i++) this.forest.add('flowers', x + (rnd() - 0.5) * w, z + (rnd() - 0.5) * d, rr(0.6, 1.0)); }
  tallGrass(x, z, w, d, n = 120) { this.tall = this.tall || []; this.tall.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 }); }
  lamp(x, z, col = '#2f2a3a') { const g = new THREE.Group(); g.position.set(x, 0, z); const iron = SM({ color: '#1e1e22', roughness: 0.45, metalness: 0.8 });
    g.add(mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.5, 10), iron, 0, 0.25, 0)); g.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 8), iron, 0, 1.8, 0));
    const glassM = SM({ color: '#ffe0a8', emissive: '#ffb040', emissiveIntensity: 2.6, roughness: 0.3 }); g.add(mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.5, 6), glassM, 0, 3.55, 0, false)); g.add(mesh(new THREE.ConeGeometry(0.3, 0.3, 6), iron, 0, 3.95, 0));
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T('glow').map, color: '#ffb860', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.set(2.2, 2.2, 1); s.position.y = 3.55; g.add(s);
    this.add(g); this.circ(x, z, 0.2); this.noGrassR(x, z, 0.4); return glassM; }
  bench(x, z, rot = 0) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; const w = mat('wood', { color: '#c8946a' }), iron = SM({ color: '#222', metalness: 0.8, roughness: 0.4 });
    for (let i = 0; i < 3; i++) g.add(mesh(boxGeo(1.8, 0.05, 0.14, 1), w, 0, 0.45, -0.15 + i * 0.16)); for (let i = 0; i < 2; i++) g.add(mesh(boxGeo(1.8, 0.12, 0.04, 1), w, 0, 0.7 + i * 0.16, -0.26)); [-0.8, 0.8].forEach(a => { g.add(mesh(boxGeo(0.06, 0.45, 0.5, 1), iron, a, 0.22, 0)); g.add(mesh(boxGeo(0.06, 0.5, 0.06, 1), iron, a, 0.7, -0.26)); });
    this.add(g); this.col(x, z, rot ? 0.6 : 1.8, rot ? 1.8 : 0.6, 0.55); }
  fence(x0, z0, x1, z1, col = '#f6efe2') { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 1.6); const g = new THREE.Group(); const m = mat('wood', { color: '#a88866' });
    const post = boxGeo(0.14, 1.1, 0.14, 1); for (let i = 0; i <= n; i++) { const t = i / n; g.add(mesh(post, m, x0 + (x1 - x0) * t, 0.55, z0 + (z1 - z0) * t)); }
    const ang = -Math.atan2(z1 - z0, x1 - x0); [0.4, 0.85].forEach(y => { const rail = mesh(boxGeo(len, 0.1, 0.05, 1), m, (x0 + x1) / 2, y, (z0 + z1) / 2); rail.rotation.y = ang; g.add(rail); }); this.add(g);
    this.col((x0 + x1) / 2, (z0 + z1) / 2, Math.max(0.3, Math.abs(x1 - x0)), Math.max(0.3, Math.abs(z1 - z0)), 1.0); }
  crate(x, z, y = 0, s = 1.1, col) { const m = crateBox(x, z, y, s); if (col) m.material = mat('metalpanel', { color: col }); this.add(m); this.col(x, z, s, s, y + s); }
  label(text, x, y, z, rotY = 0, w = 4, bg = '#2b1d3a', fg = '#ffd98a') { const c = canvas(512, 96, (g) => { g.imageSmoothingEnabled = true; const wp = g.createPattern(T('wood').map.image, 'repeat'); g.fillStyle = this.style === 'robot' ? bg : wp; g.fillRect(0, 0, 512, 96); if (this.style !== 'robot') { g.fillStyle = bg; g.globalAlpha = 0.55; g.fillRect(0, 0, 512, 96); g.globalAlpha = 1; } g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 6; g.strokeRect(3, 3, 506, 90); g.fillStyle = fg; g.font = 'bold 50px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 4; g.fillText(text, 256, 50); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const glow = this.style === 'robot';
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, w * 96 / 512, 0.08), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, emissive: glow ? '#ffffff' : '#000000', emissiveMap: glow ? t : null, emissiveIntensity: glow ? 1.4 : 0 })); m.position.set(x, y, z + 0.05); m.rotation.y = rotY; m.castShadow = true; this.labels.push({ c, text }); return this.add(m); }
  // house with gable roof; door on the south (+z) face, door leads to an interior
  house(x, z, o) {
    const w = o.w || 9, d = o.d || 8, h = o.h || 3.6, g = new THREE.Group(); g.position.set(x, 0, z);
    const fm = facade(w, h, o, true), sm = facade(d, h, o, false), bm = facade(w, h, Object.assign({}, o, { flowers: false }), false);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [sm, sm, mat('plaster'), mat('plaster'), fm, bm]); body.position.y = h / 2; body.castShadow = body.receiveShadow = true; g.add(body);
    const roofM = mat('rooftile', { color: o.roof || '#c45c6a' });
    if (o.flat) { g.add(mesh(boxGeo(w + 0.5, 0.45, d + 0.5, 2), mat('flagstone', { color: '#9a9080' }), 0, h + 0.22, 0)); g.add(mesh(boxGeo(w + 0.7, 0.25, d + 0.7, 2), mat('plaster', { color: o.roof || '#8a5a32' }), 0, h - 0.05, 0));
      if (o.rail) { const iron = SM({ color: '#2a2a2e', metalness: 0.7, roughness: 0.4 }); g.add(mesh(boxGeo(w + 0.4, 0.06, 0.06, 1), iron, 0, h + 1.1, -d / 2)); g.add(mesh(boxGeo(0.06, 0.06, d + 0.4, 1), iron, -w / 2 - 0.1, h + 1.1, 0)); g.add(mesh(boxGeo(0.06, 0.06, d + 0.4, 1), iron, w / 2 + 0.1, h + 1.1, 0)); for (let i = 0; i <= 10; i++) { g.add(mesh(boxGeo(0.05, 0.7, 0.05, 1), iron, -w / 2 + i * w / 10, h + 0.75, -d / 2)); } }
      // rooftop dressing: plants & a parasol
      if (o.rail) { g.add(parasol(-w * 0.25, -d * 0.1, '#e8e0d0', 2.2).translateY(h + 0.45)); g.add(barrel(w * 0.32, d * 0.3, h + 0.45)); } }
    else { const shape = new THREE.Shape(); shape.moveTo(-w / 2 - 0.7, -0.1); shape.lineTo(0, o.roofH || 2.6); shape.lineTo(w / 2 + 0.7, -0.1); shape.lineTo(w / 2 + 0.7, -0.35); shape.lineTo(0, (o.roofH || 2.6) - 0.25); shape.lineTo(-w / 2 - 0.7, -0.35); shape.lineTo(-w / 2 - 0.7, -0.1);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: d + 1.0, bevelEnabled: false }); uvScale(geo, 0.3); const roof = new THREE.Mesh(geo, roofM); roof.position.set(0, h, -d / 2 - 0.5); roof.castShadow = roof.receiveShadow = true; g.add(roof);
      const gab = new THREE.Shape(); gab.moveTo(-w / 2, 0); gab.lineTo(0, (o.roofH || 2.6) - 0.3); gab.lineTo(w / 2, 0); const gg = new THREE.ShapeGeometry(gab); [d / 2 + 0.01, -d / 2 - 0.01].forEach((zz, i) => { const gm = new THREE.Mesh(gg, o.timber ? mat('wood', { color: o.timber }) : mat('plaster', { color: o.wall })); gm.position.set(0, h, zz); if (i) gm.rotation.y = Math.PI; gm.castShadow = true; g.add(gm); });
      if (o.chimney) g.add(mesh(boxGeo(0.8, 2.2, 0.8, 1), mat('cobble', { color: '#b07060' }), w * 0.28, h + 1.6, -d * 0.15)); }
    if (o.awning) { const cloth = new THREE.MeshStandardMaterial({ color: o.awning, roughness: 0.9, side: THREE.DoubleSide }); const aw = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.6, 8, 1), cloth); aw.rotation.x = -Math.PI / 2 + 0.35; aw.position.set(0, h - 0.6, d / 2 + 0.75); aw.castShadow = true; g.add(aw); }
    // porch: step + potted plants + wall lantern
    g.add(mesh(boxGeo(2.2, 0.18, 0.9, 1), mat('flagstone'), 0, 0.09, d / 2 + 0.45)); this.col(x, z + d / 2 + 0.45, 2.2, 0.9, 0.18, { ground: true });
    [-1.6, 1.6].forEach(px => { const pot = mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.45, 10), SM({ color: '#a8583a', roughness: 0.8 }), px, 0.22, d / 2 + 0.45); g.add(pot); this.forest.add('bush', x + px, z + d / 2 + 0.45, 0.45, 0.35); });
    g.add(lantern(0.95, 2.45, d / 2 + 0.2, '#ffa040'));
    if (o.sign) { const sc = canvas(64, 64, (c) => { R(c, 0, 0, 64, 64, '#f6ecd8'); c.scale(2, 2); o.sign(c); }); const sgn = box(1.2, 1.2, 0.1, texMat(sc), 0, h + 0.9, d / 2 + 0.1); if (o.flat) sgn.position.y = h + 1.2; g.add(sgn); }
    this.add(g);
    this.col(x, z, w, d, o.flat ? h + 0.45 : 99); this.noGrass(x, z, w + 1.2, d + 2.2);
    if (o.label) this.label(o.label, x, h - 0.35, z + d / 2 + 0.06, 0, Math.min(4.2, w * 0.5));
    if (o.to) this.doors.push({ x, z: z + d / 2, to: o.to, w: 1.4 });
    return g;
  }
  building(x, z, w, d, h, color, o = {}) { // tall city block with window texture
    const S = 8; const cw = 128, chh = Math.round(128 * h / w);
    const mk = (lit) => canvas(cw, chh, (c) => { c.imageSmoothingEnabled = true; const p = c.createPattern(T('metalpanel').map.image, 'repeat'); c.fillStyle = p; c.fillRect(0, 0, cw, chh); c.fillStyle = color; c.globalAlpha = 0.7; c.fillRect(0, 0, cw, chh); c.globalAlpha = 1;
      for (let j = 6; j < chh - 6; j += 12) for (let i = 6; i < cw - 6; i += 14) { const on = lit ? rnd() < 0.75 : rnd() < 0.12; c.fillStyle = on ? (rnd() < 0.7 ? '#ffd99a' : '#9ff0ff') : '#0d1220'; c.fillRect(i, j, 9, 7); } });
    const key = color + '|' + Math.floor(rnd() * 3); BCACHE[key] = BCACHE[key] || (() => { const tD = new THREE.CanvasTexture(mk(false)), tL = new THREE.CanvasTexture(mk(true)); [tD, tL].forEach(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; });
      const m = new THREE.MeshStandardMaterial({ map: tD, emissiveMap: tD, emissive: '#ffffff', emissiveIntensity: 0.6, roughness: 0.35, metalness: 0.6 }); this.dyn.push({ kind: 'citymat', m, dark: tD, lit: tL }); return m; })();
    const mDark = BCACHE[key];
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mDark); m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; this.add(m);
    this.add(mesh(boxGeo(w + 0.4, 0.4, d + 0.4, 2), mat('metalpanel', { color: '#3a4050' }), x, h + 0.2, z));
    if (!o.noCol) { this.col(x, z, w, d, 99); this.noGrass(x, z, w + 1, d + 1); } return m; }
  portal(x, z, to, world, rot = 0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot;
    const col = world === 'wild' ? '#7cff6b' : world === 'robot' ? '#58c8ff' : '#ff8fa3';
    const stoneM = mat('stone', { color: '#cfc6b8' });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.2, 12, 40), new THREE.MeshStandardMaterial({ color: '#202020', emissive: col, emissiveIntensity: 2.4, roughness: 0.3, metalness: 0.4 })); ring.position.y = 1.7; g.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.2, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.45, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); disc.position.y = 1.7; g.add(disc);
    const frame = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.22, 8, 40, Math.PI * 1.2), stoneM); frame.rotation.z = -Math.PI * 0.1; frame.position.y = 1.7; frame.castShadow = true; g.add(frame);
    g.add(mesh(new THREE.CylinderGeometry(1.7, 1.9, 0.3, 24), stoneM, 0, 0.15, 0));
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T('glow').map, color: col, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.set(5, 5, 1); s.position.y = 1.7; g.add(s);
    this.add(g); this.noGrassR(x, z, 2.2);
    const p = { x, z, to, world, g, ring, disc }; this.portals.push(p); return p;
  }
  act(x, z, act, r = 2.2, y = 1.2) { this.acts.push({ x, z, y, act, r }); }
  npc(o) { this.npcs.push(o); }
  pickup(x, y, z, item, flag, o = {}) { this.pickups.push(Object.assign({ x, y, z, item, flag }, o)); }
  altar(x, z, id) { const g = new THREE.Group(); g.position.set(x, 0, z); const st = mat('stone', { color: '#e0d8c8' }); g.add(mesh(new THREE.CylinderGeometry(1.0, 1.15, 0.3, 8), st, 0, 0.15, 0)); g.add(mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.9, 8), st, 0, 0.75, 0)); g.add(mesh(new THREE.CylinderGeometry(0.8, 0.7, 0.18, 8), st, 0, 1.25, 0)); this.add(g); this.circ(x, z, 0.85, 1.35); this.noGrassR(x, z, 1.3); return g; }
  // ---- finishing: vegetation instancing + grass
  finish(o = {}) {
    if (this.interior) return this;
    const B = o.grassBounds || 62;
    const inRect = (c, x, z, m = 0) => c.r != null ? Math.hypot(x - c.cx, z - c.cz) < c.r + m : x > c.minX - m && x < c.maxX + m && z > c.minZ - m && z < c.maxZ + m;
    const mask = (x, z) => { for (const c of this.clear) if (inRect(c, x, z)) return 0; for (const w of this.water) if (inRect(w, x, z, 0.8)) return 0; for (const c of this.colliders) if (!c.onlyFlying && !c.ground && c.top > 0.6 && inRect(c, x, z, 0.1)) return 0; const d = Math.max(Math.abs(x), Math.abs(z)); return d > 50 ? 0.6 : 1; };
    if (o.grass !== false) grassField(this.g, -B, -B, B, B, o.grassDensity || 2.2, mask, o.grassCol || {});
    if (this.tall) for (const t of this.tall) grassField(this.g, t.minX, t.minZ, t.maxX, t.maxZ, 5, (x, z) => mask(x, z), { h: 2.0, base: '#3a5a1c', tip: '#b8c060' });
    this.forest.build(this.g, true);
    this.cullList = []; this.g.traverse(o => { if (o.userData.cull) this.cullList.push(o); });
    mergeStatic(this);
    return this;
  }
}
// ---------------------------------------------------------------- HOMETOWN
function hometown() {
  const b = new Builder('home', { spawn: [0, 0, 7], sky: ['#7cc4ff', '#fff1dc'], fog: '#dff1ff', music: 'home', style: 'home' });
  b.amb = { leaves: 140, petals: true, dust: 380, shafts: [[-20, -8, 3], [16, 10, 4], [-8, 26, 3], [30, -6, 3], [4, -30, 4]], shaftOpacity: 0.12 };
  b.groundPlane(240, '#7cc46b');
  // roads & plaza
  b.plane(0, -16, 96, 5, '#e2c48d'); b.plane(0, 0, 5, 96, '#e2c48d'); b.plane(0, 22, 84, 4, '#e2c48d');
  b.disc(0, 0, 10.5, '#d8cbb5', 0.03); b.disc(0, 0, 7, '#e6dccb', 0.035); b.disc(0, 0, 3, '#c9b9a0', 0.04);
  b.altar(0, 0, 'core'); b.act(0, 0, 'core', 2.6);
  b.portal(-8, -1, 'wild', 'wild', 0.5); b.portal(8, -1, 'robot', 'robot', -0.5);
  [[-11, -12], [11, -12], [-11, 11], [11, 11], [-20, -13], [20, -13], [-34, -13], [34, -13]].forEach(([x, z]) => b.lamp(x, z));
  b.bench(-6, 9); b.bench(6, 9);
  // bunting over the plaza
  const bunt = new THREE.Group(); const flagG = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.2, 0, 0), new THREE.Vector3(0.2, 0, 0), new THREE.Vector3(0, -0.45, 0)]); flagG.computeVertexNormals();
  for (let k = 0; k < 2; k++) { const z = k ? 11 : -12; const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(new THREE.Vector3(-11 + 22 * t, 6.2 - Math.sin(t * Math.PI) * 0.9, z)); }
    bunt.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#3a2a1a' })));
    for (let i = 0; i < 22; i++) { const t = (i + 0.5) / 22, x = -11 + 22 * t, y = 6.2 - Math.sin(t * Math.PI) * 0.9;
      const f = new THREE.Mesh(flagG, new THREE.MeshStandardMaterial({ color: ['#e8505a', '#f2c040', '#4aa060', '#3a80c8', '#f0f0e8'][i % 5], roughness: 0.9, side: THREE.DoubleSide })); f.position.set(x, y, z); f.castShadow = true; bunt.add(f); } }
  b.add(bunt); b.dyn.push({ kind: 'bunting', g: bunt });
  // houses (north row)
  b.house(-33, -25, { w: 9, d: 8, wall: '#fff3dc', roof: '#5b6ea8', timber: '#c8925a', flowers: true, chimney: true, label: 'YAFFI & CELA', to: 'yaffi_home' });
  b.house(-15, -25, { w: 11, d: 8, wall: '#f6e2c0', roof: '#c45c6a', flowers: true, chimney: true, label: 'FAMILY', to: 'family_home' });
  b.house(15, -25, { w: 10, d: 8, h: 4.4, wall: '#fff3dc', roof: '#8a5a32', flat: true, rail: true, awning: '#c8925a', glassDoor: true, label: 'SENJA CAFE', to: 'cafe', sign: (c) => { R(c, 9, 10, 12, 11, '#7a4f2c'); R(c, 21, 12, 4, 6, '#7a4f2c'); R(c, 7, 22, 18, 2, '#7a4f2c'); } });
  b.house(33, -25, { w: 9, d: 8, wall: '#eaf3e1', roof: '#3e955b', timber: '#a8703f', flowers: true, label: 'LIA & FATHUR', to: 'lia_home' });
  b.house(36, 6, { w: 9, d: 8, wall: '#fdeef2', roof: '#b38bd6', flowers: true, label: "JISHA'S HOUSE", to: 'jisha_home' });
  b.plane(36, 16, 2.5, 8, '#e2c48d');
  // stairs of crates to the cafe rooftop (secret star!)
  b.crate(21.6, -19.5, 0); b.crate(21.6, -20.7, 0); b.crate(21.6, -20.7, 1.1); b.crate(21.6, -21.9, 0); b.crate(21.6, -21.9, 1.1); b.crate(21.6, -21.9, 2.2); b.crate(21.6, -23.1, 0, 1.1); b.crate(21.6, -23.1, 1.1); b.crate(21.6, -23.1, 2.2); b.crate(21.6, -23.1, 3.3);
  b.pickup(15, 5.4, -26, 'star', 'star_home');
  // noticeboard
  const nb = new THREE.Group(); nb.position.set(-6, 0, -12.2); nb.add(box(0.15, 1.6, 0.15, toon('#6b4429'), -1, 0.8, 0)); nb.add(box(0.15, 1.6, 0.15, toon('#6b4429'), 1, 0.8, 0));
  nb.add(box(2.4, 1.4, 0.15, texMat(canvas(48, 28, (c) => { R(c, 0, 0, 48, 28, '#b98552'); R(c, 4, 4, 10, 9, '#fff3dc'); R(c, 18, 5, 9, 12, '#ffe28a'); R(c, 31, 4, 12, 8, '#ffd0dc'); R(c, 6, 17, 9, 7, '#cfe9ff'); R(c, 0, 0, 48, 2, '#8a3b3b'); })), 0, 1.9, 0)); b.add(nb); b.col(-6, -12.2, 2.6, 0.4, 2.6); b.act(-6, -11.4, 'notice_home', 2.2);
  // warung sunda
  const st = new THREE.Group(); st.position.set(-30, 0, 3); const wood = toon('#a8703f');
  st.add(box(5, 1.1, 1.6, wood, 0, 0.55, 0)); st.add(box(5.2, 0.1, 1.8, toon('#c8925a'), 0, 1.15, 0)); [-2.4, 2.4].forEach(xx => st.add(box(0.15, 2.8, 0.15, toon('#6b4429'), xx, 1.4, -0.6)));
  for (let i = 0; i < 10; i++) st.add(box(0.52, 0.1, 2.2, toon(i % 2 ? '#fff3dc' : '#3e955b'), -2.35 + i * 0.52, 2.85, -0.1));
  for (let i = 0; i < 4; i++) { st.add(box(0.6, 0.06, 0.6, toon('#4f9a4a'), -1.8 + i * 1.2, 1.25, 0)); st.add(box(0.3, 0.2, 0.3, toon(i % 2 ? '#ffffff' : '#d88a3a'), -1.8 + i * 1.2, 1.35, 0)); }
  st.traverse(m => { if (m.isMesh && m.material && m.material.color && ['#a8703f', '#c8925a', '#6b4429'].includes('#' + m.material.color.getHexString())) m.material = mat('wood', { color: '#' + m.material.color.getHexString() }); });
  b.add(st); b.add(lantern(-2.4, 2.4, 3.6)); b.add(lantern(2.4, 2.4, 3.6)); b.add(barrel(-33.6, 2.2)); b.add(barrel(-34.2, 3.2)); b.add(sack(-26.6, 2.0)); b.add(sack(-26.2, 2.7)); b.col(-33.9, 2.7, 1.4, 1.6, 1.0); b.col(-30, 3, 5, 1.6, 1.2); b.label('WARUNG SUNDA', -30, 3.3, 3.0, 0, 3.4, '#3e955b', '#fff3dc'); b.act(-30, 4.6, 'stall', 2.5);
  // gazebo park + flowers
  const gz = new THREE.Group(); gz.position.set(-25, 0, 33); [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(([a, c]) => gz.add(box(0.25, 3, 0.25, toon('#f6efe2'), a, 1.5, c)));
  gz.add(box(5, 0.2, 5, toon('#c9b9a0'), 0, 0.1, 0)); const gr = new THREE.Mesh(new THREE.ConeGeometry(4, 1.8, 4), toon('#c45c6a', { flatShading: true })); gr.rotation.y = Math.PI / 4; gr.position.y = 3.9; gr.castShadow = true; gz.add(gr);
  b.add(gz); [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(([a, c]) => b.circ(-25 + a, 33 + c, 0.2)); b.act(-25, 33, 'gazebo', 3);
  b.flowers(-25, 33, 18, 14, 160); b.bench(-25, 33);
  b.pickup(-17.5, 0.6, 38, 'remote', 'got_remote', { need: 'sq_remote_start' });
  // pond with stepping stones to a tiny island (kart engine)
  b.waterDisc(22, 35, 7); b.disc(22, 35, 1.6, '#7cc46b', 0.06); const isl = b.add(mesh(boxGeo(3, 0.3, 3, 2), mat('grass'), 22, 0.15, 35)); b.add(natRock(23, 36, 0.5, 0.2)); b.col(22, 35, 3, 3, 0.3, { ground: true });
  [[16, 35], [18, 35.6], [19.6, 35]].forEach(([x, z]) => { const st = steppingStone(x, z, 0.6); st.position.y = 0.15; st.scale.y = 1.5; b.add(st); b.col(x, z, 1.0, 1.0, 0.3, { ground: true }); });
  b.flowers(22, 26, 14, 3, 60); b.pickup(13.5, 0.6, 29.5, 'flower', 'got_flower');
  // kart parts (Bang Fathur's side quest)
  b.pickup(22, 0.9, 35, 'kart_engine', 'kp_engine', { need: 'kart_start' });
  b.pickup(-44, 0.6, -40, 'kart_wheel', 'kp_wheel', { need: 'kart_start' });
  b.pickup(44, 0.6, 40, 'kart_steer', 'kp_steer', { need: 'kart_start' });
  const garage = new THREE.Group(); garage.position.set(42, 0, -14); garage.add(box(4, 0.1, 4, toon('#9aa3b5'), 0, 0.05, 0)); b.add(garage);
  b.vehicles.push({ kind: 'kart', x: 42, z: -14, rot: 0, need: 'kart_got' });
  // trees around
  for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2, r = 50 + (i % 3) * 3; b.tree(Math.cos(a) * r, Math.sin(a) * r, i % 3 === 0 ? 'pine' : 'round', 1.1 + (i % 4) * 0.15); }
  [[-44, -32], [-26, -38], [-8, -36], [8, -38], [26, -36], [44, -30], [-44, 16], [-40, 40], [-12, 42], [10, 44], [44, 22], [28, 12], [-14, 12], [-44, -2], [46, 40]].forEach(([x, z], i) => b.tree(x, z, i % 4 === 0 ? 'blossom' : i % 3 ? 'round' : 'pine'));
  b.flowers(-33, -19.5, 7, 1, 30); b.flowers(33, -19.5, 7, 1, 30); b.flowers(36, 11, 7, 1, 30);
  b.fence(-46, -46, 46, -46); b.fence(-46, 46, 46, 46); b.fence(-46, -46, -46, 46); b.fence(46, -46, 46, 46);
  // hills on the horizon
  dressHome(b);
  // NPCs
  b.npc({ id: 'pakrt', ch: 'pakrt', x: 3.5, z: -2.5, rot: -0.6 });
  b.npc({ id: 'imas', ch: 'imas', x: -27, z: 4.6, rot: -1.2 });
  b.npc({ id: 'cela', ch: 'cela', x: -32, z: -15, roam: [-40, -19, -26, -12], speed: 1.2 });
  b.anim = (t) => { animateWater(t); };
  return b.finish({ grassDensity: 2.0 });
}

// ---------------------------------------------------------------- WILD DIMENSION
function wild() {
  const b = new Builder('wild', { spawn: [0, 0, 35], sky: ['#79c8ff', '#f4ffe8'], fog: '#e3f7ff', music: 'wild', style: 'wild' });
  b.amb = { leaves: 200, dust: 500, dustCol: '#fff6d8', shafts: [[-8, 20, 3], [8, 30, 4], [-4, 4, 3], [14, 18, 3], [-20, -4, 4], [0, -12, 3], [24, -18, 3]], shaftOpacity: 0.2, shaftCol: '#fff4d6' };
  b.groundPlane(240, '#83cf6e');
  b.plane(0, 7, 5, 74, '#e6c88f'); b.plane(0, -2, 70, 4.5, '#e6c88f'); b.disc(0, -2, 9, '#e6c88f', 0.03);
  b.portal(0, 45, 'home', 'home');
  // town hub
  b.house(-14, -14, { w: 9, d: 7, h: 3.8, wall: '#f6f1ea', roof: '#ff8fa3', flat: true, glassDoor: true, label: 'HEAL CENTER', to: 'heal', sign: (c) => { R(c, 8, 9, 7, 6, '#ff5d73'); R(c, 17, 9, 7, 6, '#ff5d73'); R(c, 7, 13, 18, 5, '#ff5d73'); R(c, 10, 18, 12, 3, '#ff5d73'); R(c, 13, 21, 6, 3, '#ff5d73'); } });
  b.house(14, -14, { w: 8, d: 7, h: 3.8, wall: '#f6f1ea', roof: '#5aa0d6', flat: true, glassDoor: true, label: 'SHOP', to: 'shop', sign: (c) => { R(c, 9, 12, 14, 12, '#f0b43a'); R(c, 12, 7, 2, 6, '#f0b43a'); R(c, 18, 7, 2, 6, '#f0b43a'); R(c, 12, 7, 8, 2, '#f0b43a'); } });
  b.house(-32, -12, { w: 8, d: 7, wall: '#f6e2c0', roof: '#4a4f6e', timber: '#8a5a32', chimney: true, label: 'GRANDPA TICK', to: 'elder_home' });
  [[-6, -8], [6, -8], [-6, 4], [6, 4]].forEach(([x, z]) => b.lamp(x, z));
  const sg = new THREE.Group(); sg.position.set(4, 0, -26); sg.add(box(0.15, 1.4, 0.15, toon('#6b4429'), 0, 0.7, 0)); sg.add(box(1.6, 0.9, 0.12, toon('#d9a868'), 0, 1.5, 0)); b.add(sg); b.col(4, -26, 1.6, 0.3, 2); b.act(4, -25, 'gatesign', 2);
  const nb = new THREE.Group(); nb.position.set(10, 0, -3.5); nb.add(box(2.2, 1.3, 0.15, toon('#b98552'), 0, 1.6, 0)); nb.add(box(0.15, 1.6, 0.15, toon('#6b4429'), -0.9, 0.8, 0)); nb.add(box(0.15, 1.6, 0.15, toon('#6b4429'), 0.9, 0.8, 0)); b.add(nb); b.col(10, -3.5, 2.4, 0.4, 2.3); b.act(10, -2.7, 'notice_wild', 2);
  // cliff wall + ancient clock gate
  const cliffM = mat('cliff');
  [[-29.5, 51], [29.5, 51]].forEach(([x, w]) => { const cg = boxGeo(w, 7, 3, 6); const p = cg.attributes.position; b.add(mesh(cg, cliffM, x, 3.5, -30)); b.col(x, -30, w, 3, 99);
    for (let i = 0; i < w / 2.2; i++) { b.add(natRock(x - w / 2 + i * 2.2 + rr(-0.5, 0.5), -28.3 + rr(-0.3, 0.4), rr(0.6, 1.3), 0)); b.add(natRock(x - w / 2 + i * 2.2, -30 + rr(-1, 1), rr(1.2, 2.0), 6.2)); }
    b.noGrass(x, -30, w, 4.5); });
  const gate = new THREE.Group(); gate.position.set(0, 0, -30); const st = mat('stone', { color: '#b8b0c8' });
  gate.add(box(2, 8, 3, st, -4, 4, 0)); gate.add(box(2, 8, 3, st, 4, 4, 0)); gate.add(box(10, 2, 3, st, 0, 8, 0));
  const clock = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.3, 24), texMat(canvas(32, 32, (c) => { R(c, 0, 0, 32, 32, '#f5e7c6'); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; R(c, 15 + Math.round(Math.cos(a) * 12), 15 + Math.round(Math.sin(a) * 12), 2, 2, '#6c4a2a'); } R(c, 15, 6, 2, 10, '#3b2a1a'); R(c, 15, 15, 8, 2, '#3b2a1a'); })));
  clock.rotation.x = Math.PI / 2; clock.position.set(0, 8, 1.6); gate.add(clock);
  const bars = new THREE.Group(); for (let i = 0; i < 6; i++) bars.add(box(0.25, 7, 0.25, toon('#5d5873'), -2.5 + i, 3.5, 0)); bars.add(box(6, 0.3, 0.3, toon('#5d5873'), 0, 3.5, 0)); gate.add(bars);
  b.add(gate); const gateCol = b.col(0, -30, 6, 1, 99); b.col(0, -30, 6, 1, 99, { invisibleWall: true, onlyFlying: true });
  b.dyn.push({ kind: 'gate', bars, col: gateCol, clock }); b.act(0, -28.4, 'clockgate', 3);
  // hidden plateau beyond the gate
  b.plane(0, -45, 108, 28, '#5b7fb8', 0.02); b.altar(0, -42, 'frag_wild_ped'); b.act(0, -42, 'frag_wild', 2.6);
  [[-14, -40], [14, -40], [-24, -48], [24, -48], [-6, -52], [8, -50]].forEach(([x, z]) => b.tree(x, z, 'pine', 1.2));
  b.col(0, -30, 110, 1, 99, { onlyFlying: true, unlessFlag: 'gate_open' }); // no flying over the cliff before the gate opens
  // lake + dock
  b.waterDisc(34, 10, 13); const dock = b.add(mesh(boxGeo(9, 0.3, 2.2, 2), mat('wood', { color: '#a88866' }), 25.5, 0.15, 10)); b.col(25.5, 10, 9, 2.2, 0.3, { ground: true });
  [[21.5, 11.2], [29.5, 11.2], [21.5, 8.8], [29.5, 8.8]].forEach(([x, z]) => b.add(box(0.25, 1.2, 0.25, toon('#7a5230'), x, 0.6, z)));
  b.waterDisc(-36, 18, 6);
  // meadow with tall grass (Kronodra + glitch monsters)
  b.tallGrass(-26, 34, 26, 18, 320); b.tallGrass(18, 40, 20, 12, 160); b.flowers(22, 32, 16, 10, 120);
  // rock pillar (only reachable by flying on Kronodra) with a secret star
  const pil = new THREE.Mesh(uvScale(new THREE.CylinderGeometry(2, 2.6, 10, 9, 4), 3, 3), mat('cliff')); pil.position.set(-40, 5, 4); pil.castShadow = pil.receiveShadow = true; b.add(pil); b.circ(-40, 4, 2.2, 10);
  b.pickup(-40, 10.8, 4, 'star', 'star_wild');
  b.pickup(-44, 0.6, 44, 'hat', 'got_hat', { need: 'sq_hat_start' });
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r = 52 + (i % 3) * 3; b.tree(Math.cos(a) * r, Math.sin(a) * r, i % 2 ? 'pine' : 'round', 1.2); }
  [[-20, 6], [18, 4], [-44, -20], [42, -20], [-8, 22], [8, 26], [30, 30], [-48, 30]].forEach(([x, z], i) => b.tree(x, z, i % 2 ? 'round' : 'pine'));
  [[-12, 26], [12, 18], [40, 34], [-30, 12]].forEach(([x, z]) => b.rock(x, z, 1));
  dressWild(b);
  // NPCs
  b.npc({ id: 'ghost', ch: 'ghost', x: 22, z: 34, roam: [14, 28, 30, 42], speed: 1.6 });
  b.npc({ id: 'dragon', ch: 'dragon', x: -24, z: 30, roam: [-32, 24, -16, 38], speed: 0.8 });
  b.npc({ id: 'fisher', ch: 'fisher', x: 28.6, z: 10, rot: Math.PI / 2 });
  b.enemies.push({ type: 'glitch', need: 'blaster_got', done: 'glitch_cleared', count: 6, area: [-36, 22, -14, 44] });
  b.anim = (t) => { animateWater(t); };
  return b.finish({ grassDensity: 2.4, grassCol: { base: '#2a4414', tip: '#a8b850' } });
}

// ---------------------------------------------------------------- MEKATRON
function mekatron() {
  const b = new Builder('robot', { spawn: [0, 0, 35], sky: ['#3d4f86', '#b9c7f0'], fog: '#8c9ccc', music: 'robot', light: 'city', style: 'robot' });
  b.amb = { rain: true, dust: 0 };
  const metal = mat('metalpanel');
  const gp = groundPatch(0, 0, 300, 300, 'metalpanel', 4, 0.0); gp.material = mat('metalpanel', { color: '#8890a0' }); b.add(gp);
  b.plane(0, 4, 6, 84, '#4a4f5e'); b.plane(0, -8, 84, 6, '#4a4f5e'); b.plane(0, 14, 84, 5, '#4a4f5e');
  for (let i = -40; i < 44; i += 4) { b.plane(0, i, 0.25, 2, '#f2c94c', 0.02); b.plane(i, -8, 2, 0.25, '#f2c94c', 0.02); }
  b.disc(0, -8, 7, '#5b6478', 0.03); b.disc(0, -8, 2.5, '#58c8ff', 0.035);
  b.portal(0, 45, 'home', 'home');
  // HQ + fragment chamber + barrier
  const hq = b.building(0, -40, 22, 10, 12, '#3f5aa8'); b.add(mesh(boxGeo(6, 14, 6, 3), mat('metalpanel', { color: '#c94a4a' }), -9, 7, -40)); b.add(mesh(boxGeo(6, 14, 6, 3), mat('metalpanel', { color: '#c94a4a' }), 9, 7, -40));
  b.label('MEKATRON HQ', 0, 9, -34.9, 0, 8, '#1f2a3a', '#9ff0ff');
  b.add(box(1, 3, 9, toon('#4a5367'), -4, 1.5, -30.5)); b.col(-4, -30.5, 1, 9); b.add(box(1, 3, 9, toon('#4a5367'), 4, 1.5, -30.5)); b.col(4, -30.5, 1, 9);
  b.altar(0, -31, 'frag_robot_ped'); b.act(0, -31, 'frag_robot', 2.4);
  const barrier = new THREE.Group(); barrier.position.set(0, 0, -26.5); for (let i = 0; i < 4; i++) barrier.add(box(7, 0.18, 0.18, new THREE.MeshBasicMaterial({ color: i % 2 ? '#58c8ff' : '#bff0ff' }), 0, 0.5 + i * 0.6, 0));
  b.add(barrier); const barCol = b.col(0, -26.5, 7, 0.6, 99); b.dyn.push({ kind: 'barrier', g: barrier, col: barCol }); b.act(0, -25.4, 'barrier', 2.6);
  // terminal + pylons
  const term = new THREE.Group(); term.position.set(8, 0, -22); term.add(box(1.2, 2, 0.8, toon('#6f7a92'), 0, 1, 0)); const scr = box(0.9, 0.6, 0.05, new THREE.MeshBasicMaterial({ color: '#1b1f2c' }), 0, 1.5, 0.42); term.add(scr); b.add(term); b.col(8, -22, 1.2, 0.8, 2);
  b.dyn.push({ kind: 'terminal', scr }); b.act(8, -21, 'terminal', 2.2);
  [[-8, -20], [13, -15], [-8, 2], [8, 2]].forEach(([x, z]) => { const p = new THREE.Group(); p.position.set(x, 0, z); p.add(box(0.5, 4, 0.5, toon('#8d96a8'), 0, 2, 0)); const core = box(0.3, 2, 0.6, new THREE.MeshBasicMaterial({ color: '#2a3550' }), 0, 2.3, 0); p.add(core); b.add(p); b.circ(x, z, 0.4); b.dyn.push({ kind: 'pylon', core }); });
  // city blocks + skyline
  [[-36, -38, 10, 8, 14, '#5a6f9e'], [36, -38, 10, 8, 18, '#6d82b3'], [-44, 26, 8, 8, 10, '#5a6f9e'], [-24, 30, 8, 6, 8, '#7b6fb0']].forEach(a => b.building(...a));
  for (let i = 0; i < 26; i++) { const x = -60 + i * 5, h = 16 + (i * 7) % 22; const m = b.building(x, -70, 4.5, 6, h, i % 2 ? '#4a5a86' : '#5a6f9e', { noCol: true }); }
  // hangar + jet on landing pad
  const hg = new THREE.Group(); hg.position.set(-36, 0, -22); hg.add(box(10, 5, 8, toon('#9aa3b5'), 0, 2.5, 0)); hg.add(box(6, 4, 0.2, toon('#2a3048'), 0, 2, 4.05)); b.add(hg); b.col(-36, -22, 10, 8); b.act(-36, -17.5, 'hangar', 3);
  b.plane(34, -22, 12, 10, '#5b6478', 0.02); const jet = new THREE.Group(); jet.position.set(34, 0, -22); jet.add(box(1.2, 1, 7, toon('#e8eef5'), 0, 1, 0)); jet.add(box(8, 0.15, 2.2, toon('#3f5aa8'), 0, 1, 0.5)); jet.add(box(0.15, 1.6, 1.4, toon('#c94a4a'), 0, 1.9, -3)); jet.add(box(0.8, 0.5, 1.4, toon('#58c8ff'), 0, 1.6, 2)); b.add(jet); b.col(34, -22, 4, 7, 2.2); b.act(34, -17.8, 'jet', 3);
  // Baba's garage & Farhan's lab
  b.house(-30, -6, { w: 10, d: 8, h: 4.2, wall: '#a3acbd', roof: '#c94a4a', flat: true, glassDoor: true, glass: '#58c8ff', base: '#4a5367', label: "BABA'S GARAGE", to: 'baba_shop', sign: (c) => { for (let i = 0; i < 14; i++) R(c, 8 + i, 22 - i, 3, 3, '#5a6070'); R(c, 20, 7, 6, 6, '#5a6070'); } });
  b.house(30, -6, { w: 10, d: 8, h: 4.2, wall: '#a3acbd', roof: '#3f5aa8', flat: true, glassDoor: true, glass: '#58c8ff', base: '#4a5367', label: "FARHAN'S LAB", to: 'farhan_lab', sign: (c) => { R(c, 14, 6, 4, 8, '#58c8ff'); R(c, 10, 14, 12, 10, '#58c8ff'); R(c, 11, 18, 10, 5, '#7dff9a'); } });
  // container stacks (energy cell on top)
  [[-18, 22, 0], [-18, 22, 1.1], [-19.2, 22, 0], [-16.8, 22, 0], [-16.8, 23.2, 0], [-16.8, 23.2, 1.1], [-16.8, 23.2, 2.2]].forEach(([x, z, y]) => b.crate(x, z, y, 1.1, '#c94a4a'));
  b.pickup(-16.8, 3.9, 23.2, 'cell_hidden', 'cellA', { need: 'sq_cells_start' });
  b.pickup(-50, 0.6, -50, 'cell_hidden', 'cellB', { need: 'sq_cells_start' });
  // lake with island stage (Bang Eja) + floating platform (secret star)
  b.waterRect(33, 37, 38, 30);
  const isl = b.add(mesh(boxGeo(12, 0.5, 10, 3), metal, 36, 0.25, 38)); b.col(36, 38, 12, 10, 0.5, { ground: true });
  const stage = new THREE.Group(); stage.position.set(36, 0.5, 40); stage.add(box(6, 0.4, 4, toon('#2b2b33'), 0, 0.2, 0)); stage.add(box(1, 1.4, 0.8, toon('#2b2b33'), -2.4, 1.1, -1.2)); stage.add(box(1, 1.4, 0.8, toon('#2b2b33'), 2.4, 1.1, -1.2));
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.6, 14), toon('#c94a4a')); drum.position.set(1.2, 0.8, -1); stage.add(drum);
  for (let i = 0; i < 6; i++) stage.add(box(0.2, 0.2, 0.2, new THREE.MeshBasicMaterial({ color: ['#ff8fa3', '#58c8ff', '#ffd98a'][i % 3] }), -2.5 + i, 3, -1.6));
  b.add(stage); b.col(36, 40, 6, 4, 0.9); b.label("EJA'S STAGE", 36, 3.6, 38.2, 0, 3.4, '#7a4fb0', '#fff3dc'); b.act(37.2, 40, 'drums', 1.6);
  b.pickup(40.5, 1.1, 42, 'cell_hidden', 'cellC', { need: 'sq_cells_start' });
  const plat = b.add(mesh(boxGeo(3, 0.4, 3, 2), metal, 47, 0.25, 27)); plat.material = new THREE.MeshStandardMaterial({ color: '#2a3a5a', emissive: '#29b6ff', emissiveIntensity: 0.5, metalness: 0.6, roughness: 0.3 }); b.col(47, 27, 3, 3, 0.45, { ground: true }); b.pickup(47, 1.1, 27, 'star', 'star_robot');
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, r = 54; b.tree(Math.cos(a) * r, Math.sin(a) * r, 'metal', 1.2); }
  // NPCs & enemies
  b.npc({ id: 'cmd', ch: 'robot', x: 4, z: -10, roam: [-10, -16, 10, -2], speed: 0.9 });
  b.npc({ id: 'eja', ch: 'eja', x: 36, z: 38.6, rot: 0 });
  b.npc({ id: 'drone1', ch: 'drone', x: -12, z: 8, roam: [-24, 0, -6, 18], speed: 2 });
  b.npc({ id: 'drone2', ch: 'drone', x: 18, z: -16, roam: [12, -20, 26, -10], speed: 2 });
  b.enemies.push({ type: 'badbot', need: 'watergun_got', done: 'bots_cleared', count: 8, area: [6, -4, 30, 18] });
  dressCity(b);
  return b.finish({ grass: false });
}

// ---------------------------------------------------------------- INTERIORS
function room(id, name, exitTo, o, furnish) {
  const W = o.w || 12, D = o.d || 10, b = new Builder(id, { interior: true, spawn: [0, 0, D / 2 - 1.5], music: o.music || 'home', sky: ['#2b1d3a', '#2b1d3a'], fog: '#2b1d3a', light: 'room' });
  b.exitTo = exitTo; b.name = name; b.W = W; b.D = D;
  const fl = o.floor || 'wood';
  const fc = canvas(32, 32, (c) => { if (fl === 'tile') { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) R(c, i * 8, j * 8, 8, 8, (i + j) % 2 ? '#f3e6d0' : '#d9b99a'); } else if (fl === 'metal') { R(c, 0, 0, 32, 32, '#8d96a8'); R(c, 0, 0, 32, 1, '#646c7e'); R(c, 0, 0, 1, 32, '#646c7e'); } else { R(c, 0, 0, 32, 32, '#c89a66'); for (let j = 0; j < 4; j++) R(c, 0, j * 8 + 7, 32, 1, '#a87c4d'); } });
  const fm = fl === 'tile' ? mat('flagstone', { color: '#f0e6d8' }) : fl === 'metal' ? mat('metalpanel') : mat('wood', { color: '#d8a878' });
  const fg = new THREE.PlaneGeometry(W, D); uvScale(fg, W / (fl === 'wood' ? 3 : 2.5), D / (fl === 'wood' ? 3 : 2.5)); const f = new THREE.Mesh(fg, fm); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; b.add(f);
  const wc = o.wall || '#efd9b4', wm = mat('plaster', { color: wc }), trim = mat('wood', { color: o.trim || '#a77850' });
  b.add(box(W, 4, 0.3, wm, 0, 2, -D / 2)); b.add(box(0.3, 4, D, wm, -W / 2, 2, 0)); b.add(box(0.3, 4, D, wm, W / 2, 2, 0));
  b.add(box(W, 0.4, 0.32, trim, 0, 0.2, -D / 2 + 0.01)); b.col(0, -D / 2, W, 0.6); b.col(-W / 2, 0, 0.6, D); b.col(W / 2, 0, 0.6, D);
  b.col(-W / 2 + (W / 2 - 1.2) / 2, D / 2 + 0.2, W / 2 - 1.2, 0.4); b.col(W / 2 - (W / 2 - 1.2) / 2, D / 2 + 0.2, W / 2 - 1.2, 0.4);
  b.add(box(2, 0.05, 1, toon('#c45c6a'), 0, 0.03, D / 2 - 0.4));
  b.exits.push({ x: 0, z: D / 2 + 0.1, w: 2.2 });
  // windows on the back wall
  [-W / 4, W / 4].forEach(x => { b.add(box(1.6, 1.3, 0.1, toon('#9fd3ff'), x, 2.4, -D / 2 + 0.2)); b.add(box(1.8, 0.12, 0.12, toon('#7a5636'), x, 3.1, -D / 2 + 0.22)); });
  furnish(b, W, D);
  return b;
}
const F = {
  bed(b, x, z, col = '#7aa6e0', act) { b.add(box(2, 0.5, 3, toon('#8a5a32'), x, 0.25, z)); b.add(box(1.9, 0.25, 2.9, toon('#fff3dc'), x, 0.6, z)); b.add(box(1.92, 0.27, 1.9, toon(col), x, 0.62, z + 0.5)); b.add(box(1.4, 0.2, 0.6, toon('#ffffff'), x, 0.8, z - 1.05)); b.col(x, z, 2, 3, 0.75); if (act) b.act(x, z, act, 2.4); },
  table(b, x, z, w = 2, d = 1.2) { b.add(box(w, 0.12, d, toon('#c8925a'), x, 0.8, z)); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, c]) => b.add(box(0.1, 0.8, 0.1, toon('#6b4429'), x + a * (w / 2 - 0.1), 0.4, z + c * (d / 2 - 0.1)))); b.col(x, z, w, d, 0.9); },
  sofa(b, x, z, col = '#5aa0d6', rot = 0) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; g.add(box(2.4, 0.5, 0.9, toon(col), 0, 0.25, 0)); g.add(box(2.4, 0.6, 0.25, toon(col), 0, 0.7, -0.35)); g.add(box(0.25, 0.4, 0.9, toon(col), -1.1, 0.6, 0)); g.add(box(0.25, 0.4, 0.9, toon(col), 1.1, 0.6, 0)); b.add(g); b.col(x, z, rot ? 0.9 : 2.4, rot ? 2.4 : 0.9, 0.6); },
  shelf(b, x, z) { b.add(box(2, 2.6, 0.6, toon('#a8703f'), x, 1.3, z)); for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) b.add(box(0.22, 0.5, 0.4, toon(['#c45c6a', '#5aa0d6', '#f2c46d', '#7cc46b', '#c9a0ff', '#ff8a3d'][(k + r) % 6]), x - 0.75 + k * 0.3, 0.55 + r * 0.8, z + 0.16)); b.col(x, z, 2, 0.6); },
  plant(b, x, z) { b.add(box(0.5, 0.5, 0.5, toon('#c45c3a'), x, 0.25, z)); const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), toon('#4fa84a', { flatShading: true })); m.position.set(x, 0.95, z); b.add(m); b.circ(x, z, 0.35, 1.2); },
  tv(b, x, z, act) { b.add(box(2, 0.6, 0.6, toon('#8a5a32'), x, 0.3, z)); b.add(box(1.8, 1.0, 0.1, toon('#2a3550'), x, 1.15, z)); b.col(x, z, 2, 0.6, 0.7); if (act) b.act(x, z + 0.8, act, 1.8); },
  desk(b, x, z, pc = '#58c8ff', act) { b.add(box(1.8, 0.1, 0.9, toon('#c8925a'), x, 0.8, z)); b.add(box(0.1, 0.8, 0.8, toon('#6b4429'), x - 0.8, 0.4, z)); b.add(box(0.1, 0.8, 0.8, toon('#6b4429'), x + 0.8, 0.4, z)); b.add(box(0.9, 0.6, 0.06, new THREE.MeshBasicMaterial({ color: pc }), x, 1.2, z - 0.2)); b.col(x, z, 1.8, 0.9, 0.9); if (act) b.act(x, z + 0.8, act, 1.8); },
  counter(b, x, z, w = 4) { b.add(box(w, 1.0, 0.8, toon('#8a5a32'), x, 0.5, z)); b.add(box(w, 0.08, 0.9, toon('#e8d6b8'), x, 1.02, z)); b.col(x, z, w, 0.8, 1.05); },
  machine(b, x, z, act) { b.add(box(0.8, 1.2, 0.6, toon('#c0c8d6'), x, 1.6, z)); if (act) b.act(x, z + 1, act, 1.6); },
  rack(b, x, z) { b.add(box(0.9, 2.4, 0.7, toon('#2a3048'), x, 1.2, z)); for (let i = 0; i < 5; i++) b.add(box(0.1, 0.1, 0.05, new THREE.MeshBasicMaterial({ color: i % 2 ? '#7dff9a' : '#58c8ff' }), x - 0.3, 0.5 + i * 0.4, z + 0.36)); b.col(x, z, 0.9, 0.7); },
  bench(b, x, z) { b.add(box(2.2, 0.9, 0.9, toon('#4a5367'), x, 0.45, z)); b.add(box(2.2, 0.1, 1, toon('#8d96a8'), x, 0.92, z)); b.add(box(0.5, 0.3, 0.3, toon('#c94a4a'), x - 0.5, 1.1, z)); b.col(x, z, 2.2, 0.9, 1); },
  car(b, x, z) { b.add(box(1.8, 0.8, 3.4, toon('#f2c94c'), x, 0.6, z)); b.add(box(1.6, 0.6, 1.6, toon('#9fd3ff'), x, 1.3, z)); b.col(x, z, 1.8, 3.4, 1.6); },
  clock(b, x, y, z) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 16), toon('#fff3dc')); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); b.add(m); }
};
function interiors() {
  return {
    yaffi_home: room('yaffi_home', "Yaffi & Cela's House", 'home', {}, (b, W, D) => { F.bed(b, -4, -2.5, '#7aa6e0', 'yaffi_bed'); b.bed = { x: -4, z: -2.5 }; F.desk(b, 0, -4.2, '#58c8ff', 'yaffi_pc'); F.shelf(b, 3.5, -4.4); F.tv(b, 4, 1.5, 'yaffi_tv'); F.sofa(b, 0.5, 1.5, '#7cc46b'); F.plant(b, 5.2, -4); b.add(box(1, 0.2, 1, toon('#c45c6a'), -4.6, 0.1, 2.5)); b.act(-4.6, 2.5, 'catbed', 1.4); }),
    family_home: room('family_home', 'Family House', 'home', { w: 14 }, (b, W, D) => { b.add(box(0.9, 2, 0.8, toon('#e8eef5'), -6, 1, -4.2)); b.col(-6, -4.2, 0.9, 0.8); b.add(box(1.4, 1, 0.8, toon('#d6d9e0'), -4.6, 0.5, -4.2)); b.col(-4.6, -4.2, 1.4, 0.8, 1); F.table(b, -4, -0.5); F.sofa(b, 2.5, 2, '#c45c6a'); F.tv(b, 2.5, -4.2, 'family_tv'); F.desk(b, 5.5, -4.2, '#7dff9a'); F.plant(b, 6.2, 3); F.clock(b, 0, 3.2, -4.8);
      b.npc({ id: 'mama', ch: 'mama', x: -4, z: -2.2, rot: 0 }); b.npc({ id: 'papa', ch: 'papa', x: 2.5, z: 0.6, rot: Math.PI }); b.npc({ id: 'ean', ch: 'ean', x: 5.5, z: -3, rot: 0 }); }),
    lia_home: room('lia_home', "Lia & Fathur's House", 'home', { wall: '#e7f2df' }, (b) => { F.sofa(b, 0, 2, '#e0a84d'); F.table(b, 0, -1); F.shelf(b, 3.8, -4.4); F.plant(b, -5, -4); F.plant(b, 5, 3); F.bed(b, -3.8, -2.6, '#f2c46d');
      b.npc({ id: 'lia', ch: 'lia', x: -1.6, z: -0.2, rot: 0.6 }); b.npc({ id: 'fathur', ch: 'fathur', x: 1.6, z: -0.2, rot: -0.6 }); }),
    jisha_home: room('jisha_home', "Jisha's House", 'home', { wall: '#fdeef2', trim: '#c47a9a' }, (b) => { F.bed(b, -4, -2.5, '#d6a0e6'); F.desk(b, 3, -4.2, '#ffd0dc', 'jisha_desk'); F.shelf(b, -0.5, -4.4); F.plant(b, 5, 3); F.plant(b, -5, 3); b.add(box(3, 0.05, 2, toon('#f2a6b4'), 0, 0.03, 0.5));
      b.npc({ id: 'jisha', ch: 'jisha', x: 0.5, z: -1, rot: 0 }); }),
    cafe: room('cafe', 'Senja Cafe', 'home', { floor: 'tile', wall: '#f3e1c8' }, (b) => { F.counter(b, -1, -2.6, 5); F.machine(b, -2.5, -4.4, 'coffee_machine'); b.add(box(5, 1.2, 0.5, toon('#a8703f'), -1, 0.6, -4.5)); F.table(b, -3.5, 2, 1.4, 1.4); F.table(b, 3.5, 2, 1.4, 1.4); F.plant(b, 5, -4); F.shelf(b, 3.5, -4.4);
      b.npc({ id: 'barista', ch: 'barista', x: -1, z: -3.6, rot: 0 }); }),
    heal: room('heal', 'Heal Center', 'wild', { floor: 'tile', wall: '#fdeef2', trim: '#e0647c', music: 'wild' }, (b) => { F.counter(b, 0, -2.6, 5); F.plant(b, -5, -4); F.plant(b, 5, -4); F.sofa(b, -4, 2.5, '#ff8fa3', Math.PI / 2); F.sofa(b, 4, 2.5, '#ff8fa3', Math.PI / 2);
      b.npc({ id: 'nurse', ch: 'nurse', x: 0, z: -3.6, rot: 0 }); }),
    shop: room('shop', 'Item Shop', 'wild', { floor: 'tile', wall: '#e3eefc', trim: '#3f7fb5', music: 'wild' }, (b) => { F.counter(b, -2, -2.6, 4); F.shelf(b, 3, -4.4); F.shelf(b, 5, -1); F.plant(b, -5, 3);
      b.npc({ id: 'clerk', ch: 'clerk', x: -2, z: -3.6, rot: 0 }); }),
    elder_home: room('elder_home', "Grandpa Tick's House", 'wild', { music: 'wild' }, (b) => { F.shelf(b, -4, -4.4); F.table(b, 1, -1); F.sofa(b, 3, 2.5, '#8a5a32'); [-3, -1, 1, 3, 5].forEach(x => F.clock(b, x, 2.8 + (x % 2) * 0.3, -4.8)); F.plant(b, 5, -4);
      b.npc({ id: 'elder', ch: 'elder', x: -1.5, z: 0.5, rot: 0 }); }),
    baba_shop: room('baba_shop', "Baba's Garage", 'robot', { floor: 'metal', wall: '#59647b', trim: '#2e3444', music: 'robot' }, (b) => { F.bench(b, -3.5, -4); F.bench(b, 0.5, -4); F.car(b, 3.5, 0.5); b.act(-3.5, -3, 'workbench', 1.8);
      b.npc({ id: 'baba', ch: 'baba', x: -1.5, z: -1.6, rot: 0 }); }),
    farhan_lab: room('farhan_lab', "Farhan's Lab", 'robot', { floor: 'metal', wall: '#59647b', trim: '#2e3444', music: 'robot' }, (b) => { F.rack(b, -5, -4.2); F.rack(b, -4, -4.2); F.rack(b, -3, -4.2); F.desk(b, 2, -4.2, '#58c8ff', 'farhan_pc'); F.plant(b, 5, 3);
      b.npc({ id: 'farhan', ch: 'farhan', x: 0, z: -1.5, rot: 0 }); })
  };
}

export function buildAll() {
  const W = Object.assign({ home: hometown(), wild: wild(), robot: mekatron() }, interiors());
  for (const k in W) if (W[k].interior) W[k].g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return W;
}

// =====================================================================
//  SET DRESSING — fills each world with life
// =====================================================================
function stall(b, x, z, rot, cloth) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; const w = mat('wood', { color: '#a87850' });
  g.add(mesh(boxGeo(2.4, 0.08, 1.2, 1), w, 0, 0.95, 0)); [[-1.1, -0.5], [1.1, -0.5], [-1.1, 0.5], [1.1, 0.5]].forEach(([a, c]) => g.add(mesh(boxGeo(0.08, 0.95, 0.08, 1), w, a, 0.47, c)));
  g.add(mesh(boxGeo(2.3, 0.5, 0.05, 1), w, 0, 0.6, 0.55));
  const fruitCols = ['#e8402a', '#f2a020', '#f2d23a', '#6ab030', '#8a2a5a', '#f0e0c0'];
  for (let i = 0; i < 5; i++) { const basket = mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.14, 10), mat('wood', { color: '#c8a070' }), -0.9 + i * 0.45, 1.06, 0); g.add(basket); const fc = fruitCols[i % fruitCols.length];
    for (let k = 0; k < 5; k++) g.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), SM({ color: fc, roughness: 0.4 }), -0.9 + i * 0.45 + rr(-0.1, 0.1), 1.17 + rr(0, 0.05), rr(-0.1, 0.1), false)); }
  g.add(parasol(0, -0.2, cloth, 2.7)); g.add(sack(1.5, 0.3)); g.add(crateBox(-1.6, 0.2, 0, 0.6));
  b.add(g); b.col(x, z, Math.abs(Math.sin(rot)) > 0.5 ? 1.4 : 3.2, Math.abs(Math.sin(rot)) > 0.5 ? 3.2 : 1.4, 1.2); b.noGrass(x, z, 3.4, 2);
}
function lanternString(b, x0, z0, x1, z1, h = 5.6, n = 8, cols = ['#ff7a2a', '#ff5a3a', '#ffb040']) {
  const pole = mat('wood', { color: '#6a4a30' });
  [[x0, z0], [x1, z1]].forEach(([x, z]) => { b.add(mesh(new THREE.CylinderGeometry(0.08, 0.1, h + 0.4, 8), pole, x, (h + 0.4) / 2, z)); b.circ(x, z, 0.15); });
  const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(new THREE.Vector3(x0 + (x1 - x0) * t, h - Math.sin(t * Math.PI) * 0.6, z0 + (z1 - z0) * t)); }
  b.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#2a2018' })));
  for (let i = 1; i < n; i++) { const t = i / n; b.add(lantern(x0 + (x1 - x0) * t, h - Math.sin(t * Math.PI) * 0.6 - 0.45, z0 + (z1 - z0) * t, cols[i % cols.length])); }
}
let LIGHTS = 0; function warmLight(b, x, y, z, col = '#ffb060', I = 18, d = 14) { if (QUALITY === 'low' || (QUALITY === 'mid' && ++LIGHTS > 3)) return; const l = new THREE.PointLight(col, I, d, 1.8); l.position.set(x, y, z); b.add(l); return l; }

function dressHome(b) {
  // dense woodland around the village (beyond the fence) + yard trees
  for (let i = 0; i < 95; i++) { const a = rand() * 6.28, r = rr(53, 80); const x = Math.cos(a) * r, z = Math.sin(a) * r; b.forest.add(rand() < 0.3 ? 'pine' : 'broad', x, z, rr(1.0, 1.6)); if (rand() < 0.6) b.forest.add('bush', x + rr(-3, 3), z + rr(-3, 3), rr(0.8, 1.4)); }
  [[-40, -40], [-24, -42], [-10, -41], [6, -42], [22, -41], [40, -40], [-42, -30], [42, -32], [-42, 30], [42, 30], [-30, 42], [30, 44], [0, 42], [-12, 30], [12, 40]].forEach(([x, z]) => b.tree(x, z, rand() < 0.3 ? 'pine' : 'round', rr(0.9, 1.2)));
  // cherry blossoms around the plaza
  [[-14, -8], [14, -8], [-15, 5], [15, 5]].forEach(([x, z]) => b.tree(x, z, 'blossom', 1.1));
  // stone lanterns around the plaza
  [[-9.6, 5.5], [9.6, 5.5], [-9.6, -6.5], [9.6, -6.5], [-4.5, -10.5], [4.5, -10.5]].forEach(([x, z]) => { b.add(stoneLantern(x, z)); b.circ(x, z, 0.4); });
  // plaza lights (real light for the 4 lamps)
  [[-11, -12], [11, -12], [-11, 11], [11, 11]].forEach(([x, z]) => warmLight(b, x, 3.4, z, '#ffb060', 14, 13));
  // market street along the south road
  [[-40, 25.6, '#c8352a'], [-34, 25.6, '#2a6ac8'], [-10, 25.6, '#e8b030'], [-5, 25.6, '#c8352a'], [5.5, 25.6, '#3a9a5a'], [10.5, 25.6, '#e86a3a']].forEach(([x, z, c]) => stall(b, x, z, Math.PI, c));
  [[-24, 18.6, 0], [-18, 18.6, 0], [26, 18.6, 0], [32, 18.6, 0]].forEach(([x, z]) => stall(b, x, z, 0, rand() < 0.5 ? '#c8352a' : '#e8dcc0'));
  lanternString(b, -2.9, 14, 2.9, 14); lanternString(b, -2.9, 30, 2.9, 30); lanternString(b, -2.9, -30, 2.9, -30); lanternString(b, -2.9, -38, 2.9, -38);
  lanternString(b, -14, 19.6, -14, 24.4, 5.2, 6); lanternString(b, 18, 19.6, 18, 24.4, 5.2, 6); lanternString(b, -28, -18.8, -20, -18.8, 5.2, 6); lanternString(b, 20, -18.8, 28, -18.8, 5.2, 6);
  warmLight(b, 0, 4, 22, '#ff9a40', 16, 16); warmLight(b, -30, 3.5, 5, '#ff9a40', 12, 10);
  // barrels, crates and sacks in little clusters
  [[-6, 18.8], [7.5, 18.8], [-38, 18.8], [38, 19], [-22, -19.6], [24, -19.6], [-40, -19.6], [40, -19.6], [3.6, -20], [-3.6, 40]].forEach(([x, z]) => { b.add(barrel(x, z)); b.add(barrel(x + 0.85, z + 0.2)); if (rand() < 0.7) b.add(crateBox(x + 0.4, z - 0.9, 0, 0.7)); if (rand() < 0.6) b.add(sack(x - 0.8, z - 0.3)); b.col(x + 0.3, z - 0.2, 2.2, 1.8, 1.0); b.noGrass(x, z, 3, 3); });
  // hedges & flower beds along the house fronts
  [-33, -15, 33].forEach(hx => { [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) b.forest.add('bush', hx + s * (2.2 + i * 0.9), -20.6, rr(0.55, 0.7)); }); });
  [[-40, -6], [-20, 8], [20, 8], [-40, 8], [26, -8], [-26, -8], [40, 0]].forEach(([x, z]) => { for (let i = 0; i < 6; i++) b.forest.add('flowers', x + rr(-2, 2), z + rr(-1.5, 1.5), rr(0.7, 1.1)); });
  // scattered rocks, bushes and ferns for a natural feel
  for (let i = 0; i < 70; i++) { const x = rr(-45, 45), z = rr(-45, 45); if (Math.abs(x) < 4 || Math.abs(z + 16) < 4 || Math.abs(z - 22) < 3.5 || Math.hypot(x, z) < 12) continue; b.forest.add(rand() < 0.6 ? 'bush' : 'fern', x, z, rr(0.6, 1.0)); }
  for (let i = 0; i < 25; i++) { const x = rr(-45, 45), z = rr(-45, 45); if (Math.abs(x) < 4 || Math.abs(z + 16) < 4 || Math.abs(z - 22) < 3.5 || Math.hypot(x, z) < 12) continue; b.add(natRock(x, z, rr(0.2, 0.45))); }
  // well near the gazebo
  const well = new THREE.Group(); well.position.set(-36, 0, 30); well.add(mesh(uvScale(new THREE.CylinderGeometry(1, 1.05, 0.9, 16, 1, true), 4, 1), mat('cobble', { color: '#c0b0a0' }), 0, 0.45, 0)); well.add(mesh(new THREE.CircleGeometry(0.95, 16).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#0a1418', roughness: 0.1 }), 0, 0.5, 0));
  [-0.9, 0.9].forEach(a => well.add(mesh(boxGeo(0.12, 2.2, 0.12, 1), mat('wood'), a, 1.1, 0))); well.add(mesh(new THREE.ConeGeometry(1.5, 0.8, 4).rotateY(Math.PI / 4), mat('rooftile', { color: '#8a4a3a' }), 0, 2.5, 0)); b.add(well); b.circ(-36, 30, 1.1);
}

function dressWild(b) {
  // bamboo groves lining the main path and the forest edge
  [[-7, 12], [7, 13], [-7.5, 19], [7.5, 21], [-7, 27], [7.5, 28], [-7, 40], [7.5, 39], [-15, -25.5], [15, -25.5], [-23, -25.5], [23, -25.5], [-44, -27], [44, -27], [-46, 10], [-46, -6], [46, 44], [-6, -20], [6, -21]].forEach(([x, z]) => { b.forest.add('bamboo', x, z, rr(0.9, 1.15)); b.circ(x, z, 1.3); b.noGrassR(x, z, 1.6); for (let i = 0; i < 4; i++) b.forest.add('fern', x + rr(-2.5, 2.5), z + rr(-2.5, 2.5), rr(0.7, 1.1)); });
  // deep forest all around
  for (let i = 0; i < 150; i++) { const a = rand() * 6.28, r = rr(51, 78); const x = Math.cos(a) * r, z = Math.sin(a) * r; const k = rand(); b.forest.add(k < 0.45 ? 'bamboo' : k < 0.8 ? 'broad' : 'pine', x, z, rr(0.9, 1.4)); if (rand() < 0.7) b.forest.add('fern', x + rr(-3, 3), z + rr(-3, 3), rr(0.8, 1.3)); }
  // ferns and undergrowth everywhere (not on paths)
  for (let i = 0; i < 260; i++) { const x = rr(-49, 49), z = rr(-28, 49); if (Math.abs(x) < 3.5 || Math.abs(z + 2) < 3 || Math.hypot(x, z + 2) < 10 || Math.hypot(x - 34, z - 10) < 14.5 || Math.hypot(x + 36, z - 18) < 7) continue; if (x > -18 && x < 18 && z > -20 && z < -8) continue; b.forest.add(rand() < 0.65 ? 'fern' : rand() < 0.5 ? 'bush' : 'flowers', x, z, rr(0.6, 1.2)); }
  for (let i = 0; i < 60; i++) { const x = rr(-49, 49), z = rr(-28, 49); if (Math.abs(x) < 3.5 || Math.hypot(x - 34, z - 10) < 14.5 || Math.hypot(x, z + 2) < 10) continue; b.add(natRock(x, z, rr(0.2, 0.7))); }
  // big mossy boulders
  [[-18, 14], [16, 24], [-30, 0], [40, -10], [-44, 38], [10, -24]].forEach(([x, z]) => b.rock(x, z, rr(1.3, 1.8)));
  // stone lanterns along the path + plateau
  [[-3.4, 14], [3.4, 14], [-3.4, 26], [3.4, 26], [-3.4, 38], [3.4, 38], [-3, -26], [3.2, -24]].forEach(([x, z]) => { b.add(stoneLantern(x, z)); b.circ(x, z, 0.4); });
  // a little wooden bridge-dock lantern & hub lights
  b.add(lantern(21.3, 1.6, 11.2, '#ffb040')); b.add(lantern(29.7, 1.6, 8.8, '#ffb040'));
  // plateau beyond the gate: blossom grove
  [[-20, -38], [20, -38], [-10, -48], [10, -46], [-30, -44], [30, -44]].forEach(([x, z]) => b.tree(x, z, 'blossom', 1.2));
}

function dressCity(b) {
  const neonCols = ['#ff3aa0', '#29e0ff', '#ffd23a', '#9a5aff', '#3aff9a'];
  // neon signs on buildings
  const sign = (text, x, y, z, rot, w, col) => { const c = canvas(512, 128, (g) => { g.fillStyle = '#05060a'; g.fillRect(0, 0, 512, 128); g.font = 'bold 76px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = col; g.shadowBlur = 24; g.fillStyle = col; g.fillText(text, 256, 68); g.shadowBlur = 0; g.fillStyle = '#ffffff'; g.globalAlpha = 0.6; g.fillText(text, 256, 68); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 2.2, roughness: 0.4 })); m.position.set(x, y, z); m.rotation.y = rot; b.add(m); return m; };
  sign('NEON NOODLES', -36, 8, -33.9, 0, 8, neonCols[0]); sign('BOT SHOP', 36, 10, -33.9, 0, 7, neonCols[1]); sign('24H', -44, 7, 30.1, 0, 4, neonCols[2]); sign('CYBER CAFE', -24, 6, 33.1, 0, 6, neonCols[3]);
  sign('MEKATRON', 0, 13.5, -34.9, 0, 10, neonCols[1]); sign('ENERGY', -40.1, 6, 26, -Math.PI / 2, 5, neonCols[4]); sign('ARCADE', 41.1, 8, -38, Math.PI / 2, 6, neonCols[0]);
  // skyline on every side
  for (let i = 0; i < 70; i++) { const a = i / 70 * 6.28, r = rr(68, 95); const x = Math.cos(a) * r, z = Math.sin(a) * r; if (z < -60 && Math.abs(x) < 65) continue; b.building(x, z, rr(6, 12), rr(6, 12), rr(18, 55), pick(['#3a4a7a', '#4a5a86', '#2e3a66', '#5a4a86']), { noCol: true }); }
  // street lights (light only when the grid is on)
  const iron = SM({ color: '#2a2e38', metalness: 0.8, roughness: 0.35 });
  [[-4, 30], [4, 20], [-4, 10], [4, 0], [-14, -5], [14, -11], [-26, -11], [26, -5], [-4, -16], [4, 26]].forEach(([x, z], i) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.add(mesh(new THREE.CylinderGeometry(0.08, 0.12, 6, 8), iron, 0, 3, 0)); g.add(mesh(boxGeo(1.4, 0.12, 0.3, 1), iron, x < 0 ? 0.6 : -0.6, 6, 0));
    const head = mesh(boxGeo(0.7, 0.08, 0.25, 1), SM({ color: '#cfefff', emissive: '#7ad8ff', emissiveIntensity: 3 }), x < 0 ? 1.0 : -1.0, 5.92, 0, false); g.add(head); b.add(g); b.circ(x, z, 0.2);
    if (i < (QUALITY === 'high' ? 7 : 3)) { const l = new THREE.PointLight('#8fd8ff', 30, 18, 1.7); l.position.set(x + (x < 0 ? 1 : -1), 5.6, z); l.visible = false; b.add(l); b.cityLights.push(l); } });
  // parked cars
  const car = (x, z, rot, col) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; const paint = new THREE.MeshPhysicalMaterial({ color: col, metalness: 0.6, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 });
    const bodyG = new THREE.BoxGeometry(1.8, 0.6, 4.2, 1, 1, 1); g.add(mesh(bodyG, paint, 0, 0.55, 0)); const cab = new THREE.BoxGeometry(1.6, 0.55, 2.1); const p = cab.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * 0.85); p.setZ(i, p.getZ(i) * 0.7); } cab.computeVertexNormals();
    g.add(mesh(cab, new THREE.MeshPhysicalMaterial({ color: '#0a0e18', metalness: 0.3, roughness: 0.05 }), 0, 1.1, -0.2));
    [[-0.85, 1.3], [0.85, 1.3], [-0.85, -1.3], [0.85, -1.3]].forEach(([a, c]) => { const wl = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.25, 14), SM({ color: '#111', roughness: 0.8 }), a, 0.34, c); wl.rotation.z = Math.PI / 2; g.add(wl); });
    [-0.6, 0.6].forEach(a => { g.add(mesh(boxGeo(0.4, 0.12, 0.05, 1), SM({ color: '#fff', emissive: '#e8f4ff', emissiveIntensity: 3 }), a, 0.65, 2.11, false)); g.add(mesh(boxGeo(0.45, 0.1, 0.05, 1), SM({ color: '#f00', emissive: '#ff2020', emissiveIntensity: 3 }), a, 0.7, -2.11, false)); });
    b.add(g); b.col(x, z, Math.abs(Math.sin(rot)) > 0.5 ? 4.2 : 1.9, Math.abs(Math.sin(rot)) > 0.5 ? 1.9 : 4.2, 1.4); };
  car(-5.5, 22, 0, '#c8202a'); car(5.5, 8, Math.PI, '#e8e8f0'); car(-5.5, -1, 0, '#202430'); car(-20, -4.8, Math.PI / 2, '#2a6ad8'); car(18, -11.2, -Math.PI / 2, '#f2c020'); car(-16, 16.5, Math.PI / 2, '#8a2ad8');
  // barriers & cones
  for (let i = 0; i < 6; i++) { const x = -12 + i * 1.2; const c = mesh(new THREE.ConeGeometry(0.22, 0.6, 10), SM({ color: '#ff6a1a', emissive: '#401000' }), x, 0.3, 26); b.add(c); }
  // steam vents
  b.vents = [];
  [[-8, 12], [12, 24], [-22, 6], [20, -2], [-10, -24]].forEach(([x, z]) => { b.add(mesh(boxGeo(1, 0.08, 1, 1), SM({ color: '#1a1c22', metalness: 0.8, roughness: 0.4 }), x, 0.04, z));
    for (let k = 0; k < 6; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T('smoke').map, color: '#c8d4ff', transparent: true, opacity: 0.25, depthWrite: false })); s.position.set(x, k * 0.6, z); s.userData = { x, z, k }; b.add(s); b.vents.push(s); } });
  // holographic billboard
  const holo = sign('HAPPY BIRTHDAY?', 0, 9, 14.5, 0, 7, '#29e0ff'); holo.userData.keep = true; holo.material.transparent = true; holo.material.opacity = 0.8; holo.material.side = THREE.DoubleSide;
  // flying cars across the skyline
  const fly = []; for (let i = 0; i < 10; i++) { const g = new THREE.Group(); g.add(mesh(boxGeo(1.6, 0.5, 3, 1), SM({ color: '#30384a', metalness: 0.7, roughness: 0.3 }), 0, 0, 0, false)); g.add(mesh(boxGeo(1.4, 0.1, 0.1, 1), new THREE.MeshStandardMaterial({ color: '#fff', emissive: pick(neonCols), emissiveIntensity: 4 }), 0, -0.2, 1.5, false)); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T('glow').map, color: pick(neonCols), transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.set(3, 3, 1); g.add(s); g.userData = { r: rr(40, 75), y: rr(14, 34), sp: rr(0.03, 0.08) * (rand() < 0.5 ? -1 : 1), a: rand() * 6.28, keep: true }; b.add(g); fly.push(g); }
  b.anim = (t, dt) => { animateWater(t); holo.rotation.y = Math.sin(t * 0.5) * 0.35; holo.material.opacity = 0.6 + Math.sin(t * 13) * 0.08 + (Math.random() < 0.02 ? -0.4 : 0);
    for (const s of b.vents) { const k = ((t * 0.5 + s.userData.k / 6) % 1); s.position.set(s.userData.x + Math.sin(t + s.userData.k) * 0.2, k * 4, s.userData.z); s.scale.setScalar(0.8 + k * 3); s.material.opacity = 0.3 * (1 - k); }
    for (const g of fly) { const u = g.userData; u.a += u.sp * dt * 6; g.position.set(Math.cos(u.a) * u.r, u.y, Math.sin(u.a) * u.r); g.rotation.y = -u.a + (u.sp > 0 ? 0 : Math.PI); } };
}
const pick = a => a[Math.floor(rand() * a.length)];
