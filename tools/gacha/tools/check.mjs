// 노드 검사: node tools/gacha/tools/check.mjs
import * as G from '../js/gacha.js';
let bad = 0;
const ok = (c, msg) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + msg); if (!c) bad++; };
const near = (a, b, tol) => Math.abs(a - b) <= tol;

// 1) 천장 없는 기하분포: 평균 1/p
for (const p of [0.01, 0.03, 0.2]) {
  const r = G.normRule({ tiers: [{ name: 'A', p }, { name: 'B' }] });
  const e = G.exact(r, { k: 0, want: 'any', N: 1 });
  const s = G.stats(e.arrive[0], e.left[0]);
  ok(near(s.mean, 1 / p, 1e-6 / p), `기하분포 p=${p}: 평균 ${s.mean.toFixed(6)} = 1/p ${(1 / p).toFixed(6)}`);
  ok(near(s.sum, 1, 1e-9), `  확률 합 ${s.sum.toFixed(12)}`);
  const med = Math.ceil(Math.log(0.5) / Math.log(1 - p));
  ok(s.median === med, `  중앙값 ${s.median} = ${med}`);
  // N장: 음이항 평균 N/p
  const e3 = G.exact(r, { k: 0, want: 'any', N: 3 });
  ok(near(G.stats(e3.arrive[2]).mean, 3 / p, 1e-5 / p), `  3장 평균 ${G.stats(e3.arrive[2]).mean.toFixed(4)} = ${(3 / p).toFixed(4)}`);
}

// 2) 천장 90 소프트 천장: 알려진 평균 (5성 아무거나 약 62.30, 픽업 약 93.7)
const soft = G.normRule(G.PRESETS[0]);
const eA = G.exact(soft, { k: 0, want: 'any', N: 1 });
const sA = G.stats(eA.arrive[0]);
ok(near(sA.sum, 1, 1e-12), `소프트 천장 확률 합 ${sA.sum}`);
ok(sA.max === 90, `최대 ${sA.max}번`);
const eP = G.exact(soft, { k: 0, want: 'pick', N: 7 });
const sP = G.stats(eP.arrive[0]), sP7 = G.stats(eP.arrive[6]);
eP.arrive.forEach((a, j) => ok(near(G.stats(a).sum, 1, 1e-10), `  픽업 ${j + 1}장 확률 합 ${G.stats(a).sum.toFixed(12)}`));
console.log(`  5성 평균 ${sA.mean.toFixed(3)}, 중앙 ${sA.median}, 90% ${sA.p90} / 픽업 평균 ${sP.mean.toFixed(3)}, 최대 ${sP.max} / 7장 평균 ${sP7.mean.toFixed(2)} 최대 ${sP7.max}`);
ok(near(sA.mean, 62.297, 0.01), '5성 평균 약 62.30 (알려진 값)');
ok(near(sP.mean, sA.mean * 1.5, 1e-6), '반천장 50%: 픽업 평균 = 1.5 × 5성 평균');
const w1 = G.worstCase(soft, { k: 0, want: 'pick', N: 1 }), w7 = G.worstCase(soft, { k: 0, want: 'pick', N: 7 });
ok(w1 === 180 && w7 === 1260, `최악의 경우: 픽업 1장 ${w1}번, 7장 ${w7}번 (180, 1260)`);
ok(G.worstCase(G.normRule(G.PRESETS[2]), { k: 0, want: 'pick', N: 2, start: { spark: 50 } }) === 350, '교환형 2장 최악 = 350번 (교환 포인트 50에서)');
ok(G.worstCase(G.normRule(G.PRESETS[4]), { k: 0, want: 'pick', N: 1 }) === Infinity, '천장 없으면 최악은 끝없음');

// 3) 몬테카를로 100만 번과 비교
function mc(r, k, want, N, runs, multi, seed) {
  const rand = G.rng(seed);
  let sum = 0, sumsq = 0;
  for (let i = 0; i < runs; i++) {
    const st = G.newState(r); let got = 0, n = 0;
    while (got < N) {
      const res = multi ? G.pullMulti(r, st, rand) : [G.pullOnce(r, st, rand, false)];
      for (const x of res) {
        n++;
        if (x.tier === k && (want === 'any' || (x.pick && x.which === 0))) got++;
        if (want === 'pick' && r.spark && st.spark % r.spark === 0) got++;
        if (got >= N) break;
      }
    }
    sum += n; sumsq += n * n;
  }
  const m = sum / runs, sd = Math.sqrt(sumsq / runs - m * m);
  return { m, se: sd / Math.sqrt(runs) };
}
function cmp(label, r, k, want, N, multi, runs = 1e6) {
  const e = G.exact(r, { k, want, N, mode: multi ? 'multi' : 'single' });
  const ex = G.stats(e.arrive[N - 1]).mean;
  const t0 = Date.now();
  const s = mc(r, k, want, N, runs, multi, 12345 + N);
  const err = Math.abs(s.m - ex) / ex;
  ok(err < 0.01, `${label}: 정확 ${ex.toFixed(3)} / 몬테카를로 ${s.m.toFixed(3)} (±${(s.se * 2).toFixed(3)}) 오차 ${(err * 100).toFixed(3)}% [${Date.now() - t0}ms]`);
}
cmp('천장 90 소프트 · 5성 아무거나', soft, 0, 'any', 1, false);
cmp('천장 90 소프트 · 픽업 1장', soft, 0, 'pick', 1, false);
cmp('천장 90 소프트 · 4성 픽업 하나(3개 중)', soft, 1, 'pick', 1, false, 3e5);
cmp('천장 80 · 픽업 2개 중 하나 2장', G.normRule(G.PRESETS[1]), 0, 'pick', 2, false, 3e5);
cmp('천장 200 교환 · 픽업 1장', G.normRule(G.PRESETS[2]), 0, 'pick', 1, false, 3e5);
cmp('천장 100 · 10연 · A등급 아무거나', G.normRule(G.PRESETS[3]), 1, 'any', 1, true, 3e5);
cmp('천장 100 · 10연 · S 3장', G.normRule(G.PRESETS[3]), 0, 'pick', 3, true, 3e5);
// 10연 보장이 최고 등급일 때
const top = G.normRule({ tiers: [{ name: 'S', p: 0.02, pick: { rate: 0.5, guar: 1 } }, { name: 'A', p: 0.1 }, { name: 'B' }], multi: { g: 0 } });
cmp('10연에 최고 등급 보장 · 픽업', top, 0, 'pick', 1, true, 3e5);
const up = G.normRule({ tiers: [{ name: 'S', p: 0.01, hard: 50, soft: 30, step: 0.03 }, { name: 'A', p: 0.1, hard: 10, resetUp: true }, { name: 'B' }], multi: { g: 1 } });
cmp('위 등급이 아래 카운터 초기화 · A 아무거나 · 10연', up, 1, 'any', 2, true, 3e5);

// 4) 등급별 확률 합 = 1
let worst = 0;
for (const pr of G.PRESETS) {
  const r = G.normRule(pr);
  for (let c = 0; c < 200; c++) for (const f of [false, true]) {
    const p = G.tierProbs(r, r.tiers.map(() => c % 97), f);
    worst = Math.max(worst, Math.abs(p.reduce((a, b) => a + b, 0) - 1));
  }
  ok(G.checkRule(r).length === 0, `예시 규칙 '${r.name}' 점검 통과`);
}
ok(worst < 1e-12, `등급 확률 합 = 1 (가장 큰 차이 ${worst})`);
// 시작 상태: 카운터 89면 다음 한 번에 5성
const e89 = G.exact(soft, { k: 0, want: 'any', N: 1, start: { cnt: [89, 0, 0] } });
ok(near(e89.arrive[0][1], 1, 1e-12), '카운터 89 → 다음 뽑기에서 확정');
const eL = G.exact(soft, { k: 0, want: 'pick', N: 1, start: { loss: 1 } });
ok(near(G.stats(eL.arrive[0]).mean, sA.mean, 1e-9), '반천장 상태면 픽업 평균 = 5성 평균');

console.log(bad ? `\n${bad}개 실패` : '\n모두 통과');
process.exit(bad ? 1 : 0);
