// 콩이의 미니골프: 공 물리 (노드에서도 돌아감)
import { HOLES, MAX_STROKES } from './data.js';
export const BALL_R = 7, CUP_R = 10, MAX_SPEED = 900;
const FR_GRASS = 330, FR_SAND = 1200, REST = 0.68, SINK_SPEED = 320, DT = 1 / 240;

const inside = (a, x, y) => a.r != null ? Math.hypot(x - a.cx, y - a.cy) < a.r : x > a.x && x < a.x + a.w && y > a.y && y < a.y + a.h;

export function loadHole(i) {
  const h = HOLES[i];
  const segs = [];
  for (const p of h.walls) for (let k = 0; k < p.length; k++) segs.push([p[k], p[(k + 1) % p.length]]);
  return { i, h, segs, ball: { x: h.tee[0], y: h.tee[1], vx: 0, vy: 0 }, last: [...h.tee], strokes: 0, moving: false, still: 0, t: 0, sunk: false, events: [] };
}
export function spinSeg(s, t) {
  const a = s.w * t, dx = Math.cos(a) * s.len, dy = Math.sin(a) * s.len;
  return [[s.x - dx, s.y - dy], [s.x + dx, s.y + dy]];
}
// 공 치기: dir 각도(라디안), pow 0~1
export function shoot(g, ang, pow) {
  if (g.moving || g.sunk) return false;
  const v = Math.max(0.05, Math.min(1, pow)) * MAX_SPEED;
  g.ball.vx = Math.cos(ang) * v; g.ball.vy = Math.sin(ang) * v;
  g.last = [g.ball.x, g.ball.y]; g.strokes++; g.moving = true; g.still = 0;
  return true;
}
function collideSeg(b, a, c, vel) {
  const ex = c[0] - a[0], ey = c[1] - a[1], L2 = ex * ex + ey * ey;
  let u = ((b.x - a[0]) * ex + (b.y - a[1]) * ey) / L2; u = Math.max(0, Math.min(1, u));
  const px = a[0] + ex * u, py = a[1] + ey * u, dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy);
  if (d >= BALL_R || d === 0) return false;
  const nx = dx / d, ny = dy / d;
  b.x = px + nx * BALL_R; b.y = py + ny * BALL_R;
  const rvx = b.vx - (vel ? vel[0] : 0), rvy = b.vy - (vel ? vel[1] : 0), vn = rvx * nx + rvy * ny;
  if (vn < 0) { b.vx -= (1 + REST) * vn * nx; b.vy -= (1 + REST) * vn * ny; }
  return true;
}
export function step(g, dt) {
  const h = g.h;
  let acc = dt;
  while (acc > 1e-9) {
    const d = Math.min(DT, acc); acc -= d; g.t += d;
    if (!g.moving || g.sunk) continue;
    const b = g.ball;
    // 비탈
    let fx = 0, fy = 0;
    for (const s of h.slope || []) if (inside(s, b.x, b.y)) { fx += s.fx; fy += s.fy; }
    b.vx += fx * d; b.vy += fy * d;
    // 마찰
    const fr = (h.sand || []).some((s) => inside(s, b.x, b.y)) ? FR_SAND : FR_GRASS;
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > 0) { const ns = Math.max(0, sp - fr * d); b.vx *= ns / sp; b.vy *= ns / sp; }
    b.x += b.vx * d; b.y += b.vy * d;
    let hit = false;
    for (const [a, c] of g.segs) if (collideSeg(b, a, c)) hit = true;
    for (const s of h.spin || []) {
      const [a, c] = spinSeg(s, g.t);
      // 날개 위 가까운 점의 속도
      const ex = c[0] - a[0], ey = c[1] - a[1];
      let u = ((b.x - a[0]) * ex + (b.y - a[1]) * ey) / (ex * ex + ey * ey); u = Math.max(0, Math.min(1, u));
      const rx = a[0] + ex * u - s.x, ry = a[1] + ey * u - s.y;
      if (collideSeg(b, a, c, [-s.w * ry, s.w * rx])) hit = true;
    }
    for (const [x, y, r] of h.bump || []) {
      const dx = b.x - x, dy = b.y - y, dd = Math.hypot(dx, dy);
      if (dd < r + BALL_R && dd > 0) {
        const nx = dx / dd, ny = dy / dd; b.x = x + nx * (r + BALL_R); b.y = y + ny * (r + BALL_R);
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) { b.vx -= 2.15 * vn * nx; b.vy -= 2.15 * vn * ny; g.events.push({ k: 'bump' }); }
      }
    }
    if (hit && Math.hypot(b.vx, b.vy) > 120) g.events.push({ k: 'wall' });
    // 컵
    const cd = Math.hypot(b.x - h.cup[0], b.y - h.cup[1]), s2 = Math.hypot(b.vx, b.vy);
    if (cd < CUP_R) {
      if (s2 < SINK_SPEED) { g.sunk = true; g.moving = false; b.x = h.cup[0]; b.y = h.cup[1]; b.vx = b.vy = 0; g.events.push({ k: 'sink' }); continue; }
      // 너무 빠르면 컵 끝에 걸려 살짝 꺾임
      b.vx *= 0.85; b.vy *= 0.85;
    } else if (cd < CUP_R + 14 && s2 < 140) { // 컵 근처에서 살짝 끌려감
      b.vx += (h.cup[0] - b.x) * 3 * d; b.vy += (h.cup[1] - b.y) * 3 * d;
    }
    // 물
    if ((h.water || []).some((w) => inside(w, b.x, b.y))) {
      g.events.push({ k: 'water', x: b.x, y: b.y });
      b.x = g.last[0]; b.y = g.last[1]; b.vx = b.vy = 0; g.strokes++; g.moving = false; continue;
    }
    // 멈춤
    if (Math.hypot(b.vx, b.vy) < 8) { g.still += d; if (g.still > 0.25) { b.vx = b.vy = 0; g.moving = false; g.events.push({ k: 'stop' }); } }
    else g.still = 0;
    if (g.t > 1e5) g.t = 0;
  }
  if (!g.sunk && !g.moving && g.strokes >= MAX_STROKES) g.events.push({ k: 'giveup' });
}
export function starsFor(strokes, par) { return strokes <= par - 1 ? 3 : strokes === par ? 2 : 1; }
export function scoreName(strokes, par) {
  if (strokes === 1) return '홀인원!';
  const d = strokes - par;
  return { '-3': '알바트로스!', '-2': '이글!', '-1': '버디!', 0: '파', 1: '보기', 2: '더블 보기', 3: '트리플 보기' }[d] || `+${d}`;
}
