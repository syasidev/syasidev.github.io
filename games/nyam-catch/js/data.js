// 케모미미 냠냠 캐치: 떨어지는 것들과 꾸미기 표

export const VW = 480, VH = 800;        // 게임 판 논리 크기
export const GROUND = VH - 34;          // 땅 높이
export const CATCH_Y = VH - 150;        // 입 높이 (여기서 받아먹는다)
export const MAX_HP = 5;

// 음식: pts 점수, w 통통함 변화, f 나오는 비율
export const FOODS = {
  apple:   { name: '사과',   pts: 10, w: 2,   f: 10, r: 22 },
  straw:   { name: '딸기',   pts: 10, w: 1,   f: 8,  r: 20 },
  banana:  { name: '바나나', pts: 12, w: 2,   f: 8,  r: 24 },
  onigiri: { name: '주먹밥', pts: 15, w: 3,   f: 7,  r: 23 },
  fish:    { name: '생선구이', pts: 15, w: 3, f: 5,  r: 25 },
  donut:   { name: '도넛',   pts: 20, w: 5,   f: 5,  r: 23 },
  burger:  { name: '햄버거', pts: 25, w: 6,   f: 4,  r: 25 },
  cake:    { name: '케이크', pts: 30, w: 7,   f: 3,  r: 24 },
  salad:   { name: '샐러드', pts: 5,  w: -25, f: 2,  r: 25 }
};

// 먹으면 안 되는 것: dmg 체력 감소
export const BADS = {
  rock: { name: '돌멩이',   dmg: 1, f: 35, r: 22 },
  boot: { name: '낡은 장화', dmg: 1, f: 25, r: 25 },
  tack: { name: '압정',     dmg: 1, f: 25, r: 18 },
  bomb: { name: '폭탄',     dmg: 2, f: 15, r: 24 }
};

// 특별한 것
export const SPECIALS = {
  gold:   { name: '황금 사과', pts: 100, f: 40, r: 24, desc: '점수 100 + 코인 5' },
  heart:  { name: '하트',     pts: 0,   f: 25, r: 22, desc: '체력 +1' },
  magnet: { name: '자석',     pts: 0,   f: 20, r: 23, desc: '7초 동안 음식을 끌어온다' },
  clock:  { name: '모래시계', pts: 0,   f: 15, r: 23, desc: '6초 동안 천천히 떨어진다' }
};

export const MAGNET_T = 7, SLOW_T = 6;

// 통통함 단계: 0~100
export const WEIGHT_STEPS = [
  { at: 0,  name: '날씬',   speed: 1,    width: 1 },
  { at: 40, name: '통통',   speed: 0.84, width: 1.2 },
  { at: 70, name: '빵빵',   speed: 0.7,  width: 1.4 }
];
export function weightStep(w) {
  let s = WEIGHT_STEPS[0];
  for (const st of WEIGHT_STEPS) if (w >= st.at) s = st;
  return s;
}

// 꾸미기 (가격 0 = 처음부터 가짐)
export const SHOP = {
  ear: {
    name: '귀',
    items: [
      { id: 'hamster', name: '햄스터 귀', price: 0 },
      { id: 'cat',     name: '고양이 귀', price: 300 },
      { id: 'rabbit',  name: '토끼 귀',   price: 300 },
      { id: 'bear',    name: '곰 귀',     price: 300 },
      { id: 'fox',     name: '여우 귀',   price: 450 }
    ]
  },
  hat: {
    name: '머리 장식',
    items: [
      { id: 'none',   name: '없음',     price: 0 },
      { id: 'ribbon', name: '리본',     price: 150 },
      { id: 'flower', name: '꽃핀',     price: 150 },
      { id: 'chef',   name: '요리사 모자', price: 250 },
      { id: 'phones', name: '헤드폰',   price: 300 },
      { id: 'crown',  name: '왕관',     price: 600 }
    ]
  },
  cloth: {
    name: '옷',
    items: [
      { id: 'pink',  name: '딸기우유', price: 0,   c: '#f58fb0', c2: '#fff0f5' },
      { id: 'mint',  name: '민트',     price: 100, c: '#5fcfb0', c2: '#eafff8' },
      { id: 'sky',   name: '하늘',     price: 100, c: '#6aaef0', c2: '#eef6ff' },
      { id: 'lemon', name: '레몬',     price: 100, c: '#f2c94c', c2: '#fffbe6' },
      { id: 'lilac', name: '라일락',   price: 150, c: '#a68be8', c2: '#f5f0ff' },
      { id: 'choco', name: '초코',     price: 200, c: '#7a4e3a', c2: '#f3e3d6' }
    ]
  }
};

export function shopItem(cat, id) {
  return SHOP[cat].items.find((i) => i.id === id) || SHOP[cat].items[0];
}

// 난이도 (t: 초)
export function fallSpeed(t) { return Math.min(520, 175 + t * 2.1); }
export function spawnGap(t) { return Math.max(0.3, 0.92 - t * 0.0062); }
export function badChance(t) { return Math.min(0.4, 0.12 + t * 0.0024); }
export const SPECIAL_CHANCE = 0.065;

export function comboMul(combo) { return Math.min(5, 1 + Math.floor(combo / 10)); }
export function coinsFor(score, golds) { return Math.floor(score / 40) + golds * 5; }
