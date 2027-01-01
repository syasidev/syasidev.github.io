// 연습 문제: 무작위 화료 손패와 상황을 만들고 점수를 구함 (노드에서도 돌아감)
import { rng, counts } from '../../nanikiru/js/mahjong.js';
import { score, meldTiles, basePoints, payments, handValue } from './score.js';

const pick = (r, a) => a[Math.floor(r() * a.length)];
export const FU_CHOICES = [20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 110];
export const HAN_CHOICES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];

function randTile(r, honorRate) {
  return r() < honorRate ? 27 + Math.floor(r() * 7) : Math.floor(r() * 27);
}

// opts: { mode: 'hanfu'|'points', open: 부로 섞기 }
export function makePractice(seed, opts = {}) {
  const r = rng(seed);
  for (let tries = 0; tries < 800; tries++) {
    const c = new Array(34).fill(0);
    const take = (ts) => { const cc = c.slice(); for (const t of ts) if (++cc[t] > 4) return false; ts.forEach((t) => c[t]++); return true; };
    const inp = { hand: [], win: null, melds: [], aka: 0, dora: [], ura: [], honba: 0, kyoutaku: 0 };
    const closedGroups = [];
    let chiitoi = !opts.open && r() < 0.1;
    // 한 가지 색으로 모을 때가 가끔
    const flush = r() < 0.15 ? Math.floor(r() * 3) : -1;
    const honorRate = flush >= 0 ? 0.2 : 0.18;
    const tileIn = () => { const t = randTile(r, honorRate); return flush >= 0 && t < 27 ? flush * 9 + t % 9 : t; };
    if (chiitoi) {
      const kinds = new Set();
      while (kinds.size < 7) kinds.add(tileIn());
      for (const t of kinds) { take([t, t]); closedGroups.push([t, t]); }
    } else {
      let okHand = true;
      const nMeld = opts.open ? (r() < 0.25 ? 0 : 1 + Math.floor(r() * (r() < 0.7 ? 2 : 3))) : (r() < 0.06 ? 1 : 0);
      for (let g = 0; g < 4 && okHand; g++) {
        let done = false;
        for (let k = 0; k < 20 && !done; k++) {
          const t = tileIn();
          const seq = t < 27 && t % 9 <= 6 && r() < 0.62;
          const ts = seq ? [t, t + 1, t + 2] : [t, t, t];
          if (!take(ts)) continue;
          done = true;
          const asMeld = g < nMeld;
          if (!opts.open && asMeld) {
            // 멘젠 연습의 깡은 안깡만
            if (seq) { closedGroups.push(ts); continue; }
            if (c[t] < 4) { c[t]++; inp.melds.push({ type: 'ankan', t }); } else closedGroups.push(ts);
          } else if (asMeld) {
            if (seq) inp.melds.push({ type: 'chi', t });
            else if (r() < 0.15 && c[t] < 4) { c[t]++; inp.melds.push({ type: r() < 0.4 ? 'ankan' : 'minkan', t }); }
            else inp.melds.push({ type: 'pon', t });
          } else closedGroups.push(ts);
        }
        if (!done) okHand = false;
      }
      if (!okHand) continue;
      let pr = -1;
      for (let k = 0; k < 20; k++) { const t = tileIn(); if (c[t] <= 2) { pr = t; break; } }
      if (pr < 0) continue;
      take([pr, pr]); closedGroups.push([pr, pr]);
    }
    const closed = closedGroups.flat();
    const wi = Math.floor(r() * closed.length);
    inp.win = closed[wi];
    inp.hand = closed.filter((_, i) => i !== wi).sort((a, b) => a - b);
    const menzen = inp.melds.every((m) => m.type === 'ankan');
    // 상황
    inp.tsumo = r() < 0.45;
    inp.seat = Math.floor(r() * 4);
    inp.round = r() < 0.7 ? 0 : 1;
    if (menzen && r() < 0.55) { inp.riichi = true; if (r() < 0.04) inp.double = true; if (r() < 0.15) inp.ippatsu = true; }
    if (r() < 0.04) inp.last = true;
    if (inp.tsumo && inp.melds.some((m) => m.type !== 'chi' && m.type !== 'pon') && r() < 0.3) inp.rinshan = true;
    const all = counts([...closed, ...inp.melds.flatMap(meldTiles)]);
    const addInd = (list) => { for (let k = 0; k < 10; k++) { const t = Math.floor(r() * 34); if (all[t] < 4) { all[t]++; list.push(t); return; } } };
    addInd(inp.dora);
    if (inp.riichi && r() < 0.9) addInd(inp.ura);
    const fives = [4, 13, 22].filter((t) => all[t]).length;
    if (fives && r() < 0.35) inp.aka = 1 + (fives > 1 && r() < 0.2 ? 1 : 0);
    const res = score(inp, opts.s);
    if (!res.ok) continue;
    const b = res.best;
    // 판·부 연습은 부를 따져야 하는 4판 이하를 주로
    if (opts.mode === 'hanfu') {
      if (b.yakuman && r() > 0.1) continue;
      if (b.han >= 5 && r() > 0.25) continue;
    } else if (b.yakuman && r() > 0.2) continue;
    return { seed, inp, r: res };
  }
  return null;
}

// 점수 고르기 보기 4개 (정답 포함)
export function pointChoices(p, seed, s) {
  const r = rng(seed ^ 0x5bd1e995);
  const b = p.r.best, dealer = (p.inp.seat || 0) === 0, tsumo = !!p.inp.tsumo;
  const right = b.pay.text;
  const set = new Set([right]);
  const cand = [];
  const hs = b.yakuman ? [] : [b.han - 1, b.han + 1, b.han, b.han + 2].filter((h) => h >= 1);
  const fs = [b.fu - 10, b.fu + 10, b.fu + 20, b.fu === 25 ? 30 : b.fu].filter((f) => f >= 20);
  for (const h of hs) for (const f of fs) cand.push(payments(basePoints(h, f, s).base, dealer, tsumo).text);
  // 친·자를 헷갈린 값, 역만 근처
  cand.push(payments(b.base, !dealer, tsumo).text);
  if (b.yakuman || b.han >= 5) for (const base of [2000, 3000, 4000, 6000, 8000, 16000]) cand.push(payments(base, dealer, tsumo).text);
  for (const x of cand.sort(() => r() - 0.5)) { if (set.size >= 4) break; set.add(x); }
  const list = [...set];
  const val = (t) => t.includes('/') ? t.split('/').reduce((a, b) => a + +b, 0) : parseInt(t, 10);
  list.sort((a, b) => val(a) - val(b));
  return list;
}
export { handValue };
