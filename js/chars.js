// =====================================================================
//  CHARACTERS: blocky 3D chibi models built from simple boxes
//  (colors & outfits follow Jisha's reference art)
// =====================================================================
import * as THREE from 'three';

// ---------- shared toon look ----------
const grad = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 1; const x = c.getContext('2d');
  ['#6a6a6a', '#b4b4b4', '#ffffff', '#ffffff'].forEach((col, i) => { x.fillStyle = col; x.fillRect(i, 0, 1, 1); });
  const t = new THREE.CanvasTexture(c); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; })();
const matCache = new Map();
export function toon(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (matCache.has(key)) return matCache.get(key);
  const o = Object.assign({}, opts); delete o.gradientMap; const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.62, metalness: 0.05 }, o));
  matCache.set(key, m); return m;
}
export function texMat(canvas, opts = {}) {
  const t = new THREE.CanvasTexture(canvas); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial(Object.assign({ map: t, roughness: 0.75 }, opts));
}
export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; draw(x, w, h); return c; }
const R = (x, a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
export function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
}

// ---------- pattern textures for clothes ----------
function pattern(kind, base, alt, extra) {
  return canvas(32, 32, (x) => {
    R(x, 0, 0, 32, 32, base);
    if (kind === 'plaid') { for (let i = 0; i < 32; i += 8) { R(x, i, 0, 4, 32, alt); R(x, 0, i, 32, 4, alt); } for (let i = 0; i < 32; i += 8) for (let j = 0; j < 32; j += 8) R(x, i, j, 4, 4, extra || '#1d2340'); }
    if (kind === 'palm') { for (let k = 0; k < 6; k++) { const px = (k * 11) % 28 + 2, py = (k * 7) % 26 + 3; R(x, px, py, 1, 5, alt); R(x, px - 2, py, 5, 1, alt); R(x, px - 3, py + 1, 2, 1, alt); R(x, px + 2, py + 1, 2, 1, alt); } }
    if (kind === 'floral') { for (let k = 0; k < 10; k++) { const px = (k * 13) % 30, py = (k * 9) % 30; R(x, px, py, 3, 3, alt); R(x, px + 1, py + 1, 1, 1, extra || '#fff'); } }
    if (kind === 'knit') { for (let j = 0; j < 32; j += 4) for (let i = (j / 4) % 2 * 2; i < 32; i += 4) R(x, i, j, 2, 2, alt); }
    if (kind === 'batik') { for (let j = 0; j < 32; j += 6) for (let i = 0; i < 32; i += 6) { R(x, i + 1, j + 2, 4, 1, alt); R(x, i + 2, j + 1, 1, 3, alt); } }
    if (kind === 'tabby') { for (let j = 0; j < 32; j += 5) R(x, 0, j, 32, 2, alt); }
  });
}
// shirt front: optional buttons, open overshirt, apron
function shirtFront(spec) {
  const s = spec.shirt;
  return canvas(32, 32, (x) => {
    x.drawImage(pattern(s.pat || 'plain', s.col, s.alt || s.col, s.extra), 0, 0);
    if (s.open) { R(x, 11, 0, 10, 32, s.inner); }
    if (s.buttons) for (let i = 0; i < 3; i++) R(x, 15, 3 + i * 5, 2, 2, s.buttons);
    if (s.collar) { R(x, 9, 0, 5, 3, s.collar); R(x, 18, 0, 5, 3, s.collar); }
    if (s.necklace) for (let i = 0; i < 7; i++) R(x, 9 + i * 2, 2 + Math.round(Math.sin(i / 6 * Math.PI) * 2), 2, 2, '#f4f1ea');
    if (spec.apron) { R(x, 4, 6, 24, 26, spec.apron); R(x, 6, 0, 3, 7, spec.apron); R(x, 23, 0, 3, 7, spec.apron); R(x, 10, 20, 12, 7, '#00000033');
      if (spec.apronLogo === 'cup') { R(x, 12, 11, 7, 5, '#e9d3b0'); R(x, 19, 12, 2, 3, '#e9d3b0'); }
      if (spec.apronLogo === 'mountain') { for (let i = 0; i < 6; i++) { R(x, 9 + i, 15 - i, 1, 1, '#f4ead8'); R(x, 22 - i, 15 - i, 1, 1, '#f4ead8'); } R(x, 9, 15, 14, 1, '#f4ead8'); } }
  });
}

// ---------- faces ----------
function faceTex(spec) {
  return canvas(32, 32, (x) => {
    R(x, 0, 0, 32, 32, spec.skin);
    if (spec.hijab) { R(x, 0, 0, 32, 7, spec.hijab); R(x, 0, 0, 4, 32, spec.hijab); R(x, 28, 0, 4, 32, spec.hijab); R(x, 4, 7, 24, 1, '#00000022'); }
    else if (spec.hair && !spec.cap) { R(x, 0, 0, 32, spec.fringe || 6, spec.hair); if (spec.fringeTuft) { R(x, 6, 6, 5, 2, spec.hair); R(x, 18, 6, 6, 1, spec.hair); } }
    if (spec.cap) { R(x, 0, 0, 32, 5, spec.capCol); R(x, 0, 5, 32, 2, spec.hair); }
    const ey = 15;
    // brows
    R(x, 7, ey - 4, 6, 1, spec.brow || '#3a2a22'); R(x, 19, ey - 4, 6, 1, spec.brow || '#3a2a22');
    // eyes
    [8, 20].forEach(ex => { R(x, ex, ey - 1, 4, 5, '#2b1d1a'); R(x, ex + 1, ey, 2, 3, spec.eye || '#5a3a2a'); R(x, ex, ey - 1, 1, 1, '#ffffff'); R(x, ex + 2, ey, 1, 1, '#ffffff'); });
    // blush
    R(x, 5, ey + 5, 4, 2, '#f2a0a0aa'); R(x, 23, ey + 5, 4, 2, '#f2a0a0aa');
    // mouth
    R(x, 13, 24, 6, 1, '#7a3a3a'); R(x, 12, 23, 1, 1, '#7a3a3a'); R(x, 19, 23, 1, 1, '#7a3a3a');
    if (spec.lips) R(x, 13, 24, 6, 1, spec.lips);
    if (spec.beard) { R(x, 10, 22, 12, 2, spec.hair); R(x, 12, 25, 8, 6, spec.hair); R(x, 13, 24, 6, 1, '#7a3a3a'); }
    if (spec.glasses) { const g = spec.glasses; [6, 18].forEach(gx => { R(x, gx, ey - 3, 8, 1, g); R(x, gx, ey + 5, 8, 1, g); R(x, gx, ey - 3, 1, 9, g); R(x, gx + 7, ey - 3, 1, 9, g); }); R(x, 14, ey, 4, 1, g); }
  });
}

// ---------- character specs (from Jisha's reference images) ----------
const SKIN = '#f1c7a3', SKIN2 = '#e8b48e';
export const SPECS = {
  yaffi:  { skin: SKIN, hair: '#1b1716', curly: true, glasses: '#7d7d86', shirt: { col: '#f6f4ef', buttons: '#c9c3b8', collar: '#e6e1d6' }, pants: '#26211f', shoes: '#f2efe8' },
  mama:   { skin: SKIN, hijab: '#e9c3a8', drape: true, shirt: { col: '#f3e8da', pat: 'floral', alt: '#cdb39a', extra: '#e9dccb' }, pants: '#f1e6d6', shoes: '#f1e6d6', lips: '#c0606a' },
  papa:   { skin: SKIN2, hair: '#3a3a3e', shirt: { col: '#7f8670', buttons: '#5b604f', collar: '#6c7260' }, pants: '#26211f', shoes: '#e9e6df' },
  ean:    { skin: SKIN, hair: '#2a1e1a', messy: true, glasses: '#1d1b1b', shirt: { col: '#f1ead8', open: true, inner: '#ffffff' }, pants: '#26211f', shoes: '#f2efe8' },
  lia:    { skin: SKIN, hair: '#3d2a22', long: true, fringe: 4, shirt: { col: '#f2e2d4', pat: 'floral', alt: '#dc8b98', extra: '#f7d0d8', open: true, inner: '#3a2a26' }, pants: '#4a2f26', shoes: '#efe5d8', lips: '#c0606a' },
  fathur: { skin: SKIN2, hair: '#2a1e1a', shirt: { col: '#6a3b2c', pat: 'palm', alt: '#d9b38a', buttons: '#d9b38a' }, pants: '#26211f', shoes: '#ece7df' },
  jisha:  { skin: SKIN, hijab: '#a8958c', drape: true, shirt: { col: '#1f1a1b', pat: 'knit', alt: '#2c2526', necklace: true }, pants: '#1f1a1b', skirt: true, shoes: '#1a1617', lips: '#c0606a' },
  farhan: { skin: SKIN, hair: '#2e211c', wavy: true, shirt: { col: '#231d1e', buttons: '#3a3233' }, pants: '#26211f', shoes: '#f2efe8' },
  baba:   { skin: SKIN2, hair: '#111113', shirt: { col: '#f2f2f2', pat: 'plaid', alt: '#2c3566', extra: '#1d2340', open: true, inner: '#161314' }, pants: '#232534', shoes: '#f2efe8' },
  eja:    { skin: SKIN, hair: '#141212', mane: true, beard: true, glasses: '#8a8a92', shirt: { col: '#f4f2ee', buttons: '#cfc9bf' }, pants: '#26211f', shoes: '#f2efe8' },
  pakrt:  { skin: SKIN2, hair: '#3a3a3e', cap: true, capCol: '#1a1a1e', shirt: { col: '#a0662e', pat: 'batik', alt: '#e3b25e', buttons: '#5a3a1a' }, pants: '#26211f', shoes: '#e9e6df' },
  imas:   { skin: SKIN, hijab: '#e3cfb0', drape: true, shirt: { col: '#7a4a28', pat: 'batik', alt: '#c99555' }, apron: '#5a3622', apronLogo: 'mountain', pants: '#2e211c', skirt: true, shoes: '#efe2cc' },
  barista:{ skin: SKIN, hair: '#3a2820', curly: true, shirt: { col: '#f4f1ea', buttons: '#cfc9bf' }, apron: '#5e3a26', apronLogo: 'cup', pants: '#26211f', shoes: '#f2efe8' },
  nurse:  { skin: SKIN, hijab: '#ffffff', drape: true, shirt: { col: '#f6b3c8' }, pants: '#f6b3c8', shoes: '#ffffff' },
  clerk:  { skin: SKIN2, hair: '#111113', shirt: { col: '#3e6fc4', buttons: '#2a4f93' }, pants: '#26211f', shoes: '#f2efe8' },
  elder:  { skin: SKIN2, hair: '#eeeeee', shirt: { col: '#d8cdb5', buttons: '#a99c80' }, pants: '#6e5a42', skirt: true, shoes: '#6b4a30', beardWhite: true },
  fisher: { skin: SKIN2, hair: '#2e211c', hat: '#d9b36b', shirt: { col: '#e6be3c', buttons: '#b88f1e' }, pants: '#3a3a44', shoes: '#6b4a30' }
};
export const NAMES = { yaffi: 'Yaffi', mama: 'Mama', papa: 'Papa', ean: 'Ean', lia: 'Kak Lia', fathur: 'Bang Fathur', jisha: 'Jisha', farhan: 'Farhan', baba: 'Baba', eja: 'Bang Eja',
  pakrt: 'Pak RT', imas: 'Ceu Imas', barista: 'Barista', nurse: 'Nurse Rini', clerk: 'Shopkeeper Budi', elder: 'Grandpa Tick', fisher: 'Uncle Ujang' };

// ---------- human builder ----------
export function makeHuman(id) {
  const s = SPECS[id];
  const root = new THREE.Group(); root.name = id;
  const skin = toon(s.skin), pants = toon(s.pants), shoes = toon(s.shoes);
  const shirtSide = texMat(pattern(s.shirt.pat || 'plain', s.shirt.col, s.shirt.alt || s.shirt.col, s.shirt.extra));
  const shirtF = texMat(shirtFront(s));
  // legs (pivot at hip)
  const mkLeg = (sx) => { const g = new THREE.Group(); g.position.set(sx, 0.5, 0);
    const legW = s.skirt ? 0.22 : 0.19;
    g.add(box(legW, 0.42, 0.22, pants, 0, -0.21, 0)); g.add(box(0.21, 0.1, 0.27, shoes, 0, -0.45, 0.03)); return g; };
  const legL = mkLeg(-0.12), legR = mkLeg(0.12);
  const body = new THREE.Group(); body.position.y = 0.5;
  const torso = box(0.52, 0.56, 0.32, [shirtSide, shirtSide, shirtSide, shirtSide, shirtF, shirtSide], 0, 0.28, 0); body.add(torso);
  if (s.skirt) body.add(box(0.5, 0.36, 0.34, pants, 0, -0.12, 0));
  if (s.apron) { const ap = toon(s.apron); body.add(box(0.06, 0.06, 0.34, ap, 0, 0.3, -0.02)); }
  // arms (pivot at shoulder)
  const mkArm = (sx) => { const g = new THREE.Group(); g.position.set(sx, 0.52, 0);
    g.add(box(0.15, 0.36, 0.17, shirtSide, 0, -0.16, 0)); g.add(box(0.13, 0.13, 0.15, skin, 0, -0.4, 0)); return g; };
  const armL = mkArm(-0.34), armR = mkArm(0.34);
  body.add(armL, armR);
  // head
  const head = new THREE.Group(); head.position.y = 0.56;
  const hairMat = toon(s.hair || s.hijab || '#222');
  const faceM = texMat(faceTex(s));
  const sideM = s.hijab ? toon(s.hijab) : skin;
  const topM = s.hijab ? toon(s.hijab) : hairMat;
  const backM = s.hijab ? toon(s.hijab) : hairMat;
  head.add(box(0.6, 0.56, 0.54, [sideM, sideM, topM, skin, faceM, backM], 0, 0.3, 0));
  if (!s.hijab) {
    if (s.cap) head.add(box(0.5, 0.16, 0.46, toon(s.capCol), 0, 0.64, 0));
    else head.add(box(0.64, 0.14, 0.58, hairMat, 0, 0.6, -0.01));
    head.add(box(0.64, 0.4, 0.1, hairMat, 0, 0.38, -0.27));          // back of hair
    head.add(box(0.06, 0.3, 0.4, hairMat, -0.31, 0.42, -0.05)); head.add(box(0.06, 0.3, 0.4, hairMat, 0.31, 0.42, -0.05));
    const bumps = (n, r, yy, sz) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; head.add(box(sz, sz, sz, hairMat, Math.cos(a) * r, yy + (i % 2) * 0.05, Math.sin(a) * r * 0.9 - 0.04)); } };
    if (s.curly) { bumps(10, 0.28, 0.66, 0.17); bumps(6, 0.18, 0.74, 0.14); }
    if (s.messy) { bumps(8, 0.26, 0.66, 0.14); }
    if (s.wavy) { bumps(8, 0.3, 0.6, 0.15); }
    if (s.long) { head.add(box(0.66, 0.85, 0.12, hairMat, 0, 0.05, -0.29)); head.add(box(0.1, 0.7, 0.22, hairMat, -0.33, 0.12, 0.08)); head.add(box(0.1, 0.7, 0.22, hairMat, 0.33, 0.12, 0.08)); }
    if (s.mane) { for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 1.6 + Math.PI * 0.7; const yy = 0.1 + (i % 6) * 0.13; head.add(box(0.2, 0.2, 0.2, hairMat, Math.cos(a) * 0.36, yy, Math.sin(a) * 0.3 - 0.06)); }
      head.add(box(0.74, 1.0, 0.18, hairMat, 0, -0.05, -0.3)); bumps(10, 0.3, 0.66, 0.18); }
    if (s.beardWhite) head.add(box(0.36, 0.14, 0.06, toon('#eeeeee'), 0, 0.08, 0.28));
    if (s.hat) { const h = toon(s.hat); head.add(box(0.95, 0.05, 0.95, h, 0, 0.66, 0)); head.add(box(0.5, 0.22, 0.5, h, 0, 0.78, 0)); head.add(box(0.52, 0.05, 0.52, toon('#b0463a'), 0, 0.7, 0)); }
  } else {
    head.add(box(0.66, 0.14, 0.6, toon(s.hijab), 0, 0.6, -0.01));
    if (s.drape) { const hj = toon(s.hijab); body.add(box(0.6, 0.3, 0.38, hj, 0, 0.5, 0.0)); body.add(box(0.36, 0.22, 0.06, hj, 0, 0.34, 0.18)); }
  }
  body.add(head);
  root.add(legL, legR, body);
  // something to hold (gun / plate)
  const hand = new THREE.Group(); hand.position.set(0, -0.42, 0.06); armR.add(hand);
  return { root, body, head, armL, armR, legL, legR, hand, id, height: 1.75, kind: 'human' };
}

// ---------- Cela the cat ----------
// smooth fur / scale textures
function furTex(base, stripe, S = 256) { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 9; i++) { const y = i * S / 9 + Math.random() * 8; x.strokeStyle = stripe; x.globalAlpha = 0.55; x.lineWidth = 7 + Math.random() * 6; x.beginPath(); x.moveTo(0, y); for (let k = 1; k <= 8; k++) x.lineTo(k * S / 8, y + Math.sin(k * 1.3 + i) * 10); x.stroke(); }
  x.globalAlpha = 1; for (let i = 0; i < 9000; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)'; x.fillRect(Math.random() * S, Math.random() * S, 1, 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
const sm = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
function makeCat() {
  const root = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ map: furTex('#8f7f6c', '#4e4032'), roughness: 0.95 }); const furL = new THREE.MeshStandardMaterial({ color: '#e8dccb', roughness: 0.95 });
  const body = new THREE.Group(); body.position.y = 0.26;
  const torso = sm(new THREE.CapsuleGeometry(0.14, 0.3, 6, 14), fur); torso.rotation.x = Math.PI / 2; torso.scale.set(1, 1, 0.95); body.add(torso);
  const chest = sm(new THREE.SphereGeometry(0.1, 12, 10), furL, 0, -0.04, 0.2); chest.scale.set(1, 1.1, 0.8); body.add(chest);
  const head = new THREE.Group(); head.position.set(0, 0.17, 0.27);
  head.add(sm(new THREE.SphereGeometry(0.13, 18, 14), fur)).scale.set(1.05, 0.92, 0.95);
  const muzzle = sm(new THREE.SphereGeometry(0.06, 12, 10), furL, 0, -0.04, 0.1); muzzle.scale.set(1.2, 0.8, 0.8); head.add(muzzle);
  head.add(sm(new THREE.SphereGeometry(0.016, 8, 6), new THREE.MeshStandardMaterial({ color: '#e0808f', roughness: 0.5 }), 0, -0.015, 0.145));
  const eyeM = new THREE.MeshPhysicalMaterial({ color: '#7fae3a', roughness: 0.1, clearcoat: 1 }), pupil = new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.2 });
  [-0.05, 0.05].forEach(ex => { head.add(sm(new THREE.SphereGeometry(0.026, 12, 10), eyeM, ex, 0.03, 0.105)); const pp = sm(new THREE.SphereGeometry(0.012, 8, 6), pupil, ex, 0.03, 0.128); pp.scale.set(0.6, 1.4, 0.6); head.add(pp); });
  [-0.075, 0.075].forEach(ex => { const e = sm(new THREE.ConeGeometry(0.05, 0.1, 4), fur, ex, 0.12, -0.01); e.rotation.z = -ex * 3; e.scale.z = 0.5; head.add(e); const inner = sm(new THREE.ConeGeometry(0.03, 0.07, 4), new THREE.MeshStandardMaterial({ color: '#d89aa4' }), ex, 0.115, 0.012); inner.rotation.z = -ex * 3; inner.scale.z = 0.3; head.add(inner); });
  // whiskers
  const wm = new THREE.LineBasicMaterial({ color: '#f4f0e8' }); [-1, 1].forEach(sg => { for (let k = 0; k < 3; k++) head.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(sg * 0.04, -0.04 + k * 0.012, 0.13), new THREE.Vector3(sg * 0.17, -0.05 + k * 0.025, 0.1)]), wm)); });
  body.add(head);
  const tail = new THREE.Group(); tail.position.set(0, 0.06, -0.28);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.1, -0.12), new THREE.Vector3(0, 0.28, -0.16), new THREE.Vector3(0, 0.38, -0.08)]);
  tail.add(sm(new THREE.TubeGeometry(curve, 16, 0.028, 8), fur)); body.add(tail);
  const legs = []; [[-0.08, 0.16], [0.08, 0.16], [-0.08, -0.17], [0.08, -0.17]].forEach(([x, z]) => { const l = new THREE.Group(); l.position.set(x, -0.04, z); l.add(sm(new THREE.CapsuleGeometry(0.035, 0.14, 4, 8), fur, 0, -0.1, 0)); l.add(sm(new THREE.SphereGeometry(0.038, 8, 6), furL, 0, -0.2, 0.015)); body.add(l); legs.push(l); });
  root.add(body);
  return { root, body, head, tail, legs, id: 'cela', height: 0.7, kind: 'cat' };
}

// ---------- Boo the ghost ----------
function makeGhost() {
  const root = new THREE.Group(); const body = new THREE.Group(); body.position.y = 0.9;
  const white = toon('#e3f6f0');
  const face = texMat(canvas(16, 16, (x) => { R(x, 0, 0, 16, 16, '#e3f6f0'); R(x, 3, 5, 3, 4, '#2b1d3a'); R(x, 10, 5, 3, 4, '#2b1d3a'); R(x, 4, 5, 1, 1, '#fff'); R(x, 11, 5, 1, 1, '#fff'); R(x, 5, 11, 6, 1, '#2b1d3a'); R(x, 7, 12, 2, 1, '#ff7f9a'); R(x, 2, 10, 2, 1, '#ffb0c0'); R(x, 12, 10, 2, 1, '#ffb0c0'); }));
  body.add(box(0.8, 0.8, 0.7, [white, white, white, white, face, white], 0, 0, 0));
  for (let i = 0; i < 4; i++) body.add(box(0.18, 0.2, 0.7, white, -0.3 + i * 0.2, -0.48 - (i % 2) * 0.06, 0));
  body.add(box(0.5, 0.14, 0.5, toon('#ff9a3a'), 0, 0.46, 0));
  const prop = new THREE.Group(); prop.position.y = 0.6; prop.add(box(0.5, 0.03, 0.08, toon('#58c8ff'), 0, 0, 0)); prop.add(box(0.04, 0.1, 0.04, toon('#555'), 0, -0.05, 0)); body.add(prop);
  root.add(body);
  return { root, body, prop, id: 'ghost', height: 1.5, kind: 'ghost' };
}

// ---------- Kronodra the time dragon (rideable) ----------
function scaleTex(base, dark) { const S = 256; const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, S, S);
  for (let j = 0; j < 17; j++) for (let i = 0; i < 17; i++) { const cx = i * 16 + (j % 2) * 8, cy = j * 16; const g = x.createRadialGradient(cx, cy - 4, 1, cx, cy, 11); g.addColorStop(0, 'rgba(255,240,200,0.35)'); g.addColorStop(0.7, 'rgba(0,0,0,0)'); g.addColorStop(1, dark); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, 10, 0, Math.PI); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; }
function makeDragon() {
  const root = new THREE.Group(); const body = new THREE.Group(); body.position.y = 1.0;
  const hide = new THREE.MeshPhysicalMaterial({ map: scaleTex('#c08a40', 'rgba(70,40,10,0.7)'), roughness: 0.45, metalness: 0.35, clearcoat: 0.4, sheen: 0.5, sheenColor: new THREE.Color('#ffd28a') });
  const belly = new THREE.MeshStandardMaterial({ color: '#f0d49a', roughness: 0.7 }); const horn = new THREE.MeshStandardMaterial({ color: '#f4ecd8', roughness: 0.4 });
  const wingM = new THREE.MeshStandardMaterial({ color: '#3f8a62', roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }); const boneM = new THREE.MeshStandardMaterial({ color: '#7a5a30', roughness: 0.5 });
  const torso = sm(new THREE.SphereGeometry(0.75, 24, 18), hide); torso.scale.set(0.95, 0.8, 1.35); body.add(torso);
  const bel = sm(new THREE.SphereGeometry(0.66, 20, 14), belly, 0, -0.14, 0.06); bel.scale.set(0.85, 0.72, 1.28); body.add(bel);
  const neck = new THREE.Group(); neck.position.set(0, 0.35, 0.85);
  const nk = sm(new THREE.CapsuleGeometry(0.26, 0.7, 6, 14), hide, 0, 0.35, 0.12); nk.rotation.x = 0.45; neck.add(nk); body.add(neck);
  const head = new THREE.Group(); head.position.set(0, 0.85, 0.42);
  const skull = sm(new THREE.SphereGeometry(0.36, 20, 16), hide); skull.scale.set(1, 0.85, 1.1); head.add(skull);
  const snout = sm(new THREE.CapsuleGeometry(0.2, 0.32, 6, 12), hide, 0, -0.08, 0.38); snout.rotation.x = Math.PI / 2; snout.scale.set(1.05, 0.8, 1); head.add(snout);
  const eyeM = new THREE.MeshPhysicalMaterial({ color: '#ffd23a', emissive: '#a06000', emissiveIntensity: 0.6, roughness: 0.1, clearcoat: 1 });
  [-0.2, 0.2].forEach(ex => { head.add(sm(new THREE.SphereGeometry(0.07, 12, 10), eyeM, ex, 0.07, 0.24)); const pp = sm(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshStandardMaterial({ color: '#111' }), ex * 1.08, 0.07, 0.3); pp.scale.set(0.5, 1.4, 0.5); head.add(pp);
    const h = sm(new THREE.ConeGeometry(0.07, 0.5, 10), horn, ex * 1.1, 0.35, -0.2); h.rotation.x = -0.8; head.add(h); });
  [-0.07, 0.07].forEach(ex => head.add(sm(new THREE.SphereGeometry(0.025, 6, 6), new THREE.MeshStandardMaterial({ color: '#3a2010' }), ex, 0.0, 0.62)));
  neck.add(head);
  const wing = (sg) => { const w = new THREE.Group(); w.position.set(sg * 0.55, 0.35, 0.15); const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(sg * 2.3, 0.5); sh.quadraticCurveTo(sg * 2.0, -0.2, sg * 1.7, -0.7); sh.quadraticCurveTo(sg * 1.3, -0.35, sg * 1.0, -0.8); sh.quadraticCurveTo(sg * 0.6, -0.4, 0, -0.6); sh.lineTo(0, 0);
    const mem = sm(new THREE.ShapeGeometry(sh, 12), wingM); mem.rotation.x = -Math.PI / 2; w.add(mem); [[2.3, 0.5], [1.7, -0.7], [1.0, -0.8]].forEach(([a, b]) => { const L = Math.hypot(a, b); const bn = sm(new THREE.CylinderGeometry(0.03, 0.05, L, 6), boneM); bn.rotation.z = Math.PI / 2; bn.rotation.y = Math.atan2(b, a * 1) * (sg > 0 ? 1 : -1); bn.position.set(sg * a / 2, 0.02, -b / 2); w.add(bn); }); return w; };
  const wingL = wing(-1), wingR = wing(1); body.add(wingL, wingR);
  const tail = new THREE.Group(); tail.position.set(0, -0.05, -0.95); for (let i = 0; i < 6; i++) { const r = 0.3 - i * 0.045; tail.add(sm(new THREE.SphereGeometry(r, 14, 10), hide, 0, -0.05 * i, -0.32 * i)); }
  const tip = sm(new THREE.ConeGeometry(0.12, 0.35, 4), horn, 0, -0.32, -2.0); tip.rotation.x = -Math.PI / 2; tail.add(tip); body.add(tail);
  const legs = []; [[-0.45, 0.55], [0.45, 0.55], [-0.45, -0.55], [0.45, -0.55]].forEach(([x, z]) => { const l = new THREE.Group(); l.position.set(x, -0.35, z); l.add(sm(new THREE.CapsuleGeometry(0.17, 0.35, 4, 10), hide, 0, -0.25, 0)); l.add(sm(new THREE.SphereGeometry(0.2, 10, 8), hide, 0, -0.55, 0.08)).scale.set(1, 0.6, 1.3); body.add(l); legs.push(l); });
  const saddle = sm(new THREE.CylinderGeometry(0.38, 0.42, 0.14, 18), new THREE.MeshStandardMaterial({ color: '#8a2a22', roughness: 0.6 }), 0, 0.62, -0.15); saddle.scale.z = 1.2; body.add(saddle);
  root.add(body);
  return { root, body, neck, head, wingL, wingR, tail, legs, id: 'dragon', height: 3.0, kind: 'dragon', seatY: 1.75 };
}

// ---------- Commander Gardatron ----------
function makeRobot() {
  const root = new THREE.Group(); const body = new THREE.Group(); body.position.y = 1.1;
  const teal = toon('#2a9a8f'), tealD = toon('#1d6e66'), gold = toon('#f0b43a'), gray = toon('#aab2bf'), cape = toon('#6e3c96');
  const legL = new THREE.Group(); legL.position.set(-0.28, 0, 0); legL.add(box(0.32, 1.0, 0.36, gray, 0, -0.5, 0)); legL.add(box(0.4, 0.2, 0.5, tealD, 0, -1.0, 0.05));
  const legR = new THREE.Group(); legR.position.set(0.28, 0, 0); legR.add(box(0.32, 1.0, 0.36, gray, 0, -0.5, 0)); legR.add(box(0.4, 0.2, 0.5, tealD, 0, -1.0, 0.05));
  const chest = texMat(canvas(32, 32, (x) => { R(x, 0, 0, 32, 32, '#2a9a8f'); R(x, 7, 8, 18, 12, '#1f2a3a'); ['#5ae6ff', '#5ae6ff', '#ffe05a', '#ff7a5a'].forEach((c, i) => R(x, 9 + i * 4, 11, 3, 6, c)); R(x, 0, 26, 32, 6, '#1d6e66'); }));
  body.add(box(1.0, 1.0, 0.6, [teal, teal, teal, teal, chest, teal], 0, 0.5, 0));
  body.add(box(0.45, 0.4, 0.5, gold, -0.7, 0.85, 0)); body.add(box(0.45, 0.4, 0.5, gold, 0.7, 0.85, 0));
  const armL = new THREE.Group(); armL.position.set(-0.72, 0.7, 0); armL.add(box(0.26, 0.75, 0.3, gray, 0, -0.4, 0)); armL.add(box(0.32, 0.25, 0.34, tealD, 0, -0.85, 0));
  const armR = new THREE.Group(); armR.position.set(0.72, 0.7, 0); armR.add(box(0.26, 0.75, 0.3, gray, 0, -0.4, 0)); armR.add(box(0.32, 0.25, 0.34, tealD, 0, -0.85, 0));
  body.add(armL, armR);
  const head = new THREE.Group(); head.position.y = 1.25;
  head.add(box(0.7, 0.55, 0.6, teal, 0, 0, 0));
  head.add(box(0.56, 0.16, 0.05, new THREE.MeshBasicMaterial({ color: '#ffe46a' }), 0, 0.02, 0.31));
  head.add(box(0.05, 0.4, 0.05, gray, 0, 0.45, 0)); head.add(box(0.12, 0.12, 0.12, new THREE.MeshBasicMaterial({ color: '#ff5d73' }), 0, 0.68, 0));
  head.add(box(0.1, 0.36, 0.3, gold, -0.4, 0, 0)); head.add(box(0.1, 0.36, 0.3, gold, 0.4, 0, 0));
  body.add(head);
  const capeM = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.05), cape); capeM.position.set(0, 0.1, -0.36); capeM.castShadow = true; body.add(capeM);
  root.add(legL, legR, body);
  return { root, body, head, armL, armR, legL, legR, cape: capeM, id: 'robot', height: 3.1, kind: 'robot' };
}

// ---------- small flying drone ----------
function makeDrone() {
  const root = new THREE.Group(); const body = new THREE.Group(); body.position.y = 1.3;
  const face = texMat(canvas(16, 16, (x) => { R(x, 0, 0, 16, 16, '#c0c8d6'); R(x, 2, 5, 12, 6, '#1f2a3a'); R(x, 4, 7, 2, 2, '#58c8ff'); R(x, 10, 7, 2, 2, '#58c8ff'); }));
  const g = toon('#c0c8d6'); body.add(box(0.5, 0.45, 0.45, [g, g, g, g, face, g], 0, 0, 0));
  const prop = new THREE.Group(); prop.position.y = 0.32; prop.add(box(0.6, 0.03, 0.08, toon('#555'), 0, 0, 0)); body.add(prop);
  root.add(body); return { root, body, prop, id: 'drone', height: 1.7, kind: 'drone' };
}

// ---------- enemies ----------
export function makeGlitch() {
  const root = new THREE.Group(); const body = new THREE.Group(); body.position.y = 0.6;
  const face = texMat(canvas(16, 16, (x) => { R(x, 0, 0, 16, 16, '#6a2fb0'); R(x, 2, 4, 4, 4, '#ff3d6e'); R(x, 10, 4, 4, 4, '#ff3d6e'); R(x, 3, 5, 1, 1, '#fff'); R(x, 11, 5, 1, 1, '#fff'); for (let i = 0; i < 5; i++) R(x, 3 + i * 2, 11 + (i % 2), 2, 2, '#1a0f2a'); }), { emissive: '#2a0a4a' });
  const m = toon('#6a2fb0', { emissive: '#2a0a4a' });
  body.add(box(0.8, 0.8, 0.8, [m, m, m, m, face, m], 0, 0, 0));
  const bits = []; for (let i = 0; i < 5; i++) { const b = box(0.2, 0.2, 0.2, new THREE.MeshBasicMaterial({ color: i % 2 ? '#3dfff2' : '#ff3dce' }), 0, 0, 0); body.add(b); bits.push(b); }
  root.add(body); return { root, body, bits, kind: 'glitch', height: 1.2 };
}
export function makeBadBot() {
  const root = new THREE.Group(); const body = new THREE.Group(); body.position.y = 0.55;
  const red = toon('#c94a4a'), gray = toon('#8d96a8');
  const face = texMat(canvas(16, 16, (x) => { R(x, 0, 0, 16, 16, '#c94a4a'); R(x, 2, 5, 12, 5, '#1f2a3a'); R(x, 3, 6, 4, 2, '#ffde3a'); R(x, 9, 6, 4, 2, '#ffde3a'); R(x, 3, 5, 4, 1, '#1f2a3a'); R(x, 4, 11, 8, 2, '#8d96a8'); }));
  body.add(box(0.7, 0.6, 0.6, [red, red, red, red, face, red], 0, 0.1, 0));
  body.add(box(0.06, 0.3, 0.06, gray, 0.2, 0.55, 0)); body.add(box(0.12, 0.12, 0.12, new THREE.MeshBasicMaterial({ color: '#ffde3a' }), 0.2, 0.72, 0));
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 10), toon('#2b2b33')); wheel.rotation.z = Math.PI / 2; wheel.position.y = -0.33; body.add(wheel);
  root.add(body); return { root, body, kind: 'badbot', height: 1.1 };
}

// ---------- vehicles ----------
export function makeKart() {
  const root = new THREE.Group(); const red = toon('#e0453f'), dark = toon('#2b2b33'), white = toon('#f4f1ea');
  root.add(box(1.1, 0.25, 1.8, red, 0, 0.35, 0)); root.add(box(0.9, 0.3, 0.5, red, 0, 0.55, -0.55)); root.add(box(0.6, 0.35, 0.12, dark, 0, 0.7, -0.35));
  root.add(box(1.0, 0.08, 0.3, white, 0, 0.5, 0.85));
  const wheels = []; [[-0.6, 0.6], [0.6, 0.6], [-0.6, -0.6], [0.6, -0.6]].forEach(([x, z]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.2, 12), dark); w.rotation.z = Math.PI / 2; w.position.set(x, 0.25, z); w.castShadow = true; root.add(w); wheels.push(w); });
  const steer = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 6, 12), dark); steer.position.set(0, 0.75, 0.35); steer.rotation.x = -0.9; root.add(steer);
  root.add(box(0.3, 0.3, 0.05, white, 0, 0.65, 0.92));
  return { root, wheels, seatY: 0.45, seatZ: -0.15 };
}
export function makeHoverboard() {
  const root = new THREE.Group();
  root.add(box(0.7, 0.08, 1.5, toon('#3f5aa8'), 0, 0.3, 0)); root.add(box(0.5, 0.02, 1.2, toon('#f0b43a'), 0, 0.35, 0));
  const glow = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 1.3), new THREE.MeshBasicMaterial({ color: '#58c8ff' })); glow.position.y = 0.24; root.add(glow);
  return { root, glow };
}

// ---------- items held ----------
export function makeBlaster(kind) {
  const g = new THREE.Group();
  if (kind === 'confetti') { g.add(box(0.12, 0.14, 0.4, toon('#ff8fa3'), 0, 0, 0.18)); g.add(box(0.16, 0.16, 0.12, toon('#ffd98a'), 0, 0, 0.42)); g.add(box(0.08, 0.16, 0.08, toon('#7cc46b'), 0, -0.1, 0.05)); }
  else { g.add(box(0.12, 0.14, 0.42, toon('#3f8ce0'), 0, 0, 0.18)); g.add(box(0.18, 0.18, 0.16, toon('#9fe0ff', { transparent: true, opacity: 0.85 }), 0, 0.14, 0.1)); g.add(box(0.06, 0.06, 0.14, toon('#f0b43a'), 0, 0, 0.44)); }
  return g;
}
export function makePlate() {
  const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.05, 14), toon('#e8e2d6')); g.add(p);
  g.add(box(0.3, 0.04, 0.3, toon('#4f9a4a'), 0, 0.04, 0)); g.add(box(0.14, 0.12, 0.14, toon('#ffffff'), 0, 0.1, 0)); g.add(box(0.1, 0.08, 0.1, toon('#d88a3a'), 0.12, 0.08, 0.05)); g.add(box(0.08, 0.06, 0.08, toon('#b0563a'), -0.11, 0.07, -0.04));
  return g;
}

// ---------- factory ----------
export function makeCharacter(id) {
  if (SPECS[id]) return makeHuman(id);
  if (id === 'cela') return makeCat();
  if (id === 'ghost') return makeGhost();
  if (id === 'dragon') return makeDragon();
  if (id === 'robot') return makeRobot();
  if (id === 'drone') return makeDrone();
  throw new Error('unknown character ' + id);
}

// ---------- animation ----------
// st: { move: 0..1, air: bool, t: time, shoot: 0..1, bang, wave, carry }
export function animate(c, st) {
  const t = st.t;
  if (c.kind === 'human' || c.kind === 'robot') {
    const sw = Math.sin(t * 10) * 0.7 * st.move;
    c.legL.rotation.x = sw; c.legR.rotation.x = -sw;
    c.armL.rotation.x = -sw * 0.8; c.armR.rotation.x = sw * 0.8;
    c.armL.rotation.z = 0; c.armR.rotation.z = 0;
    c.body.position.y = (c.kind === 'robot' ? 1.1 : 0.5) + Math.abs(Math.sin(t * 10)) * 0.04 * st.move + Math.sin(t * 2) * 0.008;
    if (st.air) { c.legL.rotation.x = -0.5; c.legR.rotation.x = 0.3; c.armL.rotation.z = -0.9; c.armR.rotation.z = 0.9; }
    if (st.shoot > 0) { c.armR.rotation.x = -1.5; c.armR.rotation.z = 0; }
    if (st.carry) { c.armR.rotation.x = -1.3; c.armL.rotation.x = -1.3; }
    if (st.wave) { c.armR.rotation.z = 2.6 + Math.sin(t * 12) * 0.4; c.armR.rotation.x = 0; }
    if (st.bang) { c.head.rotation.x = Math.sin(t * 22) * 0.45; c.armL.rotation.x = -1 + Math.sin(t * 22) * 0.6; c.armR.rotation.x = -0.6; } else if (c.head) c.head.rotation.x = 0;
    if (st.sit) { c.legL.rotation.x = c.legR.rotation.x = -1.5; c.body.position.y = 0.42; }
    if (c.cape) c.cape.rotation.x = 0.1 + st.move * 0.4 + Math.sin(t * 3) * 0.05;
  } else if (c.kind === 'cat') {
    c.tail.rotation.z = Math.sin(t * 4) * 0.5;
    c.legs.forEach((l, i) => l.rotation.x = Math.sin(t * 14 + i * Math.PI) * 0.6 * st.move);
    c.body.position.y = 0.28 + Math.abs(Math.sin(t * 14)) * 0.03 * st.move;
  } else if (c.kind === 'ghost' || c.kind === 'drone') {
    c.body.position.y = (c.kind === 'ghost' ? 0.9 : 1.3) + Math.sin(t * 3) * 0.15; c.prop.rotation.y = t * 12;
  } else if (c.kind === 'dragon') {
    const fl = st.fly ? 1 : 0.15; c.wingL.rotation.z = Math.sin(t * (st.fly ? 8 : 2)) * 0.6 * fl + 0.1; c.wingR.rotation.z = -c.wingL.rotation.z;
    c.tail.rotation.y = Math.sin(t * 2) * 0.3; c.neck.rotation.x = Math.sin(t * 1.5) * 0.05;
    c.legs.forEach((l, i) => l.rotation.x = st.fly ? 0.6 : Math.sin(t * 8 + i * Math.PI) * 0.5 * st.move);
  }
}

// =====================================================================
//  PIXEL-ART CHARACTERS (Jisha's sprites) standing in the 3D world.
//  Each sheet: 3 columns (idle, step A, step B) x 4 rows (front, back, left, right)
// =====================================================================
export const SPRITE_IDS = ['yaffi', 'mama', 'papa', 'ean', 'lia', 'fathur', 'jisha', 'farhan', 'baba', 'eja', 'cela', 'pakrt', 'imas', 'barista', 'nurse', 'clerk', 'elder', 'fisher'];
const PX = 1.8 / 126;               // world metres per sprite pixel
const sheetCache = {};
export function loadSheets(base = 'assets/sprites/', v = '') {
  const loader = new THREE.TextureLoader();
  const list = SPRITE_IDS.map(id => [id, base + id + '_sheet.png' + v]).concat([['imas_serve', base + 'imas_serve.png' + v]]);
  return Promise.all(list.map(([id, url]) => new Promise(res => loader.load(url, t => { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; sheetCache[id] = t; res(); }, undefined, () => res()))));
}
const blobTex = (() => { const c = canvas(32, 32, (x) => { const g = x.createRadialGradient(16, 16, 2, 16, 16, 15); g.addColorStop(0, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }); return new THREE.CanvasTexture(c); })();
export function blobShadow(r = 0.45) { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.renderOrder = 1; return m; }
export function makeSpriteChar(id) {
  const base = sheetCache[id]; if (!base) throw new Error('sheet missing ' + id);
  const tex = base.clone(); tex.needsUpdate = true; tex.repeat.set(1 / 3, 1 / 4);
  const fw = base.image.width / 3, fh = base.image.height / 4;
  const scale = id === 'cela' ? 0.8 : 1;
  const w = fw * PX * scale, h = fh * PX * scale;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); plane.position.y = h / 2 - 0.02;
  const pivot = new THREE.Group(); pivot.add(plane);       // rotates to face the camera
  const root = new THREE.Group(); root.add(pivot); root.add(blobShadow(id === 'cela' ? 0.35 : 0.45));
  const hand = new THREE.Group(); hand.position.set(w * 0.32, h * 0.45, 0.12); pivot.add(hand);
  const c = { root, pivot, plane, tex, mat, id, kind: 'sprite', height: h, w, row: 0, col: 0, hand, serveTex: null };
  c.setFrame = (row, col) => { if (c.row === row && c.col === col) return; c.row = row; c.col = col; tex.offset.set(col / 3, 1 - (row + 1) / 4); };
  c.setFrame(0, 1); c.setFrame(0, 0);
  return c;
}
// choose the sheet row from where the camera is relative to the character's facing
export function spriteFacing(c, facingYaw, camPos) {
  const dx = camPos.x - c.root.position.x, dz = camPos.z - c.root.position.z;
  const toCam = Math.atan2(dx, dz);
  let rel = toCam - facingYaw; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
  c.pivot.rotation.y = toCam;                                // always face the camera (cylindrical billboard)
  const a = Math.abs(rel);
  if (a < Math.PI / 4) return 0;                             // front
  if (a > Math.PI * 3 / 4) return 1;                         // back
  return rel > 0 ? 2 : 3;                                    // left / right side
}
export function serveSprite(c, on) { // Ceu Imas holding the plate of nasi timbel
  if (!sheetCache.imas_serve) return;
  if (on) { if (!c._normal) c._normal = c.mat.map; const t = sheetCache.imas_serve; c.mat.map = t; const r = t.image.width / t.image.height; c.plane.scale.set(r * c.height / c.w, 1, 1); }
  else if (c._normal) { c.mat.map = c._normal; c.plane.scale.set(1, 1, 1); }
  c.mat.needsUpdate = true;
}
