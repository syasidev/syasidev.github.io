// 케모미미 방 탈출: 장치(퍼즐) 규칙. 화면과 상관없는 계산만 (노드에서 돌아감)
// 장치마다 init(p) → 상태, act(상태, p, 누른 것), won(상태, p). act가 'bad'를 돌려주면 틀린 답이라 처음으로 돌아간 것
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const D = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 북 동 남 서

const seq = {
  init: () => ({ in: [] }),
  act(s, p, m) { s.in.push(m); if (s.in.length >= p.a.length && !same(s.in, p.a)) { s.in = []; return 'bad'; } },
  won: (s, p) => same(s.in, p.a)
};

// 수로·전선: 칸은 16진수 한 글자(북1 동2 남4 서8)로 적은 정답 모양, 시작할 때 돌려 둔다
export const spin = (b, r) => { for (let i = 0; i < (r & 3); i++) b = ((b << 1) & 15) | (b >> 3); return b; };
export function flow(s, p) {
  const w = p.g[0].length, h = p.g.length, on = new Set(), bit = (i) => spin(parseInt(p.g[(i / w) | 0][i % w], 16) || 0, s.r[i]);
  const start = p.src * w;
  if (!(bit(start) & 8)) return { on, end: false };
  const q = [start]; on.add(start);
  while (q.length) {
    const i = q.pop(), x = i % w, y = (i / w) | 0;
    for (let d = 0; d < 4; d++) {
      const a = x + D[d][0], b = y + D[d][1], j = b * w + a;
      if (a < 0 || b < 0 || a >= w || b >= h || on.has(j)) continue;
      if ((bit(i) >> d & 1) && (bit(j) >> ((d + 2) & 3) & 1)) { on.add(j); q.push(j); }
    }
  }
  const e = p.dst * w + w - 1;
  return { on, end: on.has(e) && !!(bit(e) & 2) };
}

// 거울: 빛줄기를 따라간다. '/'와 '\' 칸은 누르면 뒤집힌다
export function beam(s, p) {
  const w = p.g[0].length, h = p.g.length, pts = [];
  let x = -1, y = p.src, d = 1;
  for (let n = 0; n < 80; n++) {
    x += D[d][0]; y += D[d][1]; pts.push([x, y]);
    if (x < 0 || y < 0 || x >= w || y >= h) return { pts, hit: false };
    const c = s.g[y * w + x];
    if (c === '*') return { pts, hit: true };
    if (c === '#') return { pts, hit: false };
    if (c === '/') d = [1, 0, 3, 2][d];
    if (c === '\\') d = [3, 2, 1, 0][d];
  }
  return { pts, hit: false };
}
export const GEAR_R = [18, 27, 36];

export const L = {
  dial: {
    init: (p) => ({ v: p.a.map(() => 0) }),
    act(s, p, [i, d]) { const n = p.set.length; s.v[i] = (s.v[i] + d + n) % n; },
    won: (s, p) => same(s.v, p.a)
  },
  seq, simon: seq,
  pick: { init: () => ({ v: -1 }), act(s, p, m) { s.v = m; if (m !== p.a) return 'bad'; }, won: (s, p) => s.v === p.a },
  // near: 누르면 이웃 칸도 같이 바뀜(모두 켜기). 아니면 a 모양 맞추기
  toggle: {
    init: (p) => ({ v: p.s.slice() }),
    act(s, p, i) {
      const f = (j) => { s.v[j] ^= 1; }; f(i);
      if (p.near) { const w = p.w, x = i % w; if (x) f(i - 1); if (x < w - 1) f(i + 1); if (i >= w) f(i - w); if (i + w < s.v.length) f(i + w); }
    },
    won: (s, p) => (p.near ? s.v.every((v) => v) : same(s.v, p.a))
  },
  slide: {
    init: (p) => ({ v: p.s.slice() }),
    act(s, p, i) { const b = s.v.indexOf(8), dx = Math.abs(i % 3 - b % 3), dy = Math.abs(((i / 3) | 0) - ((b / 3) | 0)); if (dx + dy === 1) { s.v[b] = s.v[i]; s.v[i] = 8; } },
    won: (s) => s.v.every((v, i) => v === i)
  },
  pipe: {
    init: (p) => ({ r: [...p.g.join('')].map((c, i) => (c === '0' ? 0 : (i * 7 + (i >> 1) * 5 + 1 + (p.seed || 0)) & 3)) }),
    act(s, p, i) { s.r[i] = (s.r[i] + 1) & 3; },
    won: (s, p) => flow(s, p).end
  },
  jugs: {
    init: () => ({ a: 0, b: 0 }),
    act(s, p, m) {
      const [A, B] = p.cap;
      if (m === 'fa') s.a = A; if (m === 'fb') s.b = B; if (m === 'ea') s.a = 0; if (m === 'eb') s.b = 0;
      if (m === 'ab') { const k = Math.min(s.a, B - s.b); s.a -= k; s.b += k; }
      if (m === 'ba') { const k = Math.min(s.b, A - s.a); s.b -= k; s.a += k; }
    },
    won: (s, p) => s.a === p.a
  },
  hanoi: {
    init: (p) => ({ p: [Array.from({ length: p.n }, (_, i) => p.n - i), [], []], s: -1 }),
    act(s, p, m) {
      if (s.s < 0) { if (s.p[m].length) s.s = m; return; }
      const a = s.p[s.s], b = s.p[m], from = s.s; s.s = -1;
      if (m === from) return;
      if (b.length && b[b.length - 1] < a[a.length - 1]) return 'no';
      b.push(a.pop());
    },
    won: (s, p) => s.p[2].length === p.n
  },
  clock: {
    init: (p) => ({ h: p.s[0], m: p.s[1] }),
    act(s, p, [k, d]) { if (k === 'h') s.h = (s.h + d + 12) % 12; else s.m = (s.m + d + 60) % 60; },
    won: (s, p) => s.h === p.a[0] % 12 && s.m === p.a[1]
  },
  weigh: {
    init: (p) => ({ v: p.w.map(() => 0) }),
    act(s, p, i) { s.v[i] ^= 1; },
    sum: (s, p) => p.w.reduce((a, w, i) => a + w * s.v[i], 0),
    won: (s, p) => L.weigh.sum(s, p) === p.a
  },
  mirror: {
    init: (p) => ({ g: [...p.g.join('')] }),
    act(s, p, i) { if (s.g[i] === '/') s.g[i] = '\\'; else if (s.g[i] === '\\') s.g[i] = '/'; },
    won: (s, p) => beam(s, p).hit
  },
  nono: {
    init: (p) => ({ v: Array(p.a.length * p.a[0].length).fill(0) }),
    act(s, p, i) { s.v[i] = (s.v[i] + 1) % 3; }, // 빈칸 → 칠함 → X
    won(s, p) { // 힌트 숫자가 모두 맞으면 된다
      const n = p.a.length, c = clues(p.a.map((r) => [...r].map((q) => +(q === '#')))), m = clues(Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => +(s.v[y * n + x] === 1))));
      return JSON.stringify(c) === JSON.stringify(m);
    }
  },
  order: {
    init: (p) => ({ o: p.s.slice(), s: -1 }),
    act(s, p, i) { if (s.s < 0) { s.s = i; return; } [s.o[s.s], s.o[i]] = [s.o[i], s.o[s.s]]; s.s = -1; },
    won: (s, p) => s.s < 0 && same(s.o, p.a)
  },
  dots: {
    init: () => ({ e: [], s: -1 }),
    act(s, p, i) {
      if (i === 'r') { s.e = []; s.s = -1; return; }
      if (s.s === i) { s.s = -1; return; }
      if (s.s >= 0) { const k = [s.s, i].sort((a, b) => a - b).join('-'), n = s.e.indexOf(k); if (n < 0) s.e.push(k); else s.e.splice(n, 1); }
      s.s = i;
    },
    won: (s, p) => same(s.e.slice().sort(), p.a.map((q) => q.slice().sort((a, b) => a - b).join('-')).sort())
  },
  gear: {
    init: (p) => ({ v: p.pos.map(() => 0) }),
    act(s, p, i) { s.v[i] = (s.v[i] + 1) % 3; },
    fit: (s, p, i) => Math.abs(Math.hypot(p.pos[i][0] - p.pos[i + 1][0], p.pos[i][1] - p.pos[i + 1][1]) - GEAR_R[s.v[i]] - GEAR_R[s.v[i + 1]]) < 2.5,
    won: (s, p) => p.pos.slice(1).every((_, i) => L.gear.fit(s, p, i))
  },
  stroke: {
    init: (p) => ({ v: [p.s] }),
    act(s, p, i) {
      if (i === 'r') { s.v = [p.s]; return; }
      const w = p.g[0].length, h = s.v[s.v.length - 1], k = s.v.indexOf(i);
      if (k >= 0) { s.v = s.v.slice(0, k + 1); return; }
      if (p.g[(i / w) | 0][i % w] === '.' && Math.abs(i % w - h % w) + Math.abs(((i / w) | 0) - ((h / w) | 0)) === 1) s.v.push(i);
    },
    won: (s, p) => s.v.length === [...p.g.join('')].filter((c) => c === '.').length
  }
};
export function clues(m) {
  const run = (a) => { const r = []; let n = 0; for (const v of [...a, 0]) { if (v) n++; else if (n) { r.push(n); n = 0; } } return r.length ? r : [0]; };
  return { r: m.map(run), c: m[0].map((_, x) => run(m.map((r) => r[x]))) };
}
