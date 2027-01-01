// 그리기 계산 (노드에서도 돌아감). cel = Uint32Array(w*h), 0 = 투명

// 붓: size×size 네모, (x, y)가 가운데 (짝수면 왼쪽 위로 치우침)
export function brush(cel, w, h, x, y, v, size = 1) {
  const o = (size - 1) >> 1;
  let changed = false;
  for (let yy = y - o; yy < y - o + size; yy++) {
    if (yy < 0 || yy >= h) continue;
    for (let xx = x - o; xx < x - o + size; xx++) {
      if (xx < 0 || xx >= w) continue;
      const i = yy * w + xx;
      if (cel[i] !== v) { cel[i] = v; changed = true; }
    }
  }
  return changed;
}

// 브레젠험 직선의 점들
export function linePts(x0, y0, x1, y1) {
  const pts = [];
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, x = x0, y = y0;
  for (;;) {
    pts.push([x, y]);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
  return pts;
}

const box = (x0, y0, x1, y1) => [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)];

// 네모의 점들 (두 꼭짓점 포함)
export function rectPts(x0, y0, x1, y1, fill) {
  const [a, b, c, d] = box(x0, y0, x1, y1), pts = [];
  for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) {
    if (fill || x === a || x === c || y === b || y === d) pts.push([x, y]);
  }
  return pts;
}

// 네모 상자 안에 꼭 맞는 타원의 점들
export function ellipsePts(x0, y0, x1, y1, fill) {
  const [a, b, c, d] = box(x0, y0, x1, y1);
  const W = c - a + 1, H = d - b + 1;
  const cx = W / 2, cy = H / 2, rx = W / 2, ry = H / 2;
  const inside = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return false;
    const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
    return u * u + v * v <= 1.0001 + (W <= 2 || H <= 2 ? 1 : 0);
  };
  const pts = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!inside(x, y)) continue;
    if (fill || !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) pts.push([a + x, b + y]);
  }
  return pts;
}

// 채우기. mode: 'c4' 이어진 칸(상하좌우), 'c8' 대각선까지, 'all' 같은 색 전부
// 바뀐 칸 수를 돌려준다
export function fill(cel, w, h, x, y, v, mode = 'c4') {
  if (x < 0 || y < 0 || x >= w || y >= h) return 0;
  const from = cel[y * w + x];
  if (from === v) return 0;
  let n = 0;
  if (mode === 'all') {
    for (let i = 0; i < cel.length; i++) if (cel[i] === from) { cel[i] = v; n++; }
    return n;
  }
  const stack = [y * w + x];
  const seen = new Uint8Array(w * h);
  seen[y * w + x] = 1;
  while (stack.length) {
    const i = stack.pop();
    cel[i] = v; n++;
    const cx = i % w, cy = (i - cx) / w;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      if (mode !== 'c8' && dx && dy) continue;
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx;
      if (seen[j] || cel[j] !== from) continue;
      seen[j] = 1; stack.push(j);
    }
  }
  return n;
}

// 대칭: 점 하나를 거울에 비친 점들까지 (겹치면 하나로). sym: { x: bool, y: bool }
export function mirrorPt(x, y, w, h, sym, size = 1) {
  // 붓 크기가 짝수면 가운데가 반 칸 어긋나므로 그만큼 보정
  const off = (size - 1) >> 1, adj = size - 1 - 2 * off;
  const mx = w - 1 - x - adj, my = h - 1 - y - adj;
  const out = [[x, y]];
  if (sym && sym.x) out.push([mx, y]);
  if (sym && sym.y) out.push([x, my]);
  if (sym && sym.x && sym.y) out.push([mx, my]);
  const seen = new Set();
  return out.filter(([a, b]) => { const k = a + ',' + b; if (seen.has(k)) return false; seen.add(k); return true; });
}

// ── 선택 영역 ──
// rect: { x, y, w, h } (캔버스 안으로 잘라 씀)
export function clipRect(r, w, h) {
  const x0 = Math.max(0, r.x), y0 = Math.max(0, r.y);
  const x1 = Math.min(w, r.x + r.w), y1 = Math.min(h, r.y + r.h);
  if (x1 <= x0 || y1 <= y0) return null;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
export function extract(cel, w, r) {
  const px = new Uint32Array(r.w * r.h);
  if (cel) for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) px[y * r.w + x] = cel[(r.y + y) * w + r.x + x];
  return { w: r.w, h: r.h, px };
}
export function clearRect(cel, w, r) {
  for (let y = 0; y < r.h; y++) cel.fill(0, (r.y + y) * w + r.x, (r.y + y) * w + r.x + r.w);
}
// 떠 있는 조각을 찍기 (투명한 칸은 아래를 그대로 둠)
export function stamp(cel, w, h, fl, ox, oy) {
  for (let y = 0; y < fl.h; y++) {
    const cy = oy + y; if (cy < 0 || cy >= h) continue;
    for (let x = 0; x < fl.w; x++) {
      const cx = ox + x; if (cx < 0 || cx >= w) continue;
      const v = fl.px[y * fl.w + x]; if (v) cel[cy * w + cx] = v;
    }
  }
}
export function flipH(fl) {
  const px = new Uint32Array(fl.px.length);
  for (let y = 0; y < fl.h; y++) for (let x = 0; x < fl.w; x++) px[y * fl.w + x] = fl.px[y * fl.w + fl.w - 1 - x];
  return { w: fl.w, h: fl.h, px };
}
export function flipV(fl) {
  const px = new Uint32Array(fl.px.length);
  for (let y = 0; y < fl.h; y++) px.set(fl.px.subarray((fl.h - 1 - y) * fl.w, (fl.h - y) * fl.w), y * fl.w);
  return { w: fl.w, h: fl.h, px };
}
// 시계 방향 90도
export function rotCW(fl) {
  const W = fl.h, H = fl.w, px = new Uint32Array(fl.px.length);
  for (let y = 0; y < fl.h; y++) for (let x = 0; x < fl.w; x++) px[x * W + (W - 1 - y)] = fl.px[y * fl.w + x];
  return { w: W, h: H, px };
}
export function rotCCW(fl) { return rotCW(rotCW(rotCW(fl))); }

// 한 칸씩 밀기 (가장자리는 반대쪽으로 넘어감)
export function shift(cel, w, h, dx, dy) {
  const out = new Uint32Array(cel.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    out[((y + dy + h) % h) * w + ((x + dx + w) % w)] = cel[y * w + x];
  }
  return out;
}

// 칸 바꾸기 (색 하나를 다른 색으로)
export function replaceColor(cel, from, to) {
  let n = 0;
  for (let i = 0; i < cel.length; i++) if (cel[i] === from) { cel[i] = to; n++; }
  return n;
}

export const isEmpty = (cel) => { if (!cel) return true; for (let i = 0; i < cel.length; i++) if (cel[i]) return false; return true; };
export const sameCel = (a, b) => {
  if (a === b) return true;
  if (!a || !b) return isEmpty(a) && isEmpty(b);
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
};
