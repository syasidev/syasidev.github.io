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

// 적 종류 (스테이지마다 다른 얼굴: 2026-12-18 사용자 요청 '잡몹 재탕이 심해')
export const ENEMIES = {
  fairy: { hp: 4, r: 11, score: 100, drop: ['p'], col: '#8fc4f0' },
  fairy2: { hp: 8, r: 12, score: 200, drop: ['p', 's'], col: '#ff9fc0' },
  big: { hp: 60, r: 20, score: 1500, drop: ['P', 's', 's', 's'], col: '#b99cff' },
  orb: { hp: 26, r: 15, score: 600, drop: ['p', 'p', 's'], col: '#ffd27a' },
  wisp: { hp: 5, r: 9, score: 150, drop: ['p'], col: '#c9f07a' },        // 반딧불
  cloud: { hp: 16, r: 17, score: 400, drop: ['p', 's'], col: '#e8f0ff' }, // 비구름
  bee: { hp: 6, r: 10, score: 200, drop: ['p'], col: '#ffd27a' },         // 꿀벌
  sprout: { hp: 30, r: 16, score: 700, drop: ['p', 'p', 's'], col: '#ffc23a' }, // 땅에서 솟는 해바라기
  bat: { hp: 8, r: 11, score: 250, drop: ['p'], col: '#8a5ad0' },         // 박쥐
  lantern: { hp: 45, r: 15, score: 900, drop: ['P', 's'], col: '#ff7b9a' }, // 성벽 등불 (레이저)
  jelly: { hp: 18, r: 14, score: 450, drop: ['p', 's'], col: '#8ff0d8' },  // 해파리
  fish: { hp: 9, r: 11, score: 300, drop: ['p'], col: '#9fd8ff' },        // 튀어 오르는 물고기
  mask: { hp: 22, r: 13, score: 700, drop: ['p', 's'], col: '#f3efff' },  // 여우 가면
  meteor: { hp: 26, r: 15, score: 600, drop: ['p', 's'], col: '#ff9a6b' } // 별똥별 바위
};

// 스테이지. d = 난이도 (1~2 / 3~4 / 5~7 사이에 큰 간격, 2026-12-18 사용자 요청),
// forms = 그 스테이지에만 나오는 잡몹 편대 (game.js의 spawnForm, 다른 스테이지와 겹치지 않음), gap = 편대 사이 간격(초),
// fc = 요정 색 [작은, 분홍], rev = 쓰러뜨리면 쏘는 반격탄 개수
export const STAGES = [
  { name: '별빛 언덕', sky: ['#1a1430', '#2b1e4f'], boss: 0, d: 0, gap: 3.4, fc: ['#8fc4f0', '#ff9fc0'], rev: 0,
    forms: ['line', 'drop', 'v', 'line', 'v', 'drop', 'big'] },
  { name: '반딧불 숲', sky: ['#101d2a', '#1d3a3a'], boss: 1, d: 0.6, gap: 3.0, fc: ['#9fe08a', '#ffe27a'], rev: 0,
    forms: ['sway', 'fireflies', 'swoop', 'orb', 'fireflies', 'sway', 'bigFlower'] },
  { name: '구름 위 정원', sky: ['#1c1838', '#3a2d63'], boss: 2, d: 1.6, gap: 2.6, fc: ['#e8f0ff', '#9fd8ff'], rev: 0,
    forms: ['cross', 'cloudRain', 'loop', 'cross', 'bigStorm', 'loop', 'cloudRain'] },
  { name: '한밤의 해바라기 들판', sky: ['#151228', '#3d2c24'], boss: 3, d: 2.1, gap: 2.4, fc: ['#ffd27a', '#ff9a6b'], rev: 0,
    forms: ['beeZig', 'sprouts', 'seedLine', 'beeZig', 'bigSun', 'sprouts', 'seedLine'] },
  { name: '달그림자 성', sky: ['#160f26', '#3b1a3a'], boss: 4, d: 3.3, gap: 2.0, fc: ['#c08aff', '#ff7b9a'], rev: 1,
    forms: ['wall', 'bats', 'lance', 'dive', 'orbRedir', 'bats', 'lance', 'wall'] },
  { name: '오로라 호수', sky: ['#0b1426', '#183a4a'], boss: 5, d: 3.8, gap: 1.85, fc: ['#8ff0d8', '#c08aff'], rev: 2,
    forms: ['jelly', 'fishJump', 'curtain', 'bigIce', 'fishJump', 'jelly', 'curtain'] },
  { name: '은하의 끝', sky: ['#0c0a1e', '#251a4f'], boss: 6, d: 4.6, gap: 1.6, fc: ['#ffd27a', '#ff9fc0'], rev: 3,
    forms: ['masks', 'meteors', 'mirror', 'masks', 'galaxyBig', 'meteors', 'mirror', 'masks'] }
];
export const STAGE_TIME = 43; // 잡몹 구간 (초), 그다음 보스 (2026-12-18 사용자 요청으로 62초 → 70%)

// 보스: 아리의 여우 구슬에 홀린 친구들(포코·토토·콩이·모모·보리·나비)(눈이 보랏빛), 마지막은 아리. 이기면 wake 문구.
// (색 묶음, 공격 단계: 패턴 이름은 game.js의 PATTERNS). 패턴은 모두 한 번씩만 나온다 (2026-12-18 사용자 요청: 재탕 금지)
const charmed = (p) => ({ ...p, eye: '#c45aff' });
export const BOSSES = [
  { name: '홀린 포코', pal: charmed(PALETTES.tanuki), wake: '포코가 정신을 차렸어요!',
    phases: [{ name: '나뭇잎 흩뿌리기', pat: 'leaves', hp: 220 }, { name: '데굴데굴 도토리 폭탄', pat: 'acorn', hp: 240 }, { name: '둔갑 분신술', pat: 'clone', hp: 260 }] },
  { name: '홀린 토토', pal: charmed(PALETTES.rabbit), wake: '토토가 정신을 차렸어요!',
    phases: [{ name: '반딧불 비', pat: 'rain', hp: 260 }, { name: '깡충깡충 착지', pat: 'hop', hp: 280 }, { name: '숲의 숨결', pat: 'wave', hp: 300 }] },
  { name: '홀린 콩이', pal: charmed(PALETTES.dog), wake: '콩이가 정신을 차렸어요!',
    phases: [{ name: '솜구름 터뜨리기', pat: 'burst', hp: 300 }, { name: '되돌아오는 바람', pat: 'redir', hp: 320 }, { name: '꼬리 흔들기 돌풍', pat: 'gust', hp: 330 }, { name: '쌍둥이 회오리', pat: 'spiral2', hp: 340 }] },
  { name: '홀린 모모', pal: charmed(PALETTES.hamster), wake: '모모가 정신을 차렸어요!',
    phases: [{ name: '해바라기씨 튕기기', pat: 'seeds', hp: 310 }, { name: '빙글빙글 해바라기', pat: 'sunflower', hp: 330 }, { name: '쳇바퀴 굴리기', pat: 'wheel', hp: 340 }, { name: '볼 빵빵 씨앗 폭탄', pat: 'cheek', hp: 350 }] },
  { name: '홀린 보리', pal: charmed(PALETTES.bear), wake: '보리가 정신을 차렸어요!',
    phases: [{ name: '꿀단지 분수', pat: 'honey', hp: 320 }, { name: '붉은 달 레이저', pat: 'moonlaser', hp: 340 }, { name: '그림자 포위', pat: 'shadow', hp: 360 }, { name: '피어나는 달', pat: 'star', hp: 380 }] },
  { name: '홀린 나비', pal: charmed({ animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' }), wake: '나비가 정신을 차렸어요!',
    phases: [{ name: '오로라 나비 날개', pat: 'butterfly', hp: 330 }, { name: '살금살금 발자국', pat: 'paw', hp: 350 }, { name: '물방울 튕기기', pat: 'ripple', hp: 360 }, { name: '오로라 커튼', pat: 'aurora', hp: 370 }, { name: '깜깜한 숨바꼭질', pat: 'hide', hp: 390 }] },
  { name: '구미호 아리', pal: { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' }, wake: '아리가 장난을 멈췄어요!',
    phases: [{ name: '아홉 개의 여우 구슬', pat: 'ninefox', hp: 340 }, { name: '유성우', pat: 'meteor', hp: 360 }, { name: '멈춰 버린 별', pat: 'timestop', hp: 370 }, { name: '거울 속 여우', pat: 'mirror', hp: 380 }, { name: '은하 소용돌이', pat: 'galaxy', hp: 400 }, { name: '마지막 별빛', pat: 'finale', hp: 440 }] }
];
export const PHASE_TIME = 40; // 단계마다 제한 시간 (지나면 넘어감, 보너스 없음)

// 탄 색 (안쪽 흰색, 바깥 색)
export const BCOL = ['#ff7bac', '#ffd27a', '#8fc4f0', '#b99cff', '#6fdc8c', '#ff9a6b'];

// 파워 단계별 샷 정보는 game.js의 fireShots
