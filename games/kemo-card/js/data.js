// 케모미미 카드 모험: 주인공, 카드, 적, 부적, 이벤트 표
// 카드 효과(fx) 한 칸: [명령, 값...]
//  dmg n [횟수]   대상에게 피해      dmgAll n [횟수]  모든 적에게 피해
//  dmgBlock       내 방어만큼 피해   heavy n k        피해 n (힘이 k배로 적용)
//  dmgRand n 횟수 무작위 적에게 피해
//  block n        방어              blockStr n       방어 n + 힘
//  draw n / energy n / heal n / lose n(체력 잃기)
//  apply 상태 n   대상에게 상태      applyAll 상태 n  모든 적에게
//  self 상태 n    나에게 상태        pow 이름 n       지속 효과
//  poisonX k      대상의 독 k배      nextEnergy n     다음 턴 에너지
//  ifAtk k [명령] 이번 턴 공격 카드를 k장 이상 냈으면
//  ifPoison [명령] 대상이 독이면
export const HEROES = [
  { id: 'cat', name: '미유', pal: 'cat', hp: 75, relic: 'bell', desc: '연속 공격과 카드 뽑기로 몰아치는 고양이귀', color: '#f58fb0',
    deck: ['strike', 'strike', 'strike', 'strike', 'strike', 'defend', 'defend', 'defend', 'defend', 'scratch'] },
  { id: 'wolf', name: '루', pal: 'wolf', hp: 85, relic: 'fang', desc: '힘을 쌓아 한 방에 끝내는 늑대귀', color: '#8d96a8',
    deck: ['strike', 'strike', 'strike', 'strike', 'strike', 'defend', 'defend', 'defend', 'defend', 'bite'] },
  { id: 'rabbit', name: '토토', pal: 'rabbit', hp: 70, relic: 'clover', desc: '독으로 천천히 쓰러뜨리는 토끼귀', color: '#6cc58a',
    deck: ['strike', 'strike', 'strike', 'strike', 'defend', 'defend', 'defend', 'defend', 'defend', 'poisonLeaf'] }
];

// rar: 0 기본, 1 흔함, 2 드묾, 3 귀함 / hero: 그 주인공만 / t: atk 공격, skl 기술, pow 능력 / tgt: 적을 고름 / ex: 쓰면 소멸
export const CARDS = {
  strike:   { name: '콩콩 펀치', cost: 1, t: 'atk', rar: 0, tgt: 1, fx: [['dmg', 6]], up: { fx: [['dmg', 9]] } },
  defend:   { name: '폭신 방어', cost: 1, t: 'skl', rar: 0, fx: [['block', 5]], up: { fx: [['block', 8]] } },
  // 모두
  charge:   { name: '돌진', cost: 2, t: 'atk', rar: 1, tgt: 1, fx: [['dmg', 12], ['apply', 'vuln', 2]], up: { fx: [['dmg', 15], ['apply', 'vuln', 3]] } },
  sweep:    { name: '빙글 휘두르기', cost: 1, t: 'atk', rar: 1, fx: [['dmgAll', 8]], up: { fx: [['dmgAll', 11]] } },
  shieldBash: { name: '방패 밀치기', cost: 1, t: 'atk', rar: 1, tgt: 1, fx: [['dmgBlock']], up: { cost: 0 } },
  tailWag:  { name: '꼬리 흔들기', cost: 0, t: 'skl', rar: 1, tgt: 1, fx: [['apply', 'weak', 1], ['draw', 1]], up: { fx: [['apply', 'weak', 2], ['draw', 1]] } },
  breathe:  { name: '숨 고르기', cost: 1, t: 'skl', rar: 1, fx: [['block', 8], ['draw', 1]], up: { fx: [['block', 11], ['draw', 1]] } },
  quick:    { name: '빠른 발', cost: 0, t: 'atk', rar: 1, tgt: 1, fx: [['dmg', 3], ['draw', 1]], up: { fx: [['dmg', 5], ['draw', 1]] } },
  twin:     { name: '두 번 베기', cost: 1, t: 'atk', rar: 1, tgt: 1, fx: [['dmg', 5, 2]], up: { fx: [['dmg', 7, 2]] } },
  wall:     { name: '방어 태세', cost: 2, t: 'skl', rar: 1, fx: [['block', 13]], up: { fx: [['block', 17]] } },
  snack:    { name: '간식 시간', cost: 1, t: 'skl', rar: 1, ex: 1, fx: [['heal', 5]], up: { fx: [['heal', 8]] } },
  idea:     { name: '반짝 아이디어', cost: 1, t: 'skl', rar: 2, fx: [['draw', 3]], up: { fx: [['draw', 4]] } },
  shout:    { name: '큰 소리', cost: 1, t: 'skl', rar: 2, ex: 1, fx: [['applyAll', 'weak', 1], ['applyAll', 'vuln', 1]], up: { fx: [['applyAll', 'weak', 2], ['applyAll', 'vuln', 2]] } },
  heavy:    { name: '묵직한 한 방', cost: 2, t: 'atk', rar: 2, tgt: 1, fx: [['heavy', 14, 3]], up: { fx: [['heavy', 16, 5]] } },
  candy:    { name: '에너지 사탕', cost: 0, t: 'skl', rar: 2, ex: 1, fx: [['energy', 1]], up: { fx: [['energy', 2]] } },
  armor:    { name: '튼튼 갑옷', cost: 2, t: 'pow', rar: 2, fx: [['pow', 'endBlock', 4]], up: { fx: [['pow', 'endBlock', 6]] } },
  spikes:   { name: '가시 옷', cost: 1, t: 'pow', rar: 2, fx: [['self', 'thorns', 3]], up: { fx: [['self', 'thorns', 5]] } },
  train:    { name: '근력 훈련', cost: 1, t: 'pow', rar: 2, fx: [['self', 'str', 2]], up: { fx: [['self', 'str', 3]] } },
  focus:    { name: '집중', cost: 1, t: 'pow', rar: 3, fx: [['pow', 'drawTurn', 1]], up: { cost: 0 } },
  miracle:  { name: '별똥별 소원', cost: 2, t: 'skl', rar: 3, ex: 1, fx: [['block', 15], ['heal', 6]], up: { fx: [['block', 20], ['heal', 8]] } },
  // 미유
  scratch:  { name: '할퀴기', cost: 1, t: 'atk', rar: 0, hero: 'cat', tgt: 1, fx: [['dmg', 3, 3]], up: { fx: [['dmg', 4, 3]] } },
  flurry:   { name: '냥냥 연타', cost: 2, t: 'atk', rar: 1, hero: 'cat', tgt: 1, fx: [['dmg', 2, 5]], up: { fx: [['dmg', 3, 5]] } },
  catnap:   { name: '고양이 낮잠', cost: 1, t: 'skl', rar: 1, hero: 'cat', fx: [['block', 6], ['nextEnergy', 1]], up: { fx: [['block', 9], ['nextEnergy', 1]] } },
  whip:     { name: '꼬리 채찍', cost: 1, t: 'atk', rar: 1, hero: 'cat', tgt: 1, fx: [['dmg', 7], ['ifAtk', 2, ['energy', 1]]], up: { fx: [['dmg', 10], ['ifAtk', 2, ['energy', 1]]] } },
  pounce:   { name: '덮치기', cost: 0, t: 'atk', rar: 1, hero: 'cat', tgt: 1, fx: [['dmg', 4], ['apply', 'weak', 1]], up: { fx: [['dmg', 6], ['apply', 'weak', 1]] } },
  parade:   { name: '묘기 대행진', cost: 2, t: 'pow', rar: 2, hero: 'cat', fx: [['pow', 'atkPing', 2]], up: { fx: [['pow', 'atkPing', 3]] } },
  agile:    { name: '날렵함', cost: 1, t: 'pow', rar: 2, hero: 'cat', fx: [['self', 'dex', 2]], up: { fx: [['self', 'dex', 3]] } },
  rain:     { name: '발톱 소나기', cost: 1, t: 'atk', rar: 2, hero: 'cat', fx: [['dmgRand', 3, 4]], up: { fx: [['dmgRand', 3, 6]] } },
  ninelives:{ name: '아홉 목숨', cost: 2, t: 'skl', rar: 3, hero: 'cat', ex: 1, fx: [['block', 12], ['draw', 3]], up: { fx: [['block', 16], ['draw', 3]] } },
  // 루
  bite:     { name: '물어뜯기', cost: 1, t: 'atk', rar: 0, hero: 'wolf', tgt: 1, fx: [['dmg', 8], ['heal', 2]], up: { fx: [['dmg', 11], ['heal', 3]] } },
  howl:     { name: '울부짖기', cost: 1, t: 'skl', rar: 1, hero: 'wolf', ex: 1, fx: [['self', 'str', 2]], up: { fx: [['self', 'str', 3]] } },
  rush:     { name: '늑대 돌격', cost: 2, t: 'atk', rar: 1, hero: 'wolf', tgt: 1, fx: [['dmg', 9, 2]], up: { fx: [['dmg', 12, 2]] } },
  rage:     { name: '분노', cost: 0, t: 'atk', rar: 1, hero: 'wolf', tgt: 1, fx: [['dmg', 7], ['lose', 2]], up: { fx: [['dmg', 10], ['lose', 2]] } },
  fur:      { name: '단단한 털', cost: 1, t: 'skl', rar: 1, hero: 'wolf', fx: [['blockStr', 6]], up: { fx: [['blockStr', 9]] } },
  crack:    { name: '갑옷 깨기', cost: 1, t: 'atk', rar: 1, hero: 'wolf', tgt: 1, fx: [['dmg', 5], ['apply', 'vuln', 2]], up: { fx: [['dmg', 8], ['apply', 'vuln', 3]] } },
  instinct: { name: '사냥 본능', cost: 2, t: 'pow', rar: 2, hero: 'wolf', fx: [['pow', 'strTurn', 1]], up: { cost: 1 } },
  oath:     { name: '피의 맹세', cost: 0, t: 'skl', rar: 2, hero: 'wolf', fx: [['lose', 5], ['energy', 2]], up: { fx: [['lose', 4], ['energy', 2], ['draw', 1]] } },
  finisher: { name: '끝장내기', cost: 3, t: 'atk', rar: 3, hero: 'wolf', tgt: 1, fx: [['dmg', 28]], up: { fx: [['dmg', 38]] } },
  // 토토
  poisonLeaf: { name: '독 풀잎', cost: 1, t: 'skl', rar: 0, hero: 'rabbit', tgt: 1, fx: [['apply', 'poison', 5]], up: { fx: [['apply', 'poison', 7]] } },
  dust:     { name: '독가루', cost: 1, t: 'skl', rar: 1, hero: 'rabbit', fx: [['applyAll', 'poison', 3]], up: { fx: [['applyAll', 'poison', 4]] } },
  herb:     { name: '약초 바르기', cost: 1, t: 'skl', rar: 1, hero: 'rabbit', tgt: 1, fx: [['apply', 'poison', 3], ['block', 6]], up: { fx: [['apply', 'poison', 4], ['block', 8]] } },
  hop:      { name: '토끼 뜀', cost: 0, t: 'skl', rar: 1, hero: 'rabbit', fx: [['block', 4], ['draw', 1]], up: { fx: [['block', 6], ['draw', 1]] } },
  kick:     { name: '깡총 발차기', cost: 1, t: 'atk', rar: 1, hero: 'rabbit', tgt: 1, fx: [['dmg', 7], ['ifPoison', ['draw', 1]]], up: { fx: [['dmg', 10], ['ifPoison', ['draw', 1]]] } },
  tea:      { name: '회복 차', cost: 1, t: 'skl', rar: 1, hero: 'rabbit', ex: 1, fx: [['heal', 6], ['block', 4]], up: { fx: [['heal', 9], ['block', 5]] } },
  bloom:    { name: '숲의 축복', cost: 1, t: 'pow', rar: 2, hero: 'rabbit', fx: [['pow', 'poisonTurn', 2]], up: { fx: [['pow', 'poisonTurn', 3]] } },
  burst:    { name: '독 터뜨리기', cost: 2, t: 'skl', rar: 2, hero: 'rabbit', tgt: 1, ex: 1, fx: [['poisonX', 2]], up: { cost: 1 } },
  thorny:   { name: '가시 덤불', cost: 1, t: 'pow', rar: 2, hero: 'rabbit', fx: [['self', 'thorns', 4]], up: { fx: [['self', 'thorns', 6]] } },
  plague:   { name: '독안개 폭풍', cost: 2, t: 'skl', rar: 3, hero: 'rabbit', fx: [['applyAll', 'poison', 7]], up: { fx: [['applyAll', 'poison', 10]] } }
};

export const STATUS = {
  str: { name: '힘', icon: '💪', desc: '공격 피해 +n' },
  dex: { name: '민첩', icon: '🍃', desc: '카드 방어 +n' },
  weak: { name: '약화', icon: '🥀', desc: '주는 공격 피해 25% 감소 (n턴)' },
  vuln: { name: '취약', icon: '💔', desc: '받는 공격 피해 50% 증가 (n턴)' },
  poison: { name: '독', icon: '☠️', desc: '턴 시작에 체력 n 잃고 독 1 감소' },
  thorns: { name: '가시', icon: '🌵', desc: '공격받을 때 공격자에게 피해 n' },
  ritual: { name: '의식', icon: '🔮', desc: '턴마다 힘 +n' }
};
export const POWERS = {
  endBlock: { name: '튼튼 갑옷', icon: '🛡️', desc: '턴이 끝날 때 방어 n' },
  drawTurn: { name: '집중', icon: '👀', desc: '턴마다 카드 n장 더' },
  atkPing: { name: '묘기 대행진', icon: '🎪', desc: '공격 카드를 낼 때마다 무작위 적에게 피해 n' },
  strTurn: { name: '사냥 본능', icon: '🐺', desc: '턴 시작에 힘 +n' },
  poisonTurn: { name: '숲의 축복', icon: '🌿', desc: '턴 시작에 모든 적에게 독 n' }
};

// 적 행동: atk [피해, 횟수], block n, buff {상태:n}, debuff {상태:n}(플레이어에게), heal n, summon 적id
// ai: 'cycle' 순서대로, 'rand' 무작위(같은 행동 세 번 연속 없음)
export const ENEMIES = {
  jelly:    { name: '말랑 젤리', hp: [26, 30], look: 'jelly', c: ['#7ad67a', '#4fa85a'], ai: 'rand', moves: [{ n: '몸통박치기', atk: [7, 1] }, { n: '끈적 점액', atk: [4, 1], debuff: { weak: 1 } }] },
  mush:     { name: '버섯돌이', hp: [22, 26], look: 'mush', c: ['#e0588a', '#fff6d8'], ai: 'cycle', moves: [{ n: '포자 뿌리기', debuff: { poison: 3 } }, { n: '박치기', atk: [7, 1] }, { n: '박치기', atk: [7, 1] }] },
  bat:      { name: '꼬마 박쥐', hp: [12, 15], look: 'bat', c: ['#7a5ad0', '#5a3fa0'], ai: 'rand', moves: [{ n: '깨물기', atk: [3, 2] }, { n: '흡혈', atk: [5, 1], heal: 3 }] },
  bush:     { name: '가시덤불', hp: [30, 34], look: 'bush', c: ['#3f8a4a', '#2a6a3a'], ai: 'cycle', start: { thorns: 3 }, moves: [{ n: '가지 휘두르기', atk: [8, 1] }, { n: '웅크리기', block: 8 }] },
  ghost:    { name: '꼬마 유령', hp: [18, 22], look: 'ghost', c: ['#e8e2f8', '#b3a8d4'], ai: 'rand', moves: [{ n: '깜짝이야', atk: [9, 1] }, { n: '겁주기', debuff: { vuln: 1 }, atk: [3, 1] }] },
  golem:    { name: '돌 골렘', hp: [68, 72], look: 'golem', c: ['#8a8aa0', '#6a6a80'], ai: 'cycle', elite: 1, moves: [{ n: '쾅', atk: [14, 1] }, { n: '단단해지기', block: 12, buff: { str: 2 } }, { n: '휩쓸기', atk: [6, 2] }] },
  witch:    { name: '장난꾸러기 마녀', hp: [56, 60], look: 'witch', c: ['#5a3f8a', '#ffd27a'], ai: 'cycle', elite: 1, moves: [{ n: '저주', debuff: { weak: 2, vuln: 2 } }, { n: '마법탄', atk: [8, 2] }, { n: '물약', block: 10, buff: { str: 3 } }, { n: '마법탄', atk: [8, 2] }] },
  babyJelly:{ name: '꼬마 젤리', hp: [10, 12], look: 'jelly', small: 1, c: ['#ffb3d0', '#e0588a'], ai: 'rand', moves: [{ n: '통통', atk: [5, 1] }, { n: '말랑', block: 5 }] },
  jellyKing:{ name: '젤리 대왕', hp: [120, 120], look: 'jelly', big: 1, c: ['#ff9fc0', '#e0588a'], ai: 'cycle', boss: 1, moves: [{ n: '짓누르기', atk: [16, 1] }, { n: '젤리 분열', summon: 'babyJelly', block: 8 }, { n: '끈적 파도', atk: [6, 2], debuff: { weak: 2 } }, { n: '짓누르기', atk: [18, 1] }] },
  skel:     { name: '해골 병사', hp: [40, 45], look: 'skel', c: ['#f3efff', '#b3a8d4'], ai: 'rand', moves: [{ n: '칼 휘두르기', atk: [11, 1] }, { n: '방패 들기', block: 10, atk: [5, 1] }] },
  spider:   { name: '털복숭이 거미', hp: [30, 34], look: 'spider', c: ['#4a3f5a', '#ff7b8a'], ai: 'rand', moves: [{ n: '깨물기', atk: [5, 2] }, { n: '거미줄', debuff: { weak: 2 }, atk: [4, 1] }] },
  flame:    { name: '불꽃 정령', hp: [34, 38], look: 'flame', c: ['#ff9f5a', '#ffd27a'], ai: 'cycle', moves: [{ n: '불씨 모으기', buff: { str: 2 }, block: 6 }, { n: '불씨 모으기', buff: { str: 2 }, block: 6 }, { n: '불꽃 폭발', atk: [6, 3] }] },
  ice:      { name: '얼음 요정', hp: [32, 36], look: 'fairy', c: ['#8fc4f0', '#ffffff'], ai: 'rand', moves: [{ n: '얼음 갑옷', block: 12, debuff: { vuln: 1 } }, { n: '고드름', atk: [10, 1] }] },
  knight:   { name: '갑옷 기사', hp: [108, 112], look: 'knight', c: ['#9aa0c0', '#e0588a'], ai: 'cycle', elite: 1, moves: [{ n: '방패 벽', block: 20 }, { n: '찌르기', atk: [18, 1] }, { n: '함성', buff: { str: 3 }, atk: [8, 1] }] },
  twins:    { name: '그림자 쌍둥이', hp: [48, 52], look: 'ghost', c: ['#3f3466', '#ff9fc0'], ai: 'rand', elite: 1, moves: [{ n: '그림자 찌르기', atk: [7, 2] }, { n: '어둠', debuff: { weak: 1, vuln: 1 }, block: 8 }] },
  shadowWolf:{ name: '그림자 늑대', hp: [170, 170], look: 'wolf', big: 1, c: ['#2a2147', '#ff7b8a'], ai: 'cycle', boss: 1, moves: [{ n: '할퀴기', atk: [8, 3] }, { n: '울부짖음', buff: { str: 2 }, block: 12 }, { n: '그림자 습격', atk: [22, 1] }, { n: '물어뜯기', atk: [12, 1], debuff: { vuln: 2 } }] },
  star:     { name: '별똥 정령', hp: [48, 54], look: 'star', c: ['#ffd27a', '#fff6d8'], ai: 'rand', moves: [{ n: '별똥 낙하', atk: [15, 1] }, { n: '빛 폭발', atk: [6, 3] }] },
  doll:     { name: '태엽 인형', hp: [58, 62], look: 'doll', c: ['#f2c94c', '#8a5a32'], ai: 'cycle', moves: [{ n: '태엽 감기', block: 15, buff: { str: 3 } }, { n: '펀치', atk: [13, 1] }, { n: '연속 펀치', atk: [5, 3] }] },
  crystal:  { name: '수정 골렘', hp: [66, 72], look: 'golem', c: ['#b99cff', '#8fc4f0'], ai: 'rand', start: { thorns: 3 }, moves: [{ n: '수정 망치', atk: [18, 1] }, { n: '반짝임', block: 14, debuff: { weak: 1 } }] },
  cloud:    { name: '악몽 구름', hp: [140, 150], look: 'cloud', c: ['#5a5480', '#b3a8d4'], ai: 'cycle', elite: 1, moves: [{ n: '천둥', atk: [22, 1] }, { n: '먹구름', debuff: { weak: 2, vuln: 2 }, block: 15 }, { n: '소나기', atk: [4, 5] }] },
  tapir:    { name: '꿈먹는 맥', hp: [270, 270], look: 'tapir', big: 1, c: ['#6a5ab0', '#ffd27a'], ai: 'cycle', boss: 1, moves: [{ n: '잠재우기', debuff: { weak: 2, vuln: 2 }, block: 20 }, { n: '꿈 삼키기', atk: [25, 1], heal: 15 }, { n: '악몽 연타', atk: [7, 4] }, { n: '깨어나기', buff: { str: 4 }, block: 20 }, { n: '꿈 삼키기', atk: [28, 1], heal: 15 }] }
};

export const ACTS = [
  { name: '포근 숲', bg: ['#1f2a4a', '#2a4a4a'], easy: [['jelly'], ['mush'], ['bat', 'bat']], hard: [['jelly', 'ghost'], ['bush'], ['mush', 'bat'], ['ghost', 'ghost'], ['jelly', 'jelly']], elite: [['golem'], ['witch']], boss: ['jellyKing'] },
  { name: '그림자 성', bg: ['#1a1430', '#3a2448'], easy: [['skel'], ['spider', 'bat'], ['flame']], hard: [['skel', 'spider'], ['ice', 'flame'], ['skel', 'ghost'], ['spider', 'spider', 'bat'], ['ice', 'skel']], elite: [['knight'], ['twins', 'twins']], boss: ['shadowWolf'] },
  { name: '꿈의 하늘', bg: ['#120d22', '#2a1d4a'], easy: [['star'], ['doll']], hard: [['star', 'flame'], ['doll', 'ice'], ['crystal'], ['star', 'star'], ['crystal', 'bat']], elite: [['cloud'], ['knight', 'flame']], boss: ['tapir'] }
];
export const ROWS = 7; // 막마다 보스 전 칸 수

// 부적
export const RELICS = {
  bell:    { name: '방울 목걸이', icon: '🔔', desc: '전투 시작 때 카드 2장 더 뽑기', start: 1 },
  fang:    { name: '이빨 목걸이', icon: '🦷', desc: '전투 시작 때 힘 +1', start: 1 },
  clover:  { name: '네잎클로버', icon: '🍀', desc: '전투가 끝나면 체력 6 회복', start: 1 },
  milk:    { name: '딸기 우유', icon: '🥛', desc: '얻을 때 최대 체력 +10' },
  acorn:   { name: '단단한 도토리', icon: '🌰', desc: '첫 턴에 방어 10' },
  marble:  { name: '반짝 구슬', icon: '🔮', desc: '3턴마다 에너지 +1' },
  fan:     { name: '깃털 부채', icon: '🪶', desc: '전투 시작 때 카드 2장 더 뽑기' },
  scarf:   { name: '가시 목도리', icon: '🧣', desc: '전투 시작 때 가시 3' },
  hammer:  { name: '작은 망치', icon: '🔨', desc: '전투 시작 때 모든 적 취약 1' },
  apple:   { name: '독사과 장식', icon: '🍎', desc: '독을 줄 때마다 +1' },
  pillow:  { name: '구름 베개', icon: '☁️', desc: '쉼터에서 체력을 15 더 회복' },
  coin:    { name: '행운 동전', icon: '🪙', desc: '얻는 냥 +30%' },
  hourglass:{ name: '별 모래시계', icon: '⏳', desc: '턴이 끝날 때 방어 3' },
  wand:    { name: '마법 지팡이', icon: '🪄', desc: '첫 턴 에너지 +1' },
  ribbon:  { name: '무지개 리본', icon: '🎀', desc: '카드 보상에서 1장 더 보여 줌' },
  cookie:  { name: '초코칩 쿠키', icon: '🍪', desc: '전투가 끝나면 체력 3 회복' },
  redGlove:{ name: '빨간 장갑', icon: '🥊', desc: '전투 시작 때 힘 +1' },
  leaf:    { name: '초록 잎사귀', icon: '🌿', desc: '전투 시작 때 민첩 +1' },
  teapot:  { name: '따뜻한 찻주전자', icon: '🫖', desc: '전투 시작 때 체력 3 회복' }
};

// 이벤트 (? 칸)
export const EVENTS = [
  { id: 'spring', title: '반짝이는 샘', text: '숲 한가운데 맑은 샘이 반짝여요. 마시면 기운이 날 것 같아요.', opts: [{ t: '마신다 (체력 20 회복)', fx: { heal: 20 } }, { t: '동전을 던진다 (-30냥, 부적 하나)', fx: { gold: -30, relic: 1 }, need: { gold: 30 } }, { t: '그냥 간다', fx: {} }] },
  { id: 'merchant', title: '수상한 너구리 상인', text: '"손님~ 카드 한 장 버려 주면 냥을 드리지~"', opts: [{ t: '카드 1장 없애고 40냥 받기', fx: { remove: 1, gold: 40 } }, { t: '사양한다', fx: {} }] },
  { id: 'altar', title: '오래된 제단', text: '제단에 빛나는 카드가 놓여 있어요. 손을 대면 따끔할 것 같아요.', opts: [{ t: '집는다 (체력 8 잃고 귀한 카드)', fx: { lose: 8, card: 3 } }, { t: '기도한다 (카드 1장 강화)', fx: { upgrade: 1 } }] },
  { id: 'picnic', title: '버려진 소풍 바구니', text: '맛있는 냄새가 나요. 누가 두고 간 걸까요?', opts: [{ t: '먹는다 (최대 체력 +5)', fx: { maxHp: 5 } }, { t: '팔러 간다 (+50냥)', fx: { gold: 50 } }] },
  { id: 'dojo', title: '케모미미 수련장', text: '사범님이 한 수 가르쳐 준대요. 대신 조금 아플 거래요.', opts: [{ t: '수련한다 (체력 10 잃고 카드 2장 강화)', fx: { lose: 10, upgrade: 2 } }, { t: '구경만 한다 (카드 하나 얻기)', fx: { card: 1 } }] },
  { id: 'gamble', title: '도토리 뽑기 기계', text: '"한 판에 25냥! 꽝 없음... 거의!"', opts: [{ t: '돌린다 (-25냥)', fx: { gold: -25, gamble: 1 }, need: { gold: 25 } }, { t: '지나간다', fx: {} }] }
];

export const NODE = {
  fight: { name: '전투', icon: '⚔️' },
  elite: { name: '강한 적', icon: '👹' },
  rest: { name: '쉼터', icon: '🔥' },
  shop: { name: '상점', icon: '🛒' },
  chest: { name: '보물', icon: '🎁' },
  event: { name: '이벤트', icon: '❔' },
  boss: { name: '보스', icon: '👑' }
};
