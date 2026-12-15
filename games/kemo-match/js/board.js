// 실시간 매치3 보드. 블록은 떨어지는 중에도 멈춘 칸끼리는 바꿀 수 있다.
export const N = 8;
const SWAP_T = 0.11;
export const CLEAR_T = 0.2;
const GRAV = 48;
const VMAX = 17;

let uid = 1;

export class Board {
  constructor() {
    this.g = new Array(N * N).fill(null);
    this.chain = 0;
    this.events = [];
    this.swaps = [];
    this.frozen = 0;
    this.lastSwap = null;
    this.dirty = false;
    this.shuffled = 0;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      let color;
      do { color = rnd(5); } while (
        (c >= 2 && this.colorAt(c - 1, r) === color && this.colorAt(c - 2, r) === color) ||
        (r >= 2 && this.colorAt(c, r - 1) === color && this.colorAt(c, r - 2) === color));
      this.put(this.mk(color, c, r, r), c, r);
    }
    if (!this.findMoves().length) this.shuffle();
  }

  mk(color, c, r, y) {
    return { id: uid++, color, kind: 'n', dir: 'h', c, r, y, vy: 0, clearT: 0, swap: null, pop: 0 };
  }
  get(c, r) { return c < 0 || r < 0 || c >= N || r >= N ? null : this.g[r * N + c]; }
  put(g, c, r) { this.g[r * N + c] = g; if (g) { g.c = c; g.r = r; } }
  colorAt(c, r) { const g = this.get(c, r); return g ? g.color : -1; }
  settled(g) { return !!g && g.clearT === 0 && !g.swap && g.y === g.r; }
  matchable(g) { return this.settled(g) && g.kind !== 'junk'; }
  mcolor(c, r) { const g = this.get(c, r); return this.matchable(g) ? g.color : -1; }

  busy() {
    if (this.swaps.length) return true;
    for (const g of this.g) if (!g || g.clearT > 0 || g.y !== g.r) return true;
    return false;
  }

  // ───────────── 매 프레임 ─────────────
  update(dt) {
    if (this.frozen > 0) this.frozen = Math.max(0, this.frozen - dt);
    for (const g of this.g) if (g && g.pop > 0) g.pop = Math.max(0, g.pop - dt);

    // 사라지는 블록
    for (let i = 0; i < this.g.length; i++) {
      const g = this.g[i];
      if (g && g.clearT > 0) {
        g.clearT -= dt;
        if (g.clearT <= 0) this.g[i] = null;
      }
    }

    // 바꾸기 애니메이션
    for (const s of this.swaps) {
      s.t += dt;
      if (s.t < SWAP_T) continue;
      s.done = true;
      s.a.swap = null; s.b.swap = null;
      if (s.revert) continue;
      if (this.runAt(s.a.c, s.a.r) || this.runAt(s.b.c, s.b.r)) this.dirty = true;
      else this.startSwap(s.a, s.b, true);
    }
    this.swaps = this.swaps.filter((s) => !s.done);

    // 중력: 빈칸으로 내려오고, 위에서 새 블록
    for (let c = 0; c < N; c++) {
      let w = N - 1;
      for (let r = N - 1; r >= 0; r--) {
        const g = this.get(c, r);
        if (!g) continue;
        if (g.clearT > 0 || g.swap) { w = r - 1; continue; }
        if (r !== w) { this.g[r * N + c] = null; this.put(g, c, w); }
        w--;
      }
      for (let r = w; r >= 0; r--) {
        const top = this.get(c, w + 1);
        const startY = Math.min(top ? top.y - 1 : -1, -1) - (w - r);
        this.put(this.mk(rnd(5), c, r, startY), c, r);
      }
    }

    // 떨어지기
    let landed = false;
    for (const g of this.g) {
      if (!g || g.y >= g.r) continue;
      g.vy = Math.min(VMAX, g.vy + GRAV * dt);
      g.y += g.vy * dt;
      if (g.y >= g.r) { g.y = g.r; g.vy = 0; landed = true; }
    }

    if (landed || this.dirty) { const fromSwap = this.dirty && !landed; this.dirty = false; this.resolve(fromSwap); }

    if (!this.busy()) {
      this.chain = 0;
      if (!this.findMoves().length) this.shuffle();
    }
  }

  // (c, r) 블록이 3개 이상 줄에 들어 있는지
  runAt(c, r) {
    const col = this.mcolor(c, r);
    if (col < 0) return false;
    let h = 1, v = 1;
    for (let x = c - 1; this.mcolor(x, r) === col; x--) h++;
    for (let x = c + 1; this.mcolor(x, r) === col; x++) h++;
    for (let y = r - 1; this.mcolor(c, y) === col; y--) v++;
    for (let y = r + 1; this.mcolor(c, y) === col; y++) v++;
    return h >= 3 || v >= 3;
  }

  // ───────────── 바꾸기 ─────────────
  canTouch(c, r) {
    return this.frozen <= 0 && this.matchable(this.get(c, r));
  }

  trySwap(c1, r1, c2, r2) {
    if (this.frozen > 0) return false;
    if (Math.abs(c1 - c2) + Math.abs(r1 - r2) !== 1) return false;
    const a = this.get(c1, r1), b = this.get(c2, r2);
    if (!this.matchable(a) || !this.matchable(b)) return false;
    if (a.kind === 'star' || b.kind === 'star') {
      const star = a.kind === 'star' ? a : b, other = star === a ? b : a;
      this.chain = 1;
      const cells = new Set([star.r * N + star.c]);
      const target = other.kind === 'star' ? -1 : other.color;
      for (const g of this.g) if (g && g.clearT === 0 && !g.swap && g.kind !== 'junk' && (target < 0 || g.color === target)) cells.add(g.r * N + g.c);
      this.clearGroup({ cells, color: other.color, maxLen: 5, size: cells.size, special: 'star' }, null);
      return true;
    }
    this.lastSwap = [c2, r2, c1, r1];
    this.startSwap(a, b, false);
    return true;
  }

  startSwap(a, b, revert) {
    const ac = a.c, ar = a.r, bc = b.c, br = b.r;
    this.put(a, bc, br); this.put(b, ac, ar);
    a.y = a.r; b.y = b.r;
    const s = { a, b, t: 0, revert, from: { a: [ac, ar], b: [bc, br] } };
    a.swap = s; b.swap = s;
    this.swaps.push(s);
  }

  // 그리기용 위치
  pos(g) {
    if (g.swap) {
      const s = g.swap, k = Math.min(1, s.t / SWAP_T);
      const [fc, fr] = g === s.a ? s.from.a : s.from.b;
      return [fc + (g.c - fc) * k, fr + (g.r - fr) * k];
    }
    return [g.c, g.y];
  }

  // ───────────── 매치 찾기 ─────────────
  resolve(fromSwap) {
    const runs = [];
    for (let r = 0; r < N; r++) {
      let c = 0;
      while (c < N) {
        const col = this.mcolor(c, r);
        let e = c + 1;
        if (col >= 0) while (e < N && this.mcolor(e, r) === col) e++;
        if (col >= 0 && e - c >= 3) runs.push({ cells: range(c, e).map((x) => r * N + x), h: true, len: e - c, color: col });
        c = e;
      }
    }
    for (let c = 0; c < N; c++) {
      let r = 0;
      while (r < N) {
        const col = this.mcolor(c, r);
        let e = r + 1;
        if (col >= 0) while (e < N && this.mcolor(c, e) === col) e++;
        if (col >= 0 && e - r >= 3) runs.push({ cells: range(r, e).map((y) => y * N + c), h: false, len: e - r, color: col });
        r = e;
      }
    }
    if (!runs.length) return;
    // 직접 바꿔서 터진 건 1연쇄, 떨어지다 터진 건 이어지는 연쇄

    // 겹치는 줄 묶기 (L자, T자)
    const groups = [];
    for (const run of runs) {
      let g = groups.find((x) => x.color === run.color && run.cells.some((i) => x.cells.has(i)));
      if (!g) { g = { cells: new Set(), color: run.color, maxLen: 0, h: false, v: false }; groups.push(g); }
      run.cells.forEach((i) => g.cells.add(i));
      g.maxLen = Math.max(g.maxLen, run.len);
      if (run.h) g.h = true; else g.v = true;
    }
    this.chain = fromSwap || this.chain === 0 ? 1 : this.chain + 1;
    for (const grp of groups) {
      grp.size = grp.cells.size;
      grp.special = grp.maxLen >= 5 ? 'star' : (grp.h && grp.v) ? 'bomb' : grp.maxLen === 4 ? 'line' : null;
      let spawn = null;
      if (grp.special) {
        const ls = this.lastSwap;
        if (ls) for (const [c, r] of [[ls[0], ls[1]], [ls[2], ls[3]]]) if (grp.cells.has(r * N + c)) { spawn = r * N + c; break; }
        if (spawn === null) { const arr = [...grp.cells]; spawn = arr[arr.length >> 1]; }
      }
      this.clearGroup(grp, spawn);
    }
    this.lastSwap = null;
  }

  // 묶음 지우기: 특수 블록 효과와 옆 방해 블록 깨기까지
  clearGroup(grp, spawn) {
    const toClear = new Set(grp.cells);
    if (spawn !== null) toClear.delete(spawn);
    // 옆의 방해 블록
    let junk = 0;
    for (const i of grp.cells) {
      const c = i % N, r = (i / N) | 0;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = this.get(c + dc, r + dr);
        if (n && n.kind === 'junk' && n.clearT === 0 && !toClear.has(n.r * N + n.c)) { toClear.add(n.r * N + n.c); junk++; }
      }
    }
    // 특수 블록 터짐 (연쇄로 번질 수 있음)
    const queue = [...toClear];
    const fired = [];
    while (queue.length) {
      const i = queue.pop();
      const g = this.g[i];
      if (!g || g.kind === 'n' || g.kind === 'junk' || g.fired) continue;
      g.fired = true;
      fired.push({ kind: g.kind, c: g.c, r: g.r, dir: g.dir });
      const add = [];
      if (g.kind === 'line') {
        for (let k = 0; k < N; k++) add.push(g.dir === 'h' ? g.r * N + k : k * N + g.c);
      } else if (g.kind === 'bomb') {
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          const c = g.c + dc, r = g.r + dr;
          if (c >= 0 && r >= 0 && c < N && r < N) add.push(r * N + c);
        }
      } else if (g.kind === 'star') {
        for (const o of this.g) if (o && o.color === g.color) add.push(o.r * N + o.c);
      }
      for (const j of add) {
        const o = this.g[j];
        if (!o || o.clearT > 0 || o.swap || toClear.has(j) || j === spawn) continue;
        toClear.add(j); queue.push(j);
      }
    }
    let sx = 0, sy = 0;
    for (const i of grp.cells) { sx += i % N; sy += (i / N) | 0; }
    for (const i of toClear) {
      const g = this.g[i];
      if (!g || g.clearT > 0) continue;
      g.clearT = CLEAR_T;
      if (g.y !== g.r) { g.y = g.r; g.vy = 0; }
    }
    if (spawn !== null && grp.special) {
      const g = this.g[spawn];
      if (g) {
        if (g.kind !== 'n' && g.kind !== 'junk' && !g.fired) {
          // 이미 특수 블록이면 그냥 터뜨린다
          g.clearT = CLEAR_T;
        } else {
          g.kind = grp.special; g.dir = grp.h ? 'h' : 'v'; g.pop = 0.35; g.color = grp.color;
        }
      }
    }
    const extra = Math.max(0, toClear.size - grp.cells.size + (spawn !== null ? 1 : 0) - junk);
    this.events.push({
      type: 'clear', size: grp.size, maxLen: grp.maxLen, color: grp.color, special: grp.special,
      extra, junk, fired, chain: this.chain,
      cx: sx / grp.cells.size + 0.5, cy: sy / grp.cells.size + 0.5
    });
  }

  // ───────────── 가능한 수 ─────────────
  findMoves() {
    const cg = new Int8Array(N * N);
    for (let i = 0; i < N * N; i++) {
      const g = this.g[i];
      cg[i] = this.matchable(g) ? g.color : -1;
    }
    const at = (c, r) => (c < 0 || r < 0 || c >= N || r >= N) ? -1 : cg[r * N + c];
    const lenAt = (c, r) => {
      const col = at(c, r);
      if (col < 0) return [0, 0];
      let h = 1, v = 1;
      for (let x = c - 1; at(x, r) === col; x--) h++;
      for (let x = c + 1; at(x, r) === col; x++) h++;
      for (let y = r - 1; at(c, y) === col; y--) v++;
      for (let y = r + 1; at(c, y) === col; y++) v++;
      return [h, v];
    };
    const moves = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      for (const [dc, dr] of [[1, 0], [0, 1]]) {
        const c2 = c + dc, r2 = r + dr;
        if (c2 >= N || r2 >= N) continue;
        const i = r * N + c, j = r2 * N + c2;
        if (cg[i] < 0 || cg[j] < 0) continue;
        const ga = this.g[i], gb = this.g[j];
        if (ga.kind === 'star' || gb.kind === 'star') { moves.push({ c, r, c2, r2, score: 8, best: 5, color: ga.kind === 'star' ? gb.color : ga.color }); continue; }
        if (cg[i] === cg[j]) continue;
        [cg[i], cg[j]] = [cg[j], cg[i]];
        const [h1, v1] = lenAt(c, r), [h2, v2] = lenAt(c2, r2);
        [cg[i], cg[j]] = [cg[j], cg[i]];
        const a = Math.max(h1 >= 3 ? h1 : 0, v1 >= 3 ? v1 : 0) + (h1 >= 3 && v1 >= 3 ? 2 : 0);
        const b = Math.max(h2 >= 3 ? h2 : 0, v2 >= 3 ? v2 : 0) + (h2 >= 3 && v2 >= 3 ? 2 : 0);
        if (a || b) moves.push({ c, r, c2, r2, score: a + b, best: Math.max(a, b), color: a >= b ? cg[j] : cg[i] });
      }
    }
    return moves;
  }

  shuffle() {
    for (let t = 0; t < 60; t++) {
      for (const g of this.g) if (g && g.kind === 'n' && this.settled(g)) g.color = rnd(5);
      let bad = false;
      for (let r = 0; r < N && !bad; r++) for (let c = 0; c < N && !bad; c++) if (this.runAt(c, r)) bad = true;
      if (!bad && this.findMoves().length) break;
    }
    for (const g of this.g) if (g) g.pop = 0.3;
    this.shuffled++;
  }

  // 방해 블록으로 바꾸기
  addJunk(n) {
    const cand = this.g.filter((g) => g && g.kind === 'n' && g.clearT === 0 && !g.swap);
    for (let k = 0; k < n && cand.length; k++) {
      const g = cand.splice(rnd(cand.length), 1)[0];
      g.kind = 'junk'; g.color = -1; g.pop = 0.3;
    }
  }

  // 방해형 필살기 등: 보드 섞기
  scramble() { this.shuffle(); }
}

function rnd(n) { return Math.floor(Math.random() * n); }
function range(a, b) { const o = []; for (let i = a; i < b; i++) o.push(i); return o; }
