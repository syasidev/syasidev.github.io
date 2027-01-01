// 표기 읽기·쓰기: '손패+화료패 치234m 퐁555z 깡1111s 안깡9999p'
// '+'가 없으면 닫힌 패의 마지막 장이 화료패. 0은 빨간 5(적도라)로 세어 aka에 더함.
import { parse, stringify, SUITS, numOf } from '../../nanikiru/js/mahjong.js';
import { meldTiles } from './score.js';

const MELD_WORDS = [['안깡', 'ankan'], ['밍깡', 'minkan'], ['깡', 'minkan'], ['치', 'chi'], ['퐁', 'pon']];
const zeros = (s) => (s.match(/0/g) || []).length;
const one = (t) => numOf(t) + SUITS[Math.floor(t / 9)];

export function parseHand(str) {
  const src = String(str).trim();
  if (!src) return { hand: [], win: null, melds: [], aka: 0 };
  const tokens = src.split(/[\s,]+/).filter(Boolean);
  let closedTok = [], melds = [], aka = 0;
  for (const tok of tokens) {
    const mw = MELD_WORDS.find(([w]) => tok.startsWith(w));
    if (!mw) { closedTok.push(tok); continue; }
    const body = tok.slice(mw[0].length);
    const ts = parse(body); aka += zeros(body);
    const type = mw[1];
    const sorted = ts.slice().sort((a, b) => a - b);
    if (type === 'chi') {
      if (sorted.length !== 3 || sorted[1] !== sorted[0] + 1 || sorted[2] !== sorted[0] + 2 || sorted[0] >= 27 || sorted[0] % 9 > 6) throw new Error('치는 연속 3장이에요: ' + tok);
    } else {
      const n = type === 'pon' ? 3 : 4;
      if (sorted.length !== n || sorted.some((t) => t !== sorted[0])) throw new Error(`${mw[0]}은 같은 패 ${n}장이에요: ${tok}`);
    }
    melds.push({ type, t: sorted[0] });
  }
  const closedStr = closedTok.join('');
  let hand, win = null;
  if (closedStr.includes('+')) {
    const [a, b] = closedStr.split('+');
    hand = a ? parse(a) : []; aka += zeros(a || '') + zeros(b || '');
    const w = b ? parse(b) : [];
    if (w.length > 1) throw new Error('+ 뒤에는 화료패 한 장만');
    win = w.length ? w[0] : null;
  } else {
    // 마지막으로 쓴 패가 화료패: '123m4' 처럼 끝 글자 묶음의 마지막 숫자
    hand = closedStr ? parse(closedStr) : []; aka += zeros(closedStr);
    const full = 14 - 3 * melds.length;
    if (hand.length === full) win = hand.pop();
  }
  return { hand, win, melds, aka };
}

export function formatHand(st) {
  let s = stringify(st.hand);
  if (st.win != null) s += '+' + one(st.win);
  for (const m of st.melds) {
    const w = { chi: '치', pon: '퐁', minkan: '깡', ankan: '안깡' }[m.type];
    s += ' ' + w + stringify(meldTiles(m));
  }
  return s;
}
