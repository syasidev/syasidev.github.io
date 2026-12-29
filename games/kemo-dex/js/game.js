// 케모미미 꿈요정 도감: 모험 진행 (걷기·퍼즐·풀숲·트레이너·관문·탑·저장). 노드에서도 돌아감.
import { SPECIES, ITEMS, MOVES, DEX_MAX, LEGEND } from './data.js';
import { world, WALK, BUILD, tileAt, REGIONS, GYMS, TOWER, TOWER_TEAMS, gymLeader, ariTeam, CAVE_ENC } from './world.js';
import { makeMon, healMon, maxHp, rnd, ri, evoReady } from './battle.js';

export const DIRS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
const FLIP = { U: 'D', D: 'U', L: 'R', R: 'L' };
const ARROW = { U: 'u', D: 'd', L: 'l', R: 'r' };
export const PARTY_MAX = 6;

export function newGame(hero) {
  const G = {
    v: 1, hero, map: 'town0', x: 3, y: 5, dir: 'd',
    party: [], box: [], bag: { potion: 3 }, money: 3000, badges: 0,
    seen: [], caught: [], done: {}, flags: {}, steps: 0, repel: 0,
    heal: { map: 'town0', x: 4, y: 11 }, time: 0, starter: 0, puz: {}, share: true
  };
  return G;
}
export function maps() { return world().maps; }
export const curMap = (G) => maps()[G.map];

// ───────── 칸 읽기 (퍼즐 상태 반영) ─────────
function puz(G, m) {
  if (m.kind !== 'gym') return null;
  if (!G.puz[m.id]) {
    const box = [];
    m.rows.forEach((r, y) => r.split('').forEach((c, x) => { if (c === 'O') box.push([x, y]); }));
    G.puz[m.id] = { bloom: [], box, fill: [], flip: false };
  }
  return G.puz[m.id];
}
export function resetPuzzle(G, m) { delete G.puz[m.id]; puz(G, m); }
function countCh(m, ch) { let n = 0; for (const r of m.rows) for (const c of r) if (c === ch) n++; return n; }
export function tileOf(G, m, x, y) {
  let c = tileAt(m, x, y);
  const p = puz(G, m);
  if (c === 'O') c = '.';
  if (!p) return c;
  if (c === 'b' && p.bloom.some(([a, b]) => a === x && b === y)) return 'f';
  if (c === 'v') return p.bloom.length >= countCh(m, 'b') ? '.' : 'v';
  if (c === 'o') return p.fill.some(([a, b]) => a === x && b === y) ? '.' : 'o';
  if (c === 'g') return gateOpen(G, m) ? '.' : 'g';
  if (p.flip && FLIP[c]) return FLIP[c];
  return c;
}
export function gateOpen(G, m) {
  const p = puz(G, m);
  if (!p) return false;
  const pads = [];
  m.rows.forEach((r, y) => r.split('').forEach((c, x) => { if (c === '*') pads.push([x, y]); }));
  return pads.every(([x, y]) => p.box.some(([a, b]) => a === x && b === y));
}
export function boxAt(G, m, x, y) { const p = puz(G, m); return !!p && p.box.some(([a, b]) => a === x && b === y); }
// 지금 보이는/막는 물건들
export function liveObjs(G, m) {
  return m.objs.filter((o) => objVisible(G, o));
}
export function objVisible(G, o) {
  if (o.k === 'item') return !G.done[o.id];
  if (o.k === 'guard') return !guardOpen(G, o);
  if (o.k === 'legend') {
    if (G.done[o.id]) return false;
    if (o.sp === 71) return !!G.flags.champ;
    if (o.sp === 73) return !!G.flags.champ && G.caught.length >= 60;
    return !!G.flags.champ;
  }
  if (o.k === 'champ') return !G.flags.champ;
  if (o.k === 'npcFriend') return !o.hideIf || !o.hideIf(G);
  return true;
}
export function guardOpen(G, o) {
  if (o.need === 0) return G.party.length > 0 && !!G.flags.rival0start;
  return G.badges >= o.need;
}
function objAt(G, m, x, y) { return liveObjs(G, m).find((o) => o.x === x && o.y === y) || null; }
export function buildAt(m, x, y) { return (m.builds || []).find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) || null; }

function free(G, m, x, y) {
  if (x < 0 || y < 0 || x >= m.w || y >= m.h) return false;
  if (!WALK.has(tileOf(G, m, x, y))) return false;
  if (objAt(G, m, x, y)) return false;
  if (boxAt(G, m, x, y)) return false;
  return true;
}

// ───────── 한 걸음 ─────────
// 돌려줌: { moved, path:[{x,y,slide,map?}], ev:[...] }
export function step(G, dir) {
  const out = { moved: false, path: [], ev: [] };
  G.dir = dir;
  let m = curMap(G);
  const [dx, dy] = DIRS[dir];
  const nx = G.x + dx, ny = G.y + dy;
  // 지도 끝: 옆 지도로
  if (ny < 0 || ny >= m.h || nx < 0 || nx >= m.w) {
    const to = ny < 0 ? m.n : ny >= m.h ? m.s : null;
    if (!to) return out;
    if (to === 'town7door') { leaveTo(G, 'town7', 'V', out); return out; }
    const tm = maps()[to];
    const ty = ny < 0 ? tm.h - 1 : 0;
    if (!WALK.has(tileOf(G, tm, nx, ty))) return out;
    G.map = to; G.x = nx; G.y = ty;
    out.moved = true; out.path.push({ x: nx, y: ty, map: to });
    out.ev.push({ k: 'enter', map: to });
    after(G, out, false);
    return out;
  }
  // 건물 문
  const b = buildAt(m, nx, ny);
  if (b) {
    if (dir === 'u' && nx === b.dx && ny === b.dy) out.ev.push({ k: 'door', b });
    return out;
  }
  const o = objAt(G, m, nx, ny);
  if (o) { out.ev.push({ k: 'bump', o }); return out; }
  // 수레·바위 밀기
  if (boxAt(G, m, nx, ny)) {
    const p = puz(G, m), bx = nx + dx, by = ny + dy;
    const t2 = tileOf(G, m, bx, by);
    if (t2 === 'o' && !objAt(G, m, bx, by)) {
      p.box = p.box.filter(([a, c]) => !(a === nx && c === ny));
      p.fill.push([bx, by]);
      out.ev.push({ k: 'fill', x: bx, y: by });
    } else if (('.*,=f'.includes(t2)) && !objAt(G, m, bx, by) && !boxAt(G, m, bx, by)) {
      const it = p.box.find(([a, c]) => a === nx && c === ny); it[0] = bx; it[1] = by;
      out.ev.push({ k: 'push', x: bx, y: by, pad: t2 === '*' });
      if (t2 === '*' && gateOpen(G, m)) out.ev.push({ k: 'gate' });
    } else return out;
  }
  if (!free(G, m, nx, ny)) {
    const t = tileOf(G, m, nx, ny);
    if (t === 's') { const sg = m.signs.find((s) => s.x === nx && s.y === ny); if (sg) out.ev.push({ k: 'sign', t: sg.t }); }
    if (t === 'v') out.ev.push({ k: 'say', t: '덩굴이 단단히 얽혀 있다. 꽃봉오리를 모두 피우면 걷힐 것 같다' });
    if (t === 'g') out.ev.push({ k: 'say', t: '단단한 문이 닫혀 있다. 발판에 무언가를 올려 두면 열릴 것 같다' });
    return out;
  }
  G.x = nx; G.y = ny;
  out.moved = true; out.path.push({ x: nx, y: ny });
  tileEffects(G, out, dir);
  after(G, out, true);
  return out;
}

function tileEffects(G, out, dir) {
  let m = curMap(G), d = dir;
  for (let guard = 0; guard < 80; guard++) {
    const t = tileOf(G, m, G.x, G.y), p = puz(G, m);
    if (t === 'b' && p) {
      p.bloom.push([G.x, G.y]);
      out.ev.push({ k: 'bloom', x: G.x, y: G.y, all: p.bloom.length >= countCh(m, 'b') });
      return;
    }
    if (t === 'S' && p) { p.flip = !p.flip; out.ev.push({ k: 'flip' }); return; }
    if (t === 'x') { leaveInterior(G, out); return; }
    if (t === 'u') { const f = m.idx + 1; G.map = 'tower' + f; const tm = curMap(G); G.x = tm.exit.x; G.y = tm.exit.y - 1; G.dir = 'u'; out.path.push({ x: G.x, y: G.y, map: G.map, warp: 1 }); out.ev.push({ k: 'enter', map: G.map }); return; }
    if (t === 'z') { G.x = m.exit.x; G.y = m.exit.y - 1; out.path.push({ x: G.x, y: G.y, warp: 1 }); out.ev.push({ k: 'trap' }); return; }
    if (/[1-9]/.test(t)) {
      if (out.path.length && out.path[out.path.length - 1].tele) return;
      let tx = -1, ty = -1;
      m.rows.forEach((r, y) => r.split('').forEach((c, x) => { if (c === t && (x !== G.x || y !== G.y)) { tx = x; ty = y; } }));
      if (tx >= 0) { G.x = tx; G.y = ty; out.path.push({ x: tx, y: ty, tele: 1, warp: 1 }); out.ev.push({ k: 'tele' }); }
      return;
    }
    if (ARROW[t]) {
      d = ARROW[t];
      const [dx, dy] = DIRS[d];
      if (!free(G, m, G.x + dx, G.y + dy)) return;
      G.x += dx; G.y += dy; G.dir = d;
      out.path.push({ x: G.x, y: G.y, slide: 1 });
      continue;
    }
    if (t === 'i') {
      const [dx, dy] = DIRS[d];
      if (!free(G, m, G.x + dx, G.y + dy)) return;
      G.x += dx; G.y += dy;
      out.path.push({ x: G.x, y: G.y, slide: 1 });
      continue;
    }
    return;
  }
}

// 관문·탑 밖으로
function leaveInterior(G, out) {
  const m = curMap(G);
  if (m.kind === 'gym') {
    if (!G.done['leader' + m.idx]) delete G.puz[m.id];
    leaveTo(G, 'town' + (m.idx + 1), 'G', out);
  } else if (m.kind === 'tower') {
    if (m.idx === 0) leaveTo(G, 'route8', 'W', out);
    else { G.map = 'tower' + (m.idx - 1); const tm = curMap(G); G.x = tm.up.x; G.y = tm.up.y + 2; out.path.push({ x: G.x, y: G.y, map: G.map, warp: 1 }); out.ev.push({ k: 'enter', map: G.map }); }
  }
}
function leaveTo(G, mapId, bk, out) {
  const tm = maps()[mapId];
  const b = tm.builds.find((x) => x.k === bk);
  G.map = mapId; G.x = b.dx; G.y = b.dy + 1; G.dir = 'd';
  out.path.push({ x: G.x, y: G.y, map: mapId, warp: 1 });
  out.ev.push({ k: 'enter', map: mapId });
}
export function enterBuilding(G, b) {
  const m = curMap(G);
  const out = { moved: true, path: [], ev: [] };
  let to = null;
  if (b.k === 'G') to = 'gym' + (m.region - 1);
  if (b.k === 'W') to = 'tower0';
  if (b.k === 'V') to = 'cave';
  if (!to) return null;
  G.map = to;
  const tm = curMap(G);
  if (to === 'cave') { G.x = 8; G.y = tm.h - 1; }
  else { G.x = tm.exit.x; G.y = tm.exit.y - 1; }
  G.dir = 'u';
  out.path.push({ x: G.x, y: G.y, map: to, warp: 1 });
  out.ev.push({ k: 'enter', map: to });
  return out;
}

// 걸은 뒤: 트레이너 눈, 사건 줄, 풀숲
function after(G, out, walked) {
  const m = curMap(G);
  G.steps++;
  if (G.steps % 64 === 0) for (const mon of G.party) mon.fr = Math.min(255, mon.fr + 2);
  if (G.repel > 0) { G.repel--; if (G.repel === 0) out.ev.push({ k: 'say', t: '쫓기 향의 효과가 사라졌다' }); }
  // 사건 줄 (라이벌)
  if (m.events) for (const e of m.events) {
    if (G.done[e.id] || G.y > e.y) continue;
    out.ev.push({ k: 'rival', e });
    return;
  }
  // 트레이너
  for (const o of liveObjs(G, m)) {
    if ((o.k !== 'tr') || G.done[o.id]) continue;
    const [dx, dy] = DIRS[o.dir];
    for (let k = 1; k <= o.los; k++) {
      const x = o.x + dx * k, y = o.y + dy * k;
      if (x === G.x && y === G.y) { out.ev.push({ k: 'spot', o, dist: k }); return; }
      if (!WALK.has(tileOf(G, m, x, y)) || objAt(G, m, x, y) || boxAt(G, m, x, y)) break;
    }
  }
  // 풀숲
  const t = tileOf(G, m, G.x, G.y);
  const last = out.path[out.path.length - 1];
  if (m.enc && t === ',' && !(last && (last.slide || last.warp)) && G.party.some((p) => p.hp > 0)) {
    if (rnd() < (m.kind === 'cave' ? 0.09 : 0.11)) {
      const w = wildPick(m.enc);
      const lead = G.party.find((p) => p.hp > 0);
      if (G.repel > 0 && lead && w.lv < lead.lv) return;
      out.ev.push({ k: 'wild', sp: w.sp, lv: w.lv });
    }
  }
}
export function wildPick(enc) {
  const tot = enc.reduce((s, e) => s + e[3], 0);
  let r = rnd() * tot;
  for (const e of enc) { r -= e[3]; if (r <= 0) return { sp: e[0], lv: ri(e[1], e[2]) }; }
  const e = enc[0]; return { sp: e[0], lv: e[1] };
}

// 앞에 있는 것 (말 걸기)
export function facing(G) {
  const m = curMap(G), [dx, dy] = DIRS[G.dir], x = G.x + dx, y = G.y + dy;
  const o = objAt(G, m, x, y);
  if (o) return { k: 'obj', o };
  const b = buildAt(m, x, y);
  if (b && G.dir === 'u' && x === b.dx && y === b.dy) return { k: 'door', b };
  if (b) return { k: 'build', b };
  const t = tileOf(G, m, x, y);
  if (t === 's') { const sg = m.signs.find((s) => s.x === x && s.y === y); if (sg) return { k: 'sign', t: sg.t }; }
  if (t === '~' && m.kind !== 'gym') return { k: 'water' };
  return null;
}

// ───────── 꿈요정 모으기 ─────────
export function see(G, sp) { if (!G.seen.includes(sp)) G.seen.push(sp); }
export function addMon(G, mon) {
  see(G, mon.sp);
  const isNew = !G.caught.includes(mon.sp);
  if (isNew) G.caught.push(mon.sp);
  let where = 'party';
  if (G.party.length < PARTY_MAX) G.party.push(mon);
  else { G.box.push(mon); where = 'box'; }
  return { isNew, where };
}
export function registerEvo(G, sp) { see(G, sp); if (!G.caught.includes(sp)) G.caught.push(sp); }

export function healAll(G) { for (const m of G.party) healMon(m); }
export function blackout(G) {
  const lost = Math.floor(G.money * 0.1);
  G.money -= lost;
  healAll(G);
  G.map = G.heal.map; G.x = G.heal.x; G.y = G.heal.y; G.dir = 'u';
  return lost;
}

// ───────── 싸움 준비 ─────────
// 트레이너 팀
export function trainerTeam(G, o) {
  if (o.k === 'tr') return o.team.map(([sp, lv]) => makeMon(sp, lv, { fr: 70 }));
  if (o.k === 'leader') return GYMS[o.gym].team.map(([sp, lv]) => makeMon(sp, lv, { ivMax: true }));
  if (o.k === 'elite') {
    const T = TOWER[o.floor];
    return TOWER_TEAMS[o.gym].map(([sp, d]) => makeMon(sp, T.lv + d, { ivMax: true }));
  }
  if (o.k === 'champ') return ariTeam(4, G.starter).map(([sp, lv]) => makeMon(sp, lv, { ivMax: true }));
  if (o.k === 'rival') return ariTeam(o.rival, G.starter).map(([sp, lv]) => makeMon(sp, lv, { ivMax: o.rival >= 2 }));
  return [];
}
export function trainerAI(o) { return { tr: 1, leader: 2, elite: 3, champ: 3, rival: 2 }[o.k] || 1; }
export function trainerItems(o) {
  if (o.k === 'leader') return GYMS[o.gym].items;
  if (o.k === 'elite') return { hyper: 1, max: 1 };
  if (o.k === 'champ') return { max: 2 };
  if (o.k === 'rival') return o.rival >= 2 ? { hyper: 1 } : {};
  return {};
}
export function trainerMoney(o, team) {
  const top = Math.max(...team.map((m) => m.lv));
  if (o.k === 'tr') return o.money;
  if (o.k === 'rival') return top * 40;
  if (o.k === 'leader') return top * 80;
  if (o.k === 'elite') return top * 60;
  if (o.k === 'champ') return top * 150;
  return top * 20;
}
// 이긴 뒤
export function winTrainer(G, o, money) {
  G.done[o.id] = true;
  G.money += money;
  const out = [];
  if (o.k === 'leader') {
    G.badges = Math.max(G.badges, o.gym + 1);
    out.push({ k: 'badge', gym: o.gym });
  }
  if (o.k === 'champ') { G.flags.champ = true; out.push({ k: 'ending' }); }
  return out;
}
export function towerFloorClear(G, f) { return TOWER[f].pair.every((g, k) => G.done['elite' + f + '-' + k]); }

// 진화 확인 (싸움이 끝난 뒤)
export function pendingEvos(G) {
  const out = [];
  G.party.forEach((m, i) => { const to = evoReady(m); if (to && m.hp > 0 && m.noEvoLv !== m.lv) out.push({ i, to }); });
  return out;
}

// ───────── 저장 ─────────
export function toSave(G) { return JSON.stringify(G); }
export function fromSave(s) {
  const G = typeof s === 'string' ? JSON.parse(s) : s;
  if (!G || !G.hero) return null;
  G.puz = G.puz || {}; G.done = G.done || {}; G.flags = G.flags || {};
  G.box = G.box || []; G.bag = G.bag || {}; G.seen = G.seen || []; G.caught = G.caught || [];
  if (!maps()[G.map]) { G.map = 'town0'; G.x = 3; G.y = 5; }
  return G;
}
export const dexCount = (G) => G.caught.length;
export { DEX_MAX, LEGEND };
