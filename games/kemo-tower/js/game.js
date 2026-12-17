// 보리의 탑 쌓기: 진행과 물리 (단위: 상자 너비 BW=100). 노드에서도 돌아간다
export const BW = 100, BH = 64, ROPE = 150, G = 1800;
export const LIVES = 3;
export const PERFECT = 8; // 이만큼 가까우면 딱 맞음 (가운데로 붙임)

// 크레인 흔들림: 높이 올라갈수록 넓고 빠르게
export function swing(floor) { return { amp: Math.min(0.85, 0.42 + floor * 0.012), w: Math.min(3.1, 1.7 + floor * 0.03) }; }

export function newGame() {
  return { boxes: [{ x: 0, y: 0, c: 0 }], // 맨 아래 받침 (y는 상자 아래쪽 높이)
    t: 0, phase: 0, hold: true, drop: null, falling: [], lives: LIVES, combo: 0, bestCombo: 0, perfect: 0,
    over: false, collapse: null, wobble: 0, wobbleV: 0, lean: 0, events: [] };
}
export const floors = (g) => g.boxes.length - 1;
export const top = (g) => g.boxes[g.boxes.length - 1];

// 크레인 고리 위치 (탑 꼭대기 위)
export function hook(g) {
  const s = swing(floors(g));
  const a = Math.sin(g.phase) * s.amp, av = Math.cos(g.phase) * s.amp * s.w;
  const py = top(g).y + BH + 300; // 고리 축 높이
  return { px: 0, py, x: Math.sin(a) * ROPE, y: py - Math.cos(a) * ROPE - BH, vx: Math.cos(a) * ROPE * av, a };
}

export function release(g) {
  if (!g.hold || g.over) return false;
  const h = hook(g);
  g.hold = false;
  g.drop = { x: h.x, y: h.y, vx: h.vx * 0.6, vy: 0 };
  return true;
}

// 탑의 균형: 위쪽 상자들의 무게중심이 아래 상자 위에 있는지. 가장 위험한 비율(1 이상이면 무너짐)과 그 층
export function balance(g) {
  let worst = 0, at = -1;
  const b = g.boxes;
  for (let k = 0; k < b.length - 1; k++) {
    let sx = 0; for (let j = k + 1; j < b.length; j++) sx += b[j].x;
    const com = sx / (b.length - 1 - k);
    const r = Math.abs(com - b[k].x) / (BW / 2);
    if (r > worst) { worst = r; at = k; }
  }
  return { worst, at };
}

export function step(g, dt) {
  g.t += dt;
  if (g.hold) g.phase += dt * swing(floors(g)).w;
  // 흔들림(보기용 용수철)
  g.wobbleV += (-g.wobble * 40 - g.wobbleV * 3) * dt; g.wobble += g.wobbleV * dt;
  const bal = balance(g);
  if (!g.collapse && bal.worst >= 1.2) startCollapse(g, bal.at);
  g.lean += ((bal.worst > 0.7 ? Math.min(0.5, bal.worst - 0.7) * 0.06 * Math.sign(comSide(g)) : 0) - g.lean) * Math.min(1, dt * 3);
  // 떨어지는 중인 상자
  const d = g.drop;
  if (d) {
    d.vy -= G * dt; d.x += d.vx * dt; d.y += d.vy * dt;
    const tp = top(g), surf = tp.y + BH;
    if (d.y <= surf && d.y - d.vy * dt >= surf - 2) {
      let dx = d.x - tp.x;
      if (Math.abs(dx) < BW) {
        if (Math.abs(dx) <= PERFECT) { dx = 0; g.combo++; g.perfect++; g.bestCombo = Math.max(g.bestCombo, g.combo); g.events.push({ k: 'perfect', combo: g.combo }); }
        else g.combo = 0;
        if (Math.abs(dx) < BW / 2) {
          g.boxes.push({ x: tp.x + dx, y: surf, c: floors(g) + 1 });
          g.drop = null; g.hold = true; g.phase = Math.random() < 0.5 ? 0 : Math.PI;
          g.wobbleV += dx * 0.9 + (dx === 0 ? 0 : Math.sign(dx) * 20);
          g.events.push({ k: 'land', dx });
          const b2 = balance(g);
          if (b2.worst >= 1.2) startCollapse(g, b2.at);
          return;
        }
        // 가장자리에 걸쳐서 넘어감
        g.falling.push({ x: d.x, y: surf, vx: Math.sign(dx) * 120, vy: 100, a: 0, va: -Math.sign(dx) * 4, c: floors(g) + 1 });
        lose(g); g.drop = null; return;
      }
    }
    if (d.y < top(g).y - 500) { g.falling.push({ ...d, a: 0, va: (Math.random() - 0.5) * 3, c: floors(g) + 1 }); lose(g); g.drop = null; }
  }
  for (const f of g.falling) { f.vy -= G * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.va * dt; }
  g.falling = g.falling.filter((f) => f.y > top(g).y - 1400 && f.y > -1600);
  if (g.collapse) { g.collapse.t += dt; if (g.collapse.t > 1.6) g.over = true; }
}
function comSide(g) { let s = 0; for (const b of g.boxes) s += b.x; return s / g.boxes.length - g.boxes[0].x; }
function lose(g) {
  g.combo = 0; g.lives--; g.events.push({ k: 'miss' });
  if (g.lives <= 0) { g.over = true; g.events.push({ k: 'over' }); }
  else { g.hold = true; g.phase = 0; }
}
function startCollapse(g, at) {
  const fall = g.boxes.splice(at + 1);
  const side = Math.sign(fall.reduce((a, b) => a + b.x, 0) / fall.length - g.boxes[at].x) || 1;
  fall.forEach((b, i) => g.falling.push({ x: b.x, y: b.y, vx: side * (80 + i * 25), vy: 60, a: 0, va: side * -(1.5 + i * 0.3), c: b.c }));
  g.collapse = { t: 0, from: at, n: fall.length };
  g.hold = false; g.events.push({ k: 'collapse', n: fall.length });
}
