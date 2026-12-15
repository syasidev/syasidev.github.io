// 코코의 네모 그림: 단서 만들기, 줄 풀이(답이 하나인지 확인), 판 상태 (노드에서도 돌아감)

// 그림 문자열 → 0/1 격자
export function grid(rows) { return rows.map((r) => [...r].map((c) => (c === '#' ? 1 : 0))); }

// 한 줄의 단서 (연속으로 칠한 칸 수)
export function clue(line) {
  const out = []; let n = 0;
  for (const v of line) { if (v === 1) n++; else if (n) { out.push(n); n = 0; } }
  if (n) out.push(n);
  return out.length ? out : [0];
}
export function clues(g) {
  const H = g.length, W = g[0].length;
  const rows = g.map(clue);
  const cols = [];
  for (let x = 0; x < W; x++) cols.push(clue(g.map((r) => r[x])));
  return { rows, cols, W, H };
}

// 줄 하나 풀기: known 은 -1(모름) 0(빈칸) 1(칠함). 가능한 배치를 모두 겹쳐 확정 칸을 돌려준다.
function solveLine(cl, known) {
  const n = known.length;
  const blocks = cl[0] === 0 ? [] : cl;
  const can1 = new Array(n).fill(false), can0 = new Array(n).fill(false);
  // memo: (블록 i, 위치 p) 부터 끝까지 가능한지
  const memo = new Map();
  function ok(i, p) {
    const key = i * 100 + p;
    if (memo.has(key)) return memo.get(key);
    let res = false;
    if (i === blocks.length) {
      res = true;
      for (let k = p; k < n; k++) if (known[k] === 1) { res = false; break; }
    } else {
      const len = blocks[i];
      for (let s = p; s + len <= n; s++) {
        // s 앞의 p..s-1 은 빈칸이어야
        let bad = false;
        for (let k = p; k < s; k++) if (known[k] === 1) { bad = true; break; }
        if (bad) break;
        for (let k = s; k < s + len; k++) if (known[k] === 0) { bad = true; break; }
        if (bad) continue;
        if (s + len < n && known[s + len] === 1) continue;
        if (ok(i + 1, Math.min(n, s + len + 1))) { res = true; }
      }
    }
    memo.set(key, res);
    return res;
  }
  // 가능한 배치를 표시
  function mark(i, p) {
    if (i === blocks.length) { for (let k = p; k < n; k++) can0[k] = true; return; }
    const len = blocks[i];
    for (let s = p; s + len <= n; s++) {
      let bad = false;
      for (let k = p; k < s; k++) if (known[k] === 1) { bad = true; break; }
      if (bad) break;
      for (let k = s; k < s + len; k++) if (known[k] === 0) { bad = true; break; }
      if (bad) continue;
      if (s + len < n && known[s + len] === 1) continue;
      const np = Math.min(n, s + len + 1);
      if (!ok(i + 1, np)) continue;
      for (let k = p; k < s; k++) can0[k] = true;
      for (let k = s; k < s + len; k++) can1[k] = true;
      if (s + len < n) can0[s + len] = true;
      mark(i + 1, np);
    }
  }
  if (!ok(0, 0)) return null;
  mark(0, 0);
  return known.map((v, k) => (can1[k] && !can0[k] ? 1 : can0[k] && !can1[k] ? 0 : -1));
}

// 줄 풀이만으로 끝까지 풀리면 답이 하나다
export function lineSolvable(c) {
  const { rows, cols, W, H } = c;
  const g = Array.from({ length: H }, () => new Array(W).fill(-1));
  let changed = true;
  while (changed) {
    changed = false;
    for (let y = 0; y < H; y++) {
      const r = solveLine(rows[y], g[y]);
      if (!r) return false;
      for (let x = 0; x < W; x++) if (r[x] !== g[y][x]) { g[y][x] = r[x]; changed = true; }
    }
    for (let x = 0; x < W; x++) {
      const col = g.map((row) => row[x]);
      const r = solveLine(cols[x], col);
      if (!r) return false;
      for (let y = 0; y < H; y++) if (r[y] !== g[y][x]) { g[y][x] = r[y]; changed = true; }
    }
  }
  return g.every((row) => row.every((v) => v !== -1));
}

// 판 상태: cell 0 빈칸, 1 칠함, 2 X표
export function newBoard(p) {
  const sol = grid(p.rows), c = clues(sol);
  return { sol, c, W: c.W, H: c.H, cell: sol.map((r) => r.map(() => 0)), miss: 0, left: sol.flat().filter((v) => v).length, done: false, hints: 0 };
}
// 칠하기 시도: 정답이 아니면 실수 +1 하고 X표로 바꾼다. 돌려주는 값: 'fill' | 'miss' | 'x' | null
export function act(b, x, y, mode) {
  if (b.done) return null;
  const cur = b.cell[y][x];
  if (mode === 'fill') {
    if (cur !== 0) return null;
    if (b.sol[y][x]) { b.cell[y][x] = 1; b.left--; if (!b.left) finish(b); return 'fill'; }
    b.cell[y][x] = 2; b.miss++; return 'miss';
  }
  if (mode === 'x') { if (cur === 0) { b.cell[y][x] = 2; return 'x'; } if (cur === 2) { b.cell[y][x] = 0; return 'x'; } }
  return null;
}
function finish(b) {
  b.done = true;
  for (let y = 0; y < b.H; y++) for (let x = 0; x < b.W; x++) if (!b.sol[y][x]) b.cell[y][x] = 2;
}
// 줄이 다 맞았는지 (칠할 칸을 모두 칠함)
export function lineDone(b, isRow, i) {
  if (isRow) return b.sol[i].every((v, x) => !v || b.cell[i][x] === 1);
  return b.sol.every((r, y) => !r[i] || b.cell[y][i] === 1);
}
// 완성된 줄의 남은 칸은 X표로
export function autoX(b) {
  for (let y = 0; y < b.H; y++) if (lineDone(b, true, y)) for (let x = 0; x < b.W; x++) if (b.cell[y][x] === 0) b.cell[y][x] = 2;
  for (let x = 0; x < b.W; x++) if (lineDone(b, false, x)) for (let y = 0; y < b.H; y++) if (b.cell[y][x] === 0) b.cell[y][x] = 2;
}
// 힌트: 아직 안 칠한 정답 칸 하나
export function hint(b) {
  const list = [];
  for (let y = 0; y < b.H; y++) for (let x = 0; x < b.W; x++) if (b.sol[y][x] && b.cell[y][x] !== 1) list.push([x, y]);
  if (!list.length) return null;
  const [x, y] = list[Math.floor(Math.random() * list.length)];
  b.cell[y][x] = 0; b.hints++;
  act(b, x, y, 'fill');
  return [x, y];
}
export function starsFor(b) { const m = b.miss + b.hints; return m === 0 ? 3 : m <= 3 ? 2 : 1; }
