// =====================================================================
//  THE BIRTHDAY QUEST 3D — game engine
//  third-person camera, movement, vehicles, combat, dialogue, saving
// =====================================================================
import * as THREE from 'three';
import { makeCharacter, makeGlitch, makeBadBot, makeKart, makeHoverboard, makeBlaster, makePlate, animate, loadSheets, makeSpriteChar, spriteFacing, serveSprite, SPRITE_IDS, blobShadow, box, toon, canvas } from './chars.js';
import { buildAll } from './worlds.js';
import { loadModels, makeHuman, makeRobotModel, makeCard, MODEL_IDS, CARD_IDS } from './models.js';
import { loadDolls, makeDoll, DOLL_IDS } from './dolls.js';
import { createPipeline, QUALITY, LOOKS } from './fx.js';
import { WIND, ambience } from './nature.js';

const VERSION = '?v=3d6';
const $ = id => document.getElementById(id);
const SAVE_KEY = 'birthdayquest3d_save_v1', END_KEY = 'birthdayquest3d_endings_v1';
const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
if (isTouch) document.body.classList.add('touch');

// ------------------------------------------------------------ renderer
const cv = $('game3d');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
const PIXR = Math.min(window.devicePixelRatio || 1, QUALITY === 'high' ? 1.5 : QUALITY === 'mid' ? 1 : 0.85); renderer.setPixelRatio(PIXR);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 700);
const hemi = new THREE.HemisphereLight('#ffffff', '#6aa65f', 0.4); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4e0', 2.1); sun.castShadow = true; const SM = QUALITY === 'high' ? 4096 : QUALITY === 'mid' ? 2048 : 1024; sun.shadow.mapSize.set(SM, SM); sun.shadow.normalBias = 0.04;
Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 160 }); sun.shadow.bias = -0.0004; scene.add(sun, sun.target);
const roomLight = new THREE.PointLight('#ffd9a8', 40, 30, 1.6); roomLight.position.set(0, 3.6, 0); roomLight.castShadow = false;
const alarmLight = new THREE.PointLight('#ff2a3a', 0, 40); alarmLight.position.set(0, 6, 0); scene.add(alarmLight);
let worldRoot = new THREE.Group(); scene.add(worldRoot);
const fxRoot = new THREE.Group(); scene.add(fxRoot);
const FX = createPipeline(renderer, scene, camera);
function resize() { const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); FX.setSize(w, h, perf ? perf.pr : PIXR); camera.aspect = w / h; camera.updateProjectionMatrix(); layoutUI(); }
window.addEventListener('resize', resize);

// ------------------------------------------------------------ state
const G = window.G = { S: null, mode: 'title', dlg: null, t: 0, W: null, world: null, npcs: [], enemies: [], shots: [], parts: [], pickups: [], busy: false };
function freshState() { return { map: 'home', x: 0, y: 0, z: 7, yaw: Math.PI, flags: {}, inv: {}, chaos: 0, hp: 5, party: null, ret: null, vehicle: null }; }
const P = { pos: new THREE.Vector3(), vy: 0, yaw: Math.PI, onGround: true, c: null, moving: 0, speed: 0, hurtT: 0, shootT: 0, hop: 0, spin: 0, lie: null, kartYaw: 0 };
let camYaw = Math.PI, camPitch = 0.32, camDist = 7, camManualT = 0;

// ------------------------------------------------------------ input
const keys = {};
const KMAP = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'shift', ShiftRight: 'shift', Space: 'jump' };
window.addEventListener('keydown', e => {
  if (KMAP[e.code]) { keys[KMAP[e.code]] = true; if (G.dlg && G.dlg.choice && ['up', 'down', 'left', 'right'].includes(KMAP[e.code])) moveChoice(KMAP[e.code]); }
  if (e.code === 'Space') { e.preventDefault(); if (G.dlg) { if (!e.repeat) action(); } else if (!e.repeat) jump(); }
  if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); action(); }
  if (e.code === 'KeyF' && !e.repeat) shoot();
  if (e.code === 'KeyV' && !e.repeat) toggleBoard();
  if (e.code === 'Escape' || e.code === 'KeyM' || e.code === 'KeyI') { toggleMenu(); e.preventDefault(); }
  if (e.code.startsWith('Arrow')) e.preventDefault();
});
window.addEventListener('keyup', e => { if (KMAP[e.code]) keys[KMAP[e.code]] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
// mouse: drag to look, click to shoot
let drag = null;
cv.addEventListener('pointerdown', e => { if (isTouch && e.pointerType === 'touch') return; drag = { x: e.clientX, y: e.clientY, moved: 0 }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; lookBy(dx, dy); });
cv.addEventListener('pointerup', () => { if (drag && drag.moved < 6) { if (G.dlg) action(); else shoot(); } drag = null; });
cv.addEventListener('wheel', e => { camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.01, 4, 12); });
function lookBy(dx, dy) { if (G.mode !== 'play' || G.world.interior) return; camYaw -= dx * 0.006; camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.004, 0.05, 1.1); camManualT = 2; }
// touch: joystick (left) + look area (right) + buttons
const joy = { id: null, x: 0, y: 0, ox: 0, oy: 0 }; const look = { id: null, x: 0, y: 0 };
const joyEl = $('joy'), knob = $('joy-knob');
if (isTouch) {
  window.addEventListener('touchstart', e => { for (const t of e.changedTouches) {
    const el = document.elementFromPoint(t.clientX, t.clientY); if (el && el.closest && el.closest('button, #dialog, .panel')) continue;
    if (t.clientX < window.innerWidth * 0.45 && joy.id === null) { joy.id = t.identifier; joy.ox = t.clientX; joy.oy = t.clientY; joy.x = joy.y = 0; joyEl.style.left = (t.clientX - 60) + 'px'; joyEl.style.top = (t.clientY - 60) + 'px'; joyEl.classList.add('on'); }
    else if (look.id === null) { look.id = t.identifier; look.x = t.clientX; look.y = t.clientY; look.moved = 0; } } }, { passive: true });
  window.addEventListener('touchmove', e => { for (const t of e.changedTouches) {
    if (t.identifier === joy.id) { let dx = t.clientX - joy.ox, dy = t.clientY - joy.oy; const d = Math.hypot(dx, dy), m = 50; if (d > m) { dx *= m / d; dy *= m / d; } joy.x = dx / m; joy.y = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; }
    if (t.identifier === look.id) { const dx = t.clientX - look.x, dy = t.clientY - look.y; look.moved += Math.abs(dx) + Math.abs(dy); look.x = t.clientX; look.y = t.clientY; lookBy(dx * 1.3, dy * 1.3); } } }, { passive: true });
  const end = e => { for (const t of e.changedTouches) { if (t.identifier === joy.id) { joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; joyEl.classList.remove('on'); } if (t.identifier === look.id) { if (look.moved < 8 && G.dlg) action(); look.id = null; } } };
  window.addEventListener('touchend', end); window.addEventListener('touchcancel', end);
}
const tbtn = (id, fn) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AUDIO.unlock(); fn(); });
tbtn('btn-a', () => action()); tbtn('btn-jump', () => { keys.jump = true; if (G.dlg) action(); else jump(); }); tbtn('btn-fire', () => shoot()); tbtn('btn-board', () => toggleBoard()); tbtn('btn-down', () => { keys.shift = true; });
['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => { $('btn-jump').addEventListener(ev, () => keys.jump = false); $('btn-down').addEventListener(ev, () => keys.shift = false); });
$('dialog').addEventListener('pointerdown', e => { if (e.target.tagName !== 'BUTTON') { e.preventDefault(); action(); } });

// ------------------------------------------------------------ worlds
const WORLD_OBJ = {};
function enterWorld(id, spawn, yaw) {
  G.world = G.W[id]; G.S.map = id;
  scene.remove(worldRoot); worldRoot = G.world.g; scene.add(worldRoot);
  while (fxRoot.children.length) fxRoot.remove(fxRoot.children[0]);
  G.shots = []; G.parts = []; G.enemies = []; G.fx = [];
  // sky & fog
  if (G.world.interior) { worldRoot.add(roomLight); } else if (roomLight.parent) roomLight.parent.remove(roomLight);
  // NPCs
  for (const n of G.npcs) n.c.root.parent && n.c.root.parent.remove(n.c.root);
  const list = (id === 'home' && G.S.party) ? STORY.partyGuests(G.S.party) : G.world.npcs;
  G.npcs = list.map(o => spawnNpc(o));
  // pickups
  G.pickups.forEach(p => p.mesh.parent && p.mesh.parent.remove(p.mesh));
  G.pickups = G.world.pickups.map(p => { const m = iconSprite(p.item); m.position.set(p.x, p.y, p.z); fxRoot.add(m); return Object.assign({ mesh: m }, p); });
  // vehicles parked in this world
  G.vehicles = G.world.vehicles.map(v => { const k = makeKart(); k.root.position.set(v.x, 0, v.z); k.root.rotation.y = v.rot; fxRoot.add(k.root); return Object.assign({ k }, v); });
  // player
  if (!P.c) { P.c = makeDoll('yaffi'); }
  fxRoot.add(P.c.root);
  if (!P.board) { P.board = makeHoverboard(); }
  if (!P.gun) { P.gunConfetti = makeBlaster('confetti'); P.gunWater = makeBlaster('water'); }
  P.pos.set(spawn ? spawn[0] : G.world.spawn[0], 0, spawn ? spawn[2] : G.world.spawn[2]); P.pos.y = groundAt(P.pos.x, P.pos.z, 50); P.vy = 0;
  P.yaw = yaw != null ? yaw : Math.PI; camYaw = P.yaw + Math.PI; P.lie = null;
  if (G.S.vehicle === 'dragon' && id !== 'wild') G.S.vehicle = null;
  if (G.S.vehicle === 'kart' && id !== 'home') G.S.vehicle = null;
  if (G.world.interior && G.S.vehicle) G.S.vehicle = null;
  applyVehicleVisuals(); applyDyn(); applyLight();
  AUDIO.music(G.S.party ? 'party' : G.world.music);
  updateHUD();
}
function spawnNpc(o) {
  const c = DOLL_IDS.includes(o.ch) ? makeDoll(o.ch) : CARD_IDS.includes(o.ch) ? makeCard(o.ch) : MODEL_IDS.includes(o.ch) ? makeHuman(o.ch) : o.ch === 'robot' ? makeRobotModel('cmd') : makeCharacter(o.ch);
  if (c.kind !== 'model' && c.kind !== 'card' && c.kind !== 'doll' && !c.root.children.some(ch => ch.geometry && ch.geometry.type === 'PlaneGeometry')) c.root.add(blobShadow(o.ch === 'dragon' ? 1.6 : 0.5));
  const n = Object.assign({ c, yaw: o.rot != null ? o.rot : 0, pos: new THREE.Vector3(o.x, 0, o.z), wait: Math.random() * 2, tgt: null, moving: 0, hop: 0, spin: 0, bang: 0, serve: 0, t: Math.random() * 10 }, o);
  if (o.face === 'center') n.yaw = Math.atan2(-o.x, -o.z);
  c.root.position.copy(n.pos); fxRoot.add(c.root); return n;
}
function applyDyn() {
  const f = G.S.flags;
  for (const d of G.world.dyn) {
    if (d.kind === 'gate') { d.bars.visible = !f.gate_open; d.col.disabled = !!f.gate_open; }
    if (d.kind === 'barrier') { d.g.visible = !f.barrier_open; d.col.disabled = !!f.barrier_open; }
    if (d.kind === 'terminal') d.scr.material.color.set(f.grid_on ? '#58c8ff' : '#1b1f2c');
    if (d.kind === 'pylon') d.core.material.color.set(f.grid_on ? '#58c8ff' : '#2a3550');
    if (d.kind === 'citymat') { const t = f.grid_on ? d.lit : d.dark; d.m.map = t; d.m.emissiveMap = t; d.m.emissiveIntensity = f.grid_on ? 1.1 : 0.6; }
  }
  for (const c of G.world.colliders) if (c.unlessFlag) c.disabled = !!f[c.unlessFlag];
  for (const p of G.world.portals) { const act = STORY.portalActive(p) || p.to === 'home'; p.ring.visible = true; p.disc.visible = act; p.ring.material.color.set(act ? (p.world === 'wild' ? '#7cc46b' : p.world === 'robot' ? '#58c8ff' : '#ff8fa3') : '#777788'); }
}
G.refreshProps = () => { applyDyn(); applyLight(); };
function applyLight() {
  const w = G.world;
  const look = w.interior ? 'room' : w.light === 'city' ? (G.S.flags.grid_on ? 'robotLit' : 'robot') : w.id;
  FX.apply(look, sun, hemi); G.look = look;
  if (w.cityLights) w.cityLights.forEach(l => l.visible = !!G.S.flags.grid_on);
  if (!w.interior && !w.ambObj) w.ambObj = ambience(w.g, null, Object.assign({ sunDir: FX.sunDir }, w.amb || {}));
}

// ------------------------------------------------------------ collision helpers
const STEP = 0.45, PR = 0.35;
function colliderOn(c) { if (c.disabled) return false; if (c.onlyFlying && G.S.vehicle !== 'dragon') return false; return true; }
function groundAt(x, z, y) { let g = 0; for (const c of G.world.colliders) { if (!colliderOn(c) || c.top > y + STEP || c.top >= 50) continue; let inside;
  if (c.r != null) inside = Math.hypot(x - c.cx, z - c.cz) < c.r + 0.1; else inside = x > c.minX - 0.1 && x < c.maxX + 0.1 && z > c.minZ - 0.1 && z < c.maxZ + 0.1; if (inside && c.top > g) g = c.top; } return g; }
function inWater(x, z) { for (const w of G.world.water) { if (w.r != null ? Math.hypot(x - w.cx, z - w.cz) < w.r - 0.2 : (x > w.minX + 0.2 && x < w.maxX - 0.2 && z > w.minZ + 0.2 && z < w.maxZ - 0.2)) return true; } return false; }
function blocked(x, z, y, r) {
  const b = G.world.bounds; if (!G.world.interior && (Math.abs(x) > b || Math.abs(z) > b)) return true;
  for (const c of G.world.colliders) { if (!colliderOn(c) || c.top <= y + STEP) continue;
    if (c.r != null) { if (Math.hypot(x - c.cx, z - c.cz) < c.r + r) return true; }
    else if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r) return true; }
  const floating = G.S.vehicle === 'hover' || G.S.vehicle === 'dragon';
  if (!floating && inWater(x, z) && groundAt(x, z, y) < 0.2) return true;
  return false;
}
function moveEntity(pos, dx, dz, r, y) { let moved = false; if (!blocked(pos.x + dx, pos.z, y, r)) { pos.x += dx; moved = true; } if (!blocked(pos.x, pos.z + dz, y, r)) { pos.z += dz; moved = true; } return moved; }

// ------------------------------------------------------------ player update
function jump() { if (G.mode !== 'play' || G.dlg || G.busy) return; if (G.S.vehicle === 'dragon') return; if (P.onGround && G.S.vehicle !== 'kart') { P.vy = G.S.vehicle === 'hover' ? 7 : 8.2; P.onGround = false; AUDIO.sfx('blip'); } }
function updatePlayer(dt) {
  const S = G.S; let ix = 0, iz = 0;
  const free = G.mode === 'play' && !G.dlg && !G.busy && $('menu').classList.contains('hidden') && !G.auto;
  if (free) { if (keys.left) ix -= 1; if (keys.right) ix += 1; if (keys.up) iz -= 1; if (keys.down) iz += 1; if (joy.id !== null) { ix += joy.x; iz += joy.y; } }
  const mag = Math.min(1, Math.hypot(ix, iz));
  if (G.auto) { const a = G.auto, dx = a.x - P.pos.x, dz = a.z - P.pos.z, d = Math.hypot(dx, dz); if (d < 0.12) { G.auto = null; P.moving = 0; a.done && a.done(); } else { const sp = Math.min(d, 3.2 * dt); P.pos.x += dx / d * sp; P.pos.z += dz / d * sp; P.yaw = Math.atan2(dx, dz); P.moving = 1; } }
  const v = S.vehicle;
  if (v === 'kart') {
    const acc = free ? (-iz) : 0; P.speed += acc * 16 * dt; P.speed *= Math.pow(0.35, dt); P.speed = THREE.MathUtils.clamp(P.speed, -6, 15);
    if (Math.abs(P.speed) > 0.3) P.yaw -= (free ? ix : 0) * 2.2 * dt * Math.sign(P.speed);
    const dx = Math.sin(P.yaw) * P.speed * dt, dz = Math.cos(P.yaw) * P.speed * dt;
    if (!moveEntity(P.pos, dx, dz, 0.8, P.pos.y)) P.speed *= 0.3;
    P.pos.y = groundAt(P.pos.x, P.pos.z, P.pos.y); P.moving = Math.min(1, Math.abs(P.speed) / 10);
    if (camManualT <= 0) camYaw = lerpAngle(camYaw, P.yaw + Math.PI, 1 - Math.pow(0.02, dt));
  } else if (v === 'dragon') {
    const fwd = new THREE.Vector3(Math.sin(camYaw + Math.PI), 0, Math.cos(camYaw + Math.PI)), right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const sp = 11; const dir = new THREE.Vector3().addScaledVector(fwd, -iz).addScaledVector(right, ix);
    if (dir.lengthSq() > 0.01) { dir.normalize(); P.yaw = lerpAngle(P.yaw, Math.atan2(dir.x, dir.z), 1 - Math.pow(0.001, dt)); moveEntity(P.pos, dir.x * sp * dt * mag, dir.z * sp * dt * mag, 1.2, P.pos.y); }
    let up = 0; if (free && keys.jump) up += 1; if (free && keys.shift) up -= 1;
    P.pos.y = THREE.MathUtils.clamp(P.pos.y + up * 7 * dt, groundAt(P.pos.x, P.pos.z, P.pos.y), 26); P.moving = mag;
  } else {
    // walking or hoverboard (camera-relative)
    const sp = (v === 'hover' ? 9 : (keys.shift ? 7.5 : 5.4));
    if (mag > 0.05 && free) {
      const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);   // camera forward / right
      const mx = fx * (-iz) + rx * ix, mz = fz * (-iz) + rz * ix, ml = Math.hypot(mx, mz) || 1;
      const ang = Math.atan2(mx, mz);
      const dx = mx / ml * sp * mag * dt, dz = mz / ml * sp * mag * dt;
      P.yaw = lerpAngle(P.yaw, ang, 1 - Math.pow(0.0005, dt));
      moveEntity(P.pos, dx, dz, PR, P.pos.y); P.moving = mag;
      if (camManualT <= 0 && iz < -0.3) camYaw = lerpAngle(camYaw, P.yaw + Math.PI, 1 - Math.pow(0.4, dt));
    } else if (!G.auto) P.moving = 0;
    // gravity / ground
    const gH = groundAt(P.pos.x, P.pos.z, P.pos.y) + (v === 'hover' ? 0.35 : 0);
    P.vy -= 24 * dt; P.pos.y += P.vy * dt;
    if (P.pos.y <= gH) { if (!P.onGround && P.vy < -6) AUDIO.sfx('bump'); P.pos.y = gH; P.vy = 0; P.onGround = true; } else if (P.pos.y > gH + 0.05) P.onGround = false;
  }
  camManualT -= dt;
  // walking into doors / exits / portals
  if (!G.busy && G.mode === 'play' && !G.dlg) checkTriggers();
  if (P.hurtT > 0) P.hurtT -= dt; if (P.shootT > 0) P.shootT -= dt; if (P.hop > 0) P.hop -= dt; if (P.spin > 0) P.spin -= dt;
}
function rayBox(o, d, x0, y0, z0, x1, y1, z1) {
  let tmin = 0, tmax = 1e9; const lo = [x0, y0, z0], hi = [x1, y1, z1], O = [o.x, o.y, o.z], D = [d.x, d.y, d.z];
  for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-6) { if (O[i] < lo[i] || O[i] > hi[i]) return null; continue; }
    let a = (lo[i] - O[i]) / D[i], b = (hi[i] - O[i]) / D[i]; if (a > b) [a, b] = [b, a]; tmin = Math.max(tmin, a); tmax = Math.min(tmax, b); if (tmin > tmax) return null; }
  return tmin > 0.01 ? tmin : null;
}
function lerpAngle(a, b, t) { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * t; }

// ------------------------------------------------------------ vehicles
function applyVehicleVisuals() {
  const v = G.S.vehicle;
  if (P.board.root.parent) P.board.root.parent.remove(P.board.root);
  if (v === 'hover') fxRoot.add(P.board.root);
  if (G.vehicles) G.vehicles.forEach(k => { k.k.root.visible = !!G.S.flags[k.need]; });
  const dragon = G.npcs.find(n => n.id === 'dragon'); if (dragon) dragon.mounted = v === 'dragon';
}
function toggleBoard() {
  if (G.mode !== 'play' || G.dlg || G.busy) return;
  if (!G.S.inv.hoverboard) { toast('No hoverboard yet. Farhan in Mekatron is building one!'); return; }
  if (G.world.interior) { toast("Not indoors, Mama would be furious."); return; }
  if (G.S.vehicle === 'hover') { if (inWater(P.pos.x, P.pos.z) && groundAt(P.pos.x, P.pos.z, P.pos.y) < 0.2) { toast("You can't step off above water!"); return; } G.S.vehicle = null; }
  else if (!G.S.vehicle) { G.S.vehicle = 'hover'; AUDIO.sfx('portal'); }
  applyVehicleVisuals(); updateHUD();
}
function mount(kind) {
  if (kind === 'dragon') { const d = G.npcs.find(n => n.id === 'dragon'); if (!d) return; P.pos.copy(d.pos); P.pos.y = 0.2; G.S.vehicle = 'dragon'; d.mounted = true; AUDIO.sfx('portal'); toast(isTouch ? '⤒ = rise, ⤓ = dive, A = land' : 'Space = rise, Shift = dive, E = land'); }
  if (kind === 'kart') { const k = G.vehicles.find(k => k.kind === 'kart'); P.pos.set(k.k.root.position.x, 0, k.k.root.position.z); P.yaw = k.k.root.rotation.y; camYaw = P.yaw + Math.PI; P.speed = 0; G.S.vehicle = 'kart'; k.k.root.visible = true; AUDIO.sfx('door'); toast('W = gas, S = brake, A/D = steer, E = get out'); }
  applyVehicleVisuals(); updateHUD();
}
function dismount() {
  const v = G.S.vehicle;
  if (v === 'dragon') { const g = groundAt(P.pos.x, P.pos.z, P.pos.y); if (P.pos.y - g > 2.5) { toast('Fly lower to land (hold Shift)!'); return; } if (inWater(P.pos.x, P.pos.z) && g < 0.2) { toast("Don't land in the water!"); return; }
    const d = G.npcs.find(n => n.id === 'dragon'); if (d) { d.pos.set(P.pos.x, g, P.pos.z); d.yaw = P.yaw; d.mounted = false; d.roam = [P.pos.x - 6, P.pos.z - 6, P.pos.x + 6, P.pos.z + 6]; }
    G.S.vehicle = null; P.pos.x += Math.sin(P.yaw + Math.PI / 2) * 2.4; P.pos.z += Math.cos(P.yaw + Math.PI / 2) * 2.4; P.pos.y = groundAt(P.pos.x, P.pos.z, 30); }
  if (v === 'kart') { const k = G.vehicles.find(k => k.kind === 'kart'); k.k.root.position.set(P.pos.x, 0, P.pos.z); k.k.root.rotation.y = P.yaw; G.S.vehicle = null; P.pos.x += Math.sin(P.yaw + Math.PI / 2) * 1.6; P.pos.z += Math.cos(P.yaw + Math.PI / 2) * 1.6; }
  applyVehicleVisuals(); updateHUD();
}

// ------------------------------------------------------------ combat
function weapon() { const f = G.S.flags; if (G.world.id === 'wild' && f.blaster_got) return 'confetti'; if (G.world.id === 'robot' && f.watergun_got) return 'water'; return null; }
function shoot() {
  if (G.mode !== 'play' || G.dlg || G.busy || G.world.interior) return;
  const w = weapon(); if (!w || P.shootT > 0 || G.S.vehicle === 'kart') return;
  P.shootT = 0.22;
  // aim: nearest enemy in front, otherwise straight ahead (camera direction)
  const fwdYaw = G.S.vehicle === 'dragon' ? P.yaw : camYaw + Math.PI; let dir = new THREE.Vector3(Math.sin(fwdYaw), 0, Math.cos(fwdYaw));
  let best = null, bd = 26;
  for (const e of G.enemies) { const to = e.pos.clone().sub(P.pos); to.y = 0; const d = to.length(); if (d < bd && to.normalize().dot(dir) > 0.82) { best = e; bd = d; } }
  if (best) dir = best.pos.clone().add(new THREE.Vector3(0, 0.5, 0)).sub(P.pos.clone().add(new THREE.Vector3(0, 1.1, 0))).normalize();
  P.yaw = Math.atan2(dir.x, dir.z);
  const origin = P.pos.clone().add(new THREE.Vector3(0, 1.1, 0)).addScaledVector(dir, 0.6);
  const col = w === 'confetti' ? ['#ff8fa3', '#ffd98a', '#7cc46b', '#5aa0d6', '#c9a0ff'][Math.floor(Math.random() * 5)] : '#7fd4ff';
  const m = new THREE.Mesh(w === 'confetti' ? new THREE.BoxGeometry(0.22, 0.22, 0.22) : new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: col, transparent: w === 'water', opacity: 0.85 }));
  m.position.copy(origin); fxRoot.add(m); G.shots.push({ m, v: dir.multiplyScalar(26), life: 1.2, w });
  AUDIO.sfx(w === 'confetti' ? 'select' : 'blip');
}
function spawnEnemies() {
  for (const e of G.enemies) e.mesh.root.parent && e.mesh.root.parent.remove(e.mesh.root);
  G.enemies = [];
  for (const sp of G.world.enemies) {
    const f = G.S.flags; if (!f[sp.need] || f[sp.done]) continue;
    const killsKey = sp.type === 'glitch' ? 'glitch_kills' : 'bots_kills'; const left = sp.count - (f[killsKey] || 0);
    for (let i = 0; i < left; i++) { const [x0, z0, x1, z1] = sp.area; const mesh = sp.type === 'glitch' ? makeGlitch() : makeRobotModel('bot'); if (mesh.kind === 'model') mesh.body = mesh.model; else mesh.root.add(blobShadow(0.55));
      const e = { type: sp.type, mesh, hp: 3, pos: new THREE.Vector3(x0 + Math.random() * (x1 - x0), 0, z0 + Math.random() * (z1 - z0)), yaw: 0, t: Math.random() * 5, hitT: 0, hop: 0, home: [x0, z0, x1, z1] };
      mesh.root.position.copy(e.pos); fxRoot.add(mesh.root); G.enemies.push(e); }
  }
}
function updateCombat(dt) {
  if (G.world.enemies.length && G.mode === 'play') { const want = G.world.enemies.some(sp => G.S.flags[sp.need] && !G.S.flags[sp.done]); if (want && !G.enemies.length && !G._spawned) { spawnEnemies(); G._spawned = true; } if (!want) G._spawned = false; }
  for (const s of G.shots) { s.m.position.addScaledVector(s.v, dt); s.v.y -= (s.w === 'water' ? 6 : 2) * dt; s.m.rotation.x += dt * 8; s.life -= dt;
    for (const e of G.enemies) { if (e.dead) continue; const d = s.m.position.distanceTo(e.pos.clone().add(new THREE.Vector3(0, 0.6, 0))); if (d < 0.75) { s.life = 0; hitEnemy(e, s.w); break; } }
    if (s.m.position.y < 0.05 || blocked(s.m.position.x, s.m.position.z, s.m.position.y, 0.05)) { if (s.w === 'water') burst(s.m.position, '#9fe0ff', 4, 2); s.life = 0; }
    if (s.life <= 0) fxRoot.remove(s.m); }
  G.shots = G.shots.filter(s => s.life > 0);
  for (const e of G.enemies) {
    e.t += dt; if (e.hitT > 0) e.hitT -= dt;
    if (e.dead) { e.deadT -= dt; e.mesh.root.scale.setScalar(Math.max(0.01, e.deadT * 2)); e.mesh.root.rotation.y += dt * 12; if (e.deadT <= 0) { fxRoot.remove(e.mesh.root); e.gone = true; } continue; }
    const to = P.pos.clone().sub(e.pos); to.y = 0; const d = to.length();
    const busy = G.dlg || G.mode !== 'play';
    let sp = 0, dir = null;
    if (!busy && d < 16 && G.S.vehicle !== 'dragon') { dir = to.normalize(); sp = e.type === 'glitch' ? 3.2 : 3.6; }
    else { if (!e.wander || e.t > e.nextT) { const [x0, z0, x1, z1] = e.home; e.wander = new THREE.Vector3(x0 + Math.random() * (x1 - x0), 0, z0 + Math.random() * (z1 - z0)); e.nextT = e.t + 3; } const w = e.wander.clone().sub(e.pos); w.y = 0; if (w.length() > 0.5) { dir = w.normalize(); sp = 1.4; } }
    if (dir) { e.yaw = Math.atan2(dir.x, dir.z); moveEntity(e.pos, dir.x * sp * dt, dir.z * sp * dt, 0.45, 0); }
    if (e.mesh.mixer) { e.mesh.play(sp > 2 ? 'run' : sp > 0 ? 'walk' : 'idle'); e.mesh.mixer.update(dt); }
    const hop = e.type === 'glitch' ? Math.abs(Math.sin(e.t * 6)) * 0.5 : 0;
    e.mesh.root.position.set(e.pos.x + (e.type === 'glitch' ? (Math.random() - 0.5) * 0.06 : 0), hop, e.pos.z); e.mesh.root.rotation.y = e.yaw;
    if (e.mesh.bits) e.mesh.bits.forEach((b, i) => { const a = e.t * 3 + i * 1.3; b.position.set(Math.cos(a) * 0.65, Math.sin(a * 1.7) * 0.4, Math.sin(a) * 0.65); });
    e.mesh.body.traverse(o => { if (o.material && o.material.emissive) o.material.emissive.set(e.hitT > 0 ? '#ffffff' : (e.type === 'glitch' ? '#2a0a4a' : '#000000')); });
    
    // touching the player hurts
    if (!busy && d < 0.95 && P.hurtT <= 0 && G.S.vehicle !== 'dragon' && G.S.vehicle !== 'kart') hurt(e);
  }
  G.enemies = G.enemies.filter(e => !e.gone);
}
function hitEnemy(e, w) {
  e.hp--; e.hitT = 0.15; burst(e.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), w === 'confetti' ? null : '#9fe0ff', 6, 3);
  const push = e.pos.clone().sub(P.pos).setY(0).normalize(); moveEntity(e.pos, push.x * 0.6, push.z * 0.6, 0.45, 0);
  AUDIO.sfx('bump');
  if (e.hp <= 0) { e.dead = true; e.deadT = 0.5; burst(e.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), e.type === 'glitch' ? null : '#ffde3a', 26, 6); AUDIO.sfx(e.type === 'glitch' ? 'item' : 'glitch');
    const key = e.type === 'glitch' ? 'glitch_kills' : 'bots_kills'; G.S.flags[key] = (G.S.flags[key] || 0) + 1;
    floatText(e.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), e.type === 'glitch' ? '🎉 POP!' : '⚡ BZZT!');
    STORY.onKill(e.type, G.S.flags[key]); updateHUD(); save(); }
}
function hurt(e) {
  G.S.hp = Math.max(0, G.S.hp - 1); P.hurtT = 1.2; AUDIO.sfx('bump'); G.shakeT = 0.25;
  const push = P.pos.clone().sub(e.pos).setY(0).normalize(); moveEntity(P.pos, push.x * 1.5, push.z * 1.5, PR, P.pos.y); P.vy = 5;
  floatText(P.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), '💔'); updateHUD();
  if (G.S.hp <= 0) { G.busy = true; blackout('Yaffi got dizzy... Back to the portal!', 1100, () => { G.S.hp = 5; enterWorld(G.world.id); }, () => { G.busy = false; }); }
}

// ------------------------------------------------------------ particles & floating text
G.fx = [];
const pGeo = new THREE.BoxGeometry(0.12, 0.12, 0.04);
function burst(pos, col, n = 12, sp = 4) {
  for (let i = 0; i < n; i++) { const c = col || ['#ff8fa3', '#ffd98a', '#7cc46b', '#5aa0d6', '#c9a0ff'][i % 5]; const m = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: c })); m.position.copy(pos);
    fxRoot.add(m); G.parts.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * sp, Math.random() * sp + 1, (Math.random() - 0.5) * sp), life: 1 + Math.random() * 0.6 }); }
}
function textSprite(txt, size = 64, bubble = true) {
  const c = canvas(256, 96, (x) => { x.font = `${size}px "Pixelify Sans", "Apple Color Emoji", "Segoe UI Emoji", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    const w = Math.min(250, x.measureText(txt).width + 30);
    if (bubble) { x.fillStyle = '#2b1d3a'; x.fillRect(128 - w / 2 - 4, 6, w + 8, 76); x.fillStyle = '#fff3dc'; x.fillRect(128 - w / 2, 10, w, 68); x.fillStyle = '#2b1d3a'; x.fillRect(120, 80, 16, 10); x.fillStyle = '#fff3dc'; x.fillRect(124, 78, 8, 8); }
    x.fillStyle = bubble ? '#2b1d3a' : '#ffffff'; if (!bubble) { x.strokeStyle = '#2b1d3a'; x.lineWidth = 8; x.strokeText(txt, 128, 46); } x.fillText(txt, 128, 46); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(1.6, 0.6, 1); s.renderOrder = 10; return s;
}
function floatText(pos, txt, life = 1.2) { const s = textSprite(txt, 52, false); s.position.copy(pos); fxRoot.add(s); G.fx.push({ s, life, max: life, vy: 1.2 }); }
function emoteOn(who, txt, life = 1.4) { const s = textSprite(txt, 54, true); fxRoot.add(s); G.fx.push({ s, life, max: life, follow: who }); }
function updateParticles(dt) {
  for (const p of G.parts) { p.v.y -= 9 * dt; p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += dt * 9; p.m.rotation.y += dt * 7; p.life -= dt; if (p.m.position.y < 0.03) { p.m.position.y = 0.03; p.v.set(0, 0, 0); } if (p.life <= 0) fxRoot.remove(p.m); }
  G.parts = G.parts.filter(p => p.life > 0);
  for (const f of G.fx) { f.life -= dt; if (f.follow) { const w = whoPos(f.follow); if (w) f.s.position.set(w.x, w.y + 0.5, w.z); } else f.s.position.y += (f.vy || 0) * dt;
    f.s.material.opacity = Math.min(1, f.life / 0.3); if (f.life <= 0) fxRoot.remove(f.s); }
  G.fx = G.fx.filter(f => f.life > 0);
  if (G.S && (G.S.party || G.mode === 'ending') && Math.random() < dt * 25) { const p = P.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 16, 9, (Math.random() - 0.5) * 16)); burst(p, null, 1, 0.5); }
}
function whoPos(key) {
  if (key === 'player') return P.pos.clone().add(new THREE.Vector3(0, P.c.height + 0.3, 0));
  const n = G.npcs.find(n => n.id === key || n.id === 'p_' + key || n.ch === key); if (!n) return null;
  return n.pos.clone().add(new THREE.Vector3(0, (n.c.height || 1.8) + 0.3, 0));
}
function npcBy(key) { return G.npcs.find(n => n.id === key || n.id === 'p_' + key || n.ch === key); }
const iconTexCache = {};
function iconSprite(item) {
  if (!iconTexCache[item]) { const it = STORY.ITEMS[item]; const c = canvas(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 4, 32, 32, 30); g.addColorStop(0, 'rgba(255,248,200,0.9)'); g.addColorStop(1, 'rgba(255,248,200,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.drawImage(ART.icon(it ? it.icon : 'star', it && it.col), 16, 16, 32, 32); });
    const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; iconTexCache[item] = t; }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexCache[item], transparent: true })); s.scale.set(1.1, 1.1, 1); return s;
}

// ------------------------------------------------------------ NPC update
function updateNpcs(dt) {
  for (const n of G.npcs) {
    n.t += dt; if (n.hop > 0) n.hop -= dt; if (n.spin > 0) n.spin -= dt; if (n.bang > 0) n.bang -= dt;
    if (n.serve > 0) n.serve -= dt;
    if (n.mounted) { n.pos.copy(P.pos); n.yaw = P.yaw; n.moving = P.moving; }
    else if (n.roam && !n.talking && !G.S.party) {
      const near = P.pos.distanceTo(n.pos) < 3.2;
      if (near) { n.moving = 0; }
      else if (n.wait > 0) { n.wait -= dt; n.moving = 0; }
      else { if (!n.tgt) { const [x0, z0, x1, z1] = n.roam; n.tgt = new THREE.Vector3(x0 + Math.random() * (x1 - x0), 0, z0 + Math.random() * (z1 - z0)); n.stuck = 0; }
        const d = n.tgt.clone().sub(n.pos); d.y = 0; const L = d.length();
        if (L < 0.3) { n.tgt = null; n.wait = 1 + Math.random() * 3; n.moving = 0; }
        else { d.normalize(); n.yaw = lerpAngle(n.yaw, Math.atan2(d.x, d.z), 1 - Math.pow(0.01, dt)); if (!moveEntity(n.pos, d.x * n.speed * dt, d.z * n.speed * dt, 0.4, 0)) { n.stuck += dt; if (n.stuck > 0.6) { n.tgt = null; n.wait = 0.5; } } n.moving = 1; } }
    } else n.moving = 0;
    if (G.S.party && !n.hop && Math.random() < dt * 0.3) n.hop = 0.6;
    const hopY = n.hop > 0 ? Math.abs(Math.sin(n.hop * 10)) * 0.5 : 0;
    const flyY = n.mounted ? P.pos.y : 0;
    n.c.root.position.set(n.pos.x, (n.pos.y || 0) + hopY + flyY - (n.mounted ? 0 : 0), n.pos.z);
    if (n.c.kind === 'doll') {
      n.c.update(dt, n.spin > 0 ? n.t * 14 : n.yaw, camera.position, n.moving || n.bang > 0, n.moving ? (n.speed || 1) * 0.75 : 1.5, n.talking);
      if (n.c.plate) n.c.plate.visible = n.serve > 0; if (n.serve > 0 && n.c.rightHand) n.c.rightHand.rotation.x = -1.3;
    } else if (n.c.kind === 'card') {
      n.c.update(dt, n.spin > 0 ? n.t * 14 : n.yaw, camera.position, n.moving || n.bang > 0, n.moving ? (n.speed || 1) * 0.8 : 1.4, cardTint());
    } else if (n.c.kind === 'model') {
      n.c.root.rotation.y = n.spin > 0 ? n.t * 14 : n.yaw;
      const anim = n.moving ? 'walk' : n.bang > 0 ? (n.c.robot ? 'dance' : 'agree') : (G.S.party && n.c.robot) ? 'dance' : n.serve > 0 ? 'agree' : n.talking ? (n.c.robot ? 'yes' : 'agree') : 'idle';
      n.c.play(anim, 0.3, n.moving ? (n.speed || 1) * 0.9 : 1); n.c.mixer.update(dt);
      if (n.c.plate) n.c.plate.visible = n.serve > 0;
    } else {
      n.c.root.rotation.y = n.spin > 0 ? n.t * 14 : n.yaw;
      animate(n.c, { t: n.t, move: n.moving, fly: n.mounted && P.pos.y > groundAt(P.pos.x, P.pos.z, P.pos.y) + 0.5, bang: n.bang > 0 });
    }
  }
}
function updatePlayerVisual() {
  const c = P.c; const v = G.S.vehicle;
  c.root.visible = true;
  let y = P.pos.y; let row = 0, col = 0;
  if (v === 'dragon') { y += 2.0; } else if (v === 'kart') { y += 0.15; } else if (v === 'hover') { P.board.root.position.set(P.pos.x, P.pos.y - 0.35, P.pos.z); P.board.root.rotation.y = P.yaw; P.board.root.rotation.z = Math.sin(G.t * 3) * 0.04; P.board.glow.material.color.setHSL(0.55, 1, 0.55 + Math.sin(G.t * 6) * 0.1); }
  const hopY = P.hop > 0 ? Math.abs(Math.sin(P.hop * 10)) * 0.5 : 0;
  c.root.position.set(P.pos.x, y + hopY, P.pos.z);
  const yaw = P.spin > 0 ? G.t * 14 : P.yaw;
  const walking = P.moving > 0.1 && v !== 'kart' && v !== 'dragon' && v !== 'hover';
  if (c.kind === 'doll') {
    if (P.lie) { c.root.rotation.set(-Math.PI / 2, 0, 0); c.root.position.set(P.lie.x, P.lie.y + 0.02, P.lie.z + 0.9); c.update(0.016, 0, camera.position, false); c.root.rotation.set(-Math.PI / 2, 0, 0); return; }
    c.root.rotation.x = 0;
    c.update(G.dtFrame || 0.016, yaw, camera.position, walking && P.onGround, Math.max(0.7, P.speed / 3.0));
  } else if (c.kind === 'card') {
    if (P.lie) { c.setView(0); c.pivot.rotation.set(-Math.PI / 2, 0, 0); c.plane.position.set(0, 0, 0); c.plane.rotation.z = 0; c.root.position.set(P.lie.x, P.lie.y + 0.05, P.lie.z + 0.85); return; }
    c.update(G.dtFrame || 0.016, yaw, camera.position, walking && P.onGround, Math.max(0.7, P.speed / 3.2), cardTint());
  } else {
    c.mixer.update(G.dtFrame || 0.016);
    if (P.lie) { c.root.rotation.set(-Math.PI / 2, 0, 0); c.root.position.set(P.lie.x, P.lie.y - 0.05, P.lie.z + 0.5); c.play('idle'); return; }
    c.root.rotation.set(0, 0, 0); c.root.rotation.y = yaw;
    if (walking) { const run = P.speed > 4.6; c.play(run ? 'run' : 'walk', 0.2, run ? Math.min(1.3, P.speed / 6) : Math.max(0.6, P.speed / 2.6)); } else c.play('idle', 0.3);
  }
  c.root.visible = !(P.hurtT > 0 && Math.floor(G.t * 16) % 2);
  // held blaster
  const w = weapon(); const g = w === 'confetti' ? P.gunConfetti : w === 'water' ? P.gunWater : null;
  [P.gunConfetti, P.gunWater].forEach(x => { if (x !== g && x.parent) x.parent.remove(x); });
  if (g && !G.S.party) { if (g.parent !== fxRoot) fxRoot.add(g); const side = yaw + Math.PI / 2; g.position.set(P.pos.x + Math.sin(side) * 0.34 + Math.sin(yaw) * 0.25, y + hopY + 0.95, P.pos.z + Math.cos(side) * 0.34 + Math.cos(yaw) * 0.25); g.rotation.y = yaw; g.position.y += P.shootT > 0 ? 0.05 : 0; }
  // the kart
  if (v === 'kart') { const k = G.vehicles.find(k => k.kind === 'kart'); k.k.root.position.set(P.pos.x, P.pos.y, P.pos.z); k.k.root.rotation.y = P.yaw; k.k.wheels.forEach(wh => wh.rotation.x += P.speed * 0.05); c.root.position.y = P.pos.y + 0.2; }
}

// ------------------------------------------------------------ camera
const TINTS = { home: new THREE.Color(1.2, 1.15, 1.08), wild: new THREE.Color(1.1, 1.16, 1.1), robot: new THREE.Color(0.62, 0.68, 0.9), robotLit: new THREE.Color(0.95, 1.0, 1.15), room: new THREE.Color(1.15, 1.1, 1.02) };
function cardTint() { return TINTS[G.look] || TINTS.home; }
function placeSun(f) { const d = FX.sunDir || new THREE.Vector3(0.5, 0.8, 0.3); sun.position.set(f.x + d.x * 80, f.y + d.y * 80, f.z + d.z * 80); sun.target.position.set(f.x, f.y, f.z); }
function updateCamera(dt) {
  const w = G.world;
  if (G.mode === 'title') { const t = G.t * 0.08; camera.position.set(Math.sin(t) * 22, 11, Math.cos(t) * 22); camera.lookAt(0, 1.5, 0); placeSun(new THREE.Vector3()); return; }
  if (w.interior) { const tx = P.pos.x * 0.4, tz = P.pos.z; camera.position.lerp(new THREE.Vector3(tx, 8.5, tz + 8.5), 1 - Math.pow(0.001, dt)); camera.lookAt(tx, 0.8, tz - 1.2); return; }
  const target = P.pos.clone().add(new THREE.Vector3(0, G.S.vehicle === 'dragon' ? 3 : 1.4, 0));
  const dist = G.S.vehicle === 'dragon' ? camDist + 4 : G.S.vehicle === 'kart' ? camDist + 1 : camDist;
  const want = new THREE.Vector3(target.x + Math.sin(camYaw) * Math.cos(camPitch) * dist, target.y + Math.sin(camPitch) * dist, target.z + Math.cos(camYaw) * Math.cos(camPitch) * dist);
  // keep the camera out of walls: shorten it if a building/collider is between Yaffi and the camera
  const dirv = want.clone().sub(target); const full = dirv.length(); dirv.normalize(); let tmin = full;
  for (const c of w.colliders) { if (!colliderOn(c) || c.r != null || c.top < 1.6 || c.onlyFlying) continue;
    const t = rayBox(target, dirv, c.minX, 0, c.minZ, c.maxX, Math.min(c.top, 60), c.maxZ); if (t !== null && t < tmin) tmin = t; }
  if (tmin < full) want.copy(target).addScaledVector(dirv, Math.max(1.2, tmin - 0.35));
  want.y = Math.max(want.y, groundAt(want.x, want.z, 99) + 0.6);
  camera.position.lerp(want, tmin < full ? 1 - Math.pow(0.00001, dt) : 1 - Math.pow(0.0005, dt));
  if (G.shakeT > 0) { G.shakeT -= dt; camera.position.x += (Math.random() - 0.5) * 0.3; camera.position.y += (Math.random() - 0.5) * 0.3; }
  camera.lookAt(target);
  placeSun(P.pos);
}

// ------------------------------------------------------------ interaction
function findTarget() {
  if (!G.world) return null; let best = null, bd = 99;
  const fwd = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw));
  const consider = (o, d, pos) => { const to = pos.clone().sub(P.pos).setY(0); const facing = to.lengthSq() > 0.01 ? to.normalize().dot(fwd) : 1; const sc = d - facing * 0.6; if (sc < bd) { bd = sc; best = o; } };
  if (G.S.vehicle === 'dragon') return { type: 'dismount' };
  if (G.S.vehicle === 'kart') return { type: 'dismount' };
  for (const n of G.npcs) { if (n.mounted) continue; const d = n.pos.distanceTo(P.pos.clone().setY(n.pos.y || 0)); const r = n.ch === 'dragon' ? 3.4 : n.ch === 'robot' ? 2.8 : 2.3; if (d < r) consider({ type: 'npc', n }, d, n.pos); }
  for (const a of G.world.acts) { const d = Math.hypot(a.x - P.pos.x, a.z - P.pos.z); if (d < a.r && Math.abs(P.pos.y - (a.y - 1.2)) < 2) consider({ type: 'act', a }, d + 0.3, new THREE.Vector3(a.x, 0, a.z)); }
  if (G.vehicles) for (const k of G.vehicles) if (G.S.flags[k.need] && k.k.root.position.distanceTo(P.pos) < 2.6) consider({ type: 'kart', k }, k.k.root.position.distanceTo(P.pos), k.k.root.position);
  return best;
}
function pickupVisible(p) { const f = G.S.flags; if (f[p.flag]) return false; if (p.need && !f[p.need]) return false; return true; }
function action() {
  AUDIO.unlock();
  if (G.mode !== 'play') return;
  if (G.dlg) { dialogAdvance(); return; }
  if (G.busy) return;
  const t = findTarget(); if (!t) return;
  if (t.type === 'dismount') { dismount(); return; }
  if (t.type === 'kart') { mount('kart'); return; }
  if (t.type === 'npc') {
    const n = t.n; n.talking = true; n.moving = 0;
    const to = P.pos.clone().sub(n.pos); n.yaw = Math.atan2(to.x, to.z); P.yaw = n.yaw + Math.PI;
    const key = n.id.replace(/^p_/, '');
    const lines = n.party ? [[nameOf(n), partyIdle(key)]] : (STORY.N[key] ? STORY.N[key](n) : [[nameOf(n), '...']]);
    if (n.ch === 'cela') AUDIO.sfx('meow');
    say(lines, () => { n.talking = false; save(); });
  } else if (t.type === 'act') { const fn = STORY.A[t.a.act]; if (fn) say(fn(t.a), () => save()); }
}
function collect(p) {
  {
    G.S.flags[p.flag] = true; p.mesh.parent && p.mesh.parent.remove(p.mesh); G.give(p.item);
    burst(new THREE.Vector3(p.x, p.y, p.z), null, 14, 3);
    const it = STORY.ITEMS[p.item]; const f = G.S.flags;
    const extra = p.item === 'cell_hidden' ? ` (${G.S.inv.cell_hidden || 0}/3)` : p.item === 'star' ? ` (${['star_home', 'star_wild', 'star_robot'].filter(k => f[k]).length}/3)` : p.item.startsWith('kart_') ? ` (${['kp_engine', 'kp_wheel', 'kp_steer'].filter(k => f[k]).length}/3)` : '';
    say([['', 'You found ' + it.name + '!' + extra], ['', it.desc]]);
  }
}
function autoCollect() {
  if (G.mode !== 'play' || G.dlg || G.busy) return;
  const c = P.pos.clone().add(new THREE.Vector3(0, G.S.vehicle === 'dragon' ? 2.2 : 0.8, 0));
  for (const p of G.pickups) { if (!pickupVisible(p)) continue; if (c.distanceTo(new THREE.Vector3(p.x, p.y, p.z)) < (G.S.vehicle === 'dragon' ? 2.4 : 1.35)) { collect(p); return; } }
}
const NAME = { pakrt: 'Pak RT', mama: 'Mama', papa: 'Papa', ean: 'Ean', lia: 'Kak Lia', fathur: 'Bang Fathur', jisha: 'Jisha', imas: 'Ceu Imas', baba: 'Baba', farhan: 'Farhan', eja: 'Bang Eja', barista: 'Barista', cela: 'Cela', ghost: 'Boo', dragon: 'Kronodra', robot: 'Commander Gardatron', cmd: 'Commander Gardatron', fisher: 'Uncle Ujang', nurse: 'Nurse Rini', clerk: 'Shopkeeper Budi', elder: 'Grandpa Tick', drone: 'Drone', drone1: 'Drone B-07', drone2: 'Drone K-99' };
function nameOf(n) { return NAME[n.id.replace(/^p_/, '')] || NAME[n.ch] || n.id; }
function partyIdle(k) { const L = { mama: 'Have another slice of cake, dear.', papa: 'Papa wants a photo. Smile!', jisha: 'Do you like the party? 🥰', cela: 'Meow~', ghost: 'Hehehe. Where is my spoon?', dragon: 'I shall remember this moment for 300 years.', cmd: '...and on page 31, I wish to discuss the meaning of friendship.' }; return L[k] || 'Happy birthday, Yaffi! 🎉'; }
function checkTriggers() {
  const w = G.world;
  for (const d of w.doors) { if (Math.abs(P.pos.x - d.x) < d.w / 2 + 0.2 && P.pos.z > d.z - 0.1 && P.pos.z < d.z + 0.9 && P.pos.y < 0.5 && !G.S.vehicle) {
    const inZ = (keys.up || joy.y < -0.3); const towardDoor = Math.cos(P.yaw) < -0.5; if (towardDoor && P.moving > 0.1) { G.S.ret = { map: w.id, x: d.x, z: d.z + 1.8 }; warp(d.to, null, Math.PI); return; } } }
  for (const e of w.exits) { if (Math.abs(P.pos.x - e.x) < e.w / 2 && P.pos.z > e.z - 0.6) { let r = G.S.ret; if (!r || r.map !== w.exitTo) { const od = G.W[w.exitTo].doors.find(dd => dd.to === w.id); r = { map: w.exitTo, x: od.x, z: od.z + 1.8 }; } warp(r.map, [r.x, 0, r.z], 0); return; } }
  for (const p of w.portals) { const act = p.to === 'home' || STORY.portalActive(p); if (act && Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < 1.2 && G.S.vehicle !== 'dragon') {
    AUDIO.sfx('portal'); if (p.to === 'home') { const src = G.W.home.portals.find(q => q.world === w.id); warp('home', [src.x, 0, src.z + 3], 0); } else warp(p.to, null, Math.PI); return; } }
}
function warp(id, spawn, yaw) {
  G.busy = true; const fade = $('fade'); fade.style.background = '#fff'; fade.style.opacity = 1; AUDIO.sfx('door');
  setTimeout(() => {
    if (G.S.vehicle === 'kart') { const k = G.vehicles.find(k => k.kind === 'kart'); if (k) { k.k.root.position.set(P.pos.x, 0, P.pos.z); } G.S.vehicle = null; }
    enterWorld(id, spawn, yaw);
    if (id === 'wild' && !G.S.flags.visited_wild) { G.S.flags.visited_wild = true; setTimeout(() => G.questToast('Arrived at The Wild Dimension'), 400); }
    if (id === 'robot' && !G.S.flags.visited_robot) { G.S.flags.visited_robot = true; setTimeout(() => G.questToast('Arrived at Mekatron'), 400); }
    save(); setTimeout(() => { fade.style.opacity = 0; G.busy = false; }, 80);
  }, 380);
}

// ------------------------------------------------------------ dialogue (same as the 2D version)
const PORTRAITS = { 'Yaffi': 'yaffi', 'Mama': 'mama', 'Papa': 'papa', 'Ean': 'ean', 'Kak Lia': 'lia', 'Bang Fathur': 'fathur', 'Jisha': 'jisha', 'Pak RT': 'pakrt', 'Ceu Imas': 'imas', 'Cela': 'cela', 'Barista': 'barista', 'Grandpa Tick': 'elder', 'Boo': 'ghost', 'Kronodra': 'dragon', 'Uncle Ujang': 'fisher', 'Nurse Rini': 'nurse', 'Shopkeeper Budi': 'clerk', 'Commander Gardatron': 'robot', 'Farhan': 'farhan', 'Baba': 'baba', 'Bang Eja': 'eja', 'Drone': 'drone' };
const SMALL_P = new Set(['ghost', 'drone', 'cela', 'dragon']);
function say(list, done) { G.dlg = { q: list.slice(), done, cur: null, shown: 0, choice: null }; nextLine(); }
G.say = say;
function nextLine() {
  const d = G.dlg; if (!d) return;
  while (d.q.length) {
    const it = d.q.shift();
    if (typeof it === 'function') { const r = it(); if (Array.isArray(r)) d.q.unshift(...r); if (!G.dlg) return; continue; }
    if (Array.isArray(it)) { showLine(it[0], it[1]); return; }
    if (it && it.q) { showLine(it.q[0], it.q[1], it.opts); return; }
    if (it && it.act) { const fn = ACTIONS[it.act]; if (!fn) continue; d.cur = null; $('dialog').classList.add('hidden'); $('portrait').classList.add('hidden'); lastP = null; let fin = false; fn(it, () => { if (fin) return; fin = true; if (G.dlg !== d) return; nextLine(); }); return; }
  }
  closeDialog();
}
let lastP = null;
function showLine(name, text, opts) {
  const d = G.dlg; d.cur = { name, text, opts }; d.shown = 0; d.choice = null;
  $('dialog').classList.remove('hidden');
  const key = PORTRAITS[name], img = $('portrait'), dlg = $('dialog');
  if (!key) { img.classList.add('hidden'); dlg.classList.remove('has-portrait', 'pl'); lastP = null; }
  else { const left = key === 'yaffi'; if (lastP !== key) { img.src = 'assets/portraits/' + key + '.png' + VERSION; img.classList.remove('pop'); void img.offsetWidth; img.classList.add('pop'); }
    img.classList.remove('hidden'); img.classList.toggle('left', left); img.classList.toggle('small', SMALL_P.has(key)); dlg.classList.add('has-portrait'); dlg.classList.toggle('pl', left); lastP = key; }
  $('dlg-name').textContent = name || ''; $('dlg-text').textContent = ''; $('dlg-choices').innerHTML = ''; $('dlg-next').style.visibility = 'hidden';
}
function finishTyping() {
  const d = G.dlg; d.shown = d.cur.text.length; $('dlg-text').textContent = d.cur.text;
  if (d.cur.opts && !d.choice) { d.choice = { i: 0, opts: d.cur.opts }; const box = $('dlg-choices');
    d.cur.opts.forEach((o, i) => { const b = document.createElement('button'); b.className = 'pbtn' + (i === 0 ? ' sel' : ''); b.textContent = o[0]; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pick(i); }); box.appendChild(b); }); }
  else if (!d.cur.opts) $('dlg-next').style.visibility = 'visible';
}
function moveChoice(dir) { const c = G.dlg.choice; if (!c) return; const n = c.opts.length; c.i = (dir === 'down' || dir === 'right') ? (c.i + 1) % n : (c.i - 1 + n) % n; [...$('dlg-choices').children].forEach((b, i) => b.classList.toggle('sel', i === c.i)); AUDIO.sfx('blip'); }
function pick(i) { const d = G.dlg; if (!d || !d.choice) return; const o = d.choice.opts[i]; AUDIO.sfx('select'); d.q.unshift(...(o[1] || [])); d.choice = null; nextLine(); }
function closeDialog() { const d = G.dlg; G.dlg = null; $('dialog').classList.add('hidden'); $('portrait').classList.add('hidden'); lastP = null; G.npcs = G.npcs.filter(n => { if (n.temp) { fxRoot.remove(n.c.root); return false; } return true; }); P.lie = null; updateHUD(); if (d && d.done) d.done(); }
function dialogAdvance() { const d = G.dlg; if (!d || !d.cur) return; if (d.shown < d.cur.text.length) { finishTyping(); return; } if (d.choice) { pick(d.choice.i); return; } AUDIO.sfx('blip'); nextLine(); }

// ------------------------------------------------------------ G api used by story.js
G.give = (id, n = 1) => { G.S.inv[id] = (G.S.inv[id] || 0) + n; const it = STORY.ITEMS[id]; toast('Got: ' + (it ? it.name : id) + (n > 1 ? ' x' + n : ''), id); AUDIO.sfx('item'); P.hop = 0.5; floatText(P.pos.clone().add(new THREE.Vector3(0, 2.4, 0)), '✨'); save(); updateHUD(); };
G.take = (id, n = 1) => { G.S.inv[id] = Math.max(0, (G.S.inv[id] || 0) - n); if (!G.S.inv[id]) delete G.S.inv[id]; };
G.sfx = n => AUDIO.sfx(n); G.music = n => AUDIO.music(n);
G.questToast = t => { toast('★ ' + t); AUDIO.sfx('quest'); updateHUD(); save(); };
G.shake = t => { G.shakeT = 0.6; }; G.flash = () => { const f = $('fade'); f.style.background = '#fff'; f.style.transition = 'none'; f.style.opacity = 0.9; requestAnimationFrame(() => { f.style.transition = 'opacity .5s'; f.style.opacity = 0; }); };
let glitchBoss = null;
G.glitch = on => { if (on && !glitchBoss) { glitchBoss = makeGlitch(); glitchBoss.root.scale.setScalar(2.6); glitchBoss.root.position.set(0, 2.2, 0); fxRoot.add(glitchBoss.root); } if (!on && glitchBoss) { burst(new THREE.Vector3(0, 3.5, 0), null, 60, 8); fxRoot.remove(glitchBoss.root); glitchBoss = null; } };
G.mount = mount;
function iconFor(id) { const it = STORY.ITEMS[id]; return ART.icon(it ? it.icon : 'star', it && it.col); }
function toast(text, itemId) { const el = document.createElement('div'); el.className = 'toast'; if (itemId) el.appendChild(iconFor(itemId)); el.appendChild(document.createTextNode(text)); const tb = $('toasts'); tb.appendChild(el); while (tb.children.length > 3) tb.firstChild.remove(); setTimeout(() => el.remove(), 2800); }
function blackout(text, ms, mid, done) { const fade = $('fade'); fade.style.background = '#120c1e'; fade.textContent = text; fade.classList.add('story'); fade.style.opacity = 1;
  setTimeout(() => { mid && mid(); setTimeout(() => { fade.style.opacity = 0; setTimeout(() => { fade.textContent = ''; fade.classList.remove('story'); fade.style.background = '#fff'; done && done(); }, 380); }, ms); }, 400); }
const later = (ms, fn) => setTimeout(fn, ms);
function walkTo(x, z, done) { G.auto = { x, z, done }; }

// ------------------------------------------------------------ ACTIONS (animated moments in the story)
const ACTIONS = {
  wait(it, done) { later(it.ms || 600, done); },
  emote(it, done) { emoteOn(it.who, it.txt, (it.ms || 1100) / 1000); const n = npcBy(it.who); if (it.hop) { if (it.who === 'player') P.hop = 0.6; else if (n) n.hop = 0.6; } later(it.ms || 1100, done); },
  hop(it, done) { const n = npcBy(it.who); if (n) n.hop = 0.7; else P.hop = 0.7; later(700, done); },
  mount(it, done) { mount(it.v); done(); },
  nap(it, done) {
    const bed = G.world.bed; if (!bed) return done();
    walkTo(bed.x + 1.6, bed.z + 1.2, () => {
      P.lie = { x: bed.x, y: 0.9, z: bed.z + 0.4 }; AUDIO.sfx('blip');
      const z = setInterval(() => floatText(new THREE.Vector3(bed.x, 1.6, bed.z - 0.6), Math.random() < 0.5 ? 'z' : 'Z', 1.4), 450);
      later(2600, () => blackout('3 hours later...', 1300, () => { clearInterval(z); P.lie = null; P.pos.set(bed.x + 1.6, 0, bed.z + 1.2); P.yaw = 0;
        const c = spawnNpc({ id: 'tmp_cela', ch: 'cela', x: bed.x + 2.8, z: bed.z + 2.2, rot: -2.3 }); c.temp = true; G.npcs.push(c); },
        () => { emoteOn('tmp_cela', '😑', 2.4); emoteOn('player', '💦', 1.2); later(1300, done); }));
    });
  },
  pet(it, done) { const n = npcBy('cela'); if (!n) return done(); P.hop = 0.35; for (let i = 0; i < 5; i++) later(i * 160, () => floatText(n.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.8, 0)), '❤️', 1)); n.hop = 0.4; emoteOn('cela', '😻', 1.3); later(1300, done); },
  celaEat(it, done) { const n = npcBy('cela'); if (!n) return done(); emoteOn('cela', '🐟', 0.9); later(800, () => { for (let i = 0; i < 4; i++) later(i * 200, () => { floatText(n.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), 'nom', 0.8); n.hop = 0.2; }); }); later(1900, done); },
  concert(it, done) { const n = npcBy('eja'); if (!n) return done(); n.bang = 3.2; AUDIO.sfx('riff'); G.shakeT = 0.6;
    const iv = setInterval(() => floatText(n.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.6, 2, 0)), ['♪', '♫', '🤘', '⚡'][Math.floor(Math.random() * 4)], 1.2), 170);
    later(1500, () => { AUDIO.sfx('riff'); G.shakeT = 0.5; }); later(3200, () => { clearInterval(iv); emoteOn('player', '😵', 1.2); later(1200, done); }); },
  drum(it, done) { G.shakeT = 0.2; AUDIO.sfx('bump'); floatText(P.pos.clone().add(new THREE.Vector3(0, 2, 0)), '💥'); const n = npcBy('eja'); if (n) later(300, () => { n.hop = 0.6; emoteOn('eja', '🤘', 1); }); later(900, done); },
  heal(it, done) { AUDIO.sfx('quest'); for (let i = 0; i < 10; i++) later(i * 110, () => floatText(P.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 0.5 + Math.random() * 1.5, 0)), '✦', 0.8)); P.hop = 0.5; G.S.hp = 5; updateHUD(); later(1300, done); },
  salute(it, done) { P.hop = 0.5; emoteOn('player', '🫡', 1.1); const n = npcBy('cmd'); later(500, () => { if (n) n.hop = 0.5; }); later(1200, done); },
  catpose(it, done) { P.spin = 0.9; later(900, () => { P.hop = 0.4; emoteOn('player', '=^･ω･^=', 1.6); AUDIO.sfx('meow'); }); later(2100, () => { emoteOn('cmd', '!?', 1); later(900, done); }); },
  timeskip(it, done) { emoteOn('dragon', '⏩', 1.2); later(500, () => { G.flash(); AUDIO.sfx('portal'); G.shakeT = 0.3; }); later(1400, done); },
  spoon(it, done) { const n = npcBy('ghost'); if (n) { n.spin = 1; burst(n.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), null, 12, 3); } later(1100, done); },
  sparks(it, done) { const base = it.prop === 'terminal' ? new THREE.Vector3(8, 1.6, -22) : P.pos.clone().add(new THREE.Vector3(0, 1.2, 0));
    for (let i = 0; i < 8; i++) later(i * 120, () => { burst(base, '#ffe28a', 5, 4); G.shakeT = 0.1; AUDIO.sfx('bump'); }); P.hop = 0.4; later(1200, () => { G.flash(); done(); }); },
  rumble(it, done) { G.shakeT = 1; AUDIO.sfx('portal'); later(1100, () => { G.flash(); applyDyn(); done(); }); },
  imas(it, done) { const n = npcBy('imas'); if (n && n.c.kind === 'doll') { if (!n.c.plate) { const pl = makePlate(); n.c.plate = pl.root || pl; n.c.rightHand.add(n.c.plate); n.c.plate.scale.setScalar(0.7); n.c.plate.position.set(0, -0.27, 0.06); } n.serve = 2.2; n.hop = 0.4; } else if (n && n.c.kind === 'model') { if (!n.c.plate && n.c.handBone) { const pl = makePlate(); n.c.plate = pl.root || pl; n.c.handBone.add(n.c.plate); n.c.plate.scale.setScalar(1 / n.c.model.scale.x); n.c.plate.position.set(0, 12, 6); } n.serve = 2.2; n.hop = 0.4; } AUDIO.sfx('select'); later(400, () => emoteOn('imas', it.txt || '🍛', 1.2)); later(1800, done); },
  chug(it, done) { for (let i = 0; i < 17; i++) later(i * 90, () => floatText(P.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2, 1.8, 0)), '🥤', 0.8)); emoteOn('imas', '😱', 1.6); later(1700, done); },
  party(it, done) {
    const k = it.k;
    if (k === 'cheer') { G.npcs.forEach(n => n.hop = 0.8 + Math.random() * 0.3); P.hop = 0.8; AUDIO.sfx('fanfare'); for (let i = 0; i < 6; i++) later(i * 150, () => burst(new THREE.Vector3((Math.random() - 0.5) * 10, 5, (Math.random() - 0.5) * 10), null, 20, 6)); return later(1600, done); }
    if (k === 'spoon') { const n = npcBy('ghost'); if (n) n.spin = 1.2; later(700, () => { setCake('spoon'); G.flash(); AUDIO.sfx('glitch'); }); return later(1500, done); }
    if (k === 'candles') { emoteOn('dragon', '⏪', 1); later(700, () => { setCake('candles'); G.flash(); AUDIO.sfx('portal'); }); return later(1600, done); }
    if (k === 'alarm') { const n = npcBy('cmd'); if (n) n.hop = 0.6; G.alarmT = 2.6; G.shakeT = 1.4; setCake('cake'); const iv = setInterval(() => AUDIO.sfx('glitch'), 300); later(2600, () => { clearInterval(iv); done(); }); return; }
    if (k === 'ribbon') { emoteOn('cela', '🎀', 1.4); const n = npcBy('cela'); if (n) n.hop = 0.5; return later(1400, done); }
    if (k === 'stars') { for (let i = 0; i < 3; i++) later(i * 300, () => { const s = iconSprite('star'); s.position.set(P.pos.x + (i - 1) * 1.2, 2, P.pos.z); fxRoot.add(s); G.fx.push({ s, life: 2.4, max: 2.4, vy: 5 }); }); later(1200, () => G.flash()); return later(2300, done); }
    if (k === 'speech') { emoteOn('cmd', '📜', 2); const n = npcBy('cmd'); if (n) n.hop = 0.6; return later(1600, done); }
    if (k === 'jisha') { const n = npcBy('jisha'); if (!n) return done(); const to = n.pos.clone().sub(P.pos).setY(0); const d = to.length(); to.normalize(); walkTo(n.pos.x - to.x * 1.0, n.pos.z - to.z * 1.0, () => { P.yaw = Math.atan2(to.x, to.z); n.yaw = P.yaw + Math.PI; emoteOn('jisha', '💗', 1.4); later(1300, done); }); return; }
    done();
  }
};
G.ACTIONS = ACTIONS;
let cakeObj = null;
function setCake(kind) {
  if (cakeObj) fxRoot.remove(cakeObj); cakeObj = new THREE.Group(); cakeObj.position.set(0, 1.35, 0);
  if (kind === 'spoon') { const s = new THREE.Group(); s.add(box(0.2, 2.2, 0.1, toon('#d6dde8'), 0, 1.1, 0)); const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), toon('#d6dde8')); bowl.scale.set(1, 1.3, 0.35); bowl.position.y = 2.4; s.add(bowl); s.rotation.z = -0.4; cakeObj.add(s); }
  else { cakeObj.add(box(1.1, 0.5, 1.1, toon('#fff3dc'), 0, 0.25, 0)); cakeObj.add(box(1.12, 0.12, 1.12, toon('#ff8fa3'), 0, 0.35, 0)); cakeObj.add(box(0.8, 0.35, 0.8, toon('#fff3dc'), 0, 0.68, 0));
    const n = kind === 'candles' ? 36 : 5; for (let i = 0; i < n; i++) { const x = kind === 'candles' ? ((i % 6) - 2.5) * 0.14 : (i - 2) * 0.15, z = kind === 'candles' ? (Math.floor(i / 6) - 2.5) * 0.14 : 0; cakeObj.add(box(0.05, 0.25, 0.05, toon(['#5aa0d6', '#ff8fa3', '#7cc46b', '#f2c94c', '#c9a0ff'][i % 5]), x, 1.0, z)); cakeObj.add(box(0.06, 0.08, 0.06, new THREE.MeshBasicMaterial({ color: '#ffd98a' }), x, 1.17, z)); } }
  fxRoot.add(cakeObj);
}

// ------------------------------------------------------------ HUD & menu
function updateHUD() {
  if (!G.S || G.mode !== 'play') return;
  const L = STORY.level(); $('hud-level').textContent = `LEVEL ${L.n} · ${L.name.toUpperCase()}`;
  $('hud-obj').textContent = '➤ ' + (G.S.party ? 'Enjoy the party!' : STORY.objective());
  const w = weapon(); const combat = !!w && !G.world.interior;
  $('hearts').classList.toggle('hidden', !combat); $('hearts').textContent = '❤️'.repeat(G.S.hp) + '🤍'.repeat(5 - G.S.hp);
  $('btn-fire').classList.toggle('hidden', !combat); $('crosshair').classList.toggle('hidden', !combat || isTouch);
  $('btn-board').classList.toggle('hidden', !G.S.inv.hoverboard || G.world.interior);
  $('btn-down').classList.toggle('hidden', G.S.vehicle !== 'dragon');
  const v = G.S.vehicle; $('veh').textContent = v === 'kart' ? '🏎️ Go-kart — E to get out' : v === 'hover' ? '🛹 Hoverboard — V to step off' : v === 'dragon' ? (isTouch ? '🐉 Flying — ⤒ up · ⤓ down · A land' : '🐉 Flying — Space up · Shift down · E land') : ''; $('veh').classList.toggle('hidden', !v);
}
setInterval(updateHUD, 800);
function updatePrompt() {
  const el = $('prompt'); if (G.mode !== 'play' || G.dlg || G.busy) { el.classList.add('hidden'); return; }
  const t = findTarget(); G.target = t; if (!t) { el.classList.add('hidden'); return; }
  let txt = '';
  if (t.type === 'npc') txt = 'Talk to ' + nameOf(t.n); else if (t.type === 'act') txt = 'Check'; else if (t.type === 'pickup') txt = 'Pick up'; else if (t.type === 'kart') txt = 'Drive the go-kart'; else if (t.type === 'dismount') { el.classList.add('hidden'); return; }
  el.textContent = (isTouch ? 'A' : 'E') + ' · ' + txt; el.classList.remove('hidden');
}
function toggleMenu(force) { if (G.mode !== 'play' || G.dlg) return; const el = $('menu'); const open = force != null ? force : el.classList.contains('hidden'); el.classList.toggle('hidden', !open); if (open) { renderQuests(); renderInv(); AUDIO.sfx('select'); } }
function renderQuests() {
  const q = STORY.quests(); let h = '';
  q.main.slice().reverse().forEach(x => { const done = x.steps.every(s => s[1]); h += `<div class="quest ${done ? 'done' : ''}"><span class="lvl">LEVEL ${x.lvl}</span><h3>${x.title}${done ? ' ✔' : ''}</h3><ul>${x.steps.map(s => `<li class="${s[1] ? 'ok' : ''}">${s[0]}</li>`).join('')}</ul></div>`; });
  if (q.side.length) { h += '<div class="quest"><span class="lvl">SIDE QUESTS</span></div>'; q.side.forEach(x => { const done = x.steps.every(s => s[1]); h += `<div class="quest ${done ? 'done' : ''}"><h3>${x.title}${done ? ' ✔' : ''}</h3><ul>${x.steps.map(s => `<li class="${s[1] ? 'ok' : ''}">${s[0]}</li>`).join('')}</ul></div>`; }); }
  const f = G.S.flags; h += `<div class="stats">Secret Stars: ${['star_home', 'star_wild', 'star_robot'].filter(k => f[k]).length}/3 · Cela pets: ${f.pet_cela || 0} · Chaos level: ${G.S.chaos || 0}</div>`;
  $('tab-quest').innerHTML = h;
}
function renderInv() { const box = $('tab-inv'); box.innerHTML = ''; const ids = Object.keys(G.S.inv); if (!ids.length) { box.innerHTML = '<p class="hint">Your bag is empty.</p>'; return; }
  const grid = document.createElement('div'); grid.className = 'inv'; ids.forEach(id => { const it = STORY.ITEMS[id] || { name: id, desc: '' }; const d = document.createElement('div'); d.className = 'item'; d.appendChild(iconFor(id)); const t = document.createElement('div'); t.innerHTML = `<b>${it.name}${G.S.inv[id] > 1 ? ' x' + G.S.inv[id] : ''}</b><span>${it.desc}</span>`; d.appendChild(t); grid.appendChild(d); }); box.appendChild(grid); }
document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => { document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === b)); ['quest', 'inv', 'sys'].forEach(t => $('tab-' + t).classList.toggle('hidden', t !== b.dataset.tab)); AUDIO.sfx('blip'); }));
$('btn-menu').addEventListener('click', () => toggleMenu()); $('btn-close').addEventListener('click', () => toggleMenu(false));
$('btn-save').addEventListener('click', () => { save(); toast('Game saved!'); AUDIO.sfx('select'); });
$('btn-totitle').addEventListener('click', () => { save(); toggleMenu(false); toTitle(); });
$('btn-music').addEventListener('click', () => { const on = AUDIO.toggle(); $('btn-music').style.opacity = on ? 1 : 0.4; });

// ------------------------------------------------------------ save / load
function save() { if (!G.S || G.mode !== 'play' || G.S.party) return; G.S.x = P.pos.x; G.S.z = P.pos.z; G.S.yaw = P.yaw; try { localStorage.setItem(SAVE_KEY, JSON.stringify(G.S)); } catch (e) {} }
G.save = save;
function loadSave() { try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function endings() { try { return JSON.parse(localStorage.getItem(END_KEY) || '[]'); } catch (e) { return []; } }

// ------------------------------------------------------------ title / start / ending
function toTitle() {
  G.mode = 'title'; G.dlg = null; $('dialog').classList.add('hidden'); $('portrait').classList.add('hidden');
  ['hud', 'hud-btns', 'ending', 'menu', 'howto', 'prompt', 'hearts', 'veh', 'crosshair'].forEach(id => $(id).classList.add('hidden')); $('title').classList.remove('hidden'); document.body.classList.remove('playing');
  G.S = freshState(); G.S.flags.intro_done = true; G.S.flags.core_restored = true; enterWorld('home');
  $('btn-continue').disabled = !loadSave();
  const e = endings(); $('title-endings').textContent = e.length ? `Endings unlocked: ${e.length}/4 (${e.map(k => STORY.ENDINGS[k].title.replace(' Ending', '')).join(', ')})` : '';
  AUDIO.music('title');
}
function startGame(state) {
  AUDIO.unlock(); G.S = state; G.S.hp = G.S.hp || 5;
  $('title').classList.add('hidden'); $('hud').classList.remove('hidden'); $('hud-btns').classList.remove('hidden'); document.body.classList.add('playing');
  G.mode = 'play'; enterWorld(G.S.map, [G.S.x, 0, G.S.z], G.S.yaw); setCake(null); if (!G.S.party) { fxRoot.remove(cakeObj); }
  updateHUD();
  if (!G.S.flags.intro_done) setTimeout(() => say(STORY.intro()), 600);
}
let confirmArmed = 0;
$('btn-new').addEventListener('click', () => { if (loadSave() && Date.now() - confirmArmed > 3000) { confirmArmed = Date.now(); $('btn-new').textContent = 'Sure? Tap again'; setTimeout(() => $('btn-new').textContent = 'New Game', 3000); return; } startGame(freshState()); });
$('btn-continue').addEventListener('click', () => { const s = loadSave(); if (s) { s.party = null; s.vehicle = null; startGame(s); } });
$('btn-howto').addEventListener('click', () => $('howto').classList.remove('hidden'));
$('btn-howto-close').addEventListener('click', () => $('howto').classList.add('hidden'));
G.startEnding = () => {
  const kind = STORY.endingKind(); save();
  G.busy = true; const fade = $('fade'); fade.style.opacity = 1;
  setTimeout(() => {
    G.S.party = kind; G.S.vehicle = null; enterWorld('home', [0, 0, 6.5], Math.PI); camYaw = 0.0; camPitch = 0.35; setCake('cake');
    AUDIO.music('party'); AUDIO.sfx('fanfare'); fade.style.opacity = 0; G.busy = false; updateHUD();
    setTimeout(() => say(STORY.partyScript(kind), () => showEnding(kind)), 900);
  }, 500);
};
function showEnding(kind) {
  const e = endings(); if (!e.includes(kind)) { e.push(kind); try { localStorage.setItem(END_KEY, JSON.stringify(e)); } catch (x) {} }
  const E = STORY.ENDINGS[kind]; $('end-kind').textContent = '✦ NEW ENDING UNLOCKED ✦'; $('end-title').textContent = E.title; $('end-text').textContent = E.text;
  $('end-count').textContent = `Endings unlocked: ${e.length}/4. ` + (e.length < 4 ? 'Choose "Continue" on the main menu to keep exploring and find the other endings.' : 'You found ALL the endings! 🏆');
  $('ending').classList.remove('hidden'); G.mode = 'ending'; $('hud').classList.add('hidden');
}
$('btn-end').addEventListener('click', () => { G.S.party = null; G.mode = 'play'; P.pos.set(0, 0, 7); save(); if (cakeObj) fxRoot.remove(cakeObj); toTitle(); });

// ------------------------------------------------------------ UI layout (512x288 stage scaled over a full-screen 3D canvas)
function layoutUI() {
  const W = window.innerWidth, H = window.innerHeight, st = $('stage');
  const s = Math.min(W / 512, H / 288); st.style.transform = `scale(${s})`; st.style.left = Math.round((W - 512 * s) / 2) + 'px'; st.style.top = Math.round((H - 288 * s) / 2) + 'px';
}

// ------------------------------------------------------------ main loop
let last = performance.now();
const TEST = new URLSearchParams(location.search).has('test');
const perf = { acc: 0, n: 0, pr: PIXR };
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  tick(dt, true);
  // adaptive resolution: if the device struggles, render fewer pixels (keeps it smooth on phones)
  if (!TEST && G.mode === 'play') { perf.acc += dt; perf.n++; if (perf.acc > 3) { const avg = perf.acc / perf.n; perf.acc = 0; perf.n = 0;
      if (avg > 1 / 45 && perf.pr > 0.5) { perf.pr = Math.max(0.5, perf.pr - 0.15); renderer.setPixelRatio(perf.pr); FX.setSize(window.innerWidth, window.innerHeight, perf.pr); }
      else if (avg < 1 / 58 && perf.pr < PIXR) { perf.pr = Math.min(PIXR, perf.pr + 0.1); renderer.setPixelRatio(perf.pr); FX.setSize(window.innerWidth, window.innerHeight, perf.pr); } } }
  if (!TEST) requestAnimationFrame(loop);
}
function tick(dt, render) {
  G.t += dt; G.dtFrame = dt; WIND.value = G.t;
  try {
    if (G.mode === 'play' || G.mode === 'ending') { updatePlayer(dt); updateCombat(dt); }
    if (G.dlg && G.dlg.cur && G.dlg.shown < G.dlg.cur.text.length) { G.dlg.shown = Math.min(G.dlg.cur.text.length, G.dlg.shown + dt * 55); $('dlg-text').textContent = G.dlg.cur.text.slice(0, Math.floor(G.dlg.shown)); if (Math.floor(G.dlg.shown) % 3 === 0) AUDIO.sfx('blip'); if (G.dlg.shown >= G.dlg.cur.text.length) finishTyping(); }
    updateNpcs(dt); updateParticles(dt); updateCamera(dt);
    if (G.mode !== 'title') updatePlayerVisual(); else P.c && (P.c.root.visible = false);
    for (const p of G.pickups) { p.mesh.visible = pickupVisible(p); p.mesh.position.y = p.y + Math.sin(G.t * 2 + p.x) * 0.12; }
    for (const p of (G.world ? G.world.portals : [])) { p.ring.rotation.z += dt; p.disc.material.opacity = 0.35 + Math.sin(G.t * 3) * 0.12; }
    if (G.world && G.world.id === 'home') for (const d of G.world.dyn) if (d.kind === 'bunting') d.g.visible = !(G.S.flags.intro_done && !G.S.flags.core_restored && Math.floor(G.t * 6) % 7 === 0);
    if (glitchBoss) { glitchBoss.root.rotation.y += dt * 2; glitchBoss.root.position.y = 2.6 + Math.sin(G.t * 4) * 0.3; glitchBoss.bits.forEach((b, i) => { const a = G.t * 4 + i * 1.3; b.position.set(Math.cos(a) * 0.7, Math.sin(a * 1.7) * 0.4, Math.sin(a) * 0.7); }); }
    alarmLight.intensity = G.alarmT > 0 && Math.floor(G.t * 6) % 2 ? 900 : 0; if (G.alarmT > 0) G.alarmT -= dt;
    // the restored Core glowing on the altar
    if (G.world && G.world.id === 'home') { if (!G.coreOrb) { G.coreOrb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), new THREE.MeshBasicMaterial({ color: '#ff8fa3' })); G.coreOrb.position.set(0, 1.9, 0); }
      const showOrb = (G.S.flags.core_restored || !G.S.flags.intro_done) && !G.S.party; if (showOrb && G.coreOrb.parent !== fxRoot) fxRoot.add(G.coreOrb); if (!showOrb && G.coreOrb.parent) fxRoot.remove(G.coreOrb); G.coreOrb.rotation.y += dt; G.coreOrb.position.y = 1.95 + Math.sin(G.t * 2) * 0.1; }
    autoCollect(); updatePrompt();
    if (G.world && G.world.ambObj) G.world.ambObj.update(G.t, dt, G.mode === 'title' ? new THREE.Vector3() : P.pos);
    if (G.world && G.world.anim) G.world.anim(G.t, dt);
    if (G.world && G.world.cullList) { const f = G.mode === 'title' ? camera.position : P.pos; const R2 = QUALITY === 'high' ? 3000 : 1800; for (const o of G.world.cullList) { const dx = o.userData.cx - f.x, dz = o.userData.cz - f.z; o.visible = dx * dx + dz * dz < R2; } }
    if (render) FX.render(G.t);
  } catch (e) { console.error(e); }
}

// ------------------------------------------------------------ boot
STORY.bind(G);
const lt = $('loading');
const setLoad = (t) => { const el = lt.querySelector('.ld-text') || lt; el.textContent = t; };
setLoad('Loading characters... 0%');
Promise.all([loadModels('assets/models/', VERSION, f => setLoad('Loading characters... ' + Math.round(f * 100) + '%')), loadDolls(VERSION), FX.init('assets/env/', VERSION)]).then(() => {
  setLoad('Growing the forests...');
  setTimeout(() => { G.W = buildAll(); resize(); toTitle(); requestAnimationFrame(loop); lt.classList.add('hidden'); }, 30);
}).catch(e => { console.error(e); setLoad('Loading failed — please refresh'); });
G._debug = { renderer, tick, render: () => FX.render(G.t), hitEnemy, groundAt, action, findTarget, warp, enterWorld, P, mount, dismount, keys, ACTIONS, shoot, spawnEnemies, get camYaw() { return camYaw; }, set camYaw(v) { camYaw = v; } };
