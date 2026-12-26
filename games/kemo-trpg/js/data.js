// 케모미미 주사위 왕국: 모험가·기술·적·물건 표 (이야기는 story.js)
import { PALETTES } from '../../../assets/kemo/char.js';

export const STATS = { might: '힘', agi: '재주', wis: '지혜', cha: '매력', luck: '운' };
export const STAT_ICON = { might: '💪', agi: '🦶', wis: '📖', cha: '💬', luck: '🍀' };

export const ARI = { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' };
export const NOAH = { animal: 'gumiho', hair: '#5b4a86', hair2: '#40346a', eye: '#ffd27a', cloth: '#2c2350' };

// 기술: to(대상) foe|foes|ally|allies|self, d(주사위 [개수, 면]), s(더할 능력), hits, hit(명중 보너스), crit(이 숫자부터 치명타)
//       stun·burn·mark·buff·taunt·counter(턴 수), heal, shield, hide, cd(다시 쓰기까지 차례)
export const HEROES = {
  miyu: { name: '미유', job: '모험가', ch: PALETTES.cat, hp: 23, def: 12, st: { might: 1, agi: 2, wis: 1, cha: 2 }, atk: { d: [1, 8], s: 'agi' },
    desc: '뭐든 고르게 잘하는 리더. 처음 하기 좋아요.', sk: [
      { n: '연속 베기', to: 'foe', d: [1, 6], s: 'agi', hits: 2, cd: 2, t: '한 적을 두 번 벤다' },
      { n: '힘내자냥!', to: 'allies', buff: 3, cd: 4, t: '3턴 동안 모두 명중과 피해 +2' }],
    say: { ok: '봤지? 일단 해 보는 거라냥!', crit: '최고다냥! 한 번 더!', no: '으앗, 미끄러졌다냥!', go: '다 같이 가자냥!' } },
  koko: { name: '코코', job: '장난술사', ch: PALETTES.fox, hp: 20, def: 12, st: { might: 0, agi: 2, wis: 3, cha: 1 }, atk: { d: [1, 8], s: 'wis' },
    desc: '여우불과 눈속임으로 적을 골탕 먹여요.', sk: [
      { n: '여우불', to: 'foe', d: [1, 8], s: 'wis', burn: 3, cd: 2, t: '맞은 적이 3턴 동안 불탄다' },
      { n: '눈속임', to: 'foe', d: [1, 4], s: 'wis', stun: 1, hit: 2, cd: 4, t: '맞은 적은 한 턴 쉰다' }],
    say: { ok: '히히, 계획대로야!', crit: '이건 나도 놀랐어!', no: '들켰다? 그럼 다음 장난!', go: '골탕 먹여 줄 시간이야!' } },
  ru: { name: '루', job: '달빛 검사', ch: PALETTES.wolf, hp: 25, def: 13, st: { might: 3, agi: 2, wis: 0, cha: 0 }, atk: { d: [1, 10], s: 'might' },
    desc: '한 방이 묵직한 검사. 말주변은 없어요.', sk: [
      { n: '달빛 베기', to: 'foe', d: [2, 8], s: 'might', cd: 2, t: '강하게 한 번 벤다' },
      { n: '반격 자세', to: 'self', counter: 2, shield: 6, cd: 3, t: '막고, 맞으면 되받아친다' }],
    say: { ok: '…별거 아니야.', crit: '달이 도와줬어.', no: '…못 본 걸로 해 줘.', go: '…내가 앞에 설게.' } },
  bori: { name: '보리', job: '방패 기사', ch: PALETTES.bear, hp: 32, def: 13, st: { might: 3, agi: 0, wis: 1, cha: 1 }, atk: { d: [1, 8], s: 'might' },
    desc: '튼튼한 몸으로 친구들을 지켜요.', sk: [
      { n: '꿀밤 망치', to: 'foe', d: [1, 8], s: 'might', stun: 1, cd: 4, t: '맞은 적은 한 턴 쉰다' },
      { n: '모두 내 뒤로', to: 'self', taunt: 2, shield: 12, cd: 3, t: '2턴 동안 공격을 대신 받는다' }],
    say: { ok: '천천히 하니까 되네~', crit: '어라, 힘 조절을 깜빡했네~', no: '음~ 졸려서 그래.', go: '다들 내 뒤에 있어~' } },
  toto: { name: '토토', job: '치유사', ch: PALETTES.rabbit, hp: 20, def: 11, st: { might: 0, agi: 1, wis: 3, cha: 2 }, atk: { d: [1, 6], s: 'wis' },
    desc: '동료를 치료해 오래 버티게 해 줘요.', sk: [
      { n: '당근 수프', to: 'ally', heal: [2, 8], s: 'wis', cd: 2, t: '한 명을 많이 치료한다' },
      { n: '반창고 비', to: 'allies', heal: [1, 6], s: 'wis', cd: 4, t: '모두를 치료한다' }],
    say: { ok: '휴, 다행이다!', crit: '와아, 나 방금 멋있었어?', no: '괜찮아, 안 다쳤으면 됐어!', go: '다치면 바로 말해 줘!' } },
  kongi: { name: '콩이', job: '정찰병', ch: PALETTES.dog, hp: 22, def: 13, st: { might: 1, agi: 3, wis: 0, cha: 2 }, atk: { d: [1, 8], s: 'agi' },
    desc: '빠른 발로 먼저 움직이고 약점을 찾아요.', sk: [
      { n: '전력 질주', to: 'foe', d: [2, 6], s: 'agi', hit: 5, cd: 2, t: '거의 빗나가지 않는다' },
      { n: '약점 찾기', to: 'foe', d: [1, 4], s: 'agi', mark: 3, hit: 3, cd: 3, t: '3턴 동안 그 적이 받는 피해 +3' }],
    say: { ok: '멍! 내가 해냈어!', crit: '멍멍! 하늘까지 뛰겠어!', no: '깨갱… 다시 하면 안 돼?', go: '멍! 저기까지 경주야!' } },
  momo: { name: '모모', job: '떠돌이 요리사', ch: PALETTES.hamster, hp: 24, def: 11, st: { might: 1, agi: 1, wis: 1, cha: 3 }, atk: { d: [1, 8], s: 'cha' },
    desc: '간식으로 회복하고 볼주머니로 쏴요.', sk: [
      { n: '볼주머니 대포', to: 'foes', d: [1, 6], s: 'cha', cd: 3, t: '모든 적을 공격한다' },
      { n: '간식 나눔', to: 'ally', heal: [1, 8], s: 'cha', buff: 2, cd: 2, t: '한 명을 치료하고 힘을 북돋운다' }],
    say: { ok: '냠, 식은 죽 먹기!', crit: '잔칫상이다!', no: '배고파서 그래… 아까 먹었는데도.', go: '빨리 끝내고 밥 먹자!' } },
  poko: { name: '포코', job: '둔갑술사', ch: PALETTES.tanuki, hp: 22, def: 12, st: { might: 1, agi: 1, wis: 3, cha: 1 }, atk: { d: [1, 8], s: 'wis' },
    desc: '나뭇잎 한 장으로 막고 휘몰아쳐요.', sk: [
      { n: '나뭇잎 회오리', to: 'foes', d: [1, 6], s: 'wis', cd: 3, t: '모든 적을 공격한다' },
      { n: '바위 둔갑', to: 'ally', shield: 14, cd: 3, t: '한 명을 단단한 바위로 감싼다' }],
    say: { ok: '둔갑 성공! 진짜로!', crit: '할머니, 보고 계세요?', no: '꼬리가 삐져나왔네…', go: '이번엔 진짜 성공할 거야!' } },
  nabi: { name: '나비', job: '그림자 궁수', ch: { animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' }, hp: 20, def: 13, st: { might: 0, agi: 3, wis: 2, cha: 0 }, atk: { d: [1, 8], s: 'agi' },
    desc: '숨었다가 급소를 노리는 조용한 사냥꾼.', sk: [
      { n: '급소 노리기', to: 'foe', d: [1, 10], s: 'agi', crit: 16, cd: 2, t: '주사위 16부터 치명타' },
      { n: '그림자 숨기', to: 'self', hide: 1, cd: 3, t: '숨는다. 다음 공격 피해 두 배' }],
    say: { ok: '쉿… 끝났어.', crit: '…들렸어? 완벽한 소리.', no: '누가 킥킥댔어?', go: '쉿… 소리로 다 알아.' } }
};
export const HERO_IDS = Object.keys(HEROES);

export const ITEMS = {
  potion: { n: '회복 물약', e: '🧪', t: '한 명을 14 치료한다', price: 15, use: 1 },
  bomb: { n: '반짝 폭탄', e: '🎆', t: '싸움에서 모든 적에게 피해 (2d6)', price: 20 },
  rope: { n: '튼튼한 밧줄', e: '🪢', t: '어떤 길에서는 쓸모가 있다', price: 15, one: 1 },
  charm: { n: '방울 부적', e: '🔔', t: '모두의 방어 +1', price: 40, one: 1 },
  whet: { n: '달빛 숫돌', e: '🌙', t: '모두의 공격 피해 +1', price: 40, one: 1 },
  candy: { n: '별사탕', e: '🍬', t: '별아이가 준 선물. 낮처럼 환하게 빛난다', one: 1 }
};
export const SHOP = ['potion', 'bomb', 'rope', 'charm', 'whet'];

// 적: big(크게 때리기: 한 턴 힘을 모은 뒤), every(몇 번째 차례마다), all(모두에게)
export const FOES = {
  slime:  { n: '그림자 슬라임', hp: 17, def: 9, hit: 4, d: [1, 6], art: 'slime', size: .7, i: 0 },
  bat:    { n: '등불 박쥐', hp: 12, def: 12, hit: 5, d: [1, 4], art: 'bat', size: .55, i: 4 },
  vine:   { n: '가시덩굴', hp: 22, def: 10, hit: 5, d: [1, 6], art: 'vine', size: .85, i: 1 },
  golem:  { n: '이끼 골렘', hp: 67, def: 11, hit: 6, d: [2, 6], art: 'golem', size: 1.25, i: -1, big: { n: '돌주먹', d: [3, 8], every: 4 } },
  owl:    { n: '잠 못 드는 부엉이', hp: 99, def: 12, hit: 6, d: [2, 5], art: 'owl', size: 1.45, i: 2, big: { n: '울부짖는 돌풍', d: [2, 7], every: 4, all: 1 } },
  paper:  { n: '종이 요정', hp: 17, def: 12, hit: 6, d: [1, 5], art: 'paper', size: .6, i: 4 },
  ink:    { n: '잉크 유령', hp: 27, def: 11, hit: 5, d: [1, 7], art: 'ink', size: .85, i: 1 },
  octo:   { n: '잉크 대왕문어', hp: 105, def: 11, hit: 6, d: [2, 5], art: 'octo', size: 1.4, i: 1, big: { n: '잉크 폭풍', d: [2, 7], every: 4, all: 1 } },
  guard:  { n: '고블린 경비', hp: 27, def: 12, hit: 5, d: [1, 7], art: 'goblin', size: .85, i: 1 },
  king:   { n: '고블린 왕 뿔뿔이', hp: 83, def: 12, hit: 6, d: [2, 6], art: 'king', size: 1.2, i: 2, big: { n: '금화 던지기', d: [4, 7], every: 4 } },
  armor:  { n: '별지기 갑옷', hp: 34, def: 13, hit: 5, d: [1, 8], art: 'armor', size: 1, i: 0 },
  shade:  { n: '그림자 분신', hp: 26, def: 12, hit: 5, d: [1, 8], art: 'shade', size: .9, i: 2 },
  mask:   { n: '춤추는 가면', hp: 14, def: 11, hit: 4, d: [1, 6], art: 'mask', size: .6, i: 3 },
  smoke:  { n: '탄내 연기', hp: 25, def: 10, hit: 5, d: [1, 7], art: 'ink', size: .85, i: 1 },
  cbat:   { n: '백작의 박쥐', hp: 17, def: 13, hit: 5, d: [1, 6], art: 'bat', size: .6, i: 4 },
  doll:   { n: '눈뭉치 병정', hp: 21, def: 11, hit: 5, d: [1, 7], art: 'snowdoll', size: .7, i: 1 },
  thief:  { n: '괴도 달그림자', hp: 86, def: 13, hit: 6, d: [2, 5], art: 'thief', size: 1, i: 4, big: { n: '카드 폭풍', d: [2, 5], every: 4, all: 1 } },
  dragon: { n: '서리 용', hp: 114, def: 12, hit: 7, d: [2, 5], art: 'dragon', size: 1.5, i: 2, big: { n: '얼음 숨결', d: [3, 5], every: 4, all: 1 } },
  gpir:   { n: '고블린 해적', hp: 18, def: 10, hit: 4, d: [1, 6], art: 'goblin', size: .8, i: 2 },
  siren:  { n: '화난 인어', hp: 32, def: 12, hit: 5, d: [1, 8], art: 'mermaid', size: .95, i: 2 },
  jelly:  { n: '번개 해파리', hp: 20, def: 12, hit: 6, d: [1, 6], art: 'jelly', size: .7, i: 3 },
  crab:   { n: '집게 병정', hp: 30, def: 14, hit: 5, d: [1, 7], art: 'crab', size: .75, i: 0 },
  kraken: { n: '성난 크라켄', hp: 112, def: 11, hit: 7, d: [2, 5], art: 'kraken', size: 1.5, i: 1, big: { n: '소용돌이 휩쓸기', d: [3, 5], every: 4, all: 1 } },
  witch:  { n: '밤의 마녀', hp: 130, def: 12, hit: 7, d: [2, 5], art: 'witch', size: 1.15, i: 3, big: { n: '쏟아지는 별똥별', d: [3, 5], every: 4, all: 1 } }
};

// 싸움: talk(말 걸기: 난이도, 필요한 성공 횟수), pe(말로 풀었을 때 얻는 것), e(힘으로 이겼을 때 얻는 것)
export const FIGHTS = {
  slimes: { foes: ['slime', 'slime', 'bat'], gold: 15, win: '그림자들이 연기처럼 흩어진다.' },
  slime1: { foes: ['slime', 'bat'], gold: 15, win: '그림자들이 연기처럼 흩어진다.' },
  vines: { foes: ['vine', 'vine'], gold: 12, win: '덩굴이 힘없이 스르르 물러난다.' },
  golem: { foes: ['golem'], gold: 15, talk: { dc: 12, need: 2 }, win: '골렘이 주저앉아 다시 돌무더기가 된다.', peace: '골렘이 눈물을 닦고 다시 다리가 되어 준다.', pe: { k: 1 } },
  owl: { foes: ['owl'], gold: 20, talk: { dc: 14, need: 3 }, win: '부엉이가 휘청거리다 둥지로 풀썩 쓰러진다.', peace: '부엉이가 스르르 눈을 감는다. 드디어 단잠이다.', pe: { k: 1, f: ['owl'] } },
  papers: { foes: ['paper', 'paper', 'paper'], gold: 12, win: '종이 요정들이 책갈피 사이로 도망친다.' },
  inks: { foes: ['ink', 'paper', 'ink'], gold: 15, win: '잉크가 바닥으로 흘러 얌전한 얼룩이 된다.' },
  octo: { foes: ['octo'], gold: 20, talk: { dc: 14, need: 3 }, win: '문어가 여덟 다리로 한꺼번에 항복한다.', peace: '문어가 껄껄 웃으며 의자 세 개를 내어 준다.', pe: { k: 1, f: ['octo'] } },
  guards: { foes: ['guard', 'guard'], gold: 18, talk: { dc: 12, need: 2 }, win: '경비들이 창을 버리고 줄행랑친다.', peace: '경비들이 머쓱하게 창을 거두고 길을 비킨다.' },
  king: { foes: ['king', 'guard'], gold: 40, talk: { dc: 14, need: 3 }, win: '왕관이 데구루루 굴러 발치에 멈춘다.', peace: '왕이 배를 잡고 웃는다. "마음에 들어! 가져가!"', pe: { k: 1 } },
  armors: { foes: ['armor', 'armor'], gold: 15, win: '갑옷이 와르르 무너져 빈 껍데기만 남는다.' },
  shades: { foes: ['shade', 'shade', 'shade'], gold: 15, talk: { dc: 14, need: 2 }, win: '그림자들이 발밑으로 스며들어 돌아온다.', peace: '그림자들이 고개를 끄덕이고 나란히 걷는다.', pe: { k: 1 } },
  masks: { foes: ['mask', 'mask', 'mask'], gold: 15, win: '가면들이 힘이 빠져 얌전히 벽으로 돌아간다.' },
  mask1: { foes: ['mask', 'mask'], gold: 15, win: '가면들이 힘이 빠져 얌전히 벽으로 돌아간다.' },
  smokes: { foes: ['smoke', 'smoke'], gold: 15, win: '창문을 열자 연기가 콜록거리며 빠져나간다.' },
  cbats: { foes: ['cbat', 'cbat', 'cbat'], gold: 15, talk: { dc: 13, need: 2 }, win: '박쥐들이 백작의 망토 속으로 숨어든다. 빵 부스러기가 떨어졌다. 백작은 빵을 숨기고 있었다!', peace: '"사실은 빵을 조금 챙겼을 뿐이오." 백작이 고개를 숙이고 털어놓는다.', pe: { k: 1, f: ['count'] }, e: { f: ['count'] } },
  snows: { foes: ['doll', 'doll', 'doll'], gold: 15, win: '병정들이 눈밭에 폭 파묻혀 손만 흔든다.' },
  thief: { foes: ['thief'], gold: 30, talk: { dc: 13, need: 3 }, win: '"항복, 항복! 늦잠만 안 잤어도 이겼어!" 괴도가 두 손을 든다.', peace: '"너희 마음에 든다. 필요하면 휘파람을 불어!" 괴도가 가면 너머로 윙크한다.', pe: { k: 1, f: ['pal'] } },
  dragon: { foes: ['dragon'], gold: 0, talk: { dc: 16, need: 4 }, win: '서리 용이 긴 울음을 남기고 눈보라 속으로 물러난다.', peace: '용이 숨을 멈춘다. 딸꾹. 품속의 작은 소리가 드디어 엄마에게 닿았다.', pe: { k: 1 } },
  pirates: { foes: ['gpir', 'gpir'], gold: 18, win: '해적들이 "두고 보자!"를 외치며 바다로 뛰어든다.' },
  sirens: { foes: ['siren', 'siren'], gold: 18, talk: { dc: 13, need: 2 }, win: '인어들이 물을 한 번 끼얹고 바닷속으로 사라진다.', peace: '함께 화음을 맞추다 보니 화가 풀렸다. 인어들이 돛수염이 지은 뱃노래를 가르쳐 준다.', pe: { k: 1, f: ['song'] } },
  jellies: { foes: ['jelly', 'jelly', 'jelly'], gold: 12, win: '해파리들이 깜빡깜빡 불을 끄고 다시 잠든다.' },
  crabs: { foes: ['crab', 'crab'], gold: 20, win: '"훌륭한 가위였다!" 병정들이 옆걸음으로 물러난다.' },
  kingsea: { foes: ['king', 'gpir'], gold: 40, talk: { dc: 14, need: 3 }, win: '해적선이 돛을 "쪽박"으로 바꿔 달고 달아난다.', peace: '왕이 한참 웃더니 털어놓는다. "그 괴물, 유령선만 보면 엉엉 운다더라. 가서 달래 주든가!"', pe: { k: 1, f: ['cry'] } },
  kraken: { foes: ['kraken'], gold: 100, talk: { dc: 16, need: 4 }, win: '크라켄이 구슬프게 울며 어두운 물속으로 가라앉는다.', peace: '크라켄의 다리가 천천히 풀린다. 커다란 눈이 유령 선장을 가만히 바라본다.', pe: { k: 1 } },
  witch: { foes: ['witch'], gold: 0, talk: { dc: 16, need: 4 }, win: '마녀의 모자가 떨어지고, 멈췄던 바람이 불기 시작한다.', peace: '마녀가 지팡이를 내려놓는다. 뺨 위로 별똥별 같은 눈물이 흐른다.', pe: { k: 1 } }
};
