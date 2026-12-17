// 토토의 다른 그림 찾기: 장면 만들기와 다른 곳 고르기 (시드). 노드에서도 돌아간다
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const PW = 400, PH = 300; // 그림 한 장의 논리 크기

// 물건 종류: r = 크기 1일 때 대략 반지름(맞히기 판정), flip = 좌우가 달라 보이는지, cols = 바꿀 수 있는 색
export const KINDS = {
  tree:     { r: 34, flip: false, cols: ['#4fae6a', '#7ccf5a', '#2f8a5a', '#e0a040'] },
  pine:     { r: 32, flip: false, cols: ['#2f8a5a', '#4fae6a', '#1f6a4a', '#7a9ae0'] },
  flower:   { r: 12, flip: false, cols: ['#ff7aa8', '#ffd27a', '#b99cff', '#ff8a6b', '#7ac8ff'] },
  mushroom: { r: 14, flip: false, cols: ['#e8566e', '#f2c94c', '#9a7ae0', '#6cc58a'] },
  carrot:   { r: 15, flip: true,  cols: ['#ff8a3a', '#e8566e', '#f2c94c'] },
  cloud:    { r: 28, flip: true,  cols: ['#ffffff', '#ffd6e6', '#d8ccff'] },
  bird:     { r: 13, flip: true,  cols: ['#7ac8ff', '#ff9fc0', '#f2c94c', '#6cc58a'] },
  butterfly:{ r: 12, flip: false, cols: ['#ff9fc0', '#ffd27a', '#b99cff', '#7ac8ff'] },
  house:    { r: 34, flip: true,  cols: ['#e8566e', '#7a9ae0', '#6cc58a', '#f2a24c'] },
  rock:     { r: 15, flip: true,  cols: ['#8a8aa0', '#a89878', '#6a7a8a'] },
  apple:    { r: 10, flip: false, cols: ['#e8484f', '#7ccf5a', '#f2c94c'] },
  balloon:  { r: 15, flip: false, cols: ['#ff7aa8', '#7ac8ff', '#ffd27a', '#9a7ae0', '#6cc58a'] },
  fish:     { r: 14, flip: true,  cols: ['#ff8a3a', '#7ac8ff', '#f2c94c', '#ff9fc0'] },
  shell:    { r: 11, flip: true,  cols: ['#ffd6c4', '#ffb8d2', '#f2e0a0'] },
  starfish: { r: 12, flip: false, cols: ['#ff8a6b', '#f2c94c', '#ff7aa8'] },
  boat:     { r: 28, flip: true,  cols: ['#e8566e', '#7a9ae0', '#f2c94c'] },
  umbrella: { r: 26, flip: false, cols: ['#ff7aa8', '#7ac8ff', '#ffd27a', '#6cc58a'] },
  star:     { r: 10, flip: false, cols: ['#ffd27a', '#ffffff', '#ff9fc0'] },
  lamp:     { r: 22, flip: false, cols: ['#ffd27a', '#ff9fc0', '#9fe0ff'] },
  snowman:  { r: 26, flip: true,  cols: ['#e8566e', '#7a9ae0', '#6cc58a', '#f2c94c'] },
  gift:     { r: 14, flip: false, cols: ['#e8566e', '#7a9ae0', '#6cc58a', '#f2c94c'] },
  cake:     { r: 18, flip: false, cols: ['#ff9fc0', '#ffd27a', '#b99cff', '#ffffff'] },
  cup:      { r: 11, flip: true,  cols: ['#7ac8ff', '#ff9fc0', '#f2c94c', '#6cc58a'] },
  sun:      { r: 26, flip: false, cols: ['#ffd27a'] },
  moon:     { r: 24, flip: false, cols: ['#fff4c0'] },
  friend:   { r: 26, flip: true,  cols: ['cat', 'fox', 'wolf', 'bear', 'tanuki', 'hamster', 'dog'] }
};

// 장소 6곳 × 5판 = 30판. ground: 땅 시작 높이(0~1), 'sky'에 둘 것과 'land'에 둘 것
export const THEMES = [
  { id: 'carrot', name: '토토네 당근 밭', sky: ['#9fd8ff', '#d8f0ff'], land: ['#7cc86a', '#5aa85a'], ground: 0.5, night: false,
    skyK: ['cloud', 'bird', 'butterfly'], landK: ['carrot', 'carrot', 'flower', 'tree', 'rock', 'mushroom', 'friend', 'house'] },
  { id: 'forest', name: '숲속 소풍', sky: ['#b8e0c8', '#e8f7e0'], land: ['#5aa85a', '#3f8a4a'], ground: 0.42, night: false,
    skyK: ['bird', 'butterfly', 'cloud'], landK: ['tree', 'tree', 'mushroom', 'flower', 'apple', 'friend', 'cake', 'cup', 'rock'] },
  { id: 'beach', name: '반짝 바닷가', sky: ['#7ac8ff', '#c8ecff'], land: ['#f2dca0', '#e8c880'], ground: 0.55, night: false, sea: true,
    skyK: ['cloud', 'bird'], landK: ['shell', 'starfish', 'umbrella', 'friend', 'rock', 'balloon'], seaK: ['boat', 'fish'] },
  { id: 'party', name: '모모의 생일 잔치', sky: ['#ffd6e6', '#fff0f6'], land: ['#c99a6a', '#a87a50'], ground: 0.55, night: false,
    skyK: ['balloon', 'balloon', 'star'], landK: ['cake', 'gift', 'cup', 'friend', 'apple', 'flower'] },
  { id: 'snow', name: '눈 오는 언덕', sky: ['#a8b8e8', '#e0e8ff'], land: ['#f4f6ff', '#d8def0'], ground: 0.48, night: false,
    skyK: ['cloud', 'bird', 'star'], landK: ['pine', 'pine', 'snowman', 'gift', 'house', 'friend', 'rock'] },
  { id: 'night', name: '별빛 마을의 밤', sky: ['#1a1440', '#3a2a6a'], land: ['#2a3a4a', '#1f2a38'], ground: 0.52, night: true,
    skyK: ['star', 'star', 'star', 'cloud'], landK: ['house', 'house', 'lamp', 'pine', 'friend', 'flower'] }
];
export const PER_THEME = 5;
export const LEVEL_COUNT = THEMES.length * PER_THEME;
export const diffCount = (i) => Math.min(7, 3 + Math.floor(i / 4)); // 3개에서 7개까지
export const timeLimit = (i) => 30 + diffCount(i) * 12;

function place(r, objs, k, x0, y0, x1, y1, s) {
  const R = KINDS[k].r * s;
  for (let tries = 0; tries < 150; tries++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0);
    if (objs.every((o) => Math.hypot(o.x - x, o.y - y) > (KINDS[o.k].r * o.s + R) * 0.72)) return { x, y };
  }
  return null;
}
function obj(r, k, x, y, s) {
  const cols = KINDS[k].cols;
  return { k, x, y, s, c: cols[Math.floor(r() * cols.length)], f: KINDS[k].flip && r() < 0.5 ? -1 : 1, seed: Math.floor(r() * 1e6) };
}

// 판 i의 장면 A와 B, 다른 곳 목록
export function makeLevel(i) {
  const th = THEMES[Math.floor(i / PER_THEME) % THEMES.length];
  const r = rng(9001 + i * 7919);
  const gy = th.ground * PH;
  const objs = [];
  const sky = 4 + Math.floor(r() * 3), land = 12 + Math.floor(r() * 4) + Math.floor(i / 6);
  if (th.night) objs.push({ k: 'moon', x: 300 + r() * 60, y: 44, s: 1, c: '#fff4c0', f: 1, seed: 1 });
  else if (th.id !== 'party') objs.push({ k: 'sun', x: 50 + r() * 300, y: 42, s: 1, c: '#ffd27a', f: 1, seed: 1 });
  const skyMax = th.sea ? gy - 70 : gy - 20;
  for (let n = 0; n < sky; n++) {
    const k = th.skyK[Math.floor(r() * th.skyK.length)], s = 0.8 + r() * 0.5;
    const p = place(r, objs, k, 25, 20, PW - 25, Math.max(40, skyMax - 10), s); if (p) objs.push(obj(r, k, p.x, p.y, s));
  }
  if (th.sea) for (let n = 0; n < 3; n++) {
    const k = th.seaK[n % th.seaK.length], s = 0.8 + r() * 0.4;
    const p = place(r, objs, k, 30, gy - 50, PW - 30, gy - 15, s); if (p) objs.push(obj(r, k, p.x, p.y, s));
  }
  for (let n = 0; n < land; n++) {
    const k = th.landK[Math.floor(r() * th.landK.length)], s = 0.75 + r() * 0.45;
    const R = KINDS[k].r * s;
    const p = place(r, objs, k, 20 + R * 0.5, gy + R * 0.6, PW - 20 - R * 0.5, PH - R * (k === 'friend' ? 1.1 : 0.9), s); if (p) objs.push(obj(r, k, p.x, p.y, s));
  }
  objs.sort((a, b) => a.y - b.y); // 뒤(위)부터 그림
  // 다른 곳 고르기: 서로 떨어진 물건들
  const want = diffCount(i), diffs = [], B = objs.map((o) => ({ ...o }));
  const order = objs.map((_, j) => j).filter((j) => objs[j].k !== 'sun' && objs[j].k !== 'moon').sort(() => r() - 0.5);
  for (const j of order) {
    if (diffs.length >= want) break;
    const o = objs[j], R = KINDS[o.k].r * o.s;
    if (diffs.some((d) => Math.hypot(d.x - o.x, d.y - o.y) < d.r + R + 12)) continue;
    const kind = KINDS[o.k], types = ['col', 'col', 'gone', 'big'];
    if (kind.flip) types.push('flip', 'flip');
    if (o.k === 'friend') types.push('col');
    const t = types[Math.floor(r() * types.length)];
    const b = B[j];
    if (t === 'col') { const others = kind.cols.filter((c) => c !== o.c); b.c = others[Math.floor(r() * others.length)]; }
    else if (t === 'gone') b.gone = true;
    else if (t === 'big') b.s = o.s * (r() < 0.5 ? 1.4 : 0.65);
    else if (t === 'flip') b.f = -o.f;
    diffs.push({ x: o.x, y: o.y, r: Math.max(18, R * (t === 'big' ? 1.3 : 1) + 6), t, j });
  }
  // 그림 어느 쪽이 바뀐 쪽인지 섞기: 다른 곳마다 A/B를 바꿔 준다
  for (const d of diffs) if (r() < 0.5) { const t = objs[d.j]; objs[d.j] = B[d.j]; B[d.j] = t; }
  return { i, th, A: objs, B, diffs, limit: timeLimit(i) };
}
export function hitDiff(lv, x, y, found) {
  let best = -1, bd = 1e9;
  lv.diffs.forEach((d, k) => { if (found.has(k)) return; const dd = Math.hypot(d.x - x, d.y - y); if (dd <= d.r + 6 && dd < bd) { bd = dd; best = k; } });
  return best;
}
export function starsFor(left, limit, hints, misses) {
  let s = left >= limit * 0.45 ? 3 : left >= limit * 0.2 ? 2 : 1;
  if (hints > 0) s = Math.min(s, 2);
  if (misses >= 5) s = Math.min(s, 2);
  return s;
}
