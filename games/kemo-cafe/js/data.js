// 케모미미 카페: 메뉴, 기계, 업그레이드, 손님 표
import { PALETTES } from '../../../assets/kemo/char.js';

// 메뉴: price(냥), day(열리는 날)
export const MENU = {
  americano: { name: '아메리카노', price: 3, day: 1 },
  cookie: { name: '쿠키', price: 2, day: 1 },
  latte: { name: '라테', price: 5, day: 2 },
  tea: { name: '홍차', price: 4, day: 3 },
  cake: { name: '딸기 케이크', price: 6, day: 5 },
  croissant: { name: '크루아상', price: 7, day: 7 },
  smoothie: { name: '딸기 스무디', price: 6, day: 10 }
};

// 기계: kind = brew(시간 걸림) / take(바로) / mix(손에 든 것 바꾸기) / trash
export const STATIONS = {
  coffee: { name: '커피 머신', kind: 'brew', item: 'americano', time: 3, menu: 'americano' },
  milk: { name: '우유', kind: 'mix', from: 'americano', to: 'latte', menu: 'latte' },
  tea: { name: '찻주전자', kind: 'brew', item: 'tea', time: 4, menu: 'tea' },
  blender: { name: '믹서', kind: 'brew', item: 'smoothie', time: 3.5, menu: 'smoothie' },
  oven: { name: '오븐', kind: 'brew', item: 'croissant', time: 6, burn: 8, menu: 'croissant' },
  cookie: { name: '쿠키 병', kind: 'take', item: 'cookie', menu: 'cookie' },
  cake: { name: '케이크 진열대', kind: 'take', item: 'cake', menu: 'cake' },
  trash: { name: '쓰레기통', kind: 'trash' }
};

// 업그레이드: cost(냥), need(필요한 날)
export const UPGRADES = [
  { id: 'coffee2', name: '커피 머신 하나 더', desc: '커피를 두 잔씩 내릴 수 있어요', cost: 60, need: 2 },
  { id: 'fast', name: '빠른 추출', desc: '커피·차·스무디가 30% 빨리 돼요', cost: 80, need: 3 },
  { id: 'tray4', name: '큰 쟁반', desc: '한 번에 4개까지 들 수 있어요', cost: 50, need: 2 },
  { id: 'seat4', name: '자리 하나 더', desc: '손님이 4명까지 기다려요', cost: 70, need: 3 },
  { id: 'decor1', name: '아늑한 화분', desc: '손님이 20% 더 오래 기다려요', cost: 60, need: 4 },
  { id: 'tip', name: '팁 상자', desc: '빨리 내주면 받는 팁이 50% 늘어요', cost: 70, need: 4 },
  { id: 'sign', name: '반짝 간판', desc: '손님이 더 자주 와요', cost: 90, need: 5 },
  { id: 'oven2', name: '오븐 하나 더', desc: '크루아상을 두 개씩 구워요', cost: 90, need: 8 },
  { id: 'seat5', name: '자리 또 하나', desc: '손님이 5명까지 기다려요', cost: 110, need: 8, req: 'seat4' },
  { id: 'decor2', name: '별빛 조명', desc: '손님이 20% 더 오래 기다려요', cost: 120, need: 9, req: 'decor1' },
  { id: 'tray5', name: '아주 큰 쟁반', desc: '한 번에 5개까지 들 수 있어요', cost: 100, need: 10, req: 'tray4' }
];

// 손님: 사장 미유를 뺀 케모미미 프렌즈 (나비, 코코, 루, 보리, 포코, 토토, 모모, 콩이)
export const NABI = { animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' };
export const GUESTS = [NABI, PALETTES.fox, PALETTES.wolf, PALETTES.bear, PALETTES.tanuki, PALETTES.rabbit, PALETTES.hamster, PALETTES.dog];
export const OWNER = PALETTES.cat; // 사장 미유 (케모미미 프렌즈)

export const DAY_LEN = 100;               // 영업 시간 (초)
export function target(day) { return 20 + day * 18; } // 하루 목표 (냥)
export function spawnEvery(day, sign) { return Math.max(1.7, 5.6 - day * 0.3) * (sign ? 0.82 : 1); }
export function patience(day, decor) { return Math.max(17, 32 - day * 0.9) * (1 + decor * 0.2); }
