// 루의 달그림자 성: 데이터 (노드에서도 돌아감)
import { PALETTES } from '../../../assets/kemo/char.js';

export const HERO = { id: 'ru', n: '루', ch: PALETTES.wolf };
// 구할 친구 차례 (검사기가 이 차례대로 구해지는지 확인)
export const ORDER = ['kongi', 'nabi', 'miyu', 'bori', 'poko', 'koko', 'toto', 'momo'];
const ARI = { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' };
// 친구: ability = 구하면 배우는 능력, job = 야영지에서 해 주는 일
export const FRIENDS = {
  kongi: { n: '콩이', ch: PALETTES.dog, ability: 'dash', job: 'travel',
    save: ['루! 진짜 루야? 문지기 갑옷 안에 꼼짝없이 갇혀 있었어!', '성 안이 온통 달그림자야. 다들 여기저기 갇혀 있을 거야.', '내 달리기 비법을 알려 줄게. 바람처럼 휙!'],
    talk: ['등불끼리는 달빛 길로 이어져 있어. 내가 길잡이를 할게!', '불이 켜진 등불이라면 어디든 데려다줄 수 있어.'] },
  nabi: { n: '나비', ch: { animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' }, ability: 'double', job: 'compass',
    save: ['후아, 부엉 박사님 책 속에 갇혀서 숨바꼭질만 하고 있었어.', '술래는 늘 나였는데, 이번엔 루가 나를 찾았네!', '공중에서 한 번 더 뛰는 법, 고양이라면 다 안다구.'],
    talk: ['숨은 보물은 내 코를 못 속여. 지도에 반짝이로 표시해 둘게!', '벽에 금이 가 있으면 한번 때려 봐. 비밀 방일지도 몰라.'] },
  miyu: { n: '미유', ch: PALETTES.cat, ability: 'wall', job: 'shop',
    save: ['루~! 시계 바늘에 묶여서 같은 시간만 빙글빙글 돌고 있었어.', '고마워! 이제 내 차례야. 고양이 발톱으로 벽을 타는 법!', '야영지에 작은 카페를 열게. 간식이랑 부적도 팔 거야.'],
    talk: ['어서 와! 오늘의 추천은 달빛 쿠키야.', '부적 칸이 모자라면 말해. 칸을 늘려 주는 주머니가 있어.'] },
  bori: { n: '보리', ch: PALETTES.bear, ability: 'slam', job: 'forge',
    save: ['으으, 추워… 거미줄 얼음 속에 갇혀 있었어. 고마워, 루.', '곰의 힘을 보여 줄게. 공중에서 아래로 쿵! 금 간 바닥쯤은 문제없어.', '야영지에 대장간을 차릴게. 달빛 광석을 가져오면 무기를 벼려 줄게.'],
    talk: ['달빛 광석이 있으면 무기를 더 튼튼하게 만들 수 있어.', '망치는 느리지만 한 방이 묵직하지. 취향대로 골라.'] },
  poko: { n: '포코', ch: PALETTES.tanuki, ability: 'swim', job: 'hint',
    save: ['꼬르륵… 메기 왕 배 속은 너무 깜깜했어!', '물고기로 둔갑하던 요령으로 헤엄치는 법을 알려 줄게.', '어디로 가야 할지 모르겠으면 나한테 물어봐. 냄새로 다 알아.'],
    talk: [] },
  koko: { n: '코코', ch: PALETTES.fox, ability: 'fire', job: 'mana',
    save: ['루! 가라앉은 서고에서 가재가 나를 집게로 꼭 잡고 안 놔줬어.', '아리 선생님한테 배운 여우불, 너한테도 알려 줄게. 얼음쯤은 금방 녹아!', '마력 수련이 하고 싶으면 야영지로 와.'],
    talk: ['여우불은 마력을 써. 몬스터를 때리면 마력이 차올라.', '수련하면 마력 그릇이 커져.'] },
  toto: { n: '토토', ch: PALETTES.rabbit, ability: 'high', job: 'heal',
    save: ['깡총! 박쥐 공작이 나를 달 시계추에 매달아 놨었어.', '토끼 다리 힘을 빌려줄게. 지금보다 훨씬 높이 뛸 수 있어!', '야영지에서 회복술을 가르쳐 줄게. 더 빨리, 더 많이!'],
    talk: ['다치면 가만히 서서 회복 버튼을 눌러. 마력이 체력이 돼.', '회복술을 익히면 한 번에 더 많이 나아.'] },
  momo: { n: '모모', ch: PALETTES.hamster, ability: null, job: 'snack',
    save: ['어? 루? 얼음 창고에 숨겨 둔 간식 지키다가 그대로 얼어 버렸지 뭐야.', '헤헤, 구해 줘서 고마워. 이건 내 특제 해바라기씨 빵이야!', '먹으면 힘이 펄펄 날 거야. 하트가 하나 늘어날걸?'],
    talk: ['다들 모였네! 이제 아리만 데려오면 돼.', '아리도 사실은 외로웠던 것 같아.'] },
  ari: { n: '아리', ch: ARI, ability: null, job: null, save: [], talk: ['…고마워. 다음 보름달엔 진짜 축제를 같이 하자.', '달거울은 내가 매일 닦아 둘게. 다시는 그림자가 새지 않게.'] }
};
// 능력
export const ABIL = {
  dash: { n: '바람 대시', d: '대시 버튼으로 휙 앞으로! 공중에서도 한 번. 그림자 장막도 뚫고 지나가요.', key: '대시' },
  double: { n: '이단 점프', d: '공중에서 점프를 한 번 더 할 수 있어요.', key: '점프 두 번' },
  wall: { n: '벽 타기', d: '공중에서 벽 쪽을 누르면 매달려 미끄러지고, 점프로 벽을 차고 올라가요. 미끄러운 벽은 안 돼요.', key: '벽 + 점프' },
  slam: { n: '아래 찍기', d: '공중에서 아래 + 능력 버튼. 금 간 바닥을 부수고 둘레의 몬스터에게 충격을 줘요.', key: '공중 아래 + 능력' },
  swim: { n: '헤엄치기', d: '물속을 자유롭게 헤엄쳐요. 점프 버튼으로 위로, 물 밖으로 뛰어오를 수도 있어요.', key: '물속 점프' },
  fire: { n: '여우불', d: '능력 버튼으로 여우불을 쏴요. 마력이 들고, 얼음을 녹이고 멀리 있는 몬스터를 맞혀요.', key: '능력' },
  high: { n: '높이 뛰기', d: '토끼처럼 훨씬 높이 뛰어요. 미끄러운 벽 위로도 올라갈 수 있어요.', key: '점프' }
};
// 무기: dmg 피해, reach 길이(칸), cd 한 번 휘두르는 시간(초), combo 이어 치기 수
export const WEAPONS = {
  stick: { n: '나무 검', dmg: 5, reach: 1.5, cd: 0.3, combo: 3, col: '#c99a62', d: '루가 처음부터 들고 온 연습용 검. 무난해요.' },
  claw: { n: '늑대 발톱', dmg: 4, reach: 1.15, cd: 0.19, combo: 4, col: '#e6e0f2', d: '짧지만 아주 빨라요. 넷째 타가 묵직해요.' },
  spear: { n: '달빛 창', dmg: 6, reach: 2.5, cd: 0.36, combo: 2, col: '#9fd0ff', d: '멀리서 안전하게 찔러요.' },
  greatsword: { n: '기사 대검', dmg: 11, reach: 2.0, cd: 0.5, combo: 2, col: '#d8d8e8', d: '느리지만 한 방이 커요.' },
  hammer: { n: '서리 망치', dmg: 15, reach: 1.6, cd: 0.62, combo: 1, col: '#9fe8ff', d: '아주 느리고 아주 세요. 맞은 몬스터를 크게 밀쳐 내요.' },
  starsword: { n: '별빛 검', dmg: 10, reach: 2.0, cd: 0.27, combo: 3, col: '#ffe27a', d: '성 깊은 곳에 잠든 전설의 검. 빠르고 세요.' }
};
export const WEAPON_ORDER = ['stick', 'claw', 'spear', 'greatsword', 'hammer', 'starsword'];
export const FORGE = [{ ore: 1, coin: 60 }, { ore: 2, coin: 150 }, { ore: 3, coin: 300 }]; // 강화 +1~+3, 한 단계에 피해 +25%
// 부적: cost = 부적 칸
export const CHARMS = {
  swift: { n: '날쌘 부적', cost: 2, d: '공격이 25% 빨라져요.' },
  reach: { n: '긴 손톱 부적', cost: 1, d: '공격 길이가 25% 늘어나요.' },
  magnet: { n: '동전 자석', cost: 1, d: '떨어진 동전이 저절로 날아와요.' },
  dashguard: { n: '그림자 망토', cost: 2, d: '대시하는 동안 다치지 않아요.' },
  spikes: { n: '가시 신발', cost: 1, d: '가시에 찔려도 피해가 없고, 뒤로 돌아가기만 해요.' },
  lucky: { n: '네잎 부적', cost: 1, d: '몬스터가 동전을 50% 더 떨어뜨려요.' },
  focus: { n: '달빛 흡수', cost: 1, d: '때릴 때 마력이 60% 더 차요.' },
  heal: { n: '빠른 회복', cost: 1, d: '회복하는 데 걸리는 시간이 40% 줄어요.' },
  fire: { n: '여우불 구슬', cost: 2, d: '여우불이 두 배로 세지고 커져요.' },
  moon: { n: '별의 가호', cost: 2, d: '하트가 두 칸 이하이면 공격이 50% 세져요.' },
  tough: { n: '튼튼 부적', cost: 3, d: '하트가 2칸 늘어나요.' },
  iron: { n: '철벽 부적', cost: 1, d: '다친 뒤 무적 시간이 60% 길어져요.' },
  compass: { n: '보물 나침반', cost: 1, d: '지도에 아직 못 찾은 보물이 모두 보여요.' },
  quake: { n: '큰 울림', cost: 1, d: '아래 찍기 충격파가 훨씬 넓어져요.' }
};
export const CHARM_ORDER = ['swift', 'reach', 'magnet', 'dashguard', 'spikes', 'lucky', 'focus', 'heal', 'fire', 'moon', 'tough', 'iron', 'compass', 'quake'];
export const START_SLOTS = 3;
// 미유의 카페
export const SHOP = [
  { id: 'cookie', n: '달빛 쿠키', price: 25, d: '먹으면 하트 2칸 회복 (최대 3개, 멈춤 화면에서 먹어요)' },
  { id: 'slot', n: '부적 주머니', price: 120, d: '부적 칸 +1', max: 3 },
  { id: 'charm:tough', price: 220 },
  { id: 'charm:iron', price: 90 },
  { id: 'charm:compass', price: 60 },
  { id: 'charm:quake', price: 110 }
];
export const COOKIE_MAX = 3;
export const MANA_UP = [{ coin: 80 }, { coin: 200 }];   // 코코의 마력 수련: 마력 +10
export const HEAL_UP = [{ coin: 70 }, { coin: 180 }];   // 토토의 회복술: 한 번에 +1칸 더, 마력 덜 씀
export const MAP_PRICE = 40;                           // 콩이의 구역 지도
export const HP0 = 5, MP0 = 30, HEART_SHARDS = 3, MANA_SHARDS = 3;

// 몬스터. ai: walk 걷기 · fly 날기 · guard 방패 · shoot 쏘기 · hop 뛰기 · charge 돌진 · drop 고드름 · swim 헤엄 · swoop 급강하
export const FOES = {
  slime: { n: '악몽 슬라임', hp: 10, dmg: 1, ai: 'walk', sp: 1.5, w: 0.95, h: 0.75, coin: 2, col: '#a27ae0' },
  bat: { n: '꿈박쥐', hp: 6, dmg: 1, ai: 'fly', sp: 2.6, w: 0.8, h: 0.6, coin: 2, col: '#6a4aa8' },
  armor: { n: '빈 갑옷', hp: 26, dmg: 1, ai: 'guard', sp: 1.3, w: 0.95, h: 1.7, coin: 6, col: '#8d93a8' },
  book: { n: '날아다니는 책', hp: 9, dmg: 1, ai: 'fly', sp: 3, w: 0.9, h: 0.7, coin: 3, col: '#c0504a', wave: 1 },
  ink: { n: '잉크 유령', hp: 12, dmg: 1, ai: 'shoot', sp: 1, w: 0.9, h: 1.1, coin: 3, col: '#3a3a6a', shot: 'ink', rate: 2.6, float: true },
  candle: { n: '촛불 도깨비', hp: 14, dmg: 1, ai: 'hop', sp: 2.4, w: 0.8, h: 1.0, coin: 4, col: '#f0d070', shot: 'fire', rate: 3 },
  mouse: { n: '태엽 쥐', hp: 10, dmg: 1, ai: 'charge', sp: 2.2, w: 0.9, h: 0.65, coin: 3, col: '#b08a5a' },
  cogbat: { n: '톱니 박쥐', hp: 9, dmg: 1, ai: 'fly', sp: 3.2, w: 0.85, h: 0.7, coin: 3, col: '#c0a040' },
  spring: { n: '용수철 인형', hp: 18, dmg: 1, ai: 'hop', sp: 3, w: 0.9, h: 1.3, coin: 5, col: '#e0708a' },
  snowman: { n: '눈사람', hp: 22, dmg: 1, ai: 'shoot', sp: 0.8, w: 1.0, h: 1.4, coin: 5, col: '#f4f8ff', shot: 'snow', rate: 2.4 },
  icebat: { n: '얼음 박쥐', hp: 10, dmg: 1, ai: 'swoop', sp: 3.4, w: 0.85, h: 0.6, coin: 4, col: '#8fd8f0' },
  icicle: { n: '고드름', hp: 6, dmg: 1, ai: 'drop', sp: 0, w: 0.7, h: 1.0, coin: 2, col: '#cfefff' },
  rat: { n: '하수구 쥐', hp: 14, dmg: 1, ai: 'charge', sp: 2.6, w: 0.95, h: 0.7, coin: 4, col: '#8a8078' },
  frog: { n: '늪 개구리', hp: 16, dmg: 1, ai: 'hop', sp: 3.2, w: 0.95, h: 0.8, coin: 4, col: '#6ab06a' },
  fish: { n: '가시 물고기', hp: 12, dmg: 1, ai: 'swim', sp: 2.4, w: 1.0, h: 0.6, coin: 4, col: '#f09a5a' },
  eel: { n: '번개 장어', hp: 18, dmg: 2, ai: 'swim', sp: 3.6, w: 1.6, h: 0.5, coin: 6, col: '#e8e070' },
  crow: { n: '달밤 까마귀', hp: 14, dmg: 1, ai: 'swoop', sp: 4, w: 0.95, h: 0.7, coin: 5, col: '#3a3450' },
  wisp: { n: '도깨비불', hp: 12, dmg: 1, ai: 'shoot', sp: 1.4, w: 0.8, h: 0.8, coin: 5, col: '#8fe0ff', shot: 'wisp', rate: 2.2, float: true },
  imp: { n: '굴뚝 도깨비', hp: 20, dmg: 1, ai: 'hop', sp: 3.4, w: 0.9, h: 1.0, coin: 6, col: '#5a4a4a' },
  knight: { n: '그림자 기사', hp: 40, dmg: 2, ai: 'guard', sp: 2, w: 1.0, h: 1.8, coin: 10, col: '#4a3a7a' },
  eye: { n: '그림자 눈', hp: 24, dmg: 1, ai: 'shoot', sp: 1, w: 1.0, h: 1.0, coin: 8, col: '#7a4ac0', shot: 'eye', rate: 2, float: true }
};
// 보스: hp, 이름, 나올 때 말, 쓰러질 때 말
export const BOSSES = {
  gate: { n: '녹슨 문지기', hp: 130, say: '성문을… 지킨다… 아무도… 들이지 않는다…', die: '삐걱… 이제야… 쉴 수 있겠군…' },
  owl: { n: '부엉 박사', hp: 170, say: '부엉! 내 서재에 함부로 들어오다니. 숙제를 내 주마!', die: '부엉… 책이 다 젖었어… 아니, 다 찢어졌어…' },
  clock: { n: '태엽 기사', hp: 230, say: '째깍. 째깍. 네 시간은 여기서 멈춘다.', die: '째…깍… 태엽이… 다 풀렸…다…' },
  spider: { n: '서리 거미', hp: 270, say: '스스스… 얼음 거미줄에 걸린 걸 환영해…', die: '스스… 따뜻해… 싫어…' },
  catfish: { n: '늪 메기 왕', hp: 300, say: '꾸르르륵! 내 연못에서 첨벙대는 녀석은 누구냐!', die: '꾸르… 배가… 홀쭉해졌다…' },
  crab: { n: '큰 가재', hp: 330, say: '찰칵찰칵! 반짝이는 건 다 내 거야!', die: '찰칵… 집게가… 저려…' },
  duke: { n: '달박쥐 공작', hp: 400, say: '흐흐흐, 보름달 아래 춤을 추자꾸나. 네가 쓰러질 때까지!', die: '내… 망토가… 달빛에 타 버렸어…' },
  shadow: { n: '달그림자', hp: 560, say: '…모두 잠들어라. 영원한 보름밤 속에서.', die: '…빛이… 너무… 밝다…' },
  ari: { n: '그림자에 갇힌 아리', hp: 360, say: '오지 마! 다들 날 두고 갈 거잖아…!', die: '…루? 다들… 와 줬구나…' }
};
// 몬스터 색 묶음 (구역 그림)
export const AREA_LOOK = {
  A: { sky: ['#1b1838', '#2e2756'], wall: '#4a4268', wall2: '#5d5582', edge: '#8a80b8', bg: '#2a2449', moss: '#5e8a6a' },
  B: { sky: ['#1c1528', '#2b1e36'], wall: '#5a3e3a', wall2: '#6e4c44', edge: '#c09060', bg: '#2e2028', moss: '#8a6a40' },
  C: { sky: ['#191a2c', '#2a2c44'], wall: '#5a5248', wall2: '#6e6656', edge: '#d8b860', bg: '#262632', moss: '#8a7a40' },
  D: { sky: ['#101a2c', '#1c3048'], wall: '#4a6a8a', wall2: '#5a80a4', edge: '#cfefff', bg: '#1a2a40', moss: '#9fd8f0' },
  E: { sky: ['#0e1a1c', '#18302e'], wall: '#3e5a50', wall2: '#4a6c60', edge: '#7ab8a0', bg: '#162a28', moss: '#5a9a6a' },
  F: { sky: ['#141030', '#3a2a66'], wall: '#5a4a7a', wall2: '#6c5a90', edge: '#ffd27a', bg: '#251c46', moss: '#7a6aa8' },
  G: { sky: ['#0a0614', '#241238'], wall: '#3a2a5a', wall2: '#4a3670', edge: '#ff9fc0', bg: '#1a1030', moss: '#8a5ac0' }
};
// 상자 안: coin80 · ore · charm:id · 무기 id
export function chestInfo(item) {
  if (!item) return null;
  if (item.startsWith('coin')) return { t: 'coin', v: +item.slice(4) };
  if (item === 'ore') return { t: 'ore', v: 1 };
  if (item.startsWith('charm:')) return { t: 'charm', id: item.slice(6) };
  if (WEAPONS[item]) return { t: 'weapon', id: item };
  return null;
}
// 안내판 글
export const SIGNS = {
  gate: '「달그림자 성」 — 보름달이 가장 밝은 밤, 성의 달거울이 깨지고 그림자가 흘러나왔다.',
  crack: '분수 아래 돌바닥에 금이 가 있다. 아주 세게 내려찍으면 부서질 것 같다.',
  well: '깊은 우물. 둘레의 담이 너무 높다. 벽을 타고 오를 수 있다면…',
  library: '도서관 탑. 「조용히! 책은 날아다니지 않습니다.」 …라고 쓰여 있지만 날아다닌다.',
  owl: '「위층 천문대: 관계자 외 출입 금지 — 부엉 박사」 열람실 문은 도서관 열쇠로 열린다.',
  moon: '탑 꼭대기. 커다란 보름달이 손에 닿을 것처럼 가깝다. 달 한가운데 그림자가 일렁인다.',
  clock: '시계탑의 시계는 자정 1분 전에 멈춰 있다. 위층 문은 태엽 열쇠로 열린다.',
  frozen: '문자판 뒤쪽 통로가 꽁꽁 얼어붙었다. 뜨거운 불꽃이라면 녹일 수 있을 텐데.',
  spider: '아래층에서 스스스… 하는 소리가 난다. 바닥 문은 얼음 열쇠로 열린다.',
  duke: '고양이 탑 지붕. 아래 둥지에서 박쥐 날갯소리가 요란하다.',
  throne: '머리 위로 왕좌로 가는 구멍. 벽이 미끄러워 매달릴 수 없다. 아주 높이 뛰어야 한다.',
  ari: '벽에 어린 여우의 낙서: 「다들 축제가 끝나면 집에 가 버려. 보름밤이 끝나지 않으면 좋겠어.」',
  mirror: '달거울. 금이 간 거울 속에 달빛이 고여 있다.'
};
export const STORY = {
  intro: [
    ['ru', '보름달 축제 날 밤, 친구들이 달그림자 성을 구경하러 갔다가 돌아오지 않았다.'],
    ['ru', '성 꼭대기의 달거울에서 검은 그림자가 흘러나와 성을 통째로 삼켜 버렸다고 한다.'],
    ['ru', '…다들 기다려. 내가 꼭 찾아낼게!'],
    ['sys', '성 곳곳에 갇힌 친구들을 구하면 새 능력을 배워 못 가던 길이 열려요. 등불에서 쉬면 저장돼요.']
  ],
  shadowHint: '달그림자를 이기면 성이 깨어나요. 친구 여덟 명을 모두 구하고 지도를 90% 넘게 채우면… 무언가 달라질지도?',
  normal: [
    ['ru', '달그림자가 흩어지자 성에 아침 햇살이 들어왔다.'],
    ['kongi', '해냈다! 루, 최고야!'],
    ['ru', '…그런데 달거울 속에서 누가 울고 있던 것 같아.'],
    ['sys', '보통 결말. 친구 여덟 명을 모두 구하고 지도를 90% 넘게 채운 뒤 다시 도전하면 진짜 결말을 볼 수 있어요.']
  ],
  trueA: [
    ['ru', '…이 울음소리. 아리?'],
    ['koko', '아리 선생님이 그림자 속에 있어! 다 같이 불러 보자!'],
    ['sys', '친구들의 빛이 그림자를 걷어 낸다. 그 안에서 아리가 몸을 웅크리고 있다.']
  ],
  trueB: [
    ['ari', '…축제가 끝나면 다들 집에 가잖아. 그래서 보름밤이 끝나지 않게 하고 싶었어.'],
    ['ari', '달거울에 소원을 빌었는데, 그림자가 쏟아져 나와서… 나도 멈출 수가 없었어.'],
    ['ru', '바보. 축제가 끝나도 우린 친구잖아. 다음 보름에도, 그다음에도 같이 놀자.'],
    ['nabi', '숨바꼭질 술래는 이번엔 아리야!'],
    ['ari', '…응. 고마워, 다들.'],
    ['sys', '진짜 결말. 달그림자 성은 이제 친구들의 놀이터가 되었다. 끝까지 함께해 줘서 고마워요!']
  ]
};
export const AREAS = {
  A: { n: '성문 마당', stage: 0 },
  B: { n: '도서관 탑', stage: 1 },
  C: { n: '시계탑', stage: 2 },
  D: { n: '얼음 지하실', stage: 3 },
  E: { n: '지하 수로', stage: 4 },
  F: { n: '달빛 지붕', stage: 6 },
  G: { n: '달의 왕좌', stage: 7 }
};
// 포코의 힌트: 지금 단계에서 가야 할 곳
export const HINTS = [
  '동쪽 기사 회랑 끝에 커다란 갑옷이 서 있대. 콩이 냄새가 거기서 나.',
  '분수 안뜰 왼쪽 위 검은 장막, 대시로 뚫고 들어가 봐. 도서관 탑이야.',
  '분수 안뜰 오른쪽 위 성벽, 이단 점프라면 올라갈 수 있어. 그 끝에 시계탑이 있어.',
  '동쪽 끝 우물 마당의 높은 담, 벽을 타면 넘을 수 있어. 아래는 얼음 지하실이야.',
  '분수 안뜰 한가운데 금 간 바닥을 아래 찍기로 부숴 봐. 지하 수로로 이어져.',
  '메기 왕 연못 아래 깊은 물, 이젠 헤엄칠 수 있잖아. 수문 열쇠는 물레방아 아래 물속에 있어.',
  '시계 문자판의 얼어붙은 통로를 여우불로 녹여 봐. 지붕으로 나갈 수 있어.',
  '달맞이 지붕 위 미끄러운 기둥, 높이 뛰기로 올라가면 왕좌야. 얼음 창고 깊은 곳에 모모도 있대!',
  '이제 왕좌로! 달그림자를 물리치자.'
];
