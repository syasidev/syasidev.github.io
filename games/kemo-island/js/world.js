// 케모미미 꿈섬 개척기: 섬 만들기(시드 고정) + 던전 만들기 + 칸 지도(Area)
import { T, SOLID_T, OBJ, OBJ_LIST, DUNGEONS } from './data.js';

export const WW = 160, WH = 160; // 섬 크기(칸)
export const REG = { SEA: 0, BEACH: 1, MEADOW: 2, FOREST: 3, FOG: 4, SNOW: 5, DESERT: 6, VOLCANO: 7 };
export const REG_KEY = { 1: 'beach', 2: 'meadow', 3: 'forest', 5: 'snow', 6: 'desert', 7: 'volcano' };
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
    if ((t === T.PIT || t === T.DLAVA) && !o.pit) return true;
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
  sign(44, 70, 'fogW'); sign(116, 70, 'fogE'); sign(80, 47, 'fogN');
  // 물가·벼랑 아래 물건 정리 (길이 막히지 않게)
  for (const [x, y] of [[al[0], al[1] + 1], [80, sy - 1], [80, sy]]) A.obj[I(x, y)] = 0;
  // 13. (2차) 안개 너머 지역: 안개 칸만 바꾼다 (1차 저장과 맞추려고 위의 칸·난수는 건드리지 않음)
  expandRegions(A, region, info);
  A.base = { tile: A.tile.slice(), obj: A.obj.slice() };
  return { area: A, region, info };
}

// ───────── 2차: 눈산·사막·화산 ─────────
const BAND = 6; // 열리기 전까지 안개로 남는 띠 두께
function expandRegions(A, region, info) {
  const I = (x, y) => y * WW + x, N = WW * WH;
  const xl = (y) => 40 + (fbm(0.5, y * 0.1, SEED + 3) - 0.5) * 8, xr = (y) => 120 + (fbm(2.5, y * 0.1, SEED + 4) - 0.5) * 8, yt = (x) => 44 + (fbm(x * 0.1, 0.5, SEED + 5) - 0.5) * 8;
  const R2 = rng(SEED + 777);
  const rid = new Uint8Array(N); // 안개 칸의 새 지역 (0 = 아님, 255 = 지역 사이 안개)
  for (let i = 0; i < N; i++) {
    if (region[i] !== REG.FOG) continue;
    const x = i % WW, y = (i / WW) | 0;
    const c = [[yt(x) - y, REG.SNOW], [xl(y) - x, REG.DESERT], [x - xr(y), REG.VOLCANO]].sort((a, b) => b[0] - a[0]);
    rid[i] = c[1][0] > 0 && c[0][0] - c[1][0] < 3 ? 255 : c[0][1];
  }
  // 띠: 지금 갈 수 있는 곳(안개 아닌 땅·얕은 물)에서 안개를 따라 BAND칸 안
  const dist = new Int16Array(N).fill(-1), q = [];
  for (let i = 0; i < N; i++) if (region[i] !== REG.FOG && A.tile[i] !== T.DEEP) { dist[i] = 0; q.push(i); }
  for (let h = 0; h < q.length; h++) {
    const c = q[h], x = c % WW, y = (c / WW) | 0;
    if (dist[c] >= BAND) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!A.in(nx, ny)) continue; const n = I(nx, ny); if (dist[n] >= 0 || region[n] !== REG.FOG) continue; dist[n] = dist[c] + 1; q.push(n); }
  }
  const band = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (rid[i] && dist[i] > 0) band[i] = 1;
  // 땅 모양 다시 계산 → 지역별 땅
  const under = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (!rid[i]) continue;
    const x = i % WW, y = (i / WW) | 0, r = rid[i] === 255 ? REG.SNOW : rid[i];
    const dx = (x - 80) / 72, dy = (y - 80) / 74;
    const L = 1 - (Math.sqrt(dx * dx + dy * dy) + (fbm(x * 0.06, y * 0.06, SEED) - 0.5) * 0.32);
    let t;
    if (L < -0.08) t = T.DEEP; else if (L < 0) t = T.WATER;
    else if (r === REG.SNOW) t = T.SNOW;
    else if (r === REG.DESERT) t = L < 0.06 ? T.SAND : T.DSAND;
    else t = L < 0.05 ? T.SAND : T.ASH;
    if (t !== T.DEEP && t !== T.WATER && !band[i] && rid[i] !== 255) {
      const n1 = fbm(x * 0.11, y * 0.11, SEED + 40), n2 = fbm(x * 0.09, y * 0.09, SEED + 41);
      if (r === REG.SNOW) { if (n1 > 0.69) t = T.CLIFF; else if (n2 < 0.26) t = T.WATER; }
      else if (r === REG.DESERT) { if (n1 > 0.73) t = T.CLIFF; }
      else { const lv = Math.abs(fbm(x * 0.07, y * 0.07, SEED + 50) - 0.5); if (lv < 0.026) t = T.LAVA; else if (n1 > 0.72) t = T.CLIFF; }
    }
    under[i] = t;
  }
  const keyOf = { [REG.SNOW]: 'snow', [REG.DESERT]: 'desert', [REG.VOLCANO]: 'volcano' };
  const inner = (i) => rid[i] && rid[i] !== 255 && !band[i];
  const land = (i) => { const t = under[i]; return t === T.SNOW || t === T.DSAND || t === T.ASH || t === T.SAND; };
  const clear = new Uint8Array(N);
  const setU = (x, y, t) => { if (A.in(x, y) && inner(I(x, y))) under[I(x, y)] = t; };
  const disc = (cx, cy, r, f) => { for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) { if (!A.in(x, y)) continue; const d = Math.hypot(x - cx, y - cy); if (d <= r) f(x, y, d, I(x, y)); } };
  const find = (tx, ty, rg, room = 3) => {
    for (let r = 0; r < 30; r++) for (let k = -r; k <= r; k++) for (let m = -r; m <= r; m++) {
      if (Math.max(Math.abs(k), Math.abs(m)) !== r) continue;
      const x = tx + m, y = ty + k; let ok = true;
      for (let yy = y - room; yy <= y + room && ok; yy++) for (let xx = x - room; xx <= x + room; xx++) if (!A.in(xx, yy) || rid[I(xx, yy)] !== rg || band[I(xx, yy)] || under[I(xx, yy)] === T.DEEP) { ok = false; break; }
      if (ok) return [x, y];
    }
    return [tx, ty];
  };
  const objs = new Map(); // i → 물건 id
  const put = (x, y, id) => { objs.set(I(x, y), id); clear[I(x, y)] = 1; };
  const clearDisc = (cx, cy, r, t) => disc(cx, cy, r, (x, y, d, i) => { if (inner(i)) { clear[i] = 1; if (t != null) under[i] = t; } });
  const imp = []; // 꼭 닿아야 하는 곳
  // ── 눈산 ──
  {
    const [cx, cy] = find(82, 18, REG.SNOW, 5);
    disc(cx, cy - 2, 4.6, (x, y, d) => { if (d > 0.8 || y < cy - 1) setU(x, y, T.CLIFF); });
    for (let y = cy - 1; y <= cy + 3; y++) setU(cx, y, T.SNOW);
    setU(cx, cy, T.SNOW); clearDisc(cx, cy + 2, 2.5, T.SNOW);
    put(cx, cy, 'icecave'); info.icecave = [cx, cy]; imp.push([cx, cy + 1]);
    put(cx + 2, cy + 2, 'sign'); info.signs[I(cx + 2, cy + 2)] = 'icecave';
  }
  {
    const [cx, cy] = find(52, 26, REG.SNOW, 5);
    disc(cx, cy, 5.2, (x, y, d) => { if (d > 3.4) setU(x, y, T.CLIFF); else setU(x, y, T.SNOW); });
    for (let y = cy + 3; y <= cy + 6; y++) for (let x = cx - 1; x <= cx + 1; x++) setU(x, y, T.SNOW);
    clearDisc(cx, cy, 3.4);
    put(cx, cy, 'frozen'); info.frozen = I(cx, cy);
    for (let x = cx - 1; x <= cx + 1; x++) put(x, cy + 4, 'bigice');
    put(cx + 2, cy + 7, 'sign'); info.signs[I(cx + 2, cy + 7)] = 'frozen';
    imp.push([cx, cy + 6]);
  }
  {
    const [cx, cy] = find(106, 30, REG.SNOW, 3);
    clearDisc(cx, cy, 2.5, T.SNOW);
    put(cx, cy, 'onsen'); info.onsen = [cx, cy];
    put(cx + 2, cy + 1, 'sign'); info.signs[I(cx + 2, cy + 1)] = 'onsen';
    imp.push([cx, cy + 1]);
  }
  // ── 사막 ──
  {
    const [cx, cy] = find(22, 46, REG.DESERT, 5);
    for (let k = 0; k <= 8; k++) for (let x = cx - k; x <= cx + k; x++) setU(x, cy - 8 + k, T.PYR);
    setU(cx, cy, T.FSTONE); clearDisc(cx, cy + 2, 2.5, T.DSAND); setU(cx, cy + 1, T.DSAND);
    put(cx, cy, 'pyramid'); info.pyramid = [cx, cy]; imp.push([cx, cy + 1]);
    put(cx + 3, cy + 2, 'sign'); info.signs[I(cx + 3, cy + 2)] = 'pyramid';
  }
  {
    const [cx, cy] = find(20, 74, REG.DESERT, 5);
    clearDisc(cx, cy, 4.5, T.DSAND);
    for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) put(cx + a, cy + b, 'obelisk');
    info.friendDig = I(cx, cy);
    put(cx, cy - 5, 'sign'); info.signs[I(cx, cy - 5)] = 'obelisk';
    imp.push([cx, cy]);
  }
  {
    const [cx, cy] = find(30, 60, REG.DESERT, 4);
    disc(cx, cy, 4.5, (x, y, d, i) => { if (!inner(i)) return; clear[i] = 1; under[i] = d < 2.6 ? T.WATER : T.SAND; });
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + 0.4; const x = Math.round(cx + Math.cos(a) * 3.6), y = Math.round(cy + Math.sin(a) * 3.6); if (inner(I(x, y))) put(x, y, 'palm'); }
    put(cx, cy + 5, 'sign'); info.signs[I(cx, cy + 5)] = 'oasis'; clear[I(cx, cy + 5)] = 1; setU(cx, cy + 5, T.DSAND);
  }
  // ── 화산 ──
  {
    const [cx, cy] = find(140, 24, REG.VOLCANO, 6);
    disc(cx, cy, 7.5, (x, y, d) => { if (d > 5.2) setU(x, y, T.CLIFF); else setU(x, y, T.LAVA); });
    put(cx, cy + 9, 'sign'); info.signs[I(cx, cy + 9)] = 'crater'; setU(cx, cy + 9, T.ASH);
    info.crater = [cx, cy];
  }
  {
    const [cx, cy] = find(138, 54, REG.VOLCANO, 5);
    disc(cx, cy, 4.2, (x, y, d, i) => { if (!inner(i)) return; clear[i] = 1; under[i] = d < 2.2 ? T.ASH : d < 3.5 ? T.LAVA : T.ASH; });
    put(cx, cy, 'forge'); info.forge = [cx, cy];
    put(cx + 1, cy + 5, 'sign'); info.signs[I(cx + 1, cy + 5)] = 'forge';
    imp.push([cx, cy + 1]);
  }
  // 보물 상자 (지역마다 셋)
  const chest = (tx, ty, rg, what) => { const [x, y] = find(tx, ty, rg, 1); put(x, y, 'wchest'); info.wchest[I(x, y)] = what; imp.push([x, y + 1]); disc(x, y, 1.5, (xx, yy, d, i) => { if (inner(i)) clear[i] = 1; if (inner(i) && under[i] === T.CLIFF) under[i] = land(i) ? under[i] : (rg === REG.SNOW ? T.SNOW : rg === REG.DESERT ? T.DSAND : T.ASH); }); };
  chest(64, 12, REG.SNOW, 'heart'); chest(112, 16, REG.SNOW, 'item:iron:5'); chest(96, 36, REG.SNOW, 'bp:clock');
  chest(14, 30, REG.DESERT, 'heart'); chest(30, 84, REG.DESERT, 'item:gold:3'); chest(12, 58, REG.DESERT, 'coins:150');
  chest(150, 40, REG.VOLCANO, 'heart'); chest(128, 70, REG.VOLCANO, 'item:obsidian:3'); chest(148, 66, REG.VOLCANO, 'bp:piano');
  // 갈 수 있는지 확인: 막히면 길을 뚫는다 (띠는 지나갈 수 있다고 봄)
  const pass = (i) => { const t = band[i] || inner(i) ? under[i] : A.tile[i]; return !(t === T.CLIFF || t === T.RUIN || t === T.PYR || t === T.DEEP || t === T.FOG) && rid[i] !== 255; };
  const reach = new Uint8Array(N), rq = [];
  for (let i = 0; i < N; i++) if (region[i] !== REG.FOG && region[i] !== REG.SEA && !SOLID_T.has(A.tile[i])) { reach[i] = 1; rq.push(i); }
  const flood = () => { for (let h = 0; h < rq.length; h++) { const c = rq[h], x = c % WW, y = (c / WW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!A.in(nx, ny)) continue; const n = I(nx, ny); if (reach[n] || !pass(n)) continue; reach[n] = 1; rq.push(n); } } rq.length = 0; };
  flood();
  for (const [x, y] of imp) {
    const s0 = I(x, y); if (reach[s0]) continue;
    const prev = new Int32Array(N).fill(-1), bq = [s0]; prev[s0] = s0; let hit = -1;
    for (let h = 0; h < bq.length && hit < 0; h++) { const c = bq[h], cx = c % WW, cy = (c / WW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (!A.in(nx, ny)) continue; const n = I(nx, ny); if (prev[n] >= 0 || rid[n] === 255 || under[n] === T.DEEP && !reach[n]) continue; if (!rid[n] && !reach[n]) continue; prev[n] = c; if (reach[n]) { hit = n; break; } bq.push(n); } }
    for (let c = hit >= 0 ? prev[hit] : -1; c >= 0 && c !== prev[c]; c = prev[c]) { if (!pass(c) && objs.get(c) !== 'frozen') { const r = rid[c]; under[c] = r === REG.SNOW ? T.SNOW : r === REG.DESERT ? T.DSAND : T.ASH; } reach[c] = 1; rq.push(c); }
    if (!pass(s0)) under[s0] = rid[s0] === REG.SNOW ? T.SNOW : rid[s0] === REG.DESERT ? T.DSAND : T.ASH;
    reach[s0] = 1; rq.push(s0); flood();
  }
  info.unreach = imp.filter(([x, y]) => !reach[I(x, y)]).length;
  // 물건 뿌리기
  for (let i = 0; i < N; i++) {
    if (!inner(i) || clear[i] || !land(i)) continue;
    const x = i % WW, y = (i / WW) | 0, h = hash(x, y, SEED + 61), h2 = hash(x, y, SEED + 62), r = rid[i];
    let nearW = false;
    for (let k = -1; k <= 1; k++) for (let m = -1; m <= 1; m++) { const t = under[I(x + m, y + k)]; if (t === T.WATER || t === T.LAVA) nearW = true; }
    const tn = fbm(x * 0.08, y * 0.08, SEED + 63);
    let o = null;
    if (r === REG.SNOW) {
      if (h < (tn > 0.55 ? 0.3 : 0.05) && !nearW) o = 'snowpine';
      else if (h2 < 0.03) o = 'snowpile'; else if (h2 < 0.05) o = 'ice_rock'; else if (h2 < 0.062) o = 'iron_rock'; else if (h2 < 0.072) o = 'frostbush'; else if (h2 < 0.08) o = 'pebble'; else if (h2 < 0.085) o = 'twig';
    } else if (r === REG.DESERT) {
      if (under[i] === T.SAND) { if (h2 < 0.03) o = 'shell'; else if (h2 < 0.04) o = 'driftwood'; }
      else if (h < 0.03 && !nearW) o = 'cactus';
      else if (h2 < 0.03) o = 'drybush'; else if (h2 < 0.05) o = 'sandstone_rock'; else if (h2 < 0.058) o = 'gold_rock'; else if (h2 < 0.068) o = 'bones'; else if (h2 < 0.074) o = 'fossil'; else if (h2 < 0.08) o = 'pebble';
    } else {
      if (h < (tn > 0.55 ? 0.18 : 0.03) && !nearW) o = 'ashtree';
      else if (h2 < 0.03) o = 'ashpile'; else if (h2 < 0.05) o = 'ember_rock'; else if (h2 < 0.06) o = 'obsidian_rock'; else if (h2 < 0.07) o = 'pepper'; else if (h2 < 0.08) o = 'rock';
    }
    if (o) objs.set(i, o);
  }
  // 묻힌 보물
  const loot = ['coins:80', 'item:iron:3', 'item:ice_crystal:3', 'coins:120', 'item:gold:2', 'item:fur:4', 'coins:100', 'item:obsidian:2', 'item:fire_crystal:2', 'coins:150', 'item:star_dust:1', 'item:pearl:2'];
  for (let placed = 0, tries = 0; placed < loot.length && tries < 8000; tries++) {
    const i = Math.floor(R2() * N);
    if (!inner(i) || !land(i) || objs.has(i) || info.buried[i] || i === info.friendDig) continue;
    const rg = rid[i]; if ((placed % 3 === 0 && rg !== REG.SNOW) || (placed % 3 === 1 && rg !== REG.DESERT) || (placed % 3 === 2 && rg !== REG.VOLCANO)) continue;
    info.buried[i] = loot[placed++];
  }
  // 적용: 안쪽은 바로, 띠는 열릴 때
  info.band = { snow: [], desert: [], volcano: [], sep: [] };
  for (let i = 0; i < N; i++) {
    if (!rid[i]) continue;
    if (rid[i] === 255) { region[i] = REG.FOG; info.band.sep.push([i, under[i] === T.CLIFF ? T.SNOW : under[i]]); continue; }
    region[i] = rid[i];
    if (band[i]) { info.band[keyOf[rid[i]]].push([i, under[i]]); continue; }
    A.tile[i] = under[i];
    const o = objs.get(i); A.obj[i] = o ? OBJ[o].i : 0;
  }
}

// ───────── 던전 만들기 ─────────
export function makeDungeon(id) {
  const D = DUNGEONS[id];
  const w = D.cols * 12 + 1, h = D.rows * 8 + 1;
  const A = new Area(w, h, 'dungeon');
  A.tile.fill(T.DWALL);
  const room = new Int16Array(w * h).fill(-1);
  const out = { id, def: D, area: A, room, rooms: [], foes: [], chests: {}, hidden: {}, plates: {}, braziers: {}, levers: {}, gates: {}, springs: {}, turrets: {}, start: null, boss: null };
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
      else if (ch === 'I') A.tile[i] = T.DICE;
      else if (ch === 'L') A.tile[i] = T.DLAVA;
      else if (ch === 'Q') O('crystal');
      else if (ch === 'R') O('rpost');
      else if (ch === 'U') O('bpost_d');
      else if (ch === 'F') O('iceblock');
      else if (ch === 'J') O('jet');
      else if ('NKDG'.includes(ch)) { O('spring'); out.springs[i] = { N: [0, -1], K: [0, 1], D: [1, 0], G: [-1, 0] }[ch]; }
      else if ('<>VA'.includes(ch)) { O('turret'); out.turrets[i] = { '<': [-1, 0], '>': [1, 0], V: [0, 1], A: [0, -1] }[ch]; }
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
