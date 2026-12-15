// 케모미미 별똥별 탄막: 표 (캐릭터, 적, 스테이지, 보스)
import { PALETTES } from '../../../assets/kemo/char.js';

export const PW = 360, PH = 640;          // 게임 판 크기 (논리 좌표)
export const LIVES = 3, BOMBS = 3;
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

// 스테이지 (난이도 d: 0~4)
export const STAGES = [
  { name: '별빛 언덕', sky: ['#1a1430', '#2b1e4f'], boss: 0, d: 0 },
  { name: '반딧불 숲', sky: ['#101d2a', '#1d3a3a'], boss: 1, d: 1 },
  { name: '구름 위 정원', sky: ['#1c1838', '#3a2d63'], boss: 2, d: 1.7 },
  { name: '달그림자 성', sky: ['#160f26', '#3b1a3a'], boss: 3, d: 2.4 },
  { name: '은하의 끝', sky: ['#0c0a1e', '#251a4f'], boss: 4, d: 3 }
];
export const STAGE_TIME = 62; // 잡몹 구간 (초), 그다음 보스

// 보스 (색 묶음, 공격 3단계: 패턴 이름은 game.js의 PATTERNS)
export const BOSSES = [
  { name: '심술쟁이 너구리', pal: { animal: 'tanuki', hair: '#6a5a8a', hair2: '#4a3a6a', eye: '#ffd27a', cloth: '#3a2a5a' },
    phases: [{ name: '나뭇잎 흩뿌리기', pat: 'flower', hp: 220 }, { name: '도토리 조준탄', pat: 'fans', hp: 240 }, { name: '빙글빙글 회오리', pat: 'spiral', hp: 260 }] },
  { name: '반딧불 마녀 토끼', pal: { animal: 'rabbit', hair: '#c9c3e6', hair2: '#9a90c4', eye: '#6fdc8c', cloth: '#2a5a4a' },
    phases: [{ name: '반딧불 비', pat: 'rain', hp: 260 }, { name: '초록 꽃잎', pat: 'flower', hp: 280 }, { name: '숲의 숨결', pat: 'wave', hp: 300 }] },
  { name: '구름 정원사 강아지', pal: { animal: 'dog', hair: '#e8e0f0', hair2: '#b8a8d0', eye: '#8fc4f0', cloth: '#5a7ab0' },
    phases: [{ name: '솜구름 터뜨리기', pat: 'burst', hp: 300 }, { name: '되돌아오는 바람', pat: 'redir', hp: 320 }, { name: '쌍둥이 회오리', pat: 'spiral2', hp: 340 }] },
  { name: '달그림자 백작 늑대', pal: { animal: 'wolf', hair: '#3a3450', hair2: '#24203a', eye: '#ff6b8a', cloth: '#5a1a3a' },
    phases: [{ name: '박쥐 부채', pat: 'fans', hp: 320 }, { name: '붉은 달 장막', pat: 'wave', hp: 340 }, { name: '그림자 추격', pat: 'redir', hp: 360 }, { name: '피어나는 달', pat: 'star', hp: 380 }] },
  { name: '은하 여왕 고양이', pal: { animal: 'cat', hair: '#2a2250', hair2: '#16123a', eye: '#ffd27a', cloth: '#7a3ab0' },
    phases: [{ name: '은하수 꽃', pat: 'flower', hp: 340 }, { name: '유성우', pat: 'rain', hp: 360 }, { name: '별의 탄생', pat: 'star', hp: 380 }, { name: '은하 소용돌이', pat: 'spiral2', hp: 400 }, { name: '마지막 별빛', pat: 'burst', hp: 440 }] }
];
export const PHASE_TIME = 40; // 단계마다 제한 시간 (지나면 넘어감, 보너스 없음)

// 탄 색 (안쪽 흰색, 바깥 색)
export const BCOL = ['#ff7bac', '#ffd27a', '#8fc4f0', '#b99cff', '#6fdc8c', '#ff9a6b'];

// 파워 단계별 샷 정보는 game.js의 fireShots
