// 케모미미 상자 밀기: 판 읽기, 움직이기, 되돌리기 (노드에서도 돌아감)
export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

// XSB 글자: # 벽, _ 바깥, ' ' 바닥, . 목표, $ 상자, * 목표 위 상자, @ 나, + 목표 위 나
export function parse(rows) {
  const H = rows.length, W = Math.max(...rows.map((r) => r.length));
  const wall = [], goal = [], out = [];
  let boxes = [], px = 0, py = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ch = rows[y][x] ?? '_', i = y * W + x;
    wall[i] = ch === '#'; out[i] = ch === '_';
    goal[i] = ch === '.' || ch === '*' || ch === '+';
    if (ch === '$' || ch === '*') boxes.push(i);
    if (ch === '@' || ch === '+') { px = x; py = y; }
  }
  // 바깥 빈칸('_' 대신 공백으로 둘러싸인 곳)도 바깥으로: 내가 갈 수 없는 바닥 칸 정리
  const reach = new Set([py * W + px]), st = [py * W + px];
  while (st.length) {
    const c = st.pop();
    for (const d of [1, -1, W, -W]) {
      const n = c + d, x = n % W;
      if (n < 0 || n >= W * H || Math.abs(x - (c % W)) > 1 || wall[n] || reach.has(n)) continue;
      reach.add(n); st.push(n);
    }
  }
  for (let i = 0; i < W * H; i++) if (!wall[i] && !reach.has(i)) out[i] = true;
  return { W, H, wall, goal, out, boxes0: boxes.slice(), p0: [px, py] };
}

export function newPlay(map) {
  return { map, boxes: new Set(map.boxes0), x: map.p0[0], y: map.p0[1], moves: 0, pushes: 0, hist: [], face: 'down', won: false, last: null };
}

export function solid(P, x, y) {
  const M = P.map;
  if (x < 0 || y < 0 || x >= M.W || y >= M.H) return true;
  return M.wall[y * M.W + x] || M.out[y * M.W + x];
}

// 한 칸 움직이기. 돌려주는 값: null(못 감) | { push: bool, from, to }
export function move(P, dir) {
  if (P.won) return null;
  const [dx, dy] = DIRS[dir], M = P.map;
  P.face = dir;
  const nx = P.x + dx, ny = P.y + dy;
  if (solid(P, nx, ny)) return null;
  const ni = ny * M.W + nx;
  let push = false, bt = -1;
  if (P.boxes.has(ni)) {
    const bx = nx + dx, by = ny + dy;
    if (solid(P, bx, by) || P.boxes.has(by * M.W + bx)) return null;
    bt = by * M.W + bx;
    P.boxes.delete(ni); P.boxes.add(bt);
    push = true; P.pushes++;
  }
  P.hist.push({ x: P.x, y: P.y, push, from: ni, to: bt, face: dir });
  P.x = nx; P.y = ny; P.moves++;
  P.last = { dir, push, box: bt };
  if (push && isSolved(P)) P.won = true;
  return { push, from: ni, to: bt };
}

export function undo(P) {
  const h = P.hist.pop();
  if (!h) return false;
  P.x = h.x; P.y = h.y; P.moves--;
  if (h.push) { P.boxes.delete(h.to); P.boxes.add(h.from); P.pushes--; }
  P.won = false; P.face = h.face; P.last = null;
  return true;
}

export function isSolved(P) {
  for (const b of P.boxes) if (!P.map.goal[b]) return false;
  return true;
}

export function boxesOnGoal(P) { let n = 0; for (const b of P.boxes) if (P.map.goal[b]) n++; return n; }

// 상자를 밀지 않고 (tx, ty)까지 가는 길 (방향 배열) 또는 null
export function pathTo(P, tx, ty) {
  const M = P.map, W = M.W, s = P.y * W + P.x, t = ty * W + tx;
  if (s === t) return [];
  if (solid(P, tx, ty) || P.boxes.has(t)) return null;
  const prev = new Map([[s, null]]), q = [s];
  const ds = [['up', -W], ['down', W], ['left', -1], ['right', 1]];
  while (q.length) {
    const c = q.shift();
    if (c === t) break;
    for (const [name, d] of ds) {
      const n = c + d, x = n % W, y = (n / W) | 0;
      if (prev.has(n) || Math.abs(x - (c % W)) > 1 || solid(P, x, y) || P.boxes.has(n)) continue;
      prev.set(n, [c, name]); q.push(n);
    }
  }
  if (!prev.has(t)) return null;
  const path = [];
  for (let c = t; prev.get(c); c = prev.get(c)[0]) path.unshift(prev.get(c)[1]);
  return path;
}

// 별: 최소 밀기 그대로면 3개, 1.5배+2 안이면 2개, 아니면 1개
export function starsFor(pushes, best) {
  if (pushes <= best) return 3;
  if (pushes <= Math.ceil(best * 1.5) + 2) return 2;
  return 1;
}
