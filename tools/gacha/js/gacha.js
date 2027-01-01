// 가챠 규칙·정확한 확률 계산·시뮬레이션 (노드에서도 돌아감, 화면 코드 없음)
//
// 규칙 rule = {
//   id, name,
//   tiers: [ 위 등급부터. 마지막 등급은 '나머지' 확률 ]
//     { name, p (0~1, 기본 확률), hard (몇 번째에 확정, 0 = 없음),
//       soft (몇 번째부터 오름, 0 = 없음), step (한 번마다 오르는 확률 0~1),
//       resetUp (위 등급이 나와도 카운터 초기화),
//       pick: { rate (등급이 나왔을 때 픽업일 확률 0~1, 0 = 픽업 없음), count (픽업 수), guar (몇 번 놓치면 다음은 확정, 0 = 없음) } }
//   multi: { g (10연 보장 등급 번호, -1 = 없음) },
//   spark: 천장 교환 포인트 (몇 번 뽑으면 원하는 것 하나 교환, 0 = 없음)
// }
// 한 번 뽑을 때: 위 등급부터 차례로 q_i = rate(i, 카운터) 를 나눠 가짐 (남은 확률보다 크면 남은 만큼).
// 10연의 10번째 칸에서 아직 보장 등급 이상이 없었으면: 보장 등급보다 위는 그대로, 나머지는 모두 보장 등급.
// 카운터 c = 그 등급이 마지막으로 나온 뒤 뽑은 수. 이번 뽑기는 c+1번째.

export const clamp01 = (x) => Math.max(0, Math.min(1, x));

// n번째 뽑기(1부터)의 등급 확률
export function rateAt(t, n) {
  if (t.hard > 0 && n >= t.hard) return 1;
  let p = t.p;
  if (t.soft > 0 && t.step > 0 && n >= t.soft) p += t.step * (n - t.soft + 1);
  return clamp01(p);
}

// 카운터가 영향을 주는 범위: 0..size-1 (size = 확률이 1이 되는 첫 번째 뽑기 번호, 없으면 1)
export function counterSize(t) {
  if (t.hard > 0 || (t.soft > 0 && t.step > 0)) {
    const lim = t.hard > 0 ? t.hard : 1e6;
    for (let n = 1; n <= lim; n++) if (rateAt(t, n) >= 1) return n;
  }
  return 1;
}

const num = (v, d) => (Number.isFinite(+v) ? +v : d);

// 규칙 다듬기 (빠진 값 채우고, 범위 맞추기). 원래 것은 안 건드림
export function normRule(r) {
  const tiers = (r.tiers || []).map((t, i, a) => {
    const last = i === a.length - 1;
    const pk = t.pick || {};
    return {
      name: String(t.name || `${a.length - i}성`).slice(0, 12),
      p: last ? 0 : clamp01(num(t.p, 0)),
      hard: last ? 0 : Math.max(0, Math.min(2000, Math.round(num(t.hard, 0)))),
      soft: last ? 0 : Math.max(0, Math.min(2000, Math.round(num(t.soft, 0)))),
      step: last ? 0 : clamp01(num(t.step, 0)),
      resetUp: !!t.resetUp,
      pick: { rate: clamp01(num(pk.rate, 0)), count: Math.max(1, Math.min(20, Math.round(num(pk.count, 1)))), guar: Math.max(0, Math.min(5, Math.round(num(pk.guar, 0)))) }
    };
  });
  if (tiers.length) {
    // 마지막 등급 = 나머지
    const sum = tiers.slice(0, -1).reduce((s, t) => s + t.p, 0);
    tiers[tiers.length - 1].p = Math.max(0, 1 - sum);
  }
  const g = Math.round(num(r.multi && r.multi.g, -1));
  return {
    id: r.id, name: r.name,
    tiers,
    multi: { g: g >= 0 && g < tiers.length - 1 ? g : -1 },
    spark: Math.max(0, Math.min(5000, Math.round(num(r.spark, 0))))
  };
}

// 규칙 점검: 문제 목록 (빈 목록이면 괜찮음)
export function checkRule(r) {
  const out = [];
  if (r.tiers.length < 2) out.push('등급이 두 개 이상 있어야 해요');
  const sum = r.tiers.slice(0, -1).reduce((s, t) => s + t.p, 0);
  if (sum > 1 + 1e-9) out.push('위 등급 확률의 합이 100%를 넘어요');
  r.tiers.slice(0, -1).forEach((t) => {
    if (t.p <= 0 && !t.hard && !(t.soft && t.step)) out.push(`${t.name}: 확률이 0%라 절대 안 나와요`);
    if (t.soft && t.hard && t.soft > t.hard) out.push(`${t.name}: 소프트 천장이 천장보다 늦어요`);
  });
  return out;
}

// 한 번 뽑을 때 등급별 확률 (cnt: 카운터 배열, forced: 10연 보장 칸인지)
export function tierProbs(r, cnt, forced) {
  const T = r.tiers, n = T.length, out = new Float64Array(n);
  let m = 1;
  const g = forced ? r.multi.g : -1;
  for (let i = 0; i < n; i++) {
    let q;
    if (i === n - 1) q = m;
    else if (g >= 0 && i === g) q = m;
    else if (g >= 0 && i > g) q = 0;
    else q = rateAt(T[i], (cnt[i] || 0) + 1);
    q = Math.min(q, m);
    out[i] = q; m -= q;
    if (m <= 0) break;
  }
  return out;
}

// ───────────── 시뮬레이션 (실제로 뽑기) ─────────────

export function newState(r) {
  const n = r.tiers.length;
  return { cnt: new Array(n).fill(0), loss: new Array(n).fill(0), spark: 0, pulls: 0 };
}

// 시드 난수 (mulberry32)
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 한 번 뽑기. st를 바꾸고 결과 { tier, pick (픽업인지), which (픽업 몇 번째, 0 = 원하는 것), guar (확정으로 나옴), pity (몇 번째에 나왔나) }
export function pullOnce(r, st, rand, forced) {
  const pr = tierProbs(r, st.cnt, forced);
  let u = rand(), tier = pr.length - 1;
  for (let i = 0; i < pr.length; i++) { if (u < pr[i]) { tier = i; break; } u -= pr[i]; }
  const t = r.tiers[tier];
  const pity = st.cnt[tier] + 1;
  let pick = false, which = -1, guar = false;
  if (t.pick.rate > 0) {
    if (t.pick.guar > 0 && st.loss[tier] >= t.pick.guar) { pick = true; guar = true; }
    else pick = rand() < t.pick.rate;
    if (pick) { which = Math.floor(rand() * t.pick.count); st.loss[tier] = 0; }
    else st.loss[tier] = Math.min(t.pick.guar || 0, st.loss[tier] + 1);
  }
  for (let i = 0; i < st.cnt.length; i++) {
    if (i === tier || (i > tier && r.tiers[i].resetUp)) st.cnt[i] = 0;
    else st.cnt[i]++;
  }
  st.pulls++;
  if (r.spark) st.spark++;
  return { tier, pick, which, guar, pity };
}

// 10연: 10번째 칸 보장
export function pullMulti(r, st, rand) {
  const out = [];
  let got = false;
  for (let k = 0; k < 10; k++) {
    const forced = r.multi.g >= 0 && k === 9 && !got;
    const res = pullOnce(r, st, rand, forced);
    if (r.multi.g >= 0 && res.tier <= r.multi.g) got = true;
    out.push(res);
  }
  return out;
}

// ───────────── 정확한 계산 (동적 계획법) ─────────────
//
// opts = {
//   k: 목표 등급 번호, want: 'pick' (원하는 픽업 하나) | 'any' (그 등급 아무거나),
//   N: 목표 장수 (1~),
//   mode: 'single' | 'multi' (10연으로만 뽑음),
//   start: { cnt: [카운터], loss: 목표 등급 놓친 수, spark: 교환 포인트 },
//   maxT: 최대 뽑기 수 (기본 50000), eps: 남은 확률이 이보다 작으면 멈춤
// }
// 결과 { arrive: [Float64Array] (arrive[j][t] = j+1장째를 정확히 t번째 뽑기에서 얻을 확률, t=0은 이미), T, left: [끝까지 못 간 확률], states }
export function exact(r, opts) {
  const K = opts.k, tiers = r.tiers, tk = tiers[K];
  const N = Math.max(1, Math.min(30, opts.N | 0 || 1));
  const maxT = opts.maxT || 50000, eps = opts.eps == null ? 1e-11 : opts.eps;
  const want = opts.want === 'pick' && tk.pick.rate > 0 ? 'pick' : 'any';
  const st = opts.start || {};
  const multi = opts.mode === 'multi' && r.multi.g >= 0;
  const gT = multi ? r.multi.g : -1;
  const useGot = multi && gT <= K; // 보장 등급이 목표 등급 이하(=같거나 위)이면 상태에 '이번 10연에 나왔나'가 필요
  const sparkOn = want === 'pick' && r.spark > 0;

  // 상태 크기
  const sizes = [];
  for (let i = 0; i <= K; i++) sizes.push(counterSize(tiers[i]));
  const L = want === 'pick' ? tk.pick.guar : 0; // 놓친 수 0..L
  const nL = L + 1, nG = useGot ? 2 : 1;
  let nC = 1; sizes.forEach((s) => (nC *= s));
  const S = nC * nL * nG * N;
  if (S > 3e6) throw new Error('상태가 너무 많아요 (천장 수를 줄여 주세요)');

  // 상태 번호 = ((cIdx * nL + loss) * nG + got) * N + copies
  let cur = new Float64Array(S), nxt = new Float64Array(S);
  const c0 = sizes.map((s, i) => Math.min(s - 1, Math.max(0, (st.cnt && st.cnt[i]) | 0)));
  let cIdx0 = 0; for (let i = 0; i <= K; i++) cIdx0 = cIdx0 * sizes[i] + c0[i];
  const loss0 = Math.min(L, Math.max(0, st.loss | 0));
  const spark0 = sparkOn ? Math.max(0, st.spark | 0) % r.spark : 0;
  cur[((cIdx0 * nL + loss0) * nG + 0) * N + 0] = 1;

  // 카운터 묶음 풀기/묶기 미리 계산
  const cvec = new Int32Array(nC * (K + 1));
  for (let ci = 0; ci < nC; ci++) {
    let x = ci;
    for (let i = K; i >= 0; i--) { cvec[ci * (K + 1) + i] = x % sizes[i]; x = Math.floor(x / sizes[i]); }
  }
  // 결과 등급 j (0..K, K+1 = 목표보다 아래)일 때 다음 카운터 묶음
  const nextC = new Int32Array(nC * (K + 2));
  for (let ci = 0; ci < nC; ci++) {
    for (let j = 0; j <= K + 1; j++) {
      let idx = 0;
      for (let i = 0; i <= K; i++) {
        const c = cvec[ci * (K + 1) + i];
        let v;
        if (i === j || (i > j && tiers[i].resetUp)) v = 0;
        else v = Math.min(sizes[i] - 1, c + 1);
        idx = idx * sizes[i] + v;
      }
      nextC[ci * (K + 2) + j] = idx;
    }
  }
  // 카운터 묶음별 등급 확률 (보통/보장 칸)
  const probOf = (forced) => {
    const out = new Float64Array(nC * (K + 2));
    const cnt = new Array(tiers.length).fill(0);
    for (let ci = 0; ci < nC; ci++) {
      for (let i = 0; i <= K; i++) cnt[i] = cvec[ci * (K + 1) + i];
      const pr = tierProbs(r, cnt, forced);
      let below = 1;
      for (let j = 0; j <= K; j++) { out[ci * (K + 2) + j] = pr[j]; below -= pr[j]; }
      out[ci * (K + 2) + K + 1] = Math.max(0, below);
    }
    return out;
  };
  const PN = probOf(false), PF = multi ? probOf(true) : PN;

  const arrive = []; for (let j = 0; j < N; j++) arrive.push([0]);
  const pr = want === 'pick' ? tk.pick.rate : 1, inv = want === 'pick' ? 1 / tk.pick.count : 1;
  let alive = 1, t = 0;
  while (alive > eps && t < maxT) {
    t++;
    nxt.fill(0);
    const pos = (t - 1) % 10;
    const forcedSlot = multi && pos === 9;
    const reach = new Float64Array(N + 1); // 이번 뽑기에서 장수 도달
    for (let s = 0; s < S; s++) {
      const m = cur[s];
      if (m === 0) continue;
      const copies = s % N, r1 = (s - copies) / N;
      const got = r1 % nG, r2 = (r1 - got) / nG;
      const loss = r2 % nL, ci = (r2 - loss) / nL;
      const P = forcedSlot && !got ? PF : PN;
      const base = ci * (K + 2);
      for (let j = 0; j <= K + 1; j++) {
        const q = P[base + j];
        if (q === 0) continue;
        const ci2 = nextC[base + j];
        const got2 = useGot ? (pos === 9 ? 0 : (got || j <= gT ? 1 : 0)) : 0;
        if (j !== K) {
          put(ci2, loss, got2, copies, m * q, 0);
        } else if (want === 'any') {
          put(ci2, 0, got2, copies, m * q, 1);
        } else {
          // 픽업 판정
          const sure = L > 0 && loss >= L;
          const win = sure ? 1 : pr;
          if (win > 0) {
            put(ci2, 0, got2, copies, m * q * win * inv, 1);
            if (inv < 1) put(ci2, 0, got2, copies, m * q * win * (1 - inv), 0);
          }
          if (win < 1) put(ci2, Math.min(L, loss + 1), got2, copies, m * q * (1 - win), 0);
        }
      }
    }
    function put(ci2, loss2, got2, copies, mass, add) {
      let c2 = copies + add;
      if (sparkOn && (spark0 + t) % r.spark === 0) c2++;
      if (c2 >= N) { for (let j = copies; j < N; j++) reach[j] += mass; return; }
      for (let j = copies; j < c2; j++) reach[j] += mass;
      nxt[((ci2 * nL + loss2) * nG + got2) * N + c2] += mass;
    }
    for (let j = 0; j < N; j++) arrive[j].push(reach[j]);
    const tmp = cur; cur = nxt; nxt = tmp;
    alive = 0; for (let s = 0; s < S; s++) alive += cur[s];
  }
  // 못 간 확률 (장수별)
  const left = arrive.map((a) => Math.max(0, 1 - a.reduce((x, y) => x + y, 0)));
  return { arrive: arrive.map((a) => Float64Array.from(a)), T: t, left, states: S, N, want, multi };
}

// pmf(각 t의 확률)에서 통계
export function stats(pmf, left = 0) {
  let mean = 0, sum = 0, last = 0;
  for (let t = 0; t < pmf.length; t++) { mean += t * pmf[t]; sum += pmf[t]; if (pmf[t] > 1e-15) last = t; }
  const q = (x) => quantile(pmf, x);
  return { mean, sum, left, median: q(0.5), p90: q(0.9), p99: q(0.99), p10: q(0.1), max: left > 1e-9 ? Infinity : last };
}

// 누적 확률이 x 이상이 되는 가장 작은 t (없으면 Infinity)
export function quantile(pmf, x) {
  let c = 0;
  for (let t = 0; t < pmf.length; t++) { c += pmf[t]; if (c >= x - 1e-12) return t; }
  return Infinity;
}
export function cdfAt(pmf, t) {
  let c = 0; const e = Math.min(pmf.length - 1, Math.floor(t));
  for (let i = 0; i <= e; i++) c += pmf[i];
  return Math.min(1, c);
}
export function cdf(pmf) {
  const out = new Float64Array(pmf.length); let c = 0;
  for (let t = 0; t < pmf.length; t++) { c += pmf[t]; out[t] = Math.min(1, c); }
  return out;
}

// 가진 만큼을 넘어 더 필요한 뽑기 수의 기대값 E[max(0, T - have)]
export function expectedExtra(pmf, have, left = 0) {
  let e = 0;
  for (let t = Math.floor(have) + 1; t < pmf.length; t++) e += (t - have) * pmf[t];
  return left > 1e-9 ? Infinity : e;
}

// ───────────── 예시 규칙 ─────────────
const tier = (name, p, o = {}) => Object.assign({ name, p, hard: 0, soft: 0, step: 0, resetUp: false, pick: { rate: 0, count: 1, guar: 0 } }, o);

export const PRESETS = [
  {
    id: 'p-soft90', name: '천장 90·소프트 천장형',
    desc: '최고 등급 0.6%, 74번째부터 6%씩 올라 90번째 확정. 픽업 50%, 놓치면 다음은 픽업 확정. 4성은 10번째 확정.',
    tiers: [
      tier('5성', 0.006, { hard: 90, soft: 74, step: 0.06, pick: { rate: 0.5, count: 1, guar: 1 } }),
      tier('4성', 0.051, { hard: 10, soft: 9, step: 0.511, pick: { rate: 0.5, count: 3, guar: 1 } }),
      tier('3성', 0)
    ],
    multi: { g: -1 }, spark: 0
  },
  {
    id: 'p-soft80', name: '천장 80·픽업 75%형',
    desc: '최고 등급 0.7%, 63번째부터 7%씩 올라 80번째 확정. 픽업 75%(픽업 2개 중 하나), 놓치면 다음은 픽업 확정.',
    tiers: [
      tier('5성', 0.007, { hard: 80, soft: 63, step: 0.07, pick: { rate: 0.75, count: 2, guar: 1 } }),
      tier('4성', 0.06, { hard: 10, soft: 8, step: 0.6, pick: { rate: 0.75, count: 5, guar: 1 } }),
      tier('3성', 0)
    ],
    multi: { g: -1 }, spark: 0
  },
  {
    id: 'p-spark200', name: '천장 200 교환형',
    desc: '최고 등급 3%(그중 픽업 0.7%), 확률은 안 오름. 200번 뽑으면 원하는 것 하나 교환. 10연에 2성 이상 한 장 보장.',
    tiers: [
      tier('3성', 0.03, { pick: { rate: 0.7 / 3, count: 1, guar: 0 } }),
      tier('2성', 0.185),
      tier('1성', 0)
    ],
    multi: { g: 1 }, spark: 200
  },
  {
    id: 'p-hard100', name: '천장 100·픽업 확정형',
    desc: '최고 등급 2%, 100번째에 확정. 최고 등급은 언제나 픽업. 10연에 A등급 이상 한 장 보장.',
    tiers: [
      tier('S', 0.02, { hard: 100, pick: { rate: 1, count: 1, guar: 0 } }),
      tier('A', 0.08),
      tier('B', 0)
    ],
    multi: { g: 1 }, spark: 0
  },
  {
    id: 'p-plain', name: '천장 없는 고정 확률형',
    desc: '최고 등급 1%, 천장도 확률 상승도 없음 (기하분포). 10연에 SR 이상 한 장 보장.',
    tiers: [
      tier('SSR', 0.01, { pick: { rate: 1, count: 1, guar: 0 } }),
      tier('SR', 0.1),
      tier('R', 0)
    ],
    multi: { g: 1 }, spark: 0
  },
  {
    id: 'p-half150', name: '천장 150·반천장 없음형',
    desc: '최고 등급 1.5%, 150번째에 확정. 픽업 50%, 놓쳐도 다음 확정은 없음. 10연에 4성 이상 보장.',
    tiers: [
      tier('5성', 0.015, { hard: 150, pick: { rate: 0.5, count: 1, guar: 0 } }),
      tier('4성', 0.1),
      tier('3성', 0)
    ],
    multi: { g: 1 }, spark: 0
  }
];

// 최악의 경우 몇 번이면 반드시 N장 (끝이 없으면 Infinity). 목표가 최고 등급일 때만 정확 (아래 등급은 위 등급이 확정 칸을 가로챌 수 있어 null)
export function worstCase(r, opts) {
  const K = opts.k, tk = r.tiers[K], N = Math.max(1, opts.N | 0 || 1), st = opts.start || {};
  const want = opts.want === 'pick' && tk.pick.rate > 0 ? 'pick' : 'any';
  const sparkOn = want === 'pick' && r.spark > 0;
  if (K > 0 && !sparkOn) return null;
  const H = counterSize(tk), hasHard = K === 0 && rateAt(tk, H) >= 1 && (H > 1 || tk.p >= 1);
  let first = Infinity, every = Infinity;
  if (hasHard) {
    const c0 = Math.min(H - 1, Math.max(0, (st.cnt && st.cnt[K]) | 0));
    if (want === 'any' || tk.pick.rate >= 1) { first = H - c0; every = H; }
    else if (tk.pick.guar > 0 && tk.pick.count === 1) {
      const L = tk.pick.guar, l0 = Math.min(L, Math.max(0, st.loss | 0));
      first = H - c0 + H * (L - l0); every = H * (L + 1);
    }
  }
  const s0 = sparkOn ? Math.max(0, st.spark | 0) % r.spark : 0;
  if (!Number.isFinite(first) && !sparkOn) return Infinity;
  for (let T = 1; T <= 200000; T++) {
    const a = T >= first ? 1 + Math.floor((T - first) / every) : 0;
    const b = sparkOn ? Math.floor((s0 + T) / r.spark) : 0;
    if (a + b >= N) return T;
  }
  return Infinity;
}
