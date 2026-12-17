// 케모미미 별똥별 탄막: 표 (캐릭터, 적, 스테이지, 보스)
import { PALETTES } from '../../../assets/kemo/char.js';

export const PW = 360, PH = 640;          // 게임 판 크기 (논리 좌표)
export const LIVES = 3, BOMBS = 2;          // 목숨마다 폭탄 2개 (2026-12-16 사용자 요청)
export const HIT_R = 3, GRAZE_R = 18;
export const SPEED = 240, FOCUS_SPEED = 115;
export const POWER_MAX = 4;               // 파워 0~4 (단계)
export const P_PER_LEVEL = 10;            // P 10개 = 1단계
export const EXTENDS = [80000, 200000, 400000, 700000];
export const COLLECT_Y = 170;             // 이 위로 올라가면 아이템 자동 수집

// 주인공 셋 (샷 모양이 다름)
export const HEROES = [
  { id: 'cat', name: '미유', pal: PALETTES.cat, shot: '부채꼴 별탄', desc: '넓게 퍼지는 별탄. 잡몹 정리가 쉬워요.', bomb: '별빛 폭발' },
  { id: 'fox', name: '코코', pal: PALETTES.fox, shot: '여우불 유도탄', desc: '알아서 따라가는 여우불. 조준이 서툴러도 OK.', bomb: '여우불 회오리' },
  { id: 'wolf', name: '루', pal: PALETTES.wolf, shot: '달빛 집중탄', desc: '앞으로 곧게 강한 탄. 보스에게 강해요.', bomb: '보름달 레이저' }
];

// 적 종류
export const ENEMIES = {
  fairy: { hp: 4, r: 11, score: 100, drop: ['p'], col: '#8fc4f0' },
  fairy2: { hp: 8, r: 12, score: 200, drop: ['p', 's'], col: '#ff9fc0' },
  big: { hp: 60, r: 20, score: 1500, drop: ['P', 's', 's', 's'], col: '#b99cff' },
  orb: { hp: 26, r: 15, score: 600, drop: ['p', 'p', 's'], col: '#ffd27a' }
};

// 스테이지 (난이도 d: 0~4). forms = 그 스테이지에 나오는 잡몹 편대 (game.js의 spawnForm), fc = 잡몹 색 [작은, 분홍]
export const STAGES = [
  { name: '별빛 언덕', sky: ['#1a1430', '#2b1e4f'], boss: 0, d: 0, fc: ['#8fc4f0', '#ff9fc0'],
    forms: ['line', 'drop', 'v', 'line', 'v', 'drop', 'big'] },
  { name: '반딧불 숲', sky: ['#101d2a', '#1d3a3a'], boss: 1, d: 1, fc: ['#9fe08a', '#ffe27a'],
    forms: ['sway', 'swoop', 'sway', 'orb', 'swoop', 'sway', 'bigFlower'] },
  { name: '구름 위 정원', sky: ['#1c1838', '#3a2d63'], boss: 2, d: 1.7, fc: ['#e8f0ff', '#9fd8ff'],
    forms: ['cross', 'drop', 'cross', 'bigFlower', 'cross', 'orb', 'swoop'] },
  // 2026-12-17 추가: 해바라기 들판(모모)
  { name: '한밤의 해바라기 들판', sky: ['#151228', '#3d2c24'], boss: 3, d: 2.05, fc: ['#ffd27a', '#ff9a6b'],
    forms: ['swoop', 'line', 'orb', 'sway', 'bigFlower', 'v', 'swoop', 'orb'] },
  { name: '달그림자 성', sky: ['#160f26', '#3b1a3a'], boss: 4, d: 2.4, fc: ['#c08aff', '#ff7b9a'],
    forms: ['wall', 'swoop', 'dive', 'wall', 'big', 'dive', 'orbRedir'] },
  // 2026-12-17 추가: 오로라 호수(나비)
  { name: '오로라 호수', sky: ['#0b1426', '#183a4a'], boss: 5, d: 2.7, fc: ['#8ff0d8', '#c08aff'],
    forms: ['cross', 'dive', 'sway', 'orbRedir', 'wall', 'bigFlower', 'dive', 'swoop'] },
  { name: '은하의 끝', sky: ['#0c0a1e', '#251a4f'], boss: 6, d: 3, fc: ['#ffd27a', '#ff9fc0'],
    forms: ['dive', 'sway', 'orbRedir', 'wall', 'cross', 'bigFlower', 'dive', 'orbRedir', 'swoop'] }
];
export const STAGE_TIME = 62; // 잡몹 구간 (초), 그다음 보스

// 보스: 아리의 여우 구슬에 홀린 친구들(포코·토토·콩이·모모·보리·나비)(눈이 보랏빛), 마지막은 아리. 이기면 wake 문구.
// (색 묶음, 공격 단계: 패턴 이름은 game.js의 PATTERNS)
const charmed = (p) => ({ ...p, eye: '#c45aff' });
export const BOSSES = [
  { name: '홀린 포코', pal: charmed(PALETTES.tanuki), wake: '포코가 정신을 차렸어요!',
    phases: [{ name: '나뭇잎 흩뿌리기', pat: 'flower', hp: 220 }, { name: '도토리 조준탄', pat: 'fans', hp: 240 }, { name: '빙글빙글 회오리', pat: 'spiral', hp: 260 }] },
  { name: '홀린 토토', pal: charmed(PALETTES.rabbit), wake: '토토가 정신을 차렸어요!',
    phases: [{ name: '반딧불 비', pat: 'rain', hp: 260 }, { name: '초록 꽃잎', pat: 'flower', hp: 280 }, { name: '숲의 숨결', pat: 'wave', hp: 300 }] },
  { name: '홀린 콩이', pal: charmed(PALETTES.dog), wake: '콩이가 정신을 차렸어요!',
    phases: [{ name: '솜구름 터뜨리기', pat: 'burst', hp: 300 }, { name: '되돌아오는 바람', pat: 'redir', hp: 320 }, { name: '쌍둥이 회오리', pat: 'spiral2', hp: 340 }] },
  { name: '홀린 모모', pal: charmed(PALETTES.hamster), wake: '모모가 정신을 차렸어요!',
    phases: [{ name: '해바라기씨 튕기기', pat: 'seeds', hp: 310 }, { name: '빙글빙글 해바라기', pat: 'sunflower', hp: 330 }, { name: '볼 빵빵 연사', pat: 'fans', hp: 350 }] },
  { name: '홀린 보리', pal: charmed(PALETTES.bear), wake: '보리가 정신을 차렸어요!',
    phases: [{ name: '꿀단지 부채', pat: 'fans', hp: 320 }, { name: '붉은 달 장막', pat: 'wave', hp: 340 }, { name: '그림자 추격', pat: 'redir', hp: 360 }, { name: '피어나는 달', pat: 'star', hp: 380 }] },
  { name: '홀린 나비', pal: charmed({ animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' }), wake: '나비가 정신을 차렸어요!',
    phases: [{ name: '오로라 나비 날개', pat: 'butterfly', hp: 330 }, { name: '살금살금 발자국', pat: 'paw', hp: 350 }, { name: '물방울 튕기기', pat: 'seeds', hp: 370, cols: [2] }, { name: '꿈나비 소용돌이', pat: 'sunflower', hp: 390, cols: [3, 2] }] },
  { name: '구미호 아리', pal: { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' }, wake: '아리가 장난을 멈췄어요!',
    phases: [{ name: '은하수 꽃', pat: 'flower', hp: 340 }, { name: '유성우', pat: 'rain', hp: 360 }, { name: '별의 탄생', pat: 'star', hp: 380 }, { name: '은하 소용돌이', pat: 'spiral2', hp: 400 }, { name: '마지막 별빛', pat: 'burst', hp: 440 }] }
];
export const PHASE_TIME = 40; // 단계마다 제한 시간 (지나면 넘어감, 보너스 없음)

// 탄 색 (안쪽 흰색, 바깥 색)
export const BCOL = ['#ff7bac', '#ffd27a', '#8fc4f0', '#b99cff', '#6fdc8c', '#ff9a6b'];

// 파워 단계별 샷 정보는 game.js의 fireShots
