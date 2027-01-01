// 토토의 구름 탑: 탑 검사기
//   node games/kemo-climb/tools/check.mjs
// 1) 게임과 같은 physics.js로 시작 자리부터 닿는 곳을 모두 찾는다 (서 있는 자리마다 걷기 범위를 4px 간격으로, 방향 3개 × 힘 37단계).
//    힘이 이웃 3단계(±1/60초)에서도 같은 곳에 내리는 뛰기만 길로 친다.
// 2) 꼭대기(달 당근)와 별 조각 10개에 닿는지, 층마다 최소 몇 번 뛰어야 하는지 (너무 쉬운 지름길이 없는지).
// 3) 찾은 길을 game.js 의 step()에 실제 입력(걷기·누르고 있기·떼기)으로 넣어 꼭대기까지 가는지 다시 돌려 본다 (꺼지는 구름도 진짜로 꺼짐).
import { TOWER } from '../js/tower.js';
import { TILE, COLS, FH, PW, PHT, PH, support, cell } from '../js/physics.js';
import { NF, ZONES, zoneOf, STAR_COUNT } from '../js/data.js';
import { explore, pathTo, walkRange } from './reach.mjs';
import { newRun, step, heightOf, bodyFloor, TOP_M } from '../js/game.js';

let bad = 0;
const ok = (c, msg) => { console.log((c ? '  ✓ ' : '  ✗ ') + msg); if (!c) bad++; };
const W = { rows: TOWER.rows, H: TOWER.rows.length, NF, info: TOWER.info, gone: () => false, stars: TOWER.stars, goal: TOWER.goal };

console.log(`탑: ${NF}층, ${TOWER.rows.length}줄, 꼭대기 ${TOP_M}m, 시드 ${TOWER.seed}`);
ok(TOWER.rows.every((r) => r.length === COLS && /^[.#IM\-CF]+$/.test(r)), '지도 글자와 너비');
ok(TOWER.stars.length === STAR_COUNT, `별 조각 ${TOWER.stars.length}개`);
ok(TOWER.flags.length === NF, `깃발 ${TOWER.flags.length}개 (층마다)`);
for (const F of TOWER.flags) if (!support(W, { x: F.x, y: F.y })) ok(false, `깃발 ${F.f} 아래가 비어 있음`);
for (const n of TOWER.npcs) { const c = Math.floor(n.x / TILE), r = Math.round(n.y / TILE); if (!'#IM-'.includes(cell(W, c, r))) ok(false, `친구 ${n.id} 발밑이 비어 있음`); }
const zonesSeen = new Set(TOWER.info.map((i) => i.z));
ok(zonesSeen.size === ZONES.length, `구역 ${zonesSeen.size}곳`);

const t0 = Date.now();
const ex = explore(W, TOWER.start, { xstep: 4 });
console.log(`닿는 자리 ${ex.segs.size}곳, 시뮬레이션 ${ex.sims.toLocaleString()}번, ${((Date.now() - t0) / 1000).toFixed(1)}초`);
ok(!!ex.goal, `꼭대기(달 당근)에 닿음${ex.goal ? ` — 최소 ${ex.goal.d}번 움직임` : ''}`);
ex.stars.forEach((s, i) => ok(s.robust, `별 조각 ${i + 1} (${TOWER.stars[i].f + 1}층${TOWER.stars[i].hidden ? ', 숨은 방' : ''}) 닿음 — 닿는 뛰기 ${s.hits}가지`));

// 층마다: 그 층에 처음 닿는 최소 움직임 수
const firstD = Array(NF).fill(Infinity);
for (const S of ex.segs.values()) firstD[S.floor] = Math.min(firstD[S.floor], S.d);
const per = [];
for (let f = 1; f < NF; f++) per.push(firstD[f] - firstD[f - 1]);
const minPer = Math.min(...per), avgPer = per.reduce((a, b) => a + b, 0) / per.length;
console.log(`  층마다 최소 움직임: ${per.join(' ')}`);
ok(minPer >= 3, `모든 층이 최소 3번 넘게 뛰어야 오름 (가장 적은 층 ${minPer}번, 평균 ${avgPer.toFixed(1)}번)`);
// 정밀도를 안 따지면 (힘 한 단계만 맞아도) 얼마나 줄어드나
const loose = explore(W, TOWER.start, { xstep: 4, loose: true });
ok(loose.goal && loose.goal.d >= ex.goal.d * 0.8, `아슬아슬한 뛰기까지 쳐도 크게 줄지 않음 (${loose.goal ? loose.goal.d : '—'}번)`);

// 3) 게임 코드로 다시 돌리기
if (ex.goal) {
  const path = pathTo(ex.segs, ex.goal);
  const G = newRun('real');
  const p = G.p;
  let t = 0, fail = null;
  const run = (inp, n) => { for (let i = 0; i < n; i++) { const ev = step(G, inp); t++; if (G.done) return ev; } };
  const settle = () => { for (let i = 0; i < 2400 && !(p.ground && Math.abs(p.vx) < 1); i++) run({ walk: 0, c: false, dir: 0 }, 1); };
  const walkTo = (x) => {
    for (let i = 0; i < 3000; i++) {
      const dx = x - p.x;
      const ice = support(G.W, p) === 'I';
      if (Math.abs(dx) < 0.3 && Math.abs(p.vx) < 1) return;
      let w = 0;
      if (ice) { const stop = p.vx * p.vx / (2 * PH.iceDec); if (Math.abs(dx) > 0.3 && (Math.sign(p.vx) !== Math.sign(dx) || stop < Math.abs(dx) - 0.3)) w = Math.sign(dx); }
      else w = Math.abs(dx) >= PH.walk / 120 ? Math.sign(dx) : 0;
      if (!ice && w === 0) return;
      run({ walk: w, c: false, dir: 0 }, 1);
      if (!p.ground) return;
    }
  };
  for (let i = 1; i < path.length && !fail; i++) {
    const S = path[i], how = S.how;
    if (how.walk) {
      for (let j = 0; j < 2000 && p.ground; j++) run({ walk: how.walk, c: false, dir: 0 }, 1);
      settle();
    } else {
      walkTo(how.x);
if (Math.abs(p.x - how.x) > 1) console.log(`    (걷기 어긋남 ${i}: ${p.x.toFixed(2)} → ${how.x.toFixed(2)}, vx ${p.vx.toFixed(1)}, 땅 ${support(G.W, p)})`);
      run({ walk: 0, c: true, dir: how.dir }, how.k);
      // 버섯에 붙잡기: held번째로 버섯에 닿을 때 누르고 있기
      let nm = 0;
      const air = (c) => { const ev = step(G, { walk: 0, c, dir: how.dir }); t++; for (const e of ev) if (e.type === 'mush') nm++; };
      air(false);
      for (let j = 0; j < 2400 && !(p.ground && Math.abs(p.vx) < 1) && !G.done; j++) air(!!how.held && nm >= how.held - 1);
      if (how.held) run({ walk: 0, c: false, dir: 0 }, 1);
    }
    if (G.done) break;
    const r = Math.round((p.y + PHT) / TILE);
    if (r !== S.r || p.x < S.xa - 3 || p.x > S.xb + 3) fail = `${i}번째 움직임 (${bodyFloor(p) + 1}층): ${S.r}줄에 내려야 하는데 ${r}줄 x=${p.x.toFixed(1)} ${JSON.stringify(how)}`;
  }
  if (!G.done && !fail) { walkTo(TOWER.goal.x - PW / 2); run({ walk: 0, c: false, dir: 0 }, 2); }
  ok(G.done && !fail, `게임 코드로 꼭대기까지 ${fail || `(점프 ${G.jumps}번, ${Math.round(t / 120)}초, 떨어짐 ${G.falls}번, 최고 ${Math.floor(G.maxH)}m)`}`);
}
console.log(bad ? `\n문제 ${bad}개` : '\n모두 통과');
process.exit(bad ? 1 : 0);
