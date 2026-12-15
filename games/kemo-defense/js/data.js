// 케모미미 디펜스: 수비대, 몬스터, 지도 표
import { PALETTES } from '../../../assets/kemo/char.js';

export const COLS = 16, ROWS = 9;
export const LIVES = 20;
export const WAVES = 15;

// 수비대: range(칸), dmg, rate(초당), cost, up(강화 비용 2단계)
export const TOWERS = [
  { id: 'cat',    name: '고양이 궁수', key: '1', pal: PALETTES.cat,    cost: 50,  up: [40, 75],  range: 2.6, dmg: 9,  rate: 1.6, kind: 'arrow', desc: '빠르게 화살을 쏜다' },
  { id: 'bear',   name: '곰 망치',     key: '2', pal: PALETTES.bear,   cost: 70,  up: [55, 95],  range: 1.5, dmg: 22, rate: 0.7, kind: 'smash', splash: 1.0, desc: '주변을 한꺼번에 내려친다' },
  { id: 'rabbit', name: '토끼 얼음술사', key: '3', pal: PALETTES.rabbit, cost: 60,  up: [45, 80],  range: 2.3, dmg: 4,  rate: 1.0, kind: 'ice', slow: 0.4, desc: '맞은 적을 느리게 한다' },
  { id: 'fox',    name: '여우 불꽃',   key: '4', pal: PALETTES.fox,    cost: 90,  up: [70, 120], range: 2.3, dmg: 10, rate: 0.8, kind: 'fire', splash: 0.9, burn: 6, desc: '불덩이로 태운다 (주변 + 화상)' },
  { id: 'wolf',   name: '늑대 저격수', key: '5', pal: PALETTES.wolf,   cost: 110, up: [85, 140], range: 4.6, dmg: 55, rate: 0.45, kind: 'snipe', pierce: true, desc: '멀리서 강하게. 갑옷 무시' }
];
export const LV_DMG = [1, 1.65, 2.6];
export const LV_RANGE = [0, 0.3, 0.6];
export const SELL = 0.6;

// 몬스터: hp, spd(칸/초), gold, armor
export const ENEMIES = {
  slime: { name: '슬라임', hp: 30,  spd: 1.0, gold: 5,  armor: 0, r: 0.3 },
  bat:   { name: '박쥐',   hp: 18,  spd: 1.9, gold: 5,  armor: 0, r: 0.26 },
  golem: { name: '돌골렘', hp: 130, spd: 0.6, gold: 12, armor: 3, r: 0.38 },
  ghost: { name: '유령',   hp: 45,  spd: 1.25, gold: 8, armor: 0, r: 0.3, noSlow: true },
  boss:  { name: '대왕 슬라임', hp: 1100, spd: 0.5, gold: 120, armor: 4, r: 0.55, boss: true }
};

// 지도: 길 꺾이는 점(칸 좌표). 처음과 끝은 판 밖
export const STAGES = [
  { name: '풀밭 오솔길', path: [[-1, 4], [4, 4], [4, 1], [9, 1], [9, 7], [16, 7]], gold: 130, off: 0 },
  { name: '강변 굽이길', path: [[-1, 1], [3, 1], [3, 7], [7, 7], [7, 2], [11, 2], [11, 6], [16, 6]], gold: 150, off: 1.5 },
  { name: '뱀 고개',     path: [[-1, 7], [13, 7], [13, 4], [2, 4], [2, 1], [16, 1]], gold: 170, off: 3 },
  { name: '숲속 갈림목', path: [[8, -1], [8, 3], [3, 3], [3, 6], [12, 6], [12, 2], [16, 2]], gold: 190, off: 4.5 },
  { name: '달빛 계곡',   path: [[-1, 2], [5, 2], [5, 6], [10, 6], [10, 2], [14, 2], [14, 7], [16, 7]], gold: 210, off: 6 },
  { name: '마왕성 앞',   path: [[-1, 8], [14, 8], [14, 1], [2, 1], [2, 5], [11, 5], [11, 3], [16, 3]], gold: 230, off: 10 }
];

// 웨이브 구성: [종류, 수, 간격]
export function waveList(w) {
  const L = [];
  if (w === WAVES) {
    L.push(['slime', 8, 0.6], ['boss', 1, 1.5], ['bat', 8, 0.45]);
    return L;
  }
  L.push(['slime', 5 + Math.floor(w * 0.8), 0.75]);
  if (w >= 3) L.push(['bat', 3 + Math.floor(w * 0.6), 0.45]);
  if (w >= 5) L.push(['golem', 1 + Math.floor((w - 4) * 0.5), 1.4]);
  if (w >= 7) L.push(['ghost', 2 + Math.floor((w - 6) * 0.7), 0.7]);
  if (w === 10) L.push(['golem', 3, 1.0]);
  return L;
}
// 뒤 스테이지일수록 같은 웨이브라도 더 튼튼하다 (off 만큼 웨이브를 앞당긴 셈)
export function hpScale(w, stage) { const we = w + STAGES[stage].off; return 1 + (we - 1) * 0.36 + Math.max(0, we - 8) * 0.14; }
export function waveBonus(w) { return 10 + w * 2; }
export function starsFor(lives) { return lives >= 18 ? 3 : lives >= 10 ? 2 : 1; }
