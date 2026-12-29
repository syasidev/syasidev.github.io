// 케모미미 마을 만들기: 마을 규칙 (짓기·생산·주민·행복·돈·사건·단계). 화면 없이 노드에서도 돌아간다.
// 시간은 '시간(hour)' 단위로 tick 한 번 = 한 시간. 하루 24시간, 계절 7일, 한 해 28일.
import {
  BUILD, BUILD_LIST, RES, RES_ORDER, FOODS, T, TERRAIN, LV_COST, LV_MUL, LV_JOB, MAX_LV, HOUSE_LV, HOUSE_USE,
  FOOD_PER, TRASH_PER, WOOD_WINTER, WORK_RATE, STAGES, STAGE_GIFT, DAY_HOURS, SEASON_DAYS, SEASONS, WEATHER, TAX,
  SCENARIOS, FREE_START, FRIENDS, FRIEND_ORDER, ACHIEVEMENTS, NAME_A, NAME_B
} from './data.js';
import { makeWorld, packT, unpackT } from './world.js';

export const VERSION = 1;
const COVER_KEYS = ['water', 'shop', 'cafe', 'rest', 'market', 'fshop', 'clothes', 'dept', 'post', 'police', 'fire', 'health', 'school', 'land'];
const FUN_IDS = BUILD_LIST.filter((b) => b.fun).map((b) => b.id);

// ───────── 난수 (저장된 상태로 이어짐) ─────────
export function rnd(g) {
  g.rs = (g.rs + 0x6d2b79f5) >>> 0;
  let t = g.rs;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pickR = (g, arr) => arr[Math.floor(rnd(g) * arr.length)];

// ───────── 새 마을 ─────────
// o: { scen: 시나리오 id } 또는 { size, seed }
export function newGame(o = {}) {
  const sc = o.scen ? SCENARIOS.find((s) => s.id === o.scen) : null;
  const size = sc ? sc.size : o.size || 56, seed = sc ? sc.seed : (o.seed == null ? Math.floor(Math.random() * 1e9) : o.seed);
  const gen = sc ? sc.gen : 'free';
  const W = makeWorld(size, seed, gen);
  const g = {
    v: VERSION, scen: sc ? sc.id : null, size, seed, gen, name: o.name || '',
    w: W.w, h: W.h, t: W.t, road: new Uint8Array(W.w * W.h),
    b: [], nid: 1, r: {}, hour: 6, stage: 0, tax: 1, rs: (seed ^ 0x9e3779b9) >>> 0,
    hap: 55, pop: 0, cap: 0, workers: 0, jobs: 0, eff: 1, pw: { make: 0, use: 0, ratio: 1 },
    trash: { make: 0, cap: 0, pile: 0 }, foodOk: 1, variety: 0, cold: false,
    fest: { until: 0, n: 0, last: -999, name: '' }, mods: [], req: [], reqN: 0, friends: { bori: 1 }, ach: {}, ari: 0, ariSeen: 0,
    weather: 'sun', tomorrow: 'sun', day: { tax: 0, shop: 0, tour: 0, up: 0, trade: 0, n: 0 }, last: null,
    stats: { made: {}, tourT: 0, trade: 0, repair: 0, maxPop: 0, fest: 0, blds: 0 },
    won: 0, winterMul: sc && sc.winter ? sc.winter : 1, prankMul: sc && sc.prank ? sc.prank : 1, bridgeMul: sc && sc.bridge ? sc.bridge : 1,
    ev: [], dirty: true, created: Date.now(), at: Date.now(), names: {}
  };
  const st = sc ? sc.start : FREE_START;
  RES_ORDER.forEach((k) => { g.r[k] = 0; });
  g.r.coin = st.coin;
  Object.keys(st).forEach((k) => { if (k !== 'coin') g.r[k] = st[k]; });
  const [hx, hy] = W.hall;
  addB(g, 'hall', hx, hy);
  // 회관 앞 길 몇 칸
  for (let x = hx - 2; x <= hx + 3; x++) setRoad(g, x, hy + 2, 1);
  g.dirty = true;
  rebuild(g);
  return g;
}

// ───────── 저장 ─────────
export function toSave(g) {
  const o = {};
  for (const k in g) {
    if (k === 't') o.t = packT(g.t);
    else if (k === 'road') o.road = packT(g.road);
    else if (k === 'ev' || k === 'occ' || k === 'cov' || k === 'fun' || k === 'funK' || k === 'noise' || k === 'conn' || k === 'dirty' || k === 'byId' || k === 'cust' || k === 'hapParts') continue;
    else o[k] = g[k];
  }
  o.b = g.b.map((b) => { const c = Object.assign({}, b); delete c.st; delete c.e; delete c.nearN; delete c.cust; delete c.on; delete c.hap; delete c.miss; return c; });
  return o;
}
export function fromSave(o) {
  const g = Object.assign({}, o);
  g.t = unpackT(o.t); g.road = unpackT(o.road);
  g.ev = []; g.dirty = true;
  g.b = o.b.map((b) => Object.assign({}, b));
  RES_ORDER.forEach((k) => { if (g.r[k] == null) g.r[k] = 0; });
  g.names = g.names || {};
  rebuild(g);
  return g;
}

// ───────── 시간 ─────────
export const dayOf = (g) => Math.floor(g.hour / DAY_HOURS) + 1;
export const hourOf = (g) => g.hour % DAY_HOURS;
export function seasonOf(g) {
  // 눈꽃 고원은 겨울이 두 배 (봄·여름·가을·겨울·겨울)
  const d = Math.floor(g.hour / DAY_HOURS);
  if (g.winterMul > 1) { const k = Math.floor(d / SEASON_DAYS) % 5; return Math.min(3, k); }
  return Math.floor(d / SEASON_DAYS) % 4;
}
export const seasonDay = (g) => Math.floor(g.hour / DAY_HOURS) % SEASON_DAYS + 1;
export const yearOf = (g) => Math.floor(Math.floor(g.hour / DAY_HOURS) / (SEASON_DAYS * (g.winterMul > 1 ? 5 : 4))) + 1;
export const isNight = (g) => { const h = hourOf(g); return h >= 20 || h < 6; };

// ───────── 칸 ─────────
export const inB = (g, x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h;
export const idx = (g, x, y) => y * g.w + x;
function setRoad(g, x, y, v) { if (inB(g, x, y)) { g.road[idx(g, x, y)] = v; g.dirty = true; } }
export function bAt(g, x, y) { if (!inB(g, x, y)) return null; const k = g.occ[idx(g, x, y)]; return k ? g.byId[k] : null; }

function addB(g, id, x, y) {
  const d = BUILD[id];
  const b = { k: g.nid++, id, x, y, lv: 1 };
  if (d.home) { b.occ = 0; b.hl = 1; b.bad = 0; }
  g.b.push(b);
  g.dirty = true;
  return b;
}

// ───────── 다시 계산 (짓거나 부수면) ─────────
export function rebuild(g) {
  const n = g.w * g.h;
  g.occ = new Int32Array(n);
  g.byId = {};
  for (const b of g.b) {
    g.byId[b.k] = b;
    const s = BUILD[b.id].sz;
    for (let y = b.y; y < b.y + s; y++) for (let x = b.x; x < b.x + s; x++) g.occ[idx(g, x, y)] = b.k;
  }
  // 길 잇기: 마을회관 둘레의 길에서 시작
  g.conn = new Uint8Array(n);
  const hall = g.b.find((b) => b.id === 'hall');
  const q = [];
  if (hall) perim(g, hall).forEach(([x, y]) => { const i = idx(g, x, y); if (g.road[i] && !g.conn[i]) { g.conn[i] = 1; q.push(i); } });
  while (q.length) {
    const i = q.pop(), x = i % g.w, y = (i / g.w) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!inB(g, nx, ny)) continue;
      const j = idx(g, nx, ny);
      if (g.road[j] && !g.conn[j]) { g.conn[j] = 1; q.push(j); }
    }
  }
  for (const b of g.b) {
    b.on = b.id === 'hall' || perim(g, b).some(([x, y]) => g.conn[idx(g, x, y)]);
    const d = BUILD[b.id];
    if (d.near) b.nearN = countNear(g, b.x, b.y, d.sz, d.near);
  }
  coverage(g);
  g.dirty = false;
}
export function perim(g, b) {
  const s = BUILD[b.id].sz, out = [];
  for (let i = 0; i < s; i++) { out.push([b.x + i, b.y - 1], [b.x + i, b.y + s], [b.x - 1, b.y + i], [b.x + s, b.y + i]); }
  return out.filter(([x, y]) => inB(g, x, y));
}
export function countNear(g, x0, y0, sz, near) {
  let c = 0;
  for (let y = y0 - near.r; y < y0 + sz + near.r; y++) for (let x = x0 - near.r; x < x0 + sz + near.r; x++) {
    if (!inB(g, x, y)) continue;
    if (x >= x0 && x < x0 + sz && y >= y0 && y < y0 + sz) continue;
    if (near.t.includes(g.t[idx(g, x, y)]) && !(g.occ && g.occ[idx(g, x, y)] && g.t[idx(g, x, y)] !== T.WATER)) c++;
  }
  return c;
}
export function nearEff(d, n) {
  if (!d.near) return 1;
  if (d.near.bonus) return 1 + Math.min(1, n / 8) * 0.6;
  return Math.max(0.35, Math.min(1, n / (d.near.n * 2.5)));
}

// 일꾼 차례: 0 음식 사슬, 1 공공·가게·전기·쓰레기, 2 나머지
const FOOD_CHAIN = { fishing: 1, orchard: 1, wheat: 1, mill: 1, bakery: 1, bee: 1, dairy: 1, cheese: 1, jam: 1 };
export const priOf = (d) => (FOOD_CHAIN[d.id] || d.pw > 0 || (d.cover && d.cover.k === 'water') ? 0 : d.cat === 'pub' || d.cat === 'shop' || d.cat === 'fun' ? 1 : 2);
export const effOf = (g, d) => (d.jobs ? (g.effT ? g.effT[priOf(d)] : g.eff) : 1);
// 건물이 일하는 상태인지 (길·고장·꺼짐)
export const active = (g, b) => b.on && !b.dmg && !b.off;

// 범위 계산
function coverage(g) {
  const n = g.w * g.h;
  g.cov = {};
  COVER_KEYS.forEach((k) => { g.cov[k] = new Uint8Array(n); });
  g.fun = new Float32Array(n); g.funK = new Uint32Array(n); g.noise = new Float32Array(n);
  for (const b of g.b) {
    const d = BUILD[b.id];
    const act = active(g, b) && (b.e == null || b.e > 0.05 || !d.jobs);
    const cx = b.x + d.sz / 2, cy = b.y + d.sz / 2;
    if (d.noise && act) stamp(g, cx, cy, d.noise + 0.5, (i) => { g.noise[i] += 1; });
    if (!act) continue;
    if (d.cover) { const r = d.cover.r + (b.lv - 1); const a = g.cov[d.cover.k]; stamp(g, cx, cy, r, (i) => { a[i] = 1; }); }
    if (d.land) stamp(g, cx, cy, (d.funR || 8) + (b.lv - 1), (i) => { g.cov.land[i] = 1; });
    if (d.fun) {
      const r = (d.funR || (d.cover ? d.cover.r : 3)) + (b.lv - 1), v = d.fun + (b.lv - 1) * Math.ceil(d.fun / 3);
      const bit = d.cat === 'fun' || d.cat === 'land' ? 1 << (FUN_IDS.indexOf(b.id) % 31) : 0;
      stamp(g, cx, cy, r, (i) => { g.fun[i] += v; if (bit) g.funK[i] |= bit; });
    }
  }
  // 가게 손님 = 범위 안 주민 (같은 가게 여러 곳이 겹치면 나눠 가짐)
  const shops = g.b.filter((b) => BUILD[b.id].income && active(g, b));
  const share = {};
  for (const b of shops) {
    const d = BUILD[b.id], r = (d.cover ? d.cover.r : 5) + (b.lv - 1), cx = b.x + d.sz / 2, cy = b.y + d.sz / 2;
    b.inR = [];
    for (const h of g.b) if (h.occ) { const hd = BUILD[h.id]; if (Math.hypot(h.x + hd.sz / 2 - cx, h.y + hd.sz / 2 - cy) <= r) { b.inR.push(h); const key = b.id + ':' + h.k; share[key] = (share[key] || 0) + 1; } }
  }
  for (const b of g.b) b.cust = 0;
  for (const b of shops) { let c = 0; for (const h of b.inR) c += h.occ / share[b.id + ':' + h.k]; b.cust = c; delete b.inR; }
}
function stamp(g, cx, cy, r, f) {
  const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(g.w - 1, Math.ceil(cx + r)), y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(g.h - 1, Math.ceil(cy + r));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r) f(y * g.w + x);
}
function bitCount(v) { let c = 0; while (v) { c += v & 1; v >>>= 1; } return c; }

// ───────── 짓기 ─────────
export function unlocked(g, id) {
  const d = BUILD[id];
  if (d.st > g.stage) return false;
  if (d.need === 'ari' && !g.ari) return false;
  return true;
}
export function countB(g, id) { let c = 0; for (const b of g.b) if (b.id === id) c++; return c; }
export function storeCap(g) {
  let c = 0;
  for (const b of g.b) { const d = BUILD[b.id]; if (d.store && !b.dmg) c += d.store * (b.lv === 1 ? 1 : b.lv === 2 ? 1.6 : 2.4); }
  return Math.round(c);
}
export function costOf(g, id, lv = 1) {
  const d = BUILD[id], m = LV_COST[lv] || 1, out = {};
  for (const k in d.cost) out[k] = Math.round(d.cost[k] * m);
  return out;
}
export function canPay(g, cost) { for (const k in cost) if ((g.r[k] || 0) < cost[k] - 1e-6) return false; return true; }
export function pay(g, cost) { for (const k in cost) g.r[k] -= cost[k]; }
function addCost(a, b) { const o = Object.assign({}, a); for (const k in b) o[k] = (o[k] || 0) + b[k]; return o; }

// 놓을 수 있는지. 결과 { ok, why, cost, gain }
export function canPlace(g, id, x, y) {
  const d = BUILD[id];
  if (!unlocked(g, id)) return { ok: false, why: '아직 열리지 않았어요' };
  if (d.one && countB(g, id) > 0) return { ok: false, why: '하나만 지을 수 있어요' };
  let cost = costOf(g, id), gain = {};
  for (let yy = y; yy < y + d.sz; yy++) for (let xx = x; xx < x + d.sz; xx++) {
    if (!inB(g, xx, yy)) return { ok: false, why: '땅 밖이에요' };
    const i = idx(g, xx, yy), t = g.t[i];
    if (g.occ[i]) return { ok: false, why: '이미 건물이 있어요' };
    if (g.road[i]) return { ok: false, why: '길 위에는 지을 수 없어요' };
    if (t === T.WATER) return { ok: false, why: '물 위에는 지을 수 없어요' };
    if (t === T.MOUNT) return { ok: false, why: '산에는 지을 수 없어요' };
    const cl = TERRAIN[t].clear;
    if (cl) { cost = addCost(cost, { coin: cl.coin }); gain = addCost(gain, cl.give); }
  }
  if (d.near && d.near.n > 0) {
    const n = countNear(g, x, y, d.sz, d.near);
    if (n < d.near.n) return { ok: false, why: nearWhy(d), cost };
  }
  if (!canPay(g, cost)) return { ok: false, why: '재료가 모자라요', cost, gain };
  return { ok: true, cost, gain };
}
export function nearWhy(d) {
  const t = d.near.t.map((k) => TERRAIN[k].n).join('·');
  return `${t}이 가까이(${d.near.r}칸 안) ${d.near.n}칸 넘게 있어야 해요`;
}
export function place(g, id, x, y) {
  const c = canPlace(g, id, x, y);
  if (!c.ok) return c;
  pay(g, c.cost);
  const d = BUILD[id];
  for (let yy = y; yy < y + d.sz; yy++) for (let xx = x; xx < x + d.sz; xx++) {
    const i = idx(g, xx, yy);
    if (TERRAIN[g.t[i]].clear) g.t[i] = T.GRASS;
  }
  for (const k in c.gain) g.r[k] = (g.r[k] || 0) + c.gain[k];
  const b = addB(g, id, x, y);
  g.stats.blds++;
  rebuild(g);
  if (d.friend && FRIENDS[d.friend] && g.friends[d.friend]) g.ev.push({ k: 'friendHome', who: d.friend, b: b.k });
  return { ok: true, b };
}
// 길 한 칸 값 (물 위면 다리)
export function roadCost(g, x, y, kind = 1) {
  const i = idx(g, x, y), t = g.t[i];
  const base = kind === 2 ? { coin: 8, stone: 1 } : { coin: 4 };
  if (t === T.WATER) return addCost(base, { coin: Math.round(22 * g.bridgeMul), wood: 2 });
  const cl = TERRAIN[t].clear;
  return cl ? addCost(base, { coin: cl.coin }) : base;
}
export function canRoad(g, x, y, kind = 1) {
  if (!inB(g, x, y)) return { ok: false };
  const i = idx(g, x, y);
  if (g.occ[i]) return { ok: false, why: '건물이 있어요' };
  if (g.t[i] === T.MOUNT) return { ok: false, why: '산에는 길을 낼 수 없어요' };
  if (kind === 2 && !unlocked(g, 'road2')) return { ok: false, why: '아직 열리지 않았어요' };
  if (g.road[i] >= kind) return { ok: false, why: '이미 길이 있어요', same: true };
  return { ok: true, cost: roadCost(g, x, y, kind) };
}
// 길 여러 칸 (모자라면 되는 데까지)
export function placeRoads(g, cells, kind = 1) {
  let n = 0;
  for (const [x, y] of cells) {
    const c = canRoad(g, x, y, kind);
    if (!c.ok || !canPay(g, c.cost)) continue;
    pay(g, c.cost);
    const i = idx(g, x, y), cl = TERRAIN[g.t[i]].clear;
    if (cl) { for (const k in cl.give) g.r[k] += cl.give[k]; g.t[i] = T.GRASS; }
    g.road[i] = kind; n++;
  }
  if (n) rebuild(g);
  return n;
}
// 부수기: 건물이면 값의 30% 돌려받음. 길·숲·바위도 치움
export function bulldoze(g, x, y) {
  if (!inB(g, x, y)) return null;
  const i = idx(g, x, y), b = bAt(g, x, y);
  if (b) {
    if (b.id === 'hall') return { ok: false, why: '마을회관은 부술 수 없어요' };
    const c = costOf(g, b.id);
    g.r.coin += Math.floor((c.coin || 0) * 0.3);
    g.b = g.b.filter((o) => o !== b);
    rebuild(g);
    return { ok: true, what: 'b', id: b.id };
  }
  if (g.road[i]) { g.road[i] = 0; rebuild(g); return { ok: true, what: 'road' }; }
  const cl = TERRAIN[g.t[i]].clear;
  if (cl) {
    if (g.r.coin < cl.coin) return { ok: false, why: '돈이 모자라요' };
    g.r.coin -= cl.coin;
    for (const k in cl.give) g.r[k] += cl.give[k];
    g.t[i] = T.GRASS; g.dirty = true; rebuild(g);
    return { ok: true, what: 'clear', give: cl.give };
  }
  return null;
}
export function canUpgrade(g, b) {
  const d = BUILD[b.id];
  if (d.home || d.cat === 'road' || d.cat === 'land' || d.id === 'flowerbed') return { ok: false, why: '강화할 수 없어요' };
  if (b.lv >= MAX_LV) return { ok: false, why: '가장 높은 단계예요' };
  const need = b.lv + 1 <= 2 ? Math.max(1, d.st) : Math.max(2, d.st + 1);
  if (g.stage < need && d.id !== 'hall') return { ok: false, why: `마을 단계 ${need + 1}부터 강화할 수 있어요`, cost: costOf(g, b.id, b.lv + 1) };
  if (d.id === 'hall' && g.stage < b.lv * 3) return { ok: false, why: `마을 단계 ${b.lv * 3 + 1}부터 강화할 수 있어요`, cost: hallCost(b.lv + 1) };
  const cost = d.id === 'hall' ? hallCost(b.lv + 1) : costOf(g, b.id, b.lv + 1);
  if (!canPay(g, cost)) return { ok: false, why: '재료가 모자라요', cost };
  return { ok: true, cost };
}
const hallCost = (lv) => (lv === 2 ? { coin: 800, plank: 30, brick: 20 } : { coin: 2500, brick: 50, glass: 30, tools: 20 });
export function upgrade(g, b) {
  const c = canUpgrade(g, b);
  if (!c.ok) return c;
  pay(g, c.cost);
  b.lv++;
  if (b.lv >= 3) g.stats.lv3 = 1;
  rebuild(g);
  return { ok: true };
}
export function repairCost(g, b) {
  const c = costOf(g, b.id), o = {};
  for (const k in c) o[k] = Math.ceil(c[k] * 0.25);
  return o;
}
export function repair(g, b) {
  if (!b.dmg) return { ok: false };
  const c = repairCost(g, b);
  if (!canPay(g, c)) return { ok: false, why: '재료가 모자라요', cost: c };
  pay(g, c); b.dmg = null; g.stats.repair++;
  rebuild(g);
  return { ok: true };
}

// ───────── 한 시간 ─────────
export function tick(g, quiet = false) {
  if (g.dirty) rebuild(g);
  const sea = SEASONS[seasonOf(g)], wea = WEATHER[g.weather] || WEATHER.sun;
  const cap = storeCap(g);
  g.storeCap = cap;
  // 주민·일자리
  let pop = 0, hcap = 0;
  for (const b of g.b) if (b.occ != null) { pop += b.occ; hcap += BUILD[b.id].home[b.hl - 1]; }
  g.pop = pop; g.cap = hcap;
  // 일꾼은 음식·전기·물 일터부터 일하러 감
  const tj = [0, 0, 0];
  for (const b of g.b) { const d = BUILD[b.id]; if (d.jobs && active(g, b)) tj[priOf(d)] += d.jobs * LV_JOB[b.lv]; }
  const jobs = tj[0] + tj[1] + tj[2];
  const sick = modVal(g, 'sick');
  const workers = Math.floor(pop * WORK_RATE * (1 - sick));
  g.jobs = Math.round(jobs); g.workers = workers;
  let left = workers;
  // 음식이 먼저, 남은 일꾼은 나머지 일터에 고르게
  const e0 = tj[0] > 0 ? Math.min(1, left / tj[0]) : 1; left = Math.max(0, left - tj[0]);
  const er = tj[1] + tj[2] > 0 ? Math.min(1, left / (tj[1] + tj[2])) : 1;
  g.effT = [e0, er, er];
  g.eff = jobs > 0 ? Math.min(1, workers / jobs) : 1;
  // 전기
  let pmake = 0, puse = 0;
  for (const b of g.b) {
    const d = BUILD[b.id];
    if (d.home) { if (b.hl >= 3 && b.occ > 0) puse += (b.hl - 2) * 0.5 * (d.sz === 2 ? 3 : 1) + (d.pw ? -d.pw : 0); continue; }
    if (!d.pw || !active(g, b)) continue;
    if (d.pw > 0) pmake += d.pw * LV_MUL[b.lv] * (d.jobs ? g.effT[priOf(d)] : 1);
    else puse += -d.pw;
  }
  g.pw = { make: pmake, use: puse, ratio: puse > 0 ? Math.min(1, pmake / puse) : 1 };
  // 생산
  const mulEv = modVal(g, 'prod');
  const made = g.stats.made;
  if (!g.pd) { g.pd = {}; g.py = {}; }
  const pd = g.pd;
  for (const b of g.b) {
    const d = BUILD[b.id];
    if (!d.make && !d.use && !d.income && !d.trash) { b.e = active(g, b) ? 1 : 0; continue; }
    if (!active(g, b)) { b.e = 0; continue; }
    let e = d.jobs ? g.effT[priOf(d)] : 1;
    if (d.pw < 0) e *= g.pw.ratio;
    if (d.near) e *= nearEff(d, b.nearN || 0);
    if (d.season) e *= sea[d.season] * (d.season === 'crop' || d.season === 'fruit' || d.season === 'flower' ? wea.crop : 1);
    e *= 1 + mulEv;
    const lm = LV_MUL[b.lv] / DAY_HOURS;
    // 재료
    let ratio = 1;
    if (d.use) for (const k in d.use) { const need = d.use[k] * lm * e; if (need > 0) ratio = Math.min(ratio, g.r[k] / need); }
    // 창고가 가득 차면 쉼
    if (d.make) for (const k in d.make) { const room = cap - g.r[k]; const out = d.make[k] * lm * e; if (out > 0) ratio = Math.min(ratio, Math.max(0, room) / out); }
    ratio = Math.max(0, Math.min(1, ratio));
    const re = e * ratio;
    if (d.use) for (const k in d.use) g.r[k] = Math.max(0, g.r[k] - d.use[k] * lm * re);
    if (d.make) for (const k in d.make) { const v = d.make[k] * lm * re; g.r[k] += v; made[k] = (made[k] || 0) + v; pd[k] = (pd[k] || 0) + v; }
    b.e = re;
    b.noIn = d.use && ratio < 0.5 && !(d.make && Object.keys(d.make).some((k) => g.r[k] >= cap - 1));
    b.full = d.make && Object.keys(d.make).some((k) => g.r[k] >= cap - 1);
    // 가게 매출
    if (d.income) {
      const cust = Math.min(b.cust || 0, 70 * LV_MUL[b.lv]);
      const v = d.income * cust * (d.use ? re : (d.jobs ? g.effT[priOf(d)] : 1)) * 0.32 * (0.7 + g.hap / 160) / DAY_HOURS;
      g.r.coin += v; g.day.shop += v;
    }
  }
  // 먹기
  const foodNeed = pop * FOOD_PER / DAY_HOURS;
  const kinds = FOODS.filter((k) => g.r[k] >= 0.5);
  // 다양함: 창고에 있거나 어제 만든 음식 종류
  const vkinds = FOODS.filter((k) => g.r[k] >= 0.5 || (g.py[k] || 0) >= 1);
  let ate = 0;
  if (foodNeed > 0 && kinds.length) {
    let left = foodNeed, ks = kinds.slice();
    for (let pass = 0; pass < 3 && left > 1e-6 && ks.length; pass++) {
      const each = left / ks.length, next = [];
      for (const k of ks) { const take = Math.min(each, g.r[k]); g.r[k] -= take; left -= take; ate += take; if (g.r[k] > 1e-6) next.push(k); }
      ks = next;
    }
  }
  const fed = foodNeed > 0 ? ate / foodNeed : 1;
  g.foodOk = g.foodOk * 0.93 + fed * 0.07;
  g.variety = vkinds.length;
  // 물건 쓰기
  for (const b of g.b) {
    if (!b.occ) continue;
    const use = HOUSE_USE[b.hl];
    for (const k in use) g.r[k] = Math.max(0, g.r[k] - use[k] * b.occ / DAY_HOURS);
  }
  // 겨울 난방
  if (seasonOf(g) === 3 && pop > 0) {
    const need = pop * WOOD_WINTER / DAY_HOURS;
    g.cold = g.r.wood < need;
    g.r.wood = Math.max(0, g.r.wood - need);
  } else g.cold = false;
  // 쓰레기
  let tcap = 0;
  for (const b of g.b) { const d = BUILD[b.id]; if (d.trash && active(g, b)) tcap += d.trash * LV_MUL[b.lv] * (d.jobs ? g.effT[priOf(d)] : 1) * (d.pw < 0 ? g.pw.ratio : 1); }
  const tmake = Math.max(0, pop - 40) * TRASH_PER;
  g.trash.make = tmake; g.trash.cap = tcap;
  g.trash.pile = Math.max(0, g.trash.pile + (tmake - tcap) / DAY_HOURS);
  // 재활용 매출
  for (const b of g.b) if (BUILD[b.id].recycle && active(g, b)) { const v = Math.min(tmake + g.trash.pile, BUILD[b.id].trash * LV_MUL[b.lv]) * 0.9 / DAY_HOURS * g.effT[1]; g.r.coin += v; g.day.shop += v; }
  // 세금
  const tm = TAX[g.tax].m;
  let tax = 0; const bigK = 1 / (1 + g.pop / 3000); // 큰 마을일수록 한 사람 세금이 줄어듦
  for (const b of g.b) if (b.occ) tax += b.occ * HOUSE_LV[b.hl].tax * tm * (0.75 + (b.hap == null ? g.hap : b.hap) / 200) * bigK / DAY_HOURS;
  g.r.coin += tax; g.day.tax += tax;
  // 유지비
  let up = 0;
  for (const b of g.b) { const d = BUILD[b.id]; if (d.up && !b.off) up += d.up * (1 + 0.6 * (b.lv - 1)); }
  up = up * (1.4 + g.stage * 0.25) / DAY_HOURS;
  g.r.coin -= up; g.day.up += up;
  // 손님 (낮에만)
  const h = hourOf(g);
  if (h >= 8 && h < 20) {
    let tour = 0;
    for (const b of g.b) { const d = BUILD[b.id]; if (d.tour && active(g, b)) tour += d.tour * LV_MUL[b.lv]; }
    if (countB(g, 'post')) tour *= 1.15;
    tour *= (g.hap / 60) * (1 + modVal(g, 'tour')) * (g.fest.until > g.hour ? 2 : 1) * (g.weather === 'rain' || g.weather === 'storm' ? 0.5 : 1);
    const per = tour / 18;
    g.tourAcc = (g.tourAcc || 0) + per;
    const nT = Math.floor(g.tourAcc);
    if (nT > 0) { g.tourAcc -= nT; g.stats.tourT += nT; g.day.tour += nT; const v = nT * 3; g.r.coin += v; g.day.shop += v; }
  }
  // 주민 이사
  moveInOut(g);
  // 창고 넘치면 버림
  for (const k of RES_ORDER) if (g.r[k] > cap) g.r[k] = cap;
  g.hour++;
  if (g.hour % DAY_HOURS === 0) daily(g, quiet);
  if (pop > g.stats.maxPop) g.stats.maxPop = pop;
}

function moveInOut(g) {
  const unemp = g.workers > g.jobs + 4 ? (g.workers - g.jobs) / Math.max(1, g.workers) : 0;
  // 먹을 것이 모자라거나 일자리가 없으면 이사 오지 않음
  // 어제 만든 음식이 먹는 양보다 적고 창고도 비어 가면 배고픈 것으로 봄
  let fy = 0, fs = 0; for (const k of FOODS) { fy += g.py ? g.py[k] || 0 : 0; fs += g.r[k]; }
  const needD = g.pop * FOOD_PER;
  g.foodDay = fy;
  const hungry = g.pop > 0 && (g.foodOk < 0.85 || g.variety === 0 || (g.pop > 30 && fy < needD * 1.02 && fs < needD * 1.5));
  g.block = hungry ? 'food' : unemp > 0.2 && g.pop > 20 ? 'jobs' : null;
  const pull = g.block ? 0 : unemp > 0.1 ? 0.5 : 1;
  for (const b of g.b) {
    if (b.occ == null) continue;
    const d = BUILD[b.id], capH = d.home[b.hl - 1];
    const ok = b.on && g.cov.water[idx(g, b.x, b.y)] && !b.dmg;
    const hp = b.hap == null ? g.hap : b.hap;
    if (!ok) { if (b.occ > 0 && rnd(g) < 0.2) b.occ--; continue; }
    if (b.occ > capH) { b.occ = capH; continue; }
    if (hp >= 26 && b.occ < capH) {
      const p = (0.1 + (hp - 26) / 120) * pull * (d.sz === 2 ? 2.2 : 1);
      if (rnd(g) < p) {
        b.occ++;
        if (g.pop === 0 && !g.ach.first_house) g.ev.push({ k: 'firstMove' });
      }
    } else if (hp < 22 && b.occ > 0 && rnd(g) < 0.12) b.occ--;
    if (g.foodOk < 0.5 && b.occ > 0 && rnd(g) < 0.06) b.occ--;
  }
}

// ───────── 하루 ─────────
function daily(g, quiet) {
  const day = dayOf(g);
  // 행복 다시 계산
  happiness(g);
  houseLevels(g);
  // 날씨
  g.weather = g.tomorrow;
  g.tomorrow = rollWeather(g);
  if (g.weather === 'storm' && !quiet) storm(g);
  // 지난 수정자 지우기
  g.mods = g.mods.filter((m) => m.until > g.hour);
  // 아리의 장난 고장은 하루 뒤 저절로 풀림
  for (const b of g.b) if (b.dmg === 'ari' && (b.dmgH || 0) + DAY_HOURS <= g.hour) b.dmg = null;
  // 하루 보고
  g.last = Object.assign({}, g.day, { day: day - 1, pop: g.pop, hap: Math.round(g.hap) });
  g.day = { tax: 0, shop: 0, tour: 0, up: 0, trade: 0, n: 0 };
  if (g.sold) for (const k in g.sold) { g.sold[k] *= 0.8; if (g.sold[k] < 1) delete g.sold[k]; }
  g.py = g.pd || {}; g.pd = {};
  if (!quiet) events(g);
  requests(g, quiet);
  // 계절 축제
  if (seasonDay(g) === 4 && countB(g, 'square') && !quiet) {
    const sq = g.b.find((b) => b.id === 'square');
    if (sq && active(g, sq) && g.hour - g.fest.last > DAY_HOURS * 3) startFest(g, ['꽃 축제', '불꽃 축제', '수확 축제', '별빛 축제'][seasonOf(g)], true);
  }
  // 아리 이야기
  if (!g.ari && g.stage >= 7 && g.ariSeen < 2) { g.ariSeen = 2; g.ari = 1; g.friends.ari = 1; g.ev.push({ k: 'story', id: 'ariFriend' }); }
  achCheck(g);
  scenCheck(g);
  rebuild(g);
}
function rollWeather(g) {
  const s = seasonOf(g), r = rnd(g);
  if (s === 3) return r < 0.35 ? 'snow' : r < 0.6 ? 'cloud' : 'sun';
  if ((s === 1 || s === 2) && r < 0.05 && dayOf(g) > 10) return 'storm';
  return r < 0.2 ? 'rain' : r < 0.42 ? 'cloud' : 'sun';
}
export function modVal(g, k) { let v = 0; for (const m of g.mods) if (m.k === k && m.until > g.hour) v += m.v; return v; }
function addMod(g, k, v, hours, name) { g.mods.push({ k, v, until: g.hour + hours, n: name }); }

// 행복도: 집마다
export function happiness(g) {
  if (g.dirty) rebuild(g);
  const unemp = g.workers > g.jobs + 4 ? (g.workers - g.jobs) / Math.max(1, g.workers) : 0;
  const trashP = Math.min(16, g.trash.pile / (15 + g.pop * 0.08));
  const tax = TAX[g.tax].hap;
  const fest = g.fest.until > g.hour ? 12 : 0;
  const wea = (WEATHER[g.weather] || WEATHER.sun).fun || 0;
  const ev = modVal(g, 'hap');
  const debt = g.r.coin < 0 ? -6 : 0;
  let sum = 0, n = 0;
  const parts = { base: 40, fun: 0, svc: 0, food: 0, noise: 0, trash: -trashP, tax, fest, weather: wea + ev, jobs: -unemp * 28, water: 0, cold: 0, debt, power: 0 };
  let wsum = 0;
  for (const b of g.b) {
    if (b.occ == null) continue;
    const d = BUILD[b.id], i = idx(g, b.x, b.y), cv = g.cov;
    let h = 40;
    const miss = [];
    h += Math.min(22, g.fun[i] * 0.8);
    if (cv.shop[i]) h += 4;
    if (cv.market[i]) h += 3;
    if (cv.health[i]) h += 4;
    if (cv.school[i]) h += 3;
    if (cv.police[i]) h += 2;
    if (cv.fire[i]) h += 2;
    if (cv.post[i]) h += 2;
    if (cv.dept[i]) h += 3;
    h += Math.min(10, Math.max(0, g.variety - 1) * 2.5);
    if (g.foodOk < 0.92) { h -= (1 - g.foodOk) * 45; miss.push('food'); }
    h -= Math.min(18, g.noise[i] * 4);
    h -= trashP;
    h += tax + fest + wea + ev + debt;
    h -= unemp * 28;
    if (!cv.water[i]) { h -= 25; miss.push('water'); }
    if (g.cold) { h -= 12; miss.push('cold'); }
    if (b.hl >= 3 && g.pw.ratio < 0.95) h -= 6;
    b.hap = Math.max(0, Math.min(100, h));
    b.miss = miss;
    const w = Math.max(1, b.occ);
    sum += b.hap * w; n += w;
    // 행복도 내역 (화면용, 주민 수로 평균)
    const svc = (cv.shop[i] ? 4 : 0) + (cv.market[i] ? 3 : 0) + (cv.health[i] ? 4 : 0) + (cv.school[i] ? 3 : 0) + (cv.police[i] ? 2 : 0) + (cv.fire[i] ? 2 : 0) + (cv.post[i] ? 2 : 0) + (cv.dept[i] ? 3 : 0);
    parts.fun += Math.min(22, g.fun[i] * 0.8) * w; parts.svc += svc * w;
    parts.food += (Math.min(10, Math.max(0, g.variety - 1) * 2.5) - (g.foodOk < 0.92 ? (1 - g.foodOk) * 45 : 0)) * w;
    parts.noise -= Math.min(18, g.noise[i] * 4) * w;
    if (!cv.water[i]) parts.water -= 25 * w;
    if (g.cold) parts.cold -= 12 * w;
    if (b.hl >= 3 && g.pw.ratio < 0.95) parts.power -= 6 * w;
    wsum += w;
  }
  if (wsum) for (const k of ['fun', 'svc', 'food', 'noise', 'water', 'cold', 'power']) parts[k] /= wsum;
  g.hapParts = parts;
  g.hap = n ? sum / n : 55;
  return g.hap;
}

// 집 단계: 필요한 것 확인
export function houseNeed(g, b, lv, keep) {
  const need = HOUSE_LV[lv].need, i = idx(g, b.x, b.y), cv = g.cov, out = [];
  const has = (k) => g.r[k] >= 0.5;
  if (!b.on) out.push(['road', false]);
  out.push(['water', !!cv.water[i]]);
  if (need.food) out.push(['food', g.variety >= need.food && g.foodOk > (keep ? 0.6 : 0.85), need.food]);
  if (need.shop) out.push(['shop', !!cv.shop[i]]);
  if (need.cloth) out.push(['cloth', has('cloth')]);
  if (need.school) out.push(['school', !!cv.school[i]]);
  if (need.health) out.push(['health', !!cv.health[i]]);
  if (need.power) out.push(['power', g.pw.ratio >= 0.95]);
  if (need.toy) out.push(['toy', has('toy')]);
  if (need.market) out.push(['market', !!cv.market[i]]);
  if (need.fun) out.push(['fun', bitCount(g.funK[i]) >= need.fun, need.fun]);
  if (need.cake) out.push(['cake', has('cake')]);
  if (need.perfume) out.push(['perfume', has('perfume')]);
  if (need.land) out.push(['land', !!cv.land[i]]);
  if (need.hap) out.push(['hap', (b.hap == null ? g.hap : b.hap) >= need.hap, need.hap]);
  return out;
}
function houseLevels(g) {
  for (const b of g.b) {
    if (b.occ == null) continue;
    const d = BUILD[b.id];
    // 지금 단계 유지 확인
    if (b.hl > 1) {
      const keep = houseNeed(g, b, b.hl, true).filter(([k]) => k !== 'hap');
      const hapOk = (b.hap || 0) >= HOUSE_LV[b.hl].need.hap - 8;
      if (keep.every((x) => x[1]) && hapOk) b.bad = 0;
      else if (++b.bad >= 3) { b.hl--; b.bad = 0; if (b.occ > d.home[b.hl - 1]) b.occ = d.home[b.hl - 1]; continue; }
    }
    if (b.hl < 5 && b.occ >= d.home[b.hl - 1] * 0.7) {
      const nx = houseNeed(g, b, b.hl + 1);
      if (nx.every((x) => x[1])) { b.hl++; b.bad = 0; }
    }
  }
}

// ───────── 사건 ─────────
function events(g) {
  const day = dayOf(g);
  // 불
  if (g.stage >= 2 && rnd(g) < 0.18) {
    const cand = g.b.filter((b) => !b.dmg && BUILD[b.id].cat !== 'road' && b.id !== 'hall' && !g.cov.fire[idx(g, b.x, b.y)]);
    if (cand.length && rnd(g) < Math.min(0.6, cand.length / 60)) { const b = pickR(g, cand); b.dmg = 'fire'; b.dmgH = g.hour; g.ev.push({ k: 'fire', b: b.k }); }
  }
  // 아리의 장난
  if (!g.ari && g.stage >= 2 && rnd(g) < 0.09 * g.prankMul) prank(g);
  else if (g.ari && rnd(g) < 0.08) { const gift = Math.round(80 + g.pop * 1.2); g.r.coin += gift; g.ev.push({ k: 'ariGift', v: gift }); }
  if (g.stage >= 2 && !g.ariSeen) { g.ariSeen = 1; g.ev.push({ k: 'story', id: 'ariFirst' }); }
  // 손님 행렬
  if (g.stage >= 3 && rnd(g) < 0.05) { addMod(g, 'tour', 2, DAY_HOURS * 2, 'parade'); g.ev.push({ k: 'parade' }); }
  // 감기
  if (g.pop > 60 && rnd(g) < 0.05) {
    const cov = g.b.filter((b) => b.occ > 0 && g.cov.health[idx(g, b.x, b.y)]).reduce((s, b) => s + b.occ, 0) / Math.max(1, g.pop);
    if (cov < 0.7) { addMod(g, 'sick', 0.15 * (1 - cov), DAY_HOURS * 2, 'sick'); g.ev.push({ k: 'sick' }); }
  }
  // 풍년
  if (rnd(g) < 0.04 && seasonOf(g) === 2) { addMod(g, 'prod', 0.3, DAY_HOURS * 2, 'harvest'); g.ev.push({ k: 'harvest' }); }
  // 친구의 선물
  const fr = FRIEND_ORDER.filter((f) => g.friends[f] && f !== 'ari');
  if (fr.length > 1 && rnd(g) < 0.06) {
    const who = pickR(g, fr), k = pickR(g, ['wood', 'stone', 'fish', 'fruit', 'plank', 'bread'].filter((x) => g.stage >= 1 || x !== 'bread'));
    const v = 10 + g.stage * 6;
    g.r[k] = Math.min(g.storeCap || 999, g.r[k] + v);
    g.ev.push({ k: 'gift', who, res: k, v });
  }
}
function storm(g) {
  const cand = g.b.filter((b) => !b.dmg && b.id !== 'hall' && BUILD[b.id].cat !== 'road');
  const n = 1 + Math.floor(rnd(g) * 3);
  const hit = [];
  for (let i = 0; i < n && cand.length; i++) {
    const b = cand.splice(Math.floor(rnd(g) * cand.length), 1)[0];
    if (g.cov.fire[idx(g, b.x, b.y)] && rnd(g) < 0.6) continue;
    b.dmg = 'storm'; b.dmgH = g.hour; hit.push(b.k);
  }
  g.ev.push({ k: 'storm', n: hit.length });
}
function prank(g) {
  const kinds = ['coin', 'trick', 'leaves', 'flowers'];
  const k = pickR(g, kinds);
  const cand = g.b.filter((b) => b.id !== 'hall' && !b.dmg && BUILD[b.id].cat !== 'road' && !BUILD[b.id].home);
  const target = cand.length ? pickR(g, cand) : null;
  // 루의 경비소 범위 안이면 막음
  const guard = target ? g.cov.police[idx(g, target.x, target.y)] : g.b.some((b) => b.id === 'police' && active(g, b));
  if (guard && rnd(g) < 0.85) { g.ev.push({ k: 'prankStop' }); return; }
  if (k === 'coin') { const v = Math.min(600, Math.floor(Math.max(0, g.r.coin) * 0.06)); g.r.coin -= v; g.ev.push({ k: 'prank', kind: 'coin', v }); }
  else if (k === 'trick' && target) { target.dmg = 'ari'; target.dmgH = g.hour; g.ev.push({ k: 'prank', kind: 'trick', b: target.k }); }
  else if (k === 'leaves') {
    const res = RES_ORDER.filter((r) => g.r[r] > 10);
    if (!res.length) return;
    const r = pickR(g, res), v = Math.floor(g.r[r] * 0.25);
    g.r[r] -= v; g.ev.push({ k: 'prank', kind: 'leaves', res: r, v });
  } else {
    // 꽃 화단을 몰래 심어 줌 (장난이지만 좋은 일)
    let n = 0;
    for (let tries = 0; tries < 60 && n < 3; tries++) {
      const x = Math.floor(rnd(g) * g.w), y = Math.floor(rnd(g) * g.h), i = idx(g, x, y);
      if (g.occ[i] || g.road[i] || g.t[i] !== T.GRASS) continue;
      const near = perim(g, { id: 'flowerbed', x, y }).some(([a, c]) => g.road[idx(g, a, c)]);
      if (!near) continue;
      addB(g, 'flowerbed', x, y); n++;
    }
    rebuild(g);
    g.ev.push({ k: 'prank', kind: 'flowers', v: n });
  }
}

// ───────── 축제 ─────────
export function festCost(g) {
  const c = { coin: 150 + g.stage * 80, bread: 15 + g.stage * 3 };
  if (g.stage >= 6) c.cake = 6;
  return c;
}
export function canFest(g) {
  const sq = g.b.find((b) => b.id === 'square');
  if (!sq) return { ok: false, why: '축제 광장이 있어야 해요' };
  if (!active(g, sq)) return { ok: false, why: '축제 광장이 일하지 않아요' };
  const wait = g.fest.last + DAY_HOURS * 5 - g.hour;
  if (wait > 0) return { ok: false, why: `${Math.ceil(wait / DAY_HOURS)}일 뒤에 다시 열 수 있어요` };
  const c = festCost(g);
  if (!canPay(g, c)) return { ok: false, why: '재료가 모자라요', cost: c };
  return { ok: true, cost: c };
}
export function holdFest(g) {
  const c = canFest(g);
  if (!c.ok) return c;
  pay(g, c.cost);
  startFest(g, '나비의 밤 축제', false);
  return { ok: true };
}
function startFest(g, name, free) {
  g.fest.until = g.hour + DAY_HOURS * 3; g.fest.last = g.hour; g.fest.n++; g.fest.name = name;
  g.stats.fest++;
  g.ev.push({ k: 'fest', name, free });
}

// ───────── 교역 (포코) ─────────
// 많이 팔수록 값이 내려감 (하루마다 조금씩 회복)
export const sellPrice = (k, g) => { const s = (g && g.sold && g.sold[k]) || 0; return Math.max(1, Math.round(RES[k].p * 60 / (60 + s))); };
export function sellValue(g, k, n) { let v = 0; const s0 = (g.sold && g.sold[k]) || 0; for (let i = 0; i < n; i++) v += Math.max(1, RES[k].p * 60 / (60 + s0 + i)); return Math.round(v); }
export const buyPrice = (g, k) => Math.ceil(RES[k].p * 2.2);
export function trade(g, k, n) {
  // n > 0 사기, n < 0 팔기
  if (n > 0) {
    const room = (g.storeCap || storeCap(g)) - g.r[k];
    n = Math.min(n, Math.floor(room));
    if (n <= 0) return { ok: false, why: '창고가 가득 찼어요' };
    const c = buyPrice(g, k) * n;
    if (g.r.coin < c) return { ok: false, why: '돈이 모자라요' };
    g.r.coin -= c; g.r[k] += n;
  } else {
    n = Math.min(-n, Math.floor(g.r[k]));
    if (n <= 0) return { ok: false, why: '팔 것이 없어요' };
    const v = sellValue(g, k, n); g.r[k] -= n; g.r.coin += v; g.day.trade += v; (g.sold ||= {})[k] = ((g.sold[k]) || 0) + n;
  }
  g.stats.trade++;
  return { ok: true };
}

// ───────── 친구 부탁 ─────────
function requests(g, quiet) {
  g.req = g.req.filter((r) => r.until > g.hour);
  const fr = FRIEND_ORDER.filter((f) => g.friends[f]);
  const post = g.b.some((b) => b.id === 'post' && active(g, b));
  const max = 2 + (post ? 1 : 0);
  if (g.req.length >= max || g.pop < 8) return;
  if (rnd(g) > (post ? 0.6 : 0.4)) return;
  const free = fr.filter((f) => !g.req.some((r) => r.who === f));
  const who = pickR(g, free.length ? free : fr);
  const made = g.stats.made;
  if (!g.pd) { g.pd = {}; g.py = {}; }
  const pd = g.pd;
  const cand = RES_ORDER.filter((k) => (made[k] || 0) > 20 || g.r[k] > 20);
  if (!cand.length) return;
  const k = pickR(g, cand);
  const n = Math.max(5, Math.round((8 + g.stage * 6 + g.pop * 0.05) * (12 / (RES[k].p + 4)) / 5) * 5);
  const reward = Math.round(n * RES[k].p * 2.4 + 40 + g.stage * 30);
  g.req.push({ id: ++g.reqN, who, res: k, n, reward, hap: 3, until: g.hour + DAY_HOURS * 6 });
  if (!quiet) g.ev.push({ k: 'req', who });
}
export function giveReq(g, id) {
  const r = g.req.find((x) => x.id === id);
  if (!r) return { ok: false };
  if (g.r[r.res] < r.n) return { ok: false, why: '아직 모자라요' };
  g.r[r.res] -= r.n; g.r.coin += r.reward;
  addMod(g, 'hap', r.hap, DAY_HOURS * 2, 'req');
  g.req = g.req.filter((x) => x !== r);
  g.stats.req = (g.stats.req || 0) + 1;
  return { ok: true, r };
}
export function dropReq(g, id) { g.req = g.req.filter((x) => x.id !== id); }

// ───────── 마을 단계 ─────────
export function stageNeeds(g) {
  const st = STAGES[g.stage];
  if (!st || !st.need.length) return [];
  return st.need.map((n) => {
    let cur = 0;
    if (n.k === 'pop') cur = g.pop;
    else if (n.k === 'hap') cur = Math.round(g.hap);
    else if (n.k === 'b') cur = g.b.filter((b) => b.id === n.id && b.on).length;
    else if (n.k === 'hlv') cur = g.b.filter((b) => b.occ != null && b.hl >= n.lv).length;
    else if (n.k === 'made') cur = Math.floor(g.stats.made[n.id] || 0);
    else if (n.k === 'fest') cur = g.stats.fest;
    else if (n.k === 'tour') cur = g.stats.tourT;
    return { n, cur, ok: cur >= n.v };
  });
}
export function canAdvance(g) { const s = stageNeeds(g); return s.length > 0 && s.every((x) => x.ok); }
export function advance(g) {
  if (!canAdvance(g)) return { ok: false };
  g.stage++;
  const gift = STAGE_GIFT[g.stage] || 0;
  g.r.coin += gift;
  const came = [];
  FRIEND_ORDER.forEach((f) => { if (f !== 'ari' && FRIENDS[f].stage <= g.stage && !g.friends[f]) { g.friends[f] = 1; came.push(f); } });
  achCheck(g); scenCheck(g);
  return { ok: true, gift, came };
}
// 새로 열린 건물
export function newlyUnlocked(stage) { return BUILD_LIST.filter((b) => b.st === stage).map((b) => b.id); }

// ───────── 업적 ─────────
export function achVal(g, k) {
  switch (k[0]) {
    case 'pop': return g.stats.maxPop;
    case 'stage': return g.stage;
    case 'hap': return g.pop >= 30 ? Math.round(g.hap) : 0;
    case 'coin': return Math.floor(g.r.coin);
    case 'roads': { let c = 0; for (let i = 0; i < g.road.length; i++) if (g.road[i]) c++; return c; }
    case 'blds': return g.b.filter((b) => BUILD[b.id].cat !== 'road').length;
    case 'hlv5': return g.b.filter((b) => b.hl >= 5).length;
    case 'made': return Math.floor(g.stats.made[k[1]] || 0);
    case 'fest': return g.stats.fest;
    case 'req': return g.stats.req || 0;
    case 'tourT': return g.stats.tourT;
    case 'day': return dayOf(g) - 1;
    case 'repair': return g.stats.repair;
    case 'ari': return g.ari;
    case 'friends': return Object.keys(g.friends).length;
    case 'lv3': return g.stats.lv3 || 0;
    case 'trade': return g.stats.trade;
    default: return 0;
  }
}
export function achCheck(g, global) {
  for (const a of ACHIEVEMENTS) {
    if (g.ach[a.id] || a.k[0] === 'scen') continue;
    const need = a.k[a.k.length - 1];
    if (achVal(g, a.k) >= need) { g.ach[a.id] = dayOf(g); g.ev.push({ k: 'ach', id: a.id }); }
  }
}

// ───────── 시나리오 ─────────
export function scenGoal(g) {
  const sc = g.scen && SCENARIOS.find((s) => s.id === g.scen);
  return sc ? sc.goal : null;
}
function scenCheck(g) {
  const sc = g.scen && SCENARIOS.find((s) => s.id === g.scen);
  if (!sc || g.won) return;
  const go = sc.goal;
  if (go.stage != null && g.stage < go.stage) return;
  if (go.tour != null && g.stats.tourT < go.tour) return;
  g.won = dayOf(g);
  const d = g.won;
  g.stars = d <= sc.par[0] ? 3 : d <= sc.par[1] ? 2 : 1;
  g.ev.push({ k: 'won', stars: g.stars, day: d });
}

// ───────── 주민 이름 (화면용, 집마다 정해짐) ─────────
export function residentName(seed) {
  const a = NAME_A[seed % NAME_A.length], b = NAME_B[Math.floor(seed / 7) % NAME_B.length];
  return a + b;
}

// ───────── 자리 비운 동안 ─────────
export function catchUp(g, hours) {
  const n = Math.max(0, Math.min(DAY_HOURS * 2, Math.floor(hours)));
  const pop0 = g.pop, coin0 = g.r.coin;
  for (let i = 0; i < n; i++) tick(g, true);
  g.ev = g.ev.filter((e) => e.k === 'ach');
  return { hours: n, pop: g.pop - pop0, coin: Math.round(g.r.coin - coin0) };
}

// 건물 상태 (화면용)
export function status(g, b) {
  const d = BUILD[b.id];
  if (b.dmg === 'fire') return 'fire';
  if (b.dmg === 'storm') return 'storm';
  if (b.dmg === 'ari') return 'ari';
  if (b.off) return 'off';
  if (!b.on) return 'noroad';
  if (d.home) return g.cov.water[idx(g, b.x, b.y)] ? 'ok' : 'nowater';
  if (d.jobs && effOf(g, d) < 0.05 && d.id !== 'hall') return 'nowork';
  if (d.pw < 0 && g.pw.ratio < 0.6) return 'nopower';
  if (b.noIn) return 'noinput';
  if (b.full) return 'full';
  if (d.season && SEASONS[seasonOf(g)][d.season] === 0) return 'rest';
  return 'ok';
}
