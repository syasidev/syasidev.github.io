// 케모미미 마을 만들기: 데이터 표 (자원·건물·마을 단계·친구·계절·업적). 노드에서도 읽는다.

// ───────── 친구 ─────────
const P = {
  cat:     { animal: 'cat',     hair: '#f2c46b', hair2: '#d9a441', eye: '#5aa86a', cloth: '#f58fb0' },
  fox:     { animal: 'fox',     hair: '#f08a4b', hair2: '#d0652b', eye: '#7a4ad0', cloth: '#7a5ad0' },
  wolf:    { animal: 'wolf',    hair: '#8d96a8', hair2: '#646d80', eye: '#d9a23a', cloth: '#5a4a8a' },
  bear:    { animal: 'bear',    hair: '#8a5a3c', hair2: '#6b4129', eye: '#3a2316', cloth: '#4f8fd6' },
  tanuki:  { animal: 'tanuki',  hair: '#9a7a5c', hair2: '#6a523c', eye: '#5a3a2a', cloth: '#6aae6a' },
  rabbit:  { animal: 'rabbit',  hair: '#f4ede6', hair2: '#d9cbbd', eye: '#c2455a', cloth: '#6cc58a' },
  hamster: { animal: 'hamster', hair: '#e8b07a', hair2: '#c98a55', eye: '#7a4a2a', cloth: '#f2c94c' },
  dog:     { animal: 'dog',     hair: '#c9925a', hair2: '#8a5a32', eye: '#4a3020', cloth: '#ff8a6b' },
  nabi:    { animal: 'cat',     hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' },
  ari:     { animal: 'gumiho',  hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' }
};
// home: 친구가 맡는 건물, stage: 마을에 오는 단계
export const FRIENDS = {
  bori:  { n: '보리', ch: P.bear,    role: '촌장',          home: 'hall',     stage: 0 },
  toto:  { n: '토토', ch: P.rabbit,  role: '농장 지기',     home: 'wheat',    stage: 1 },
  poko:  { n: '포코', ch: P.tanuki,  role: '잡화점 주인',   home: 'shop',     stage: 1 },
  momo:  { n: '모모', ch: P.hamster, role: '빵집 주인',     home: 'bakery',   stage: 2 },
  miyu:  { n: '미유', ch: P.cat,     role: '카페 주인',     home: 'cafe',     stage: 2 },
  kongi: { n: '콩이', ch: P.dog,     role: '우체부',        home: 'post',     stage: 3 },
  koko:  { n: '코코', ch: P.fox,     role: '학교 선생님',   home: 'school',   stage: 3 },
  ru:    { n: '루',   ch: P.wolf,    role: '경비대장',      home: 'police',   stage: 3 },
  nabi:  { n: '나비', ch: P.nabi,    role: '밤 축제 단장',  home: 'square',   stage: 4 },
  ari:   { n: '아리', ch: P.ari,     role: '장난꾸러기 구미호', home: 'shrine', stage: 7 }
};
export const FRIEND_ORDER = ['bori', 'toto', 'poko', 'momo', 'miyu', 'kongi', 'koko', 'ru', 'nabi', 'ari'];
export const RESIDENT_ANIMALS = ['cat', 'fox', 'wolf', 'bear', 'tanuki', 'rabbit', 'hamster', 'dog'];
export const NAME_A = ['콩', '솜', '별', '달', '꿀', '밤', '봄', '눈', '해', '구름', '보송', '말랑', '단', '초코', '라떼', '모찌', '호두', '감자', '쿠키', '도토'];
export const NAME_B = ['이', '순', '돌', '비', '리', '아', '미', '롱', '찌', '봉', '방울', '송', '콩', '랑', '나', '토'];

// ───────── 자원 ─────────
// k: raw 원자재 / mat 재료 / food 음식 / goods 물건. p: 팔 때 값 (살 때는 2배)
export const RES = {
  wood:    { n: '나무',   e: '🪵', k: 'raw',   p: 2 },
  stone:   { n: '돌',     e: '🪨', k: 'raw',   p: 2 },
  wheat:   { n: '밀',     e: '🌾', k: 'raw',   p: 2 },
  milk:    { n: '우유',   e: '🥛', k: 'raw',   p: 3 },
  wool:    { n: '양털',   e: '🧶', k: 'raw',   p: 3 },
  ore:     { n: '광석',   e: '⛏️', k: 'raw',   p: 3 },
  sand:    { n: '모래',   e: '⏳', k: 'raw',   p: 2 },
  flower:  { n: '꽃',     e: '🌷', k: 'raw',   p: 3 },
  flour:   { n: '밀가루', e: '🥣', k: 'mat',   p: 4 },
  plank:   { n: '판자',   e: '🪚', k: 'mat',   p: 5 },
  brick:   { n: '벽돌',   e: '🧱', k: 'mat',   p: 5 },
  glass:   { n: '유리',   e: '💠', k: 'mat',   p: 8 },
  tools:   { n: '도구',   e: '🔨', k: 'mat',   p: 10 },
  fish:    { n: '생선',   e: '🐟', k: 'food',  p: 3 },
  fruit:   { n: '과일',   e: '🍎', k: 'food',  p: 3 },
  honey:   { n: '꿀',     e: '🍯', k: 'food',  p: 4 },
  bread:   { n: '빵',     e: '🍞', k: 'food',  p: 6 },
  cheese:  { n: '치즈',   e: '🧀', k: 'food',  p: 7 },
  jam:     { n: '잼',     e: '🍓', k: 'food',  p: 7 },
  cake:    { n: '케이크', e: '🍰', k: 'lux',   p: 16 },
  cloth:   { n: '옷감',   e: '🧵', k: 'goods', p: 8 },
  toy:     { n: '장난감', e: '🧸', k: 'goods', p: 14 },
  perfume: { n: '향수',   e: '🧴', k: 'goods', p: 16 }
};
export const RES_ORDER = Object.keys(RES);
export const FOODS = ['fish', 'fruit', 'honey', 'bread', 'cheese', 'jam'];

// ───────── 땅 ─────────
export const T = { GRASS: 0, WATER: 1, FOREST: 2, ROCK: 3, SAND: 4, MEADOW: 5, MOUNT: 6 };
export const TERRAIN = [
  { n: '풀밭',   c: ['#7cc46a', '#74bb62'], build: true },
  { n: '물',     c: ['#4f9ad8', '#4a92d0'], build: false },
  { n: '숲',     c: ['#4f9a52', '#4a924c'], build: false, clear: { coin: 4, give: { wood: 4 } } },
  { n: '바위',   c: ['#9a9a8c', '#929284'], build: false, clear: { coin: 8, give: { stone: 4 } } },
  { n: '모래밭', c: ['#e6d29a', '#dfca90'], build: true },
  { n: '꽃밭',   c: ['#8fcf72', '#88c86a'], build: true },
  { n: '산',     c: ['#8a7f78', '#827770'], build: false }
];

// ───────── 건물 ─────────
// cat: road home raw make shop pub fun land
// sz: 한 변 칸 수, st: 열리는 단계, cost: 짓는 값, up: 하루 유지비, jobs: 일자리(1단계)
// make: 하루에 만드는 것 (일꾼이 다 차면), use: 하루에 쓰는 것, near: 가까이 있어야 하는 땅 {t, r, n}
// pw: 전기 (+ 만듦 / - 씀), cover: {k, r} 닿는 범위, fun: 행복 점수 (r 안), noise: 시끄러움 (r 안)
// one: 하나만, look: 그림 {w 벽, r 지붕, s 모양, h 높이, i 그림 글자}
const B = [
  // 길
  { id: 'road',   n: '흙길',   cat: 'road', sz: 1, st: 0, cost: { coin: 4 }, up: 0, d: '건물은 마을회관과 이어진 길 옆에 있어야 일해요. 물 위에 놓으면 다리가 돼요.' },
  { id: 'road2',  n: '돌길',   cat: 'road', sz: 1, st: 3, cost: { coin: 8, stone: 1 }, up: 0, fun: 1, d: '예쁜 돌길. 주변 행복도가 조금 올라가요.' },
  // 집
  { id: 'house',  n: '집',       cat: 'home', sz: 1, st: 0, cost: { coin: 30, wood: 4 }, up: 0, home: [3, 5, 8, 12, 18], look: { w: '#f6e2c0', r: '#e07a5f', s: 'gable', h: 16 }, d: '주민이 사는 집. 필요한 것이 채워지면 저절로 큰 집이 돼요.' },
  { id: 'row',    n: '연립주택', cat: 'home', sz: 2, st: 5, cost: { coin: 220, plank: 20, brick: 20 }, up: 2, home: [14, 22, 34, 50, 72], look: { w: '#f0d6c8', r: '#8a6ac8', s: 'gable', h: 30 }, d: '여러 가족이 함께 사는 큰 집.' },
  { id: 'apt',    n: '구름 아파트', cat: 'home', sz: 2, st: 7, cost: { coin: 600, brick: 40, glass: 30, tools: 10 }, up: 6, pw: -4, home: [24, 40, 60, 88, 124], look: { w: '#e8eef8', r: '#7fb0e8', s: 'flat', h: 64 }, d: '구름까지 닿는 아파트. 전기가 꼭 필요해요.' },
  // 원자재
  { id: 'lumber', n: '나무꾼 오두막', cat: 'raw', sz: 1, st: 0, cost: { coin: 40 }, up: 1, jobs: 4, make: { wood: 10 }, near: { t: [2], r: 3, n: 3 }, look: { w: '#b98a5a', r: '#7a5236', s: 'gable', h: 14, i: '🪓' }, d: '가까운 숲(3칸 안)에서 나무를 해요. 숲이 많을수록 잘해요.' },
  { id: 'quarry', n: '채석장',  cat: 'raw', sz: 1, st: 0, cost: { coin: 50, wood: 6 }, up: 1, jobs: 5, make: { stone: 8 }, near: { t: [3, 6], r: 2, n: 2 }, noise: 2, look: { w: '#b0a898', r: '#77706a', s: 'flat', h: 10, i: '⛏️' }, d: '가까운 바위·산(2칸 안)에서 돌을 캐요.' },
  { id: 'fishing',n: '낚시터',  cat: 'raw', sz: 1, st: 0, cost: { coin: 40, wood: 6 }, up: 1, jobs: 3, make: { fish: 10 }, near: { t: [1], r: 2, n: 4 }, look: { w: '#c7a47a', r: '#4f8fd6', s: 'gable', h: 12, i: '🎣' }, d: '물가(2칸 안)에서 생선을 낚아요.' },
  { id: 'orchard',n: '과수원',  cat: 'raw', sz: 2, st: 0, cost: { coin: 60, wood: 8 }, up: 1, jobs: 4, make: { fruit: 12 }, season: 'fruit', look: { s: 'orchard' }, d: '사과나무를 키워요. 가을에 많이 열려요.' },
  { id: 'wheat',  n: '밀밭',    cat: 'raw', sz: 2, st: 1, cost: { coin: 50, wood: 4 }, up: 1, jobs: 4, make: { wheat: 16 }, season: 'crop', look: { s: 'field', c: '#e8c25a' }, d: '밀을 키워요. 겨울에는 거의 자라지 않아요.' },
  { id: 'bee',    n: '꿀벌 농장', cat: 'raw', sz: 1, st: 1, cost: { coin: 60, wood: 8 }, up: 1, jobs: 2, make: { honey: 5 }, near: { t: [5], r: 3, n: 0, bonus: 1 }, season: 'honey', look: { w: '#f2c94c', r: '#c98a2a', s: 'dome', h: 12, i: '🐝' }, d: '꿀을 모아요. 가까이 꽃밭이 있으면 더 많이 모아요.' },
  { id: 'dairy',  n: '목장',    cat: 'raw', sz: 2, st: 1, cost: { coin: 90, wood: 14 }, up: 2, jobs: 4, make: { milk: 12 }, look: { s: 'pasture', a: 'cow' }, d: '젖소를 키워 우유를 짜요.' },
  { id: 'sheep',  n: '양 목장', cat: 'raw', sz: 2, st: 2, cost: { coin: 100, wood: 14 }, up: 2, jobs: 3, make: { wool: 9 }, season: 'wool', look: { s: 'pasture', a: 'sheep' }, d: '양을 키워 양털을 깎아요. 봄에 많이 깎아요.' },
  { id: 'mine',   n: '광산',    cat: 'raw', sz: 1, st: 3, cost: { coin: 160, plank: 10, stone: 10 }, up: 3, jobs: 6, make: { ore: 7 }, near: { t: [6, 3], r: 2, n: 2 }, noise: 3, look: { w: '#8a7f78', r: '#5a4a44', s: 'mine', h: 12, i: '⛰️' }, d: '산과 바위 곁(2칸 안)에서 광석을 캐요. 시끄러워요.' },
  { id: 'sandpit',n: '모래 채취장', cat: 'raw', sz: 1, st: 4, cost: { coin: 120, plank: 8 }, up: 2, jobs: 3, make: { sand: 10 }, near: { t: [4, 1], r: 2, n: 3 }, look: { w: '#e6d29a', r: '#c8a85a', s: 'flat', h: 8, i: '⏳' }, d: '모래밭이나 물가(2칸 안)에서 모래를 퍼요.' },
  { id: 'flowerfarm', n: '꽃 농장', cat: 'raw', sz: 2, st: 4, cost: { coin: 140, plank: 10 }, up: 2, jobs: 3, make: { flower: 12 }, season: 'flower', fun: 2, look: { s: 'field', c: '#ff8fb8', flower: 1 }, d: '꽃을 키워요. 봄에 가장 많이 피고, 겨울엔 쉬어요.' },
  // 가공
  { id: 'sawmill',n: '제재소',  cat: 'make', sz: 1, st: 1, cost: { coin: 80, wood: 10, stone: 6 }, up: 2, jobs: 4, use: { wood: 10 }, make: { plank: 8 }, noise: 2, look: { w: '#c9925a', r: '#7a5236', s: 'gable', h: 16, i: '🪚' }, d: '나무를 켜서 판자를 만들어요.' },
  { id: 'mill',   n: '방앗간',  cat: 'make', sz: 1, st: 1, cost: { coin: 80, wood: 12, stone: 8 }, up: 2, jobs: 3, use: { wheat: 12 }, make: { flour: 12 }, look: { w: '#f0e0c0', r: '#b06a3a', s: 'windmill', h: 22 }, d: '밀을 빻아 밀가루를 만들어요.' },
  { id: 'bakery', n: '모모의 빵집', cat: 'make', sz: 1, st: 1, cost: { coin: 100, wood: 10, stone: 10 }, up: 2, jobs: 4, use: { flour: 10 }, make: { bread: 14 }, friend: 'momo', look: { w: '#ffe0b0', r: '#d98a4a', s: 'gable', h: 16, i: '🍞' }, d: '밀가루로 갓 구운 빵을 만들어요.' },
  { id: 'cheese', n: '치즈 공방', cat: 'make', sz: 1, st: 2, cost: { coin: 120, plank: 8, stone: 10 }, up: 2, jobs: 4, use: { milk: 10 }, make: { cheese: 8 }, look: { w: '#fff0a8', r: '#e0b030', s: 'gable', h: 15, i: '🧀' }, d: '우유로 치즈를 만들어요.' },
  { id: 'jam',    n: '잼 공방', cat: 'make', sz: 1, st: 2, cost: { coin: 120, plank: 8, stone: 6 }, up: 2, jobs: 4, use: { fruit: 8, honey: 2 }, make: { jam: 8 }, look: { w: '#ffd0d8', r: '#d0506a', s: 'gable', h: 15, i: '🍓' }, d: '과일과 꿀로 달콤한 잼을 만들어요.' },
  { id: 'kiln',   n: '벽돌 가마', cat: 'make', sz: 1, st: 2, cost: { coin: 110, stone: 16, plank: 4 }, up: 2, jobs: 5, use: { stone: 8, wood: 2 }, make: { brick: 8 }, noise: 2, look: { w: '#c86a4a', r: '#8a3a2a', s: 'chimney', h: 16 }, d: '돌을 구워 벽돌을 만들어요.' },
  { id: 'weaver', n: '베틀 공방', cat: 'make', sz: 1, st: 3, cost: { coin: 160, plank: 12, brick: 10 }, up: 3, jobs: 5, pw: -2, use: { wool: 8 }, make: { cloth: 6 }, look: { w: '#e8d8f8', r: '#8a6ac8', s: 'gable', h: 16, i: '🧵' }, d: '양털로 옷감을 짜요. 전기가 필요해요.' },
  { id: 'smith',  n: '대장간',  cat: 'make', sz: 1, st: 4, cost: { coin: 220, brick: 16, plank: 8 }, up: 3, jobs: 6, pw: -3, use: { ore: 6, wood: 4 }, make: { tools: 4 }, noise: 3, look: { w: '#7a6a6a', r: '#3a2a2a', s: 'chimney', h: 16, i: '🔨' }, d: '광석과 나무로 도구를 만들어요. 시끄러워요.' },
  { id: 'glass',  n: '유리 공방', cat: 'make', sz: 1, st: 5, cost: { coin: 280, brick: 20, tools: 4 }, up: 4, jobs: 5, pw: -4, use: { sand: 10 }, make: { glass: 6 }, noise: 2, look: { w: '#cfeaf0', r: '#5aaac0', s: 'dome', h: 16, i: '💠' }, d: '모래를 녹여 유리를 만들어요.' },
  { id: 'toyshop',n: '장난감 공방', cat: 'make', sz: 1, st: 5, cost: { coin: 300, brick: 16, tools: 6 }, up: 4, jobs: 6, pw: -3, use: { plank: 4, cloth: 3 }, make: { toy: 5 }, look: { w: '#ffe08a', r: '#5ab0e0', s: 'gable', h: 17, i: '🧸' }, d: '판자와 옷감으로 장난감을 만들어요.' },
  { id: 'cakeshop', n: '케이크 공방', cat: 'make', sz: 1, st: 6, cost: { coin: 420, brick: 20, glass: 10, tools: 6 }, up: 5, jobs: 6, pw: -3, use: { flour: 4, milk: 4, fruit: 4 }, make: { cake: 5 }, look: { w: '#fff0f4', r: '#ff8fb8', s: 'dome', h: 18, i: '🍰' }, d: '밀가루·우유·과일로 케이크를 구워요.' },
  { id: 'perfumery', n: '향수 공방', cat: 'make', sz: 1, st: 6, cost: { coin: 420, brick: 16, glass: 16, tools: 6 }, up: 5, jobs: 5, pw: -4, use: { flower: 8, glass: 2 }, make: { perfume: 4 }, look: { w: '#f0e0ff', r: '#b080e0', s: 'dome', h: 18, i: '🧴' }, d: '꽃과 유리병으로 향수를 만들어요.' },
  // 가게
  { id: 'shop',   n: '포코의 잡화점', cat: 'shop', sz: 1, st: 1, cost: { coin: 90, wood: 12 }, up: 1, jobs: 3, cover: { k: 'shop', r: 6 }, income: 0.4, fun: 2, friend: 'poko', look: { w: '#cde8b0', r: '#6aae6a', s: 'shop', h: 15, i: '🛍️' }, d: '가까운 집(6칸 안)에 물건을 팔아요. 작은 집이 되려면 필요해요.' },
  { id: 'cafe',   n: '미유의 카페', cat: 'shop', sz: 1, st: 2, cost: { coin: 140, plank: 10, stone: 6 }, up: 2, jobs: 4, use: { milk: 3, honey: 1 }, cover: { k: 'cafe', r: 5 }, income: 0.6, fun: 6, friend: 'miyu', tour: 2, look: { w: '#ffd8e4', r: '#e0588a', s: 'shop', h: 15, i: '☕' }, d: '우유와 꿀로 음료를 만들어 팔아요. 주변이 즐거워져요.' },
  { id: 'restaurant', n: '식당', cat: 'shop', sz: 1, st: 3, cost: { coin: 180, plank: 12, brick: 8 }, up: 3, jobs: 5, use: { fish: 4, bread: 3 }, cover: { k: 'rest', r: 5 }, income: 0.7, fun: 5, tour: 2, look: { w: '#ffe8c8', r: '#c0503a', s: 'shop', h: 16, i: '🍽️' }, d: '생선과 빵으로 요리를 팔아요.' },
  { id: 'market', n: '시장',    cat: 'shop', sz: 2, st: 4, cost: { coin: 260, plank: 20, brick: 10 }, up: 3, jobs: 6, cover: { k: 'market', r: 8 }, income: 0.5, fun: 3, tour: 3, look: { s: 'market' }, d: '음식을 고루 나눠 줘요. 큰 집이 되려면 필요해요.' },
  { id: 'flowershop', n: '꽃집', cat: 'shop', sz: 1, st: 4, cost: { coin: 160, plank: 8, brick: 6 }, up: 2, jobs: 3, use: { flower: 3 }, cover: { k: 'fshop', r: 5 }, income: 0.5, fun: 5, look: { w: '#fff0f4', r: '#ff8fb8', s: 'shop', h: 14, i: '💐' }, d: '꽃을 팔아요. 주변이 향기로워져요.' },
  { id: 'clothes', n: '옷가게', cat: 'shop', sz: 1, st: 5, cost: { coin: 240, brick: 12, glass: 4 }, up: 3, jobs: 4, use: { cloth: 2 }, cover: { k: 'clothes', r: 6 }, income: 0.8, fun: 3, tour: 1, look: { w: '#e8e0ff', r: '#7a5ad0', s: 'shop', h: 16, i: '👗' }, d: '옷감으로 옷을 지어 팔아요.' },
  { id: 'dept',   n: '백화점',  cat: 'shop', sz: 2, st: 6, cost: { coin: 700, brick: 40, glass: 24, tools: 10 }, up: 8, jobs: 12, pw: -6, use: { toy: 2, perfume: 1, cloth: 2 }, cover: { k: 'dept', r: 10 }, income: 1.2, fun: 6, tour: 6, look: { w: '#f8f0e0', r: '#e0588a', s: 'flat', h: 40, i: '🏬' }, d: '장난감·향수·옷을 한곳에서 팔아요. 손님이 많이 와요.' },
  // 공공
  { id: 'hall',   n: '마을회관', cat: 'pub', sz: 2, st: 99, one: 1, cost: { coin: 0 }, up: 0, jobs: 2, store: 250, friend: 'bori', look: { w: '#f6e2c0', r: '#4f8fd6', s: 'hall', h: 30, i: '🏛️' }, d: '촌장 보리가 있는 마을의 중심. 모든 길은 여기서 시작해요. 창고 역할도 해요.' },
  { id: 'store',  n: '창고',    cat: 'pub', sz: 2, st: 0, cost: { coin: 80, wood: 20 }, up: 1, jobs: 1, store: 200, look: { w: '#c9925a', r: '#8a5a32', s: 'barn', h: 22 }, d: '자원을 더 많이 쌓아 둘 수 있어요.' },
  { id: 'well',   n: '우물',    cat: 'pub', sz: 1, st: 0, cost: { coin: 30, stone: 6 }, up: 0.5, cover: { k: 'water', r: 4 }, look: { s: 'well' }, d: '가까운 집(4칸 안)에 물을 줘요. 집에는 물이 꼭 필요해요.' },
  { id: 'tower',  n: '급수탑',  cat: 'pub', sz: 1, st: 3, cost: { coin: 180, brick: 14, plank: 8 }, up: 2, jobs: 2, pw: -2, cover: { k: 'water', r: 9 }, look: { s: 'watertower' }, d: '넓은 곳(9칸 안)에 물을 줘요. 전기가 필요해요.' },
  { id: 'windmill', n: '풍차 발전기', cat: 'pub', sz: 1, st: 2, cost: { coin: 120, plank: 10, stone: 6 }, up: 1, jobs: 1, pw: 12, look: { s: 'turbine' }, d: '바람으로 전기를 만들어요.' },
  { id: 'waterwheel', n: '물레방아', cat: 'pub', sz: 1, st: 3, cost: { coin: 160, plank: 14, brick: 6 }, up: 1, jobs: 2, pw: 22, near: { t: [1], r: 1, n: 1 }, look: { s: 'waterwheel' }, d: '물가 바로 옆에서 전기를 만들어요.' },
  { id: 'plant',  n: '별빛 발전소', cat: 'pub', sz: 2, st: 6, cost: { coin: 800, brick: 30, glass: 20, tools: 12 }, up: 8, jobs: 8, pw: 90, noise: 3, look: { w: '#d8d0f0', r: '#5a4a8a', s: 'plant', h: 30 }, d: '별빛을 모아 전기를 아주 많이 만들어요. 조금 시끄러워요.' },
  { id: 'dump',   n: '쓰레기장', cat: 'pub', sz: 2, st: 1, cost: { coin: 100, wood: 10 }, up: 2, jobs: 3, trash: 45, noise: 3, look: { s: 'dump' }, d: '쓰레기를 치워요. 쓰레기가 쌓이면 모두 기분이 나빠져요. 가까운 집은 싫어해요.' },
  { id: 'recycle',n: '재활용 센터', cat: 'pub', sz: 2, st: 5, cost: { coin: 400, brick: 24, tools: 6 }, up: 4, jobs: 6, pw: -3, trash: 110, income: 0, recycle: 1, noise: 1, look: { w: '#cfe8d0', r: '#4a9a5a', s: 'flat', h: 22, i: '♻️' }, d: '쓰레기를 많이 치우고, 되살린 것을 팔아 돈을 벌어요.' },
  { id: 'post',   n: '콩이의 우체국', cat: 'pub', sz: 1, st: 3, cost: { coin: 150, plank: 10, brick: 8 }, up: 2, jobs: 4, cover: { k: 'post', r: 9 }, fun: 2, friend: 'kongi', look: { w: '#ffe0d0', r: '#ff6a4a', s: 'gable', h: 16, i: '📮' }, d: '편지를 날라요. 친구들의 부탁이 더 자주 오고, 소문을 듣고 손님이 와요.' },
  { id: 'police', n: '루의 경비소', cat: 'pub', sz: 1, st: 3, cost: { coin: 150, plank: 8, brick: 10 }, up: 2, jobs: 3, cover: { k: 'police', r: 8 }, friend: 'ru', look: { w: '#d0d8f0', r: '#3a4a8a', s: 'gable', h: 16, i: '🛡️' }, d: '마을을 지켜요. 아리의 장난을 막아 줘요.' },
  { id: 'fire',   n: '소방서',  cat: 'pub', sz: 1, st: 4, cost: { coin: 200, brick: 14, tools: 2 }, up: 3, jobs: 4, cover: { k: 'fire', r: 9 }, look: { w: '#ffd0c8', r: '#d0302a', s: 'gable', h: 18, i: '🚒' }, d: '불이 나지 않게 지켜요. 태풍 피해도 줄어요.' },
  { id: 'clinic', n: '진료소',  cat: 'pub', sz: 1, st: 3, cost: { coin: 160, plank: 10, brick: 10 }, up: 2, jobs: 3, cover: { k: 'health', r: 7 }, look: { w: '#ffffff', r: '#5ac08a', s: 'gable', h: 15, i: '🩺' }, d: '아픈 주민을 돌봐요. 집이 되려면 필요해요.' },
  { id: 'hospital', n: '병원',  cat: 'pub', sz: 2, st: 6, cost: { coin: 600, brick: 36, glass: 16, tools: 8 }, up: 7, jobs: 10, pw: -4, cover: { k: 'health', r: 14 }, fun: 2, look: { w: '#ffffff', r: '#5ac08a', s: 'flat', h: 34, i: '🏥' }, d: '넓은 곳을 돌보는 큰 병원.' },
  { id: 'school', n: '코코의 학교', cat: 'pub', sz: 2, st: 3, cost: { coin: 240, plank: 20, brick: 14 }, up: 3, jobs: 5, cover: { k: 'school', r: 9 }, friend: 'koko', look: { w: '#fff0c8', r: '#d0652b', s: 'hall', h: 26, i: '🏫' }, d: '꼬마 주민들이 공부해요. 집이 되려면 필요해요.' },
  { id: 'library',n: '도서관',  cat: 'pub', sz: 1, st: 5, cost: { coin: 300, brick: 16, glass: 6 }, up: 3, jobs: 3, cover: { k: 'school', r: 9 }, fun: 4, look: { w: '#e8e0d0', r: '#6a4a8a', s: 'dome', h: 18, i: '📚' }, d: '조용히 책을 읽는 곳. 학교처럼 배움을 줘요.' },
  { id: 'station',n: '기차역',  cat: 'pub', sz: 2, st: 6, cost: { coin: 900, brick: 30, glass: 20, tools: 14 }, up: 6, jobs: 8, tour: 14, noise: 2, look: { w: '#f0e0d0', r: '#8a3a3a', s: 'station', h: 26 }, d: '먼 곳에서 손님이 기차를 타고 와요.' },
  // 즐길 곳
  { id: 'flowerbed', n: '꽃 화단', cat: 'fun', sz: 1, st: 0, cost: { coin: 15 }, up: 0, fun: 2, funR: 2, look: { s: 'flowerbed' }, d: '작은 화단. 바로 옆 집을 기쁘게 해요.' },
  { id: 'park',   n: '작은 공원', cat: 'fun', sz: 1, st: 1, cost: { coin: 50, wood: 4 }, up: 0.5, fun: 5, funR: 4, look: { s: 'park' }, d: '나무와 벤치가 있는 쉼터.' },
  { id: 'playground', n: '놀이터', cat: 'fun', sz: 1, st: 2, cost: { coin: 90, plank: 8 }, up: 1, fun: 6, funR: 4, look: { s: 'playground' }, d: '꼬마들이 좋아하는 미끄럼틀과 그네.' },
  { id: 'fountain', n: '분수', cat: 'fun', sz: 1, st: 3, cost: { coin: 160, stone: 16, brick: 6 }, up: 1, fun: 7, funR: 5, tour: 1, look: { s: 'fountain' }, d: '시원한 물줄기가 솟는 분수.' },
  { id: 'bigpark',n: '큰 공원', cat: 'fun', sz: 2, st: 4, cost: { coin: 240, plank: 10, stone: 10 }, up: 2, jobs: 2, fun: 10, funR: 7, tour: 2, look: { s: 'bigpark' }, d: '연못과 숲길이 있는 넓은 공원.' },
  { id: 'square', n: '나비의 축제 광장', cat: 'fun', sz: 2, st: 4, one: 1, cost: { coin: 300, stone: 20, plank: 14 }, up: 3, jobs: 3, fun: 8, funR: 8, tour: 3, friend: 'nabi', look: { s: 'square' }, d: '축제를 여는 광장. 계절마다 축제가 열리고, 직접 열 수도 있어요.' },
  { id: 'stage',  n: '야외 무대', cat: 'fun', sz: 2, st: 5, cost: { coin: 380, plank: 20, brick: 16 }, up: 3, jobs: 3, fun: 9, funR: 8, tour: 4, look: { s: 'stage' }, d: '노래와 연극이 열리는 무대.' },
  { id: 'onsen',  n: '온천',    cat: 'fun', sz: 2, st: 6, cost: { coin: 700, brick: 30, stone: 30, tools: 6 }, up: 5, jobs: 4, fun: 12, funR: 9, tour: 6, land: 1, look: { s: 'onsen' }, d: '따끈한 온천. 겨울에 더 인기예요.' },
  { id: 'ferris', n: '관람차',  cat: 'fun', sz: 2, st: 6, cost: { coin: 900, plank: 20, glass: 20, tools: 16 }, up: 6, jobs: 4, pw: -6, fun: 13, funR: 10, tour: 8, land: 1, look: { s: 'ferris' }, d: '마을이 한눈에 보이는 관람차.' },
  { id: 'observatory', n: '별빛 천문대', cat: 'fun', sz: 2, st: 7, one: 1, cost: { coin: 1400, brick: 40, glass: 40, tools: 20 }, up: 8, jobs: 4, pw: -4, fun: 12, funR: 12, tour: 10, land: 1, look: { s: 'observatory' }, d: '밤하늘의 별을 보는 천문대. 손님이 많이 와요.' },
  // 기념물
  { id: 'statue', n: '보리 동상', cat: 'land', sz: 1, st: 4, one: 1, cost: { coin: 300, stone: 30 }, up: 1, fun: 8, funR: 8, tour: 2, land: 1, look: { s: 'statue' }, d: '마을을 세운 촌장 보리의 동상.' },
  { id: 'clock',  n: '시계탑',  cat: 'land', sz: 1, st: 5, one: 1, cost: { coin: 600, brick: 30, glass: 10, tools: 6 }, up: 2, fun: 10, funR: 10, tour: 4, land: 1, look: { s: 'clock' }, d: '마을 어디서나 보이는 시계탑.' },
  { id: 'shrine', n: '아리의 신사', cat: 'land', sz: 2, st: 7, one: 1, need: 'ari', cost: { coin: 1000, plank: 30, brick: 20, tools: 10 }, up: 3, fun: 12, funR: 12, tour: 6, land: 1, friend: 'ari', look: { s: 'shrine' }, d: '아리가 사는 신사. 이제 아리의 장난이 선물로 바뀌어요.' },
  { id: 'dreamtree', n: '꿈의 나무', cat: 'land', sz: 2, st: 7, one: 1, cost: { coin: 3000, plank: 60, glass: 40, tools: 30, perfume: 20, cake: 20 }, up: 5, fun: 20, funR: 16, tour: 16, land: 1, look: { s: 'dreamtree' }, d: '마을 모두의 꿈이 열리는 커다란 나무. 꿈의 도시가 되려면 필요해요.' }
];
export const BUILD = {};
B.forEach((b) => { BUILD[b.id] = b; });
export const BUILD_LIST = B;
export const CATS = [
  { id: 'road', n: '길', e: '🛣️' },
  { id: 'home', n: '집', e: '🏠' },
  { id: 'raw', n: '농장·채집', e: '🌾' },
  { id: 'make', n: '공방', e: '🏭' },
  { id: 'shop', n: '가게', e: '🛍️' },
  { id: 'pub', n: '공공', e: '🏛️' },
  { id: 'fun', n: '즐길 곳', e: '🎡' },
  { id: 'land', n: '기념물', e: '🗽' }
];
// 건물 강화 (1~3단계): 값, 일자리·생산·범위 배율
export const LV_COST = [0, 1, 1.5, 2.4];
export const LV_MUL = [0, 1, 1.7, 2.5];
export const LV_JOB = [0, 1, 1.5, 2];
export const MAX_LV = 3;

// ───────── 집 단계 ─────────
// 집은 필요한 것이 채워지면 하루에 한 단계씩 저절로 커지고, 모자라면 작아진다
export const HOUSE_LV = [
  null,
  { n: '오두막', tax: 0.8, need: {} },
  { n: '작은 집', tax: 1.1, need: { food: 2, shop: 1, hap: 40 } },
  { n: '집', tax: 1.5, need: { food: 3, shop: 1, cloth: 1, school: 1, health: 1, power: 1, hap: 50 } },
  { n: '큰 집', tax: 2.1, need: { food: 4, shop: 1, cloth: 1, school: 1, health: 1, power: 1, toy: 1, market: 1, fun: 2, hap: 60 } },
  { n: '꿈의 집', tax: 2.9, need: { food: 5, shop: 1, cloth: 1, school: 1, health: 1, power: 1, toy: 1, market: 1, fun: 3, cake: 1, perfume: 1, land: 1, hap: 70 } }
];
// 집 단계마다 하루에 쓰는 물건 (주민 한 명당)
export const HOUSE_USE = [null, {}, {}, { cloth: 0.05 }, { cloth: 0.05, toy: 0.035 }, { cloth: 0.05, toy: 0.035, cake: 0.03, perfume: 0.025 }];
export const FOOD_PER = 0.5; // 주민 한 명이 하루에 먹는 음식
export const TRASH_PER = 0.12;
export const WOOD_WINTER = 0.06; // 겨울 난방 나무 (주민 한 명당 하루)
export const WORK_RATE = 0.62; // 주민 중 일하는 비율

// ───────── 마을 단계 ─────────
// need: 다음 단계로 올라가는 조건. 할 일 종류: pop 주민 / hap 행복 / b 건물 / hlv 집 단계 / made 지금까지 만든 자원 / fest 축제 / tour 손님
export const STAGES = [
  { n: '빈 들판', need: [{ k: 'pop', v: 15 }, { k: 'b', id: 'well', v: 1 }, { k: 'b', id: 'lumber', v: 1 }, { k: 'b', id: 'fishing', v: 1 }] },
  { n: '작은 마을', need: [{ k: 'pop', v: 60 }, { k: 'hlv', lv: 2, v: 6 }, { k: 'made', id: 'bread', v: 60 }] },
  { n: '마을', need: [{ k: 'pop', v: 150 }, { k: 'b', id: 'cafe', v: 1 }, { k: 'b', id: 'dump', v: 1 }, { k: 'hap', v: 50 }] },
  { n: '큰 마을', need: [{ k: 'pop', v: 250 }, { k: 'hlv', lv: 3, v: 12 }, { k: 'b', id: 'school', v: 1 }] },
  { n: '읍', need: [{ k: 'pop', v: 380 }, { k: 'fest', v: 1 }, { k: 'b', id: 'market', v: 1 }, { k: 'hap', v: 55 }] },
  { n: '작은 도시', need: [{ k: 'pop', v: 550 }, { k: 'hlv', lv: 4, v: 12 }, { k: 'b', id: 'library', v: 1 }] },
  { n: '도시', need: [{ k: 'pop', v: 760 }, { k: 'tour', v: 600 }, { k: 'b', id: 'hospital', v: 1 }, { k: 'hap', v: 58 }] },
  { n: '큰 도시', need: [{ k: 'pop', v: 1000 }, { k: 'hlv', lv: 5, v: 10 }, { k: 'b', id: 'dreamtree', v: 1 }, { k: 'hap', v: 62 }] },
  { n: '꿈의 도시', need: [] }
];
export const STAGE_GIFT = [0, 400, 600, 900, 1200, 1600, 2200, 3000, 5000];

// ───────── 계절·날씨 ─────────
export const DAY_HOURS = 24;
export const SEASON_DAYS = 7;
export const SEASONS = [
  { n: '봄', e: '🌸', crop: 1.1, fruit: 0.9, honey: 1.1, wool: 1.4, flower: 1.5 },
  { n: '여름', e: '☀️', crop: 1.2, fruit: 1.1, honey: 1.5, wool: 1, flower: 1.1 },
  { n: '가을', e: '🍁', crop: 1.3, fruit: 1.6, honey: 0.9, wool: 0.9, flower: 0.8 },
  { n: '겨울', e: '❄️', crop: 0.6, fruit: 0.7, honey: 0.6, wool: 0.8, flower: 0 }
];
export const WEATHER = {
  sun: { n: '맑음', e: '☀️', crop: 1 },
  cloud: { n: '흐림', e: '☁️', crop: 1 },
  rain: { n: '비', e: '🌧️', crop: 1.25, fun: -2 },
  snow: { n: '눈', e: '❄️', crop: 1, fun: 1 },
  storm: { n: '태풍', e: '🌀', crop: 0.6, fun: -6 }
};

// ───────── 세금 ─────────
export const TAX = [
  { n: '낮게', m: 0.75, hap: 6 },
  { n: '보통', m: 1, hap: 0 },
  { n: '높게', m: 1.3, hap: -9 }
];

// ───────── 시나리오 ─────────
// gen: 땅 만들기 방식, goal: 깨는 조건 (stage 마을 단계 / pop / hap / tour), par: 별 기준 날짜 [★★★, ★★]
export const SCENARIOS = [
  { id: 'river', n: '강가의 첫 마을', size: 44, gen: 'river', seed: 11, d: '강이 흐르는 들판에서 처음 마을을 세워요. 촌장 보리가 하나씩 알려 줘요.', goal: { stage: 3 }, par: [40, 60], start: { coin: 1500, wood: 60, stone: 40, fish: 30, fruit: 20 } },
  { id: 'snow', n: '눈꽃 고원', size: 48, gen: 'snow', seed: 23, d: '겨울이 긴 고원. 겨울엔 밭이 쉬고 나무 땔감이 많이 들어요.', goal: { stage: 5 }, par: [110, 150], winter: 2, start: { coin: 1500, wood: 90, stone: 50, fish: 30, fruit: 10 } },
  { id: 'isles', n: '별바다 섬마을', size: 56, gen: 'isles', seed: 37, d: '작은 섬이 흩어진 바다. 다리를 놓아 섬을 잇고 손님을 불러요.', goal: { stage: 6, tour: 600 }, par: [150, 200], bridge: 3, start: { coin: 2000, wood: 60, stone: 40, fish: 40, fruit: 10 } },
  { id: 'forest', n: '아리의 장난 숲', size: 60, gen: 'forest', seed: 53, d: '아리가 사는 깊은 숲. 장난이 자주 일어나요. 꿈의 도시를 세워 아리와 친구가 돼요.', goal: { stage: 8 }, par: [230, 300], prank: 2.5, start: { coin: 1800, wood: 80, stone: 30, fish: 20, fruit: 30 } }
];
export const FREE_SIZES = [{ n: '작게', size: 40 }, { n: '보통', size: 56 }, { n: '크게', size: 72 }];
export const FREE_START = { coin: 1600, wood: 60, stone: 40, fish: 30, fruit: 20 };

// ───────── 업적 ─────────
// k: 확인 방법 (game.js의 achCheck)
export const ACHIEVEMENTS = [
  { id: 'first_house', n: '첫 이웃', d: '첫 주민이 이사 왔어요', k: ['pop', 1] },
  { id: 'pop50', n: '북적북적', d: '주민 50명', k: ['pop', 50] },
  { id: 'pop200', n: '시끌벅적', d: '주민 200명', k: ['pop', 200] },
  { id: 'pop500', n: '큰 동네', d: '주민 500명', k: ['pop', 500] },
  { id: 'pop1000', n: '천 명의 꿈', d: '주민 1000명', k: ['pop', 1000] },
  { id: 'stage2', n: '마을이 됐어요', d: '마을 단계 3 (마을)', k: ['stage', 2] },
  { id: 'stage4', n: '읍내 나들이', d: '마을 단계 5 (읍)', k: ['stage', 4] },
  { id: 'stage6', n: '도시의 불빛', d: '마을 단계 7 (도시)', k: ['stage', 6] },
  { id: 'stage8', n: '꿈의 도시', d: '마지막 단계에 닿았어요', k: ['stage', 8] },
  { id: 'hap70', n: '웃음꽃', d: '행복도 70 넘기', k: ['hap', 70] },
  { id: 'hap85', n: '모두가 행복해', d: '행복도 85 넘기', k: ['hap', 85] },
  { id: 'coin10k', n: '든든한 금고', d: '돈 10,000 모으기', k: ['coin', 10000] },
  { id: 'coin50k', n: '황금 마을', d: '돈 50,000 모으기', k: ['coin', 50000] },
  { id: 'road100', n: '길 닦는 손', d: '길 100칸', k: ['roads', 100] },
  { id: 'b50', n: '건축가', d: '건물 50채', k: ['blds', 50] },
  { id: 'b150', n: '대건축가', d: '건물 150채', k: ['blds', 150] },
  { id: 'dream5', n: '꿈의 집', d: '꿈의 집 5채', k: ['hlv5', 5] },
  { id: 'bread500', n: '빵 냄새', d: '빵 500개 굽기', k: ['made', 'bread', 500] },
  { id: 'cake100', n: '달콤한 마을', d: '케이크 100개 굽기', k: ['made', 'cake', 100] },
  { id: 'fest1', n: '첫 축제', d: '축제 열기', k: ['fest', 1] },
  { id: 'fest8', n: '축제의 마을', d: '축제 8번', k: ['fest', 8] },
  { id: 'req5', n: '좋은 이웃', d: '친구 부탁 5번 들어주기', k: ['req', 5] },
  { id: 'req30', n: '모두의 해결사', d: '친구 부탁 30번 들어주기', k: ['req', 30] },
  { id: 'tour1000', n: '관광 명소', d: '손님 1,000명', k: ['tourT', 1000] },
  { id: 'year1', n: '한 해가 지나고', d: '1년 (28일) 지내기', k: ['day', 28] },
  { id: 'year5', n: '오래된 마을', d: '5년 지내기', k: ['day', 140] },
  { id: 'storm', n: '태풍을 이겨 내고', d: '태풍을 겪고 다시 고치기', k: ['repair', 1] },
  { id: 'ari', n: '구미호 친구', d: '아리와 친구가 됐어요', k: ['ari', 1] },
  { id: 'friends', n: '모두 모였다', d: '친구 10명이 모두 마을에', k: ['friends', 10] },
  { id: 'lv3', n: '갈고닦기', d: '건물 하나를 3단계로 강화', k: ['lv3', 1] },
  { id: 'trade', n: '포코의 단골', d: '교역 20번', k: ['trade', 20] },
  { id: 'scen', n: '시나리오 정복', d: '시나리오 4개 모두 깨기', k: ['scen', 4] }
];
