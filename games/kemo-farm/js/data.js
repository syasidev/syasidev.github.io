// 케모미미 농장 일기: 작물, 동물, 가공, 가게, 레벨 표
export const SEASONS = [
  { name: '봄', icon: '🌸', grass: ['#5aa05a', '#4a9050'], sky: '#8fc4f0' },
  { name: '여름', icon: '☀️', grass: ['#4a9a4a', '#3f8a44'], sky: '#6fb0f0' },
  { name: '가을', icon: '🍁', grass: ['#a8904a', '#98803f'], sky: '#e0a070' },
  { name: '겨울', icon: '❄️', grass: ['#dfe6f2', '#cfd8e8'], sky: '#a8b8d8' }
];
export const DAYS_PER_SEASON = 10;
export const STAMINA = 40;
export const COLS = 6, MAX_ROWS = 6, START_ROWS = 2;
export const ROW_PRICE = [0, 0, 300, 700, 1500, 3000];

// 작물: days 다 자라는 날 수, regrow 다시 열리는 날 수, s 심을 수 있는 계절, lv 필요한 농장 레벨
export const CROPS = {
  turnip:   { name: '양파', icon: '🧅', c: '#f3efff', c2: '#c86aa0', days: 4, seed: 20, sell: 45, s: [0], lv: 1, shape: 'root' },
  carrot:   { name: '당근', icon: '🥕', c: '#ff9a3a', c2: '#5aa05a', days: 3, seed: 15, sell: 32, s: [0, 2], lv: 1, shape: 'root' },
  potato:   { name: '감자', icon: '🥔', c: '#c9a06a', c2: '#8a6a3a', days: 6, seed: 30, sell: 80, s: [0], lv: 2, shape: 'root' },
  strawberry:{ name: '딸기', icon: '🍓', c: '#ff5a6a', c2: '#fff', days: 7, regrow: 3, seed: 60, sell: 60, s: [0], lv: 3, shape: 'berry', fruit: 1 },
  tomato:   { name: '토마토', icon: '🍅', c: '#ff5a4a', c2: '#3f8a44', days: 6, regrow: 3, seed: 40, sell: 45, s: [1], lv: 1, shape: 'vine', fruit: 1 },
  sunflower:{ name: '해바라기', icon: '🌻', c: '#ffd23a', c2: '#8a5a32', days: 6, seed: 30, sell: 85, s: [1, 2], lv: 2, shape: 'flower' },
  corn:     { name: '옥수수', icon: '🌽', c: '#ffd25a', c2: '#6aae5a', days: 8, regrow: 4, seed: 70, sell: 55, s: [1, 2], lv: 3, shape: 'tall' },
  watermelon:{ name: '수박', icon: '🍉', c: '#3f9a4a', c2: '#ff6a7a', days: 10, seed: 90, sell: 280, s: [1], lv: 4, shape: 'melon', fruit: 1 },
  eggplant: { name: '가지', icon: '🍆', c: '#7a4ab0', c2: '#3f8a44', days: 5, regrow: 3, seed: 35, sell: 42, s: [2], lv: 1, shape: 'vine' },
  grape:    { name: '포도', icon: '🍇', c: '#8a5ad0', c2: '#5a3a8a', days: 8, regrow: 3, seed: 60, sell: 75, s: [2], lv: 3, shape: 'vine', fruit: 1 },
  pumpkin:  { name: '호박', icon: '🎃', c: '#ff8a2a', c2: '#3f8a44', days: 10, seed: 100, sell: 320, s: [2], lv: 4, shape: 'melon' },
  winterRadish:{ name: '겨울 배추', icon: '🥬', c: '#f3f6ff', c2: '#6aae8a', days: 6, seed: 45, sell: 115, s: [3], lv: 2, shape: 'root' },
  snowflower:{ name: '눈꽃', icon: '❄️', c: '#bfe0ff', c2: '#ffffff', days: 8, seed: 80, sell: 230, s: [3], lv: 3, shape: 'flower' }
};

// 동물: 집, 값, 생산물
export const ANIMALS = {
  chicken: { name: '닭', icon: '🐔', home: 'coop', price: 400, product: 'egg', every: 1 },
  duck:    { name: '오리', icon: '🦆', home: 'coop', price: 700, product: 'duckEgg', every: 2, lv: 4 },
  cow:     { name: '소', icon: '🐄', home: 'barn', price: 1100, product: 'milk', every: 1 },
  sheep:   { name: '양', icon: '🐑', home: 'barn', price: 1600, product: 'wool', every: 3, lv: 5 }
};
export const HOMES = {
  coop: { name: '닭장', icon: '🏠', price: 600, cap: 4, lv: 2 },
  barn: { name: '외양간', icon: '🛖', price: 1500, cap: 4, lv: 3 }
};
export const HAY_PRICE = 10;

// 생산물·가공품 (작물은 CROPS에서)
export const GOODS = {
  egg:     { name: '달걀', icon: '🥚', sell: 45 },
  duckEgg: { name: '오리알', icon: '🥚', sell: 120 },
  milk:    { name: '우유', icon: '🥛', sell: 120 },
  wool:    { name: '양털', icon: '🧶', sell: 380 },
  jam:     { name: '잼', icon: '🍯', sell: 0 },     // 과일 값 × 2 + 30
  pickle:  { name: '피클', icon: '🫙', sell: 0 },   // 채소 값 × 2 + 20
  cheese:  { name: '치즈', icon: '🧀', sell: 320 },
  mayo:    { name: '마요네즈', icon: '🫙', sell: 110 },
  cloth:   { name: '옷감', icon: '🧵', sell: 900 }
};

// 가공 기계: 무엇을 넣으면 무엇이 되는지, 걸리는 날
export const MACHINES = {
  jamPot:  { name: '잼 솥', icon: '🍯', price: 800, lv: 2, days: 1, desc: '과일은 잼, 채소는 피클로' },
  cheese:  { name: '치즈 통', icon: '🧀', price: 1400, lv: 3, days: 1, desc: '우유는 치즈, 달걀은 마요네즈로' },
  loom:    { name: '베틀', icon: '🧵', price: 2500, lv: 5, days: 2, desc: '양털을 옷감으로' }
};

export const UPGRADES = [
  { id: 'stam1', name: '든든한 도시락', icon: '🍱', desc: '하루 기력 +10', price: 600, lv: 2 },
  { id: 'can', name: '큰 물뿌리개', icon: '🚿', desc: '물 줄 때 옆 칸(좌우)까지 함께', price: 1200, lv: 3 },
  { id: 'stam2', name: '특제 보양식', icon: '🍲', desc: '하루 기력 +15', price: 2000, lv: 4 },
  { id: 'sprinkler', name: '스프링클러', icon: '💦', desc: '아침마다 모든 밭에 물', price: 5000, lv: 6 },
  { id: 'autoFeed', name: '자동 먹이통', icon: '🌾', desc: '동물 먹이를 알아서 사서 줘요 (값은 그대로)', price: 1500, lv: 4 }
];

// 마을 친구 (주문)
export const VILLAGERS = [
  { name: '미유', pal: 'cat' }, { name: '코코', pal: 'fox' }, { name: '루', pal: 'wolf' }, { name: '보리', pal: 'bear' },
  { name: '토토', pal: 'rabbit' }, { name: '콩이', pal: 'dog' }, { name: '모모', pal: 'hamster' }
];

// 농장 레벨: 누적 수입으로
export const LEVELS = [0, 800, 2500, 6000, 12000, 22000, 38000, 60000, 90000, 130000];
export function levelOf(earned) { let l = 1; for (let i = 1; i < LEVELS.length; i++) if (earned >= LEVELS[i]) l = i + 1; return l; }
