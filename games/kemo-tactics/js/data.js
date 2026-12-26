// 케모미미 별의 기사단: 지형·병종·무기·아이템·친구·적 표
import { PALETTES } from '../../../assets/kemo/char.js';

export const STATS = ['hp', 'str', 'mag', 'skl', 'spd', 'lck', 'def', 'res'];
export const STAT_N = { hp: 'HP', str: '힘', mag: '마력', skl: '기술', spd: '속도', lck: '행운', def: '수비', res: '마방', mov: '이동' };

// ───────── 지형 ─────────
// c: 이동 비용 [걷기, 말, 중장, 날기] (0 = 못 감), def: 수비 보너스, av: 회피 보너스, heal: 턴 시작 회복(최대 HP 비율)
const X = 0;
export const TERRAIN = {
  '.': { n: '풀밭', c: [1, 1, 1, 1], def: 0, av: 0 },
  ',': { n: '길', c: [1, 1, 1, 1], def: 0, av: 0 },
  'b': { n: '꽃밭', c: [1, 1, 1, 1], def: 0, av: 5 },
  'T': { n: '숲', c: [2, 3, 2, 1], def: 1, av: 20 },
  'M': { n: '산', c: [3, X, X, 1], def: 2, av: 30 },
  '~': { n: '물', c: [X, X, X, 1], def: 0, av: 0 },
  '=': { n: '다리', c: [1, 1, 1, 1], def: 0, av: 0 },
  '#': { n: '벽', c: [X, X, X, X], def: 0, av: 0 },
  'H': { n: '마을', c: [1, 1, 1, 1], def: 0, av: 10, visit: 1 },
  'h': { n: '집', c: [X, X, X, 1], def: 0, av: 0 },
  'R': { n: '폐허', c: [2, 3, 2, 1], def: 0, av: 10 },
  'F': { n: '요새', c: [2, 2, 2, 1], def: 2, av: 20, heal: 0.2 },
  'G': { n: '옥좌', c: [1, 1, 1, 1], def: 2, av: 20, heal: 0.2, seize: 1 },
  's': { n: '모래', c: [2, 3, 2, 1], def: 0, av: 5 },
  '*': { n: '눈밭', c: [2, 3, 2, 1], def: 0, av: 5 },
  'L': { n: '용암', c: [1, X, 1, 1], def: 0, av: 0, burn: 5 },
  'c': { n: '구름', c: [1, 1, 1, 1], def: 0, av: 10 },
  '_': { n: '낭떠러지', c: [X, X, X, 1], def: 0, av: 0 },
  'D': { n: '문', c: [X, X, X, X], def: 0, av: 0, door: 1 },
  'C': { n: '보물 상자', c: [1, 1, 1, 1], def: 0, av: 0, chest: 1 },
  'P': { n: '기둥', c: [2, 3, 2, 2], def: 1, av: 20 },
  'f': { n: '바닥', c: [1, 1, 1, 1], def: 0, av: 0 },
  'E': { n: '출구', c: [1, 1, 1, 1], def: 0, av: 0, exit: 1 },
  'r': { n: '돌길', c: [1, 1, 1, 1], def: 0, av: 0 },
  'w': { n: '얕은 물', c: [3, 4, X, 1], def: 0, av: -10 },
  't': { n: '천막', c: [1, 1, 1, 1], def: 1, av: 10, heal: 0.1 }
};
export const MOVE_I = { foot: 0, horse: 1, armor: 2, fly: 3 };

// ───────── 무기 ─────────
// t: sword lance axe bow dagger magic light staff beast(타고난 무기)  rng: [최소, 최대]  eff: 특효 대상(fly/horse/armor/monster)
// uses: 한 전투에 쓸 수 있는 횟수 (없으면 무한)  own: 이 친구만 씀  mag: 마법 공격(마방으로 막음)
export const ITEMS = {
  // 검
  wsword:   { n: '나무 검', t: 'sword', mt: 3, hit: 95, crit: 0, rng: [1, 1], price: 200 },
  isword:   { n: '철 검', t: 'sword', mt: 5, hit: 90, crit: 0, rng: [1, 1], price: 460 },
  ssword:   { n: '강철 검', t: 'sword', mt: 8, hit: 80, crit: 0, rng: [1, 1], price: 900, lv: 2 },
  agsword:  { n: '은 검', t: 'sword', mt: 12, hit: 85, crit: 0, rng: [1, 1], price: 1800, lv: 3 },
  ksword:   { n: '날쌘 검', t: 'sword', mt: 8, hit: 80, crit: 30, rng: [1, 1], price: 1300, lv: 2 },
  hsword:   { n: '말잡이 검', t: 'sword', mt: 7, hit: 75, crit: 0, rng: [1, 1], eff: 'horse', price: 1100, lv: 2 },
  wind:     { n: '바람 검', t: 'sword', mt: 7, hit: 80, crit: 0, rng: [1, 2], mag: 1, price: 1500, lv: 2, d: '멀리서 바람을 날려요 (마방으로 막음)' },
  starsword:{ n: '별빛 검', t: 'sword', mt: 15, hit: 90, crit: 10, rng: [1, 1], own: 'miyu', eff: 'monster', price: 0, lv: 1, d: '미유만 쓸 수 있는 별의 기사단 검. 악몽 몬스터에게 특효' },
  // 창
  wlance:   { n: '나무 창', t: 'lance', mt: 3, hit: 90, crit: 0, rng: [1, 1], price: 220 },
  ilance:   { n: '철 창', t: 'lance', mt: 6, hit: 85, crit: 0, rng: [1, 1], price: 500 },
  slance:   { n: '강철 창', t: 'lance', mt: 9, hit: 75, crit: 0, rng: [1, 1], price: 950, lv: 2 },
  aglance:  { n: '은 창', t: 'lance', mt: 13, hit: 80, crit: 0, rng: [1, 1], price: 1900, lv: 3 },
  javelin:  { n: '투창', t: 'lance', mt: 6, hit: 70, crit: 0, rng: [1, 2], price: 700 },
  alance:   { n: '골렘 꿰뚫기', t: 'lance', mt: 8, hit: 75, crit: 0, rng: [1, 1], eff: 'armor', price: 1100, lv: 2 },
  moonlance:{ n: '달빛 창', t: 'lance', mt: 15, hit: 90, crit: 10, rng: [1, 2], own: 'ru', price: 0, d: '루만 쓸 수 있는 창. 멀리 던져도 돌아와요' },
  windlance:{ n: '바람 깃 창', t: 'lance', mt: 12, hit: 95, crit: 5, rng: [1, 1], own: 'nabi', price: 0, d: '나비만 쓸 수 있는 가벼운 창. 수비 +3' , def: 3 },
  // 도끼
  waxe:     { n: '나무 도끼', t: 'axe', mt: 4, hit: 80, crit: 0, rng: [1, 1], price: 240 },
  iaxe:     { n: '철 도끼', t: 'axe', mt: 8, hit: 75, crit: 0, rng: [1, 1], price: 520 },
  saxe:     { n: '강철 도끼', t: 'axe', mt: 11, hit: 65, crit: 0, rng: [1, 1], price: 1000, lv: 2 },
  agaxe:    { n: '은 도끼', t: 'axe', mt: 15, hit: 70, crit: 0, rng: [1, 1], price: 2000, lv: 3 },
  haxe:     { n: '손도끼', t: 'axe', mt: 7, hit: 65, crit: 0, rng: [1, 2], price: 720 },
  bearaxe:  { n: '곰발톱 도끼', t: 'axe', mt: 17, hit: 80, crit: 5, rng: [1, 1], own: 'bori', price: 0, d: '보리만 쓸 수 있는 도끼. 공격하면 HP를 5 회복' , drain: 5 },
  // 활
  wbow:     { n: '나무 활', t: 'bow', mt: 4, hit: 90, crit: 0, rng: [2, 2], eff: 'fly', price: 240 },
  ibow:     { n: '철 활', t: 'bow', mt: 6, hit: 85, crit: 0, rng: [2, 2], eff: 'fly', price: 540 },
  sbow:     { n: '강철 활', t: 'bow', mt: 9, hit: 75, crit: 0, rng: [2, 2], eff: 'fly', price: 1000, lv: 2 },
  agbow:    { n: '은 활', t: 'bow', mt: 13, hit: 80, crit: 0, rng: [2, 2], eff: 'fly', price: 2000, lv: 3 },
  lbow:     { n: '긴 활', t: 'bow', mt: 6, hit: 70, crit: 0, rng: [2, 3], eff: 'fly', price: 1400, lv: 2 },
  starbow:  { n: '별똥별 활', t: 'bow', mt: 14, hit: 90, crit: 15, rng: [2, 3], eff: 'fly', own: 'kongi', price: 0, d: '콩이만 쓸 수 있는 활. 멀리까지 날아가요' },
  // 단검 (1~2칸)
  knife:    { n: '단검', t: 'dagger', mt: 3, hit: 95, crit: 5, rng: [1, 2], price: 400 },
  sknife:   { n: '강철 단검', t: 'dagger', mt: 6, hit: 90, crit: 10, rng: [1, 2], price: 1000, lv: 2 },
  agknife:  { n: '은 단검', t: 'dagger', mt: 10, hit: 90, crit: 10, rng: [1, 2], price: 1900, lv: 3 },
  sunknife: { n: '해바라기 단검', t: 'dagger', mt: 11, hit: 100, crit: 25, rng: [1, 2], own: 'momo', price: 0, d: '모모만 쓸 수 있는 단검. 치명타가 잘 나요' },
  // 마법
  spark:    { n: '불씨', t: 'magic', mt: 4, hit: 90, crit: 0, rng: [1, 2], mag: 1, price: 450 },
  foxfire:  { n: '여우불', t: 'magic', mt: 7, hit: 85, crit: 0, rng: [1, 2], mag: 1, price: 900, lv: 2 },
  blaze:    { n: '불꽃 폭풍', t: 'magic', mt: 11, hit: 75, crit: 0, rng: [1, 2], mag: 1, price: 1900, lv: 3 },
  thunder:  { n: '번개', t: 'magic', mt: 8, hit: 70, crit: 10, rng: [1, 2], mag: 1, price: 1300, lv: 2 },
  meteor:   { n: '별똥 소나기', t: 'magic', mt: 10, hit: 60, crit: 0, rng: [3, 8], mag: 1, uses: 2, price: 3000, lv: 3, d: '아주 멀리 있는 적을 노려요 (한 전투에 2번)' },
  ninetail: { n: '아홉 꼬리 불꽃', t: 'magic', mt: 14, hit: 90, crit: 10, rng: [1, 2], mag: 1, own: 'koko', price: 0, d: '코코만 쓸 수 있는 마법. 마방 +3', res: 3 },
  foxorb:   { n: '여우 구슬', t: 'magic', mt: 13, hit: 90, crit: 10, rng: [1, 3], mag: 1, own: 'ari', price: 0, d: '아리의 여우 구슬. 3칸 밖까지 닿아요' },
  // 빛 (몬스터 특효)
  light:    { n: '빛줄기', t: 'light', mt: 5, hit: 95, crit: 5, rng: [1, 2], mag: 1, eff: 'monster', price: 700 },
  starlight:{ n: '별빛 줄기', t: 'light', mt: 9, hit: 90, crit: 5, rng: [1, 2], mag: 1, eff: 'monster', price: 1800, lv: 3 },
  // 지팡이
  heal:     { n: '회복 지팡이', t: 'staff', heal: 10, rng: [1, 1], price: 400 },
  mend:     { n: '큰 회복 지팡이', t: 'staff', heal: 20, rng: [1, 1], price: 1000, lv: 2 },
  physic:   { n: '먼 회복 지팡이', t: 'staff', heal: 10, rng: [1, 5], uses: 3, price: 1600, lv: 2, d: '멀리 있는 친구를 회복 (한 전투에 3번)' },
  fortify:  { n: '모두 회복 지팡이', t: 'staff', heal: 12, rng: [0, 0], area: 3, uses: 2, price: 2500, lv: 3, d: '3칸 안의 친구 모두 회복 (한 전투에 2번)' },
  moonstaff:{ n: '달 지팡이', t: 'staff', heal: 30, rng: [1, 2], own: 'toto', price: 0, d: '토토만 쓸 수 있는 지팡이. 크게 회복' },
  // 적·몬스터 전용 (타고난 무기)
  slimehit: { n: '몸통 박치기', t: 'beast', mt: 2, hit: 80, crit: 0, rng: [1, 1], npc: 1 },
  fang:     { n: '송곳니', t: 'beast', mt: 5, hit: 85, crit: 5, rng: [1, 1], npc: 1 },
  bigfang:  { n: '날카로운 송곳니', t: 'beast', mt: 9, hit: 85, crit: 10, rng: [1, 1], npc: 1 },
  fist:     { n: '바위 주먹', t: 'beast', mt: 7, hit: 70, crit: 0, rng: [1, 1], npc: 1 },
  bigfist:  { n: '거대 바위 주먹', t: 'beast', mt: 12, hit: 70, crit: 0, rng: [1, 1], npc: 1 },
  curse:    { n: '저주', t: 'magic', mt: 5, hit: 80, crit: 0, rng: [1, 2], mag: 1, npc: 1 },
  bigcurse: { n: '깊은 저주', t: 'magic', mt: 9, hit: 80, crit: 0, rng: [1, 2], mag: 1, npc: 1 },
  breath:   { n: '불꽃 숨결', t: 'magic', mt: 11, hit: 80, crit: 0, rng: [1, 2], mag: 1, npc: 1 },
  claw:     { n: '비룡 발톱', t: 'beast', mt: 12, hit: 80, crit: 5, rng: [1, 1], npc: 1 },
  dream:    { n: '꿈 삼키기', t: 'magic', mt: 10, hit: 85, crit: 0, rng: [1, 2], mag: 1, npc: 1 },
  nightmare:{ n: '악몽의 파도', t: 'magic', mt: 7, hit: 70, crit: 0, rng: [3, 6], mag: 1, npc: 1 },
  // 소모품
  potion:   { n: '회복약', use: 'heal', amt: 10, n0: 3, price: 300, d: 'HP를 10 회복 (3번)' },
  hipotion: { n: '큰 회복약', use: 'heal', amt: 25, n0: 3, price: 900, lv: 2, d: 'HP를 25 회복 (3번)' },
  elixir:   { n: '엘릭서', use: 'heal', amt: 99, n0: 2, price: 2500, lv: 3, d: 'HP를 모두 회복 (2번)' },
  key:      { n: '만능 열쇠', use: 'key', n0: 3, price: 600, d: '옆의 문이나 보물 상자를 열어요 (3번)' },
  seal:     { n: '별의 증표', use: 'promote', n0: 1, price: 4000, lv: 3, d: '레벨 10 이상이면 상급 병종으로 전직해요' },
  b_hp:     { n: '생명의 열매', use: 'boost', st: 'hp', amt: 5, n0: 1, price: 0, d: '최대 HP +5' },
  b_str:    { n: '힘의 사과', use: 'boost', st: 'str', amt: 2, n0: 1, price: 0, d: '힘 +2' },
  b_mag:    { n: '마법 사탕', use: 'boost', st: 'mag', amt: 2, n0: 1, price: 0, d: '마력 +2' },
  b_skl:    { n: '기술의 책', use: 'boost', st: 'skl', amt: 2, n0: 1, price: 0, d: '기술 +2' },
  b_spd:    { n: '바람의 깃털', use: 'boost', st: 'spd', amt: 2, n0: 1, price: 0, d: '속도 +2' },
  b_lck:    { n: '네잎클로버', use: 'boost', st: 'lck', amt: 3, n0: 1, price: 0, d: '행운 +3' },
  b_def:    { n: '단단한 등껍질', use: 'boost', st: 'def', amt: 2, n0: 1, price: 0, d: '수비 +2' },
  b_res:    { n: '달빛 이슬', use: 'boost', st: 'res', amt: 2, n0: 1, price: 0, d: '마방 +2' },
  b_mov:    { n: '날개 신발', use: 'boost', st: 'mov', amt: 1, n0: 1, price: 0, d: '이동 +1' }
};
for (const [id, it] of Object.entries(ITEMS)) it.id = id;
export const WTYPE_N = { sword: '검', lance: '창', axe: '도끼', bow: '활', dagger: '단검', magic: '마법', light: '빛', staff: '지팡이', beast: '몸' };
// 상성: 검 > 도끼 > 창 > 검
export const TRIANGLE = { sword: 'axe', axe: 'lance', lance: 'sword' };
export const isWeapon = (it) => it && it.t && it.t !== 'staff';

// ───────── 병종 ─────────
// mv: 이동 방식, mov: 이동력, w: 쓸 수 있는 무기, up: 상급 병종, pro: 전직 보너스, cap: 능력치 한계, tags: 특효 대상
export const CLASSES = {
  lord:     { n: '견습 기사', mv: 'foot', mov: 5, w: ['sword'], up: 'starlord', skill: 'lead' },
  starlord: { n: '별의 기사', mv: 'foot', mov: 6, w: ['sword', 'lance'], pro: { hp: 4, str: 2, mag: 1, skl: 2, spd: 2, def: 2, res: 2 }, skill: 'lead', tier: 2 },
  cav:      { n: '늑대 기병', mv: 'horse', mov: 7, w: ['lance', 'sword'], up: 'paladin', tags: ['horse'], skill: 'canto' },
  paladin:  { n: '달빛 성기사', mv: 'horse', mov: 8, w: ['lance', 'sword', 'axe'], pro: { hp: 3, str: 2, skl: 1, spd: 1, def: 2, res: 2 }, tags: ['horse'], skill: 'canto', tier: 2 },
  fighter:  { n: '도끼 전사', mv: 'foot', mov: 5, w: ['axe'], up: 'warrior', skill: 'endure' },
  warrior:  { n: '대지의 전사', mv: 'foot', mov: 6, w: ['axe', 'bow'], pro: { hp: 5, str: 3, skl: 2, spd: 1, def: 3, res: 1 }, skill: 'endure', tier: 2 },
  mage:     { n: '여우 마법사', mv: 'foot', mov: 5, w: ['magic'], up: 'sage', skill: 'burn' },
  sage:     { n: '여우불 현자', mv: 'foot', mov: 6, w: ['magic', 'staff'], pro: { hp: 3, mag: 3, skl: 2, spd: 2, def: 1, res: 3 }, skill: 'burn', tier: 2 },
  cleric:   { n: '견습 치유사', mv: 'foot', mov: 5, w: ['staff'], up: 'bishop', skill: 'care' },
  bishop:   { n: '달토끼 사제', mv: 'foot', mov: 6, w: ['staff', 'light'], pro: { hp: 4, mag: 2, skl: 2, spd: 1, def: 2, res: 3 }, skill: 'care', tier: 2 },
  archer:   { n: '강아지 궁수', mv: 'foot', mov: 5, w: ['bow'], up: 'sniper', skill: 'sharp' },
  sniper:   { n: '별똥 저격수', mv: 'foot', mov: 6, w: ['bow'], pro: { hp: 4, str: 2, skl: 3, spd: 2, def: 2, res: 1 }, skill: 'sharp', tier: 2, rng: 1 },
  thief:    { n: '햄스터 도적', mv: 'foot', mov: 7, w: ['dagger'], up: 'ninja', skill: 'steal' },
  ninja:    { n: '그림자 닌자', mv: 'foot', mov: 8, w: ['dagger', 'sword'], pro: { hp: 3, str: 2, skl: 2, spd: 2, def: 1, res: 2 }, skill: 'steal', tier: 2 },
  dancer:   { n: '둔갑 광대', mv: 'foot', mov: 5, w: [], up: 'trickster', skill: 'dance' },
  trickster:{ n: '둔갑 대가', mv: 'foot', mov: 6, w: ['magic'], pro: { hp: 4, mag: 3, skl: 1, spd: 2, def: 2, res: 2 }, skill: 'dance', tier: 2 },
  flier:    { n: '날개 기사', mv: 'fly', mov: 7, w: ['lance'], up: 'skyknight', tags: ['fly'], skill: 'evade' },
  skyknight:{ n: '하늘 기사', mv: 'fly', mov: 8, w: ['lance', 'sword'], pro: { hp: 4, str: 2, skl: 2, spd: 2, def: 2, res: 2 }, tags: ['fly'], skill: 'evade', tier: 2 },
  gumiho:   { n: '구미호', mv: 'foot', mov: 6, w: ['magic', 'staff'], skill: 'charm', tier: 2 },
  // 적
  e_slime:  { n: '꿈 슬라임', mv: 'foot', mov: 4, w: ['beast'], tags: ['monster'], foe: 1 },
  e_sword:  { n: '그림자 검사', mv: 'foot', mov: 5, w: ['sword'], foe: 1 },
  e_lance:  { n: '그림자 창병', mv: 'foot', mov: 5, w: ['lance'], foe: 1 },
  e_axe:    { n: '그림자 도끼병', mv: 'foot', mov: 5, w: ['axe'], foe: 1 },
  e_bow:    { n: '그림자 궁수', mv: 'foot', mov: 5, w: ['bow'], foe: 1 },
  e_mage:   { n: '악몽 마법사', mv: 'foot', mov: 5, w: ['magic'], foe: 1 },
  e_priest: { n: '악몽 사제', mv: 'foot', mov: 5, w: ['staff', 'magic'], foe: 1 },
  e_cav:    { n: '악몽 기병', mv: 'horse', mov: 7, w: ['lance', 'sword'], tags: ['horse'], foe: 1 },
  e_bat:    { n: '꿈박쥐', mv: 'fly', mov: 6, w: ['beast'], tags: ['fly', 'monster'], foe: 1 },
  e_wolf:   { n: '악몽 늑대', mv: 'foot', mov: 6, w: ['beast'], tags: ['monster'], foe: 1 },
  e_golem:  { n: '돌 골렘', mv: 'armor', mov: 4, w: ['beast'], tags: ['armor', 'monster'], foe: 1 },
  e_knight: { n: '악몽 중장기사', mv: 'armor', mov: 4, w: ['lance', 'sword'], tags: ['armor'], foe: 1 },
  e_thief:  { n: '그림자 도둑', mv: 'foot', mov: 6, w: ['dagger'], foe: 1 },
  e_ghost:  { n: '장난 유령', mv: 'fly', mov: 5, w: ['magic'], tags: ['monster'], foe: 1 },
  e_dragon: { n: '악몽 비룡', mv: 'fly', mov: 7, w: ['beast', 'magic'], tags: ['fly', 'monster'], foe: 1 },
  e_baku:   { n: '꿈먹는 왕', mv: 'foot', mov: 0, w: ['magic'], tags: ['monster'], foe: 1 },
  e_ari:    { n: '홀린 구미호', mv: 'foot', mov: 6, w: ['magic'], foe: 1 },
  // 함께 싸우는 이 (초록)
  villager: { n: '마을 사람', mv: 'foot', mov: 5, w: [], foe: 0 },
  e_rival:  { n: '은빛 기사', mv: 'horse', mov: 7, w: ['lance', 'sword'], tags: ['horse'], foe: 1 }
};
for (const [id, c] of Object.entries(CLASSES)) c.id = id;

// 병종 특기
export const SKILLS = {
  lead:   { n: '리더십', d: '2칸 안의 친구들 명중·회피 +10' },
  canto:  { n: '다시 달리기', d: '행동한 뒤 남은 만큼 더 움직일 수 있어요' },
  endure: { n: '버티기', d: '한 전투에 한 번, 쓰러질 피해를 받아도 HP 1로 버텨요' },
  burn:   { n: '여우불 장난', d: '숲·풀밭·꽃밭 위의 적에게 마법 피해 +3' },
  care:   { n: '보살핌', d: '회복량 +5, 턴 시작에 옆 친구 HP 5 회복' },
  sharp:  { n: '킁킁 조준', d: '명중 +15, 치명 +5' },
  steal:  { n: '살금살금', d: '문과 상자를 열쇠 없이 열고, 속도가 느린 적의 물건을 훔쳐요' },
  dance:  { n: '둔갑 춤', d: '옆 친구를 한 번 더 움직이게 해요' },
  evade:  { n: '바람 타기', d: '회피 +15' },
  charm:  { n: '홀리기', d: '공격할 때 적 명중 -20' },
  boss:   { n: '대장', d: '이 전투의 우두머리' },
  regen:  { n: '악몽 재생', d: '턴 시작에 HP 5 회복' }
};

// ───────── 친구 (플레이어 부대) ─────────
// base: 합류할 때 능력치, g: 성장률(%), lv: 합류 레벨, items: 처음 가진 물건
const NABI = { animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' };
const ARI = { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' };
export const FRIENDS = {
  miyu:  { n: '미유', ch: PALETTES.cat, cls: 'lord', lv: 1, base: { hp: 21, str: 6, mag: 1, skl: 7, spd: 8, lck: 7, def: 5, res: 3 }, g: { hp: 80, str: 50, mag: 10, skl: 50, spd: 50, lck: 55, def: 35, res: 30 }, items: ['isword', 'potion'], lordUnit: 1, tag: '별의 기사단 단장' },
  kongi: { n: '콩이', ch: PALETTES.dog, cls: 'archer', lv: 1, base: { hp: 17, str: 5, mag: 0, skl: 7, spd: 6, lck: 5, def: 3, res: 1 }, g: { hp: 65, str: 45, mag: 5, skl: 55, spd: 45, lck: 45, def: 25, res: 15 }, items: ['ibow'], tag: '킁킁 궁수' },
  toto:  { n: '토토', ch: PALETTES.rabbit, cls: 'cleric', lv: 1, base: { hp: 16, str: 0, mag: 5, skl: 4, spd: 6, lck: 8, def: 1, res: 6 }, g: { hp: 50, str: 5, mag: 55, skl: 35, spd: 45, lck: 55, def: 15, res: 55 }, items: ['heal', 'potion'], tag: '다정한 치유사' },
  bori:  { n: '보리', ch: PALETTES.bear, cls: 'fighter', lv: 2, base: { hp: 27, str: 8, mag: 0, skl: 3, spd: 4, lck: 3, def: 5, res: 0 }, g: { hp: 90, str: 55, mag: 0, skl: 35, spd: 30, lck: 30, def: 40, res: 10 }, items: ['iaxe', 'haxe'], tag: '느긋한 힘쟁이' },
  koko:  { n: '코코', ch: PALETTES.fox, cls: 'mage', lv: 3, base: { hp: 17, str: 1, mag: 8, skl: 6, spd: 8, lck: 5, def: 2, res: 5 }, g: { hp: 50, str: 5, mag: 60, skl: 45, spd: 55, lck: 40, def: 15, res: 40 }, items: ['spark', 'potion'], tag: '장난꾸러기 마법사' },
  ru:    { n: '루', ch: PALETTES.wolf, cls: 'cav', lv: 5, base: { hp: 25, str: 8, mag: 0, skl: 8, spd: 9, lck: 5, def: 7, res: 2 }, g: { hp: 70, str: 45, mag: 5, skl: 45, spd: 45, lck: 30, def: 30, res: 20 }, items: ['ilance', 'isword'], tag: '달밤의 기병' },
  momo:  { n: '모모', ch: PALETTES.hamster, cls: 'thief', lv: 4, base: { hp: 19, str: 4, mag: 1, skl: 8, spd: 11, lck: 10, def: 3, res: 2 }, g: { hp: 55, str: 35, mag: 10, skl: 55, spd: 65, lck: 60, def: 20, res: 25 }, items: ['knife', 'potion'], tag: '먹보 도적' },
  nabi:  { n: '나비', ch: NABI, cls: 'flier', lv: 6, base: { hp: 21, str: 6, mag: 2, skl: 9, spd: 12, lck: 7, def: 4, res: 7 }, g: { hp: 55, str: 35, mag: 15, skl: 50, spd: 60, lck: 45, def: 15, res: 45 }, items: ['ilance', 'javelin'], tag: '귀 밝은 날개 기사' },
  poko:  { n: '포코', ch: PALETTES.tanuki, cls: 'dancer', lv: 5, base: { hp: 19, str: 2, mag: 4, skl: 6, spd: 10, lck: 11, def: 3, res: 4 }, g: { hp: 55, str: 20, mag: 35, skl: 40, spd: 55, lck: 65, def: 20, res: 35 }, items: ['potion'], tag: '둔갑 광대' },
  ari:   { n: '아리', ch: ARI, cls: 'gumiho', lv: 8, base: { hp: 33, str: 3, mag: 17, skl: 14, spd: 16, lck: 12, def: 9, res: 15 }, g: { hp: 55, str: 10, mag: 55, skl: 40, spd: 45, lck: 35, def: 20, res: 45 }, items: ['foxorb', 'heal'], tag: '천 년 묵은 구미호' }
};
export const ORDER = ['miyu', 'kongi', 'toto', 'bori', 'koko', 'ru', 'momo', 'nabi', 'poko', 'ari'];
export const CAP = { 1: { hp: 45, def: 22, res: 22, other: 22 }, 2: { hp: 60, def: 30, res: 30, other: 30 } };

// ───────── 적 병종 기본값 ─────────
// base는 레벨 1 능력치, g는 레벨마다 더해지는 성장률(%). w: 레벨대별 기본 무기 [~5, ~12, 13~]
export const FOES = {
  e_slime:  { base: { hp: 14, str: 3, mag: 0, skl: 1, spd: 2, lck: 0, def: 1, res: 1 }, g: { hp: 60, str: 30, mag: 0, skl: 20, spd: 20, lck: 10, def: 20, res: 15 }, w: [['slimehit'], ['slimehit'], ['fang']] },
  e_sword:  { base: { hp: 16, str: 4, mag: 0, skl: 5, spd: 5, lck: 2, def: 3, res: 1 }, g: { hp: 70, str: 40, mag: 0, skl: 45, spd: 45, lck: 25, def: 25, res: 15 }, w: [['isword'], ['ssword'], ['agsword']] },
  e_lance:  { base: { hp: 17, str: 5, mag: 0, skl: 4, spd: 4, lck: 1, def: 4, res: 1 }, g: { hp: 75, str: 45, mag: 0, skl: 40, spd: 35, lck: 20, def: 30, res: 15 }, w: [['ilance'], ['slance'], ['aglance']] },
  e_axe:    { base: { hp: 20, str: 6, mag: 0, skl: 2, spd: 3, lck: 1, def: 3, res: 0 }, g: { hp: 85, str: 50, mag: 0, skl: 30, spd: 30, lck: 15, def: 25, res: 10 }, w: [['iaxe'], ['saxe'], ['agaxe']] },
  e_bow:    { base: { hp: 15, str: 4, mag: 0, skl: 5, spd: 4, lck: 1, def: 2, res: 1 }, g: { hp: 65, str: 40, mag: 0, skl: 45, spd: 35, lck: 20, def: 20, res: 15 }, w: [['ibow'], ['sbow'], ['agbow']] },
  e_mage:   { base: { hp: 14, str: 0, mag: 5, skl: 4, spd: 4, lck: 1, def: 1, res: 4 }, g: { hp: 55, str: 0, mag: 45, skl: 40, spd: 40, lck: 20, def: 15, res: 35 }, w: [['spark'], ['foxfire'], ['blaze']] },
  e_priest: { base: { hp: 13, str: 0, mag: 4, skl: 3, spd: 4, lck: 2, def: 1, res: 5 }, g: { hp: 50, str: 0, mag: 40, skl: 35, spd: 35, lck: 25, def: 15, res: 40 }, w: [['heal'], ['mend', 'spark'], ['mend', 'foxfire']] },
  e_cav:    { base: { hp: 19, str: 5, mag: 0, skl: 4, spd: 5, lck: 1, def: 4, res: 1 }, g: { hp: 70, str: 40, mag: 0, skl: 40, spd: 40, lck: 20, def: 30, res: 15 }, w: [['ilance'], ['slance'], ['aglance']] },
  e_bat:    { base: { hp: 14, str: 4, mag: 0, skl: 4, spd: 7, lck: 2, def: 2, res: 2 }, g: { hp: 60, str: 35, mag: 0, skl: 40, spd: 50, lck: 20, def: 20, res: 20 }, w: [['fang'], ['fang'], ['bigfang']] },
  e_wolf:   { base: { hp: 17, str: 5, mag: 0, skl: 5, spd: 7, lck: 2, def: 2, res: 0 }, g: { hp: 70, str: 45, mag: 0, skl: 40, spd: 50, lck: 20, def: 20, res: 10 }, w: [['fang'], ['bigfang'], ['bigfang']] },
  e_golem:  { base: { hp: 24, str: 7, mag: 0, skl: 2, spd: 1, lck: 0, def: 9, res: 0 }, g: { hp: 90, str: 50, mag: 0, skl: 25, spd: 15, lck: 5, def: 45, res: 5 }, w: [['fist'], ['fist'], ['bigfist']] },
  e_knight: { base: { hp: 22, str: 7, mag: 0, skl: 4, spd: 2, lck: 1, def: 9, res: 1 }, g: { hp: 85, str: 45, mag: 0, skl: 35, spd: 20, lck: 15, def: 45, res: 10 }, w: [['ilance'], ['slance'], ['aglance']] },
  e_thief:  { base: { hp: 15, str: 3, mag: 0, skl: 6, spd: 8, lck: 4, def: 2, res: 1 }, g: { hp: 55, str: 30, mag: 0, skl: 50, spd: 60, lck: 35, def: 15, res: 20 }, w: [['knife'], ['sknife'], ['agknife']] },
  e_ghost:  { base: { hp: 15, str: 0, mag: 5, skl: 4, spd: 6, lck: 3, def: 1, res: 6 }, g: { hp: 55, str: 0, mag: 45, skl: 35, spd: 45, lck: 25, def: 10, res: 45 }, w: [['curse'], ['curse'], ['bigcurse']] },
  e_dragon: { base: { hp: 28, str: 9, mag: 4, skl: 5, spd: 5, lck: 1, def: 8, res: 3 }, g: { hp: 90, str: 50, mag: 20, skl: 35, spd: 30, lck: 15, def: 40, res: 20 }, w: [['claw'], ['claw', 'breath'], ['claw', 'breath']] },
  e_ari:    { base: { hp: 30, str: 3, mag: 14, skl: 12, spd: 14, lck: 10, def: 7, res: 12 }, g: { hp: 55, str: 10, mag: 55, skl: 40, spd: 45, lck: 35, def: 20, res: 45 }, w: [['foxorb'], ['foxorb'], ['foxorb']] },
  e_rival:  { base: { hp: 22, str: 7, mag: 0, skl: 7, spd: 8, lck: 4, def: 6, res: 3 }, g: { hp: 75, str: 50, mag: 0, skl: 50, spd: 50, lck: 30, def: 35, res: 25 }, w: [['slance', 'ssword'], ['aglance', 'agsword'], ['aglance', 'agsword']] },
  e_baku:   { base: { hp: 60, str: 10, mag: 18, skl: 14, spd: 10, lck: 10, def: 9, res: 11 }, g: { hp: 100, str: 30, mag: 50, skl: 40, spd: 40, lck: 30, def: 30, res: 30 }, w: [['dream', 'nightmare'], ['dream', 'nightmare'], ['dream', 'nightmare']] },
  villager: { base: { hp: 14, str: 1, mag: 0, skl: 1, spd: 3, lck: 5, def: 1, res: 1 }, g: { hp: 50, str: 10, mag: 0, skl: 10, spd: 20, lck: 30, def: 10, res: 10 }, w: [[], [], []] }
};

// 상점: 장마다 물건이 늘어남 (lv: 1 처음부터, 2 = 6장부터, 3 = 11장부터)
export const SHOP = ['wsword', 'isword', 'ssword', 'agsword', 'ksword', 'hsword', 'wind', 'wlance', 'ilance', 'slance', 'aglance', 'javelin', 'alance', 'waxe', 'iaxe', 'saxe', 'agaxe', 'haxe', 'wbow', 'ibow', 'sbow', 'agbow', 'lbow', 'knife', 'sknife', 'agknife', 'spark', 'foxfire', 'thunder', 'blaze', 'meteor', 'light', 'starlight', 'heal', 'mend', 'physic', 'fortify', 'potion', 'hipotion', 'elixir', 'key', 'seal'];

// 지원 (친구끼리 가까이 있으면 쌓임): 짝과 등급마다 필요한 점수
export const SUPPORT_PAIRS = [['miyu', 'ru'], ['miyu', 'koko'], ['koko', 'ari'], ['bori', 'toto'], ['kongi', 'momo'], ['poko', 'koko'], ['nabi', 'ru'], ['toto', 'momo'], ['miyu', 'kongi'], ['bori', 'poko'], ['nabi', 'kongi'], ['toto', 'ari']];
export const SUPPORT_RANK = [0, 12, 30, 55]; // C, B, A
export const RANK_N = ['', 'C', 'B', 'A'];
