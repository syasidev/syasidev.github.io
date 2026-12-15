// 케모미미 카트: 경주 진행 (노드에서도 돌아감)
import { RACERS, TRACKS, CLASSES, LAPS, ITEMS, itemTable } from './data.js';
import { buildTrack, nearest, STEP } from './track.js';

export const K = { vmax: 330, acc: 260, brake: 620, turn: 2.6, driftTurn: 1.45, r: 14, boostMul: 1.38, starMul: 1.2, offMul: 0.5 };

const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
let seedR = 1;
export function setSeed(s) { seedR = s >>> 0 || 1; }
function rnd() { seedR ^= seedR << 13; seedR >>>= 0; seedR ^= seedR >> 17; seedR ^= seedR << 5; seedR >>>= 0; return seedR / 4294967296; }

export function newRace(trackIdx, clsIdx, heroIdx, opts = {}) {
  const T = TRACKS[trackIdx], TR = buildTrack(T), cls = CLASSES[clsIdx];
  const order = opts.order || RACERS.map((_, i) => i).filter((i) => i !== heroIdx).concat([heroIdx]);
  const karts = order.map((ri, slot) => {
    const R = RACERS[ri];
    const back = 3 + slot * 3, i0 = (TR.N - back) % TR.N, p = TR.pts[i0];
    const side = (slot % 2 ? -1 : 1) * T.w * 0.22;
    return {
      ri, R, me: ri === heroIdx, x: p.x + p.nx * side, y: p.y + p.ny * side, a: p.a, v: 0,
      idx: i0, lap: -1, prog: 0, fin: null, item: null, roll: 0, boost: 0, star: 0, spin: 0, spinA: 0, drift: 0, driftDir: 0, off: false, inv: 0,
      ai: { lane: side, laneT: 1 + rnd() * 2, skill: 0.95 + rnd() * 0.05, useT: 0 }, lapT: [], lastLap: 0
    };
  });
  const boxes = [];
  for (const f of T.boxes) {
    const i = Math.floor(f * TR.N), p = TR.pts[i];
    for (const s of [-0.3, 0, 0.3]) boxes.push({ x: p.x + p.nx * s * T.w, y: p.y + p.ny * s * T.w, t: 0 });
  }
  return { T, TR, cls, karts, boxes, objs: [], t: 0, count: 3.2, phase: 'count', ev: [], endT: 0, ti: trackIdx };
}

function rankList(G) {
  return G.karts.slice().sort((a, b) => {
    if (a.fin != null && b.fin != null) return a.fin - b.fin;
    if (a.fin != null) return -1; if (b.fin != null) return 1;
    return b.prog - a.prog;
  });
}
export function ranks(G) { const L = rankList(G); G.karts.forEach((k) => { k.rank = L.indexOf(k); }); return L; }

function giveItem(G, k) {
  const tab = itemTable(k.rank, G.karts.length);
  let sum = 0; for (const [, w] of tab) sum += w;
  let r = rnd() * sum;
  for (const [id, w] of tab) { r -= w; if (r <= 0) { k.item = id; break; } }
  if (!k.item) k.item = 'carrot';
  k.roll = 0.9;
}

export function useItem(G, k) {
  if (!k.item || k.roll > 0 || k.spin > 0 || G.phase !== 'race' || k.fin != null) return false;
  const it = k.item; k.item = null;
  if (it === 'carrot') { k.boost = Math.max(k.boost, 1.3); G.ev.push({ type: 'boost', k }); }
  else if (it === 'candy') { k.star = 4; G.ev.push({ type: 'star', k }); }
  else if (it === 'bubble') { G.objs.push({ k: 'bubble', x: k.x - Math.cos(k.a) * 30, y: k.y - Math.sin(k.a) * 30, t: 0, owner: k }); G.ev.push({ type: 'drop', k }); }
  else if (it === 'yarn') {
    const L = rankList(G), me = L.indexOf(k), target = me > 0 ? L[me - 1] : null;
    G.objs.push({ k: 'yarn', p: k.idx + 3, side: nearest(G.TR, k.x, k.y, k.idx).side, x: k.x, y: k.y, t: 0, owner: k, target: target && target.fin == null ? target : null });
    G.ev.push({ type: 'throw', k });
  }
  return true;
}

function spinOut(G, k) {
  if (k.star > 0 || k.inv > 0 || k.spin > 0) return;
  k.spin = 1.1; k.inv = 2.2; k.v *= 0.35; k.drift = 0; k.boost = 0; G.ev.push({ type: 'spin', k });
}

// AI 조종 (플레이어 테스트 봇도 이걸 씀)
export function aiControl(G, k, dt) {
  const TR = G.TR, N = TR.N, T = G.T, ai = k.ai;
  ai.laneT -= dt;
  if (ai.laneT <= 0) { ai.laneT = 1.5 + rnd() * 2.5; ai.lane = (rnd() - 0.5) * T.w * 0.55; }
  // 앞에 아이템 상자가 있고 아이템이 없으면 그쪽으로
  let tgtSide = ai.lane;
  const la = Math.round(5 + k.v / 45);
  const tp = TR.pts[(k.idx + la) % N];
  if (!k.item) for (const b of G.boxes) if (b.t <= 0 && Math.hypot(b.x - tp.x, b.y - tp.y) < T.w * 0.6) { tgtSide = (b.x - tp.x) * tp.nx + (b.y - tp.y) * tp.ny; break; }
  // 비눗방울 피하기
  for (const o of G.objs) if (o.k === 'bubble' && Math.hypot(o.x - tp.x, o.y - tp.y) < 60) { const os = (o.x - tp.x) * tp.nx + (o.y - tp.y) * tp.ny; tgtSide = os > 0 ? os - 50 : os + 50; }
  const tx = tp.x + tp.nx * tgtSide, ty = tp.y + tp.ny * tgtSide;
  const want = Math.atan2(ty - k.y, tx - k.x), diff = wrapA(want - k.a);
  const steer = Math.max(-1, Math.min(1, diff * 2.8));
  // 코너 앞에서 속도 줄이기
  let bend = 0;
  for (let j = 2; j < 14 + k.v / 30; j += 2) bend = Math.max(bend, Math.abs(TR.pts[(k.idx + j) % N].bend));
  const turnMax = K.turn * k.R.hnd;
  const vSafe = turnMax * 0.92 * (8 * STEP) / Math.max(0.01, bend);
  const throttle = k.v < vSafe;
  const brake = k.v > vSafe * 1.25;
  // 아이템
  if (k.item && k.roll <= 0) {
    ai.useT -= dt;
    if (ai.useT <= 0) {
      let use = false;
      if (k.item === 'carrot') use = bend < 0.3;
      else if (k.item === 'candy') use = true;
      else if (k.item === 'yarn') { const L = rankList(G), me = L.indexOf(k); use = me === 0 || (me > 0 && L[me - 1].prog - k.prog < 60); }
      else if (k.item === 'bubble') use = G.karts.some((o) => o !== k && k.prog - o.prog > 2 && k.prog - o.prog < 25) || rnd() < 0.01;
      if (use) useItem(G, k); else ai.useT = 0.3 + rnd() * 0.6;
    }
  } else ai.useT = 1.5 + rnd() * 3;
  return { steer, gas: throttle, brake, drift: false };
}

function kartStep(G, k, dt, c) {
  const TR = G.TR, T = G.T;
  if (k.roll > 0) k.roll -= dt;
  if (k.inv > 0) k.inv -= dt;
  if (k.star > 0) k.star -= dt;
  if (k.boost > 0) k.boost -= dt;
  const nr = nearest(TR, k.x, k.y, k.idx);
  // 바퀴 수
  if (nr.i < TR.N * 0.25 && k.idx > TR.N * 0.75) { k.lap++; onLap(G, k); }
  else if (nr.i > TR.N * 0.75 && k.idx < TR.N * 0.25) k.lap--;
  k.idx = nr.i;
  k.prog = k.lap * TR.N + k.idx;
  k.off = Math.abs(nr.side) > T.w / 2 + 4;
  if (k.spin > 0) {
    k.spin -= dt; k.spinA += dt * 14; k.v = Math.max(0, k.v - 300 * dt);
  } else {
    k.spinA = 0;
    let vmax = K.vmax * G.cls.mult * k.R.spd;
    if (!k.me) vmax *= G.cls.ai * k.ai.skill * (k.rb || 1);
    if (k.boost > 0) vmax *= K.boostMul;
    if (k.star > 0) vmax *= K.starMul;
    if (k.off && k.boost <= 0 && k.star <= 0) vmax *= K.offMul;
    if (k.fin != null) vmax *= 0.6;
    if (k.boost > 0) k.v += 900 * dt;
    else if (c.gas) k.v += K.acc * k.R.acc * dt * (k.v < vmax * 0.5 ? 1.4 : 1);
    else k.v -= 160 * dt;
    if (c.brake) k.v -= K.brake * dt;
    if (k.v > vmax) k.v = Math.max(vmax, k.v - 500 * dt);
    if (k.v < 0) k.v = 0;
    // 조향과 드리프트
    let turn = c.steer * K.turn * k.R.hnd * Math.min(1, k.v / 110);
    if (c.drift && k.v > 150 && (k.drift > 0 || Math.abs(c.steer) > 0.3)) {
      if (k.drift === 0) { k.driftDir = Math.sign(c.steer) || 1; G.ev.push({ type: 'driftStart', k }); }
      k.drift += dt;
      // 드리프트 방향으로 꺾이고, 반대로 누르면 덜 꺾임
      turn = k.driftDir * K.turn * k.R.hnd * (0.55 + 0.6 * Math.max(0, c.steer * k.driftDir) + (c.steer * k.driftDir < 0 ? -0.25 : 0)) * K.driftTurn * 0.8;
      k.v -= 30 * dt;
    } else if (k.drift > 0) {
      const lvl = k.drift >= 1.6 ? 2 : k.drift >= 0.7 ? 1 : 0;
      if (lvl) { k.boost = Math.max(k.boost, (lvl === 2 ? 1.1 : 0.6) * (k.R.drift || 1)); G.ev.push({ type: 'boost', k, lvl }); }
      k.drift = 0;
    }
    k.a = wrapA(k.a + turn * dt);
  }
  // 움직이기 (드리프트 땐 살짝 바깥으로 미끄러짐)
  const slide = k.drift > 0 ? -k.driftDir * 0.28 : 0;
  k.x += Math.cos(k.a + slide) * k.v * dt; k.y += Math.sin(k.a + slide) * k.v * dt;
  // 부드러운 벽: 트랙에서 너무 멀어지면 되돌림
  const lim = T.w / 2 + 110;
  if (Math.abs(nr.side) > lim) {
    const p = TR.pts[nr.i], over = Math.abs(nr.side) - lim, s = Math.sign(nr.side);
    k.x -= p.nx * s * over; k.y -= p.ny * s * over; k.v *= 0.97;
  }
}

function onLap(G, k) {
  if (k.lap <= 0) { k.lastLap = G.t; return; }
  k.lapT.push(G.t - k.lastLap); k.lastLap = G.t;
  if (k.lap >= LAPS && k.fin == null) {
    k.fin = G.t; G.ev.push({ type: 'finish', k });
  } else if (k.me) G.ev.push({ type: k.lap === LAPS - 1 ? 'final' : 'lap', k });
}

// c: 플레이어 입력 { steer, gas, brake, drift, item(이번에 누름) }
export function step(G, dt, c) {
  G.ev.length = 0;
  if (G.phase === 'count') {
    const before = Math.ceil(G.count);
    G.count -= dt;
    if (Math.ceil(G.count) !== before && G.count > 0) G.ev.push({ type: 'count', n: Math.ceil(G.count) });
    if (G.count <= 0) { G.phase = 'race'; G.ev.push({ type: 'go' }); G.karts.forEach((k) => { k.lastLap = 0; }); }
    return G.ev;
  }
  if (G.phase === 'race' || G.phase === 'finish') G.t += dt;
  ranks(G);
  const me = G.karts.find((k) => k.me);
  for (const k of G.karts) {
    // 고무줄: 플레이어와 멀면 조금 조절
    if (!k.me) { const gap = (k.prog - me.prog) * STEP; k.rb = gap < -500 ? 1.07 : gap < -200 ? 1.03 : gap > 600 ? 0.95 : 1; }
    let ctl;
    if (k.me && k.fin == null && !c.auto) { ctl = c; if (c.item) useItem(G, k); }
    else ctl = aiControl(G, k, dt);
    kartStep(G, k, dt, ctl);
  }
  // 부딪힘
  const ks = G.karts;
  for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
    const a = ks[i], b = ks[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d < K.r * 2 && d > 0.01) {
      if (a.star > 0 && b.star <= 0) spinOut(G, b);
      else if (b.star > 0 && a.star <= 0) spinOut(G, a);
      const push = (K.r * 2 - d) / 2, ux = dx / d, uy = dy / d;
      const wa = a.R.heavy ? 0.5 : 1, wb = b.R.heavy ? 0.5 : 1, s = wa + wb;
      a.x -= ux * push * 2 * wa / s; a.y -= uy * push * 2 * wa / s;
      b.x += ux * push * 2 * wb / s; b.y += uy * push * 2 * wb / s;
      if (a.me || b.me) G.ev.push({ type: 'bump' });
    }
  }
  // 아이템 상자
  for (const b of G.boxes) {
    if (b.t > 0) { b.t -= dt; continue; }
    for (const k of ks) if (Math.hypot(k.x - b.x, k.y - b.y) < 24) { b.t = 3; if (!k.item && k.fin == null) { giveItem(G, k); if (k.me) G.ev.push({ type: 'box' }); } break; }
  }
  // 놓인 것들
  for (const o of G.objs) {
    o.t += dt;
    if (o.k === 'bubble') {
      for (const k of ks) if (Math.hypot(k.x - o.x, k.y - o.y) < 22 && !(k === o.owner && o.t < 0.8)) { if (k.star <= 0) spinOut(G, k); o.dead = true; G.ev.push({ type: 'pop', x: o.x, y: o.y }); break; }
      if (o.t > 18) o.dead = true;
    } else if (o.k === 'yarn') {
      const TR = G.TR;
      o.p += 600 * dt / STEP;
      const i = Math.floor(o.p) % TR.N, pt = TR.pts[i];
      if (o.target) { const ts = nearest(TR, o.target.x, o.target.y, o.target.idx).side; o.side += Math.max(-1, Math.min(1, ts - o.side)) * 260 * dt; }
      o.x = pt.x + pt.nx * o.side; o.y = pt.y + pt.ny * o.side;
      for (const k of ks) if (k !== o.owner && Math.hypot(k.x - o.x, k.y - o.y) < 22) { spinOut(G, k); o.dead = true; G.ev.push({ type: 'pop', x: o.x, y: o.y }); break; }
      if (o.t > 6) o.dead = true;
    }
  }
  G.objs = G.objs.filter((o) => !o.dead);
  // 끝
  if (G.phase === 'race' && me.fin != null) { G.phase = 'finish'; G.endT = 0; }
  if (G.phase === 'finish') {
    G.endT += dt;
    if (G.endT > 3 || ks.every((k) => k.fin != null)) { G.phase = 'done'; ranks(G); G.ev.push({ type: 'done' }); }
  }
  return G.ev;
}

// 결과: 끝나지 않은 카트는 남은 거리로 시간 추정
export function results(G) {
  const L = rankList(G);
  return L.map((k, i) => {
    let t = k.fin;
    if (t == null) { const left = (LAPS * G.TR.N - k.prog) * STEP; t = G.t + left / (K.vmax * G.cls.mult * 0.9); }
    return { k, rank: i, t, best: k.lapT.length ? Math.min(...k.lapT) : null };
  });
}
