// 미유의 종이비행기: 비행 물리, 하늘의 물건, 강화 (노드에서도 돌아감). 1m = 10px, y는 위쪽이 +
export const UPGRADES = [
  { id: 'wing', name: '넓은 날개', desc: '더 잘 떠요 (양력)', base: 30, max: 6 },
  { id: 'paper', name: '매끈한 종이', desc: '공기 저항이 줄어요', base: 40, max: 6 },
  { id: 'launch', name: '힘센 던지기', desc: '더 빠르게 던져요', base: 25, max: 6 },
  { id: 'tail', name: '꼬리 날개', desc: '기수를 빨리 들고 내려요', base: 20, max: 4 },
  { id: 'boost', name: '바람 병', desc: '하늘에서 쓰는 부스트 횟수', base: 60, max: 4 }
];
export const cost = (u, lv) => Math.round(u.base * Math.pow(lv + 1, 1.7));
export const MILESTONES = [100, 250, 500, 1000, 1500, 2500, 4000, 6000];
const G = 260, LAUNCH_Y = 70;

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function newFlight(up, seed = (Math.random() * 1e9) | 0) {
  const lv = (k) => up[k] || 0;
  return {
    stats: {
      lift: 0.006 * (1 + lv('wing') * 0.07),
      drag0: 0.05 * (1 - lv('paper') * 0.075),
      speed: 330 + lv('launch') * 55,
      rate: 1.6 + lv('tail') * 0.55,
      boosts: lv('boost')
    },
    r: rng(seed), x: 0, y: LAUNCH_Y, vx: 0, vy: 0, a: 0.06, hold: false, phase: 'aim', aimT: 0, aim: 0.5,
    boosts: lv('boost'), boostT: 0, coins: 0, items: [], genX: 300, t: 0, maxY: LAUNCH_Y, slide: 0, events: [], rings: 0
  };
}
export const aimAngle = (f) => 0.08 + (Math.sin(f.aimT * 1.8) * 0.5 + 0.5) * 1.0; // 약 5도~62도
export function launch(f) {
  if (f.phase !== 'aim') return false;
  const ang = aimAngle(f);
  f.vx = Math.cos(ang) * f.stats.speed; f.vy = Math.sin(ang) * f.stats.speed;
  f.phase = 'fly'; f.launchAng = ang; return true;
}
export function boost(f) {
  if (f.phase !== 'fly' || f.boosts <= 0 || f.boostT > 0) return false;
  f.boosts--; f.boostT = 1.2; f.events.push({ k: 'boost' }); return true;
}

// 앞쪽 하늘에 물건 만들기: 동전 줄, 바람 고리, 상승 구름, 새
function gen(f) {
  const r = f.r;
  while (f.genX < f.x + 2400) {
    const x = f.genX, kind = r();
    const hy = r() < 0.5 ? 40 + r() * 220 : 70 + r() * Math.min(1300, 220 + f.genX * 0.06);
    if (kind < 0.42) { const n = 4 + Math.floor(r() * 4), dy = (r() - 0.5) * 30; for (let i = 0; i < n; i++) f.items.push({ k: 'coin', x: x + i * 38, y: hy + i * dy + Math.sin(i * 0.8) * 14 }); }
    else if (kind < 0.62) f.items.push({ k: 'ring', x, y: hy, r: 46 });
    else if (kind < 0.8) f.items.push({ k: 'cloud', x, y: hy, w: 200 + r() * 140, h: 90 });
    else f.items.push({ k: 'bird', x, y: hy, vx: -40 - r() * 40, ph: r() * 6 });
    f.genX += 220 + r() * 260;
  }
  f.items = f.items.filter((it) => it.x > f.x - 600 && !it.gone);
}

export function step(f, dt) {
  f.t += dt;
  if (f.phase === 'aim') { f.aimT += dt; return; }
  if (f.phase === 'done') return;
  gen(f);
  if (f.phase === 'slide') {
    const s = Math.max(0, Math.abs(f.vx) - 420 * dt); f.vx = Math.sign(f.vx) * s; f.x += f.vx * dt; f.y = 0;
    if (s < 5) { f.phase = 'done'; f.events.push({ k: 'land' }); }
    return;
  }
  const S = f.stats;
  const v = Math.hypot(f.vx, f.vy) || 1, gam = Math.atan2(f.vy, f.vx);
  // 받음각: 누르고 있으면 기수를 들고, 놓으면 활공 자세로
  const target = gam > 0.75 ? -0.04 : f.hold ? 0.28 : 0.07; // 너무 가파르게 오르면 머리가 저절로 내려감
  f.a += Math.sign(target - f.a) * Math.min(Math.abs(target - f.a), S.rate * dt);
  const a = f.a;
  const cl = a < 0.38 ? a * 5.2 : Math.max(0.4, 1.98 - (a - 0.38) * 6); // 너무 들면 실속
  const L = cl * S.lift * v * v, D = (S.drag0 + 0.08 * cl * cl) * 0.006 * v * v;
  let ax = (-Math.sin(gam) * L - Math.cos(gam) * D), ay = (Math.cos(gam) * L - Math.sin(gam) * D) - G;
  if (f.boostT > 0) { f.boostT -= dt; ax += Math.cos(gam) * 520; ay += Math.sin(gam) * 520; }
  // 상승 구름
  for (const it of f.items) if (it.k === 'cloud' && Math.abs(f.x - it.x) < it.w / 2 && Math.abs(f.y - it.y) < it.h / 2) { ay += 380; it.on = true; }
  f.vx += ax * dt; f.vy += ay * dt;
  if (f.vx < 20) f.vx = 20; // 종이비행기는 뒤로 날지 않음
  f.x += f.vx * dt; f.y += f.vy * dt;
  f.maxY = Math.max(f.maxY, f.y);
  // 물건
  for (const it of f.items) {
    if (it.gone) continue;
    if (it.k === 'bird') { it.x += it.vx * dt; it.ph += dt * 10; }
    const dx = f.x - it.x, dy = f.y - it.y;
    if (it.k === 'coin' && dx * dx + dy * dy < 26 * 26) { it.gone = true; f.coins++; f.events.push({ k: 'coin' }); }
    else if (it.k === 'ring' && Math.abs(dx) < 14 && Math.abs(dy) < it.r) { it.gone = true; const sp = Math.hypot(f.vx, f.vy) + 170; const g2 = Math.atan2(f.vy, f.vx); f.vx = Math.cos(g2) * sp; f.vy = Math.sin(g2) * sp; f.rings++; f.events.push({ k: 'ring' }); }
    else if (it.k === 'bird' && dx * dx + dy * dy < 30 * 30) { it.gone = true; f.vx *= 0.6; f.vy = Math.min(f.vy, 0) - 40; f.events.push({ k: 'bird' }); }
  }
  if (f.y <= 0) { f.y = 0; f.vy = 0; f.phase = 'slide'; f.events.push({ k: 'touch' }); }
}
export const meters = (f) => Math.max(0, Math.floor(f.x / 10));
export const LAUNCH_HEIGHT = LAUNCH_Y;
