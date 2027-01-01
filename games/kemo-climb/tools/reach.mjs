// 토토의 구름 탑: 닿는 곳 찾기 (생성기 gen.mjs와 검사기 check.mjs가 같이 씀)
// 게임과 같은 physics.js로 '서 있는 자리 → 힘·방향을 나눠 뛰어 보기'를 너비 우선으로 돈다.
import { TILE, COLS, FH, PW, PHT, PH, tick, launch, support, cell, FULL, floorOf } from '../js/physics.js';

export const KS = []; // 시험하는 힘 (걸음 수). 1/60초 간격
for (let k = 1; k <= PH.chMax; k += 2) KS.push(k);
if (KS[KS.length - 1] !== PH.chMax) KS.push(PH.chMax);

const NOIN = { walk: 0, c: false, dir: 0 };
const HOLD = { walk: 0, c: true, dir: 0 };
const MAXT = 4000;

function clone(p) { return { ...p }; }

// 한 번 뛰기를 끝까지 (멈출 때까지). 버섯에 닿을 때마다 '누르고 있어서 멈춤' 갈래도 만든다.
// 돌려주는 값: [{ x, y, t, stars:Set, tr?: [[x,y]...] }]  (떨어지는 중 끝나지 않으면 빠짐)
export function simulate(W, p0, power, dir, o = {}) {
  const p = clone(p0);
  launch(p, power, dir);
  const out = [];
  run(W, p, 0, o, out, new Set(), o.trace ? [] : null, 0);
  return out;
}
export function simulateFall(W, p0, o = {}) {
  const out = [];
  run(W, clone(p0), 0, o, out, new Set(), o.trace ? [] : null, 0);
  return out;
}

// 별 후보를 4칸 줄 묶음으로 나눠 둠 (빠르게)
function starBins(W) {
  if (W._sb && W._sbN === W.stars.length) return W._sb;
  const b = new Map();
  W.stars.forEach((s, i) => { const k = Math.floor(s.y / 64); if (!b.has(k)) b.set(k, []); b.get(k).push(i); });
  W._sb = b; W._sbN = W.stars.length;
  return b;
}
function touchStars(W, p, got) {
  if (!W.stars || !W.stars.length) return;
  const bins = starBins(W);
  const cx = p.x + PW / 2, cy = p.y + PHT / 2, k = Math.floor(cy / 64);
  for (let d = -1; d <= 1; d++) {
    const L = bins.get(k + d); if (!L) continue;
    for (const i of L) { const s = W.stars[i]; if (Math.abs(cx - s.x) < 12 && Math.abs(cy - s.y) < 14) got.add(i); }
  }
}

function run(W, p, t, o, out, got, tr, depth) {
  for (; t < MAXT; t++) {
    if (tr) tr.push([p.x, p.y, p.vy]);
    if (o.cut && p.y > o.cut) return;
    touchStars(W, p, got);
    if (p.ground && Math.abs(p.vx) < 1) { p.vx = 0; out.push({ x: p.x, y: p.y, t, stars: got, tr, ground: support(W, p) }); return; }
    const bx = p.x, by = p.y, bvx = p.vx, bvy = p.vy, bg = p.ground, btop = p.top;
    const ev = tick(W, p, NOIN);
    if (!bg && depth < 6 && ev.length && ev.includes('mush') && o.branch !== false) {
      // 누르고 있었으면 버섯 위에 멈춤
      const q = { ...p, x: bx, y: by, vx: bvx, vy: bvy, ground: false, top: btop };
      tick(W, q, HOLD);
      if (q.ground) out.push({ x: q.x, y: q.y, t: t + 1, stars: new Set(got), tr: tr ? tr.slice() : null, ground: support(W, q), held: depth + 1 });
      depth++;
    }
  }
}

// 서 있는 자리에서 걸어서 갈 수 있는 범위 [xa, xb]와 양쪽 끝에서 떨어지는지
export function walkRange(W, x, y) {
  const r = Math.round((y + PHT) / TILE);
  let xa = x, xb = x;
  const blocked = (nx) => {
    const c0 = Math.floor(nx / TILE), c1 = Math.floor((nx + PW - 0.001) / TILE);
    const r0 = Math.floor(y / TILE), r1 = Math.floor((y + PHT - 0.001) / TILE);
    for (let c = c0; c <= c1; c++) for (let rr = r0; rr <= r1; rr++) if (FULL[cell(W, c, rr)]) return true;
    return false;
  };
  const sup = (nx) => {
    const c0 = Math.floor(nx / TILE), c1 = Math.floor((nx + PW - 0.001) / TILE);
    for (let c = c0; c <= c1; c++) { const t = cell(W, c, r); if (FULL[t] || t === '-' || t === 'C') return true; }
    return false;
  };
  let fallL = false, fallR = false;
  while (true) { const nx = xa - 1; if (blocked(nx)) break; if (!sup(nx)) { fallL = true; break; } xa = nx; }
  while (true) { const nx = xb + 1; if (blocked(nx)) break; if (!sup(nx)) { fallR = true; break; } xb = nx; }
  return { xa, xb, r, fallL, fallR };
}

// 닿는 곳 전부. 돌려주는 값:
//  segs: Map(열쇠 → { r, xa, xb, y, floor, d(최소 동작 수), from }), goal(닿나), stars: [{ hits, robust }]
//  robust: 같은 곳에 떨어지는 힘이 이웃 3개 이상일 때만 길로 침 (사람이 할 만한 정밀도)
export function explore(W, start, o = {}) {
  const segKey = (x, y) => {
    const wr = walkRange(W, x, y);
    const top = wr.r;
    const isCloud = support(W, { x, y }) === 'C';
    const pkey = `${top}:${Math.floor(wr.xa / TILE)}`;
    return { key: isCloud ? `${top}:c${Math.round(x / 6)}` : pkey, pkey, wr, cloud: isCloud };
  };
  const segs = new Map();
  const queue = [];
  const s0 = segKey(start.x, start.y);
  segs.set(s0.key, { pkey: s0.pkey, r: s0.wr.r, xa: s0.wr.xa, xb: s0.wr.xb, y: start.y, lx: start.x, floor: floorOf(W, start.y), d: 0, from: null, how: null, cloud: s0.cloud });
  queue.push(s0.key);
  const stars = (W.stars || []).map(() => ({ hits: 0, robust: false, d: Infinity }));
  const edges = o.edges ? [] : null;
  let sims = 0;
  const step = o.xstep || 3;
  for (let qi = 0; qi < queue.length; qi++) {
    const key = queue[qi], S = segs.get(key);
    let xa = S.xa, xb = S.xb;
    if (S.cloud) { xa = Math.max(xa, S.lx - 8); xb = Math.min(xb, S.lx + 8); }
    const xs = [];
    for (let x = xa; x < xb; x += step) xs.push(x);
    xs.push(xb);
    const found = new Map(); // 닿은 곳 열쇠 → { robust, how }
    const addLanding = (res, how, robust) => {
      const k = segKey(res.x, res.y);
      if (S.cloud && k.pkey === S.pkey) return; // 밟은 분홍 구름은 곧 꺼지니 같은 구름에 다시 내리는 건 길이 아님
      const f = found.get(k.key);
      if (!f) found.set(k.key, { robust, how, res, k });
      else if (robust && !f.robust) { f.robust = true; f.how = how; f.res = res; }
    };
    for (const dir of [-1, 0, 1]) {
      const grid = []; // grid[xi][ki] = { outs, keys }
      for (const x of xs) {
        const p0 = { x, y: S.y, vx: 0, vy: 0, ground: true, ch: -1, face: 1, hold: false, top: S.y, from: S.y };
        const seq = [];
        for (const k of KS) {
          const outs = simulate(W, p0, k / PH.chMax, dir, { cut: S.y + (o.cutFloors || 1) * FH * TILE });
          sims++;
          const keys = [];
          for (const res of outs) {
            for (const si of res.stars) stars[si].hits++;
            keys.push(segKey(res.x, res.y).pkey + (res.held ? 'h' : ''));
          }
          seq.push({ outs, keys, k });
        }
        grid.push(seq);
      }
      // 믿을 만한 길: 힘 이웃 두 단계(±1/60초)와 양옆 자리(±4px)에서도 같은 곳
      for (let xi = 0; xi < grid.length; xi++) {
        const seq = grid[xi];
        for (let i = 0; i < seq.length; i++) {
          for (let j = 0; j < seq[i].outs.length; j++) {
            const res = seq[i].outs[j], kk = seq[i].keys[j];
            const kOk = i > 0 && i < seq.length - 1 && seq[i - 1].keys.includes(kk) && seq[i + 1].keys.includes(kk);
            const xOk = (xi === 0 || grid[xi - 1][i].keys.includes(kk)) && (xi === grid.length - 1 || grid[xi + 1][i].keys.includes(kk)) && grid.length > 1;
            const robust = kOk && xOk;
            addLanding(res, { x: xs[xi], dir, k: seq[i].k, held: res.held || 0 }, robust);
            if (robust) for (const si of res.stars) { stars[si].robust = true; stars[si].d = Math.min(stars[si].d, S.d + 1); }
          }
        }
      }
    }
    // 걸어서 떨어지기
    const wr = S.cloud ? null : { fallL: walkRange(W, S.xa, S.y).fallL, fallR: walkRange(W, S.xb, S.y).fallR };
    if (wr) for (const [side, fx] of [[-1, S.xa - 1], [1, S.xb + 1]]) {
      if (side < 0 ? !wr.fallL : !wr.fallR) continue;
      const p0 = { x: fx, y: S.y, vx: side * PH.walk, vy: 0, ground: false, ch: -1, face: side, hold: false, top: S.y, from: S.y };
      for (const res of simulateFall(W, p0, { cut: S.y + (o.cutFloors || 1) * FH * TILE })) addLanding(res, { walk: side }, true);
    }
    for (const [k2, f] of found) {
      if (edges) edges.push({ a: key, b: k2, robust: f.robust });
      if (!f.robust && !o.loose) continue;
      if (segs.has(k2)) continue;
      const wr2 = f.k.wr;
      segs.set(k2, { pkey: f.k.pkey, r: wr2.r, xa: wr2.xa, xb: wr2.xb, y: f.res.y, lx: f.res.x, floor: floorOf(W, f.res.y), d: S.d + 1, from: key, how: f.how, cloud: f.k.cloud });
      queue.push(k2);
    }
    if (o.maxNodes && queue.length > o.maxNodes) break;
  }
  let goal = null;
  if (W.goal) for (const [k, S] of segs) if (Math.abs(S.y + PHT - W.goal.y) < 1 && W.goal.x >= S.xa - 4 && W.goal.x <= S.xb + PW + 4) { if (!goal || S.d < goal.d) goal = S; }
  return { segs, stars, goal, sims, edges };
}

export function pathTo(segs, S) {
  const out = [];
  while (S) { out.push(S); S = S.from ? segs.get(S.from) : null; }
  return out.reverse();
}
