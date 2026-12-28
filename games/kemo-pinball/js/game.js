// 케모미미 핀볼 축제: 판 모양, 공 물리, 규칙. 화면과 상관없이 노드에서도 돌아간다.
// 좌표는 360×640 논리 크기, y는 아래로 커진다.
// 판은 세 개(TABLES). 바깥 모양·플리퍼·고무줄·인레인은 같고, 안쪽의 장치가 판마다 다르다.

export const TW = 360, TH = 640, BR = 8;
export const GRAV = 1000, MAXV = 1600, SUB = 1 / 600;
export const BALLS = 3, SAVE_TIME = 10, PLUNGE_Y = 606;
export const LANE_X = 339; // 발사대 줄 가운데
export const FL = { len: 50, r0: 8, r1: 5, rest: 0.52, up: -0.5, wUp: 30, wDown: 16 };
export const BUMPER_R = 17;
export const LANES = [130, 170, 210]; // 위쪽 레인 가운데 x
export const DIVIDERS = [110, 150, 190, 230];
export const LANE_Y0 = 58, LANE_Y1 = 94;
export const ARC = { x: 181, y: 180, r: 169 };
export const DROP_W = 20;
export const POST = { x: 170, y: 601, r: 6 }; // 가운데 별빛 기둥
// 아래쪽 고무줄 섬(왼쪽). 오른쪽은 x → 340 - x
export const ISLE = [[45, 438], [57, 430], [112, 500], [108, 509]];
// 인레인 길잡이 벽: 바깥 벽에서 플리퍼 축까지 (공이 옆으로 빠지지 않고 플리퍼로 굴러감)
export const GUIDE = [[12, 450], [103, 550]];

// ───────────── 판 세 개 ─────────────
// 부탁 n은 첫 바퀴 목표, 바퀴마다 1.5배
export const TABLES = [
  {
    id: 'festival', name: '별빛 축제', host: 'dog', hostName: '콩이',
    desc: '범퍼와 궤도, 아리의 구멍이 있는 처음 판. 표적을 다 쓰러뜨리면 가운데 별빛 기둥이 올라와요.',
    look: { bg: ['#2c1f55', '#231a46', '#1b1436'], wall: '#8c7bd0', glow: 'rgba(255,159,192,.35)', rim: '#b9a8f0', isle: '#3a2d66', sling: '#ff9fc0', deco: 'festival' },
    bumpers: [{ x: 126, y: 188 }, { x: 214, y: 188 }, { x: 170, y: 250 }], bumperLook: 'ears',
    drops: { y: 362, xs: [128, 156, 184, 212], post: 20 },
    orbit: true,
    saucer: { x: 298, y: 300, r: 11, kick: [120, 560], lock: true },
    inlaneStars: true,
    missions: [
      { who: 'dog', name: '콩이', key: 'bump', n: 20, text: '범퍼를 {n}번 통통!' },
      { who: 'rabbit', name: '토토', key: 'lanes', n: 2, text: '위쪽 레인 셋을 {n}번 켜기' },
      { who: 'bear', name: '보리', key: 'bank', n: 2, text: '표적 넷을 {n}번 쓰러뜨리기' },
      { who: 'wolf', name: '루', key: 'orbit', n: 3, text: '왼쪽 궤도를 {n}바퀴' },
      { who: 'hamster', name: '모모', key: 'spin', n: 40, text: '바람개비를 {n}번 돌리기' },
      { who: 'tanuki', name: '포코', key: 'sling', n: 24, text: '고무줄에 {n}번 튕기기' },
      { who: 'cat', name: '미유', key: 'inlane', n: 2, text: '양쪽 인레인 별을 {n}번 켜기' },
      { who: 'fox', name: '코코', key: 'saucer', n: 2, text: '아리의 구멍에 {n}번 넣기' }
    ]
  },
  {
    id: 'forest', name: '달빛 숲', host: 'wolf', hostName: '루',
    desc: '왼쪽 위로 올라가는 달빛 레일과 그루터기 구멍, 움직이는 보름달. 레일을 세 번 타면 별빛 기둥이 올라와요.',
    look: { bg: ['#14284a', '#122038', '#0d1626'], wall: '#6f9ad0', glow: 'rgba(143,196,240,.35)', rim: '#a9cdf0', isle: '#1f3858', sling: '#8fc4f0', deco: 'forest' },
    bumpers: [{ x: 150, y: 172 }, { x: 216, y: 164 }, { x: 186, y: 228 }], bumperLook: 'mushroom',
    drops: { y: 300, xs: [134, 162, 190] },
    ramp: {
      mouth: { x: 70, y: 300, w: 36 },
      path: [[70, 292], [66, 232], [62, 172], [84, 116], [132, 84], [220, 76], [286, 104], [316, 160], [322, 250], [322, 370], [306, 448]],
      exit: 360, post: 3
    },
    warp: { a: { x: 262, y: 290, r: 11 }, b: { x: 96, y: 168 }, to: [170, 300], lock: true },
    movers: [{ y: 372, x0: 122, x1: 218, r: 12, spd: 1.3, kind: 'moon' }],
    missions: [
      { who: 'wolf', name: '루', key: 'ramp', n: 3, text: '달빛 레일을 {n}번 타기' },
      { who: 'dog', name: '콩이', key: 'bump', n: 20, text: '버섯 범퍼를 {n}번 통통!' },
      { who: 'rabbit', name: '토토', key: 'warp', n: 2, text: '그루터기 구멍에 {n}번 넣기' },
      { who: 'cat2', name: '나비', key: 'mover', n: 6, text: '보름달을 {n}번 맞히기' },
      { who: 'bear', name: '보리', key: 'bank', n: 2, text: '표적 셋을 {n}번 쓰러뜨리기' },
      { who: 'fox', name: '코코', key: 'lanes', n: 2, text: '위쪽 레인 셋을 {n}번 켜기' },
      { who: 'tanuki', name: '포코', key: 'sling', n: 24, text: '고무줄에 {n}번 튕기기' }
    ]
  },
  {
    id: 'honey', name: '꿀벌 꽃밭', host: 'bear', hostName: '보리',
    desc: '공을 빨아들이는 꿀단지, 날아다니는 꿀벌 둘, 오른쪽의 작은 플리퍼. 꿀벌을 맞히면 별빛 기둥이 올라와요.',
    look: { bg: ['#3a2a12', '#2c210f', '#1e170b'], wall: '#d0a75a', glow: 'rgba(255,210,122,.35)', rim: '#f0d08a', isle: '#4a3818', sling: '#ffd27a', deco: 'honey' },
    bumpers: [{ x: 112, y: 222 }, { x: 172, y: 182 }], bumperLook: 'flower',
    drops: { y: 404, xs: [145, 170, 195] },
    orbit: true,
    saucer: { x: 286, y: 236, r: 11, kick: [120, 560], lock: true },
    magnet: { x: 218, y: 274, r: 50, core: 9 },
    movers: [
      { y: 130, x0: 128, x1: 232, r: 10, spd: 1.7, kind: 'bee', post: 6 },
      { y: 342, x0: 98, x1: 182, r: 10, spd: 1.2, kind: 'bee', ph: 2, post: 6 }
    ],
    flip3: { px: 322, py: 372, len: 38, rest: Math.PI - 0.5, up: Math.PI + 0.45 },
    missions: [
      { who: 'bear', name: '보리', key: 'magnet', n: 3, text: '꿀단지에 공을 {n}번 넣기' },
      { who: 'hamster', name: '모모', key: 'mover', n: 8, text: '꿀벌을 {n}번 맞히기' },
      { who: 'dog', name: '콩이', key: 'bump', n: 16, text: '꽃 범퍼를 {n}번 통통!' },
      { who: 'wolf', name: '루', key: 'orbit', n: 3, text: '왼쪽 궤도를 {n}바퀴' },
      { who: 'tanuki', name: '포코', key: 'spin', n: 40, text: '바람개비를 {n}번 돌리기' },
      { who: 'rabbit', name: '토토', key: 'bank', n: 2, text: '표적 셋을 {n}번 쓰러뜨리기' },
      { who: 'fox', name: '코코', key: 'saucer', n: 2, text: '아리의 구멍에 {n}번 넣기' }
    ]
  }
];
export const tableIndex = (id) => Math.max(0, TABLES.findIndex((t) => t.id === id));
export const missionGoal = (T, i) => { const m = T.missions[i % T.missions.length], round = Math.floor(i / T.missions.length); return Math.max(1, Math.round(m.n * Math.pow(1.5, round))); };
export const SPINNER = { x: 28, y: 268 };

// ───────────── 판 모양 ─────────────
function buildTable(T) {
  const segs = [];
  const add = (ax, ay, bx, by, o = {}) => segs.push({ ax, ay, bx, by, r: o.r || 0, e: o.e ?? 0.4, kind: o.kind || 'wall', id: o.id, oneway: o.oneway || null, deco: o.deco });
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
  if (T.orbit) {
    add(44, 330, 44, 190, { r: 2 });
    add(12, 166, 44, 190, { oneway: true, e: 0.25 });
  }
  // 위쪽 레인 칸막이
  for (const x of DIVIDERS) add(x, LANE_Y0, x, LANE_Y1, { r: 2.5, e: 0.5 });
  // 아래쪽 섬 (고무줄 포함)와 인레인 길잡이. 왼쪽을 만들고 거울로 오른쪽
  const posts = [];
  for (const side of [0, 1]) {
    const m = (x) => side ? 340 - x : x;
    const P = ISLE.map(([x, y]) => [m(x), y]);
    add(P[0][0], P[0][1], P[1][0], P[1][1], { r: 3, e: 0.6 });
    add(P[1][0], P[1][1], P[2][0], P[2][1], { r: 3, e: 0.6, kind: 'sling', id: side });
    add(P[2][0], P[2][1], P[3][0], P[3][1], { r: 3, e: 0.3 });
    add(P[3][0], P[3][1], P[0][0], P[0][1], { r: 3, e: 0.3 });
    add(m(GUIDE[0][0]), GUIDE[0][1], m(GUIDE[1][0]), GUIDE[1][1], { r: 3, e: 0.3, kind: 'guide' });
  }
  // 고무줄 앞면 법선 (판 가운데 쪽)
  for (const s of segs) if (s.kind === 'sling') {
    const dx = s.bx - s.ax, dy = s.by - s.ay, L = Math.hypot(dx, dy);
    let nx = dy / L, ny = -dx / L;
    const mx = (s.ax + s.bx) / 2, my = (s.ay + s.by) / 2;
    if ((170 - mx) * nx + (470 - my) * ny < 0) { nx = -nx; ny = -ny; }
    s.fx = nx; s.fy = ny;
  }
  // 쓰러지는 표적
  if (T.drops) T.drops.xs.forEach((x, i) => add(x - DROP_W / 2, T.drops.y, x + DROP_W / 2, T.drops.y, { r: 3, e: 0.35, kind: 'drop', id: i }));
  // 레일 입구 (양옆 벽)
  if (T.ramp) {
    const { x, y, w } = T.ramp.mouth;
    add(x - w / 2, y - 4, x - w / 2, y + 34, { r: 3, e: 0.3, kind: 'rampwall' });
    add(x + w / 2, y - 4, x + w / 2, y + 34, { r: 3, e: 0.3, kind: 'rampwall' });
    // 레일 길이 미리 재기
    const p = T.ramp.path, cum = [0];
    for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    T.ramp.cum = cum; T.ramp.len = cum[cum.length - 1];
  }
  // 한쪽 문의 앞쪽 법선
  for (const s of segs) if (s.oneway) {
    const dx = s.bx - s.ax, dy = s.by - s.ay, L = Math.hypot(dx, dy);
    let nx = dy / L, ny = -dx / L;
    if (ny > 0) { nx = -nx; ny = -ny; } // 위쪽을 향하게
    s.nx = nx; s.ny = ny;
  }
  return { segs, posts };
}
for (const T of TABLES) T.geo = buildTable(T);
// 예전 이름 (처음 판)
export const TABLE = TABLES[0].geo;

export function flipperTip(f) { return [f.px + f.len * Math.cos(f.a), f.py + f.len * Math.sin(f.a)]; }
function makeFlippers(T) {
  const F = [
    { side: 0, px: 110, py: 560, len: FL.len, rest: FL.rest, up: FL.up, a: FL.rest, w: 0, on: false },
    { side: 1, px: 230, py: 560, len: FL.len, rest: Math.PI - FL.rest, up: Math.PI - FL.up, a: Math.PI - FL.rest, w: 0, on: false }
  ];
  if (T.flip3) F.push({ side: 1, small: true, ...T.flip3, a: T.flip3.rest, w: 0, on: false });
  return F;
}

// ───────────── 게임 ─────────────
export function newGame(seed, tableId) {
  const T = TABLES[tableIndex(tableId)];
  const nd = T.drops ? T.drops.xs.length : 0;
  const g = {
    T, t: 0, score: 0, ball: 1, ballsLeft: BALLS, over: false,
    balls: [], flip: makeFlippers(T), drops: new Array(nd).fill(0), dropT: 0, lanes: [0, 0, 0], laneLit: 1,
    bonus: 0, bonusX: 1, locks: 0, multi: false, jackpot: 10000, feed: 0, feedT: 0,
    mi: 0, mcount: 0, missions: 0, extraGiven: 0, extra: 0,
    saveT: 0, saved: false, skill: true, charge: 0, charging: false,
    sauc: null, spin: 0, spinA: 0, orbitArm: 0, combo: 0, comboT: 0,
    postT: 0, dblT: 0, inl: [0, 0], rampN: 0, rampRun: 0, moverHits: 0, magHold: null, warpHold: null,
    sling: [0, 0], bumpFlash: T.bumpers.map(() => 0), dropFlash: new Array(nd).fill(0), laneFlash: [0, 0, 0], moverFlash: (T.movers || []).map(() => 0),
    stat: { bump: 0, sling: 0, drop: 0, orbit: 0, spin: 0, saucer: 0, lanes: 0, ramp: 0, warp: 0, mover: 0, magnet: 0, post: 0 },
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
export function mission(g) { const T = g.T, m = T.missions[g.mi % T.missions.length]; return { ...m, goal: missionGoal(T, g.mi), count: g.mcount }; }
export function moverPos(g, i) {
  const m = g.T.movers[i];
  return [m.x0 + (m.x1 - m.x0) * (0.5 + 0.5 * Math.sin(g.t * m.spd + (m.ph || 0))), m.y];
}
export function rampPoint(R, d) {
  const p = R.path, c = R.cum;
  if (d >= R.len) return [p[p.length - 1][0], p[p.length - 1][1], p.length - 2];
  let i = 1; while (c[i] < d) i++;
  const t = (d - c[i - 1]) / (c[i] - c[i - 1]);
  return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t, i - 1];
}

function addScore(g, n, x, y, label) {
  if (g.dblT > 0) n *= 2;
  g.score += n;
  if (x != null) g.ev.push({ t: 'pts', n, x, y, label });
}
function raisePost(g, sec) {
  const was = g.postT > 0;
  g.postT = Math.max(g.postT, sec);
  g.stat.post++;
  g.ev.push({ t: 'post', again: was });
}
function progress(g, key, n = 1) {
  const T = g.T, m = T.missions[g.mi % T.missions.length];
  if (m.key !== key) return;
  g.mcount += n;
  const goal = missionGoal(T, g.mi);
  if (g.mcount >= goal) {
    const round = Math.floor(g.mi / T.missions.length) + 1;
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
  const fs = g.flip.filter((f) => f.side === side);
  const was = fs[0].on;
  if (on && !was) {
    g.ev.push({ t: 'flip', side });
    // 레인 불 옮기기 (왼쪽은 왼쪽으로, 오른쪽은 오른쪽으로)
    const L = g.lanes;
    g.lanes = side === 0 ? [L[1], L[2], L[0]] : [L[2], L[0], L[1]];
    if (ballOnPlunger(g)) g.laneLit = (g.laneLit + (side === 0 ? 2 : 1)) % 3;
  }
  for (const f of fs) f.on = on;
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
    const fx = s.fx, fy = s.fy;
    if (nx * fx + ny * fy > 0.6 && vin > 60) {
      b.vx += fx * 430; b.vy += fy * 430;
      g.sling[s.id] = 0.15; g.stat.sling++; g.bonus += 10;
      addScore(g, 30, b.x, b.y); progress(g, 'sling');
      g.ev.push({ t: 'sling', side: s.id });
    }
  } else if (s.kind === 'drop' && vin > 40) {
    const D = g.T.drops;
    g.drops[s.id] = 1; g.dropFlash[s.id] = 0.4; g.stat.drop++; g.bonus += 100;
    addScore(g, 250, b.x, b.y - 10);
    g.ev.push({ t: 'drop', id: s.id });
    if (g.drops.every((v) => v)) {
      addScore(g, 2500, 170, D.y - 20, '표적 완성');
      g.ev.push({ t: 'bank' });
      progress(g, 'bank');
      g.dropT = 1.2;
      if (D.post) raisePost(g, D.post);
    }
  } else if (vin > 260) g.ev.push({ t: 'thud', v: vin });
}

function hitCircle(g, b, cx, cy, r, kind, id) {
  const dx = b.x - cx, dy = b.y - cy, d2 = dx * dx + dy * dy, R = BR + r;
  if (d2 >= R * R) return;
  const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d;
  b.x = cx + nx * R; b.y = cy + ny * R;
  const vin = bounce(b, nx, ny, kind === 'post' ? 0.35 : 0.5);
  if (kind === 'bumper') {
    const vn = b.vx * nx + b.vy * ny;
    const want = 560;
    if (vn < want) { b.vx += nx * (want - vn); b.vy += ny * (want - vn); }
    g.bumpFlash[id] = 0.18; g.stat.bump++; g.bonus += 20;
    addScore(g, 100, cx, cy - 22);
    progress(g, 'bump');
    g.ev.push({ t: 'bump', id });
  } else if (kind === 'mover' && vin > 30 && !(g.moverFlash[id] > 0.25)) {
    const vn = b.vx * nx + b.vy * ny;
    if (vn < 300) { b.vx += nx * (300 - vn); b.vy += ny * (300 - vn); }
    g.moverFlash[id] = 0.35; g.stat.mover++; g.moverHits++; g.bonus += 60;
    addScore(g, 750, cx, cy - 18);
    progress(g, 'mover');
    g.ev.push({ t: 'mover', id, kind: g.T.movers[id].kind });
    const P = g.T.movers[id].post;
    if (P && g.moverHits % P === 0) raisePost(g, 15);
  }
}

function hitFlipper(g, b, f) {
  const [tx, ty] = flipperTip(f);
  const [cx, cy, t] = closest(f.px, f.py, tx, ty, b.x, b.y);
  const r0 = f.small ? 6 : FL.r0, r1 = f.small ? 4 : FL.r1;
  const r = r0 + (r1 - r0) * t, R = BR + r;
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
    if (a.plunger || c.plunger || a.held || c.held || a.ramp || c.ramp) continue;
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
  const T = g.T;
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
  // 인레인 (플리퍼로 내려가는 길)
  const IY = 505;
  if (oy < IY && b.y >= IY) {
    const side = b.x > 56 && b.x < 112 ? 0 : b.x > 228 && b.x < 284 ? 1 : -1;
    if (side >= 0) {
      addScore(g, 200, b.x, IY - 12);
      g.bonus += 20;
      if (T.inlaneStars && !g.inl[side]) {
        g.inl[side] = 1; g.ev.push({ t: 'inlane', side });
        if (g.inl[0] && g.inl[1]) {
          g.inl = [0, 0]; g.dblT = 20;
          addScore(g, 1000, 170, 430, '별빛 타임 ×2');
          g.ev.push({ t: 'double' });
          progress(g, 'inlane');
        }
      }
    }
  }
  if (T.orbit) {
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
  // 레일 입구: 위로 힘차게 들어오면 레일을 탄다
  if (T.ramp) {
    const M = T.ramp.mouth;
    if (b.vy < -280 && Math.abs(b.x - M.x) < M.w / 2 - 4 && oy >= M.y && b.y < M.y) {
      b.ramp = { d: 0, v: Math.max(650, Math.min(1000, -b.vy)) };
      g.rampN++; g.stat.ramp++; g.bonus += 250;
      g.ev.push({ t: 'ramp', n: g.rampN });
    }
  }
}

// 구멍 (아리의 구멍) 넣기
function sinkLock(g, x, y) {
  if (g.multi) {
    addScore(g, g.jackpot, x, y - 24, '잭팟!');
    g.ev.push({ t: 'jackpot', n: g.jackpot, x, y });
    g.jackpot += 5000;
    return 0.6;
  }
  g.locks++;
  if (g.locks >= 3) {
    g.locks = 0; g.multi = true; g.feed += 2; g.feedT = 1.2;
    addScore(g, 3000, x, y - 24, '멀티볼!');
    g.ev.push({ t: 'multi' });
    if (!g.saved) g.saveT = Math.max(g.saveT, 12);
    return 2.2;
  }
  addScore(g, 1500, x, y - 24, `구슬 ${g.locks}/3`);
  g.ev.push({ t: 'lock', n: g.locks });
  return 1.3;
}
function holes(g, b) {
  if (b.held || b.plunger || b.ramp || g.t < (b.noSauc || 0)) return;
  const T = g.T, sp = Math.hypot(b.vx, b.vy);
  const S = T.saucer;
  if (S && !g.sauc) {
    const dx = b.x - S.x, dy = b.y - S.y;
    if (dx * dx + dy * dy <= 12 * 12 && sp <= 820) {
      b.held = true; b.x = S.x; b.y = S.y; b.vx = b.vy = 0;
      g.stat.saucer++; g.bonus += 300;
      progress(g, 'saucer');
      g.sauc = { b, t: sinkLock(g, S.x, S.y) };
      return;
    }
  }
  const W = T.warp;
  if (W && !g.warpHold) {
    const dx = b.x - W.a.x, dy = b.y - W.a.y;
    if (dx * dx + dy * dy <= 12 * 12 && sp <= 900) {
      b.held = true; b.hidden = true; b.x = W.a.x; b.y = W.a.y; b.vx = b.vy = 0;
      g.stat.warp++; g.bonus += 300;
      progress(g, 'warp');
      const t = W.lock ? sinkLock(g, W.a.x, W.a.y) : 0.6;
      g.warpHold = { b, t: Math.max(0.7, t) };
      g.ev.push({ t: 'warpIn' });
      return;
    }
  }
  const M = T.magnet;
  if (M && !g.magHold) {
    const dx = M.x - b.x, dy = M.y - b.y, d = Math.hypot(dx, dy);
    if (d < M.core && sp < 700) {
      b.held = true; b.x = M.x; b.y = M.y; b.vx = b.vy = 0;
      g.stat.magnet++; g.bonus += 200;
      addScore(g, 1000, M.x, M.y - 26, '꿀단지!');
      progress(g, 'magnet');
      g.magHold = { b, t: 0.8 };
      g.ev.push({ t: 'magnet' });
    }
  }
}
function magnetPull(g, b, dt) {
  const M = g.T.magnet;
  if (!M || b.held || b.ramp || g.t < (b.noSauc || 0)) return;
  const dx = M.x - b.x, dy = M.y - b.y, d = Math.hypot(dx, dy);
  if (d > M.r || d < 1) return;
  const f = 1500 * (1 - d / M.r) + 300;
  b.vx += dx / d * f * dt; b.vy += dy / d * f * dt;
  // 가운데 근처에서는 조금 끈적하게
  if (d < 22) { b.vx *= 1 - 3 * dt; b.vy *= 1 - 3 * dt; }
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
  const T = g.T, S = T.geo.segs;
  for (const b of g.balls) {
    if (b.held || b.out) continue;
    if (b.plunger) {
      b.x = LANE_X; b.vx = 0;
      b.y = PLUNGE_Y - BR + (g.charging ? g.charge * 14 : 0); b.vy = 0;
      continue;
    }
    if (b.ramp) {
      // 레일 위: 길을 따라 미끄러져 내려온다
      const R = T.ramp;
      b.ramp.d += b.ramp.v * dt;
      const [x, y] = rampPoint(R, b.ramp.d);
      b.x = x; b.y = y;
      if (b.ramp.d >= R.len) {
        const p = R.path, a = p[p.length - 2], c = p[p.length - 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
        b.vx = (c[0] - a[0]) / L * R.exit; b.vy = (c[1] - a[1]) / L * R.exit;
        b.ramp = null;
        const pts = 2000 + 1000 * Math.min(4, g.rampRun);
        g.rampRun++;
        addScore(g, pts, 290, 420, g.rampRun > 1 ? `레일 ×${g.rampRun}` : '달빛 레일!');
        progress(g, 'ramp');
        g.ev.push({ t: 'rampDone', n: g.rampN });
        if (R.post && g.rampN % R.post === 0) raisePost(g, 20);
        g.rampT = 5;
      }
      continue;
    }
    b.vy += GRAV * dt;
    magnetPull(g, b, dt);
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > MAXV) { b.vx *= MAXV / sp; b.vy *= MAXV / sp; }
    const ox = b.x, oy = b.y;
    b.x += b.vx * dt; b.y += b.vy * dt;
    for (const s of S) hitSeg(g, b, s);
    for (let i = 0; i < T.bumpers.length; i++) hitCircle(g, b, T.bumpers[i].x, T.bumpers[i].y, BUMPER_R, 'bumper', i);
    for (const x of DIVIDERS) hitCircle(g, b, x, LANE_Y0, 2.5, 'post');
    for (const p of T.geo.posts) hitCircle(g, b, p.x, p.y, p.r, 'post');
    if (T.movers) for (let i = 0; i < T.movers.length; i++) { const [mx, my] = moverPos(g, i); hitCircle(g, b, mx, my, T.movers[i].r, 'mover', i); }
    if (g.postT > 0) hitCircle(g, b, POST.x, POST.y, POST.r, 'post');
    for (const f of g.flip) hitFlipper(g, b, f);
    // 발사대 바닥
    if (b.x > 328 && b.y > PLUNGE_Y - BR) {
      b.y = PLUNGE_Y - BR;
      if (b.vy > 0) b.vy = -b.vy * 0.2;
      if (Math.abs(b.vy) < 30) { b.plunger = true; b.vy = 0; b.launched = false; }
    }
    // 혹시 벽을 뚫고 나가면 판 안으로 (안전장치)
    if (b.x < 12 + BR - 2) { b.x = 12 + BR; if (b.vx < 0) b.vx = -b.vx * 0.4; }
    if (b.x > 350 - BR + 2) { b.x = 350 - BR; if (b.vx > 0) b.vx = -b.vx * 0.4; }
    sensors(g, b, ox, oy);
    holes(g, b);
    if (b.y > TH + 30) b.out = true;
  }
  if (g.balls.length > 1) hitBalls(g);
}

function release(g, hold, x, y, a, v) {
  const b = hold.b; b.held = false; b.hidden = false; b.noSauc = g.t + 0.5;
  b.x = x; b.y = y; b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v;
}

export function step(g, dt) {
  if (g.over) return;
  const T = g.T;
  g.t += dt;
  if (g.charging) g.charge = Math.min(1, g.charge + dt / 1.1);
  g.acc += dt;
  while (g.acc >= SUB) { substep(g, SUB); g.acc -= SUB; }
  // 시간 흐름
  const dec = (a) => { for (let i = 0; i < a.length; i++) a[i] = Math.max(0, a[i] - dt); };
  dec(g.bumpFlash); dec(g.laneFlash); dec(g.dropFlash); dec(g.moverFlash); dec(g.sling);
  g.spinA += g.spin * dt * 12; g.spin = Math.max(0, g.spin - dt * g.spin * 1.5 - dt * 0.3);
  if (g.comboT > 0) g.comboT -= dt;
  if (g.rampT > 0) { g.rampT -= dt; if (g.rampT <= 0) g.rampRun = 0; }
  if (g.postT > 0) { g.postT -= dt; if (g.postT <= 0) { g.postT = 0; g.ev.push({ t: 'postDown' }); } }
  if (g.dblT > 0) { g.dblT -= dt; if (g.dblT <= 0) { g.dblT = 0; g.ev.push({ t: 'doubleEnd' }); } }
  if (g.dropT > 0) { g.dropT -= dt; if (g.dropT <= 0) { g.drops = g.drops.map(() => 0); g.ev.push({ t: 'reset' }); } }
  const live = g.balls.filter((b) => !b.out && !b.plunger);
  if (g.saveT > 0 && live.length) g.saveT = Math.max(0, g.saveT - dt);
  // 구멍에서 내보내기
  if (g.sauc) {
    g.sauc.t -= dt;
    if (g.sauc.t <= 0) {
      const S = T.saucer;
      const a = Math.atan2(S.kick[1] - S.y, S.kick[0] - S.x) + (g.rnd() - 0.5) * 0.25;
      release(g, g.sauc, S.x - 6, S.y + 6, a, 330);
      g.sauc = null; g.ev.push({ t: 'kick' });
    }
  }
  if (g.warpHold) {
    g.warpHold.t -= dt;
    if (g.warpHold.t <= 0) {
      const W = T.warp;
      const a = Math.atan2(W.to[1] - W.b.y, W.to[0] - W.b.x) + (g.rnd() - 0.5) * 0.3;
      release(g, g.warpHold, W.b.x, W.b.y, a, 260);
      g.warpHold = null; g.ev.push({ t: 'warpOut' });
    }
  }
  if (g.magHold) {
    g.magHold.t -= dt;
    if (g.magHold.t <= 0) {
      const M = T.magnet;
      const a = -Math.PI / 2 + (g.rnd() - 0.5) * 2.2;
      const b = g.magHold.b;
      release(g, g.magHold, M.x + Math.cos(a) * (M.core + 4), M.y + Math.sin(a) * (M.core + 4), a, 640);
      b.noSauc = g.t + 1.2; // 바로 다시 끌려가지 않게
      g.magHold = null; g.ev.push({ t: 'magnetOut' });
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
    if (b.out || b.plunger || b.held || b.ramp) { b.slow = 0; continue; }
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
    const inPlay = g.balls.length + g.feed;
    if (g.multi && inPlay <= 1) { g.multi = false; g.ev.push({ t: 'multiEnd' }); }
    if (inPlay === 0) drained(g);
  }
}

function drained(g) {
  const bonus = g.bonus * g.bonusX;
  g.endBonus = { bonus: g.bonus, x: g.bonusX, total: bonus };
  g.score += bonus;
  g.bonus = 0; g.bonusX = 1; g.lanes = [0, 0, 0]; g.combo = 0; g.multi = false; g.jackpot = 10000;
  g.postT = 0; g.dblT = 0; g.inl = [0, 0]; g.rampRun = 0;
  g.ev.push({ t: 'drain', bonus: g.endBonus });
  if (g.extra > 0) { g.extra--; g.ev.push({ t: 'again' }); newBall(g); return; }
  g.ballsLeft--;
  if (g.ballsLeft <= 0) { g.over = true; g.ev.push({ t: 'over' }); return; }
  g.ball++;
  newBall(g);
}
