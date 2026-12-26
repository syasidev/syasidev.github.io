// 케모미미 꿈섬 개척기: 게임 진행 (노드에서도 돌아감. 화면·소리는 main.js가 g.ev를 보고 처리)
import { T, FLOOR_T, LAND_T, ITEMS, OBJ, OBJ_LIST, RECIPES, FOES, SPAWN, FRIENDS, HEROES, RESCUE_ORDER, SHOP, SHOP2, REQUESTS, REQUESTS2, DUNGEONS, BLUEPRINTS, SIGNS, TIER_N } from './data.js';
import { genWorld, makeDungeon, REG, REG_KEY, WW, WH, hash, rng } from './world.js';

export const DAY_LEN = 960; // 하루 길이(초)
export const INV_N = 24, HOT_N = 8, CHEST_N = 18;
const REACH = 2.3; // 누른 칸까지 닿는 거리
const SPEED = 4.3;
let WORLD0 = null; // 섬은 한 번만 만들고 복사
function freshWorld() {
  if (!WORLD0) WORLD0 = genWorld();
  const src = WORLD0.area;
  const A = Object.assign(Object.create(Object.getPrototypeOf(src)), src);
  A.tile = src.base.tile.slice(); A.obj = src.base.obj.slice(); A.od = new Map(); A.dirty = new Set(); A.ver = 0;
  return { area: A, region: WORLD0.region, info: WORLD0.info };
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;
const ev = (g, type, o = {}) => { g.ev.push({ ...o, type }); };
const say = (g, text, o = {}) => ev(g, 'say', { text, ...o });

// ───────── 새 게임 / 저장 ─────────
export function newGame(hero, slot = 1) {
  const W = freshWorld();
  const g = baseState(W, hero, slot);
  g.p.x = W.info.start[0] + 0.5; g.p.y = W.info.start[1] + 0.5;
  g.spawn = [g.p.x, g.p.y];
  ev(g, 'story', { key: 'intro' });
  return g;
}
function baseState(W, hero, slot) {
  const slots = RESCUE_ORDER.filter((id) => id !== hero);
  const friends = {};
  slots.forEach((id, k) => { friends[id] = newFriend(k); });
  const dstate = {};
  for (const id of Object.keys(DUNGEONS)) dstate[id] = freshD();
  return {
    v: 1, slot, hero, day: 1, time: 0.045, t: 0, playT: 0,
    world: W, map: 'world', dun: null,
    p: { x: 0, y: 0, fx: 0, fy: 1, hp: 6, hearts: 3, pieces: 0, coins: 0, inv: Array(INV_N).fill(null), sel: 0, swing: 0, swingT: 0, iframe: 0, kb: null, dash: 0, stone: 0, sneak: 0, punch: 0, punchT: 0, skillCd: {}, skill: hero, walk: 0, pushT: 0, pushDir: null, safe: null },
    friends, slots, ents: [], drops: [], shots: [], zones: [], ev: [],
    flags: {}, bps: [], regrow: new Map(), dirt: new Map(), chests: new Map(), objHp: new Map(), ice: new Map(),
    dstate,
    explored: new Uint8Array(WW * WH), reveal: 0, stats: { kills: 0, crafted: 0, built: 0, dug: 0 },
    spawnT: 0, saveT: 0, dirtyT: 0, exploreT: 0, quest: 0, msgT: 0, bossFight: null
  };
}
const newFriend = (slot) => ({ slot, rescued: false, home: null, fr: 0, req: null, gift: false });
const freshD = () => ({ gates: [], chests: [], locks: [], braz: [], levers: [], keys: 0, bosskey: false, boss: false, melted: [], cs: 0 });
export function toSave(g) {
  const A = g.world.area, b = A.base;
  const t = [], o = [], od = [];
  for (let i = 0; i < A.tile.length; i++) { if (A.tile[i] !== b.tile[i]) t.push(i, A.tile[i]); if (A.obj[i] !== b.obj[i]) o.push(i, A.obj[i]); }
  for (const [i, v] of A.od) od.push(i, v);
  let ex = '';
  for (let i = 0; i < g.explored.length; i += 8) { let c = 0; for (let k = 0; k < 8; k++) if (g.explored[i + k]) c |= 1 << k; ex += String.fromCharCode(c); }
  const p = g.p;
  const inDun = g.map !== 'world';
  return {
    v: 1, hero: g.hero, day: g.day, time: +g.time.toFixed(4), playT: Math.round(g.playT),
    pos: inDun ? g.dunReturn : [+p.x.toFixed(2), +p.y.toFixed(2)], spawn: g.spawn,
    hp: p.hp, hearts: p.hearts, pieces: p.pieces, coins: p.coins, inv: p.inv, sel: p.sel, skill: p.skill,
    friends: g.friends, flags: g.flags, bps: g.bps, quest: g.quest,
    regrow: [...g.regrow].flat(), dirt: [...g.dirt].flat(), chests: [...g.chests],
    dstate: g.dstate, stats: g.stats, t, o, od, ex: btoa(ex)
  };
}
export function fromSave(s, slot = 1) {
  const W = freshWorld();
  const g = baseState(W, s.hero, slot);
  const A = W.area;
  for (let k = 0; k < s.t.length; k += 2) A.tile[s.t[k]] = s.t[k + 1];
  for (let k = 0; k < s.o.length; k += 2) A.obj[s.o[k]] = s.o[k + 1];
  for (let k = 0; k < s.od.length; k += 2) A.od.set(s.od[k], s.od[k + 1]);
  Object.assign(g, { day: s.day, time: s.time, playT: s.playT || 0, spawn: s.spawn, friends: s.friends, flags: s.flags || {}, bps: s.bps || [], quest: s.quest || 0, stats: Object.assign(g.stats, s.stats || {}) });
  g.slots.forEach((id, k) => { if (!g.friends[id]) g.friends[id] = newFriend(k); }); // 1차 저장: 친구 둘뿐
  for (const id of Object.keys(DUNGEONS)) g.dstate[id] = Object.assign(freshD(), (s.dstate || {})[id] || {});
  const p = g.p;
  Object.assign(p, { x: s.pos[0], y: s.pos[1], hp: s.hp, hearts: s.hearts, pieces: s.pieces, coins: s.coins, inv: s.inv, sel: s.sel || 0, skill: s.skill || s.hero });
  for (let k = 0; k < (s.regrow || []).length; k += 2) g.regrow.set(s.regrow[k], s.regrow[k + 1]);
  for (let k = 0; k < (s.dirt || []).length; k += 2) g.dirt.set(s.dirt[k], s.dirt[k + 1]);
  for (const [i, inv] of s.chests || []) g.chests.set(+i, inv);
  try { const ex = atob(s.ex || ''); for (let i = 0; i < ex.length; i++) { const c = ex.charCodeAt(i); for (let k = 0; k < 8; k++) if (c & (1 << k)) g.explored[i * 8 + k] = 1; } } catch (e) {}
  if (p.hp <= 0) p.hp = p.hearts * 2;
  for (const id of Object.keys(g.friends)) if (g.friends[id].home != null) refreshHome(g, id);
  openRegions(g, true);
  return g;
}

// ───────── 2차: 안개 걷기 ─────────
const UNLOCK = [['snow', 2], ['desert', 4], ['volcano', 6]];
function spotNear(g, cx, cy, r0) {
  const A = g.world.area;
  for (let r = r0; r < 12; r++) for (let k = 0; k < 24; k++) {
    const a = k / 24 * 6.28 + 0.3, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r * 0.8);
    if (!A.in(x, y) || A.obj[A.i(x, y)] || A.solidAt(x, y) || A.solidAt(x, y + 1)) continue;
    if (Object.values(g.friends).some((f) => f.tiles && f.tiles.includes(A.i(x, y)))) continue;
    return A.i(x, y);
  }
  return A.i(cx + 3, cy + 3);
}
export function openRegions(g, story) {
  const A = g.world.area, info = g.world.info, st = g.flags.stars || 0;
  for (const [r, need] of UNLOCK) if (st >= need && !g.flags['open_' + r]) {
    for (const [i, t] of info.band[r]) if (A.tile[i] === T.FOG) A.setT(i, t);
    g.flags['open_' + r] = 1;
    if (story) ev(g, 'story', { key: 'open_' + r });
  }
  const al = info.altar;
  if (st >= 7 && g.flags.rainbowAt == null) { const i = spotNear(g, al[0] + 4, al[1], 0); g.flags.rainbowAt = i; A.setO(i, OBJ.rainbow.i); if (story) ev(g, 'story', { key: 'rainbow' }); }
  if (st >= 8 && g.flags.gateAt == null) { const i = spotNear(g, al[0] - 4, al[1], 0); g.flags.gateAt = i; A.setO(i, OBJ.dreamgate.i); if (story) ev(g, 'story', { key: 'castle' }); }
  if (g.flags.ariBeat && !g.flags.open_sep) { for (const [i, t] of info.band.sep) if (A.tile[i] === T.FOG) A.setT(i, t); g.flags.open_sep = 1; }
}
// 추위·더위
export function climate(g) {
  if (g.map !== 'world') return null;
  const p = g.p, A = g.world.area, rg = g.world.region[A.i(Math.floor(p.x), Math.floor(p.y))];
  if (rg === REG.SNOW && !count(g, 'coat')) return p.warm > 0 || nearHeat(g) ? 'warm' : 'cold';
  if (rg === REG.DESERT && !count(g, 'sunhat')) { const h = hours(g); if (h >= 8 && h < 18) return 'heat'; }
  if (rg === REG.VOLCANO && !count(g, 'icecloak')) return 'lava';
  return null;
}
function nearHeat(g) {
  const p = g.p, s = held(g);
  if (s && s[0] === 'torch') return true;
  const A = g.world.area, px = Math.floor(p.x), py = Math.floor(p.y);
  for (let y = py - 3; y <= py + 3; y++) for (let x = px - 3; x <= px + 3; x++) { const o = OBJ_LIST[A.o(x, y)]; if (o && o.light && o.k === 'built') return true; }
  return false;
}

// ───────── 가방 ─────────
export function count(g, id) { let n = 0; for (const s of g.p.inv) if (s && s[0] === id) n += s[1]; return n; }
export function addItem(g, id, n = 1) {
  const inv = g.p.inv, max = ITEMS[id].stack;
  for (let k = 0; k < INV_N && n > 0; k++) { const s = inv[k]; if (s && s[0] === id && s[1] < max) { const a = Math.min(n, max - s[1]); s[1] += a; n -= a; } }
  for (let k = 0; k < INV_N && n > 0; k++) if (!inv[k]) { const a = Math.min(n, max); inv[k] = [id, a]; n -= a; }
  return n; // 남은 개수
}
export function takeItem(g, id, n = 1) {
  const inv = g.p.inv;
  for (let k = INV_N - 1; k >= 0 && n > 0; k--) { const s = inv[k]; if (s && s[0] === id) { const a = Math.min(n, s[1]); s[1] -= a; n -= a; if (!s[1]) inv[k] = null; } }
}
export function give(g, id, n, x = g.p.x, y = g.p.y) { // 가방에 넣고, 넘치면 발밑에 떨어뜨림
  const left = addItem(g, id, n);
  if (left > 0) drop(g, id, left, x, y);
  ev(g, 'got', { id, n: n - left });
}
function drop(g, id, n, x, y, pop = true) {
  g.drops.push({ id, n, x, y, z: 0, vz: pop ? 4 : 0, vx: pop ? (Math.random() - 0.5) * 2 : 0, vy: pop ? (Math.random() - 0.5) * 2 : 0, t: 0 });
}
export const held = (g) => g.p.inv[g.p.sel];
export function swapSlots(g, a, b) { const inv = g.p.inv; [inv[a], inv[b]] = [inv[b], inv[a]]; }
export function dropSlot(g, k, all) {
  const s = g.p.inv[k]; if (!s) return;
  if (ITEMS[s[0]].keep) { say(g, '이건 버릴 수 없어요'); return; }
  const n = all ? s[1] : 1;
  drop(g, s[0], n, g.p.x + g.p.fx * 0.8, g.p.y + g.p.fy * 0.8);
  g.drops[g.drops.length - 1].t = -1.2; // 바로 다시 줍지 않게
  s[1] -= n; if (!s[1]) g.p.inv[k] = null;
}
export function eat(g, k) {
  const s = g.p.inv[k]; if (!s) return false;
  const it = ITEMS[s[0]]; if (!it.heal) return false;
  if (g.p.hp >= g.p.hearts * 2) { say(g, '지금은 배가 불러요'); return false; }
  g.p.hp = Math.min(g.p.hearts * 2, g.p.hp + it.heal);
  s[1]--; if (!s[1]) g.p.inv[k] = null;
  ev(g, 'eat', { id: it.id });
  return true;
}

// ───────── 만들기 ─────────
export function stationsNear(g) {
  const st = new Set(['hand']);
  if (g.map !== 'world') return st;
  const A = g.world.area, px = Math.floor(g.p.x), py = Math.floor(g.p.y);
  for (let y = py - 3; y <= py + 3; y++) for (let x = px - 3; x <= px + 3; x++) { const o = OBJ_LIST[A.o(x, y)]; if (o && o.station) st.add(o.station); }
  return st;
}
export function recipes(g) { return RECIPES.filter((r) => !r.bp || g.bps.includes(r.bp)); }
export function canCraft(g, r, times = 1) { for (const [id, n] of Object.entries(r.need)) if (count(g, id) < n * times) return false; return true; }
export function craft(g, r, times = 1) {
  if (!canCraft(g, r, times) || !stationsNear(g).has(r.at)) return false;
  for (const [id, n] of Object.entries(r.need)) takeItem(g, id, n * times);
  give(g, r.out, (r.n || 1) * times);
  g.stats.crafted += times;
  g.flags['made_' + r.out] = 1;
  ev(g, 'craft', { id: r.out });
  return true;
}

// ───────── 칸 다루기 ─────────
const area = (g) => (g.map === 'world' ? g.world.area : g.dun.area);
export const curArea = area;
export function hours(g) { return (6 + g.time * 24) % 24; }
export function isNight(g) { const h = hours(g); return h >= 20 || h < 5; }
export function darkness(g) { // 0 낮 ~ 1 한밤
  const h = hours(g);
  if (h >= 7 && h < 18) return 0;
  if (h >= 18 && h < 21) return (h - 18) / 3 * 0.85;
  if (h >= 21 || h < 4) return 0.85;
  return (1 - (h - 4) / 3) * 0.85;
}
function solidFor(g, A, tx, ty, o) {
  if (o.fly) {
    if (!A.in(tx, ty)) return true;
    const t = A.tile[ty * A.w + tx];
    if (t === T.CLIFF || t === T.FOG || t === T.DWALL || t === T.RUIN || t === T.PYR) return true;
    const ob = OBJ_LIST[A.obj[ty * A.w + tx]];
    return !!(ob && (ob.id === 'gate' || ob.id === 'lock' || ob.id === 'bossdoor' || ob.id === 'block' || ob.id === 'rpost' || ob.id === 'bpost' || ob.id === 'iceblock' || ob.id === 'crystal' || ob.id === 'turret' || ob.wall) && !(ob.id === 'door' && A.od.get(ty * A.w + tx)));
  }
  if (o.foe && A.kind === 'world' && FLOOR_T.has(A.t(tx, ty)) && A.t(tx, ty) !== T.BRIDGE && g.map === 'world' && isNight(g) === false) { /* 낮에는 들어와도 됨 */ }
  return A.solidAt(tx, ty, { ice: g.ice, pit: o.pit });
}
export function blocked(g, x, y, r, o = {}) {
  const A = area(g);
  const x0 = Math.floor(x - r), x1 = Math.floor(x + r), y0 = Math.floor(y - r), y1 = Math.floor(y + r);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (!solidFor(g, A, tx, ty, o)) continue;
    const cx = clamp(x, tx, tx + 1), cy = clamp(y, ty, ty + 1);
    if ((x - cx) ** 2 + (y - cy) ** 2 < r * r - 1e-6) return true;
  }
  return false;
}
function moveEnt(g, e, dx, dy, r, o = {}) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 0.15));
  let hitX = false, hitY = false;
  for (let s = 0; s < steps; s++) {
    const sx = dx / steps, sy = dy / steps;
    if (sx) { if (!blocked(g, e.x + sx, e.y, r, o)) e.x += sx; else { hitX = true; if (o.assist && !sy) { for (const n of [0.2, -0.2]) if (!blocked(g, e.x, e.y + n * 0.5, r, o) && !blocked(g, e.x + sx, e.y + n, r, o)) { e.y += Math.sign(n) * Math.min(Math.abs(sx), 0.05) * 2; break; } } } }
    if (sy) { if (!blocked(g, e.x, e.y + sy, r, o)) e.y += sy; else { hitY = true; if (o.assist && !sx) { for (const n of [0.2, -0.2]) if (!blocked(g, e.x + n * 0.5, e.y, r, o) && !blocked(g, e.x + n, e.y + sy, r, o)) { e.x += Math.sign(n) * Math.min(Math.abs(sy), 0.05) * 2; break; } } } }
  }
  return { hitX, hitY };
}
function removeNatural(g, A, i, def) {
  const W = g.map === 'world';
  if (def.after) { A.setO(i, OBJ[def.after].i); A.od.set(i, g.day); return; }
  A.setO(i, 0); A.od.delete(i);
  if (W && A.base.obj[i] === def.i && def.regrow) g.regrow.set(i, g.day);
}
function breakObj(g, A, x, y, def) {
  const i = A.i(x, y);
  for (const [id, a, b, ch] of def.drops || []) {
    if (ch != null && Math.random() > ch) continue;
    const n = a + Math.floor(Math.random() * (b - a + 1));
    if (n > 0) drop(g, id, n, x + 0.5, y + 0.5);
  }
  removeNatural(g, A, i, def);
  g.objHp.delete(i);
  ev(g, 'break', { x: x + 0.5, y: y + 0.5, obj: def.id });
  if (def.id === 'boulder' && g.map === 'world' && x === 80 && y === 61) g.flags.templeOpen = 1;
}

// 놓을 수 있나
export function canPlace(g, it, tx, ty) {
  const A = area(g);
  if (!A.in(tx, ty)) return false;
  const i = A.i(tx, ty), t = A.tile[i], o = A.obj[i];
  if (g.map !== 'world' && it.place !== 'torch') return false;
  if (dist2(tx + 0.5, ty + 0.5, g.p.x, g.p.y) < 0.36 && (it.place && OBJ[it.place].solid)) return false;
  if (it.floor != null) {
    if (it.floor === T.BRIDGE) return t === T.WATER && !o;
    if (it.floor === T.SBRIDGE) return t === T.LAVA && !o;
    if (o && !OBJ_LIST[o].flat) return false;
    if (o && OBJ_LIST[o].k === 'fixed') return false;
    return LAND_T.has(t) || (FLOOR_T.has(t) && t !== T.BRIDGE && t !== T.SBRIDGE && t !== it.floor);
  }
  if (o) return false;
  if (it.plant) return t === T.GRASS || t === T.FOREST || t === T.DIRT;
  if (t === T.WATER || t === T.DEEP || t === T.FOG || t === T.CLIFF || t === T.RUIN || t === T.DWALL || t === T.PIT || t === T.DWATER || t === T.LAVA || t === T.DLAVA || t === T.DICE) return false;
  if (OBJ[it.place].solid) for (const e of g.ents) if (Math.abs(e.x - tx - 0.5) < 0.5 + e.r && Math.abs(e.y - ty - 0.5) < 0.5 + e.r) return false;
  return true;
}
function place(g, slot, tx, ty) {
  const s = g.p.inv[slot], it = ITEMS[s[0]], A = area(g), i = A.i(tx, ty);
  if (it.floor != null) {
    const old = A.tile[i];
    g.flags['floor_' + it.id] = 1;
    if (FLOOR_T.has(old) && old !== T.BRIDGE && old !== T.SBRIDGE) { const back = Object.values(ITEMS).find((x) => x.floor === old); if (back) give(g, back.id, 1, tx + 0.5, ty + 0.5); }
    if (A.obj[i]) A.setO(i, 0);
    A.setT(i, it.floor);
    g.dirt.delete(i);
  } else if (it.plant) {
    A.setO(i, OBJ[it.plant].i); A.od.set(i, g.day);
  } else {
    A.setO(i, OBJ[it.place].i);
    if (it.place === 'door') A.od.delete(i);
    g.flags['placed_' + it.place] = 1;
    if (it.place === 'bed' || it.place === 'cloud_bed') { g.spawn = [tx + 0.5, ty + 1.5]; say(g, '여기가 이제 내 잠자리! (쓰러지면 여기서 깨어나요)'); }
    if (OBJ[it.place].light && g.map === 'world') checkFrozen(g, tx, ty);
  }
  s[1]--; if (!s[1]) g.p.inv[slot] = null;
  g.stats.built++;
  ev(g, 'place', { x: tx + 0.5, y: ty + 0.5 });
}

// ───────── 쓰기 (공격·도구·놓기) ─────────
export function targetTile(g, aim) {
  const p = g.p;
  if (aim && dist2(aim[0] + 0.5, aim[1] + 0.5, p.x, p.y) <= REACH * REACH) return aim;
  return [Math.floor(p.x + p.fx * 0.95), Math.floor(p.y + p.fy * 0.95)];
}
export function use(g, aim) {
  const p = g.p;
  if (p.swing > 0 || p.stone > 0 || p.dash > 0) return;
  const [tx, ty] = targetTile(g, aim);
  if (aim) face(p, tx + 0.5 - p.x, ty + 0.5 - p.y);
  const s = held(g), it = s && ITEMS[s[0]];
  if (it && it.heal && !it.place) { eat(g, p.sel); return; }
  if (it && (it.place || it.floor != null || it.plant)) {
    if (canPlace(g, it, tx, ty)) { place(g, p.sel, tx, ty); return; }
    const A = area(g), ob = OBJ_LIST[A.o(tx, ty)];
    if (it.place === 'torch' && ob && ob.id === 'brazier') { lightBrazier(g, A.i(tx, ty)); return; }
    if (it.place === 'torch' && ob && (ob.id === 'iceblock' || ob.id === 'frozen')) { melt(g, A, A.i(tx, ty)); return; }
    if (!ob || !(ob.k === 'natural' && ob.tool === 'hand')) { ev(g, 'nope', { x: tx, y: ty }); return; }
  }
  p.swing = 0.3; p.swingT = 0; p.swingHit = false; p.swingAt = [tx, ty];
  ev(g, 'swing', { tool: it && it.tool });
}
function face(p, dx, dy) { const l = Math.hypot(dx, dy); if (l > 0.01) { p.fx = dx / l; p.fy = dy / l; } }
function swingHit(g) {
  const p = g.p, s = held(g), it = s && ITEMS[s[0]];
  const dmg = it && it.dmg ? it.dmg : 1;
  let hit = false;
  for (const e of g.ents) if (hitArc(p, e, 1.35)) { hurtFoe(g, e, dmg, p.fx, p.fy, { front: true }); hit = true; }
  const [tx, ty] = p.swingAt, A = area(g);
  if (!A.in(tx, ty)) return;
  const i = A.i(tx, ty), def = OBJ_LIST[A.obj[i]];
  const tool = it && it.tool, tier = it && it.tier || 0;
  if (def) {
    if (def.id === 'crystal') { toggleCS(g); return; }
    if (def.k === 'natural' || def.id === 'jar') {
      if (def.tool === 'hand') { if (def.id === 'jar') breakJar(g, A, tx, ty); else breakObj(g, A, tx, ty, def); return; }
      if (def.fire && tool !== 'axe') { say(g, '가시덤불은 구리 도끼나 여우불로 없앨 수 있어요'); ev(g, 'clink', { x: tx + 0.5, y: ty + 0.5 }); return; }
      if (tool === def.tool && tier >= def.tier) {
        const st = g.objHp.get(i) || { hp: def.hp };
        st.hp -= 1 + (tier - def.tier); st.t = 4; g.objHp.set(i, st);
        ev(g, 'chop', { x: tx + 0.5, y: ty + 0.5, obj: def.id });
        if (st.hp <= 0) breakObj(g, A, tx, ty, def);
      } else if (!hit) {
        const need = def.tool === 'axe' ? '도끼' : '곡괭이';
        say(g, def.tier > 1 && tool === def.tool ? `${def.n}[은/는] ${TIER_N[def.tier]} ${need} 이상이 있어야 해요` : `${def.n}[을/를] 부수려면 ${def.tier > 1 ? TIER_N[def.tier] + ' ' : ''}${need}가 필요해요`);
        ev(g, 'clink', { x: tx + 0.5, y: ty + 0.5 });
      }
      return;
    }
    if (def.k === 'built') {
      if (tool !== 'hammer') { if (!hit) say(g, '지은 것을 되돌리려면 망치로 두드려요'); return; }
      if (def.id === 'chest' && (g.chests.get(i) || []).some(Boolean)) { say(g, '상자 안을 먼저 비워 주세요'); return; }
      A.setO(i, 0); A.od.delete(i); g.chests.delete(i);
      give(g, def.item, 1, tx + 0.5, ty + 0.5);
      ev(g, 'unbuild', { x: tx + 0.5, y: ty + 0.5 });
      for (const id of Object.keys(g.friends)) if (g.friends[id].home != null) refreshHome(g, id);
      return;
    }
    if (def.id === 'brazier' && it && it.id === 'torch') lightBrazier(g, i);
    return;
  }
  // 바닥 걷기 (망치) / 땅 파기 (삽)
  const t = A.tile[i];
  if (tool === 'hammer' && FLOOR_T.has(t)) {
    const back = Object.values(ITEMS).find((x) => x.floor === t);
    const bt = A.base.tile[i], ok = (v) => LAND_T.has(v) && v !== T.DIRT;
    const under = t === T.BRIDGE ? T.WATER : t === T.SBRIDGE ? T.LAVA : ok(bt) ? bt : bt === T.FOG ? bandUnder(g, i) : T.GRASS;
    if ((t === T.BRIDGE || t === T.SBRIDGE) && dist2(tx + 0.5, ty + 0.5, p.x, p.y) < 0.8) { say(g, '서 있는 다리는 걷을 수 없어요'); return; }
    A.setT(i, under); give(g, back.id, 1, tx + 0.5, ty + 0.5); ev(g, 'unbuild', { x: tx + 0.5, y: ty + 0.5 });
    return;
  }
  if (tool === 'shovel' && g.map === 'world') dig(g, A, tx, ty);
}
function bandUnder(g, i) { // 띠(처음엔 안개)였던 칸의 땅
  const info = g.world.info;
  for (const k of ['snow', 'desert', 'volcano', 'sep']) for (const [j, t] of info.band[k]) if (j === i) return LAND_T.has(t) ? t : T.SNOW;
  return T.GRASS;
}
function dig(g, A, tx, ty) {
  const i = A.i(tx, ty), t = A.tile[i];
  const info = g.world.info;
  ev(g, 'dig', { x: tx + 0.5, y: ty + 0.5 });
  if (info.buried[i] && !g.flags['dug' + i]) {
    g.flags['dug' + i] = 1; g.stats.dug++;
    loot(g, info.buried[i], tx + 0.5, ty + 0.5);
    say(g, '묻혀 있던 보물을 찾았어요!');
    ev(g, 'treasure', { x: tx + 0.5, y: ty + 0.5 });
  }
  if (i === info.friendDig && !g.friends[slotFriend(g, 4)].rescued) {
    say(g, '모래 속에서 누군가 나왔어요!');
    rescueWorld(g, 4);
    for (const k of [-2, 2]) { const s = spawnFoe(g, 'sandworm', tx + 0.5 + k, ty + 2.5); s.st = 'rise'; s.stT = 1.5; }
    return;
  }
  if (t === T.SAND || t === T.DSAND) drop(g, 'sand', 1, tx + 0.5, ty + 0.5);
  else if (t === T.SNOW) { drop(g, 'snowball', 1, tx + 0.5, ty + 0.5); if (Math.random() < 0.15) drop(g, 'ice', 1, tx + 0.5, ty + 0.5); }
  else if (t === T.ASH) { if (Math.random() < 0.4) drop(g, 'coal', 1, tx + 0.5, ty + 0.5); else drop(g, 'stone', 1, tx + 0.5, ty + 0.5); }
  else if (t === T.GRASS || t === T.FOREST) { A.setT(i, T.DIRT); g.dirt.set(i, g.day); drop(g, Math.random() < 0.4 ? 'clay' : 'stone', 1, tx + 0.5, ty + 0.5); if (Math.random() < 0.08) drop(g, 'acorn', 1, tx + 0.5, ty + 0.5); }
  else if (t === T.DIRT) { if (Math.random() < 0.5) drop(g, 'clay', 1, tx + 0.5, ty + 0.5); g.dirt.set(i, g.day); }
}
function hitArc(p, e, range) {
  const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
  if (d > range + e.r) return false;
  if (d < 0.35 + e.r * 0.5) return true;
  return (dx * p.fx + dy * p.fy) / d > 0.3;
}
function loot(g, what, x, y) {
  const [k, a, b] = what.split(':');
  if (k === 'heart') { addPiece(g); }
  else if (k === 'coins') { g.p.coins += +a; ev(g, 'coin', { n: +a, x, y }); say(g, `코인 ${a}개를 얻었어요!`); }
  else if (k === 'bp') { if (!g.bps.includes(a)) g.bps.push(a); say(g, `${BLUEPRINTS[a]}[을/를] 얻었어요! 작업대에서 만들 수 있어요`); ev(g, 'bp'); }
  else if (k === 'item') { give(g, a, +b, x, y); say(g, `${ITEMS[a].n} ${b}개를 얻었어요!`); }
  else if (k === 'key') { g.dstate[g.map].keys++; say(g, '작은 열쇠를 얻었어요! 잠긴 문을 열 수 있어요'); ev(g, 'key'); }
  else if (k === 'bosskey') { g.dstate[g.map].bosskey = true; say(g, '큰 열쇠를 얻었어요! 보스 방 문을 열 수 있어요'); ev(g, 'key'); }
}
function addPiece(g) {
  const p = g.p;
  p.pieces++;
  if (p.pieces >= 4) { p.pieces -= 4; p.hearts++; p.hp = p.hearts * 2; say(g, '하트 조각 4개가 모였어요! 최대 하트가 하나 늘었어요!'); ev(g, 'heart'); }
  else { say(g, `하트 조각을 얻었어요! (${p.pieces}/4)`); ev(g, 'piece'); }
}

// ───────── 살펴보기 (말 걸기·열기) ─────────
export function interact(g, aim) {
  const p = g.p;
  if (p.stone > 0) return;
  // 친구
  if (g.map === 'world') {
    for (const n of npcs(g)) if (dist2(n.x, n.y, p.x, p.y) < 1.8 * 1.8) { face(p, n.x - p.x, n.y - p.y); ev(g, 'talk', { id: n.id }); return; }
  }
  const A = area(g);
  const cands = [];
  const [tx, ty] = targetTile(g, aim);
  cands.push([tx, ty]);
  const px = Math.floor(p.x), py = Math.floor(p.y);
  for (let y = py - 1; y <= py + 1; y++) for (let x = px - 1; x <= px + 1; x++) cands.push([x, y]);
  cands.sort((a, b) => (a === cands[0] ? -1 : b === cands[0] ? 1 : dist2(a[0] + 0.5, a[1] + 0.5, p.x + p.fx * 0.6, p.y + p.fy * 0.6) - dist2(b[0] + 0.5, b[1] + 0.5, p.x + p.fx * 0.6, p.y + p.fy * 0.6)));
  for (const [x, y] of cands) {
    const def = OBJ_LIST[A.o(x, y)];
    if (!def) continue;
    if (def.use || def.station || (def.k === 'natural' && def.tool === 'hand')) { face(p, x + 0.5 - p.x, y + 0.5 - p.y); useObj(g, A, x, y, def); return; }
  }
  ev(g, 'nothing');
}
function useObj(g, A, x, y, def) {
  const i = A.i(x, y);
  if (def.station) { ev(g, 'craftMenu', { at: def.station }); return; }
  if (def.k === 'natural') { breakObj(g, A, x, y, def); return; }
  switch (def.use) {
    case 'chest': if (!g.chests.has(i)) g.chests.set(i, Array(CHEST_N).fill(null)); ev(g, 'chest', { i }); break;
    case 'bed': sleep(g, x, y); break;
    case 'door': { const open = !A.od.get(i); if (!open && Math.hypot(g.p.x - x - 0.5, g.p.y - y - 0.5) < 0.75) break; if (open) A.od.set(i, 1); else A.od.delete(i); A.ver++; ev(g, 'door', { open }); break; }
    case 'sign': { const k = g.world.info.signs[i]; const open = { fogN: 'snow', fogW: 'desert', fogE: 'volcano' }[k]; ev(g, 'sign', { text: SIGNS[open && g.flags['open_' + open] ? k + '_open' : k] || '…' }); break; }
    case 'obelisk': ev(g, 'sign', { text: SIGNS.obelisk }); break;
    case 'onsen': g.p.hp = g.p.hearts * 2; g.p.warm = 120; ev(g, 'eat', { id: 'onsen' }); say(g, '후아… 몸이 사르르 녹았어요. 하트가 다 차고 한동안 따뜻해요'); break;
    case 'frozen': if (count(g, 'torch') > 0) melt(g, A, i); else say(g, '얼음 속에 친구가 잠들어 있어요! 횃불을 들고 쓰거나, 곁에 모닥불을 놓으면 녹을 것 같아요'); break;
    case 'melt': if (count(g, 'torch') > 0) melt(g, A, i); else say(g, '단단한 얼음이에요. 횃불이 있으면 녹일 수 있어요'); break;
    case 'crystal': toggleCS(g); break;
    case 'altar': altar(g); break;
    case 'wchest': {
      if (A.od.get(i)) { say(g, '빈 상자예요'); break; }
      A.od.set(i, 1); A.ver++; loot(g, g.world.info.wchest[i], x + 0.5, y + 0.5); ev(g, 'open', { x: x + 0.5, y: y + 0.5 });
      break;
    }
    case 'nameplate': ev(g, 'nameplate', { i }); break;
    case 'enter': enterDungeon(g, def.to, x, y); break;
    case 'brazier': if (count(g, 'torch') > 0) lightBrazier(g, i); else say(g, '횃불을 들고 쓰면 불을 붙일 수 있어요'); break;
    case 'lever': pullLever(g, i); break;
    case 'lock': { const st = g.dstate[g.map]; if (st.keys > 0) { st.keys--; st.locks.push(i); A.setO(i, 0); ev(g, 'unlock'); say(g, '찰칵! 문이 열렸어요'); } else say(g, '잠겨 있어요. 작은 열쇠가 필요해요'); break; }
    case 'bossdoor': { const st = g.dstate[g.map]; if (st.bosskey) { st.locks.push(i); A.setO(i, 0); ev(g, 'unlock'); say(g, '큰 자물쇠가 풀렸어요… 안에서 무서운 기척이 나요'); } else say(g, '커다란 자물쇠예요. 큰 열쇠가 필요해요'); break; }
    case 'dchest': {
      const st = g.dstate[g.map];
      if (st.chests.includes(i)) { say(g, '빈 상자예요'); break; }
      st.chests.push(i); A.ver++; loot(g, g.dun.chests[i], x + 0.5, y + 0.5); ev(g, 'open', { x: x + 0.5, y: y + 0.5 });
      break;
    }
    case 'exit': leaveDungeon(g); break;
    case 'cage': rescue(g); break;
  }
}

// ───────── 잠 ─────────
export function sleep(g, x, y) {
  const h = hours(g);
  g.spawn = [x + 0.5, y + 1.5];
  if (!(h >= 18 || h < 5)) { say(g, '아직 졸리지 않아요. (저녁 6시부터 잘 수 있어요) 잠자리는 여기로 정했어요'); return; }
  if (h >= 18) newDay(g);
  g.time = 0.045;
  g.p.hp = g.p.hearts * 2;
  g.ents = g.ents.filter((e) => e.def.boss);
  ev(g, 'sleep', { day: g.day });
  ev(g, 'save');
}
function newDay(g) {
  g.day++;
  const A = g.world.area;
  // 다시 자라기
  for (const [i, d] of g.regrow) {
    const b = OBJ_LIST[A.base.obj[i]];
    if (!b || g.day - d < b.regrow) continue;
    if (A.obj[i] || A.tile[i] !== A.base.tile[i]) continue;
    const x = i % A.w, y = (i / A.w) | 0;
    if (b.solid && Math.abs(g.p.x - x - 0.5) < 0.9 && Math.abs(g.p.y - y - 0.5) < 0.9) continue;
    A.setO(i, b.i); g.regrow.delete(i);
  }
  for (const [i, d] of A.od) {
    const o = OBJ_LIST[A.obj[i]];
    if (o && o.grow && typeof d === 'number' && g.day - d >= o.grow.days) {
      A.setO(i, OBJ[o.grow.to].i); A.od.delete(i);
    }
  }
  for (const [i, d] of g.dirt) if (g.day - d >= 2) {
    if (A.tile[i] === T.DIRT && !A.obj[i]) A.setT(i, A.base.tile[i] === T.DIRT ? T.GRASS : (A.base.tile[i] === T.FOREST ? T.FOREST : T.GRASS));
    g.dirt.delete(i);
  }
  for (const id of Object.keys(g.friends)) { const f = g.friends[id]; if (f.rescued) { f.req = null; if (f.home != null) refreshHome(g, id); } }
  ev(g, 'newday', { day: g.day });
}

// ───────── 제단과 이야기 ─────────
function altar(g) {
  if (!g.flags.altarSeen) { g.flags.altarSeen = 1; ev(g, 'story', { key: 'altar' }); return; }
  const n = count(g, 'star');
  if (n > 0) {
    takeItem(g, 'star', n);
    g.flags.stars = (g.flags.stars || 0) + n;
    ev(g, 'starPlaced', { n: g.flags.stars });
    if (g.flags.stars >= 2) g.flags.ending = 1;
    const before = g.ev.length;
    openRegions(g, true);
    if (g.ev.length === before) say(g, `제단에 별조각을 바쳤어요. (${g.flags.stars}/8)`);
    return;
  }
  const s = g.flags.stars || 0;
  const next = s < 2 ? '던전에 갇힌 친구를 구하면 별조각을 얻어요' : s < 8 ? `다음 꿈은 별조각 ${s < 4 ? 4 : s < 6 ? 6 : s < 7 ? 7 : 8}개에 풀려요` : g.flags.ariBeat ? '꿈이 모두 풀렸어요' : '꿈의 문이 열려 있어요';
  say(g, `꿈의 제단. 별조각 ${s}/8개. ${next}`);
}

// ───────── 친구 ─────────
export function npcs(g) {
  const out = [];
  const al = g.world.info.altar;
  let k = 0;
  for (const [id, f] of Object.entries(g.friends)) {
    if (!f.rescued) continue;
    if (!f.pos) {
      if (f.home != null && f.tiles && f.tiles.length) { const t = f.tiles[Math.floor(Math.random() * f.tiles.length)]; f.pos = { x: t % WW + 0.5, y: Math.floor(t / WW) + 0.5, tx: null, wait: 1 }; }
      else f.pos = { x: al[0] - 6 + (k % 4) * 4 + 0.5, y: al[1] + [2.5, -2.5, 5.5][Math.floor(k / 4)], tx: null, wait: 1 };
    }
    out.push({ id, x: f.pos.x, y: f.pos.y, f, walk: f.pos.walking, fx: f.pos.fx || 0 });
    k++;
  }
  return out;
}
function updateNpcs(g, dt) {
  const al = g.world.info.altar;
  let k = 0;
  for (const [id, f] of Object.entries(g.friends)) {
    if (!f.rescued || !f.pos) { k++; continue; }
    const P = f.pos;
    P.wait -= dt; P.walking = false;
    if (P.tx != null) {
      const dx = P.tx - P.x, dy = P.ty - P.y, d = Math.hypot(dx, dy);
      if (d < 0.08) P.tx = null;
      else { const s = Math.min(d, 1.6 * dt); P.x += dx / d * s; P.y += dy / d * s; P.walking = true; P.fx = dx; }
    } else if (P.wait <= 0) {
      P.wait = 2 + Math.random() * 4;
      if (dist2(P.x, P.y, g.p.x, g.p.y) < 4) continue;
      if (f.home != null && f.tiles && f.tiles.length) {
        const A = g.world.area;
        const cand = f.tiles.filter((t) => !A.solidAt(t % WW, Math.floor(t / WW)));
        if (cand.length) { const t = cand[Math.floor(Math.random() * cand.length)]; P.tx = t % WW + 0.5; P.ty = Math.floor(t / WW) + 0.5; }
      } else { P.tx = al[0] - 6 + (k % 4) * 4 + 0.5 + (Math.random() - 0.5) * 3; P.ty = al[1] + [2.5, -2.5, 5.5][Math.floor(k / 4)] + (Math.random() - 0.5) * 2; }
    }
    k++;
  }
}
export function friendRequest(g, id) {
  const f = g.friends[id];
  if (!f.req) {
    const r = rng(g.day * 31 + id.length * 7 + f.fr);
    const pool = REQUESTS.slice(0, Math.min(REQUESTS.length, 8 + g.day * 2));
    for (const k of ['snow', 'desert', 'volcano']) if (g.flags['open_' + k]) pool.push(...REQUESTS2[k]);
    const [item, n] = pool[Math.floor(r() * pool.length)];
    f.req = { item, n, done: false };
  }
  return f.req;
}
export function fulfill(g, id) {
  const f = g.friends[id], r = friendRequest(g, id);
  if (r.done || count(g, r.item) < r.n) return false;
  takeItem(g, r.item, r.n);
  r.done = true; f.fr++;
  const pay = 10 + r.n * ITEMS[r.item].sell * 2;
  g.p.coins += pay;
  ev(g, 'coin', { n: pay });
  g.flags.reqs = (g.flags.reqs || 0) + 1;
  if (f.fr >= 3 && !f.gift) { f.gift = true; addPiece(g); }
  return pay;
}
export function shopList(g, id) { return (SHOP[id] || []).concat(g.flags.open_snow ? SHOP2[id] || [] : []); }
export function buy(g, entry) {
  const [what, price] = entry;
  if (g.p.coins < price) return false;
  if (what.startsWith('bp:')) { const b = what.slice(3); if (g.bps.includes(b)) return false; g.bps.push(b); }
  else { if (addItem(g, what, 1) > 0) return false; }
  g.p.coins -= price;
  ev(g, 'coin', { n: -price });
  return true;
}
export function sell(g, k, all) {
  const s = g.p.inv[k]; if (!s) return 0;
  const it = ITEMS[s[0]]; if (it.keep || !it.sell) return 0;
  const n = all ? s[1] : 1;
  s[1] -= n; if (!s[1]) g.p.inv[k] = null;
  g.p.coins += it.sell * n;
  ev(g, 'coin', { n: it.sell * n });
  return it.sell * n;
}
// 집 검사: 문패에서 벽·문으로 둘러싸인 방인지, 침대·불빛·문이 있는지
export function checkRoom(g, i) {
  const A = g.world.area;
  const seen = new Set([i]), q = [i], tiles = [];
  let open = false, bed = false, light = false, door = false;
  while (q.length) {
    const c = q.pop(); tiles.push(c);
    if (tiles.length > 160) { open = true; break; }
    const x = c % A.w, y = (c / A.w) | 0;
    const o = OBJ_LIST[A.obj[c]];
    if (o) { if (o.id === 'bed' || o.bed) bed = true; if (o.light) light = true; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!A.in(nx, ny)) { open = true; continue; }
      const n = ny * A.w + nx;
      if (seen.has(n)) continue;
      const no = OBJ_LIST[A.obj[n]], nt = A.tile[n];
      if (no && no.wall) { if (no.id === 'door') door = true; seen.add(n); continue; }
      if (nt === T.CLIFF || nt === T.RUIN || nt === T.PYR || nt === T.LAVA || nt === T.FOG || nt === T.WATER || nt === T.DEEP) { seen.add(n); continue; }
      seen.add(n); q.push(n);
    }
  }
  const owner = Object.keys(g.friends).find((id) => g.friends[id].home != null && g.friends[id].home !== i && g.friends[id].tiles && g.friends[id].tiles.includes(i));
  return { ok: !open && bed && light && door && tiles.length >= 6 && !owner, open, bed, light, door, size: tiles.length, tiles: open ? [] : tiles, shared: !!owner };
}
export function assignHome(g, id, i) {
  const r = checkRoom(g, i);
  if (!r.ok) return r;
  const f = g.friends[id];
  f.home = i; f.tiles = r.tiles; f.pos = null;
  g.world.area.od.set(i, id);
  g.flags['home_' + id] = 1;
  ev(g, 'movein', { id });
  ev(g, 'save');
  return r;
}
function refreshHome(g, id) {
  const f = g.friends[id];
  const A = g.world.area;
  if (OBJ_LIST[A.obj[f.home]]?.id !== 'nameplate') { f.home = null; f.tiles = null; f.pos = null; return; }
  const r = checkRoom(g, f.home);
  f.tiles = r.tiles.length ? r.tiles : f.tiles || [];
}

// ───────── 특기 ─────────
export function skills(g) {
  const out = [g.hero];
  for (const [id, f] of Object.entries(g.friends)) if (f.rescued) out.push(id);
  return out;
}
export function cycleSkill(g) { const s = skills(g); const k = s.indexOf(g.p.skill); g.p.skill = s[(k + 1) % s.length]; ev(g, 'skillSel', { id: g.p.skill }); }
export function skill(g) {
  const p = g.p, id = p.skill, sk = FRIENDS[id].skill;
  if ((p.skillCd[id] || 0) > 0 || p.stone > 0) return;
  p.skillCd[id] = sk.cd;
  ev(g, 'skill', { id });
  const A = area(g);
  switch (id) {
    case 'miyu': p.punch = 5; p.punchT = 0; break;
    case 'koko': g.shots.push({ x: p.x + p.fx * 0.4, y: p.y + p.fy * 0.4, vx: p.fx * 9, vy: p.fy * 9, r: 0.25, dmg: 4, life: 0.75, hero: 1, kind: 'fire' }); break;
    case 'ru': p.dash = 0.24; p.dashHit = new Set(); p.iframe = Math.max(p.iframe, 0.3); break;
    case 'bori': {
      for (const e of g.ents) if (dist2(e.x, e.y, p.x, p.y) < (2.7 + e.r) ** 2) { hurtFoe(g, e, 3, e.x - p.x, e.y - p.y, {}); e.stun = 2; }
      const px = Math.floor(p.x), py = Math.floor(p.y);
      for (let y = py - 2; y <= py + 2; y++) for (let x = px - 2; x <= px + 2; x++) {
        const o = OBJ_LIST[A.o(x, y)];
        if (o && (o.id === 'boulder' || o.id === 'rock' || o.id === 'copper_rock') && dist2(x + 0.5, y + 0.5, p.x, p.y) < 2.4 * 2.4) breakObj(g, A, x, y, o);
      }
      ev(g, 'quake', { x: p.x, y: p.y });
      break;
    }
    case 'toto': {
      for (const e of g.ents) if (dist2(e.x, e.y, p.x, p.y) < (2.9 + e.r) ** 2) { hurtFoe(g, e, 1, e.x - p.x, e.y - p.y, {}); if (!e.def.boss) e.frozen = 3; else e.stun = 0.6; }
      const dx = Math.abs(p.fx) > Math.abs(p.fy) ? Math.sign(p.fx) : 0, dy = dx ? 0 : Math.sign(p.fy) || 1;
      for (let k = 1; k <= 6; k++) for (let s = -1; s <= 1; s++) {
        const x = Math.floor(p.x) + dx * k + (dx ? 0 : s), y = Math.floor(p.y) + dy * k + (dy ? 0 : s);
        if (A.in(x, y) && A.t(x, y) === T.WATER) g.ice.set(A.i(x, y), 20);
      }
      ev(g, 'frost', { x: p.x, y: p.y });
      break;
    }
    case 'kongi': g.reveal = 30; say(g, '킁킁… 근처에 묻힌 보물이 반짝여요!'); break;
    case 'momo': p.hp = Math.min(p.hearts * 2, p.hp + 6); ev(g, 'eat', { id: 'pie' }); break;
    case 'poko': p.stone = 3; break;
    case 'nabi': p.sneak = 5; break;
    case 'ari': p.orbs = 4; p.orbT = 0; break;
  }
}

// ───────── 몬스터 ─────────
function spawnFoe(g, type, x, y, room = -1) {
  const def = FOES[type];
  const e = { type, def, x, y, hp: def.hp * (g.map === 'world' ? 1 + Math.min(1, (g.day - 1) * 0.06) : 1), r: def.r, t: Math.random() * 2, st: 'idle', stT: 0, dir: Math.random() * 6.28, room, kb: null, iframe: 0, stun: 0, frozen: 0, vx: 0, vy: 0, hop: 0, cd: 1 + Math.random() };
  e.max = e.hp;
  g.ents.push(e);
  return e;
}
function hurtFoe(g, e, dmg, dx, dy, o) {
  if (e.iframe > 0 || e.dead || e.under) return;
  if (e.type === 'knight' && o.front && !e.open) {
    const l = Math.hypot(dx, dy) || 1;
    const fdx = Math.cos(e.dir), fdy = Math.sin(e.dir);
    if ((-dx / l) * fdx + (-dy / l) * fdy > 0.4) { dmg = Math.max(0, dmg - 3); ev(g, 'clink', { x: e.x, y: e.y }); if (!dmg) { e.iframe = 0.2; const L = Math.hypot(dx, dy) || 1; e.kb = { x: dx / L * 3, y: dy / L * 3, t: 0.12 }; return; } }
  }
  e.hp -= dmg; e.iframe = 0.22;
  const l = Math.hypot(dx, dy) || 1;
  if (!e.def.boss) e.kb = { x: dx / l * 7, y: dy / l * 7, t: 0.16 };
  ev(g, 'hit', { x: e.x, y: e.y, dmg });
  if (e.hp <= 0) killFoe(g, e);
}
function killFoe(g, e) {
  e.dead = true;
  g.stats.kills++;
  for (const [id, a, b, ch] of e.def.drops || []) if (Math.random() < (ch ?? 1)) drop(g, id, a + Math.floor(Math.random() * (b - a + 1)), e.x, e.y);
  if (e.def.coin) g.drops.push({ coin: e.def.coin + Math.floor(Math.random() * e.def.coin), x: e.x, y: e.y, z: 0, vz: 4, vx: 0, vy: 0, t: 0 });
  if (Math.random() < 0.12 || (e.def.boss)) g.drops.push({ heart: 2, x: e.x + 0.3, y: e.y, z: 0, vz: 4, vx: 0.5, vy: 0, t: 0 });
  ev(g, 'die', { x: e.x, y: e.y, foe: e.type, boss: !!e.def.boss });
  if (e.def.boss) bossDown(g, e);
}
function hurtPlayer(g, dmg, sx, sy) {
  const p = g.p;
  if (p.iframe > 0 || p.stone > 0 || p.dash > 0 || g.over) return;
  p.hp -= dmg; p.iframe = 1.0;
  const dx = p.x - sx, dy = p.y - sy, l = Math.hypot(dx, dy) || 1;
  p.kb = { x: dx / l * 8, y: dy / l * 8, t: 0.15 };
  ev(g, 'hurt', { dmg });
  if (p.hp <= 0) faint(g);
}
function faint(g) {
  const p = g.p;
  const lose = Math.min(50, Math.floor(p.coins * 0.1));
  p.coins -= lose;
  p.hp = p.hearts * 2; p.iframe = 2;
  g.shots = []; g.zones = [];
  if (g.map !== 'world') {
    g.ents = g.ents.filter((e) => !e.def.boss);
    if (g.bossFight) { const A = g.dun.area; for (const i of g.bossFight.closed) A.setO(i, 0); g.bossFight = null; }
    p.x = g.dun.start[0] + 0.5; p.y = g.dun.start[1] + 0.5; p.slide = null; p.jump = null;
  } else { p.x = g.spawn[0]; p.y = g.spawn[1]; g.ents = []; if (blocked(g, p.x, p.y, 0.3, { pit: 1 })) { p.x = g.world.info.start[0] + 0.5; p.y = g.world.info.start[1] + 0.5; } }
  ev(g, 'faint', { lose });
}
function nearestFree(g, x, y) {
  for (let r = 0; r < 6; r += 0.5) for (let a = 0; a < 6.28; a += 0.5) { const nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r; if (!blocked(g, nx, ny, 0.3)) return [nx, ny]; }
  return [x, y];
}
function foeShoot(g, e, ang, spd, kind, o = {}) { g.shots.push({ x: e.x, y: e.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: o.r || 0.18, dmg: o.dmg || e.def.dmg, life: o.life || 3, kind, fly: 1 }); }
function updateFoe(g, e, dt) {
  const p = g.p, def = e.def;
  e.t += dt; e.iframe -= dt;
  if (e.kb) { moveEnt(g, e, e.kb.x * dt, e.kb.y * dt, e.r, { fly: def.ai === 'bat' || def.ai === 'wisp' }); e.kb.t -= dt; if (e.kb.t <= 0) e.kb = null; return; }
  if (e.frozen > 0) { e.frozen -= dt; return; }
  if (e.stun > 0) { e.stun -= dt; return; }
  const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
  const sees = p.sneak <= 0 && p.stone <= 0 && d < (isNight(g) ? 8 : 6.5) && !g.over;
  const fly = def.ai === 'bat' || def.ai === 'wisp';
  const go = (vx, vy) => moveEnt(g, e, vx * dt, vy * dt, e.r, { fly });
  switch (def.ai) {
    case 'hop':
      e.cd -= dt;
      if (e.hop > 0) { e.hop -= dt; go(e.vx, e.vy); }
      else if (e.cd <= 0) {
        e.cd = 0.9 + Math.random() * 0.6; e.hop = 0.38;
        const a = sees ? Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.5 : Math.random() * 6.28;
        e.vx = Math.cos(a) * def.spd * 2.3; e.vy = Math.sin(a) * def.spd * 2.3;
      }
      break;
    case 'crab':
      e.cd -= dt;
      if (e.st === 'charge') { const r = go(e.vx, e.vy); e.stT -= dt; if (e.stT <= 0 || r.hitX || r.hitY) { e.st = 'idle'; e.cd = 1.2; } }
      else {
        if (sees && e.cd <= 0 && (Math.abs(dx) < 0.7 || Math.abs(dy) < 0.7) && d < 5) { e.st = 'charge'; e.stT = 0.7; const a = Math.atan2(dy, dx); e.vx = Math.cos(a) * def.spd * 2.6; e.vy = Math.sin(a) * def.spd * 2.6; e.dir = a; ev(g, 'snip', { x: e.x, y: e.y }); }
        else { const a = sees ? (Math.abs(dx) > Math.abs(dy) ? Math.sign(dy) * Math.PI / 2 : (dx > 0 ? 0 : Math.PI)) : e.dir; if (!sees && Math.random() < dt * 0.6) e.dir = Math.floor(Math.random() * 4) * Math.PI / 2; const r = go(Math.cos(a) * def.spd * 0.7, Math.sin(a) * def.spd * 0.7); if (r.hitX || r.hitY) e.dir += Math.PI / 2; }
      }
      break;
    case 'bat': {
      const a = sees ? Math.atan2(dy, dx) + Math.sin(e.t * 5) * 0.9 : e.dir + Math.sin(e.t * 2);
      if (!sees && Math.random() < dt) e.dir = Math.random() * 6.28;
      go(Math.cos(a) * def.spd * (sees ? 1 : 0.5), Math.sin(a) * def.spd * (sees ? 1 : 0.5));
      break;
    }
    case 'shooter':
      e.cd -= dt;
      if (sees && e.cd <= 0) { e.cd = 2.4; const a = Math.atan2(dy, dx); for (const s of [-0.3, 0, 0.3]) foeShoot(g, e, a + s, 4.2, 'spore'); ev(g, 'puff', { x: e.x, y: e.y }); }
      break;
    case 'wisp': {
      e.cd -= dt;
      const want = sees ? (d > 4 ? 1 : d < 2.8 ? -1 : 0) : 0;
      const a = Math.atan2(dy, dx) + Math.PI / 2 * Math.sin(e.t * 0.7);
      go(Math.cos(Math.atan2(dy, dx)) * def.spd * want + Math.cos(a) * 0.6, Math.sin(Math.atan2(dy, dx)) * def.spd * want + Math.sin(a) * 0.6);
      if (sees && e.cd <= 0) { e.cd = 2.2; foeShoot(g, e, Math.atan2(dy, dx), 4.8, def.shot || 'fireorb', { r: 0.22 }); }
      break;
    }
    case 'knight':
      e.cd -= dt; e.open = e.st === 'lunge' || e.st === 'rest';
      if (e.st === 'lunge') { go(e.vx, e.vy); e.stT -= dt; if (e.stT <= 0) { e.st = 'rest'; e.stT = 0.9; } }
      else if (e.st === 'rest') { e.stT -= dt; if (e.stT <= 0) e.st = 'idle'; }
      else if (sees) {
        e.dir = Math.atan2(dy, dx);
        if (d < 2.2 && e.cd <= 0) { e.st = 'lunge'; e.stT = 0.35; e.cd = 2; e.vx = dx / d * 6; e.vy = dy / d * 6; }
        else go(dx / d * def.spd, dy / d * def.spd);
      }
      break;
    case 'gob':
      e.cd -= dt;
      if (e.st === 'lunge') { const r = go(e.vx, e.vy); e.stT -= dt; if (e.stT <= 0 || r.hitX || r.hitY) { e.st = 'idle'; e.cd = 1; } }
      else if (sees) {
        if (d < 2.6 && e.cd <= 0) { e.st = 'lunge'; e.stT = 0.3; e.vx = dx / d * 8; e.vy = dy / d * 8; }
        else go(dx / d * def.spd, dy / d * def.spd);
      } else { if (Math.random() < dt * 0.5) e.dir = Math.random() * 6.28; go(Math.cos(e.dir) * 0.8, Math.sin(e.dir) * 0.8); }
      break;
    case 'spiny':
      e.cd -= dt;
      if (sees && e.cd <= 0) { e.cd = 2.6; for (let k = 0; k < 8; k++) foeShoot(g, e, k / 8 * Math.PI * 2 + (e.alt ? Math.PI / 8 : 0), 4.2, 'needle', { r: 0.15 }); e.alt = !e.alt; ev(g, 'puff', { x: e.x, y: e.y }); }
      break;
    case 'burrow':
      e.stT -= dt;
      if (e.st === 'idle') { e.st = 'under'; e.stT = 1 + Math.random(); }
      if (e.st === 'under') {
        e.under = true;
        if (d < 10 && p.sneak <= 0 && p.stone <= 0) go(dx / d * def.spd, dy / d * def.spd);
        else { if (Math.random() < dt) e.dir = Math.random() * 6.28; go(Math.cos(e.dir), Math.sin(e.dir)); }
        if (e.stT <= 0) { if (d < 2.6) { e.st = 'rise'; e.stT = 0.65; } else e.stT = 0.3; }
      } else if (e.st === 'rise') { if (e.stT <= 0) { e.st = 'up'; e.stT = 1.8; e.under = false; ev(g, 'puff', { x: e.x, y: e.y }); } }
      else if (e.st === 'up') { e.under = false; if (sees) go(dx / d * 0.8, dy / d * 0.8); if (e.stT <= 0) { e.st = 'under'; e.stT = 2; } }
      break;
    case 'boss_crab': bossCrab(g, e, dt, dx, dy, d); break;
    case 'boss_vine': bossVine(g, e, dt, dx, dy, d); break;
    case 'boss_yeti': bossYeti(g, e, dt, dx, dy, d); break;
    case 'boss_worm': bossWorm(g, e, dt, dx, dy, d); break;
    case 'boss_golem': bossGolem(g, e, dt, dx, dy, d); break;
    case 'boss_bird': bossBird(g, e, dt, dx, dy, d); break;
    case 'boss_ari': bossAri(g, e, dt, dx, dy, d); break;
  }
  // 부딪힘
  if (e.under || e.st === 'rise') return;
  if (d < e.r + 0.3 && e.frozen <= 0 && !(def.ai === 'shooter')) hurtPlayer(g, def.dmg, e.x, e.y);
  else if (d < e.r + 0.3 && def.ai === 'shooter') hurtPlayer(g, 1, e.x, e.y);
}
function bossCrab(g, e, dt, dx, dy, d) {
  const angry = e.hp < e.max * 0.5;
  e.stT -= dt;
  const go = (vx, vy) => moveEnt(g, e, vx * dt, vy * dt, e.r, {});
  if (e.st === 'idle' || e.stT <= 0 && e.st !== 'idle') {
    const next = { idle: 'walk', walk: 'charge', charge: 'bubbles', bubbles: 'walk2', walk2: 'slam', slam: 'walk' }[e.st] || 'walk';
    e.st = next;
    e.stT = { walk: 2.2, walk2: 1.6, charge: 1.6, bubbles: 1.4, slam: 1.6 }[next] / (angry ? 1.25 : 1);
    e.fired = 0;
    if (next === 'charge') { e.tele = 0.55; }
    if (next === 'slam') { e.tele = 0.8; }
  }
  if (e.st === 'walk' || e.st === 'walk2') { const sp = e.def.spd * (angry ? 1.3 : 1); go(Math.sign(dx) * sp * Math.min(1, Math.abs(dx)), Math.sign(dy) * sp * 0.35 * Math.min(1, Math.abs(dy))); }
  else if (e.st === 'charge') {
    if (e.tele > 0) { e.tele -= dt; if (e.tele <= 0) { e.vx = dx / d * 9; e.vy = dy / d * 9; ev(g, 'snip', { x: e.x, y: e.y }); } }
    else { const r = go(e.vx, e.vy); if (r.hitX || r.hitY) { e.stT = Math.min(e.stT, 0.5); e.vx = e.vy = 0; ev(g, 'thud', { x: e.x, y: e.y }); } }
  } else if (e.st === 'bubbles') {
    const n = angry ? 3 : 2;
    while (e.fired < n && e.stT < (1.4 / (angry ? 1.25 : 1)) - e.fired * 0.4) {
      const k = angry ? 14 : 10, off = e.fired * 0.3;
      for (let i = 0; i < k; i++) foeShoot(g, e, i / k * Math.PI * 2 + off, 3.4, 'bubble', { r: 0.26, life: 4 });
      e.fired++; ev(g, 'puff', { x: e.x, y: e.y });
    }
  } else if (e.st === 'slam') {
    if (e.tele > 0) { e.tele -= dt; if (e.tele <= 0) { g.zones.push({ ring: 1, x: e.x, y: e.y, r: 0.5, max: 6, spd: 6, dmg: 2, t: 0 }); ev(g, 'thud', { x: e.x, y: e.y, big: 1 }); } }
  }
}
function bossVine(g, e, dt, dx, dy, d) {
  const angry = e.hp < e.max * 0.5;
  e.stT -= dt;
  if (e.st === 'idle' || e.stT <= 0) {
    const next = { idle: 'seeds', seeds: 'roots', roots: 'summon', summon: 'seeds2', seeds2: 'roots' }[e.st] || 'seeds';
    e.st = next; e.stT = { seeds: 2.4, seeds2: 2.4, roots: 3, summon: 1.6 }[next]; e.fired = 0;
  }
  // 천천히 따라옴 (위쪽에 머묾)
  const ty = clamp(g.p.y - 3.5, g.dun.rooms[0].y0 + 2, g.dun.rooms[0].y1 - 4);
  moveEnt(g, e, clamp(dx, -1, 1) * e.def.spd * dt, clamp(ty - e.y, -1, 1) * e.def.spd * dt, e.r, {});
  if (e.st === 'seeds' || e.st === 'seeds2') {
    const n = angry ? 4 : 3;
    while (e.fired < n && e.stT < 2.4 - e.fired * 0.55) {
      const a = Math.atan2(dy, dx), k = angry ? 7 : 5;
      for (let i = 0; i < k; i++) foeShoot(g, e, a + (i - (k - 1) / 2) * 0.22, 5, 'seed', { r: 0.2 });
      e.fired++; ev(g, 'puff', { x: e.x, y: e.y });
    }
  } else if (e.st === 'roots') {
    const n = angry ? 5 : 3;
    while (e.fired < n && e.stT < 3 - e.fired * 0.5) {
      g.zones.push({ x: g.p.x + (Math.random() - 0.5) * 0.8, y: g.p.y + (Math.random() - 0.5) * 0.8, r: 1.1, delay: 0.85, t: 0, dmg: 2, kind: 'root' });
      e.fired++;
    }
  } else if (e.st === 'summon' && !e.fired) {
    e.fired = 1;
    const alive = g.ents.filter((x) => x.type === 'gob' && !x.dead).length;
    for (let i = alive; i < (angry ? 3 : 2); i++) { const s = spawnFoe(g, 'gob', e.x + (i - 1) * 2, e.y + 2, e.room); s.summoned = 1; }
    ev(g, 'summon', { x: e.x, y: e.y });
  }
}

// ───────── 2차 보스 ─────────
function bossCycle(e, dt, order, times, angry) {
  e.stT -= dt;
  if (e.st === 'idle' || e.stT <= 0) {
    const next = order[e.st] || Object.values(order)[0];
    e.st = next; e.stT = times[next] / (angry ? 1.2 : 1); e.fired = 0; e.tele = 0;
    return true;
  }
  return false;
}
const roomR = (g) => g.dun.rooms[0];
const ringOf = (g, e, n, spd, kind, off = 0, o = {}) => { for (let i = 0; i < n; i++) foeShoot(g, e, i / n * Math.PI * 2 + off, spd, kind, o); };
function bossYeti(g, e, dt, dx, dy, d) {
  const angry = e.hp < e.max * 0.5;
  const ch = bossCycle(e, dt, { idle: 'walk', walk: 'leap', leap: 'balls', balls: 'walk2', walk2: 'icicles', icicles: 'walk' }, { walk: 1.8, walk2: 1.4, leap: 1.6, balls: 2, icicles: 2.6 }, angry);
  const go = (vx, vy) => moveEnt(g, e, vx * dt, vy * dt, e.r, {});
  if (e.st === 'walk' || e.st === 'walk2') go(dx / d * e.def.spd * (angry ? 1.3 : 1), dy / d * e.def.spd * (angry ? 1.3 : 1));
  else if (e.st === 'leap') {
    if (ch) { e.tx = g.p.x; e.ty = g.p.y; e.tele = 0.6; g.zones.push({ x: e.tx, y: e.ty, r: 1.6, delay: 0.95, t: 0, dmg: 2, kind: 'shadow' }); }
    if (e.tele > 0) { e.tele -= dt; e.hop = 1; if (e.tele <= 0) { e.vx = (e.tx - e.x) / 0.35; e.vy = (e.ty - e.y) / 0.35; e.air = 0.35; } }
    else if (e.air > 0) { e.air -= dt; go(e.vx, e.vy); e.hop = 1; if (e.air <= 0) { e.hop = 0; g.zones.push({ ring: 1, x: e.x, y: e.y, r: 0.5, max: angry ? 6 : 4.5, spd: 6, dmg: 2, t: 0 }); ev(g, 'thud', { x: e.x, y: e.y, big: 1 }); } }
  } else if (e.st === 'balls') {
    const n = angry ? 4 : 3;
    while (e.fired < n && e.stT < 2 / (angry ? 1.2 : 1) - e.fired * 0.42) { const a = Math.atan2(dy, dx); for (let k = -1; k <= 1; k++) foeShoot(g, e, a + k * 0.28, 5.2, 'snow', { r: 0.3, dmg: 2 }); e.fired++; ev(g, 'puff', { x: e.x, y: e.y }); }
  } else if (e.st === 'icicles') {
    const n = angry ? 8 : 5, R0 = roomR(g);
    while (e.fired < n && e.stT < 2.6 / (angry ? 1.2 : 1) - e.fired * 0.28) {
      const near = e.fired % 2 === 0;
      const x = near ? g.p.x + (Math.random() - 0.5) * 1.5 : R0.x0 + 1 + Math.random() * (R0.x1 - R0.x0 - 1), y = near ? g.p.y + (Math.random() - 0.5) * 1.5 : R0.y0 + 1 + Math.random() * (R0.y1 - R0.y0 - 1);
      g.zones.push({ x, y, r: 0.9, delay: 0.9, t: 0, dmg: 2, kind: 'icicle' }); e.fired++;
    }
  }
}
function bossWorm(g, e, dt, dx, dy, d) {
  const angry = e.hp < e.max * 0.5;
  const ch = bossCycle(e, dt, { idle: 'dive', dive: 'emerge', emerge: 'fan', fan: 'dive2', dive2: 'emerge2', emerge2: 'summon', summon: 'dive' }, { dive: 2, dive2: 1.6, emerge: 1.2, emerge2: 1.2, fan: 2.4, summon: 1.2 }, angry);
  if (e.st === 'dive' || e.st === 'dive2') { e.under = true; moveEnt(g, e, clamp(dx, -1, 1) * 5 * dt, clamp(dy, -1, 1) * 5 * dt, 0.4, { fly: 1 }); if (ch) ev(g, 'puff', { x: e.x, y: e.y }); }
  else if (e.st === 'emerge' || e.st === 'emerge2') {
    if (ch) { e.tx = g.p.x; e.ty = g.p.y; g.zones.push({ x: e.tx, y: e.ty, r: 1.4, delay: 0.7, t: 0, dmg: 3, kind: 'sand' }); }
    if (e.stT < 1.2 / (angry ? 1.2 : 1) - 0.7 && e.under) { e.x = e.tx; e.y = e.ty; e.under = false; ringOf(g, e, angry ? 12 : 8, 3.8, 'sand', Math.random(), { r: 0.22 }); ev(g, 'thud', { x: e.x, y: e.y, big: 1 }); }
  } else if (e.st === 'fan') {
    e.under = false;
    const n = angry ? 5 : 3;
    while (e.fired < n && e.stT < 2.4 / (angry ? 1.2 : 1) - e.fired * 0.45) { const a = Math.atan2(dy, dx), k = 7; for (let i = 0; i < k; i++) foeShoot(g, e, a + (i - 3) * 0.2 + (e.fired % 2 ? 0.1 : 0), 4.6, 'sand', { r: 0.2 }); e.fired++; }
  } else if (e.st === 'summon' && !e.fired) {
    e.fired = 1; e.under = false;
    const alive = g.ents.filter((x) => x.summoned && !x.dead).length;
    for (let i = alive; i < (angry ? 3 : 2); i++) { const s = spawnFoe(g, 'scorpion', e.x + (i - 1) * 2, e.y + 1.5, e.room); s.summoned = 1; }
    ev(g, 'summon', { x: e.x, y: e.y });
  }
}
function bossGolem(g, e, dt, dx, dy, d) {
  const angry = e.hp < e.max * 0.5;
  const ch = bossCycle(e, dt, { idle: 'walk', walk: 'slam', slam: 'spokes', spokes: 'walk2', walk2: 'meteor', meteor: 'walk' }, { walk: 2, walk2: 1.5, slam: 1.6, spokes: 3.2, meteor: 2.8 }, angry);
  const go = (vx, vy) => moveEnt(g, e, vx * dt, vy * dt, e.r, {});
  if (e.st === 'walk' || e.st === 'walk2') go(dx / d * e.def.spd, dy / d * e.def.spd);
  else if (e.st === 'slam') {
    if (ch) e.tele = 0.8;
    if (e.tele > 0) { e.tele -= dt; if (e.tele <= 0) { g.zones.push({ ring: 1, x: e.x, y: e.y, r: 0.6, max: 7, spd: 5.5, dmg: 2, t: 0 }); if (angry) g.zones.push({ ring: 1, x: e.x, y: e.y, r: -1.6, max: 7, spd: 5.5, dmg: 2, t: 0 }); ev(g, 'thud', { x: e.x, y: e.y, big: 1 }); } }
  } else if (e.st === 'spokes') {
    e.spin = (e.spin || 0) + dt * (angry ? 1.6 : 1.1);
    e.cd -= dt;
    if (e.cd <= 0) { e.cd = 0.16; const k = angry ? 5 : 4; for (let i = 0; i < k; i++) foeShoot(g, e, e.spin + i / k * Math.PI * 2, 4.4, 'ember', { r: 0.2, life: 2.4 }); }
  } else if (e.st === 'meteor') {
    const n = angry ? 9 : 6, R0 = roomR(g);
    while (e.fired < n && e.stT < 2.8 / (angry ? 1.2 : 1) - e.fired * 0.26) {
      const near = e.fired % 3 === 0;
      g.zones.push({ x: near ? g.p.x : R0.x0 + 1 + Math.random() * (R0.x1 - R0.x0 - 1), y: near ? g.p.y : R0.y0 + 1 + Math.random() * (R0.y1 - R0.y0 - 1), r: 1.2, delay: 1, t: 0, dmg: 2, kind: 'meteor' });
      e.fired++;
    }
  }
}
function bossBird(g, e, dt, dx, dy, d) {
  const angry = e.hp < e.max * 0.5, R0 = roomR(g);
  const ch = bossCycle(e, dt, { idle: 'fly', fly: 'bolts', bolts: 'feathers', feathers: 'dive', dive: 'fly' }, { fly: 1.8, bolts: 2.6, feathers: 2.2, dive: 1.8 }, angry);
  e.fly = 1;
  const go = (vx, vy) => moveEnt(g, e, vx * dt, vy * dt, e.r, { fly: 1 });
  if (e.st === 'fly' || e.st === 'feathers') {
    e.ang = (e.ang || 0) + dt * 1.2;
    const cx = (R0.x0 + R0.x1 + 1) / 2, cy = (R0.y0 + R0.y1 + 1) / 2;
    const tx = cx + Math.cos(e.ang) * (R0.x1 - R0.x0) * 0.32, ty = cy + Math.sin(e.ang) * (R0.y1 - R0.y0) * 0.3;
    go(clamp(tx - e.x, -1, 1) * 4, clamp(ty - e.y, -1, 1) * 4);
    if (e.st === 'feathers') { const n = angry ? 4 : 3; while (e.fired < n && e.stT < 2.2 / (angry ? 1.2 : 1) - e.fired * 0.5) { const a = Math.atan2(dy, dx); for (let i = -2; i <= 2; i++) foeShoot(g, e, a + i * 0.17, 5.6, 'feather', { r: 0.18 }); e.fired++; ev(g, 'puff', { x: e.x, y: e.y }); } }
  } else if (e.st === 'bolts') {
    const n = angry ? 5 : 3;
    while (e.fired < n && e.stT < 2.6 / (angry ? 1.2 : 1) - e.fired * 0.5) {
      const row = e.fired % 2 === 0, px = Math.floor(g.p.x), py = Math.floor(g.p.y);
      const rect = row ? [R0.x0, py - 0.1, R0.x1 + 1, py + 1.1] : [px - 0.1, R0.y0, px + 1.1, R0.y1 + 1];
      g.zones.push({ x: (rect[0] + rect[2]) / 2, y: (rect[1] + rect[3]) / 2, rect, delay: 0.9, t: 0, dmg: 2, kind: 'bolt' });
      e.fired++;
    }
  } else if (e.st === 'dive') {
    if (ch) { e.tele = 0.6; e.tx = g.p.x; e.ty = g.p.y; }
    if (e.tele > 0) { e.tele -= dt; if (e.tele <= 0) { const l = Math.hypot(e.tx - e.x, e.ty - e.y) || 1; e.vx = (e.tx - e.x) / l * 11; e.vy = (e.ty - e.y) / l * 11; ev(g, 'snip', { x: e.x, y: e.y }); } }
    else { const r = go(e.vx, e.vy); if (r.hitX || r.hitY) { e.vx = e.vy = 0; e.stT = Math.min(e.stT, 0.4); ringOf(g, e, 8, 3.6, 'feather', 0, { r: 0.16 }); } }
  }
}
function bossAri(g, e, dt, dx, dy, d) {
  const ph = e.hp > e.max * 0.66 ? 1 : e.hp > e.max * 0.33 ? 2 : 3, R0 = roomR(g);
  if (ph !== e.ph) { e.ph = ph; if (ph > 1) { e.st = 'idle'; ev(g, 'ariPhase', { ph }); say(g, ph === 2 ? '아리: 제법이네? 그럼 이건 어때!' : '아리: 싫어… 꿈이 끝나는 건 싫단 말이야!'); } }
  const sp = ph === 3 ? 1.35 : ph === 2 ? 1.15 : 1;
  const ch = bossCycle(e, dt, { idle: 'orbit', orbit: 'blink', blink: 'spiral', spiral: 'clones', clones: 'blink2', blink2: 'rain', rain: 'orbit' }, { orbit: 3, blink: 1.2, blink2: 1.2, spiral: 3, clones: 1.6, rain: 2.6 }, false);
  e.stT -= dt * (sp - 1);
  e.fly = 1;
  const go = (vx, vy) => moveEnt(g, e, vx * dt, vy * dt, e.r, { fly: 1 });
  if (e.st === 'orbit') {
    go(clamp(dx, -1, 1) * 1.6, clamp(dy - 2.5, -1, 1) * 1.6);
    e.cd -= dt;
    if (e.cd <= 0) { e.cd = 0.9 / sp; const n = 9; ringOf(g, e, n, 3.2 * sp, 'foxfire', g.t, { r: 0.24 }); ev(g, 'puff', { x: e.x, y: e.y }); }
  } else if (e.st === 'blink' || e.st === 'blink2') {
    if (ch) { e.under = true; e.tx = R0.x0 + 1.5 + Math.random() * (R0.x1 - R0.x0 - 2); e.ty = R0.y0 + 1.5 + Math.random() * Math.max(1, (R0.y1 - R0.y0) * 0.5); ev(g, 'puff', { x: e.x, y: e.y }); }
    if (e.under && e.stT < 0.6) { e.x = e.tx; e.y = e.ty; e.under = false; const a = Math.atan2(g.p.y - e.y, g.p.x - e.x); for (let i = -3; i <= 3; i++) foeShoot(g, e, a + i * 0.16, 5.5 * sp, 'foxfire', { r: 0.2 }); ev(g, 'puff', { x: e.x, y: e.y }); }
  } else if (e.st === 'spiral') {
    e.cd -= dt; e.spin = (e.spin || 0) + dt * 2.4;
    if (e.cd <= 0) { e.cd = 0.11 / sp; foeShoot(g, e, e.spin, 4 * sp, 'foxfire', { r: 0.2, life: 3 }); foeShoot(g, e, e.spin + Math.PI, 4 * sp, 'foxfire', { r: 0.2, life: 3 }); if (ph >= 2) foeShoot(g, e, -e.spin * 0.7, 3.4, 'foxfire', { r: 0.2, life: 3 }); }
  } else if (e.st === 'clones' && !e.fired) {
    e.fired = 1;
    const alive = g.ents.filter((x) => x.summoned && !x.dead).length;
    for (let i = alive; i < ph + 1; i++) { const a = i / (ph + 1) * 6.28; const s = spawnFoe(g, ph === 3 ? 'nightmare' : 'foxspirit', e.x + Math.cos(a) * 2.5, e.y + Math.sin(a) * 2, e.room); s.summoned = 1; }
    ev(g, 'summon', { x: e.x, y: e.y });
  } else if (e.st === 'rain') {
    const n = 4 + ph * 2;
    while (e.fired < n && e.stT < 2.6 - e.fired * 0.3) { g.zones.push({ x: g.p.x + (Math.random() - 0.5) * 3, y: g.p.y + (Math.random() - 0.5) * 3, r: 1, delay: 0.85, t: 0, dmg: 2, kind: 'foxrain' }); e.fired++; }
  }
}

// ───────── 2차 장치: 녹이기·수정·구출 ─────────
function melt(g, A, i) {
  const o = OBJ_LIST[A.obj[i]];
  if (!o) return;
  const x = i % A.w + 0.5, y = Math.floor(i / A.w) + 0.5;
  if (o.id === 'frozen') { A.setO(i, 0); ev(g, 'melt', { x, y }); say(g, '얼음이 사르르 녹았어요!'); rescueWorld(g, 2); return; }
  if (o.id !== 'iceblock' || g.map === 'world') return;
  A.setO(i, 0); g.dstate[g.map].melted.push(i);
  ev(g, 'melt', { x, y });
}
function checkFrozen(g, tx, ty) { // 얼음 속 친구 곁에 불을 놓으면 녹음
  const i = g.world.info.frozen, A = g.world.area;
  if (i == null || OBJ_LIST[A.obj[i]]?.id !== 'frozen') return;
  if (Math.hypot(i % WW - tx, Math.floor(i / WW) - ty) <= 2.3) melt(g, A, i);
}
function swapPosts(A) {
  const m = { [OBJ.rpost.i]: OBJ.rpost_d.i, [OBJ.rpost_d.i]: OBJ.rpost.i, [OBJ.bpost.i]: OBJ.bpost_d.i, [OBJ.bpost_d.i]: OBJ.bpost.i };
  for (let i = 0; i < A.obj.length; i++) { const v = m[A.obj[i]]; if (v) A.obj[i] = v; }
  A.ver++;
}
function toggleCS(g) {
  if (g.map === 'world' || (g.csCd || 0) > 0) return;
  g.csCd = 0.45;
  const st = g.dstate[g.map], A = g.dun.area, p = g.p;
  st.cs ^= 1; swapPosts(A);
  if (blocked(g, p.x, p.y, 0.3, { pit: 1 })) { const [nx, ny] = nearestFree(g, p.x, p.y); p.x = nx; p.y = ny; }
  ev(g, 'cs', { cs: st.cs });
}
function rescueWorld(g, slot) {
  const id = slotFriend(g, slot), f = g.friends[id];
  if (!f || f.rescued) return;
  f.rescued = true; f.pos = null;
  give(g, 'star', 1);
  ev(g, 'rescue', { id, map: 'world', how: slot === 2 ? 'ice' : 'sand' });
  ev(g, 'save');
}
export function jetOn(g, i, w) { return ((g.t + ((i % w + Math.floor(i / w)) % 2) * 1.5) % 3) < 1; }

// ───────── 던전 ─────────
export function enterDungeon(g, id, x, y) {
  if (id === 'd2' && !g.flags.templeOpen && OBJ_LIST[g.world.area.o(80, 61)]?.id === 'boulder') { say(g, '큰 바위가 입구를 막고 있어요'); return; }
  const D = makeDungeon(id), st = g.dstate[id], A = D.area;
  if (st.cs) swapPosts(A);
  for (const i of st.melted) A.obj[i] = 0;
  for (const gid of st.gates) for (const i of D.gates[gid] || []) A.obj[i] = 0;
  for (const i of st.locks) A.obj[i] = 0;
  for (const i of st.braz) A.od.set(i, 1);
  for (const i of st.levers) A.od.set(i, 1);
  for (const [ri, i] of Object.entries(D.hidden)) if (st.chests.includes(i) || st['clear' + ri]) A.obj[i] = OBJ.dchest.i;
  g.dunReturn = [x + 0.5, y + 1.5];
  g.dun = D; g.map = id;
  g.ents = []; g.drops = []; g.shots = []; g.zones = []; g.bossFight = null;
  for (const f of D.foes) if (!st['clear' + f.room]) spawnFoe(g, f.type, f.x, f.y, f.room);
  g.p.x = D.start[0] + 0.5; g.p.y = D.start[1] + 0.5; g.p.fx = 0; g.p.fy = -1;
  const first = !g.flags['entered_' + id];
  g.flags['entered_' + id] = 1;
  g.p.slide = null; g.p.jump = null; g.p.lastTi = null;
  ev(g, 'mapChange', { map: id });
  ev(g, 'banner', { text: DUNGEONS[id].n });
  if (first && id === 'd7') ev(g, 'story', { key: 'castle_in' });
}
export function leaveDungeon(g) {
  g.map = 'world'; g.dun = null; g.ents = []; g.drops = []; g.shots = []; g.zones = []; g.bossFight = null;
  g.p.x = g.dunReturn[0]; g.p.y = g.dunReturn[1];
  ev(g, 'mapChange', { map: 'world' });
  ev(g, 'save');
}
export function resetRoom(g) { // 블록 퍼즐이 막혔을 때 이 방 블록만 처음 자리로
  if (g.map === 'world') return false;
  const D = g.dun, A = D.area, ri = D.room[A.i(Math.floor(g.p.x), Math.floor(g.p.y))];
  if (ri < 0) return false;
  const r = D.rooms[ri];
  for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) {
    const i = A.i(x, y);
    if (A.obj[i] === OBJ.block.i) A.obj[i] = 0;
    if (A.base.obj[i] === OBJ.block.i) { A.obj[i] = OBJ.block.i; if (A.tile[i] !== A.base.tile[i]) A.setT(i, A.base.tile[i]); }
  }
  A.ver++;
  ev(g, 'reset');
  return true;
}
function openGate(g, gid) {
  const st = g.dstate[g.map];
  if (st.gates.includes(gid)) return;
  st.gates.push(gid);
  for (const i of g.dun.gates[gid] || []) g.dun.area.setO(i, 0);
  ev(g, 'gate');
  say(g, '어디선가 철창이 열리는 소리가 났어요');
}
function lightBrazier(g, i) {
  if (g.map === 'world') return;
  const A = g.dun.area, st = g.dstate[g.map];
  if (A.od.get(i)) return;
  A.od.set(i, 1); A.ver++; st.braz.push(i);
  ev(g, 'ignite', { x: i % A.w + 0.5, y: Math.floor(i / A.w) + 0.5 });
  const gid = g.dun.braziers[i];
  if (Object.entries(g.dun.braziers).every(([j, gg]) => gg !== gid || A.od.get(+j))) openGate(g, gid);
}
function pullLever(g, i) {
  const A = g.dun.area, st = g.dstate[g.map];
  if (A.od.get(i)) return;
  A.od.set(i, 1); A.ver++; st.levers.push(i);
  ev(g, 'lever');
  openGate(g, g.dun.levers[i]);
}
function tryPush(g, dx, dy) {
  const A = area(g), p = g.p;
  if (g.map === 'world') return;
  const bx = Math.floor(p.x + dx * 0.55), by = Math.floor(p.y + dy * 0.55);
  if (A.o(bx, by) !== OBJ.block.i) return;
  const free = (x, y) => { const t = A.t(x, y); if (A.o(x, y)) return false; if (!(t === T.DFLOOR || t === T.PIT || t === T.DICE || t === T.DLAVA)) return false; for (const e of g.ents) if (Math.floor(e.x) === x && Math.floor(e.y) === y) return false; return true; };
  let nx = bx + dx, ny = by + dy;
  if (!free(nx, ny)) return;
  A.setO(A.i(bx, by), 0);
  // 얼음 위에서는 막힐 때까지 미끄러짐
  while (A.t(nx, ny) === T.DICE && free(nx + dx, ny + dy) && !(Math.floor(p.x) === nx + dx && Math.floor(p.y) === ny + dy)) { nx += dx; ny += dy; }
  const ni = A.i(nx, ny), t = A.t(nx, ny);
  if (t === T.PIT || t === T.DLAVA) { A.setT(ni, T.DFLOOR); ev(g, 'fill', { x: nx + 0.5, y: ny + 0.5, lava: t === T.DLAVA }); }
  else A.setO(ni, OBJ.block.i);
  ev(g, 'push', { x: nx + 0.5, y: ny + 0.5, fx: bx + 0.5, fy: by + 0.5 });
  // 누름판
  const groups = {};
  for (const [j, gid] of Object.entries(g.dun.plates)) { (groups[gid] = groups[gid] || []).push(+j); }
  for (const [gid, list] of Object.entries(groups)) if (list.every((j) => A.obj[j] === OBJ.block.i)) openGate(g, gid);
}
function dungeonTick(g, dt) {
  if (g.csCd > 0) g.csCd -= dt;
  const D = g.dun, A = D.area, p = g.p, st = g.dstate[g.map];
  const i = A.i(Math.floor(p.x), Math.floor(p.y));
  const ri = D.room[i];
  if (ri >= 0) g.curRoom = ri;
  // 방 비우기
  for (const r of D.rooms) {
    const k = r.spec.kill; if (!k || st['clear' + r.ri]) continue;
    const any = g.ents.some((e) => e.room === r.ri && !e.dead);
    const had = D.foes.some((f) => f.room === r.ri);
    if (had && !any) {
      st['clear' + r.ri] = 1;
      if (k === 'chest') { A.setO(D.hidden[r.ri], OBJ.dchest.i); ev(g, 'appear', { x: D.hidden[r.ri] % A.w + 0.5, y: Math.floor(D.hidden[r.ri] / A.w) + 0.5 }); say(g, '보물 상자가 나타났어요!'); }
      else openGate(g, k);
    }
  }
  // 보스 방
  if (D.boss && ri === D.boss.room && !st.boss && !g.bossFight) {
    const r = D.rooms[ri];
    if (p.y < r.y1 - 0.8) {
      const closed = [];
      for (const [rx, ry, dir, type] of D.def.doors) if (type === 'Z') { const j = A.i(rx * 12 + 6, ry * 8); A.setO(j, OBJ.gate.i); closed.push(j); }
      const b = spawnFoe(g, D.def.boss, D.boss.x, D.boss.y, ri);
      g.bossFight = { e: b, closed };
      ev(g, 'boss', { foe: D.def.boss });
      if (D.def.boss === 'boss_ari') ev(g, 'story', { key: 'ari_fight' });
    }
  }
  // 가시·불꽃 구멍
  const up = (g.t % 2.4) < 1.2;
  if (up && A.obj[i] === OBJ.spike.i) hurtPlayer(g, 1, p.x - p.fx, p.y - p.fy);
  if (A.obj[i] === OBJ.jet.i && jetOn(g, i, A.w) && !p.jump) hurtPlayer(g, 2, p.x - p.fx, p.y - p.fy);
  // 불꽃 석상
  g.turT = (g.turT || 0) - dt;
  if (g.turT <= 0) {
    g.turT = 2.2; let any = false;
    for (const [k, [tdx, tdy]] of Object.entries(D.turrets)) { const j = +k; if (D.room[j] !== ri) continue; g.shots.push({ x: j % A.w + 0.5 + tdx * 0.6, y: Math.floor(j / A.w) + 0.5 + tdy * 0.6, vx: tdx * 5, vy: tdy * 5, r: 0.22, dmg: 2, life: 4, kind: 'ember', fly: 1 }); any = true; }
    if (any) ev(g, 'puff', {});
  }
  // 구덩이·용암
  const tt = A.tile[i];
  if ((tt === T.PIT || tt === T.DLAVA) && p.dash <= 0 && !p.jump) {
    p.hp -= tt === T.DLAVA ? 2 : 1; ev(g, tt === T.DLAVA ? 'lavaFall' : 'fall');
    const s = p.safe || D.start; p.x = s[0]; p.y = s[1]; p.iframe = 1; p.slide = null;
    if (p.hp <= 0) faint(g);
  } else if (tt === T.DFLOOR && !A.obj[i]) p.safe = [Math.floor(p.x) + 0.5, Math.floor(p.y) + 0.5];
}
function bossDown(g, e) {
  const D = g.dun, A = D.area, st = g.dstate[g.map];
  st.boss = true;
  if (g.bossFight) for (const i of g.bossFight.closed) A.setO(i, 0);
  g.bossFight = null;
  g.ents.forEach((x) => { if (x.summoned) x.dead = true; });
  g.shots = []; g.zones = [];
  if (DUNGEONS[g.map].friendSlot == null) { // 아리
    g.flags.ariBeat = 1;
    if (!g.friends.ari) g.friends.ari = Object.assign(newFriend(8), { rescued: true });
    give(g, 'star_dust', 3); give(g, 'tfeather', 2); g.p.coins += 300;
    ev(g, 'bossDown', { foe: e.type, ari: 1 });
    ev(g, 'story', { key: 'true_end' });
    return;
  }
  const ci = A.i(Math.floor(D.boss.x), Math.floor(D.boss.y));
  A.setO(ci, OBJ.cage.i);
  ev(g, 'bossDown', { foe: e.type });
}
export function slotFriend(g, slot) { return Object.keys(g.friends).find((id) => g.friends[id].slot === slot); }
function rescue(g) {
  const slot = DUNGEONS[g.map].friendSlot, id = slotFriend(g, slot), f = g.friends[id];
  if (f.rescued) return;
  f.rescued = true; f.pos = null;
  const A = g.dun.area;
  for (let i = 0; i < A.obj.length; i++) if (A.obj[i] === OBJ.cage.i) A.setO(i, 0);
  give(g, 'star', 1);
  g.dstate[g.map].done = true;
  ev(g, 'rescue', { id, map: g.map });
}

// 얼음 위 미끄러지기: 칸 가운데마다 앞이 막혔거나 얼음이 끝났는지 봄
function slideStep(g, A, dt) {
  const p = g.p, [dx, dy] = p.slide;
  let move = 8 * dt, guard = 0;
  p.walk = 1;
  while (move > 1e-6 && guard++ < 20) {
    const cx = Math.floor(p.x) + 0.5, cy = Math.floor(p.y) + 0.5;
    const ahead = dx ? (cx - p.x) * dx : (cy - p.y) * dy;
    if (ahead > 1e-6) { const s = Math.min(move, ahead); p.x += dx * s; p.y += dy * s; move -= s; continue; }
    const tx = Math.floor(p.x), ty = Math.floor(p.y);
    if (A.t(tx, ty) !== T.DICE || solidFor(g, A, tx + dx, ty + dy, { pit: 1 })) { p.x = cx; p.y = cy; p.slide = null; return; }
    const s = Math.min(move, 1 + ahead); p.x += dx * s; p.y += dy * s; move -= s;
  }
}

// ───────── 한 프레임 ─────────
// input: { mx, my (움직임 -1~1), aim:[tx,ty]? }
export function update(g, dt, input = {}) {
  g.t += dt; g.playT += dt;
  const p = g.p;
  // 시간
  if (g.map === 'world') {
    g.time += dt / DAY_LEN;
    if (g.time >= 1) { g.time -= 1; newDay(g); ev(g, 'save'); }
  }
  // 특기 쿨타임과 상태
  for (const k of Object.keys(p.skillCd)) if (p.skillCd[k] > 0) p.skillCd[k] -= dt;
  p.iframe -= dt; if (p.sneak > 0) p.sneak -= dt; if (p.stone > 0) p.stone -= dt; if (g.reveal > 0) g.reveal -= dt;
  for (const [i, s] of g.objHp) { s.t -= dt; if (s.t <= 0) g.objHp.delete(i); }
  for (const [i, s] of g.ice) {
    const left = s - dt;
    if (left <= 0) {
      g.ice.delete(i);
      const A = area(g), x = i % A.w, y = (i / A.w) | 0;
      if (Math.floor(p.x) === x && Math.floor(p.y) === y) { p.hp -= 1; ev(g, 'splash'); const s2 = nearestFree(g, p.x, p.y); p.x = s2[0]; p.y = s2[1]; if (p.hp <= 0) faint(g); }
    } else g.ice.set(i, left);
  }
  // 움직임
  let mx = input.mx || 0, my = input.my || 0;
  const ml = Math.hypot(mx, my);
  if (ml > 1) { mx /= ml; my /= ml; }
  p.walk = 0;
  const MA = area(g);
  const onIce = g.map !== 'world' && MA.t(Math.floor(p.x), Math.floor(p.y)) === T.DICE;
  if (p.kb) { p.slide = null; p.jump = null; moveEnt(g, p, p.kb.x * dt, p.kb.y * dt, 0.3, { pit: 1 }); p.kb.t -= dt; if (p.kb.t <= 0) p.kb = null; }
  else if (p.jump) {
    const J = p.jump, st = Math.min(J.left, 12 * dt);
    const r = moveEnt(g, p, J.dx * st, J.dy * st, 0.3, { pit: 1 });
    J.left -= st; p.walk = 1;
    if (J.left <= 1e-6 || r.hitX || r.hitY) p.jump = null;
  } else if (p.slide) slideStep(g, MA, dt);
  else if (onIce && p.dash <= 0 && p.stone <= 0) {
    if (ml > 0.2) {
      const dir = Math.abs(mx) > Math.abs(my) ? [Math.sign(mx), 0] : [0, Math.sign(my)];
      face(p, dir[0], dir[1]);
      const tx = Math.floor(p.x), ty = Math.floor(p.y);
      if (!solidFor(g, MA, tx + dir[0], ty + dir[1], { pit: 1 })) { p.slide = dir; if (dir[0]) p.y = ty + 0.5; else p.x = tx + 0.5; p.pushT = 0; }
      else if (p.pushDir && p.pushDir[0] === dir[0] && p.pushDir[1] === dir[1]) { p.pushT += dt; if (p.pushT > 0.28) { if (dir[0]) p.y = ty + 0.5; else p.x = tx + 0.5; tryPush(g, dir[0], dir[1]); p.pushT = 0; } }
      else { p.pushDir = dir; p.pushT = 0; }
    }
  }
  else if (p.dash > 0) {
    p.dash -= dt;
    moveEnt(g, p, p.fx * 15 * dt, p.fy * 15 * dt, 0.3, {});
    for (const e of g.ents) if (!p.dashHit.has(e) && dist2(e.x, e.y, p.x, p.y) < (e.r + 0.6) ** 2) { p.dashHit.add(e); hurtFoe(g, e, 4, p.fx, p.fy, {}); }
  } else if (p.stone <= 0 && ml > 0.08) {
    const sp = SPEED * (p.sneak > 0 ? 1.3 : 1) * (p.swing > 0 ? 0.55 : 1) * Math.min(1, ml * 1.4);
    if (!(p.swing > 0)) face(p, mx, my);
    const r = moveEnt(g, p, mx * sp * dt, my * sp * dt, 0.3, { pit: 1, assist: true });
    p.walk = 1;
    // 블록 밀기
    const dir = Math.abs(mx) > Math.abs(my) ? [Math.sign(mx), 0] : [0, Math.sign(my)];
    if ((dir[0] && r.hitX) || (dir[1] && r.hitY)) {
      if (p.pushDir && p.pushDir[0] === dir[0] && p.pushDir[1] === dir[1]) { p.pushT += dt; if (p.pushT > 0.28) { tryPush(g, dir[0], dir[1]); p.pushT = 0; } }
      else { p.pushDir = dir; p.pushT = 0; }
    } else { p.pushT = 0; p.pushDir = null; }
  }
  // 휘두르기
  if (p.swing > 0) {
    p.swing -= dt; p.swingT += dt;
    if (!p.swingHit && p.swingT >= 0.09) { p.swingHit = true; swingHit(g); }
  }
  if (p.punch > 0) {
    p.punchT -= dt;
    if (p.punchT <= 0) { p.punch--; p.punchT = 0.09; for (const e of g.ents) if (hitArc(p, e, 1.25)) hurtFoe(g, e, 2, p.fx, p.fy, {}); ev(g, 'punch'); }
  }
  if (p.orbs > 0) {
    p.orbs -= dt; p.orbT -= dt;
    if (p.orbT <= 0) { p.orbT = 0.3; for (const e of g.ents) if (!e.dead && dist2(e.x, e.y, p.x, p.y) < (1.9 + e.r) ** 2) hurtFoe(g, e, 3, e.x - p.x, e.y - p.y, {}); }
  }
  if (p.warm > 0) p.warm -= dt;
  // 구름 발판
  if (g.map !== 'world') {
    const ti = MA.i(Math.floor(p.x), Math.floor(p.y));
    if (!p.jump && ti !== p.lastTi && p.lastTi != null && g.dun.springs[ti]) {
      const [sx, sy] = g.dun.springs[ti];
      p.x = ti % MA.w + 0.5; p.y = Math.floor(ti / MA.w) + 0.5;
      p.jump = { dx: sx, dy: sy, left: 3 }; p.slide = null; face(p, sx, sy);
      ev(g, 'spring', { x: p.x, y: p.y });
    }
    p.lastTi = ti;
  }
  // 추위·더위
  const cl = climate(g); g.climate = cl;
  if (cl === 'cold' || cl === 'heat' || cl === 'lava') {
    p.envT = (p.envT || 0) + dt;
    if (p.envT >= { cold: 5, heat: 6, lava: 3.5 }[cl]) { p.envT = 0; if (!g.over) { p.hp -= 1; ev(g, 'env', { kind: cl }); if (p.hp <= 0) faint(g); } }
  } else p.envT = Math.max(0, (p.envT || 0) - dt);
  // 칸 밟기 (동굴 입구, 계단)
  const A = area(g);
  const pi = A.i(Math.floor(p.x), Math.floor(p.y)), po = OBJ_LIST[A.obj[pi]];
  if (po && po.use === 'enter' && !g.enterLock) { g.enterLock = true; enterDungeon(g, po.to, Math.floor(p.x), Math.floor(p.y)); }
  else if (po && po.use === 'exit' && !g.enterLock && g.map !== 'world') { g.enterLock = true; leaveDungeon(g); }
  else if (!po || (po.use !== 'enter' && po.use !== 'exit')) g.enterLock = false;
  // 구역 표시 / 지도 밝히기
  if (g.map === 'world') {
    g.exploreT -= dt;
    if (g.exploreT <= 0) {
      g.exploreT = 0.25;
      const px = Math.floor(p.x), py = Math.floor(p.y);
      for (let y = py - 7; y <= py + 7; y++) for (let x = px - 9; x <= px + 9; x++) if (x >= 0 && y >= 0 && x < WW && y < WH) g.explored[y * WW + x] = 1;
      const rg = g.world.region[pi];
      if (rg === REG.FOREST) g.flags.forest = 1;
      else if (rg === REG.SNOW) g.flags.snow = 1; else if (rg === REG.DESERT) g.flags.desert = 1; else if (rg === REG.VOLCANO) g.flags.volcano = 1;
    }
    updateNpcs(g, dt);
    spawnTick(g, dt);
  } else dungeonTick(g, dt);
  // 몬스터
  for (const e of g.ents) if (!e.dead) updateFoe(g, e, dt);
  g.ents = g.ents.filter((e) => !e.dead && (g.map !== 'world' || dist2(e.x, e.y, p.x, p.y) < 28 * 28));
  // 탄
  for (const s of g.shots) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    const tx = Math.floor(s.x), ty = Math.floor(s.y);
    if (s.hero) {
      for (const e of g.ents) if (!e.dead && dist2(e.x, e.y, s.x, s.y) < (e.r + s.r) ** 2) { hurtFoe(g, e, s.dmg, s.vx, s.vy, {}); s.life = 0; break; }
      const o = OBJ_LIST[A.o(tx, ty)];
      if (o && o.fire) { breakObj(g, A, tx, ty, o); s.life = 0; ev(g, 'burn', { x: tx + 0.5, y: ty + 0.5 }); }
      else if (o && o.id === 'brazier') { lightBrazier(g, A.i(tx, ty)); s.life = 0; }
      else if (o && (o.id === 'iceblock' || o.id === 'frozen')) { if (s.kind === 'fire') melt(g, A, A.i(tx, ty)); s.life = 0; }
      else if (o && o.id === 'crystal') { toggleCS(g); s.life = 0; }
      else if (o && o.solid) s.life = 0;
    } else if (dist2(p.x, p.y, s.x, s.y) < (0.28 + s.r) ** 2) { hurtPlayer(g, s.dmg, s.x - s.vx, s.y - s.vy); s.life = 0; }
    if (s.life > 0 && solidFor(g, A, tx, ty, { fly: 1 })) s.life = 0;
    if (s.life <= 0 && s.hero) ev(g, 'poof', { x: s.x, y: s.y });
  }
  g.shots = g.shots.filter((s) => s.life > 0);
  // 위험 구역 (보스)
  for (const z of g.zones) {
    z.t += dt;
    if (z.ring) { z.r += z.spd * dt; const d = Math.hypot(p.x - z.x, p.y - z.y); if (Math.abs(d - z.r) < 0.35) hurtPlayer(g, z.dmg, z.x, z.y); if (z.r > z.max) z.done = 1; }
    else if (z.t >= z.delay && !z.hit) {
      z.hit = 1; ev(g, z.kind === 'bolt' ? 'bolt' : 'root', { x: z.x, y: z.y, kind: z.kind });
      const inR = z.rect ? p.x > z.rect[0] && p.x < z.rect[2] && p.y > z.rect[1] && p.y < z.rect[3] : dist2(p.x, p.y, z.x, z.y) < z.r * z.r;
      if (inR) hurtPlayer(g, z.dmg, z.x, z.y);
      if (z.spawn && g.ents.filter((x) => x.summoned && !x.dead).length < 4) { const s = spawnFoe(g, z.spawn, z.x, z.y, g.dun ? 0 : -1); s.summoned = 1; }
    }
    if (!z.ring && z.t > z.delay + 0.5) z.done = 1;
  }
  g.zones = g.zones.filter((z) => !z.done);
  // 줍기
  for (const d of g.drops) {
    d.t += dt;
    if (d.vz || d.z > 0) { d.z += d.vz * dt; d.vz -= 18 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.z <= 0) { d.z = 0; d.vz = 0; d.vx = d.vy = 0; } }
    if (d.t < 0.35) continue;
    const dd = dist2(d.x, d.y, p.x, p.y);
    if (dd < 2.4 * 2.4 && (d.coin || d.heart || addable(g, d.id))) { const l = Math.sqrt(dd) || 1; const s = Math.min(l, 8 * dt); d.x += (p.x - d.x) / l * s; d.y += (p.y - d.y) / l * s; }
    if (dd < 0.5 * 0.5) {
      if (d.coin) { p.coins += d.coin; d.gone = 1; ev(g, 'coin', { n: d.coin }); }
      else if (d.heart) { if (p.hp < p.hearts * 2) { p.hp = Math.min(p.hearts * 2, p.hp + d.heart); d.gone = 1; ev(g, 'eat', { id: 'heart' }); } }
      else { const left = addItem(g, d.id, d.n); if (left < d.n) { ev(g, 'pick', { id: d.id, n: d.n - left }); d.n = left; if (!left) d.gone = 1; } }
    }
    if (d.t > 400) d.gone = 1;
  }
  g.drops = g.drops.filter((d) => !d.gone);
  // 할 일
  questTick(g);
  g.saveT += dt;
  if (g.saveT > 25) { g.saveT = 0; ev(g, 'save'); }
}
function addable(g, id) { const max = ITEMS[id].stack; return g.p.inv.some((s) => !s || (s[0] === id && s[1] < max)); }
function spawnTick(g, dt) {
  g.spawnT -= dt;
  if (g.spawnT > 0) return;
  g.spawnT = 1.3;
  const night = isNight(g), cap = night ? 9 : 4;
  if (g.ents.length >= cap) return;
  const A = g.world.area, p = g.p, al = g.world.info.altar;
  for (let k = 0; k < 6; k++) {
    const a = Math.random() * 6.28, r = 11 + Math.random() * 6;
    const x = Math.floor(p.x + Math.cos(a) * r), y = Math.floor(p.y + Math.sin(a) * r);
    if (!A.in(x, y) || A.solidAt(x, y) || A.obj[A.i(x, y)]) continue;
    const t = A.t(x, y);
    if (FLOOR_T.has(t) || t === T.DIRT) continue;
    if (dist2(x, y, al[0], al[1]) < 12 * 12) continue; // 마을은 안전
    const rg = g.world.region[A.i(x, y)];
    const key = REG_KEY[rg];
    if (!key) continue;
    let lit = false;
    for (let yy = y - 7; yy <= y + 7 && !lit; yy++) for (let xx = x - 7; xx <= x + 7; xx++) { const o = OBJ_LIST[A.o(xx, yy)]; if (o && o.light && dist2(xx, yy, x, y) < (o.light + 2) ** 2) { lit = true; break; } }
    if (lit) continue;
    const list = SPAWN[key][night ? 'night' : 'day'];
    const type = list[Math.floor(Math.random() * list.length)];
    if (type === 'shroom' && t !== T.FOREST) continue;
    if ((type === 'cactoid' || type === 'sandworm') && t !== T.DSAND) continue;
    spawnFoe(g, type, x + 0.5, y + 0.5);
    return;
  }
}

// ───────── 할 일 ─────────
export const QUESTS = [
  { text: '바닷가에서 재료 모으기', sub: (g) => `나뭇가지 ${Math.min(3, count(g, 'branch'))}/3 · 돌 ${Math.min(2, count(g, 'stone'))}/2 · 풀줄기 ${Math.min(2, count(g, 'fiber'))}/2`, ok: (g) => g.flags.made_stone_axe || (count(g, 'branch') >= 3 && count(g, 'stone') >= 2 && count(g, 'fiber') >= 2), hint: '바닥의 나뭇가지·조약돌·풀숲을 눌러 주워요' },
  { text: '돌도끼 만들기', sub: () => '가방 → 만들기에서', ok: (g) => g.flags.made_stone_axe, hint: '가방 버튼을 누르고 만들기 탭에서 돌도끼를 만들어요' },
  { text: '나무를 베어 작업대 놓기', sub: (g) => `통나무 ${Math.min(6, count(g, 'wood'))}/6`, ok: (g) => g.flags.placed_bench, hint: '돌도끼를 들고 나무를 여러 번 두드려요. 만든 작업대는 들고 땅을 누르면 놓여요' },
  { text: '돌곡괭이 만들기', sub: () => '바위를 캐서 돌을 모아요', ok: (g) => g.flags.made_stone_pick, hint: '돌곡괭이는 손으로 만들 수 있어요' },
  { text: '침대 만들어 놓기', sub: () => '나무 6 · 풀줄기 8 · 꽃 2 (작업대)', ok: (g) => g.flags.placed_bed, hint: '침대에서 자면 밤을 건너뛰고, 쓰러지면 침대에서 깨어나요' },
  { text: '섬 가운데 꿈의 제단 살펴보기', sub: () => '북쪽으로 가 봐요', ok: (g) => g.flags.altarSeen, hint: '꿈의 제단은 강 남쪽 들판 한가운데 있어요' },
  { text: '횃불 5개 만들기', sub: (g) => `횃불 ${Math.min(5, count(g, 'torch'))}/5`, ok: (g) => count(g, 'torch') >= 5 || g.flags.entered_d1, hint: '파도 동굴 안은 아주 어두워요' },
  { text: '파도 동굴에서 친구 구하기', sub: () => '동쪽 바위 언덕', ok: (g) => g.friends[slotFriend(g, 0)].rescued, hint: '바위 언덕 아래쪽 동굴 입구로 들어가요' },
  { text: '{0}의 집 지어 주기', who: 0, sub: () => '벽·문으로 둘러싼 방 + 침대 + 불빛 + 문패', ok: (g) => g.friends[slotFriend(g, 0)].home != null, hint: '방 안에 문패를 놓고 살펴보면 누가 살지 고를 수 있어요' },
  { text: '나무 다리로 강 건너 숲에 가기', sub: () => '작업대에서 나무 다리 만들기', ok: (g) => g.flags.forest, hint: '다리를 들고 물을 누르면 깔려요' },
  { text: '구리 곡괭이 만들기', sub: () => '숲의 구리 바위 → 화로에서 녹이기', ok: (g) => g.flags.made_copper_pick, hint: '화로는 돌 12 · 진흙 3 (진흙은 삽으로 땅을 파면 나와요)' },
  { text: '뿌리 사원에서 친구 구하기', sub: () => '숲 북쪽, 큰 바위를 부수고', ok: (g) => g.friends[slotFriend(g, 1)].rescued, hint: '구리 곡괭이로 큰 바위를 부술 수 있어요' },
  { text: '{0}의 집 지어 주기', who: 1, sub: () => '벽·문으로 둘러싼 방 + 침대 + 불빛 + 문패', ok: (g) => g.friends[slotFriend(g, 1)].home != null, hint: '방 하나에 한 친구씩 살아요' },
  { text: '별조각 두 개를 꿈의 제단에 바치기', sub: (g) => `${g.flags.stars || 0}/2`, ok: (g) => g.flags.ending, hint: '제단을 살펴봐요' },
  { text: '안개 걷힌 눈산에 가 보기', sub: () => '숲 북쪽으로', ok: (g) => g.flags.snow, hint: '눈산은 추워요! 불 곁이나 횃불을 들면 덜 추워요' },
  { text: '털 외투 만들기', sub: () => '풀줄기 10 · 젤리 4 · 날개 2 (작업대)', ok: (g) => g.flags.made_coat || count(g, 'coat'), hint: '털 외투가 가방에 있으면 눈산에서 춥지 않아요' },
  { text: '철 주괴 만들기', sub: () => '눈산의 철 바위 → 화로', ok: (g) => g.flags.made_iron || count(g, 'iron'), hint: '철 바위는 구리 곡괭이로 캘 수 있어요' },
  { text: '철 곡괭이 만들기', sub: () => '철 3 · 나무 2 (작업대)', ok: (g) => g.flags.made_iron_pick, hint: '철 곡괭이로 큰 얼음을 깰 수 있어요' },
  { text: '얼음 속 친구 구하기', sub: () => '눈산 서쪽 절벽 안', ok: (g) => g.friends[slotFriend(g, 2)].rescued, hint: '횃불을 들고 쓰거나, 곁에 모닥불을 놓아 얼음을 녹여요' },
  { text: '얼음 궁전에서 친구 구하기', sub: () => '눈산 꼭대기 동굴', ok: (g) => g.friends[slotFriend(g, 3)].rescued, hint: '빙판 위에서는 벽에 닿을 때까지 미끄러져요' },
  { text: '별조각 네 개 바치기', sub: (g) => `${g.flags.stars || 0}/4`, ok: (g) => (g.flags.stars || 0) >= 4, hint: '별조각을 모으면 제단에서 바쳐요' },
  { text: '서쪽 사막에 가 보기', sub: () => '바닷가 서쪽으로', ok: (g) => g.flags.desert, hint: '낮의 사막은 너무 더워요' },
  { text: '밀짚모자 만들기', sub: () => '풀줄기 8 · 꽃 2 · 털 2 (작업대)', ok: (g) => g.flags.made_sunhat || count(g, 'sunhat'), hint: '밀짚모자가 있으면 사막의 낮도 괜찮아요' },
  { text: '모래에 묻힌 친구 구하기', sub: () => '오벨리스크 네 개 한가운데', ok: (g) => g.friends[slotFriend(g, 4)].rescued, hint: '삽으로 가운데를 파요' },
  { text: '모래 피라미드에서 친구 구하기', sub: () => '사막 북쪽', ok: (g) => g.friends[slotFriend(g, 5)].rescued, hint: '피라미드 안은 어두워요. 횃불을 챙겨요' },
  { text: '별조각 여섯 개 바치기', sub: (g) => `${g.flags.stars || 0}/6`, ok: (g) => (g.flags.stars || 0) >= 6, hint: '제단에 바치면 동쪽 화산의 안개가 걷혀요' },
  { text: '얼음 망토 만들기', sub: () => '얼음 수정 4 · 비늘 3 · 털 2 (작업대)', ok: (g) => g.flags.made_icecloak || count(g, 'icecloak'), hint: '얼음 망토가 없으면 화산의 열기에 하트가 줄어요' },
  { text: '동쪽 화산에 가 보기', sub: () => '바닷가 동쪽으로', ok: (g) => g.flags.volcano, hint: '용암은 건널 수 없어요' },
  { text: '돌다리로 용암 건너기', sub: () => '돌 4 · 철 1 (작업대)', ok: (g) => g.flags.floor_stone_bridge, hint: '돌다리를 들고 용암을 누르면 깔려요' },
  { text: '불꽃 대장간에서 친구 구하기', sub: () => '화산 가운데, 용암 둘레 안', ok: (g) => g.friends[slotFriend(g, 6)].rescued, hint: '불꽃 석상의 불덩이를 조심해요' },
  { text: '흑요석 검 만들기', sub: () => '흑요석 4 · 금 2 · 불꽃 수정 1', ok: (g) => g.flags.made_obsidian_sword, hint: '흑요석은 철 곡괭이로 캐요' },
  { text: '별조각 일곱 개 바치기', sub: (g) => `${g.flags.stars || 0}/7`, ok: (g) => (g.flags.stars || 0) >= 7, hint: '제단 곁에 무지개 계단이 생겨요' },
  { text: '구름 정원에서 친구 구하기', sub: () => '제단 곁 무지개 계단', ok: (g) => g.friends[slotFriend(g, 7)].rescued, hint: '구름 발판을 밟으면 휙 날아가요' },
  { text: '별조각 여덟 개 바치기', sub: (g) => `${g.flags.stars || 0}/8`, ok: (g) => (g.flags.stars || 0) >= 8, hint: '마지막 별조각이에요' },
  { text: '꿈의 성에서 아리 만나기', sub: () => '제단 곁 꿈의 문', ok: (g) => g.flags.ariBeat, hint: '아리는 아주 강해요. 하트와 음식을 넉넉히!' },
  { text: '모두에게 집 지어 주기', sub: (g) => `${Object.values(g.friends).filter((f) => f.home != null).length}/${Object.keys(g.friends).length}`, ok: (g) => Object.values(g.friends).every((f) => f.home != null), hint: '아리에게도 집이 필요해요' },
  { text: '섬을 마음껏 꾸미기', sub: (g) => `하트 조각 · 보물 · 친구 부탁 ${g.flags.reqs || 0}번`, ok: () => false, hint: '묻힌 보물은 삽으로 파요. 콩이의 킁킁 탐지가 있으면 쉬워요' }
];
export function questText(g, q = QUESTS[g.quest]) {
  const who = q.who != null ? FRIENDS[slotFriend(g, q.who)].n : '';
  return q.text.replace('{0}', who);
}
function questTick(g) {
  while (g.quest < QUESTS.length - 1 && QUESTS[g.quest].ok(g)) { g.quest++; ev(g, 'quest', { n: g.quest }); }
}
export function rescuedCount(g) { return Object.entries(g.friends).filter(([id, f]) => f.rescued && id !== 'ari').length; }
export { HEROES, FRIENDS, ITEMS, OBJ, OBJ_LIST, REG, WW, WH, hash };
