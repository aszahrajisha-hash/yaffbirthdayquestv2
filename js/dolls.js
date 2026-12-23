// =====================================================================
//  CHIBI DOLLS — smooth 3D toy versions of Jisha's characters
//  (round shapes + each character's own face painted from her artwork)
// =====================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const FACES = {}; let SKIN = {};
export async function loadDolls(v = '') {
  const info = await fetch('assets/faces/faces.json' + v).then(r => r.json()).catch(() => ({})); SKIN = info;
  const tl = new THREE.TextureLoader();
  await Promise.all(Object.keys(DOLLS).map(id => new Promise(res => tl.load('assets/faces/' + id + '.webp' + v, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; FACES[id] = t; res(); }, undefined, () => res()))));
}

// ---------------------------------------------------------------- wardrobe
const DOLLS = {
  yaffi:   { h: 1.7, hair: 'curly', hairC: '#3a2c2a', glasses: true, top: 'shirt', topC: '#ece6dc', sleeve: 'rolled', legs: 'wide', legC: '#3a302d', shoes: '#f2f0ec' },
  papa:    { h: 1.68, hair: 'short', hairC: '#575051', top: 'polo', topC: '#787462', sleeve: 'short', legs: 'pants', legC: '#2e2826', shoes: '#f2f0ec', watch: true, chubby: true },
  mama:    { h: 1.6, hair: 'hijab', hairC: '#cdb6a8', top: 'print', topC: '#f3e9dd', printC: '#cbb3a4', sleeve: 'long', legs: 'wide', legC: '#efe3d5', shoes: '#efe3d5' },
  baba:    { h: 1.66, hair: 'messy', hairC: '#231d1f', top: 'flannel', topC: '#3e4f8a', innerC: '#26221f', sleeve: 'rolled', legs: 'wide', legC: '#2c2c30', shoes: '#e8e8ea' },
  jisha:   { h: 1.56, hair: 'long', hairC: '#4a2b29', wavy: true, clip: true, top: 'cardigan', topC: '#232a42', innerC: '#f6f3ee', sleeve: 'long', legs: 'skirt', legC: '#7e2228', socks: '#f4f2ee', shoes: '#c9c9ce' },
  lia:     { h: 1.6, hair: 'long', hairC: '#352a27', top: 'blouse', topC: '#efe6da', belt: '#5a3a24', sleeve: 'long', legs: 'wide', legC: '#b5a593', shoes: '#f2f0ec' },
  fathur:  { h: 1.7, hair: 'curly', hairC: '#231d1d', glasses: true, top: 'shirt', topC: '#2b2725', sleeve: 'rolled', legs: 'pants', legC: '#cfc0a8', shoes: '#f2f0ec', watch: true },
  eja:     { h: 1.72, hair: 'longcurly', hairC: '#2b2224', glasses: true, top: 'shirt', topC: '#ece6dc', sleeve: 'rolled', legs: 'wide', legC: '#352c2a', shoes: '#f2f0ec' },
  ean:     { h: 1.38, hair: 'messy', hairC: '#2a2024', glasses: true, top: 'shirt', topC: '#efe9dc', sleeve: 'rolled', legs: 'pants', legC: '#26232a', shoes: '#f2f0ec' },
  farhan:  { h: 1.7, hair: 'messy', hairC: '#231a1e', top: 'shirt', topC: '#1f1f23', sleeve: 'rolled', legs: 'pants', legC: '#1f1f23', shoes: '#f2f0ec' },
  pakrt:   { h: 1.66, hair: 'peci', hairC: '#1c1c20', top: 'polo', topC: '#a06a32', collarC: '#7a7a80', sleeve: 'short', legs: 'pants', legC: '#2a2a2e', shoes: '#3a3030', chubby: true },
  imas:    { h: 1.58, hair: 'hijab', hairC: '#d6a77e', top: 'print', topC: '#6a4428', printC: '#a07040', sleeve: 'long', legs: 'skirtLong', legC: '#4a3220', shoes: '#3a2a20', apron: '#5a3a24' },
  barista: { h: 1.68, hair: 'curly', hairC: '#4a3028', top: 'shirt', topC: '#efe6d6', sleeve: 'rolled', legs: 'pants', legC: '#2a2420', shoes: '#f2f0ec', apron: '#5a3a24' },
  nurse:   { h: 1.6, hair: 'hijab', hairC: '#f3cbc4', top: 'shirt', topC: '#f2a8c0', sleeve: 'long', legs: 'wide', legC: '#f2a8c0', shoes: '#ffffff' },
  clerk:   { h: 1.68, hair: 'messy', hairC: '#26222a', top: 'flannel', topC: '#3a6ab8', innerC: '#20202a', sleeve: 'rolled', legs: 'pants', legC: '#25252c', shoes: '#f2f0ec' },
  elder:   { h: 1.62, hair: 'short', hairC: '#e9e9e6', top: 'shirt', topC: '#e6dcb8', sleeve: 'short', legs: 'pants', legC: '#5a5a42', shoes: '#4a3a2a' },
  fisher:  { h: 1.68, hair: 'hat', hairC: '#2a2220', hatC: '#c9a458', top: 'shirt', topC: '#e8c040', sleeve: 'short', legs: 'pants', legC: '#3a3630', shoes: '#4a3a2a' },
};
export const DOLL_IDS = Object.keys(DOLLS);

// ---------------------------------------------------------------- helpers
const M = {}; function mat(col, rough = 0.8, extra = {}) { const k = col + rough + JSON.stringify(extra); if (!M[k]) M[k] = new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: rough, metalness: 0 }, extra)); return M[k]; }
function pattern(kind, a, b) { const k = 'pat' + kind + a + b; if (M[k]) return M[k]; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  if (kind === 'check') { x.fillStyle = '#f2f2f0'; x.fillRect(0, 0, 128, 128); x.fillStyle = a; x.globalAlpha = 0.85; for (let i = 0; i < 4; i++) { x.fillRect(i * 32, 0, 16, 128); x.fillRect(0, i * 32, 128, 16); } x.globalAlpha = 1; x.fillStyle = a; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) x.fillRect(i * 32, j * 32, 16, 16); }
  else { x.fillStyle = a; x.fillRect(0, 0, 128, 128); x.fillStyle = b; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const cx = i * 32 + (j % 2) * 16 + 8, cy = j * 32 + 8; for (let p = 0; p < 5; p++) { const an = p / 5 * 6.28; x.beginPath(); x.arc(cx + Math.cos(an) * 4, cy + Math.sin(an) * 4, 3.2, 0, 7); x.fill(); } } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); M[k] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }); return M[k]; }
function part(geo, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; }
const sph = (r, ws = 18, hs = 14) => new THREE.SphereGeometry(r, ws, hs);
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 5, 12);

// bake a group's direct child meshes that share a material into one mesh
function mergeGroup(g) {
  const buckets = new Map();
  for (const o of [...g.children]) { if (!o.isMesh || o.material.transparent || Array.isArray(o.material)) continue; const k = o.material.uuid; if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(o); }
  for (const list of buckets.values()) { if (list.length < 2) continue;
    const geos = list.map(o => { o.updateMatrix(); const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix); for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(n)) q.deleteAttribute(n); return q; });
    const m = mergeGeometries(geos); if (!m) continue; const mesh = new THREE.Mesh(m, list[0].material); mesh.castShadow = true; mesh.receiveShadow = true; list.forEach(o => g.remove(o)); g.add(mesh); }
}

// ---------------------------------------------------------------- build
export function makeDoll(id) {
  const D = DOLLS[id]; const S = SKIN[id] || {}; const skin = mat(S.skin || '#f4c4a6', 0.55);
  const top = D.top === 'flannel' ? pattern('check', D.topC) : D.top === 'print' ? pattern('print', D.topC, D.printC) : mat(D.topC, 0.85);
  const legM = mat(D.legC, 0.85), shoeM = mat(D.shoes, 0.5), hairM = mat(D.hairC, D.hair === 'hijab' ? 0.95 : 0.6);
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const R = 0.15, HY = 0.835, HS = 1.27; // head radius & centre (character height = 1, scaled at the end)

  // legs (pivot at the hip)
  const legs = [];
  [-1, 1].forEach(s => { const g = new THREE.Group(); g.position.set(s * 0.058, 0.41, 0); body.add(g);
    const wide = D.legs === 'wide', skirt = D.legs === 'skirt', long = D.legs === 'skirtLong';
    if (skirt) { g.add(part(cap(0.03, 0.26), skin, 0, -0.2, 0)); g.add(part(new THREE.CylinderGeometry(0.034, 0.034, 0.1, 10), mat(D.socks, 0.8), 0, -0.3, 0)); }
    else if (wide) g.add(part(new THREE.CylinderGeometry(0.05, 0.066, 0.36, 14), legM, 0, -0.18, 0));
    else g.add(part(cap(0.046, 0.28), legM, 0, -0.18, 0));
    const shoe = part(sph(0.05, 14, 10), shoeM, 0, -0.37, 0.025); shoe.scale.set(1, 0.6, 1.6); g.add(shoe); legs.push(g); });
  if (D.legs === 'skirt') { const sk = new THREE.CylinderGeometry(0.115, 0.2, 0.17, 24, 1, true); const p = sk.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const k = 1 + 0.06 * Math.cos(a * 12) * (p.getY(i) < 0 ? 1 : 0.2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } sk.computeVertexNormals(); const m = part(sk, new THREE.MeshStandardMaterial({ color: D.legC, roughness: 0.85, side: THREE.DoubleSide }), 0, 0.33, 0); body.add(m); }
  if (D.legs === 'skirtLong') { body.add(part(new THREE.CylinderGeometry(0.12, 0.17, 0.4, 24, 1, true), new THREE.MeshStandardMaterial({ color: D.legC, roughness: 0.9, side: THREE.DoubleSide }), 0, 0.22, 0)); }

  // torso
  const tw = D.chubby ? 1.12 : 1;
  const torso = part(new THREE.CylinderGeometry(0.1 * tw, 0.108 * tw, 0.25, 20), top, 0, 0.52, 0); body.add(torso);
  body.add(part(sph(0.1 * tw, 20, 10).scale(1, 0.45, 1), top, 0, 0.645, 0)); // shoulders
  body.add(part(sph(0.108 * tw, 20, 10).scale(1, 0.35, 1), D.legs === 'skirt' ? mat(D.legC) : D.legs === 'skirtLong' ? mat(D.legC) : legM, 0, 0.4, 0)); // hips
  if (D.innerC) body.add(part(new THREE.PlaneGeometry(0.075, 0.23), mat(D.innerC, 0.85), 0, 0.53, 0.1 * tw + 0.004)); // inner tee / blouse visible through an open shirt
  if (D.top === 'polo' || D.top === 'shirt' || D.top === 'blouse' || D.top === 'cardigan') { const col = part(new THREE.TorusGeometry(0.052, 0.014, 6, 16), D.collarC ? mat(D.collarC) : D.top === 'cardigan' ? mat(D.innerC) : top, 0, 0.66, 0.012); col.rotation.x = Math.PI / 2 - 0.25; body.add(col); }
  if (D.belt) body.add(part(new THREE.CylinderGeometry(0.11, 0.11, 0.022, 20), mat(D.belt, 0.5), 0, 0.42, 0));
  if (D.apron) { const ap = part(new THREE.PlaneGeometry(0.17, 0.34), new THREE.MeshStandardMaterial({ color: D.apron, roughness: 0.85, side: THREE.DoubleSide }), 0, 0.42, 0.112 * tw); body.add(ap); }
  // neck
  body.add(part(new THREE.CylinderGeometry(0.035, 0.04, 0.05, 10), skin, 0, 0.665, 0));

  // arms (pivot at the shoulder)
  const arms = [];
  [-1, 1].forEach(s => { const g = new THREE.Group(); g.position.set(s * (0.122 * tw), 0.625, 0); body.add(g);
    const sleeveLen = D.sleeve === 'long' ? 0.2 : D.sleeve === 'rolled' ? 0.12 : 0.07;
    g.add(part(cap(0.036, sleeveLen), D.top === 'cardigan' ? top : top, 0, -sleeveLen / 2 - 0.02, 0));
    if (D.sleeve === 'rolled') g.add(part(new THREE.TorusGeometry(0.036, 0.012, 6, 12).rotateX(Math.PI / 2), top, 0, -sleeveLen - 0.035, 0));
    if (D.sleeve !== 'long') g.add(part(cap(0.03, 0.2 - sleeveLen), skin, 0, -(sleeveLen + 0.2) / 2 - 0.04, 0));
    g.add(part(sph(0.036, 12, 10), skin, 0, -0.25, 0.004));
    if (D.watch && s > 0) g.add(part(new THREE.TorusGeometry(0.031, 0.008, 6, 12).rotateX(Math.PI / 2), mat('#c8c8cc', 0.3, { metalness: 0.8 }), 0, -0.215, 0));
    g.rotation.z = s * 0.08; arms.push(g); });

  // head
  const head = new THREE.Group(); head.position.set(0, HY, 0); head.scale.setScalar(HS); body.add(head);
  const skull = part(sph(R, 28, 22), skin); skull.scale.set(1.04, 0.96, 1); head.add(skull);
  // face painted from Jisha's art (a patch of sphere in front)
  if (FACES[id]) { const fg = new THREE.SphereGeometry(R * 1.012, 28, 22, Math.PI / 2 - 0.85, 1.7, Math.PI / 2 - 0.62, 1.42); const fm = new THREE.MeshStandardMaterial({ map: FACES[id], transparent: true, roughness: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const face = new THREE.Mesh(fg, fm); face.scale.set(1.04, 0.96, 1); face.position.y = -0.008; face.renderOrder = 2; head.add(face);
    if (D.hair === 'hijab') { face.scale.multiplyScalar(1.1); face.position.z = 0.0; } }
  if (D.hair !== 'hijab' && D.hair !== 'long' && D.hair !== 'longcurly') [-1, 1].forEach(s => head.add(part(sph(0.03, 10, 8).scale(0.6, 1, 0.8), skin, s * R * 1.02, -0.01, -0.005)));
  // hair styles
  const clump = (x, y, z, r) => head.add(part(sph(r, 12, 10), hairM, x, y, z));
  const capG = (len, tilt = 0.25) => { const c = part(new THREE.SphereGeometry(R * 1.07, 28, 18, 0, Math.PI * 2, 0, Math.PI * len), hairM, 0, 0.012, -0.014); c.rotation.x = -tilt; c.scale.set(1.04, 1, 1.02); head.add(c); return c; };
  const ring = (n, y, rr, r0, r1, front = true) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; if (!front && Math.sin(a) > 0.35) continue; clump(Math.cos(a) * rr, y, Math.sin(a) * rr * 0.95 - 0.01, r0 + Math.random() * (r1 - r0)); } };
  if (D.hair === 'curly' || D.hair === 'messy' || D.hair === 'longcurly') {
    capG(0.51, 0.57); ring(12, R * 0.62, R * 0.78, 0.045, 0.062); ring(8, R * 0.92, R * 0.42, 0.05, 0.065); clump(0, R * 1.02, -0.01, 0.07);
    ring(10, R * 0.15, R * 0.95, 0.042, 0.055, false); ring(8, -R * 0.25, R * 0.9, 0.04, 0.05, false);
    for (let i = 0; i < 5; i++) clump(-R * 0.55 + i * R * 0.27, R * 0.7 + Math.sin(i) * 0.01, R * 0.72, D.hair === 'curly' ? 0.038 : 0.034); // bangs
    if (D.hair === 'longcurly') { for (let i = 0; i < 26; i++) { const a = Math.PI * (0.05 + 0.9 * (i % 13) / 12) + Math.PI, y = -R * (0.3 + Math.floor(i / 13) * 0.7) - Math.random() * 0.03; clump(Math.cos(a) * R * 1.0, y, Math.sin(a) * R * 0.85 - 0.02, 0.048); } for (let i = 0; i < 6; i++) clump((i < 3 ? -1 : 1) * R * 1.05, -R * (0.2 + (i % 3) * 0.45), -0.03, 0.045); }
  } else if (D.hair === 'short') { capG(0.5, 0.57); ring(10, R * 0.55, R * 0.82, 0.04, 0.05); ring(6, R * 0.9, R * 0.4, 0.045, 0.055); for (let i = 0; i < 4; i++) clump(-R * 0.45 + i * R * 0.3, R * 0.72, R * 0.7, 0.032); }
  else if (D.hair === 'long') {
    capG(0.53, 0.55); for (let i = 0; i < 6; i++) clump(-R * 0.6 + i * R * 0.24, R * 0.72, R * 0.7, 0.033);
    const back = part(sph(1, 20, 16), hairM, 0, -0.13, -0.07); back.scale.set(R * 1.12, 0.26, 0.075); head.add(back);
    [-1, 1].forEach(s => { const st = part(cap(0.042, 0.22), hairM, s * R * 0.98, -0.13, 0.0); st.rotation.z = -s * 0.06; head.add(st); if (D.wavy) for (let k = 0; k < 3; k++) clump(s * R * (0.95 + (k % 2) * 0.08), -0.25 - k * 0.04, -0.01, 0.04); });
    if (D.wavy) for (let k = 0; k < 7; k++) clump(-R * 0.9 + k * R * 0.3, -0.36 + Math.sin(k * 2) * 0.015, -0.07, 0.045);
    if (D.clip) { const b = part(sph(0.02, 10, 8), mat('#f4ece0', 0.4), R * 0.7, R * 0.55, R * 0.62); b.scale.set(1.6, 0.8, 0.6); head.add(b); }
  } else if (D.hair === 'hijab') {
    const hj = part(sph(R * 1.1, 28, 22), hairM, 0, 0.005, -0.028); hj.scale.set(1.04, 1.02, 0.94); head.add(hj);
    const dr = new THREE.CylinderGeometry(R * 0.75, 0.21, 0.24, 28, 3, true); const p = dr.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0.05) { const a = Math.atan2(p.getZ(i), p.getX(i)); const pt = Math.pow(Math.abs(Math.sin(a)), 3); p.setY(i, y - pt * 0.09); } } dr.computeVertexNormals();
    const drm = part(dr, new THREE.MeshStandardMaterial({ color: D.hairC, roughness: 0.95, side: THREE.DoubleSide }), 0, -0.19, -0.01); drm.receiveShadow = false; head.add(drm);
  } else if (D.hair === 'peci') { capG(0.48, 0.6); const pc = part(new THREE.CylinderGeometry(R * 0.92, R * 0.95, 0.085, 24), mat('#1a1a1e', 0.5), 0, R * 0.82, -0.01); pc.rotation.x = -0.12; head.add(pc); }
  else if (D.hair === 'hat') { capG(0.5, 0.57); const hm = mat(D.hatC, 0.8); head.add(part(new THREE.CylinderGeometry(R * 1.75, R * 1.8, 0.012, 28), hm, 0, R * 0.62, 0)); head.add(part(new THREE.CylinderGeometry(R * 0.9, R * 1.02, 0.11, 24), hm, 0, R * 0.68 + 0.05, 0)); head.add(part(new THREE.CylinderGeometry(R * 1.03, R * 1.03, 0.022, 24), mat('#6a4a28', 0.6), 0, R * 0.7, 0)); }
  // glasses (3D frames over the painted ones)
  if (D.glasses) { const gm = mat('#16120f', 0.3); [-1, 1].forEach(s => { const r = part(new THREE.TorusGeometry(0.038, 0.0055, 6, 20), gm, s * 0.055, -0.005, R * 0.99); r.scale.set(1.1, 0.88, 1); head.add(r); const ax0 = s * 0.098, az0 = R * 0.93, ax1 = s * R * 1.04, az1 = 0; const L = Math.hypot(ax1 - ax0, az1 - az0); const arm = part(new THREE.BoxGeometry(0.006, 0.006, L), gm, (ax0 + ax1) / 2, 0.0, (az0 + az1) / 2); arm.rotation.y = Math.atan2(ax1 - ax0, az1 - az0); head.add(arm); }); head.add(part(new THREE.BoxGeometry(0.032, 0.006, 0.006), gm, 0, 0.005, R * 1.0)); }

  const H = D.h; root.scale.setScalar(H / 1.07);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.22, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.005; root.add(sh);

  [body, head, ...legs, ...arms].forEach(mergeGroup);
  const c = { root, body, head, legs, arms, kind: 'doll', id, height: H, t: Math.random() * 10 };
  c.update = (dt, yaw, camPos, moving, speed = 1, talking = false) => {
    c.t += dt; root.rotation.y = yaw;
    if (moving) { const ph = c.t * 9 * speed, sw = D.legs === 'skirtLong' ? 0.25 : 0.55;
      legs[0].rotation.x = Math.sin(ph) * sw; legs[1].rotation.x = -Math.sin(ph) * sw;
      arms[0].rotation.x = -Math.sin(ph) * 0.6; arms[1].rotation.x = Math.sin(ph) * 0.6;
      body.position.y = Math.abs(Math.cos(ph)) * 0.018; body.rotation.y = Math.sin(ph) * 0.06; head.rotation.set(0, 0, 0); }
    else { const k = Math.min(1, dt * 8); legs.forEach(l => l.rotation.x *= 1 - k); arms.forEach((a, i) => a.rotation.x = a.rotation.x * (1 - k) + Math.sin(c.t * 1.6 + i) * 0.03 * k);
      body.position.y = Math.sin(c.t * 2) * 0.003; body.rotation.y *= 1 - k; head.rotation.x = talking ? Math.sin(c.t * 6) * 0.08 : Math.sin(c.t * 0.9) * 0.02; head.rotation.z = Math.sin(c.t * 0.7) * 0.03; }
  };
  c.rightHand = arms[1];
  return c;
}
