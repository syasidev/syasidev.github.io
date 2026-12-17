// 케모미미 별똥별 탄막: 진행 (노드에서도 돌아감)
import { PW, PH, LIVES, BOMBS, HIT_R, GRAZE_R, SPEED, FOCUS_SPEED, POWER_MAX, P_PER_LEVEL, EXTENDS, COLLECT_Y,
  HEROES, ENEMIES, STAGES, STAGE_TIME, BOSSES, PHASE_TIME, BCOL } from './data.js';

// 정해진 순서의 난수 (스테이지마다 같은 배치)
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// mode: 'story'(1스테이지부터) 또는 'rush'(보스런: 보스 전원과 연달아, 파워 최대로 시작)
export function newGame(heroIdx, mode = 'story') {
  const rush = mode === 'rush', stageIdx = 0;
  const G = {
    hero: HEROES[heroIdx], heroIdx, stage: stageIdx, startStage: stageIdx, rush, mode, beaten: 0,
    score: 0, lives: LIVES, bombs: BOMBS, power: 0, pp: 0, graze: 0, ext: 0,
    p: { x: PW / 2, y: PH - 80, inv: 2, dead: 0 },
    shots: [], bullets: [], enemies: [], items: [], fx: [],
    t: 0, st: 0, fireT: 0, bombT: 0, boss: null, phase: 'stage', clearT: 0,
    over: false, won: false, ev: [], miss: 0, bombsUsed: 0
  };
  if (rush) G.power = POWER_MAX;
  startStage(G, stageIdx);
  return G;
}

function startStage(G, i) {
  G.stage = i; G.st = 0; G.boss = null; G.phase = 'stage';
  G.script = G.rush ? [] : makeScript(i);
  G.si = 0;
  if (G.rush) G.st = STAGE_TIME - 1.6; // 보스런: 잡몹 없이 곧 보스
  G.bullets.length = 0; G.enemies.length = 0;
  G.ev.push({ type: 'stage', i });
}

// ───────────── 잡몹 배치 ─────────────
function makeScript(i) {
  const d = STAGES[i].d, R = rng(1234 + i * 77);
  const out = [];
  let t = 2;
  const forms = STAGES[i].forms;
  const long = { big: 1, orb: 1, bigFlower: 1, orbRedir: 1, wall: 1 };
  let k = 0;
  while (t < STAGE_TIME - 4) {
    const f = forms[(k + Math.floor(R() * 3)) % forms.length];
    out.push({ t, f, side: R() < 0.5 ? -1 : 1, x: 60 + R() * (PW - 120) });
    t += (long[f] ? 5 : 3.2) - d * 0.25;
    k++;
  }
  return out;
}

function spawnForm(G, w) {
  const d = STAGES[G.stage].d;
  const add = (kind, x, y, o) => {
    const E = ENEMIES[kind];
    const fc = STAGES[G.stage].fc, col = kind === 'fairy' ? fc[0] : kind === 'fairy2' ? fc[1] : null;
    G.enemies.push(Object.assign({ kind, x, y, vx: 0, vy: 0, ax: 0, ay: 0, hp: E.hp * (1 + d * 0.25), max: E.hp * (1 + d * 0.25), r: E.r, t: 0, fire: 0, ang: 0, flash: 0, col }, o));
  };
  const s = w.side;
  if (w.f === 'line') {
    for (let n = 0; n < 5 + d; n++) {
      const sx = w.side < 0 ? -20 : PW + 20;
      add(n % 2 ? 'fairy2' : 'fairy', sx, 90 + n * 6, { delay: n * 0.35, vx: -w.side * (120 + d * 10), vy: 30, ay: 18, shoot: { pat: 'aim', n: 1 + (d >= 3 ? 2 : 0), every: 1.6 - d * 0.15, spd: 120 + d * 15, first: 0.6 } });
    }
  } else if (w.f === 'drop') {
    const n = 3 + (d >= 2 ? 1 : 0);
    for (let j = 0; j < n; j++) {
      const x = PW * (j + 1) / (n + 1);
      add('fairy2', x, -20, { delay: j * 0.2, vy: 160, stop: { at: 0.8, dur: 2.2, vx: 0, vy: -140 }, shoot: { pat: 'ring', n: 8 + d * 2, every: 1.1, spd: 95 + d * 12, first: 1.0, times: 2 } });
    }
  } else if (w.f === 'v') {
    for (let j = 0; j < 5; j++) {
      const off = j - 2;
      add('fairy', w.x + off * 34, -20 - Math.abs(off) * 26, { vy: 120, shoot: { pat: 'aim', n: d >= 1 ? 3 : 1, spread: 0.25, every: 1.4 - d * 0.12, spd: 130 + d * 15, first: 0.7 } });
    }
  } else if (w.f === 'big') {
    add('big', w.x, -30, { vy: 150, stop: { at: 0.8, dur: 4.5, vx: 0, vy: 90 }, shoot: { pat: 'spiral', n: 2 + (d >= 2 ? 1 : 0), every: 0.16 - d * 0.01, spd: 95 + d * 12, first: 1, turn: 0.32 } });
  } else if (w.f === 'orb') {
    for (let j = 0; j < 2; j++) {
      add('orb', j ? PW - 60 : 60, -25, { delay: j * 0.4, vy: 140, stop: { at: 0.7, dur: 3.5, vx: j ? -60 : 60, vy: 110 }, shoot: { pat: 'fan', n: 5 + d, spread: 0.18, every: 1.2 - d * 0.1, spd: 115 + d * 14, first: 0.9 } });
    }
  // ── 반딧불 숲: 흔들흔들 내려오며 아래로 흩뿌림, 곡선으로 돌아 나가며 줄탄
  } else if (w.f === 'sway') {
    for (let j = 0; j < 6; j++) {
      add(j % 3 === 1 ? 'fairy2' : 'fairy', 40 + j * (PW - 80) / 5, -20 - (j % 2) * 30, { delay: j * 0.15, vy: 70 + d * 6, sway: { a: 36, f: 2.4 + (j % 2) * 0.6 },
        shoot: { pat: 'scatter', n: 2 + Math.floor(d), every: 1.5 - d * 0.12, spd: 90 + d * 12, first: 0.8 } });
    }
  } else if (w.f === 'swoop') {
    for (let j = 0; j < 6; j++) {
      add(j % 2 ? 'fairy2' : 'fairy', s < 0 ? -20 : PW + 20, 50, { delay: j * 0.32, vx: -s * 230, vy: 50, ax: s * 150, ay: 25,
        shoot: { pat: 'stream', n: 3, every: 1.3 - d * 0.1, spd: 150 + d * 15, first: 0.7 } });
    }
  // ── 구름 위 정원: 양쪽에서 엇갈려 지나가며 작은 고리탄
  } else if (w.f === 'cross') {
    for (let j = 0; j < 8; j++) {
      const L = j % 2 === 0;
      add(L ? 'fairy' : 'fairy2', L ? -20 : PW + 20, L ? 110 : 160, { delay: Math.floor(j / 2) * 0.45, vx: (L ? 1 : -1) * (130 + d * 10), vy: 8,
        shoot: { pat: 'ring', n: 6 + Math.floor(d * 1.5), every: 1.4 - d * 0.1, spd: 80 + d * 10, first: 0.5, times: 2 } });
    }
  // ── 달그림자 성: 위에 한 줄로 서서 곧게 내리꽂는 벽, 플레이어 쪽으로 돌진
  } else if (w.f === 'wall') {
    const n = 7;
    for (let j = 0; j < n; j++) {
      add('fairy2', 26 + j * (PW - 52) / (n - 1), -20, { delay: j * 0.08, vy: 170, stop: { at: 0.55, dur: 3.2, vx: 0, vy: -150 },
        shoot: { pat: 'down', n: 1, every: 0.55 - d * 0.04, spd: 150 + d * 12, first: 0.7 + (j % 2) * 0.27 } });
    }
  } else if (w.f === 'dive') {
    for (let j = 0; j < 5; j++) {
      const x = 40 + ((j * 67 + w.x) % (PW - 80));
      add('fairy', x, -20, { delay: j * 0.4, vy: 70, aimDive: 260 + d * 20,
        shoot: { pat: 'ring', n: 8, every: 9, spd: 70 + d * 10, first: 0.4, times: 1 } });
    }
  // ── 큰 요정·구슬의 다른 패턴
  } else if (w.f === 'bigFlower') {
    add('big', w.x, -30, { vy: 150, stop: { at: 0.8, dur: 4.5, vx: 0, vy: 90 }, shoot: { pat: 'flower', n: 8 + Math.floor(d * 2), every: 0.42 - d * 0.03, spd: 85 + d * 10, first: 1 } });
  } else if (w.f === 'orbRedir') {
    for (let j = 0; j < 2; j++) {
      add('orb', j ? PW - 70 : 70, -25, { delay: j * 0.5, vy: 140, stop: { at: 0.7, dur: 3.6, vx: 0, vy: 110 }, shoot: { pat: 'redirRing', n: 8 + Math.floor(d), every: 1.5 - d * 0.1, spd: 140, first: 1 } });
    }
  }
}

// ───────────── 적 탄 ─────────────
function bullet(G, x, y, a, spd, o = {}) {
  G.bullets.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: o.r || 5, col: o.col ?? 0, acc: o.acc || 0, t: 0, redir: o.redir, spd, gz: false, max: o.max,
    turn: o.turn || 0, turnFor: o.turnFor || 0, bounce: o.bounce || 0 });
}
function aimAt(G, x, y) { return Math.atan2(G.p.y - y, G.p.x - x); }

function enemyShoot(G, e) {
  const s = e.shoot, d = STAGES[G.stage].d;
  const col = { fairy: 2, fairy2: 0, big: 3, orb: 1 }[e.kind] ?? 0;
  if (s.pat === 'aim' || s.pat === 'fan') {
    const a0 = aimAt(G, e.x, e.y), n = s.n, sp = s.spread || 0.22;
    for (let i = 0; i < n; i++) bullet(G, e.x, e.y, a0 + (i - (n - 1) / 2) * sp, s.spd, { col, r: s.pat === 'fan' ? 4.5 : 5 });
  } else if (s.pat === 'ring') {
    const off = Math.random() * Math.PI;
    for (let i = 0; i < s.n; i++) bullet(G, e.x, e.y, off + i * Math.PI * 2 / s.n, s.spd, { col, r: 5 });
  } else if (s.pat === 'spiral') {
    e.ang += s.turn;
    for (let i = 0; i < s.n; i++) bullet(G, e.x, e.y, e.ang + i * Math.PI * 2 / s.n, s.spd, { col, r: 4.5 });
  } else if (s.pat === 'scatter') { // 아래로 흩뿌림
    for (let i = 0; i < s.n; i++) bullet(G, e.x, e.y, Math.PI / 2 + (Math.random() - 0.5) * 1.0, s.spd * (0.75 + Math.random() * 0.4), { col: 4, r: 4.5 });
  } else if (s.pat === 'stream') { // 같은 방향으로 줄지어 가는 조준탄
    const a = aimAt(G, e.x, e.y);
    for (let i = 0; i < s.n; i++) bullet(G, e.x, e.y, a, s.spd * (1 - i * 0.16), { col, r: 4.5 });
  } else if (s.pat === 'down') { // 곧게 아래로
    bullet(G, e.x, e.y, Math.PI / 2, s.spd, { col: 3, r: 5 });
  } else if (s.pat === 'flower') { // 돌아가는 꽃잎 고리
    e.ang += 0.33;
    for (let i = 0; i < s.n; i++) bullet(G, e.x, e.y, e.ang + i * Math.PI * 2 / s.n, s.spd, { col: i % 2 ? 0 : 1, r: 5 });
  } else if (s.pat === 'redirRing') { // 멈췄다가 나를 향해 다시 날아오는 고리
    const off = Math.random() * Math.PI;
    for (let i = 0; i < s.n; i++) bullet(G, e.x, e.y, off + i * Math.PI * 2 / s.n, s.spd, { col: 4, acc: -150, redir: { at: 0.95, spd: 115 + d * 12 } });
  }
  void d;
}

// ───────────── 보스 패턴 ─────────────
// lv: 0~4 (난이도), b: 보스 객체. 매 프레임 호출, b.pt 누적 시간
const PATTERNS = {
  flower(G, b, dt, lv) {
    if (tick(b, 'a', 0.55 - lv * 0.04)) {
      const n = 12 + lv * 3; b.ang += 0.2;
      for (let i = 0; i < n; i++) bullet(G, b.x, b.y, b.ang + i * Math.PI * 2 / n, 85 + lv * 10, { col: (b.k++ % 2) ? 0 : 3 });
    }
    if (tick(b, 'b', 1.8 - lv * 0.15)) fan(G, b, 3, 0.2, 140 + lv * 10, 1);
  },
  fans(G, b, dt, lv) {
    if (tick(b, 'a', 0.9 - lv * 0.06)) fan(G, b, 5 + lv, 0.16, 125 + lv * 12, 1);
    if (tick(b, 'b', 2.2)) { const n = 14 + lv * 2; for (let i = 0; i < n; i++) bullet(G, b.x, b.y, i * Math.PI * 2 / n + b.pt, 70 + lv * 8, { col: 4, r: 7 }); }
  },
  spiral(G, b, dt, lv) {
    if (tick(b, 'a', 0.07 - lv * 0.004)) {
      b.ang += 0.23; const arms = 3 + (lv >= 3 ? 1 : 0);
      for (let i = 0; i < arms; i++) bullet(G, b.x, b.y, b.ang + i * Math.PI * 2 / arms, 105 + lv * 10, { col: 3 });
    }
  },
  spiral2(G, b, dt, lv) {
    if (tick(b, 'a', 0.09 - lv * 0.005)) {
      b.ang += 0.19; const arms = 3 + (lv >= 4 ? 1 : 0);
      for (let i = 0; i < arms; i++) {
        bullet(G, b.x, b.y, b.ang + i * Math.PI * 2 / arms, 100 + lv * 8, { col: 0 });
        bullet(G, b.x, b.y, -b.ang + i * Math.PI * 2 / arms, 85 + lv * 8, { col: 2 });
      }
    }
  },
  rain(G, b, dt, lv) {
    if (tick(b, 'a', 0.11 - lv * 0.012)) {
      const x = Math.random() * PW;
      bullet(G, x, -8, Math.PI / 2 + (Math.random() - 0.5) * 0.4, 90 + Math.random() * 60 + lv * 10, { col: 1, r: 4 });
    }
    if (tick(b, 'b', 1.3 - lv * 0.1)) fan(G, b, 3, 0.12, 150 + lv * 10, 2);
  },
  wave(G, b, dt, lv) {
    if (tick(b, 'a', 0.1 - lv * 0.008)) {
      const a = Math.PI / 2 + Math.sin(b.pt * 2.2) * 1.1;
      for (const s of [-1, 1]) bullet(G, b.x + s * 24, b.y, a * (s > 0 ? 1 : 1) + s * 0.15, 115 + lv * 10, { col: 5 });
    }
    if (tick(b, 'b', 2.4 - lv * 0.2)) fan(G, b, 7, 0.14, 100 + lv * 10, 0);
  },
  burst(G, b, dt, lv) {
    if (tick(b, 'a', 1.2 - lv * 0.1)) {
      const n = 20 + lv * 4; const off = (b.k++ % 2) * Math.PI / n;
      for (let i = 0; i < n; i++) bullet(G, b.x, b.y, off + i * Math.PI * 2 / n, 120 + lv * 10, { col: 2, r: 6 });
      for (let i = 0; i < n; i++) bullet(G, b.x, b.y, off + i * Math.PI * 2 / n, 65 + lv * 6, { col: 3, r: 4 });
    }
  },
  redir(G, b, dt, lv) {
    if (tick(b, 'a', 1.0 - lv * 0.08)) {
      const n = 10 + lv * 2;
      for (let i = 0; i < n; i++) bullet(G, b.x, b.y, i * Math.PI * 2 / n + b.pt, 150, { col: 4, acc: -160, redir: { at: 1.0, spd: 120 + lv * 15 } });
    }
  },
  star(G, b, dt, lv) {
    if (tick(b, 'a', 1.6 - lv * 0.12)) {
      const rot = b.pt * 0.7, pts = 5, per = 6 + lv;
      for (let p = 0; p < pts; p++) {
        const a1 = rot + p * Math.PI * 2 / pts, a2 = rot + (p + 2) * Math.PI * 2 / pts;
        for (let j = 0; j < per; j++) {
          const f = j / per;
          const x = Math.cos(a1) * (1 - f) + Math.cos(a2) * f, y = Math.sin(a1) * (1 - f) + Math.sin(a2) * f;
          const a = Math.atan2(y, x), m = Math.hypot(x, y);
          bullet(G, b.x, b.y, a, (80 + lv * 8) * m, { col: 1, r: 5 });
        }
      }
    }
    if (tick(b, 'b', 0.8)) fan(G, b, 1, 0, 170, 0);
  },
  // 2026-12-17 추가 (모모·나비)
  seeds(G, b, dt, lv) { // 아래로 넓게 뿌려 옆 벽에서 한 번 튕기는 씨앗
    if (tick(b, 'a', 0.8 - lv * 0.05)) {
      const n = 7 + lv, off = (b.k++ % 2) * 0.09;
      for (let i = 0; i < n; i++) bullet(G, b.x, b.y, Math.PI * 0.12 + off + i * (Math.PI * 0.76) / (n - 1), 120 + lv * 9, { col: pcol(b, 0, 1), r: 4.5, bounce: 1 });
    }
    if (tick(b, 'b', 1.7 - lv * 0.1)) fan(G, b, 3, 0.18, 145 + lv * 10, 5);
  },
  sunflower(G, b, dt, lv) { // 휘어 나가는 꽃잎 소용돌이
    if (tick(b, 'a', 0.17 - lv * 0.01)) {
      b.ang += 0.37; const arms = 4;
      for (let i = 0; i < arms; i++) bullet(G, b.x, b.y, b.ang + i * Math.PI * 2 / arms, 85 + lv * 8, { col: pcol(b, i % 2, i % 2 ? 1 : 5), turn: 0.7, turnFor: 2.4 });
    }
    if (tick(b, 'b', 2.0 - lv * 0.15)) fan(G, b, 5, 0.13, 120 + lv * 10, 0);
  },
  butterfly(G, b, dt, lv) { // 양옆으로 퍼졌다가 안쪽으로 휘는 나비 날개
    if (tick(b, 'a', 0.55 - lv * 0.04)) {
      const n = 5 + lv;
      for (const sd of [-1, 1]) for (let i = 0; i < n; i++) {
        bullet(G, b.x + sd * 18, b.y, Math.PI / 2 + sd * (0.35 + i * 0.2), 95 + lv * 8 + i * 5, { col: i % 2 ? 3 : 2, turn: -sd * 0.85, turnFor: 1.5 });
      }
    }
    if (tick(b, 'b', 1.5 - lv * 0.1)) fan(G, b, 1, 0, 165 + lv * 10, 0);
  },
  paw(G, b, dt, lv) { // 플레이어 쪽으로 날아오는 고양이 발자국 모양 탄 덩어리
    if (tick(b, 'a', 1.15 - lv * 0.08)) {
      const a = aimAt(G, b.x, b.y) + (b.k++ % 2 ? 0.28 : -0.28), spd = 120 + lv * 10;
      const fx = Math.cos(a), fy = Math.sin(a), sx = -fy, sy = fx;
      const at = (f, s) => [b.x + fx * f + sx * s, b.y + fy * f + sy * s];
      for (let i = 0; i < 6; i++) { const [x, y] = at(Math.cos(i * Math.PI / 3) * 11, Math.sin(i * Math.PI / 3) * 11); bullet(G, x, y, a, spd, { col: 0, r: 5 }); }
      for (const [f, s2] of [[22, -24], [30, -9], [30, 9], [22, 24]]) { const [x, y] = at(f, s2); bullet(G, x, y, a, spd, { col: 3, r: 6 }); }
    }
    if (tick(b, 'b', 2.4 - lv * 0.15)) { const n = 16 + lv * 2; for (let i = 0; i < n; i++) bullet(G, b.x, b.y, i * Math.PI * 2 / n + b.pt, 70 + lv * 6, { col: 2, r: 4 }); }
  }
};
// 단계에 cols: [색 번호…]가 있으면 그 색 (같은 패턴을 다른 보스가 다른 색으로 쓸 때)
function pcol(b, i, def) { const c = b.def.phases[b.pi].cols; return c ? c[i % c.length] : def; }
function tick(b, k, every) {
  b.tm[k] = (b.tm[k] || 0) + b.dt;
  if (b.tm[k] >= every) { b.tm[k] -= every; return true; }
  return false;
}
function fan(G, b, n, sp, spd, col) {
  const a0 = aimAt(G, b.x, b.y);
  for (let i = 0; i < n; i++) bullet(G, b.x, b.y, a0 + (i - (n - 1) / 2) * sp, spd, { col, r: 5 });
}

function spawnBoss(G) {
  const B = BOSSES[STAGES[G.stage].boss];
  G.boss = { def: B, x: PW / 2, y: -60, ty: 130, pi: 0, hp: 0, max: 0, pt: 0, tm: {}, ang: 0, k: 0, dt: 0, enter: 2, flash: 0, pause: 0 };
  setPhase(G, 0);
  G.phase = 'boss';
  G.ev.push({ type: 'boss', name: B.name });
}
function setPhase(G, i) {
  const b = G.boss, ph = b.def.phases[i], d = STAGES[G.stage].d;
  b.pi = i; b.max = b.hp = ph.hp * 3.5; b.pt = 0; b.tm = {}; b.left = PHASE_TIME; b.pause = i ? 1.4 : 0;
  if (i) G.ev.push({ type: 'phase', name: ph.name });
}

// ───────────── 내 샷 ─────────────
function fireShots(G) {
  const p = G.p, lv = G.power, h = G.hero.id, f = G.focus;
  const S = (x, y, vx, vy, dmg, o = {}) => G.shots.push(Object.assign({ x, y, vx, vy, dmg, r: 6, t: 0 }, o));
  // 가운데 기본탄
  S(p.x - 6, p.y - 16, 0, -900, 1.2); S(p.x + 6, p.y - 16, 0, -900, 1.2);
  if (h === 'cat') {
    const n = 1 + lv, sp = f ? 0.022 : 0.11;
    for (let i = 1; i <= n; i++) for (const s of [-1, 1]) {
      const a = -Math.PI / 2 + s * i * sp;
      S(p.x, p.y - 12, Math.cos(a) * 820, Math.sin(a) * 820, 1.0, { k: 'star' });
    }
  } else if (h === 'fox') {
    G.foxT = (G.foxT || 0) + 1;
    if (G.foxT % 3 === 0) for (let i = 0; i < 1 + lv; i++) {
      const s = i % 2 ? 1 : -1, a = -Math.PI / 2 + s * (0.5 + i * 0.15);
      S(p.x + s * 14, p.y, Math.cos(a) * 360, Math.sin(a) * 360, 2.4, { k: 'fire', home: true, r: 7 });
    }
  } else {
    const n = lv, gap = f ? 8 : 16;
    for (let i = 1; i <= n; i++) for (const s of [-1, 1]) S(p.x + s * i * gap, p.y - 10, 0, -1000, 1.0, { k: 'moon' });
    S(p.x, p.y - 20, 0, -1100, 1.4 + lv * 0.2, { k: 'moon', r: 8 });
  }
}

export function bomb(G) {
  if (G.bombs <= 0 || G.bombT > 0 || G.p.dead > 0 || G.over) return false;
  G.bombs--; G.bombsUsed++; G.bombT = 2.2; G.p.inv = Math.max(G.p.inv, 2.6);
  clearBullets(G, true);
  for (const e of G.enemies) hurtEnemy(G, e, 30);
  if (G.boss && G.boss.enter <= 0) hurtBoss(G, G.boss.max * 0.12);
  G.ev.push({ type: 'bomb' });
  return true;
}

function clearBullets(G, toStar) {
  for (const b of G.bullets) {
    if (toStar && b.y > 0 && b.y < PH) G.items.push({ k: 'c', x: b.x, y: b.y, vy: -40, auto: true });
  }
  G.bullets.length = 0;
}

function drop(G, x, y, list) {
  for (const k of list) G.items.push({ k, x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 20, vy: -120 - Math.random() * 60 });
}

function hurtEnemy(G, e, dmg) {
  if (e.hp <= 0) return;
  e.hp -= dmg; e.flash = 0.06;
  if (e.hp <= 0) {
    const E = ENEMIES[e.kind];
    addScore(G, E.score);
    drop(G, e.x, e.y, E.drop);
    G.fx.push({ k: 'pop', x: e.x, y: e.y, t: 0, col: E.col, r: E.r });
    G.ev.push({ type: 'kill', big: e.kind === 'big' || e.kind === 'orb' });
  }
}
function hurtBoss(G, dmg) {
  const b = G.boss;
  if (!b || b.enter > 0 || b.pause > 0) return;
  b.hp -= dmg; b.flash = 0.05;
  if (b.hp <= 0) phaseDone(G, true);
}
function phaseDone(G, beaten) {
  const b = G.boss;
  if (beaten) addScore(G, 3000 + Math.floor(b.left) * 100);
  clearBullets(G, true);
  drop(G, b.x, b.y, beaten ? ['P', 's', 's', 's', 's'] : ['s']);
  G.ev.push({ type: 'phaseEnd', beaten });
  if (b.pi + 1 < b.def.phases.length) setPhase(G, b.pi + 1);
  else {
    G.fx.push({ k: 'boom', x: b.x, y: b.y, t: 0 });
    G.boss = null; G.phase = 'clear'; G.clearT = G.rush ? 2.6 : 3.5; G.beaten++;
    addScore(G, 10000 * (G.stage + 1));
    G.ev.push({ type: 'bossdie', wake: b.def.wake });
  }
}

function addScore(G, v) {
  G.score += v;
  while (G.ext < EXTENDS.length && G.score >= EXTENDS[G.ext]) { G.ext++; G.lives++; G.ev.push({ type: 'extend' }); }
}

function die(G) {
  const p = G.p;
  G.lives--; G.miss++;
  p.dead = 1.0; p.inv = 3.5;
  G.fx.push({ k: 'boom', x: p.x, y: p.y, t: 0, small: true });
  clearBullets(G, false);
  // 파워 일부 떨어뜨림
  const lost = Math.min(G.power, 1);
  G.power -= lost; G.pp = 0;
  if (lost) drop(G, p.x, p.y - 30, ['P']);
  G.ev.push({ type: 'die' });
  if (G.lives < 0) { G.lives = 0; G.over = true; G.ev.push({ type: 'lose' }); }
  else G.bombs = BOMBS; // 목숨마다 폭탄 2개로 다시 시작
}

// 입력: { mx, my } (이동 방향 -1~1) 또는 { tx, ty } (손가락 위치로 이동), focus, bomb
export function step(G, dt, inp) {
  G.ev.length = 0;
  if (G.over || G.won) return G.ev;
  G.t += dt;
  const p = G.p;
  G.focus = !!inp.focus;
  // 이동
  if (p.dead > 0) {
    p.dead -= dt;
    if (p.dead <= 0) { p.x = PW / 2; p.y = PH - 70; }
  } else {
    const sp = G.focus ? FOCUS_SPEED : SPEED;
    if (inp.tx != null) {
      const dx = inp.tx - p.x, dy = inp.ty - p.y, m = Math.hypot(dx, dy), lim = sp * 2.4 * dt;
      if (m > lim) { p.x += dx / m * lim; p.y += dy / m * lim; } else { p.x = inp.tx; p.y = inp.ty; }
    } else {
      let mx = inp.mx || 0, my = inp.my || 0; const m = Math.hypot(mx, my);
      if (m > 1) { mx /= m; my /= m; }
      p.x += mx * sp * dt; p.y += my * sp * dt;
    }
    p.x = Math.max(10, Math.min(PW - 10, p.x)); p.y = Math.max(20, Math.min(PH - 14, p.y));
    // 샷
    G.fireT -= dt;
    if (G.fireT <= 0) { G.fireT += 0.075; fireShots(G); G.ev.push({ type: 'shoot' }); }
    if (inp.bomb) bomb(G);
  }
  if (p.inv > 0) p.inv -= dt;
  if (G.bombT > 0) {
    G.bombT -= dt;
    for (const e of G.enemies) hurtEnemy(G, e, 40 * dt);
    if (G.boss) hurtBoss(G, 30 * dt);
    G.bullets.length = 0;
  }

  // 진행
  if (G.phase === 'stage') {
    G.st += dt;
    while (G.si < G.script.length && G.script[G.si].t <= G.st) spawnForm(G, G.script[G.si++]);
    if (G.st >= STAGE_TIME && G.enemies.length === 0) spawnBoss(G);
    if (G.st >= STAGE_TIME + 6) { G.enemies.length = 0; spawnBoss(G); }
  } else if (G.phase === 'clear') {
    G.clearT -= dt;
    for (const it of G.items) it.auto = true;
    if (G.clearT <= 0) {
      if (G.stage + 1 < STAGES.length) { G.ev.push({ type: 'stageClear', i: G.stage }); startStage(G, G.stage + 1); }
      else { G.won = true; G.ev.push({ type: 'stageClear', i: G.stage }, { type: 'win' }); return G.ev; }
    }
  }

  // 보스
  const b = G.boss;
  if (b) {
    b.dt = dt;
    if (b.flash > 0) b.flash -= dt;
    if (b.enter > 0) { b.enter -= dt; b.y += (b.ty - b.y) * Math.min(1, dt * 3); }
    else if (b.pause > 0) { b.pause -= dt; b.x += (PW / 2 - b.x) * Math.min(1, dt * 2); }
    else {
      b.pt += dt; b.left -= dt;
      b.x = PW / 2 + Math.sin(b.pt * 0.6) * 70; b.y = b.ty + Math.sin(b.pt * 1.1) * 18;
      PATTERNS[b.def.phases[b.pi].pat](G, b, dt, STAGES[G.stage].d);
      if (b.left <= 0) phaseDone(G, false);
    }
  }

  // 적
  for (const e of G.enemies) {
    if (e.delay > 0) { e.delay -= dt; continue; }
    e.t += dt;
    if (e.flash > 0) e.flash -= dt;
    if (e.stop && e.t >= e.stop.at && !e.stopped) {
      e.vx *= 0.85; e.vy *= 0.85;
      if (e.t >= e.stop.at + e.stop.dur) { e.stopped = true; e.vx = e.stop.vx; e.vy = e.stop.vy; }
    } else { e.vx += e.ax * dt; e.vy += e.ay * dt; }
    if (e.aimDive && e.t > 0.6 && !e.dived) { // 잠깐 멈칫한 뒤 내 쪽으로 돌진
      e.dived = true; const a = aimAt(G, e.x, e.y); e.vx = Math.cos(a) * e.aimDive; e.vy = Math.max(120, Math.sin(a) * e.aimDive);
    }
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (e.sway) e.x += Math.cos(e.t * e.sway.f) * e.sway.a * e.sway.f * dt;
    if (e.shoot && e.y > 0 && e.y < PH * 0.75) {
      if (!e.armed) { e.armed = true; e.fire = -e.shoot.first; }
      e.fire += dt;
      if (e.fire >= 0 && (e.shoot.times == null || e.shoot.times > 0)) { enemyShoot(G, e); e.fire -= e.shoot.every; if (e.shoot.times != null) e.shoot.times--; }
    }
  }
  G.enemies = G.enemies.filter((e) => e.hp > 0 && (e.delay > 0 || (e.x > -60 && e.x < PW + 60 && e.y > -80 && e.y < PH + 40)));

  // 내 샷
  for (const s of G.shots) {
    s.t += dt;
    if (s.home) {
      let best = null, bd = 1e9;
      const targets = G.boss && G.boss.enter <= 0 ? [G.boss, ...G.enemies] : G.enemies;
      for (const e of targets) { if (e.delay > 0 || e.y < 0) continue; const d = Math.hypot(e.x - s.x, e.y - s.y); if (d < bd) { bd = d; best = e; } }
      const sp = Math.min(760, Math.hypot(s.vx, s.vy) + 900 * dt);
      let a = Math.atan2(s.vy, s.vx);
      if (best) { const ta = Math.atan2(best.y - s.y, best.x - s.x); let da = ta - a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; a += Math.max(-7 * dt, Math.min(7 * dt, da)); }
      else a += (-Math.PI / 2 - a) * Math.min(1, dt * 4);
      s.vx = Math.cos(a) * sp; s.vy = Math.sin(a) * sp;
    }
    s.x += s.vx * dt; s.y += s.vy * dt;
    for (const e of G.enemies) {
      if (e.delay > 0 || e.hp <= 0) continue;
      if (Math.abs(e.x - s.x) < e.r + s.r && Math.abs(e.y - s.y) < e.r + s.r) { hurtEnemy(G, e, s.dmg); s.hit = true; break; }
    }
    if (!s.hit && b && b.enter <= 0 && Math.abs(b.x - s.x) < 30 && Math.abs(b.y - s.y) < 34) { hurtBoss(G, s.dmg); s.hit = true; if (G.score % 7 === 0) G.ev.push({ type: 'bossHit' }); G.score += 1; }
  }
  G.shots = G.shots.filter((s) => !s.hit && s.y > -30 && s.y < PH + 30 && s.x > -30 && s.x < PW + 30 && s.t < 3);

  // 적 탄
  const alive = p.dead <= 0;
  for (const u of G.bullets) {
    u.t += dt;
    if (u.acc) {
      const sp = Math.max(0, Math.hypot(u.vx, u.vy) + u.acc * dt), a = Math.atan2(u.vy, u.vx);
      u.vx = Math.cos(a) * sp; u.vy = Math.sin(a) * sp;
    }
    if (u.redir && u.t >= u.redir.at) {
      const a = aimAt(G, u.x, u.y); u.vx = Math.cos(a) * u.redir.spd; u.vy = Math.sin(a) * u.redir.spd; u.acc = 0; u.redir = null; u.col = 0;
    }
    if (u.turn) { // 휘어지는 탄 (초당 각도)
      const a = Math.atan2(u.vy, u.vx) + u.turn * dt, sp = Math.hypot(u.vx, u.vy);
      u.vx = Math.cos(a) * sp; u.vy = Math.sin(a) * sp;
      if (u.turnFor && u.t >= u.turnFor) u.turn = 0;
    }
    u.x += u.vx * dt; u.y += u.vy * dt;
    if (u.bounce && ((u.x < 5 && u.vx < 0) || (u.x > PW - 5 && u.vx > 0))) { u.vx = -u.vx; u.bounce--; } // 옆 벽에서 튕기는 탄
    if (alive) {
      const dx = u.x - p.x, dy = u.y - p.y, d2 = dx * dx + dy * dy;
      if (!u.gz && d2 < (GRAZE_R + u.r) ** 2) { u.gz = true; G.graze++; addScore(G, 20); G.ev.push({ type: 'graze', x: u.x, y: u.y }); }
      if (d2 < (HIT_R + u.r * 0.7) ** 2 && p.inv <= 0) { die(G); break; }
    }
  }
  G.bullets = G.bullets.filter((u) => u.x > -20 && u.x < PW + 20 && u.y > -40 && u.y < PH + 20);
  // 몸통 박치기
  if (p.dead <= 0 && p.inv <= 0) {
    for (const e of G.enemies) if (!(e.delay > 0) && Math.hypot(e.x - p.x, e.y - p.y) < e.r * 0.7 + HIT_R) { die(G); break; }
  }

  // 아이템
  const autoAll = p.dead <= 0 && p.y < COLLECT_Y;
  for (const it of G.items) {
    if ((it.auto || autoAll) && p.dead <= 0) {
      it.auto = true;
      const dx = p.x - it.x, dy = p.y - it.y, m = Math.hypot(dx, dy) || 1;
      it.x += dx / m * 520 * dt; it.y += dy / m * 520 * dt;
    } else {
      it.vy = Math.min(110, it.vy + 260 * dt); it.y += it.vy * dt;
      if (p.dead <= 0 && Math.hypot(p.x - it.x, p.y - it.y) < 40) it.auto = true;
    }
    if (p.dead <= 0 && Math.hypot(p.x - it.x, p.y - it.y) < 16) {
      it.got = true;
      if (it.k === 'p' || it.k === 'P') {
        if (G.power >= POWER_MAX) addScore(G, 300);
        else { G.pp += it.k === 'P' ? P_PER_LEVEL : 1; if (G.pp >= P_PER_LEVEL) { G.pp -= P_PER_LEVEL; G.power++; G.ev.push({ type: 'powerUp' }); } }
      } else if (it.k === 's') addScore(G, Math.round(500 + Math.max(0, (PH - it.y)) * 1.5));
      else if (it.k === 'c') addScore(G, 50);
      G.ev.push({ type: 'item', k: it.k });
    }
  }
  G.items = G.items.filter((it) => !it.got && it.y < PH + 20);

  // 효과
  for (const f of G.fx) f.t += dt;
  G.fx = G.fx.filter((f) => f.t < (f.k === 'boom' ? 1.2 : 0.5));
  return G.ev;
}

export { PATTERNS, BCOL };
