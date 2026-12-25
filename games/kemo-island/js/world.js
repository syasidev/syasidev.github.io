// 케모미미 꿈섬 개척기: 섬 만들기(시드 고정) + 던전 만들기 + 칸 지도(Area)
import { T, SOLID_T, OBJ, OBJ_LIST, DUNGEONS } from './data.js';

export const WW = 160, WH = 160; // 섬 크기(칸)
export const REG = { SEA: 0, BEACH: 1, MEADOW: 2, FOREST: 3, FOG: 4 };
const SEED = 2026;

// ───────── 칸 지도 ─────────
export class Area {
  constructor(w, h, kind) {
    this.w = w; this.h = h; this.kind = kind;
    this.tile = new Uint8Array(w * h); this.obj = new Uint8Array(w * h);
    this.od = new Map(); // 칸마다 덧붙은 값 (자라기 시작한 날, 문 열림, 상자 열림 …)
    this.dirty = new Set(); // 다시 그릴 조각(8×8칸)
    this.ver = 0;
  }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  i(x, y) { return y * this.w + x; }
  t(x, y) { return this.in(x, y) ? this.tile[y * this.w + x] : (this.kind === 'world' ? T.DEEP : T.DWALL); }
  o(x, y) { return this.in(x, y) ? this.obj[y * this.w + x] : 0; }
  od_(x, y) { return this.od.get(y * this.w + x); }
  touch(i) { const x = i % this.w, y = (i / this.w) | 0; for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0) this.dirty.add(((yy >> 3) << 8) | (xx >> 3)); } this.ver++; }
  setT(i, v) { if (this.tile[i] !== v) { this.tile[i] = v; this.touch(i); } }
  setO(i, v) { if (this.obj[i] !== v) { this.obj[i] = v; this.ver++; } }
  // 걸을 수 있나 (물건 포함)
  solidAt(x, y, o = {}) {
    if (!this.in(x, y)) return true;
    const i = y * this.w + x, t = this.tile[i];
    if (SOLID_T.has(t) && !(o.ice && o.ice.has(i))) return true;
    if (t === T.PIT && !o.pit) return true;
    const ob = OBJ_LIST[this.obj[i]];
    if (ob && ob.solid) { if (ob.id === 'door' && this.od.get(i)) return false; return true; }
    return false;
  }
}

// ───────── 잡음 ─────────
export function hash(x, y, s = 0) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s) { return (vnoise(x, y, s) * 0.5 + vnoise(x * 2, y * 2, s + 7) * 0.3 + vnoise(x * 4, y * 4, s + 13) * 0.2); }
export function rng(seed) { let t = seed >>> 0; return () => { t = (t + 0x6D2B79F5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }

export function riverY(x) { return 92 + Math.sin(x * 0.07 + 1) * 4 + (fbm(x * 0.05, 3.3, SEED + 9) - 0.5) * 8; }

// ───────── 섬 만들기 ─────────
export function genWorld() {
  const A = new Area(WW, WH, 'world');
  const region = new Uint8Array(WW * WH);
  const R = rng(SEED);
  const info = { wchest: {}, buried: {}, signs: {} };
  const I = (x, y) => y * WW + x;
  // 1. 땅 모양
  for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
    const dx = (x - 80) / 72, dy = (y - 80) / 74;
    const d = Math.sqrt(dx * dx + dy * dy) + (fbm(x * 0.06, y * 0.06, SEED) - 0.5) * 0.32;
    const L = 1 - d, beachW = 0.06 + Math.max(0, (y - 80) / 160) * 0.06;
    let t = L < -0.08 ? T.DEEP : L < 0 ? T.WATER : L < beachW ? T.SAND : T.GRASS;
    A.tile[I(x, y)] = t;
  }
  // 2. 강 (섬을 동서로 가름)
  for (let x = 0; x < WW; x++) {
    const ry = riverY(x);
    for (let y = Math.floor(ry - 3); y <= Math.ceil(ry + 3); y++) {
      if (!A.in(x, y)) continue;
      const i = I(x, y);
      if (Math.abs(y - ry) < 2.1 && A.tile[i] !== T.DEEP) A.tile[i] = T.WATER;
      else if (Math.abs(y - ry) < 3.1 && A.tile[i] === T.GRASS && hash(x, y, 5) < 0.5) A.tile[i] = T.SAND;
    }
  }
  // 3. 구역
  for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
    const i = I(x, y), t = A.tile[i];
    if (t === T.DEEP || t === T.WATER) { region[i] = REG.SEA; continue; }
    const ry = riverY(x);
    if (y > ry) { region[i] = t === T.SAND ? REG.BEACH : REG.MEADOW; continue; }
    const xl = 40 + (fbm(0.5, y * 0.1, SEED + 3) - 0.5) * 8, xr = 120 + (fbm(2.5, y * 0.1, SEED + 4) - 0.5) * 8, yt = 44 + (fbm(x * 0.1, 0.5, SEED + 5) - 0.5) * 8;
    if (x >= xl && x <= xr && y >= yt) { region[i] = REG.FOREST; if (t === T.GRASS && y < ry - 4) A.tile[i] = T.FOREST; }
    else { region[i] = REG.FOG; A.tile[i] = T.FOG; }
  }
  // 바다의 얕은 물이 안개 땅에 닿으면 안개로 (다리로 돌아가지 못하게)
  for (let y = 1; y < WH - 1; y++) for (let x = 1; x < WW - 1; x++) {
    const i = I(x, y);
    if (A.tile[i] !== T.WATER || y > riverY(x) - 2.2) continue;
    let fog = false;
    for (let k = -3; k <= 3 && !fog; k++) for (let m = -3; m <= 3; m++) if (A.in(x + m, y + k) && region[I(x + m, y + k)] === REG.FOG) { fog = true; break; }
    if (fog) { A.tile[i] = T.FOG; region[i] = REG.FOG; }
  }
  const clear = new Uint8Array(WW * WH); // 물건을 두지 않을 곳
  const clearCircle = (cx, cy, r) => { for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if (A.in(x, y) && (x - cx) ** 2 + (y - cy) ** 2 <= r * r) clear[I(x, y)] = 1; };
  const ground = (x, y) => { const t = A.t(x, y); return t === T.GRASS || t === T.SAND || t === T.FOREST; };
  // 4. 파도 동굴 바위 언덕
  const cc = [123, 115];
  for (let y = cc[1] - 8; y <= cc[1] + 8; y++) for (let x = cc[0] - 8; x <= cc[0] + 8; x++) {
    const r = 5 + (fbm(x * 0.3, y * 0.3, SEED + 11) - 0.5) * 3;
    if ((x - cc[0]) ** 2 + ((y - cc[1]) * 1.2) ** 2 <= r * r && ground(x, y)) A.tile[I(x, y)] = T.CLIFF;
  }
  let cy = cc[1]; while (A.t(cc[0], cy + 1) === T.CLIFF) cy++;
  info.cave = [cc[0], cy + 1];
  A.tile[I(cc[0], cy + 1)] = T.GRASS; A.obj[I(cc[0], cy + 1)] = OBJ.cave.i;
  clearCircle(cc[0], cy + 2, 3);
  // 5. 뿌리 사원
  const tp = [80, 60];
  clearCircle(80, 62, 8);
  for (let y = 62 - 8; y <= 62 + 8; y++) for (let x = 72; x <= 88; x++) if (A.in(x, y) && (x - 80) ** 2 + (y - 62) ** 2 <= 64 && region[I(x, y)] === REG.FOREST) A.tile[I(x, y)] = T.FOREST;
  for (let y = 55; y <= 60; y++) for (let x = 76; x <= 84; x++) A.tile[I(x, y)] = T.RUIN;
  A.tile[I(tp[0], tp[1])] = T.FSTONE; A.obj[I(tp[0], tp[1])] = OBJ.temple.i;
  A.obj[I(80, 61)] = OBJ.boulder.i;
  for (const [x, y] of [[74, 58], [86, 58], [73, 64], [87, 64], [76, 68], [84, 68]]) A.obj[I(x, y)] = OBJ.pillar.i;
  info.temple = tp;
  // 6. 꿈의 제단과 마을 자리
  const al = [80, 112];
  clearCircle(al[0], al[1], 9);
  for (let y = al[1] - 9; y <= al[1] + 9; y++) for (let x = al[0] - 9; x <= al[0] + 9; x++) if (clear[I(x, y)] && (A.tile[I(x, y)] === T.SAND)) A.tile[I(x, y)] = T.GRASS;
  A.obj[I(al[0], al[1])] = OBJ.altar.i;
  info.altar = al;
  // 7. 시작 바닷가
  let sy = WH - 1; while (sy > 100 && A.t(80, sy) !== T.SAND) sy--;
  sy -= 2;
  info.start = [80, sy];
  clearCircle(80, sy, 4);
  A.obj[I(78, sy + 2)] = OBJ.raft.i;
  // 8. 작은 섬 (남서쪽 얕은 물 건너)
  {
    const ang = Math.PI * 0.72; let r = 30, px = 80, py = 80;
    while (r < 90) { px = Math.round(80 + Math.cos(ang) * r); py = Math.round(80 + Math.sin(ang) * r); if (A.t(px, py) === T.DEEP) break; r++; }
    const coast = [Math.round(80 + Math.cos(ang) * (r - 2)), Math.round(80 + Math.sin(ang) * (r - 2))];
    const ix = Math.round(80 + Math.cos(ang) * (r + 6)), iy = Math.round(80 + Math.sin(ang) * (r + 6));
    for (let k = 0; k <= 1; k += 0.02) {
      const x = Math.round(coast[0] + (ix - coast[0]) * k), y = Math.round(coast[1] + (iy - coast[1]) * k);
      for (let yy = y - 1; yy <= y + 1; yy++) for (let xx = x - 1; xx <= x + 1; xx++) if (A.in(xx, yy) && A.tile[I(xx, yy)] === T.DEEP) A.tile[I(xx, yy)] = T.WATER;
    }
    for (let y = iy - 5; y <= iy + 5; y++) for (let x = ix - 5; x <= ix + 5; x++) {
      if (!A.in(x, y)) continue;
      const d2 = (x - ix) ** 2 + (y - iy) ** 2;
      if (d2 <= 5) { A.tile[I(x, y)] = T.SAND; region[I(x, y)] = REG.BEACH; }
      else if (d2 <= 20 && A.tile[I(x, y)] === T.DEEP) A.tile[I(x, y)] = T.WATER;
    }
    clearCircle(ix, iy, 2);
    info.islet = [ix, iy];
    A.obj[I(ix + 1, iy - 1)] = OBJ.palm.i;
  }
  // 9. 물건 뿌리기
  for (let y = 1; y < WH - 1; y++) for (let x = 1; x < WW - 1; x++) {
    const i = I(x, y);
    if (clear[i] || A.obj[i]) continue;
    const t = A.tile[i], rg = region[i], h = hash(x, y, SEED + 21), h2 = hash(x, y, SEED + 22);
    if (rg === REG.FOG || rg === REG.SEA || t === T.CLIFF || t === T.RUIN) continue;
    let nearW = false;
    for (let k = -1; k <= 1; k++) for (let m = -1; m <= 1; m++) if (A.t(x + m, y + k) === T.WATER) nearW = true;
    if (nearW && t !== T.SAND) continue; // 강가는 비워 둠 (다리 놓기)
    const tn = fbm(x * 0.08, y * 0.08, SEED + 3), fl = fbm(x * 0.12, y * 0.12, SEED + 6);
    let o = null;
    if (rg === REG.BEACH || t === T.SAND) {
      if (h < 0.035 && !nearW) o = 'palm'; else if (h < 0.065) o = 'shell'; else if (h < 0.08 && nearW) o = 'driftwood'; else if (h < 0.09) o = 'pebble'; else if (h < 0.096 && !nearW) o = 'rock';
    } else if (rg === REG.MEADOW) {
      const tp2 = tn > 0.62 ? 0.32 : 0.018;
      if (h < tp2) o = 'tree';
      else if (h2 < 0.015) o = 'bush'; else if (h2 < 0.04) o = 'twig'; else if (h2 < 0.06) o = 'pebble'; else if (h2 < 0.12) o = 'tuft';
      else if (h2 < (fl > 0.6 ? 0.3 : 0.14)) o = 'flower'; else if (h2 < (fl > 0.6 ? 0.312 : 0.152)) o = 'rock';
    } else if (rg === REG.FOREST) {
      const bn = fbm(x * 0.15, y * 0.15, SEED + 8);
      if (bn > 0.72 && h < 0.55) o = 'bramble';
      else if (h < (tn > 0.42 ? 0.42 : 0.07)) o = h2 < 0.45 ? 'pine' : 'tree';
      else if (h2 < 0.03) o = 'mushroom'; else if (h2 < 0.06) o = 'twig'; else if (h2 < 0.1) o = 'tuft'; else if (h2 < 0.12) o = 'rock';
      else if (h2 < (tn < 0.36 ? 0.15 : 0.125)) o = 'copper_rock'; else if (h2 < 0.135) o = 'bush'; else if (h2 < 0.145) o = 'flower'; else if (h2 < 0.15) o = 'boulder';
    }
    if (o) A.obj[i] = OBJ[o].i;
  }
  // 10. 보물 상자
  const near = (tx, ty, ok) => {
    for (let r = 0; r < 14; r++) for (let k = -r; k <= r; k++) for (let m = -r; m <= r; m++) {
      if (Math.max(Math.abs(k), Math.abs(m)) !== r) continue;
      const x = tx + m, y = ty + k;
      if (A.in(x, y) && ground(x, y) && !clear[I(x, y)] && (!ok || ok(region[I(x, y)]))) return [x, y];
    }
    return [tx, ty];
  };
  const chestAt = (x, y, what, ring) => {
    const i = I(x, y);
    A.obj[i] = OBJ.wchest.i; info.wchest[i] = what; clear[i] = 1;
    for (let k = -1; k <= 1; k++) for (let m = -1; m <= 1; m++) {
      if (!k && !m) continue;
      const j = I(x + m, y + k);
      if (ring && ground(x + m, y + k)) A.obj[j] = OBJ[ring].i;
      else if (!ring && A.obj[j] && OBJ_LIST[A.obj[j]].solid) A.obj[j] = 0;
    }
  };
  const isF = (r) => r === REG.FOREST, isM = (r) => r === REG.MEADOW, isB = (r) => r === REG.BEACH;
  chestAt(...near(129, 124, (r) => isB(r) || isM(r)), 'heart');
  chestAt(...near(44, 110, isM), 'coins:40');
  chestAt(...near(54, 72, isF), 'heart', 'bramble');
  chestAt(...near(108, 64, isF), 'heart', 'boulder');
  chestAt(info.islet[0], info.islet[1], 'heart');
  chestAt(...near(112, 50, isF), 'coins:100');
  chestAt(...near(36, 102, isM), 'bp:rug');
  chestAt(...near(108, 138, (r) => isB(r) || isM(r)), 'bp:flowerbed');
  chestAt(...near(64, 82, isF), 'item:copper:4');
  // 11. 묻힌 보물
  const loot = ['coins:25', 'coins:40', 'coins:60', 'item:pearl:1', 'item:copper:2', 'item:nightmare:2', 'coins:30', 'item:glass:2', 'coins:80', 'item:pearl:1', 'coins:50', 'item:coal:4', 'coins:35', 'item:brick:4'];
  let placed = 0, tries = 0;
  while (placed < loot.length && tries++ < 5000) {
    const x = 20 + Math.floor(R() * 120), y = 40 + Math.floor(R() * 110), i = I(x, y);
    const rg = region[i];
    if (!(rg === REG.MEADOW || rg === REG.BEACH || rg === REG.FOREST) || clear[i] || A.obj[i] || !ground(x, y) || info.buried[i]) continue;
    info.buried[i] = loot[placed++];
  }
  // 12. 표지판
  const sign = (x, y, key) => { const p = near(x, y); const i = I(p[0], p[1]); A.obj[i] = OBJ.sign.i; info.signs[i] = key; clear[i] = 1; };
  sign(83, sy - 1, 'start');
  sign(84, Math.ceil(riverY(84)) + 3, 'river');
  sign(cc[0] + 2, info.cave[1] + 1, 'cave');
  sign(83, 63, 'temple');
  sign(77, 114, 'village');
  sign(44, 70, 'fog'); sign(116, 70, 'fog'); sign(80, 47, 'fog');
  // 물가·벼랑 아래 물건 정리 (길이 막히지 않게)
  for (const [x, y] of [[al[0], al[1] + 1], [80, sy - 1], [80, sy]]) A.obj[I(x, y)] = 0;
  A.base = { tile: A.tile.slice(), obj: A.obj.slice() };
  return { area: A, region, info };
}

// ───────── 던전 만들기 ─────────
export function makeDungeon(id) {
  const D = DUNGEONS[id];
  const w = D.cols * 12 + 1, h = D.rows * 8 + 1;
  const A = new Area(w, h, 'dungeon');
  A.tile.fill(T.DWALL);
  const room = new Int16Array(w * h).fill(-1);
  const out = { id, def: D, area: A, room, rooms: [], foes: [], chests: {}, hidden: {}, plates: {}, braziers: {}, levers: {}, gates: {}, start: null, boss: null };
  D.rooms.forEach((r, ri) => {
    const x0 = r.x * 12 + 1, y0 = r.y * 8 + 1, iw = (r.w || 1) * 12 - 1, ih = (r.h || 1) * 8 - 1;
    let map = r.map;
    if (!map) { // 보스 방
      map = [];
      for (let y = 0; y < ih; y++) {
        let s = '';
        for (let x = 0; x < iw; x++) {
          const corner = (x === 0 || x === iw - 1) && (y === 0 || y === ih - 1);
          const pil = (x === 6 || x === iw - 7) && (y === 3 || y === ih - 4);
          s += corner ? 'T' : pil ? '#' : (x === (iw >> 1) && y === (ih >> 1) - 1) ? 'X' : '.';
        }
        map.push(s);
      }
    }
    out.rooms.push({ x0, y0, x1: x0 + iw - 1, y1: y0 + ih - 1, spec: r, ri, foes: [] });
    for (let y = 0; y < ih; y++) for (let x = 0; x < iw; x++) {
      const ch = map[y][x], i = A.i(x0 + x, y0 + y);
      room[i] = ri;
      A.tile[i] = T.DFLOOR;
      const O = (id) => { A.obj[i] = OBJ[id].i; };
      if (ch === '#') A.tile[i] = T.DWALL;
      else if (ch === '~') A.tile[i] = T.DWATER;
      else if (ch === 'P') A.tile[i] = T.PIT;
      else if (ch === '^') O('spike');
      else if (ch === 'B') O('block');
      else if (ch === 'o') O('jar');
      else if (ch === 'T') O('wtorch');
      else if (ch === 'S') { O('exit'); out.start = [x0 + x, y0 + y - 1]; }
      else if (ch === 'C') { O('dchest'); out.chests[i] = r.chest; }
      else if (ch === 'H') { out.hidden[ri] = i; out.chests[i] = r.chest; }
      else if (ch === 'e' || ch === 'E') out.foes.push({ x: x0 + x + 0.5, y: y0 + y + 0.5, type: ch === 'e' ? r.foes : r.tough, room: ri });
      else if (ch === 'X') out.boss = { x: x0 + x + 0.5, y: y0 + y + 0.5, room: ri };
      else if (ch >= 'a' && ch <= 'i') { out.plates[i] = String(ch.charCodeAt(0) - 96); }
      else if (ch >= 'j' && ch <= 'r') { O('brazier'); out.braziers[i] = String(ch.charCodeAt(0) - 105); }
      else if (ch >= 's' && ch <= 'w') { O('lever'); out.levers[i] = String(ch.charCodeAt(0) - 114); }
    }
  });
  for (const [rx, ry, dir, type] of D.doors) {
    const x = dir === 'E' ? rx * 12 + 12 : rx * 12 + 6, y = dir === 'E' ? ry * 8 + 4 : ry * 8;
    const i = A.i(x, y);
    A.tile[i] = T.DFLOOR;
    room[i] = -2; // 문 칸
    if (type === 'L') A.obj[i] = OBJ.lock.i;
    else if (type === 'Z') A.obj[i] = OBJ.bossdoor.i;
    else if (type !== '.') { A.obj[i] = OBJ.gate.i; (out.gates[type] = out.gates[type] || []).push(i); }
  }
  A.base = { tile: A.tile.slice(), obj: A.obj.slice() };
  return out;
}
