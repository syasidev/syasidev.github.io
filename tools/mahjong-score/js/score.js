// 리치마작 점수 계산 (노드에서도 돌아감)
// 패 번호·표기는 나니키루 연습의 mahjong.js를 그대로 씀: 0~8 만, 9~17 통, 18~26 삭, 27~33 동남서북백발중
import { counts, isHonor, isTerminal, tileName } from '../../nanikiru/js/mahjong.js';

export const WINDS = ['동', '남', '서', '북'];
export const DEFAULTS = { dbl: true, kiriage: false, kazoe: true, kuitan: true, renpu: 4 };

const isYaochu = isTerminal; // 1·9·자패
const isDragon = (t) => t >= 31;
const isWind = (t) => t >= 27 && t <= 30;
const GREEN = new Set([19, 20, 21, 23, 25, 32]); // 2·3·4·6·8삭, 발

// 도라 표시패 → 도라
export function doraOf(ind) {
  if (ind < 27) return ind - ind % 9 + (ind % 9 + 1) % 9;
  if (ind <= 30) return 27 + (ind - 27 + 1) % 4;
  return 31 + (ind - 31 + 1) % 3;
}

export const meldTiles = (m) => m.type === 'chi' ? [m.t, m.t + 1, m.t + 2] : m.type === 'pon' ? [m.t, m.t, m.t] : [m.t, m.t, m.t, m.t];
export const isKan = (m) => m.type === 'minkan' || m.type === 'ankan';
export const MELD_KO = { chi: '치', pon: '퐁', minkan: '밍깡', ankan: '안깡' };

// ── 손패 나누기 ──
// c: 닫힌 패 수(34칸), need: 몸통 수. 돌려주는 것: [{ pair, groups: [{k:'seq'|'tri', t}] }]
export function decompose(c, need) {
  const out = [], seen = new Set();
  const a = c.slice();
  function groups(i, left, acc) {
    while (i < 34 && !a[i]) i++;
    if (i >= 34) { if (!left) done(acc); return; }
    if (!left) return;
    if (a[i] >= 3) { a[i] -= 3; groups(i, left - 1, [...acc, { k: 'tri', t: i }]); a[i] += 3; }
    if (i < 27 && i % 9 <= 6 && a[i + 1] && a[i + 2]) {
      a[i]--; a[i + 1]--; a[i + 2]--;
      groups(i, left - 1, [...acc, { k: 'seq', t: i }]);
      a[i]++; a[i + 1]++; a[i + 2]++;
    }
  }
  let pairT = -1;
  function done(acc) {
    const key = pairT + '|' + acc.map((g) => g.k + g.t).join(',');
    if (seen.has(key)) return; seen.add(key);
    out.push({ pair: pairT, groups: acc });
  }
  for (let p = 0; p < 34; p++) if (a[p] >= 2) {
    a[p] -= 2; pairT = p; groups(0, need, []); a[p] += 2;
  }
  return out;
}

const isChiitoi = (c) => c.filter((x) => x === 2).length === 7;
const isKokushi = (c) => { let pair = 0; for (let t = 0; t < 34; t++) { if (isYaochu(t)) { if (!c[t]) return false; if (c[t] === 2) pair++; } else if (c[t]) return false; } return pair === 1; };

// ── 점수 ──
export function basePoints(han, fu, s = DEFAULTS, ym = 0) {
  if (ym) return { base: 8000 * ym, limit: ym === 1 ? '역만' : ym === 2 ? '더블 역만' : ym + '배 역만' };
  if (han >= 13) return s.kazoe ? { base: 8000, limit: '헤아림 역만' } : { base: 6000, limit: '삼배만' };
  if (han >= 11) return { base: 6000, limit: '삼배만' };
  if (han >= 8) return { base: 4000, limit: '배만' };
  if (han >= 6) return { base: 3000, limit: '하네만' };
  let base = fu * 2 ** (han + 2);
  if (han >= 5 || base >= 2000) return { base: 2000, limit: '만관' };
  if (s.kiriage && ((han === 4 && fu === 30) || (han === 3 && fu === 60))) return { base: 2000, limit: '만관 (키리아게)' };
  return { base, limit: '' };
}
const up100 = (x) => Math.ceil(x / 100) * 100;
// 나눠 내기. honba·kyoutaku 포함한 합계도 돌려줌
export function payments(base, dealer, tsumo, honba = 0, kyoutaku = 0) {
  if (!tsumo) {
    const ron = up100(base * (dealer ? 6 : 4));
    const pay = ron + 300 * honba;
    return { ron, ronPay: pay, total: pay + 1000 * kyoutaku, text: String(ron) };
  }
  if (dealer) {
    const all = up100(base * 2);
    return { all, allPay: all + 100 * honba, total: (all + 100 * honba) * 3 + 1000 * kyoutaku, text: all + ' 모두' };
  }
  const nd = up100(base), d = up100(base * 2);
  return { child: nd, dealer: d, childPay: nd + 100 * honba, dealerPay: d + 100 * honba, total: nd * 2 + d + 300 * honba + 1000 * kyoutaku, text: nd + '/' + d };
}
// 기본 점수(본장 빼고): 론은 받는 점수, 쯔모는 세 사람 합
export const handValue = (p) => p.ron || (p.all ? p.all * 3 : p.child * 2 + p.dealer);

// ── 역 계산 ──
// 한 가지 해석(꼴 + 나누기 + 어느 몸통으로 났는지)을 점수로
function evaluate(ctx, interp) {
  const { inp, s, all, menzen, dealer, melds } = ctx;
  const yaku = [], ym = [];
  const add = (name, han) => yaku.push({ name, han });
  const addY = (name, n) => ym.push({ name, han: n, ym: true });
  const tsumo = !!inp.tsumo;
  const roundW = 27 + (inp.round || 0), seatW = 27 + (inp.seat || 0);
  const tiles = []; for (let t = 0; t < 34; t++) for (let k = 0; k < all[t]; k++) tiles.push(t);
  const suitsUsed = new Set(tiles.filter((t) => t < 27).map((t) => Math.floor(t / 9)));
  const hasHonor = tiles.some(isHonor);
  const allYao = tiles.every(isYaochu);

  // 어느 꼴이든 같은 역
  const heaven = inp.heaven && tsumo && !melds.length;
  if (heaven) addY(dealer ? '천화' : '지화', 1);
  if (tiles.every(isHonor)) addY('자일색', 1);
  if (tiles.every((t) => GREEN.has(t))) addY('녹일색', 1);
  if (tiles.every((t) => isTerminal(t) && !isHonor(t))) addY('청노두', 1);

  let groups = [], pair = -1, wait = '', fuList = [], fu = 0, pinfu = false;
  if (interp.form === 'kokushi') {
    const c13 = counts(inp.hand);
    const thirteen = [...Array(34).keys()].filter(isYaochu).every((t) => c13[t] === 1);
    if (thirteen) addY('국사무쌍 13면 대기', s.dbl ? 2 : 1); else addY('국사무쌍', 1);
    wait = thirteen ? '13면' : '단기';
  } else if (interp.form === 'chiitoi') {
    wait = 'tanki';
  } else {
    // 일반 꼴
    groups = interp.groups; pair = interp.pair;
    const wi = interp.win; // 몸통 번호, -1 = 머리(단기)
    const wg = wi >= 0 ? groups[wi] : null;
    if (wi < 0) wait = 'tanki';
    else if (wg.k === 'tri') wait = 'shanpon';
    else {
      const pos = inp.win - wg.t;
      if (pos === 1) wait = 'kanchan';
      else if ((pos === 2 && wg.t % 9 === 0) || (pos === 0 && wg.t % 9 === 6)) wait = 'penchan';
      else wait = 'ryanmen';
    }
    // 닫힌 몸통 + 부로 = 모든 몸통
    const G = groups.map((g, i) => ({ k: g.k, t: g.t, open: false, kan: false, concealed: g.k === 'tri' && !(i === wi && !tsumo) }));
    for (const m of melds) G.push({ k: m.type === 'chi' ? 'seq' : 'tri', t: m.t, open: m.type !== 'ankan', kan: isKan(m), concealed: m.type === 'ankan' });
    const seqs = G.filter((g) => g.k === 'seq'), tris = G.filter((g) => g.k === 'tri');
    const anko = tris.filter((g) => g.concealed).length;
    const kans = G.filter((g) => g.kan).length;
    const triOf = (t) => tris.some((g) => g.t === t);

    // 역만
    const dr = [31, 32, 33].filter(triOf).length;
    if (dr === 3) addY('대삼원', 1);
    const wt = [27, 28, 29, 30].filter(triOf).length;
    if (wt === 4) addY('대사희', s.dbl ? 2 : 1);
    else if (wt === 3 && isWind(pair)) addY('소사희', 1);
    if (anko === 4) { if (wait === 'tanki') addY('사암각 단기', s.dbl ? 2 : 1); else addY('사암각', 1); }
    if (kans === 4) addY('사깡쯔', 1);
    if (menzen && !melds.length && suitsUsed.size === 1 && !hasHonor) {
      const su = [...suitsUsed][0], c = counts(tiles), need = [3, 1, 1, 1, 1, 1, 1, 1, 3];
      if (need.every((n, i) => c[su * 9 + i] >= n)) {
        const c13 = counts(inp.hand);
        if (need.every((n, i) => c13[su * 9 + i] === n)) addY('순정구련보등', s.dbl ? 2 : 1); else addY('구련보등', 1);
      }
    }

    // 보통 역
    const yakuhaiT = (t) => isDragon(t) || t === roundW || t === seatW;
    pinfu = menzen && seqs.length === 4 && !yakuhaiT(pair) && wait === 'ryanmen';
    if (pinfu) add('핑후', 1);
    if (menzen) {
      const sc = {}; let pk = 0;
      for (const g of seqs) sc[g.t] = (sc[g.t] || 0) + 1;
      for (const k in sc) pk += Math.floor(sc[k] / 2);
      if (pk >= 2) add('량페코', 3); else if (pk === 1) add('이페코', 1);
    }
    for (const g of tris) {
      if (g.t === 31) add('역패 백', 1);
      if (g.t === 32) add('역패 발', 1);
      if (g.t === 33) add('역패 중', 1);
      if (g.t === seatW) add('자풍패 ' + WINDS[inp.seat || 0], 1);
      if (g.t === roundW) add('장풍패 ' + WINDS[inp.round || 0], 1);
    }
    const yaoGroup = (g) => g.k === 'seq' ? (g.t % 9 === 0 || g.t % 9 === 6) : isYaochu(g.t);
    if (seqs.length && G.every(yaoGroup) && isYaochu(pair)) {
      if (hasHonor) add('찬타', menzen ? 2 : 1); else add('준찬타', menzen ? 3 : 2);
    }
    for (let su = 0; su < 3; su++) if ([0, 3, 6].every((n) => seqs.some((g) => g.t === su * 9 + n))) { add('일기통관', menzen ? 2 : 1); break; }
    for (let n = 0; n < 7; n++) if ([0, 1, 2].every((su) => seqs.some((g) => g.t === su * 9 + n))) { add('삼색동순', menzen ? 2 : 1); break; }
    for (let n = 0; n < 9; n++) if ([0, 1, 2].every((su) => triOf(su * 9 + n))) { add('삼색동각', 2); break; }
    if (tris.length === 4) add('또이또이', 2);
    if (anko === 3) add('산안커', 2);
    if (kans === 3) add('산깡쯔', 2);
    if (dr === 2 && isDragon(pair)) add('소삼원', 2);

    // 부수
    if (pinfu && tsumo) { fu = 20; fuList = [{ name: '핑후 쯔모', fu: 20 }]; }
    else {
      fuList.push({ name: '부저', fu: 20 });
      if (menzen && !tsumo) fuList.push({ name: '멘젠 론', fu: 10 });
      if (tsumo) fuList.push({ name: '쯔모', fu: 2 });
      for (const g of G) if (g.k === 'tri') {
        let v = 2; if (isYaochu(g.t)) v *= 2; if (g.concealed) v *= 2; if (g.kan) v *= 4;
        const kind = g.kan ? (g.concealed ? '안깡' : '밍깡') : (g.concealed ? '암각' : '명각');
        fuList.push({ name: `${kind} ${tileName(g.t)}`, fu: v, tile: g.t });
      }
      let pf = 0;
      if (isDragon(pair)) pf = 2;
      else if (pair === seatW && pair === roundW) pf = s.renpu === 2 ? 2 : 4;
      else if (pair === seatW || pair === roundW) pf = 2;
      if (pf) fuList.push({ name: `머리 ${tileName(pair)}`, fu: pf, tile: pair });
      if (wait === 'kanchan' || wait === 'penchan' || wait === 'tanki') fuList.push({ name: `대기 (${WAIT_KO[wait]})`, fu: 2 });
      const raw = fuList.reduce((a, b) => a + b.fu, 0);
      if (!menzen && raw === 20) { fuList.push({ name: '부로 핑후꼴 (30부로)', fu: 10 }); }
      const sum = fuList.reduce((a, b) => a + b.fu, 0);
      fu = Math.ceil(sum / 10) * 10;
      ctx.rawFu = sum;
    }
  }
  if (interp.form === 'chiitoi') { add('치또이츠', 2); fu = 25; fuList = [{ name: '치또이츠', fu: 25 }]; }

  // 꼴과 상관없는 역
  if (inp.double && menzen) add('더블 리치', 2);
  else if (inp.riichi && menzen) add('리치', 1);
  if ((inp.riichi || inp.double) && inp.ippatsu && menzen) add('일발', 1);
  if (menzen && tsumo) add('멘젠쯔모', 1);
  if (inp.last && !(inp.rinshan && tsumo)) add(tsumo ? '해저로월' : '하저로어', 1);
  if (inp.rinshan && tsumo && melds.some(isKan)) add('영상개화', 1);
  if (inp.chankan && !tsumo) add('창깡', 1);
  if (!tiles.some(isYaochu) && (menzen || s.kuitan)) add('탕야오', 1);
  if (allYao && hasHonor && !tiles.every(isHonor)) add('혼노두', 2);
  if (suitsUsed.size === 1) { if (hasHonor) add('혼일색', menzen ? 3 : 2); else add('청일색', menzen ? 6 : 5); }

  // 정리
  let res;
  if (ym.length) {
    const n = ym.reduce((a, b) => a + b.han, 0);
    const bp = basePoints(0, 0, s, n);
    res = { yaku: ym, yakuman: n, han: 0, fu: 0, fuList: [], base: bp.base, limit: bp.limit, dora: null };
  } else {
    if (!yaku.length) return { noYaku: true, form: interp.form, groups, pair, wait, fu, fuList, interp };
    const yh = yaku.reduce((a, b) => a + b.han, 0);
    const d = ctx.doraCount;
    const han = yh + d.dora + d.ura + d.aka;
    const bp = basePoints(han, fu, s);
    res = { yaku, yakuman: 0, han, yakuHan: yh, fu, fuList, base: bp.base, limit: bp.limit, dora: d };
  }
  const pay = payments(res.base, dealer, tsumo, inp.honba || 0, inp.kyoutaku || 0);
  return Object.assign(res, { form: interp.form, groups, pair, wait, pinfu, interp, pay, value: handValue(pay) });
}
export const WAIT_KO = { ryanmen: '양면', kanchan: '간짱', penchan: '변짱', shanpon: '샤보', tanki: '단기', '13면': '13면', '단기': '단기' };

// 입력이 맞는지 보고, 틀리면 오류 문장
export function validate(inp) {
  const melds = inp.melds || [];
  if (melds.length > 4) return '부로는 4개까지예요';
  for (const m of melds) if (m.type === 'chi' && (m.t >= 27 || m.t % 9 > 6)) return '치는 같은 수패 연속 3장이에요';
  const need = 13 - 3 * melds.length;
  if (inp.hand.length !== need) return `손패는 ${need}장이어야 해요 (지금 ${inp.hand.length}장)`;
  if (inp.win == null || inp.win < 0) return '화료패를 골라 주세요';
  const c = counts([...inp.hand, inp.win, ...melds.flatMap(meldTiles)]);
  const over = c.findIndex((x) => x > 4);
  if (over >= 0) return `${tileName(over)}가 4장을 넘어요`;
  const fives = [4, 13, 22].filter((t) => c[t]).length;
  if ((inp.aka || 0) > fives) return `적도라는 5 패가 있는 수패 종류 수(${fives})까지예요`;
  return '';
}

// 모든 해석을 해 보고 가장 높은 것. { ok, best, all, error }
export function score(inp, settings) {
  const s = Object.assign({}, DEFAULTS, settings);
  const err = validate(inp);
  if (err) return { ok: false, error: err };
  const melds = inp.melds || [];
  const menzen = melds.every((m) => m.type === 'ankan');
  const closed = [...inp.hand, inp.win];
  const cc = counts(closed);
  const all = counts([...closed, ...melds.flatMap(meldTiles)]);
  const dealer = (inp.seat || 0) === 0;
  const doraT = (inds) => (inds || []).reduce((a, ind) => a + all[doraOf(ind)], 0);
  const doraCount = { dora: doraT(inp.dora), ura: (inp.riichi || inp.double) && menzen ? doraT(inp.ura) : 0, aka: inp.aka || 0 };
  const ctx = { inp, s, all, menzen, dealer, melds, doraCount };

  const interps = [];
  for (const d of decompose(cc, 4 - melds.length)) {
    d.groups.forEach((g, i) => {
      const inG = g.k === 'tri' ? g.t === inp.win : inp.win >= g.t && inp.win <= g.t + 2;
      const dup = d.groups.slice(0, i).some((h) => h.k === g.k && h.t === g.t);
      if (inG && !dup) interps.push({ form: 'normal', pair: d.pair, groups: d.groups, win: i, key: keyOf(d) });
    });
    if (d.pair === inp.win) interps.push({ form: 'normal', pair: d.pair, groups: d.groups, win: -1, key: keyOf(d) });
  }
  if (!melds.length && isChiitoi(cc)) interps.push({ form: 'chiitoi', key: 'chiitoi' });
  if (!melds.length && isKokushi(cc)) interps.push({ form: 'kokushi', key: 'kokushi' });
  if (!interps.length) return { ok: false, error: '화료 모양이 아니에요', notWin: true };

  const results = interps.map((it) => evaluate(ctx, it));
  const good = results.filter((r) => !r.noYaku);
  if (!good.length) return { ok: false, error: '역이 없어요 (도라만으로는 화료할 수 없어요)', noYaku: true, all: results };
  const rank = (r) => r.value * 1e6 + (r.yakuman * 100 + r.han) * 1000 + r.fu;
  good.sort((a, b) => rank(b) - rank(a));
  // 나누기마다 가장 좋은 것 하나씩
  const byKey = new Map();
  for (const r of good) if (!byKey.has(r.interp.key)) byKey.set(r.interp.key, r);
  return { ok: true, best: good[0], all: [...byKey.values()], count: byKey.size };
}
const keyOf = (d) => d.pair + '|' + d.groups.map((g) => g.k[0] + g.t).join(',');

// 13장(부로 포함)이 기다리는 패와 그 패로 났을 때 점수
export function waits(inp, settings) {
  const out = [];
  const melds = inp.melds || [];
  if (inp.hand.length !== 13 - 3 * melds.length) return out;
  const c = counts([...inp.hand, ...melds.flatMap(meldTiles)]);
  for (let t = 0; t < 34; t++) {
    if (c[t] >= 4) continue;
    const r = score(Object.assign({}, inp, { win: t }), settings);
    if (r.ok) out.push({ t, r });
    else if (r.noYaku) out.push({ t, r: null, noYaku: true });
  }
  return out;
}

// 점수표 한 칸 (없는 조합은 null)
export function tableCell(han, fu, dealer, tsumo, s = DEFAULTS) {
  if (fu === 20 && (!tsumo || han < 2)) return null;
  if (fu === 25 && (han < 2 || (tsumo && han < 3))) return null;
  if (fu === 110 && tsumo && han < 2) return null;
  const bp = basePoints(han, fu, s);
  return { ...payments(bp.base, dealer, tsumo), limit: bp.limit };
}
