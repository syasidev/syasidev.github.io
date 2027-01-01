// 토토의 구름 탑: 탑 만들기 → js/tower.js 를 쓴다.
//   node games/kemo-climb/tools/gen.mjs [시드]
// 만드는 법: 시작 발판에서 '게임과 같은 물리로 한 번 뛰어 본 뒤, 내려오는 자리에 다음 발판을 놓는다'를 꼭대기까지 되풀이.
// 놓은 발판은 힘 ±1/60초에도 같은 곳에 내려야 받아들인다. 지나간 자리(궤적)는 비워 두기로 적어 두고,
// 그 밖에 장식 발판·벽 혹·숨은 방을 채운 뒤 숨은 별 조각 자리를 고른다. 마지막 확인은 check.mjs.
import { writeFileSync } from 'node:fs';
import { TILE, COLS, FH, PW, PHT, PH } from '../js/physics.js';
import { ZONES, NF, zoneOf, zoneStart, FRIENDS, STAR_COUNT } from '../js/data.js';
import { simulate, explore, walkRange, KS } from './reach.mjs';

const T0 = Date.now();
const SEED = +(process.argv[2] || 2027);
const ONLY = process.argv.includes('--only');
const H = NF * FH;
let R = mulberry(SEED);
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
const rf = (a, b) => a + R() * (b - a);
const pickW = (arr) => arr[Math.floor(R() * arr.length)];

// 구역별 손맛
const P = {
  root:  { len: [3, 5], rise: [2, 4], pow: [0.2, 0.95], pillar: 0.35, decoy: 5, bulge: 5 },
  mush:  { len: [2, 4], rise: [2, 5], pow: [0.2, 0.95], mush: 0.45, pillar: 0.1, decoy: 5, bulge: 2 },
  wind:  { len: [3, 4], rise: [2, 4], pow: [0.2, 1.0], pillar: 0.2, decoy: 4, bulge: 3 },
  ice:   { len: [4, 6], rise: [2, 4], pow: [0.25, 1.0], pillar: 0.2, decoy: 4, bulge: 4, type: 'I' },
  cloud: { len: [2, 4], rise: [2, 5], pow: [0.2, 1.0], decoy: 5, bulge: 0, cloud: true },
  star:  { len: [2, 3], rise: [3, 7], pow: [0.15, 1.0], pillar: 0.2, decoy: 5, bulge: 1 },
  moon:  { len: [2, 3], rise: [2, 5], pow: [0.2, 1.0], pillar: 0.25, decoy: 3, bulge: 2, fake: 3 }
};
const MOON_KIND = ['mush', 'wind', 'ice', 'cloud', 'star', 'wind'];

function floorTop(f) { return (NF - 1 - f) * FH; }
function floorOfRow(r) { return NF - 1 - Math.floor(r / FH); }

function build() {
  const rows = Array.from({ length: H }, () => Array(COLS).fill('.'));
  for (let r = 0; r < H; r++) { rows[r][0] = '#'; rows[r][COLS - 1] = '#'; }
  for (let r = H - 2; r < H; r++) for (let c = 0; c < COLS; c++) rows[r][c] = '#';
  // 층마다 바람·중력
  const info = [];
  let wsign = R() < 0.5 ? 1 : -1;
  for (let f = 0; f < NF; f++) {
    const z = ZONES[zoneOf(f)].id, k = f - zoneStart(zoneOf(f));
    let kind = z;
    if (z === 'moon') kind = MOON_KIND[k % MOON_KIND.length];
    const I = { z: zoneOf(f), kind, wind: 0, g: 1 };
    if (kind === 'wind') { I.wind = wsign * (z === 'moon' ? 160 : k === 0 ? 100 : ri(120, 170)); wsign = -wsign; }
    if (kind === 'star') I.g = 0.58;
    info.push(I);
  }
  const W = { rows, H, NF, info, gone: () => false, stars: [] };
  // 비워 둘 칸 (지나간 길): 열쇠 → 수
  const resv = new Map();
  const K = (c, r) => r * COLS + c;
  const isRes = (c, r) => (resv.get(K(c, r)) || 0) > 0;
  const addRes = (list, c, r) => { if (c < 0 || c >= COLS || r < 0 || r >= H) return; const k = K(c, r); resv.set(k, (resv.get(k) || 0) + 1); list.push(k); };
  const undoRes = (list) => { for (const k of list) resv.set(k, resv.get(k) - 1); };
  const set = (list, c, r, t) => { list.push([c, r, rows[r][c]]); rows[r][c] = t; };
  const undoSet = (list) => { for (let i = list.length - 1; i >= 0; i--) { const [c, r, t] = list[i]; rows[r][c] = t; } list.length = 0; };
  const free = (c, r) => c >= 1 && c <= COLS - 2 && r >= 0 && r < H && rows[r][c] === '.' && !isRes(c, r);

  function reserveTrace(list, tr) {
    for (const [x, y] of tr) {
      const c0 = Math.floor(x / TILE), c1 = Math.floor((x + PW - 0.001) / TILE);
      const r0 = Math.floor(y / TILE), r1 = Math.floor((y + PHT - 0.001) / TILE);
      for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) addRes(list, c, r);
    }
  }
  function trace(p0, k, dir, full) {
    const outs = simulate(W, p0, k / PH.chMax, dir, { trace: true, branch: false });
    if (!outs.length) return null;
    const o = outs[0];
    if (o.t > 1500) return null;
    return full ? { tr: o.tr, res: o } : o.tr;
  }
  // 궤적이 칸 줄 R의 위쪽 경계를 아래로 지나는 자리
  function crossings(tr, from) {
    const out = [];
    for (let i = Math.max(1, from); i < tr.length; i++) {
      const [x, y, vy] = tr[i], py = tr[i - 1][1];
      if (vy <= 0 || y <= py) continue;
      const Rr = Math.floor((y + PHT - 0.001) / TILE);
      if (py + PHT <= Rr * TILE + 0.01 && y + PHT > Rr * TILE) out.push({ R: Rr, x, i });
    }
    return out;
  }
  const bodyAt = (x, y) => ({ x, y, vx: 0, vy: 0, ground: true, ch: -1, face: 1, hold: false, top: y, from: y });
  let lastDir = 1;

  function tryStep(cur, pp, kind, zid) {
    const wr = walkRange(W, cur.lx, cur.y);
    let xa = wr.xa, xb = wr.xb;
    if (cur.type === 'C') { xa = Math.max(xa, cur.lx - 8); xb = Math.min(xb, cur.lx + 8); }
    const x = Math.round(rf(xa, xb));
    let dir = R() < 0.65 ? -lastDir : lastDir;
    const mid = (x + PW / 2) / TILE;
    if (mid < 4) dir = 1; else if (mid > COLS - 4) dir = -1;
    if (R() < 0.08 && zid !== 'root') dir = 0;
    // 힘은 검사기가 시험하는 값(KS: 1/60초 간격) 중에서
    const k = KS[Math.max(1, Math.min(KS.length - 3, Math.round(rf(pp.pow[0], pp.pow[1]) * (KS.length - 1))))];
    const p0 = bodyAt(x, cur.y);
    const setL = [], resL = [];
    const fail = () => { undoSet(setL); return null; };
    let tr = trace(p0, k, dir);
    if (!tr) return fail();
    // 기둥 (벽에 튕기기)
    if (pp.pillar && R() < pp.pillar && dir !== 0) {
      const n = tr.length, i = ri(Math.floor(n * 0.15), Math.floor(n * 0.55));
      const [bx, by] = tr[i];
      const c = dir > 0 ? Math.floor((bx + PW) / TILE) + 1 : Math.floor(bx / TILE) - 1;
      const ra = Math.floor(by / TILE) - 1, rb = Math.floor((by + PHT) / TILE) + 1;
      if (c < 2 || c > COLS - 3) return fail();
      for (let r = ra; r <= rb; r++) if (!free(c, r)) return fail();
      for (let r = ra; r <= rb; r++) set(setL, c, r, '#');
      tr = trace(p0, k, dir);
      if (!tr) return fail();
    }
    // 버섯 (내려오다 닿으면 튀어 오름)
    let from = 0;
    if ((pp.mush && R() < pp.mush) || (kind === 'mush' && zid === 'moon' && R() < 0.5)) {
      const cs = crossings(tr, 0).filter((q) => q.R >= cur.r - 3 && q.R <= cur.r + 4);
      if (!cs.length) return fail();
      const q = pickW(cs);
      const ca = Math.floor(q.x / TILE), cb = Math.floor((q.x + PW - 0.001) / TILE);
      for (let c = ca; c <= cb; c++) if (!free(c, q.R) || !free(c, q.R - 1)) return fail();
      for (let c = ca; c <= cb; c++) set(setL, c, q.R, 'M');
      tr = trace(p0, k, dir);
      if (!tr) return fail();
      let b = -1;
      for (let i = 1; i < tr.length; i++) if (tr[i][2] < -PH.mush + 5 && tr[i - 1][2] > 0) { b = i; break; }
      if (b < 0) return fail();
      from = b;
    }
    // 내릴 자리
    const minR = cur.r - pp.rise[1], maxR = cur.r - pp.rise[0];
    let cs = crossings(tr, from).filter((q) => q.R >= minR && q.R <= maxR);
    cs = cs.filter((q) => q.R - floorTop(floorOfRow(q.R)) >= 3);
    if (!cs.length) return fail();
    const target = cur.r - ri(pp.rise[0], pp.rise[1]);
    cs.sort((a, b) => Math.abs(a.R - target) - Math.abs(b.R - target) || R() - 0.5);
    const q = cs[0];
    const ca = Math.floor(q.x / TILE), cb = Math.floor((q.x + PW - 0.001) / TILE);
    const pI0 = info[floorOfRow(q.R)];
    let L = Math.max(pI0.kind === 'ice' ? ri(4, 6) : ri(pp.len[0], pp.len[1]), cb - ca + 1);
    let c0 = ca - ri(0, L - (cb - ca + 1)), c1 = c0 + L - 1;
    if (c0 < 1) { c1 += 1 - c0; c0 = 1; }
    if (c1 > COLS - 2) { c0 -= c1 - (COLS - 2); c1 = COLS - 2; }
    const pI = info[floorOfRow(q.R)];
    let type = pp.type || '#';
    if (pI.kind === 'ice') type = 'I';
    if (pp.cloud || pI.kind === 'cloud') { const u = R(); type = u < 0.4 ? 'C' : u < 0.8 ? '-' : '#'; }
    for (let c = c0; c <= c1; c++) { if (!free(c, q.R)) return fail(); for (let d = 1; d <= 2; d++) if (!free(c, q.R - d)) return fail(); }
    if (c0 - 1 > 0 && rows[q.R][c0 - 1] !== '.') return fail();
    if (c1 + 1 < COLS - 1 && rows[q.R][c1 + 1] !== '.') return fail();
    for (let c = c0; c <= c1; c++) set(setL, c, q.R, type);
    // 확인: 힘 k-2, k, k+2 와 선 자리 ±6px 모두 이 발판에 멈춰야 함 (사람이 할 만한 정밀도)
    const trs = [];
    for (const [dx, kk] of [[0, k - 2], [0, k], [0, k + 2], [-6, k - 2], [-6, k], [-6, k + 2], [6, k - 2], [6, k], [6, k + 2], [-3, k], [3, k]]) {
      if (x + dx < xa || x + dx > xb) return fail();
      const t2 = trace(bodyAt(x + dx, cur.y), kk, dir, true);
      if (!t2) return fail();
      const last = t2.res;
      if (Math.abs(last.y + PHT - q.R * TILE) > 0.01) return fail();
      const mc = Math.floor((last.x + PW / 2) / TILE);
      if (mc < c0 - 1 || mc > c1 + 1) return fail();
      trs.push(t2);
    }
    for (const t2 of trs) reserveTrace(resL, t2.tr);
    for (let c = c0 - 1; c <= c1 + 1; c++) for (let d = 1; d <= 3; d++) addRes(resL, c, q.R - d);
    const land = trs[1].res;
    if (Math.abs(land.x - trs[0].res.x) > 40) return fail();
    lastDir = dir || lastDir;
    return { set: setL, res: resL, plat: { r: q.R, c0, c1, lx: land.x, y: land.y, type }, how: { x, k, dir } };
  }

  // 시작
  const startY = (H - 2) * TILE - PHT;
  let cur = { r: H - 2, c0: 1, c1: COLS - 2, lx: 3 * TILE + 3, y: startY, type: '#' };
  const stack = [];
  const path = [cur];
  let backs = 0, fails = 0;
  while (true) {
    const f = floorOfRow(cur.r - 1);
    if (f === NF - 1 && cur.r - floorTop(NF - 1) <= 8) break;
    const I = info[Math.min(NF - 1, floorOfRow(cur.r - 2))];
    const zid = ZONES[I.z].id;
    let ok = null;
    for (let att = 0; att < 160 && !ok; att++) ok = tryStep(cur, P[zid], I.kind, zid);
    if (ok) { stack.push(ok); path.push(ok.plat); cur = ok.plat; fails = Math.max(0, fails - 1); if (path.length % 20 === 0) console.log('  발판', path.length, '층', floorOfRow(cur.r - 1), '되돌림', backs, ((Date.now() - T0) / 1000).toFixed(1) + '초'); continue; }
    if (!stack.length) throw new Error('처음부터 막힘');
    const last = stack.pop(); path.pop();
    undoSet(last.set); undoRes(last.res);
    cur = path[path.length - 1];
    backs++; fails += 2;
    if (fails > 400 || backs > 20000) throw new Error('너무 많이 되돌림 ' + cur.r);
  }

  // ───── 장식 ─────
  const deco = [];
  const boxFree = (c0, c1, r0, r1) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { if (c < 1 || c > COLS - 2) continue; if (r < 0 || r >= H || rows[r][c] !== '.' || isRes(c, r)) return false; } return true; };
  for (let f = 0; f < NF; f++) {
    const I = info[f], zid = ZONES[I.z].id, pp = P[zid], top = floorTop(f);
    for (let n = 0; n < pp.bulge; n++) {
      const side = R() < 0.5 ? 0 : 1, w = ri(1, 3), h = ri(2, 4), r0 = ri(top + 2, top + FH - 5);
      const c0 = side ? COLS - 1 - w : 1, c1 = side ? COLS - 2 : w;
      if (!boxFree(c0 - (side ? 1 : 0), c1 + (side ? 0 : 1), r0 - 1, r0 + h)) continue;
      const t = I.kind === 'ice' ? 'I' : '#';
      for (let r = r0; r < r0 + h; r++) for (let c = c0; c <= c1; c++) rows[r][c] = t;
    }
    for (let n = 0; n < pp.decoy * 4 && deco.filter((d) => d.f === f).length < pp.decoy; n++) {
      const L = ri(pp.len[0], pp.len[1] + 1), r = ri(top + 3, top + FH - 3), c0 = ri(1, COLS - 1 - L);
      if (!boxFree(c0 - 1, c0 + L, r - 2, r + 1)) continue;
      let t = '#';
      if (I.kind === 'ice') t = 'I';
      if (I.kind === 'cloud') t = R() < 0.5 ? 'C' : '-';
      if (I.kind === 'mush' && R() < 0.4) t = 'M';
      for (let c = c0; c < c0 + L; c++) rows[r][c] = t;
      deco.push({ f, r, c0, L });
    }
    for (let n = 0; n < (pp.fake || 0) * 6 && deco.filter((d) => d.f === f && d.fake).length < pp.fake; n++) {
      const L = ri(2, 3), r = ri(top + 3, top + FH - 3), c0 = ri(1, COLS - 1 - L);
      if (!boxFree(c0 - 1, c0 + L, r - 2, r + 1)) continue;
      for (let c = c0; c < c0 + L; c++) rows[r][c] = 'F';
      deco.push({ f, r, c0, L, fake: true });
    }
  }

  // ───── 숨은 방과 별 조각 후보 ─────
  const cands = [], pockets = [];
  for (let f = 1; f < NF; f++) {
    const top = floorTop(f);
    for (let n = 0; n < 6; n++) {
      const side = R() < 0.5 ? 0 : 1, r0 = ri(top + 3, top + FH - 6);
      const c0 = side ? COLS - 5 : 1, c1 = c0 + 3;
      if (!boxFree(c0 - (side ? 1 : 0), c1 + (side ? 0 : 1), r0 - 1, r0 + 4)) continue;
      const cellsP = [];
      for (let c = c0; c <= c1; c++) { cellsP.push([c, r0, '#']); cellsP.push([c, r0 + 1, 'F']); cellsP.push([c, r0 + 2, 'F']); cellsP.push([c, r0 + 3, '#']); }
      for (const [c, r, t] of cellsP) rows[r][c] = t;
      pockets.push({ f, cells: cellsP });
      cands.push({ x: side ? (c0 + 2.5) * TILE : (c0 + 1.5) * TILE, y: (r0 + 2) * TILE, f, pocket: pockets.length - 1 });
      break;
    }
    for (let n = 0, got = 0; n < 40 && got < 5; n++) {
      const c = ri(2, COLS - 3), r = ri(top + 3, top + FH - 3);
      if (!boxFree(c - 1, c + 1, r - 1, r + 1)) continue;
      let near = false;
      for (let dr = -2; dr <= 2 && !near; dr++) for (let dc = -2; dc <= 2; dc++) if (isRes(c + dc, r + dr)) { near = true; break; }
      if (near) continue;
      cands.push({ x: (c + 0.5) * TILE, y: (r + 0.5) * TILE, f });
      got++;
    }
  }
  const goalPlat = path[path.length - 1];
  const goal = { x: goalPlat.lx + PW / 2, y: goalPlat.r * TILE };
  const start = { x: path[0].lx, y: startY };
  W.stars = cands.map((c) => ({ x: c.x, y: c.y }));
  W.goal = goal;
  writeFileSync('/tmp/claude-0/s/969536633960/scratchpad/fail.json', JSON.stringify({ rows: rows.map((r) => r.join('')), info, start, goal, path }));
  if (process.argv.includes('--dump')) throw new Error('dump');
  const t0 = Date.now();
  const ex = explore(W, start, { xstep: 4 });
  console.log(`  탐색: 자리 ${ex.segs.size}, 시뮬레이션 ${ex.sims}, ${((Date.now() - t0) / 1000).toFixed(1)}초, 꼭대기 ${ex.goal ? ex.goal.d + '번' : '못 감'}`);
  if (!ex.goal) { writeFileSync('/tmp/claude-0/s/969536633960/scratchpad/fail.json', JSON.stringify({ rows: rows.map((r) => r.join('')), info, start, goal, path })); let mx = 0; for (const S2 of ex.segs.values()) mx = Math.max(mx, S2.floor); throw new Error('꼭대기에 못 감 (최고 ' + (mx + 1) + '층)'); }
  // 구역마다 별 조각: 믿을 만하게 닿는 것 중 닿는 시뮬레이션 수가 적은(= 숨은) 것
  const perZone = [2, 1, 2, 1, 1, 2, 1];
  const chosen = [];
  for (let z = 0; z < ZONES.length; z++) {
    const pool = cands.map((c, i) => ({ ...c, i, ...ex.stars[i] })).filter((c) => zoneOf(c.f) === z && c.robust && c.hits >= 4);
    const pk = pool.filter((c) => c.pocket != null).sort((a, b) => a.hits - b.hits);
    const air = pool.filter((c) => c.pocket == null).sort((a, b) => a.hits - b.hits);
    const mine = [];
    if (pk.length) mine.push(pk[Math.min(pk.length - 1, 1)]);
    for (const c of air) { if (mine.length >= perZone[z]) break; if (mine.some((m) => m.f === c.f)) continue; mine.push(c); }
    if (mine.length < perZone[z]) throw new Error('별 조각 자리 부족: 구역 ' + z);
    chosen.push(...mine.slice(0, perZone[z]));
  }
  if (chosen.length !== STAR_COUNT) throw new Error('별 조각 수');
  const usedP = new Set(chosen.filter((c) => c.pocket != null).map((c) => c.pocket));
  pockets.forEach((pk, i) => { if (!usedP.has(i)) for (const [c, r] of pk.cells) rows[r][c] = '.'; });

  // 깃발 (쉬운 모드): 층마다 처음 닿는 길 발판 (꺼지는 구름은 빼고)
  const flags = [];
  for (const pl of path) {
    const f = floorOfRow(pl.r - 1);
    if (!flags[f] && pl.type !== 'C') flags[f] = { f, x: pl.lx, y: pl.y };
  }
  for (let f = 0; f < NF; f++) if (!flags[f]) throw new Error('깃발 없는 층 ' + f);
  // 친구
  const npcs = [];
  for (const fr of FRIENDS) {
    const zf = zoneStart(fr.zone) + (fr.id === 'ru' ? 0 : fr.id === 'poko' ? 3 : 1);
    const ps = path.filter((pl) => floorOfRow(pl.r - 1) === zf && pl.c1 - pl.c0 >= 1 && pl.type !== 'C');
    const pl = fr.id === 'ru' ? path[0] : ps[Math.floor(ps.length / 2)] || ps[0];
    if (!pl) throw new Error('친구 자리 없음 ' + fr.id);
    const x = fr.id === 'ru' ? 9 * TILE : (pl.lx + PW / 2 < (pl.c0 + pl.c1 + 1) * TILE / 2 ? (pl.c1 + 0.5) * TILE : (pl.c0 + 0.5) * TILE);
    npcs.push({ id: fr.id, x, y: pl.r * TILE });
  }
  const ariX = goalPlat.lx + PW / 2 < (goalPlat.c0 + goalPlat.c1 + 1) * TILE / 2 ? (goalPlat.c1 + 0.5) * TILE : (goalPlat.c0 + 0.5) * TILE;
  npcs.push({ id: 'ari', x: ariX, y: goalPlat.r * TILE });

  return { rows: rows.map((r) => r.join('')), info: info.map(({ z, kind, wind, g }) => ({ z, kind, wind, g })), start, goal,
    stars: chosen.map((c) => ({ x: c.x, y: c.y, f: c.f, hidden: c.pocket != null })), flags, npcs, steps: path.length - 1, backs };
}

for (let s = SEED; s < SEED + (ONLY ? 1 : 40); s++) {
  R = mulberry(s);
  try {
    const T = build();
    const rowsJs = T.rows.map((r, i) => `    '${r}',${i % FH === FH - 1 ? ' // ' + (NF - Math.floor(i / FH)) + '층' : ''}`).join('\n');
    const js = `// 자동 생성 (tools/gen.mjs 시드 ${s}). 손으로 고치면 node games/kemo-climb/tools/check.mjs 로 다시 확인\n` +
      `// 칸: . 빈칸  # 바위  I 얼음  M 버섯  - 나뭇가지 발판  C 꺼지는 구름  F 가짜 벽(지나감)\n` +
      `export const TOWER = {\n  seed: ${s},\n  start: ${JSON.stringify(T.start)},\n  goal: ${JSON.stringify(T.goal)},\n` +
      `  info: [\n${T.info.map((x) => '    ' + JSON.stringify(x)).join(',\n')}\n  ],\n` +
      `  stars: ${JSON.stringify(T.stars)},\n  flags: ${JSON.stringify(T.flags)},\n  npcs: ${JSON.stringify(T.npcs)},\n` +
      `  rows: [\n${rowsJs}\n  ]\n};\n`;
    writeFileSync(new URL('../js/tower.js', import.meta.url), js);
    console.log(`시드 ${s}: 발판 ${T.steps}개, 되돌림 ${T.backs}번 → js/tower.js`);
    break;
  } catch (e) { console.log(`시드 ${s} 실패: ${e.message}`); }
}
