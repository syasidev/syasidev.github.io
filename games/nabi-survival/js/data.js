// 게임 데이터: 아이템, 장소, 가구(상자), 제작법.
// 새 아이템은 ITEMS에 한 줄 추가하면 루팅에 자동으로 섞인다.

export const RARITY = [
  { name: '일반', color: '#a4adb8' },
  { name: '고급', color: '#62c37a' },
  { name: '희귀', color: '#58a6ff' },
  { name: '전설', color: '#f2a33a' }
];

// 기본 등급 확률 (가중치)
export const RARITY_WEIGHT = [62, 27, 9, 2];

export const CAT_NAME = {
  melee: '근접 무기', gun: '총기', ammo: '탄약', food: '음식', med: '의약품',
  mat: '재료', gear: '장비', throw: '던지기'
};

export const SLOT_NAME = { hand: '손', bag: '가방', shoes: '신발', body: '옷', acc: '장신구' };

/*
 * cat: 루팅 분류
 * r: 등급 (0 일반 ~ 3 전설)
 * stack: 한 칸에 겹치는 최대 개수 (없으면 1)
 * bias: 장소별 가중치 (예: {police: 3})
 * 근접: dmg, dur(내구도), reach(칸), cd(초), kb(밀치기)
 * 총: dmg, ammo, mag, cd, reload, noise(소리 칸), pellets, spread
 * 장비: slot, 효과(speed, armor, infRes, vision, search, silence, luck, bag, travel)
 */
export const ITEMS = {
  // 근접 무기
  stick:    { name: '나무 막대기', icon: '🪵', cat: 'melee', r: 0, dmg: 10, dur: 30, reach: 1.15, cd: 0.45, kb: 0.35, desc: '없는 것보단 낫다.' },
  knife:    { name: '식칼', icon: '🔪', cat: 'melee', r: 0, dmg: 13, dur: 25, reach: 0.95, cd: 0.3, kb: 0.15, desc: '빠르게 찌른다. 사거리가 짧다.' },
  pipe:     { name: '쇠파이프', icon: '🔩', cat: 'melee', r: 1, dmg: 16, dur: 55, reach: 1.25, cd: 0.5, kb: 0.4, desc: '튼튼하고 무난하다.' },
  bat:      { name: '야구 방망이', icon: '🏏', cat: 'melee', r: 1, dmg: 18, dur: 40, reach: 1.3, cd: 0.55, kb: 0.7, bias: { school: 2.5 }, desc: '멀리 밀쳐낸다. 못을 박을 수 있다.' },
  crowbar:  { name: '쇠지렛대', icon: '🪛', cat: 'melee', r: 1, dmg: 17, dur: 75, reach: 1.15, cd: 0.5, kb: 0.4, bias: { gas: 2 }, desc: '거의 부서지지 않는다.' },
  spear:    { name: '식칼 창', icon: '🗡️', cat: 'melee', r: 1, dmg: 17, dur: 30, reach: 1.75, cd: 0.5, kb: 0.3, craftOnly: true, desc: '막대기에 식칼을 묶었다. 멀리서 찌른다.' },
  nailbat:  { name: '못 박힌 방망이', icon: '🏏', cat: 'melee', r: 2, dmg: 27, dur: 40, reach: 1.3, cd: 0.55, kb: 0.7, craftOnly: true, desc: '아프다. 아주 많이.' },
  machete:  { name: '마체테', icon: '🔪', cat: 'melee', r: 2, dmg: 24, dur: 60, reach: 1.25, cd: 0.4, kb: 0.35, desc: '가볍고 날카롭다.' },
  axe:      { name: '소방 도끼', icon: '🪓', cat: 'melee', r: 2, dmg: 36, dur: 45, reach: 1.3, cd: 0.75, kb: 0.6, bias: { hospital: 1.5, school: 1.5 }, desc: '한 방이 무겁다. 휘두르기는 느리다.' },
  katana:   { name: '일본도', icon: '⚔️', cat: 'melee', r: 3, dmg: 40, dur: 90, reach: 1.45, cd: 0.42, kb: 0.4, desc: '누군가 집에 장식해 둔 진짜였다.' },

  // 총기
  pistol:   { name: '권총', icon: '🔫', cat: 'gun', r: 2, dmg: 42, ammo: 'ammo9', mag: 8, cd: 0.32, reload: 1.3, noise: 16, pellets: 1, spread: 0.04, bias: { police: 4 }, desc: '9mm 탄을 쓴다. 총소리가 멀리 퍼진다.' },
  shotgun:  { name: '산탄총', icon: '🔫', cat: 'gun', r: 3, dmg: 16, ammo: 'shell', mag: 4, cd: 0.8, reload: 2.2, noise: 22, pellets: 7, spread: 0.32, bias: { police: 4 }, desc: '가까이서 쏘면 무엇이든 쓰러진다. 아주 시끄럽다.' },

  // 탄약
  ammo9:    { name: '9mm 탄', icon: '🟡', cat: 'ammo', r: 1, stack: 48, bias: { police: 3 }, desc: '권총 탄약.' },
  shell:    { name: '산탄', icon: '🔴', cat: 'ammo', r: 2, stack: 24, bias: { police: 3 }, desc: '산탄총 탄약.' },

  // 음식 (food: 배고픔 회복)
  snack:    { name: '과자', icon: '🍪', cat: 'food', r: 0, stack: 5, food: 10, desc: '배고픔 +10' },
  choco:    { name: '초코바', icon: '🍫', cat: 'food', r: 0, stack: 5, food: 15, desc: '배고픔 +15' },
  bread:    { name: '딱딱한 빵', icon: '🍞', cat: 'food', r: 0, stack: 5, food: 18, desc: '배고픔 +18' },
  ramen:    { name: '컵라면', icon: '🍜', cat: 'food', r: 0, stack: 5, food: 22, desc: '물 없이 부숴 먹는다. 배고픔 +22' },
  can:      { name: '통조림', icon: '🥫', cat: 'food', r: 0, stack: 5, food: 30, desc: '배고픔 +30' },
  lunch:    { name: '편의점 도시락', icon: '🍱', cat: 'food', r: 1, stack: 3, food: 42, desc: '배고픔 +42' },
  mre:      { name: '전투식량', icon: '🎒', cat: 'food', r: 2, stack: 3, food: 65, heal: 10, bias: { police: 3 }, desc: '배고픔 +65, 체력 +10' },
  tuna:     { name: '참치캔', icon: '🐟', cat: 'food', r: 1, stack: 5, food: 28, heal: 5, desc: '고양이의 행복. 배고픔 +28, 체력 +5' },

  // 의약품
  bandage:  { name: '붕대', icon: '🩹', cat: 'med', r: 0, stack: 5, heal: 15, desc: '체력 +15' },
  painkill: { name: '진통제', icon: '💊', cat: 'med', r: 0, stack: 5, heal: 10, desc: '체력 +10' },
  firstaid: { name: '구급상자', icon: '🧰', cat: 'med', r: 1, stack: 2, heal: 45, desc: '체력 +45' },
  antibio:  { name: '항생제', icon: '💉', cat: 'med', r: 1, stack: 5, cure: 25, desc: '감염도 -25' },
  vaccine:  { name: '실험용 백신', icon: '🧪', cat: 'med', r: 3, stack: 2, cure: 70, heal: 20, bias: { hospital: 3 }, desc: '감염도 -70, 체력 +20' },

  // 재료
  cloth:    { name: '천 조각', icon: '🧶', cat: 'mat', r: 0, stack: 10, desc: '붕대를 만들 수 있다.' },
  tape:     { name: '테이프', icon: '📼', cat: 'mat', r: 0, stack: 5, desc: '무기를 고치거나 묶는 데 쓴다.' },
  nails:    { name: '못', icon: '📌', cat: 'mat', r: 0, stack: 20, desc: '방망이에 박으면 좋다.' },
  scrap:    { name: '고철', icon: '⚙️', cat: 'mat', r: 0, stack: 10, desc: '알람 장치를 만들 수 있다.' },

  // 던지기 (소리로 좀비를 유인)
  bottle:   { name: '빈 병', icon: '🍾', cat: 'throw', r: 0, stack: 5, noise: 11, desc: '던지면 깨지는 소리로 좀비를 끌어들인다.' },
  alarm:    { name: '알람 장치', icon: '⏰', cat: 'throw', r: 1, stack: 3, noise: 10, ring: 7, desc: '던진 곳에서 7초 동안 울린다.' },

  // 장비 (가지고만 있어도 효과: 장착해야 함)
  schoolbag:{ name: '책가방', icon: '🎒', cat: 'gear', slot: 'bag', r: 1, bag: 3, bias: { school: 4 }, desc: '가방 칸 +3' },
  backpack: { name: '등산 배낭', icon: '🎒', cat: 'gear', slot: 'bag', r: 2, bag: 6, desc: '가방 칸 +6' },
  milbag:   { name: '군용 배낭', icon: '🎒', cat: 'gear', slot: 'bag', r: 3, bag: 10, bias: { police: 3 }, desc: '가방 칸 +10' },
  sneakers: { name: '운동화', icon: '👟', cat: 'gear', slot: 'shoes', r: 1, speed: 0.12, bias: { school: 2 }, desc: '이동 속도 +12%' },
  runners:  { name: '러닝화', icon: '👟', cat: 'gear', slot: 'shoes', r: 2, speed: 0.2, desc: '이동 속도 +20%' },
  boots:    { name: '등산화', icon: '🥾', cat: 'gear', slot: 'shoes', r: 2, speed: 0.06, travel: 0.4, desc: '이동 속도 +6%, 장소 이동 배고픔 -40%' },
  padding:  { name: '두꺼운 패딩', icon: '🧥', cat: 'gear', slot: 'body', r: 1, infRes: 0.35, armor: 0.1, desc: '물렸을 때 감염 -35%, 받는 피해 -10%' },
  riot:     { name: '진압복', icon: '🦺', cat: 'gear', slot: 'body', r: 2, armor: 0.3, infRes: 0.3, bias: { police: 4 }, desc: '받는 피해 -30%, 감염 -30%' },
  hazmat:   { name: '방호복', icon: '🥼', cat: 'gear', slot: 'body', r: 3, armor: 0.15, infRes: 0.75, bias: { hospital: 4 }, desc: '감염 -75%, 받는 피해 -15%' },
  flashlight:{ name: '손전등', icon: '🔦', cat: 'gear', slot: 'acc', r: 1, vision: 0.3, desc: '시야 +30%' },
  gloves:   { name: '작업 장갑', icon: '🧤', cat: 'gear', slot: 'acc', r: 1, search: 0.5, bias: { gas: 2 }, desc: '뒤지는 속도 2배' },
  silencer: { name: '소음기', icon: '🔇', cat: 'gear', slot: 'acc', r: 2, silence: 0.6, bias: { police: 2 }, desc: '총소리 -60%' },
  bell:     { name: '방울 없는 목걸이', icon: '📿', cat: 'gear', slot: 'acc', r: 2, quiet: 0.5, desc: '달릴 때 나는 소리 -50%' },
  charm:    { name: '행운의 고양이 부적', icon: '🐈', cat: 'gear', slot: 'acc', r: 3, luck: 1, desc: '다음 장소부터 좋은 아이템이 더 자주 나온다.' }
};

// 제작법. use: 장착 중인 근접 무기에 적용하는 특수 제작
export const RECIPES = [
  { id: 'bandage', out: 'bandage', n: 1, need: { cloth: 2 }, desc: '천 조각 2개로 붕대 1개' },
  { id: 'nailbat', out: 'nailbat', n: 1, need: { bat: 1, nails: 3 }, desc: '야구 방망이 + 못 3개' },
  { id: 'spear', out: 'spear', n: 1, need: { stick: 1, knife: 1, tape: 1 }, desc: '나무 막대기 + 식칼 + 테이프' },
  { id: 'alarm', out: 'alarm', n: 1, need: { scrap: 2, tape: 1 }, desc: '고철 2개 + 테이프' },
  { id: 'repair', out: null, need: { tape: 1 }, repair: 0.5, desc: '손에 든 근접 무기 내구도 +50% (테이프 1개)' }
];

/*
 * 장소. size: [가로, 세로] 칸
 * bias: 루팅 분류 가중치 배수
 * zombies: [최소, 최대] (위험도와 날짜에 따라 늘어남)
 */
export const PLACES = {
  village:  { name: '주택가', icon: '🏘️', size: [62, 46], bias: { food: 1.3, mat: 1.3, gear: 1.1 }, zombies: [7, 11], hint: '음식과 생활용품' },
  mart:     { name: '마트', icon: '🛒', size: [58, 46], bias: { food: 2.4, throw: 1.4 }, zombies: [10, 14], hint: '음식이 아주 많다' },
  school:   { name: '학교', icon: '🏫', size: [66, 48], bias: { gear: 1.5, mat: 1.1, melee: 1.2 }, zombies: [11, 16], hint: '가방과 장비' },
  hospital: { name: '병원', icon: '🏥', size: [62, 46], bias: { med: 2.8 }, zombies: [12, 17], hint: '의약품이 아주 많다' },
  police:   { name: '경찰서', icon: '🚓', size: [58, 44], bias: { gun: 2, ammo: 2, gear: 1.3 }, zombies: [12, 17], hint: '총과 탄약, 방어구' },
  gas:      { name: '주유소', icon: '⛽', size: [50, 38], bias: { food: 1.2, mat: 1.6, melee: 1.2 }, zombies: [3, 6], hint: '조용하다. 재료와 간식' }
};

/*
 * 상자(뒤질 수 있는 가구). loot: 분류 가중치
 * fill: 뭔가 들어 있을 확률, n: 들어 있을 때 [최소, 최대] 아이템 수 (최대는 드물게)
 * tall: 키가 커서 시야를 가린다
 */
export const CONTAINERS = {
  fridge:    { name: '냉장고', loot: { food: 10, med: 0.3 }, fill: 0.45, n: [1, 2], tall: true },
  shelf:     { name: '진열대', loot: { food: 7, mat: 1, throw: 1.2, med: 0.8, gear: 0.3 }, fill: 0.3, n: [1, 2], tall: true },
  cabinet:   { name: '수납장', loot: { mat: 4, med: 1.5, food: 1, throw: 1, melee: 0.8, gear: 0.5 }, fill: 0.4, n: [1, 2] },
  wardrobe:  { name: '옷장', loot: { gear: 5, mat: 2.5, food: 0.3 }, fill: 0.4, n: [1, 2], tall: true },
  desk:      { name: '책상', loot: { mat: 2, food: 1.2, med: 1, gear: 0.6, throw: 0.8, ammo: 0.2 }, fill: 0.35, n: [1, 2] },
  locker:    { name: '사물함', loot: { gear: 3, food: 2, melee: 1.5, mat: 1, med: 0.5 }, fill: 0.35, n: [1, 2], tall: true },
  medcab:    { name: '약장', loot: { med: 10, gear: 0.2 }, fill: 0.5, n: [1, 2], tall: true },
  toolbox:   { name: '공구함', loot: { melee: 4, mat: 5, gear: 0.8 }, fill: 0.6, n: [1, 2] },
  gunlocker: { name: '무기 보관함', loot: { gun: 3, ammo: 7, gear: 2, melee: 1 }, fill: 0.85, n: [1, 2], tall: true },
  car:       { name: '버려진 차', loot: { mat: 3, melee: 1, food: 1.2, ammo: 0.5, throw: 1, gear: 0.5 }, fill: 0.35, n: [1, 2] },
  trash:     { name: '쓰레기통', loot: { mat: 3, food: 1, throw: 2.5 }, fill: 0.3, n: [1, 2] },
  counter:   { name: '계산대', loot: { food: 2, gear: 0.8, mat: 1, ammo: 0.3, throw: 0.5 }, fill: 0.4, n: [1, 2] },
  pile:      { name: '내려놓은 물건', loot: {}, fill: 0, n: [0, 0], ground: true }
};
