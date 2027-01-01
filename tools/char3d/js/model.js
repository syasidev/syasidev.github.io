// 캐릭터 데이터: 기본값, 고를 수 있는 것, 검사, 무작위, 예시. 노드에서도 돌아감.
import { clamp } from './sdf.js';

export const OPT = {
  ear: [['human', '사람 귀'], ['elf', '요정 귀']],
  eye: [['round', '동그란 눈'], ['almond', '또렷한 눈'], ['droop', '처진 눈'], ['sharp', '날카로운 눈'], ['sleepy', '졸린 눈'], ['star', '반짝이는 눈'], ['simple', '담백한 눈'], ['dot', '점 눈'], ['smile', '웃는 눈']],
  brow: [['soft', '부드럽게'], ['flat', '일자'], ['arch', '둥글게'], ['thick', '진하게'], ['thin', '가늘게'], ['angry', '치켜올린'], ['sad', '처진'], ['none', '없음']],
  mouth: [['smile', '미소'], ['grin', '활짝'], ['cat', '고양이 입'], ['small', '작은 입'], ['flat', '다문 입'], ['open', '벌린 입'], ['lips', '입술'], ['smirk', '씨익'], ['tongue', '메롱'], ['frown', '시무룩']],
  beard: [['none', '없음'], ['mus', '콧수염'], ['goatee', '턱수염'], ['full', '덥수룩']],
  expr: [['none', '기본'], ['happy', '기쁨'], ['laugh', '폭소'], ['wow', '놀람'], ['angry', '화남'], ['sad', '슬픔'], ['wink', '윙크'], ['sleep', '잠듦']],
  hf: [['soft', '자연스럽게'], ['bang', '일자'], ['side', '옆으로'], ['mid', '가운데 가르마'], ['spike', '삐죽삐죽'], ['veil', '한쪽 눈 가림'], ['curtain', '길게 내린'], ['back', '올백']],
  hb: [['short', '짧은 머리'], ['bob', '단발'], ['medium', '어깨까지'], ['long', '긴 생머리'], ['wave', '긴 물결머리'], ['pony', '포니테일'], ['twin', '양갈래'], ['braid', '땋은 머리'], ['bun', '올림머리'], ['buns', '양쪽 당고'], ['spiky', '삐죽 머리'], ['curl', '곱슬머리'], ['afro', '폭탄 머리'], ['buzz', '아주 짧게'], ['none', '민머리']],
  hx: [['none', '없음'], ['ahoge', '더듬이 한 가닥'], ['ahoge2', '더듬이 두 가닥']],
  top: [['tee', '반팔 티'], ['long', '긴팔 티'], ['tank', '민소매'], ['shirt', '셔츠'], ['hoodie', '후드티'], ['over', '오버핏 티'], ['crop', '크롭 티'], ['sailor', '세일러 교복'], ['sweater', '목폴라 스웨터'], ['dress', '원피스'], ['gown', '긴 드레스']],
  bot: [['pants', '긴바지'], ['wide', '통 넓은 바지'], ['jogger', '조거 바지'], ['cargo', '카고 바지'], ['short', '반바지'], ['skirt', '주름치마'], ['lskirt', '긴 치마'], ['overall', '멜빵바지']],
  outer: [['none', '없음'], ['jacket', '재킷'], ['vest', '조끼'], ['coat', '긴 코트'], ['blazer', '교복 재킷'], ['wind', '바람막이'], ['cardi', '가디건']],
  shoe: [['sneaker', '운동화'], ['boots', '부츠'], ['long', '긴 부츠'], ['flat', '단화'], ['chunky', '통굽 운동화'], ['none', '맨발']],
  sock: [['none', '없음'], ['ankle', '짧은 양말'], ['mid', '중간 양말'], ['knee', '무릎 양말'], ['tights', '타이츠']],
  pat: [['plain', '무늬 없음'], ['stripe', '가로줄'], ['vline', '세로줄'], ['check', '체크'], ['dot', '물방울'], ['star', '별'], ['heart', '하트'], ['camo', '얼룩']],
  hat: [['none', '없음'], ['cap', '야구 모자'], ['beanie', '비니'], ['beret', '베레모'], ['straw', '밀짚모자'], ['witch', '마법사 모자'], ['crown', '왕관'], ['band', '리본 머리띠'], ['cat', '고양이 귀'], ['bunny', '토끼 귀'], ['phones', '헤드폰']],
  glass: [['none', '없음'], ['round', '동그란 안경'], ['square', '네모 안경'], ['sun', '선글라스'], ['patch', '안대']],
  neck: [['none', '없음'], ['scarf', '목도리'], ['tie', '넥타이'], ['bow', '나비넥타이'], ['choker', '목걸이']],
  back: [['none', '없음'], ['bag', '책가방'], ['cape', '망토'], ['wings', '날개'], ['tail', '꼬리']],
  hand: [['relax', '편하게'], ['open', '쫙 펴기'], ['fist', '주먹'], ['v', '브이'], ['point', '가리키기'], ['grip', '쥐기']],
  style: [['toon', '애니'], ['soft', '피규어'], ['clay', '찰흙']],
  bone: [['head', '머리'], ['neck', '목'], ['chest', '가슴·등'], ['spine', '배'], ['hips', '엉덩이'], ['armL', '왼팔 위'], ['foreL', '왼팔 아래'], ['handL', '왼손'], ['armR', '오른팔 위'], ['foreR', '오른팔 아래'], ['handR', '오른손'], ['legL', '왼쪽 허벅지'], ['shinL', '왼쪽 종아리'], ['footL', '왼발'], ['legR', '오른쪽 허벅지'], ['shinR', '오른쪽 종아리'], ['footR', '오른발']],
  shape: [['ball', '공'], ['box', '상자'], ['cyl', '원기둥'], ['cone', '원뿔'], ['cap', '캡슐'], ['ring', '고리'], ['half', '반구'], ['horn', '뿔'], ['heart', '하트'], ['star', '별'], ['gem', '보석'], ['pyr', '피라미드'], ['plate', '둥근 판'], ['feather', '깃털'], ['tube', '휜 관']],
  mat: [['matte', '보통'], ['gloss', '반짝'], ['metal', '금속'], ['glow', '빛남'], ['glass', '유리']]
};
export const has = (k, v) => OPT[k].some((o) => o[0] === v);
export const label = (k, v) => (OPT[k].find((o) => o[0] === v) || ['', v])[1];

// 숫자 값: [최소, 최대, 기본]
export const NUM = {
  body: { h: [100, 200, 160], r: [2.4, 7.8, 6.6], w: [0.75, 1.5, 1], sh: [0.8, 1.3, 1], wa: [0.75, 1.35, 1], hi: [0.8, 1.3, 1], leg: [0.88, 1.12, 1], arm: [0.85, 1.15, 1], limb: [0.8, 1.4, 1], hand: [0.75, 1.5, 1], foot: [0.75, 1.5, 1] },
  face: { wid: [0.88, 1.14, 1], jaw: [0.7, 1.35, 1], chin: [0.7, 1.4, 1], cheek: [0, 2, 1], nose: [0, 2.4, 1], ears: [0.6, 1.6, 1], es: [0.6, 1.5, 1], ew: [0.75, 1.3, 1], ey: [-1, 1, 0], ex: [-1, 1, 0], et: [-1, 1, 0], ir: [0.7, 1.25, 1], lash: [0, 2, 1], by: [-1, 1, 0], ms: [0.5, 1.7, 1], my: [-1, 1, 0], blush: [0, 1, 0.35], frec: [0, 1, 0] },
  hair: { len: [0.5, 1.6, 1], vol: [0.7, 1.5, 1], grad: [0, 1, 0] }
};
const SEL = {
  face: { ear: 'ear', eye: 'eye', brow: 'brow', mouth: 'mouth', beard: 'beard', expr: 'expr' },
  hair: { f: 'hf', b: 'hb', x: 'hx' },
  wear: { top: 'top', topP: 'pat', bot: 'bot', botP: 'pat', outer: 'outer', outP: 'pat', shoe: 'shoe', sock: 'sock' },
  acc: { hat: 'hat', glass: 'glass', neck: 'neck', back: 'back' },
  pose: { hl: 'hand', hr: 'hand' },
  view: { style: 'style' }
};
const COL = {
  body: { skin: '#f7d3b8' },
  face: { eyeC: '#6b4a34', browC: '#4a3226', lipC: '#d4626a', blushC: '#ff8f8f' },
  hair: { c: '#5a3a2a', c2: '#c98a5a' },
  wear: { topC: '#f4f1ea', topC2: '#5c8fd6', botC: '#3d5a8c', botC2: '#2c426a', outC: '#d8a24a', outC2: '#8a5a2a', shoeC: '#f2f2f2', shoeC2: '#e2574c', sockC: '#ffffff' },
  acc: { hatC: '#e0588a', hatC2: '#ffffff', glassC: '#2b2b33', neckC: '#d9483b', backC: '#8a5a3c', backC2: '#e8c07a' },
  view: { bg: '#8f86d6' }
};

// 자세 숫자: [이름, 최소, 최대]
export const POSE = {
  lean: ['몸 숙이기', -30, 60], side: ['몸 기울이기', -30, 30], turn: ['몸 돌리기', -50, 50],
  hd: ['고개 숙이기', -35, 40], ht: ['고개 갸웃', -30, 30], hr: ['고개 돌리기', -70, 70],
  auL: ['왼팔 옆으로 들기', 0, 175], afL: ['왼팔 앞으로', -60, 180], atL: ['왼팔 비틀기', -120, 120], aeL: ['왼쪽 팔꿈치', 0, 145],
  auR: ['오른팔 옆으로 들기', 0, 175], afR: ['오른팔 앞으로', -60, 180], atR: ['오른팔 비틀기', -120, 120], aeR: ['오른쪽 팔꿈치', 0, 145],
  lfL: ['왼다리 앞으로', -60, 110], luL: ['왼다리 벌리기', -10, 70], lkL: ['왼쪽 무릎', 0, 145],
  lfR: ['오른다리 앞으로', -60, 110], luR: ['오른다리 벌리기', -10, 70], lkR: ['오른쪽 무릎', 0, 145]
};
const P0 = Object.fromEntries(Object.keys(POSE).map((k) => [k, 0]));
const B = { ...P0, auL: 9, auR: 9, aeL: 14, aeR: 14, luL: 3.5, luR: 3.5 };
export const POSES = {
  stand: ['기본 서기', { ...B }, 'relax', 'relax'],
  hip: ['허리에 손', { ...B, auL: 46, aeL: 105, atL: -72, afL: -14, auR: 46, aeR: 105, atR: -72, afR: -14, ht: 5 }, 'fist', 'fist'],
  hello: ['손 흔들기', { ...B, auR: 128, aeR: 48, atR: 90, ht: -7, side: -3 }, 'relax', 'open'],
  victory: ['브이', { ...B, auR: 42, afR: 60, aeR: 108, atR: 12, ht: 8, lkL: 8, lfL: 6 }, 'relax', 'v'],
  cheer: ['만세', { ...B, auL: 152, auR: 152, aeL: 14, aeR: 14, hd: -8 }, 'open', 'open'],
  walk: ['걷는 모습', { ...B, lfL: 28, lkL: 6, lfR: -22, lkR: 22, afL: -26, afR: 30, aeL: 22, aeR: 34 }, 'relax', 'relax'],
  run: ['달리는 모습', { ...B, lean: 14, lfL: 68, lkL: 78, lfR: -34, lkR: 46, afL: -44, afR: 52, aeL: 88, aeR: 92, hd: -10 }, 'fist', 'fist'],
  point: ['가리키기', { ...B, auR: 6, afR: 88, aeR: 2, turn: 12, hr: -10 }, 'fist', 'point'],
  think: ['생각 중', { ...B, auR: 16, afR: 42, aeR: 128, atR: -28, auL: 14, afL: 30, aeL: 92, atL: -62, ht: 8, hd: 6 }, 'fist', 'point'],
  sit: ['앉기', { ...B, lfL: 88, lkL: 86, lfR: 88, lkR: 86, luL: 6, luR: 6, afL: 30, afR: 30, aeL: 38, aeR: 38, auL: 8, auR: 8 }, 'relax', 'relax'],
  floor: ['바닥에 앉기', { ...B, lfL: 86, lkL: 4, lfR: 86, lkR: 4, luL: 10, luR: 10, afL: -30, afR: -30, auL: 22, auR: 22, aeL: 4, aeR: 4, lean: -8, hd: 6 }, 'open', 'open'],
  hero: ['영웅 자세', { ...B, luL: 14, luR: 14, auL: 46, aeL: 105, atL: -72, afL: -14, auR: 150, aeR: 8, hd: -8, turn: -8 }, 'fist', 'fist'],
  fight: ['싸울 준비', { ...B, lean: 8, turn: -24, hr: 20, lfL: 26, lkL: 34, lfR: -14, lkR: 26, luL: 8, luR: 12, afL: 62, aeL: 84, auL: 20, afR: 36, aeR: 118, auR: 26 }, 'fist', 'fist'],
  shy: ['수줍게', { ...B, auL: 8, afL: 34, aeL: 52, atL: -48, auR: 8, afR: 34, aeR: 52, atR: -48, hd: 12, ht: 9, luL: -3, luR: -3, side: 3 }, 'relax', 'relax'],
  tpose: ['팔 벌리기', { ...P0, auL: 90, auR: 90 }, 'open', 'open']
};
export const ANIMS = [['none', '멈춤'], ['idle', '숨쉬기'], ['walk', '걷기'], ['run', '달리기'], ['hello', '인사'], ['jump', '점프'], ['dance', '춤'], ['clap', '박수']];

export const SKINS = ['#fde3d0', '#f7d3b8', '#eebd98', '#d99f76', '#b97a50', '#8d5836', '#643c26', '#432818'];
export const HAIRS = ['#1f1b24', '#3a2a24', '#5a3a2a', '#8a5a34', '#c98a4a', '#edc977', '#f3e9d8', '#b0b4c0', '#b5442e', '#e88aa8', '#a07ad6', '#5a7fd6', '#4fb3a5', '#7fbf6a'];
export const EYES = ['#3a2a22', '#6b4a34', '#a8702c', '#4f8a4a', '#3a8fb0', '#3f63c8', '#7a55c0', '#c8506a', '#8a8f9a'];
export const CLOTHS = ['#ffffff', '#f4f1ea', '#2b2b33', '#6a6f7c', '#d9483b', '#f08a4b', '#f2c94c', '#7fbf6a', '#3f8f74', '#5cb8d6', '#3d5a8c', '#5c6fd6', '#a07ad6', '#f29bb8', '#8a5a3c', '#d8b48a'];

export const MAX_PARTS = 80;
const hex = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d);
const num = (v, [a, b, d]) => (typeof v === 'number' && isFinite(v) ? Math.round(clamp(v, a, b) * 1000) / 1000 : d);
const v3 = (a, lo, hi, d) => [0, 1, 2].map((i) => num(Array.isArray(a) ? a[i] : NaN, [lo, hi, d]));

export function normPart(p, i = 0) {
  p = p && typeof p === 'object' ? p : {};
  return {
    id: typeof p.id === 'string' && /^[\w-]{1,16}$/.test(p.id) ? p.id : 'p' + Date.now().toString(36) + i,
    n: String(p.n || '').slice(0, 16), s: has('shape', p.s) ? p.s : 'ball', b: has('bone', p.b) ? p.b : 'head',
    p: v3(p.p, -12, 12, 0), r: v3(p.r, -360, 360, 0), z: v3(p.z, 0.01, 12, 0.3),
    c: hex(p.c, '#ff9fc0'), m: has('mat', p.m) ? p.m : 'matte', mir: !!p.mir, hide: !!p.hide
  };
}
// 무엇이 들어와도 쓸 수 있는 캐릭터로
export function norm(d) {
  d = d && typeof d === 'object' ? d : {};
  const c = { v: 1, name: String(d.name || '이름 없는 친구').slice(0, 24) };
  for (const s of ['body', 'face', 'hair', 'wear', 'acc', 'pose', 'view']) {
    const q = d[s] && typeof d[s] === 'object' ? d[s] : {}; c[s] = {};
    for (const k in NUM[s] || {}) c[s][k] = num(q[k], NUM[s][k]);
    for (const k in COL[s] || {}) c[s][k] = hex(q[k], COL[s][k]);
    for (const k in SEL[s] || {}) c[s][k] = has(SEL[s][k], q[k]) ? q[k] : OPT[SEL[s][k]][0][0];
  }
  const dw = d.wear || {};
  if (!has('sock', dw.sock)) c.wear.sock = 'ankle';
  c.wear.txt = String(dw.txt || '').slice(0, 6);
  const pv = (d.pose && d.pose.v) || {};
  c.pose.v = {};
  for (const k in POSE) c.pose.v[k] = num(pv[k], [POSE[k][1], POSE[k][2], B[k]]);
  c.pose.anim = ANIMS.some((a) => a[0] === (d.pose && d.pose.anim)) ? d.pose.anim : 'idle';
  c.face.browOwn = !!(d.face && d.face.browOwn);
  const seen = new Set();
  c.parts = (Array.isArray(d.parts) ? d.parts : []).slice(0, MAX_PARTS).map(normPart).map((p, i) => { if (seen.has(p.id)) p.id = 'q' + i + Date.now().toString(36).slice(-6); seen.add(p.id); return p; });
  return c;
}
export const clone = (o) => JSON.parse(JSON.stringify(o));

/* ---------- 예시 사람 ---------- */
export const PRESETS = [
  ['동네 친구', { name: '하루', body: { r: 6.5, h: 168 }, face: { eyeC: '#a8702c' }, hair: { f: 'soft', b: 'short', c: '#5a3a2a' }, wear: { top: 'hoodie', topC: '#f4f1ea', topC2: '#f08a4b', bot: 'cargo', botC: '#4a4f5e', botC2: '#2b2b33', shoe: 'chunky', shoeC: '#ffffff', shoeC2: '#f08a4b' } }],
  ['학생', { name: '서연', body: { r: 6.7, h: 162, sh: 0.92, wa: 0.94 }, face: { eye: 'almond', eyeC: '#7a55c0', lash: 1.4 }, hair: { f: 'bang', b: 'long', c: '#2b2440' }, wear: { top: 'shirt', topC: '#ffffff', topC2: '#ffffff', bot: 'skirt', botC: '#3d4a6a', botC2: '#8a94b8', botP: 'check', outer: 'blazer', outC: '#2f3a5a', outC2: '#4a5a8a', sock: 'knee', sockC: '#2b2b33', shoe: 'flat', shoeC: '#5a3a2a', shoeC2: '#2b1a14' }, acc: { neck: 'bow', neckC: '#d9483b' } }],
  ['스트리트', { name: '미나', body: { r: 6.6, h: 164, sh: 0.94 }, face: { eye: 'sharp', eyeC: '#3a8fb0', lash: 1.5, mouth: 'smirk' }, hair: { f: 'side', b: 'bob', c: '#b0b4c0', c2: '#5cb8d6', grad: 0.8 }, wear: { top: 'crop', topC: '#2b2b33', topC2: '#5cb8d6', bot: 'wide', botC: '#3a3f52', botC2: '#2b2b33', outer: 'wind', outC: '#5cb8d6', outC2: '#ffffff', shoe: 'chunky', shoeC: '#ffffff', shoeC2: '#2b2b33' }, acc: { neck: 'choker', neckC: '#dfe6f2' } }],
  ['아이돌', { name: '지우', body: { r: 6.8, h: 163, sh: 0.92, wa: 0.92 }, face: { eye: 'star', eyeC: '#c8506a', lash: 1.7, mouth: 'grin', blush: 0.55 }, hair: { f: 'curtain', b: 'twin', c: '#e88aa8', c2: '#a07ad6', grad: 0.7, len: 1.15 }, wear: { top: 'sailor', topC: '#ffffff', topC2: '#5c6fd6', bot: 'skirt', botC: '#5c6fd6', botC2: '#ffffff', sock: 'mid', sockC: '#ffffff', shoe: 'chunky', shoeC: '#ffffff', shoeC2: '#f29bb8' }, acc: { neck: 'bow', neckC: '#f29bb8' }, pose: { hr: 'v' } }],
  ['꼬마', { name: '콩콩이', body: { r: 3.4, h: 110 }, face: { es: 1.05, eye: 'round', mouth: 'grin', blush: 0.7, eyeC: '#4f8a4a' }, hair: { f: 'soft', b: 'twin', c: '#c98a4a', len: 0.7 }, wear: { top: 'tee', topC: '#ffffff', topC2: '#f08a4b', topP: 'stripe', bot: 'overall', botC: '#5c8fd6', botC2: '#f2c94c', shoe: 'sneaker', shoeC: '#f2c94c', shoeC2: '#ffffff' } }],
  ['마법사', { name: '루나', body: { r: 6.2, h: 158, sh: 0.92 }, face: { eye: 'star', eyeC: '#7a55c0', lash: 1.5, mouth: 'cat' }, hair: { f: 'curtain', b: 'wave', c: '#a07ad6', c2: '#f29bb8', grad: 0.9 }, wear: { top: 'dress', topC: '#3b2f6b', topC2: '#f2c94c', topP: 'star', bot: 'short', shoe: 'boots', shoeC: '#4a3226', shoeC2: '#2b1a14', sock: 'tights', sockC: '#2b2440' }, acc: { hat: 'witch', hatC: '#3b2f6b', hatC2: '#f2c94c', back: 'cape', backC: '#5a3f9a', backC2: '#f2c94c' }, pose: { hr: 'grip' } }],
  ['회사원', { name: '민준', body: { r: 7.1, h: 180, sh: 1.1 }, face: { eye: 'simple', eyeC: '#3a2a22', mouth: 'flat', jaw: 1.1, blush: 0.05, lash: 0.4 }, hair: { f: 'side', b: 'short', c: '#1f1b24' }, wear: { top: 'shirt', topC: '#ffffff', topC2: '#ffffff', bot: 'pants', botC: '#2f3446', outer: 'blazer', outC: '#3a4058', outC2: '#2b3044', shoe: 'flat', shoeC: '#3a2a24', shoeC2: '#1f1b24' }, acc: { glass: 'square', neck: 'tie', neckC: '#5c6fd6' } }],
  ['공주', { name: '로즈', body: { r: 6.7, h: 162, sh: 0.9, wa: 0.88 }, face: { eye: 'round', eyeC: '#3a8fb0', lash: 2, mouth: 'smile', blush: 0.6 }, hair: { f: 'mid', b: 'wave', c: '#edc977' }, wear: { top: 'gown', topC: '#f29bb8', topC2: '#ffffff', bot: 'short', shoe: 'flat', shoeC: '#ffffff', shoeC2: '#f2c94c', sock: 'none' }, acc: { hat: 'crown', hatC: '#f2c94c', hatC2: '#d9483b' } }],
  ['모험가', { name: '카이', body: { r: 6.8, h: 174, sh: 1.06 }, face: { eye: 'sharp', eyeC: '#4f8a4a', mouth: 'smirk', brow: 'angry', lash: 0.7 }, hair: { f: 'spike', b: 'spiky', c: '#b5442e' }, wear: { top: 'long', topC: '#2b2b33', topC2: '#2b2b33', bot: 'pants', botC: '#6a5a4c', outer: 'coat', outC: '#3f6f74', outC2: '#f2c94c', shoe: 'long', shoeC: '#4a3226', shoeC2: '#f2c94c' }, acc: { neck: 'scarf', neckC: '#d9483b' } }],
  ['래퍼', { name: '제이', body: { r: 6.7, h: 176, skin: '#b97a50', sh: 1.08 }, face: { eye: 'sleepy', eyeC: '#a8702c', mouth: 'smirk', lash: 0.6, blush: 0 }, hair: { f: 'back', b: 'curl', c: '#1f1b24' }, wear: { top: 'over', topC: '#2b2b33', topC2: '#f2c94c', txt: 'YO!', bot: 'wide', botC: '#8a8f9a', shoe: 'chunky', shoeC: '#ffffff', shoeC2: '#d9483b' }, acc: { hat: 'phones', hatC: '#d9483b', neck: 'choker', neckC: '#f2c94c' } }],
  ['할아버지', { name: '박 할아버지', body: { r: 6, h: 165, w: 1.15, wa: 1.2 }, face: { eye: 'smile', beard: 'full', browC: '#f3f0ea', browOwn: true, brow: 'thick', blush: 0.5 }, hair: { f: 'back', b: 'short', c: '#e8e6ea' }, wear: { top: 'shirt', topC: '#d8b48a', topC2: '#8a5a3c', topP: 'check', bot: 'wide', botC: '#6a5a48', outer: 'cardi', outC: '#3f8f74', outC2: '#2c6a54', shoe: 'flat', shoeC: '#5a3a2a', shoeC2: '#2b1a14' }, acc: { glass: 'round', glassC: '#8a6a3a' } }]
].map(([n, d]) => [n, d]);

export function random(rnd = Math.random) {
  const pick = (a) => a[(rnd() * a.length) | 0], o = (k, skip = []) => pick(OPT[k].filter((x) => !skip.includes(x[0])))[0], r = (a, b) => a + (b - a) * rnd(), ch = (p) => rnd() < p;
  const hc = pick(HAIRS), a = pick(CLOTHS), b = pick(CLOTHS), c = pick(CLOTHS);
  return norm({
    name: pick(['도윤', '하준', '이안', '서아', '지우', '유나', '레오', '미나', '준', '소라', '나래', '가온', '다온', '로이', '엘라']),
    body: { h: r(145, 185), r: r(5.4, 7.2), w: r(0.9, 1.2), sh: r(0.9, 1.15), wa: r(0.88, 1.12), hi: r(0.92, 1.12), skin: pick(SKINS) },
    face: { wid: r(0.94, 1.06), jaw: r(0.85, 1.15), chin: r(0.85, 1.15), cheek: r(0.5, 1.5), nose: r(0.5, 1.6), ear: ch(0.12) ? 'elf' : 'human', eye: o('eye'), eyeC: pick(EYES), es: r(0.85, 1.15), ex: r(-0.3, 0.3), et: r(-0.5, 0.5), lash: r(0.3, 1.8), brow: o('brow', ['none']), mouth: o('mouth'), blush: r(0, 0.8), frec: ch(0.15) ? 0.8 : 0, beard: ch(0.08) ? o('beard', ['none']) : 'none' },
    hair: { f: o('hf'), b: o('hb', ['none']), x: ch(0.2) ? 'ahoge' : 'none', c: hc, c2: pick(HAIRS), grad: ch(0.25) ? r(0.5, 1) : 0, len: r(0.7, 1.2), vol: r(0.9, 1.15) },
    wear: { top: o('top'), topC: a, topC2: b, topP: ch(0.4) ? o('pat') : 'plain', bot: o('bot'), botC: c, botC2: a, botP: ch(0.2) ? o('pat') : 'plain', outer: ch(0.35) ? o('outer', ['none']) : 'none', outC: b, outC2: c, shoe: o('shoe', ['none']), shoeC: pick(CLOTHS), shoeC2: pick(CLOTHS), sock: o('sock'), sockC: pick(CLOTHS) },
    acc: { hat: ch(0.4) ? o('hat', ['none']) : 'none', hatC: b, hatC2: pick(CLOTHS), glass: ch(0.25) ? o('glass', ['none']) : 'none', neck: ch(0.25) ? o('neck', ['none']) : 'none', neckC: pick(CLOTHS), back: ch(0.25) ? o('back', ['none']) : 'none', backC: pick(CLOTHS) }
  });
}

/* ---------- 조립 부품 묶음 (뼈 단위 크기 기준) ---------- */
const P = (s, b, p, r, z, c, m = 'matte', mir = false) => ({ s, b, p, r, z, c, m, mir });
export const KITS = [
  ['뿔', [P('horn', 'head', [0.25, 0.46, 0.14], [0, 0, -24], [0.16, 0.34, 0.16], '#f3e6cf', 'gloss', true)]],
  ['검', [P('box', 'handR', [0, -0.3, 0.75], [90, 0, 0], [0.14, 1.5, 0.04], '#dfe6f2', 'metal'), P('pyr', 'handR', [0, -0.3, 1.6], [90, 0, 0], [0.14, 0.24, 0.04], '#dfe6f2', 'metal'), P('box', 'handR', [0, -0.3, 0.02], [90, 0, 0], [0.5, 0.09, 0.14], '#f2c94c', 'metal'), P('cyl', 'handR', [0, -0.3, -0.16], [90, 0, 0], [0.1, 0.34, 0.1], '#6a4a34'), P('ball', 'handR', [0, -0.3, -0.36], [0, 0, 0], [0.15, 0.15, 0.15], '#d9483b', 'gloss')]],
  ['방패', [P('plate', 'foreL', [0.3, -0.5, 0], [0, 0, 90], [1, 0.1, 1], '#5c6fd6', 'gloss'), P('ring', 'foreL', [0.33, -0.5, 0], [0, 0, 90], [1, 1, 1], '#f2c94c', 'metal'), P('star', 'foreL', [0.4, -0.5, 0], [0, 90, 0], [0.5, 0.5, 0.2], '#f2c94c', 'metal')]],
  ['마법봉', [P('cyl', 'handR', [0, -0.3, 0.3], [90, 0, 0], [0.08, 1.3, 0.08], '#8a5a3c'), P('star', 'handR', [0, -0.3, 1.15], [0, 0, 0], [0.45, 0.45, 0.2], '#ffd95c', 'glow'), P('ring', 'handR', [0, -0.3, 0.88], [90, 0, 0], [0.2, 0.2, 0.2], '#ff9fc0', 'gloss')]],
  ['풍선', [P('cyl', 'handL', [0, 0.9, 0], [0, 0, 0], [0.02, 2.6, 0.02], '#ffffff'), P('ball', 'handL', [0, 2.5, 0], [0, 0, 0], [0.9, 1.05, 0.9], '#ff6b81', 'gloss')]],
  ['요정 날개', [P('feather', 'chest', [0.42, 0.5, -0.45], [0, 24, -58], [0.7, 1.5, 0.12], '#bfe8ff', 'glass', true), P('feather', 'chest', [0.36, 0.05, -0.45], [0, 24, -118], [0.5, 1.05, 0.12], '#ffd0ea', 'glass', true)]],
  ['로봇 팔', [P('cyl', 'foreL', [0, 0, 0], [0, 0, 34], [0.34, 0.16, 0.34], '#8a8f9a', 'metal', true), P('ring', 'foreL', [0.19, -0.28, 0], [0, 0, 34], [0.4, 0.4, 0.4], '#5cf0e0', 'glow', true)]],
  ['머리 위 하트', [P('heart', 'head', [0, 0.85, 0], [0, 0, 0], [0.3, 0.3, 0.14], '#ff5c7f', 'gloss')]],
  ['천사 고리', [P('ring', 'head', [0, 0.72, 0], [0, 0, 0], [0.6, 0.6, 0.6], '#ffe89a', 'glow')]]
];
