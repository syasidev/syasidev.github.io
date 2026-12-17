// 아리의 오늘의 미로: 미로 만들기 (시드), 이동 규칙. 노드에서도 돌아간다
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const N = 1, E = 2, S = 4, W = 8;
export const DX = { 1: 0, 2: 1, 4: 0, 8: -1 }, DY = { 1: -1, 2: 0, 4: 1, 8: 0 }, OPP = { 1: 4, 2: 8, 4: 1, 8: 2 };

// 한국 시각 날짜 'YYYYMMDD'
export function today(ms = Date.now()) { return new Date(ms + 9 * 3600e3).toISOString().slice(0, 10).replace(/-/g, ''); }
export function dayLabel(d) { return `${+d.slice(4, 6)}월 ${+d.slice(6, 8)}일`; }
export function addDays(d, n) {
  const t = Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8)) + n * 864e5;
  return new Date(t).toISOString().slice(0, 10).replace(/-/g, '');
}

// 미로: cells[y][x] = 열린 방향 비트. braid = 막다른 길 일부를 뚫는 비율
export function makeMaze(w, h, seed, braid = 0.12) {
  const r = rng(seed);
  const cells = Array.from({ length: h }, () => new Array(w).fill(0));
  const seen = Array.from({ length: h }, () => new Array(w).fill(false));
  const stack = [[Math.floor(r() * w), Math.floor(r() * h)]];
  seen[stack[0][1]][stack[0][0]] = true;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const opts = [N, E, S, W].filter((d) => { const nx = x + DX[d], ny = y + DY[d]; return nx >= 0 && ny >= 0 && nx < w && ny < h && !seen[ny][nx]; });
    if (!opts.length) { stack.pop(); continue; }
    const d = opts[Math.floor(r() * opts.length)], nx = x + DX[d], ny = y + DY[d];
    cells[y][x] |= d; cells[ny][nx] |= OPP[d]; seen[ny][nx] = true; stack.push([nx, ny]);
  }
  // 막다른 길 일부를 뚫어 고리를 만든다 (여러 길이 생겨 겨루는 맛)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = cells[y][x];
    if ([N, E, S, W].filter((d) => c & d).length !== 1 || r() > braid) continue;
    const opts = [N, E, S, W].filter((d) => !(c & d)).filter((d) => { const nx = x + DX[d], ny = y + DY[d]; return nx >= 0 && ny >= 0 && nx < w && ny < h; });
    if (!opts.length) continue;
    const d = opts[Math.floor(r() * opts.length)];
    cells[y][x] |= d; cells[y + DY[d]][x + DX[d]] |= OPP[d];
  }
  const start = [0, Math.floor(h / 2)];
  const dist = bfs(cells, w, h, start);
  // 도착: 오른쪽 끝 열에서 가장 먼 칸
  let goal = [w - 1, 0], best = -1;
  for (let y = 0; y < h; y++) if (dist[y][w - 1] > best) { best = dist[y][w - 1]; goal = [w - 1, y]; }
  // 여우 구슬 3개: 길에서 조금 벗어난 곳 (주우면 3초 빼 줌)
  const orbs = [];
  const cand = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (dist[y][x] > 6 && !(x === goal[0] && y === goal[1])) cand.push([x, y]);
  for (let i = 0; i < 3 && cand.length; i++) {
    let pickI = Math.floor(r() * cand.length), tries = 0;
    while (tries++ < 40 && orbs.some((o) => Math.abs(o[0] - cand[pickI][0]) + Math.abs(o[1] - cand[pickI][1]) < (w + h) / 4)) pickI = Math.floor(r() * cand.length);
    orbs.push(cand.splice(pickI, 1)[0]);
  }
  return { w, h, cells, start, goal, orbs, len: best };
}
export function bfs(cells, w, h, [sx, sy]) {
  const d = Array.from({ length: h }, () => new Array(w).fill(-1));
  d[sy][sx] = 0; const q = [[sx, sy]];
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const k of [N, E, S, W]) if (cells[y][x] & k) { const nx = x + DX[k], ny = y + DY[k]; if (d[ny][nx] < 0) { d[ny][nx] = d[y][x] + 1; q.push([nx, ny]); } }
  }
  return d;
}

// 오늘의 미로: 날짜로 크기와 모양이 정해짐 (요일마다 크기가 조금씩 다름)
export function dailyMaze(day) {
  const seed = +day * 2654435761 % 4294967296;
  const wd = new Date(Date.UTC(+day.slice(0, 4), +day.slice(4, 6) - 1, +day.slice(6, 8))).getUTCDay();
  const size = [21, 13, 15, 15, 17, 17, 19][wd]; // 일(가장 큼)~토
  return makeMaze(size, size, seed);
}
export const PRACTICE = [
  { id: 's', name: '작은 미로', w: 11, h: 11 },
  { id: 'm', name: '보통 미로', w: 17, h: 17 },
  { id: 'l', name: '큰 미로', w: 25, h: 25 }
];

// 한 칸 이동 뒤 갈림길까지 미끄러지는 길 (자동 달리기). 칸 목록을 돌려준다
export function slide(m, x, y, d) {
  const path = [];
  if (!(m.cells[y][x] & d)) return path;
  let cx = x, cy = y, dir = d;
  for (let guard = 0; guard < m.w * m.h; guard++) {
    cx += DX[dir]; cy += DY[dir]; path.push([cx, cy]);
    if (cx === m.goal[0] && cy === m.goal[1]) break;
    const c = m.cells[cy][cx];
    const exits = [N, E, S, W].filter((k) => (c & k) && k !== OPP[dir]);
    if (exits.length !== 1) break; // 갈림길 또는 막다른 길
    dir = exits[0];
  }
  return path;
}
