// 모모의 도시락 채우기: 판 만들기와 규칙 (노드에서도 돌아감)
// 도시락(칸 격자)을 무작위로 조각내서 반찬 조각을 만든다. 조각을 돌려서 빈틈없이 채우면 성공.
export const LEVEL_COUNT = 40;
export const FOODS = [
  { id: 'rice', name: '주먹밥', emoji: '🍙', col: '#f4f1ea', dot: '#d8d2c4' },
  { id: 'egg', name: '계란말이', emoji: '🥚', col: '#ffd86b', dot: '#f0b93a' },
  { id: 'sausage', name: '문어 소시지', emoji: '🐙', col: '#ff8a8a', dot: '#e0586a' },
  { id: 'broc', name: '브로콜리', emoji: '🥦', col: '#6fcf7a', dot: '#3f9a50' },
  { id: 'shrimp', name: '새우튀김', emoji: '🍤', col: '#f7b25a', dot: '#d88a30' },
  { id: 'tomato', name: '방울토마토', emoji: '🍅', col: '#ff6b6b', dot: '#c94040' },
  { id: 'carrot', name: '당근', emoji: '🥕', col: '#ff9f4a', dot: '#d9772a' },
  { id: 'cheese', name: '치즈', emoji: '🧀', col: '#ffe08a', dot: '#e8c050' },
  { id: 'meat', name: '불고기', emoji: '🍖', col: '#b9774a', dot: '#8a5232' },
  { id: 'berry', name: '딸기', emoji: '🍓', col: '#ff8fb0', dot: '#e05a84' },
  { id: 'salmon', name: '연어', emoji: '🍣', col: '#ffa98a', dot: '#ffe4d8' },
  { id: 'bean', name: '콩자반', emoji: '🫘', col: '#8a5a4a', dot: '#5a3a30' },
  { id: 'kimbap', name: '김밥', emoji: '🍥', col: '#3a4a3a', dot: '#f4f1ea' },
  { id: 'apple', name: '토끼 사과', emoji: '🍎', col: '#fff0d8', dot: '#e8566e' },
];

// 시드 난수
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// 판 크기와 조각 크기
export function specFor(i) {
  if (i < 3) return { w: 3, h: 3, min: 2, max: 3, holes: 0 };
  if (i < 7) return { w: 4, h: 3, min: 2, max: 4, holes: 0 };
  if (i < 12) return { w: 4, h: 4, min: 3, max: 4, holes: 0 };
  if (i < 18) return { w: 5, h: 4, min: 3, max: 5, holes: i % 2 };
  if (i < 25) return { w: 5, h: 5, min: 3, max: 5, holes: 1 + (i % 2) };
  if (i < 32) return { w: 6, h: 5, min: 4, max: 5, holes: 2 };
  return { w: 6, h: 6, min: 4, max: 6, holes: 2 + (i % 2) };
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// 조각 칸 목록을 왼쪽 위 기준으로
export function norm(cells) {
  const mx = Math.min(...cells.map((c) => c[0])), my = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}
export function rot(cells) { return norm(cells.map(([x, y]) => [-y, x])); }
export const dims = (cells) => [Math.max(...cells.map((c) => c[0])) + 1, Math.max(...cells.map((c) => c[1])) + 1];

export function makeLevel(i) {
  const sp = specFor(i);
  for (let tries = 0; tries < 400; tries++) {
    const R = rng(1000 + i * 7919 + tries * 31);
    const { w, h } = sp;
    const own = Array.from({ length: h }, () => Array(w).fill(-1));
    // 칸막이 (채울 필요 없는 칸): 모서리 쪽에
    const holes = [];
    for (let k = 0; k < sp.holes; k++) {
      const x = R() < 0.5 ? 0 : w - 1, y = Math.floor(R() * h);
      if (own[y][x] === -1) { own[y][x] = -2; holes.push([x, y]); }
    }
    const pieces = [];
    let bad = false;
    for (let y = 0; y < h && !bad; y++) for (let x = 0; x < w && !bad; x++) {
      if (own[y][x] !== -1) continue;
      const id = pieces.length, target = sp.min + Math.floor(R() * (sp.max - sp.min + 1));
      const cells = [[x, y]]; own[y][x] = id;
      while (cells.length < target) {
        const cand = [];
        // 마지막 칸에서 이어 붙이는 쪽을 자주 골라서 네모난 덩어리보다 구불구불한 모양이 나오게
        const grow = (from) => { for (const [cx, cy] of from) for (const [dx, dy] of DIRS) {
          const nx = cx + dx, ny = cy + dy;
          if (nx >= 0 && ny >= 0 && nx < w && ny < h && own[ny][nx] === -1) cand.push([nx, ny]);
        } };
        if (R() < 0.7) grow([cells[cells.length - 1]]);
        if (!cand.length) grow(cells);
        if (!cand.length) break;
        const [nx, ny] = cand[Math.floor(R() * cand.length)];
        own[ny][nx] = id; cells.push([nx, ny]);
      }
      pieces.push(cells);
    }
    // 너무 작은 조각은 이웃 조각에 붙인다
    for (let id = 0; id < pieces.length; id++) {
      const cells = pieces[id]; if (!cells || cells.length >= Math.min(2, sp.min)) continue;
      let merged = false;
      for (const [cx, cy] of cells) for (const [dx, dy] of DIRS) {
        if (merged) break;
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const o = own[ny][nx];
        if (o >= 0 && o !== id && pieces[o] && pieces[o].length < sp.max + 1) { for (const c of cells) { own[c[1]][c[0]] = o; pieces[o].push(c); } pieces[id] = null; merged = true; }
      }
    }
    const list = pieces.filter(Boolean);
    if (list.some((c) => c.length < 2 && sp.min > 1) && tries < 399) continue;
    if (list.length < 3) continue;
    // 반찬 고르기 (이웃 조각끼리 다른 반찬이 되도록 순서대로)
    const order = Array.from({ length: FOODS.length }, (_, k) => k);
    for (let k = order.length - 1; k > 0; k--) { const j = Math.floor(R() * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; }
    const out = list.map((cells, k) => {
      let shape = norm(cells);
      const sol = { x: Math.min(...cells.map((c) => c[0])), y: Math.min(...cells.map((c) => c[1])), shape };
      const turns = Math.floor(R() * 4);
      for (let t = 0; t < turns; t++) shape = rot(shape);
      return { id: k, food: order[k % order.length], shape, sol, at: null };
    });
    // 섞기
    for (let k = out.length - 1; k > 0; k--) { const j = Math.floor(R() * (k + 1)); [out[k], out[j]] = [out[j], out[k]]; }
    out.forEach((p, k) => (p.id = k));
    return { i, w: sp.w, h: sp.h, holes, pieces: out, par: out.length * 7 + sp.w * sp.h * 0.6 };
  }
}

// 상자 위 칸 차지 표
export function occupancy(lv, skip = -1) {
  const g = Array.from({ length: lv.h }, () => Array(lv.w).fill(-1));
  for (const [x, y] of lv.holes) g[y][x] = -2;
  for (const p of lv.pieces) if (p.at && p.id !== skip) for (const [dx, dy] of p.shape) g[p.at[1] + dy][p.at[0] + dx] = p.id;
  return g;
}
export function fits(lv, p, x, y, shape = p.shape) {
  const g = occupancy(lv, p.id);
  return shape.every(([dx, dy]) => { const cx = x + dx, cy = y + dy; return cx >= 0 && cy >= 0 && cx < lv.w && cy < lv.h && g[cy][cx] === -1; });
}
export function full(lv) { return occupancy(lv).every((r) => r.every((v) => v !== -1)); }
export function starsFor(sec, par) { return sec <= par ? 3 : sec <= par * 2 ? 2 : 1; }
