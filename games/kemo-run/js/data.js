// 케모미미 별빛 달리기: 데이터 (친구·도우미·강화·아이템·구역·에피소드·오늘의 할 일). 노드에서도 돌아감.
import { PALETTES } from '../../../assets/kemo/char.js';

// 한 칸 = 40px = 1m
export const CELL = 40;
export const M = CELL;

const NABI = { animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' };
const ARI = { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' };

// 달리는 친구. ab: 능력 종류, cost: 여는 값(코인), lock: 여는 조건
// 능력 수치는 abVal(hero, lv)로 (레벨 1~10)
export const HEROES = [
  { id: 'miyu', name: '미유', ch: PALETTES.cat, col: '#f2c46b', ab: 'lucky', cost: 0,
    an: '보너스 별', ad: '14초마다 반짝 별이 떨어져, 잠깐 동안 별사탕이 금별사탕(2배)으로 바뀌어요.' },
  { id: 'kongi', name: '콩이', ch: PALETTES.dog, col: '#c9925a', ab: 'fast', cost: 1500,
    an: '빠른 발', ad: '조금 더 빨리 달려요. 거리 점수가 크게 늘고, 아이템이 더 오래가요.' },
  { id: 'momo', name: '모모', ch: PALETTES.hamster, col: '#e8b07a', ab: 'magnet', cost: 2000,
    an: '냠냠 자석', ad: '언제나 가까운 별사탕과 코인을 끌어당겨요.' },
  { id: 'toto', name: '토토', ch: PALETTES.rabbit, col: '#f4ede6', ab: 'hop', cost: 2500,
    an: '높이 뛰기', ad: '훨씬 높이 뛰어요. 점프를 누르고 있으면 천천히 내려와요.' },
  { id: 'koko', name: '코코', ch: PALETTES.fox, col: '#f08a4b', ab: 'fire', cost: 3500,
    an: '여우불', ad: '몇 초마다 여우불을 쏘아 앞의 장애물을 태워 없애요.' },
  { id: 'bori', name: '보리', ch: PALETTES.bear, col: '#a8704c', ab: 'smash', cost: 3500,
    an: '와장창 돌진', ad: '힘이 차 있으면 부딪힌 장애물을 부수고 지나가요. (천장과 구덩이는 빼고)' },
  { id: 'poko', name: '포코', ch: PALETTES.tanuki, col: '#b08a68', ab: 'shield', cost: 4500,
    an: '둔갑 방패', ad: '몇 초마다 돌멩이로 둔갑할 준비를 해서, 다음 한 번은 다치지 않아요.' },
  { id: 'nabi', name: '나비', ch: NABI, col: '#e8964a', ab: 'triple', cost: 6000,
    an: '세 번 점프', ad: '공중에서 한 번 더, 세 번까지 뛸 수 있어요.' },
  { id: 'ru', name: '루', ch: PALETTES.wolf, col: '#8d96a8', ab: 'moon', cost: 8000,
    an: '달빛 질주', ad: '몇 초마다 달빛을 두르고 쏜살같이 달려요. 그동안은 무엇에도 안 다쳐요.' },
  { id: 'ari', name: '아리', ch: ARI, col: '#c23a6a', ab: 'nine', cost: 0, lock: 'ep',
    an: '아홉 꼬리 불꽃', ad: '몇 초마다 여우불 꼬리 아홉 개가 앞의 장애물을 모두 별사탕으로 바꿔요. 세 번 점프도 돼요.' }
];
export const HERO = Object.fromEntries(HEROES.map((h) => [h.id, h]));
export const MAX_LV = 10;
export const heroHp = (lv) => 100 + (lv - 1) * 6;
export const lvCost = (lv) => 250 + lv * 250; // lv → lv+1

// 능력 수치 (레벨에 따라)
export function abVal(id, lv) {
  const k = (lv - 1) / (MAX_LV - 1); // 0~1
  switch (HERO[id].ab) {
    case 'lucky': return { every: 14 - k * 3, dur: 3 + k * 2.5 };
    case 'fast': return { spd: 1.05, dist: 1.6 + k * 0.8, item: 1.3 + k * 0.3 };
    case 'magnet': return { r: 70 + k * 60 };
    case 'hop': return { jump: 1.13 + k * 0.05, glide: 0.45 };
    case 'fire': return { every: 7 - k * 2.5 };
    case 'smash': return { every: 9 - k * 4 };
    case 'shield': return { every: 16 - k * 6 };
    case 'triple': return { star: 1 + k * 0.3 };
    case 'moon': return { every: 22 - k * 6, dur: 2.5 + k * 1.5 };
    case 'nine': return { every: 20 - k * 6, dur: 3 + k * 1.5 };
  }
  return {};
}
export function abText(id, lv) {
  const v = abVal(id, lv);
  switch (HERO[id].ab) {
    case 'lucky': return `${v.every.toFixed(1)}초마다 ${v.dur.toFixed(1)}초`;
    case 'fast': return `거리 점수 ×${v.dist.toFixed(1)}`;
    case 'magnet': return `끌어당기는 거리 ${Math.round(v.r)}`;
    case 'hop': return `점프 ×${v.jump.toFixed(2)}`;
    case 'fire': return `${v.every.toFixed(1)}초마다 한 번`;
    case 'smash': return `${v.every.toFixed(1)}초마다 힘이 참`;
    case 'shield': return `${v.every.toFixed(1)}초마다 방패`;
    case 'triple': return `별사탕 점수 ×${v.star.toFixed(2)}`;
    case 'moon': return `${v.every.toFixed(0)}초마다 ${v.dur.toFixed(1)}초`;
    case 'nine': return `${v.every.toFixed(0)}초마다 ${v.dur.toFixed(1)}초`;
  }
  return '';
}

// 같이 다니는 꿈요정 도우미 (이 게임에서 처음 나오는 조연). gem: 보석으로 사는 것
export const PETS = [
  { id: 'mongsil', name: '몽실', look: 'sheep', cost: 800, d: '구름 양. 몇 초마다 주변 별사탕을 한꺼번에 끌어와요.' },
  { id: 'kkambak', name: '깜빡', look: 'firefly', cost: 1500, d: '반딧불이. 가끔 작은 물약을 만들어 줘요.' },
  { id: 'jjalang', name: '짤랑', look: 'moth', cost: 2000, d: '금빛 나방. 코인을 더 많이 모아요.' },
  { id: 'porong', name: '포롱', look: 'ghost', cost: 2500, d: '꼬마 유령. 가끔 장애물 하나를 대신 막아 줘요.' },
  { id: 'dungsil', name: '둥실', look: 'whale', cost: 3000, d: '아기 별고래. 별사탕 점수가 늘어요.' },
  { id: 'doto', name: '도토', look: 'acorn', cost: 20, gem: true, d: '도토리 요정. 최대 체력이 늘고 물약이 더 잘 들어요.' }
];
export const PET = Object.fromEntries(PETS.map((p) => [p.id, p]));
export const PET_MAX = 5;
export const petCost = (lv) => 300 + lv * 300;
export function petVal(id, lv) {
  const k = (lv - 1) / (PET_MAX - 1);
  switch (id) {
    case 'mongsil': return { every: 12 - k * 4, dur: 2.5 };
    case 'kkambak': return { every: 28 - k * 10, heal: 10 };
    case 'jjalang': return { coin: 1.3 + k * 0.4 };
    case 'porong': return { every: 32 - k * 12 };
    case 'dungsil': return { star: 1.12 + k * 0.18 };
    case 'doto': return { hp: 12 + k * 18, heal: 1.15 + k * 0.2 };
  }
  return {};
}
export function petText(id, lv) {
  const v = petVal(id, lv);
  switch (id) {
    case 'mongsil': return `${v.every.toFixed(0)}초마다`;
    case 'kkambak': return `${v.every.toFixed(0)}초마다 +${v.heal}`;
    case 'jjalang': return `코인 ×${v.coin.toFixed(1)}`;
    case 'porong': return `${v.every.toFixed(0)}초마다 한 번`;
    case 'dungsil': return `별사탕 점수 ×${v.star.toFixed(2)}`;
    case 'doto': return `체력 +${Math.round(v.hp)}, 물약 ×${v.heal.toFixed(2)}`;
  }
  return '';
}

// 출발 전 강화 (한 판에 쓰고 없어짐)
export const BOOSTS = [
  { id: 'dash', name: '출발 질주', icon: '💨', cost: 500, d: '처음 6초 동안 쏜살같이 달려요.' },
  { id: 'hp', name: '튼튼 우유', icon: '🥛', cost: 400, d: '최대 체력 +25' },
  { id: 'mag', name: '자석 출발', icon: '🧲', cost: 300, d: '처음 20초 동안 자석' },
  { id: 'life', name: '한 번 더', icon: '💖', cost: 800, d: '체력이 다 되면 한 번 체력 40으로 일어나요.' },
  { id: 'luck', name: '행운 코인', icon: '🍀', cost: 600, d: '이번 판 코인 ×1.5' }
];

// 아이템 (달리다 줍는 것)
export const ITEMS = {
  candy: { pts: 10 }, big: { pts: 60 }, gold: { pts: 20 },
  coin: { c: 3 }, coin5: { c: 12 }, gem: { g: 1 },
  pot: { heal: 12 }, bigpot: { heal: 30 },
  giant: { dur: 5 }, magnet: { dur: 8 }, dash: { dur: 4 }
};
export const POWER_NAME = { giant: '거대화', magnet: '자석', dash: '질주' };
export const LETTERS = ['별', '빛', '달', '리', '기'];
export const BONUS_TIME = 8;

// 구역 (끝없이 달리기에서는 거리에 따라 차례로, 마지막 다음엔 처음부터 더 빠르게)
// sp: 달리는 빠르기(px/초), len: 구역 길이(m), drain: 초당 체력 감소
export const ZONES = [
  { id: 'forest', name: '달빛 숲', sp: 330, len: 450, drain: 1.1 },
  { id: 'cloud', name: '구름 다리', sp: 365, len: 500, drain: 1.25 },
  { id: 'candy', name: '사탕 마을', sp: 400, len: 550, drain: 1.4 },
  { id: 'ice', name: '얼음 동굴', sp: 435, len: 600, drain: 1.55 },
  { id: 'sea', name: '별 바다', sp: 470, len: 650, drain: 1.7 },
  { id: 'aurora', name: '오로라 언덕', sp: 505, len: 700, drain: 1.85 }
];
export const LOOP_SP = 40; // 한 바퀴 돌 때마다 더 빠르게
export const MAX_SP = 620;

// 에피소드: 구역마다 3개 = 18개. len: 길이(m), sp: 빠르기, lv: 나오는 조각 최고 단계
export const EPISODES = [];
const EP_NAMES = [
  ['반딧불 오솔길', '부엉이 숲', '보름달 빈터'],
  ['솜구름 건널목', '무지개 다리', '천둥구름 고개'],
  ['알사탕 골목', '막대사탕 광장', '솜사탕 지붕길'],
  ['고드름 굴', '얼음 미끄럼틀', '수정 궁전'],
  ['반짝 모래톱', '별고래 물길', '은하 소용돌이'],
  ['새벽 언덕', '빛의 커튼', '꿈의 끝']
];
ZONES.forEach((z, zi) => {
  for (let k = 0; k < 3; k++) {
    EPISODES.push({ n: zi * 3 + k, zone: zi, name: EP_NAMES[zi][k], len: 360 + zi * 50 + k * 90, sp: z.sp - 10 + k * 20, lv: k + 1, seed: 1000 + zi * 31 + k * 7 });
  }
});

// 오늘의 할 일 (한국 날짜마다 3개). run: 한 판 기록, day: 오늘 누적
export const MISSIONS = [
  { id: 'candy', t: 'run', goals: [300, 500, 800], d: '한 판에 별사탕 {}개 먹기' },
  { id: 'dist', t: 'run', goals: [700, 1200, 2000], d: '한 판에 {}m 달리기' },
  { id: 'score', t: 'run', goals: [15000, 30000, 50000], d: '한 판에 {}점 넘기' },
  { id: 'zone', t: 'run', goals: [2, 3, 4], d: '한 판에 {}번째 구역까지 가기' },
  { id: 'nohit', t: 'run', goals: [250, 400, 600], d: '한 판에 안 다치고 {}m 달리기' },
  { id: 'jump', t: 'day', goals: [150, 300, 500], d: '오늘 점프 {}번' },
  { id: 'slide', t: 'day', goals: [50, 100, 180], d: '오늘 미끄러지기 {}번' },
  { id: 'item', t: 'day', goals: [8, 15, 25], d: '오늘 아이템 {}개 줍기' },
  { id: 'coin', t: 'day', goals: [400, 800, 1500], d: '오늘 코인 {}개 모으기' },
  { id: 'break', t: 'day', goals: [8, 20, 40], d: '오늘 장애물 {}개 부수기' },
  { id: 'bonus', t: 'day', goals: [1, 2, 3], d: '오늘 보너스 길 {}번 가기' },
  { id: 'ep', t: 'day', goals: [1, 2, 3], d: '오늘 에피소드 {}판 깨기' }
];
export const MISSION = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));

// 한국 날짜 'YYYYMMDD'
export function today(ms = Date.now()) { return new Date(ms + 9 * 3600e3).toISOString().slice(0, 10).replace(/-/g, ''); }

// 작은 시드 난수
export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
function hashStr(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

// 그날의 할 일 3개
export function dailyMissions(day) {
  const r = rng(hashStr('kemorun' + day));
  const pool = MISSIONS.map((m) => m.id);
  const out = [];
  while (out.length < 3) {
    const i = Math.floor(r() * pool.length);
    const id = pool.splice(i, 1)[0];
    const m = MISSION[id];
    const tier = Math.floor(r() * 3);
    out.push({ id, goal: m.goals[tier], tier, prog: 0, done: false, got: false, reward: tier === 2 ? { g: 2 } : { c: 250 + tier * 150 } });
  }
  return out;
}
