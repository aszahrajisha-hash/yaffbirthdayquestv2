// =====================================================================
//  REALISTIC 3D CHARACTERS (glTF models + shared Mixamo animations)
//  rpm.glb      – casual man (Ready Player Me avatar)
//  michelle.glb – casual woman (Mixamo)
//  xbot.glb     – only used for its animation clips (idle / walk / run / agree / headShake)
//  robot.glb    – "RobotExpressive" by Tomás Laulhé (Quaternius), CC0
// =====================================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const loader = new GLTFLoader();
const SRC = {};
let CLIPS = {};            // mixamo clips with "mixamorig:" bone names
let RPM_CLIPS = {};        // the same clips renamed for the Ready Player Me skeleton
let ROBOT_CLIPS = {};

function load(url, onProgress) { return new Promise((res, rej) => loader.load(url, res, onProgress, rej)); }

// Strip translation tracks (different skeleton scales) except a gentle hip bob we rebuild ourselves
function cleanClip(clip, rename) {
  const tracks = [];
  for (const t of clip.tracks) {
    if (t.name.endsWith('.position') || t.name.endsWith('.scale')) continue;
    const tt = t.clone(); if (rename) tt.name = rename(tt.name); tracks.push(tt);
  }
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}

// Bake a clip from one skeleton onto another whose bones have different rest orientations.
// Works in world space: delta(t) = srcWorld(t) * inverse(srcRestWorld); tgtWorld(t) = delta(t) * tgtRestWorld.
function retarget(srcScene, tgtScene, clip, mapName, fps = 30) {
  const src = SkeletonUtils.clone(srcScene), tgt = SkeletonUtils.clone(tgtScene);
  src.updateMatrixWorld(true); tgt.updateMatrixWorld(true);
  const sb = {}; src.traverse(o => { if (o.isBone) sb[o.name] = o; });
  const tbones = []; tgt.traverse(o => { if (o.isBone) tbones.push(o); });
  const q = new THREE.Quaternion(), wq = o => o.getWorldQuaternion(new THREE.Quaternion());
  const srcRest = {}, tgtRest = new Map(), pairs = [];
  for (const b of tbones) { tgtRest.set(b, wq(b)); const s0 = sb[mapName(b.name)]; if (s0) { srcRest[b.name] = wq(s0); pairs.push([b, s0]); } }
  // align each target bone's rest direction with the source's (fixes T-pose vs A-pose differences)
  const wp = o => o.getWorldPosition(new THREE.Vector3()); const corr = new Map();
  for (const b of tbones) {
    let C = null; const s0 = sb[mapName(b.name)];
    if (s0 && !/Hips$/.test(b.name)) { const ch = b.children.find(k => k.isBone && sb[mapName(k.name)]);
      if (ch) { const td = wp(ch).sub(wp(b)), sd = wp(sb[mapName(ch.name)]).sub(wp(s0)); if (td.lengthSq() > 1e-8 && sd.lengthSq() > 1e-8) C = new THREE.Quaternion().setFromUnitVectors(td.normalize(), sd.normalize()); } }
    if (!C) C = (b.parent && corr.get(b.parent)) ? corr.get(b.parent).clone() : new THREE.Quaternion();
    if (/Hips$/.test(b.name)) C = new THREE.Quaternion();
    corr.set(b, C); tgtRest.set(b, C.clone().multiply(tgtRest.get(b)));
  }
  const mixer = new THREE.AnimationMixer(src); const act = mixer.clipAction(clip); act.play();
  const n = Math.max(2, Math.round(clip.duration * fps) + 1); const times = new Float32Array(n); const vals = new Map(pairs.map(([b]) => [b, new Float32Array(n * 4)]));
  for (let i = 0; i < n; i++) {
    const t = Math.min(clip.duration, i / fps); times[i] = t; mixer.setTime(t); src.updateMatrixWorld(true);
    const world = new Map();
    for (const b of tbones) {
      const s0 = sb[mapName(b.name)]; let w;
      if (s0) { const d = wq(s0).multiply(q.copy(srcRest[b.name]).invert()); w = d.multiply(tgtRest.get(b)); }
      else { const pw = b.parent && world.get(b.parent); w = pw ? pw.clone().multiply(b.quaternion) : tgtRest.get(b); }
      world.set(b, w);
      if (s0) { const pw = (b.parent && world.get(b.parent)) || (b.parent ? wq(b.parent) : new THREE.Quaternion()); const local = pw.clone().invert().multiply(w); local.toArray(vals.get(b), i * 4); }
    }
  }
  const tracks = pairs.map(([b]) => new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', times, vals.get(b)));
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}

export async function loadModels(base, v, progress) {
  const files = ['robot'];
  let done = 0;
  const res = await Promise.all(files.map(f => load(base + f + '.glb' + v).then(g => { done++; progress && progress(done / files.length); return g; })));
  files.forEach((f, i) => SRC[f] = res[i]);
  for (const c of SRC.robot.animations) ROBOT_CLIPS[c.name.toLowerCase()] = cleanClip(c);
  // character cards (Jisha's own artwork: front / back / left / right)
  const tl = new THREE.TextureLoader();
  if (false) await Promise.all(CARD_IDS.map(id => new Promise(res => tl.load('assets/cards/' + id + '.webp' + v, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(0.25, 1); CARD_TEX[id] = t; res(); }, undefined, () => res()))));
  // prep materials once
  SRC.robot.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
}

// outfit for each character on the casual-man model
const MAN = {
  yaffi:   { top: '#f4f4f0', bottom: '#1d1d22', shoes: '#f2f2f2', hat: false, beard: false },
  papa:    { top: '#3b6b8f', bottom: '#4a4038', shoes: '#3a2a20', hat: false, beard: true },
  ean:     { top: '#e0a84d', bottom: '#2b3a5c', shoes: '#ffffff', hat: false, beard: false },
  fathur:  { top: '#2f6d4a', bottom: '#2a2a30', shoes: '#222222', hat: false, beard: true },
  farhan:  { top: '#e8ecf2', bottom: '#3a4a6a', shoes: '#222222', hat: false, beard: false },
  baba:    { top: '#8a5a32', bottom: '#2e3444', shoes: '#2a2a2a', hat: true, beard: true },
  eja:     { top: '#1c1c1c', bottom: '#2a2a30', shoes: '#c94a4a', hat: true, beard: false },
  pakrt:   { top: '#c8925a', bottom: '#3a3a3a', shoes: '#2a2018', hat: true, beard: true },
  barista: { top: '#5b3a24', bottom: '#1f1f24', shoes: '#2a2018', hat: false, beard: false },
  clerk:   { top: '#5aa0d6', bottom: '#2a2a30', shoes: '#222222', hat: true, beard: false },
  elder:   { top: '#8f8aa3', bottom: '#5a5048', shoes: '#3a2a20', hat: true, beard: true },
  fisher:  { top: '#3e955b', bottom: '#4a4038', shoes: '#3a2a20', hat: true, beard: true },
};
const WOMAN = {
  mama:  { top: '#b8505e', bottom: '#3a3040', hijab: '#e8d8c8' },
  lia:   { top: '#3e955b', bottom: '#2a3048', hijab: null },
  jisha: { top: '#e8c8f0', bottom: '#3a4a7a', hijab: null },
  imas:  { top: '#7a4a2a', bottom: '#5a3a22', hijab: '#c89a6a' },
  nurse: { top: '#f4f6f8', bottom: '#e8ecf0', hijab: '#ffffff' },
};
// recolour Michelle's outfit by body region (bind-pose height) -> long sleeves + long skirt/trousers
function outfitMaterial(base, o) {
  const m = base.clone(); m.roughness = 0.8; m.metalness = 0;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTop = { value: new THREE.Color(o.top) }; sh.uniforms.uHide = { value: o.hijab ? 1 : 0 }; sh.uniforms.uBottom = { value: new THREE.Color(o.bottom) };
    sh.vertexShader = 'varying vec3 vBind;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBind = position;');
    sh.fragmentShader = 'varying vec3 vBind; uniform vec3 uTop; uniform vec3 uBottom; uniform float uHide;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float yy = vBind.y, ax = abs(vBind.x);
      float lum = dot(diffuseColor.rgb, vec3(0.3,0.59,0.11));
      float fold = 0.82 + 0.3 * smoothstep(0.0, 0.8, lum);
      if (uHide > 0.5 && ((yy > 1.47 && ax > 0.075) || yy > 1.58)) discard;
      if (yy > 0.9 && ax < 0.6 && (yy < 1.29 || (ax > 0.13 && yy < 1.4))) diffuseColor.rgb = uTop * fold;
      else if (yy > 0.07 && yy <= 0.9) diffuseColor.rgb = uBottom * fold;`);
  };
  m.customProgramCacheKey = () => 'outfit' + o.top + o.bottom + !!o.hijab; return m;
}
function hijab(c, col) {
  const head = c.headBone; if (!head) return; c.model.updateMatrixWorld(true);
  const ws = head.getWorldScale(new THREE.Vector3()).x; const wq = head.getWorldQuaternion(new THREE.Quaternion());
  const g = new THREE.Group(); g.scale.setScalar(1 / ws); g.quaternion.copy(wq).invert(); head.add(g);
  const cloth = new THREE.MeshStandardMaterial({ color: col, roughness: 0.95, side: THREE.DoubleSide });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.122, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.66), cloth); cap.position.set(0, 0.1, -0.01); cap.scale.set(1.0, 1.12, 1.1); cap.castShadow = true;
  const p = cap.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (z > 0.03 && y < 0.055) { const k = Math.min(1, (0.055 - y) / 0.05); p.setZ(i, z - (z - 0.03) * k); } } cap.geometry.computeVertexNormals();
  const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.2, 0.24, 24, 1, true), cloth); drape.position.set(0, -0.08, -0.015); drape.scale.set(1, 1, 0.8); drape.castShadow = true;
  g.add(cap, drape);
}
export const CARD_IDS = ['yaffi', 'papa', 'mama', 'baba', 'jisha', 'lia', 'fathur', 'eja'];
const CARD_TEX = {}; const CARD_H = { yaffi: 1.7, papa: 1.68, mama: 1.6, baba: 1.66, jisha: 1.56, lia: 1.6, fathur: 1.7, eja: 1.72 };
const CARD_ASPECT = { yaffi: 0.373, papa: 0.383, mama: 0.383, baba: 0.359, jisha: 0.371, lia: 0.428, fathur: 0.361, eja: 0.395 };
export const MODEL_IDS = Object.keys(MAN).concat(Object.keys(WOMAN));
// a character drawn from 4 views that always turns to face the camera and swaps view by angle
export function makeCard(id) {
  const tex = CARD_TEX[id].clone(); tex.needsUpdate = true; tex.repeat.set(0.25, 1);
  const H = CARD_H[id] || 1.65, W = H * (CARD_ASPECT[id] || 0.38);
  const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, color: new THREE.Color(1.18, 1.18, 1.18) });
  const geo = new THREE.PlaneGeometry(W, H); geo.translate(0, H / 2, 0);
  const plane = new THREE.Mesh(geo, mat); plane.castShadow = true;
  plane.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  const pivot = new THREE.Group(); pivot.add(plane);
  const root = new THREE.Group(); root.add(pivot);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(W * 0.75, 20), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.28, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; sh.scale.y = 0.6; root.add(sh);
  const c = { root, pivot, plane, mat, tex, kind: 'card', id, height: H, view: -1, t: Math.random() * 10 };
  c.setView = (v) => { if (c.view === v) return; c.view = v; tex.offset.x = v * 0.25; };
  // facingYaw: where the character looks; camPos: camera position
  c.update = (dt, facingYaw, camPos, moving, speed = 1, tint) => {
    c.t += dt; const dx = camPos.x - root.position.x, dz = camPos.z - root.position.z; const toCam = Math.atan2(dx, dz);
    let d = facingYaw - toCam; d = Math.atan2(Math.sin(d), Math.cos(d));
    const v = Math.abs(d) < Math.PI / 4 ? 0 : Math.abs(d) > Math.PI * 0.75 ? 1 : (d > 0 ? 3 : 2);
    c.setView(v); pivot.rotation.set(0, toCam, 0);
    if (moving) { const ph = c.t * 9 * speed; plane.position.y = Math.abs(Math.sin(ph)) * 0.06; plane.rotation.z = Math.sin(ph) * 0.05; plane.scale.set(1, 1 - Math.abs(Math.cos(ph)) * 0.025, 1); }
    else { plane.position.y = 0; plane.rotation.z = 0; plane.scale.set(1, 1 + Math.sin(c.t * 2.2) * 0.008, 1); }
    if (tint) mat.color.copy(tint);
  };
  return c;
}

function tintMat(m, col) { m = m.clone(); m.color = new THREE.Color(col); m.map = null; m.roughness = 0.85; m.metalness = 0; m.needsUpdate = true; return m; }

export function makeHuman(id) {
  let root, mixer, clips, height;
  if (WOMAN[id]) {
    root = SkeletonUtils.clone(SRC.michelle.scene); clips = CLIPS; height = id === 'imas' || id === 'mama' ? 1.6 : 1.66;
    root.scale.setScalar(1.0); const o = WOMAN[id];
    root.traverse(m => { if (m.isMesh && m.material) m.material = outfitMaterial(m.material, o); });
  } else {
    const o = MAN[id] || MAN.yaffi;
    root = SkeletonUtils.clone(SRC.rpm.scene); clips = RPM_CLIPS; height = id === 'ean' ? 1.6 : 1.78;
    root.traverse(m => {
      if (!m.isMesh || !m.material) return; const n = m.material.name;
      if (n === 'Wolf3D_Outfit_Top') m.material = tintMat(m.material, o.top);
      else if (n === 'Wolf3D_Outfit_Bottom') m.material = tintMat(m.material, o.bottom);
      else if (n === 'Wolf3D_Outfit_Footwear') m.material = tintMat(m.material, o.shoes);
      else if (n === 'Wolf3D_Headwear') { m.userData.isHead = true; }
      else if (n === 'Wolf3D_Beard') m.visible = !!o.beard;
    });
    if (id === 'ean') root.scale.setScalar(0.9);
  }
  // measure the model and normalise to the wanted height
  root.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(root, true); const h0 = bb.max.y - bb.min.y || 1.8;
  const s = height / h0 * root.scale.x; root.scale.setScalar(s);
  const holder = new THREE.Group(); holder.add(root);
  mixer = new THREE.AnimationMixer(root);
  const c = { root: holder, model: root, mixer, kind: 'model', id, height, actions: {}, cur: null };
  for (const k in clips) { c.actions[k] = mixer.clipAction(clips[k]); }
  c.play = (name, fade = 0.25, speed = 1) => {
    const a = c.actions[name] || c.actions.idle; if (!a) return;
    a.timeScale = speed;
    if (c.cur === a) return; a.reset().setEffectiveWeight(1).fadeIn(fade).play(); if (c.cur) c.cur.fadeOut(fade); c.cur = a;
  };
  c.play('idle', 0);
  mixer.update(Math.random() * 2);
  // right-hand anchor (for plates, etc.)
  root.traverse(b => { if (b.isBone && /RightHand$/.test(b.name)) c.handBone = b; if (b.isBone && /Head$/.test(b.name)) c.headBone = b; });
  if (WOMAN[id] && WOMAN[id].hijab) hijab(c, WOMAN[id].hijab);
  return c;
}

// RobotExpressive – Commander Gardatron (big, blue) and the naughty bots (small, red)
export function makeRobotModel(kind) {
  const root = SkeletonUtils.clone(SRC.robot.scene);
  const big = kind === 'cmd';
  root.traverse(m => {
    if (!m.isMesh) return; m.material = m.material.clone(); m.material.metalness = 0.55; m.material.roughness = 0.35;
    if (m.material.name === 'Main') m.material.color.set(big ? '#2f6fd6' : '#d8452f');
    if (m.material.name === 'Grey') m.material.color.set(big ? '#c9ced8' : '#6a6f7a');
  });
  const height = big ? 2.4 : 1.25;
  root.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(root, true); root.scale.setScalar(height / (bb.max.y - bb.min.y));
  const holder = new THREE.Group(); holder.add(root);
  const mixer = new THREE.AnimationMixer(root);
  const c = { root: holder, model: root, mixer, kind: 'model', id: kind, height, actions: {}, cur: null, robot: true };
  for (const k in ROBOT_CLIPS) c.actions[k === 'walking' ? 'walk' : k === 'running' ? 'run' : k] = mixer.clipAction(ROBOT_CLIPS[k]);
  c.play = (name, fade = 0.25, speed = 1) => { const a = c.actions[name] || c.actions.idle; a.timeScale = speed; if (c.cur === a) return; a.reset().fadeIn(fade).play(); if (c.cur) c.cur.fadeOut(fade); c.cur = a; };
  c.play('idle', 0); mixer.update(Math.random() * 2);
  return c;
}
