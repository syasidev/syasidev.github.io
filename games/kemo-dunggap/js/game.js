// 포코의 둔갑 퍼즐: 규칙과 풀이기 (노드에서도 돌아감)
// 칸: '#' 땅  '.' 빈칸  '~' 물  '%' 금 간 바닥(돌이 떨어지면 깨짐)  'G' 깃발  'P' 시작
//     'B' 단추('b'는 물속 단추)  'd' 물속 문(돌이 올라가면 문이 열림)  'D' 문  'L' 나뭇잎(둔갑 1번 더)
// 모습: p 포코, r 돌(무거움: 떨어지며 금 간 바닥을 깨고 단추를 누름, 옆으로 못 감)
//       b 새(물 밖에서 자유롭게 날지만 위로는 둔갑할 때마다 3칸까지), f 물고기(물속에서만 헤엄)
// 둔갑(돌/새/물고기)은 나뭇잎을 1장 쓴다. 포코로 돌아오는 건 공짜.
export const FLAPS = 3;
export const FORMS = ['p', 'r', 'b', 'f'];

export function parse(L) {
  const rows = L.map.map((r) => [...r]);
  const H = rows.length, W = rows[0].length;
  let sx = 0, sy = 0; const leaves = [], cracks = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = rows[y][x];
    if (c === 'P') { sx = x; sy = y; rows[y][x] = '.'; }
    if (c === 'L') leaves.push([x, y]);
    if (c === '%') cracks.push([x, y]);
  }
  return { W, H, rows, leaves, cracks, start: { x: sx, y: sy, f: 'p', n: L.leaves || 0, fl: 0, br: 0, op: 0, got: 0 } };
}
// 칸 종류 (상태 반영)
function cell(M, s, x, y) {
  if (x < 0 || y < 0 || x >= M.W || y >= M.H) return '#';
  const c = M.rows[y][x];
  if (c === '%') { const i = M.cracks.findIndex(([a, b]) => a === x && b === y); return (s.br >> i) & 1 ? '.' : '%'; }
  if (c === 'D') return s.op ? '.' : 'D';
  if (c === 'b') return '~';
  if (c === 'd') return s.op ? '~' : 'D';
  if (c === 'L') { const i = M.leaves.findIndex(([a, b]) => a === x && b === y); return (s.got >> i) & 1 ? '.' : 'L'; }
  return c;
}
const solid = (c) => c === '#' || c === '%' || c === 'D';
const water = (c) => c === '~';
// 그 모습으로 들어갈 수 있는 칸인가
function enter(M, s, f, x, y) {
  const c = cell(M, s, x, y);
  if (solid(c)) return false;
  if (f === 'b' && water(c)) return false;
  if (f === 'f' && !water(c)) return false;
  return true;
}
// 칸에 들어갔을 때 (나뭇잎 줍기, 단추)
function touch(M, s) {
  const c = cell(M, s, s.x, s.y);
  if (c === 'L') { const i = M.leaves.findIndex(([a, b]) => a === s.x && b === s.y); s.got |= 1 << i; s.n++; }
  if ((M.rows[s.y][s.x] === 'B' || M.rows[s.y][s.x] === 'b') && s.f === 'r') s.op = 1;
}
// 떨어지기 / 뜨기
function settle(M, s) {
  for (let guard = 0; guard < 64; guard++) {
    const here = cell(M, s, s.x, s.y), below = cell(M, s, s.x, s.y + 1);
    if (s.f === 'b') return;                                  // 새는 떠 있음
    if (s.f === 'p' && water(here)) {                          // 포코는 물 위로 떠오름
      if (water(cell(M, s, s.x, s.y - 1))) { s.y--; continue; }
      return;
    }
    if (s.f === 'f' && water(here)) return;                    // 물고기는 물속에서 멈춤
    if (s.f === 'r' && below === '%') {                        // 돌은 금 간 바닥을 깸
      const i = M.cracks.findIndex(([a, b]) => a === s.x && b === s.y + 1);
      s.br |= 1 << i; s.y++; touch(M, s); continue;
    }
    if (solid(below)) return;
    if (s.f === 'p' && water(below)) { s.y++; touch(M, s); continue; }
    s.y++; touch(M, s);
  }
}
// 한 번 움직이기. a: 'L','R','U','D' 또는 'Tp','Tr','Tb','Tf'. 바뀌지 않으면 null
export function step(M, s0, a) {
  const s = { ...s0 };
  if (a[0] === 'T') {
    const f = a[1];
    if (f === s.f) return null;
    if (f !== 'p' && s.n <= 0) return null;
    // 물고기는 물속에서만, 새는 물속에서 못 함
    const here = cell(M, s, s.x, s.y);
    if (f === 'b' && water(here)) return null;
    if (f !== 'p') s.n--;
    s.f = f; s.fl = f === 'b' ? FLAPS : 0;
    touch(M, s); settle(M, s);
    return s;
  }
  const dx = a === 'L' ? -1 : a === 'R' ? 1 : 0, dy = a === 'U' ? -1 : a === 'D' ? 1 : 0;
  if (s.f === 'r') return null;
  if (s.f === 'p') {
    if (dy) return null;
    const nx = s.x + dx;
    if (enter(M, s, 'p', nx, s.y)) s.x = nx;
    else if (enter(M, s, 'p', nx, s.y - 1) && enter(M, s, 'p', s.x, s.y - 1)) { s.x = nx; s.y--; }
    else return null;
  } else if (s.f === 'b') {
    if (dy < 0) { if (s.fl <= 0) return null; }
    if (!enter(M, s, 'b', s.x + dx, s.y + dy)) return null;
    s.x += dx; s.y += dy; if (dy < 0) s.fl--;
  } else if (s.f === 'f') {
    if (!water(cell(M, s, s.x, s.y))) return null;
    if (!enter(M, s, 'f', s.x + dx, s.y + dy)) return null;
    s.x += dx; s.y += dy;
  }
  touch(M, s); settle(M, s);
  return s;
}
export const won = (M, s) => M.rows[s.y] && M.rows[s.y][s.x] === 'G';
const key = (s) => `${s.x},${s.y},${s.f},${s.n},${s.fl},${s.br},${s.op},${s.got}`;
export const ACTIONS = ['L', 'R', 'U', 'D', 'Tp', 'Tr', 'Tb', 'Tf'];
// 너비 우선 탐색: 최소 이동 수 (못 풀면 -1)
export function solve(M, limit = 200000) {
  const q = [M.start], dist = new Map([[key(M.start), 0]]);
  for (let h = 0; h < q.length && dist.size < limit; h++) {
    const s = q[h], d = dist.get(key(s));
    if (won(M, s)) return d;
    for (const a of ACTIONS) {
      const n = step(M, s, a); if (!n) continue;
      const k = key(n); if (dist.has(k)) continue;
      dist.set(k, d + 1); q.push(n);
    }
  }
  return -1;
}
// 같은 판을 둔갑 없이 풀 수 있는지 (그러면 판 설계가 너무 쉬움)
export function solveNoMagic(M) { return solve({ ...M, start: { ...M.start, n: 0 } }); }
export function starsFor(moves, min) { return moves <= min ? 3 : moves <= Math.ceil(min * 1.5) ? 2 : 1; }
