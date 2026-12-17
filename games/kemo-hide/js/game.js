// 나비의 숨바꼭질: 집 만들기(시드), 이동, 찾기, 소리 (노드에서도 돌아감). 칸 크기 T
export const T = 40;
export const LEVEL_COUNT = 15;
export const HEAR = 8.5;  // 소리가 들리는 거리(칸)
export const LIGHT = 2.7; // 손전등 반지름(칸)
export const REACH = 1.45; // 찾을 수 있는 거리(칸)
export const WRONG_COST = 3, LISTEN_CD = 8;
export const FRIENDS = ['cat', 'fox', 'rabbit', 'dog', 'hamster', 'tanuki', 'bear', 'wolf'];
export const FRIEND_NAMES = { cat: '미유', fox: '코코', rabbit: '토토', dog: '콩이', hamster: '모모', tanuki: '포코', bear: '보리', wolf: '루' };
// 가구: w,h(칸), hide = 숨을 수 있는지
export const FURN = {
  wardrobe: { name: '옷장', w: 1, h: 1, hide: true },
  bed: { name: '침대', w: 2, h: 1, hide: true },
  box: { name: '상자', w: 1, h: 1, hide: true },
  curtain: { name: '커튼', w: 1, h: 1, hide: true },
  sofa: { name: '소파', w: 2, h: 1, hide: true },
  chest: { name: '장난감 상자', w: 1, h: 1, hide: true },
  basket: { name: '빨래 바구니', w: 1, h: 1, hide: true },
  plant: { name: '화분', w: 1, h: 1, hide: true },
  table: { name: '탁자', w: 1, h: 1, hide: false }
};
const KINDS = Object.keys(FURN);

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const friendCount = (i) => Math.min(6, 2 + Math.floor(i / 3));
export const timeLimit = (i) => 50 + friendCount(i) * 18;

// 판 i: grid[y][x] = 0 바닥, 1 벽. rooms: 방마다 바닥 색 번호
export function makeLevel(i) {
  const r = rng(4242 + i * 977);
  const W = Math.min(24, 13 + i), H = Math.min(17, 10 + Math.floor(i * 0.6));
  const grid = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (x === 0 || y === 0 || x === W - 1 || y === H - 1) ? 1 : 0));
  const room = Array.from({ length: H }, () => new Array(W).fill(0));
  const doors = [];
  let rid = 0;
  // 방 나누기
  function split(x0, y0, x1, y1, depth) { // 안쪽 칸 범위 (포함)
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    const id = rid++;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) room[y][x] = id;
    if (depth <= 0 || (w < 9 && h < 8)) return;
    const vert = w >= 9 && (h < 8 || r() < w / (w + h));
    if (vert) {
      const cand = []; for (let x = x0 + 3; x <= x1 - 3; x++) if (grid[y0 - 1][x] && grid[y1 + 1][x]) cand.push(x);
      if (!cand.length) return;
      const sx = cand[Math.floor(r() * cand.length)];
      for (let y = y0; y <= y1; y++) grid[y][sx] = 1;
      const dy = y0 + 1 + Math.floor(r() * (h - 2)); grid[dy][sx] = 0; doors.push([sx, dy]);
      split(x0, y0, sx - 1, y1, depth - 1); split(sx + 1, y0, x1, y1, depth - 1);
    } else {
      const cand = []; for (let y = y0 + 3; y <= y1 - 3; y++) if (grid[y][x0 - 1] && grid[y][x1 + 1]) cand.push(y);
      if (!cand.length) return;
      const sy = cand[Math.floor(r() * cand.length)];
      for (let x = x0; x <= x1; x++) grid[sy][x] = 1;
      const dx = x0 + 1 + Math.floor(r() * (w - 2)); grid[sy][dx] = 0; doors.push([dx, sy]);
      split(x0, y0, x1, sy - 1, depth - 1); split(x0, sy + 1, x1, y1, depth - 1);
    }
  }
  split(1, 1, W - 2, H - 2, 1 + Math.floor(i / 4) + 1);
  const start = [1.5, H - 1.5];
  for (let y = H - 2; y > 0; y--) if (!grid[y][1]) { start[1] = y + 0.5; break; }
  // 가구 놓기 (벽 옆, 문 앞은 비움, 모든 바닥이 이어지도록)
  const furn = [];
  const blocked = (x, y) => grid[y][x] === 1 || furn.some((f) => x >= f.x && x < f.x + f.w && y >= f.y && y < f.y + f.h);
  const nearDoor = (x, y) => doors.some(([dx, dy]) => Math.abs(dx - x) + Math.abs(dy - y) <= 1);
  const nearWall = (x, y) => grid[y - 1][x] || grid[y + 1][x] || grid[y][x - 1] || grid[y][x + 1];
  function connected() {
    const seen = Array.from({ length: H }, () => new Array(W).fill(false));
    const sx = Math.floor(start[0]), sy = Math.floor(start[1]);
    const q = [[sx, sy]]; seen[sy][sx] = true; let n = 1;
    for (let k = 0; k < q.length; k++) { const [x, y] = q[k]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!seen[ny][nx] && !blocked(nx, ny)) { seen[ny][nx] = true; q.push([nx, ny]); n++; } } }
    let total = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!blocked(x, y)) total++;
    return n === total;
  }
  const want = Math.floor(W * H / 11);
  for (let tries = 0; tries < 900 && furn.length < want; tries++) {
    const k = KINDS[Math.floor(r() * KINDS.length)], d = FURN[k];
    const rot = d.w === 2 && r() < 0.5;
    const fw = rot ? 1 : d.w, fh = rot ? 2 : d.h;
    const x = 1 + Math.floor(r() * (W - 2 - fw + 1)), y = 1 + Math.floor(r() * (H - 2 - fh + 1));
    let ok = true;
    for (let yy = y; yy < y + fh && ok; yy++) for (let xx = x; xx < x + fw && ok; xx++) if (blocked(xx, yy) || nearDoor(xx, yy) || (Math.abs(xx + 0.5 - start[0]) < 2 && Math.abs(yy + 0.5 - start[1]) < 2)) ok = false;
    if (!ok) continue;
    if (k !== 'table' && !nearWall(x, y) && !nearWall(x + fw - 1, y + fh - 1)) continue;
    const f = { k, x, y, w: fw, h: fh, rot, who: null, searched: false, col: Math.floor(r() * 4) };
    furn.push(f);
    if (!connected()) furn.pop();
  }
  // 친구 숨기기: 서로 다른 방을 고르도록
  const n = friendCount(i), hide = furn.filter((f) => FURN[f.k].hide).sort(() => r() - 0.5);
  const used = new Set(), who = [...FRIENDS].sort(() => r() - 0.5).slice(0, n);
  const hidden = [];
  for (const f of hide) { if (hidden.length >= n) break; const rm = room[f.y][f.x]; if (used.has(rm) && used.size < rid) continue; used.add(rm); hidden.push(f); }
  for (const f of hide) { if (hidden.length >= n) break; if (!hidden.includes(f)) hidden.push(f); }
  hidden.forEach((f, k) => { f.who = who[k]; f.next = 2 + r() * 4; });
  return { i, W, H, grid, room, doors, furn, start, n: hidden.length, limit: timeLimit(i), r };
}

export function newGame(lv) {
  return { lv, x: lv.start[0], y: lv.start[1], found: [], left: lv.limit, listen: 0, rings: [], events: [], t: 0, face: 1, moving: false };
}
const solid = (lv, x, y) => {
  const tx = Math.floor(x), ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= lv.W || ty >= lv.H) return true;
  if (lv.grid[ty][tx]) return true;
  return lv.furn.some((f) => tx >= f.x && tx < f.x + f.w && ty >= f.y && ty < f.y + f.h);
};
// 이동 (dx, dy 방향, 칸/초)
export function move(g, dx, dy, dt) {
  const sp = 3.6, R = 0.3, lv = g.lv;
  const l = Math.hypot(dx, dy); g.moving = l > 0.1;
  if (!g.moving) return;
  dx /= l; dy /= l;
  if (dx) g.face = Math.sign(dx);
  const nx = g.x + dx * sp * dt, ny = g.y + dy * sp * dt;
  const free = (x, y) => !solid(lv, x - R, y - R) && !solid(lv, x + R, y - R) && !solid(lv, x - R, y + R) && !solid(lv, x + R, y + R);
  if (free(nx, g.y)) g.x = nx;
  if (free(g.x, ny)) g.y = ny;
}
export function distTo(g, f) { // 가구 가장자리까지 거리
  const cx = Math.max(f.x, Math.min(g.x, f.x + f.w)), cy = Math.max(f.y, Math.min(g.y, f.y + f.h));
  return Math.hypot(g.x - cx, g.y - cy);
}
export function nearest(g) {
  let best = null, bd = 1e9;
  for (const f of g.lv.furn) { if (f.searched || !FURN[f.k].hide) continue; const d = distTo(g, f); if (d < bd) { bd = d; best = f; } }
  return bd <= REACH ? best : null;
}
export function search(g, f) {
  if (!f || f.searched || !FURN[f.k].hide) return null;
  if (distTo(g, f) > REACH) { g.events.push({ k: 'far' }); return null; }
  f.searched = true;
  if (f.who) { g.found.push(f.who); g.events.push({ k: 'found', who: f.who, f }); return f.who; }
  g.left = Math.max(0, g.left - WRONG_COST); g.events.push({ k: 'empty', f });
  return false;
}
export function listen(g) {
  if (g.listen > 0) return false;
  g.listen = LISTEN_CD;
  for (const f of g.lv.furn) if (f.who && !f.searched) { f.next = 0.1 + Math.random() * 0.5; f.loud = true; }
  g.events.push({ k: 'listen' });
  return true;
}
export function step(g, dt) {
  g.t += dt; g.left = Math.max(0, g.left - dt); g.listen = Math.max(0, g.listen - dt);
  for (const f of g.lv.furn) {
    if (!f.who || f.searched) continue;
    f.next -= dt;
    if (f.next <= 0) {
      f.next = 3.5 + Math.random() * 4;
      const x = f.x + f.w / 2, y = f.y + f.h / 2, d = Math.hypot(x - g.x, y - g.y);
      const loud = !!f.loud; f.loud = false; f.shake = 0.6;
      g.rings.push({ x, y, t: 0, d, who: f.who, loud });
      if (d < HEAR || loud) g.events.push({ k: 'sound', x, y, d, who: f.who, loud });
    }
  }
  for (const f of g.lv.furn) if (f.shake) f.shake = Math.max(0, f.shake - dt);
  for (const r of g.rings) r.t += dt;
  g.rings = g.rings.filter((r) => r.t < 1.6);
  if (g.found.length >= g.lv.n) g.done = 'win';
  else if (g.left <= 0) g.done = 'lose';
}
export function starsFor(left, limit) { return left >= limit * 0.45 ? 3 : left >= limit * 0.2 ? 2 : 1; }
