// 케모미미 꿈섬 개척기: 표 (아이템, 섬의 물건, 만들기, 몬스터, 친구, 던전, 할 일)
import { PALETTES } from '../../../assets/kemo/char.js';

// ───────── 땅 (칸) ─────────
export const T = {
  DEEP: 0, WATER: 1, SAND: 2, GRASS: 3, FOREST: 4, DIRT: 5, CLIFF: 6, FOG: 7,
  BRIDGE: 8, FWOOD: 9, FSTONE: 10, FBRICK: 11, FRUG: 12,
  DFLOOR: 13, DWALL: 14, PIT: 15, DWATER: 16, ICE: 17, RUIN: 18
};
// 걸을 수 없는 땅
export const SOLID_T = new Set([T.DEEP, T.WATER, T.CLIFF, T.FOG, T.DWALL, T.DWATER, T.RUIN]);
// 짓는 바닥(직접 깐 바닥: 밤 몬스터가 안 나옴)
export const FLOOR_T = new Set([T.BRIDGE, T.FWOOD, T.FSTONE, T.FBRICK, T.FRUG]);

// ───────── 아이템 ─────────
// i: 그림 글자(없으면 draw.js가 도구를 그림), sell: 파는 값, heal: 먹으면 회복(반 칸 단위)
// tool: axe|pick|shovel|hammer|sword, tier, dmg / place: 놓는 물건 / floor: 까는 바닥 / plant: 심는 물건
export const ITEMS = {
  branch: { n: '나뭇가지', i: '🥢', sell: 1 },
  wood: { n: '통나무', i: '🪵', sell: 2 },
  stone: { n: '돌', i: '🪨', sell: 1 },
  fiber: { n: '풀줄기', i: '🌿', sell: 1 },
  coal: { n: '석탄', i: '⚫', sell: 3 },
  copper_ore: { n: '구리 광석', i: '🟤', sell: 4 },
  copper: { n: '구리 주괴', i: '🟧', sell: 10 },
  sand: { n: '모래', i: '🟨', sell: 1 },
  clay: { n: '진흙', i: '🟫', sell: 2 },
  glass: { n: '유리', i: '🔷', sell: 6 },
  brick: { n: '벽돌', i: '🧱', sell: 5 },
  shell: { n: '조개껍데기', i: '🐚', sell: 4 },
  flower: { n: '꽃', i: '🌸', sell: 2 },
  jelly: { n: '말랑 젤리', i: '💧', sell: 3 },
  wing: { n: '꿈박쥐 날개', i: '🪶', sell: 5 },
  claw: { n: '게 집게', i: '🦀', sell: 6 },
  spore: { n: '반짝 포자', i: '✨', sell: 4 },
  nightmare: { n: '악몽 조각', i: '🔮', sell: 12 },
  pearl: { n: '꿈 진주', i: '⚪', sell: 40 },
  acorn: { n: '도토리', i: '🌰', sell: 1, plant: 'sapling' },
  berry: { n: '산딸기', i: '🍓', heal: 1, sell: 2 },
  apple: { n: '사과', i: '🍎', heal: 2, sell: 3 },
  coconut: { n: '코코넛', i: '🥥', heal: 2, sell: 4 },
  mushroom: { n: '버섯', i: '🍄', heal: 1, sell: 2 },
  cooked_mush: { n: '구운 버섯', i: '🍢', heal: 3, sell: 5 },
  skewer: { n: '과일 꼬치', i: '🍡', heal: 5, sell: 9 },
  soup: { n: '코코넛 수프', i: '🥣', heal: 8, sell: 15 },
  pie: { n: '산딸기 파이', i: '🥧', heal: 12, sell: 24 },
  star: { n: '별조각', i: '⭐', sell: 0, keep: true },
  // 도구 (draw.js가 그림)
  stone_axe: { n: '돌도끼', tool: 'axe', tier: 1, dmg: 2, stack: 1 },
  copper_axe: { n: '구리 도끼', tool: 'axe', tier: 2, dmg: 3, stack: 1 },
  stone_pick: { n: '돌곡괭이', tool: 'pick', tier: 1, dmg: 2, stack: 1 },
  copper_pick: { n: '구리 곡괭이', tool: 'pick', tier: 2, dmg: 3, stack: 1 },
  shovel: { n: '삽', tool: 'shovel', tier: 1, dmg: 1, stack: 1 },
  hammer: { n: '망치', tool: 'hammer', tier: 1, dmg: 1, stack: 1 },
  stick_sword: { n: '막대 검', tool: 'sword', tier: 0, dmg: 2, stack: 1 },
  stone_sword: { n: '돌 검', tool: 'sword', tier: 1, dmg: 3, stack: 1 },
  copper_sword: { n: '구리 검', tool: 'sword', tier: 2, dmg: 5, stack: 1 },
  // 놓는 것
  torch: { n: '횃불', i: '🔥', place: 'torch', sell: 1 },
  bench: { n: '작업대', i: '🛠️', place: 'bench' },
  campfire: { n: '모닥불', i: '🏕️', place: 'campfire' },
  furnace: { n: '화로', i: '🏭', place: 'furnace' },
  chest: { n: '상자', i: '📦', place: 'chest' },
  bed: { n: '침대', i: '🛏️', place: 'bed' },
  wall_wood: { n: '나무 벽', i: '🟫', place: 'wall_wood', col: '#a8774a' },
  wall_stone: { n: '돌 벽', i: '⬜', place: 'wall_stone', col: '#9aa0b4' },
  wall_brick: { n: '벽돌 벽', i: '🟥', place: 'wall_brick', col: '#c8644e' },
  window: { n: '유리창', i: '🪟', place: 'window' },
  fence: { n: '울타리', i: '🚧', place: 'fence' },
  door: { n: '문', i: '🚪', place: 'door' },
  lamp: { n: '등불', i: '🏮', place: 'lamp' },
  streetlamp: { n: '가로등', i: '💡', place: 'streetlamp' },
  table: { n: '탁자', i: '🪑', place: 'table' },
  chair: { n: '의자', i: '💺', place: 'chair' },
  sofa: { n: '폭신 소파', i: '🛋️', place: 'sofa' },
  pot: { n: '꽃 화분', i: '🪴', place: 'pot' },
  flowerbed: { n: '꽃밭', i: '💐', place: 'flowerbed' },
  statue: { n: '별 조각상', i: '🗿', place: 'statue' },
  flag: { n: '깃발', i: '🚩', place: 'flag' },
  nameplate: { n: '문패', i: '🪧', place: 'nameplate' },
  floor_wood: { n: '나무 바닥', i: '🟧', floor: T.FWOOD },
  path_stone: { n: '돌길', i: '◻️', floor: T.FSTONE },
  floor_brick: { n: '벽돌 바닥', i: '🟥', floor: T.FBRICK },
  rug: { n: '폭신 깔개', i: '🟪', floor: T.FRUG },
  bridge: { n: '나무 다리', i: '🌉', floor: T.BRIDGE }
};
for (const [id, it] of Object.entries(ITEMS)) { it.id = id; if (!it.stack) it.stack = 99; if (it.sell == null) it.sell = 2; }

// ───────── 섬의 물건 (칸 위) ─────────
// k: natural(자연: 다시 자람) | built(지은 것: 망치로 되돌림) | fixed(정해진 곳)
// tool/tier/hp: 부수는 도구, drops: [[아이템, 최소, 최대, 확률]], regrow: 며칠 뒤 다시 자람(0=안 자람)
export const OBJ_LIST = [
  null,
  { id: 'tree', n: '나무', k: 'natural', solid: 1, tool: 'axe', tier: 1, hp: 4, drops: [['wood', 3, 4], ['acorn', 1, 1, 0.45], ['apple', 1, 1, 0.2]], regrow: 3, tall: 1 },
  { id: 'pine', n: '전나무', k: 'natural', solid: 1, tool: 'axe', tier: 1, hp: 5, drops: [['wood', 4, 5], ['acorn', 1, 1, 0.35]], regrow: 3, tall: 1 },
  { id: 'palm', n: '야자나무', k: 'natural', solid: 1, tool: 'axe', tier: 1, hp: 3, drops: [['wood', 2, 3], ['coconut', 1, 2]], regrow: 3, tall: 1 },
  { id: 'bush', n: '산딸기 덤불', k: 'natural', solid: 1, tool: 'hand', hp: 1, drops: [['berry', 2, 3], ['branch', 0, 1]], grow: null, after: 'bush_e', regrow: 2 },
  { id: 'bush_e', n: '빈 덤불', k: 'natural', solid: 1, tool: 'axe', tier: 1, hp: 2, drops: [['branch', 1, 2], ['fiber', 1, 2]], grow: { to: 'bush', days: 1 }, regrow: 2 },
  { id: 'twig', n: '나뭇가지', k: 'natural', tool: 'hand', hp: 1, drops: [['branch', 1, 2]], regrow: 1, flat: 1 },
  { id: 'pebble', n: '조약돌', k: 'natural', tool: 'hand', hp: 1, drops: [['stone', 1, 2]], regrow: 1, flat: 1 },
  { id: 'tuft', n: '풀숲', k: 'natural', tool: 'hand', hp: 1, drops: [['fiber', 1, 2], ['acorn', 1, 1, 0.05]], regrow: 1, flat: 1 },
  { id: 'flower', n: '꽃', k: 'natural', tool: 'hand', hp: 1, drops: [['flower', 1, 1]], regrow: 2, flat: 1 },
  { id: 'mushroom', n: '버섯', k: 'natural', tool: 'hand', hp: 1, drops: [['mushroom', 1, 1], ['spore', 1, 1, 0.2]], regrow: 2, flat: 1 },
  { id: 'shell', n: '조개', k: 'natural', tool: 'hand', hp: 1, drops: [['shell', 1, 1], ['pearl', 1, 1, 0.02]], regrow: 1, flat: 1 },
  { id: 'driftwood', n: '떠내려온 나무', k: 'natural', tool: 'hand', hp: 1, drops: [['wood', 1, 2], ['branch', 1, 1]], regrow: 2, flat: 1 },
  { id: 'rock', n: '바위', k: 'natural', solid: 1, tool: 'pick', tier: 1, hp: 3, drops: [['stone', 3, 4], ['coal', 1, 1, 0.3]], regrow: 3 },
  { id: 'copper_rock', n: '구리 바위', k: 'natural', solid: 1, tool: 'pick', tier: 1, hp: 5, drops: [['copper_ore', 2, 3], ['stone', 1, 2], ['coal', 1, 1, 0.3]], regrow: 4 },
  { id: 'boulder', n: '큰 바위', k: 'natural', solid: 1, tool: 'pick', tier: 2, hp: 7, drops: [['stone', 6, 8], ['coal', 1, 2]], regrow: 0 },
  { id: 'bramble', n: '가시덤불', k: 'natural', solid: 1, tool: 'axe', tier: 2, hp: 3, drops: [['fiber', 2, 3]], regrow: 0, fire: 1 },
  { id: 'sapling', n: '묘목', k: 'natural', tool: 'hand', hp: 1, drops: [['acorn', 1, 1]], grow: { to: 'tree', days: 2 }, regrow: 0, flat: 1 },
  // 지은 것
  { id: 'bench', n: '작업대', k: 'built', solid: 1, station: 'bench', item: 'bench' },
  { id: 'campfire', n: '모닥불', k: 'built', solid: 1, station: 'fire', light: 5, item: 'campfire' },
  { id: 'furnace', n: '화로', k: 'built', solid: 1, station: 'furnace', light: 2.5, item: 'furnace' },
  { id: 'chest', n: '상자', k: 'built', solid: 1, use: 'chest', item: 'chest' },
  { id: 'bed', n: '침대', k: 'built', solid: 1, use: 'bed', item: 'bed' },
  { id: 'wall_wood', n: '나무 벽', k: 'built', solid: 1, wall: 1, item: 'wall_wood', tall: 1 },
  { id: 'wall_stone', n: '돌 벽', k: 'built', solid: 1, wall: 1, item: 'wall_stone', tall: 1 },
  { id: 'wall_brick', n: '벽돌 벽', k: 'built', solid: 1, wall: 1, item: 'wall_brick', tall: 1 },
  { id: 'window', n: '유리창', k: 'built', solid: 1, wall: 1, item: 'window', tall: 1 },
  { id: 'fence', n: '울타리', k: 'built', solid: 1, item: 'fence' },
  { id: 'door', n: '문', k: 'built', solid: 1, use: 'door', wall: 1, item: 'door', tall: 1 },
  { id: 'torch', n: '횃불', k: 'built', light: 4.5, item: 'torch' },
  { id: 'lamp', n: '등불', k: 'built', solid: 1, light: 7, item: 'lamp' },
  { id: 'streetlamp', n: '가로등', k: 'built', solid: 1, light: 9, item: 'streetlamp', tall: 1 },
  { id: 'table', n: '탁자', k: 'built', solid: 1, item: 'table' },
  { id: 'chair', n: '의자', k: 'built', item: 'chair' },
  { id: 'sofa', n: '폭신 소파', k: 'built', solid: 1, item: 'sofa' },
  { id: 'pot', n: '꽃 화분', k: 'built', solid: 1, item: 'pot' },
  { id: 'flowerbed', n: '꽃밭', k: 'built', item: 'flowerbed', flat: 1 },
  { id: 'statue', n: '별 조각상', k: 'built', solid: 1, item: 'statue', tall: 1 },
  { id: 'flag', n: '깃발', k: 'built', item: 'flag', tall: 1 },
  { id: 'nameplate', n: '문패', k: 'built', solid: 1, use: 'nameplate', item: 'nameplate' },
  // 정해진 곳
  { id: 'altar', n: '꿈의 제단', k: 'fixed', solid: 1, use: 'altar', light: 4 },
  { id: 'cave', n: '파도 동굴 입구', k: 'fixed', use: 'enter', to: 'd1' },
  { id: 'temple', n: '뿌리 사원 입구', k: 'fixed', use: 'enter', to: 'd2' },
  { id: 'wchest', n: '보물 상자', k: 'fixed', solid: 1, use: 'wchest' },
  { id: 'sign', n: '표지판', k: 'fixed', solid: 1, use: 'sign' },
  { id: 'raft', n: '부서진 뗏목', k: 'fixed', solid: 1 },
  { id: 'pillar', n: '오래된 기둥', k: 'fixed', solid: 1, tall: 1 },
  // 던전
  { id: 'block', n: '돌 블록', k: 'dun', solid: 1 },
  { id: 'plate', n: '누름판', k: 'dun', flat: 1 },
  { id: 'brazier', n: '화로대', k: 'dun', solid: 1, use: 'brazier' },
  { id: 'lever', n: '레버', k: 'dun', solid: 1, use: 'lever' },
  { id: 'gate', n: '철창', k: 'dun', solid: 1 },
  { id: 'lock', n: '잠긴 문', k: 'dun', solid: 1, use: 'lock' },
  { id: 'bossdoor', n: '큰 자물쇠 문', k: 'dun', solid: 1, use: 'bossdoor' },
  { id: 'dchest', n: '보물 상자', k: 'dun', solid: 1, use: 'dchest' },
  { id: 'jar', n: '항아리', k: 'dun', solid: 1, hp: 1, tool: 'hand' },
  { id: 'spike', n: '가시', k: 'dun', flat: 1 },
  { id: 'wtorch', n: '벽 횃불', k: 'dun', solid: 1, light: 4.5 },
  { id: 'exit', n: '나가는 계단', k: 'dun', use: 'exit', flat: 1 },
  { id: 'cage', n: '꿈의 새장', k: 'dun', solid: 1, use: 'cage' }
];
export const OBJ = {};
OBJ_LIST.forEach((o, i) => { if (o) { o.i = i; OBJ[o.id] = o; } });

// ───────── 만들기 ─────────
// at: hand(어디서나) | bench(작업대) | fire(모닥불) | furnace(화로) / bp: 설계도가 있어야 함
export const RECIPES = [
  { out: 'stone_axe', need: { branch: 2, stone: 2, fiber: 2 }, at: 'hand' },
  { out: 'stone_pick', need: { branch: 2, stone: 3, fiber: 2 }, at: 'hand' },
  { out: 'stick_sword', need: { branch: 3, fiber: 1 }, at: 'hand' },
  { out: 'torch', n: 2, need: { branch: 1, fiber: 1 }, at: 'hand' },
  { out: 'bench', need: { wood: 6, stone: 2 }, at: 'hand' },
  { out: 'campfire', need: { branch: 4, stone: 4 }, at: 'hand' },
  { out: 'stone_sword', need: { wood: 2, stone: 5, fiber: 2 }, at: 'bench' },
  { out: 'shovel', need: { wood: 2, stone: 2, branch: 1 }, at: 'bench' },
  { out: 'hammer', need: { wood: 2, stone: 3 }, at: 'bench' },
  { out: 'chest', need: { wood: 8 }, at: 'bench' },
  { out: 'bed', need: { wood: 6, fiber: 8, flower: 2 }, at: 'bench' },
  { out: 'wall_wood', n: 2, need: { wood: 2 }, at: 'bench' },
  { out: 'fence', n: 3, need: { wood: 1, branch: 2 }, at: 'bench' },
  { out: 'door', need: { wood: 4 }, at: 'bench' },
  { out: 'floor_wood', n: 3, need: { wood: 1 }, at: 'bench' },
  { out: 'path_stone', n: 3, need: { stone: 2 }, at: 'bench' },
  { out: 'bridge', need: { wood: 2, fiber: 2 }, at: 'bench' },
  { out: 'table', need: { wood: 4 }, at: 'bench' },
  { out: 'chair', need: { wood: 3 }, at: 'bench' },
  { out: 'nameplate', need: { wood: 3, flower: 1 }, at: 'bench' },
  { out: 'wall_stone', n: 2, need: { stone: 4 }, at: 'bench' },
  { out: 'furnace', need: { stone: 12, clay: 3 }, at: 'bench' },
  { out: 'pot', need: { clay: 2, flower: 1 }, at: 'bench' },
  { out: 'copper_axe', need: { copper: 3, wood: 2 }, at: 'bench' },
  { out: 'copper_pick', need: { copper: 3, wood: 2 }, at: 'bench' },
  { out: 'copper_sword', need: { copper: 4, wood: 1, nightmare: 1 }, at: 'bench' },
  { out: 'lamp', need: { copper: 1, glass: 1, coal: 1 }, at: 'bench' },
  { out: 'wall_brick', n: 2, need: { brick: 2 }, at: 'bench' },
  { out: 'floor_brick', n: 3, need: { brick: 1 }, at: 'bench' },
  { out: 'window', n: 2, need: { glass: 1, wood: 1 }, at: 'bench' },
  { out: 'streetlamp', need: { copper: 2, glass: 1, coal: 1, stone: 2 }, at: 'bench', bp: 'streetlamp' },
  { out: 'sofa', need: { wood: 4, fiber: 6, jelly: 2 }, at: 'bench', bp: 'sofa' },
  { out: 'rug', n: 4, need: { fiber: 4, flower: 2 }, at: 'bench', bp: 'rug' },
  { out: 'flowerbed', n: 2, need: { flower: 3, clay: 1 }, at: 'bench', bp: 'flowerbed' },
  { out: 'statue', need: { stone: 10, pearl: 1 }, at: 'bench', bp: 'statue' },
  { out: 'flag', need: { branch: 2, fiber: 4, flower: 1 }, at: 'bench', bp: 'flag' },
  { out: 'cooked_mush', need: { mushroom: 1 }, at: 'fire' },
  { out: 'skewer', need: { berry: 3, apple: 1, branch: 1 }, at: 'fire' },
  { out: 'soup', need: { coconut: 1, mushroom: 2 }, at: 'fire' },
  { out: 'pie', need: { berry: 6, apple: 2, coconut: 1 }, at: 'fire', bp: 'pie' },
  { out: 'coal', need: { wood: 2 }, at: 'furnace' },
  { out: 'copper', need: { copper_ore: 2, coal: 1 }, at: 'furnace' },
  { out: 'glass', need: { sand: 3, coal: 1 }, at: 'furnace' },
  { out: 'brick', n: 2, need: { clay: 2, coal: 1 }, at: 'furnace' }
];
export const STATION_NAME = { hand: '손으로', bench: '작업대', fire: '모닥불', furnace: '화로' };
export const BLUEPRINTS = {
  streetlamp: '가로등 설계도', sofa: '폭신 소파 설계도', rug: '폭신 깔개 설계도', flowerbed: '꽃밭 설계도',
  statue: '별 조각상 설계도', flag: '깃발 설계도', pie: '산딸기 파이 요리법'
};

// ───────── 몬스터 ─────────
// ai: hop(통통) crab(옆걸음 돌진) bat(파닥) shooter(제자리 쏘기) wisp(떠다니며 쏘기) knight(앞을 막는 껍데기) gob(달려듦)
export const FOES = {
  slime: { n: '젤리 슬라임', hp: 3, dmg: 1, spd: 1.6, r: 0.32, ai: 'hop', col: '#7fd89a', drops: [['jelly', 1, 1, 0.7]], coin: 1 },
  crab: { n: '모래게', hp: 4, dmg: 1, spd: 2.2, r: 0.34, ai: 'crab', col: '#f07a5a', drops: [['claw', 1, 1, 0.45], ['shell', 1, 1, 0.3]], coin: 2 },
  nslime: { n: '악몽 슬라임', hp: 6, dmg: 2, spd: 1.9, r: 0.36, ai: 'hop', col: '#9a6ad8', drops: [['nightmare', 1, 1, 0.35], ['jelly', 1, 1, 0.5]], coin: 3 },
  bat: { n: '꿈박쥐', hp: 3, dmg: 1, spd: 3.2, r: 0.3, ai: 'bat', col: '#6a5a9a', drops: [['wing', 1, 1, 0.5]], coin: 2 },
  shroom: { n: '가시 버섯', hp: 5, dmg: 1, spd: 0, r: 0.36, ai: 'shooter', col: '#e05a7a', drops: [['spore', 1, 2, 0.8], ['mushroom', 1, 1, 0.5]], coin: 2 },
  wisp: { n: '도깨비불', hp: 4, dmg: 2, spd: 1.5, r: 0.3, ai: 'wisp', col: '#6ad8ff', drops: [['nightmare', 1, 1, 0.4], ['coal', 1, 1, 0.5]], coin: 3 },
  knight: { n: '소라 기사', hp: 9, dmg: 2, spd: 1.4, r: 0.4, ai: 'knight', col: '#e8c08a', drops: [['shell', 1, 2], ['pearl', 1, 1, 0.08]], coin: 6 },
  gob: { n: '뿌리 도깨비', hp: 6, dmg: 2, spd: 2.4, r: 0.36, ai: 'gob', col: '#8a6a3a', drops: [['wood', 1, 2, 0.6], ['acorn', 1, 1, 0.4]], coin: 4 },
  boss_crab: { n: '악몽 대게', hp: 70, dmg: 2, spd: 2.6, r: 1.1, ai: 'boss_crab', col: '#e0485a', boss: 1, coin: 60 },
  boss_vine: { n: '덩굴 여왕', hp: 95, dmg: 2, spd: 1.2, r: 1.0, ai: 'boss_vine', col: '#5ab05a', boss: 1, coin: 90 }
};
// 섬의 구역마다 나오는 몬스터 (낮/밤)
export const SPAWN = {
  beach: { day: ['crab', 'crab', 'slime'], night: ['nslime', 'crab', 'bat'] },
  meadow: { day: ['slime', 'slime'], night: ['nslime', 'nslime', 'bat'] },
  forest: { day: ['slime', 'shroom', 'gob'], night: ['nslime', 'wisp', 'bat', 'gob'] }
};

// ───────── 친구 ─────────
// skill: 그 친구를 구하면(또는 주인공이면) 쓸 수 있는 특기
export const FRIENDS = {
  miyu: { n: '미유', ch: PALETTES.cat, motto: '일단 해 보자냥!', skill: { n: '냥냥 펀치', cd: 4, d: '앞으로 주먹을 다섯 번 날려요' } },
  koko: { n: '코코', ch: PALETTES.fox, motto: '들켰다? 그럼 다음 장난!', skill: { n: '여우불', cd: 2.5, d: '불덩이를 던져요. 가시덤불을 태우고 화로대에 불을 붙여요' } },
  ru: { n: '루', ch: PALETTES.wolf, motto: '…괜찮아. 내가 갈게.', skill: { n: '달빛 돌진', cd: 3, d: '앞으로 쏜살같이 달려 부딪힌 적을 베어요. 달리는 동안 다치지 않아요' } },
  bori: { n: '보리', ch: PALETTES.bear, motto: '천천히, 그래도 끝까지.', skill: { n: '땅 울리기', cd: 6, d: '땅을 쿵! 둘레의 적을 기절시키고 큰 바위도 부숴요' } },
  toto: { n: '토토', ch: PALETTES.rabbit, motto: '오늘도 조금씩 자라자.', skill: { n: '얼음 꽃', cd: 5, d: '둘레의 적을 얼리고, 앞의 물을 잠깐 얼려 건널 수 있게 해요' } },
  kongi: { n: '콩이', ch: PALETTES.dog, motto: '킁킁, 여기 뭔가 있어!', skill: { n: '킁킁 탐지', cd: 12, d: '30초 동안 근처에 묻힌 보물과 보물 상자가 반짝여요' } },
  momo: { n: '모모', ch: PALETTES.hamster, motto: '배고프면 아무것도 못 해!', skill: { n: '볼주머니 간식', cd: 40, d: '숨겨 둔 간식을 먹고 하트 세 칸을 회복해요' } },
  poko: { n: '포코', ch: PALETTES.tanuki, motto: '펑! 이번엔 뭐로 변할까?', skill: { n: '둔갑', cd: 8, d: '3초 동안 돌로 변해 다치지 않고, 적이 나를 잊어요' } },
  nabi: { n: '나비', ch: { animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' }, motto: '찾았다! …아니, 숨었다!', skill: { n: '살금살금', cd: 9, d: '5초 동안 적이 나를 못 보고 빨라져요. 어둠 속에서도 잘 보여요' } },
  ari: { n: '아리', ch: { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' } }
};
export const HEROES = ['miyu', 'koko', 'ru', 'bori', 'toto', 'kongi', 'momo', 'poko', 'nabi'];
// 던전에 갇힌 친구 순서 (주인공은 빼고 앞에서부터)
export const RESCUE_ORDER = ['bori', 'toto', 'koko', 'kongi', 'momo', 'ru', 'poko', 'miyu', 'nabi'];
// 친구 가게: 친구마다 파는 것 [아이템 또는 'bp:설계도' 또는 'heart', 값]
export const SHOP = {
  miyu: [['bp:sofa', 60], ['cooked_mush', 8], ['bp:pie', 80], ['torch', 3]],
  koko: [['bp:flag', 40], ['torch', 3], ['coal', 6], ['bp:streetlamp', 90]],
  ru: [['bp:streetlamp', 90], ['stone_sword', 30], ['coal', 6], ['bridge', 8]],
  bori: [['bp:statue', 120], ['wood', 4], ['stone', 3], ['bp:flowerbed', 50]],
  toto: [['bp:flowerbed', 50], ['acorn', 3], ['flower', 4], ['bp:rug', 50]],
  kongi: [['bp:flag', 40], ['bridge', 8], ['skewer', 16], ['shovel', 20]],
  momo: [['bp:pie', 80], ['berry', 3], ['apple', 5], ['soup', 25]],
  poko: [['bp:rug', 50], ['clay', 4], ['glass', 12], ['bp:sofa', 60]],
  nabi: [['bp:streetlamp', 90], ['lamp', 45], ['torch', 3], ['bp:statue', 120]]
};
// 친구 부탁 (날마다 하나): [아이템, 개수]
export const REQUESTS = [['wood', 10], ['stone', 10], ['fiber', 12], ['flower', 5], ['mushroom', 4], ['berry', 6], ['shell', 4], ['coconut', 2], ['apple', 2], ['jelly', 3], ['coal', 3], ['clay', 4], ['cooked_mush', 2], ['claw', 2], ['spore', 3], ['copper', 2], ['wing', 2], ['skewer', 1], ['glass', 2], ['brick', 4]];

// ───────── 던전 ─────────
// 방 칸 11×7 (w·h칸을 합치면 (12w-1)×(8h-1)). 글자: # 벽 . 바닥 ~ 물 P 구덩이 ^ 가시 B 돌 블록 o 항아리 T 벽 횃불
//   S 나가는 계단 C 보물 상자 H 방을 비우면 나타나는 상자 e 몬스터(foes) E 센 몬스터(tough) X 보스
//   a~i 누름판(철창 1~9), j~r 화로대(철창 1~9), s~w 레버(철창 1~5)
// doors: [방x, 방y, 'E'(오른쪽)|'N'(위), 종류] 종류: '.' 열림, 'L' 작은 열쇠, 'Z' 큰 자물쇠, '1'~'9' 철창
export const DUNGEONS = {
  d1: {
    n: '파도 동굴', friendSlot: 0, cols: 3, rows: 5, theme: { floor: '#3a4a6a', floor2: '#34425f', wall: '#1e2640', top: '#56688f', water: '#2a6a9a' },
    dark: true, boss: 'boss_crab', start: [1, 4],
    rooms: [
      { x: 0, y: 0, w: 3, h: 2, boss: 1 },
      { x: 1, y: 4, lit: 1, map: ['T.........T', '...........', '..o.....o..', '...........', '...........', '...........', 'T....S....T'] },
      { x: 0, y: 4, map: ['...........', '.##.....##.', '.#...B...#.', '...........', '.#......a#.', '.##.....##.', '...........'] },
      { x: 2, y: 4, foes: 'crab', chest: 'key', map: ['...........', '..e.....e..', '...........', '.....C.....', '...........', '..e.....e..', 'o.........o'] },
      { x: 1, y: 3, lit: 1, map: ['...........', '.~~~...~~~.', '.~~~...~~~.', '...........', '.~~~...~~~.', '.~~~...~~~.', '...........'] },
      { x: 0, y: 3, foes: 'bat', map: ['j.........j', '...........', '..#..e..#..', '...........', '..#..e..#..', '...........', 'o.........o'] },
      { x: 2, y: 3, chest: 'heart', map: ['....^.^....', '.^^^^.^^^^.', '.^.......^.', '..^^^C^^^..', '.^.......^.', '.^^^^^^^^^.', '...........'] },
      { x: 2, y: 2, foes: 'crab', tough: 'knight', kill: 'chest', chest: 'coins:60', map: ['...........', '..E.....E..', '...........', '.....H.....', '...........', '..o.....o..', '...........'] },
      { x: 1, y: 2, foes: 'bat', map: ['...........', '.#.......#.', '...B...B...', '.....#.....', '..c.....c..', '.#...e...#.', '...........'] },
      { x: 0, y: 2, chest: 'bosskey', foes: 'knight', map: ['...........', '..o.....o..', '...........', '....C...e..', '...........', '..o.....o..', '...........'] }
    ],
    doors: [[0, 4, 'E', '.'], [1, 4, 'E', '.'], [1, 4, 'N', '1'], [0, 3, 'E', '.'], [1, 3, 'E', 'L'], [1, 3, 'N', '2'], [2, 3, 'N', '.'], [0, 2, 'E', '3'], [1, 2, 'N', 'Z']]
  },
  d2: {
    n: '뿌리 사원', friendSlot: 1, cols: 3, rows: 5, theme: { floor: '#3e5a3a', floor2: '#37512f', wall: '#1e3020', top: '#5a7a4a', water: '#2a7a6a' },
    dark: false, boss: 'boss_vine', start: [1, 4],
    rooms: [
      { x: 0, y: 0, w: 3, h: 2, boss: 1 },
      { x: 1, y: 4, map: ['T.........T', '...........', '...#...#...', '...........', '...#...#...', '...........', 'T....S....T'] },
      { x: 1, y: 3, foes: 'gob', kill: '1', map: ['...........', '.#..e.e..#.', '...........', '..e.....e..', '...........', '.#.......#.', '...........'] },
      { x: 0, y: 4, map: ['...........', '.o.......o.', '...........', '.....t.....', '...........', '.o.......o.', '...........'] },
      { x: 0, y: 3, map: ['...........', '.c.......c.', '.....B.....', '...B...B...', '...........', '.....c.....', '...........'] },
      { x: 0, y: 2, chest: 'key', foes: 'shroom', map: ['...........', '..o.....o..', '.e.......e.', '.....C.....', '...........', '..o.....o..', '...........'] },
      { x: 2, y: 4, chest: 'heart', map: ['^^^^...^^^^', '^.........^', '^.^^^^^^^.^', '..^..C..^..', '^.^.....^.^', '^.^^^.^^^.^', '^.........^'] },
      { x: 2, y: 3, dark: 1, foes: 'wisp', map: ['m.........m', '...........', '..#.....#..', '....e.e....', '..#.....#..', '...........', '...........'] },
      { x: 2, y: 2, foes: 'gob', tough: 'knight', kill: 'chest', chest: 'bosskey', map: ['...........', '..E.....E..', '...........', '.....H.....', '...........', '..e.....e..', '...........'] },
      { x: 1, y: 2, foes: 'shroom', map: ['...........', '.PP..e..PP.', '.PP.....PP.', '...........', '.PP.....PP.', '.PP..o..PP.', '...........'] }
    ],
    doors: [[0, 4, 'E', '1'], [1, 4, 'E', '2'], [1, 4, 'N', '.'], [0, 4, 'N', '.'], [0, 3, 'N', '3'], [1, 3, 'N', 'L'], [2, 4, 'N', '.'], [2, 3, 'N', '4'], [1, 2, 'N', 'Z']]
  }
};

// ───────── 이야기 ─────────
export const INTRO = [
  ['ari', '…후후. 또 한 명 떨어졌네.'],
  ['ari', '여긴 내가 꾸는 꿈의 섬이야. 다들 이제 내 꿈속에서 영원히 같이 노는 거야.'],
  ['ari', '친구들? 섬 곳곳에 꼭꼭 숨겨 뒀지. 찾을 수 있으면 찾아 봐.'],
  ['hero', '(…파도 소리. 여긴 어디지? 일단 살 곳부터 만들어야겠어!)']
];
export const ENDING = [
  ['ari', '…벌써 별조각을 두 개나 찾았어?'],
  ['ari', '흥. 아직 눈산이랑 사막, 화산, 구름나라에 친구들이 잔뜩 있다고.'],
  ['hero', '아리, 같이 놀고 싶으면 그냥 말하면 되잖아.'],
  ['ari', '…! 시, 시끄러워! 다음엔 그렇게 쉽지 않을 거야!'],
  ['sys', '꿈의 안개 너머 지역은 다음 업데이트에서 열려요. 그때까지 섬을 마음껏 꾸며 보세요!']
];
export const SIGNS = {
  start: '«꿈섬에 온 걸 환영해. 밤에는 악몽이 돌아다니니까 조심하고. — 아리»',
  river: '«강 건너는 숲. 다리가 있으면 좋을 텐데…» (작업대에서 나무 다리를 만들어 물 위에 깔아요)',
  fog: '짙은 꿈의 안개가 길을 막고 있어요. 지금은 지나갈 수 없어요.',
  cave: '«파도 동굴: 안은 아주 어두움. 횃불을 들고 들어갈 것»',
  temple: '«뿌리 사원: 큰 바위가 입구를 막고 있다. 구리 곡괭이라면…»',
  village: '«꿈의 제단: 별조각을 모아 꿈을 풀어라»'
};
