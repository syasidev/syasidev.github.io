import { tileName, counts } from '../../nanikiru/js/mahjong.js';
import { tileSVG } from '../../nanikiru/js/tiles.js';
import * as S from './score.js';
import { parseHand, formatHand } from './notation.js';
import { makePractice, pointChoices, FU_CHOICES, HAN_CHOICES } from './practice.js';

const $ = (id) => document.getElementById(id);
const KEY = 'mahjong-score';
const BLANK = { hand: [], win: null, melds: [], aka: 0, dora: [], ura: [], tsumo: false, round: 0, seat: 1, riichi: false, double: false, ippatsu: false, last: false, rinshan: false, chankan: false, heaven: false, honba: 0, kyoutaku: 0 };
const loaded = Syasi.get(KEY, {}) || {};
const save = {
  tab: loaded.tab || 'calc',
  target: loaded.target || 'hand',
  s: Object.assign({}, S.DEFAULTS, loaded.s),
  c: Object.assign({}, BLANK, loaded.c),
  tb: Object.assign({ dealer: false, tsumo: false }, loaded.tb),
  pr: Object.assign({ mode: 'hanfu', open: 'open' }, loaded.pr),
  st: loaded.st || {},
  cur: loaded.cur || null,
};
const store = () => Syasi.set(KEY, save);
const C = () => save.c;

// ── 그림 조각 ──
const BACK = '<svg viewBox="0 0 30 40" aria-hidden="true"><rect x=".6" y=".6" width="28.8" height="38.8" rx="4" fill="#e0588a" stroke="#a8355f"/><rect x="4" y="4" width="22" height="32" rx="3" fill="none" stroke="#ffd0e0" stroke-width="1.2" opacity=".7"/></svg>';
const tImg = (t, cls = '') => `<span class="tile ${cls}" title="${tileName(t)}">${tileSVG(t)}</span>`;
const tBtn = (t, attrs = '', cls = '') => `<button class="tile ${cls}" type="button" data-t="${t}" aria-label="${tileName(t)}" ${attrs}>${tileSVG(t)}</button>`;
const backImg = () => `<span class="tile back">${BACK}</span>`;
const WAITS = S.WAIT_KO;
const num = (n) => n.toLocaleString('ko-KR');

function meldHTML(m, i, edit) {
  const ts = S.meldTiles(m);
  const inner = m.type === 'ankan' ? backImg() + tImg(m.t) + tImg(m.t) + backImg() : ts.map((t, k) => tImg(t, k === 0 && m.type !== 'ankan' ? 'side' : '')).join('');
  const label = S.MELD_KO[m.type];
  return edit
    ? `<button class="meld" type="button" data-m="${i}" aria-label="${label} ${tileName(m.t)} 빼기">${inner}<span class="ml">${label}</span></button>`
    : `<span class="meld">${inner}<span class="ml">${label}</span></span>`;
}
// 손패 한 줄: 닫힌 패 · 화료패 · 부로
function handHTML(st, edit) {
  const sorted = st.hand.slice().sort((a, b) => a - b);
  const need = 13 - 3 * st.melds.length;
  let h = '<div class="hand">';
  h += '<span class="grp">' + sorted.map((t) => edit ? tBtn(t, 'data-h="1"') : tImg(t)).join('');
  if (edit) for (let i = sorted.length; i < need; i++) h += '<span class="tile slot"></span>';
  h += '</span>';
  h += '<span class="grp winwrap">' + (st.win != null ? (edit ? tBtn(st.win, 'data-w="1"', 'win') : tImg(st.win, 'win')) : (edit ? '<span class="tile slot win"></span>' : '')) + `<span class="ml">${st.tsumo ? '쯔모' : '론'}</span></span>`;
  h += st.melds.map((m, i) => meldHTML(m, i, edit)).join('');
  return h + '</div>';
}
const indHTML = (list, edit, kind) => list.map((t, i) => edit ? tBtn(t, `data-${kind}="${i}"`, 'ind') : tImg(t, 'ind')).join('');

// ── 결과 ──
function payLines(b, inp) {
  const p = b.pay, dealer = (inp.seat || 0) === 0, hb = inp.honba || 0;
  let big, sub;
  if (p.ron) { big = `${num(p.ron)}점`; sub = `방총한 사람이 ${num(p.ronPay)}점을 내요${hb ? ` (본장 +${hb * 300})` : ''}`; }
  else if (dealer) { big = `${num(p.all)}점씩`; sub = `자 세 사람이 ${num(p.allPay)}점씩${hb ? ` (본장 +${hb * 100})` : ''}`; }
  else { big = `${num(p.child)} / ${num(p.dealer)}`; sub = `자 ${num(p.childPay)}점씩, 친 ${num(p.dealerPay)}점${hb ? ` (본장 +${hb * 100}씩)` : ''}`; }
  return { big, sub, total: p.total };
}
function groupsHTML(b, inp) {
  if (b.form === 'chiitoi') {
    const c = counts([...inp.hand, inp.win]);
    return '<div class="groups">' + c.map((n, t) => n ? `<span class="g">${tImg(t)}${tImg(t)}</span>` : '').join('') + '</div><p class="muted small">치또이츠: 서로 다른 머리 7개</p>';
  }
  if (b.form === 'kokushi') return `<p class="muted small">국사무쌍: 1·9·자패 13종 + 그중 하나로 머리 (${b.wait} 대기)</p>`;
  const it = b.interp;
  let h = '<div class="groups">';
  it.groups.forEach((g, i) => {
    const ts = g.k === 'seq' ? [g.t, g.t + 1, g.t + 2] : [g.t, g.t, g.t];
    const isWin = i === it.win;
    let lab = g.k === 'seq' ? '슌쯔' : (isWin && !inp.tsumo ? '명각' : '암각');
    h += `<span class="g ${isWin ? 'won' : ''}">${ts.map((t) => tImg(t)).join('')}<span class="ml">${lab}</span></span>`;
  });
  h += `<span class="g ${it.win < 0 ? 'won' : ''}">${tImg(it.pair)}${tImg(it.pair)}<span class="ml">머리</span></span>`;
  h += inp.melds.map((m, i) => meldHTML(m, i, false)).join('');
  return h + `</div><p class="muted small">대기: <b>${WAITS[b.wait]}</b> · ${tileName(inp.win)}${inp.tsumo ? ' 쯔모' : ' 론'} (분홍 테두리가 화료패로 된 곳)</p>`;
}
function resultHTML(res, inp, opt = {}) {
  const b = res.best, pl = payLines(b, inp);
  const head = b.yakuman ? b.limit : `${b.han}판 ${b.fu}부${b.limit ? ' · ' + b.limit : ''}`;
  let h = `<div class="score-head"><div class="big">${pl.big}</div><div class="hf">${head}</div><div class="muted small">${pl.sub}</div>`;
  if (pl.total !== S.handValue(b.pay) || inp.kyoutaku) h += `<div class="muted small">받는 점수 합계 <b>${num(pl.total)}점</b>${inp.kyoutaku ? ` (공탁 ${inp.kyoutaku * 1000} 포함)` : ''}</div>`;
  h += '</div>';
  // 역
  h += '<h3 class="sub">역</h3><table class="rtable"><tbody>';
  for (const y of b.yaku) h += `<tr><td>${y.name}</td><td class="num">${y.ym ? (y.han === 1 ? '역만' : y.han === 2 ? '더블 역만' : y.han + '배 역만') : y.han + '판'}</td></tr>`;
  if (!b.yakuman) {
    const d = b.dora;
    if (d.dora) h += `<tr class="dim"><td>도라</td><td class="num">${d.dora}판</td></tr>`;
    if (d.aka) h += `<tr class="dim"><td>적도라</td><td class="num">${d.aka}판</td></tr>`;
    if (d.ura) h += `<tr class="dim"><td>뒷도라</td><td class="num">${d.ura}판</td></tr>`;
    h += `<tr class="sum"><td>합계</td><td class="num">${b.han}판</td></tr>`;
  }
  h += '</tbody></table>';
  // 부수
  if (!b.yakuman && b.han < 5 || (!b.yakuman && opt.showFu)) {
    h += '<h3 class="sub">부수</h3><table class="rtable"><tbody>';
    for (const f of b.fuList) h += `<tr><td>${f.name}</td><td class="num">${f.fu}부</td></tr>`;
    const raw = b.fuList.reduce((a, x) => a + x.fu, 0);
    h += `<tr class="sum"><td>합계${raw !== b.fu ? ` ${raw}부 → 10부 단위 올림` : ''}</td><td class="num">${b.fu}부</td></tr></tbody></table>`;
  } else if (!b.yakuman) h += `<p class="muted small">5판 이상은 부수와 상관없이 ${b.limit}이에요 (부수 ${b.fu}부).</p>`;
  if (!b.yakuman) {
    const bp = b.fu * 2 ** (b.han + 2);
    h += `<p class="muted small calc">기본점 ${b.han < 5 ? `${b.fu} × 2<sup>${b.han + 2}</sup> = ${num(bp)}${b.base !== bp ? ` → ${b.limit} ${num(b.base)}` : ''}` : `${b.limit} ${num(b.base)}`} · ${inp.tsumo ? ((inp.seat || 0) === 0 ? '× 2씩' : '자 × 1, 친 × 2') : ((inp.seat || 0) === 0 ? '× 6' : '× 4')} → 100점 단위 올림</p>`;
  }
  // 나누기
  h += '<h3 class="sub">손패 나누기</h3>' + groupsHTML(b, inp);
  if (res.count > 1) {
    h += `<details class="alts"><summary>다른 나누기 ${res.count - 1}개 (점수가 가장 높은 것을 골라요)</summary><table class="rtable"><tbody>`;
    for (const a of res.all.slice(1)) {
      const name = a.form === 'chiitoi' ? '치또이츠' : a.form === 'kokushi' ? '국사' : a.interp.groups.map((g) => g.k === 'seq' ? tileName(g.t) + '~' : tileName(g.t) + '×3').join(' ') + ' · 머리 ' + tileName(a.interp.pair);
      h += `<tr><td>${name}<div class="form">${a.yaku.map((y) => y.name).join(', ')}</div></td><td class="num">${a.yakuman ? a.limit : `${a.han}판 ${a.fu}부`}<div class="form">${a.pay.text}</div></td></tr>`;
    }
    h += '</tbody></table></details>';
  }
  return h;
}

// ── 점수 계산 탭 ──
const TARGETS = { hand: '손패', win: '화료패', chi: '치', pon: '퐁', minkan: '깡', ankan: '안깡', dora: '도라 표시', ura: '뒷도라' };
const used = () => { const c = C(); return counts([...c.hand, ...(c.win != null ? [c.win] : []), ...c.melds.flatMap(S.meldTiles), ...c.dora, ...c.ura]); };
const need = () => 13 - 3 * C().melds.length;

function canAdd(t, tg, u) {
  const c = C();
  if (tg === 'hand') return u[t] < 4 && (c.hand.length < need() || c.win == null);
  if (tg === 'win') return u[t] < 4 || c.win === t;
  if (tg === 'chi') return c.melds.length < 4 && t < 27 && t % 9 <= 6 && u[t] < 4 && u[t + 1] < 4 && u[t + 2] < 4;
  if (tg === 'pon') return c.melds.length < 4 && u[t] <= 1;
  if (tg === 'minkan' || tg === 'ankan') return c.melds.length < 4 && u[t] === 0;
  if (tg === 'dora' || tg === 'ura') return u[t] < 4 && c[tg].length < 5;
  return false;
}
function addTile(t) {
  const c = C(), tg = save.target;
  if (tg === 'hand') { if (c.hand.length < need()) c.hand.push(t); else c.win = t; }
  else if (tg === 'win') c.win = t;
  else if (tg === 'dora' || tg === 'ura') c[tg].push(t);
  else {
    if (c.hand.length > need() - 3) {
      // 부로를 넣으면 닫힌 패가 3장 줄어야 함: 부로에 쓴 패를 손패에서 먼저 빼 봄
      const ts = S.meldTiles({ type: tg, t }).slice(0, 3);
      const h = c.hand.slice();
      for (const x of ts) { const i = h.indexOf(x); if (i >= 0) h.splice(i, 1); }
      while (h.length > need() - 3) { if (c.win == null) { c.win = h.pop(); } else h.pop(); }
      c.hand = h;
    }
    c.melds.push({ type: tg, t });
  }
  changed();
}
function drawCalc() {
  const c = C(), u = used();
  $('chand').innerHTML = handHTML(c, true);
  $('cdora').innerHTML = indHTML(c.dora, true, 'd') || '<span class="muted small">없음</span>';
  $('cura').innerHTML = indHTML(c.ura, true, 'u') || '<span class="muted small">없음</span>';
  $('target').innerHTML = Object.entries(TARGETS).map(([k, v]) => `<button type="button" data-k="${k}" aria-pressed="${save.target === k}">${v}</button>`).join('');
  $('palette').innerHTML = Array.from({ length: 34 }, (_, t) => {
    const ok = canAdd(t, save.target, u);
    return tBtn(t, ok ? '' : 'disabled').replace('</button>', u[t] ? `<span class="cnt">${u[t]}</span></button>` : '</button>');
  }).join('');
  $('tgHint').textContent = {
    hand: `닫힌 패를 ${need()}장 넣으면 다음 장은 화료패가 돼요.`, win: '마지막에 들어온 패(쯔모하거나 론한 패)를 골라요.',
    chi: '치: 연속 3장 중 가장 작은 패를 눌러요.', pon: '퐁: 같은 패 3장.', minkan: '깡(밍깡·가깡): 같은 패 4장.', ankan: '안깡: 같은 패 4장. 멘젠은 그대로예요.',
    dora: '도라 표시패: 그다음 패가 도라예요 (9 → 1, 북 → 동, 중 → 백).', ura: '뒷도라 표시패: 리치했을 때만 세요.',
  }[save.target];
  if (document.activeElement !== $('nota')) $('nota').value = formatHand(c);
  drawSituation();
  drawOut();
}
function drawSituation() {
  const c = C();
  const seg = (id, val, list) => { $(id).innerHTML = list.map(([k, v]) => `<button type="button" data-v="${k}" aria-pressed="${String(val) === String(k)}">${v}</button>`).join(''); };
  seg('sWin', c.tsumo ? 1 : 0, [[0, '론'], [1, '쯔모']]);
  seg('sRound', c.round, S.WINDS.map((w, i) => [i, w + '장']));
  seg('sSeat', c.seat, S.WINDS.map((w, i) => [i, w + (i === 0 ? ' (친)' : '')]));
  const menzen = c.melds.every((m) => m.type === 'ankan');
  const hasKan = c.melds.some(S.isKan);
  const flags = [
    ['riichi', '리치', menzen], ['double', '더블 리치', menzen], ['ippatsu', '일발', menzen && (c.riichi || c.double)],
    ['last', c.tsumo ? '해저로월' : '하저로어', true], ['rinshan', '영상개화', c.tsumo && hasKan], ['chankan', '창깡', !c.tsumo],
    ['heaven', c.seat === 0 ? '천화' : '지화', c.tsumo && !c.melds.length],
  ];
  $('flags').innerHTML = flags.map(([k, v, en]) => `<button class="chip" type="button" data-f="${k}" aria-pressed="${!!c[k] && en}" ${en ? '' : 'disabled'}>${v}</button>`).join('');
  for (const k of ['aka', 'honba', 'kyoutaku']) $('n_' + k).textContent = c[k] || 0;
}
function drawOut() {
  const c = C();
  let h = '';
  if (c.hand.length === need() && c.win == null) {
    const ws = S.waits(c, save.s);
    if (!ws.length) h = `<div class="empty">텐파이가 아니에요. 화료패를 고르면 계산해요.</div>`;
    else {
      h = `<p class="q">기다리는 패 ${ws.length}종<small>누르면 화료패로 넣어요</small></p><div class="waits">` + ws.map((w) => `<button class="wt" type="button" data-t="${w.t}">${tImg(w.t)}<span>${w.r ? (w.r.best.yakuman ? w.r.best.limit : `${w.r.best.han}판 ${w.r.best.fu}부`) + `<b>${w.r.best.pay.text}</b>` : '<em>역 없음</em>'}</span></button>`).join('') + '</div>';
    }
  } else if (c.hand.length < need() || c.win == null) {
    const left = need() - c.hand.length + (c.win == null ? 1 : 0);
    h = `<div class="empty">패를 ${left}장 더 넣으면 계산해요 (닫힌 패 ${need()}장 + 화료패).</div>`;
  } else {
    const res = S.score(c, save.s);
    if (!res.ok) h = `<div class="verdict bad">${res.error}</div>` + (res.noYaku ? '<p class="muted small">리치·쯔모(멘젠)·탕야오·역패 같은 역이 하나는 있어야 해요. 상황 칸에서 리치나 쯔모를 켜 보세요.</p>' : '');
    else h = resultHTML(res, c);
  }
  $('cout').innerHTML = h;
}
function changed() { store(); drawCalc(); }

$('target').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; save.target = b.dataset.k; changed(); });
$('palette').addEventListener('click', (e) => { const b = e.target.closest('.tile'); if (!b || b.disabled) return; addTile(+b.dataset.t); });
$('chand').addEventListener('click', (e) => {
  const c = C();
  const m = e.target.closest('.meld');
  if (m) { c.melds.splice(+m.dataset.m, 1); return changed(); }
  const b = e.target.closest('.tile'); if (!b || !b.dataset.t) return;
  if (b.dataset.w) c.win = null; else c.hand.splice(c.hand.indexOf(+b.dataset.t), 1);
  changed();
});
$('cdora').addEventListener('click', (e) => { const b = e.target.closest('.tile'); if (b) { C().dora.splice(+b.dataset.d, 1); changed(); } });
$('cura').addEventListener('click', (e) => { const b = e.target.closest('.tile'); if (b) { C().ura.splice(+b.dataset.u, 1); changed(); } });
$('cout').addEventListener('click', (e) => { const b = e.target.closest('.wt'); if (b) { C().win = +b.dataset.t; changed(); } });
const segSet = (id, fn) => $(id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { fn(+b.dataset.v); changed(); } });
segSet('sWin', (v) => { C().tsumo = !!v; });
segSet('sRound', (v) => { C().round = v; });
segSet('sSeat', (v) => { C().seat = v; });
$('flags').addEventListener('click', (e) => {
  const b = e.target.closest('.chip'); if (!b || b.disabled) return;
  const c = C(), k = b.dataset.f;
  c[k] = !c[k];
  if (k === 'double' && c.double) c.riichi = false;
  if (k === 'riichi' && c.riichi) c.double = false;
  changed();
});
document.querySelectorAll('.stepper').forEach((el) => el.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const k = el.dataset.k, c = C(), max = k === 'aka' ? 4 : 20;
  c[k] = Math.max(0, Math.min(max, (c[k] || 0) + +b.dataset.d));
  changed();
}));
function readNota() {
  try {
    const p = parseHand($('nota').value);
    const all = counts([...p.hand, ...(p.win != null ? [p.win] : []), ...p.melds.flatMap(S.meldTiles)]);
    if (all.some((x) => x > 4)) throw new Error('같은 패는 4장까지예요');
    if (p.melds.length > 4) throw new Error('부로는 4개까지예요');
    const n = 13 - 3 * p.melds.length;
    if (p.hand.length > n) throw new Error(`닫힌 패는 화료패 빼고 ${n}장까지예요`);
    Object.assign(C(), { hand: p.hand, win: p.win, melds: p.melds, aka: p.aka || C().aka });
    $('nota').blur();
    changed();
  } catch (err) { Syasi.toast(err.message); }
}
$('notaGo').onclick = readNota;
$('nota').addEventListener('keydown', (e) => { if (e.key === 'Enter') readNota(); });
$('clear').onclick = () => { save.c = Object.assign({}, BLANK, { round: C().round, seat: C().seat }); save.target = 'hand'; changed(); };
$('example').onclick = () => {
  const p = makePractice((Math.random() * 2 ** 31) >>> 0, { mode: 'points', open: Math.random() < 0.4, s: save.s });
  if (p) { save.c = Object.assign({}, BLANK, JSON.parse(JSON.stringify(p.inp))); changed(); }
};

// ── 설정 ──
function drawSettings() {
  const s = save.s;
  const items = [['dbl', '더블 역만 인정', '국사 13면·사암각 단기·순정구련보등·대사희를 두 배로'], ['kiriage', '키리아게 만관', '4판 30부·3판 60부를 만관으로'], ['kazoe', '헤아림 역만', '13판 이상을 역만으로 (끄면 삼배만)'], ['kuitan', '쿠이탕', '부로한 탕야오도 역으로']];
  $('sets').innerHTML = items.map(([k, v, d]) => `<label class="sw"><input type="checkbox" data-s="${k}" ${s[k] ? 'checked' : ''}><span><b>${v}</b><small>${d}</small></span></label>`).join('')
    + `<div class="sw"><span><b>연풍 머리</b><small>장풍과 자풍이 같은 바람의 머리</small></span><div class="segmented mini" id="renpu"><button type="button" data-v="4" aria-pressed="${s.renpu !== 2}">4부</button><button type="button" data-v="2" aria-pressed="${s.renpu === 2}">2부</button></div></div>`;
}
$('sets').addEventListener('change', (e) => { const i = e.target.closest('input'); if (i) { save.s[i.dataset.s] = i.checked; store(); redrawAll(); } });
$('sets').addEventListener('click', (e) => { const b = e.target.closest('#renpu button'); if (b) { save.s.renpu = +b.dataset.v; store(); drawSettings(); redrawAll(); } });

// ── 점수표 탭 ──
const TFU = [20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 110];
function drawTable() {
  const { dealer, tsumo } = save.tb;
  const seg = (id, val, list) => { $(id).innerHTML = list.map(([k, v]) => `<button type="button" data-v="${k}" aria-pressed="${val === k}">${v}</button>`).join(''); };
  seg('tDealer', dealer, [[false, '자'], [true, '친']]);
  seg('tWin', tsumo, [[false, '론'], [true, '쯔모']]);
  let h = '<table class="ptable"><thead><tr><th>부 \\ 판</th><th>1판</th><th>2판</th><th>3판</th><th>4판</th></tr></thead><tbody>';
  for (const f of TFU) {
    h += `<tr><th>${f}부</th>`;
    for (let han = 1; han <= 4; han++) {
      const cell = S.tableCell(han, f, dealer, tsumo, save.s);
      h += cell ? `<td class="${cell.limit ? 'lim' : ''}">${cell.text.replace(' 모두', '')}</td>` : '<td class="na">—</td>';
    }
    h += '</tr>';
  }
  h += '</tbody></table>';
  h += `<p class="muted small">${tsumo ? (dealer ? '친 쯔모: 세 사람이 같은 점수씩 내요.' : '자 쯔모: 「자가 내는 점수 / 친이 내는 점수」.') : '론: 방총한 사람이 혼자 내요.'} 분홍 칸은 만관이에요. 20부는 핑후 쯔모, 25부는 치또이츠에만 있어요.</p>`;
  const lims = [['만관', '5판 (또는 4판 40부↑·3판 70부↑)', 2000], ['하네만', '6~7판', 3000], ['배만', '8~10판', 4000], ['삼배만', '11~12판', 6000], [save.s.kazoe ? '헤아림 역만' : '삼배만', '13판 이상', save.s.kazoe ? 8000 : 6000], ['역만', '역만 역', 8000], ['더블 역만', '', 16000]];
  h += '<table class="rtable"><thead><tr><th>이름</th><th>판</th><th class="num">점수</th></tr></thead><tbody>' + lims.map(([n, c, b]) => `<tr><td>${n}</td><td class="muted">${c}</td><td class="num"><b>${S.payments(b, dealer, tsumo).text}</b></td></tr>`).join('') + '</tbody></table>';
  $('ptable').innerHTML = h;
}
$('tDealer').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { save.tb.dealer = b.dataset.v === 'true'; store(); drawTable(); } });
$('tWin').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { save.tb.tsumo = b.dataset.v === 'true'; store(); drawTable(); } });

// ── 연습 탭 ──
let prob = null, ans = null, pick = { han: null, fu: null };
const stat = () => { const k = save.pr.mode + ':' + save.pr.open; return (save.st[k] = save.st[k] || { n: 0, ok: 0, run: 0, best: 0, hanOk: 0, fuN: 0, fuOk: 0 }); };
function drawPStats() {
  const s = stat();
  let h = `<span>푼 문제 <b>${s.n}</b></span><span>정답률 <b>${s.n ? Math.round(s.ok / s.n * 100) : 0}%</b></span><span>연속 <b>${s.run}</b></span><span>최고 연속 <b>${s.best}</b></span>`;
  if (save.pr.mode === 'hanfu' && s.n) h += `<span>판 <b>${Math.round(s.hanOk / s.n * 100)}%</b></span><span>부 <b>${s.fuN ? Math.round(s.fuOk / s.fuN * 100) : 0}%</b></span>`;
  $('pstats').innerHTML = h;
}
function situation(inp) {
  const x = [(inp.seat || 0) === 0 ? '친' : '자', S.WINDS[inp.round || 0] + '장 ' + S.WINDS[inp.seat || 0] + '가', inp.tsumo ? '쯔모' : '론'];
  if (inp.double) x.push('더블 리치'); else if (inp.riichi) x.push('리치');
  if (inp.ippatsu) x.push('일발');
  if (inp.last) x.push(inp.tsumo ? '해저' : '하저');
  if (inp.rinshan) x.push('영상개화');
  if (inp.aka) x.push(`적도라 ${inp.aka}`);
  return x.map((s) => `<span class="tag">${s}</span>`).join('');
}
function newProb(seed) {
  ans = null; pick = { han: null, fu: null };
  const open = save.pr.open === 'open';
  prob = makePractice(seed || (Math.random() * 2 ** 31) >>> 0, { mode: save.pr.mode, open, s: save.s });
  if (!prob) prob = makePractice(12345, { mode: save.pr.mode, open, s: save.s });
  save.cur = { seed: prob.seed, mode: save.pr.mode, open: save.pr.open }; store();
  drawProb();
}
const hanKey = (b) => b.yakuman ? 'ym' : b.han >= 13 ? '13' : String(b.han);
function drawProb() {
  const p = prob, inp = p.inp, b = p.r.best;
  let h = `<p class="q">몇 점일까요?</p><div class="sit">${situation(inp)}</div>${handHTML(inp, false)}
    <div class="inds"><span class="muted small">도라 표시</span>${indHTML(inp.dora, false)}${inp.ura.length ? `<span class="muted small">뒷도라 표시</span>${indHTML(inp.ura, false)}` : ''}</div>`;
  if (save.pr.mode === 'hanfu') {
    const hb = HAN_CHOICES.map((n) => [String(n), n === 13 ? '13+' : n + '판']).concat([['ym', '역만']]);
    h += `<div class="qlabel">판 (도라 포함)</div><div class="choices han">${hb.map(([k, v]) => `<button type="button" class="ch" data-han="${k}" aria-pressed="${pick.han === k}" ${ans ? 'disabled' : ''}>${v}</button>`).join('')}</div>
      <div class="qlabel">부 <small>5판 이상·역만이면 부는 채점하지 않아요</small></div><div class="choices fu">${FU_CHOICES.map((f) => `<button type="button" class="ch" data-fu="${f}" aria-pressed="${pick.fu === f}" ${ans ? 'disabled' : ''}>${f}</button>`).join('')}</div>`;
    if (!ans) h += `<button class="btn block" id="grade" type="button" ${pick.han == null ? 'disabled' : ''}>채점</button>`;
  } else {
    const list = p.choices || (p.choices = pointChoices(p, p.seed, save.s));
    h += `<div class="qlabel">${inp.tsumo ? ((inp.seat || 0) === 0 ? '쯔모: 한 사람이 내는 점수' : '쯔모: 자 / 친이 내는 점수') : '론: 방총한 사람이 내는 점수'} (본장 빼고)</div>
      <div class="choices pts">${list.map((t) => `<button type="button" class="ch" data-pt="${t}" ${ans ? 'disabled' : ''}>${t}</button>`).join('')}</div>`;
  }
  if (ans) {
    h += `<div class="verdict ${ans.ok ? 'ok' : 'bad'}">${ans.msg}</div>${resultHTML(p.r, inp, { showFu: true })}
      <div class="row"><button class="btn" id="pnext" type="button" style="flex:1">다음 문제 ▶</button><button class="btn ghost" id="toCalc" type="button">계산기로 보기</button></div>`;
  }
  $('prob').innerHTML = h;
  if (ans) {
    $('prob').querySelectorAll('[data-pt]').forEach((x) => { if (x.dataset.pt === b.pay.text) x.classList.add('right'); else if (x.dataset.pt === ans.pt) x.classList.add('wrong'); });
    $('prob').querySelectorAll('[data-han]').forEach((x) => { if (x.dataset.han === hanKey(b)) x.classList.add('right'); else if (x.dataset.han === pick.han) x.classList.add('wrong'); });
    const fuCounts = !b.yakuman && b.han < 5;
    $('prob').querySelectorAll('[data-fu]').forEach((x) => { if (+x.dataset.fu === b.fu && fuCounts) x.classList.add('right'); else if (+x.dataset.fu === pick.fu && fuCounts) x.classList.add('wrong'); });
    $('pnext').onclick = () => newProb();
    $('pnext').focus({ preventScroll: true });
    $('toCalc').onclick = () => { save.c = Object.assign({}, BLANK, JSON.parse(JSON.stringify(inp))); setTab('calc'); };
  }
}
function grade(pt) {
  const p = prob, b = p.r.best, s = stat();
  let ok, msg;
  if (save.pr.mode === 'hanfu') {
    const hanOk = pick.han === hanKey(b);
    const fuNeed = !b.yakuman && b.han < 5;
    const fuOk = !fuNeed || pick.fu === b.fu;
    ok = hanOk && fuOk;
    s.hanOk += hanOk ? 1 : 0; if (fuNeed) { s.fuN++; s.fuOk += pick.fu === b.fu ? 1 : 0; }
    const real = b.yakuman ? b.limit : `${b.han}판${fuNeed ? ' ' + b.fu + '부' : ''}`;
    msg = ok ? `정답! ${real} · ${b.pay.text}` : `${!hanOk && !fuOk ? '판과 부' : !hanOk ? '판' : '부'}가 달라요. 정답은 ${real} · ${b.pay.text}`;
  } else {
    ok = pt === b.pay.text;
    msg = ok ? `정답! ${b.yakuman ? b.limit : b.han + '판 ' + b.fu + '부'} · ${b.pay.text}` : `아쉬워요. 정답은 ${b.pay.text} (${b.yakuman ? b.limit : b.han + '판 ' + b.fu + '부'})`;
  }
  s.n++; if (ok) { s.ok++; s.run++; s.best = Math.max(s.best, s.run); } else s.run = 0;
  ans = { ok, msg, pt };
  save.cur = null; store();
  drawPStats(); drawProb();
}
$('prob').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled || ans) return;
  if (b.dataset.han) { pick.han = b.dataset.han; drawProb(); }
  else if (b.dataset.fu) { pick.fu = +b.dataset.fu; drawProb(); }
  else if (b.id === 'grade') grade();
  else if (b.dataset.pt) grade(b.dataset.pt);
});
document.addEventListener('keydown', (e) => {
  if (save.tab !== 'prac' || e.target.closest('input')) return;
  if (e.key === 'Enter') {
    if (ans) { e.preventDefault(); newProb(); }
    else if (save.pr.mode === 'hanfu' && pick.han != null) { e.preventDefault(); grade(); }
  } else if (save.pr.mode === 'points' && !ans && /^[1-4]$/.test(e.key)) {
    const bs = $('prob').querySelectorAll('[data-pt]'); if (bs[+e.key - 1]) grade(bs[+e.key - 1].dataset.pt);
  }
});
function pseg(id, key, list) {
  const el = $(id);
  el.innerHTML = list.map(([k, v]) => `<button type="button" data-k="${k}" aria-pressed="${save.pr[key] === k}">${v}</button>`).join('');
  el.onclick = (e) => { const b = e.target.closest('button'); if (!b || save.pr[key] === b.dataset.k) return; save.pr[key] = b.dataset.k; store(); pseg(id, key, list); drawPStats(); newProb(); };
}

// ── 탭 ──
function setTab(tab) {
  save.tab = tab; store();
  document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === tab));
  $('pCalc').hidden = tab !== 'calc'; $('pTable').hidden = tab !== 'table'; $('pPrac').hidden = tab !== 'prac';
  if (tab === 'calc') drawCalc();
  if (tab === 'table') drawTable();
  if (tab === 'prac' && !prob) {
    const cur = save.cur;
    newProb(cur && cur.mode === save.pr.mode && cur.open === save.pr.open ? cur.seed : 0);
  }
}
function redrawAll() { if (save.tab === 'calc') drawCalc(); if (save.tab === 'table') drawTable(); if (prob) { prob.r = S.score(prob.inp, save.s); if (!prob.r.ok) newProb(); else { prob.choices = null; drawProb(); } } }
$('tabs').onclick = (e) => { const b = e.target.closest('button'); if (b) setTab(b.dataset.tab); };

pseg('prMode', 'mode', [['hanfu', '판·부 맞히기'], ['points', '점수 고르기']]);
pseg('prOpen', 'open', [['closed', '멘젠만'], ['open', '부로 섞어서']]);
drawSettings();
drawPStats();
setTab(save.tab);
window.__ms = { S, get prob() { return prob; }, save };
