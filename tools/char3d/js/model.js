// 캐릭터 데이터: 기본값, 고를 수 있는 것, 검사, 무작위, 예시. 노드에서도 돌아감.
import { clamp } from './rig.js';

export const OPT = {
  base: [['f', '여자 체형'], ['m', '남자 체형']],
  face: [['shibu', '또렷한'], ['vic', '동그란'], ['shino', '차분한'], ['vita', '새침한'], ['dark', '도도한'], ['hsf', '순한'], ['saku', '날렵한'], ['hsm', '듬직한']],
  iris: [['shibu', '깊은 눈동자'], ['vic', '맑은 눈동자'], ['saku', '은은한 눈동자'], ['dark', '반짝 눈동자'], ['vita', '고양이 눈동자']],
  lash: [['shibu', '풍성하게'], ['vic', '깔끔하게'], ['vita', '끝만 길게'], ['saku', '짧게'], ['none', '눈매만']],
  brow: [['shibu', '기본'], ['vic', '도톰한'], ['vita', '납작한'], ['saku', '날렵한'], ['hsm', '가는'], ['none', '없음']],
  expr: [['none', '기본'], ['smile', '미소'], ['happy', '활짝 웃음'], ['wow', '놀람'], ['angry', '화남'], ['sad', '슬픔'], ['wink', '윙크'], ['sleep', '눈 감기'], ['pout', '뾰로통']],
  mouth: [['auto', '표정대로'], ['a', '아'], ['i', '이'], ['u', '우'], ['e', '에'], ['o', '오'], ['up', '살짝 웃음'], ['down', '시무룩']],
  hf: [['shibu', '단정한 앞머리'], ['shino', '옆으로 넘긴'], ['vic', '풍성한 앞머리'], ['vita', '가지런한'], ['hsf', '순한 앞머리'], ['saku', '흩날리는'], ['hsm', '짧은 앞머리'], ['bang', '일자 앞머리'], ['vivi', '둥근 앞머리'], ['open', '이마 보이는'], ['none', '없음']],
  hb: [['shibu', '단발'], ['shino', '긴 머리'], ['vic', '옆으로 묶은 머리'], ['vita', '보브컷'], ['hsf', '양갈래'], ['saku', '숏컷'], ['hsm', '짧은 머리'], ['pony', '포니테일'], ['low', '낮게 묶은 머리'], ['half', '긴 반묶음'], ['twin', '낮은 양갈래'], ['vtwin', '물결 양갈래'], ['vivi', '둥근 단발'], ['none', '없음']],
  hx: [['none', '없음'], ['cat', '고양이 귀'], ['horn', '작은 뿔'], ['pin', '머리핀'], ['band', '머리띠'], ['bow', '뒤쪽 큰 리본'], ['bun', '양쪽 당고']],
  top: [['hoodie', '후드티'], ['sweat', '맨투맨'], ['tee', '오버핏 반팔'], ['vest', '교복 조끼'], ['blouse', '블라우스'], ['hoodie_s', '반팔 후드'], ['poly', '목폴라'], ['tank', '민소매'], ['blouse_s', '반팔 블라우스'], ['blouse_n', '민소매 블라우스'], ['dress', '원피스'], ['dress_s', '반팔 원피스'], ['dress_n', '민소매 원피스'], ['rose', '장미 드레스'], ['night', '밤꽃 드레스'], ['folk', '앞치마 드레스']],
  set: [['basic', '기본'], ['job', '특수 의상']],
  job: [['doctor', '의사'], ['nurse', '간호사'], ['police', '경찰관'], ['fire', '소방관'], ['office', '회사원'], ['cafe', '카페 직원'], ['knight', '기사'], ['mage', '마법사'], ['teacher', '선생님'], ['attendant', '승무원'], ['navy', '해군'], ['idol', '아이돌'], ['pirate', '해적'], ['ninja', '닌자'], ['priest', '성직자'], ['school', '교복'], ['santa', '산타복'], ['swim', '수영복'], ['skate', '피겨스케이팅'], ['bandage', '붕대']],
  jb: [['pants', '바지'], ['skirt', '치마']],
  bot: [['pants', '긴바지'], ['short', '반바지'], ['pleat', '주름치마'], ['skirt', '퍼지는 치마'], ['crop', '칠부바지'], ['slim', '레깅스'], ['pleatl', '긴 주름치마'], ['skirtl', '발목 치마']],
  neck: [['none', '없음'], ['bow', '리본'], ['tie', '넥타이']],
  sock: [['none', '없음'], ['ankle', '발목 양말'], ['mid', '중간 양말'], ['knee', '무릎 양말'], ['thigh', '긴 양말'], ['tights', '타이츠']],
  shoe: [['sneaker', '앵클부츠'], ['loafer', '구두'], ['ribbon', '리본 구두'], ['strap', '끈 구두'], ['boots', '끈 부츠']],
  pat: [['plain', '무늬 없음'], ['stripe', '가로줄'], ['vline', '세로줄'], ['check', '체크'], ['dot', '물방울'], ['star', '별'], ['heart', '하트'], ['camo', '얼룩']],
  hand: [['relax', '편하게'], ['open', '쫙 펴기'], ['fist', '주먹'], ['v', '브이'], ['point', '가리키기'], ['grip', '쥐기']],
  style: [['toon', '애니'], ['soft', '피규어'], ['clay', '찰흙']],
  bone: [['head', '머리'], ['neck', '목'], ['chest', '가슴·등'], ['spine', '배'], ['hips', '엉덩이'], ['armL', '왼팔 위'], ['foreL', '왼팔 아래'], ['handL', '왼손'], ['armR', '오른팔 위'], ['foreR', '오른팔 아래'], ['handR', '오른손'], ['legL', '왼쪽 허벅지'], ['shinL', '왼쪽 종아리'], ['footL', '왼발'], ['legR', '오른쪽 허벅지'], ['shinR', '오른쪽 종아리'], ['footR', '오른발']],
  shape: [['ball', '공'], ['box', '상자'], ['cyl', '원기둥'], ['cone', '원뿔'], ['cap', '캡슐'], ['ring', '고리'], ['half', '반구'], ['horn', '뿔'], ['heart', '하트'], ['star', '별'], ['gem', '보석'], ['pyr', '피라미드'], ['plate', '둥근 판'], ['feather', '깃털'], ['tube', '휜 관']],
  mat: [['matte', '보통'], ['gloss', '반짝'], ['metal', '금속'], ['glow', '빛남'], ['glass', '유리']]
};
export const DRESS = ['dress', 'dress_s', 'dress_n', 'rose', 'night', 'folk'], FIXED = ['rose', 'night', 'folk'];
// 직업 의상: 처음 색(C 겉옷, C2·C3 둘째·셋째, n 안쪽 옷, t 목 장식, b 아래옷, s 신발)과 색 이름. hat 모자 이름, bot 아래옷을 고를 수 있는지, light 머리를 누르지 않는 소품(머리 장식과 같이 씀), hold 손에 드는 것
export const JOBS = {
  doctor: { c: { C: '#ffffff', C2: '#5c8fd6', C3: '#c8ccd6', n: '#cfe0f4', t: '#3d4a9a', b: '#3d4a6a', s: '#4a3530' }, t: { C: '가운 색', n: '셔츠 색', t: '넥타이 색', b: '아래옷 색', s: '신발 색' }, bot: true },
  nurse: { c: { C: '#fff4f6', C2: '#f4a0b8', C3: '#e0526a', n: '#ffffff', t: '#e0526a', b: '#ffffff', s: '#ffffff' }, t: { C: '옷 색', C2: '테두리 색', C3: '십자 색', b: '바지 색', s: '신발 색' }, hat: '간호사 모자', bot: true },
  police: { c: { C: '#a9c4ea', C2: '#2c3862', C3: '#e8b84a', n: '#ffffff', t: '#232b4a', b: '#2c3862', s: '#2b2b33' }, t: { C: '셔츠 색', C2: '모자 색', C3: '배지 색', t: '넥타이 색', b: '아래옷 색', s: '신발 색' }, hat: '경찰 모자', bot: true },
  fire: { c: { C: '#39405c', C2: '#f2d43c', C3: '#d9483b', n: '#33323c', t: '#33323c', b: '#39405c', s: '#33323c' }, t: { C: '방화복 색', C2: '띠 색', C3: '헬멧 색', b: '바지 색', s: '신발 색' }, hat: '소방 헬멧' },
  office: { c: { C: '#3b4564', C2: '#3b4564', C3: '#ffffff', n: '#ffffff', t: '#b8404e', b: '#3b4564', s: '#33282a' }, t: { C: '재킷 색', n: '셔츠 색', t: '넥타이 색', b: '아래옷 색', s: '신발 색' }, bot: true },
  cafe: { c: { C: '#ffffff', C2: '#4a6a52', C3: '#fff2dc', n: '#ffffff', t: '#6b4636', b: '#33323c', s: '#4a3530' }, t: { C: '셔츠 색', C2: '앞치마·모자 색', C3: '그림 색', t: '리본 색', b: '아래옷 색', s: '신발 색' }, hat: '빵모자', bot: true },
  knight: { c: { C: '#dfe4ee', C2: '#b8324a', C3: '#e8b84a', n: '#33323c', t: '#33323c', b: '#4a4f5e', s: '#c9cfdc' }, t: { C: '갑옷 색', C2: '망토·깃털 색', C3: '장식 색', b: '바지 색', s: '장화 색' }, hat: '투구' },
  mage: { c: { C: '#5a4a9c', C2: '#2e2760', C3: '#6fe0d8', n: '#2e2760', t: '#2e2760', b: '#2e2760', s: '#4a3530' }, t: { C: '로브 색', C2: '어깨 망토 색', C3: '보석 색', s: '신발 색' }, hat: '뾰족 모자' },
  teacher: { c: { C: '#7f9672', C2: '#5d7152', C3: '#4a3530', n: '#ffffff', t: '#b8404e', b: '#4a4f5e', s: '#4a3530' }, t: { C: '가디건 색', C2: '끝단 색', C3: '안경·단추 색', n: '셔츠 색', t: '넥타이 색', b: '아래옷 색', s: '신발 색' }, hat: '안경', light: true, bot: true },
  attendant: { c: { C: '#31508a', C2: '#e0526a', C3: '#ffffff', n: '#ffffff', t: '#e0526a', b: '#31508a', s: '#2b2b33' }, t: { C: '재킷·모자 색', C2: '스카프 색', C3: '스카프 무늬 색', b: '아래옷 색', s: '신발 색' }, hat: '승무원 모자', bot: true, sk: true },
  navy: { c: { C: '#ffffff', C2: '#2c3f78', C3: '#d9483b', n: '#ffffff', t: '#d9483b', b: '#ffffff', s: '#2b2b33' }, t: { C: '제복·모자 색', C2: '깃 색', C3: '스카프 색', b: '아래옷 색', s: '신발 색' }, hat: '해군 모자', bot: true },
  idol: { c: { C: '#f58cb8', C2: '#ffffff', C3: '#e8b84a', n: '#ffffff', t: '#8a9cf0', b: '#ffffff', s: '#ffffff' }, t: { C: '의상 색', C2: '장갑·프릴 색', C3: '장식 색', t: '리본 색', b: '바지 색', s: '부츠 색' }, hat: '헤드 마이크', light: true, bot: true, sk: true },
  pirate: { c: { C: '#9a3040', C2: '#e8b84a', C3: '#3c2e30', n: '#ffffff', t: '#ffffff', b: '#3d3a48', s: '#4a3530' }, t: { C: '코트 색', C2: '장식 색', C3: '모자·허리띠 색', n: '셔츠 색', b: '바지 색', s: '부츠 색' }, hat: '해적 모자' },
  ninja: { c: { C: '#3a3e58', C2: '#6a5a9c', C3: '#c8384a', n: '#2b2b33', t: '#c8384a', b: '#33364a', s: '#2b2b33' }, t: { C: '옷·복면 색', C2: '띠 색', C3: '목도리 색', b: '바지 색', s: '신발 색' }, hat: '복면과 머리띠', light: true },
  priest: { c: { C: '#ffffff', C2: '#4f74c8', C3: '#e8b84a', n: '#ffffff', t: '#ffffff', b: '#ffffff', s: '#8a6242' }, t: { C: '로브 색', C2: '띠 색', C3: '금장식 색', s: '신발 색' }, hat: '성직자 모자', hold: '지팡이' },
  school: { c: { C: '#2f3a5e', C2: '#e8c06a', C3: '#e8b84a', n: '#ffffff', t: '#c8384a', b: '#4a5c8c', s: '#4a3530' }, t: { C: '재킷 색', C2: '테두리·체크 색', C3: '단추 색', n: '셔츠 색', t: '넥타이·리본 색', b: '아래옷 색', s: '신발 색' }, bot: true, sk: true },
  santa: { c: { C: '#d0313f', C2: '#fffaf2', C3: '#33282a', n: '#ffffff', t: '#ffffff', b: '#d0313f', s: '#33282a' }, t: { C: '옷·모자 색', C2: '털 색', C3: '허리띠 색', b: '바지 색', s: '부츠 색' }, hat: '산타 모자', hold: '사탕 지팡이', bot: true, sk: true },
  swim: { c: { C: '#ffffff', C2: '#2f7fc8', C3: '#ff9a5a', n: '#2f4a7a', t: '#ffffff', b: '#2f5a9c', s: '#2f7fc8' }, t: { C: '래시가드 색', C2: '소매·옆선 색', C3: '줄무늬 색', b: '수영 바지 색', s: '슬리퍼 색' }, hat: '물안경', light: true },
  skate: { c: { C: '#5a78d8', C2: '#e4d4ff', C3: '#ffffff', n: '#5a78d8', t: '#ffffff', b: '#33406e', s: '#ffffff' }, t: { C: '의상 색', C2: '번지는 색', C3: '보석 색', b: '바지 색', s: '스케이트화 색' }, bot: true, sk: true },
  bandage: { c: { C: '#efe6d2', C2: '#8a6a5a', C3: '#7a5a8c', n: '#8a6a5a', t: '#efe6d2', b: '#efe6d2', s: '#efe6d2' }, t: { C: '붕대 색', C2: '붕대 틈 색', C3: '두른 천 색' }, hat: '머리 붕대', light: true }
};
// 고르는 칸에서 직업이 아닌 것 (교복·산타복 등)
export const THEMES = ['school', 'santa', 'swim', 'skate', 'bandage'];
export const jobWear = (job, sex) => ({ ...Object.fromEntries(Object.entries(JOBS[job].c).map(([k, v]) => [k[0] === 'C' ? 'j' + k : 'j' + k + 'C', v])), jb: (job === 'nurse' || JOBS[job].sk) && sex !== 'm' ? 'skirt' : 'pants', jhat: true, jhold: true });
export const has = (k, v) => OPT[k].some((o) => o[0] === v);
export const label = (k, v) => (OPT[k].find((o) => o[0] === v) || ['', v])[1];

// 숫자 값: [최소, 최대, 기본]
export const NUM = {
  body: { h: [120, 200, 162], head: [0.85, 1.45, 1], w: [0.82, 1.25, 1], sh: [0.88, 1.15, 1], bu: [0.6, 1.3, 1], wa: [0.85, 1.2, 1], hi: [0.9, 1.1, 1], torso: [0.9, 1.1, 1], nk: [0.7, 1.3, 1], leg: [0.82, 1.15, 1], arm: [0.9, 1.1, 1], limb: [0.85, 1.28, 1], hand: [0.85, 1.25, 1], foot: [0.9, 1.15, 1] },
  face: { ek: [0, 1, 1], es: [0.8, 1.25, 1], ew: [0.85, 1.2, 1], ey: [-1, 1, 0], ex: [-1, 1, 0], et: [-1, 1, 0], ir: [0.8, 1.2, 1], by: [-1, 1, 0], ms: [0.7, 1.5, 1], my: [-1, 1, 0], nose: [0, 2, 1], wid: [0.9, 1.12, 1], jaw: [0.7, 1.25, 1], chin: [0.7, 1.4, 1], cheek: [0, 2, 1], blush: [0, 1, 0.35], frec: [0, 1, 0] },
  hair: { len: [0.4, 2.6, 1], flen: [0.6, 1.5, 1], vol: [0.9, 1.35, 1], grad: [0, 1, 0] },
  wear: { hue: [-180, 180, 0] }
};
const SEL = {
  body: { base: 'base' },
  face: { base: 'face', iris: 'iris', lash: 'lash', brow: 'brow', expr: 'expr', mouth: 'mouth' },
  hair: { f: 'hf', b: 'hb', x: 'hx' },
  wear: { top: 'top', topP: 'pat', bot: 'bot', botP: 'pat', neck: 'neck', sock: 'sock', sockP: 'pat', shoe: 'shoe', set: 'set', job: 'job', jb: 'jb' },
  pose: { hl: 'hand', hr: 'hand' },
  view: { style: 'style' }
};
const COL = {
  body: { skin: '#fbdcc8' },
  face: { eyeC: '#5a7fd6', eyeR: '#5a7fd6', browC: '#4a3226', blushC: '#ff8f8f' },
  hair: { c: '#6b4636', c2: '#e8a0b8', c3: '#e0588a' },
  wear: { topC: '#f4f1ea', topC2: '#ffffff', topC3: '#5c6fd6', botC: '#3d4a6a', botC2: '#8a94b8', neckC: '#d9483b', sockC: '#2b2b33', sockC2: '#ffffff', shoeC: '#4a3530' },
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

export const SKINS = ['#fff0e6', '#fbdcc8', '#f2c6a6', '#e0aa84', '#c98d64', '#a56b47', '#7d4c32', '#573424'];
export const HAIRS = ['#2b2833', '#4a3a3c', '#6b4636', '#a06a44', '#d9a860', '#f2d99a', '#f6f0e6', '#b9c0d0', '#c2503a', '#f09ab4', '#b48ae0', '#6a8fe0', '#5cbcb0', '#8cc878'];
export const EYES = ['#6b4a34', '#b87a34', '#c9a53a', '#5a9a50', '#3fa39a', '#3a9fc8', '#5a7fd6', '#8a62d0', '#d8607a', '#c23b3b', '#8a8f9a'];
export const CLOTHS = ['#ffffff', '#f4f1ea', '#33323c', '#7a7f8c', '#d9483b', '#f08a4b', '#f2c94c', '#8cc878', '#3f8f74', '#7cc8e0', '#3d4a6a', '#5c6fd6', '#a98ae0', '#f4a8c0', '#8a5a3c', '#dcbc94'];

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
  const old = d.v === 1, c = { v: 2, name: String(d.name || '이름 없는 친구').slice(0, 24) };
  for (const s of ['body', 'face', 'hair', 'wear', 'pose', 'view']) {
    const q = d[s] && typeof d[s] === 'object' ? d[s] : {}; c[s] = {};
    for (const k in NUM[s] || {}) c[s][k] = old && ['face', 'hair'].includes(s) && k !== 'blush' ? NUM[s][k][2] : num(q[k], NUM[s][k]);
    for (const k in COL[s] || {}) c[s][k] = hex(q[k], k === 'eyeR' ? c[s].eyeC : COL[s][k]);
    for (const k in SEL[s] || {}) c[s][k] = has(SEL[s][k], q[k]) ? q[k] : OPT[SEL[s][k]][0][0];
  }
  const dw = d.wear || {}, df = d.face || {};
  const jw = jobWear(c.wear.job, c.body.base); for (const k in jw) c.wear[k] = k === 'jhat' || k === 'jhold' ? dw[k] !== false : k === 'jb' ? (has('jb', dw.jb) ? dw.jb : jw.jb) : hex(dw[k], jw[k]);
  if (!has('sock', dw.sock)) c.wear.sock = 'mid';
  if (!has('face', df.base) && c.body.base === 'm') c.face.base = 'saku';
  c.wear.txt = String(dw.txt || '').slice(0, 6);
  c.face.browOwn = !!df.browOwn; c.face.odd = !!df.odd;
  const pv = (d.pose && d.pose.v) || {};
  c.pose.v = {};
  for (const k in POSE) c.pose.v[k] = num(pv[k], [POSE[k][1], POSE[k][2], B[k]]);
  c.pose.anim = ANIMS.some((a) => a[0] === (d.pose && d.pose.anim)) ? d.pose.anim : 'idle';
  const seen = new Set();
  c.parts = (Array.isArray(d.parts) ? d.parts : []).slice(0, MAX_PARTS).map(normPart).map((p, i) => { if (seen.has(p.id)) p.id = 'q' + i + Date.now().toString(36).slice(-6); seen.add(p.id); return p; });
  return c;
}
export const clone = (o) => JSON.parse(JSON.stringify(o));

/* ---------- 예시 사람 ---------- */
export const PRESETS = [
  ['학생', { name: '서연', body: { h: 160 }, face: { base: 'shibu', iris: 'shibu', eyeC: '#8a62d0', expr: 'smile', ek: 0.5 }, hair: { f: 'shibu', b: 'shino', x: 'pin', c: '#4a3a3c', c3: '#e0588a' }, wear: { top: 'vest', topC: '#3d4a6a', topC2: '#ffffff', topC3: '#5c6fd6', bot: 'pleat', botC: '#3d4a6a', neck: 'bow', neckC: '#d9483b', sock: 'knee', sockC: '#33323c', shoe: 'loafer', shoeC: '#6b4636' } }],
  ['후드 소년', { name: '하루', body: { base: 'm', h: 174 }, face: { base: 'saku', iris: 'saku', lash: 'saku', brow: 'saku', eyeC: '#3a9fc8' }, hair: { f: 'hsm', b: 'hsm', c: '#a06a44' }, wear: { top: 'hoodie', topC: '#f4f1ea', bot: 'pants', botC: '#4a4f5e', shoe: 'sneaker', shoeC: '#ffffff', sock: 'ankle', sockC: '#ffffff' } }],
  ['은발 소녀', { name: '루나', body: { h: 163 }, face: { base: 'vita', iris: 'vita', lash: 'vita', eyeC: '#3a9fc8' }, hair: { f: 'vita', b: 'vita', c: '#f6f0e6', c2: '#7cc8e0', grad: 0.7, len: 1.5, x: 'horn' }, wear: { top: 'tee', topC: '#33323c', topC2: '#7cc8e0', txt: 'LUNA', bot: 'short', botC: '#4a4f5e', shoe: 'sneaker', shoeC: '#ffffff', sock: 'thigh', sockC: '#33323c' } }],
  ['장미 아가씨', { name: '로즈', body: { h: 162 }, face: { base: 'vic', iris: 'vic', lash: 'vic', brow: 'vic', eyeC: '#3a9fc8', blush: 0.7 }, hair: { f: 'vic', b: 'vic', c: '#f2d99a', c2: '#f4a8c0', grad: 0.5, len: 1.4 }, wear: { top: 'rose', shoe: 'ribbon', sock: 'tights', sockC: '#ffffff' } }],
  ['밤의 아가씨', { name: '다크', body: { h: 166 }, face: { base: 'dark', iris: 'dark', eyeC: '#c23b3b' }, hair: { f: 'shibu', b: 'shibu', c: '#8a62d0', c2: '#3d4a9a', grad: 0.8, x: 'pin', c3: '#33323c' }, wear: { top: 'night', shoe: 'strap', sock: 'tights', sockC: '#33323c' } }],
  ['교복 소년', { name: '민준', body: { base: 'm', h: 178 }, face: { base: 'saku', iris: 'shibu', lash: 'saku', brow: 'saku', eyeC: '#5a9a50' }, hair: { f: 'saku', b: 'saku', c: '#2b2833' }, wear: { top: 'vest', topC: '#7a7f8c', topC2: '#ffffff', topC3: '#33323c', bot: 'pants', botC: '#3d4a6a', neck: 'tie', neckC: '#3d4a6a', shoe: 'loafer', shoeC: '#33323c', sock: 'mid', sockC: '#33323c' } }],
  ['나들이', { name: '유나', body: { h: 159 }, face: { base: 'hsf', iris: 'vic', lash: 'vic', eyeC: '#b87a34', blush: 0.6, expr: 'smile' }, hair: { f: 'hsf', b: 'hsf', x: 'cat', c: '#c98a5a', c3: '#f6d8c8' }, wear: { top: 'blouse', topC: '#fff6ec', bot: 'skirt', botC: '#8cc878', botP: 'dot', botC2: '#ffffff', shoe: 'sneaker', shoeC: '#dcbc94', sock: 'mid', sockC: '#ffffff', neck: 'bow', neckC: '#f08a4b' } }],
  ['분홍 머리', { name: '지우', body: { h: 161 }, face: { base: 'shino', iris: 'dark', eyeC: '#d8607a', blush: 0.5, expr: 'wink' }, hair: { f: 'shino', b: 'shino', c: '#f09ab4', c2: '#b48ae0', grad: 0.8, len: 1.5 }, wear: { top: 'sweat', topC: '#a98ae0', topC2: '#ffffff', txt: '♥', bot: 'pleat', botC: '#ffffff', botP: 'check', botC2: '#a98ae0', sock: 'mid', sockC: '#ffffff', shoe: 'sneaker', shoeC: '#f4a8c0' }, pose: { hr: 'v' } }],
  ['스포츠', { name: '레오', body: { base: 'm', h: 176, skin: '#c98d64', w: 1.05 }, face: { base: 'hsm', iris: 'saku', lash: 'none', brow: 'vic', eyeC: '#b87a34', blush: 0 }, hair: { f: 'hsm', b: 'saku', c: '#2b2833' }, wear: { top: 'tee', topC: '#d9483b', topC2: '#ffffff', txt: '7', bot: 'short', botC: '#ffffff', sock: 'mid', sockC: '#ffffff', sockP: 'stripe', sockC2: '#d9483b', shoe: 'sneaker', shoeC: '#33323c' } }],
  ['숲속 가게', { name: '나래', body: { h: 158 }, face: { base: 'vita', iris: 'shibu', lash: 'vic', eyeC: '#3a9fc8', blush: 0.6, expr: 'smile' }, hair: { f: 'vivi', b: 'vivi', x: 'bun', c: '#f6f0e6', c2: '#b48ae0', c3: '#e0588a', grad: 0.5 }, wear: { top: 'folk', shoe: 'boots', shoeC: '#8a6650', sock: 'none' } }],
  ['포니테일', { name: '소라', body: { h: 167 }, face: { base: 'shibu', iris: 'vic', eyeC: '#b87a34' }, hair: { f: 'bang', b: 'pony', x: 'bow', c: '#4a3a3c', c3: '#d9483b', len: 1.5 }, wear: { top: 'poly', topC: '#d9a441', bot: 'skirtl', botC: '#6b4636', shoe: 'boots', shoeC: '#4a3530', sock: 'none' } }],
  ['의사', { name: '도윤', body: { base: 'm', h: 178 }, face: { base: 'hsm', iris: 'shibu', lash: 'none', brow: 'saku', eyeC: '#5a7fd6' }, hair: { f: 'saku', b: 'saku', c: '#4a3a3c' }, wear: { set: 'job', job: 'doctor' } }],
  ['간호사', { name: '하나', body: { h: 160 }, face: { base: 'hsf', iris: 'vic', lash: 'vic', eyeC: '#b87a34', blush: 0.5, expr: 'smile' }, hair: { f: 'bang', b: 'low', c: '#a06a44' }, wear: { set: 'job', job: 'nurse', sock: 'tights', sockC: '#ffffff' } }],
  ['경찰관', { name: '지안', body: { h: 167 }, face: { base: 'vita', iris: 'shibu', lash: 'vic', eyeC: '#3a9fc8' }, hair: { f: 'shino', b: 'pony', c: '#2b2833' }, wear: { set: 'job', job: 'police' } }],
  ['소방관', { name: '태오', body: { base: 'm', h: 181, w: 1.06 }, face: { base: 'hsm', iris: 'saku', lash: 'saku', brow: 'vic', eyeC: '#b87a34', blush: 0 }, hair: { f: 'hsm', b: 'hsm', c: '#6b4636' }, wear: { set: 'job', job: 'fire' } }],
  ['회사원', { name: '수아', body: { h: 165 }, face: { base: 'shibu', iris: 'shibu', eyeC: '#6a4a3a' }, hair: { f: 'open', b: 'shibu', c: '#4a3a3c' }, wear: { set: 'job', job: 'office', jb: 'skirt', sock: 'tights', sockC: '#33323c' } }],
  ['카페 직원', { name: '준', body: { base: 'm', h: 174 }, face: { base: 'saku', iris: 'vic', lash: 'saku', brow: 'saku', eyeC: '#5a9a50', expr: 'smile', ek: 0.6 }, hair: { f: 'saku', b: 'saku', c: '#c98a5a' }, wear: { set: 'job', job: 'cafe' } }],
  ['기사', { name: '엘라', body: { h: 168 }, face: { base: 'shino', iris: 'shibu', eyeC: '#5a7fd6' }, hair: { f: 'shibu', b: 'shino', c: '#f2d99a' }, wear: { set: 'job', job: 'knight' } }],
  ['마법사', { name: '로이', body: { h: 158 }, face: { base: 'vic', iris: 'dark', lash: 'vic', eyeC: '#8a62d0', blush: 0.5 }, hair: { f: 'vic', b: 'twin', c: '#b48ae0' }, wear: { set: 'job', job: 'mage' } }],
  ['선생님', { name: '서윤', body: { h: 166 }, face: { base: 'shino', iris: 'vic', eyeC: '#6a8a4a', expr: 'smile', ek: 0.5 }, hair: { f: 'open', b: 'low', c: '#5a4038' }, wear: { set: 'job', job: 'teacher', jb: 'skirt', sock: 'tights', sockC: '#4a3f44' } }],
  ['승무원', { name: '하린', body: { h: 169 }, face: { base: 'hsf', iris: 'shibu', lash: 'vic', eyeC: '#5a7fd6', expr: 'smile', ek: 0.7 }, hair: { f: 'shino', b: 'low', c: '#33292c' }, wear: { set: 'job', job: 'attendant', sock: 'tights', sockC: '#3b3640' } }],
  ['해군', { name: '이안', body: { base: 'm', h: 176 }, face: { base: 'saku', iris: 'vic', lash: 'saku', brow: 'saku', eyeC: '#3a8fc8', expr: 'smile', ek: 0.5 }, hair: { f: 'saku', b: 'saku', c: '#e0c07a' }, wear: { set: 'job', job: 'navy' } }],
  ['아이돌', { name: '루아', body: { h: 160 }, face: { base: 'vic', iris: 'vita', lash: 'vic', eyeC: '#d0609a', blush: 0.6, expr: 'smile' }, hair: { f: 'vic', b: 'vtwin', c: '#f2b8d0' }, wear: { set: 'job', job: 'idol', sock: 'none' } }],
  ['해적', { name: '카이', body: { base: 'm', h: 182 }, face: { base: 'hsm', iris: 'saku', lash: 'saku', brow: 'vic', eyeC: '#c8863a', blush: 0 }, hair: { f: 'saku', b: 'hsm', c: '#7a3a2c' }, wear: { set: 'job', job: 'pirate' } }],
  ['닌자', { name: '하루', body: { h: 161 }, face: { base: 'vita', iris: 'vita', lash: 'vita', eyeC: '#b84a5a' }, hair: { f: 'hsf', b: 'pony', c: '#2f3350' }, wear: { set: 'job', job: 'ninja' } }],
  ['성직자', { name: '노엘', body: { h: 163 }, face: { base: 'hsf', iris: 'dark', lash: 'shibu', eyeC: '#4aa8b8', expr: 'smile', ek: 0.6 }, hair: { f: 'hsf', b: 'shino', c: '#ead9b0' }, wear: { set: 'job', job: 'priest' } }],
  ['교복', { name: '다은', body: { h: 161 }, face: { base: 'shibu', iris: 'shibu', lash: 'vic', eyeC: '#7a5ac8', blush: 0.4, expr: 'smile', ek: 0.6 }, hair: { f: 'shibu', b: 'shino', c: '#5a3f3a' }, wear: { set: 'job', job: 'school', sock: 'knee', sockC: '#2f3350' } }],
  ['산타', { name: '노아', body: { h: 158 }, face: { base: 'vic', iris: 'vita', lash: 'vic', eyeC: '#4a9a6a', blush: 0.7, expr: 'smile' }, hair: { f: 'vic', b: 'low', c: '#f0dcb0' }, wear: { set: 'job', job: 'santa', sock: 'tights', sockC: '#ffffff' } }],
  ['수영', { name: '태오', body: { base: 'm', h: 177 }, face: { base: 'saku', iris: 'saku', lash: 'saku', brow: 'saku', eyeC: '#3a8fc8', expr: 'smile', ek: 0.6 }, hair: { f: 'saku', b: 'saku', c: '#3f3a4a' }, wear: { set: 'job', job: 'swim', sock: 'none' } }],
  ['피겨 선수', { name: '유나', body: { h: 163 }, face: { base: 'hsf', iris: 'vic', lash: 'vic', eyeC: '#6a8ae0', expr: 'smile', ek: 0.6 }, hair: { f: 'shino', b: 'pony', c: '#4a3a4a' }, wear: { set: 'job', job: 'skate', sock: 'tights', sockC: '#efe6ff' } }],
  ['미라', { name: '미르', body: { base: 'm', h: 172 }, face: { base: 'dark', iris: 'dark', lash: 'shibu', eyeC: '#c86a4a', blush: 0 }, hair: { f: 'hsf', b: 'hsm', c: '#d8d4e0' }, wear: { set: 'job', job: 'bandage' } }]
];

export function random(rnd = Math.random) {
  const pick = (a) => a[(rnd() * a.length) | 0], o = (k, skip = []) => pick(OPT[k].filter((x) => !skip.includes(x[0])))[0], r = (a, b) => a + (b - a) * rnd(), ch = (p) => rnd() < p, m = ch(0.4), job = ch(0.2) ? o('job') : null;
  const a = pick(CLOTHS), b = pick(CLOTHS), e = pick(EYES), top = m ? pick(['hoodie', 'sweat', 'tee', 'vest']) : o('top');
  return norm({
    v: 2, name: pick(['도윤', '하준', '이안', '서아', '지우', '유나', '레오', '미나', '준', '소라', '나래', '가온', '다온', '로이', '엘라']),
    body: { base: m ? 'm' : 'f', h: m ? r(165, 185) : r(152, 172), w: r(0.95, 1.08), leg: r(0.95, 1.06), skin: pick(SKINS.slice(0, 7)) },
    face: { base: m ? pick(['saku', 'hsm', 'saku', 'shino']) : pick(['shibu', 'vic', 'shino', 'vita', 'dark', 'hsf']), iris: o('iris'), lash: m ? pick(['saku', 'none']) : pick(['shibu', 'vic', 'vita']), brow: o('brow', ['none']), eyeC: e, odd: ch(0.06), eyeR: pick(EYES), es: r(0.94, 1.1), et: r(-0.4, 0.4), ex: r(-0.3, 0.3), jaw: r(0.85, 1.1), chin: r(0.8, 1.2), blush: r(0, 0.7), expr: pick(['none', 'none', 'smile', 'smile', 'happy', 'wink']) },
    hair: { f: o('hf', ['none']), b: m ? pick(['saku', 'hsm', 'vita']) : pick(['shibu', 'shino', 'vic', 'vita', 'hsf']), c: pick(HAIRS), c2: pick(HAIRS), c3: pick(CLOTHS), grad: ch(0.35) ? r(0.5, 1) : 0, len: m ? 1 : r(0.8, 1.9), vol: r(1, 1.1) },
    wear: { ...(job ? { set: 'job', job, jb: m ? 'pants' : o('jb') } : {}), top, topC: a, topC2: b, topC3: pick(CLOTHS), topP: ch(0.3) ? o('pat') : 'plain', hue: r(-180, 180), bot: m ? pick(['pants', 'pants', 'short']) : o('bot'), botC: pick(CLOTHS), botC2: b, botP: ch(0.25) ? o('pat') : 'plain', neck: top === 'vest' ? (m ? 'tie' : 'bow') : 'none', neckC: pick(CLOTHS), sock: m ? pick(['ankle', 'mid']) : o('sock', ['none']), sockC: pick(CLOTHS), shoe: m ? pick(['sneaker', 'loafer']) : o('shoe'), shoeC: pick(CLOTHS) }
  });
}

/* ---------- 조립 부품 묶음 (뼈 단위 크기 기준) ---------- */
const P = (s, b, p, r, z, c, m = 'matte', mir = false) => ({ s, b, p, r, z, c, m, mir });
export const KITS = [
  ['뿔', [P('horn', 'head', [0.25, 0.46, 0.14], [0, 0, -24], [0.16, 0.34, 0.16], '#f3e6cf', 'gloss', true)]],
  ['검', [P('box', 'handR', [-0.3, -0.1, 0.75], [90, 0, 0], [0.14, 1.5, 0.04], '#dfe6f2', 'metal'), P('pyr', 'handR', [-0.3, -0.1, 1.6], [90, 0, 0], [0.14, 0.24, 0.04], '#dfe6f2', 'metal'), P('box', 'handR', [-0.3, -0.1, 0.1], [90, 0, 0], [0.5, 0.09, 0.14], '#f2c94c', 'metal'), P('cyl', 'handR', [-0.3, -0.1, -0.12], [90, 0, 0], [0.1, 0.4, 0.1], '#6a4a34'), P('ball', 'handR', [-0.3, -0.1, -0.36], [0, 0, 0], [0.15, 0.15, 0.15], '#d9483b', 'gloss')]],
  ['방패', [P('plate', 'foreL', [0.45, 0.24, 0], [0, 0, 0], [1, 0.1, 1], '#5c6fd6', 'gloss'), P('ring', 'foreL', [0.45, 0.27, 0], [0, 0, 0], [1, 1, 1], '#f2c94c', 'metal'), P('star', 'foreL', [0.45, 0.34, 0], [-90, 0, 0], [0.5, 0.5, 0.2], '#f2c94c', 'metal')]],
  ['마법봉', [P('cyl', 'handR', [-0.3, -0.1, 0.3], [90, 0, 0], [0.08, 1.3, 0.08], '#8a5a3c'), P('star', 'handR', [-0.3, -0.1, 1.15], [0, 90, 0], [0.45, 0.45, 0.2], '#ffd95c', 'glow'), P('ring', 'handR', [-0.3, -0.1, 0.88], [90, 0, 0], [0.2, 0.2, 0.2], '#ff9fc0', 'gloss')]],
  ['풍선', [P('cyl', 'handL', [-0.92, 0.36, 0], [0, 0, 70], [0.02, 2.6, 0.02], '#ffffff'), P('ball', 'handL', [-2.5, 0.92, 0], [0, 0, 70], [0.9, 1.05, 0.9], '#ff6b81', 'gloss')]],
  ['요정 날개', [P('feather', 'chest', [0.42, 0.5, -0.45], [0, 24, -58], [0.7, 1.5, 0.12], '#bfe8ff', 'glass', true), P('feather', 'chest', [0.36, 0.05, -0.45], [0, 24, -118], [0.5, 1.05, 0.12], '#ffd0ea', 'glass', true)]],
  ['로봇 팔', [P('cyl', 'foreL', [0, 0, 0], [0, 0, 90], [0.3, 0.16, 0.3], '#8a8f9a', 'metal', true), P('ring', 'foreL', [0.34, 0, 0], [0, 0, 90], [0.36, 0.36, 0.36], '#5cf0e0', 'glow', true)]],
  ['머리 위 하트', [P('heart', 'head', [0, 0.85, 0], [0, 0, 0], [0.3, 0.3, 0.14], '#ff5c7f', 'gloss')]],
  ['천사 고리', [P('ring', 'head', [0, 0.72, 0], [0, 0, 0], [0.6, 0.6, 0.6], '#ffe89a', 'glow')]]
];
