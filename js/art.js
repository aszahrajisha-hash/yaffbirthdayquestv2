// =====================================================================
//  ART: semua tile, bangunan, properti, dan ikon digambar dengan kode
// =====================================================================
(function () {
  const TS = 32;
  const T = { GRASS: 0, PATH: 1, STONE: 2, WATER: 3, WOOD: 4, WALL: 5, METAL: 6, ROAD: 7, VOID: 8, CLIFF: 9, FLOWERS: 10, TGRASS: 11,
    CARPET: 12, TILE: 13, BRIDGE: 14, SKY: 15, MWALL: 16, ROADV: 17, ROADH: 18, SAND: 19, HEX: 20, MYST: 21, PLAZA: 22 };
  const SOLID = new Set([T.WATER, T.WALL, T.VOID, T.CLIFF, T.SKY, T.MWALL]);

  function hash(x, y, s = 0) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; h = h ^ (h >>> 16); return (h >>> 0) / 4294967295; }
  function R(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x | 0, y | 0, w | 0, h | 0); }
  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }
  function circ(c, cx, cy, r, col) { c.fillStyle = col; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); c.fillRect(cx - w, cy + y, w * 2 + 1, 1); } }
  function ell(c, cx, cy, rx, ry, col) { c.fillStyle = col; for (let y = -ry; y <= ry; y++) { const w = Math.floor(rx * Math.sqrt(1 - (y * y) / (ry * ry))); c.fillRect(cx - w, cy + y, w * 2 + 1, 1); } }
  function outlineRect(c, x, y, w, h, col) { R(c, x, y, w, 2, col); R(c, x, y + h - 2, w, 2, col); R(c, x, y, 2, h, col); R(c, x + w - 2, y, 2, h, col); }
  const OUT = '#2b1d3a';

  // ---------------- TILES ----------------
  const PAL = {
    grass: ['#7cc46b', '#6db35e', '#8fd27a', '#5e9f52'],
    path: ['#e2c48d', '#d6b57c', '#ecd3a0', '#c8a46b'],
    stone: ['#d8cbb5', '#c9b9a0', '#e6dccb', '#b3a289'],
    water: ['#4d9be6', '#3f87d4', '#6bb3f0', '#2f6db8'],
    metal: ['#8d96a8', '#7d8698', '#a3acbd', '#646c7e'],
    road: ['#4a4f5e', '#424756', '#555b6b', '#383c48']
  };
  function speckle(c, x, y, tx, ty, pal, n, s) { for (let i = 0; i < n; i++) { const px = Math.floor(hash(tx, ty, s + i) * 30), py = Math.floor(hash(ty, tx, s + i * 7) * 30); R(c, x + px, y + py, 2, 2, pal[1 + (i % 3)]); } }
  function neighbor(map, tx, ty) { if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return -1; return map.tiles[ty * map.w + tx]; }

  function drawTile(c, t, tx, ty, map) {
    const x = tx * TS, y = ty * TS;
    const nb = (dx, dy) => neighbor(map, tx + dx, ty + dy);
    switch (t) {
      case T.GRASS: case T.TGRASS: case T.FLOWERS: case T.MYST: {
        const p = t === T.MYST ? ['#5b7fb8', '#4f6fa5', '#6d92c9', '#43608f'] : PAL.grass;
        R(c, x, y, TS, TS, p[0]); speckle(c, x, y, tx, ty, p, 5, 1);
        for (let i = 0; i < 3; i++) { const px = x + Math.floor(hash(tx, ty, 50 + i) * 28), py = y + Math.floor(hash(tx, ty, 60 + i) * 26); R(c, px, py + 2, 1, 3, p[3]); R(c, px + 2, py + 1, 1, 4, p[3]); }
        if (t === T.TGRASS) for (let i = 0; i < 6; i++) { const px = x + 3 + (i % 3) * 10, py = y + 4 + Math.floor(i / 3) * 14; R(c, px, py, 2, 8, '#4c8f44'); R(c, px + 3, py + 2, 2, 7, '#5ea852'); R(c, px + 6, py, 2, 8, '#4c8f44'); }
        if (t === T.FLOWERS) { const cols = ['#ff8fa3', '#fff3a0', '#ffffff', '#c9a0ff', '#ffb36b']; for (let i = 0; i < 5; i++) { const px = x + 3 + Math.floor(hash(tx, ty, 80 + i) * 24), py = y + 3 + Math.floor(hash(tx, ty, 90 + i) * 24); const col = cols[Math.floor(hash(tx, ty, 99 + i) * cols.length)]; R(c, px, py + 4, 1, 3, '#3f7f3a'); R(c, px - 2, py, 5, 3, col); R(c, px - 1, py - 1, 3, 5, col); R(c, px, py + 1, 1, 1, '#f5c542'); } }
        if (t === T.MYST) for (let i = 0; i < 2; i++) { const px = x + Math.floor(hash(tx, ty, 120 + i) * 28), py = y + Math.floor(hash(tx, ty, 130 + i) * 28); R(c, px, py, 2, 2, '#bfe3ff'); }
        break;
      }
      case T.PATH: case T.SAND: case T.STONE: case T.PLAZA: {
        const p = t === T.STONE || t === T.PLAZA ? PAL.stone : PAL.path;
        R(c, x, y, TS, TS, p[0]);
        if (t === T.STONE || t === T.PLAZA) { for (let r = 0; r < 4; r++) { const off = (r % 2) * 8; for (let k = -1; k < 3; k++) outlineRect(c, x + off + k * 16, y + r * 8, 16, 8, p[3] + '55'); } }
        else speckle(c, x, y, tx, ty, p, 6, 3);
        const g = n => n === T.GRASS || n === T.FLOWERS || n === T.TGRASS || n === T.MYST;
        const e = '#a9c97a';
        if (g(nb(0, -1))) { R(c, x, y, TS, 3, PAL.grass[0]); for (let i = 0; i < 8; i++) R(c, x + i * 4, y + 3, 2, 1 + (i % 2), PAL.grass[0]); }
        if (g(nb(0, 1))) R(c, x, y + TS - 2, TS, 2, e);
        if (g(nb(-1, 0))) R(c, x, y, 2, TS, e);
        if (g(nb(1, 0))) R(c, x + TS - 2, y, 2, TS, e);
        break;
      }
      case T.WATER: {
        R(c, x, y, TS, TS, PAL.water[0]);
        for (let i = 0; i < 3; i++) { const px = x + Math.floor(hash(tx, ty, 200 + i) * 24), py = y + Math.floor(hash(tx, ty, 210 + i) * 28); R(c, px, py, 7, 1, PAL.water[2]); }
        const land = n => n !== T.WATER && n !== T.BRIDGE && n !== -1;
        if (land(nb(0, -1))) { R(c, x, y, TS, 5, '#8a6a46'); R(c, x, y + 5, TS, 2, '#cfe9ff'); }
        if (land(nb(-1, 0))) R(c, x, y, 2, TS, '#cfe9ff');
        if (land(nb(1, 0))) R(c, x + TS - 2, y, 2, TS, '#cfe9ff');
        if (land(nb(0, 1))) R(c, x, y + TS - 2, TS, 2, '#cfe9ff');
        break;
      }
      case T.BRIDGE: { R(c, x, y, TS, TS, '#a8743f'); for (let i = 0; i < 4; i++) { R(c, x, y + i * 8 + 7, TS, 1, '#7a5230'); R(c, x + ((i * 11) % 28), y + i * 8 + 3, 2, 2, '#7a5230'); } break; }
      case T.WOOD: { R(c, x, y, TS, TS, '#c89a66'); for (let i = 0; i < 4; i++) { R(c, x, y + i * 8 + 7, TS, 1, '#a87c4d'); R(c, x + ((tx * 13 + i * 9) % 30), y + i * 8, 1, 7, '#a87c4d'); } break; }
      case T.TILE: { const a = (tx + ty) % 2 === 0; R(c, x, y, TS, TS, a ? '#f3e6d0' : '#d9b99a'); R(c, x, y, TS, 1, '#00000010'); break; }
      case T.CARPET: { R(c, x, y, TS, TS, '#c45c6a'); R(c, x + 2, y + 2, TS - 4, TS - 4, '#d97482'); if ((tx + ty) % 2 === 0) R(c, x + 12, y + 12, 8, 8, '#f2c46d'); break; }
      case T.WALL: { const top = nb(0, -1) !== T.WALL; R(c, x, y, TS, TS, map.wallCol || '#efd9b4'); R(c, x, y + TS - 6, TS, 6, map.wallTrim || '#a77850'); if (top) R(c, x, y, TS, 4, '#7a5636'); for (let i = 0; i < 2; i++) R(c, x + 8 + i * 16, y + 6, 1, 18, '#00000012'); break; }
      case T.MWALL: { R(c, x, y, TS, TS, '#4a5367'); R(c, x + 2, y + 2, 28, 22, '#59647b'); R(c, x, y + TS - 6, TS, 6, '#2e3444'); R(c, x + 6, y + 10, 20, 2, '#58c8ff'); break; }
      case T.METAL: case T.HEX: {
        R(c, x, y, TS, TS, PAL.metal[0]); outlineRect(c, x, y, TS, TS, PAL.metal[3] + '88'); R(c, x + 2, y + 2, 28, 1, PAL.metal[2]);
        R(c, x + 4, y + 4, 2, 2, PAL.metal[3]); R(c, x + 26, y + 26, 2, 2, PAL.metal[3]);
        if (t === T.HEX) { R(c, x + 10, y + 10, 12, 12, '#3a4a66'); R(c, x + 12, y + 12, 8, 8, '#58c8ff'); }
        break;
      }
      case T.ROAD: case T.ROADV: case T.ROADH: {
        R(c, x, y, TS, TS, PAL.road[0]); speckle(c, x, y, tx, ty, PAL.road, 4, 9);
        if (t === T.ROADV) R(c, x + 15, y + 4, 2, 12, '#f2c94c');
        if (t === T.ROADH) R(c, x + 4, y + 15, 12, 2, '#f2c94c');
        const side = n => n !== T.ROAD && n !== T.ROADV && n !== T.ROADH && n !== T.HEX && n !== T.METAL && n !== -1;
        if (side(nb(0, -1))) R(c, x, y, TS, 3, '#9aa3b5');
        if (side(nb(0, 1))) R(c, x, y + TS - 3, TS, 3, '#9aa3b5');
        if (side(nb(-1, 0))) R(c, x, y, 3, TS, '#9aa3b5');
        if (side(nb(1, 0))) R(c, x + TS - 3, y, 3, TS, '#9aa3b5');
        break;
      }
      case T.CLIFF: {
        const top = nb(0, -1) !== T.CLIFF;
        R(c, x, y, TS, TS, '#9b6b43'); for (let i = 0; i < 4; i++) R(c, x + i * 8 + 2, y + 4, 2, 24, '#7d5233');
        R(c, x, y + TS - 4, TS, 4, '#6b4429');
        if (top) { R(c, x, y, TS, 7, PAL.grass[0]); R(c, x, y + 7, TS, 2, PAL.grass[3]); }
        break;
      }
      case T.SKY: {
        const gy = y; const grad = ['#7fb7ff', '#93c4ff', '#a9d2ff'];
        R(c, x, y, TS, TS, grad[Math.min(2, ty)]);
        // skyline silhouettes
        const bh = 10 + Math.floor(hash(tx, 0, 300) * 26);
        if (ty === map.skyH - 1 || nb(0, 1) !== T.SKY) {
          R(c, x, y + TS - bh, TS - 4, bh, '#5a6f9e'); for (let i = 0; i < 3; i++) R(c, x + 4 + i * 8, y + TS - bh + 4, 3, 3, '#ffe28a');
          R(c, x + 10, y + TS - bh - 8, 6, 8, '#6d82b3');
        } else if (hash(tx, ty, 301) > 0.6) { R(c, x + 6, gy + 10, 16, 4, '#ffffff'); R(c, x + 10, gy + 7, 9, 4, '#ffffff'); }
        break;
      }
      case T.VOID: R(c, x, y, TS, TS, '#120c1e'); break;
    }
  }

  // ---------------- PROPS ----------------
  // each returns {w,h} footprint (tiles), canvas, offset x, solid?
  function tree(v = 0) {
    const [c, x] = mk(48, 72);
    ell(x, 24, 66, 14, 4, '#00000033');
    R(x, 20, 46, 8, 20, '#7a4f2c'); R(x, 22, 46, 2, 20, '#94643a');
    const g = v ? ['#2f7d4b', '#3e955b', '#56b06e'] : ['#3f8f3f', '#53a84d', '#72c262'];
    circ(x, 24, 30, 20, OUT); circ(x, 14, 38, 11, OUT); circ(x, 34, 38, 11, OUT);
    circ(x, 24, 30, 19, g[0]); circ(x, 14, 38, 10, g[0]); circ(x, 34, 38, 10, g[0]);
    circ(x, 22, 26, 14, g[1]); circ(x, 18, 20, 8, g[2]);
    if (v === 2) for (let i = 0; i < 6; i++) circ(x, 10 + (i * 7) % 28, 22 + (i * 5) % 20, 2, i % 2 ? '#ff8fa3' : '#fff3a0');
    return { c, ox: -8 };
  }
  function pine() {
    const [c, x] = mk(40, 72); ell(x, 20, 67, 12, 4, '#00000033'); R(x, 17, 52, 6, 15, '#6b4429');
    const lv = [[20, 6, 8], [20, 18, 12], [20, 32, 16], [20, 46, 18]];
    lv.forEach(([cx, cy, w], i) => { for (let k = 0; k < 14; k++) { const ww = Math.floor(w * k / 14); R(x, cx - ww - 1, cy + k, ww * 2 + 2, 1, OUT); } for (let k = 1; k < 14; k++) { const ww = Math.floor(w * k / 14) - 1; R(x, cx - ww, cy + k, ww * 2, 1, i % 2 ? '#2f7d4b' : '#3a8c55'); } });
    return { c, ox: -4 };
  }
  function bush() { const [c, x] = mk(32, 32); ell(x, 16, 28, 13, 3, '#00000033'); circ(x, 10, 18, 9, OUT); circ(x, 22, 18, 9, OUT); circ(x, 10, 18, 8, '#4c9e48'); circ(x, 22, 18, 8, '#4c9e48'); circ(x, 14, 15, 5, '#66b85c'); R(x, 9, 13, 2, 2, '#ff8fa3'); R(x, 22, 17, 2, 2, '#fff3a0'); return { c, ox: 0 }; }
  function lamp(glow) { const [c, x] = mk(32, 64); ell(x, 16, 61, 6, 2, '#00000044'); R(x, 14, 16, 4, 44, '#2f2a3a'); R(x, 11, 56, 10, 4, '#2f2a3a'); R(x, 9, 6, 14, 12, '#2f2a3a'); R(x, 11, 8, 10, 8, glow || '#ffe28a'); R(x, 12, 2, 8, 4, '#2f2a3a'); return { c, ox: 0 }; }
  function bench() { const [c, x] = mk(64, 32); R(x, 6, 8, 52, 6, '#8a5a32'); R(x, 6, 16, 52, 6, '#a8703f'); R(x, 4, 8, 56, 2, OUT); R(x, 8, 22, 4, 8, '#5c3b20'); R(x, 52, 22, 4, 8, '#5c3b20'); return { c, ox: 0 }; }
  function fence(n, vert, col = '#f6efe2') {
    const w = vert ? 32 : n * 32, h = vert ? n * 32 + 16 : 40; const [c, x] = mk(w, h);
    if (!vert) { R(x, 0, 18, w, 4, col); R(x, 0, 28, w, 4, col); for (let i = 0; i < n * 2; i++) { R(x, i * 16 + 5, 10, 6, 26, OUT); R(x, i * 16 + 6, 11, 4, 24, col); R(x, i * 16 + 7, 9, 2, 2, col); } }
    else { R(x, 13, 4, 6, h - 6, OUT); R(x, 14, 5, 4, h - 8, col); for (let i = 0; i <= n; i++) R(x, 11, 6 + i * 32, 10, 6, col); }
    return { c, ox: 0 };
  }
  function sign(text) { const [c, x] = mk(32, 40); R(x, 14, 20, 4, 18, '#6b4429'); R(x, 3, 6, 26, 16, OUT); R(x, 5, 8, 22, 12, '#d9a868'); R(x, 8, 12, 16, 2, '#6b4429'); R(x, 8, 16, 12, 2, '#6b4429'); return { c, ox: 0 }; }
  function noticeboard() { const [c, x] = mk(64, 56); R(x, 8, 30, 4, 24, '#6b4429'); R(x, 52, 30, 4, 24, '#6b4429'); R(x, 2, 4, 60, 34, OUT); R(x, 5, 7, 54, 28, '#b98552'); R(x, 9, 10, 14, 12, '#fff3dc'); R(x, 27, 12, 12, 16, '#ffe28a'); R(x, 43, 9, 12, 10, '#ffd0dc'); R(x, 13, 24, 10, 8, '#cfe9ff'); R(x, 2, 2, 60, 4, '#8a3b3b'); return { c, ox: 0 }; }

  // --- building (front view) ---
  const ICON = {
    cup(x, cx, cy) { R(x, cx - 7, cy - 4, 12, 10, '#fff'); R(x, cx + 5, cy - 2, 3, 5, '#fff'); R(x, cx - 6, cy - 3, 10, 3, '#7a4f2c'); R(x, cx - 9, cy + 6, 16, 2, '#fff'); },
    heart(x, cx, cy) { R(x, cx - 6, cy - 4, 5, 4, '#ff5d73'); R(x, cx + 1, cy - 4, 5, 4, '#ff5d73'); R(x, cx - 7, cy - 2, 14, 4, '#ff5d73'); R(x, cx - 5, cy + 2, 10, 2, '#ff5d73'); R(x, cx - 3, cy + 4, 6, 2, '#ff5d73'); R(x, cx - 1, cy + 6, 2, 2, '#ff5d73'); },
    bag(x, cx, cy) { R(x, cx - 6, cy - 2, 12, 10, '#ffd98a'); R(x, cx - 3, cy - 6, 2, 5, '#ffd98a'); R(x, cx + 1, cy - 6, 2, 5, '#ffd98a'); R(x, cx - 3, cy - 6, 6, 2, '#ffd98a'); },
    wrench(x, cx, cy) { for (let i = 0; i < 12; i++) R(x, cx - 6 + i, cy + 5 - i, 3, 3, '#e8eef5'); R(x, cx + 3, cy - 8, 6, 6, '#e8eef5'); R(x, cx + 5, cy - 8, 2, 3, '#4a5367'); },
    flask(x, cx, cy) { R(x, cx - 2, cy - 8, 4, 6, '#cfe9ff'); R(x, cx - 6, cy - 2, 12, 9, '#cfe9ff'); R(x, cx - 5, cy + 2, 10, 4, '#7dff9a'); },
    note(x, cx, cy) { R(x, cx - 5, cy + 2, 5, 5, '#ffe28a'); R(x, cx - 1, cy - 8, 2, 12, '#ffe28a'); R(x, cx - 1, cy - 8, 8, 3, '#ffe28a'); },
    star(x, cx, cy) { R(x, cx - 1, cy - 8, 3, 16, '#ffe28a'); R(x, cx - 8, cy - 1, 17, 3, '#ffe28a'); R(x, cx - 4, cy - 4, 9, 9, '#ffe28a'); },
    rice(x, cx, cy) { ell(x, cx, cy + 2, 8, 5, '#7cc46b'); ell(x, cx, cy, 5, 3, '#fff'); }
  };
  function building(w, h, o) {
    const W = w * TS, H = h * TS + 20; const [c, x] = mk(W, H);
    const roofH = Math.floor(H * (o.roofFrac || 0.48));
    const wallY = roofH - 4, doorW = 24, doorX = Math.floor(w / 2) * TS + 4;
    ell(x, W / 2, H - 3, W / 2 - 4, 4, '#00000033');
    // wall
    R(x, 6, wallY, W - 12, H - wallY - 2, OUT); R(x, 8, wallY, W - 16, H - wallY - 4, o.wall);
    R(x, 8, H - 12, W - 16, 8, o.base || '#a77850');
    if (o.timber) for (let i = 1; i < w * 2; i++) R(x, 8 + i * 16, wallY, 2, H - wallY - 12, o.timber);
    // windows
    const winY = wallY + 10;
    for (let i = 0; i < w; i++) {
      const wx = i * TS + 6; if (Math.abs(wx + 10 - (doorX + 12)) < 26) continue;
      R(x, wx, winY, 22, 18, OUT); R(x, wx + 2, winY + 2, 18, 14, o.glass || '#9fd3ff'); R(x, wx + 10, winY + 2, 2, 14, OUT); R(x, wx + 2, winY + 8, 18, 2, OUT);
      R(x, wx + 3, winY + 3, 5, 3, '#ffffffaa');
      if (o.flowers) { R(x, wx, winY + 18, 22, 5, '#8a5a32'); for (let k = 0; k < 4; k++) R(x, wx + 2 + k * 5, winY + 15, 4, 4, ['#ff8fa3', '#fff3a0', '#c9a0ff', '#ff8fa3'][k]); }
    }
    // door
    R(x, doorX - 2, H - 40, doorW + 4, 38, OUT); R(x, doorX, H - 38, doorW, 36, o.door || '#8a5a32');
    if (o.glassDoor) { R(x, doorX + 2, H - 36, 9, 30, '#9fd3ff'); R(x, doorX + 13, H - 36, 9, 30, '#9fd3ff'); }
    else { R(x, doorX + 3, H - 34, 18, 12, '#00000022'); R(x, doorX + 18, H - 20, 3, 3, '#ffd98a'); }
    R(x, doorX - 4, H - 4, doorW + 8, 3, '#c9b9a0');
    // roof
    const rc = o.roof, rd = o.roofDark || shade(rc, -30);
    if (o.flat) {
      R(x, 2, 6, W - 4, roofH - 4, OUT); R(x, 4, 8, W - 8, roofH - 8, rc); R(x, 4, roofH - 10, W - 8, 6, rd);
      for (let i = 0; i < 3; i++) R(x, 10 + i * 6, 12, 2, roofH - 26, '#ffffff22');
    } else {
      for (let yy = 0; yy < roofH; yy++) { const inset = Math.max(0, Math.floor((roofH - yy) * 0.35) - 6); R(x, inset, yy + 2, W - inset * 2, 1, OUT); if (yy > 1) R(x, inset + 2, yy + 2, W - inset * 2 - 4, 1, yy % 6 < 1 ? rd : rc); }
      R(x, 0, roofH - 4, W, 4, OUT); R(x, 2, roofH - 3, W - 4, 2, rd);
      if (o.chimney) { R(x, W - 30, 0, 12, 16, OUT); R(x, W - 28, 2, 8, 14, '#b05a46'); }
    }
    if (o.awning) { const ay = wallY + 2; for (let i = 0; i < (W - 16) / 8; i++) R(x, 8 + i * 8, ay, 8, 10, i % 2 ? '#fff3dc' : o.awning); R(x, 8, ay + 10, W - 16, 2, OUT); }
    if (o.icon) { const sx = W / 2, sy = Math.floor(roofH * 0.55); R(x, sx - 15, sy - 12, 30, 24, OUT); R(x, sx - 13, sy - 10, 26, 20, o.signBg || '#fff3dc'); ICON[o.icon](x, sx, sy); }
    if (o.label) { x.font = 'bold 9px monospace'; x.textAlign = 'center'; R(x, W / 2 - 34, wallY - 1, 68, 11, OUT); x.fillStyle = '#ffd98a'; x.fillText(o.label, W / 2, wallY + 8); }
    return { c, ox: 0, oy: 0 };
  }
  function shade(hex, a) { const n = parseInt(hex.slice(1), 16); let r = (n >> 16) + a, g = ((n >> 8) & 255) + a, b = (n & 255) + a; r = Math.max(0, Math.min(255, r)); g = Math.max(0, Math.min(255, g)); b = Math.max(0, Math.min(255, b)); return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0'); }

  function stall() { // warung Sunda
    const [c, x] = mk(128, 84); ell(x, 64, 80, 58, 4, '#00000033');
    R(x, 8, 44, 112, 36, OUT); R(x, 10, 46, 108, 32, '#a8703f'); R(x, 10, 46, 108, 6, '#c8925a');
    for (let i = 0; i < 4; i++) { ell(x, 26 + i * 26, 46, 9, 4, '#7cc46b'); ell(x, 26 + i * 26, 44, 6, 3, i % 2 ? '#fff' : '#d27a3a'); }
    R(x, 10, 10, 4, 36, '#6b4429'); R(x, 114, 10, 4, 36, '#6b4429');
    for (let i = 0; i < 16; i++) R(x, 4 + i * 8, 4, 8, 14, i % 2 ? '#fff3dc' : '#3e955b'); R(x, 4, 18, 120, 3, OUT); R(x, 4, 2, 120, 3, OUT);
    R(x, 40, 22, 48, 14, OUT); R(x, 42, 24, 44, 10, '#fff3dc'); x.fillStyle = '#3e6b3a'; x.font = 'bold 8px monospace'; x.textAlign = 'center'; x.fillText('WARUNG SUNDA', 64, 32);
    return { c, ox: 0 };
  }
  function gazebo() {
    const [c, x] = mk(128, 104); ell(x, 64, 100, 58, 4, '#00000033');
    R(x, 10, 82, 108, 16, '#c9b9a0'); R(x, 10, 82, 108, 3, '#e6dccb');
    [14, 108].forEach(px => { R(x, px, 34, 6, 50, OUT); R(x, px + 1, 34, 4, 50, '#f6efe2'); });
    R(x, 36, 66, 56, 6, '#a8703f'); R(x, 40, 72, 4, 10, '#6b4429'); R(x, 84, 72, 4, 10, '#6b4429'); R(x, 36, 56, 56, 4, '#8a5a32');
    for (let yy = 0; yy < 34; yy++) { const ins = Math.max(0, 40 - yy * 1.3) | 0; R(x, ins, yy + 4, 128 - ins * 2, 1, OUT); if (yy > 1) R(x, ins + 2, yy + 4, 124 - ins * 2, 1, yy % 5 ? '#c45c6a' : '#a8485a'); }
    for (let i = 0; i < 10; i++) circ(x, 8 + i * 12, 40, 3, i % 2 ? '#ff8fa3' : '#7cc46b');
    return { c, ox: 0 };
  }
  function pedestal() { const [c, x] = mk(32, 48); ell(x, 16, 45, 14, 3, '#00000044'); R(x, 4, 26, 24, 20, OUT); R(x, 6, 28, 20, 16, '#e6dccb'); R(x, 6, 28, 20, 4, '#fff3dc'); R(x, 2, 22, 28, 6, OUT); R(x, 4, 23, 24, 4, '#c9b9a0'); return { c, ox: 0 }; }
  function rock() { const [c, x] = mk(32, 32); ell(x, 16, 26, 12, 4, '#00000033'); ell(x, 16, 18, 12, 9, OUT); ell(x, 16, 18, 11, 8, '#9aa3b5'); ell(x, 13, 15, 6, 4, '#b8c0cf'); return { c, ox: 0 }; }
  function crate() { const [c, x] = mk(32, 32); R(x, 3, 6, 26, 24, OUT); R(x, 5, 8, 22, 20, '#c8925a'); R(x, 5, 16, 22, 3, '#8a5a32'); R(x, 14, 8, 3, 20, '#8a5a32'); return { c, ox: 0 }; }
  function terrace() { const [c, x] = mk(64, 48); ell(x, 32, 34, 12, 4, '#00000033'); R(x, 30, 14, 4, 20, '#6b4429'); ell(x, 32, 12, 24, 7, OUT); ell(x, 32, 11, 23, 6, '#f2c46d'); for (let i = 0; i < 6; i++) R(x, 10 + i * 8, 8, 4, 6, '#fff3dc'); R(x, 22, 28, 20, 4, '#8a5a32'); R(x, 4, 26, 10, 14, '#8a5a32'); R(x, 50, 26, 10, 14, '#8a5a32'); return { c, ox: 0 }; }
  function bike() { const [c, x] = mk(48, 32); circ(x, 10, 22, 7, OUT); circ(x, 10, 22, 5, '#00000000'); circ(x, 38, 22, 7, OUT); x.clearRect(6, 18, 9, 9); x.clearRect(34, 18, 9, 9); R(x, 10, 14, 28, 3, '#5aa0d6'); R(x, 22, 14, 3, 9, '#5aa0d6'); R(x, 34, 8, 3, 8, OUT); R(x, 16, 10, 8, 3, OUT); return { c, ox: -8 }; }
  function mailbox() { const [c, x] = mk(32, 40); R(x, 14, 18, 4, 20, '#6b4429'); R(x, 7, 6, 18, 14, OUT); R(x, 9, 8, 14, 10, '#d94a4a'); R(x, 22, 4, 2, 8, '#ffd98a'); return { c, ox: 0 }; }

  // Wild dimension
  function clockgate(open) {
    const [c, x] = mk(128, 96);
    R(x, 0, 16, 28, 78, OUT); R(x, 100, 16, 28, 78, OUT); R(x, 2, 18, 24, 74, '#8f8aa3'); R(x, 102, 18, 24, 74, '#8f8aa3');
    for (let i = 0; i < 6; i++) { R(x, 2, 20 + i * 12, 24, 1, '#6c6880'); R(x, 102, 20 + i * 12, 24, 1, '#6c6880'); }
    R(x, 0, 0, 128, 22, OUT); R(x, 2, 2, 124, 18, '#a9a3bf'); R(x, 2, 16, 124, 4, '#6c6880');
    circ(x, 64, 18, 17, OUT); circ(x, 64, 18, 15, '#f5e7c6'); circ(x, 64, 18, 13, open ? '#fff6d8' : '#d9caa6');
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; R(x, 64 + Math.round(11 * Math.cos(a)), 18 + Math.round(11 * Math.sin(a)), 2, 2, '#6c4a2a'); }
    R(x, 63, 8, 2, 11, '#3b2a1a'); R(x, 64, 17, 8, 2, '#3b2a1a');
    if (!open) { for (let i = 0; i < 9; i++) { R(x, 30 + i * 8, 22, 5, 72, OUT); R(x, 31 + i * 8, 22, 3, 72, '#5d5873'); } R(x, 28, 50, 72, 6, OUT); R(x, 52, 46, 24, 14, '#3b2a4a'); R(x, 60, 50, 8, 6, '#9b7fd6'); }
    else { R(x, 28, 22, 72, 72, '#1e1636'); for (let i = 0; i < 14; i++) R(x, 30 + (i * 37) % 68, 26 + (i * 23) % 64, 2, 2, '#bfe3ff'); }
    return { c, ox: 0 };
  }
  function healcenter() { return building(6, 4, { wall: '#f6f1ea', roof: '#ff8fa3', roofDark: '#e0647c', flat: true, icon: 'heart', glassDoor: true, base: '#c9c2d6', label: 'HEAL CENTER' }); }
  function shop() { return building(5, 4, { wall: '#f6f1ea', roof: '#5aa0d6', roofDark: '#3f7fb5', flat: true, icon: 'bag', glassDoor: true, base: '#c9c2d6', label: 'SHOP' }); }
  function dockpost() { const [c, x] = mk(32, 40); R(x, 12, 6, 8, 32, OUT); R(x, 14, 8, 4, 30, '#8a5a32'); return { c, ox: 0 }; }

  // Robot world
  function hq(lit) {
    const W = 256, H = 196; const [c, x] = mk(W, H);
    ell(x, W / 2, H - 4, 120, 5, '#00000044');
    R(x, 8, 60, W - 16, H - 64, OUT); R(x, 10, 62, W - 20, H - 68, '#6f7a92');
    R(x, 10, 62, 60, H - 68, '#c94a4a'); R(x, W - 70, 62, 60, H - 68, '#c94a4a');
    R(x, 70, 20, 116, H - 24, OUT); R(x, 72, 22, 112, H - 28, '#3f5aa8'); R(x, 72, 22, 112, 8, '#5574c9');
    R(x, 98, 34, 60, 44, OUT); R(x, 100, 36, 56, 40, '#e8eef5'); ICON.star(x, 128, 56); ICON.star(x, 128, 56);
    R(x, 104, H - 64, 48, 60, OUT); R(x, 106, H - 62, 44, 58, lit ? '#58c8ff' : '#2a3550');
    for (let i = 0; i < 4; i++) R(x, 108, H - 58 + i * 14, 40, 2, lit ? '#bff0ff' : '#3a4a66');
    [20, 196].forEach(px => { R(x, px, 80, 40, 30, OUT); R(x, px + 2, 82, 36, 26, lit ? '#58c8ff' : '#2a3550'); });
    R(x, 124, 0, 8, 22, OUT); R(x, 126, 2, 4, 20, lit ? '#9ff0ff' : '#5a6f9e');
    R(x, 90, 12, 10, 12, '#8d96a8'); R(x, 156, 12, 10, 12, '#8d96a8');
    return { c, ox: 0 };
  }
  function metalHouse(o) { return building(o.w || 5, o.h || 4, { wall: o.wall || '#a3acbd', roof: o.roof, flat: true, icon: o.icon, glassDoor: true, base: '#4a5367', glass: '#58c8ff', label: o.label, door: '#4a5367', signBg: '#2a3550' }); }
  function hangar() {
    const W = 160, H = 112; const [c, x] = mk(W, H); ell(x, W / 2, H - 3, 74, 4, '#00000044');
    R(x, 4, 20, W - 8, H - 24, OUT); R(x, 6, 22, W - 12, H - 28, '#9aa3b5'); for (let yy = 0; yy < 22; yy++) R(x, 4 + yy, yy + 2, W - 8 - yy * 2, 1, yy % 4 ? '#7d8698' : OUT);
    R(x, 24, 40, W - 48, H - 44, OUT); R(x, 26, 42, W - 52, H - 46, '#2a3048');
    // original truck-ish vehicle: green van
    R(x, 50, 70, 60, 30, OUT); R(x, 52, 72, 40, 26, '#3e955b'); R(x, 92, 78, 16, 20, '#56b06e'); R(x, 94, 80, 10, 8, '#9fd3ff'); circ(x, 64, 98, 5, OUT); circ(x, 98, 98, 5, OUT);
    R(x, 26, 42, W - 52, 4, '#f2c94c'); for (let i = 0; i < 8; i++) R(x, 30 + i * 13, 42, 6, 4, OUT);
    return { c, ox: 0 };
  }
  function jet() { const [c, x] = mk(96, 64); ell(x, 48, 58, 40, 4, '#00000033'); R(x, 8, 28, 80, 10, OUT); R(x, 10, 30, 76, 6, '#e8eef5'); R(x, 70, 30, 16, 6, '#58c8ff'); for (let i = 0; i < 18; i++) { R(x, 36 - i, 36 + i, 24, 1, OUT); R(x, 37 - i, 36 + i, 22, 1, '#3f5aa8'); R(x, 36 - i, 30 - i, 24, 1, OUT); R(x, 37 - i, 30 - i, 22, 1, '#3f5aa8'); } R(x, 6, 20, 8, 10, '#c94a4a'); return { c, ox: 0 }; }
  function dish() { const [c, x] = mk(64, 80); R(x, 28, 40, 8, 36, OUT); R(x, 30, 40, 4, 36, '#9aa3b5'); R(x, 16, 70, 32, 8, OUT); ell(x, 32, 28, 26, 16, OUT); ell(x, 32, 28, 24, 14, '#e8eef5'); ell(x, 34, 26, 14, 8, '#c9d0dc'); R(x, 31, 14, 3, 14, OUT); R(x, 30, 10, 5, 5, '#c94a4a'); return { c, ox: 0 }; }
  function holo(lit) { const [c, x] = mk(96, 72); R(x, 44, 46, 8, 24, OUT); R(x, 4, 4, 88, 46, OUT); R(x, 6, 6, 84, 42, lit ? '#1d3c66' : '#1b1f2c'); if (lit) { for (let i = 0; i < 5; i++) R(x, 12, 12 + i * 7, 30 + (i * 13) % 30, 3, '#58c8ff'); R(x, 60, 12, 22, 28, '#58c8ff55'); R(x, 66, 16, 10, 8, '#bff0ff'); R(x, 68, 24, 6, 14, '#bff0ff'); } return { c, ox: 0 }; }
  function terminal(fixed) { const [c, x] = mk(32, 56); ell(x, 16, 53, 12, 3, '#00000044'); R(x, 6, 10, 20, 44, OUT); R(x, 8, 12, 16, 40, '#6f7a92'); R(x, 9, 14, 14, 12, fixed ? '#58c8ff' : '#1b1f2c'); if (!fixed) { R(x, 11, 16, 2, 2, '#ff5d73'); R(x, 15, 19, 6, 1, '#ff5d73'); R(x, 4, 28, 6, 2, '#ffd98a'); R(x, 22, 34, 6, 2, '#ffd98a'); } else { R(x, 11, 17, 10, 2, '#bff0ff'); R(x, 11, 21, 6, 2, '#bff0ff'); } R(x, 10, 32, 12, 4, '#3a4256'); R(x, 12, 40, 3, 3, fixed ? '#7dff9a' : '#ff5d73'); return { c, ox: 0 }; }
  function pylon(lit) { const [c, x] = mk(32, 64); ell(x, 16, 61, 10, 3, '#00000044'); R(x, 10, 10, 12, 52, OUT); R(x, 12, 12, 8, 48, '#8d96a8'); R(x, 13, 16, 6, 30, lit ? '#58c8ff' : '#2a3550'); R(x, 8, 6, 16, 6, OUT); return { c, ox: 0 }; }
  function barrier(open) { const [c, x] = mk(128, 56); R(x, 0, 8, 16, 48, OUT); R(x, 112, 8, 16, 48, OUT); R(x, 2, 10, 12, 44, '#c94a4a'); R(x, 114, 10, 12, 44, '#c94a4a'); R(x, 4, 14, 8, 8, open ? '#7dff9a' : '#ff5d73'); R(x, 116, 14, 8, 8, open ? '#7dff9a' : '#ff5d73'); if (!open) { for (let i = 0; i < 4; i++) { R(x, 16, 18 + i * 10, 96, 4, i % 2 ? '#58c8ff' : '#bff0ff'); } } return { c, ox: 0 }; }
  function cone() { const [c, x] = mk(32, 32); R(x, 8, 26, 16, 4, OUT); for (let i = 0; i < 16; i++) R(x, 16 - Math.floor(i / 2) - 1, 10 + i, Math.floor(i / 2) * 2 + 2, 1, i % 6 < 3 ? '#ff8a3d' : '#fff'); return { c, ox: 0 }; }
  function car() { const [c, x] = mk(64, 40); ell(x, 32, 36, 28, 3, '#00000044'); R(x, 4, 14, 56, 18, OUT); R(x, 6, 16, 52, 14, '#f2c94c'); R(x, 16, 6, 32, 12, OUT); R(x, 18, 8, 28, 9, '#9fd3ff'); R(x, 30, 16, 3, 14, OUT); circ(x, 16, 32, 5, OUT); circ(x, 48, 32, 5, OUT); return { c, ox: 0 }; }

  // Interiors
  function bed(col) { const [c, x] = mk(64, 48); R(x, 2, 4, 60, 42, OUT); R(x, 4, 6, 56, 38, '#8a5a32'); R(x, 6, 8, 52, 34, '#fff3dc'); R(x, 6, 18, 52, 24, col || '#f2a6b4'); R(x, 10, 10, 18, 7, '#ffffff'); R(x, 36, 10, 18, 7, '#ffffff'); for (let i = 0; i < 6; i++) R(x, 8 + i * 9, 24, 4, 4, '#ffffff55'); return { c, ox: 0 }; }
  function table() { const [c, x] = mk(64, 40); ell(x, 32, 36, 26, 3, '#00000033'); R(x, 4, 8, 56, 20, OUT); R(x, 6, 10, 52, 16, '#c8925a'); R(x, 6, 22, 52, 4, '#8a5a32'); R(x, 8, 28, 4, 10, '#6b4429'); R(x, 52, 28, 4, 10, '#6b4429'); R(x, 20, 12, 10, 6, '#fff3dc'); R(x, 36, 12, 8, 7, '#ff8fa3'); return { c, ox: 0 }; }
  function sofa(col) { const [c, x] = mk(64, 40); R(x, 2, 6, 60, 32, OUT); R(x, 4, 8, 56, 12, col); R(x, 4, 20, 56, 14, shade(col, 20)); R(x, 4, 8, 8, 26, shade(col, -20)); R(x, 52, 8, 8, 26, shade(col, -20)); R(x, 30, 20, 2, 14, shade(col, -30)); return { c, ox: 0 }; }
  function tv() { const [c, x] = mk(64, 48); R(x, 4, 28, 56, 18, OUT); R(x, 6, 30, 52, 14, '#8a5a32'); R(x, 8, 2, 48, 28, OUT); R(x, 10, 4, 44, 22, '#2a3550'); R(x, 12, 6, 12, 4, '#58c8ff55'); R(x, 30, 26, 4, 4, OUT); return { c, ox: 0 }; }
  function shelf() { const [c, x] = mk(64, 64); R(x, 4, 2, 56, 60, OUT); R(x, 6, 4, 52, 56, '#a8703f'); for (let r = 0; r < 3; r++) { R(x, 6, 20 + r * 18, 52, 3, '#6b4429'); for (let b = 0; b < 6; b++) R(x, 8 + b * 8, 6 + r * 18 + (b % 3), 6, 14 - (b % 3), ['#c45c6a', '#5aa0d6', '#f2c46d', '#7cc46b', '#c9a0ff', '#ff8a3d'][(b + r) % 6]); } return { c, ox: 0 }; }
  function plant() { const [c, x] = mk(32, 48); R(x, 9, 32, 14, 14, OUT); R(x, 11, 34, 10, 10, '#c45c3a'); for (let i = 0; i < 5; i++) ell(x, 8 + i * 4, 22 - (i % 2) * 8, 4, 8, i % 2 ? '#3e955b' : '#56b06e'); return { c, ox: 0 }; }
  function counter(w) { const [c, x] = mk(w * 32, 48); R(x, 0, 10, w * 32, 36, OUT); R(x, 2, 12, w * 32 - 4, 12, '#e8d6b8'); R(x, 2, 24, w * 32 - 4, 20, '#8a5a32'); for (let i = 0; i < w; i++) R(x, 8 + i * 32, 28, 16, 12, '#6b4429'); return { c, ox: 0 }; }
  function coffee() { const [c, x] = mk(32, 48); R(x, 4, 10, 24, 36, OUT); R(x, 6, 12, 20, 32, '#c0c8d6'); R(x, 9, 16, 14, 8, '#2a3550'); R(x, 12, 30, 8, 8, '#fff3dc'); R(x, 13, 31, 6, 3, '#7a4f2c'); return { c, ox: 0 }; }
  function fridge() { const [c, x] = mk(32, 64); R(x, 3, 2, 26, 60, OUT); R(x, 5, 4, 22, 56, '#e8eef5'); R(x, 5, 24, 22, 2, OUT); R(x, 22, 10, 2, 10, '#9aa3b5'); R(x, 22, 30, 2, 16, '#9aa3b5'); R(x, 8, 8, 6, 6, '#ff8fa3'); return { c, ox: 0 }; }
  function stove() { const [c, x] = mk(32, 48); R(x, 2, 8, 28, 38, OUT); R(x, 4, 10, 24, 34, '#d6d9e0'); circ(x, 11, 16, 4, OUT); circ(x, 21, 16, 4, OUT); R(x, 6, 26, 20, 14, '#2a3550'); return { c, ox: 0 }; }
  function desk(pc) { const [c, x] = mk(64, 56); R(x, 2, 24, 60, 30, OUT); R(x, 4, 26, 56, 10, '#c8925a'); R(x, 6, 36, 4, 16, '#6b4429'); R(x, 54, 36, 4, 16, '#6b4429'); if (pc) { R(x, 18, 2, 30, 24, OUT); R(x, 20, 4, 26, 18, pc); R(x, 30, 22, 6, 4, OUT); R(x, 22, 6, 8, 3, '#ffffff55'); } return { c, ox: 0 }; }
  function catbed() { const [c, x] = mk(32, 32); ell(x, 16, 20, 13, 8, OUT); ell(x, 16, 20, 12, 7, '#c45c6a'); ell(x, 16, 19, 8, 4, '#f2a6b4'); return { c, ox: 0 }; }
  function amp() { const [c, x] = mk(32, 48); R(x, 2, 8, 28, 38, OUT); R(x, 4, 10, 24, 34, '#2b2b33'); circ(x, 16, 30, 9, '#555'); circ(x, 16, 30, 4, '#222'); R(x, 6, 12, 20, 4, '#c9b9a0'); return { c, ox: 0 }; }
  function drums() { const [c, x] = mk(64, 48); ell(x, 32, 34, 13, 11, OUT); ell(x, 32, 34, 11, 9, '#c94a4a'); ell(x, 32, 34, 6, 5, '#fff3dc'); ell(x, 12, 26, 8, 5, OUT); ell(x, 12, 26, 7, 4, '#e8eef5'); ell(x, 52, 26, 8, 5, OUT); ell(x, 52, 26, 7, 4, '#e8eef5'); ell(x, 52, 10, 9, 2, '#f2c94c'); R(x, 51, 12, 2, 14, OUT); return { c, ox: 0 }; }
  function workbench() { const [c, x] = mk(64, 48); R(x, 2, 14, 60, 32, OUT); R(x, 4, 16, 56, 8, '#8d96a8'); R(x, 4, 24, 56, 20, '#4a5367'); R(x, 10, 6, 14, 10, '#c94a4a'); R(x, 34, 8, 20, 6, '#f2c94c'); R(x, 12, 30, 12, 8, '#2a3048'); R(x, 40, 30, 12, 8, '#2a3048'); return { c, ox: 0 }; }
  function server() { const [c, x] = mk(32, 64); R(x, 3, 2, 26, 60, OUT); R(x, 5, 4, 22, 56, '#2a3048'); for (let i = 0; i < 6; i++) { R(x, 7, 8 + i * 9, 18, 5, '#3a4256'); R(x, 8, 10 + i * 9, 2, 2, i % 2 ? '#7dff9a' : '#58c8ff'); } return { c, ox: 0 }; }
  function guitar() { const [c, x] = mk(32, 48); ell(x, 16, 34, 9, 10, OUT); ell(x, 16, 34, 7, 8, '#d27a3a'); circ(x, 16, 32, 2, OUT); R(x, 14, 4, 4, 26, OUT); R(x, 15, 4, 2, 26, '#8a5a32'); R(x, 13, 2, 6, 4, OUT); return { c, ox: 0 }; }
  function cake() { const [c, x] = mk(48, 48); ell(x, 24, 42, 20, 4, '#00000033'); R(x, 6, 22, 36, 20, OUT); R(x, 8, 24, 32, 16, '#fff3dc'); R(x, 8, 30, 32, 4, '#ff8fa3'); R(x, 8, 24, 32, 3, '#ffffff'); for (let i = 0; i < 5; i++) { R(x, 11 + i * 6, 10, 3, 12, ['#5aa0d6', '#ff8fa3', '#7cc46b', '#f2c94c', '#c9a0ff'][i]); R(x, 11 + i * 6, 6, 3, 4, '#ffd98a'); } return { c, ox: 0 }; }
  function cushion() { const [c, x] = mk(32, 32); ell(x, 16, 20, 12, 8, OUT); ell(x, 16, 20, 11, 7, '#f2c46d'); return { c, ox: 0 }; }

  // wall decor (flat on wall)
  function windowW() { const [c, x] = mk(32, 32); R(x, 4, 4, 24, 22, OUT); R(x, 6, 6, 20, 18, '#9fd3ff'); R(x, 15, 6, 2, 18, OUT); R(x, 6, 14, 20, 2, OUT); R(x, 2, 2, 28, 4, '#c45c6a'); return { c, ox: 0 }; }
  function frame(col) { const [c, x] = mk(32, 32); R(x, 7, 6, 18, 16, OUT); R(x, 9, 8, 14, 12, col || '#f2c46d'); R(x, 11, 14, 4, 4, '#7cc46b'); R(x, 16, 11, 5, 7, '#5aa0d6'); return { c, ox: 0 }; }
  function wallclock() { const [c, x] = mk(32, 32); circ(x, 16, 14, 9, OUT); circ(x, 16, 14, 7, '#fff3dc'); R(x, 15, 8, 2, 7, OUT); R(x, 15, 13, 6, 2, OUT); return { c, ox: 0 }; }
  function banner(t) { const [c, x] = mk(96, 32); R(x, 0, 4, 96, 2, OUT); for (let i = 0; i < 8; i++) { const col = ['#ff8fa3', '#ffd98a', '#7cc46b', '#5aa0d6'][i % 4]; for (let k = 0; k < 10; k++) R(x, 2 + i * 12 + Math.floor(k / 2), 6 + k, 10 - k, 1, col); } return { c, ox: 0 }; }
  function poster() { const [c, x] = mk(32, 32); R(x, 6, 4, 20, 24, OUT); R(x, 8, 6, 16, 20, '#c9a0ff'); R(x, 12, 10, 8, 8, '#ffe28a'); return { c, ox: 0 }; }

  const PROPS = {
    tree: { w: 1, h: 1, f: o => tree(o.v || 0) }, pine: { w: 1, h: 1, f: pine }, bush: { w: 1, h: 1, f: bush },
    lamp: { w: 1, h: 1, f: o => lamp(o.glow) }, bench: { w: 2, h: 1, f: bench, solid: true },
    fenceH: { w: 1, h: 1, f: o => fence(o.n || 1, false, o.col), dyn: o => ({ w: o.n || 1, h: 1 }) },
    fenceV: { w: 1, h: 1, f: o => fence(o.n || 1, true, o.col), dyn: o => ({ w: 1, h: o.n || 1 }) },
    sign: { w: 1, h: 1, f: sign }, notice: { w: 2, h: 1, f: noticeboard }, stall: { w: 4, h: 2, f: stall }, gazebo: { w: 4, h: 2, f: gazebo },
    pedestal: { w: 1, h: 1, f: pedestal }, rock: { w: 1, h: 1, f: rock }, crate: { w: 1, h: 1, f: crate }, terrace: { w: 2, h: 1, f: terrace },
    bike: { w: 1, h: 1, f: bike }, mailbox: { w: 1, h: 1, f: mailbox },
    clockgate: { w: 4, h: 2, f: o => clockgate(o.open) }, heal: { w: 6, h: 4, f: healcenter, door: true }, shop: { w: 5, h: 4, f: shop, door: true }, dockpost: { w: 1, h: 1, f: dockpost },
    hq: { w: 8, h: 5, f: o => hq(o.lit) }, hangar: { w: 5, h: 3, f: hangar }, jet: { w: 3, h: 1, f: jet }, dish: { w: 2, h: 2, f: dish },
    holo: { w: 3, h: 1, f: o => holo(o.lit) }, terminal: { w: 1, h: 1, f: o => terminal(o.fixed) }, pylon: { w: 1, h: 1, f: o => pylon(o.lit) },
    barrier: { w: 4, h: 1, f: o => barrier(o.open) }, cone: { w: 1, h: 1, f: cone }, car: { w: 2, h: 1, f: car },
    bed: { w: 2, h: 1, f: o => bed(o.col) }, table: { w: 2, h: 1, f: table }, sofa: { w: 2, h: 1, f: o => sofa(o.col || '#5aa0d6') }, tv: { w: 2, h: 1, f: tv },
    shelf: { w: 2, h: 1, f: shelf }, plant: { w: 1, h: 1, f: plant }, counter: { w: 3, h: 1, f: o => counter(o.n || 3), dyn: o => ({ w: o.n || 3, h: 1 }) },
    coffee: { w: 1, h: 1, f: coffee }, fridge: { w: 1, h: 1, f: fridge }, stove: { w: 1, h: 1, f: stove }, desk: { w: 2, h: 1, f: o => desk(o.pc) },
    catbed: { w: 1, h: 1, f: catbed, flat: true }, amp: { w: 1, h: 1, f: amp }, drums: { w: 2, h: 1, f: drums }, workbench: { w: 2, h: 1, f: workbench },
    server: { w: 1, h: 1, f: server }, guitar: { w: 1, h: 1, f: guitar, flat: true }, cake: { w: 1, h: 1, f: cake }, cushion: { w: 1, h: 1, f: cushion, flat: true },
    windowW: { w: 1, h: 1, f: windowW, flat: true, wall: true }, frame: { w: 1, h: 1, f: o => frame(o.col), flat: true, wall: true }, wallclock: { w: 1, h: 1, f: wallclock, flat: true, wall: true },
    banner: { w: 3, h: 1, f: banner, flat: true, wall: true }, poster: { w: 1, h: 1, f: poster, flat: true, wall: true },
    house: { w: 6, h: 4, f: o => building(o.w || 6, o.h || 4, o.style), dyn: o => ({ w: o.w || 6, h: o.h || 4 }), door: true },
    mhouse: { w: 5, h: 4, f: o => metalHouse(o), dyn: o => ({ w: o.w || 5, h: o.h || 4 }), door: true }
  };

  // ---------------- ITEM ICONS (16x16) ----------------
  const ICONS = {
    key: (x, col = '#9b7fd6') => { circ(x, 5, 5, 4, OUT); circ(x, 5, 5, 3, col); R(x, 4, 4, 2, 2, OUT); R(x, 8, 4, 7, 3, OUT); R(x, 8, 5, 6, 1, col); R(x, 12, 7, 2, 3, OUT); R(x, 10, 7, 1, 2, OUT); },
    crystal: (x, col = '#7de0ff') => { for (let i = 0; i < 7; i++) { R(x, 8 - i, 1 + i, i * 2 + 1, 1, col); R(x, 8 - (6 - i), 8 + i, (6 - i) * 2 + 1, 1, col); } R(x, 6, 3, 2, 6, '#ffffffaa'); },
    core: (x, col = '#ff8fa3') => { circ(x, 8, 8, 6, OUT); circ(x, 8, 8, 5, col); circ(x, 7, 7, 2, '#fff'); },
    shard: (x, col = '#ffd98a') => { for (let i = 0; i < 8; i++) R(x, 4 + Math.floor(i / 2), 2 + i, 8 - i, 1, col); R(x, 3, 1, 8, 1, OUT); R(x, 5, 3, 2, 3, '#fff'); },
    food: (x) => { ell(x, 8, 10, 7, 4, OUT); ell(x, 8, 10, 6, 3, '#7cc46b'); ell(x, 6, 8, 3, 2, '#fff'); R(x, 9, 7, 4, 2, '#d27a3a'); R(x, 10, 9, 2, 1, '#c94a4a'); },
    fish: (x) => { ell(x, 7, 8, 5, 3, OUT); ell(x, 7, 8, 4, 2, '#c9b9a0'); R(x, 12, 6, 3, 5, '#c9b9a0'); R(x, 4, 7, 1, 1, OUT); },
    star: (x, col = '#ffe28a') => { R(x, 7, 1, 2, 14, col); R(x, 1, 6, 14, 3, col); R(x, 4, 4, 8, 8, col); R(x, 7, 6, 2, 2, '#fff'); },
    cell: (x, col = '#58c8ff') => { R(x, 5, 1, 6, 2, OUT); R(x, 3, 3, 10, 12, OUT); R(x, 4, 4, 8, 10, col); R(x, 6, 6, 4, 6, '#fff'); },
    flower: (x) => { R(x, 7, 8, 2, 7, '#3f7f3a'); circ(x, 8, 6, 4, '#ff8fa3'); circ(x, 8, 6, 1, '#f5c542'); },
    remote: (x) => { R(x, 5, 1, 6, 14, OUT); R(x, 6, 2, 4, 12, '#5a6070'); R(x, 7, 3, 2, 2, '#ff5d73'); R(x, 7, 7, 2, 1, '#ccc'); R(x, 7, 9, 2, 1, '#ccc'); },
    hat: (x) => { R(x, 1, 10, 14, 3, OUT); R(x, 2, 10, 12, 2, '#d9b36b'); R(x, 4, 4, 8, 7, OUT); R(x, 5, 5, 6, 5, '#e8c77a'); R(x, 5, 8, 6, 1, '#c94a4a'); },
    wrench: (x) => { for (let i = 0; i < 9; i++) R(x, 2 + i, 12 - i, 3, 3, '#c0c8d6'); R(x, 10, 1, 5, 5, '#c0c8d6'); R(x, 12, 1, 2, 2, '#2b1d3a'); },
    clue: (x) => { R(x, 3, 1, 10, 14, OUT); R(x, 4, 2, 8, 12, '#fff3dc'); for (let i = 0; i < 4; i++) R(x, 5, 4 + i * 2, 6 - (i % 2) * 2, 1, '#8a5a32'); },
    coffee: (x) => { R(x, 3, 5, 9, 9, OUT); R(x, 4, 6, 7, 7, '#fff'); R(x, 4, 6, 7, 2, '#a8703f'); R(x, 12, 7, 2, 4, OUT); R(x, 5, 1, 1, 3, '#ccc'); R(x, 8, 2, 1, 3, '#ccc'); },
    compass: (x) => { circ(x, 8, 8, 6, OUT); circ(x, 8, 8, 5, '#c9a0ff'); R(x, 7, 3, 2, 5, '#ff5d73'); R(x, 7, 8, 2, 5, '#fff'); },
    spark: (x) => { circ(x, 8, 8, 6, OUT); circ(x, 8, 8, 5, '#58c8ff'); for (let i = 0; i < 4; i++) R(x, 5 + i * 2, 4 + (i % 2) * 6, 2, 2, '#fff'); R(x, 6, 6, 4, 4, '#bff0ff'); },
    spoon: (x) => { ell(x, 5, 5, 3, 4, '#c0c8d6'); for (let i = 0; i < 7; i++) R(x, 6 + i, 8 + i, 2, 2, '#c0c8d6'); }
  };
  function icon(kind, col) { const [c, x] = mk(16, 16); (ICONS[kind] || ICONS.star)(x, col); return c; }

  window.ART = { TS, T, SOLID, drawTile, PROPS, icon, mk, R, circ, ell, hash, OUT };
})();
