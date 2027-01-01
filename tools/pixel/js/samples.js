// 예시 그림: 케모미미 친구 얼굴 도트 (손으로 찍은 16×16, 왼쪽 반만 적고 좌우로 비춰 씀)
// 글자: . 투명  K 테두리  H 머리  h 머리 그늘  S 얼굴  s 얼굴 그늘  b 볼  E 눈  W 눈 빛  I 귀 안쪽
//       M 입  C 옷  c 옷 그늘  w 흰 털  T 너구리 눈 둘레  N 코  Y 장식(노랑)
import { newDoc, col } from './model.js';

// 얼굴 공통 (3~15줄)
const HEAD = [
  '........',
  '........',
  '........',
  '....KKKK',
  '...KHHHH',
  '..KHHHHH',
  '.KHHHHHH',
  '.KHHHHSH',
  '.KHHSSSS',
  'KHHSEWSS',
  'KHHSEESS',
  'KHHbSSSS',
  '.KHSSSSM',
  '..KKSSSS',
  '..KCCCCw',
  '.KCCCCCC',
];

// 귀 (바꿀 줄만)
const EARS = {
  cat: { 0: '........', 1: '.K......', 2: '.KK.....', 3: '.KIKKKKK', 4: '.KIIHHHH', 5: '.KHHHHHH' },
  fox: { 0: 'K.......', 1: 'KK......', 2: 'KIK.....', 3: 'KIIKKKKK', 4: 'KIIHHHHH', 5: '.KHHHHHH' },
  wolf: { 0: '.K......', 1: '.KK.....', 2: '.KIK....', 3: '.KIHKKKK', 4: '.KIHHHHH', 5: '.KHHHHHH' },
  bear: { 1: '.KKK....', 2: 'KHIHK...', 3: 'KHIHKKKK', 4: '.KKHHHHH' },
  tanuki: { 1: '........', 2: '.KKK....', 3: 'KHIHKKKK', 4: '.KKHHHHH' },
  rabbit: { 0: '...KK...', 1: '..KHIK..', 2: '..KHIK..', 3: '..KHIKKK', 4: '...KHHHH' },
  hamster: { 2: '..KK....', 3: '.KIHKKKK', 4: '.KHHHHHH' },
  dog: { 4: '..KKHHHH', 5: '.KhhHHHH', 6: 'KhhhHHHH', 7: 'KhhKHHSH', 8: 'KhhKHSSS', 9: 'KhhKEWSS', 10: '.KKSEESS', 11: '..KbSSSS' },
};

function face(animal, extra = {}) {
  const rows = HEAD.slice();
  Object.entries(EARS[animal]).forEach(([i, r]) => { rows[i] = r; });
  Object.entries(extra).forEach(([i, r]) => { rows[i] = r; });
  return rows.map((r) => r + [...r].reverse().join(''));
}

const SKIN = { S: '#ffe6d2', s: '#f4c9b0', b: '#ff9fc0', W: '#ffffff', I: '#ffb6c8', M: '#c2455a', K: '#2a2140', w: '#fff8f0', N: '#4a2a2a', Y: '#ffd27a' };
const pal = (o) => ({ ...SKIN, ...o });

// 눈 감은 얼굴 (깜박임 프레임)
const blink = (rows) => rows.map((r, y) => (y === 9 ? r.replace(/EW/, 'SS').replace(/WE/, 'SS') : y === 10 ? r.replace(/EE/g, 'KK') : r));

export const SAMPLES = [
  { name: '미유 (고양이)', pal: pal({ H: '#f2c46b', h: '#d9a441', E: '#3a7a4a', C: '#f58fb0' }), rows: face('cat') },
  { name: '코코 (여우, 깜박)', pal: pal({ H: '#f08a4b', h: '#d0652b', E: '#5a3ab0', C: '#7a5ad0' }),
    rows: face('fox'), frames: 2, fps: 4, k: [6, 1] },
  { name: '루 (늑대)', pal: pal({ H: '#8d96a8', h: '#646d80', E: '#d9a23a', C: '#5a4a8a', I: '#c9cfdc' }), rows: face('wolf', { 7: '.KHhHHSH' }) },
  { name: '보리 (곰)', pal: pal({ H: '#8a5a3c', h: '#6b4129', E: '#3a2316', C: '#4f8fd6', I: '#c9925a', S: '#f2d2b0', M: '#3a2316' }), rows: face('bear', { 12: '.KHSSSSN', 13: '..KKSSMS' }) },
  { name: '토토 (토끼)', pal: pal({ H: '#f4ede6', h: '#d9cbbd', E: '#c2455a', C: '#6cc58a' }), rows: face('rabbit') },
  { name: '콩이 (강아지)', pal: pal({ H: '#c9925a', h: '#8a5a32', E: '#4a3020', C: '#ff8a6b', M: '#4a3020' }), rows: face('dog', { 12: '..KSSSSN', 13: '..KKSSMS' }) },
  { name: '모모 (햄스터)', pal: pal({ H: '#e8b07a', h: '#c98a55', E: '#5a3a1a', C: '#f2c94c' }), rows: face('hamster', { 11: 'KHbbSSSS', 12: '.KHbSSSM' }) },
  { name: '포코 (너구리)', pal: pal({ H: '#9a7a5c', h: '#6a523c', E: '#2a1a10', C: '#6aae6a', I: '#d9b89a', T: '#5a3e2a' }),
    rows: face('tanuki', { 9: 'KHHTEWTS', 10: 'KHHTEETS', 11: 'KHHbTTSS' }) },
  { name: '나비 (고양이)', pal: pal({ H: '#e8964a', h: '#c4733a', E: '#5a3a2a', C: '#79c7b6' }), rows: face('cat', { 6: '.KHhHHhH' }) },
  { name: '아리 (구미호)', pal: pal({ H: '#f3f0f7', h: '#cfc6dc', E: '#c23a6a', C: '#8a3a6a', I: '#ffb6c8', Y: '#ffd27a' }),
    rows: face('fox', { 6: '.KHHHHHY', 12: '.KHSSSSM' }) },
];

// 예시 번호 → 그림 문서 (얼굴 레이어 + 밤하늘 배경 레이어)
export function sampleDoc(i) {
  const s = SAMPLES[i];
  const d = newDoc(16, 16, s.name.replace(/ \(.*\)/, '') + ' 얼굴');
  const P = Object.fromEntries(Object.entries(s.pal).map(([k, v]) => [k, col(v)]));
  const toCel = (rows) => {
    const c = new Uint32Array(256);
    rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') c[y * 16 + x] = P[ch] || 0; }));
    return c;
  };
  const bg = new Uint32Array(256).fill(col('#221a3b'));
  [[1, 1], [14, 2], [2, 12], [13, 11], [7, 0], [0, 6], [15, 7]].forEach(([x, y], k) => { bg[y * 16 + x] = col(k % 2 ? '#ffd27a' : '#b3a8d4'); });
  d.layers = [{ name: '배경', hidden: false, opacity: 100 }, { name: '얼굴', hidden: false, opacity: 100 }];
  const faceCel = toCel(s.rows);
  d.cels = [[bg, faceCel]];
  d.frames = [{ k: 1 }];
  if (s.frames === 2) {
    d.cels.push([bg, toCel(blink(s.rows))]);
    d.frames = [{ k: s.k[0] }, { k: s.k[1] }];
    d.fps = s.fps;
  }
  // 팔레트: 기본 색 앞에 이 친구의 색
  const mine = [...new Set(Object.values(P))];
  d.palette = [...mine, ...d.palette.filter((c) => !mine.includes(c))];
  return d;
}
