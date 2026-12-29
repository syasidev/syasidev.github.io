// 보스 행동 (노드에서도 돌아감). 보스마다 기술 목록이 있고, 하나가 끝나면 다음 기술을 고른다.
import { TL, tileAt } from './world.js';
import { BOSSES } from './data.js';

const SIZE = { gate: [2.2, 3], owl: [1.8, 1.7], clock: [1.6, 2.7], spider: [2.6, 1.5], catfish: [3.2, 1.6], crab: [3.2, 1.9], duke: [1.8, 2.1], shadow: [2.6, 3.4], ari: [1.4, 2.1] };
const hard = (t) => t === TL.SOLID || t === TL.BDOOR || t === TL.SLICK || t === TL.CRACK || t === TL.BREAK || t === TL.VOID || t === TL.DOOR || t === TL.GATE;
function arena(g, e) {
  const w = g.world, r = g.room;
  let fy = e.y; while (fy < r.y0 + r.h && !hard(tileAt(w, e.x, fy))) fy++;
  let cy = e.y; while (cy > r.y0 && !hard(tileAt(w, e.x, cy - 1))) cy--;
  const ly = Math.max(cy, fy - 4);
  let L = e.x; while (L > r.x0 && !hard(tileAt(w, L - 1, ly))) L--;
  let R = e.x; while (R < r.x0 + r.w - 1 && !hard(tileAt(w, R + 1, ly))) R++;
  // 물웅덩이 (메기): 물 위 2칸 줄로 너비를 다시 재고, 물 표면 줄에서 웅덩이를 찾음
  if (tileAt(w, e.x, e.y) === TL.WATER) {
    let sy = e.y; while (tileAt(w, e.x, sy - 1) === TL.WATER) sy--;
    const yy = sy - 2; L = e.x; while (L > r.x0 && !hard(tileAt(w, L - 1, yy))) L--; R = e.x; while (R < r.x0 + r.w - 1 && !hard(tileAt(w, R + 1, yy))) R++;
    const pools = []; let s0 = -1;
    for (let x = L; x <= R + 1; x++) { const wet = x <= R && tileAt(w, x, sy) === TL.WATER; if (wet && s0 < 0) s0 = x; if (!wet && s0 >= 0) { pools.push([s0, x]); s0 = -1; } }
    return { L, R: R + 1, F: sy + 2, C: cy, pools, surf: sy, bottom: sy + 2, cx: (L + R + 1) / 2 };
  }
  // 물웅덩이 (메기)
  const pools = [];
  let s = -1;
  for (let x = L; x <= R + 1; x++) {
    const wet = x <= R && tileAt(w, x, fy - 1) === TL.WATER;
    if (wet && s < 0) s = x; if (!wet && s >= 0) { pools.push([s, x]); s = -1; }
  }
  let wy = fy - 1; while (wy > cy && tileAt(w, Math.floor((pools[0] ? pools[0][0] + 1 : e.x)), wy - 1) === TL.WATER) wy--;
  let fyW = fy; if (pools.length) { const px = pools[0][0] + 1; fyW = wy; let y = wy; while (y < r.y0 + r.h && !hard(tileAt(w, px, y))) y++; fyW = y; }
  return { L, R: R + 1, F: fy, C: cy, pools, surf: wy, bottom: fyW, cx: (L + R + 1) / 2 };
}
export function newBoss(id, e, g) {
  const [w, h] = SIZE[id], A = arena(g, e), d = BOSSES[id];
  const b = { id, n: d.n, hp: d.hp, max: d.hp, w, h, x: e.x + 0.5 - w / 2, y: A.F - h, vx: 0, vy: 0, t: 0, face: -1, flash: 0, touch: 1, A, mv: null, last: '', intro: 1.6, rage: false, e, hitbox: true, guard: false, alpha: 1, n2: 0, ang: 0 };
  if (id === 'owl' || id === 'duke') b.y = Math.max(A.C + 1, A.F - 7.5);
  if (id === 'spider') { A.top = A.C; A.C = Math.max(A.C, A.F - 9); b.y = A.C; }
  if (id === 'shadow' || id === 'ari') { b.y = A.F - 7; b.x = A.cx - w / 2; b.fly = true; }
  if (id === 'catfish') { b.y = A.surf + 0.4; b.pool = A.pools.findIndex(([a, c]) => e.x >= a && e.x < c); if (b.pool < 0) b.pool = 0; }
  return b;
}
// ───── 쓸 도구 ─────
const P = (g) => ({ x: g.p.x + g.p.w / 2, y: g.p.y + g.p.h / 2 });
const cx = (b) => b.x + b.w / 2, cy = (b) => b.y + b.h / 2;
function shot(g, o) { g.shots.push(Object.assign({ from: 'f', kind: 'orb', r: 0.3, dmg: 1, life: 5, vx: 0, vy: 0 }, o)); }
function zone(g, x, y, w, h, warn, t, kind, dmg = 1) { g.zones.push({ x, y, w, h, warn, t, kind, dmg, w0: warn }); }
function aim(g, b, sp, off = 0, fromY) { const p = P(g), y0 = fromY ?? cy(b), a = Math.atan2(p.y - y0, p.x - cx(b)) + off; return { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp }; }
function ring(g, b, n, sp, kind, off = 0, extra = {}) { for (let i = 0; i < n; i++) { const a = off + i / n * Math.PI * 2; shot(g, Object.assign({ x: cx(b), y: cy(b), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, kind }, extra)); } }
const rnd = (a, c) => a + Math.random() * (c - a);
function moveTo(b, tx, ty, sp, dt) { const dx = tx - b.x, dy = ty - b.y, l = Math.hypot(dx, dy); if (l < sp * dt) { b.x = tx; b.y = ty; return true; } b.x += dx / l * sp * dt; b.y += dy / l * sp * dt; return false; }
function ground(b, dt, grav = 46) { b.vy += grav * dt; b.y += b.vy * dt; const fl = b.A.F - b.h; if (b.y >= fl) { b.y = fl; const land = b.vy > 6; b.vy = 0; return land ? 'land' : 'ground'; } return 'air'; }
function clampX(b) { const A = b.A; if (b.x < A.L) { b.x = A.L; return -1; } if (b.x + b.w > A.R) { b.x = A.R - b.w; return 1; } return 0; }
function pick(b, list) { const ok = list.filter((m) => m !== b.last || list.length === 1); const m = ok[Math.floor(Math.random() * ok.length)]; b.last = m; return m; }
// ───── 보스별 기술 ─────
// 기술 함수: (g, b, m, dt) → 끝나면 true. m.t는 기술을 시작한 뒤 흐른 시간
const MOVES = {
  gate: {
    list: (b) => b.rage ? ['walk', 'swing', 'stomp', 'combo', 'stomp'] : ['walk', 'swing', 'stomp'],
    walk(g, b, m, dt) { const d = Math.sign(P(g).x - cx(b)); b.face = d || b.face; b.x += b.face * (b.rage ? 4 : 3) * dt; clampX(b); ground(b, dt); b.anim = 'walk'; return m.t > 1.2 || Math.abs(P(g).x - cx(b)) < 2.2; },
    swing(g, b, m, dt) { if (!m.z) { m.z = 1; b.face = Math.sign(P(g).x - cx(b)) || b.face; const x = b.face > 0 ? b.x + b.w - 0.2 : b.x - 2.8; zone(g, x, b.y - 0.4, 3, b.h + 0.4, 0.5, 0.18, 'sword'); g.ev.push({ t: 'warn' }); } b.anim = m.t < 0.5 ? 'raise' : 'swing'; return m.t > 1.1; },
    combo(g, b, m, dt) { const k = Math.floor(m.t / 0.55); if (k < 3 && m.k !== k) { m.k = k; b.face = Math.sign(P(g).x - cx(b)) || b.face; b.x += b.face * 1.2; clampX(b); const x = b.face > 0 ? b.x + b.w - 0.2 : b.x - 2.8; zone(g, x, b.y - 0.4, 3, b.h + 0.4, 0.35, 0.16, 'sword'); } b.anim = 'swing'; return m.t > 1.9; },
    stomp(g, b, m, dt) {
      if (!m.j) { m.j = 1; const tx = P(g).x; b.vy = -17; m.vx = (tx - cx(b)) / 1.1; b.anim = 'jump'; }
      b.x += (m.vx || 0) * dt; clampX(b);
      const r = ground(b, dt);
      if (r === 'land' && !m.l) { m.l = 1; m.vx = 0; g.ev.push({ t: 'shake', a: 0.5 }); for (const d of [-1, 1]) shot(g, { x: cx(b), y: b.A.F - 0.45, vx: d * (b.rage ? 10 : 8), r: 0.45, kind: 'wave', life: 3 }); }
      return m.l && m.t > 1.6;
    }
  },
  owl: {
    list: (b) => b.rage ? ['hover', 'books', 'dive', 'feathers', 'dive'] : ['hover', 'books', 'dive', 'feathers'],
    hover(g, b, m, dt) { if (!m.tx) { m.tx = Math.max(b.A.L, Math.min(b.A.R - b.w, P(g).x + rnd(-5, 5))); m.ty = Math.max(b.A.C + 1, b.A.F - 7.5) + rnd(0, 2); } moveTo(b, m.tx, m.ty, 7, dt); b.face = Math.sign(P(g).x - cx(b)) || b.face; return m.t > 1.1; },
    books(g, b, m, dt) { const n = b.rage ? 5 : 3, k = Math.floor(m.t / 0.35); if (k < n && m.k !== k) { m.k = k; const a = aim(g, b, 3); shot(g, { x: cx(b), y: cy(b), vx: a.vx, vy: a.vy - 2, kind: 'book', r: 0.38, home: 5, max: b.rage ? 6.5 : 5.5, life: 4.5 }); } return m.t > n * 0.35 + 0.6; },
    dive(g, b, m, dt) {
      if (!m.s) { m.s = 1; m.tx = P(g).x - b.w / 2; m.ty = Math.min(P(g).y - b.h / 2, b.A.F - b.h); g.ev.push({ t: 'warn' }); b.anim = 'warn'; }
      if (m.t < 0.55) { b.x += Math.sin(m.t * 60) * 0.03; return false; }
      b.anim = 'dive';
      if (!m.d) { if (moveTo(b, m.tx, m.ty, b.rage ? 19 : 16, dt)) m.d = m.t; return false; }
      return moveTo(b, b.x, Math.max(b.A.C + 1, b.A.F - 7), 6, dt) || m.t - m.d > 1.2;
    },
    feathers(g, b, m, dt) { if (!m.f && m.t > 0.4) { m.f = 1; const n = b.rage ? 9 : 7; for (let i = 0; i < n; i++) { const a = Math.PI / 2 + (i - (n - 1) / 2) * 0.22; shot(g, { x: cx(b), y: cy(b), vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, kind: 'feather', r: 0.25 }); } } b.anim = 'flap'; return m.t > 1.2; }
  },
  clock: {
    list: (b) => b.rage ? ['rush', 'gears', 'hands', 'tick', 'rush'] : ['rush', 'gears', 'hands', 'tick'],
    rush(g, b, m, dt) {
      if (!m.s) { m.s = 1; b.face = Math.sign(P(g).x - cx(b)) || 1; g.ev.push({ t: 'warn' }); }
      ground(b, dt);
      if (m.t < 0.65) { b.anim = 'wind'; return false; }
      b.anim = 'rush'; b.x += b.face * (b.rage ? 19 : 16) * dt;
      const hit = clampX(b);
      if (hit) { if (!m.h) { m.h = 1; g.ev.push({ t: 'shake', a: 0.4 }); for (let i = 0; i < (b.rage ? 4 : 2); i++) shot(g, { x: cx(b) - hit * 1.5, y: b.A.C + 0.5, vx: rnd(-2, 2), vy: 0, grav: 22, kind: 'gear', r: 0.4, delay: i * 0.2 }); } return true; }
      return m.t > 3;
    },
    gears(g, b, m, dt) { ground(b, dt); b.anim = 'cast'; if (!m.g && m.t > 0.4) { m.g = 1; for (const d of [-1, 1]) shot(g, { x: cx(b), y: b.A.F - 0.5, vx: d * 6, kind: 'gear', r: 0.5, life: 4, spin: 9 }); if (b.rage) for (const d of [-1, 1]) shot(g, { x: cx(b), y: b.A.F - 2.6, vx: d * 4.5, kind: 'gear', r: 0.5, life: 5, spin: 9 }); } return m.t > 1.3; },
    hands(g, b, m, dt) { ground(b, dt); b.anim = 'cast'; const n = b.rage ? 3 : 2, k = Math.floor(m.t / 0.5); if (k < n && m.k !== k) { m.k = k; ring(g, b, 8, 5.5, 'hand', k * 0.39); } return m.t > n * 0.5 + 0.5; },
    tick(g, b, m, dt) { ground(b, dt); b.anim = 'cast'; if (!m.z) { m.z = 1; const n = b.rage ? 5 : 3, px = P(g).x; const xs = [px]; while (xs.length < n) { const x = rnd(b.A.L + 1, b.A.R - 1); if (xs.every((q) => Math.abs(q - x) > 3)) xs.push(x); } xs.forEach((x, i) => zone(g, x - 0.8, b.A.C, 1.6, b.A.F - b.A.C, 0.85 + i * 0.15, 0.2, 'pendulum')); g.ev.push({ t: 'tick' }); } return m.t > 1.8; }
  },
  spider: {
    list: (b) => b.rage ? ['crawl', 'drop', 'icicles', 'drop', 'spit', 'drop'] : ['crawl', 'drop', 'icicles', 'drop', 'spit'],
    crawl(g, b, m, dt) { b.anim = 'crawl'; const tx = Math.max(b.A.L, Math.min(b.A.R - b.w, P(g).x - b.w / 2)); moveTo(b, tx, b.A.C, b.rage ? 9 : 7, dt); return m.t > 1.2; },
    drop(g, b, m, dt) {
      if (!m.s) { m.s = 1; zone(g, b.x, b.A.C, b.w, b.A.F - b.A.C, 0.55, 0.01, 'web', 0); b.anim = 'shake'; }
      if (m.t < 0.55) return false;
      if (!m.l) { b.anim = 'fall'; b.vy = Math.min((b.vy || 0) + 60 * dt, 26); b.y += b.vy * dt; if (b.y + b.h >= b.A.F) { b.y = b.A.F - b.h; b.vy = 0; m.l = m.t; g.ev.push({ t: 'shake', a: 0.4 }); for (const d of [-1, 1]) shot(g, { x: cx(b), y: b.A.F - 0.4, vx: d * 7, kind: 'frost', r: 0.4, life: 1.6 }); } return false; }
      if (m.t - m.l < 1.4) { b.anim = 'rest'; return false; }
      b.anim = 'climb'; return moveTo(b, b.x, b.A.C, 8, dt);
    },
    icicles(g, b, m, dt) { b.anim = 'hang'; if (!m.s) { m.s = 1; const n = b.rage ? 8 : 5; for (let i = 0; i < n; i++) { const x = i === 0 ? P(g).x : rnd(b.A.L + 0.5, b.A.R - 0.5); zone(g, x - 0.35, b.A.C, 0.7, 0.6, 0.01, 0.01, 'mark', 0); shot(g, { x, y: b.A.C + 0.4, vx: 0, vy: 0, grav: 28, kind: 'icicle', r: 0.3, delay: 0.6 + i * 0.12, ghost: false, life: 4 }); } } return m.t > 1.6; },
    spit(g, b, m, dt) { b.anim = 'hang'; const k = Math.floor(m.t / 0.4), n = b.rage ? 4 : 3; if (k < n && m.k !== k) { m.k = k; for (const o of [-0.2, 0, 0.2]) { const a = aim(g, b, 7, o); shot(g, { x: cx(b), y: cy(b), vx: a.vx, vy: a.vy, kind: 'frost', r: 0.28 }); } } return m.t > n * 0.4 + 0.5; }
  },
  catfish: {
    list: (b) => b.rage ? ['lurk', 'leap', 'bubbles', 'leap', 'whirl'] : ['lurk', 'leap', 'bubbles'],
    lurk(g, b, m, dt) { const [a, c] = b.A.pools[b.pool]; const tx = Math.max(a, Math.min(c - b.w, P(g).x - b.w / 2)); moveTo(b, tx, b.A.surf + 0.4 + Math.sin(m.t * 3) * 0.2, 5, dt); b.face = Math.sign(P(g).x - cx(b)) || b.face; b.anim = 'swim'; return m.t > 1.1; },
    leap(g, b, m, dt) {
      if (!m.s) {
        m.s = 1; const px = P(g).x; let best = b.pool, bd = 1e9;
        b.A.pools.forEach(([a, c], i) => { const d = Math.abs((a + c) / 2 - px) + (i === b.pool ? 3 : 0); if (d < bd && c - a >= b.w) { bd = d; best = i; } });
        const [a, c] = b.A.pools[best]; m.to = best; m.tx = Math.max(a, Math.min(c - b.w, px - b.w / 2));
        m.x0 = b.x; m.y0 = b.y; m.T = 1.15; g.ev.push({ t: 'splash', x: cx(b), y: b.A.surf });
      }
      if (m.t < 0.35) { b.anim = 'crouch'; b.y = m.y0 + m.t; return false; }
      const u = Math.min(1, (m.t - 0.35) / m.T);
      b.x = m.x0 + (m.tx - m.x0) * u; b.y = m.y0 - Math.sin(u * Math.PI) * (b.rage ? 8 : 7); b.face = m.tx > m.x0 ? 1 : -1; b.anim = 'leap';
      if (u >= 1 && !m.l) { m.l = 1; b.pool = m.to; g.ev.push({ t: 'splash', x: cx(b), y: b.A.surf, big: 1 }); for (const d of [-1, 1]) for (const s of [4, 7]) shot(g, { x: cx(b), y: b.A.surf - 0.2, vx: d * s, vy: -9, grav: 22, kind: 'drop', r: 0.28 }); }
      return m.l && m.t > m.T + 0.8;
    },
    bubbles(g, b, m, dt) { b.anim = 'swim'; const n = b.rage ? 6 : 4, k = Math.floor(m.t / 0.3); if (k < n && m.k !== k) { m.k = k; shot(g, { x: cx(b) + rnd(-1, 1), y: b.y, vx: rnd(-2, 2), vy: -3, kind: 'bubble', r: 0.4, home: 5, max: 4, life: 4.5 }); } return m.t > n * 0.3 + 0.5; },
    whirl(g, b, m, dt) { b.anim = 'spin'; if (!m.s && m.t > 0.4) { m.s = 1; ring(g, b, 12, 5, 'drop', 0); } return m.t > 1.2; }
  },
  crab: {
    list: (b) => b.rage ? ['scuttle', 'claw', 'guard', 'rocks', 'claw', 'spray'] : ['scuttle', 'claw', 'guard', 'rocks'],
    scuttle(g, b, m, dt) { ground(b, dt); const d = Math.sign(P(g).x - cx(b)); b.face = d || b.face; b.x += b.face * (b.rage ? 6 : 4.5) * dt; clampX(b); b.anim = 'walk'; return m.t > 1.1 || Math.abs(P(g).x - cx(b)) < 3; },
    claw(g, b, m, dt) { ground(b, dt); if (!m.z) { m.z = 1; b.face = Math.sign(P(g).x - cx(b)) || b.face; const x = b.face > 0 ? b.x + b.w - 0.3 : b.x - 3.4; zone(g, x, b.A.F - 1.6, 3.7, 1.6, 0.45, 0.2, 'claw'); } b.anim = m.t < 0.45 ? 'raise' : 'snap'; return m.t > 1; },
    guard(g, b, m, dt) { ground(b, dt); b.face = Math.sign(P(g).x - cx(b)) || b.face; b.guard = m.t < 1.5; b.anim = b.guard ? 'guard' : 'idle'; if (m.t > 1.5 && !m.c) { m.c = 1; for (let i = 0; i < 3; i++) { const a = aim(g, b, 8, (i - 1) * 0.25); shot(g, { x: cx(b), y: b.y + 0.4, vx: a.vx, vy: a.vy, kind: 'bubble', r: 0.3 }); } } return m.t > 1.9; },
    rocks(g, b, m, dt) { ground(b, dt); b.anim = 'slam'; if (!m.s && m.t > 0.4) { m.s = 1; g.ev.push({ t: 'shake', a: 0.6 }); const n = b.rage ? 7 : 5; for (let i = 0; i < n; i++) { const x = i === 0 ? P(g).x : rnd(b.A.L + 0.5, b.A.R - 0.5); zone(g, x - 0.4, b.A.F - 0.4, 0.8, 0.4, 0.01, 0.01, 'mark', 0); shot(g, { x, y: b.A.C + 0.4, grav: 26, kind: 'rock', r: 0.42, delay: 0.3 + i * 0.1 }); } } return m.t > 1.6; },
    spray(g, b, m, dt) { ground(b, dt); b.anim = 'raise'; const k = Math.floor(m.t / 0.12); if (k < 10 && m.k !== k) { m.k = k; const a = -Math.PI / 2 + (k - 4.5) * 0.18; shot(g, { x: cx(b), y: b.y, vx: Math.cos(a) * 8, vy: Math.sin(a) * 8, grav: 14, kind: 'bubble', r: 0.28 }); } return m.t > 1.6; }
  },
  duke: {
    list: (b) => b.rage ? ['mist', 'swoop', 'bats', 'beams', 'mist', 'swoop'] : ['mist', 'swoop', 'bats', 'beams'],
    mist(g, b, m, dt) {
      if (m.t < 0.35) { b.alpha = 1 - m.t / 0.35; b.hitbox = false; return false; }
      if (!m.s) { m.s = 1; b.x = rnd(b.A.L + 1, b.A.R - b.w - 1); b.y = Math.max(b.A.C + 1, b.A.F - 8) + rnd(0, 3); g.ev.push({ t: 'mist', x: cx(b), y: cy(b) }); }
      b.alpha = Math.min(1, (m.t - 0.35) / 0.3); if (m.t > 0.65) { b.hitbox = true; b.alpha = 1; return true; } return false;
    },
    swoop(g, b, m, dt) {
      if (!m.s) { m.s = 1; m.x0 = b.x; m.y0 = b.y; m.tx = P(g).x - b.w / 2; m.d = Math.sign(m.tx - b.x) || 1; m.ex = Math.max(b.A.L, Math.min(b.A.R - b.w, m.tx + m.d * 6)); g.ev.push({ t: 'screech', x: cx(b), y: cy(b) }); }
      if (m.t < 0.45) { b.anim = 'warn'; return false; }
      const u = Math.min(1, (m.t - 0.45) / (b.rage ? 0.8 : 1));
      b.x = m.x0 + (m.ex - m.x0) * u; b.y = m.y0 + Math.sin(u * Math.PI) * (P(g).y - b.h / 2 - m.y0); b.face = m.d; b.anim = 'swoop';
      return u >= 1 && m.t > 1.6;
    },
    bats(g, b, m, dt) { b.anim = 'cape'; const n = b.rage ? 7 : 5, k = Math.floor(m.t / 0.22); if (k < n && m.k !== k) { m.k = k; const a = aim(g, b, 6, (k - (n - 1) / 2) * 0.3); shot(g, { x: cx(b), y: cy(b), vx: a.vx, vy: a.vy, kind: 'bat', r: 0.32, home: 3, max: 6, life: 3.5 }); } return m.t > n * 0.22 + 0.6; },
    beams(g, b, m, dt) { b.anim = 'cape'; if (!m.s) { m.s = 1; const n = b.rage ? 5 : 3; const xs = [P(g).x]; while (xs.length < n) { const x = rnd(b.A.L + 1, b.A.R - 1); if (xs.every((q) => Math.abs(q - x) > 3)) xs.push(x); } xs.forEach((x, i) => zone(g, x - 1, b.A.C, 2, b.A.F - b.A.C, 0.9 + i * 0.2, 0.45, 'moon')); g.ev.push({ t: 'warn' }); } return m.t > 2; }
  },
  shadow: {
    list: (b) => b.rage ? ['drift', 'orbs', 'hands', 'sweep', 'rain', 'orbs', 'hands'] : ['drift', 'orbs', 'hands', 'sweep', 'rain'],
    drift(g, b, m, dt) { if (!m.tx) { m.tx = rnd(b.A.L + 3, b.A.R - b.w - 3); m.ty = b.A.F - b.h - rnd(1, 6); } moveTo(b, m.tx, m.ty, 5, dt); b.face = Math.sign(P(g).x - cx(b)) || b.face; return m.t > 1; },
    orbs(g, b, m, dt) { b.anim = 'cast'; const n = b.rage ? 4 : 3, k = Math.floor(m.t / 0.45); if (k < n && m.k !== k) { m.k = k; ring(g, b, b.rage ? 12 : 9, 4.2, 'shade', k * 0.3); } return m.t > n * 0.45 + 0.6; },
    hands(g, b, m, dt) { b.anim = 'cast'; const n = b.rage ? 4 : 3, k = Math.floor(m.t / 0.5); if (k < n && m.k !== k) { m.k = k; const p = g.p; const fy = groundBelow(g, p.x + p.w / 2, p.y + p.h); zone(g, p.x + p.w / 2 - 1, fy - 2.6, 2, 2.6, 0.6, 0.3, 'hand'); } return m.t > n * 0.5 + 0.8; },
    sweep(g, b, m, dt) {
      b.anim = 'cast';
      if (!m.s) { m.s = 1; const H = b.A.F - b.A.C; const py = P(g).y; const bands = b.rage ? 3 : 2; for (let i = 0; i < bands; i++) { const y = i === 0 ? py - 1 : b.A.C + rnd(1, H - 2); zone(g, b.A.L, y, b.A.R - b.A.L, 1.6, 1 + i * 0.3, 0.4, 'beam'); } g.ev.push({ t: 'warn' }); }
      return m.t > 2.1;
    },
    rain(g, b, m, dt) { b.anim = 'cast'; const k = Math.floor(m.t / 0.12), n = b.rage ? 18 : 12; if (k < n && m.k !== k) { m.k = k; const x = k % 3 === 0 ? P(g).x + rnd(-1, 1) : rnd(b.A.L + 0.5, b.A.R - 0.5); shot(g, { x, y: b.A.C + 0.3, vy: 3, grav: 14, kind: 'shard', r: 0.28, ghost: true, life: 3.2 }); } return m.t > n * 0.12 + 0.6; }
  },
  ari: {
    list: (b) => b.rage ? ['blink', 'foxring', 'tails', 'slash', 'homing', 'blink', 'slash'] : ['blink', 'foxring', 'tails', 'slash', 'homing'],
    blink(g, b, m, dt) { if (m.t < 0.25) { b.alpha = 1 - m.t / 0.25; b.hitbox = false; return false; } if (!m.s) { m.s = 1; b.x = rnd(b.A.L + 2, b.A.R - b.w - 2); b.y = b.A.F - b.h - rnd(0.5, 6); g.ev.push({ t: 'mist', x: cx(b), y: cy(b), col: '#ff9fc0' }); } b.alpha = Math.min(1, (m.t - 0.25) / 0.2); if (m.t > 0.5) { b.alpha = 1; b.hitbox = true; return true; } return false; },
    foxring(g, b, m, dt) { b.anim = 'cast'; if (!m.s && m.t > 0.3) { m.s = 1; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; shot(g, { x: cx(b), y: cy(b), vx: Math.cos(a) * 3.5, vy: Math.sin(a) * 3.5, kind: 'fox', r: 0.34, life: 5 }); } } if (b.rage && !m.s2 && m.t > 0.8) { m.s2 = 1; for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * Math.PI * 2; shot(g, { x: cx(b), y: cy(b), vx: Math.cos(a) * 4.5, vy: Math.sin(a) * 4.5, kind: 'fox', r: 0.34, life: 5 }); } } return m.t > 1.4; },
    tails(g, b, m, dt) { b.anim = 'tails'; if (!m.s && m.t > 0.5) { m.s = 1; for (let i = 0; i < 9; i++) { const a = aim(g, b, 6.5, (i - 4) * 0.16); shot(g, { x: cx(b), y: cy(b), vx: a.vx, vy: a.vy, kind: 'fox', r: 0.3 }); } } return m.t > 1.3; },
    slash(g, b, m, dt) {
      if (!m.s) { m.s = 1; b.hitbox = false; b.alpha = 0.2; const p = g.p, d = p.face || 1; b.x = Math.max(b.A.L, Math.min(b.A.R - b.w, p.x - d * 2.2)); b.y = Math.min(p.y + p.h - b.h, b.A.F - b.h); b.face = d; g.ev.push({ t: 'mist', x: cx(b), y: cy(b), col: '#ff9fc0' }); }
      if (m.t > 0.15 && !m.z) { m.z = 1; b.alpha = 1; b.hitbox = true; const x = b.face > 0 ? b.x + b.w - 0.2 : b.x - 2.6; zone(g, x, b.y - 0.3, 2.8, b.h + 0.6, 0.42, 0.15, 'claw'); }
      b.anim = 'slash'; return m.t > 1;
    },
    homing(g, b, m, dt) { b.anim = 'cast'; const k = Math.floor(m.t / 0.3), n = b.rage ? 5 : 3; if (k < n && m.k !== k) { m.k = k; shot(g, { x: cx(b), y: cy(b), vx: rnd(-4, 4), vy: -4, kind: 'fox', r: 0.32, home: 9, max: 6, life: 4 }); } return m.t > n * 0.3 + 0.8; }
  }
};
function groundBelow(g, x, y) { let ty = Math.floor(y); while (ty < g.room.y0 + g.room.h && !hard(tileAt(g.world, Math.floor(x), ty)) && tileAt(g.world, Math.floor(x), ty) !== TL.ONE) ty++; return ty; }
// 몸에 닿으면 다치는 기술 (나머지 때는 몸을 지나갈 수 있음)
const TOUCHY = { gate: ['stomp', 'combo'], owl: ['dive'], clock: ['rush'], spider: ['drop'], catfish: ['leap'], crab: ['scuttle'], duke: ['swoop'], shadow: [], ari: ['slash'] };
export function updateBoss(g, b, dt) {
  b.touch = b.mv && TOUCHY[b.id].includes(b.mv.name) ? 1 : 0;
  b.t += dt; if (b.flash > 0) b.flash -= dt;
  if (b.dying) return;
  if (b.intro > 0) { b.intro -= dt; b.anim = 'idle'; return; }
  if (!b.rage && b.hp < b.max * 0.5) { b.rage = true; g.ev.push({ t: 'rage', id: b.id }); }
  const M = MOVES[b.id], k = b.rage ? 1.15 : 1;
  if (b.mv && b.mv.name === 'rest') {
    b.mv.t += dt;
    if (!b.fly && !['spider', 'catfish', 'owl', 'duke'].includes(b.id)) ground(b, dt);
    if (b.mv.t > b.mv.end) b.mv = null; else return;
  }
  if (!b.mv) { const list = M.list(b); b.mv = { name: b.n2 === 0 ? list[0] : pick(b, list), t: 0 }; b.n2++; b.anim = 'idle'; b.guard = false; }
  const m = b.mv; m.t += dt * k;
  if (M[m.name](g, b, m, dt * k)) { b.mv = { name: 'rest', t: 0, end: b.rage ? 0.35 : 0.6 }; b.guard = false; }
}
export const BOSS_SIZE = SIZE;
