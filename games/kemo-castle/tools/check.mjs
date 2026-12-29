// 루의 달그림자 성 검사기: node games/kemo-castle/tools/check.mjs [--quick]
// 처음부터 실제 물리(physics.js)로 갈 수 있는 곳을 넓혀 가며, 친구를 구해 능력을 얻는 차례대로 성을 끝까지 깰 수 있는지,
// 구역마다 필요한 능력 전에는 들어갈 수 없는지(지름길 없음), 모든 방·물건에 닿을 수 있는지 확인한다.
import { buildWorld, TL, tileAt, setTile, flood, roomAt } from '../js/world.js';
import { step, newBody, solidFor } from '../js/physics.js';
import { ROOMS } from '../js/rooms.js';
import { FRIENDS, AREAS, ORDER } from '../js/data.js';

const K = 5; // 행동 하나 = 5프레임
const world = buildWorld(ROOMS);
if (world.errors.length) { console.log('지도 오류:\n  ' + world.errors.join('\n  ')); process.exit(1); }
const W = world.W;
const entAt = new Map();
for (const e of world.ents) { const k = e.y * W + e.x; if (!entAt.has(k)) entAt.set(k, []); entAt.get(k).push(e); }
const keyOwned = new Set();
// 바뀔 수 있는 칸 근처 (문·철창·부서지는 벽·얼음·금 간 바닥): 여기 있던 상태는 세상이 바뀌면 다시 펼친다
const MUT = new Set([TL.BREAK, TL.DOOR, TL.GATE, TL.ICE, TL.CRACK]);
const nearMut = new Uint8Array(world.W * world.H);
for (let y = 0; y < world.H; y++) for (let x = 0; x < world.W; x++) if (MUT.has(tileAt(world, x, y)) || (entAt.get(y * W + x) || []).some((e) => e.t === 'key' || e.t === 'lever'))
  for (let dy = -5; dy <= 5; dy++) for (let dx = -14; dx <= 14; dx++) { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < world.W && b < world.H) nearMut[b * world.W + a] = 1; }

const ACTS = [];
for (const x of [-1, 0, 1]) { ACTS.push({ x }); ACTS.push({ x, j: 1 }); ACTS.push({ x, h: 1 }); }
const ACTS_C = ACTS.filter((a) => !a.h), ACTS_NJ = ACTS.filter((a) => !a.j), ACTS_C_NJ = ACTS.filter((a) => !a.j && !a.h);
const DASH = [{ x: -1, d: 1 }, { x: 1, d: 1 }, { x: -1, d: 1, h: 1 }, { x: 1, d: 1, h: 1 }];
const SLAM = [{ x: 0, s: 1 }];
const DROP = [{ x: 0, y: 1, j: 1 }];
const SWIM = [{ x: -1, y: -1 }, { x: 0, y: -1 }, { x: 1, y: -1 }];

function keyOf(p, ab) {
  const vy = Math.max(-6, Math.min(6, Math.round(p.vy / 4))) + 6;
  const g = p.ground || p.wall;
  const vx = g ? Math.max(-2, Math.min(2, Math.round(p.vx / 3.75))) + 2 : Math.sign(Math.round(p.vx)) + 1;
  let k = (g ? Math.floor(p.x * 3) : Math.floor(p.x * 2) + 2000) * 1024 + Math.floor(p.y * 2);
  k = k * 13 + vy;
  k = k * 5 + vx;
  k = k * 2 + (p.ground ? 1 : 0);
  k = k * 2 + p.jumps;
  k = k * 2 + (p.airDash > 0 ? 1 : 0);
  k = k * 2 + (p.wall ? 1 : 0);
  k = k * 3 + (p.dashT > 0 ? (p.face > 0 ? 1 : 2) : 0);
  k = k * 2 + (ab.dash && p.dashCd > 0 ? 1 : 0);
  k = k * 2 + (p.slam ? 1 : 0);
  k = k * 2 + (p.cut ? 1 : 0);
  return k;
}
function clone(p) { return { ...p }; }
class BigSet { constructor() { this.s = Array.from({ length: 8 }, () => new Set()); this.size = 0; } has(k) { return this.s[k % 8].has(k); } add(k) { const t = this.s[k % 8]; if (!t.has(k)) { t.add(k); this.size++; } } delete(k) { if (this.s[k % 8].delete(k)) this.size--; } }

function bfs(ab, starts, out, st) {
  const seen = st.seen, q = [];
  if (st.saved) { for (const p of st.saved) { seen.delete(keyOf(p, ab)); q.push(p); } }
  st.saved = [];
  for (const s of starts) { const p = newBody(s[0], s[1]); q.push(p); }
  let changed = false, n = 0;
  const touch = (p) => {
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    if (p.ground || p.wall || p.wet) out.cells.add(Math.floor(cy) * W + Math.floor(cx)); // 방에 닿았다 = 그 방에 서거나 매달리거나 헤엄칠 수 있음 (점프로 살짝 엿보기는 안 셈)
    for (let ty = Math.floor(p.y - 0.5); ty <= Math.floor(p.y + p.h + 0.5); ty++) for (let tx = Math.floor(p.x - 0.5); tx <= Math.floor(p.x + p.w + 0.5); tx++) {
      const es = entAt.get(ty * W + tx); if (!es) continue;
      for (const e of es) if (!out.ents.has(e.id)) {
        if (e.t === 'lever' && Math.abs(tx + 0.5 - cx) > 1.6) continue;
        out.ents.add(e.id);
        if (e.t === 'key') keyOwned.add(e.key);
        if (e.t === 'lever') { for (const [a, b] of floodRoom(e.room, TL.GATE)) setTile(world, a, b, TL.AIR); changed = true; }
        if (e.t === 'lantern') out.lanterns.push([e.x + 0.15, e.y - 0.5]);
      }
    }
    // 부서지는 벽 (공격), 잠긴 문 (열쇠)
    for (let ty = Math.floor(p.y - 1.2); ty <= Math.floor(p.y + p.h + 0.4); ty++) for (let tx = Math.floor(cx - 1.8); tx <= Math.floor(cx + 1.8); tx++) {
      const t = tileAt(world, tx, ty);
      if (t === TL.BREAK) { for (const [a, b] of flood(world, tx, ty, TL.BREAK, 20)) setTile(world, a, b, TL.AIR); changed = true; out.broke++; }
      else if (t === TL.DOOR) { const r = roomAt(world, tx, ty); if (r && keyOwned.has(r.door)) { for (const [a, b] of flood(world, tx, ty, TL.DOOR, 20)) setTile(world, a, b, TL.AIR); changed = true; out.doors.add(r.id); } }
    }
    // 여우불: 옆으로 쏴서 얼음 녹이기
    if (ab.fire) for (const d of [-1, 1]) {
      const yy = Math.floor(p.y + 0.6);
      for (let i = 0; i < 12; i++) {
        const tx = Math.floor(cx + d * (0.4 + i)), t = tileAt(world, tx, yy);
        if (t === TL.ICE) { for (const [a, b] of flood(world, tx, yy, TL.ICE, 40)) setTile(world, a, b, TL.AIR); changed = true; out.melt++; break; }
        if (solidFor(world, t, null) && t !== TL.CURTAIN) break;
      }
    }
  };
  while (q.length) {
    const p = q.pop();
    const k = keyOf(p, ab);
    if (seen.has(k)) continue;
    seen.add(k); n++;
    touch(p);
    if (nearMut[Math.floor(p.y + 0.7) * W + Math.floor(p.x + 0.35)]) st.saved.push(clone(p));
    const canJ = p.ground || p.coy > 0 || p.wet || (ab.double && p.jumps > 0) || (ab.wall && (p.wallC > 0 || p.wall));
    let acts = p.cut ? ACTS : ACTS_C;
    if (ab.dash && p.dashCd <= 0 && (p.ground || p.airDash > 0 || p.wet)) acts = acts.concat(DASH);
    if (ab.slam && !p.ground) acts = acts.concat(SLAM);
    if (p.onOne && p.ground) acts = acts.concat(DROP);
    if (p.wet && ab.swim) acts = acts.concat(SWIM);
    for (const a of acts) {
      const c = clone(p); let dead = false;
      for (let f = 0; f < K; f++) {
        const inp = { x: a.x, y: a.y || 0, jump: f === 0 && !!a.j, held: !!(a.j || a.h), dash: f === 0 && !!a.d, slam: f === 0 && !!a.s };
        const r = step(world, c, inp, ab, null);
        if (r) { dead = true; break; }
        if (c.y > world.H) { dead = true; break; }
      }
      if (!dead) q.push(c);
    }
    if (seen.size > 3e7) { console.log('상태가 너무 많음'); break; }
  }
  out.states += n;
  return changed;
}
function floodRoom(ri, t) {
  const r = world.rooms[ri], res = [];
  for (let y = r.y0; y < r.y0 + r.h; y++) for (let x = r.x0; x < r.x0 + r.w; x++) if (tileAt(world, x, y) === t) res.push([x, y]);
  return res;
}

// ───── 진행 ─────
const start = world.ents.find((e) => e.t === 'start');
const ab = {}, rescued = [], firstStage = {}, entStage = {};
let starts = [[start.x + 0.15, start.y - 0.5]];
if (process.env.START) { const [id, xy] = process.env.START.split(':'), [sx, sy] = xy.split(',').map(Number), r = world.byId[id]; starts = [[r.x0 + sx, r.y0 + sy - 1.45]]; for (const a of (process.env.AB || '').split(',')) if (a) ab[a] = true; }
let stage = 0;
const t0 = Date.now();
const allCells = new Set();
for (;;) {
  const out = { cells: new Set(), ents: new Set(), lanterns: [], doors: new Set(), broke: 0, melt: 0, states: 0 };
  let rounds = 0;
  const st = { seen: new BigSet(), saved: null };
  for (;;) {
    out.lanterns = [];
    const ch = bfs(ab, rounds ? [] : starts, out, st); rounds++;
    starts = uniq(starts.concat(out.lanterns));
    if (!ch) break;
  }
  for (const c of out.cells) allCells.add(c);
  for (const c of out.cells) { const r = roomAt(world, c % W, Math.floor(c / W)); if (r && !(r.id in firstStage)) firstStage[r.id] = stage; }
  for (const id of out.ents) if (!(id in entStage)) entStage[id] = stage;
  const got = world.ents.filter((e) => e.t === 'friend' && out.ents.has(e.id) && !rescued.includes(e.friend));
  console.log(`단계 ${stage} [${Object.keys(ab).join(',') || '없음'}] 상태 ${out.states} · 반복 ${rounds} · 방 ${Object.keys(firstStage).length}/${world.rooms.length} · ${((Date.now() - t0) / 1000).toFixed(1)}초`);
  if (!got.length) break;
  for (const e of got) {
    rescued.push(e.friend);
    const f = FRIENDS[e.friend]; if (f.ability) ab[f.ability] = true;
    starts.push([e.x + 0.15, e.y - 0.5]);
    console.log(`  → ${f.n} 구출 (${e.room != null ? world.rooms[e.room].id : ''})${f.ability ? ' · 능력 ' + f.ability : ''}`);
  }
  stage++;
  if (process.env.STOP && stage > +process.env.STOP) break;
}
function uniq(a) { const s = new Set(); return a.filter((p) => { const k = p.join(); if (s.has(k)) return false; s.add(k); return true; }); }

// ───── 결과 ─────
// --show 방id: 닿은 칸을 *로 보여 줌
const showI = process.argv.indexOf('--show');
if (showI > 0) for (const id of process.argv[showI + 1].split(',')) {
  const r = world.byId[id];
  console.log(`[${id}]`);
  for (let y = 0; y < r.h; y++) console.log('  ' + [...r.map[y]].map((c, x) => allCells.has((r.y0 + y) * W + r.x0 + x) ? (c === '.' ? '*' : c === '~' ? '≈' : c) : c).join(''));
}
let bad = 0;
const fail = (m) => { console.log('✗ ' + m); bad++; };
const expect = ORDER; // 구할 친구 차례
const okOrder = expect.every((id, i) => rescued.indexOf(id) >= 0);
if (!okOrder) fail('구하지 못한 친구: ' + expect.filter((id) => !rescued.includes(id)).join(', '));
// 능력 순서: 친구가 구해진 단계가 기대 단계와 같은지
const stageOf = {}; let s = 0; // 다시 계산: rescued 순서대로
for (const id of expect) if (rescued.indexOf(id) !== expect.indexOf(id) && FRIENDS[id].ability) fail(`${FRIENDS[id].n}의 구출 차례가 다름: 기대 ${expect.indexOf(id)} 실제 ${rescued.indexOf(id)}`);
for (const r of world.rooms) {
  if (!(r.id in firstStage)) { fail(`갈 수 없는 방: ${r.id} ${r.name || ''}`); continue; }
  const want = AREAS[r.area].stage + (r.late || 0);
  if (r.stage != null ? firstStage[r.id] < r.stage : firstStage[r.id] < AREAS[r.area].stage) fail(`너무 일찍 갈 수 있는 방: ${r.id} (단계 ${firstStage[r.id]}, 구역 기준 ${AREAS[r.area].stage})`);
}
for (const e of world.ents) {
  if (['foe', 'npc', 'start'].includes(e.t)) continue;
  if (!(e.id in entStage)) fail(`닿을 수 없는 물건: ${e.id}`);
  else if (e.need != null && entStage[e.id] < e.need) fail(`너무 일찍 닿는 물건: ${e.id}`);
}
const fin = world.ents.find((e) => e.t === 'boss' && e.boss === 'shadow');
if (!fin || !(fin.id in entStage)) fail('마지막 보스에 닿을 수 없음');
const byArea = {};
for (const r of world.rooms) (byArea[r.area] = byArea[r.area] || []).push(firstStage[r.id]);
for (const a in byArea) console.log(`  구역 ${a} ${AREAS[a].n}: 방 ${byArea[a].length}개, 처음 닿는 단계 ${[...new Set(byArea[a])].sort().join('/')}`);
const items = world.ents.filter((e) => ['heart', 'mana', 'chest', 'key'].includes(e.t));
console.log(`  물건 ${items.length}개 (체력 조각 ${items.filter((e) => e.t === 'heart').length}, 마력 조각 ${items.filter((e) => e.t === 'mana').length}, 상자 ${items.filter((e) => e.t === 'chest').length})`);
console.log(bad ? `✗ 문제 ${bad}개` : '✓ 처음부터 끝까지 깰 수 있고 지름길이 없음');
process.exit(bad ? 1 : 0);
