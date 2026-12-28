// 케모미미 방 탈출: 진행 규칙 (노드에서 돌아감)
import { L } from './logic.js';
import { ROOMS } from './rooms/index.js';

export const ORDER = ROOMS.map((r) => r.id);
export const roomOf = (id) => ROOMS.find((r) => r.id === id);
export const newRoom = (id) => ({ id, f: {}, inv: [], v: 0, z: null, sel: null, hints: 0, ht: {}, t: 0, orb: 0, notes: [] });

// 조건: 'a !b'는 a이고 b가 아닐 때. 깃발에는 얻은 물건·푼 장치·본 쪽지(n:이름)·가 본 곳(@이름)도 들어간다
export const ok = (g, c) => !c || c.split(' ').every((k) => (k[0] === '!' ? !g.f[k.slice(1)] : !!g.f[k]));
export const cur = (g) => { const r = roomOf(g.id); return g.z ? r.zoom[g.z] : r.views[g.v]; };
export function look(g) { g.f['@' + (g.z || 'v' + g.v)] = 1; }
export const spots = (g) => cur(g).spots.filter((s) => ok(g, s.if));
export function spotAt(g, x, y) {
  const l = spots(g), hit = (s, p) => x >= s.r[0] - p && y >= s.r[1] - p && x <= s.r[0] + s.r[2] + p && y <= s.r[1] + s.r[3] + p;
  return l.find((s) => hit(s, 0)) || l.find((s) => hit(s, 9)) || null;
}
const words = (s) => (s ? s.split(' ') : []);
export function drop(g, k) { g.inv = g.inv.filter((q) => q !== k); if (g.sel === k) g.sel = null; }

// 일어나는 일: { say, get, set, unset, lose, note, zoom, pz, orb, exit }
export function apply(g, e) {
  for (const k of words(e.lose)) drop(g, k);
  for (const k of words(e.unset)) delete g.f[k];
  for (const k of words(e.set)) g.f[k] = 1;
  for (const k of words(e.get)) if (!g.f[k]) { g.f[k] = 1; g.inv.push(k); }
  if (e.note) { g.f['n:' + e.note] = 1; if (!g.notes.includes(e.note)) g.notes.push(e.note); }
  if (e.orb) { g.orb = 1; g.f.orb = 1; }
  if (e.zoom !== undefined) { g.z = e.zoom; look(g); }
  for (const [c, a] of roomOf(g.id).auto || []) if (ok(g, c)) return { ...e, ...apply(g, a) };
  return e;
}
// 한 곳을 누른다. 돌려주는 값은 화면이 보여 줄 일
export function tap(g, s) {
  if (s.talk && !(g.sel && s.use && s.use[g.sel])) { const l = roomOf(g.id).talk.find(([c]) => ok(g, c)); return { say: l[1], who: 1 }; }
  if (g.sel && s.use && s.use[g.sel]) { const e = s.use[g.sel], k = g.sel; g.sel = null; if (!e.keep) drop(g, k); return apply(g, e); }
  if (s.need) {
    if (g.sel === s.need) { const k = g.sel; g.sel = null; if (!s.keep) drop(g, k); return apply(g, s); }
    return g.sel ? { wrong: 1 } : { say: s.no };
  }
  if (g.sel && !(s.zoom || s.pz || s.get || s.note || s.exit || s.set || s.unset || s.orb)) return { wrong: 1 };
  return apply(g, s);
}
// 가진 물건 a에 b를 써 본다
export function mix(g, a, b) {
  const m = (roomOf(g.id).mix || []).find((q) => (q[0] === a && q[1] === b) || (q[0] === b && q[1] === a));
  if (!m) return null;
  g.sel = null;
  if (!m[2].keep) { drop(g, a); drop(g, b); }
  return apply(g, m[2]);
}
export const examine = (g, k) => { const it = roomOf(g.id).items[k]; return it.look ? apply(g, it.look) : { say: it.d }; };
export const puzzle = (g, k) => roomOf(g.id).pz[k];
export function solved(g, k) { g.f[k] = 1; return apply(g, puzzle(g, k).win || {}); }

// 힌트: 방의 차례표에서 아직 안 한 첫 단계. 처음은 귀띔, 다시 물으면 답
export function hint(g) {
  const h = roomOf(g.id).hints, i = h.findIndex(([done, ready]) => !ok(g, done) && ok(g, ready));
  if (i < 0) return null;
  const lv = Math.min(2, (g.ht[i] || 0) + 1);
  if (lv > (g.ht[i] || 0)) { g.ht[i] = lv; g.hints++; }
  return { i, lv, a: h[i][2], b: lv > 1 ? h[i][3] : null };
}
export const FREE_HINTS = 2;
export const starsOf = (d) => (d ? 1 + (d.h <= FREE_HINTS ? 1 : 0) + (d.o ? 1 : 0) : 0);
// 방을 나갔을 때 기록에 남긴다 (항목마다 가장 좋았던 것)
export function record(meta, g) {
  const o = meta.done[g.id], h = g.hints, t = Math.round(g.t);
  meta.done[g.id] = { h: o ? Math.min(o.h, h) : h, t: o ? Math.min(o.t, t) : t, o: (o && o.o) || g.orb ? 1 : 0 };
  return starsOf({ h, o: g.orb });
}
export const total = (meta) => ORDER.reduce((a, id) => a + starsOf(meta.done[id]), 0);
export const orbs = (meta) => ORDER.slice(0, 9).filter((id) => meta.done[id] && meta.done[id].o).length;
export function open(meta, id) {
  const i = ORDER.indexOf(id);
  if (i === 9) return !!meta.done[ORDER[8]] && orbs(meta) === 9;
  return i === 0 || !!meta.done[ORDER[i - 1]];
}
export { L, ROOMS };
