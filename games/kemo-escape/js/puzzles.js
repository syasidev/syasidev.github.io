// 코코의 방탈출 추리: 퍼즐 규칙 (화면 없이 노드에서도 돌아감)
// 모든 퍼즐: init(p) → 상태(JSON), acts(s, p) → 할 수 있는 행동 목록(검사기용), apply(s, a, p) → { s, bad?, ok? }, done(s, p)
// 상태는 그대로 저장할 수 있게 숫자·배열만 쓴다.

export const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

// 작은 시드 난수 (섞기용)
export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => { a ^= a << 13; a >>>= 0; a ^= a >> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; };
}
const cp = (s) => JSON.parse(JSON.stringify(s));
const eq = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const D4 = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 위 오른쪽 아래 왼쪽

export const P = {};

// ───── 다이얼 자물쇠 (숫자·글자·모양·색·동물) ─────
// p.w: 바퀴마다 기호 목록, p.a: 정답 기호들
P.dial = {
  init: (p) => ({ v: p.w.map(() => 0), open: 0 }),
  acts: (s, p) => [...p.w.flatMap((_, i) => ['u' + i, 'd' + i]), 'ok'],
  apply(s, a, p) {
    s = cp(s);
    if (a === 'ok') { const ok = p.w.every((w, i) => w[s.v[i]] === p.a[i]); if (ok) s.open = 1; return { s, ok, bad: !ok }; }
    const i = +a.slice(1), n = p.w[i].length;
    s.v[i] = (s.v[i] + (a[0] === 'u' ? 1 : n - 1)) % n;
    return { s };
  },
  done: (s) => !!s.open,
  solve: (p) => p.w.flatMap((w, i) => { const k = w.indexOf(p.a[i]); return Array(k).fill('u' + i); }).concat('ok')
};

// ───── 순서대로 누르기 (색 단추·종·피아노·노크) ─────
// p.keys: [{ id, c(색), l(글자), f(음 높이 Hz) }], p.a: 정답 id 순서
P.seq = {
  init: () => ({ in: [], open: 0 }),
  acts: (s, p) => p.keys.map((k) => 'k' + k.id),
  apply(s, a, p) {
    s = cp(s); s.in.push(a.slice(1));
    const n = s.in.length;
    if (s.in[n - 1] !== String(p.a[n - 1])) { s.in = []; return { s, bad: true }; }
    if (n === p.a.length) { s.open = 1; return { s, ok: true }; }
    return { s };
  },
  done: (s) => !!s.open,
  solve: (p) => p.a.map((x) => 'k' + x)
};

// ───── 밀기 퍼즐 (그림 조각) ─────
// p.n: 한 변 칸 수, p.mix: 섞는 횟수, p.seed
P.slide = {
  init(p) {
    const n = p.n, t = [...Array(n * n).keys()], r = rng(p.seed || 7);
    let b = n * n - 1, prev = -1;
    for (let k = 0; k < (p.mix || 60); k++) {
      const x = b % n, y = (b / n) | 0;
      const nb = D4.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, c]) => a >= 0 && c >= 0 && a < n && c < n).map(([a, c]) => c * n + a).filter((q) => q !== prev);
      const q = nb[Math.floor(r() * nb.length)];
      [t[b], t[q]] = [t[q], t[b]]; prev = b; b = q;
    }
    if (t.every((v, i) => v === i)) { const q = b - 1 >= 0 && (b % n) ? b - 1 : b + 1; [t[b], t[q]] = [t[q], t[b]]; }
    return { t };
  },
  acts: (s, p) => s.t.map((_, i) => 't' + i),
  apply(s, a, p) {
    const n = p.n, i = +a.slice(1), b = s.t.indexOf(n * n - 1);
    const ok = Math.abs((i % n) - (b % n)) + Math.abs(((i / n) | 0) - ((b / n) | 0)) === 1;
    if (!ok) return { s };
    s = cp(s); [s.t[i], s.t[b]] = [s.t[b], s.t[i]];
    return { s };
  },
  done: (s) => s.t.every((v, i) => v === i)
};

// ───── 거울로 빛 보내기 ─────
// p.w, p.h, p.src: [x, y, 방향], p.goal: [x, y], p.m: [[x, y, 처음 기울기 0='/' 1='\\']], p.wall: [[x, y]], p.fix: 돌릴 수 없는 거울
export function beam(p, r) {
  let [x, y, d] = p.src; const path = [[x, y]], seen = new Set();
  const mi = new Map(p.m.map(([a, b], i) => [a + ',' + b, i]));
  const fx = new Map((p.fix || []).map(([a, b, k]) => [a + ',' + b, k]));
  const wl = new Set((p.wall || []).map(([a, b]) => a + ',' + b));
  for (let k = 0; k < 200; k++) {
    x += D4[d][0]; y += D4[d][1];
    if (x < 0 || y < 0 || x >= p.w || y >= p.h) { path.push([x, y]); return { path, hit: false }; }
    path.push([x, y]);
    const key = x + ',' + y;
    if (x === p.goal[0] && y === p.goal[1]) return { path, hit: true };
    if (wl.has(key)) return { path, hit: false };
    const m = mi.has(key) ? r[mi.get(key)] : fx.has(key) ? fx.get(key) : -1;
    if (m === 0) d = [1, 0, 3, 2][d]; // '/'
    else if (m === 1) d = [3, 2, 1, 0][d]; // '\'
    const sk = key + ',' + d; if (seen.has(sk)) return { path, hit: false }; seen.add(sk);
  }
  return { path, hit: false };
}
P.mirror = {
  init: (p) => ({ r: p.m.map((m) => m[2]) }),
  acts: (s, p) => p.m.map((_, i) => 'm' + i),
  apply(s, a) { s = cp(s); const i = +a.slice(1); s.r[i] ^= 1; return { s }; },
  done: (s, p) => beam(p, s.r).hit
};

// ───── 저울 ─────
// p.obj: 왼쪽에 놓인 물건의 무게(화면에는 안 보임), p.w: 추 무게들. 추는 꺼냄/왼쪽/오른쪽. '달기'를 누르면 맞는지 본다
P.scale = {
  init: (p) => ({ pos: p.w.map(() => 0), open: 0 }),
  acts: (s, p) => [...p.w.map((_, i) => 't' + i), 'ok'],
  apply(s, a, p) {
    s = cp(s);
    if (a === 'ok') { const ok = P.scale.diff(s, p) === 0; if (ok) s.open = 1; return { s, ok, bad: !ok }; }
    const i = +a.slice(1); s.pos[i] = (s.pos[i] + 1) % 3; return { s };
  },
  diff: (s, p) => p.obj + p.w.reduce((t, w, i) => t + (s.pos[i] === 1 ? w : s.pos[i] === 2 ? -w : 0), 0),
  done: (s) => !!s.open
};

// ───── 시계 바늘 ─────  p.a: [시, 분], 분은 5분씩
P.clock = {
  init: (p) => ({ h: p.h0 || 12, m: p.m0 || 0, open: 0 }),
  acts: () => ['h+', 'h-', 'm+', 'm-', 'ok'],
  apply(s, a, p) {
    s = cp(s);
    if (a === 'h+') s.h = s.h % 12 + 1; else if (a === 'h-') s.h = (s.h + 10) % 12 + 1;
    else if (a === 'm+') s.m = (s.m + 5) % 60; else if (a === 'm-') s.m = (s.m + 55) % 60;
    else { const ok = s.h === p.a[0] && s.m === p.a[1]; if (ok) s.open = 1; return { s, ok, bad: !ok }; }
    return { s };
  },
  done: (s) => !!s.open,
  solve: (p) => [...Array((p.a[0] - (p.h0 || 12) + 12) % 12).fill('h+'), ...Array(((p.a[1] - (p.m0 || 0) + 60) % 60) / 5).fill('m+'), 'ok']
};

// ───── 관 잇기 (회로·시럽 관) ─────
// p.w, p.h, p.t: 칸마다 [모양, 정답 회전], 모양 I L T X . (빈칸) / p.src: [x, y, 들어오는 쪽], p.sinks: [[x, y, 나가는 쪽]], p.seed
const SHAPE = { I: [1, 0, 1, 0], L: [1, 1, 0, 0], T: [1, 1, 0, 1], X: [1, 1, 1, 1], '.': [0, 0, 0, 0] };
export function pipeOpen(shape, r) { const b = SHAPE[shape]; return [0, 1, 2, 3].map((d) => b[(d - r + 4) % 4]); }
export function pipeFlow(p, r) {
  const on = new Set(), q = [];
  const [sx, sy, sd] = p.src; const i0 = sy * p.w + sx;
  if (!pipeOpen(p.t[i0][0], r[i0])[sd]) return on;
  on.add(i0); q.push(i0);
  while (q.length) {
    const i = q.pop(), x = i % p.w, y = (i / p.w) | 0, o = pipeOpen(p.t[i][0], r[i]);
    for (let d = 0; d < 4; d++) {
      if (!o[d]) continue;
      const nx = x + D4[d][0], ny = y + D4[d][1];
      if (nx < 0 || ny < 0 || nx >= p.w || ny >= p.h) continue;
      const j = ny * p.w + nx;
      if (on.has(j) || !pipeOpen(p.t[j][0], r[j])[(d + 2) % 4]) continue;
      on.add(j); q.push(j);
    }
  }
  return on;
}
P.pipe = {
  init(p) { const r = rng(p.seed || 3); return { r: p.t.map(([sh, a]) => sh === '.' || sh === 'X' ? a : (a + 1 + Math.floor(r() * 3)) % 4) }; },
  acts: (s, p) => p.t.map((t, i) => t[0] === '.' || t[0] === 'X' || t[2] ? null : 'r' + i).filter(Boolean),
  apply(s, a) { s = cp(s); const i = +a.slice(1); s.r[i] = (s.r[i] + 1) % 4; return { s }; },
  done(s, p) {
    const on = pipeFlow(p, s.r);
    return p.sinks.every(([x, y, d]) => { const i = y * p.w + x; return on.has(i) && pipeOpen(p.t[i][0], s.r[i])[d]; });
  },
  solve: (p) => p.t.flatMap(([sh, a], i) => sh === '.' || sh === 'X' ? [] : Array((a - P.pipe.init(p).r[i] + 4) % 4).fill('r' + i))
};

// ───── 불 켜기 (누르면 자기와 이웃이 바뀜) ─────
// p.n, p.press: 섞을 때 누른 칸들 (모두 켜진 상태에서)
P.lights = {
  init(p) { let on = Array(p.n * p.n).fill(1); for (const i of p.press) on = P.lights.flip(on, i, p.n); return { on }; },
  flip(on, i, n) { on = [...on]; const x = i % n, y = (i / n) | 0; for (const [dx, dy] of [[0, 0], ...D4]) { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < n && b < n) on[b * n + a] ^= 1; } return on; },
  acts: (s, p) => s.on.map((_, i) => 'p' + i),
  apply(s, a, p) { return { s: { on: P.lights.flip(s.on, +a.slice(1), p.n) } }; },
  done: (s) => s.on.every(Boolean),
  solve: (p) => p.press.map((i) => 'p' + i)
};

// ───── 돌아가는 고리 (나침반·별자리판) ─────
// p.rings: 고리마다 기호 목록, p.a: 맨 위에 와야 할 기호, p.start: 처음 돌아간 칸
P.rings = {
  init: (p) => ({ o: [...p.start], open: 0 }),
  acts: (s, p) => [...p.rings.flatMap((_, i) => ['l' + i, 'r' + i]), 'ok'],
  apply(s, a, p) {
    s = cp(s);
    if (a === 'ok') { const ok = p.rings.every((r, i) => r[s.o[i]] === p.a[i]); if (ok) s.open = 1; return { s, ok, bad: !ok }; }
    const i = +a.slice(1), n = p.rings[i].length;
    s.o[i] = (s.o[i] + (a[0] === 'r' ? 1 : n - 1)) % n;
    return { s };
  },
  done: (s) => !!s.open,
  solve: (p) => p.rings.flatMap((r, i) => Array((r.indexOf(p.a[i]) - p.start[i] + r.length) % r.length).fill('r' + i)).concat('ok')
};

// ───── 순서 맞추기 (책·사진·찢어진 쪽지) ─────
// p.items: 물건 id들, p.a: 정답 순서, p.start: 처음 순서. 두 개를 차례로 누르면 자리를 바꾼다
P.order = {
  init: (p) => ({ o: [...p.start], sel: -1 }),
  acts: (s, p) => { const r = []; for (let i = 0; i < p.items.length; i++) for (let j = i + 1; j < p.items.length; j++) r.push('w' + i + '-' + j); return r; },
  apply(s, a) {
    s = cp(s);
    if (a[0] === 'w') { const [i, j] = a.slice(1).split('-').map(Number); [s.o[i], s.o[j]] = [s.o[j], s.o[i]]; s.sel = -1; return { s }; }
    const i = +a.slice(1);
    if (s.sel < 0) s.sel = i; else { if (s.sel !== i) [s.o[i], s.o[s.sel]] = [s.o[s.sel], s.o[i]]; s.sel = -1; }
    return { s };
  },
  done: (s, p) => eq(s.o, p.a)
};

// ───── 찢어진 지도 맞추기 (자리 바꾸기 + 돌리기) ─────
// p.n (2 또는 3), p.start: { p: 칸마다 조각 번호, r: 조각마다 회전 }
P.map = {
  init: (p) => ({ p: [...p.start.p], r: [...p.start.r], sel: -1 }),
  acts(s, p) { const n = p.n * p.n, r = []; for (let i = 0; i < n; i++) { r.push('r' + i); for (let j = i + 1; j < n; j++) r.push('w' + i + '-' + j); } return r; },
  apply(s, a) {
    s = cp(s);
    if (a[0] === 'w') { const [i, j] = a.slice(1).split('-').map(Number); [s.p[i], s.p[j]] = [s.p[j], s.p[i]]; s.sel = -1; return { s }; }
    if (a[0] === 'r') { const i = +a.slice(1); s.r[s.p[i]] = (s.r[s.p[i]] + 1) % 4; return { s }; }
    const i = +a.slice(1);
    if (s.sel < 0) s.sel = i; else if (s.sel === i) { s.r[s.p[i]] = (s.r[s.p[i]] + 1) % 4; s.sel = -1; } else { [s.p[i], s.p[s.sel]] = [s.p[s.sel], s.p[i]]; s.sel = -1; }
    return { s };
  },
  done: (s) => s.p.every((v, i) => v === i) && s.r.every((v) => v === 0),
  solve(p) {
    const s = P.map.init(p), out = [];
    for (let i = 0; i < s.p.length; i++) { const j = s.p.indexOf(i); if (j !== i) { out.push('w' + Math.min(i, j) + '-' + Math.max(i, j)); [s.p[i], s.p[j]] = [s.p[j], s.p[i]]; } }
    s.r.forEach((r, k) => { for (let t = r; t % 4; t++) out.push('r' + s.p.indexOf(k)); });
    return out;
  }
};

// ───── 그림자 맞추기 (오려 낸 그림 돌리고 뒤집기) ─────
// p.pieces: 조각 모양 id들, p.a: [[회전(0~3), 뒤집기(0/1)]], p.start
P.shadow = {
  init: (p) => ({ v: p.start.map((x) => [...x]), open: 0 }),
  acts: (s, p) => p.pieces.flatMap((_, i) => ['r' + i, 'f' + i]),
  apply(s, a) {
    s = cp(s); const i = +a.slice(1);
    if (a[0] === 'r') s.v[i][0] = (s.v[i][0] + 1) % 4; else { s.v[i][1] ^= 1; }
    return { s };
  },
  // 모양이 대칭이면 같은 그림자가 되는 경우도 맞음 (pieceCells로 비교)
  done: (s, p) => p.pieces.every((id, i) => sameCells(pieceCells(id, s.v[i]), pieceCells(id, p.a[i])))
};
// 그림자 조각: 5×5 칸 그림 (1 = 그림자)
export const PIECES = {
  fox: ['1...1', '11.11', '11111', '.111.', '..1..'],
  rabbit: ['.1.1.', '.1.1.', '.111.', '11111', '.111.'],
  bird: ['..11.', '.1111', '1111.', '..1..', '..11.'],
  teapot: ['..1..', '.111.', '11111', '11111', '.111.'],
  key: ['111..', '1.1..', '11111', '...1.', '...11'],
  boot: ['.11..', '.11..', '.11..', '.1111', '11111']
};
export function pieceCells(id, [r, f]) {
  let g = PIECES[id].map((row) => row.split('').map((c) => c === '1'));
  if (f) g = g.map((row) => [...row].reverse());
  for (let k = 0; k < r; k++) g = g[0].map((_, x) => g.map((row) => row[x]).reverse());
  return g;
}
function sameCells(a, b) { return a.every((row, y) => row.every((v, x) => v === b[y][x])); }

// ───── 톱니바퀴 ─────
// p.pegs: [{x, y}] (0 = 모터, 마지막 = 바늘), p.fixed: {번호: 크기}, p.sizes: 고를 수 있는 반지름, p.dir: 바늘이 돌아야 할 방향(1 시계, -1 반대)
export function gearSpin(p, g) {
  const n = p.pegs.length, rad = (i) => (p.fixed[i] != null ? p.fixed[i] : g[i] < 0 ? 0 : p.sizes[g[i]]);
  const spin = Array(n).fill(0); spin[0] = 1; const q = [0];
  const jam = [];
  while (q.length) {
    const i = q.shift();
    for (let j = 0; j < n; j++) {
      if (j === i || !rad(i) || !rad(j)) continue;
      const d = Math.hypot(p.pegs[i].x - p.pegs[j].x, p.pegs[i].y - p.pegs[j].y), r = rad(i) + rad(j);
      if (d < r - 1.5) { jam.push([i, j]); continue; }
      if (Math.abs(d - r) > 1.5) continue;
      if (!spin[j]) { spin[j] = -spin[i]; q.push(j); } else if (spin[j] === spin[i]) jam.push([i, j]);
    }
  }
  return { spin, jam, rad };
}
P.gears = {
  init: (p) => ({ g: p.pegs.map((_, i) => (p.fixed[i] != null ? -2 : -1)) }),
  acts: (s, p) => p.pegs.map((_, i) => (p.fixed[i] != null ? null : 'g' + i)).filter(Boolean),
  apply(s, a, p) { s = cp(s); const i = +a.slice(1); s.g[i] = s.g[i] + 1 >= p.sizes.length ? -1 : s.g[i] + 1; return { s }; },
  done(s, p) { const r = gearSpin(p, s.g); return !r.jam.length && r.spin[p.pegs.length - 1] === p.dir; }
};

// ───── 물 나누기 (주전자) ─────  p.cap, p.start, p.goal (같아야 할 양들)
P.jug = {
  init: (p) => ({ v: [...p.start] }),
  acts: (s, p) => { const r = []; for (let i = 0; i < p.cap.length; i++) for (let j = 0; j < p.cap.length; j++) if (i !== j) r.push('p' + i + j); return r; },
  apply(s, a, p) {
    s = cp(s); const i = +a[1], j = +a[2], k = Math.min(s.v[i], p.cap[j] - s.v[j]);
    s.v[i] -= k; s.v[j] += k; return { s };
  },
  done: (s, p) => eq(s.v, p.goal)
};

// ───── 별자리 잇기 ─────  p.pts, p.a: 이어야 할 선 [[i, j]]
const ek = (i, j) => (i < j ? i + '-' + j : j + '-' + i);
P.stars = {
  init: () => ({ e: [], sel: -1 }),
  acts: (s, p) => p.a.map(([i, j]) => 'e' + ek(i, j)),
  apply(s, a) {
    s = cp(s);
    if (a[0] === 'e') { const k = a.slice(1); s.e = s.e.includes(k) ? s.e.filter((x) => x !== k) : [...s.e, k]; return { s }; }
    if (a === 'clear') { s.e = []; s.sel = -1; return { s }; }
    const i = +a.slice(1);
    if (s.sel < 0) s.sel = i; else { if (s.sel !== i) { const k = ek(s.sel, i); s.e = s.e.includes(k) ? s.e.filter((x) => x !== k) : [...s.e, k]; } s.sel = -1; }
    return { s };
  },
  done: (s, p) => s.e.length === p.a.length && p.a.every(([i, j]) => s.e.includes(ek(i, j)))
};

// ───── 징검다리 (정해진 기호 순서대로 밟기) ─────
// p.g: 줄 글자들(기호 한 글자씩), p.start: [x, y], p.goal: [x, y], p.seq: 밟을 기호 차례 (되풀이)
P.path = {
  init: (p) => ({ x: p.start[0], y: p.start[1], k: 0, open: 0 }),
  acts: () => ['U', 'R', 'D', 'L'],
  apply(s, a, p) {
    const d = 'URDL'.indexOf(a), x = s.x + D4[d][0], y = s.y + D4[d][1];
    if (y < 0 || y >= p.g.length || x < 0 || x >= p.g[0].length) return { s };
    s = cp(s);
    if (x === p.goal[0] && y === p.goal[1]) { s.x = x; s.y = y; s.open = 1; return { s, ok: true }; }
    if (p.g[y][x] !== p.seq[s.k % p.seq.length]) return { s: P.path.init(p), bad: true, fell: [x, y] };
    s.x = x; s.y = y; s.k++; return { s };
  },
  done: (s) => !!s.open
};

// ───── 4×4 상자 채우기 (줄마다 다른 맛) ─────
// p.n, p.given: { 칸: 값 }, p.sol: 정답 (검사기가 하나뿐인지 확인)
P.latin = {
  init: (p) => ({ v: [...Array(p.n * p.n).keys()].map((i) => (p.given[i] != null ? p.given[i] : -1)) }),
  acts: (s, p) => s.v.map((_, i) => (p.given[i] != null ? null : 'c' + i)).filter(Boolean),
  apply(s, a, p) { s = cp(s); const i = +a.slice(1); s.v[i] = s.v[i] + 1 >= p.n ? -1 : s.v[i] + 1; return { s }; },
  done: (s, p) => eq(s.v, p.sol),
  count(p) { // 답의 수 (2에서 멈춤)
    const n = p.n, v = P.latin.init(p).v; let c = 0;
    const ok = (i, k) => { const x = i % n, y = (i / n) | 0; for (let t = 0; t < n; t++) if (v[y * n + t] === k || v[t * n + x] === k) return false; return true; };
    (function go(i) { if (c > 1) return; if (i === n * n) { c++; return; } if (v[i] >= 0) return go(i + 1); for (let k = 0; k < n; k++) if (ok(i, k)) { v[i] = k; go(i + 1); v[i] = -1; } })(0);
    return c;
  },
  solve: (p) => p.sol.flatMap((k, i) => (p.given[i] != null ? [] : Array(k + 1).fill('c' + i)))
};

// ───── 물감 섞기 ─────  p.a: [빨강, 노랑, 파랑] 방울 수, p.max
P.mix = {
  init: () => ({ c: [0, 0, 0], open: 0 }),
  acts: () => ['c0', 'c1', 'c2', 'x', 'ok'],
  apply(s, a, p) {
    s = cp(s);
    if (a === 'x') s.c = [0, 0, 0];
    else if (a === 'ok') { const ok = eq(s.c, p.a); if (ok) s.open = 1; else s.c = [0, 0, 0]; return { s, ok, bad: !ok }; }
    else { const i = +a[1]; if (s.c[i] < (p.max || 5)) s.c[i]++; }
    return { s };
  },
  done: (s) => !!s.open,
  solve: (p) => [...p.a.flatMap((k, i) => Array(k).fill('c' + i)), 'ok']
};

// ───── 레버 (위/아래) ─────  p.n, p.a: 0/1
P.switches = {
  init: (p) => ({ b: Array(p.n).fill(0), open: 0 }),
  acts: (s, p) => [...[...Array(p.n).keys()].map((i) => 't' + i), 'ok'],
  apply(s, a, p) {
    s = cp(s);
    if (a === 'ok') { const ok = eq(s.b, p.a); if (ok) s.open = 1; return { s, ok, bad: !ok }; }
    s.b[+a.slice(1)] ^= 1; return { s };
  },
  done: (s) => !!s.open,
  solve: (p) => [...p.a.flatMap((v, i) => (v ? ['t' + i] : [])), 'ok']
};

// ───── 구멍 뚫린 카드 겹치기 ─────
// p.g: 글자판 줄들, p.holes: 카드 구멍 [[x, y]], p.cw, p.ch: 카드 크기, p.a: 정답 [dx, dy] (별표끼리 맞는 자리)
P.overlay = {
  init: (p) => ({ x: 0, y: 0 }),
  acts: () => ['U', 'R', 'D', 'L'],
  apply(s, a, p) {
    const d = 'URDL'.indexOf(a), x = s.x + D4[d][0], y = s.y + D4[d][1];
    if (x < 0 || y < 0 || x + p.cw > p.g[0].length || y + p.ch > p.g.length) return { s };
    return { s: { x, y } };
  },
  done: (s, p) => s.x === p.a[0] && s.y === p.a[1],
  read: (s, p) => [...p.holes].sort((a, b) => a[1] - b[1] || a[0] - b[0]).map(([hx, hy]) => p.g[s.y + hy][s.x + hx]).join('')
};

// ───── 지도에서 한 칸 고르기 ─────  p.w, p.h, p.a: [x, y]
P.coord = {
  init: () => ({ sel: -1, open: 0 }),
  acts: (s, p) => [...Array(p.w * p.h).keys()].map((i) => 'c' + i),
  apply(s, a, p) {
    const i = +a.slice(1), ok = i === p.a[1] * p.w + p.a[0];
    return { s: { sel: i, open: ok ? 1 : 0 }, ok, bad: !ok };
  },
  done: (s) => !!s.open
};

// ───── 조각 돌리기 (스테인드글라스) ─────  p.n, p.start: 칸마다 회전
P.rotate = {
  init: (p) => ({ r: [...p.start] }),
  acts: (s) => s.r.map((_, i) => 'r' + i),
  apply(s, a) { s = cp(s); const i = +a.slice(1); s.r[i] = (s.r[i] + 1) % 4; return { s }; },
  done: (s) => s.r.every((v) => v === 0)
};

// ───── 금고 다이얼 (오른쪽 → 왼쪽 → 오른쪽) ─────
// p.n: 눈금 수, p.a: 세 숫자. 돌리는 방향을 바꾸는 순간 그 숫자가 들어간다
P.safe = {
  init: () => ({ pos: 0, dir: 0, e: [], open: 0 }),
  acts: () => ['R', 'L', 'ok'],
  apply(s, a, p) {
    s = cp(s);
    if (a === 'x') return { s: P.safe.init(p) };
    if (a === 'ok') {
      const e = [...s.e, [s.pos, s.dir]].slice(-3), ok = e.length === 3 && e.every(([v, d], i) => v === p.a[i] && d === [1, -1, 1][i]);
      if (ok) { s.open = 1; return { s, ok }; }
      return { s: P.safe.init(p), bad: true };
    }
    const d = a === 'R' ? 1 : -1;
    if (s.dir && d !== s.dir) s.e.push([s.pos, s.dir]);
    s.dir = d; s.pos = (s.pos + d + p.n) % p.n;
    if (s.e.length > 3) s.e = s.e.slice(-3);
    return { s };
  },
  done: (s) => !!s.open,
  solve: (p) => { const [a, b, c] = p.a, n = p.n; return [...Array(a + n).fill('R'), ...Array((a - b + n) % n || n).fill('L'), ...Array((c - b + n) % n || n).fill('R'), 'ok']; }
};

// ───── 강 건너기 (썰매에 하나씩) ─────
// p.who: 태울 것들, p.bad: 같이 두면 안 되는 짝 [[i, j]] (코코가 없는 쪽에서)
P.river = {
  init: (p) => ({ at: p.who.map(() => 0), me: 0 }),
  acts: (s, p) => ['c', ...p.who.map((_, i) => 'c' + i)],
  apply(s, a, p) {
    s = cp(s);
    if (a.length > 1) { const i = +a.slice(1); if (s.at[i] !== s.me) return { s }; s.at[i] = 1 - s.me; }
    s.me = 1 - s.me;
    const left = 1 - s.me, pair = p.bad.find(([i, j]) => s.at[i] === left && s.at[j] === left);
    if (pair) return { s: P.river.init(p), bad: true, pair };
    return { s };
  },
  done: (s) => s.me === 1 && s.at.every((v) => v === 1)
};

// ───── 케이크 탑 옮기기 (하노이) ─────  p.n
P.hanoi = {
  init: (p) => ({ t: [[...Array(p.n).keys()].map((i) => p.n - i), [], []], sel: -1 }),
  acts: () => ['m01', 'm02', 'm10', 'm12', 'm20', 'm21'],
  apply(s, a) {
    s = cp(s);
    if (a[0] === 'm') {
      const i = +a[1], j = +a[2], A = s.t[i], B = s.t[j];
      if (!A.length || (B.length && B[B.length - 1] < A[A.length - 1])) return { s, bad: A.length > 0 };
      B.push(A.pop()); s.sel = -1; return { s };
    }
    const i = +a.slice(1);
    if (s.sel < 0) { if (s.t[i].length) s.sel = i; return { s }; }
    const from = s.sel; s.sel = -1;
    if (from === i) return { s };
    return P.hanoi.apply(s, 'm' + from + i);
  },
  done: (s, p) => s.t[2].length === p.n
};

// ───── 거울 그림 (왼쪽 그림을 오른쪽에 뒤집어 칠하기) ─────
// p.w (짝수), p.h, p.left: 줄마다 왼쪽 절반 '1'/'.', p.given: 오른쪽에 미리 칠해진 칸
P.symmetry = {
  init: (p) => ({ on: Array((p.w / 2) * p.h).fill(0).map((_, i) => (p.given || []).includes(i) ? 1 : 0) }),
  acts: (s) => s.on.map((_, i) => 't' + i),
  apply(s, a) { s = cp(s); s.on[+a.slice(1)] ^= 1; return { s }; },
  want: (p) => p.left.flatMap((row) => row.split('').reverse().map((c) => (c === '1' ? 1 : 0))),
  done: (s, p) => eq(s.on, P.symmetry.want(p)),
  solve: (p) => { const w = P.symmetry.want(p), s0 = P.symmetry.init(p).on; return w.flatMap((v, i) => (v !== s0[i] ? ['t' + i] : [])); }
};

// ───── 선로 바꾸기 ─────
// p.sw: 바꿀 수 있는 선로 수, p.link: { 선로: [같이 바뀌는 선로] }, p.route(b) → 도착 승강장, p.a: 가야 할 승강장
P.track = {
  init: (p) => ({ b: Array(p.sw).fill(0).map((_, i) => (p.b0 ? p.b0[i] : 0)), open: 0 }),
  acts: (s, p) => [...[...Array(p.sw).keys()].map((i) => 't' + i), 'go'],
  apply(s, a, p) {
    s = cp(s);
    if (a === 'go') { const ok = TRACKS[p.map].route(s.b) === p.a; if (ok) s.open = 1; return { s, ok, bad: !ok }; }
    const i = +a.slice(1); for (const k of [i, ...((p.link || {})[i] || [])]) s.b[k] ^= 1;
    return { s };
  },
  done: (s) => !!s.open
};
// 선로 모양: 갈림길마다 [왼쪽으로 가면, 오른쪽으로 가면] (숫자면 다음 갈림길, 'P1'처럼 글자면 승강장)
export const TRACKS = {
  night: {
    // 0 → (1 | 2), 1 → (P1 | 3), 2 → (3 | P4), 3 → (P2 | P3)
    next: [[1, 2], ['P1', 3], [3, 'P4'], ['P2', 'P3']],
    route(b) { let at = 0; for (let k = 0; k < 8; k++) { const n = TRACKS.night.next[at][b[at]]; if (typeof n === 'string') return n; at = n; } return null; }
  }
};

// ───── 거울 쌍둥이 (왼쪽 코코와 거울 속 코코가 반대로 움직임) ─────
// p.L, p.R: 줄 글자들 ('#' 벽, '.' 길, 'S' 시작, 'G' 도착). 왼쪽을 누르면 거울 속은 오른쪽으로
function findCh(g, ch) { for (let y = 0; y < g.length; y++) { const x = g[y].indexOf(ch); if (x >= 0) return [x, y]; } return null; }
P.twin = {
  init: (p) => ({ a: findCh(p.L, 'S'), b: findCh(p.R, 'S'), open: 0 }),
  acts: () => ['U', 'R', 'D', 'L'],
  apply(s, a, p) {
    const d = 'URDL'.indexOf(a), md = [0, 3, 2, 1][d];
    const mv = (g, [x, y], dd) => { const nx = x + D4[dd][0], ny = y + D4[dd][1]; return ny < 0 || ny >= g.length || nx < 0 || nx >= g[0].length || g[ny][nx] === '#' ? [x, y] : [nx, ny]; };
    s = cp(s); s.a = mv(p.L, s.a, d); s.b = mv(p.R, s.b, md);
    if (p.L[s.a[1]][s.a[0]] === 'G' && p.R[s.b[1]][s.b[0]] === 'G') { s.open = 1; return { s, ok: true }; }
    return { s };
  },
  done: (s) => !!s.open
};

// 너비 우선으로 퍼즐을 풀어 본다 (검사기용). 찾으면 행동 목록, 못 찾으면 null
export function bfs(type, p, limit = 400000) {
  const T = P[type], s0 = T.init(p);
  if (T.done(s0, p)) return { already: true, path: [] };
  const key = (s) => JSON.stringify(s), seen = new Map([[key(s0), null]]), q = [s0];
  let qi = 0;
  while (qi < q.length && seen.size < limit) {
    const s = q[qi++];
    for (const a of T.acts(s, p)) {
      const r = T.apply(s, a, p), k = key(r.s);
      if (seen.has(k)) continue;
      seen.set(k, [key(s), a]);
      if (T.done(r.s, p)) {
        const path = []; let c = k;
        while (seen.get(c)) { const [pk, act] = seen.get(c); path.unshift(act); c = pk; }
        return { path };
      }
      q.push(r.s);
    }
  }
  return null;
}
// solve()가 있으면 그것을 따라 해 보고, 없으면 너비 우선
export function check(type, p) {
  const T = P[type];
  if (!T) return { ok: false, why: '없는 퍼즐 종류 ' + type };
  if (T.solve) {
    let s = T.init(p);
    for (const a of T.solve(p)) s = T.apply(s, a, p).s;
    if (T.done(s, p)) return { ok: true, n: T.solve(p).length };
  }
  const r = bfs(type, p);
  if (!r) return { ok: false, why: '풀 수 없음' };
  if (r.already) return { ok: false, why: '처음부터 풀려 있음' };
  return { ok: true, n: r.path.length };
}
