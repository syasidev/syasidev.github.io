// 케모미미 별빛 달리기 검사기: node games/kemo-run/tools/check.mjs [--bot N]
// 1) 모든 조각이 모든 빠르기(320~640)에서 기본 몸(두 번 점프, 능력 없음)으로 넘을 수 있는지 (장애물 상자를 여유만큼 키워서)
// 2) 처음·끝 두 칸이 빈 땅인지, 별사탕을 얼마나 먹을 수 있는지
// 3) --bot N: 사람 흉내 봇으로 끝없이 달리기 N판 + 에피소드 전부를 돌려 거리·점수·길이를 봄
import { CHUNKS, GATE, START, FINISH } from '../js/chunks.js';
import { PARSED, Course, episodeCourse } from '../js/course.js';
import { plan } from '../js/plan.js';
import { bodyParams, newBody } from '../js/phys.js';
import { EPISODES, HEROES, CELL } from '../js/data.js';
import { botRun } from './bot.mjs';

const SPEEDS = [320, 360, 400, 440, 480, 520, 560, 600, 640];
const MARGIN = 3;
let bad = 0;
const P = bodyParams();
const zoneCount = {};
const oi = process.argv.indexOf('--only');
const ONLY = oi > 0 ? process.argv[oi + 1].split(',') : null;
for (const c of [...CHUNKS, GATE, START, FINISH]) {
  if (ONLY && !ONLY.includes(c.id)) continue;
  const p = PARSED[c.id];
  const rowsW = c.rows.map((r) => r.length);
  if (new Set(rowsW).size > 1) console.log(`  · ${c.id}: 줄 길이가 다름 ${rowsW.join(',')}`);
  // 처음·끝 두 칸
  for (const col of [0, 1, p.w - 2, p.w - 1]) {
    if (!p.floor[col]) { console.log(`✗ ${c.id}: ${col}칸에 땅이 없음`); bad++; }
    if (p.haz.some((h) => h.col === col && h.r <= 3) || p.plats.some((q) => q.x0 <= col * CELL && q.x1 > col * CELL && q.top <= 80)) { console.log(`✗ ${c.id}: ${col}칸이 비어 있지 않음`); bad++; }
  }
  const course = new Course(); course.add(p, 0, () => 0.5, { moon: true });
  const fails = [];
  let minFrac = 1;
  const total = course.items.filter((it) => it.k === 'candy' || it.k === 'big').length;
  for (const sp of SPEEDS) {
    const r = plan(course, { x0: 0, xEnd: p.len - CELL, sp, body: newBody(), P, margin: MARGIN });
    if (!r.ok) fails.push(`${sp}(${Math.round(r.x / CELL)}칸)`);
    else if (total && (sp === 320 || sp === 480 || sp === 640)) {
      // 별사탕만 세어 얼마나 먹을 수 있나
      const c2 = new Course(); c2.add(p, 0, () => 0.5, { moon: true });
      c2.items = c2.items.filter((it) => it.k === 'candy' || it.k === 'big').map((it) => ({ ...it, k: 'candy' }));
      const r2 = plan(c2, { x0: 0, xEnd: p.len - CELL, sp, body: newBody(), P, margin: 0, value: true });
      minFrac = Math.min(minFrac, r2.val / total);
    }
  }
  zoneCount[c.z] = (zoneCount[c.z] || 0) + 1;
  if (fails.length) { bad++; console.log(`✗ ${c.id} (구역 ${c.z}, 단계 ${c.lv}) 못 넘는 빠르기: ${fails.join(' ')}`); }
  else console.log(`✓ ${c.id.padEnd(6)} ${String(p.w).padStart(3)}칸  별사탕 ${total}개 중 최소 ${Math.round(minFrac * 100)}% 먹을 수 있음`);
}
// 구역마다 달별 조각이 3개 이상
for (let z = 0; z < 6; z++) {
  const n = CHUNKS.filter((c) => c.z === z && PARSED[c.id].items.some((it) => it.k === 'moon')).length;
  const lv1 = CHUNKS.filter((c) => c.z === z && PARSED[c.id].items.some((it) => it.k === 'moon')).map((c) => c.lv);
  if (n < 3) { bad++; console.log(`✗ 구역 ${z}: 달별 조각이 ${n}개`); }
  console.log(`  구역 ${z}: 조각 ${zoneCount[z]}개, 달별 조각 단계 ${lv1.join(',')}`);
}
// 에피소드: 달별 3개, 길이
for (const ep of EPISODES) {
  const c = episodeCourse(ep.n);
  const moons = c.items.filter((it) => it.k === 'moon').length;
  if (moons < 3) { bad++; console.log(`✗ 에피소드 ${ep.n + 1}: 달별 ${moons}개`); }
  const sec = c.finishX / ep.sp;
  console.log(`  에피소드 ${String(ep.n + 1).padStart(2)} ${ep.name.padEnd(8)} ${Math.round(c.finishX / CELL)}m ${ep.sp}px/s ${sec.toFixed(0)}초 별사탕 ${c.candyTotal} 달별 ${moons}`);
}
console.log(bad ? `\n문제 ${bad}개` : '\n모든 조각 통과');

const bi = process.argv.indexOf('--bot');
if (bi > 0) {
  const n = +process.argv[bi + 1] || 5;
  const skill = +(process.argv[bi + 2] || 0.9);
  for (const h of ['miyu', 'kongi', 'bori', 'ru']) {
    const res = [];
    for (let i = 0; i < n; i++) res.push(botRun({ mode: 'endless', hero: h, lv: 1, seed: 100 + i, skill }));
    const avg = (f) => (res.reduce((a, r) => a + f(r), 0) / res.length);
    console.log(`봇 ${h} 솜씨 ${skill}: 평균 ${avg((r) => r.dist).toFixed(0)}m ${avg((r) => r.score).toFixed(0)}점 ${avg((r) => r.t / 60).toFixed(1)}분 구역 ${avg((r) => r.zone).toFixed(1)} 코인 ${avg((r) => r.coins).toFixed(0)} 맞음 ${avg((r) => r.hits).toFixed(1)} 낙하 ${avg((r) => r.falls).toFixed(1)} 보너스 ${avg((r) => r.bonus).toFixed(1)}  (${res.map((r) => r.dist).join(' ')})`);
  }
  let clear = 0;
  for (const ep of EPISODES) {
    const r = botRun({ mode: 'ep', ep: ep.n, hero: 'miyu', lv: 1, seed: 7, skill });
    if (r.clear) clear++;
    console.log(`  에피소드 ${ep.n + 1}: ${r.clear ? '도착' : '실패 ' + r.dist + 'm'} 별 ${r.stars} 체력 ${Math.round(r.hp)} 별사탕 ${r.candy}/${r.candyTotal}`);
  }
  console.log(`에피소드 ${clear}/${EPISODES.length} 도착`);
}
