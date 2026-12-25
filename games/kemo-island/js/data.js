// 케모미미 꿈섬 개척기: 표 (아이템, 섬의 물건, 만들기, 몬스터, 친구, 던전, 할 일)
import { PALETTES } from '../../../assets/kemo/char.js';

// ───────── 땅 (칸) ─────────
export const T = {
  DEEP: 0, WATER: 1, SAND: 2, GRASS: 3, FOREST: 4, DIRT: 5, CLIFF: 6, FOG: 7,
  BRIDGE: 8, FWOOD: 9, FSTONE: 10, FBRICK: 11, FRUG: 12,
  DFLOOR: 13, DWALL: 14, PIT: 15, DWATER: 16, ICE: 17, RUIN: 18,
  // 2차: 눈산·사막·화산과 새 던전
  SNOW: 19, DSAND: 20, LAVA: 21, ASH: 22, SBRIDGE: 23, DICE: 24, DLAVA: 25, FSAND: 26, FOBS: 27, FCLOUD: 28, PYR: 29
};
// 걸을 수 없는 땅
export const SOLID_T = new Set([T.DEEP, T.WATER, T.CLIFF, T.FOG, T.DWALL, T.DWATER, T.RUIN, T.LAVA, T.PYR]);
// 짓는 바닥(직접 깐 바닥: 밤 몬스터가 안 나옴)
export const FLOOR_T = new Set([T.BRIDGE, T.FWOOD, T.FSTONE, T.FBRICK, T.FRUG, T.SBRIDGE, T.FSAND, T.FOBS, T.FCLOUD]);
// 걸어 다니는 땅 (짓기·심기)
export const LAND_T = new Set([T.GRASS, T.SAND, T.FOREST, T.DIRT, T.SNOW, T.DSAND, T.ASH]);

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
  bridge: { n: '나무 다리', i: '🌉', floor: T.BRIDGE },
  // ── 2차: 눈산 ──
  fur: { n: '털뭉치', i: '🧶', sell: 5 },
  ice: { n: '얼음 조각', i: '🧊', sell: 2 },
  ice_crystal: { n: '얼음 결정', i: '❄️', sell: 8 },
  iron_ore: { n: '철광석', i: '⚙️', sell: 6 },
  iron: { n: '철 주괴', i: '🔩', sell: 15 },
  snowball: { n: '눈뭉치', i: '🌨️', sell: 1 },
  fish: { n: '물고기', i: '🐟', heal: 2, sell: 4 },
  frostberry: { n: '서리 열매', i: '🫐', heal: 2, sell: 3 },
  // ── 사막 ──
  cactus: { n: '선인장', i: '🌵', sell: 2 },
  cactus_fruit: { n: '선인장 열매', i: '🍈', heal: 3, sell: 4 },
  scale: { n: '모래뱀 비늘', i: '🐍', sell: 8 },
  sting: { n: '전갈 독침', i: '🦂', sell: 7 },
  bone: { n: '뼈', i: '🦴', sell: 4 },
  sandstone: { n: '사암', i: '🏜️', sell: 2 },
  gold_ore: { n: '금광석', i: '🟡', sell: 10 },
  gold: { n: '금 주괴', i: '🥇', sell: 25 },
  // ── 화산 ──
  ember: { n: '불씨 돌', i: '♨️', sell: 6 },
  obsidian: { n: '흑요석', i: '🌑', sell: 18 },
  magma: { n: '용암 젤리', i: '🟠', sell: 7 },
  fire_crystal: { n: '불꽃 결정', i: '🔶', sell: 12 },
  pepper: { n: '불꽃 고추', i: '🌶️', heal: 2, sell: 4 },
  // ── 구름나라 ──
  cloud: { n: '구름 솜', i: '☁️', sell: 6 },
  tfeather: { n: '천둥 깃털', i: '⚡', sell: 14 },
  star_dust: { n: '별가루', i: '🌟', sell: 20 },
  // 음식
  grilled_fish: { n: '생선 구이', i: '🍤', heal: 5, sell: 9 },
  cocoa: { n: '따끈 코코아', i: '☕', heal: 6, sell: 11 },
  cactus_salad: { n: '선인장 샐러드', i: '🥗', heal: 6, sell: 11 },
  curry: { n: '화산 카레', i: '🍛', heal: 14, sell: 28 },
  star_cake: { n: '별빛 케이크', i: '🍰', heal: 24, sell: 50 },
  // 입는 것 (가방에 있으면 효과)
  coat: { n: '털 외투', i: '🧥', wear: 'cold', stack: 1, sell: 10 },
  sunhat: { n: '밀짚모자', i: '👒', wear: 'heat', stack: 1, sell: 10 },
  icecloak: { n: '얼음 망토', i: '🧣', wear: 'lava', stack: 1, sell: 20 },
  // 도구
  iron_axe: { n: '철 도끼', tool: 'axe', tier: 3, dmg: 4, stack: 1 },
  iron_pick: { n: '철 곡괭이', tool: 'pick', tier: 3, dmg: 4, stack: 1 },
  iron_sword: { n: '철 검', tool: 'sword', tier: 3, dmg: 7, stack: 1 },
  obsidian_axe: { n: '흑요석 도끼', tool: 'axe', tier: 4, dmg: 5, stack: 1 },
  obsidian_pick: { n: '흑요석 곡괭이', tool: 'pick', tier: 4, dmg: 5, stack: 1 },
  obsidian_sword: { n: '흑요석 검', tool: 'sword', tier: 4, dmg: 10, stack: 1 },
  star_sword: { n: '별빛 검', tool: 'sword', tier: 5, dmg: 14, stack: 1 },
  // 놓는 것
  snowman: { n: '눈사람', i: '⛄', place: 'snowman' },
  ice_lamp: { n: '얼음 등불', i: '💠', place: 'ice_lamp' },
  trophy: { n: '금 트로피', i: '🏆', place: 'trophy' },
  wall_sand: { n: '사암 벽', i: '🟨', place: 'wall_sand', col: '#e0c080' },
  lava_lamp: { n: '용암 등', i: '🪔', place: 'lava_lamp' },
  wall_obsidian: { n: '흑요석 벽', i: '⬛', place: 'wall_obsidian', col: '#3e2e58' },
  bookshelf: { n: '책장', i: '📚', place: 'bookshelf' },
  clock: { n: '괘종시계', i: '🕰️', place: 'clock' },
  fountain: { n: '분수', i: '⛲', place: 'fountain' },
  piano: { n: '피아노', i: '🎹', place: 'piano' },
  teddy: { n: '곰 인형', i: '🧸', place: 'teddy' },
  xtree: { n: '반짝 트리', i: '🎄', place: 'xtree' },
  cloud_bed: { n: '구름 침대', i: '🛌', place: 'cloud_bed' },
  fireplace: { n: '벽난로', i: '🧱', place: 'fireplace' },
  floor_sand: { n: '사암 바닥', i: '🟫', floor: T.FSAND },
  floor_obsidian: { n: '흑요석 바닥', i: '🟪', floor: T.FOBS },
  floor_cloud: { n: '구름 바닥', i: '⬜', floor: T.FCLOUD },
  stone_bridge: { n: '돌다리', i: '🪨', floor: T.SBRIDGE }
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
  { id: 'cage', n: '꿈의 새장', k: 'dun', solid: 1, use: 'cage' },
  // ───── 2차 (저장 때문에 늘 끝에 붙임) ─────
  // 눈산
  { id: 'snowpine', n: '눈 덮인 전나무', k: 'natural', solid: 1, tool: 'axe', tier: 1, hp: 5, drops: [['wood', 3, 5], ['snowball', 1, 1, 0.4]], regrow: 3, tall: 1 },
  { id: 'ice_rock', n: '얼음 바위', k: 'natural', solid: 1, tool: 'pick', tier: 1, hp: 3, drops: [['ice', 1, 2], ['stone', 1, 2], ['ice_crystal', 1, 1, 0.2]], regrow: 3 },
  { id: 'iron_rock', n: '철광석 바위', k: 'natural', solid: 1, tool: 'pick', tier: 2, hp: 6, drops: [['iron_ore', 2, 3], ['stone', 1, 2], ['coal', 1, 1, 0.3]], regrow: 4 },
  { id: 'bigice', n: '커다란 얼음', k: 'natural', solid: 1, tool: 'pick', tier: 3, hp: 6, drops: [['ice', 3, 4], ['ice_crystal', 1, 2]], regrow: 0 },
  { id: 'frostbush', n: '서리 열매 덤불', k: 'natural', solid: 1, tool: 'hand', hp: 1, drops: [['frostberry', 2, 3]], after: 'frostbush_e', regrow: 2 },
  { id: 'frostbush_e', n: '빈 서리 덤불', k: 'natural', solid: 1, tool: 'axe', tier: 1, hp: 2, drops: [['branch', 1, 2], ['fiber', 1, 1]], grow: { to: 'frostbush', days: 1 }, regrow: 2 },
  { id: 'snowpile', n: '눈 더미', k: 'natural', tool: 'hand', hp: 1, drops: [['snowball', 1, 2], ['ice', 1, 1, 0.1]], regrow: 1, flat: 1 },
  // 사막
  { id: 'cactus', n: '선인장', k: 'natural', solid: 1, tool: 'axe', tier: 1, hp: 3, drops: [['cactus', 2, 3], ['cactus_fruit', 1, 1, 0.4]], regrow: 3, tall: 1 },
  { id: 'drybush', n: '마른 덤불', k: 'natural', tool: 'hand', hp: 1, drops: [['branch', 1, 2], ['fiber', 1, 1]], regrow: 1, flat: 1 },
  { id: 'sandstone_rock', n: '사암 바위', k: 'natural', solid: 1, tool: 'pick', tier: 1, hp: 3, drops: [['sandstone', 2, 3], ['sand', 1, 1]], regrow: 3 },
  { id: 'gold_rock', n: '금광석 바위', k: 'natural', solid: 1, tool: 'pick', tier: 3, hp: 7, drops: [['gold_ore', 2, 3], ['sandstone', 1, 1]], regrow: 5 },
  { id: 'bones', n: '오래된 뼈', k: 'natural', tool: 'hand', hp: 1, drops: [['bone', 1, 2]], regrow: 3, flat: 1 },
  { id: 'fossil', n: '화석 바위', k: 'natural', solid: 1, tool: 'pick', tier: 2, hp: 5, drops: [['bone', 2, 3], ['stone', 1, 2], ['pearl', 1, 1, 0.06]], regrow: 4 },
  // 화산
  { id: 'ashtree', n: '탄 나무', k: 'natural', solid: 1, tool: 'axe', tier: 2, hp: 4, drops: [['wood', 1, 2], ['coal', 1, 2]], regrow: 3, tall: 1 },
  { id: 'ember_rock', n: '불씨 바위', k: 'natural', solid: 1, tool: 'pick', tier: 2, hp: 5, drops: [['ember', 1, 2], ['coal', 1, 2]], regrow: 4 },
  { id: 'obsidian_rock', n: '흑요석 바위', k: 'natural', solid: 1, tool: 'pick', tier: 3, hp: 7, drops: [['obsidian', 1, 2], ['stone', 1, 1]], regrow: 5 },
  { id: 'pepper', n: '불꽃 고추 덤불', k: 'natural', solid: 1, tool: 'hand', hp: 1, drops: [['pepper', 1, 2]], after: 'pepper_e', regrow: 2 },
  { id: 'pepper_e', n: '빈 고추 덤불', k: 'natural', solid: 1, tool: 'axe', tier: 1, hp: 2, drops: [['branch', 1, 1]], grow: { to: 'pepper', days: 1 }, regrow: 2 },
  { id: 'ashpile', n: '재 더미', k: 'natural', tool: 'hand', hp: 1, drops: [['coal', 1, 1], ['ember', 1, 1, 0.1]], regrow: 1, flat: 1 },
  // 지은 것
  { id: 'snowman', n: '눈사람', k: 'built', solid: 1, item: 'snowman', tall: 1 },
  { id: 'ice_lamp', n: '얼음 등불', k: 'built', solid: 1, light: 8, item: 'ice_lamp' },
  { id: 'trophy', n: '금 트로피', k: 'built', solid: 1, item: 'trophy' },
  { id: 'wall_sand', n: '사암 벽', k: 'built', solid: 1, wall: 1, item: 'wall_sand', tall: 1 },
  { id: 'lava_lamp', n: '용암 등', k: 'built', solid: 1, light: 10, item: 'lava_lamp' },
  { id: 'wall_obsidian', n: '흑요석 벽', k: 'built', solid: 1, wall: 1, item: 'wall_obsidian', tall: 1 },
  { id: 'bookshelf', n: '책장', k: 'built', solid: 1, item: 'bookshelf', tall: 1 },
  { id: 'clock', n: '괘종시계', k: 'built', solid: 1, item: 'clock', tall: 1 },
  { id: 'fountain', n: '분수', k: 'built', solid: 1, item: 'fountain' },
  { id: 'piano', n: '피아노', k: 'built', solid: 1, item: 'piano' },
  { id: 'teddy', n: '곰 인형', k: 'built', item: 'teddy' },
  { id: 'xtree', n: '반짝 트리', k: 'built', solid: 1, light: 3, item: 'xtree', tall: 1 },
  { id: 'cloud_bed', n: '구름 침대', k: 'built', solid: 1, use: 'bed', bed: 1, item: 'cloud_bed' },
  { id: 'fireplace', n: '벽난로', k: 'built', solid: 1, light: 6, item: 'fireplace' },
  // 정해진 곳
  { id: 'icecave', n: '얼음 궁전 입구', k: 'fixed', use: 'enter', to: 'd3' },
  { id: 'pyramid', n: '모래 피라미드 입구', k: 'fixed', use: 'enter', to: 'd4' },
  { id: 'forge', n: '불꽃 대장간 입구', k: 'fixed', use: 'enter', to: 'd5' },
  { id: 'rainbow', n: '무지개 계단', k: 'fixed', use: 'enter', to: 'd6', light: 4 },
  { id: 'dreamgate', n: '꿈의 문', k: 'fixed', use: 'enter', to: 'd7', light: 5 },
  { id: 'frozen', n: '얼음에 갇힌 친구', k: 'fixed', solid: 1, use: 'frozen' },
  { id: 'obelisk', n: '오벨리스크', k: 'fixed', solid: 1, use: 'obelisk', tall: 1 },
  { id: 'onsen', n: '따끈한 온천', k: 'fixed', use: 'onsen', flat: 1 },
  // 던전 장치
  { id: 'crystal', n: '빛나는 수정', k: 'dun', solid: 1, use: 'crystal' },
  { id: 'rpost', n: '빨간 기둥', k: 'dun', solid: 1 },
  { id: 'rpost_d', n: '빨간 기둥(내려감)', k: 'dun', flat: 1 },
  { id: 'bpost', n: '파란 기둥', k: 'dun', solid: 1 },
  { id: 'bpost_d', n: '파란 기둥(내려감)', k: 'dun', flat: 1 },
  { id: 'iceblock', n: '얼음 덩어리', k: 'dun', solid: 1, use: 'melt' },
  { id: 'jet', n: '불꽃 구멍', k: 'dun', flat: 1 },
  { id: 'spring', n: '구름 발판', k: 'dun', flat: 1 },
  { id: 'turret', n: '불꽃 석상', k: 'dun', solid: 1 }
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
  { out: 'brick', n: 2, need: { clay: 2, coal: 1 }, at: 'furnace' },
  // ── 2차 ──
  { out: 'coat', need: { fiber: 10, jelly: 4, wing: 2 }, at: 'bench' },
  { out: 'sunhat', need: { fiber: 8, flower: 2, fur: 2 }, at: 'bench' },
  { out: 'icecloak', need: { ice_crystal: 4, scale: 3, fur: 2 }, at: 'bench' },
  { out: 'iron_axe', need: { iron: 3, wood: 2 }, at: 'bench' },
  { out: 'iron_pick', need: { iron: 3, wood: 2 }, at: 'bench' },
  { out: 'iron_sword', need: { iron: 4, wood: 1, fur: 1 }, at: 'bench' },
  { out: 'obsidian_axe', need: { obsidian: 3, gold: 1, iron: 1 }, at: 'bench' },
  { out: 'obsidian_pick', need: { obsidian: 3, gold: 1, iron: 1 }, at: 'bench' },
  { out: 'obsidian_sword', need: { obsidian: 4, gold: 2, fire_crystal: 1 }, at: 'bench' },
  { out: 'star_sword', need: { star_dust: 3, obsidian: 2, gold: 2, tfeather: 2 }, at: 'bench', bp: 'starsword' },
  { out: 'stone_bridge', n: 2, need: { stone: 4, iron: 1 }, at: 'bench' },
  { out: 'snowman', need: { snowball: 6, branch: 2 }, at: 'bench' },
  { out: 'ice_lamp', need: { ice_crystal: 2, iron: 1 }, at: 'bench' },
  { out: 'teddy', need: { fur: 3, fiber: 2 }, at: 'bench' },
  { out: 'bookshelf', need: { wood: 6 }, at: 'bench' },
  { out: 'wall_sand', n: 2, need: { sandstone: 3 }, at: 'bench' },
  { out: 'floor_sand', n: 3, need: { sandstone: 1 }, at: 'bench' },
  { out: 'trophy', need: { gold: 3, stone: 2 }, at: 'bench' },
  { out: 'fireplace', need: { brick: 6, iron: 1 }, at: 'bench' },
  { out: 'lava_lamp', need: { obsidian: 1, fire_crystal: 1, glass: 1 }, at: 'bench' },
  { out: 'wall_obsidian', n: 2, need: { obsidian: 1, stone: 2 }, at: 'bench' },
  { out: 'floor_obsidian', n: 3, need: { obsidian: 1 }, at: 'bench' },
  { out: 'cloud_bed', need: { cloud: 6, wood: 4, fur: 2 }, at: 'bench' },
  { out: 'floor_cloud', n: 3, need: { cloud: 1 }, at: 'bench' },
  { out: 'clock', need: { iron: 1, gold: 1, glass: 1 }, at: 'bench', bp: 'clock' },
  { out: 'fountain', need: { stone: 10, glass: 2, iron: 1 }, at: 'bench', bp: 'fountain' },
  { out: 'piano', need: { wood: 8, iron: 2, bone: 2 }, at: 'bench', bp: 'piano' },
  { out: 'xtree', need: { wood: 4, fiber: 4, glass: 1, gold: 1 }, at: 'bench', bp: 'xtree' },
  { out: 'grilled_fish', need: { fish: 1 }, at: 'fire' },
  { out: 'cocoa', need: { frostberry: 3, coconut: 1 }, at: 'fire' },
  { out: 'cactus_salad', need: { cactus_fruit: 2, berry: 2 }, at: 'fire' },
  { out: 'curry', need: { pepper: 2, mushroom: 2, fish: 1 }, at: 'fire' },
  { out: 'star_cake', need: { berry: 4, apple: 2, star_dust: 1 }, at: 'fire', bp: 'starcake' },
  { out: 'iron', need: { iron_ore: 2, coal: 1 }, at: 'furnace' },
  { out: 'gold', need: { gold_ore: 2, coal: 1 }, at: 'furnace' },
  { out: 'coal', n: 2, need: { ember: 1 }, at: 'furnace' }
];
export const STATION_NAME = { hand: '손으로', bench: '작업대', fire: '모닥불', furnace: '화로' };
export const BLUEPRINTS = {
  streetlamp: '가로등 설계도', sofa: '폭신 소파 설계도', rug: '폭신 깔개 설계도', flowerbed: '꽃밭 설계도',
  statue: '별 조각상 설계도', flag: '깃발 설계도', pie: '산딸기 파이 요리법',
  starsword: '별빛 검 설계도', clock: '괘종시계 설계도', fountain: '분수 설계도', piano: '피아노 설계도', xtree: '반짝 트리 설계도', starcake: '별빛 케이크 요리법'
};
// 도구 등급 이름
export const TIER_N = ['', '돌', '구리', '철', '흑요석', '별빛'];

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
  boss_vine: { n: '덩굴 여왕', hp: 95, dmg: 2, spd: 1.2, r: 1.0, ai: 'boss_vine', col: '#5ab05a', boss: 1, coin: 90 },
  // ── 2차: 눈산 ──
  sslime: { n: '눈 슬라임', hp: 9, dmg: 2, spd: 1.8, r: 0.34, ai: 'hop', col: '#e4f2ff', drops: [['jelly', 1, 1, 0.5], ['snowball', 1, 2, 0.6]], coin: 4 },
  icebat: { n: '얼음 박쥐', hp: 7, dmg: 2, spd: 3.4, r: 0.3, ai: 'bat', col: '#7ab4e8', drops: [['wing', 1, 1, 0.5], ['ice_crystal', 1, 1, 0.2]], coin: 4 },
  snowwolf: { n: '눈보라 늑대', hp: 13, dmg: 2, spd: 3.1, r: 0.36, ai: 'gob', col: '#dfe4f0', drops: [['fur', 1, 2, 0.75]], coin: 6 },
  frostwisp: { n: '서리 도깨비불', hp: 9, dmg: 2, spd: 1.6, r: 0.3, ai: 'wisp', col: '#bfe8ff', shot: 'ice', drops: [['ice_crystal', 1, 1, 0.5], ['nightmare', 1, 1, 0.3]], coin: 6 },
  penguin: { n: '썰매 펭귄', hp: 11, dmg: 2, spd: 2.4, r: 0.34, ai: 'crab', col: '#3a4a6e', drops: [['fish', 1, 2, 0.7]], coin: 5 },
  // ── 사막 ──
  scorpion: { n: '사막 전갈', hp: 14, dmg: 3, spd: 2.4, r: 0.36, ai: 'crab', col: '#c8923a', drops: [['sting', 1, 1, 0.6]], coin: 7 },
  cactoid: { n: '가시 선인장', hp: 14, dmg: 2, spd: 0, r: 0.38, ai: 'spiny', col: '#5aa85a', drops: [['cactus', 1, 2, 0.8], ['cactus_fruit', 1, 1, 0.35]], coin: 6 },
  sandworm: { n: '모래뱀', hp: 15, dmg: 3, spd: 2.6, r: 0.38, ai: 'burrow', col: '#d8a860', drops: [['scale', 1, 1, 0.6]], coin: 8 },
  mummy: { n: '붕대 미라', hp: 20, dmg: 3, spd: 1.7, r: 0.36, ai: 'gob', col: '#e8dcc0', drops: [['fiber', 1, 2], ['bone', 1, 1, 0.5], ['nightmare', 1, 1, 0.3]], coin: 8 },
  vulture: { n: '모래 독수리', hp: 10, dmg: 2, spd: 3.6, r: 0.32, ai: 'bat', col: '#8a6a5a', drops: [['wing', 1, 1, 0.5], ['bone', 1, 1, 0.3]], coin: 6 },
  // ── 화산 ──
  mslime: { n: '용암 슬라임', hp: 18, dmg: 3, spd: 2, r: 0.36, ai: 'hop', col: '#ff7a3a', drops: [['magma', 1, 1, 0.6], ['ember', 1, 1, 0.3]], coin: 9 },
  imp: { n: '불꽃 꼬마도깨비', hp: 15, dmg: 3, spd: 1.8, r: 0.3, ai: 'wisp', col: '#ff6a5a', drops: [['fire_crystal', 1, 1, 0.4], ['ember', 1, 1, 0.5]], coin: 10 },
  rgolem: { n: '바위 골렘', hp: 28, dmg: 3, spd: 1.3, r: 0.42, ai: 'knight', col: '#7a6a7a', drops: [['stone', 2, 3], ['obsidian', 1, 1, 0.3], ['ember', 1, 1, 0.4]], coin: 12 },
  emberbat: { n: '불씨 박쥐', hp: 11, dmg: 3, spd: 3.8, r: 0.3, ai: 'bat', col: '#c84a2a', drops: [['wing', 1, 1, 0.4], ['ember', 1, 1, 0.3]], coin: 8 },
  salamander: { n: '불도마뱀', hp: 19, dmg: 3, spd: 3.3, r: 0.36, ai: 'gob', col: '#e8503a', drops: [['magma', 1, 1, 0.5], ['scale', 1, 1, 0.25]], coin: 10 },
  // ── 구름나라·꿈의 성 (던전) ──
  puff: { n: '뭉게 구름이', hp: 16, dmg: 3, spd: 2.8, r: 0.34, ai: 'bat', col: '#eef2ff', drops: [['cloud', 1, 2, 0.8]], coin: 10 },
  starknight: { n: '별빛 기사', hp: 36, dmg: 3, spd: 1.6, r: 0.42, ai: 'knight', col: '#b8a8f0', drops: [['star_dust', 1, 1, 0.25], ['iron', 1, 1, 0.4]], coin: 18 },
  foxspirit: { n: '여우 구슬', hp: 18, dmg: 3, spd: 2, r: 0.3, ai: 'wisp', col: '#ff9fc0', shot: 'foxfire', drops: [['nightmare', 1, 1, 0.5], ['star_dust', 1, 1, 0.1]], coin: 12 },
  nightmare: { n: '커다란 악몽', hp: 26, dmg: 3, spd: 2.2, r: 0.42, ai: 'hop', col: '#6a3aa8', drops: [['nightmare', 1, 2]], coin: 14 },
  // 보스
  boss_yeti: { n: '눈보라 예티', hp: 160, dmg: 3, spd: 2.4, r: 1.0, ai: 'boss_yeti', col: '#eef4ff', boss: 1, drops: [['ice_crystal', 3, 4], ['fur', 3, 4]], coin: 120 },
  boss_worm: { n: '모래 뱀 왕', hp: 190, dmg: 3, spd: 3.6, r: 1.0, ai: 'boss_worm', col: '#d89a4a', boss: 1, drops: [['scale', 3, 4], ['gold', 2, 2]], coin: 150 },
  boss_golem: { n: '용암 거인', hp: 240, dmg: 4, spd: 1.4, r: 1.2, ai: 'boss_golem', col: '#5a4a5a', boss: 1, drops: [['fire_crystal', 2, 2], ['obsidian', 3, 4]], coin: 180 },
  boss_bird: { n: '천둥새', hp: 240, dmg: 4, spd: 3, r: 1.0, ai: 'boss_bird', col: '#ffd84a', boss: 1, drops: [['tfeather', 3, 3], ['cloud', 4, 6]], coin: 200 },
  boss_ari: { n: '꿈의 주인 아리', hp: 340, dmg: 4, spd: 2.6, r: 0.6, ai: 'boss_ari', col: '#f3f0f7', boss: 1, coin: 300 }
};
// 섬의 구역마다 나오는 몬스터 (낮/밤)
export const SPAWN = {
  beach: { day: ['crab', 'crab', 'slime'], night: ['nslime', 'crab', 'bat'] },
  meadow: { day: ['slime', 'slime'], night: ['nslime', 'nslime', 'bat'] },
  forest: { day: ['slime', 'shroom', 'gob'], night: ['nslime', 'wisp', 'bat', 'gob'] },
  snow: { day: ['sslime', 'penguin', 'icebat', 'sslime'], night: ['snowwolf', 'frostwisp', 'icebat', 'snowwolf'] },
  desert: { day: ['scorpion', 'cactoid', 'vulture', 'sandworm'], night: ['mummy', 'scorpion', 'sandworm', 'mummy'] },
  volcano: { day: ['mslime', 'emberbat', 'salamander', 'rgolem'], night: ['imp', 'mslime', 'rgolem', 'salamander'] }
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
  ari: { n: '아리', ch: { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' }, motto: '흥, 이번만 같이 놀아 주는 거야.', skill: { n: '구미호 여우비', cd: 8, d: '여우 구슬 아홉 개가 4초 동안 둘레를 돌며 적을 때려요' } }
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
  nabi: [['bp:streetlamp', 90], ['lamp', 45], ['torch', 3], ['bp:statue', 120]],
  ari: [['bp:starsword', 400], ['star_dust', 60], ['star_cake', 90], ['bp:xtree', 120], ['tfeather', 45]]
};
// 2차 가게 물건 (지역이 열리면 더해짐)
export const SHOP2 = {
  miyu: [['bp:piano', 150], ['grilled_fish', 14], ['coat', 40]],
  koko: [['bp:xtree', 120], ['ember', 12], ['lava_lamp', 90]],
  ru: [['iron_sword', 90], ['stone_bridge', 20], ['fur', 10]],
  bori: [['bp:fountain', 140], ['iron', 30], ['sandstone', 4]],
  toto: [['frostberry', 5], ['bp:clock', 110], ['sunhat', 40]],
  kongi: [['bp:xtree', 120], ['cocoa', 20], ['bone', 8]],
  momo: [['bp:starcake', 200], ['curry', 40], ['fish', 6]],
  poko: [['bp:clock', 110], ['gold', 50], ['obsidian', 40]],
  nabi: [['bp:piano', 150], ['ice_lamp', 60], ['icecloak', 90]]
};
// 친구 부탁 (날마다 하나): [아이템, 개수]
export const REQUESTS = [['wood', 10], ['stone', 10], ['fiber', 12], ['flower', 5], ['mushroom', 4], ['berry', 6], ['shell', 4], ['coconut', 2], ['apple', 2], ['jelly', 3], ['coal', 3], ['clay', 4], ['cooked_mush', 2], ['claw', 2], ['spore', 3], ['copper', 2], ['wing', 2], ['skewer', 1], ['glass', 2], ['brick', 4]];
// 2차 부탁 (그 지역이 열리면 더해짐)
export const REQUESTS2 = {
  snow: [['fur', 3], ['ice', 6], ['fish', 3], ['frostberry', 6], ['iron', 2], ['snowball', 8], ['cocoa', 1], ['ice_crystal', 2]],
  desert: [['cactus', 5], ['bone', 4], ['sandstone', 8], ['sting', 2], ['cactus_fruit', 3], ['gold', 1], ['scale', 2]],
  volcano: [['ember', 4], ['magma', 3], ['pepper', 4], ['obsidian', 1], ['fire_crystal', 1], ['curry', 1]]
};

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
  },
  // ───── 2차 던전 ─────
  // 새 글자: I 미끄러운 얼음 L 용암 Q 빛나는 수정 R 빨간 기둥(처음엔 올라옴) U 파란 기둥(처음엔 내려감)
  //   F 얼음 덩어리(불로 녹임) J 불꽃 구멍 N/K/D/G 구름 발판(위/아래/오른쪽/왼쪽으로 3칸) < > V A 불꽃 석상(쏘는 쪽)
  d3: {
    n: '얼음 궁전', friendSlot: 3, cols: 3, rows: 5, theme: { floor: '#5a7aa0', floor2: '#53719a', wall: '#22324e', top: '#9ab8dc', water: '#3a7ab0', ice: '#cfeaff' },
    dark: false, boss: 'boss_yeti', start: [1, 4],
    rooms: [
      { x: 0, y: 0, w: 3, h: 2, boss: 1 },
      { x: 1, y: 4, lit: 1, map: ['T.........T', '...........', '..IIIIIII..', '..I.....I..', '..IIIIIII..', '...........', 'T....S....T'] },
      { x: 0, y: 4, chest: 'key', map: ['C.IIIIIIIII', 'IIII#IIIIII', 'I#IIIIII#II', 'IIIIIII#II.', 'II#IIIIIIII', 'IIIIII#III#', 'I#IIIIIIIII'] },
      { x: 1, y: 3, foes: 'snowwolf', kill: '2', map: ['...........', '.#..e.e..#.', '...........', '..e.....e..', '...........', '.#.......#.', '...........'] },
      { x: 2, y: 3, map: ['###.....###', '#.........#', '#..IIIIc..#', '...#...#..#', '#.B..I.#..#', '#.........#', '#####.#####'] },
      { x: 2, y: 4, chest: 'key', foes: 'icebat', map: ['...........', '..o.....o..', '....FFF....', '....FCF....', '....FFF....', '..e.....e..', 'o.........o'] },
      { x: 0, y: 3, chest: 'heart', foes: 'sslime', map: ['...........', '.~~.....~~.', '.~~..e..~~.', '...........', '.~~..C..~~.', '.~~.e.e.~~.', '...........'] },
      { x: 0, y: 2, chest: 'coins:120', map: ['I#IIIIIIIII', 'IIIIIII#III', 'III#IIIIIIC', 'IIIIIIIII#I', 'I#IIIIIIIII', 'IIII#III#II', 'IIIII.IIIII'] },
      { x: 2, y: 2, dark: 1, chest: 'bosskey', foes: 'frostwisp', map: ['m.........m', '...........', '..#.....#..', '.....C.....', '..#.....#..', '...e...e...', '...........'] },
      { x: 1, y: 2, foes: 'sslime', tough: 'snowwolf', kill: 'chest', chest: 'heart', map: ['...........', '..E.....E..', '...........', '.....H.....', '...........', '..e.....e..', '...........'] }
    ],
    doors: [[0, 4, 'E', '.'], [1, 4, 'N', 'L'], [1, 3, 'E', '2'], [2, 3, 'N', '3'], [2, 4, 'N', '.'], [0, 3, 'E', 'L'], [0, 3, 'N', '.'], [1, 2, 'E', '4'], [1, 2, 'N', 'Z']]
  },
  d4: {
    n: '모래 피라미드', friendSlot: 5, cols: 3, rows: 5, theme: { floor: '#9a8250', floor2: '#927a48', wall: '#3e3018', top: '#c8a868', water: '#3a8a9a' },
    dark: true, boss: 'boss_worm', start: [1, 4],
    rooms: [
      { x: 0, y: 0, w: 3, h: 2, boss: 1 },
      { x: 1, y: 4, lit: 1, map: ['T.........T', '...RRRRR...', '...R.s.R...', '.Q.R...R...', '...RRRRR...', '...........', 'T....S....T'] },
      { x: 0, y: 4, chest: 'key', map: ['>..........', '...#...#...', '...#.C.#...', '...#...#...', '...#####...', '...........', '>..........'] },
      { x: 2, y: 4, chest: 'heart', foes: 'mummy', map: ['...........', '.....B.....', '..PPPPPPP..', '..P.....P..', '..P..C..P..', '..PPPPPPP..', '..e.....e..'] },
      { x: 1, y: 3, foes: 'scorpion', kill: '2', map: ['...........', '.V.......V.', '...........', '....e.e....', '...........', '..e.....e..', '...........'] },
      { x: 2, y: 3, chest: 'key', map: ['...........', '.UUUUUUU...', '.U.....U...', '.U..C..U.Q.', '.U.....U...', '.UUUUUUU...', '...........'] },
      { x: 0, y: 3, dark: 1, chest: 'coins:100', foes: 'mummy', map: ['l.........l', '...........', '..o..e..o..', '...........', '..o.....o..', '...........', 'l....C....l'] },
      { x: 0, y: 2, chest: 'bosskey', map: ['..........<', '..RRRRRRR..', '..R.....R..', '..R..C..R..', '..R.....R..', 'Q.RRRRRRR..', '...........'] },
      { x: 2, y: 2, chest: 'bp:fountain', foes: 'sandworm', map: ['...........', '.V...e...V.', '...........', '.....C.....', '...........', '.A...e...A.', '...........'] },
      { x: 1, y: 2, foes: 'scorpion', tough: 'mummy', kill: 'chest', chest: 'heart', map: ['...........', '..E.....E..', '...........', '.....H.....', '...........', '..e.....e..', '...........'] }
    ],
    doors: [[0, 4, 'E', '.'], [1, 4, 'E', '.'], [1, 4, 'N', '1'], [0, 3, 'E', '2'], [1, 3, 'E', '.'], [1, 3, 'N', 'L'], [0, 3, 'N', '.'], [0, 2, 'E', '3'], [2, 3, 'N', 'L'], [1, 2, 'N', 'Z']]
  },
  d5: {
    n: '불꽃 대장간', friendSlot: 6, cols: 3, rows: 5, theme: { floor: '#5a3a3a', floor2: '#523434', wall: '#2a1418', top: '#8a4a3a', water: '#c8502a' },
    dark: false, boss: 'boss_golem', start: [1, 4],
    rooms: [
      { x: 0, y: 0, w: 3, h: 2, boss: 1 },
      { x: 1, y: 4, lit: 1, map: ['T.........T', '...........', '.JJJ...JJJ.', '...........', '.JJJ...JJJ.', '...........', 'T....S....T'] },
      { x: 0, y: 4, map: ['...........', '...........', '..B..LLL...', '.....LaL...', '..B..LLL...', '...........', '...........'] },
      { x: 2, y: 4, chest: 'key', foes: 'mslime', map: ['...........', '.J.J.J.J.J.', '...........', '.J.J.C.J.J.', '...........', '.J.J.e.J.J.', '...........'] },
      { x: 1, y: 3, foes: 'salamander', kill: '2', map: ['...........', '..LL...LL..', '..L..e..L..', '...e...e...', '..L.....L..', '..LL...LL..', '...........'] },
      { x: 2, y: 3, chest: 'coins:150', foes: 'emberbat', map: ['LLLLL.LLLLL', 'L..JL.L...L', 'L.L.L.L.L.L', '..L...L.L.L', 'L.LLLLL.L.L', 'L..e...J.CL', 'LLLLLLLLL.L'] },
      { x: 2, y: 2, chest: 'item:obsidian:3', foes: 'imp', map: ['l.........l', '.LLL...LLL.', '.L.......L.', '...........', '.L...C...L.', '.LLL...LLL.', 'l.........l'] },
      { x: 0, y: 3, foes: 'mslime', tough: 'rgolem', kill: 'chest', chest: 'bp:xtree', map: ['...........', '..E.....E..', '...........', '.....H.....', '...........', '...J...J...', '...........'] },
      { x: 0, y: 2, chest: 'bosskey', map: ['...........', '.B.......B.', '...LLLLL...', '...L.d.L...', '...LLLLL...', '.....C.....', '...........'] },
      { x: 1, y: 2, foes: 'imp', tough: 'rgolem', kill: 'chest', chest: 'heart', map: ['...........', '..E.....E..', '...........', '.....H.....', '...........', '..e.....e..', '...........'] }
    ],
    doors: [[0, 4, 'E', '.'], [1, 4, 'E', '.'], [1, 4, 'N', '1'], [1, 3, 'E', '2'], [0, 3, 'E', 'L'], [2, 3, 'N', '.'], [0, 3, 'N', '.'], [1, 2, 'E', '3'], [0, 2, 'E', '4'], [1, 2, 'N', 'Z']]
  },
  d6: {
    n: '구름 정원', friendSlot: 7, cols: 3, rows: 5, theme: { floor: '#d4daf6', floor2: '#c8d0f2', wall: '#7a86c0', top: '#f4f6ff', water: '#9ac0f0', pit: '#6a8ad8' },
    dark: false, boss: 'boss_bird', start: [1, 4],
    rooms: [
      { x: 0, y: 0, w: 3, h: 2, boss: 1 },
      { x: 1, y: 4, lit: 1, map: ['T...K.....T', 'PPPPPPPPPPP', 'PPPPPPPPPPP', '.....N.....', '...........', '...........', 'T....S....T'] },
      { x: 0, y: 4, chest: 'key', foes: 'puff', map: ['PPPP...PPPP', 'PPPP...PPPP', 'C..PP.PPPPP', '..DPG....e.', '...PP.PPPPP', 'PPPPPPPPPPP', 'PPPPPPPPPPP'] },
      { x: 1, y: 3, foes: 'puff', kill: '1', map: ['...........', '..PP...PP..', '..PP.e.PP..', '...e...e...', '..PP...PP..', '..PP.e.PP..', '...........'] },
      { x: 2, y: 3, map: ['......K....', 'PPPPPPPPPPP', 'PPPPPPPPPPP', '..B.bN.....', '...........', '...........', '...........'] },
      { x: 2, y: 4, chest: 'heart', foes: 'puff', map: ['PPPP...PPPP', 'PPPP...PPPP', 'PPPP.K.PPPP', 'PPPPPPPPPPP', 'PPPPPPPPPPP', '.C..N....e.', '...........'] },
      { x: 0, y: 3, foes: 'puff', map: ['...........', '.RRR...UUU.', '.RuR...U.U.', '.R.R.Q.U.U.', '.RRR...UCU.', '...e...e...', '...........'], chest: 'coins:150' },
      { x: 0, y: 2, chest: 'bp:starcake', foes: 'puff', map: ['.....K.....', '.PPPPPPPPP.', '.P.......P.', '.P..C.N..P.', '.P.......P.', '.PPPPPPPPP.', '..e.....e..'] },
      { x: 2, y: 2, chest: 'bosskey', foes: 'puff', map: ['...........', '.PPP...PPP.', '.P...e...P.', '...........', '.P...C...P.', '.PPP...PPP.', '...........'] },
      { x: 1, y: 2, foes: 'puff', tough: 'starknight', kill: 'chest', chest: 'heart', map: ['...........', '..E.....E..', '...........', '.....H.....', '...........', '..e.....e..', '...........'] }
    ],
    doors: [[0, 4, 'E', '.'], [1, 4, 'N', '.'], [0, 3, 'E', '.'], [0, 4, 'N', '.'], [1, 3, 'E', '1'], [2, 4, 'N', '.'], [2, 3, 'N', '2'], [0, 3, 'N', '3'], [0, 2, 'E', '.'], [1, 2, 'E', 'L'], [1, 2, 'N', 'Z']]
  },
  d7: {
    n: '아리의 꿈의 성', friendSlot: null, cols: 3, rows: 5, theme: { floor: '#3e2e60', floor2: '#382a58', wall: '#1a1030', top: '#6a52a0', water: '#5a3aa0', ice: '#b8c8f0' },
    dark: true, boss: 'boss_ari', start: [1, 4],
    rooms: [
      { x: 0, y: 0, w: 3, h: 2, boss: 1 },
      { x: 1, y: 4, lit: 1, map: ['T.........T', '...........', '..o.....o..', '...........', '..o.....o..', '...........', 'T....S....T'] },
      { x: 0, y: 4, lit: 1, map: ['j.IIIIIII#.', 'IIII#IIIIII', 'IIIIIIIIIII', 'II#IIIIII..', 'IIIIIII#III', 'I#IIIIIIIII', '.IIIIIII#.j'] },
      { x: 2, y: 4, lit: 1, foes: 'foxspirit', map: ['.RRR...UUU.', '.RjR...UjU.', '.R.R...U.U.', '.RRR.Q.UUU.', '...........', '..e.....e..', '...........'] },
      { x: 1, y: 3, foes: 'foxspirit', tough: 'starknight', kill: '2', map: ['...........', '..E.....E..', '...........', '...e...e...', '...........', '..e.....e..', '...........'] },
      { x: 0, y: 3, chest: 'key', foes: 'nightmare', map: ['...........', '...........', '..B..LLL...', '.....LCL...', '..B..LLL...', '..e........', '...........'] },
      { x: 2, y: 3, lit: 1, chest: 'key', map: ['...........', '.PPPPPPPPPP', '.PPPPPPPPPP', '..PPG.PPGPP', '.DPP.DPP.CP', 'PPPPPPPPPPP', 'PPPPPPPPPPP'] },
      { x: 0, y: 2, lit: 1, chest: 'bosskey', map: ['IIIIIIIIII.', 'I#IIIII#III', 'IIII#IIIIII', 'IIIIIIII#I.', 'II#IIIIIIII', 'IIIIII#IIIC', 'I#III.IIIII'] },
      { x: 2, y: 2, chest: 'bp:starsword', foes: 'foxspirit', map: ['>..........', '...........', '..........<', '.....C.....', '>..........', '...........', '..........<'] },
      { x: 1, y: 2, foes: 'nightmare', tough: 'starknight', kill: 'chest', chest: 'heart', map: ['...........', '..E.....E..', '...........', '.....H.....', '...........', '..E.....E..', '...........'] }
    ],
    doors: [[0, 4, 'E', '.'], [1, 4, 'E', '.'], [1, 4, 'N', '1'], [0, 3, 'E', '2'], [1, 3, 'E', '2'], [0, 3, 'N', 'L'], [2, 3, 'N', 'L'], [0, 2, 'E', '.'], [1, 2, 'E', '.'], [1, 2, 'N', 'Z']]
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
  ['ari', '흥. 그래도 아직 눈산이랑 사막, 화산, 구름나라에 친구들이 잔뜩 있다고.'],
  ['hero', '아리, 같이 놀고 싶으면 그냥 말하면 되잖아.'],
  ['ari', '…! 시, 시끄러워! 다음엔 그렇게 쉽지 않을 거야!'],
  ['sys', '제단의 별빛이 퍼지면서 숲 북쪽의 꿈의 안개가 걷혔어요! 하얀 눈산이 보여요.']
];
// 이야기 (제단에 별조각을 바칠 때·특별한 일이 생길 때)
export const STORIES = {
  open_snow: ENDING,
  open_desert: [
    ['ari', '네 개…? 이상하다, 내 꿈인데 왜 자꾸 네 마음대로 되는 거야.'],
    ['hero', '친구들이 같이 도와주니까!'],
    ['ari', '흥. 서쪽 사막은 낮에 엄청 덥다? 모자도 없이 갔다간 쓰러질걸.'],
    ['sys', '서쪽의 안개가 걷혔어요! 사막에는 친구가 두 명 갇혀 있대요.']
  ],
  open_volcano: [
    ['ari', '여섯 개라니… 너, 진짜 끝까지 올 셈이야?'],
    ['ari', '동쪽 화산은 진짜 위험해. 얼음 망토 없이는 한 발짝도 못 걸을걸.'],
    ['hero', '걱정해 주는 거야?'],
    ['ari', '아, 아니거든!'],
    ['sys', '동쪽의 안개가 걷혔어요! 용암은 돌다리를 깔면 건널 수 있어요.']
  ],
  rainbow: [
    ['sys', '일곱 번째 별조각이 반짝이자, 제단 옆에 무지개 계단이 내려왔어요.'],
    ['ari', '…거긴 내가 제일 좋아하는 구름 정원이야. 마지막 친구는 거기 있어.'],
    ['ari', '천둥새가 지키고 있으니까 각오해.']
  ],
  castle: [
    ['sys', '여덟 개의 별조각이 모두 모였어요! 제단 위에 커다란 꿈의 문이 열렸어요.'],
    ['ari', '…와 버렸네.'],
    ['ari', '내 성으로 와. 거기서 끝내자. 이번엔 진짜 진지하게 할 거야!'],
    ['sys', '꿈의 문은 제단 바로 옆에 있어요. 준비가 되면 들어가요.']
  ],
  castle_in: [
    ['ari', '어서 와, 내 꿈의 성에.'],
    ['ari', '여기선 내가 제일 세. 별조각도, 친구들도, 다 내 꿈이니까.'],
    ['hero', '그럼 왜 친구들을 하나씩 숨겨 놓은 거야? …찾으러 와 주길 바란 거 아니야?'],
    ['ari', '…시끄러워. 꼭대기에서 기다릴게.']
  ],
  ari_fight: [
    ['ari', '와라, {hero}! 아홉 꼬리의 꿈, 전부 보여 줄게!']
  ],
  true_end: [
    ['ari', '…졌다. 완전히 졌어.'],
    ['ari', '있잖아… 다들 깨어나면 나는 또 혼자일 것 같아서. 그래서 꿈속에 붙잡아 두고 싶었어.'],
    ['hero', '바보. 꿈 밖에서도 같이 놀면 되잖아. 우리 다 친구야.'],
    ['ari', '…정말? 나도… 같이 놀아도 돼?'],
    ['hero', '당연하지! 대신 다음엔 그냥 같이 놀자고 말해.'],
    ['ari', '…응. 고마워.'],
    ['sys', '꿈의 안개가 모두 걷혔어요! 아리가 마을로 이사 오고 싶대요. 아리의 집도 지어 줄까요?'],
    ['sys', '— 케모미미 꿈섬 개척기, 끝 — 섬은 앞으로도 마음껏 꾸밀 수 있어요. 고마워요!']
  ]
};
export const SIGNS = {
  start: '«꿈섬에 온 걸 환영해. 밤에는 악몽이 돌아다니니까 조심하고. — 아리»',
  river: '«강 건너는 숲. 다리가 있으면 좋을 텐데…» (작업대에서 나무 다리를 만들어 물 위에 깔아요)',
  fog: '짙은 꿈의 안개가 길을 막고 있어요. 지금은 지나갈 수 없어요.',
  fogN: '짙은 꿈의 안개 너머로 차가운 바람이 불어요. 꿈의 제단에 별조각 2개를 바치면 걷힐 것 같아요.',
  fogW: '짙은 꿈의 안개 너머로 모래 바람이 불어요. 꿈의 제단에 별조각 4개를 바치면 걷힐 것 같아요.',
  fogE: '짙은 꿈의 안개 너머가 뜨거워요. 꿈의 제단에 별조각 6개를 바치면 걷힐 것 같아요.',
  fogN_open: '«이 너머 눈산: 털 외투 없이는 얼어 버림. 모닥불·횃불 곁은 따뜻함»',
  fogW_open: '«이 너머 사막: 낮에는 밀짚모자 필수. 밤에는 미라가 돌아다님»',
  fogE_open: '«이 너머 화산: 얼음 망토 필수. 용암은 돌다리로 건널 것»',
  cave: '«파도 동굴: 안은 아주 어두움. 횃불을 들고 들어갈 것»',
  temple: '«뿌리 사원: 큰 바위가 입구를 막고 있다. 구리 곡괭이라면…»',
  village: '«꿈의 제단: 별조각을 모아 꿈을 풀어라»',
  icecave: '«얼음 궁전: 바닥이 미끄러움. 벽에 닿을 때까지 멈추지 못함»',
  frozen: '«골짜기 안쪽에 누군가 얼음 속에 잠들어 있다. 커다란 얼음은 철 곡괭이로…»',
  onsen: '«따끈한 온천: 들어가면 몸이 녹고 하트가 다 찬다»',
  pyramid: '«모래 피라미드: 빛나는 수정을 치면 빨간 기둥과 파란 기둥이 바뀐다»',
  obelisk: '«네 돌기둥의 그림자가 만나는 곳, 모래 아래 친구가 잠들어 있다»',
  oasis: '«오아시스: 사막에서 유일하게 시원한 곳»',
  forge: '«불꽃 대장간: 용암 위엔 블록을 밀어 넣어 길을 만들 것»',
  crater: '«불꽃산 분화구: 가까이 가지 말 것»'
};
