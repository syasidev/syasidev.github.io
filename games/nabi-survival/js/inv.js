// 가방, 장비, 장비 효과 계산
import { ITEMS } from './data.js';
import { makeItem } from './mapgen.js';

export const BASE_SLOTS = 6;
export const EQUIP_SLOTS = ['hand', 'bag', 'shoes', 'body', 'acc1', 'acc2'];

export function newRun() {
  const run = {
    v: 1,
    day: 1, explored: 0, kills: 0,
    hp: 100, hunger: 80, infection: 0,
    inv: [],
    equip: { hand: null, bag: null, shoes: null, body: null, acc1: null, acc2: null },
    place: null,
    travelSeed: (Math.random() * 4294967296) >>> 0
  };
  fitInv(run);
  addItem(run, makeItem('snack', 2));
  addItem(run, makeItem('bandage', 1));
  return run;
}

export function capacity(run) {
  const b = run.equip.bag;
  return BASE_SLOTS + (b ? ITEMS[b.id].bag || 0 : 0);
}

// inv 배열 길이를 가방 칸 수에 맞춘다 (빈칸은 null)
export function fitInv(run) {
  const cap = capacity(run);
  while (run.inv.length < cap) run.inv.push(null);
  if (run.inv.length > cap) {
    const extra = run.inv.splice(cap).filter(Boolean);
    return extra; // 넘친 물건
  }
  return [];
}

export function freeSlots(run) {
  return run.inv.filter((x) => !x).length;
}

// 가방에 넣기. 다 못 넣으면 남은 개수를 돌려준다
export function addItem(run, it) {
  const d = ITEMS[it.id];
  let n = it.n || 1;
  if (d.stack) {
    for (const s of run.inv) {
      if (s && s.id === it.id && s.n < d.stack) {
        const k = Math.min(n, d.stack - s.n);
        s.n += k; n -= k;
        if (!n) return 0;
      }
    }
  }
  for (let i = 0; i < run.inv.length && n > 0; i++) {
    if (!run.inv[i]) {
      const k = d.stack ? Math.min(n, d.stack) : 1;
      run.inv[i] = Object.assign({}, it, { n: k });
      n -= k;
    }
  }
  return n;
}

// 가방에 들어갈 수 있는 개수
export function roomFor(run, it) {
  const d = ITEMS[it.id];
  let room = 0;
  for (const s of run.inv) {
    if (!s) room += d.stack || 1;
    else if (d.stack && s.id === it.id) room += d.stack - s.n;
  }
  return room;
}

export function countOf(run, id) {
  let n = 0;
  for (const s of run.inv) if (s && s.id === id) n += s.n;
  return n;
}

export function consume(run, id, n = 1) {
  for (let i = run.inv.length - 1; i >= 0 && n > 0; i--) {
    const s = run.inv[i];
    if (s && s.id === id) {
      const k = Math.min(n, s.n);
      s.n -= k; n -= k;
      if (s.n <= 0) run.inv[i] = null;
    }
  }
  return n === 0;
}

export function removeAt(run, i, n = 1) {
  const s = run.inv[i];
  if (!s) return null;
  const k = Math.min(n, s.n);
  s.n -= k;
  if (s.n <= 0) run.inv[i] = null;
  return Object.assign({}, s, { n: k });
}

// 장착할 칸
export function slotFor(run, id) {
  const d = ITEMS[id];
  if (d.cat === 'melee' || d.cat === 'gun') return 'hand';
  if (d.cat !== 'gear') return null;
  if (d.slot === 'acc') return !run.equip.acc1 ? 'acc1' : !run.equip.acc2 ? 'acc2' : 'acc1';
  return d.slot;
}

// 가방 칸 수가 바뀐 뒤, 넘친 물건을 빈칸으로 옮긴다
function repack(run) {
  const items = run.inv.filter(Boolean);
  const cap = capacity(run);
  if (items.length > cap) return false;
  const keep = run.inv.slice(0, cap);
  const extra = run.inv.slice(cap).filter(Boolean);
  while (keep.length < cap) keep.push(null);
  run.inv = keep;
  for (const x of extra) run.inv[run.inv.indexOf(null)] = x;
  return true;
}

// 가방 i번 칸 물건 장착 (원래 있던 것은 가방으로)
export function equipFrom(run, i) {
  const it = run.inv[i];
  if (!it) return '없는 물건이에요.';
  const slot = slotFor(run, it.id);
  if (!slot) return '장착할 수 없는 물건이에요.';
  const old = run.equip[slot];
  const bagNow = run.equip.bag ? ITEMS[run.equip.bag.id].bag || 0 : 0;
  const newCap = BASE_SLOTS + (slot === 'bag' ? ITEMS[it.id].bag || 0 : bagNow);
  const after = run.inv.filter(Boolean).length - 1 + (old ? 1 : 0);
  if (after > newCap) return '가방 칸이 모자라요. 먼저 물건을 정리하세요.';
  run.inv[i] = null;
  run.equip[slot] = it;
  repack(run);
  if (old) run.inv[run.inv.indexOf(null)] = old;
  return '';
}

export function unequip(run, slot) {
  const it = run.equip[slot];
  if (!it) return '';
  const bagNow = run.equip.bag ? ITEMS[run.equip.bag.id].bag || 0 : 0;
  const newCap = BASE_SLOTS + (slot === 'bag' ? 0 : bagNow);
  if (run.inv.filter(Boolean).length + 1 > newCap) return slot === 'bag' ? '가방을 벗으면 물건이 넘쳐요.' : '가방에 자리가 없어요.';
  run.equip[slot] = null;
  repack(run);
  run.inv[run.inv.indexOf(null)] = it;
  return '';
}

// 장비 효과 합계
export function stats(run) {
  const s = { speed: 0, armor: 0, infRes: 0, vision: 0, search: 0, silence: 0, quiet: 0, luck: 0, travel: 0 };
  for (const k of EQUIP_SLOTS) {
    const it = run.equip[k];
    if (!it || k === 'hand') continue;
    const d = ITEMS[it.id];
    for (const f in s) if (d[f]) s[f] += d[f];
  }
  s.armor = Math.min(0.7, s.armor);
  s.infRes = Math.min(0.9, s.infRes);
  return s;
}
