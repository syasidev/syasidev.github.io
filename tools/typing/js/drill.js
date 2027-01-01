// 자리 연습 단계와 연습 판 만들기 (노드에서도 돌아감)
import { keys, physKey, SPLIT } from './hangul.js';
import * as TX from './texts.js';

// 단계: new = 이번에 배우는 키(자판 위 글자), 앞 단계 키는 조금씩 섞음
export const STAGES = {
  ko: [
    { name: '기본 자리 · 왼손', new: 'ㅁㄴㅇㄹ' },
    { name: '기본 자리 · 오른손', new: 'ㅓㅏㅣ' },
    { name: '기본 자리 · 검지 안쪽', new: 'ㅎㅗ' },
    { name: '윗줄 · 왼손', new: 'ㅂㅈㄷㄱㅅ' },
    { name: '윗줄 · 오른손', new: 'ㅛㅕㅑㅐㅔ' },
    { name: '아랫줄 · 왼손', new: 'ㅋㅌㅊㅍ' },
    { name: '아랫줄 · 오른손', new: 'ㅠㅜㅡ' },
    { name: '쌍자음 (Shift)', new: 'ㅃㅉㄸㄲㅆ' },
    { name: '겹모음 · ㅒㅖ', new: 'ㅘㅙㅚㅝㅞㅟㅢㅒㅖ' },
    { name: '겹받침', new: 'ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄ', onlyWords: true },
    { name: '모두 섞기', new: '' }
  ],
  en: [
    { name: '기본 자리 · 왼손', new: 'asdf' },
    { name: '기본 자리 · 오른손', new: 'jkl;' },
    { name: '기본 자리 · 검지 안쪽', new: 'gh' },
    { name: '윗줄 · 왼손', new: 'qwert' },
    { name: '윗줄 · 오른손', new: 'yuiop' },
    { name: '아랫줄 · 왼손', new: 'zxcvb' },
    { name: '아랫줄 · 오른손', new: 'nm,./' },
    { name: '대문자 (Shift)', new: 'ASDFGHJKLERTUIOPNM' },
    { name: '숫자 줄', new: '1234567890' },
    { name: '문장 부호', new: '\'"?!:-()' },
    { name: '모두 섞기', new: '' }
  ]
};

/** 0..i 단계까지 배운 낱자 */
export function learned(lang, i) {
  const S = STAGES[lang];
  return [...S.slice(0, i + 1).map((s) => s.new).join('')];
}

const FINALS2 = [...'ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄ'];
/** 낱말 → 나누지 않은 자모 (겹모음·겹받침도 한 덩어리) + 영문 글자 */
function rawJamo(w) {
  const out = [];
  for (const c of w) {
    const n = c.charCodeAt(0) - 0xac00;
    if (n >= 0 && n < 11172) {
      out.push('ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor(n / 588)], 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'[Math.floor(n / 28) % 21]);
      if (n % 28) out.push(' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'[n % 28]);
    } else out.push(c);
  }
  return out;
}

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = (r, a) => a[Math.floor(r() * a.length)];
function shuffle(r, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** 키(자모)를 다 칠 수 있는 낱말만 */
function wordsWithin(lang, allowed) {
  const set = new Set(allowed.flatMap((c) => keys(c)));
  set.add(' ');
  const list = lang === 'ko' ? TX.KO_WORDS : TX.EN_WORDS;
  return list.filter((w) => keys(w).every((k) => set.has(k) || (lang === 'en' && set.has(k.toLowerCase()) && k === k.toLowerCase())));
}

// 한글 낱자로 소리 나는 글자 만들기 (배운 자음 + 배운 모음)
const CONS = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
const VOW = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
function syllable(r, cons, vows, finals) {
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
  const JONG = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
  const c = pick(r, cons), v = pick(r, vows);
  const f = finals.length && r() < 0.3 ? pick(r, finals) : ' ';
  return String.fromCharCode(0xac00 + CHO.indexOf(c) * 588 + JUNG.indexOf(v) * 28 + JONG.indexOf(f));
}

/**
 * 자리 연습 판: 줄 목록.
 * 앞 줄은 낱자 묶음(새 키를 더 자주), 뒤 줄은 배운 키로만 된 진짜 낱말이나 글자.
 * focus를 주면(약한 키 연습) 그 키를 중심으로.
 */
export function drillLines(lang, stage, seed = Date.now(), focus = null) {
  const r = rng(seed);
  const S = STAGES[lang];
  const last = S.length - 1;
  let pool = learned(lang, Math.min(stage, last));
  let fresh = focus ? [...focus] : [...(S[stage] ? S[stage].new : '')];
  if (!fresh.length) fresh = pool;
  if (focus) pool = [...new Set([...pool, ...focus])];
  const drillable = (c) => !FINALS2.includes(c);   // 겹받침은 낱말로만
  const lines = [];
  const unitPool = pool.filter(drillable), unitFresh = fresh.filter(drillable);
  const jamoLine = () => {
      const groups = [];
      for (let g = 0; g < (lang === 'ko' ? 5 : 6); g++) {
        let w = '';
        const len = 2 + Math.floor(r() * 3);
        for (let i = 0; i < len; i++) w += r() < 0.6 ? pick(r, unitFresh) : pick(r, unitPool);
        groups.push(w);
      }
      lines.push(groups.join(' '));
  };
  // 낱자 줄 3개
  if (unitFresh.length) for (let li = 0; li < 3; li++) jamoLine();
  // 낱말 줄 2~3개
  const within = wordsWithin(lang, pool);
  const freshSet = new Set(fresh);
  const hasFresh = (w) => rawJamo(w).some((k) => freshSet.has(k));
  let words = within.filter(hasFresh);
  if (lang === 'en' && fresh.some((c) => c >= 'A' && c <= 'Z')) words = within.map((w) => w[0].toUpperCase() + w.slice(1));
  if (words.length < 6) words = within;
  const wordLines = unitFresh.length ? 2 : 4;
  for (let li = 0; li < wordLines; li++) {
    const n = lang === 'ko' ? 4 : 5;
    let ws = [];
    if (words.length >= 4) ws = shuffle(r, words).slice(0, n);
    else if (lang === 'ko') {
      const cons = pool.filter((c) => CONS.includes(c)), vows = pool.filter((c) => VOW.includes(c));
      const fin = cons.filter((c) => !'ㄸㅃㅉ'.includes(c));
      if (!cons.length || !vows.length) break;
      for (let i = 0; i < n; i++) {
        const len = 1 + Math.floor(r() * 3);
        let w = '';
        for (let j = 0; j < len; j++) w += syllable(r, cons, vows, fin);
        ws.push(w);
      }
    } else {
      for (let i = 0; i < n; i++) { let w = ''; const len = 2 + Math.floor(r() * 4); for (let j = 0; j < len; j++) w += pick(r, pool); ws.push(w); }
    }
    if (ws.length) lines.push(ws.join(' '));
  }
  while (lines.length < 5 && unitFresh.length) jamoLine();
  return lines;
}

/** 약한 키(키 목록) → 약한 키 연습 판. 한글은 자모, 영어는 글자 */
export function weakDrill(lang, weak, seed) {
  const focus = weak.map((w) => w.k).filter((k) => physKey(k));
  return drillLines(lang, STAGES[lang].length - 1, seed, focus.length ? focus : null);
}

/** 낱말 연습: n개 */
export function wordLines(lang, n = 30, seed = Date.now()) {
  const r = rng(seed);
  const list = lang === 'ko' ? TX.KO_WORDS : TX.EN_WORDS;
  return shuffle(r, list).slice(0, n);
}

/** 짧은 글: kind 'proverb' | 'sentence' | 'mix', n줄 */
export function shortLines(lang, kind = 'mix', n = 10, seed = Date.now()) {
  const r = rng(seed);
  const P = lang === 'ko' ? TX.KO_PROVERBS : TX.EN_PROVERBS;
  const S = lang === 'ko' ? TX.KO_SENTENCES : TX.EN_SENTENCES;
  const list = kind === 'proverb' ? P : kind === 'sentence' ? S : [...P, ...S];
  return shuffle(r, list).slice(0, n);
}

export const stories = (lang) => (lang === 'ko' ? TX.KO_STORIES : TX.EN_STORIES);
export { SPLIT };
