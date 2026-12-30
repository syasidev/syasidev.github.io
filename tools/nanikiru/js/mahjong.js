// 마작 패 계산: 샹텐 수, 유효패, 나니키루 문제 만들기 (노드에서도 돌아감)
// 패 번호 0~33: 만수 1~9 (0~8), 통수 1~9 (9~17), 삭수 1~9 (18~26), 자패 동남서북백발중 (27~33)

export const SUITS = ['m', 'p', 's', 'z'];
export const HONOR = ['동', '남', '서', '북', '백', '발', '중'];
export const SUIT_KO = { m: '만', p: '통', s: '삭' };

export const suitOf = (t) => SUITS[Math.floor(t / 9)];
export const numOf = (t) => t % 9 + 1;
export const isHonor = (t) => t >= 27;
export const isTerminal = (t) => t >= 27 || t % 9 === 0 || t % 9 === 8;

// 패 이름 (한국어): 3만, 5통, 7삭, 동, 백 …
export function tileName(t) {
  return t >= 27 ? HONOR[t - 27] : numOf(t) + SUIT_KO[suitOf(t)];
}

// 표기 '123m456p789s1122z' ↔ 패 목록
export function parse(str) {
  const out = []; let nums = [];
  for (const ch of String(str).replace(/\s+/g, '')) {
    if (/[0-9]/.test(ch)) nums.push(ch === '0' ? 5 : +ch);
    else if (/[mpsz]/.test(ch)) {
      const base = SUITS.indexOf(ch) * 9;
      for (const n of nums) { if (ch === 'z' && n > 7) throw new Error('자패는 1~7'); out.push(base + n - 1); }
      nums = [];
    } else throw new Error('알 수 없는 글자: ' + ch);
  }
  if (nums.length) throw new Error('끝에 m/p/s/z가 없어요');
  return out;
}
export function stringify(tiles) {
  const by = [[], [], [], []];
  for (const t of [...tiles].sort((a, b) => a - b)) by[Math.floor(t / 9)].push(numOf(t));
  return by.map((ns, i) => ns.length ? ns.join('') + SUITS[i] : '').join('');
}

export function counts(tiles) { const c = new Array(34).fill(0); for (const t of tiles) c[t]++; return c; }

// ── 샹텐 ──
// 한 가지 수패(9칸)에서 얻을 수 있는 (몸통 m, 탑쯔 t) 조합 중 버릴 게 없는 것들
const memo = new Map();
function suitPairs(c9) {
  const key = c9.join('');
  let r = memo.get(key);
  if (r) return r;
  const found = new Set();
  const a = c9.slice();
  (function rec(i, m, t) {
    while (i < 9 && !a[i]) i++;
    if (i >= 9) { found.add(m * 10 + t); return; }
    if (a[i] >= 3) { a[i] -= 3; rec(i, m + 1, t); a[i] += 3; }
    if (i <= 6 && a[i + 1] && a[i + 2]) { a[i]--; a[i + 1]--; a[i + 2]--; rec(i, m + 1, t); a[i]++; a[i + 1]++; a[i + 2]++; }
    if (a[i] >= 2) { a[i] -= 2; rec(i, m, t + 1); a[i] += 2; }
    if (i <= 7 && a[i + 1]) { a[i]--; a[i + 1]--; rec(i, m, t + 1); a[i]++; a[i + 1]++; }
    if (i <= 6 && a[i + 2]) { a[i]--; a[i + 2]--; rec(i, m, t + 1); a[i]++; a[i + 2]++; }
    a[i]--; rec(i, m, t); a[i]++;
  })(0, 0, 0);
  // 더 나쁜 조합은 뺌
  const list = [...found].map((v) => [Math.floor(v / 10), v % 10]);
  r = list.filter(([m, t]) => !list.some(([m2, t2]) => (m2 >= m && t2 >= t) && (m2 > m || t2 > t)));
  memo.set(key, r);
  return r;
}

function normalNoHead(c) {
  // 수패 셋 + 자패
  let combos = [[0, 0]];
  for (let s = 0; s < 3; s++) {
    const ps = suitPairs(c.slice(s * 9, s * 9 + 9));
    const next = [];
    for (const [m, t] of combos) for (const [m2, t2] of ps) next.push([m + m2, t + t2]);
    combos = next;
  }
  let hm = 0, ht = 0;
  for (let i = 27; i < 34; i++) { if (c[i] >= 3) hm++; else if (c[i] === 2) ht++; }
  let best = 99;
  for (const [m0, t0] of combos) {
    const m = m0 + hm, t = Math.min(t0 + ht, 4 - Math.min(m, 4));
    best = Math.min(best, 8 - 2 * Math.min(m, 4) - t);
  }
  return best;
}

export function shantenNormal(c) {
  let best = normalNoHead(c);
  for (let i = 0; i < 34; i++) if (c[i] >= 2) {
    c[i] -= 2;
    // 머리가 있으면 몸통+탑쯔는 4개까지라 같은 식에서 1을 뺌
    best = Math.min(best, normalNoHead(c) - 1);
    c[i] += 2;
  }
  return best;
}
export function shantenChiitoi(c) {
  let pairs = 0, kinds = 0;
  for (let i = 0; i < 34; i++) if (c[i]) { kinds++; if (c[i] >= 2) pairs++; }
  return 6 - pairs + Math.max(0, 7 - kinds);
}
export function shantenKokushi(c) {
  let kinds = 0, pair = 0;
  for (let i = 0; i < 34; i++) if (isTerminal(i) && c[i]) { kinds++; if (c[i] >= 2) pair = 1; }
  return 13 - kinds - pair;
}
// 셋 중 가장 작은 것과 어느 꼴인지
export function shanten(c, opt = {}) {
  const n = shantenNormal(c);
  const ch = opt.noChiitoi ? 99 : shantenChiitoi(c);
  const k = opt.noKokushi ? 99 : shantenKokushi(c);
  const s = Math.min(n, ch, k);
  return { s, form: s === n ? 'normal' : s === ch ? 'chiitoi' : 'kokushi', n, ch, k };
}

// 13장 손패의 유효패: 뽑으면 샹텐이 줄어드는 패와 남은 장수
// seen = 이미 보이는 패 수 (손패 14장 기준)
export function ukeire(c13, seen, opt) {
  const base = shanten(c13, opt).s;
  const tiles = []; let total = 0;
  for (let t = 0; t < 34; t++) {
    const left = 4 - seen[t];
    if (left <= 0) continue;
    c13[t]++;
    const s = shanten(c13, opt).s;
    c13[t]--;
    if (s < base) { tiles.push({ t, left }); total += left; }
  }
  return { base, tiles, total };
}

// 14장 손패에서 버림패마다 결과 (같은 패는 한 번만)
export function analyze(tiles14, opt) {
  const c = counts(tiles14);
  const res = [];
  for (let d = 0; d < 34; d++) if (c[d]) {
    c[d]--;
    const u = ukeire(c, counts(tiles14), opt);
    const sh = shanten(c, opt);
    c[d]++;
    res.push({ d, s: u.base, form: sh.form, tiles: u.tiles, total: u.total });
  }
  res.sort((a, b) => a.s - b.s || b.total - a.total || a.d - b.d);
  const best = res[0];
  for (const r of res) r.best = r.s === best.s && r.total === best.total;
  return res;
}

// ── 문제 만들기 ──
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
}
const pick = (r, a) => a[Math.floor(r() * a.length)];

// 다 된 손패(몸통 4 + 머리) 하나를 만들고 몇 장을 바꿔 '거의 된' 손패를 만듦
function nearHand(r, suits, honors) {
  const c = new Array(34).fill(0), out = [];
  const add = (t) => { if (c[t] >= 4) return false; c[t]++; out.push(t); return true; };
  const pool = [];
  for (const s of suits) for (let n = 0; n < 9; n++) pool.push(s * 9 + n);
  if (honors) for (let i = 27; i < 34; i++) pool.push(i);
  let guard = 0;
  while (out.length < 12 && guard++ < 200) {
    const t = pick(r, pool);
    if (t < 27 && t % 9 <= 6 && r() < 0.7) {
      if (c[t] < 4 && c[t + 1] < 4 && c[t + 2] < 4) { add(t); add(t + 1); add(t + 2); }
    } else if (c[t] <= 1) { add(t); add(t); add(t); }
  }
  while (out.length < 14 && guard++ < 400) { const t = pick(r, pool); if (c[t] <= 2) { add(t); add(t); } }
  return { out: out.slice(0, 14), pool };
}

export const LEVELS = {
  easy: { name: '쉬움', change: [3, 4], gap: [6, 99], minOpt: 2, maxBest: 2 },
  normal: { name: '보통', change: [4, 5], gap: [2, 6], minOpt: 3, maxBest: 2 },
  hard: { name: '어려움', change: [4, 6], gap: [1, 3], minOpt: 4, maxBest: 3 },
};
export const MODES = {
  mix: { name: '섞어서', suits: [0, 1, 2], honors: true },
  chin: { name: '한 가지 수패', suits: null, honors: false },
};

export function makeProblem(seed, level = 'normal', mode = 'mix') {
  const r = rng(seed), L = LEVELS[level], M = MODES[mode];
  for (let tries = 0; tries < 400; tries++) {
    const suits = M.suits || [Math.floor(r() * 3)];
    const { out, pool } = nearHand(r, suits, M.honors && r() < 0.8);
    if (out.length < 14) continue;
    const c = counts(out);
    // 몇 장을 다른 패로 바꿈
    const k = L.change[0] + Math.floor(r() * (L.change[1] - L.change[0] + 1));
    const hand = out.slice();
    for (let i = 0; i < k; i++) {
      const at = Math.floor(r() * 14);
      for (let g = 0; g < 30; g++) {
        const t = mode === 'mix' && r() < 0.25 ? Math.floor(r() * 34) : pick(r, pool);
        if (c[t] < 4) { c[hand[at]]--; c[t]++; hand[at] = t; break; }
      }
    }
    const s0 = shanten(counts(hand)).s;
    if (s0 < 0 || s0 > (level === 'easy' ? 2 : 3)) continue;
    const res = analyze(hand);
    const top = res[0];
    // 쉬움·보통은 일반 꼴(몸통 4 + 머리)이 정답인 문제만
    if (level !== 'hard' && top.form !== 'normal') continue;
    const same = res.filter((x) => x.s === top.s);
    const bestN = same.filter((x) => x.best).length;
    if (same.length < L.minOpt || bestN > L.maxBest) continue;
    const second = same.find((x) => !x.best);
    if (!second) continue;
    const gap = top.total - second.total;
    if (gap < L.gap[0] || gap > L.gap[1]) continue;
    // 쯔모 패는 손패 중 하나 (정답이 아닌 것이 더 많게)
    const tsumo = hand[Math.floor(r() * 14)];
    const rest = hand.slice(); rest.splice(rest.indexOf(tsumo), 1); rest.sort((a, b) => a - b);
    return { seed, level, mode, hand: [...rest, tsumo], res, shanten: top.s };
  }
  return null;
}
