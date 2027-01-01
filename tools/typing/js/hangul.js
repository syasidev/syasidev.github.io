// 한글 자모 분해·조합과 자판 배치 (두벌식 / QWERTY). 노드에서도 돌아감.
// 타수는 '키 하나 = 1타'로 센다: 겹모음(ㅘ = ㅗ+ㅏ)·겹받침(ㄺ = ㄹ+ㄱ)은 2타, 쌍자음(ㄲ)·ㅒㅖ는 Shift와 함께 1타.

export const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split('');
export const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.split('');
export const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'.split('')];

// 두 키로 치는 자모
export const SPLIT = {
  'ㅘ': 'ㅗㅏ', 'ㅙ': 'ㅗㅐ', 'ㅚ': 'ㅗㅣ', 'ㅝ': 'ㅜㅓ', 'ㅞ': 'ㅜㅔ', 'ㅟ': 'ㅜㅣ', 'ㅢ': 'ㅡㅣ',
  'ㄳ': 'ㄱㅅ', 'ㄵ': 'ㄴㅈ', 'ㄶ': 'ㄴㅎ', 'ㄺ': 'ㄹㄱ', 'ㄻ': 'ㄹㅁ', 'ㄼ': 'ㄹㅂ', 'ㄽ': 'ㄹㅅ',
  'ㄾ': 'ㄹㅌ', 'ㄿ': 'ㄹㅍ', 'ㅀ': 'ㄹㅎ', 'ㅄ': 'ㅂㅅ'
};
const JOIN = {};
for (const [k, v] of Object.entries(SPLIT)) JOIN[v] = k;

const VOWELS = new Set('ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ');
export const isVowel = (j) => VOWELS.has(j);
export const isConsonant = (j) => j >= 'ㄱ' && j <= 'ㅎ';
export const isJamo = (c) => c >= 'ㄱ' && c <= 'ㅣ';
export const isSyllable = (c) => c >= '가' && c <= '힣';
export const isHangul = (c) => isSyllable(c) || isJamo(c);

// 두벌식: 영문 자판 글자 → 자모 (대문자는 Shift)
export const DUBEOL = {
  q: 'ㅂ', w: 'ㅈ', e: 'ㄷ', r: 'ㄱ', t: 'ㅅ', y: 'ㅛ', u: 'ㅕ', i: 'ㅑ', o: 'ㅐ', p: 'ㅔ',
  a: 'ㅁ', s: 'ㄴ', d: 'ㅇ', f: 'ㄹ', g: 'ㅎ', h: 'ㅗ', j: 'ㅓ', k: 'ㅏ', l: 'ㅣ',
  z: 'ㅋ', x: 'ㅌ', c: 'ㅊ', v: 'ㅍ', b: 'ㅠ', n: 'ㅜ', m: 'ㅡ',
  Q: 'ㅃ', W: 'ㅉ', E: 'ㄸ', R: 'ㄲ', T: 'ㅆ', O: 'ㅒ', P: 'ㅖ'
};
// 자모 → 영문 자판 글자
export const JAMO_KEY = {};
for (const [k, v] of Object.entries(DUBEOL)) JAMO_KEY[v] = k;

// 조합형(첫가끝) 낱자 → 호환 자모
function conj(c) {
  const n = c.charCodeAt(0);
  if (n >= 0x1100 && n <= 0x1112) return CHO[n - 0x1100];
  if (n >= 0x1161 && n <= 0x1175) return JUNG[n - 0x1161];
  if (n >= 0x11a8 && n <= 0x11c2) return JONG[n - 0x11a7];
  return c;
}

/**
 * 글자 하나 → 키 목록 (한글은 자모, 그 밖은 글자 그대로).
 * conv 'ko' (또는 true): 영문 글자를 두벌식 자모로 읽음 (한/영을 안 바꾸고 친 한글)
 * conv 'en': 자모를 영문 글자로 읽음 (한글 자판 그대로 친 영어)
 */
export function charKeys(c, conv = false) {
  if (conv === 'en') {
    if (!isHangul(c) && !(c >= '\u1100' && c <= '\u11ff')) return [c];
    return charKeys(c).map((j) => JAMO_KEY[j] || j);
  }
  const latinToJamo = conv === true || conv === 'ko';
  if (isSyllable(c)) {
    const n = c.charCodeAt(0) - 0xac00;
    const cho = CHO[Math.floor(n / 588)], jung = JUNG[Math.floor(n / 28) % 21], jong = JONG[n % 28];
    return [cho, ...(SPLIT[jung] || jung), ...(jong ? (SPLIT[jong] || jong) : '')];
  }
  c = conj(c);
  if (SPLIT[c]) return SPLIT[c].split('');
  if (latinToJamo) {
    const j = DUBEOL[c] || DUBEOL[c.toLowerCase()];
    if (j) return [j];
  }
  return [c];
}

/** 글 → 키 목록. conv는 charKeys와 같음 */
export function keys(str, conv = false) {
  const out = [];
  for (const c of (str || '').normalize('NFC')) out.push(...charKeys(c, conv));
  return out;
}

/** 글 → 글자마다 [시작 키 번호, 끝 키 번호) (목표 글을 색칠할 때 씀) */
export function charSpans(str) {
  const spans = [];
  let i = 0;
  for (const c of [...(str || '').normalize('NFC')]) {
    const n = charKeys(c).length;
    spans.push([i, i + n]);
    i += n;
  }
  return spans;
}

/** 키 목록 → 한글 (두벌식 자동 조합기). 한글이 아닌 키는 그대로 */
export function compose(ks) {
  let out = '';
  let cho = '', jung = '', jong = '';
  const flush = () => {
    if (cho && jung) {
      out += String.fromCharCode(0xac00 + CHO.indexOf(cho) * 588 + JUNG.indexOf(jung) * 28 + JONG.indexOf(jong));
    } else out += cho + jung;
    cho = jung = jong = '';
  };
  for (const k of ks) {
    if (isConsonant(k)) {
      if (cho && jung) {
        if (!jong) {
          if (JONG.includes(k)) { jong = k; continue; }
        } else if (JOIN[jong + k] && JONG.includes(JOIN[jong + k])) { jong = JOIN[jong + k]; continue; }
        flush(); cho = k;
      } else if (cho && !jung && !CHO.includes(cho)) {
        flush(); cho = k;                          // 이미 겹자음 낱자 (ㄳ)
      } else if (cho && !jung && JOIN[cho + k]) {
        cho = JOIN[cho + k];                       // 낱자끼리 ㄱ+ㅅ = ㄳ
      } else { flush(); cho = k; }
    } else if (isVowel(k)) {
      if (cho && jung && jong) {
        let move = jong;
        if (SPLIT[jong]) { jong = SPLIT[jong][0]; move = SPLIT[move][1]; } else jong = '';
        flush(); cho = move; jung = k;
      } else if (cho && jung) {
        if (JOIN[jung + k]) jung = JOIN[jung + k];
        else { flush(); jung = k; }
      } else if (cho) {
        if (!CHO.includes(cho)) { const [a, b] = SPLIT[cho]; cho = a; flush(); cho = b; }
        jung = k;
      } else if (jung) {
        if (JOIN[jung + k]) jung = JOIN[jung + k];
        else { flush(); jung = k; }
      } else jung = k;
    } else { flush(); out += k; }
  }
  flush();
  return out;
}

// ── 자판 배치 ──
// 줄마다 [물리 키(영문 소문자), Shift 글자]
export const ROWS = [
  [['`', '~'], ['1', '!'], ['2', '@'], ['3', '#'], ['4', '$'], ['5', '%'], ['6', '^'], ['7', '&'], ['8', '*'], ['9', '('], ['0', ')'], ['-', '_'], ['=', '+']],
  [['q', 'Q'], ['w', 'W'], ['e', 'E'], ['r', 'R'], ['t', 'T'], ['y', 'Y'], ['u', 'U'], ['i', 'I'], ['o', 'O'], ['p', 'P'], ['[', '{'], [']', '}'], ['\\', '|']],
  [['a', 'A'], ['s', 'S'], ['d', 'D'], ['f', 'F'], ['g', 'G'], ['h', 'H'], ['j', 'J'], ['k', 'K'], ['l', 'L'], [';', ':'], ["'", '"']],
  [['z', 'Z'], ['x', 'X'], ['c', 'C'], ['v', 'V'], ['b', 'B'], ['n', 'N'], ['m', 'M'], [',', '<'], ['.', '>'], ['/', '?']]
];
// 손가락: 0 왼새끼 1 왼약지 2 왼중지 3 왼검지 4 오른검지 5 오른중지 6 오른약지 7 오른새끼 8 엄지
export const FINGER_NAMES = ['왼손 새끼', '왼손 약지', '왼손 중지', '왼손 검지', '오른손 검지', '오른손 중지', '오른손 약지', '오른손 새끼', '엄지'];
const FINGER_ROWS = [
  '0012334456777',    // ` 1 2 3 4 5 6 7 8 9 0 - =
  '0123344567777',    // q w e r t y u i o p [ ] \
  '01233445677',      // a s d f g h j k l ; '
  '0123344567'        // z x c v b n m , . /
];
export const FINGER_OF = { ' ': 8 };
ROWS.forEach((row, r) => row.forEach(([k], i) => { FINGER_OF[k] = +FINGER_ROWS[r][i]; }));

const SHIFT_OF = {};   // Shift 글자 → 물리 키
ROWS.flat().forEach(([k, s]) => { SHIFT_OF[s] = k; });

/**
 * 키(자모나 글자) → 누를 물리 키 { key, shift }. 모르는 글자는 null.
 * lang 'ko'면 영문 글자도 그대로(영문 자판 글자), 한글 자모는 두벌식으로.
 */
export function physKey(k) {
  if (k === ' ') return { key: ' ', shift: false };
  if (JAMO_KEY[k]) {
    const c = JAMO_KEY[k];
    return c === c.toLowerCase() ? { key: c, shift: false } : { key: c.toLowerCase(), shift: true };
  }
  if (FINGER_OF[k] !== undefined) return { key: k, shift: false };
  if (SHIFT_OF[k]) return { key: SHIFT_OF[k], shift: true };
  return null;
}
/** Shift를 누를 손: 글쇠와 반대 손 ('L' | 'R') */
export function shiftSide(key) { return FINGER_OF[key] <= 3 ? 'R' : 'L'; }
