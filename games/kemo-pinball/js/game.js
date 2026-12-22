// 케모미미 핀볼 축제: 판 모양, 공 물리, 규칙. 화면과 상관없이 노드에서도 돌아간다.
// 좌표는 360×640 논리 크기, y는 아래로 커진다.

export const TW = 360, TH = 640, BR = 8;
export const GRAV = 1000, MAXV = 1600, SUB = 1 / 600;
export const BALLS = 3, SAVE_TIME = 10, PLUNGE_Y = 606;
export const LANE_X = 339; // 발사대 줄 가운데
export const FL = { len: 50, r0: 8, r1: 5, rest: 0.52, up: -0.5, wUp: 30, wDown: 16 };
export const BUMPERS = [{ x: 126, y: 188 }, { x: 214, y: 188 }, { x: 170, y: 250 }];
export const BUMPER_R = 17;
export const DROPS = [128, 156, 184, 212]; // 쓰러지는 표적 가운데 x
export const DROP_Y = 362, DROP_W = 20;
export const LANES = [130, 170, 210]; // 위쪽 레인 가운데 x
export const DIVIDERS = [110, 150, 190, 230];
export const LANE_Y0 = 58, LANE_Y1 = 94;
export const SAUCER = { x: 298, y: 300, r: 11 };
export const SPINNER = { x: 28, y: 268 };
export const ARC = { x: 181, y: 180, r: 169 };

// 친구들의 부탁. n은 첫 바퀴 목표, 바퀴마다 1.5배
export const MISSIONS = [
  { who: 'dog', name: '콩이', key: 'bump', n: 20, text: '범퍼를 {n}번 통통!' },
  { who: 'rabbit', name: '토토', key: 'lanes', n: 2, text: '위쪽 레인 셋을 {n}번 켜기' },
  { who: 'bear', name: '보리', key: 'bank', n: 2, text: '표적 넷을 {n}번 쓰러뜨리기' },
  { who: 'wolf', name: '루', key: 'orbit', n: 3, text: '왼쪽 궤도를 {n}바퀴' },
  { who: 'hamster', name: '모모', key: 'spin', n: 40, text: '바람개비를 {n}번 돌리기' },
  { who: 'tanuki', name: '포코', key: 'sling', n: 24, text: '고무줄에 {n}번 튕기기' },
  { who: 'fox', name: '코코', key: 'saucer', n: 2, text: '아리의 구멍에 {n}번 넣기' }
];
export const missionGoal = (i) => { const m = MISSIONS[i % MISSIONS.length], round = Math.floor(i / MISSIONS.length); return Math.max(1, Math.round(m.n * Math.pow(1.5, round))); };

// ───────────── 판 모양 ─────────────
function buildTable() {
  const segs = [];
  const add = (ax, ay, bx, by, o = {}) => segs.push({ ax, ay, bx, by, r: o.r || 0, e: o.e ?? 0.4, kind: o.kind || 'wall', id: o.id, oneway: o.oneway || null });
  // 바깥 벽
  add(12, 680, 12, 180);
  const N = 40;
  for (let i = 0; i < N; i++) {
    const a0 = Math.PI + Math.PI * i / N, a1 = Math.PI + Math.PI * (i + 1) / N;
    add(ARC.x + ARC.r * Math.cos(a0), ARC.y + ARC.r * Math.sin(a0), ARC.x + ARC.r * Math.cos(a1), ARC.y + ARC.r * Math.sin(a1), { e: 0.2 });
  }
  add(350, 180, 350, 680);
  // 발사대 줄 안쪽 벽과 한쪽 문 (아래에서는 지나가고, 위에서 떨어지면 판 쪽으로 굴러감)
  add(328, 680, 328, 170, { r: 1 });
  add(350, 146, 328, 170, { oneway: true, e: 0.25 });
  // 왼쪽 궤도: 안쪽 벽과 위쪽 한쪽 문
  add(44, 330, 44, 190, { r: 2 });
  add(12, 166, 44, 190, { oneway: true, e: 0.25 });
  // 위쪽 레인 칸막이
  for (const x of DIVIDERS) add(x, LANE_Y0, x, LANE_Y1, { r: 2.5, e: 0.5 });
  // 아래쪽 섬 (고무줄 포함). 왼쪽을 만들고 거울로 오른쪽
  const isle = [[34, 440], [46, 432], [98, 526], [104, 550]];
  for (const side of [1, -1]) {
    const P = isle.map(([x, y]) => [side > 0 ? x : 340 - x, y]);
    add(P[0][0], P[0][1], P[1][0], P[1][1], { r: 3, e: 0.6 });
    add(P[1][0], P[1][1], P[2][0], P[2][1], { r: 3, e: 0.6, kind: 'sling', id: side > 0 ? 0 : 1 });
    add(P[2][0], P[2][1], P[3][0], P[3][1], { r: 3, e: 0.3 });
    add(P[3][0], P[3][1], P[0][0], P[0][1], { r: 3, e: 0.3 });
  }
  // 쓰러지는 표적
  DROPS.forEach((x, i) => add(x - DROP_W / 2, DROP_Y, x + DROP_W / 2, DROP_Y, { r: 3, e: 0.35, kind: 'drop', id: i }));
  // 한쪽 문의 앞쪽 법선
  for (const s of segs) if (s.oneway) {
    const dx = s.bx - s.ax, dy = s.by - s.ay, L = Math.hypot(dx, dy);
    let nx = dy / L, ny = -dx / L;
    if (ny > 0) { nx = -nx; ny = -ny; } // 위쪽을 향하게
    s.nx = nx; s.ny = ny;
  }
  const posts = [];
  return { segs, posts };
}
export const TABLE = buildTable();

export function flipperTip(f) { return [f.px + FL.len * Math.cos(f.a), f.py + FL.len * Math.sin(f.a)]; }
function makeFlippers() {
  return [
    { side: 0, px: 110, py: 560, rest: FL.rest, up: FL.up, a: FL.rest, w: 0, on: false },
    { side: 1, px: 230, py: 560, rest: Math.PI - FL.rest, up: Math.PI - FL.up, a: Math.PI - FL.rest, w: 0, on: false }
  ];
}

// ───────────── 게임 ─────────────
export function newGame(seed) {
  const g = {
    t: 0, score: 0, ball: 1, ballsLeft: BALLS, over: false,
    balls: [], flip: makeFlippers(), drops: [0, 0, 0, 0], dropT: 0, lanes: [0, 0, 0], laneLit: 1,
    bonus: 0, bonusX: 1, locks: 0, multi: false, jackpot: 10000, feed: 0, feedT: 0,
    mi: 0, mcount: 0, missions: 0, extraGiven: 0, extra: 0,
    saveT: 0, saved: false, skill: true, charge: 0, charging: false,
    sauc: null, spin: 0, spinA: 0, orbitArm: 0, combo: 0, comboT: 0,
    sling: [0, 0], bumpFlash: [0, 0, 0], dropFlash: [0, 0, 0, 0], laneFlash: [0, 0, 0],
    stat: { bump: 0, sling: 0, drop: 0, orbit: 0, spin: 0, saucer: 0, lanes: 0 },
    ev: [], drainT: 0, endBonus: null, acc: 0,
    rnd: rng(seed == null ? (Math.random() * 1e9) | 0 : seed)
  };
  newBall(g);
  return g;
}
function rng(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function ballOnPlunger(g) { return g.balls.find((b) => b.plunger); }
function newBall(g) {
  g.balls.push({ x: LANE_X, y: PLUNGE_Y - BR, vx: 0, vy: 0, plunger: true, slow: 0, lane: -1, id: Math.random() });
  g.skill = true; g.saved = false; g.saveT = 0; g.charge = 0;
  g.laneLit = Math.floor(g.rnd() * 3);
}
export function mission(g) { const m = MISSIONS[g.mi % MISSIONS.length]; return { ...m, goal: missionGoal(g.mi), count: g.mcount }; }

function addScore(g, n, x, y, label) {
  g.score += n;
  if (x != null) g.ev.push({ t: 'pts', n, x, y, label });
}
function progress(g, key, n = 1) {
  const m = MISSIONS[g.mi % MISSIONS.length];
  if (m.key !== key) return;
  g.mcount += n;
  const goal = missionGoal(g.mi);
  if (g.mcount >= goal) {
    const round = Math.floor(g.mi / MISSIONS.length) + 1;
    const pts = 5000 * round;
    g.missions++;
    addScore(g, pts);
    g.ev.push({ t: 'mission', who: m.who, name: m.name, pts });
    g.mi++; g.mcount = 0;
    if ((g.missions === 3 || g.missions === 7 || g.missions === 14) && g.extraGiven < 3) {
      g.extraGiven++; g.extra++; g.ev.push({ t: 'extra' });
    }
  }
}

// 입력
export function setFlipper(g, side, on) {
  const f = g.flip[side];
  if (on && !f.on) {
    g.ev.push({ t: 'flip', side });
    // 레인 불 옮기기 (왼쪽은 왼쪽으로, 오른쪽은 오른쪽으로)
    const L = g.lanes;
    g.lanes = side === 0 ? [L[1], L[2], L[0]] : [L[2], L[0], L[1]];
    if (ballOnPlunger(g)) g.laneLit = (g.laneLit + (side === 0 ? 2 : 1)) % 3;
  }
  f.on = on;
}
export function setPlunger(g, on) {
  if (on) { if (ballOnPlunger(g)) g.charging = true; return; }
  if (g.charging) launch(g, g.charge);
  g.charging = false; g.charge = 0;
}
function launch(g, power) {
  const b = ballOnPlunger(g);
  if (!b) return;
  b.plunger = false;
  b.vy = -(1000 + 400 * power);
  b.launched = true;
  if (!g.saved && g.saveT === 0) g.saveT = SAVE_TIME;
  g.ev.push({ t: 'launch', power });
}

// ───────────── 물리 ─────────────
function closest(ax, ay, bx, by, x, y) {
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
  let t = L2 ? ((x - ax) * dx + (y - ay) * dy) / L2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return [ax + dx * t, ay + dy * t, t];
}
function bounce(b, nx, ny, e, svx = 0, svy = 0) {
  const rvx = b.vx - svx, rvy = b.vy - svy, vn = rvx * nx + rvy * ny;
  if (vn >= 0) return 0;
  b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
  // 조금 미끄러짐
  const tx = -ny, ty = nx, vt = (b.vx - svx) * tx + (b.vy - svy) * ty;
  b.vx -= vt * tx * 0.004; b.vy -= vt * ty * 0.004;
  return -vn;
}

function hitSeg(g, b, s) {
  const [cx, cy] = closest(s.ax, s.ay, s.bx, s.by, b.x, b.y);
  let dx = b.x - cx, dy = b.y - cy;
  const d2 = dx * dx + dy * dy, R = BR + s.r;
  if (d2 >= R * R) return;
  if (s.kind === 'drop' && g.drops[s.id]) return;
  let d = Math.sqrt(d2), nx, ny;
  if (d < 1e-6) { nx = 0; ny = -1; d = 0; } else { nx = dx / d; ny = dy / d; }
  if (s.oneway) {
    // 앞쪽에서, 앞쪽을 향해 들어올 때만 막는다
    const side = (b.x - s.ax) * s.nx + (b.y - s.ay) * s.ny;
    if (side < 0 || b.vx * s.nx + b.vy * s.ny > 0) return;
  }
  b.x += nx * (R - d); b.y += ny * (R - d);
  const vin = bounce(b, nx, ny, s.e);
  if (s.kind === 'sling') {
    // 고무줄: 앞면(판 쪽)으로 맞았을 때만 튕김
    const fx = s.id === 0 ? 0.878 : -0.878, fy = -0.479;
    if (nx * fx + ny * fy > 0.6 && vin > 60) {
      b.vx += fx * 430; b.vy += fy * 430;
      g.sling[s.id] = 0.15; g.stat.sling++; g.bonus += 10;
      addScore(g, 30, b.x, b.y); progress(g, 'sling');
      g.ev.push({ t: 'sling', side: s.id });
    }
  } else if (s.kind === 'drop' && vin > 40) {
    g.drops[s.id] = 1; g.dropFlash[s.id] = 0.4; g.stat.drop++; g.bonus += 100;
    addScore(g, 250, b.x, b.y - 10);
    g.ev.push({ t: 'drop', id: s.id });
    if (g.drops.every((v) => v)) {
      addScore(g, 2500, 170, DROP_Y - 20, '표적 완성');
      g.ev.push({ t: 'bank' });
      progress(g, 'bank');
      g.dropT = 1.2;
    }
  } else if (vin > 260) g.ev.push({ t: 'thud', v: vin });
}

function hitCircle(g, b, cx, cy, r, kind, id) {
  const dx = b.x - cx, dy = b.y - cy, d2 = dx * dx + dy * dy, R = BR + r;
  if (d2 >= R * R) return;
  const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d;
  b.x = cx + nx * R; b.y = cy + ny * R;
  bounce(b, nx, ny, 0.5);
  if (kind === 'bumper') {
    const vn = b.vx * nx + b.vy * ny;
    const want = 560;
    if (vn < want) { b.vx += nx * (want - vn); b.vy += ny * (want - vn); }
    g.bumpFlash[id] = 0.18; g.stat.bump++; g.bonus += 20;
    addScore(g, 100, cx, cy - 22);
    progress(g, 'bump');
    g.ev.push({ t: 'bump', id });
  }
}

function hitFlipper(g, b, f) {
  const [tx, ty] = flipperTip(f);
  const [cx, cy, t] = closest(f.px, f.py, tx, ty, b.x, b.y);
  const r = FL.r0 + (FL.r1 - FL.r0) * t, R = BR + r;
  const dx = b.x - cx, dy = b.y - cy, d2 = dx * dx + dy * dy;
  if (d2 >= R * R) return;
  const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d;
  b.x = cx + nx * R; b.y = cy + ny * R;
  // 접점의 속도 = ω × (접점 - 축)
  const rx = cx - f.px, ry = cy - f.py;
  const svx = -f.w * ry, svy = f.w * rx;
  bounce(b, nx, ny, 0.25, svx, svy);
}

function hitBalls(g) {
  const B = g.balls;
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
    const a = B[i], c = B[j];
    if (a.plunger || c.plunger || a.held || c.held) continue;
    const dx = c.x - a.x, dy = c.y - a.y, d2 = dx * dx + dy * dy;
    if (d2 >= 4 * BR * BR || d2 === 0) continue;
    const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, p = (2 * BR - d) / 2;
    a.x -= nx * p; a.y -= ny * p; c.x += nx * p; c.y += ny * p;
    const vn = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
    if (vn < 0) { a.vx += vn * nx * 0.95; a.vy += vn * ny * 0.95; c.vx -= vn * nx * 0.95; c.vy -= vn * ny * 0.95; }
  }
}

// 감지기: 공이 지나간 선
function sensors(g, b, ox, oy) {
  // 위쪽 레인 (아래로 지나갈 때)
  const ly = (LANE_Y0 + LANE_Y1) / 2;
  if (oy < ly && b.y >= ly) {
    for (let i = 0; i < 3; i++) if (Math.abs(b.x - LANES[i]) < 19) {
      g.laneFlash[i] = 0.5;
      g.bonus += 50;
      if (g.skill && b.launched && i === g.laneLit) {
        addScore(g, 5000, LANES[i], ly + 20, '스킬 샷!');
        g.ev.push({ t: 'skill' });
      }
      if (!g.lanes[i]) { g.lanes[i] = 1; addScore(g, 500, LANES[i], ly + 20); g.ev.push({ t: 'lane', id: i }); }
      else addScore(g, 100, LANES[i], ly + 20);
      g.stat.lanes++;
      if (g.lanes.every((v) => v)) {
        g.lanes = [0, 0, 0];
        if (g.bonusX < 6) g.bonusX++;
        addScore(g, 1000, 170, ly + 40, `보너스 ×${g.bonusX}`);
        g.ev.push({ t: 'lanes', x: g.bonusX });
        progress(g, 'lanes');
      }
    }
    g.skill = false;
  }
  // 공이 판에 들어오면 스킬 샷 기회 끝
  if (b.launched && b.y > 120 && b.x < 320) { g.skill = false; b.launched = false; }
  // 바람개비 (왼쪽 궤도 안)
  if (b.x < 44 && (oy - SPINNER.y) * (b.y - SPINNER.y) <= 0 && oy !== b.y) {
    const n = Math.max(1, Math.round(Math.abs(b.vy) / 70));
    g.spin += n * 0.9; g.stat.spin += n; g.bonus += 5 * n;
    addScore(g, 30 * n);
    progress(g, 'spin', n);
    g.ev.push({ t: 'spin', n });
    if (b.vy < 0) b.orbit = g.t; // 위로 올라감
  }
  // 궤도: 왼쪽 위 문을 지나 오른쪽 위로 넘어감
  if (b.orbit && g.t - b.orbit < 3 && b.x > 300 && b.y < 140) {
    b.orbit = 0;
    g.stat.orbit++;
    g.combo = g.comboT > 0 ? g.combo + 1 : 1; g.comboT = 4;
    const pts = 1500 * g.combo;
    addScore(g, pts, 300, 120, g.combo > 1 ? `궤도 콤보 ×${g.combo}` : '궤도!');
    g.bonus += 200;
    progress(g, 'orbit');
    g.ev.push({ t: 'orbit', combo: g.combo });
  }
}

function saucer(g, b) {
  if (b.held || b.plunger || g.t < (b.noSauc || 0)) return;
  const dx = b.x - SAUCER.x, dy = b.y - SAUCER.y;
  if (dx * dx + dy * dy > 12 * 12) return;
  if (Math.hypot(b.vx, b.vy) > 820) return;
  if (g.sauc) return; // 이미 하나 들어 있음
  b.held = true; b.x = SAUCER.x; b.y = SAUCER.y; b.vx = b.vy = 0;
  g.sauc = { b, t: 1.3 };
  g.stat.saucer++; g.bonus += 300;
  progress(g, 'saucer');
  if (g.multi) {
    addScore(g, g.jackpot, SAUCER.x, SAUCER.y - 24, '잭팟!');
    g.ev.push({ t: 'jackpot', n: g.jackpot });
    g.jackpot += 5000;
    g.sauc.t = 0.6;
  } else {
    g.locks++;
    if (g.locks >= 3) {
      g.locks = 0; g.multi = true; g.feed += 2; g.feedT = 1.2;
      addScore(g, 3000, SAUCER.x, SAUCER.y - 24, '멀티볼!');
      g.ev.push({ t: 'multi' });
      g.sauc.t = 2.2;
      if (!g.saved) g.saveT = Math.max(g.saveT, 12);
    } else {
      addScore(g, 1500, SAUCER.x, SAUCER.y - 24, `구슬 ${g.locks}/3`);
      g.ev.push({ t: 'lock', n: g.locks });
    }
  }
}

function stepFlipper(f, dt) {
  const target = f.on ? f.up : f.rest, prev = f.a;
  const spd = (f.on ? FL.wUp : FL.wDown) * dt;
  if (Math.abs(target - f.a) <= spd) f.a = target;
  else f.a += Math.sign(target - f.a) * spd;
  f.w = (f.a - prev) / dt;
}

function substep(g, dt) {
  for (const f of g.flip) stepFlipper(f, dt);
  const T = TABLE.segs;
  for (const b of g.balls) {
    if (b.held || b.out) continue;
    if (b.plunger) {
      b.x = LANE_X; b.vx = 0;
      b.y = PLUNGE_Y - BR + (g.charging ? g.charge * 14 : 0); b.vy = 0;
      continue;
    }
    b.vy += GRAV * dt;
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > MAXV) { b.vx *= MAXV / sp; b.vy *= MAXV / sp; }
    const ox = b.x, oy = b.y;
    b.x += b.vx * dt; b.y += b.vy * dt;
    for (const s of T) hitSeg(g, b, s);
    for (let i = 0; i < BUMPERS.length; i++) hitCircle(g, b, BUMPERS[i].x, BUMPERS[i].y, BUMPER_R, 'bumper', i);
    for (const x of DIVIDERS) hitCircle(g, b, x, LANE_Y0, 2.5, 'post');
    for (const f of g.flip) hitFlipper(g, b, f);
    // 발사대 바닥
    if (b.x > 328 && b.y > PLUNGE_Y - BR) {
      b.y = PLUNGE_Y - BR;
      if (b.vy > 0) b.vy = -b.vy * 0.2;
      if (Math.abs(b.vy) < 30) { b.plunger = true; b.vy = 0; b.launched = false; }
    }
    sensors(g, b, ox, oy);
    saucer(g, b);
    if (b.y > TH + 30) b.out = true;
  }
  if (g.balls.length > 1) hitBalls(g);
}

export function step(g, dt) {
  if (g.over) return;
  g.t += dt;
  if (g.charging) g.charge = Math.min(1, g.charge + dt / 1.1);
  g.acc += dt;
  while (g.acc >= SUB) { substep(g, SUB); g.acc -= SUB; }
  // 시간 흐름
  for (let i = 0; i < 3; i++) { g.bumpFlash[i] = Math.max(0, g.bumpFlash[i] - dt); g.laneFlash[i] = Math.max(0, g.laneFlash[i] - dt); }
  for (let i = 0; i < 4; i++) g.dropFlash[i] = Math.max(0, g.dropFlash[i] - dt);
  g.sling[0] = Math.max(0, g.sling[0] - dt); g.sling[1] = Math.max(0, g.sling[1] - dt);
  g.spinA += g.spin * dt * 12; g.spin = Math.max(0, g.spin - dt * g.spin * 1.5 - dt * 0.3);
  if (g.comboT > 0) g.comboT -= dt;
  if (g.dropT > 0) { g.dropT -= dt; if (g.dropT <= 0) { g.drops = [0, 0, 0, 0]; g.ev.push({ t: 'reset' }); } }
  const live = g.balls.filter((b) => !b.out && !b.plunger);
  if (g.saveT > 0 && live.length) g.saveT = Math.max(0, g.saveT - dt);
  // 구멍에서 내보내기
  if (g.sauc) {
    g.sauc.t -= dt;
    if (g.sauc.t <= 0) {
      const b = g.sauc.b; b.held = false; b.noSauc = g.t + 0.5;
      b.x = SAUCER.x - 6; b.y = SAUCER.y + 6;
      const a = Math.atan2(560 - SAUCER.y, 120 - SAUCER.x) + (g.rnd() - 0.5) * 0.25;
      b.vx = Math.cos(a) * 330; b.vy = Math.sin(a) * 330;
      g.sauc = null; g.ev.push({ t: 'kick' });
    }
  }
  // 멀티볼 공 보내기
  if (g.feed > 0) {
    g.feedT -= dt;
    if (g.feedT <= 0 && !ballOnPlunger(g)) {
      g.balls.push({ x: LANE_X, y: PLUNGE_Y - BR, vx: 0, vy: 0, plunger: true, slow: 0, auto: 0.4 });
      g.feed--; g.feedT = 1.0;
    }
  }
  for (const b of g.balls) if (b.plunger && b.auto != null) {
    b.auto -= dt;
    if (b.auto <= 0) { b.auto = null; const keep = g.saveT; launch(g, 0.72 + g.rnd() * 0.2); g.saveT = keep; }
  }
  // 멈춘 공 살짝 차기
  for (const b of g.balls) {
    if (b.out || b.plunger || b.held) { b.slow = 0; continue; }
    if (Math.hypot(b.vx, b.vy) < 25) b.slow += dt; else b.slow = 0;
    // 플리퍼를 들고 공을 받쳐 두는 건 괜찮음
    const cradled = b.y > 500 && g.flip.some((f) => f.on);
    if (b.slow > (cradled ? 30 : 2.5)) { b.slow = 0; b.vy = -420; b.vx = (g.rnd() - 0.5) * 300; g.ev.push({ t: 'nudge' }); }
  }
  // 빠진 공
  const gone = g.balls.filter((b) => b.out);
  if (gone.length) {
    g.balls = g.balls.filter((b) => !b.out);
    for (const b of gone) {
      if (g.saveT > 0 && !g.multi) {
        g.saved = true; g.saveT = 0;
        g.balls.push({ x: LANE_X, y: PLUNGE_Y - BR, vx: 0, vy: 0, plunger: true, slow: 0, auto: 0.8 });
        g.ev.push({ t: 'saved' });
      } else if (g.saveT > 0 && g.multi) {
        g.feed++; g.feedT = Math.min(g.feedT, 0.6);
        g.ev.push({ t: 'saved' });
      } else g.ev.push({ t: 'out', x: b.x });
    }
    const inPlay = g.balls.length + g.feed + (g.sauc ? 0 : 0);
    if (g.multi && inPlay <= 1) { g.multi = false; g.ev.push({ t: 'multiEnd' }); }
    if (inPlay === 0) drained(g);
  }
}

function drained(g) {
  const bonus = g.bonus * g.bonusX;
  g.endBonus = { bonus: g.bonus, x: g.bonusX, total: bonus };
  g.score += bonus;
  g.bonus = 0; g.bonusX = 1; g.lanes = [0, 0, 0]; g.combo = 0; g.multi = false; g.jackpot = 10000;
  g.ev.push({ t: 'drain', bonus: g.endBonus });
  if (g.extra > 0) { g.extra--; g.ev.push({ t: 'again' }); newBall(g); return; }
  g.ballsLeft--;
  if (g.ballsLeft <= 0) { g.over = true; g.ev.push({ t: 'over' }); return; }
  g.ball++;
  newBall(g);
}
