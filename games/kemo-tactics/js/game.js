// 케모미미 별의 기사단: 전투 규칙 (화면과 상관없이 노드에서도 돌아감)
import { TERRAIN, MOVE_I, ITEMS, CLASSES, FRIENDS, FOES, STATS, CAP, TRIANGLE, SKILLS, isWeapon, SUPPORT_RANK } from './data.js';

// ───────── 난수 (전투 상태에 들어 있어서 이어 하기도 같은 결과) ─────────
export function rnd(b) {
  let t = (b.seed = (b.seed + 0x6D2B79F5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const r100 = (b) => Math.floor(rnd(b) * 100);

// ───────── 지도 ─────────
export const tAt = (b, x, y) => (x < 0 || y < 0 || x >= b.w || y >= b.h) ? '#' : b.t[y * b.w + x];
export const terr = (b, x, y) => TERRAIN[tAt(b, x, y)] || TERRAIN['.'];
export const setT = (b, x, y, c) => { b.t[y * b.w + x] = c; };
export const unitAt = (b, x, y) => b.units.find((u) => u.alive && u.x === x && u.y === y);
export const foeSide = (t) => (t === 'e' ? ['p', 'g'] : ['e']);
export const allied = (a, c) => (a === 'e') === (c === 'e');
export const cls = (u) => CLASSES[u.cls];
export const isLord = (u) => u.id === 'miyu';
export const name = (u) => u.name || (u.id && FRIENDS[u.id] ? FRIENDS[u.id].n : cls(u).n);
export const hasSkill = (u, s) => cls(u).skill === s || (u.skills && u.skills.includes(s));
export const mov = (u) => cls(u).mov + (u.st.mov || 0);
export const mvType = (u) => MOVE_I[cls(u).mv];
export function cost(b, u, x, y) {
  const c = terr(b, x, y).c[mvType(u)];
  return c || Infinity;
}

// 갈 수 있는 칸 (다익스트라). 같은 편은 지나가고, 상대 편은 막힘. 결과: Map(i → {c, p})
export function reach(b, u, o = {}) {
  const M = o.mov != null ? o.mov : mov(u);
  const out = new Map(), start = u.y * b.w + u.x;
  out.set(start, { c: 0, p: -1 });
  const q = [[0, start]];
  while (q.length) {
    q.sort((a, c) => a[0] - c[0]);
    const [c0, i] = q.shift();
    if (out.get(i).c < c0) continue;
    const x = i % b.w, y = (i / b.w) | 0;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= b.w || ny >= b.h) continue;
      const k = cost(b, u, nx, ny);
      if (k === Infinity) continue;
      const nc = c0 + k;
      if (nc > M) continue;
      const v = unitAt(b, nx, ny);
      if (v && !allied(v.team, u.team) && !o.ghost) continue;
      const ni = ny * b.w + nx;
      const old = out.get(ni);
      if (!old || old.c > nc) { out.set(ni, { c: nc, p: i }); q.push([nc, ni]); }
    }
  }
  return out;
}
export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const dist = (a, c) => Math.abs(a.x - c.x) + Math.abs(a.y - c.y);
// 멈출 수 있는 칸만 (다른 유닛이 없는 곳)
export function stops(b, u, R = reach(b, u)) {
  const out = [];
  for (const i of R.keys()) {
    const x = i % b.w, y = (i / b.w) | 0, v = unitAt(b, x, y);
    if (!v || v === u) out.push(i);
  }
  return out;
}
export function pathTo(b, R, i) {
  const out = [];
  while (i !== -1 && i != null) { out.unshift([i % b.w, (i / b.w) | 0]); const n = R.get(i); i = n ? n.p : -1; }
  return out;
}

// ───────── 무기 ─────────
export function canUse(u, it) {
  if (!it) return false;
  if (it.own && it.own !== u.id) return false;
  if (it.npc) return !!cls(u).foe;
  if (it.t === 'beast') return cls(u).w.includes('beast');
  return cls(u).w.includes(it.t);
}
export const usesLeft = (u, it) => it.uses == null ? Infinity : it.uses - ((u.used || {})[it.id] || 0);
export function weapons(u) {
  return u.items.map((s) => ITEMS[s.id]).filter((it) => isWeapon(it) && canUse(u, it) && usesLeft(u, it) > 0);
}
export function staves(u) { return u.items.map((s) => ITEMS[s.id]).filter((it) => it && it.t === 'staff' && canUse(u, it) && usesLeft(u, it) > 0); }
export const equipped = (u) => weapons(u)[0] || null;
export function rngOf(u, it) {
  let [a, c] = it.rng;
  if (it.t === 'bow' && cls(u).rng) c += cls(u).rng;
  return [a, c];
}
export function inRange(u, it, d) { const [a, c] = rngOf(u, it); return d >= a && d <= c; }
// 무기를 앞으로 (장비)
export function equip(u, id) {
  const k = u.items.findIndex((s) => s.id === id);
  if (k > 0) { const [s] = u.items.splice(k, 1); u.items.unshift(s); }
}

// ───────── 능력치 ─────────
export function capOf(u, s) {
  const c = CAP[cls(u).tier || 1];
  return c[s] != null ? c[s] : c.other;
}
// 2칸 안의 미유(리더십), 3칸 안 지원 친구
function aura(b, u) {
  let hit = 0, av = 0, crit = 0;
  if (u.team !== 'e') {
    for (const v of b.units) {
      if (!v.alive || v === u || v.team !== u.team) continue;
      const d = dist(u, v);
      if (hasSkill(v, 'lead') && d <= 2) { hit += 10; av += 10; }
      if (d <= 3 && u.id && v.id && b.sup) {
        const r = supRank(b.sup[supKey(u.id, v.id)] || 0);
        if (r) { hit += 5 * r; av += 5 * r; crit += 3 * r; }
      }
    }
  }
  return { hit, av, crit };
}
export const supKey = (a, c) => [a, c].sort().join('|');
export function supRank(p) { let r = 0; for (let k = 1; k < SUPPORT_RANK.length; k++) if (p >= SUPPORT_RANK[k]) r = k; return r; }

function triangle(w, v) {
  if (!w || !v) return 0;
  const a = w.t === 'dagger' ? 'sword' : w.t, c = v.t === 'dagger' ? 'sword' : v.t;
  if (TRIANGLE[a] === c) return 1;
  if (TRIANGLE[c] === a) return -1;
  return 0;
}
export function tags(u) { return cls(u).tags || []; }

// 한쪽 공격 수치
function side(b, a, d, w, wd, ax, ay, dx, dy) {
  if (!w) return null;
  const tri = triangle(w, wd);
  const eff = w.eff && tags(d).includes(w.eff) ? 3 : 1;
  const T = terr(b, dx, dy), flyD = cls(d).mv === 'fly';
  let atk = (w.mag ? a.st.mag : a.st.str) + w.mt * eff + tri;
  if (w.mag && hasSkill(a, 'burn') && '.Tb'.includes(tAt(b, dx, dy))) atk += 3;
  let dfn = (w.mag ? d.st.res : d.st.def) + (flyD ? 0 : T.def);
  for (const s of d.items) { const it = ITEMS[s.id]; if (it && canUse(d, it)) { if (!w.mag && it.def && it === (equipped(d))) dfn += it.def; if (w.mag && it.res && it === equipped(d)) dfn += it.res; } }
  const dmg = Math.max(0, atk - dfn);
  const A = aura(b, a), D = aura(b, d);
  let hit = w.hit + a.st.skl * 2 + Math.floor(a.st.lck / 2) + tri * 15 + A.hit + (hasSkill(a, 'sharp') ? 15 : 0) - (hasSkill(d, 'charm') ? 20 : 0);
  let av = a.st && (d.st.spd * 2 + d.st.lck + (flyD ? 0 : T.av) + D.av + (hasSkill(d, 'evade') ? 15 : 0));
  hit = Math.max(0, Math.min(100, hit - av));
  let crit = (w.crit || 0) + Math.floor(a.st.skl / 2) + A.crit + (hasSkill(a, 'sharp') ? 5 : 0) - d.st.lck;
  if (a.boss) crit += 0;
  crit = Math.max(0, Math.min(100, crit));
  return { dmg, hit, crit, eff: eff > 1, tri };
}
// 전투 예상: a가 (ax,ay)에서 무기 w로 d를 공격
export function forecast(b, a, d, w, ax = a.x, ay = a.y) {
  const dd = Math.abs(ax - d.x) + Math.abs(ay - d.y);
  const wd = equipped(d);
  const counter = wd && inRange(d, wd, dd) ? wd : null;
  const A = side(b, a, d, w, wd, ax, ay, d.x, d.y);
  const D = counter ? side(b, d, a, counter, w, d.x, d.y, ax, ay) : null;
  A.n = a.st.spd - d.st.spd >= 4 ? 2 : 1;
  if (D) D.n = d.st.spd - a.st.spd >= 4 ? 2 : 1;
  return { a: A, d: D, w, wd: counter, dist: dd };
}

// ───────── 전투 실행 ─────────
// 결과: { strikes: [{by:'a'|'d', hit, crit, dmg}], ... } 그리고 상태 바뀜, 이벤트는 b.ev
export function fight(b, a, d, w) {
  equip(a, w.id);
  const f = forecast(b, a, d, w);
  const strikes = [];
  const order = [['a', a, d, f.a]];
  if (f.d) order.push(['d', d, a, f.d]);
  if (f.a.n > 1) order.push(['a', a, d, f.a]);
  if (f.d && f.d.n > 1) order.push(['d', d, a, f.d]);
  if (w.uses) a.used = Object.assign(a.used || {}, { [w.id]: ((a.used || {})[w.id] || 0) + 1 });
  const dealt = { a: 0, d: 0 }, hitAny = { a: false, d: false };
  for (const [by, x, y, s] of order) {
    if (!x.alive || !y.alive) break;
    const ww = by === 'a' ? w : f.wd;
    if (ww.uses && by === 'd') { if (usesLeft(x, ww) <= 0) continue; }
    const roll = (r100(b) + r100(b)) / 2; // 두 번 굴려 평균 (보이는 명중률에 가깝게 느껴짐)
    const hit = roll < s.hit;
    let crit = false, dmg = 0;
    if (hit) {
      crit = r100(b) < s.crit;
      dmg = s.dmg * (crit ? 3 : 1);
      if (dmg >= y.hp && hasSkill(y, 'endure') && !y.endured && y.team !== 'e') { dmg = y.hp - 1; y.endured = 1; b.ev.push({ type: 'endure', uid: y.uid }); }
      y.hp = Math.max(0, y.hp - dmg);
      dealt[by] += dmg; hitAny[by] = true;
      if (ww.drain && x.hp > 0) x.hp = Math.min(x.st.hp, x.hp + ww.drain);
      if (y.hp <= 0) y.alive = false;
    }
    strikes.push({ by, hit, crit, dmg, hp: y.hp });
  }
  const res = { strikes, a: a.uid, d: d.uid, w: w.id, wd: f.wd && f.wd.id };
  // 경험치
  for (const [x, y, by] of [[a, d, 'a'], [d, a, 'd']]) {
    if (!x.alive || x.team !== 'p' || !x.id) continue;
    let e = 1;
    if (hitAny[by] || by === 'a') e = expHit(x, y);
    if (!y.alive) e = expKill(x, y);
    res['exp_' + by] = gainExp(b, x, e);
  }
  for (const [x, y] of [[a, d], [d, a]]) if (!y.alive) onDeath(b, y, x);
  b.ev.push({ type: 'fight', res });
  return res;
}
export const lvE = (u) => u.lv + ((cls(u).tier || 1) === 2 && !cls(u).foe && u.id !== 'ari' ? 20 : 0) + (u.id === 'ari' ? 20 : 0);
const lvF = (u) => (u.team === 'e' ? u.lv : lvE(u));
export function expHit(x, y) { return Math.max(1, Math.floor((31 + lvF(y) - lvE(x)) / 3)); }
export function expKill(x, y) { return Math.max(4, Math.min(100, expHit(x, y) + Math.max(0, (lvF(y) - lvE(x)) * 3 + 20) + (y.boss ? 40 : 0))); }

// 경험치와 레벨업 (b.ev에 levelup 이벤트)
export function gainExp(b, u, n) {
  if (u.team !== 'p' || !u.id) return null;
  if (u.lv >= 20) return null;
  n = Math.round(n * (b.expMul || 1));
  const before = u.exp;
  u.exp += n;
  let ups = null;
  while (u.exp >= 100 && u.lv < 20) { u.exp -= 100; ups = levelUp(b, u); }
  if (u.lv >= 20) u.exp = 0;
  return { from: before, gain: n, ups, lv: u.lv };
}
export function levelUp(b, u) {
  const F = FRIENDS[u.id], g = F.g;
  u.lv++;
  let ups = {}, tries = 0;
  do {
    ups = {};
    for (const s of STATS) {
      if (u.st[s] >= capOf(u, s)) continue;
      let p = g[s];
      while (p > 0) { if (r100(b) < Math.min(100, p)) ups[s] = (ups[s] || 0) + 1; p -= 100; }
    }
  } while (Object.keys(ups).length < 2 && ++tries < 4);
  for (const s in ups) { const v = Math.min(capOf(u, s), u.st[s] + ups[s]); ups[s] = v - u.st[s]; u.st[s] = v; if (s === 'hp') u.hp += ups[s]; }
  b.ev.push({ type: 'levelup', uid: u.uid, ups, lv: u.lv });
  return ups;
}

function onDeath(b, y, by) {
  b.ev.push({ type: 'dead', uid: y.uid, by: by.uid });
  if (y.team === 'e') { b.kills++; if (by.team === 'p') by.kills = (by.kills || 0) + 1; }
  if (y.drop && by.team === 'p') { give(b, by, y.drop); y.drop = null; }
  if (y.team === 'e' && y.gold) { b.gold += y.gold; b.ev.push({ type: 'gold', n: y.gold, uid: y.uid }); }
}
export function give(b, u, id, n) {
  const it = ITEMS[id];
  const s = { id, n: n || it.n0 || 1 };
  if (u && u.items.length < 5) { u.items.push(s); b.ev.push({ type: 'got', id, uid: u.uid }); }
  else { b.sent.push(s); b.ev.push({ type: 'got', id, uid: u && u.uid, sent: 1 }); }
}

// ───────── 행동 ─────────
export function moveUnit(b, u, x, y) {
  u.fromX = u.x; u.fromY = u.y;
  u.x = x; u.y = y; u.moved = true;
}
export function undoMove(b, u) { if (u.fromX != null) { u.x = u.fromX; u.y = u.fromY; } u.moved = false; u.fromX = null; }
export function finish(b, u) {
  u.acted = true; u.fromX = null;
  checkEnd(b);
}
export function healAmt(u, it) { return it.heal + Math.floor(u.st.mag / (it.area ? 2 : 1)) + (hasSkill(u, 'care') ? 5 : 0); }
export function staffTargets(b, u, it, x = u.x, y = u.y) {
  const out = [];
  for (const v of b.units) {
    if (!v.alive || !allied(v.team, u.team) || v === u) continue;
    if (v.hp >= v.st.hp) continue;
    const d = Math.abs(v.x - x) + Math.abs(v.y - y);
    if (it.area ? d <= it.area : (d >= it.rng[0] && d <= Math.max(it.rng[1], it.id === 'physic' ? Math.max(1, Math.floor(u.st.mag / 2)) : 0))) out.push(v);
  }
  return out;
}
export function useStaff(b, u, it, target) {
  const list = it.area ? staffTargets(b, u, it) : [target];
  const amt = healAmt(u, it);
  for (const v of list) { const h = Math.min(amt, v.st.hp - v.hp); v.hp += h; b.ev.push({ type: 'heal', uid: v.uid, n: h }); }
  if (it.uses) u.used = Object.assign(u.used || {}, { [it.id]: ((u.used || {})[it.id] || 0) + 1 });
  if (u.team === 'p') gainExp(b, u, 12 + (it.area ? 8 : 0) + (it.lv || 1) * 3);
  finish(b, u);
}
export function useItem(b, u, k) {
  const s = u.items[k], it = ITEMS[s.id];
  if (it.use === 'heal') { const h = Math.min(it.amt, u.st.hp - u.hp); u.hp += h; b.ev.push({ type: 'heal', uid: u.uid, n: h }); }
  else if (it.use === 'boost') { boost(u, it); b.ev.push({ type: 'boost', uid: u.uid, id: it.id }); }
  else return false;
  if (--s.n <= 0) u.items.splice(k, 1);
  finish(b, u);
  return true;
}
export function boost(u, it) {
  if (it.st === 'mov') u.st.mov = (u.st.mov || 0) + it.amt;
  else { u.st[it.st] += it.amt; if (it.st === 'hp') u.hp += it.amt; }
}
export function danceTargets(b, u) { return b.units.filter((v) => v.alive && v.team === u.team && v !== u && v.acted && dist(u, v) === 1 && !hasSkill(v, 'dance')); }
export function dance(b, u, v) {
  v.acted = false; v.moved = false; v.canto = 0;
  b.ev.push({ type: 'dance', uid: u.uid, to: v.uid });
  gainExp(b, u, 12);
  finish(b, u);
}
export function stealTargets(b, u) {
  if (!hasSkill(u, 'steal')) return [];
  return b.units.filter((v) => v.alive && v.team === 'e' && dist(u, v) === 1 && v.st.spd < u.st.spd && stealable(v).length);
}
export function stealable(v) { const eq = equipped(v); return v.items.map((s, k) => k).filter((k) => { const it = ITEMS[v.items[k].id]; return it && !it.npc && it !== eq; }); }
export function steal(b, u, v) {
  const k = stealable(v)[0];
  const [s] = v.items.splice(k, 1);
  if (v.drop === s.id) v.drop = null;
  give(b, u, s.id, s.n);
  gainExp(b, u, 10);
  finish(b, u);
}
// 문·상자
export function canOpen(b, u, x, y) { return hasSkill(u, 'steal') || u.items.some((s) => s.id === 'key'); }
export function doorsNear(b, u) { return DIRS.map(([dx, dy]) => [u.x + dx, u.y + dy]).filter(([x, y]) => terr(b, x, y).door); }
export function openDoor(b, u, x, y) {
  useKey(u);
  setT(b, x, y, 'f');
  b.ev.push({ type: 'door', x, y });
  finish(b, u);
}
function useKey(u) {
  if (hasSkill(u, 'steal')) return;
  const k = u.items.findIndex((s) => s.id === 'key');
  if (k >= 0 && --u.items[k].n <= 0) u.items.splice(k, 1);
}
export function openChest(b, u) {
  useKey(u);
  const key = u.x + ',' + u.y, ch = b.chests[key];
  setT(b, u.x, u.y, 'f');
  delete b.chests[key];
  if (ch) loot(b, u, ch);
  finish(b, u);
}
export function visit(b, u) {
  const key = u.x + ',' + u.y, v = b.villages[key];
  b.visited[key] = 1;
  if (v) loot(b, u, v);
  if (v && v.say) b.ev.push({ type: 'say', key: v.say, uid: u.uid });
  finish(b, u);
}
function loot(b, u, v) {
  if (v.gold) { b.gold += v.gold; b.ev.push({ type: 'gold', n: v.gold, uid: u.uid }); }
  if (v.item) give(b, u, v.item);
}
export function talkTargets(b, u) {
  return (b.talks || []).filter((t) => !t.done && (t.a === u.id || (t.a === '*' && u.team === 'p')) && b.units.some((v) => v.alive && v !== u && (v.id === t.b || v.uid === t.bu) && dist(u, v) === 1));
}
export function doTalk(b, u, t) {
  t.done = 1;
  const v = b.units.find((w) => w.alive && (w.id === t.b || w.uid === t.bu));
  if (t.recruit && v) {
    if (FRIENDS[v.id] && v.cls !== FRIENDS[v.id].cls) { const r = newRec(v.id); v.cls = r.cls; v.lv = r.lv; v.exp = 0; v.st = r.st; v.hp = r.st.hp; v.items = r.items; v.name = null; }
    v.team = 'p'; v.acted = true; v.ai = null; v.boss = false; v.uid = 'p_' + v.id; b.joined.push(v.id);
  }
  b.ev.push({ type: 'talk', key: t.lines, uid: u.uid, to: v && v.uid });
  finish(b, u);
}
export function canSeize(b, u) { return b.goal.type === 'seize' && isLord(u) && terr(b, u.x, u.y).seize; }
export function canEscape(b, u) { return b.goal.type === 'escape' && terr(b, u.x, u.y).exit; }
export function escape(b, u) {
  u.alive = false; u.escaped = true;
  b.ev.push({ type: 'escape', uid: u.uid });
  if (isLord(u)) { b.result = 'win'; b.ev.push({ type: 'win' }); }
  else finish(b, u);
}
export function seize(b, u) { b.result = 'win'; b.ev.push({ type: 'win', seize: 1 }); }
export function trade(u, ku, v, kv) {
  const a = ku != null ? u.items[ku] : null, c = kv != null ? v.items[kv] : null;
  if (a && !c && v.items.length >= 5) return false;
  if (c && !a && u.items.length >= 5) return false;
  if (a) u.items.splice(ku, 1, ...(c ? [c] : []));
  else if (c) u.items.push(c);
  if (c) v.items.splice(kv, 1, ...(a ? [a] : []));
  else if (a) v.items.push(a);
  return true;
}

// 공격할 수 있는 상대 (지금 칸에서)
export function targets(b, u, w, x = u.x, y = u.y) {
  return b.units.filter((v) => v.alive && !allied(v.team, u.team) && inRange(u, w, Math.abs(v.x - x) + Math.abs(v.y - y)));
}
export function anyTargets(b, u, x = u.x, y = u.y) { return weapons(u).some((w) => targets(b, u, w, x, y).length); }
// 위협 범위: 이동 + 무기 사거리
export function threat(b, u) {
  const out = new Set(), R = reach(b, u, { ghost: false });
  const ws = weapons(u);
  if (!ws.length) return out;
  let mx = 0, mn = 9;
  for (const w of ws) { const [a, c] = rngOf(u, w); mx = Math.max(mx, c); mn = Math.min(mn, a); }
  const moves = u.ai === 'guard' || mov(u) === 0 ? [u.y * b.w + u.x] : stops(b, u, R);
  for (const i of moves) {
    const x = i % b.w, y = (i / b.w) | 0;
    for (let dy = -mx; dy <= mx; dy++) for (let dx = -mx; dx <= mx; dx++) {
      const d = Math.abs(dx) + Math.abs(dy);
      if (d < mn || d > mx) continue;
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < b.w && ny < b.h) out.add(ny * b.w + nx);
    }
  }
  return out;
}

// ───────── 유닛 만들기 ─────────
let UID = 1;
export function friendUnit(rec, id) {
  return { uid: 'p_' + id, id, team: 'p', cls: rec.cls, lv: rec.lv, exp: rec.exp, st: Object.assign({}, rec.st), hp: rec.st.hp, items: rec.items.map((s) => ({ ...s })), alive: true, x: 0, y: 0, kills: 0 };
}
export function foeUnit(clsId, lv, x, y, o = {}, diff = 0) {
  const F = FOES[clsId], L = Math.max(1, lv + diff);
  const st = {};
  for (const s of STATS) st[s] = F.base[s] + Math.floor((F.g[s] * (L - 1)) / 100);
  if (o.boss) { st.hp += 6; st.def += 2; st.res += 2; st.skl += 2; }
  if (o.st) for (const s in o.st) st[s] += o.st[s];
  const tier = L <= 5 ? 0 : L <= 13 ? 1 : 2;
  const items = (o.items || F.w[tier]).map((id) => ({ id, n: ITEMS[id].n0 || 1 }));
  if (o.drop) items.push({ id: o.drop, n: ITEMS[o.drop].n0 || 1 });
  const team = o.team || (CLASSES[clsId].foe ? 'e' : 'g');
  return { uid: (o.uid || ('u' + (UID++))), id: o.id || null, team, cls: clsId, lv: L, exp: 0, st, hp: st.hp, items, alive: true, x, y, ai: o.ai || 'charge', boss: !!o.boss, name: o.name, drop: o.drop, gold: o.gold, group: o.group, wake: o.wake, skills: o.skills, look: o.look, kills: 0 };
}

// ───────── 전투 만들기 ─────────
// ch: 장 데이터, army: 출격할 친구 기록 [{id, rec}], o: { diff:'easy'|'normal'|'hard', sup }
export const DIFF = { easy: -2, normal: 0, hard: 3 };
export function newBattle(ch, army, o = {}) {
  UID = 1;
  const rows = ch.map, h = rows.length, w = rows[0].length;
  const b = {
    ch: ch.id, w, h, t: rows.join('').split(''), units: [], turn: 1, phase: 'p', seed: (o.seed || 12345) | 0,
    goal: Object.assign({}, ch.goal), ev: [], villages: JSON.parse(JSON.stringify(ch.villages || {})), chests: JSON.parse(JSON.stringify(ch.chests || {})), visited: {},
    reinf: JSON.parse(JSON.stringify(ch.reinf || [])), talks: JSON.parse(JSON.stringify(ch.talks || [])), joined: [], gold: 0, kills: 0, sent: [], result: null,
    sup: o.sup || {}, supGain: {}, diff: o.diff || 'normal', fog: ch.fog || 0, expMul: o.diff === 'easy' ? 1.2 : 1, events: JSON.parse(JSON.stringify(ch.events || []))
  };
  const dl = DIFF[b.diff] || 0;
  // 지도 글자 중 유닛이 서는 칸은 바닥으로
  army.forEach((a, k) => {
    const u = friendUnit(a.rec, a.id);
    const at = (ch.fixed && ch.fixed[a.id]) || ch.start[k];
    if (!at) return;
    u.x = at[0]; u.y = at[1];
    b.units.push(u);
  });
  for (const e of ch.enemies || []) b.units.push(foeUnit(e[0], e[1], e[2], e[3], e[4] || {}, (e[4] && e[4].team === 'g') ? 0 : dl));
  for (const n of ch.allies || []) {
    if (n.rec) { const u = friendUnit(n.rec, n.id); u.team = 'g'; u.ai = n.ai || 'charge'; u.x = n.at[0]; u.y = n.at[1]; u.uid = 'g_' + n.id; b.units.push(u); }
    else b.units.push(foeUnit(n.cls, n.lv, n.at[0], n.at[1], Object.assign({ team: 'g' }, n.o || {}), 0));
  }
  b.dl = dl;
  b.ev.push({ type: 'phase', phase: 'p', turn: 1 });
  return b;
}

// ───────── 턴 ─────────
export function phaseStart(b, team) {
  for (const u of b.units) {
    if (!u.alive || u.team !== team) continue;
    u.acted = false; u.moved = false; u.fromX = null; u.canto = 0;
    const T = terr(b, u.x, u.y);
    let h = 0;
    if (T.heal) h += Math.ceil(u.st.hp * T.heal);
    if (hasSkill(u, 'regen')) h += 5;
    if (h && u.hp < u.st.hp) { h = Math.min(h, u.st.hp - u.hp); u.hp += h; b.ev.push({ type: 'heal', uid: u.uid, n: h, terrain: 1 }); }
    if (T.burn && cls(u).mv !== 'fly') { const d = Math.min(T.burn, u.hp - 1); if (d > 0) { u.hp -= d; b.ev.push({ type: 'burn', uid: u.uid, n: d }); } }
    if (hasSkill(u, 'care')) {
      for (const v of b.units) if (v.alive && v !== u && allied(v.team, u.team) && dist(u, v) === 1 && v.hp < v.st.hp) { const n = Math.min(5, v.st.hp - v.hp); v.hp += n; b.ev.push({ type: 'heal', uid: v.uid, n }); }
    }
  }
  if (team === 'e') {
    for (const r of b.reinf) {
      if (r.done || r.turn > b.turn) continue;
      r.done = 1;
      for (const e of r.units) {
        let [c, lv, x, y, o] = e;
        if (unitAt(b, x, y)) { const sp = nearFree(b, x, y); if (!sp) continue; [x, y] = sp; }
        const u = foeUnit(c, lv, x, y, Object.assign({}, o || {}), (o && o.team === 'g') ? 0 : b.dl);
        u.fresh = 1;
        b.units.push(u);
      }
      b.ev.push({ type: 'reinf', say: r.say });
    }
  }
  // 일어나는 그룹
  for (const u of b.units) if (u.alive && u.wake && u.wake <= b.turn && u.ai === 'hold') u.ai = 'charge';
  for (const e of b.events) if (!e.done && e.turn === b.turn && e.phase === team) { e.done = 1; b.ev.push({ type: 'story', key: e.key }); if (e.join) joinEvent(b, e.join); }
}
function joinEvent(b, j) {
  for (const n of j) {
    const u = b.units.find((v) => v.uid === 'g_' + n || v.uid === n);
    if (u) { u.team = 'p'; u.ai = null; b.joined.push(u.id); }
  }
}
export function nearFree(b, x, y) {
  for (let r = 1; r < 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const nx = x + dx, ny = y + dy;
    if (Math.abs(dx) + Math.abs(dy) !== r) continue;
    if (tAt(b, nx, ny) === '#' || terr(b, nx, ny).c[0] === 0) continue;
    if (!unitAt(b, nx, ny)) return [nx, ny];
  }
  return null;
}
// 플레이어 턴 끝 → 지원 점수, 다음 편
export function endPhase(b) {
  if (b.result) return;
  if (b.phase === 'p') {
    supportTick(b);
    b.phase = 'e';
    phaseStart(b, 'e');
    b.ev.push({ type: 'phase', phase: 'e', turn: b.turn });
  } else if (b.phase === 'e') {
    if (b.units.some((u) => u.alive && u.team === 'g')) {
      b.phase = 'g'; phaseStart(b, 'g'); b.ev.push({ type: 'phase', phase: 'g', turn: b.turn });
    } else nextTurn(b);
  } else nextTurn(b);
  checkEnd(b);
}
function nextTurn(b) {
  // 버티기·지키기: 정해진 턴을 넘기면 승리
  if ((b.goal.type === 'survive' || b.goal.type === 'defend') && b.turn >= b.goal.turns) { b.result = 'win'; b.ev.push({ type: 'win' }); return; }
  b.turn++;
  b.phase = 'p';
  phaseStart(b, 'p');
  b.ev.push({ type: 'phase', phase: 'p', turn: b.turn });
}
function supportTick(b) {
  const ps = b.units.filter((u) => u.alive && u.team === 'p' && u.id);
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    if (dist(ps[i], ps[j]) > 1) continue;
    const k = supKey(ps[i].id, ps[j].id);
    b.supGain[k] = (b.supGain[k] || 0) + 1;
  }
}
// 이번 편에 아직 움직일 유닛
export const ready = (b, team) => b.units.filter((u) => u.alive && u.team === team && !u.acted);

export function checkEnd(b) {
  if (b.result) return b.result;
  const lord = b.units.find((u) => isLord(u));
  if (lord && !lord.alive && !lord.escaped) { b.result = 'lose'; b.ev.push({ type: 'lose', why: 'lord' }); return b.result; }
  const g = b.goal;
  if (g.protect) { const p = b.units.find((u) => u.uid === g.protect); if (p && !p.alive) { b.result = 'lose'; b.ev.push({ type: 'lose', why: 'protect' }); return b.result; } }
  if (g.type === 'defend' && g.tiles) for (const [x, y] of g.tiles) { const v = unitAt(b, x, y); if (v && v.team === 'e') { b.result = 'lose'; b.ev.push({ type: 'lose', why: 'defend' }); return b.result; } }
  const foes = b.units.filter((u) => u.alive && u.team === 'e');
  if (g.type === 'rout' && !foes.length && b.reinf.every((r) => r.done || r.optional)) { b.result = 'win'; b.ev.push({ type: 'win' }); }
  if (g.type === 'boss' && !b.units.some((u) => u.boss && u.team === 'e' && u.alive)) { b.result = 'win'; b.ev.push({ type: 'win' }); }
  return b.result;
}

// 전투 끝: 친구 기록에 돌려 쓰기
export function writeBack(b, roster) {
  for (const u of b.units) {
    if (!u.id || !FRIENDS[u.id]) continue;
    if (u.team !== 'p' && !b.joined.includes(u.id)) continue;
    const r = roster[u.id] || (roster[u.id] = {});
    r.cls = u.cls; r.lv = u.lv; r.exp = u.exp; r.st = Object.assign({}, u.st); r.items = u.items.map((s) => ({ ...s }));
    r.kills = (r.kills || 0) + (u.kills || 0);
    r.battles = (r.battles || 0) + 1;
    r.fell = !u.alive && !u.escaped;
  }
}

// 기록 만들기 (합류할 때)
export function newRec(id, lvTo) {
  const F = FRIENDS[id];
  const rec = { cls: F.cls, lv: F.lv, exp: 0, st: Object.assign({ mov: 0 }, F.base), items: F.items.map((i) => ({ id: i, n: ITEMS[i].n0 || 1 })), kills: 0, battles: 0 };
  return rec;
}
// 전직
export function promote(rec) {
  const c = CLASSES[rec.cls];
  if (!c.up) return false;
  const up = CLASSES[c.up];
  rec.cls = c.up; rec.lv = 1; rec.exp = 0;
  for (const s in up.pro) rec.st[s] = (rec.st[s] || 0) + up.pro[s];
  return true;
}
// 저장에서 불러온 뒤 새 유닛 번호가 겹치지 않게
export function syncUid(b) {
  let m = 0;
  for (const u of b.units) { const k = /^u(\d+)$/.exec(u.uid); if (k) m = Math.max(m, +k[1]); }
  UID = m + 1;
}
