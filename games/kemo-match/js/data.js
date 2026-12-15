// 캐릭터, 블록 색, 스테이지

// 블록 5색: 0 빨강, 1 노랑, 2 초록, 3 파랑, 4 보라
export const COLORS = [
  { name: '빨강', fill: '#f2575a', dark: '#b8363b', light: '#ffb3b0' },
  { name: '노랑', fill: '#f7c843', dark: '#c4931c', light: '#fff0b0' },
  { name: '초록', fill: '#5fcf74', dark: '#2f9a4a', light: '#c4f5cd' },
  { name: '파랑', fill: '#4fa3f7', dark: '#2a6fc0', light: '#c2e0ff' },
  { name: '보라', fill: '#b07cf2', dark: '#7a4bc0', light: '#e3cfff' }
];

export const TYPE_NAME = { atk: '공격형', def: '방어형', jam: '방해형', heal: '회복형' };
export const TYPE_DESC = {
  atk: '주는 피해 +25%',
  def: '터뜨릴 때마다 보호막이 쌓인다',
  jam: '상대 보드에 방해 블록을 보낸다',
  heal: '터뜨릴 때마다 체력을 조금 회복'
};
export const SPEC_DESC = {
  3: '3개 매치가 강하다 (연타)',
  4: '4개 매치와 줄 지우기가 강하다',
  5: '5개 이상 매치가 아주 강하다 (한방)'
};

/*
 * animal: 그림 모양 (cat, fox, bear, rabbit, wolf, tanuki, gumiho)
 * color: 자기 색 (이 색을 터뜨리면 효과 +25%)
 * spec: 3, 4, 5 매치 특화
 * skill: 필살기 (battle.js의 SKILLS 이름), gauge: 필살기에 필요한 게이지
 */
export const CHARS = {
  miya:  { name: '미야', animal: 'cat', title: '치즈냥이 권투선수', type: 'atk', spec: 3, color: 1, hp: 480, gauge: 45,
           hair: '#f2b25c', hair2: '#d98e36', eye: '#6b3d1f', cloth: '#e85a5a',
           skill: 'punch', skillName: '냥냥 펀치', skillDesc: '빠른 주먹 5연타 (1타 14)' },
  bori:  { name: '보리', animal: 'bear', title: '느긋한 곰 수호대', type: 'def', spec: 4, color: 3, hp: 620, gauge: 50,
           hair: '#8a5a3c', hair2: '#6b4129', eye: '#3a2316', cloth: '#4f8fd6',
           skill: 'shield', skillName: '곰 방패', skillDesc: '보호막 +90' },
  toto:  { name: '토토', animal: 'rabbit', title: '당근밭 간호사', type: 'heal', spec: 3, color: 2, hp: 520, gauge: 55,
           hair: '#f4ede6', hair2: '#d9cbbd', eye: '#c2455a', cloth: '#6cc58a',
           skill: 'heal', skillName: '당근 수프', skillDesc: '체력 +70' },
  koko:  { name: '코코', animal: 'fox', title: '장난꾸러기 여우', type: 'jam', spec: 4, color: 0, hp: 500, gauge: 45,
           hair: '#ef7b3a', hair2: '#c95a22', eye: '#5a2a14', cloth: '#f0d27a',
           skill: 'junk', skillName: '여우 장난', skillDesc: '상대 보드에 방해 블록 8개' },
  ruga:  { name: '루가', animal: 'wolf', title: '달밤의 늑대 검사', type: 'atk', spec: 5, color: 4, hp: 500, gauge: 55,
           hair: '#8d96a8', hair2: '#646d80', eye: '#d9a23a', cloth: '#5a4a8a',
           skill: 'howl', skillName: '달빛 울음', skillDesc: '한 방에 95 피해' },
  dami:  { name: '다미', animal: 'tanuki', title: '둔갑 마법 견습생', type: 'jam', spec: 5, color: 3, hp: 510, gauge: 50,
           hair: '#8a6a4f', hair2: '#5e4532', eye: '#2e2218', cloth: '#7a9a5a',
           skill: 'freeze', skillName: '나뭇잎 둔갑', skillDesc: '상대 보드를 2.5초 동안 얼림' },
  ari:   { name: '아리', animal: 'gumiho', title: '천 년 묵은 구미호', type: 'jam', spec: 4, color: 4, hp: 760, gauge: 55, boss: true,
           hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a',
           skill: 'foxfire', skillName: '여우불', skillDesc: '피해 50 + 방해 블록 4개' }
};

export const ROSTER = ['miya', 'bori', 'toto', 'koko', 'ruga', 'dami', 'ari'];
export const START_UNLOCKED = ['miya', 'bori', 'toto'];

// 스테이지: 상대와 컴퓨터 실력(1~10)
export const STAGES = [
  { opp: 'toto', ai: 1 },
  { opp: 'bori', ai: 2 },
  { opp: 'koko', ai: 3 },
  { opp: 'miya', ai: 4 },
  { opp: 'dami', ai: 5 },
  { opp: 'ruga', ai: 6 },
  { opp: 'koko', ai: 7 },
  { opp: 'dami', ai: 8 },
  { opp: 'ruga', ai: 9 },
  { opp: 'ari', ai: 10 }
];

export const SUDDEN_AT = 90; // 초
