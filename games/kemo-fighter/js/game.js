// 케모미미 달빛 격투대회: 규칙 (화면 없이 노드에서도 돌아감). 1초 = 60번 step
import { HERO } from './data.js';

export const HALF = 450, MAX_SEP = 620, GRAV = 0.62, FPS = 60;
export const GAUGE = 100, JUST = 7; // 딱 막기: 맞기 직전 7프레임 안에 막기 시작
export const NONE = Object.freeze({ x: 0, up: false, down: false, g: false, a: false, b: false, s: false, u: false });

function rng(x) { let t = x >>> 0; return () => { t = (t + 0x6D2B79F5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }

function fighter(id, side) {
  const h = HERO[id];
  return { id, hero: h, side, x: 0, y: 0, vx: 0, vy: 0, face: side ? -1 : 1, st: 'idle', f: 0, key: null, mv: null, seq: 0, used: new Set(),
    hp: h.hp, max: h.hp, red: h.hp, gauge: 0, cd: { s1: 0, s2: 0, s3: 0 }, inv: 0, stun: 0, conn: 0, buf: null, combo: 0, comboD: 0, jug: 0,
    guardF: 99, bk: false, cr: false, tap: { x: 0, t: 0, last: 0 }, airUsed: false, dash: 0, wins: 0, held: null, stats: { hit: 0, max: 0, just: 0, dealt: 0 } };
}

// o: { a, b, stage, rounds(먼저 이겨야 하는 수), time(초, 0이면 없음), hp: [비율, 비율], dmg: [배율, 배율], gauge: [n, n], training, seed }
export function newMatch(o) {
  const g = { o: { rounds: 2, time: 60, hp: [1, 1], dmg: [1, 1], gauge: [0, 0], ...o }, p: [fighter(o.a, 0), fighter(o.b, 1)], shots: [], ev: [],
    phase: 'intro', pt: 0, round: 0, time: 0, freeze: 0, stop: 0, slow: 0, tick: 0, sid: 1, rnd: rng(o.seed ?? 1), winner: null, last: null, dark: 0 };
  g.p.forEach((f, i) => { f.hp = Math.max(1, f.max * g.o.hp[i]); f.gauge = g.o.gauge[i]; });
  startRound(g, true);
  return g;
}
function startRound(g, first) {
  g.round++; g.phase = 'intro'; g.pt = 0; g.time = g.o.time * FPS; g.shots = []; g.slow = 0; g.stop = 0; g.freeze = 0; g.dark = 0; g.last = null;
  g.p.forEach((f, i) => {
    Object.assign(f, { x: i ? 110 : -110, y: 0, vx: 0, vy: 0, face: i ? -1 : 1, st: 'idle', f: 0, key: null, mv: null, inv: 0, stun: 0, conn: 0, buf: null, combo: 0, comboD: 0, jug: 0, held: null, airUsed: false, dash: 0, guardF: 99, bk: false, cr: false });
    f.cd.s1 = f.cd.s2 = f.cd.s3 = 0;
    if (!first) f.hp = f.max;
    f.red = f.hp;
  });
  g.ev.push({ t: 'round', n: g.round });
}
const other = (g, f) => g.p[1 - f.side];
const win = (r, f) => r && f >= r[0] && f <= r[1];
export const canAct = (f) => f.st === 'idle' || f.st === 'walk' || f.st === 'guard' || f.st === 'crouch';
// 막는 중: 뒤로 걷거나(앉아서 뒤를 눌러도) 막기 버튼을 누르는 동안
export const guarding = (f) => f.st === 'blocked' || (canAct(f) && f.bk);
export const grounded = (f) => f.y >= 0;
export const firstHit = (m) => m.hits.length ? m.hits[0].a : (m.ev && m.ev[0] ? m.ev[0].f : 0);

function set(f, st) { f.st = st; f.f = 0; if (st !== 'move') { f.mv = null; f.key = null; } }
function startMove(g, f, key, keepFace) {
  const op = other(g, f), mv = f.hero.moves[key];
  if (!keepFace && grounded(f)) f.face = op.x >= f.x ? 1 : -1;
  set(f, 'move'); f.key = key; f.mv = mv; f.used.clear(); f.conn = 0; f.seq++; f.buf = null;
  if (key in f.cd) { f.cd[key] = mv.cd; }
  if (key === 'u') { f.gauge = 0; g.freeze = 42; g.ev.push({ t: 'super', side: f.side, n: mv.n }); }
  if (mv.air) f.airUsed = true;
  g.ev.push({ t: 'move', side: f.side, key });
}

// 지금 누른 버튼이 어떤 기술이 되는지
function pickMove(g, f, op, b) {
  if (b.k === 'u') return f.gauge >= GAUGE ? 'u' : null;
  if (b.k === 's') {
    const key = b.down ? 's3' : b.dir && b.dir === (op.x >= f.x ? 1 : -1) ? 's2' : 's1';
    return f.cd[key] <= 0 ? key : null;
  }
  if (b.k === 'b' && b.down) return 'ch';
  if (b.k === 'b') return guarding(op) && grounded(op) && Math.abs(op.x - f.x) < 66 ? 'th' : 'h';
  return b.down ? 'cl' : 'l1';
}
const CHAIN = { l1: 'l2', l2: 'l3', cl: 'cl2' };

function control(g, f, inp) {
  const op = other(g, f);
  const dirTo = op.x >= f.x ? 1 : -1;
  // 버튼은 잠깐 기억해 둔다 (조금 일찍 눌러도 나감)
  for (const k of ['u', 's', 'b', 'a']) if (inp[k]) { f.buf = { k, t: 10, dir: inp.x, down: inp.down }; break; }
  // 막기: 뒤를 누르고 있는 시간을 센다 (방금 눌렀으면 딱 막기). 상대가 넘어가서 저절로 뒤가 된 것은 빼고
  const bk = !!inp.g || (!!inp.x && inp.x === -dirTo);
  f.guardF = !bk ? 99 : f.bk ? f.guardF + 1 : inp.g || inp.x !== f.tap.last ? 0 : 99;
  f.bk = bk;
  // 같은 방향 두 번 톡톡 = 대시
  let dash = 0;
  if (inp.x !== f.tap.last) {
    if (inp.x) { if (f.tap.x === inp.x && f.tap.t > 0) { dash = inp.x; f.tap.t = 0; } else { f.tap.x = inp.x; f.tap.t = 14; } }
    f.tap.last = inp.x;
  }
  if (f.tap.t > 0) f.tap.t--;

  if (f.st === 'move') {
    const m = f.mv, b = f.buf;
    if (!b) return;
    const open = firstHit(m) + 3;
    if (f.f < open) return;
    if (b.k === 'a') { if (CHAIN[f.key] && (f.conn || f.f >= m.dur - 4)) startMove(g, f, CHAIN[f.key]); return; }
    // 맞혔을 때(막혀도)는 더 센 기술로 이어진다: 약 → 강 → 기술 → 필살기
    if (!f.conn || !grounded(f) || m.rank > 5) return;
    const key = pickMove(g, f, op, b);
    if (key && key !== 'th' && f.hero.moves[key].rank > m.rank) startMove(g, f, key);
    return;
  }
  if (f.st === 'air') {
    if (f.buf && !f.airUsed && (f.buf.k === 'a' || f.buf.k === 'b')) { startMove(g, f, f.buf.k === 'a' ? 'al' : 'ah', true); return; }
    if (inp.x) f.vx += (inp.x * f.hero.spd * 1.15 - f.vx) * 0.06;
    return;
  }
  if (f.st === 'dash') {
    if (f.dash === f.face && f.f > 5 && f.buf) { const k = pickMove(g, f, op, f.buf); if (k) { startMove(g, f, k); return; } }
    return;
  }
  if (!canAct(f)) return;
  f.face = dirTo;
  if (f.buf) { const k = pickMove(g, f, op, f.buf); if (k) { startMove(g, f, k); return; } }
  if (inp.down) { if (f.st !== 'crouch') set(f, 'crouch'); f.vx *= 0.6; return; }
  if (inp.g) { if (f.st !== 'guard') set(f, 'guard'); f.vx *= 0.6; return; }
  if (inp.up) { set(f, 'air'); f.vy = -f.hero.jump; f.vx = inp.x * f.hero.spd * 1.15; f.y = -0.01; f.airUsed = false; g.ev.push({ t: 'jump', side: f.side }); return; }
  if (dash) { set(f, 'dash'); f.dash = dash; f.vx = dash * (dash === dirTo ? 8.6 : 7.4) * (0.7 + f.hero.spd / 11); if (dash !== dirTo) f.inv = Math.max(f.inv, 7); g.ev.push({ t: 'dash', side: f.side }); return; }
  if (inp.x) { if (f.st !== 'walk') set(f, 'walk'); f.vx = inp.x * f.hero.spd * (inp.x === dirTo ? 1 : 0.8); }
  else { if (f.st !== 'idle') set(f, 'idle'); f.vx *= 0.6; }
}

// 날아가는 것 만들기
function spawn(g, f, s) {
  const op = other(g, f);
  const x = s.track != null ? op.x + s.track : f.x + f.face * (s.x || 0);
  g.shots.push({ id: g.sid++, side: f.side, s, k: s.k, x, y: s.ground || s.k === 'pillar' ? 0 : -(s.y || 0) + f.y, vx: (s.vx || 0) * f.face, vy: s.vy || 0, r: s.r, life: s.life, age: 0, hits: s.hits || 1, wait: 0, delay: s.delay || 0, face: f.face, ang: 0 });
  g.ev.push({ t: 'shot', side: f.side, k: s.k, x });
}
const clampX = (x) => Math.max(-HALF + 22, Math.min(HALF - 22, x));

function moveEvents(g, f, m) {
  const op = other(g, f);
  for (const e of m.ev || []) {
    if (e.f !== f.f) continue;
    if (e.do === 'vel') { f.vx = e.vx * f.face; if (e.vy != null) { f.vy = e.vy; if (e.vy < 0 && f.y >= 0) f.y = -0.01; } if (m.leap) f.vx = (op.x - f.x) / m.leap * (e.vy < 0 ? 1 : 0); }
    else if (e.do === 'shot') spawn(g, f, e.s);
    else if (e.do === 'behind') { const s = op.x >= f.x ? 1 : -1; f.x = clampX(op.x + s * e.d); if (Math.abs(f.x - op.x) < 24) f.x = clampX(op.x - s * e.d); f.y = Math.min(0, 0); f.vx = 0; f.face = op.x >= f.x ? 1 : -1; }
    else if (e.do === 'above') { f.x = clampX(op.x); f.y = -230; f.vx = 0; f.vy = 0; }
    else if (e.do === 'turn') f.face = op.x >= f.x ? 1 : -1;
    else if (e.do === 'heal') { const n = Math.min(e.n, f.max - f.hp); f.hp += n; f.red = Math.max(f.red, f.hp); g.ev.push({ t: 'heal', side: f.side, n, x: f.x, y: f.y }); }
    else if (e.do === 'shake') g.ev.push({ t: 'shake', n: e.n, x: f.x });
    else if (e.do === 'fx') g.ev.push({ t: 'fx', k: e.k, x: f.x, y: f.y, face: f.face, side: f.side });
  }
}

const crouched = (f) => f.st === 'crouch' || (f.st === 'blocked' && f.cr) || (f.st === 'move' && f.mv.crouch);
export function hurtbox(f) {
  const z = f.hero.sz, low = f.st === 'move' && win(f.mv.low, f.f);
  return { x0: f.x - 20 * z, x1: f.x + 20 * z, y0: f.y - (low ? 34 : crouched(f) ? 58 : 92) * z, y1: f.y };
}
function hitbox(f, h) {
  const z = f.hero.sz;
  if (h.both) return { x0: f.x - (h.x + h.w) * z, x1: f.x + (h.x + h.w) * z, y0: f.y - (h.y + h.h) * z, y1: f.y - h.y * z };
  const a = f.x + f.face * h.x * z, b = f.x + f.face * (h.x + h.w) * z;
  return { x0: Math.min(a, b), x1: Math.max(a, b), y0: f.y - (h.y + h.h) * z, y1: f.y - h.y * z };
}
const over = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
const UNTOUCH = new Set(['down', 'up', 'ko', 'win', 'lose']);
export function touchable(f) { return f.inv <= 0 && !UNTOUCH.has(f.st) && !(f.st === 'move' && win(f.mv.inv, f.f)); }

// 맞음 처리. 결과: 'hit' | 'block' | 'just' | 'armor' | 'counter' | null(빗나감)
function strike(g, att, op, h, o = {}) {
  const dir = o.dir || (op.x >= att.x ? 1 : -1), px = (o.x ?? (att.x + op.x) / 2), py = o.y ?? op.y - 52 * op.hero.sz;
  const big = !!h.big;
  if (h.grab && (!grounded(op) || op.st === 'hurt' || op.st === 'held' || op.st === 'fly')) return null;
  // 받아치기
  if (op.st === 'move' && win(op.mv.counter, op.f) && !h.grab && !h.sure) {
    g.ev.push({ t: 'counter', side: op.side, x: px, y: py });
    if (!o.shot) { startMove(g, op, op.mv.on, true); g.stop = 12; op.gauge = Math.min(GAUGE, op.gauge + 8); }
    return 'counter';
  }
  // 막기
  if (!h.grab && !h.sure && guarding(op)) {
    const just = op.st !== 'blocked' && op.guardF <= JUST;
    const chip = just ? 0 : (o.special ? 0.14 : 0) * h.d * att.hero.pow * g.o.dmg[att.side];
    op.hp = Math.max(1, op.hp - chip); op.red = Math.min(op.red, op.hp + chip);
    op.cr = crouched(op); op.st = 'blocked'; op.f = 0; op.stun = just ? 4 : Math.round(h.st * 0.55); op.vx = dir * (just ? 1.5 : Math.min(5, 1.6 + h.kx * 0.3));
    if (just) { op.gauge = Math.min(GAUGE, op.gauge + 10); op.stats.just++; if (!o.shot && grounded(att)) { set(att, 'stagger'); att.stun = 26; att.vx = -dir * 4; } }
    else { att.gauge = Math.min(GAUGE, att.gauge + h.d * 0.5); if (!o.shot) att.vx -= dir * 1.2; }
    g.stop = Math.max(g.stop, just ? 9 : 4);
    g.ev.push({ t: just ? 'just' : 'block', side: op.side, x: px, y: py });
    return just ? 'just' : 'block';
  }
  const armor = op.st === 'move' && win(op.mv.armor, op.f) && !h.grab && !h.sure;
  op.combo++; att.stats.hit++;
  const scale = Math.max(h.sure || o.sup ? 0.5 : 0.3, 1 - 0.09 * (op.combo - 1));
  const counterHit = op.st === 'move' && !armor && op.f < firstHit(op.mv) + 2;
  let d = h.d * att.hero.pow * g.o.dmg[att.side] * scale * (armor ? 0.6 : 1) * (counterHit ? 1.2 : 1);
  if (g.phase !== 'fight') d = 0;
  op.hp = Math.max(0, op.hp - d); op.comboD += d; att.stats.dealt += d; att.stats.max = Math.max(att.stats.max, op.combo);
  if (!o.sup && att.key !== 'u' && att.key !== 'u2') att.gauge = Math.min(GAUGE, att.gauge + d * 1.0);
  op.gauge = Math.min(GAUGE, op.gauge + d * 0.75);
  g.stop = Math.max(g.stop, big ? 14 : h.d >= 8 ? 9 : h.d >= 4.5 ? 6 : 4);
  g.ev.push({ t: 'hit', side: op.side, x: px, y: py, d, n: op.combo, big, heavy: h.d >= 8, armor, ch: counterHit, grab: !!h.grab, dir });
  if (armor && op.hp > 0) return 'armor';
  if (h.hold) { op.f = 0; op.st = 'held'; return 'hit'; }
  op.held = null;
  const ko = op.hp <= 0;
  if (h.ky || !grounded(op) || ko) {
    const pw = 1 / Math.sqrt(op.hero.sz);
    if (op.st === 'fly') op.jug++; else op.jug = 1;
    set(op, 'fly'); op.y = Math.min(op.y, -0.01);
    op.vy = -Math.max(ko ? 8 : 4.5, h.ky || 0) * pw * (op.jug > 2 ? 0.85 : 1); op.vx = dir * h.kx * (ko ? 1.1 : 0.8);
    if (op.jug >= 5 || op.combo >= 14) op.inv = 999; // 더는 못 띄움 (땅에 닿을 때까지)
  } else {
    set(op, 'hurt'); op.stun = Math.max(8, h.st - Math.max(0, op.combo - 5)); op.vx = dir * h.kx;
    // 벽에 몰린 상대는 덜 밀리니 때린 쪽이 밀려난다
    if (!o.shot && Math.abs(op.x) > HALF - 40) att.vx -= dir * h.kx * 0.7;
  }
  op.face = -dir;
  return 'hit';
}

function attacks(g, f) {
  const op = other(g, f);
  if (f.st !== 'move') return;
  const m = f.mv;
  for (let i = 0; i < m.hits.length; i++) {
    const h = m.hits[i];
    if (f.used.has(i) || f.f < h.a || f.f > h.b) continue;
    if (h.sure) { f.used.add(i); if (op.st === 'held') { strike(g, f, op, h, { special: true, dir: f.key === 'th2' ? -f.face : f.face }); if (!h.hold) op.held = null; } continue; }
    if (h.after && !f.conn) continue; // 앞의 공격이 맞았을 때만
    if (!touchable(op) || op.st === 'held' || !over(hitbox(f, h), hurtbox(op))) continue;
    const r = strike(g, f, op, h, { special: m.rank >= 5 });
    if (!r) continue;
    f.used.add(i);
    if (f.st !== 'move' || f.mv !== m) return; // 딱 막기로 휘청
    if (r === 'hit' || r === 'armor') f.conn = 1; else if (!f.conn) f.conn = 2;
    if (r === 'hit' && m.on && op.hp > 0) { op.st = 'held'; op.f = 0; op.held = f.side; op.mv = null; startMove(g, f, m.on, true); return; }
    if (r === 'counter') return;
  }
}

function shots(g) {
  for (const s of g.shots) {
    const sp = s.s; s.age++; s.life--;
    if (s.wait > 0) s.wait--;
    if (s.delay > 0) { s.delay--; if (!s.delay) g.ev.push({ t: 'erupt', x: s.x }); continue; }
    const f = g.p[s.side], op = g.p[1 - s.side];
    if (sp.home && s.age > 6) {
      const tx = op.x - s.x, ty = op.y - 50 - s.y, L = Math.hypot(tx, ty) || 1, v = Math.hypot(sp.vx, sp.vy || 0);
      s.vx += (tx / L * v - s.vx) * sp.home; s.vy += (ty / L * v - s.vy) * sp.home;
    }
    if (sp.ret) { s.vx -= s.face * sp.ret; if (s.vx * s.face < 0 && (s.x - f.x) * s.face < 10) s.life = 0; }
    if (sp.g) s.vy += sp.g;
    s.x += s.vx; s.y += s.vy; s.ang += s.vx * 0.05;
    if (!sp.ground && s.k !== 'pillar' && s.y > -sp.r * 0.6) {
      if (sp.bounce) { s.y = -sp.r * 0.6; s.vy = -Math.abs(s.vy) * sp.bounce; g.ev.push({ t: 'bounce', x: s.x }); }
      else if (sp.g || s.vy > 0) { if (sp.home) { s.y = -sp.r * 0.6; } else { s.life = 0; g.ev.push({ t: 'splat', x: s.x, k: s.k }); } }
    }
    if (Math.abs(s.x) > HALF + 60) s.life = 0;
    if (s.life <= 0 || s.wait > 0) continue;
    const top = sp.tall || sp.r * 2;
    const box = sp.ground || sp.tall ? { x0: s.x - sp.r, x1: s.x + sp.r, y0: -top, y1: 0 } : { x0: s.x - sp.r, x1: s.x + sp.r, y0: s.y - sp.r, y1: s.y + sp.r };
    if (touchable(op) && op.st !== 'held' && over(box, hurtbox(op))) {
      const dir = sp.track != null || sp.tall ? (op.x >= f.x ? 1 : -1) : (s.vx >= 0 ? 1 : -1);
      const r = strike(g, f, op, sp, { shot: true, special: true, sup: sp.sup, dir, x: (s.x + op.x) / 2, y: sp.tall || sp.ground ? op.y - 40 : s.y });
      if (r) { s.hits--; s.wait = sp.gap || 8; if (s.hits <= 0) { if (sp.tall) s.wait = 999; else s.life = 0; } } // 솟아오른 것은 맞힌 뒤에도 잠깐 남아 보인다
    }
  }
  // 날아가는 것끼리 부딪히면 서로 사라짐 (필살기는 안 사라짐)
  for (const a of g.shots) for (const b of g.shots) {
    if (a.side >= b.side || a.life <= 0 || b.life <= 0 || a.delay || b.delay || a.s.tall || b.s.tall) continue;
    if (Math.abs(a.x - b.x) < a.r + b.r && Math.abs(a.y - b.y) < a.r + b.r) {
      if (!a.s.sup || b.s.sup) if (--a.hits <= 0) a.life = 0;
      if (!b.s.sup || a.s.sup) if (--b.hits <= 0) b.life = 0;
      a.wait = b.wait = 8;
      g.ev.push({ t: 'clash', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    }
  }
  if (g.shots.some((s) => s.life <= 0)) g.shots = g.shots.filter((s) => s.life > 0);
}

function physics(g, f) {
  const op = other(g, f), m = f.mv;
  if (f.st === 'held') {
    const h = op.st === 'move' && op.mv.hold;
    if (!h) { set(f, 'fly'); f.vy = -4; f.y = -0.01; f.held = null; return; } // 잡은 쪽이 풀림
    const z = (op.hero.sz + f.hero.sz) / 2;
    f.x += (clampX(op.x + op.face * h[0] * z) - f.x) * 0.5; f.y += (-h[1] - f.y) * 0.4; f.face = -op.face; f.vx = f.vy = 0;
    if (Math.abs(f.x) > HALF - 24) op.x = clampX(f.x - op.face * h[0] * z);
    return;
  }
  const air = f.y < 0;
  if (air) {
    const floaty = f.st === 'move' && f.mv.pose === 'bell' && f.f < 44;
    if (!floaty) f.vy += GRAV * (f.st === 'fly' && f.jug > 2 ? 1.25 : 1);
    f.y += f.vy;
    if (f.y >= 0) land(g, f);
  } else if (f.st === 'move') f.vx *= m.drag || 0.84;
  else if (f.st === 'dash') f.vx *= 0.95;
  else if (f.st !== 'walk') f.vx *= 0.86;
  f.x += f.vx;
  const lim = HALF - 22;
  if (Math.abs(f.x) > lim) {
    if (f.st === 'fly' && Math.abs(f.vx) > 5.5) { f.vx *= -0.45; g.ev.push({ t: 'wall', x: f.x, y: f.y }); }
    f.x = Math.max(-lim, Math.min(lim, f.x));
  }
}
function land(g, f) {
  f.y = 0; f.vy = 0;
  if (f.st === 'fly') {
    f.vx *= 0.5; set(f, f.hp <= 0 ? 'ko' : 'down'); f.inv = 0; g.ev.push({ t: 'fall', x: f.x, side: f.side });
  } else if (f.st === 'air') { set(f, 'idle'); g.ev.push({ t: 'land', x: f.x, side: f.side }); }
  else if (f.st === 'move' && f.mv.air) { set(f, 'land'); f.stun = f.key === 'ah' ? 9 : 4; g.ev.push({ t: 'land', x: f.x, side: f.side }); }
}
function push(g) {
  const [a, b] = g.p;
  if (a.st === 'held' || b.st === 'held') return;
  if ((a.mv && a.mv.pass) || (b.mv && b.mv.pass)) return;
  if (Math.abs(a.y - b.y) > 70 || a.st === 'ko' || b.st === 'ko' || a.st === 'down' || b.st === 'down') return;
  const min = 19 * (a.hero.sz + b.hero.sz), d = b.x - a.x, ov = min - Math.abs(d);
  if (ov <= 0) return;
  const s = d === 0 ? (a.side ? -1 : 1) : Math.sign(d), k = Math.min(ov, 5) / 2;
  a.x -= s * k; b.x += s * k;
  const lim = HALF - 22;
  for (const [p, q, t] of [[a, b, s], [b, a, -s]]) if (Math.abs(p.x) > lim) { const e = Math.abs(p.x) - lim; p.x = Math.sign(p.x) * lim; q.x += t * e; }
}

function advance(g, f) {
  f.f++;
  for (const k in f.cd) if (f.cd[k] > 0) f.cd[k]--;
  if (f.inv > 0 && f.inv < 900) f.inv--;
  if (f.buf && --f.buf.t <= 0) f.buf = null;
  switch (f.st) {
    case 'dash': if (f.f >= 14) { set(f, 'idle'); f.vx *= 0.5; } break;
    case 'hurt': case 'blocked': case 'stagger': case 'land':
      if (--f.stun <= 0) set(f, f.st === 'blocked' && f.cr ? 'crouch' : 'idle'); break;
    case 'down': if (f.f >= 24) set(f, 'up'); break; // 눕고 일어나는 동안만 안 맞는다 (일어난 뒤 무적은 없음)
    case 'up': if (f.f >= 12) set(f, 'idle'); break;
    case 'move': {
      moveEvents(g, f, f.mv);
      if (f.mv && f.f >= f.mv.dur) { if (f.y < 0) { set(f, 'air'); f.airUsed = true; } else set(f, 'idle'); }
      break;
    }
  }
  if (canAct(f) || f.st === 'air' || f.st === 'up') { f.combo = 0; f.comboD = 0; f.jug = 0; if (f.inv >= 900) f.inv = 0; }
  if (f.combo === 0) f.red += (f.hp - f.red) * 0.12;
}

function endRound(g, w, why) {
  g.phase = 'ko'; g.pt = 0; g.last = { w, why };
  if (w != null) g.p[w].wins++;
  g.ev.push({ t: 'ko', w, why, perfect: w != null && g.p[w].hp >= g.p[w].max });
}

export function step(g, i0 = NONE, i1 = NONE) {
  g.tick++;
  if (g.phase === 'over') return;
  if (g.freeze > 0) { g.freeze--; bufferOnly(g, i0, i1); return; }
  if (g.stop > 0) { g.stop--; bufferOnly(g, i0, i1); return; }
  if (g.slow > 0) { g.slow--; if (g.slow % 3) return; }
  const fight = g.phase === 'fight';
  g.pt++;
  if (g.phase === 'intro' && g.pt >= 100) { g.phase = 'fight'; g.ev.push({ t: 'fight' }); }
  const inp = [i0, i1];
  g.p.forEach((f, i) => control(g, f, fight ? inp[i] : NONE));
  g.p.forEach((f) => advance(g, f));
  g.p.forEach((f) => physics(g, f));
  push(g);
  // 너무 멀어지지 않게 (화면에 둘 다 들어오도록)
  const [a, b] = g.p, d = b.x - a.x;
  if (Math.abs(d) > MAX_SEP) { const e = (Math.abs(d) - MAX_SEP) / 2 * Math.sign(d); a.x += e; b.x -= e; }
  // 누가 먼저 때리는지는 번갈아 (공평하게)
  if (g.tick % 2) { attacks(g, a); attacks(g, b); } else { attacks(g, b); attacks(g, a); }
  shots(g);
  g.dark += ((g.p.some((f) => f.mv && f.mv.dark) ? 1 : 0) - g.dark) * 0.15;
  if (g.o.training) for (const f of g.p) { f.gauge = GAUGE; if (f.combo === 0 && canAct(f)) f.hp = Math.min(f.max, f.hp + f.max / 40); if (f.hp <= 0 && f.st !== 'held') f.hp = 1; }
  if (fight) {
    const dead = g.p.filter((f) => f.hp <= 0 && f.st !== 'held' );
    if (dead.length && !g.o.training) { g.slow = 90; endRound(g, dead.length === 2 ? null : 1 - dead[0].side, 'ko'); g.shots = []; }
    else if (g.o.time && --g.time <= 0) {
      const r = g.p.map((f) => f.hp / f.max);
      endRound(g, Math.abs(r[0] - r[1]) < 0.001 ? null : r[0] > r[1] ? 0 : 1, 'time');
    }
  } else if (g.phase === 'ko') {
    if (g.pt === 40 && g.last.w != null) for (const f of g.p) if (f.st !== 'ko') f.pose = f.side === g.last.w ? 'win' : 'lose';
    if (g.pt >= 130) {
      const w = g.p.findIndex((f) => f.wins >= g.o.rounds);
      g.p.forEach((f) => { f.pose = null; });
      if (w >= 0) { g.phase = 'over'; g.winner = w; g.p[w].pose = 'win'; if (g.p[1 - w].st !== 'ko') g.p[1 - w].pose = 'lose'; g.ev.push({ t: 'over', w }); }
      else startRound(g, false);
    }
  }
}
function bufferOnly(g, i0, i1) {
  [i0, i1].forEach((inp, i) => { const f = g.p[i]; if (g.phase === 'fight') for (const k of ['u', 's', 'b', 'a']) if (inp[k]) { f.buf = { k, t: 10, dir: inp.x, down: inp.down }; break; } });
}
