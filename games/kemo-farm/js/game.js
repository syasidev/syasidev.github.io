// 케모미미 농장 일기: 농장 규칙 (노드에서도 돌아감)
import { SEASONS, DAYS_PER_SEASON, STAMINA, COLS, MAX_ROWS, START_ROWS, ROW_PRICE, CROPS, ANIMALS, HOMES, HAY_PRICE, GOODS, MACHINES, UPGRADES, VILLAGERS, levelOf } from './data.js';

export function newFarm(seed = Date.now()) {
  const S = {
    v: 1, day: 1, money: 500, earned: 0, stamina: STAMINA, rows: START_ROWS, rs: (seed >>> 0) || 7,
    plots: Array.from({ length: COLS * MAX_ROWS }, () => ({ crop: null, age: 0, water: false, ripe: false, dead: false })),
    inv: {}, seeds: { turnip: 6, carrot: 6 }, hay: 0, homes: { coop: false, barn: false }, animals: [],
    machines: {}, up: {}, orders: [], ordersDone: 0, weather: 'sun', shipped: 0, harvested: 0
  };
  newOrder(S); newOrder(S);
  return S;
}

function rnd(S) { let s = S.rs >>> 0 || 1; s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; S.rs = s; return s / 4294967296; }
const pick = (S, a) => a[Math.floor(rnd(S) * a.length)];

export const seasonOf = (S) => Math.floor((S.day - 1) / DAYS_PER_SEASON) % 4;
export const dayInSeason = (S) => ((S.day - 1) % DAYS_PER_SEASON) + 1;
export const yearOf = (S) => Math.floor((S.day - 1) / (DAYS_PER_SEASON * 4)) + 1;
export const level = (S) => levelOf(S.earned);
export const maxStamina = (S) => STAMINA + (S.up.stam1 ? 10 : 0) + (S.up.stam2 ? 15 : 0);
export const plotOpen = (S, i) => Math.floor(i / COLS) < S.rows;

// 물건 값과 이름 (작물 id, 'jam:작물', 'pickle:작물', 생산물 id)
export function itemInfo(key) {
  if (CROPS[key]) return { name: CROPS[key].name, icon: CROPS[key].icon, sell: CROPS[key].sell, kind: 'crop' };
  const [k, base] = key.split(':');
  if (k === 'jam') return { name: CROPS[base].name + ' 잼', icon: '🍯', sell: CROPS[base].sell * 2 + 30, kind: 'made' };
  if (k === 'pickle') return { name: CROPS[base].name + ' 피클', icon: '🫙', sell: CROPS[base].sell * 2 + 20, kind: 'made' };
  const G = GOODS[key];
  return { name: G.name, icon: G.icon, sell: G.sell, kind: ['egg', 'duckEgg', 'milk', 'wool'].includes(key) ? 'animal' : 'made' };
}
function addInv(S, key, n = 1) { S.inv[key] = (S.inv[key] || 0) + n; if (S.inv[key] <= 0) delete S.inv[key]; }

function useStamina(S, n = 1) { if (S.stamina < n) return false; S.stamina -= n; return true; }

// 밭 누르기: 심기 / 물 주기 / 거두기 / 마른 작물 치우기
export function tapPlot(S, i, seedId) {
  if (!plotOpen(S, i)) return { r: 'locked' };
  const p = S.plots[i];
  if (p.dead) { if (!useStamina(S)) return { r: 'tired' }; Object.assign(p, { crop: null, age: 0, ripe: false, dead: false }); return { r: 'clear' }; }
  if (p.crop && p.ripe) {
    if (!useStamina(S)) return { r: 'tired' };
    const C = CROPS[p.crop], got = p.crop;
    addInv(S, got, 1); S.harvested++;
    if (C.regrow) { p.ripe = false; p.age = C.days - C.regrow; }
    else Object.assign(p, { crop: null, age: 0, ripe: false, water: p.water });
    return { r: 'harvest', item: got };
  }
  if (p.crop) {
    if (p.water) return { r: 'wet' };
    if (!useStamina(S)) return { r: 'tired' };
    p.water = true;
    if (S.up.can) for (const j of [i - 1, i + 1]) if (j >= 0 && Math.floor(j / COLS) === Math.floor(i / COLS) && plotOpen(S, j) && S.plots[j].crop && !S.plots[j].dead) S.plots[j].water = true;
    return { r: 'water' };
  }
  // 빈 밭: 심기
  if (!seedId || !S.seeds[seedId]) return { r: 'noseed' };
  const C = CROPS[seedId];
  if (!C.s.includes(seasonOf(S))) return { r: 'season' };
  if (!useStamina(S)) return { r: 'tired' };
  S.seeds[seedId]--; if (!S.seeds[seedId]) delete S.seeds[seedId];
  Object.assign(p, { crop: seedId, age: 0, ripe: false, dead: false, water: p.water || S.weather !== 'sun' });
  return { r: 'plant', crop: seedId };
}

// ───────────── 사고팔기 ─────────────
function pay(S, n) { if (S.money < n) return false; S.money -= n; return true; }
export function buySeed(S, id, n) { const c = CROPS[id].seed * n; if (!pay(S, c)) return false; S.seeds[id] = (S.seeds[id] || 0) + n; return true; }
export function buyRow(S) { if (S.rows >= MAX_ROWS) return false; if (!pay(S, ROW_PRICE[S.rows])) return false; S.rows++; return true; }
export function buyHome(S, h) { if (S.homes[h] || !pay(S, HOMES[h].price)) return false; S.homes[h] = true; return true; }
export function homeCount(S, h) { return S.animals.filter((a) => ANIMALS[a.type].home === h).length; }
export function buyAnimal(S, type, name) {
  const A = ANIMALS[type];
  if (!S.homes[A.home] || homeCount(S, A.home) >= HOMES[A.home].cap) return false;
  if (!pay(S, A.price)) return false;
  S.animals.push({ type, name: name || A.name, cnt: 0, ready: false, love: 0, hungry: false });
  return true;
}
export function buyHay(S, n) { if (!pay(S, HAY_PRICE * n)) return false; S.hay += n; return true; }
export function buyMachine(S, id) { if (S.machines[id] || !pay(S, MACHINES[id].price)) return false; S.machines[id] = { input: null, left: 0, out: null }; return true; }
export function buyUpgrade(S, id) { const U = UPGRADES.find((u) => u.id === id); if (S.up[id] || !pay(S, U.price)) return false; S.up[id] = true; if (id.startsWith('stam')) S.stamina += id === 'stam1' ? 10 : 15; return true; }

export function sell(S, key, n) {
  n = Math.min(n, S.inv[key] || 0); if (n <= 0) return 0;
  const v = itemInfo(key).sell * n;
  addInv(S, key, -n); S.money += v; S.earned += v; S.shipped += n;
  return v;
}

// 동물 돌보기: 생산물 줍기 (기력 1)
export function collectAnimal(S, ai) {
  const a = S.animals[ai];
  if (!a) return { r: 'none' };
  if (!a.ready) { a.petToday = true; return { r: 'pet' }; }
  if (!useStamina(S)) return { r: 'tired' };
  a.ready = false; a.love = Math.min(10, a.love + 1);
  const prod = ANIMALS[a.type].product;
  // 정을 많이 준 동물은 가끔 두 개
  const n = a.love >= 6 && rnd(S) < 0.3 ? 2 : 1;
  addInv(S, prod, n);
  return { r: 'collect', item: prod, n };
}

// 기계
export function machineInputs(S, mid) {
  const keys = Object.keys(S.inv);
  if (mid === 'jamPot') return keys.filter((k) => CROPS[k]);
  if (mid === 'cheese') return keys.filter((k) => k === 'milk' || k === 'egg' || k === 'duckEgg');
  if (mid === 'loom') return keys.filter((k) => k === 'wool');
  return [];
}
export function machineOut(mid, key) {
  if (mid === 'jamPot') return (CROPS[key].fruit ? 'jam:' : 'pickle:') + key;
  if (mid === 'cheese') return key === 'milk' ? 'cheese' : 'mayo';
  if (mid === 'loom') return 'cloth';
}
export function machinePut(S, mid, key) {
  const M = S.machines[mid];
  if (!M || M.input || M.out || !S.inv[key]) return false;
  addInv(S, key, -1); M.input = key; M.left = MACHINES[mid].days; return true;
}
export function machineTake(S, mid) {
  const M = S.machines[mid];
  if (!M || !M.out) return null;
  const o = M.out; addInv(S, o, 1); M.out = null; return o;
}

// ───────────── 주문 ─────────────
function availableItems(S) {
  const lv = level(S), se = seasonOf(S), out = [];
  for (const id in CROPS) if (CROPS[id].lv <= lv && CROPS[id].s.includes(se)) out.push(id);
  for (const a of S.animals) { const p = ANIMALS[a.type].product; if (!out.includes(p)) out.push(p); }
  if (S.machines.jamPot && out.length) { const c = out.find((k) => CROPS[k] && CROPS[k].fruit); if (c) out.push('jam:' + c); }
  if (S.machines.cheese && S.animals.some((a) => a.type === 'cow')) out.push('cheese');
  return out;
}
export function newOrder(S) {
  const items = availableItems(S);
  if (!items.length || S.orders.length >= 3) return;
  const key = pick(S, items), info = itemInfo(key);
  const n = info.sell >= 250 ? 1 + Math.floor(rnd(S) * 2) : info.sell >= 90 ? 2 + Math.floor(rnd(S) * 2) : 3 + Math.floor(rnd(S) * 4);
  const who = pick(S, VILLAGERS.filter((v) => !S.orders.some((o) => o.who === v.name)));
  S.orders.push({ who: who.name, pal: who.pal, key, n, reward: Math.round(info.sell * n * 1.6 / 10) * 10 + 30, days: 3 + Math.floor(rnd(S) * 3) });
}
export function deliver(S, oi) {
  const o = S.orders[oi];
  if (!o || (S.inv[o.key] || 0) < o.n) return 0;
  addInv(S, o.key, -o.n);
  S.money += o.reward; S.earned += o.reward; S.ordersDone++;
  S.orders.splice(oi, 1);
  return o.reward;
}

// ───────────── 하룻밤 ─────────────
export function sleep(S) {
  const rep = { grown: 0, ripe: 0, dead: 0, products: 0, hungry: 0, made: [], expired: 0, newOrders: 0, hayBought: 0 };
  const oldSeason = seasonOf(S);
  // 작물
  for (let i = 0; i < S.plots.length; i++) {
    const p = S.plots[i];
    if (!p.crop || p.dead) { p.water = false; continue; }
    if (p.water && !p.ripe) { p.age++; rep.grown++; if (p.age >= CROPS[p.crop].days) { p.ripe = true; rep.ripe++; } }
    p.water = false;
  }
  // 동물 (먹이 1개씩)
  for (const a of S.animals) {
    if (S.hay <= 0 && S.up.autoFeed && S.money >= HAY_PRICE) { S.money -= HAY_PRICE; S.hay++; rep.hayBought++; }
    if (S.hay > 0) {
      S.hay--; a.hungry = false;
      if (!a.ready) { a.cnt++; if (a.cnt >= ANIMALS[a.type].every) { a.cnt = 0; a.ready = true; rep.products++; } }
      if (a.petToday) a.love = Math.min(10, a.love + 1);
    } else { a.hungry = true; rep.hungry++; a.love = Math.max(0, a.love - 1); }
    a.petToday = false;
  }
  // 기계
  for (const mid in S.machines) {
    const M = S.machines[mid];
    if (M.input) { M.left--; if (M.left <= 0) { M.out = machineOut(mid, M.input); M.input = null; rep.made.push(M.out); } }
  }
  // 주문
  for (const o of S.orders) o.days--;
  rep.expired = S.orders.filter((o) => o.days <= 0).length;
  S.orders = S.orders.filter((o) => o.days > 0);
  S.day++;
  // 계절이 바뀌면 맞지 않는 작물은 시듦
  const se = seasonOf(S);
  if (se !== oldSeason) {
    rep.newSeason = se;
    for (const p of S.plots) if (p.crop && !p.dead && !CROPS[p.crop].s.includes(se)) { p.dead = true; p.ripe = false; rep.dead++; }
  }
  const before = S.orders.length;
  if (S.orders.length < 3 && rnd(S) < 0.6) newOrder(S);
  if (S.orders.length < 1) newOrder(S);
  rep.newOrders = S.orders.length - before;
  // 날씨
  const r = rnd(S);
  S.weather = se === 3 ? (r < 0.3 ? 'snow' : 'sun') : se === 1 ? (r < 0.18 ? 'rain' : 'sun') : (r < 0.25 ? 'rain' : 'sun');
  if (S.weather !== 'sun' || S.up.sprinkler) for (const p of S.plots) if (p.crop && !p.dead) p.water = true;
  rep.weather = S.weather;
  S.stamina = maxStamina(S);
  return rep;
}
