// 콩이의 기찻길: 판 만들기(시드), 조각 돌리기, 이어졌는지 확인 (노드에서도 돌아감)
// 방향 비트: N=1 E=2 S=4 W=8
export const N = 1, E = 2, S = 4, W = 8;
const DX = { 1: 0, 2: 1, 4: 0, 8: -1 }, DY = { 1: -1, 2: 0, 4: 1, 8: 0 };
const OPP = { 1: 4, 2: 8, 4: 1, 8: 2 };
// 조각 모양 (회전 0일 때 연결)
export const SHAPES = { I: E | W, L: N | E };

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// 시계 방향으로 r번 돌린 연결
export function rotBits(bits, r) {
  for (let i = 0; i < (r & 3); i++) bits = ((bits << 1) | (bits >> 3)) & 15;
  return bits;
}
export function conn(t) { return t ? rotBits(SHAPES[t.k], t.r) : 0; }

// 판 수 (단계별 크기)
export const LEVEL_COUNT = 30;
export function sizeFor(i) { return i < 2 ? [3, 3] : i < 7 ? [4, 4] : i < 14 ? [5, 5] : i < 22 ? [6, 6] : [7, 7]; }

// 판 만들기
export function makeLevel(i) {
  const [w, h] = sizeFor(i);
  for (let tries = 0; ; tries++) {
    const R = rng(i * 7919 + 13 + tries * 104729);
    const r0 = Math.floor(R() * h), r1 = Math.floor(R() * h);
    const path = walk(R, w, h, r0, r1, Math.floor(w * h * (0.45 + 0.1 * Math.min(1, i / 20))));
    if (!path) continue;
    const grid = Array.from({ length: h }, () => new Array(w).fill(null));
    // 길 위의 조각
    for (let k = 0; k < path.length; k++) {
      const [x, y] = path[k];
      const from = k === 0 ? W : dirTo(path[k - 1], path[k], true);
      const to = k === path.length - 1 ? E : dirTo(path[k], path[k + 1]);
      const need = from | to;
      grid[y][x] = fitPiece(need);
      grid[y][x].path = true;
    }
    // 나머지: 덤 조각과 빈칸(나무, 돌)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (grid[y][x]) continue;
      const v = R();
      if (v < 0.55) grid[y][x] = { k: R() < 0.5 ? 'I' : 'L', r: 0 };
      else grid[y][x] = null;
    }
    // 섞기 (정답 회전은 sol에 남김)
    let min = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const t = grid[y][x]; if (!t) continue;
      t.sol = t.r;
      t.r = Math.floor(R() * 4);
      if (t.path) {
        const per = t.k === 'I' ? 2 : 4;
        min += (((t.sol - t.r) % per) + per) % per;
      }
    }
    const lv = { w, h, r0, r1, grid, min, deco: [] };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!grid[y][x]) lv.deco.push({ x, y, k: R() < 0.6 ? 'tree' : R() < 0.5 ? 'rock' : 'flower' });
    if (min < 2 || trace(lv).ok) continue;
    return lv;
  }
}
function dirTo(a, b, rev) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const d = dx === 1 ? E : dx === -1 ? W : dy === 1 ? S : N;
  return rev ? OPP[d] : d;
}
function fitPiece(need) {
  for (const k of ['I', 'L']) for (let r = 0; r < 4; r++) if (rotBits(SHAPES[k], r) === need) return { k, r };
  throw new Error('no piece ' + need);
}
// 왼쪽 (0,r0)에서 오른쪽 (w-1,r1)까지 겹치지 않는 길 (길이 minLen 이상)
function walk(R, w, h, r0, r1, minLen) {
  for (let t = 0; t < 400; t++) {
    const seen = new Set([`0,${r0}`]); const path = [[0, r0]];
    let ok = false;
    for (let step = 0; step < w * h * 3; step++) {
      const [x, y] = path[path.length - 1];
      if (x === w - 1 && y === r1 && path.length >= minLen) { ok = true; break; }
      const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy])
        .filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < w && ny < h && !seen.has(`${nx},${ny}`) && canReach(nx, ny, w, h, r1, seen));
      if (!opts.length) break;
      const nx = opts[Math.floor(R() * opts.length)];
      seen.add(`${nx[0]},${nx[1]}`); path.push(nx);
    }
    if (ok) return path;
  }
  return null;
}
// 아직 지나지 않은 칸으로 도착점까지 갈 수 있는지 (막다른 길 피하기)
function canReach(sx, sy, w, h, r1, seen) {
  const q = [[sx, sy]], vis = new Set([`${sx},${sy}`]);
  while (q.length) {
    const [x, y] = q.pop();
    if (x === w - 1 && y === r1) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || vis.has(k) || seen.has(k)) continue;
      vis.add(k); q.push([nx, ny]);
    }
  }
  return false;
}

// 입구에서 따라가기: { ok, cells:[[x,y,from,to]] }
export function trace(lv) {
  const cells = [];
  let x = 0, y = lv.r0, from = W;
  const seen = new Set();
  while (true) {
    if (x < 0 || y < 0 || x >= lv.w || y >= lv.h) return { ok: false, cells };
    const t = lv.grid[y][x], c = conn(t);
    if (!(c & from) || seen.has(x + ',' + y)) return { ok: false, cells };
    seen.add(x + ',' + y);
    const to = c & ~from;
    cells.push([x, y, from, to]);
    if (x === lv.w - 1 && y === lv.r1 && to === E) return { ok: true, cells };
    x += DX[to]; y += DY[to]; from = OPP[to];
  }
}
export function rotate(lv, x, y) {
  const t = lv.grid[y][x]; if (!t) return false;
  t.r = (t.r + 1) & 3; return true;
}
export function starsFor(moves, min) { return moves <= min ? 3 : moves <= min + 4 ? 2 : 1; }
export { DX, DY, OPP };
