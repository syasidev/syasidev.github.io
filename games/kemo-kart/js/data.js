// 케모미미 카트: 캐릭터, 트랙, 컵, 아이템 표
export const RACERS = [
  { id: 'miu',  name: '미유', pal: 'cat',    spd: 1.00, acc: 1.00, hnd: 1.00, kart: '#f58fb0', desc: '무난한 올라운더' },
  { id: 'koko', name: '코코', pal: 'fox',    spd: 0.98, acc: 1.12, hnd: 1.02, kart: '#f08a4b', desc: '출발이 빨라요' },
  { id: 'ru',   name: '루',   pal: 'wolf',   spd: 1.04, acc: 0.92, hnd: 0.98, kart: '#7a8ad0', desc: '최고 속도가 빨라요' },
  { id: 'bori', name: '보리', pal: 'bear',   spd: 1.03, acc: 0.95, hnd: 0.94, kart: '#4f8fd6', desc: '묵직해서 안 밀려요', heavy: true },
  { id: 'toto', name: '토토', pal: 'rabbit', spd: 0.97, acc: 1.05, hnd: 1.10, kart: '#6cc58a', desc: '코너를 잘 돌아요' },
  { id: 'kong', name: '콩이', pal: 'dog',    spd: 1.00, acc: 1.04, hnd: 1.04, kart: '#ffb35c', desc: '드리프트 부스트가 길어요', drift: 1.3 }
];

// 트랙: pts는 지나는 점(곡선으로 이어짐), w는 폭. theme: 색
export const THEMES = {
  grass: { name: '들판', ground: '#3f7a4a', ground2: '#356a40', road: '#5a5470', edge: '#f3efff', edge2: '#e0588a', deco: 'tree' },
  candy: { name: '사탕', ground: '#c46aa0', ground2: '#b05a90', road: '#5a3f6a', edge: '#fff6d8', edge2: '#ff9fc0', deco: 'candy' },
  beach: { name: '바닷가', ground: '#e8c98a', ground2: '#d9b878', road: '#6a6a80', edge: '#ffffff', edge2: '#4fb0e0', deco: 'palm', water: '#3a8ad0' },
  snow:  { name: '눈밭', ground: '#e8eef8', ground2: '#d4dcec', road: '#6a6f90', edge: '#4f8fd6', edge2: '#ffffff', deco: 'pine' },
  city:  { name: '밤거리', ground: '#2a2440', ground2: '#241f38', road: '#3f3a55', edge: '#ffd27a', edge2: '#3f3466', deco: 'lamp' },
  star:  { name: '별길', ground: '#120d22', ground2: '#120d22', road: '#2a2147', edge: '#ff9fc0', edge2: '#8fc4f0', deco: 'star' }
};

export const TRACKS = [
  { id: 't1', name: '풀잎 서킷', theme: 'grass', w: 130, pts: [[300, 300], [1300, 300], [1600, 560], [1300, 820], [300, 820], [80, 560]], boxes: [0.3, 0.75] },
  { id: 't2', name: '사탕 언덕', theme: 'candy', w: 120, pts: [[200, 250], [900, 150], [1250, 420], [950, 640], [1320, 900], [1000, 1180], [320, 1100], [500, 720], [150, 560]], boxes: [0.22, 0.55, 0.82] },
  { id: 't3', name: '파도 해변', theme: 'beach', w: 120, pts: [[200, 320], [700, 150], [1100, 360], [1500, 180], [1800, 500], [1480, 820], [1650, 1130], [1100, 1240], [820, 920], [420, 1130], [140, 820]], boxes: [0.2, 0.5, 0.8] },
  { id: 't4', name: '눈꽃 지그재그', theme: 'snow', w: 115, pts: [[250, 220], [1600, 220], [1700, 420], [1500, 560], [560, 560], [430, 720], [560, 880], [1500, 880], [1700, 1050], [1550, 1250], [250, 1250], [120, 740]], boxes: [0.15, 0.45, 0.78] },
  { id: 't5', name: '반짝 밤거리', theme: 'city', w: 115, pts: [[300, 300], [1000, 200], [1500, 420], [1700, 900], [1350, 1250], [900, 1050], [1050, 750], [700, 640], [450, 1000], [150, 700]], boxes: [0.2, 0.5, 0.75] },
  { id: 't6', name: '별빛 무지개길', theme: 'star', w: 110, pts: [[300, 520], [620, 160], [1120, 260], [1520, 100], [1950, 420], [1720, 820], [2020, 1140], [1520, 1360], [1020, 1140], [620, 1360], [180, 1020]], boxes: [0.18, 0.45, 0.72, 0.9] }
];

export const CUPS = [
  { name: '풀잎 컵', tracks: [0, 1, 2], emoji: '🍀' },
  { name: '별빛 컵', tracks: [3, 4, 5], emoji: '🌟' }
];

// 속도 등급
export const CLASSES = [
  { name: '느긋', mult: 0.85, ai: 0.88 },
  { name: '보통', mult: 1.0, ai: 0.95 },
  { name: '쌩쌩', mult: 1.15, ai: 1.0 }
];

export const LAPS = 3;
export const POINTS = [10, 7, 5, 3, 2, 1];

export const ITEMS = {
  carrot: { name: '당근 부스터', emoji: '🥕', desc: '잠깐 아주 빨라져요' },
  bubble: { name: '비눗방울', emoji: '🫧', desc: '뒤에 두면 밟은 카트가 빙글' },
  yarn:   { name: '털실 뭉치', emoji: '🧶', desc: '앞 카트를 쫓아가 빙글' },
  candy:  { name: '별사탕', emoji: '⭐', desc: '잠깐 무적에 빨라짐' }
};
// 등수(0=1등)에 따라 나오는 아이템 무게
export function itemTable(rank, n) {
  const k = rank / Math.max(1, n - 1);
  return [['bubble', 4 - k * 3], ['yarn', 3], ['carrot', 2 + k * 3], ['candy', k * 2.2]];
}
