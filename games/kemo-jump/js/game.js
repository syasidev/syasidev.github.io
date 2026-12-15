// 케모미미 점프 모험: 판 만들기, 물리, 적, 아이템 (노드에서도 돌아감)
import { TILE, ROWS, CHUNKS, START, GOAL, levelPlan } from './data.js';

export const PH = { grav: 1900, jump: 700, cut: 260, run: 215, accG: 1900, accA: 1200, fric: 2200, maxFall: 900, coyote: 0.09, buffer: 0.12, pw: 20, ph: 28 };

function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

export function buildLevel(w, k) {
  const plan = levelPlan(w, k), R = rng(plan.seed);
  const pool = CHUNKS.map((c, i) => i).filter((i) => CHUNKS[i].tier <= plan.tier);
  const pick = [];
  let last = -1;
  for (let i = 0; i < plan.n; i++) {
    // 뒤쪽일수록 높은 등급
    const want = i >= plan.n / 2 ? pool.filter((j) => CHUNKS[j].tier === plan.tier) : pool;
    const from = (want.length ? want : pool).filter((j) => j !== last);
    const j = from[Math.floor(R() * from.length)];
    pick.push(j); last = j;
  }
  const parts = [START, ...pick.map((j) => CHUNKS[j]), GOAL];
  const rows = Array.from({ length: ROWS }, () => '');
  let cpCol = 0, col = 0;
  parts.forEach((p, pi) => {
    if (pi === Math.ceil(parts.length / 2)) cpCol = col + 1;
    for (let r = 0; r < ROWS; r++) rows[r] += p.rows[r];
    col += p.rows[0].length;
  });
  const grid = rows.map((r) => r.split(''));
  // 별 3개 고르기
  const ss = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < grid[0].length; c++) if (grid[r][c] === 'S') ss.push([c, r]);
  ss.sort((a, b) => a[0] - b[0]);
  let stars = [];
  if (ss.length >= 3) stars = [ss[0], ss[Math.floor(ss.length / 2)], ss[ss.length - 1]];
  else {
    stars = ss.slice();
    const coins = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < grid[0].length; c++) if (grid[r][c] === 'o') coins.push([c, r]);
    coins.sort((a, b) => a[0] - b[0]);
    while (stars.length < 3 && coins.length) stars.push(coins.splice(Math.floor(coins.length * (stars.length + 1) / 4), 1)[0]);
  }
  for (const [c, r] of ss) grid[r][c] = '.';
  stars.forEach(([c, r]) => { grid[r][c] = 'S'; });
  return { grid, W: grid[0].length, cpCol, name: `${w + 1}-${k + 1}` };
}

export function solid(L, c, r) {
  if (c < 0) return true;
  if (c >= L.W || r < 0 || r >= ROWS) return false;
  const t = L.grid[r][c];
  return t === '#' || t === '=' || t === '?' || t === 'X';
}

export function newGame(w, k) {
  const L = buildLevel(w, k);
  const G = { L, w, k, t: 0, coins: 0, stars: [false, false, false], hearts: 3, ev: [], over: false, won: false, cp: { x: 2 * TILE, y: 11 * TILE - PH.ph }, cpOn: false,
    p: null, en: [], items: [], fx: [] };
  let si = 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < L.W; c++) {
    const ch = L.grid[r][c], x = c * TILE, y = r * TILE;
    if (ch === 'o') G.items.push({ k: 'coin', x: x + 16, y: y + 16 });
    else if (ch === 'S') G.items.push({ k: 'star', x: x + 16, y: y + 16, i: si++ });
    else if (ch === 's') G.en.push({ k: 'slime', x: x + 4, y: y + TILE - 20, w: 24, h: 20, vx: -45, alive: true });
    else if (ch === 'h') G.en.push({ k: 'hog', x: x + 4, y: y + TILE - 20, w: 24, h: 20, vx: -32, alive: true, spiky: true });
    else if (ch === 'b') G.en.push({ k: 'bat', x0: x, y0: y, x, y, w: 24, h: 18, t: c, alive: true });
    else if (ch === 'G') G.goal = { x, y: y - TILE * 2, w: TILE, h: TILE * 3 };
    if ('osbhSG'.includes(ch)) L.grid[r][c] = '.';
  }
  G.p = spawnPlayer(G.cp);
  return G;
}
function spawnPlayer(cp) { return { x: cp.x, y: cp.y, vx: 0, vy: 0, ground: false, coy: 0, buf: 0, face: 1, inv: 0, dead: 0, jumping: false }; }

// 플레이어 물리 (적 없이). inp: { left, right, jump(누르는 중), jumpPressed(이번에 누름) }
export function physics(G, dt, inp) {
  const p = G.p, L = G.L;
  const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  if (dir) p.face = dir;
  const acc = p.ground ? PH.accG : PH.accA;
  if (dir) { p.vx += dir * acc * dt; p.vx = Math.max(-PH.run, Math.min(PH.run, p.vx)); }
  else if (p.ground) { const f = PH.fric * dt; p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f; }
  else p.vx *= Math.pow(0.5, dt * 2);
  if (inp.jumpPressed) p.buf = PH.buffer; else p.buf = Math.max(0, p.buf - dt);
  p.coy = p.ground ? PH.coyote : Math.max(0, p.coy - dt);
  let jumped = false;
  if (p.buf > 0 && p.coy > 0) { p.vy = -PH.jump; p.buf = 0; p.coy = 0; p.ground = false; p.jumping = true; jumped = true; }
  if (!inp.jump && p.jumping && p.vy < -PH.cut) p.vy = -PH.cut;
  if (p.vy >= 0) p.jumping = false;
  p.vy = Math.min(PH.maxFall, p.vy + PH.grav * dt);
  // x 이동
  p.x += p.vx * dt;
  let c0 = Math.floor(p.x / TILE), c1 = Math.floor((p.x + PH.pw - 0.01) / TILE);
  let r0 = Math.floor(p.y / TILE), r1 = Math.floor((p.y + PH.ph - 0.01) / TILE);
  for (let r = r0; r <= r1; r++) {
    if (p.vx > 0 && solid(L, c1, r)) { p.x = c1 * TILE - PH.pw; p.vx = 0; break; }
    if (p.vx < 0 && solid(L, c0, r)) { p.x = (c0 + 1) * TILE; p.vx = 0; break; }
  }
  // y 이동
  p.y += p.vy * dt;
  c0 = Math.floor(p.x / TILE); c1 = Math.floor((p.x + PH.pw - 0.01) / TILE);
  r0 = Math.floor(p.y / TILE); r1 = Math.floor((p.y + PH.ph - 0.01) / TILE);
  p.ground = false;
  let bump = null;
  for (let c = c0; c <= c1; c++) {
    if (p.vy > 0 && solid(L, c, r1)) { p.y = r1 * TILE - PH.ph; p.vy = 0; p.ground = true; break; }
    if (p.vy < 0 && solid(L, c, r0)) { p.y = (r0 + 1) * TILE; p.vy = 0; bump = [Math.floor((p.x + PH.pw / 2) / TILE), r0]; if (!solid(L, bump[0], r0)) bump[0] = c; break; }
  }
  // 가시
  let spike = false;
  for (let r = Math.floor((p.y + 8) / TILE); r <= Math.floor((p.y + PH.ph - 1) / TILE); r++) for (let c = Math.floor((p.x + 3) / TILE); c <= Math.floor((p.x + PH.pw - 3) / TILE); c++) {
    if (r >= 0 && r < ROWS && c >= 0 && c < L.W && L.grid[r][c] === '^' && p.y + PH.ph > r * TILE + 14) spike = true;
  }
  return { jumped, bump, spike, fell: p.y > ROWS * TILE + 40 };
}

const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

function hurt(G, fromX) {
  const p = G.p;
  if (p.inv > 0 || p.dead > 0) return;
  G.hearts--; p.inv = 1.3;
  p.vx = (p.x < fromX ? -1 : 1) * 220; p.vy = -320;
  G.ev.push({ type: 'hurt' });
  if (G.hearts <= 0) die(G);
}
function die(G) {
  G.p.dead = 1.2; G.ev.push({ type: 'die' });
}

export function step(G, dt, inp) {
  G.ev.length = 0;
  if (G.over || G.won) return G.ev;
  G.t += dt;
  const p = G.p, L = G.L;
  if (p.dead > 0) {
    p.dead -= dt; p.vy += PH.grav * dt * 0.6; p.y += p.vy * dt;
    if (p.dead <= 0) {
      if (G.hearts <= 0) { G.over = true; G.ev.push({ type: 'lose' }); return G.ev; }
      G.p = spawnPlayer(G.cp); G.p.inv = 1.5;
    }
    return G.ev;
  }
  if (p.inv > 0) p.inv -= dt;
  const r = physics(G, dt, inp);
  if (r.jumped) G.ev.push({ type: 'jump' });
  if (r.bump) {
    const [c, rr] = r.bump;
    if (L.grid[rr] && L.grid[rr][c] === '?') { L.grid[rr][c] = 'X'; G.coins++; G.fx.push({ k: 'coinpop', x: c * TILE + 16, y: rr * TILE - 8, t: 0 }); G.ev.push({ type: 'coin' }); }
    else G.ev.push({ type: 'bump' });
  }
  if (r.spike) { G.hearts = Math.max(0, G.hearts - 1); G.ev.push({ type: 'hurt' }); p.vy = -500; p.inv = 1.3; if (G.hearts <= 0) die(G); }
  if (r.fell) { G.hearts--; G.ev.push({ type: 'fall' }); if (G.hearts <= 0) { G.over = true; G.ev.push({ type: 'lose' }); } else { G.p = spawnPlayer(G.cp); G.p.inv = 1.5; } return G.ev; }
  // 중간 깃발
  if (!G.cpOn && p.x > L.cpCol * TILE) { G.cpOn = true; G.cp = { x: L.cpCol * TILE, y: 11 * TILE - PH.ph }; G.ev.push({ type: 'checkpoint' }); }
  // 적
  const pb = { x: p.x, y: p.y, w: PH.pw, h: PH.ph };
  for (const e of G.en) {
    if (!e.alive) { e.dead = (e.dead || 0) + dt; continue; }
    if (e.k === 'bat') { e.t += dt; e.x = e.x0 + Math.sin(e.t * 1.4) * 70; e.y = e.y0 + Math.sin(e.t * 2.8) * 22; }
    else {
      e.x += e.vx * dt;
      const front = e.vx > 0 ? e.x + e.w : e.x, c = Math.floor(front / TILE), rr = Math.floor((e.y + e.h - 1) / TILE);
      if (solid(L, c, rr) || !solid(L, c, rr + 1)) { e.vx = -e.vx; e.x += e.vx * dt * 2; }
    }
    if (Math.abs(e.x - p.x) > 600) continue;
    if (hit(pb, e)) {
      const stomp = p.vy > 60 && p.y + PH.ph - e.y < 14 && !e.spiky;
      if (stomp) { e.alive = false; p.vy = inp.jump ? -560 : -400; p.jumping = inp.jump; G.ev.push({ type: 'stomp' }); G.fx.push({ k: 'poof', x: e.x + e.w / 2, y: e.y + e.h / 2, t: 0 }); }
      else hurt(G, e.x + e.w / 2);
    }
  }
  // 아이템
  for (const it of G.items) {
    if (it.got) continue;
    if (Math.abs(it.x - (p.x + PH.pw / 2)) < 20 && Math.abs(it.y - (p.y + PH.ph / 2)) < 24) {
      it.got = true;
      if (it.k === 'coin') { G.coins++; G.ev.push({ type: 'coin' }); }
      else { G.stars[it.i] = true; G.ev.push({ type: 'star' }); G.fx.push({ k: 'sparkle', x: it.x, y: it.y, t: 0 }); }
    }
  }
  for (const f of G.fx) f.t += dt;
  G.fx = G.fx.filter((f) => f.t < 0.6);
  // 골
  if (G.goal && hit(pb, G.goal)) { G.won = true; G.ev.push({ type: 'win' }); }
  return G.ev;
}
