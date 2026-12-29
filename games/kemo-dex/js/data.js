// 케모미미 꿈요정 도감: 속성·상성·기술·꿈요정·개성·아이템 표 (노드에서도 돌아감)

// ───────── 속성 8개 + 무속성 ─────────
export const TYPES = {
  no: { n: '무속성', c: '#b8b0c8' },
  fl: { n: '꽃', c: '#7fd36a' },
  wa: { n: '물', c: '#5fb3f0' },
  fi: { n: '불', c: '#ff8a4a' },
  wi: { n: '바람', c: '#9fe3d0' },
  ea: { n: '땅', c: '#c9a06a' },
  st: { n: '별', c: '#ffd27a' },
  dr: { n: '꿈', c: '#d79cff' },
  sh: { n: '그림자', c: '#7a6aa8' }
};
export const TYPE_LIST = ['fl', 'wa', 'fi', 'wi', 'ea', 'st', 'dr', 'sh'];

// 공격 속성 → { 방어 속성: 배율 }. 적히지 않은 건 1배
export const CHART = {
  fl: { wa: 2, ea: 2, fi: 0.5, wi: 0.5, fl: 0.5 },
  wa: { fi: 2, ea: 2, wa: 0.5, fl: 0.5 },
  fi: { fl: 2, sh: 2, wa: 0.5, ea: 0.5, fi: 0.5 },
  wi: { fl: 2, dr: 2, ea: 0.5, st: 0.5 },
  ea: { fi: 2, st: 2, fl: 0.5, wi: 0.5 },
  st: { wi: 2, sh: 2, ea: 0.5, st: 0.5 },
  dr: { st: 2, ea: 2, sh: 0.5, dr: 0.5 },
  sh: { dr: 2, wa: 2, fi: 0.5, st: 0.5, sh: 0.5 },
  no: {}
};
export function typeMul(atk, defTypes) {
  let m = 1;
  for (const d of defTypes) m *= (CHART[atk] && CHART[atk][d]) || 1;
  return m;
}

// ───────── 능력치 ─────────
export const STATS = ['hp', 'atk', 'def', 'mag', 'res', 'spd'];
export const STAT_N = { hp: '체력', atk: '힘', def: '방어', mag: '마력', res: '마방', spd: '속도' };

// 개성: [이름, 오르는 능력, 내리는 능력] (10%씩)
export const NATURES = [
  ['씩씩함', 'atk', 'def'], ['고집쟁이', 'atk', 'mag'], ['개구쟁이', 'atk', 'res'], ['용감함', 'atk', 'spd'],
  ['얌전함', 'mag', 'atk'], ['의젓함', 'mag', 'def'], ['덜렁이', 'mag', 'res'], ['느긋함', 'mag', 'spd'],
  ['차분함', 'res', 'atk'], ['온순함', 'res', 'def'], ['새침함', 'res', 'mag'], ['대담함', 'def', 'atk'],
  ['장난꾸러기', 'def', 'mag'], ['명랑함', 'spd', 'mag'], ['겁쟁이', 'spd', 'atk'], ['성급함', 'spd', 'def'],
  ['수줍음', null, null], ['성실함', null, null], ['변덕쟁이', null, null], ['다정함', null, null]
];

// ───────── 상태 이상 ─────────
export const STATUS = {
  slp: { n: '잠', c: '#8fa0d8' },
  psn: { n: '독', c: '#b06ad0' },
  brn: { n: '화상', c: '#ff7b4a' },
  par: { n: '마비', c: '#e8d44a' }
};

// ───────── 기술 ─────────
// [이름, 속성, 종류 p(물리)/m(마법)/s(변화), 위력, 명중(0=반드시 맞음), PP, 효과]
// 효과: s:'brn',sc:확률(상대 상태) / me:{atk:+1} 나 / th:{def:-1},tc:확률 상대 / heal:비율 / drain:비율 / pri:우선 / rec:반동 / crit:1 급소 잘 맞음
//       cnf:확률(혼란) / multi:[2,5] / fixed:'lv' / needSlp / slpX2(잠든 상대 2배) / rest / cure
const M = (n, t, c, p, a, pp, fx = {}) => ({ n, t, c, p, a, pp, ...fx });
export const MOVES = {
  // 무속성
  tackle: M('몸통박치기', 'no', 'p', 40, 100, 35),
  pound: M('콩콩 두드리기', 'no', 'p', 40, 100, 35),
  growl: M('으르렁', 'no', 's', 0, 100, 40, { th: { atk: -1 } }),
  tailwhip: M('꼬리 살랑', 'no', 's', 0, 100, 30, { th: { def: -1 } }),
  quick: M('재빠른 돌진', 'no', 'p', 40, 100, 30, { pri: 1 }),
  headbutt: M('박치기', 'no', 'p', 70, 100, 15),
  bodyslam: M('온몸 누르기', 'no', 'p', 85, 100, 15, { s: 'par', sc: 30 }),
  rest: M('낮잠', 'no', 's', 0, 0, 10, { rest: 1 }),
  focus: M('기 모으기', 'no', 's', 0, 0, 20, { me: { atk: 2 } }),
  hyper: M('전력 돌격', 'no', 'p', 120, 90, 5, { rec: 0.33 }),
  sing: M('노래하기', 'no', 's', 0, 55, 15, { s: 'slp', sc: 100 }),
  cheer: M('응원가', 'no', 's', 0, 0, 10, { me: { atk: 1, mag: 1 } }),
  doublehit: M('두 번 치기', 'no', 'p', 35, 90, 10, { multi: [2, 2] }),
  slam: M('철썩 때리기', 'no', 'p', 80, 75, 20),
  // 꽃
  leafshot: M('잎사귀 날리기', 'fl', 'm', 40, 100, 25),
  vinewhip: M('덩굴 채찍', 'fl', 'p', 45, 100, 25),
  absorb: M('꽃잎 흡수', 'fl', 'm', 30, 100, 20, { drain: 0.5 }),
  sleeppowder: M('잠 가루', 'fl', 's', 0, 75, 15, { s: 'slp', sc: 100 }),
  poisonpowder: M('독 가루', 'fl', 's', 0, 75, 35, { s: 'psn', sc: 100 }),
  razorleaf: M('날카로운 잎', 'fl', 'p', 55, 95, 25, { crit: 1 }),
  petaldance: M('꽃잎 춤', 'fl', 'm', 90, 100, 10),
  gigadrain: M('크게 흡수', 'fl', 'm', 75, 100, 10, { drain: 0.5 }),
  sunbeam: M('햇살 광선', 'fl', 'm', 120, 85, 5),
  seedbomb: M('씨앗 폭탄', 'fl', 'p', 80, 100, 15),
  spore: M('포자', 'fl', 's', 0, 100, 10, { s: 'slp', sc: 100 }),
  aroma: M('꽃향기', 'fl', 's', 0, 0, 10, { heal: 0.5 }),
  thornwall: M('가시 덩굴', 'fl', 's', 0, 0, 20, { me: { def: 2 } }),
  woodhammer: M('통나무 망치', 'fl', 'p', 120, 100, 15, { rec: 0.33 }),
  // 물
  bubble: M('거품', 'wa', 'm', 40, 100, 30, { th: { spd: -1 }, tc: 10 }),
  watergun: M('물대포', 'wa', 'm', 40, 100, 25),
  waterjet: M('물살 찌르기', 'wa', 'p', 40, 100, 20, { pri: 1 }),
  bubblebeam: M('거품 광선', 'wa', 'm', 65, 100, 20, { th: { spd: -1 }, tc: 10 }),
  aquatail: M('물꼬리', 'wa', 'p', 90, 90, 10),
  wave: M('파도타기', 'wa', 'm', 90, 100, 15),
  hydro: M('거센 물줄기', 'wa', 'm', 110, 80, 5),
  whirlpool: M('소용돌이', 'wa', 'm', 60, 90, 15, { cnf: 20 }),
  rain: M('단비', 'wa', 's', 0, 0, 10, { heal: 0.5 }),
  icewind: M('차가운 물보라', 'wa', 'm', 55, 95, 15, { th: { spd: -1 }, tc: 100 }),
  dive: M('물속 박치기', 'wa', 'p', 75, 100, 10),
  waterveil: M('물의 장막', 'wa', 's', 0, 0, 20, { me: { res: 2 } }),
  waterfall: M('폭포 오르기', 'wa', 'p', 80, 100, 15),
  // 불
  ember: M('불씨', 'fi', 'm', 40, 100, 25, { s: 'brn', sc: 10 }),
  firefang: M('불꽃 이빨', 'fi', 'p', 65, 95, 15, { s: 'brn', sc: 10 }),
  flamewheel: M('불바퀴', 'fi', 'p', 60, 100, 25, { s: 'brn', sc: 10 }),
  flamethrower: M('화염 방사', 'fi', 'm', 90, 100, 15, { s: 'brn', sc: 10 }),
  fireblast: M('불꽃 폭발', 'fi', 'm', 110, 85, 5, { s: 'brn', sc: 30 }),
  willowisp: M('도깨비불', 'fi', 's', 0, 85, 15, { s: 'brn', sc: 100 }),
  heatwave: M('열풍', 'fi', 'm', 95, 90, 10, { s: 'brn', sc: 10 }),
  flarecharge: M('불꽃 돌진', 'fi', 'p', 120, 100, 15, { rec: 0.33 }),
  warm: M('모닥불 쬐기', 'fi', 's', 0, 0, 20, { me: { atk: 1, mag: 1 } }),
  lavaplume: M('용암 분출', 'fi', 'm', 80, 100, 15, { s: 'brn', sc: 30 }),
  firespin: M('불 회오리', 'fi', 'm', 50, 90, 15, { s: 'brn', sc: 20 }),
  firepunch: M('불꽃 주먹', 'fi', 'p', 75, 100, 15, { s: 'brn', sc: 10 }),
  // 바람
  gust: M('돌풍', 'wi', 'm', 40, 100, 35),
  wingattack: M('날개 치기', 'wi', 'p', 60, 100, 35),
  airslash: M('공기 칼날', 'wi', 'm', 75, 95, 15),
  tailwind: M('순풍', 'wi', 's', 0, 0, 15, { me: { spd: 2 } }),
  hurricane: M('태풍', 'wi', 'm', 110, 70, 10, { cnf: 30 }),
  aerial: M('제비 돌기', 'wi', 'p', 60, 0, 20),
  featherdance: M('깃털 춤', 'wi', 's', 0, 100, 15, { th: { atk: -2 } }),
  cyclone: M('회오리 바람', 'wi', 'p', 80, 100, 15),
  skydive: M('하늘 낙하', 'wi', 'p', 100, 90, 10),
  cutwind: M('바람 가르기', 'wi', 'm', 55, 95, 25, { crit: 1 }),
  dizzy: M('빙글빙글 바람', 'wi', 's', 0, 80, 10, { cnf: 100 }),
  breeze: M('산들바람', 'wi', 's', 0, 0, 10, { heal: 0.5 }),
  // 땅
  mudslap: M('진흙 뿌리기', 'ea', 'm', 20, 100, 10, { th: { spd: -1 }, tc: 100 }),
  rockthrow: M('돌 던지기', 'ea', 'p', 50, 90, 15),
  dig: M('땅 파기', 'ea', 'p', 80, 100, 10),
  earthquake: M('땅울림', 'ea', 'p', 100, 100, 10),
  rockslide: M('돌 사태', 'ea', 'p', 75, 90, 10),
  harden: M('단단해지기', 'ea', 's', 0, 0, 30, { me: { def: 1 } }),
  mudshot: M('진흙 공', 'ea', 'm', 55, 95, 15, { th: { spd: -1 }, tc: 100 }),
  stoneedge: M('바위 송곳', 'ea', 'p', 100, 80, 5, { crit: 1 }),
  bulldoze: M('땅 다지기', 'ea', 'p', 60, 100, 20, { th: { spd: -1 }, tc: 100 }),
  earthpower: M('대지의 힘', 'ea', 'm', 90, 100, 10, { th: { res: -1 }, tc: 10 }),
  ironwall: M('철벽', 'ea', 's', 0, 0, 15, { me: { def: 2 } }),
  sandtomb: M('모래 무덤', 'ea', 'm', 45, 90, 15, { th: { def: -1 }, tc: 50 }),
  // 별
  twinkle: M('반짝 빛', 'st', 'm', 40, 100, 30),
  swift: M('별똥별', 'st', 'm', 60, 0, 20),
  moonbeam: M('달빛 광선', 'st', 'm', 80, 100, 15, { th: { res: -1 }, tc: 10 }),
  starfall: M('유성우', 'st', 'm', 110, 85, 5),
  cosmic: M('우주의 힘', 'st', 's', 0, 0, 20, { me: { def: 1, res: 1 } }),
  wish: M('소원', 'st', 's', 0, 0, 10, { heal: 0.5 }),
  starpunch: M('별 주먹', 'st', 'p', 75, 100, 15),
  meteor: M('유성 박치기', 'st', 'p', 100, 90, 10),
  stardust: M('별가루', 'st', 's', 0, 90, 20, { s: 'par', sc: 100 }),
  starshield: M('별빛 장막', 'st', 's', 0, 0, 20, { me: { res: 2 } }),
  constellation: M('별자리 그리기', 'st', 's', 0, 0, 20, { me: { mag: 2 } }),
  cometdash: M('혜성 돌진', 'st', 'p', 40, 100, 30, { pri: 1 }),
  // 꿈
  confuse: M('환상 파장', 'dr', 'm', 50, 100, 25, { cnf: 10 }),
  hypno: M('최면', 'dr', 's', 0, 60, 20, { s: 'slp', sc: 100 }),
  dreameat: M('꿈 먹기', 'dr', 'm', 100, 100, 15, { drain: 0.5, needSlp: 1 }),
  psybeam: M('꿈빛 광선', 'dr', 'm', 65, 100, 20, { cnf: 10 }),
  psychic: M('꿈의 힘', 'dr', 'm', 90, 100, 10, { th: { res: -1 }, tc: 10 }),
  calmmind: M('명상', 'dr', 's', 0, 0, 20, { me: { mag: 1, res: 1 } }),
  amnesia: M('깜빡 잊기', 'dr', 's', 0, 0, 20, { me: { res: 2 } }),
  zenbutt: M('꿈 박치기', 'dr', 'p', 80, 90, 15),
  pillow: M('베개 던지기', 'dr', 'p', 50, 100, 25),
  futurevision: M('미래 꿈', 'dr', 'm', 120, 90, 10),
  dreamwalk: M('몽유 걸음', 'dr', 'p', 70, 100, 15, { cnf: 20 }),
  sweetdream: M('달콤한 꿈', 'dr', 's', 0, 0, 10, { heal: 0.5, cure: 1 }),
  // 그림자
  shadowsneak: M('그림자 기습', 'sh', 'p', 40, 100, 30, { pri: 1 }),
  bite: M('깨물기', 'sh', 'p', 60, 100, 25),
  shadowball: M('그림자 공', 'sh', 'm', 80, 100, 15, { th: { res: -1 }, tc: 20 }),
  nightshade: M('밤의 장막', 'sh', 'm', 1, 100, 15, { fixed: 'lv' }),
  scaryface: M('무서운 얼굴', 'sh', 's', 0, 100, 10, { th: { spd: -2 } }),
  crunch: M('와작 깨물기', 'sh', 'p', 80, 100, 15, { th: { def: -1 }, tc: 20 }),
  darkpulse: M('어둠의 파동', 'sh', 'm', 80, 100, 15),
  nightmare: M('악몽', 'sh', 'm', 60, 100, 15, { slpX2: 1 }),
  trick: M('속임수 공격', 'sh', 'p', 60, 0, 20),
  nastyplot: M('나쁜 꾀', 'sh', 's', 0, 0, 20, { me: { mag: 2 } }),
  toxic: M('맹독', 'sh', 's', 0, 90, 10, { s: 'psn', sc: 100 }),
  shadowclaw: M('그림자 손톱', 'sh', 'p', 70, 100, 15, { crit: 1 }),
  phantom: M('망령의 손길', 'sh', 'p', 100, 90, 5)
};
for (const k in MOVES) MOVES[k].id = k;

// ───────── 꿈요정 ─────────
// look: b 몸 모양(round drop bean egg star cloud ghost bell flame shell blob cat), c 몸 색, c2 둘째 색, c3 셋째 색,
//       e 눈(dot big sleepy fierce star closed), m 입(smile w o fang), f 장식 목록, sz 크기(1이 보통)
// evo: { to, lv } | { to, item } | { to, fr: 1 }(친밀도) — 여러 개면 배열
// learn: [[레벨, 기술], ...]  cr: 잡기 쉬움(3~255), xp: 경험치 바탕
const SP = [];
function S(id, n, types, base, cr, xp, evo, look, learn, d) {
  SP.push({ id, n, types: types.split(' '), base: { hp: base[0], atk: base[1], def: base[2], mag: base[3], res: base[4], spd: base[5] }, cr, xp, evo, look, learn, d });
}

// 1-3 꽃 첫 친구
S(1, '몽글잎', 'fl', [45, 49, 49, 60, 60, 45], 45, 64, { to: 2, lv: 16 },
  { b: 'round', c: '#a8e27a', c2: '#5fb34a', e: 'big', m: 'smile', f: ['sprout'] },
  [[1, 'tackle'], [1, 'growl'], [4, 'leafshot'], [7, 'absorb'], [10, 'vinewhip'], [13, 'poisonpowder'], [15, 'sleeppowder'], [20, 'razorleaf'], [24, 'thornwall'], [28, 'gigadrain'], [33, 'seedbomb'], [38, 'aroma'], [44, 'petaldance'], [52, 'sunbeam']],
  '머리의 새싹으로 햇볕을 모아요. 잠들면 새싹이 살짝 오므라들어요.');
S(2, '꽃몽글', 'fl', [60, 62, 63, 80, 80, 60], 45, 142, { to: 3, lv: 34 },
  { b: 'round', c: '#9ad86a', c2: '#ff9fc0', e: 'big', m: 'smile', f: ['bud', 'leaves'], sz: 1.15 },
  [[1, 'tackle'], [1, 'leafshot'], [7, 'absorb'], [10, 'vinewhip'], [13, 'poisonpowder'], [15, 'sleeppowder'], [20, 'razorleaf'], [24, 'thornwall'], [29, 'gigadrain'], [35, 'seedbomb'], [40, 'aroma'], [46, 'petaldance'], [54, 'sunbeam']],
  '봉오리가 부풀면 곧 꽃이 핀다는 신호. 달콤한 냄새에 꿈요정들이 모여요.');
S(3, '화관몽글', 'fl dr', [80, 82, 83, 100, 100, 80], 45, 236, null,
  { b: 'round', c: '#8fd068', c2: '#ff8fb8', c3: '#ffe27a', e: 'big', m: 'smile', f: ['crown', 'leaves', 'petals'], sz: 1.35 },
  [[1, 'leafshot'], [1, 'absorb'], [10, 'vinewhip'], [15, 'sleeppowder'], [20, 'razorleaf'], [24, 'thornwall'], [29, 'gigadrain'], [34, 'psybeam'], [37, 'seedbomb'], [42, 'aroma'], [48, 'petaldance'], [53, 'psychic'], [58, 'sunbeam']],
  '꽃 화관을 쓴 꿈의 정원지기. 화관의 향기를 맡으면 좋은 꿈을 꿔요.');
// 4-6 물 첫 친구
S(4, '퐁당이', 'wa', [44, 48, 65, 50, 64, 43], 45, 63, { to: 5, lv: 16 },
  { b: 'drop', c: '#7cc4f4', c2: '#4a8fd0', e: 'big', m: 'o', f: ['fins'] },
  [[1, 'tackle'], [1, 'tailwhip'], [4, 'bubble'], [7, 'watergun'], [10, 'waterjet'], [13, 'bite'], [16, 'waterveil'], [20, 'bubblebeam'], [25, 'whirlpool'], [29, 'aquatail'], [34, 'rain'], [40, 'wave'], [48, 'hydro']],
  '물웅덩이에서 퐁당퐁당 뛰어요. 몸은 시원한 물로 되어 있어요.');
S(5, '물방울이', 'wa', [59, 63, 80, 65, 80, 58], 45, 142, { to: 6, lv: 34 },
  { b: 'drop', c: '#6ab8f0', c2: '#3a7ac8', e: 'fierce', m: 'smile', f: ['fins', 'tailfin'], sz: 1.15 },
  [[1, 'tackle'], [1, 'bubble'], [7, 'watergun'], [10, 'waterjet'], [13, 'bite'], [16, 'waterveil'], [21, 'bubblebeam'], [26, 'whirlpool'], [31, 'aquatail'], [36, 'rain'], [42, 'wave'], [50, 'hydro']],
  '꼬리지느러미로 물살을 거슬러 헤엄쳐요. 비 오는 날을 제일 좋아해요.');
S(6, '해파랑', 'wa st', [79, 83, 100, 85, 105, 78], 45, 239, null,
  { b: 'drop', c: '#5aa8f0', c2: '#2a5ab8', c3: '#ffd27a', e: 'fierce', m: 'smile', f: ['fins', 'tailfin', 'star', 'bubbles'], sz: 1.35 },
  [[1, 'watergun'], [1, 'bubble'], [10, 'waterjet'], [16, 'waterveil'], [21, 'bubblebeam'], [26, 'whirlpool'], [31, 'aquatail'], [34, 'moonbeam'], [38, 'rain'], [44, 'wave'], [50, 'cosmic'], [54, 'hydro'], [60, 'starfall']],
  '밤바다의 별빛을 등에 지고 다녀요. 길 잃은 배를 항구까지 데려다준대요.');
// 7-9 불 첫 친구
S(7, '불씨콩', 'fi', [39, 52, 43, 60, 50, 65], 45, 62, { to: 8, lv: 16 },
  { b: 'bean', c: '#ffb070', c2: '#ff6a3a', e: 'big', m: 'fang', f: ['flame'] },
  [[1, 'pound'], [1, 'growl'], [4, 'ember'], [7, 'quick'], [10, 'flamewheel'], [13, 'scaryface'], [17, 'firefang'], [21, 'warm'], [25, 'firespin'], [30, 'flamethrower'], [36, 'lavaplume'], [42, 'flarecharge'], [50, 'fireblast']],
  '머리 위 불씨가 기분 따라 커졌다 작아졌다 해요. 추운 날 안으면 따뜻해요.');
S(8, '불꽃콩', 'fi', [58, 64, 58, 80, 65, 80], 45, 142, { to: 9, lv: 34 },
  { b: 'bean', c: '#ff9a5a', c2: '#ff5a2a', e: 'fierce', m: 'fang', f: ['flame', 'flames'], sz: 1.15 },
  [[1, 'pound'], [1, 'ember'], [7, 'quick'], [10, 'flamewheel'], [13, 'scaryface'], [17, 'firefang'], [21, 'warm'], [26, 'firespin'], [31, 'flamethrower'], [37, 'lavaplume'], [43, 'flarecharge'], [52, 'fireblast']],
  '양 볼의 불꽃이 활활. 화가 나면 온몸이 뜨겁게 달아올라요.');
S(9, '화염콩', 'fi ea', [78, 104, 78, 99, 75, 100], 45, 240, null,
  { b: 'bean', c: '#ff8a4a', c2: '#d04a1a', c3: '#7a4a2a', e: 'fierce', m: 'fang', f: ['flame', 'flames', 'spikes'], sz: 1.35 },
  [[1, 'ember'], [1, 'quick'], [10, 'flamewheel'], [17, 'firefang'], [21, 'warm'], [26, 'firespin'], [31, 'flamethrower'], [34, 'bulldoze'], [39, 'lavaplume'], [44, 'earthpower'], [48, 'flarecharge'], [54, 'fireblast'], [60, 'earthquake']],
  '화산의 심장에서 태어났다는 전설이 있어요. 발을 구르면 땅이 뜨거워져요.');
// 10-11 바람
S(10, '솜털콩', 'wi', [40, 45, 40, 35, 35, 56], 255, 50, { to: 11, lv: 18 },
  { b: 'round', c: '#f4f8ff', c2: '#bfe8e0', e: 'dot', m: 'w', f: ['tuft', 'wings'] , sz: 0.85 },
  [[1, 'tackle'], [1, 'gust'], [5, 'quick'], [9, 'tailwind'], [13, 'wingattack'], [17, 'featherdance'], [22, 'aerial'], [28, 'airslash'], [34, 'cyclone'], [42, 'hurricane']],
  '솜털이 바람을 타고 둥실 떠다녀요. 들판 어디서나 볼 수 있어요.');
S(11, '민들솜', 'wi fl', [65, 70, 60, 70, 65, 91], 120, 150, null,
  { b: 'round', c: '#fffbe6', c2: '#ffd94a', c3: '#7fd36a', e: 'dot', m: 'w', f: ['puff', 'bigwings'] , sz: 1.1 },
  [[1, 'gust'], [1, 'leafshot'], [9, 'tailwind'], [13, 'wingattack'], [17, 'featherdance'], [22, 'aerial'], [26, 'razorleaf'], [30, 'airslash'], [36, 'cyclone'], [40, 'breeze'], [46, 'hurricane']],
  '민들레 솜털 날개로 멀리멀리 날아가요. 씨앗을 새 들판에 심어 줘요.');
// 12-14 땅
S(12, '꼬물콩', 'ea', [50, 55, 50, 25, 35, 30], 255, 52, { to: 13, lv: 14 },
  { b: 'bean', c: '#c9a06a', c2: '#8a6a3a', e: 'sleepy', m: 'o', f: ['nose'], sz: 0.85 },
  [[1, 'tackle'], [1, 'harden'], [5, 'mudslap'], [9, 'rockthrow'], [14, 'dig'], [19, 'bulldoze'], [25, 'rockslide'], [32, 'earthquake']],
  '땅속을 꼬물꼬물 파고 다녀요. 햇빛을 보면 눈이 부셔서 찡그려요.');
S(13, '두더콩', 'ea', [65, 75, 70, 35, 50, 50], 120, 120, { to: 14, lv: 30 },
  { b: 'bean', c: '#b8905a', c2: '#7a5a2a', c3: '#f0e0c0', e: 'sleepy', m: 'o', f: ['nose', 'claws'], sz: 1.05 },
  [[1, 'tackle'], [1, 'mudslap'], [9, 'rockthrow'], [14, 'dig'], [19, 'bulldoze'], [26, 'rockslide'], [33, 'earthquake'], [40, 'stoneedge']],
  '단단한 앞발로 바위도 파요. 땅굴 지도를 머릿속에 다 외우고 있어요.');
S(14, '바위두더', 'ea', [90, 110, 110, 45, 65, 60], 45, 220, null,
  { b: 'bean', c: '#a07a4a', c2: '#6a4a2a', c3: '#8a8a9a', e: 'fierce', m: 'o', f: ['nose', 'claws', 'spikes'], sz: 1.3 },
  [[1, 'mudslap'], [1, 'rockthrow'], [14, 'dig'], [19, 'bulldoze'], [26, 'rockslide'], [30, 'ironwall'], [36, 'earthquake'], [44, 'stoneedge']],
  '등의 바위 가시는 땅속 보석이 굳은 것. 산을 통째로 옮겼다는 이야기도 있어요.');
// 15-17 별
S(15, '반짝이', 'st', [40, 30, 40, 50, 50, 55], 255, 55, { to: 16, lv: 15 },
  { b: 'star', c: '#ffe9a0', c2: '#ffc84a', e: 'dot', m: 'smile', f: [], sz: 0.8 },
  [[1, 'twinkle'], [1, 'growl'], [6, 'cometdash'], [10, 'stardust'], [15, 'swift'], [20, 'cosmic'], [26, 'moonbeam'], [33, 'wish'], [40, 'starfall']],
  '밤하늘에서 떨어진 작은 별 조각. 낮에는 풀숲에 숨어 꾸벅꾸벅 졸아요.');
S(16, '별가루', 'st', [60, 45, 60, 75, 70, 75], 120, 130, { to: 17, item: 'moonstone' },
  { b: 'star', c: '#ffe080', c2: '#ffb83a', c3: '#fff6d0', e: 'big', m: 'smile', f: ['rings'], sz: 1 },
  [[1, 'twinkle'], [1, 'cometdash'], [10, 'stardust'], [15, 'swift'], [20, 'cosmic'], [27, 'moonbeam'], [34, 'wish'], [42, 'starfall']],
  '빙글빙글 돌며 반짝이 가루를 뿌려요. 가루가 묻으면 몸이 찌릿해요.');
S(17, '유성별', 'st wi', [80, 65, 80, 110, 95, 105], 45, 225, null,
  { b: 'star', c: '#ffd860', c2: '#ff9a3a', c3: '#9fe3d0', e: 'fierce', m: 'smile', f: ['rings', 'trail'], sz: 1.25 },
  [[1, 'swift'], [1, 'gust'], [1, 'moonbeam'], [1, 'stardust'], [30, 'airslash'], [36, 'cosmic'], [42, 'starfall'], [48, 'hurricane']],
  '꼬리별을 끌며 밤하늘을 가로질러요. 지나간 자리에 소원을 빌면 이뤄진대요.');
// 18-19 꿈
S(18, '졸음콩', 'dr', [60, 35, 45, 55, 60, 30], 190, 60, { to: 19, fr: 1 },
  { b: 'egg', c: '#e6c8ff', c2: '#b88ae0', e: 'sleepy', m: 'o', f: ['nightcap'], sz: 0.9 },
  [[1, 'pound'], [1, 'sing'], [6, 'confuse'], [11, 'pillow'], [16, 'rest'], [21, 'psybeam'], [27, 'dreameat'], [33, 'calmmind'], [40, 'psychic']],
  '늘 졸린 꿈요정. 하품을 따라 하면 누구든 스르르 잠들어요.');
S(19, '꿈베개', 'dr', [100, 55, 75, 90, 100, 45], 60, 175, null,
  { b: 'egg', c: '#d8b4ff', c2: '#9a6ad0', c3: '#ffe9f4', e: 'sleepy', m: 'smile', f: ['nightcap', 'moonpin'], sz: 1.25 },
  [[1, 'pound'], [1, 'sing'], [6, 'confuse'], [11, 'pillow'], [16, 'rest'], [22, 'psybeam'], [28, 'dreameat'], [34, 'calmmind'], [41, 'psychic'], [48, 'sweetdream'], [55, 'futurevision']],
  '푹신한 몸에 기대면 그날 밤은 꼭 좋은 꿈을 꿔요. 아끼는 친구에게만 마음을 열어요.');
// 20-21 그림자
S(20, '그림잠', 'sh', [45, 50, 40, 55, 40, 60], 190, 58, { to: 21, lv: 24 },
  { b: 'ghost', c: '#6a5a9a', c2: '#3a2a6a', e: 'big', m: 'fang', f: [], sz: 0.85 },
  [[1, 'shadowsneak'], [1, 'scaryface'], [6, 'bite'], [11, 'nightshade'], [16, 'confuse'], [21, 'shadowclaw'], [27, 'nightmare'], [33, 'shadowball'], [40, 'nastyplot']],
  '다른 꿈요정의 그림자 속에 숨어 다녀요. 장난을 치고는 킥킥 웃어요.');
S(21, '밤그늘', 'sh dr', [65, 75, 60, 95, 75, 95], 60, 168, null,
  { b: 'ghost', c: '#5a4a8a', c2: '#2a1a5a', c3: '#d79cff', e: 'fierce', m: 'fang', f: ['horns', 'mask'], sz: 1.15 },
  [[1, 'shadowsneak'], [1, 'bite'], [11, 'nightshade'], [16, 'confuse'], [21, 'shadowclaw'], [24, 'hypno'], [28, 'nightmare'], [34, 'shadowball'], [40, 'nastyplot'], [46, 'psychic'], [52, 'darkpulse']],
  '잠든 이의 꿈속을 몰래 들여다봐요. 무서운 꿈을 먹어 치워 준다는 소문도 있어요.');
// 22-23 물·꽃
S(22, '이슬콩', 'wa fl', [50, 40, 50, 55, 60, 40], 190, 60, { to: 23, item: 'leafstone' },
  { b: 'drop', c: '#a8e8f8', c2: '#7fd36a', e: 'dot', m: 'smile', f: ['sprout'], sz: 0.85 },
  [[1, 'bubble'], [1, 'absorb'], [7, 'leafshot'], [12, 'watergun'], [18, 'rain'], [24, 'gigadrain'], [30, 'bubblebeam']],
  '아침 이슬이 맺힌 잎에서 태어나요. 해가 뜨면 반짝반짝 빛나요.');
S(23, '연잎요정', 'wa fl', [80, 70, 75, 95, 100, 70], 75, 172, null,
  { b: 'round', c: '#8fe0f0', c2: '#5fb34a', c3: '#ffb6d0', e: 'big', m: 'smile', f: ['lilypad', 'bud'], sz: 1.2 },
  [[1, 'bubble'], [1, 'gigadrain'], [1, 'rain'], [20, 'bubblebeam'], [28, 'petaldance'], [34, 'wave'], [40, 'aroma'], [46, 'sunbeam'], [52, 'hydro']],
  '연잎 모자를 쓰고 연못 위를 둥둥 떠다녀요. 노랫소리에 물고기들이 춤춰요.');
// 24-25 불·별
S(24, '등불이', 'fi st', [45, 35, 45, 60, 55, 50], 190, 60, { to: 25, lv: 28 },
  { b: 'bell', c: '#ffcf7a', c2: '#ff8a4a', e: 'dot', m: 'o', f: ['wick'], sz: 0.85 },
  [[1, 'ember'], [1, 'twinkle'], [6, 'stardust'], [12, 'firespin'], [18, 'swift'], [24, 'willowisp'], [30, 'flamethrower'], [36, 'moonbeam']],
  '작은 등불 꿈요정. 밤길을 걷는 아이 곁에 조용히 따라와 길을 밝혀요.');
S(25, '초롱별', 'fi st', [70, 50, 65, 105, 85, 85], 60, 172, null,
  { b: 'bell', c: '#ffc060', c2: '#ff6a3a', c3: '#ffe9a0', e: 'big', m: 'smile', f: ['wick', 'rings'], sz: 1.2 },
  [[1, 'ember'], [1, 'stardust'], [12, 'firespin'], [18, 'swift'], [24, 'willowisp'], [28, 'constellation'], [32, 'flamethrower'], [38, 'moonbeam'], [44, 'heatwave'], [50, 'starfall']],
  '별빛을 불꽃으로 바꿔 담은 초롱. 축제 날 밤이면 수백 마리가 하늘로 올라가요.');
// 26-27 바람
S(26, '바람개비', 'wi', [50, 55, 45, 50, 45, 70], 150, 62, { to: 27, lv: 26 },
  { b: 'round', c: '#c8f0e8', c2: '#5fc4b0', e: 'dot', m: 'smile', f: ['pinwheel'], sz: 0.9 },
  [[1, 'gust'], [1, 'quick'], [7, 'tailwind'], [12, 'cutwind'], [18, 'dizzy'], [23, 'aerial'], [29, 'airslash'], [36, 'cyclone']],
  '머리의 바람개비가 쉬지 않고 돌아요. 바람이 멎으면 시무룩해져요.');
S(27, '회오리', 'wi', [75, 85, 65, 80, 65, 110], 45, 178, null,
  { b: 'cloud', c: '#b0e8e0', c2: '#3aa898', c3: '#ffffff', e: 'fierce', m: 'smile', f: ['pinwheel', 'swirl'], sz: 1.2 },
  [[1, 'gust'], [1, 'cutwind'], [18, 'dizzy'], [23, 'aerial'], [26, 'tailwind'], [30, 'airslash'], [37, 'cyclone'], [44, 'skydive'], [52, 'hurricane']],
  '몸이 작은 회오리바람. 기분이 좋으면 낙엽을 모아 빙글빙글 춤을 춰요.');
// 28-29 땅·바람
S(28, '모래콩', 'ea wi', [45, 50, 55, 40, 40, 55], 190, 60, { to: 29, lv: 30 },
  { b: 'bean', c: '#f0d8a0', c2: '#c9a06a', e: 'dot', m: 'w', f: ['ears'], sz: 0.85 },
  [[1, 'mudslap'], [1, 'gust'], [7, 'sandtomb'], [13, 'quick'], [19, 'aerial'], [25, 'bulldoze'], [31, 'airslash'], [37, 'earthpower']],
  '모래 언덕을 데굴데굴 굴러다녀요. 바람이 불면 모래와 함께 날아가요.');
S(29, '모래바람', 'ea wi', [75, 90, 85, 65, 65, 90], 60, 175, null,
  { b: 'cloud', c: '#e8c888', c2: '#a87a3a', c3: '#fff0c8', e: 'fierce', m: 'w', f: ['ears', 'swirl'], sz: 1.2 },
  [[1, 'mudslap'], [1, 'sandtomb'], [19, 'aerial'], [25, 'bulldoze'], [30, 'tailwind'], [33, 'airslash'], [39, 'earthpower'], [45, 'earthquake'], [52, 'hurricane']],
  '사막을 떠도는 모래 폭풍의 주인. 길 잃은 여행자를 오아시스로 데려다줘요.');
// 30-31 물·땅
S(30, '산호콩', 'wa', [55, 50, 65, 45, 55, 35], 190, 60, { to: 31, lv: 27 },
  { b: 'shell', c: '#ffb0b8', c2: '#ff7a8a', e: 'dot', m: 'o', f: ['coral'], sz: 0.85 },
  [[1, 'tackle'], [1, 'bubble'], [6, 'harden'], [11, 'watergun'], [16, 'rockthrow'], [22, 'bubblebeam'], [28, 'rockslide'], [34, 'waterfall']],
  '바닷속 산호 숲에 살아요. 머리의 산호가 부러져도 금방 다시 자라요.');
S(31, '산호성', 'wa ea', [85, 85, 105, 60, 80, 45], 60, 180, null,
  { b: 'shell', c: '#ff9aa8', c2: '#e05a6a', c3: '#f0e0c0', e: 'fierce', m: 'o', f: ['coral', 'spikes'], sz: 1.25 },
  [[1, 'bubble'], [1, 'harden'], [11, 'watergun'], [16, 'rockthrow'], [22, 'bubblebeam'], [27, 'ironwall'], [30, 'rockslide'], [36, 'waterfall'], [42, 'earthquake'], [50, 'stoneedge']],
  '등에 작은 산호 성을 지고 다녀요. 성 안에는 작은 물고기들이 산대요.');
// 32-33 꽃·그림자 (버섯)
S(32, '버섯돌이', 'fl sh', [50, 55, 50, 40, 50, 30], 190, 58, { to: 33, lv: 28 },
  { b: 'round', c: '#f8e8d8', c2: '#d04a6a', c3: '#ffffff', e: 'sleepy', m: 'o', f: ['cap'], sz: 0.85 },
  [[1, 'absorb'], [1, 'poisonpowder'], [7, 'shadowsneak'], [12, 'spore'], [18, 'vinewhip'], [23, 'bite'], [29, 'seedbomb'], [35, 'crunch']],
  '그늘진 숲 바닥에서 자라요. 머리의 갓을 흔들면 졸음 포자가 날려요.');
S(33, '독버섯왕', 'fl sh', [80, 95, 80, 60, 80, 40], 60, 176, null,
  { b: 'round', c: '#f0d8c8', c2: '#9a2a5a', c3: '#ffe0f0', e: 'fierce', m: 'fang', f: ['bigcap', 'crown'], sz: 1.25 },
  [[1, 'absorb'], [1, 'spore'], [12, 'toxic'], [18, 'vinewhip'], [23, 'bite'], [28, 'seedbomb'], [32, 'crunch'], [38, 'shadowclaw'], [44, 'woodhammer']],
  '숲의 버섯들을 다스리는 왕. 커다란 갓 아래에서 비를 피하는 꿈요정이 많아요.');
// 34-35 별·꿈
S(34, '달방울', 'st dr', [55, 30, 45, 60, 65, 45], 150, 62, { to: 35, item: 'moonstone' },
  { b: 'round', c: '#fff6d0', c2: '#d8c870', e: 'closed', m: 'smile', f: ['crescent'], sz: 0.85 },
  [[1, 'twinkle'], [1, 'sing'], [7, 'confuse'], [13, 'moonbeam'], [19, 'wish'], [25, 'psybeam'], [31, 'calmmind']],
  '초승달 모양 머리핀을 하고 있어요. 보름달이 뜨는 밤에 노래를 불러요.');
S(35, '보름달이', 'st dr', [95, 45, 70, 100, 110, 60], 45, 185, null,
  { b: 'round', c: '#fff0b0', c2: '#e0c040', c3: '#d79cff', e: 'closed', m: 'smile', f: ['halo', 'crescent'], sz: 1.3 },
  [[1, 'moonbeam'], [1, 'sing'], [1, 'wish'], [1, 'psybeam'], [30, 'calmmind'], [36, 'psychic'], [42, 'cosmic'], [48, 'starfall']],
  '둥근 달처럼 은은하게 빛나요. 이 꿈요정이 있는 마을은 밤이 무섭지 않대요.');
// 36 바람·그림자 (한 단계)
S(36, '메아리', 'wi sh', [70, 70, 60, 85, 70, 100], 75, 160, null,
  { b: 'ghost', c: '#a8a0d8', c2: '#5a5a9a', c3: '#9fe3d0', e: 'big', m: 'o', f: ['bigears', 'wings'], sz: 1.1 },
  [[1, 'gust'], [1, 'shadowsneak'], [8, 'scaryface'], [14, 'cutwind'], [20, 'bite'], [26, 'airslash'], [32, 'shadowball'], [38, 'dizzy'], [44, 'darkpulse'], [50, 'hurricane']],
  '골짜기에 대고 외치면 대답하는 목소리의 주인. 커다란 귀로 아주 먼 소리도 들어요.');
// 37-38 불·땅
S(37, '화산돌', 'fi ea', [55, 60, 70, 45, 40, 25], 190, 60, { to: 38, lv: 32 },
  { b: 'blob', c: '#7a5a5a', c2: '#ff6a3a', e: 'sleepy', m: 'o', f: ['cracks'], sz: 0.9 },
  [[1, 'ember'], [1, 'harden'], [7, 'rockthrow'], [12, 'flamewheel'], [18, 'bulldoze'], [24, 'lavaplume'], [30, 'rockslide'], [36, 'earthpower']],
  '화산 언저리에서 굴러다니는 뜨거운 돌. 틈 사이로 용암이 보글보글 끓어요.');
S(38, '용암덩이', 'fi ea', [90, 100, 110, 80, 70, 35], 50, 185, null,
  { b: 'blob', c: '#6a4a4a', c2: '#ff5a1a', c3: '#ffd27a', e: 'fierce', m: 'fang', f: ['cracks', 'flame', 'spikes'], sz: 1.35 },
  [[1, 'ember'], [1, 'rockthrow'], [12, 'flamewheel'], [18, 'bulldoze'], [24, 'lavaplume'], [30, 'rockslide'], [34, 'ironwall'], [38, 'earthpower'], [44, 'flarecharge'], [50, 'earthquake']],
  '천천히 움직이지만 지나간 자리는 새 땅이 돼요. 화산섬은 이 꿈요정이 만들었대요.');
// 39-40 물·바람 (눈)
S(39, '눈송이', 'wa wi', [50, 40, 50, 55, 60, 55], 190, 61, { to: 40, lv: 33 },
  { b: 'star', c: '#e8f4ff', c2: '#9ac8f0', e: 'dot', m: 'smile', f: ['snowflake'], sz: 0.8 },
  [[1, 'icewind'], [1, 'gust'], [8, 'bubble'], [14, 'cutwind'], [20, 'bubblebeam'], [27, 'tailwind'], [33, 'airslash']],
  '하늘에서 내려온 눈송이 꿈요정. 따뜻한 손에 닿으면 녹을까 봐 조심해요.');
S(40, '눈보라', 'wa wi', [80, 60, 75, 100, 85, 90], 50, 180, null,
  { b: 'cloud', c: '#e0f0ff', c2: '#6aa8e0', c3: '#ffffff', e: 'fierce', m: 'smile', f: ['snowflake', 'swirl'], sz: 1.25 },
  [[1, 'icewind'], [1, 'gust'], [14, 'cutwind'], [20, 'bubblebeam'], [27, 'tailwind'], [33, 'airslash'], [38, 'wave'], [44, 'hurricane'], [50, 'hydro']],
  '눈 덮인 산꼭대기에 살아요. 화가 나면 사흘 밤낮 눈보라가 몰아쳐요.');
// 41-43 바람·꿈 → 바람·별 (구름)
S(41, '구름솜', 'wi dr', [45, 30, 50, 45, 55, 40], 220, 55, { to: 42, lv: 20 },
  { b: 'cloud', c: '#ffffff', c2: '#d8d0f0', e: 'sleepy', m: 'smile', f: [], sz: 0.8 },
  [[1, 'gust'], [1, 'sing'], [6, 'confuse'], [11, 'breeze'], [16, 'pillow'], [22, 'psybeam'], [28, 'airslash']],
  '아기 구름. 낮잠 자는 꿈요정들 위로 그늘을 만들어 줘요.');
S(42, '뭉게뭉게', 'wi dr', [65, 50, 70, 65, 75, 60], 120, 125, { to: 43, lv: 38 },
  { b: 'cloud', c: '#fafaff', c2: '#c8c0e8', c3: '#ffd6e8', e: 'dot', m: 'smile', f: ['cheekpuff'], sz: 1.05 },
  [[1, 'gust'], [1, 'confuse'], [11, 'breeze'], [16, 'pillow'], [23, 'psybeam'], [29, 'airslash'], [35, 'calmmind'], [41, 'psychic']],
  '폭신폭신 부풀어 오른 구름. 꼭 껴안으면 솜사탕 냄새가 나요.');
S(43, '천둥구름', 'wi st', [85, 70, 80, 110, 90, 85], 45, 210, null,
  { b: 'cloud', c: '#b8b8d8', c2: '#6a6a9a', c3: '#ffe04a', e: 'fierce', m: 'fang', f: ['bolt', 'swirl'], sz: 1.35 },
  [[1, 'gust'], [1, 'stardust'], [16, 'pillow'], [23, 'psybeam'], [29, 'airslash'], [38, 'moonbeam'], [44, 'starfall'], [50, 'hurricane']],
  '번쩍번쩍 별빛 번개를 품은 먹구름. 사실은 큰 소리를 무서워해요.');
// 44-46 꽃 → 꽃·땅
S(44, '씨앗꼬마', 'fl', [45, 50, 55, 30, 40, 40], 255, 50, { to: 45, lv: 12 },
  { b: 'egg', c: '#d8b880', c2: '#7fd36a', e: 'dot', m: 'smile', f: ['sprout'], sz: 0.75 },
  [[1, 'tackle'], [1, 'harden'], [5, 'vinewhip'], [9, 'absorb'], [14, 'razorleaf'], [20, 'seedbomb'], [27, 'thornwall']],
  '흙 속에서 깨어난 씨앗. 물을 주면 기뻐서 폴짝 뛰어요.');
S(45, '덩굴손', 'fl', [60, 70, 65, 45, 55, 55], 120, 115, { to: 46, lv: 32 },
  { b: 'egg', c: '#9ad86a', c2: '#4a9a3a', e: 'big', m: 'smile', f: ['vines', 'leaves'], sz: 1 },
  [[1, 'vinewhip'], [1, 'harden'], [9, 'absorb'], [14, 'razorleaf'], [21, 'seedbomb'], [28, 'thornwall'], [35, 'woodhammer']],
  '긴 덩굴손으로 나무를 타고 올라가요. 높은 곳의 열매를 따 주는 착한 꿈요정.');
S(46, '숲지기', 'fl ea', [95, 105, 100, 55, 75, 55], 45, 215, null,
  { b: 'egg', c: '#7fbf5a', c2: '#5a3a1a', c3: '#ff9fc0', e: 'fierce', m: 'smile', f: ['tree', 'vines'], sz: 1.4 },
  [[1, 'vinewhip'], [1, 'seedbomb'], [21, 'bulldoze'], [28, 'thornwall'], [34, 'woodhammer'], [40, 'earthquake'], [46, 'aroma'], [52, 'stoneedge']],
  '머리에 작은 나무가 자라는 숲의 수호자. 백 년 넘게 같은 숲을 지키고 있어요.');
// 47-48 땅·물 (거북)
S(47, '등껍질', 'ea wa', [60, 45, 75, 40, 50, 25], 190, 62, { to: 48, lv: 34 },
  { b: 'shell', c: '#9ac87a', c2: '#6a8a4a', e: 'sleepy', m: 'smile', f: ['shellback'], sz: 0.9 },
  [[1, 'tackle'], [1, 'harden'], [7, 'watergun'], [12, 'mudslap'], [18, 'bite'], [24, 'dig'], [30, 'waterfall'], [36, 'ironwall']],
  '등껍질 안에 쏙 들어가 낮잠을 자요. 물가와 땅 어디서든 잘 살아요.');
S(48, '거북바위', 'ea wa', [100, 85, 120, 60, 80, 30], 45, 190, null,
  { b: 'shell', c: '#7aa860', c2: '#4a6a3a', c3: '#a8a8b8', e: 'sleepy', m: 'smile', f: ['shellback', 'spikes'], sz: 1.4 },
  [[1, 'watergun'], [1, 'harden'], [12, 'mudslap'], [18, 'bite'], [24, 'dig'], [30, 'waterfall'], [34, 'ironwall'], [40, 'earthquake'], [48, 'hydro']],
  '등껍질 위에 작은 섬이 생길 만큼 오래 살아요. 아주 느긋한 성격이에요.');
// 49-50 불·그림자
S(49, '도깨비불', 'fi sh', [45, 40, 45, 65, 50, 70], 190, 61, { to: 50, item: 'shadowstone' },
  { b: 'flame', c: '#9a7aff', c2: '#5a3ad0', e: 'big', m: 'fang', f: [], sz: 0.8 },
  [[1, 'ember'], [1, 'shadowsneak'], [6, 'willowisp'], [12, 'nightshade'], [18, 'firespin'], [24, 'shadowball'], [30, 'flamethrower']],
  '파란 불꽃을 흔들며 숲속을 떠다녀요. 따라가면 길을 잃는대요.');
S(50, '귀화', 'fi sh', [70, 60, 65, 115, 85, 95], 45, 190, null,
  { b: 'flame', c: '#8a6aff', c2: '#3a1ab0', c3: '#ff8a4a', e: 'fierce', m: 'fang', f: ['crown', 'orbs'], sz: 1.25 },
  [[1, 'ember'], [1, 'willowisp'], [1, 'nightshade'], [1, 'shadowball'], [30, 'flamethrower'], [36, 'nastyplot'], [42, 'heatwave'], [48, 'darkpulse'], [54, 'fireblast']],
  '도깨비불 무리를 이끄는 대장. 둘레를 도는 불구슬은 하나하나가 부하예요.');
// 51-52 꿈·물 (비눗방울)
S(51, '비눗방울', 'dr wa', [45, 25, 40, 60, 55, 60], 190, 58, { to: 52, item: 'waterstone' },
  { b: 'round', c: '#e8f0ff', c2: '#c8a8ff', e: 'dot', m: 'o', f: ['shine'], sz: 0.8 },
  [[1, 'bubble'], [1, 'confuse'], [8, 'hypno'], [14, 'bubblebeam'], [20, 'psybeam'], [27, 'amnesia'], [34, 'psychic']],
  '톡 건드리면 터질 것 같지만 아주 튼튼해요. 몸에 무지개가 비쳐요.');
S(52, '무지개방울', 'dr wa', [75, 45, 70, 105, 100, 85], 45, 185, null,
  { b: 'round', c: '#f0f4ff', c2: '#ff9fc0', c3: '#8fd0ff', e: 'big', m: 'smile', f: ['shine', 'rainbow', 'bubbles'], sz: 1.2 },
  [[1, 'bubblebeam'], [1, 'hypno'], [1, 'psybeam'], [27, 'amnesia'], [33, 'psychic'], [39, 'wave'], [45, 'dreameat'], [52, 'futurevision']],
  '비 갠 하늘에 무지개를 걸어 놓는 꿈요정. 무지개 끝에는 이 꿈요정이 앉아 있대요.');
// 53-55 그림자 3단
S(53, '그림자손', 'sh', [40, 55, 35, 40, 35, 60], 200, 55, { to: 54, lv: 22 },
  { b: 'ghost', c: '#4a3a6a', c2: '#ff9fc0', e: 'big', m: 'smile', f: ['hands'], sz: 0.75 },
  [[1, 'scratchy'], [1, 'scaryface'], [5, 'shadowsneak'], [10, 'bite'], [15, 'trick'], [21, 'shadowclaw'], [28, 'crunch']],
  '조그만 손으로 물건을 슬쩍 숨겨요. 찾아내면 부끄러워하며 돌려줘요.');
S(54, '그림자망토', 'sh', [60, 80, 55, 55, 55, 85], 90, 130, { to: 55, lv: 40 },
  { b: 'ghost', c: '#3a2a5a', c2: '#e0588a', c3: '#ffd27a', e: 'fierce', m: 'smile', f: ['hands', 'cape'], sz: 1.05 },
  [[1, 'shadowsneak'], [1, 'bite'], [15, 'trick'], [22, 'shadowclaw'], [29, 'crunch'], [35, 'nastyplot'], [41, 'phantom']],
  '망토를 휘두르면 순식간에 사라져요. 밤의 숲을 지키는 그림자 기사.');
S(55, '그림자왕', 'sh', [85, 115, 75, 80, 75, 105], 45, 220, null,
  { b: 'ghost', c: '#2a1a4a', c2: '#e0588a', c3: '#ffd27a', e: 'fierce', m: 'fang', f: ['hands', 'cape', 'crown'], sz: 1.35 },
  [[1, 'shadowsneak'], [1, 'crunch'], [22, 'shadowclaw'], [29, 'trick'], [35, 'nastyplot'], [40, 'phantom'], [46, 'darkpulse'], [52, 'shadowball']],
  '모든 그림자 꿈요정이 우러러보는 왕. 해가 지면 왕관이 은은하게 빛나요.');
// 56-57 별 → 별·꽃 (별사탕)
S(56, '별사탕', 'st', [50, 40, 55, 55, 50, 45], 190, 60, { to: 57, item: 'leafstone' },
  { b: 'star', c: '#ffc0d8', c2: '#ff8ab0', e: 'big', m: 'w', f: ['sugar'], sz: 0.8 },
  [[1, 'twinkle'], [1, 'pound'], [7, 'stardust'], [13, 'swift'], [19, 'wish'], [25, 'starpunch'], [31, 'moonbeam']],
  '달콤한 별사탕 꿈요정. 별사탕 마을 아이들이 제일 좋아하는 친구예요.');
S(57, '별사탕나무', 'st fl', [85, 80, 85, 90, 85, 60], 45, 185, null,
  { b: 'egg', c: '#ffb0cc', c2: '#7fd36a', c3: '#ffd27a', e: 'big', m: 'smile', f: ['tree', 'sugar'], sz: 1.3 },
  [[1, 'twinkle'], [1, 'seedbomb'], [1, 'swift'], [1, 'wish'], [25, 'starpunch'], [31, 'moonbeam'], [37, 'gigadrain'], [43, 'meteor'], [50, 'petaldance']],
  '가지마다 별사탕이 열리는 꿈의 나무. 한 해에 한 번, 하늘에 별사탕을 뿌려요.');
// 58-60 꿈·바람 (나비)
S(58, '꿈애벌레', 'dr', [45, 35, 55, 30, 45, 30], 255, 45, { to: 59, lv: 8 },
  { b: 'bean', c: '#d8f0a8', c2: '#b88ae0', e: 'dot', m: 'smile', f: ['antenna'], sz: 0.7 },
  [[1, 'tackle'], [1, 'sing'], [6, 'harden'], [9, 'confuse']],
  '꿈속에서 사각사각 나뭇잎을 먹어요. 열심히 먹고 자면 고치가 돼요.');
S(59, '꿈고치', 'dr', [55, 25, 80, 35, 70, 25], 120, 75, { to: 60, lv: 15 },
  { b: 'egg', c: '#e8d8c0', c2: '#b88ae0', e: 'closed', m: 'o', f: ['threads'], sz: 0.9 },
  [[1, 'harden'], [8, 'confuse'], [12, 'amnesia']],
  '고치 속에서 무지개 꿈을 꾸고 있어요. 톡톡 두드리면 대답해요.');
S(60, '꿈나비', 'dr wi', [70, 45, 55, 90, 80, 85], 45, 165, null,
  { b: 'round', c: '#f0e0ff', c2: '#c890ff', c3: '#9fe3d0', e: 'big', m: 'smile', f: ['butterfly', 'antenna'], sz: 1.15 },
  [[1, 'confuse'], [1, 'gust'], [15, 'sleeppowder'], [18, 'psybeam'], [23, 'tailwind'], [28, 'airslash'], [34, 'calmmind'], [40, 'psychic'], [46, 'hurricane']],
  '날개에서 꿈가루를 뿌리며 날아요. 가루를 맞으면 하늘을 나는 꿈을 꿔요.');
// 61-62 불 → 불·꿈 (촛불)
S(61, '촛농이', 'fi', [45, 35, 50, 60, 55, 40], 190, 58, { to: 62, item: 'firestone' },
  { b: 'egg', c: '#fff0e0', c2: '#ff8a4a', e: 'dot', m: 'o', f: ['wick', 'drip'], sz: 0.8 },
  [[1, 'ember'], [1, 'growl'], [7, 'confuse'], [13, 'firespin'], [19, 'willowisp'], [25, 'psybeam'], [31, 'flamethrower']],
  '생일 케이크 위 촛불에서 태어났어요. 소원을 빌면 살짝 흔들려요.');
S(62, '촛대요정', 'fi dr', [70, 50, 70, 110, 95, 70], 45, 185, null,
  { b: 'bell', c: '#f8e8d0', c2: '#ff7a3a', c3: '#d79cff', e: 'sleepy', m: 'smile', f: ['candles', 'drip'], sz: 1.25 },
  [[1, 'ember'], [1, 'confuse'], [1, 'willowisp'], [1, 'psybeam'], [31, 'flamethrower'], [37, 'calmmind'], [43, 'psychic'], [49, 'fireblast']],
  '세 갈래 촛불을 든 꿈요정. 잃어버린 기억을 불빛에 비춰 보여 줘요.');
// 63 물·별 고래 (한 단계, 드묾)
S(63, '별고래', 'wa st', [130, 80, 70, 85, 85, 50], 25, 210, null,
  { b: 'blob', c: '#4a6ad0', c2: '#2a3a8a', c3: '#ffd27a', e: 'sleepy', m: 'smile', f: ['spout', 'freckles'], sz: 1.5 },
  [[1, 'watergun'], [1, 'twinkle'], [10, 'rain'], [18, 'bubblebeam'], [26, 'moonbeam'], [34, 'wave'], [42, 'bodyslam'], [50, 'starfall'], [58, 'hydro']],
  '밤하늘 바다를 헤엄치는 커다란 고래. 숨을 쉴 때마다 별가루가 뿜어져 나와요.');
// 64 꿈 시계 (한 단계)
S(64, '시계요정', 'dr', [70, 60, 85, 100, 95, 60], 30, 180, null,
  { b: 'round', c: '#ffe8b0', c2: '#a87a3a', c3: '#d79cff', e: 'dot', m: 'o', f: ['clock'], sz: 1.1 },
  [[1, 'confuse'], [1, 'harden'], [12, 'hypno'], [20, 'psybeam'], [28, 'amnesia'], [36, 'psychic'], [44, 'futurevision'], [52, 'calmmind']],
  '꿈속의 시간을 지키는 요정. 늦잠 자는 꿈요정을 째깍째깍 깨워요.');
// 65-66 별 → 별·땅 (종)
S(65, '종소리', 'st', [55, 50, 70, 50, 70, 35], 120, 70, { to: 66, lv: 36 },
  { b: 'bell', c: '#ffe080', c2: '#c8a040', e: 'closed', m: 'o', f: ['ribbon'], sz: 0.9 },
  [[1, 'twinkle'], [1, 'harden'], [8, 'sing'], [14, 'cometdash'], [20, 'starpunch'], [27, 'cosmic'], [34, 'moonbeam']],
  '딸랑딸랑 맑은 소리를 내요. 소리를 들으면 무서운 꿈이 달아나요.');
S(66, '큰종', 'st ea', [95, 90, 115, 70, 100, 40], 45, 190, null,
  { b: 'bell', c: '#e8c060', c2: '#8a6a2a', c3: '#ff9fc0', e: 'fierce', m: 'o', f: ['ribbon', 'spikes'], sz: 1.4 },
  [[1, 'twinkle'], [1, 'starpunch'], [20, 'cosmic'], [28, 'rockslide'], [36, 'moonbeam'], [42, 'earthquake'], [48, 'meteor'], [54, 'ironwall']],
  '꿈의 탑 꼭대기에 걸려 있었다는 큰 종. 울리면 온 세상 꿈이 맑아진대요.');
// 67-68 물 (작은 물고기) — 초반 낚시 대신 물가 풀숲
S(67, '방울고기', 'wa', [35, 40, 40, 30, 30, 70], 255, 40, { to: 68, lv: 20 },
  { b: 'drop', c: '#ffb070', c2: '#ffffff', e: 'big', m: 'o', f: ['fins'], sz: 0.7 },
  [[1, 'tackle'], [1, 'bubble'], [6, 'waterjet'], [12, 'tailwhip'], [17, 'bite'], [24, 'aquatail']],
  '작은 물고기 꿈요정. 무리 지어 다니다가 놀라면 사방으로 흩어져요.');
S(68, '용고기', 'wa wi', [80, 110, 75, 60, 85, 80], 45, 190, null,
  { b: 'drop', c: '#ff8a4a', c2: '#fff0c8', c3: '#5fb3f0', e: 'fierce', m: 'fang', f: ['fins', 'whiskers', 'tailfin'], sz: 1.35 },
  [[1, 'bite'], [1, 'waterjet'], [20, 'aquatail'], [26, 'wingattack'], [32, 'waterfall'], [38, 'cyclone'], [44, 'crunch'], [50, 'skydive']],
  '폭포를 거슬러 올라 하늘을 나는 법을 배웠어요. 수염이 바람을 읽어요.');
// 69 무속성 콩콩이 (아무 데나)
S(69, '콩콩이', 'no', [55, 55, 50, 45, 50, 55], 255, 48, { to: 70, lv: 20 },
  { b: 'round', c: '#f0e8d8', c2: '#c8b8a0', e: 'dot', m: 'w', f: ['ears'], sz: 0.8 },
  [[1, 'tackle'], [1, 'tailwhip'], [5, 'quick'], [10, 'pound'], [15, 'headbutt'], [21, 'cheer'], [27, 'bodyslam'], [34, 'hyper']],
  '어디에나 사는 흔한 꿈요정. 무엇이든 따라 하는 걸 좋아해요.');
S(70, '콩콩대장', 'no', [85, 90, 75, 60, 70, 85], 90, 150, null,
  { b: 'round', c: '#e8dcc8', c2: '#a8906a', c3: '#e0588a', e: 'fierce', m: 'w', f: ['ears', 'scarf'], sz: 1.15 },
  [[1, 'tackle'], [1, 'quick'], [15, 'headbutt'], [21, 'cheer'], [28, 'bodyslam'], [34, 'focus'], [40, 'hyper'], [46, 'doublehit']],
  '콩콩이 무리의 대장. 빨간 목도리는 대장의 증표예요.');
// 71-73 전설·환상
S(71, '새벽요정', 'st fl', [100, 100, 100, 130, 110, 110], 3, 300, null,
  { b: 'star', c: '#fff0c0', c2: '#ff9fc0', c3: '#7fd36a', e: 'star', m: 'smile', f: ['halo', 'bigwings', 'petals'], sz: 1.5 },
  [[1, 'twinkle'], [1, 'gigadrain'], [30, 'moonbeam'], [40, 'cosmic'], [50, 'petaldance'], [60, 'starfall'], [65, 'sunbeam'], [70, 'wish']],
  '밤이 끝나는 순간에만 모습을 보이는 전설의 꿈요정. 새벽빛이 이 요정의 날개래요.');
S(72, '한밤요정', 'sh dr', [100, 120, 100, 120, 100, 110], 3, 300, null,
  { b: 'ghost', c: '#2a2050', c2: '#d79cff', c3: '#ffd27a', e: 'star', m: 'fang', f: ['crescent', 'cape', 'orbs'], sz: 1.5 },
  [[1, 'shadowsneak'], [1, 'psybeam'], [30, 'nightmare'], [40, 'nastyplot'], [50, 'shadowball'], [60, 'psychic'], [65, 'phantom'], [70, 'darkpulse']],
  '가장 깊은 밤의 꿈을 지키는 전설의 꿈요정. 그림자 동굴 깊은 곳에서 잠들어 있대요.');
S(73, '몽환', 'dr', [110, 110, 110, 110, 110, 110], 3, 320, null,
  { b: 'egg', c: '#ffffff', c2: '#d79cff', c3: '#ffd27a', e: 'star', m: 'smile', f: ['halo', 'butterfly', 'rainbow'], sz: 1.4 },
  [[1, 'pound'], [1, 'confuse'], [20, 'wish'], [30, 'psychic'], [40, 'calmmind'], [50, 'starfall'], [60, 'futurevision'], [70, 'sweetdream']],
  '모든 꿈요정이 태어난 꿈의 어머니. 도감을 거의 다 채운 이에게만 찾아온대요.');

export const SPECIES = {};
for (const s of SP) SPECIES[s.id] = s;
export const DEX_MAX = SP.length;
export const LEGEND = [71, 72, 73];

// 그림자손이 쓰는 '할퀴기'
MOVES.scratchy = { ...M('할퀴기', 'no', 'p', 40, 100, 35), id: 'scratchy' };

// ───────── 아이템 ─────────
// k: ball(잡기 배율 b) heal(hp) cure revive pp evo(진화 돌) rare(레벨 업) repel rope book(teach) key
export const ITEMS = {
  ball: { n: '꿈구슬', k: 'ball', b: 1, price: 200, d: '꿈요정을 잡는 기본 구슬' },
  great: { n: '반짝구슬', k: 'ball', b: 1.5, price: 600, d: '꿈구슬보다 잘 잡혀요' },
  ultra: { n: '별구슬', k: 'ball', b: 2, price: 1200, d: '아주 잘 잡히는 구슬' },
  dusk: { n: '그늘구슬', k: 'ball', b: 1, dark: 3, price: 1000, d: '어두운 곳(그늘 숲·동굴·꿈의 탑)에서 3배 잘 잡혀요' },
  quick: { n: '재빠른구슬', k: 'ball', b: 1, first: 4, price: 1000, d: '싸움 첫 차례에 던지면 4배 잘 잡혀요' },
  master: { n: '꿈의 구슬', k: 'ball', b: 255, price: 0, d: '무엇이든 반드시 잡는 단 하나뿐인 구슬' },
  potion: { n: '꿀물', k: 'heal', hp: 20, price: 300, d: '체력을 20 회복해요' },
  super: { n: '꽃꿀', k: 'heal', hp: 60, price: 700, d: '체력을 60 회복해요' },
  hyper: { n: '별꿀', k: 'heal', hp: 150, price: 1200, d: '체력을 150 회복해요' },
  max: { n: '꿈꿀', k: 'heal', hp: 9999, cure: 1, price: 2500, d: '체력을 모두 회복하고 상태 이상도 고쳐요' },
  cure: { n: '만병 사탕', k: 'cure', price: 400, d: '잠·독·화상·마비를 고쳐요' },
  revive: { n: '깨움 풀잎', k: 'revive', price: 1500, d: '쓰러진 꿈요정을 체력 절반으로 깨워요' },
  ether: { n: '기운 열매', k: 'pp', price: 1000, d: '한 꿈요정의 모든 기술 PP를 10씩 채워요' },
  rare: { n: '쑥쑥 사탕', k: 'rare', price: 0, d: '꿈요정의 레벨이 1 올라요' },
  repel: { n: '쫓기 향', k: 'repel', price: 400, d: '100걸음 동안 약한 야생 꿈요정이 다가오지 않아요' },
  rope: { n: '돌아가기 깃털', k: 'rope', price: 500, d: '마지막에 들른 쉼터로 바로 돌아가요' },
  leafstone: { n: '새싹돌', k: 'evo', price: 3000, d: '어떤 꿈요정을 진화시키는 초록 돌' },
  waterstone: { n: '물방울돌', k: 'evo', price: 3000, d: '어떤 꿈요정을 진화시키는 파란 돌' },
  firestone: { n: '불씨돌', k: 'evo', price: 3000, d: '어떤 꿈요정을 진화시키는 빨간 돌' },
  moonstone: { n: '달조각', k: 'evo', price: 3000, d: '어떤 꿈요정을 진화시키는 은빛 돌' },
  shadowstone: { n: '그늘조각', k: 'evo', price: 3000, d: '어떤 꿈요정을 진화시키는 검은 돌' },
  // 기술책 (그 속성 꿈요정과 무속성 기술은 누구나)
  b_bodyslam: { n: '기술책: 온몸 누르기', k: 'book', teach: 'bodyslam', price: 0 },
  b_seedbomb: { n: '기술책: 씨앗 폭탄', k: 'book', teach: 'seedbomb', price: 0 },
  b_wave: { n: '기술책: 파도타기', k: 'book', teach: 'wave', price: 0 },
  b_flamethrower: { n: '기술책: 화염 방사', k: 'book', teach: 'flamethrower', price: 0 },
  b_airslash: { n: '기술책: 공기 칼날', k: 'book', teach: 'airslash', price: 0 },
  b_earthquake: { n: '기술책: 땅울림', k: 'book', teach: 'earthquake', price: 0 },
  b_moonbeam: { n: '기술책: 달빛 광선', k: 'book', teach: 'moonbeam', price: 0 },
  b_psychic: { n: '기술책: 꿈의 힘', k: 'book', teach: 'psychic', price: 0 },
  b_shadowball: { n: '기술책: 그림자 공', k: 'book', teach: 'shadowball', price: 0 },
  b_rest: { n: '기술책: 낮잠', k: 'book', teach: 'rest', price: 0 },
  b_hyper: { n: '기술책: 전력 돌격', k: 'book', teach: 'hyper', price: 0 },
  b_calmmind: { n: '기술책: 명상', k: 'book', teach: 'calmmind', price: 0 }
};
for (const k in ITEMS) ITEMS[k].id = k;
for (const k in ITEMS) if (ITEMS[k].k === 'book') { const M = MOVES[ITEMS[k].teach]; ITEMS[k].d = M.t === 'no' ? '기술 「' + M.n + '」. 어떤 꿈요정이든 배울 수 있어요' : '기술 「' + M.n + '」. ' + TYPES[M.t].n + ' 속성 꿈요정만 배울 수 있어요'; }

export function canLearnBook(sp, moveId) {
  const t = MOVES[moveId].t;
  return t === 'no' || sp.types.includes(t);
}

// 배지 수에 따라 파는 것
export const SHOP_TIERS = [
  ['ball', 'potion', 'cure', 'repel'],
  ['great', 'super', 'rope'],
  ['revive'],
  ['quick', 'hyper', 'ether'],
  ['ultra', 'dusk'],
  ['leafstone', 'waterstone', 'firestone'],
  ['max', 'moonstone', 'shadowstone'],
  [],
  []
];
export function shopList(badges) {
  const out = [];
  for (let i = 0; i <= Math.min(badges, SHOP_TIERS.length - 1); i++) out.push(...SHOP_TIERS[i]);
  return out;
}

// 경험치: 레벨 L까지 모아야 하는 양
export const expFor = (L) => L <= 1 ? 0 : Math.floor(0.7 * L * L * L);
export const MAX_LV = 100;
