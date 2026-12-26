// 케모미미 별의 기사단: 컴퓨터가 움직이는 법 (적·초록 편, 검사용으로 플레이어 편도)
import * as G from './game.js';
import { ITEMS } from './data.js';

// 다음에 움직일 유닛과 할 일. 없으면 null
export function nextUnit(b, team) {
  const list = G.ready(b, team);
  if (!list.length) return null;
  // 가까이 있는 것부터 (화면이 덜 왔다 갔다), 치유사는 마지막
  list.sort((a, c) => score0(b, a) - score0(b, c));
  return list[0];
}
function score0(b, u) { return (u.ai === 'heal' || G.staves(u).length && !G.weapons(u).length ? 1000 : 0) + nearestFoe(b, u); }
function nearestFoe(b, u) { let m = 99; for (const v of b.units) if (v.alive && !G.allied(v.team, u.team)) m = Math.min(m, G.dist(u, v)); return m; }

// 할 일 정하기: { move: [x,y], act: {type, ...} }
export function decide(b, u) {
  const ai = u.ai || 'charge';
  if (ai === 'still') return { move: [u.x, u.y], act: { type: 'wait' } };
  const R = (ai === 'guard' || G.mov(u) === 0) ? new Map([[u.y * b.w + u.x, { c: 0, p: -1 }]]) : G.reach(b, u);
  const spots = (ai === 'guard' || G.mov(u) === 0) ? [u.y * b.w + u.x] : G.stops(b, u, R);
  // 치유
  const heal = bestHeal(b, u, spots);
  if (heal && (ai === 'heal' || heal.need > 0.45)) return heal.plan;
  // 도둑: 마을·상자
  if (ai === 'thief') { const t = thiefPlan(b, u, R, spots); if (t) return t; }
  // 공격
  const atk = bestAttack(b, u, spots);
  if (atk && (ai !== 'hold' || true)) return atk;
  if (heal) return heal.plan;
  if (ai === 'hold' || ai === 'guard') return { move: [u.x, u.y], act: { type: 'wait' } };
  if (ai === 'heal') return moveNear(b, u, R, spots, (v) => G.allied(v.team, u.team) && v !== u, 2);
  return moveNear(b, u, R, spots, (v) => !G.allied(v.team, u.team), 0);
}

function bestHeal(b, u, spots) {
  const st = G.staves(u);
  if (!st.length) return null;
  let best = null;
  for (const it of st) for (const i of spots) {
    const x = i % b.w, y = (i / b.w) | 0;
    const list = G.staffTargets(b, u, it, x, y);
    for (const v of (it.area ? [list[0]] : list)) {
      if (!v) continue;
      const need = it.area ? list.reduce((s, w) => s + (1 - w.hp / w.st.hp), 0) : 1 - v.hp / v.st.hp;
      const danger = threatAt(b, u, x, y) * 0.05;
      const sc = need - danger;
      if (!best || sc > best.sc) best = { sc, need, plan: { move: [x, y], act: { type: 'staff', id: it.id, to: v.uid } } };
    }
  }
  return best && best.need > 0.2 ? best : null;
}
function threatAt(b, u, x, y) {
  let n = 0;
  for (const v of b.units) if (v.alive && !G.allied(v.team, u.team) && Math.abs(v.x - x) + Math.abs(v.y - y) <= G.mov(v) + 2) n++;
  return n;
}

export function bestAttack(b, u, spots) {
  const ws = G.weapons(u);
  if (!ws.length) return null;
  let best = null;
  const foes = b.units.filter((v) => v.alive && !G.allied(v.team, u.team));
  for (const i of spots) {
    const x = i % b.w, y = (i / b.w) | 0;
    const T = G.terr(b, x, y);
    for (const v of foes) {
      const d = Math.abs(v.x - x) + Math.abs(v.y - y);
      if (d > 8) continue;
      for (const w of ws) {
        if (!G.inRange(u, w, d)) continue;
        const f = G.forecast(b, u, v, w, x, y);
        const pa = f.a.hit / 100, dealt = f.a.dmg * f.a.n;
        let pk = 0;
        if (f.a.dmg >= v.hp) pk = f.a.n > 1 ? 1 - (1 - pa) * (1 - pa) : pa;
        else if (dealt >= v.hp) pk = pa * pa;
        const got = f.d ? f.d.dmg * f.d.n * (f.d.hit / 100) : 0;
        let sc = Math.min(v.hp, f.a.dmg * pa * f.a.n) + pk * 40 - got * 0.6 + (G.isLord(v) ? 4 : 0) + (G.staves(v).length ? 4 : 0) + T.av * 0.05 + (v.uid === b.goal.protect ? 8 : 0);
        if (got >= u.hp && u.team !== 'e') sc -= 30;
        if (f.a.dmg === 0) sc -= 5;
        if (!best || sc > best.sc) best = { sc, move: [x, y], act: { type: 'attack', id: w.id, to: v.uid } };
      }
    }
  }
  return best;
}

// 목표 쪽으로 걸어가기: 상대까지의 거리 지도(유닛 무시)로 가장 가까워지는 칸
function moveNear(b, u, R, spots, pick, keep) {
  const field = distField(b, u, b.units.filter((v) => v.alive && pick(v)).map((v) => [v.x, v.y]));
  let best = null;
  for (const i of spots) {
    const f = field[i];
    if (f == null || f === Infinity) continue;
    const sc = -Math.abs(f - keep) + G.terr(b, i % b.w, (i / b.w) | 0).av * 0.01;
    if (!best || sc > best.sc) best = { sc, i };
  }
  if (!best) return { move: [u.x, u.y], act: { type: 'wait' } };
  return { move: [best.i % b.w, (best.i / b.w) | 0], act: { type: 'wait' } };
}
export function distField(b, u, srcs) {
  const N = b.w * b.h, f = new Array(N).fill(Infinity), q = [];
  for (const [x, y] of srcs) { f[y * b.w + x] = 0; q.push(y * b.w + x); }
  // 간단한 다익스트라 (비용 1~3이라 버킷)
  const buckets = [q.slice()];
  for (let c = 0; c < buckets.length; c++) {
    const bq = buckets[c];
    if (!bq) continue;
    for (const i of bq) {
      if (f[i] < c) continue;
      const x = i % b.w, y = (i / b.w) | 0;
      for (const [dx, dy] of G.DIRS) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= b.w || ny >= b.h) continue;
        const k = G.cost(b, u, x, y); // 들어가는 칸 반대로 계산 (목표에서 거꾸로)
        const kk = G.cost(b, u, nx, ny);
        if (kk === Infinity) continue;
        const nc = c + (k === Infinity ? 1 : k);
        const ni = ny * b.w + nx;
        if (nc < f[ni]) { f[ni] = nc; (buckets[nc] || (buckets[nc] = [])).push(ni); }
      }
    }
  }
  return f;
}

function thiefPlan(b, u, R, spots) {
  // 지금 칸이 마을이나 상자면 털기
  const key = u.x + ',' + u.y;
  const goals = [];
  for (const k in b.villages) if (!b.visited[k] && G.tAt(b, ...k.split(',').map(Number)) === 'H') goals.push(k.split(',').map(Number));
  for (const k in b.chests) goals.push(k.split(',').map(Number));
  if (!goals.length) return null;
  for (const i of spots) {
    const x = i % b.w, y = (i / b.w) | 0;
    if (goals.some(([gx, gy]) => gx === x && gy === y)) return { move: [x, y], act: { type: 'raid' } };
  }
  const field = distField(b, u, goals);
  let best = null;
  for (const i of spots) { const f = field[i]; if (f !== Infinity && (!best || f < best.f)) best = { f, i }; }
  return best ? { move: [best.i % b.w, (best.i / b.w) | 0], act: { type: 'wait' } } : null;
}

// 정한 일을 실제로 하기 (화면은 move 애니메이션을 먼저 보여 주고 부름)
export function perform(b, u, plan) {
  const [x, y] = plan.move;
  if (x !== u.x || y !== u.y) G.moveUnit(b, u, x, y);
  const a = plan.act;
  if (a.type === 'attack') {
    const v = b.units.find((w) => w.uid === a.to);
    if (v && v.alive) return G.fight(b, u, v, ITEMS[a.id]) && G.finish(b, u);
  } else if (a.type === 'staff') {
    const v = b.units.find((w) => w.uid === a.to);
    if (v) return G.useStaff(b, u, ITEMS[a.id], v);
  } else if (a.type === 'raid') {
    const key = u.x + ',' + u.y;
    if (b.chests[key]) { const c = b.chests[key]; delete b.chests[key]; G.setT(b, u.x, u.y, 'f'); u.loot = c; b.ev.push({ type: 'raid', uid: u.uid, chest: 1, x: u.x, y: u.y }); }
    else if (b.villages[key]) { b.visited[key] = 1; G.setT(b, u.x, u.y, 'R'); b.ev.push({ type: 'raid', uid: u.uid, x: u.x, y: u.y }); }
  }
  G.finish(b, u);
}
