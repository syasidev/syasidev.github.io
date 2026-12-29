// 케모미미 꿈요정 도감: 세계 지도 (마을 9곳·길 9개·관문 8곳·꿈의 탑·그림자 동굴). 노드에서도 돌아감.
// 칸 글자: . 땅  , 풀숲(야생 꿈요정)  = 길  f 꽃  T 나무  ~ 물  r 바위  F 울타리  s 표지판  # 벽
//  관문 안: b 꽃봉오리 v 덩굴 문  U D L R 물살·바람  S 바람 스위치  O 밀 수 있는 수레·바위  * 발판  g 문(발판이 다 차면 열림)
//           o 구덩이  i 빙판  1~9 순간이동 발판  z 그림자 함정  x 나가는 곳  u 올라가는 계단
// 건물(마을): G 관문  C 쉼터(회복·보관함)  M 상점  h 집  H 내 집  B 박사 연구소  W 꿈의 탑  V 동굴 입구

function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export const WALK = new Set(['.', ',', '=', 'f', 'b', 'U', 'D', 'L', 'R', 'S', '*', 'i', 'z', 'x', 'u', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
export const BUILD = 'GCMhHBWV';

// ───────── 지역 (마을 + 북쪽 길) ─────────
export const THEMES = {
  meadow: { ground: '#7fc46a', ground2: '#72b85e', grass: '#3f9a4a', tree: '#3a8a4a', tree2: '#2a6a3a', path: '#e8d4a0', water: '#5fa8e0', roof: '#e0588a', wall: '#f4ead8', flower: ['#ff9fc0', '#fff', '#ffd27a'] },
  flower: { ground: '#8fd07a', ground2: '#82c46c', grass: '#4aa85a', tree: '#f2a6c8', tree2: '#c97aa0', path: '#f0dcb0', water: '#6ab4e8', roof: '#ff8fb8', wall: '#fff4ea', flower: ['#ff6fa8', '#ffd27a', '#c890ff', '#fff'] },
  sea: { ground: '#e8d8a0', ground2: '#dccb8f', grass: '#5ab07a', tree: '#4aa86a', tree2: '#2a7a4a', path: '#f4ead0', water: '#3a90d8', roof: '#4a8fd6', wall: '#f4f4f8', flower: ['#fff', '#ffb070', '#8fd0ff'], palm: 1 },
  volcano: { ground: '#9a7a6a', ground2: '#8a6a5a', grass: '#6a8a4a', tree: '#5a6a3a', tree2: '#3a4a2a', path: '#c9a88a', water: '#ff6a2a', roof: '#d04a2a', wall: '#e8d0c0', flower: ['#ff8a4a', '#ffd27a'], lava: 1 },
  highland: { ground: '#a8d880', ground2: '#9acb72', grass: '#5aa85a', tree: '#5ab87a', tree2: '#3a8a5a', path: '#e8e0b8', water: '#6ac0e0', roof: '#5fc4b0', wall: '#fffaf0', flower: ['#fff', '#9fe3d0', '#ffd27a'] },
  canyon: { ground: '#e0b880', ground2: '#d4aa70', grass: '#a8a050', tree: '#c08a50', tree2: '#8a5a30', path: '#f0d8a8', water: '#5aa8d0', roof: '#c9703a', wall: '#f8e8d0', flower: ['#ff8a6a', '#ffe07a'], cactus: 1 },
  snow: { ground: '#e8eef8', ground2: '#dce4f2', grass: '#9ab8c8', tree: '#4a7a8a', tree2: '#2a5a6a', path: '#c8d4e8', water: '#7ab0e0', roof: '#6a7ad0', wall: '#ffffff', flower: ['#8fd0ff', '#fff'], snow: 1 },
  dark: { ground: '#3a4a3a', ground2: '#33422f', grass: '#2a5a3a', tree: '#1f3a2a', tree2: '#142a1e', path: '#5a5a4a', water: '#3a5a8a', roof: '#7a6aa8', wall: '#c8c0d8', flower: ['#d79cff', '#7a9aff'], night: 1 },
  cloud: { ground: '#f0ecff', ground2: '#e4def8', grass: '#c8b8f0', tree: '#ffd6e8', tree2: '#d8a8c8', path: '#ffffff', water: '#a8c8ff', roof: '#c890ff', wall: '#ffffff', flower: ['#ffd27a', '#ff9fc0', '#9fe3d0'] },
  cave: { ground: '#4a4058', ground2: '#423a50', grass: '#5a4a70', tree: '#2a2238', tree2: '#1a1428', path: '#5a5068', water: '#3a4a7a', roof: '#5a4a70', wall: '#8a80a0', flower: ['#d79cff', '#8fd0ff'], night: 1, rock: 1 },
  gym: { ground: '#3a2f5c', ground2: '#352a55', grass: '#4a3a70', tree: '#2a2147', tree2: '#1a1430', path: '#4a3f6c', water: '#3a6ab0', roof: '#e0588a', wall: '#5a4a8a', flower: ['#ff9fc0'] },
  tower: { ground: '#2a2450', ground2: '#262048', grass: '#3a3068', tree: '#1a1430', tree2: '#120e24', path: '#4a3f7c', water: '#3a5ab0', roof: '#ffd27a', wall: '#6a5aa8', flower: ['#ffd27a'], night: 1 }
};

// 마을 틀 (17칸 너비). 북쪽 출구 7~9, 남쪽 입구 7~9
const TOWN_A = [
  'TTTTTTT===TTTTTTT',
  'T.....f===f.....T',
  'T.GGGGG===.hhh..T',
  'T.GGGGG===.hhh..T',
  'T.GGGGG===.hhh..T',
  'T.GGGGG===..=...T',
  'T...=.....===.f.T',
  'T...========....T',
  'Tf.....=.....f..T',
  'T.CCCC.=.MMM....T',
  'T.CCCC.=.MMM..s.T',
  'T.CCCC.=.MMM....T',
  'T...=..=..=...f.T',
  'T...=======.....T',
  'TTTTTTT===TTTTTTT'
];
const TOWN_B = [
  'TTTTTTT===TTTTTTT',
  'T.hhh..===..hhh.T',
  'T.hhh..===..hhh.T',
  'T.hhh..===..hhh.T',
  'T..=...===...=..T',
  'T..=====.=====..T',
  'Tf.......=.....fT',
  'T..GGGGG.=.CCCC.T',
  'T..GGGGG.=.CCCC.T',
  'T..GGGGG.=.CCCC.T',
  'T..GGGGG.=..=...T',
  'T....=...=..=...T',
  'T.MMM=====..=.s.T',
  'T.MMM....=......T',
  'T.MMM....=...f..T',
  'T...=====.......T',
  'TTTTTTT===TTTTTTT'
];
const TOWN_C = [
  'TTTTTTT===TTTTTTT',
  'T..f...===...f..T',
  'T.CCCC.===.GGGGGT',
  'T.CCCC.===.GGGGGT',
  'T.CCCC.===.GGGGGT',
  'T...=..===.GGGGGT',
  'T...=======..=..T',
  'T~~.....=....=..T',
  'T~~..s..=..=====T',
  'T.......=..=....T',
  'T.hhh...=.MMM...T',
  'T.hhh...=.MMM.f.T',
  'T.hhh...=.MMM...T',
  'T...=====..=....T',
  'Tf......=======.T',
  'TTTTTTT===TTTTTTT'
];
// 시작 마을: 내 집·박사 연구소·쉼터, 남쪽은 바다
const TOWN_1 = [
  'TTTTTTT===TTTTTTT',
  'T..f...===...f..T',
  'T.HHH..===..BBBBT',
  'T.HHH..===..BBBBT',
  'T.HHH..===..BBBBT',
  'T..=...===...=..T',
  'T..=========.=..T',
  'T.f....=.....=f.T',
  'T.CCCC.=..====..T',
  'T.CCCC.=..=.....T',
  'T.CCCC.=..=.ff..T',
  'T...=..=..=.ff..T',
  'T...=======...s.T',
  'T.......f.......T',
  '~~~~~~~~~~~~~~~~~',
  '~~~~~~~~~~~~~~~~~'
];

function flip(rows) { return rows.map((r) => r.split('').reverse().join('')); }

// ───────── 길 만들기 (시드) ─────────
function genRoute(seed, H, o = {}) {
  const R = rng(seed), W = 17;
  const g = Array.from({ length: H }, () => Array(W).fill('T'));
  const cxs = [];
  let cx = 8, tx = 8;
  for (let y = H - 1; y >= 0; y--) {
    if (y < 3 || y > H - 4) tx = 8;
    else if (R() < 0.22) tx = 3 + Math.floor(R() * 11);
    if (cx < tx) cx++; else if (cx > tx) cx--;
    cxs[y] = cx;
  }
  // 넓은 들
  let wl = 3, wr = 3;
  for (let y = 0; y < H; y++) {
    if (R() < 0.3) wl = 1 + Math.floor(R() * 5);
    if (R() < 0.3) wr = 1 + Math.floor(R() * 5);
    const c = cxs[y];
    const a = y < 2 || y > H - 3 ? c - 1 : Math.max(1, c - 1 - wl), b = y < 2 || y > H - 3 ? c + 1 : Math.min(W - 2, c + 1 + wr);
    for (let x = a; x <= b; x++) g[y][x] = '.';
  }
  // 길 (가로로 이어지게)
  for (let y = 0; y < H; y++) {
    const c = cxs[y];
    for (let x = c - 1; x <= c + 1; x++) g[y][x] = '=';
    if (y + 1 < H && cxs[y + 1] !== c) { const lo = Math.min(c, cxs[y + 1]) - 1, hi = Math.max(c, cxs[y + 1]) + 1; for (let x = lo; x <= hi; x++) g[y][x] = '='; }
  }
  const open = (x, y) => g[y] && g[y][x] === '.';
  const nearPath = (x, y, d) => { for (let yy = y - d; yy <= y + d; yy++) for (let xx = x - d; xx <= x + d; xx++) if (g[yy] && g[yy][xx] === '=') return true; return false; };
  // 풀숲 덩어리
  const patches = o.grass || 7;
  for (let k = 0; k < patches; k++) {
    const y0 = 3 + Math.floor(R() * (H - 6)), x0 = 1 + Math.floor(R() * 15), rad = 1.2 + R() * 2;
    for (let y = Math.floor(y0 - rad); y <= y0 + rad; y++) for (let x = Math.floor(x0 - rad); x <= x0 + rad; x++) {
      if (!g[y] || (x - x0) ** 2 + (y - y0) ** 2 > rad * rad) continue;
      if (g[y][x] === '.' || (g[y][x] === '=' && R() < 0.85)) g[y][x] = ',';
    }
  }
  // 연못
  const ponds = o.ponds != null ? o.ponds : 2;
  for (let k = 0; k < ponds * 4 && k < 40; k++) {
    const y0 = 4 + Math.floor(R() * (H - 8)), x0 = 1 + Math.floor(R() * 15);
    if (!open(x0, y0) || nearPath(x0, y0, 2)) continue;
    const rad = 1 + R() * 1.4;
    for (let y = Math.floor(y0 - rad); y <= y0 + rad; y++) for (let x = Math.floor(x0 - rad); x <= x0 + rad; x++) {
      if (g[y] && open(x, y) && !nearPath(x, y, 1) && (x - x0) ** 2 + (y - y0) ** 2 <= rad * rad) g[y][x] = o.water || '~';
    }
  }
  // 꽃·바위
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (g[y][x] !== '.') continue;
    const r = R();
    if (r < 0.07) g[y][x] = 'f';
    else if (r < 0.1 && !nearPath(x, y, 1)) g[y][x] = 'r';
  }
  // 트레이너 자리: 길 옆 빈 땅, 길 쪽을 봄
  const trainers = [];
  const nT = o.trainers || 4;
  for (let k = 0; k < nT; k++) {
    for (let tries = 0; tries < 60; tries++) {
      const y = 4 + Math.floor((k + R() * 0.8) * (H - 8) / nT);
      const c = cxs[y];
      const side = R() < 0.5 ? -1 : 1;
      const x = c + side * (2 + Math.floor(R() * 2));
      if (x < 1 || x > 15 || !'.f,'.includes(g[y][x])) continue;
      if (trainers.some((t) => Math.abs(t.y - y) < 3)) continue;
      g[y][x] = '.';
      trainers.push({ x, y, dir: side < 0 ? 'r' : 'l', los: Math.abs(x - c) + 1 });
      break;
    }
  }
  trainers.sort((a, b) => b.y - a.y);
  // 아이템: 길에서 먼 땅
  const items = [];
  for (let tries = 0; tries < 400 && items.length < (o.items || 3); tries++) {
    const y = 2 + Math.floor(R() * (H - 4)), x = 1 + Math.floor(R() * 15);
    if (!'.f'.includes(g[y][x]) || nearPath(x, y, 1) || trainers.some((t) => t.x === x && t.y === y) || items.some((t) => Math.abs(t.x - x) + Math.abs(t.y - y) < 4)) continue;
    items.push({ x, y });
  }
  return { rows: g.map((r) => r.join('')), trainers, items, cxs };
}

// ───────── 관문 안 (손으로 그린 퍼즐) ─────────
export const GYM_MAPS = [
  // 1 꽃: 꽃봉오리 다섯 개를 모두 밟아 피우면 덩굴 문이 걷힘
  ['#############',
   '#.....L.....#',
   '#...........#',
   '#vvvvvvvvvvv#',
   '#...........#',
   '#.b.......b.#',
   '#....###....#',
   '#.P..#.#..Q.#',
   '#....#b#....#',
   '#...........#',
   '#.b.......b.#',
   '#...........#',
   '#.....x.....#',
   '#############'],
  // 2 물: 물살을 타고 건너기
  ['#############',
   '#.....L.....#',
   '#...........#',
   '#~~~~~~~~~U~#',
   '#~RRRRRRRRU~#',
   '#~U~~~~~~~~~#',
   '#~U~~~DLLLL~#',
   '#~U~~~D~~~U~#',
   '#~U~~~D~~~U~#',
   '#.....D.....#',
   '#...........#',
   '#.P.......Q.#',
   '#.....x.....#',
   '#############'],
  // 3 불: 숯 수레 둘을 발판에 밀어 넣으면 문이 열림
  ['#############',
   '#.....L.....#',
   '#...........#',
   '#####ggg#####',
   '#...........#',
   '#.*.......*.#',
   '#...##.##...#',
   '#...O...O...#',
   '#...........#',
   '#P.........Q#',
   '#...........#',
   '#.....x.....#',
   '#############'],
  // 4 바람: 스위치를 밟으면 바람 방향이 모두 뒤집힘
  ['#############',
   '#.....L.....#',
   '#.....D.....#',
   '######D######',
   '#.RRRRD.....#',
   '#.U...D.S...#',
   '#.U...D.....#',
   '#.U#######..#',
   '#.U......P..#',
   '#.S.........#',
   '#Q..........#',
   '#.....x.....#',
   '#############'],
  // 5 땅: 바위를 밀어 구덩이를 메우고 건너기
  ['#############',
   '#.....L.....#',
   '#...........#',
   '#ooooooooooo#',
   '#ooooooooooo#',
   '#...........#',
   '#..O.....O..#',
   '#.....O.....#',
   '#.r.......r.#',
   '#P.........Q#',
   '#...........#',
   '#.....x.....#',
   '#############'],
  // 6 별: 미끄러운 별빛 빙판
  ['#############',
   '#.....L.....#',
   '#...........#',
   '###########.#',
   '#riiiiiiirii#',
   '#iiiiiiiiiir#',
   '#iiriiiiiiii#',
   '#riiiiiiiiii#',
   '#iiiriiiriii#',
   '#iiiiriiriii#',
   '#iiiiriiiiii#',
   '#riiiiiiiiri#',
   '#P.........Q#',
   '#.....x.....#',
   '#############'],
  // 7 그림자: 어두운 미로, 그림자 함정(z)을 밟으면 입구로
  ['#############',
   '#.......#.L.#',
   '#z##.##.#.#.#',
   '#..Q..#...#.#',
   '#####.#####.#',
   '#.....#.....#',
   '#.#####.#.###',
   '#.#z...P#.#.#',
   '#.#####.#.#.#',
   '#.#...#.#..z#',
   '#.#.#.#.###.#',
   '#...#.#...#.#',
   '#####.#.#.#.#',
   '#.....#.#...#',
   '#x###########'],
  // 8 꿈: 순간이동 발판 (같은 숫자끼리 이어짐)
  ['#############',
   '#..L..#.....#',
   '#.....#..5..#',
   '#..8..#.....#',
   '#######..2..#',
   '#.....#######',
   '#..4..#.....#',
   '#.....#..6..#',
   '#..8..#..5..#',
   '#######.....#',
   '#.....#######',
   '#.1.2.#..6..#',
   '#..3..#..4..#',
   '#.....#..1..#',
   '#..P..#######',
   '#.....#..3..#',
   '#..x..#..Q..#',
   '#############']
];
// 꿈의 탑 (층마다 둘씩, 마지막 층은 아리)
const TOWER_FLOOR = [
  '###########',
  '#####u#####',
  '#####g#####',
  '#.........#',
  '#.P.....Q.#',
  '#.........#',
  '#.........#',
  '#.........#',
  '#....x....#',
  '###########'
];
const TOWER_TOP = [
  '###########',
  '#.........#',
  '#....L....#',
  '#.........#',
  '#.........#',
  '#.........#',
  '#.........#',
  '#....x....#',
  '###########'
];

// ───────── 지역 표 ─────────
// enc: [종, 최소, 최대, 무게]
export const REGIONS = [
  { town: '별사탕 마을', theme: 'meadow', tpl: TOWN_1, route: '1번 길 · 솜사탕 들판', rh: 30, seed: 11,
    enc: [[69, 2, 4, 30], [10, 2, 4, 25], [12, 2, 4, 15], [44, 2, 4, 15], [58, 2, 3, 12], [15, 3, 5, 3]], rt: 3 },
  { town: '꽃잎 마을', theme: 'flower', tpl: TOWN_A, route: '2번 길 · 꽃바람 오솔길', rh: 34, seed: 23,
    enc: [[10, 6, 9, 20], [58, 6, 8, 12], [59, 7, 9, 12], [22, 6, 9, 16], [67, 6, 9, 14], [41, 7, 9, 16], [56, 8, 10, 6], [44, 7, 9, 4]], rt: 4 },
  { town: '물안개 항구', theme: 'sea', tpl: TOWN_C, route: '3번 길 · 파도 소리 해안', rh: 36, seed: 37, ponds: 4,
    enc: [[67, 11, 14, 22], [30, 11, 14, 18], [47, 11, 14, 14], [51, 11, 14, 16], [22, 12, 14, 12], [15, 11, 13, 10], [69, 12, 14, 8]], rt: 5 },
  { town: '불씨 마을', theme: 'volcano', tpl: flip(TOWN_A), route: '4번 길 · 따끈따끈 화산길', rh: 36, seed: 41, water: '~',
    enc: [[37, 15, 18, 24], [24, 15, 18, 18], [61, 15, 18, 16], [13, 16, 19, 14], [69, 15, 18, 12], [70, 18, 19, 4], [12, 15, 17, 12]], rt: 5 },
  { town: '바람개비 언덕', theme: 'highland', tpl: TOWN_B, route: '5번 길 · 구름다리 고원', rh: 38, seed: 53,
    enc: [[26, 19, 23, 24], [11, 20, 23, 14], [41, 19, 22, 16], [42, 21, 23, 6], [34, 19, 22, 14], [65, 20, 23, 14], [10, 19, 22, 12]], rt: 5 },
  { town: '모래바위 협곡', theme: 'canyon', tpl: flip(TOWN_C), route: '6번 길 · 바람 깎인 협곡', rh: 38, seed: 67, ponds: 1,
    enc: [[28, 23, 27, 26], [13, 24, 27, 18], [37, 23, 26, 14], [47, 23, 26, 12], [64, 25, 27, 4], [20, 23, 26, 12], [26, 24, 27, 14]], rt: 6 },
  { town: '별빛 마을', theme: 'snow', tpl: flip(TOWN_B), route: '7번 길 · 눈꽃 고개', rh: 40, seed: 79,
    enc: [[39, 27, 31, 26], [16, 28, 31, 14], [34, 27, 30, 16], [65, 27, 31, 16], [15, 27, 29, 14], [63, 29, 31, 3], [42, 28, 31, 11]], rt: 6 },
  { town: '그늘숲 마을', theme: 'dark', tpl: TOWN_A, route: '8번 길 · 반딧불 그늘숲', rh: 40, seed: 83,
    enc: [[20, 31, 35, 22], [53, 31, 35, 18], [32, 31, 35, 18], [49, 32, 35, 14], [36, 33, 35, 8], [18, 31, 34, 14], [54, 34, 35, 6]], rt: 6 },
  { town: '몽환 도시', theme: 'cloud', tpl: TOWN_C, route: '9번 길 · 꿈길 구름 계단', rh: 40, seed: 97,
    enc: [[42, 35, 39, 22], [60, 36, 39, 14], [59, 35, 37, 8], [52, 37, 39, 8], [51, 35, 38, 12], [18, 35, 38, 12], [70, 36, 39, 14], [27, 38, 40, 4], [19, 38, 40, 6]], rt: 6 }
];
// 그림자 동굴 (엔딩 뒤)
export const CAVE_ENC = [[21, 52, 58, 16], [55, 54, 58, 6], [50, 52, 57, 12], [14, 52, 57, 12], [38, 53, 57, 10], [40, 52, 57, 10], [43, 53, 57, 8], [68, 53, 57, 10], [66, 53, 57, 8], [33, 52, 56, 8]];

// 마을마다 주민 대사 (북쪽 출구 근처 길잡이는 따로)
export const TOWN_NPC = [
  [['할머니', '이 마을 이름이 왜 별사탕 마을인지 아니? 옛날에 하늘에서 별사탕 비가 내렸단다.'], ['아이', '풀숲에 들어가면 야생 꿈요정이 튀어나와! 꿈구슬을 꼭 챙겨!']],
  [['꽃집 아저씨', '관문지기님은 꽃을 정말 아껴. 관문 안 꽃봉오리를 모두 피워야 만날 수 있대.'], ['소녀', '꽃 속성 꿈요정은 물과 땅에 강하지만 불이랑 바람은 무서워해.']],
  [['어부', '물살을 잘 보라고. 거꾸로 흐르는 물에 올라타면 처음 자리로 떠밀려 간다네.'], ['선원', '그림자 속성 기술은 물 속성에게 잘 들어. 바다 사람들은 밤바다를 무서워하지.']],
  [['대장장이', '화산 근처라 늘 따끈해! 숯 수레는 밀 수만 있고 당길 수는 없으니 조심해.'], ['아이', '불 속성 꿈요정은 그림자를 환하게 밝혀서 그림자 속성에 강하대!']],
  [['양치기', '바람은 변덕쟁이야. 스위치 하나에 바람이 몽땅 거꾸로 분다니까.'], ['여행자', '바람 속성 기술은 꿈 속성 꿈요정을 흩어 버려. 꿈 관문에 갈 때 챙기렴.']],
  [['광부', '구덩이는 바위로 메우면 돼. 한 번 민 바위는 다시 끌어올 수 없으니 순서를 잘 생각해.'], ['상인', '땅 속성 기술은 별 속성에게 아주 잘 들어. 별도 결국 땅으로 떨어지니까!']],
  [['천문학자', '빙판에서는 멈출 수 없어. 바위에 부딪혀야 서지. 별자리를 그리듯 길을 그려 봐.'], ['아이', '눈이 펑펑! 이 마을에는 1년 내내 눈이 와.']],
  [['나무꾼', '그림자 미로에선 등불이 둘레만 비춰. 검은 함정을 밟으면 입구로 돌아가.'], ['할아버지', '숲 깊은 곳 동굴에서 이상한 기운이 느껴진다네… 꿈의 탑 챔피언쯤 돼야 들어갈 수 있을걸.']],
  [['시인', '꿈의 도시에서는 같은 숫자 발판끼리 이어져 있어요. 꿈은 늘 엉뚱한 곳으로 통하죠.'], ['경비원', '북쪽 꿈길을 지나면 꿈의 탑이야. 배지 여덟 개를 모은 꿈요정 친구만 오를 수 있지.']]
];

// ───────── 관문·탑·라이벌 ─────────
// 관문지기: 기본 친구(주인공이면 모모가 대신)
export const GYMS = [
  { t: 'fl', n: '꽃의 관문', lead: 'toto', badge: '새싹 배지', lv: 12, team: [[44, 9], [32, 10], [45, 12]], items: { potion: 1 } },
  { t: 'wa', n: '물의 관문', lead: 'miyu', badge: '물방울 배지', lv: 18, team: [[67, 15], [30, 16], [51, 16], [23, 18]], items: { super: 1 } },
  { t: 'fi', n: '불의 관문', lead: 'koko', badge: '불씨 배지', lv: 24, team: [[61, 21], [37, 21], [24, 22], [25, 24]], items: { super: 2 } },
  { t: 'wi', n: '바람의 관문', lead: 'kongi', badge: '깃털 배지', lv: 29, team: [[26, 26], [11, 27], [28, 27], [27, 29]], items: { super: 2 } },
  { t: 'ea', n: '땅의 관문', lead: 'bori', badge: '바위 배지', lv: 33, team: [[13, 30], [47, 31], [29, 32], [14, 33]], items: { hyper: 1, super: 1 } },
  { t: 'st', n: '별의 관문', lead: 'ru', badge: '별똥 배지', lv: 38, team: [[65, 35], [16, 35], [35, 36], [66, 36], [17, 38]], items: { hyper: 2 } },
  { t: 'sh', n: '그림자의 관문', lead: 'nabi', badge: '그늘 배지', lv: 43, team: [[54, 39], [33, 40], [21, 40], [36, 41], [50, 43]], items: { hyper: 2 } },
  { t: 'dr', n: '꿈의 관문', lead: 'poko', badge: '꿈 배지', lv: 46, team: [[19, 42], [52, 43], [60, 43], [64, 44], [62, 44], [35, 46]], items: { hyper: 2, max: 1 } }
];
export const ORDER = ['miyu', 'koko', 'ru', 'bori', 'toto', 'kongi', 'momo', 'poko', 'nabi'];
export function gymLeader(i, hero) { const d = GYMS[i].lead; return d === hero ? 'momo' : d; }

// 꿈의 탑: 층마다 관문지기 둘이 다시 (순서대로 짝)
export const TOWER = [
  { pair: [0, 1], lv: 47 }, { pair: [2, 3], lv: 48 }, { pair: [4, 5], lv: 49 }, { pair: [6, 7], lv: 50 }
];
// 탑에서 쓰는 관문지기 팀 (강해진 팀)
export const TOWER_TEAMS = [
  [[46, 0], [23, 0], [57, 1], [11, 1]],
  [[31, 0], [68, 1], [52, 0], [6, 2]],
  [[38, 0], [25, 0], [50, 1], [9, 2]],
  [[27, 0], [29, 0], [17, 1], [11, 0]],
  [[14, 0], [48, 0], [46, 1], [66, 1]],
  [[17, 0], [66, 0], [35, 1], [63, 2]],
  [[55, 0], [33, 0], [21, 1], [50, 1]],
  [[19, 0], [62, 0], [64, 1], [35, 1], [60, 2]]
];
// 라이벌 아리: 첫 친구는 주인공 것에 강한 것
export function ariStarter(heroStarter) { return { 1: 7, 4: 1, 7: 4 }[heroStarter]; }
export function ariTeam(k, heroStarter) {
  const s = ariStarter(heroStarter);
  const T = [
    [[s, 6]],
    [[10, 14], [20, 14], [s + 1, 17]],
    [[11, 27], [54, 27], [19, 27], [s + 1, 30]],
    [[11, 40], [54, 41], [19, 41], [43, 41], [s + 2, 44]],
    [[50, 47], [43, 47], [68, 48], [46, 48], [55, 49], [s + 2, 51]]
  ];
  return T[k];
}

// ───────── 지도 만들기 ─────────
let built = null;
export function world() {
  if (built) return built;
  const maps = {};
  REGIONS.forEach((reg, i) => {
    const town = buildTown('town' + i, reg, i);
    maps[town.id] = town;
    const route = buildRoute('route' + i, reg, i);
    maps[route.id] = route;
  });
  // 이어 붙이기: 마을 i 북쪽 ↔ 길 i 남쪽, 길 i 북쪽 ↔ 마을 i+1 남쪽
  for (let i = 0; i < 9; i++) {
    maps['town' + i].n = 'route' + i;
    maps['route' + i].s = 'town' + i;
    if (i < 8) { maps['route' + i].n = 'town' + (i + 1); maps['town' + (i + 1)].s = 'route' + i; }
  }
  // 9번 길 꼭대기: 꿈의 탑 건물
  const r9 = maps.route8;
  r9.rows = r9.rows.slice();
  r9.rows[0] = 'TTTTTTTTTTTTTTTTT';
  r9.rows[1] = 'TTTTTTWWWWWTTTTTT';
  r9.rows[2] = 'TTTTTTWWWWWTTTTTT';
  r9.rows[3] = 'TTTTTTWWWWWTTTTTT';
  r9.rows[4] = 'TTT...WWWWW...TTT';
  r9.rows[5] = 'TTT.....=.....TTT';
  r9.n = null;
  parseBuildings(r9);
  GYM_MAPS.forEach((rows, i) => { const m = buildInterior('gym' + i, rows, 'gym', i); maps[m.id] = m; });
  for (let f = 0; f < 4; f++) { const m = buildInterior('tower' + f, TOWER_FLOOR, 'tower', f); maps[m.id] = m; }
  const top = buildInterior('tower4', TOWER_TOP, 'tower', 4); maps[top.id] = top;
  top.objs.push({ k: 'legend', id: 'legend71', sp: 71, lv: 60, x: top.marks.L.x, y: top.marks.L.y, dir: 'd' });
  maps.town0.objs.push({ k: 'legend', id: 'legend73', sp: 73, lv: 70, x: 12, y: 10, dir: 'd' });
  const cave = buildCave(); maps[cave.id] = cave;
  built = { maps };
  return built;
}

function parseBuildings(m) {
  m.builds = [];
  const seen = new Set();
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const c = m.rows[y][x];
    if (!BUILD.includes(c) || seen.has(x + ',' + y)) continue;
    let w = 0, h = 0;
    while (m.rows[y][x + w] === c) w++;
    while (m.rows[y + h] && m.rows[y + h][x] === c) h++;
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) seen.add(xx + ',' + yy);
    m.builds.push({ k: c, x, y, w, h, dx: x + Math.floor(w / 2), dy: y + h - 1 });
  }
}

function buildTown(id, reg, i) {
  const rows = reg.tpl.slice();
  if (i === 7) { for (const y of [9, 10]) rows[y] = rows[y].slice(0, 13) + 'VV' + rows[y].slice(15); }
  const m = { id, kind: 'town', name: reg.town, region: i, theme: reg.theme, rows, w: rows[0].length, h: rows.length, objs: [], signs: [], enc: null };
  parseBuildings(m);
  // 표지판
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (rows[y][x] === 's') m.signs.push({ x, y, t: reg.town + ' — ' + (i === 0 ? '꿈이 시작되는 마을' : GYMS[i - 1].n + '이 있는 마을') });
  // 주민 두 명
  const spots = [];
  for (let y = 2; y < m.h - 2; y++) for (let x = 1; x < m.w - 1; x++) if (rows[y][x] === '.' && rows[y + 1][x] !== '~' && Math.abs(x - 8) > 2) spots.push([x, y]);
  const R = rng(reg.seed * 7);
  TOWN_NPC[i].forEach(([who, line], k) => {
    const [x, y] = spots[Math.floor(R() * spots.length)];
    spots.splice(spots.indexOf(spots.find((s) => s[0] === x && s[1] === y)), 1);
    m.objs.push({ k: 'npc', id: id + '-n' + k, x, y, dir: 'd', look: 'v' + ((i * 2 + k) % 8), who, say: [line], wander: 1 });
  });
  // 북쪽 출구 길잡이 (배지 i개 필요, 시작 마을은 첫 친구를 받으면)
  m.objs.push({ k: 'guard', id: id + '-gate', x: 8, y: 1, dir: 'd', look: 'guard', need: i, who: '길잡이' });
  return m;
}

const TR_CLASSES = [
  ['꿈요정 소년', 'v1'], ['꿈요정 소녀', 'v2'], ['곤충 채집가', 'v3'], ['꽃 소녀', 'v4'], ['낚시꾼', 'v5'], ['등산가', 'v6'],
  ['별 관측가', 'v7'], ['수련생', 'v0'], ['소풍 가는 아이', 'v2'], ['할아버지', 'v6'], ['피아노 소녀', 'v4'], ['요리사', 'v5']
];
const TR_LINES = [
  ['눈이 마주쳤으니 승부야!', '으앙, 졌다!'], ['내 꿈요정 자랑 좀 할게!', '너희 꿈요정 정말 멋지다…'], ['이 길은 내가 지킨다!', '지나가도 좋아…'],
  ['기다리고 있었어!', '다음엔 안 질 거야!'], ['같이 놀자! 꿈요정 승부로!', '재밌었다! 또 하자!'], ['훈련의 성과를 보여 주지!', '아직 수련이 부족했군…'],
  ['꿈요정끼리 인사부터 할까?', '좋은 인사였어!'], ['조금만 쉬려 했는데… 승부!', '이제 진짜로 쉬어야겠다']
];
function buildRoute(id, reg, i) {
  const r = genRoute(reg.seed, reg.rh, { ponds: reg.ponds, trainers: reg.rt, water: reg.water });
  const m = { id, kind: 'route', name: reg.route, region: i, theme: reg.theme, rows: r.rows, w: 17, h: reg.rh, objs: [], signs: [], enc: reg.enc };
  parseBuildings(m);
  const R = rng(reg.seed * 13);
  const lvMax = Math.max(...reg.enc.map((e) => e[2]));
  const pool = reg.enc.filter((e) => e[3] >= 8).map((e) => e[0]);
  r.trainers.forEach((t, k) => {
    const cl = TR_CLASSES[(i * 3 + k) % TR_CLASSES.length];
    const n = 1 + Math.floor(R() * Math.min(3, 1 + i / 2));
    const team = [];
    for (let j = 0; j < n; j++) team.push([pool[Math.floor(R() * pool.length)], lvMax - 1 + Math.floor(k / 2) + (j === n - 1 ? 1 : 0)]);
    const ln = TR_LINES[(i + k * 3) % TR_LINES.length];
    m.objs.push({ k: 'tr', id: id + '-t' + k, x: t.x, y: t.y, dir: t.dir, los: t.los + 1, look: cl[1], who: cl[0], team, ai: 1, money: lvMax * 22, pre: ln[0], lose: ln[1] });
  });
  const LOOT = [['potion', 'ball', 'repel'], ['great', 'potion', 'cure'], ['super', 'b_bodyslam', 'great'], ['revive', 'firestone', 'b_seedbomb'], ['moonstone', 'super', 'b_airslash', 'ether'],
    ['ultra', 'b_earthquake', 'leafstone', 'rare'], ['waterstone', 'b_moonbeam', 'hyper', 'rare'], ['shadowstone', 'b_shadowball', 'dusk', 'b_rest'], ['b_psychic', 'max', 'rare', 'b_calmmind', 'b_hyper']];
  const loot = LOOT[i];
  r.items.forEach((p, k) => m.objs.push({ k: 'item', id: id + '-i' + k, x: p.x, y: p.y, item: loot[k % loot.length], n: loot[k % loot.length] === 'ball' ? 3 : 1 }));
  // 남은 상품 (아이템 자리가 모자라면 길 끝 근처 쓰레기통 대신 표지판 옆에 줌)
  m.extraLoot = loot.slice(r.items.length);
  // 라이벌 아리: 1·3·6·9번 길 (길 위쪽 1/4 지점을 지나가면)
  const rk = { 2: 1, 5: 2, 7: 3 }[i];
  if (rk != null) m.events = [{ y: Math.floor(m.h * 0.3), id: 'rival' + rk, rival: rk }];
  // 표지판 하나 (입구)
  m.signs.push({ x: r.cxs[m.h - 3] + 2 <= 15 ? r.cxs[m.h - 3] + 2 : r.cxs[m.h - 3] - 2, y: m.h - 3, t: reg.route });
  m.rows = m.rows.slice();
  const sg = m.signs[0]; m.rows[sg.y] = m.rows[sg.y].slice(0, sg.x) + 's' + m.rows[sg.y].slice(sg.x + 1);
  return m;
}

function buildInterior(id, rows0, kind, i) {
  const rows = rows0.map((r) => r);
  const m = { id, kind, name: '', idx: i, theme: kind === 'gym' ? 'gym' : 'tower', rows, w: rows[0].length, h: rows.length, objs: [], signs: [], enc: null };
  const marks = {};
  m.rows = rows.map((r, y) => r.split('').map((c, x) => {
    if ('LPQ'.includes(c)) { marks[c] = { x, y }; return '.'; }
    if (c === 'x') m.exit = { x, y };
    if (c === 'u') m.up = { x, y };
    return c;
  }).join(''));
  m.marks = marks;
  if (kind === 'gym') {
    m.name = GYMS[i].n;
    m.dark = i === 6;
    m.objs.push({ k: 'leader', id: 'leader' + i, gym: i, x: marks.L.x, y: marks.L.y, dir: 'd' });
    const gt = [[0, 'P', 'r'], [1, 'Q', 'l']];
    for (const [k, c] of gt) {
      if (!marks[c]) continue;
      const t = GYMS[i].t, pool = REGIONS[i].enc.map((e) => e[0]);
      const lv = GYMS[i].lv - 3 - k;
      const sameType = [];
      for (let sp = 1; sp <= 70; sp++) if (SPECIES_TYPES[sp] && SPECIES_TYPES[sp].includes(t) && ![1, 2, 3, 4, 5, 6, 7, 8, 9].includes(sp)) sameType.push(sp);
      const choose = sameType.filter((s) => STAGE_LV[s] <= lv);
      const team = [[choose[(i + k) % choose.length] || pool[0], lv], [choose[(i + k + 3) % choose.length] || pool[1], lv + 1]];
      m.objs.push({ k: 'tr', id: id + '-t' + k, x: marks[c].x, y: marks[c].y, dir: c === 'P' ? (i === 6 ? 'l' : 'r') : (i === 6 ? 'r' : 'l'), los: i === 6 ? 2 : 3, look: 'v' + ((i + k) % 8), who: '관문 수련생', team, ai: 1, money: lv * 25, pre: '관문지기님께 가려면 나를 넘어야 해!', lose: '관문지기님은 나보다 훨씬 강해!' });
    }
  } else {
    m.name = '꿈의 탑 ' + (i + 1) + '층';
    m.dark = false;
    if (i < 4) {
      const T = TOWER[i];
      T.pair.forEach((g, k) => { const c = k ? 'Q' : 'P'; m.objs.push({ k: 'elite', id: 'elite' + i + '-' + k, gym: g, floor: i, x: marks[c].x, y: marks[c].y, dir: 'd' }); });
    } else m.objs.push({ k: 'champ', id: 'champ', x: marks.L.x, y: marks.L.y, dir: 'd' });
  }
  return m;
}

function buildCave() {
  const r = genRoute(2027, 44, { ponds: 3, trainers: 0, items: 5, grass: 12 });
  const rows = r.rows.map((row, y) => row.replace(/=/g, y > 1 ? ',' : '.').replace(/f/g, '.'));
  // 위쪽 끝: 전설의 자리
  rows[0] = 'TTTTTTTTTTTTTTTTT';
  const m = { id: 'cave', kind: 'cave', name: '그림자 동굴', region: 7, theme: 'cave', rows, w: 17, h: 44, objs: [], signs: [], enc: CAVE_ENC, dark: true };
  parseBuildings(m);
  m.objs.push({ k: 'legend', id: 'legend72', sp: 72, lv: 65, x: 8, y: 1, dir: 'd' });
  const loot = ['rare', 'max', 'ultra', 'rare', 'hyper'];
  r.items.forEach((p, k) => m.objs.push({ k: 'item', id: 'cave-i' + k, x: p.x, y: p.y, item: loot[k % 5], n: 1 }));
  m.s = 'town7door';
  return m;
}

// 관문 수련생 팀 고르기용 (data.js를 부르지 않으려고 숫자만): 종별 속성·처음 나오는 레벨
import { SPECIES } from './data.js';
const SPECIES_TYPES = {}, STAGE_LV = {};
for (const k in SPECIES) {
  SPECIES_TYPES[k] = SPECIES[k].types;
  STAGE_LV[k] = 0;
}
for (const k in SPECIES) {
  const e = SPECIES[k].evo;
  if (!e) continue;
  for (const x of [].concat(e)) STAGE_LV[x.to] = Math.max(STAGE_LV[x.to], STAGE_LV[k], x.lv || 25);
}
for (const k in SPECIES) {
  const e = SPECIES[k].evo;
  if (!e) continue;
  for (const x of [].concat(e)) STAGE_LV[x.to] = Math.max(STAGE_LV[x.to], STAGE_LV[k] + 1, x.lv || 25);
}

export function tileAt(m, x, y) { return (m.rows[y] && m.rows[y][x]) || 'T'; }
