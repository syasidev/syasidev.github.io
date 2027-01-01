import * as G from './gacha.js';
import { lineChart } from './chart.js';
import { drawBust } from '../../../assets/kemo/char.js';

const $ = (id) => document.getElementById(id);
const KEY = 'gacha';
const CALC0 = { k: 0, want: 'pick', N: 1, mode: 'single', cnt: [], loss: 0, spark: 0, have: 0, ticket: 0, one: 160, ten: 1600, won: 10000, gems: 1000, goal: 90, pulls: 90, view: 'cdf' };
const save = Object.assign({ rules: [], cur: 'p-soft90', tab: 'calc', calc: {}, sim: {}, friend: 'ari', fast: false }, Syasi.get(KEY, {}));
save.calc = Object.assign({}, CALC0, save.calc);
let storeT = 0;
const store = () => { clearTimeout(storeT); storeT = setTimeout(() => Syasi.set(KEY, save), 150); };
window.addEventListener('pagehide', () => Syasi.set(KEY, save));

// ───────── 공용 ─────────
const FRIENDS = [
  { id: 'miyu', name: '미유', ch: { animal: 'cat', hair: '#f2c46b', hair2: '#d9a441', eye: '#5aa86a', cloth: '#f58fb0' } },
  { id: 'koko', name: '코코', ch: { animal: 'fox', hair: '#f08a4b', hair2: '#d0652b', eye: '#7a4ad0', cloth: '#7a5ad0' } },
  { id: 'ru', name: '루', ch: { animal: 'wolf', hair: '#8d96a8', hair2: '#646d80', eye: '#d9a23a', cloth: '#5a4a8a' } },
  { id: 'bori', name: '보리', ch: { animal: 'bear', hair: '#8a5a3c', hair2: '#6b4129', eye: '#3a2316', cloth: '#4f8fd6' } },
  { id: 'toto', name: '토토', ch: { animal: 'rabbit', hair: '#f4ede6', hair2: '#d9cbbd', eye: '#c2455a', cloth: '#6cc58a' } },
  { id: 'kongi', name: '콩이', ch: { animal: 'dog', hair: '#c9925a', hair2: '#8a5a32', eye: '#4a3020', cloth: '#ff8a6b' } },
  { id: 'momo', name: '모모', ch: { animal: 'hamster', hair: '#e8b07a', hair2: '#c98a55', eye: '#7a4a2a', cloth: '#f2c94c' } },
  { id: 'poko', name: '포코', ch: { animal: 'tanuki', hair: '#9a7a5c', hair2: '#6a523c', eye: '#5a3a2a', cloth: '#6aae6a' } },
  { id: 'nabi', name: '나비', ch: { animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' } },
  { id: 'ari', name: '아리', ch: { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' } }
];
const GEMS = ['💎 별빛 보석', '🔮 꿈구슬', '👑 작은 왕관', '🪄 요술봉', '📯 황금 나팔'];
const ITEMS = ['🍪 쿠키', '🍬 사탕', '🪶 깃털', '🔔 방울', '🎀 리본', '🌰 도토리', '🍀 네잎클로버', '🧶 털실', '⭐ 별가루', '🐚 조개'];
const TIER_COLORS = ['#ffd27a', '#b98cff', '#6ac8f0', '#5fcfb0', '#ff9fc0', '#a89cc8'];
const LINE_DARK = ['#ffd27a', '#ff9fc0', '#b98cff', '#6ac8f0', '#5fcfb0', '#ffa36b', '#7cc25a', '#f07aa8'];
const LINE_LIGHT = ['#d4930f', '#e0588a', '#8a5ad0', '#2f8fc9', '#2a9c80', '#e0733a', '#4f9a32', '#c8407a'];
let LINE_COLORS = LINE_DARK;
const themeColors = () => { LINE_COLORS = document.documentElement.dataset.theme === 'light' ? LINE_LIGHT : LINE_DARK; };
const tierColor = (r, i) => (i === r.tiers.length - 1 && i > 0 ? '#8d86a8' : TIER_COLORS[Math.min(i, TIER_COLORS.length - 1)]);

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n0 = (x) => Math.round(x).toLocaleString('ko-KR');
const n1 = (x) => (Math.round(x * 10) / 10).toLocaleString('ko-KR');
const pct = (p) => {
  if (!(p > 0)) return '0%';
  if (p >= 1 - 1e-12) return '100%';
  const v = p * 100;
  if (v < 0.01) return '0.01% 미만';
  if (v > 99.99) return '99.99% 넘게';
  return (v < 1 ? v.toFixed(2) : v.toFixed(1).replace(/\.0$/, '')) + '%';
};
const pulls = (t) => (t === Infinity ? '끝없음' : t == null ? '–' : n0(t) + '번');
const won = (x) => {
  if (!Number.isFinite(x)) return '끝없음';
  if (x >= 1e8) return n1(x / 1e8) + '억 원';
  if (x >= 1e4) return n0(x / 1e4) + '만 원';
  return n0(x) + '원';
};
const josa = (w) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '이' : '가');
const pctIn = (v) => +(v * 100).toPrecision(6);

// ───────── 규칙 ─────────
const allRules = () => [...G.PRESETS, ...save.rules];
const rawRule = (id) => allRules().find((r) => r.id === id) || G.PRESETS[0];
const isPreset = (id) => G.PRESETS.some((r) => r.id === id);
let RULE = G.normRule(rawRule(save.cur));

function tierSum(t) {
  const bits = [`${pct(t.p)}`];
  if (t.hard) bits.push(`천장 ${t.hard}`);
  if (t.soft && t.step) bits.push(`${t.soft}번째부터 +${pct(t.step)}`);
  if (t.pick.rate > 0) bits.push(t.pick.rate >= 1 ? '언제나 픽업' : `픽업 ${pct(t.pick.rate)}${t.pick.guar ? (t.pick.guar === 1 ? '·반천장' : `·${t.pick.guar}번 놓치면 확정`) : ''}`);
  if (t.pick.rate > 0 && t.pick.count > 1) bits.push(`픽업 ${t.pick.count}개`);
  return bits.join(' · ');
}
function drawRulePick() {
  const opt = (r) => `<option value="${esc(r.id)}" ${r.id === save.cur ? 'selected' : ''}>${esc(r.name)}</option>`;
  $('rulePick').innerHTML = `<optgroup label="예시 규칙">${G.PRESETS.map(opt).join('')}</optgroup>` + (save.rules.length ? `<optgroup label="내 규칙">${save.rules.map(opt).join('')}</optgroup>` : '');
  const r = RULE, raw = rawRule(save.cur);
  let s = r.tiers.slice(0, -1).map((t, i) => `<b style="color:${tierColor(r, i)}">${esc(t.name)}</b> ${tierSum(t)}`).join('<br>');
  const extra = [];
  if (r.multi.g >= 0) extra.push(`10연에 ${esc(r.tiers[r.multi.g].name)} 이상 보장`);
  if (r.spark) extra.push(`${r.spark}번마다 교환`);
  if (extra.length) s += '<br>' + extra.join(' · ');
  if (raw.desc && isPreset(save.cur)) s = esc(raw.desc);
  $('ruleSum').innerHTML = s;
}
function setRule(id) {
  save.cur = id; store();
  RULE = G.normRule(rawRule(id));
  const c = save.calc;
  if (c.k > RULE.tiers.length - 2) c.k = 0;
  drawRulePick(); drawCalcForm(); scheduleCalc(); drawSim(true); drawEditor();
}
$('rulePick').onchange = (e) => setRule(e.target.value);
$('ruleEditBtn').onclick = () => setTab('rule');

// ───────── 계산 ─────────
let worker = null, reqId = 0, last = null;
function getWorker() {
  if (!worker) {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => { if (e.data.id === reqId) onResult(e.data); };
    worker.onerror = () => { worker = null; };
  }
  return worker;
}
function calcOpts() {
  const c = save.calc, r = RULE;
  const k = Math.min(c.k, r.tiers.length - 2);
  const tk = r.tiers[k];
  return {
    k, want: c.want === 'pick' && tk.pick.rate > 0 ? 'pick' : 'any', N: Math.max(1, Math.min(30, c.N | 0 || 1)),
    mode: c.mode === 'multi' && r.multi.g >= 0 ? 'multi' : 'single',
    start: { cnt: r.tiers.map((t, i) => Math.min(G.counterSize(t) - 1, Math.max(0, c.cnt[i] | 0))), loss: c.loss | 0, spark: c.spark | 0 }
  };
}
let calcT = 0;
function scheduleCalc() {
  clearTimeout(calcT);
  $('rInfo').textContent = '계산 중…';
  calcT = setTimeout(runCalc, 120);
}
function runCalc() {
  const probs = G.checkRule(RULE);
  if (probs.length) { $('rErr').innerHTML = `<div class="err">${probs.map(esc).join('<br>')}</div>`; $('rInfo').textContent = ''; return; }
  $('rErr').innerHTML = '';
  const opts = calcOpts();
  reqId++;
  const msg = { id: reqId, rule: RULE, opts };
  try { getWorker().postMessage(msg); }
  catch (err) {
    // 워커를 못 쓰면 여기서
    try { const res = G.exact(RULE, opts); onResult({ id: reqId, res, worst: G.worstCase(RULE, opts), ms: 0 }); }
    catch (e2) { onResult({ id: reqId, error: e2.message }); }
  }
  last = { opts, pending: true };
}
function toUnit(a, unit) {
  if (unit === 1) return a;
  const m = Math.ceil((a.length - 1) / unit);
  const out = new Float64Array(m + 1);
  out[0] = a[0];
  for (let t = 1; t < a.length; t++) out[Math.ceil(t / unit)] += a[t];
  return out;
}
function money() {
  const c = save.calc, multi = last && last.opts.mode === 'multi';
  const per = multi ? (c.ten > 0 ? c.ten / 10 : c.one) : c.one;
  let B = (c.ticket | 0) + (per > 0 ? Math.floor((c.have || 0) / per) : 0);
  if (multi) B = Math.floor(B / 10) * 10;
  const wpg = c.gems > 0 ? c.won / c.gems : 0;
  return { per, B, wpg, pullWon: per * wpg };
}
function onResult(d) {
  if (d.error) { $('rErr').innerHTML = `<div class="err">${esc(d.error)}</div>`; $('rInfo').textContent = ''; return; }
  const o = last.opts, unit = o.mode === 'multi' ? 10 : 1;
  const levels = d.res.arrive.map((a, j) => {
    const u = toUnit(a, unit);
    const s = G.stats(u, d.res.left[j]);
    return { u, s, left: d.res.left[j] };
  });
  let worst = d.worst;
  if (worst != null && Number.isFinite(worst) && unit > 1) worst = Math.ceil(worst / 10) * 10;
  last = { opts: o, unit, levels, worst, T: d.res.T, ms: d.ms, states: d.res.states };
  $('rInfo').textContent = `상태 ${n0(d.res.states)}개 · ${n0(d.res.T)}번까지 · ${d.ms}ms`;
  drawResult();
}
// 얻을 장수 j(0부터)의 최악 (목표 N장의 최악만 정확히 알기 때문에 j마다 따로)
const worstCache = new Map();
function worstOf(j) {
  const o = last.opts;
  const key = JSON.stringify([RULE, o, j]);
  if (!worstCache.has(key)) {
    let w = G.worstCase(RULE, Object.assign({}, o, { N: j + 1 }));
    if (w != null && Number.isFinite(w) && last.unit > 1) w = Math.ceil(w / 10) * 10;
    worstCache.set(key, w);
    if (worstCache.size > 200) worstCache.clear();
  }
  return worstCache.get(key);
}
function drawResult() {
  if (!last || !last.levels) return;
  themeColors();
  const c = save.calc, o = last.opts, U = last.unit, L = last.levels, top = L[L.length - 1], s = top.s;
  const m = money(), gemsOf = (p) => n0(p * m.per), wonOf = (p) => won(p * m.pullWon);
  const tName = RULE.tiers[o.k].name, what = o.want === 'pick' ? `픽업 ${tName}` : `${tName} 아무거나`;
  $('rTitle').textContent = `${what} ${o.N}장까지`;
  const B = m.B, pB = G.cdfAt(top.u, B / U);
  const extra = G.expectedExtra(top.u, B / U, top.left) * U;
  const meanP = s.mean * U;
  const k = (l, v, sub, cls = '') => `<div class="kpi ${cls}"><div class="l">${l}</div><div class="v">${v}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div>`;
  const sub = (p) => (p === Infinity ? '' : m.per ? `${gemsOf(p)} 재화${m.pullWon ? ' · ' + wonOf(p) : ''}` : '');
  const h = [
    k('평균', top.left > 1e-9 ? '끝없음' : n1(meanP) + '번', sub(meanP), 'gold'),
    k('중앙값 (반은 이 안에)', pulls(s.median * U), sub(s.median * U)),
    k('운 나쁜 10%', pulls(s.p90 * U), sub(s.p90 * U)),
    k('운 나쁜 1%', pulls(s.p99 * U), sub(s.p99 * U)),
    k('최악 (반드시)', last.worst == null ? '–' : pulls(last.worst), last.worst == null ? '위 등급이 끼어들 수 있어요' : last.worst === Infinity ? '천장이 없어 끝이 없어요' : sub(last.worst)),
    k(`가진 것으로 (${n0(B)}번)`, pct(pB), B ? `못 얻을 확률 ${pct(1 - pB)}` : '가진 재화를 넣어 보세요', 'hi'),
    k('평균 비용', m.pullWon ? wonOf(meanP) : m.per ? gemsOf(meanP) + ' 재화' : '–', m.pullWon ? '0에서 시작할 때' : '충전 가격을 넣으면 원으로'),
    k('더 충전할 돈 (기대값)', m.pullWon ? (extra === Infinity ? '끝없음' : won(extra * m.pullWon)) : '–', m.pullWon ? `가진 것을 다 쓴 뒤 평균 ${n1(extra)}번 더` : '')
  ];
  $('kpis').innerHTML = h.join('');
  drawGoal();
  // 표
  let t = `<thead><tr><th>장수</th><th>평균</th><th>중앙</th><th>10%</th><th>1%</th><th>최악</th><th>${n0(B)}번 안에</th></tr></thead><tbody>`;
  L.forEach((lv, j) => {
    const w = j === L.length - 1 ? last.worst : worstOf(j);
    t += `<tr class="${j === L.length - 1 ? 'cur' : ''}"><td><span class="dot" style="background:${LINE_COLORS[j % 8]}"></span>${j + 1}장</td><td>${n1(lv.s.mean * U)}</td><td>${pulls(lv.s.median * U)}</td><td>${pulls(lv.s.p90 * U)}</td><td>${pulls(lv.s.p99 * U)}</td><td>${w == null ? '–' : pulls(w)}</td><td>${pct(G.cdfAt(lv.u, B / U))}</td></tr>`;
  });
  $('rTable').innerHTML = t + '</tbody>';
  drawChart();
}
function drawGoal() {
  if (!last || !last.levels) return;
  const c = save.calc, U = last.unit, top = last.levels[last.levels.length - 1], m = money();
  const g = Math.max(0.01, Math.min(99.99, +c.goal || 90)) / 100;
  const q = G.quantile(top.u, g);
  $('gOut').textContent = q === Infinity ? '계산 범위 밖' : `${n0(q * U)}번${U > 1 ? ` (10연 ${n0(q)}번)` : ''}${m.per ? ` · ${n0(q * U * m.per)} 재화` : ''}${m.pullWon ? ` · ${won(q * U * m.pullWon)}` : ''}`;
  const pp = Math.max(0, +c.pulls || 0);
  $('gPOut').textContent = pct(G.cdfAt(top.u, Math.floor(pp / U)));
}
function drawChart() {
  if (!last || !last.levels || $('pCalc').hidden) return;
  themeColors();
  const U = last.unit, L = last.levels, top = L[L.length - 1], m = money();
  let xMax = G.quantile(top.u, 0.999) * U;
  if (last.worst != null && Number.isFinite(last.worst)) xMax = Math.min(Math.max(xMax, 1), last.worst);
  if (!Number.isFinite(xMax)) xMax = (top.u.length - 1) * U;
  if (m.B > xMax && m.B < xMax * 1.6) xMax = m.B;
  xMax = Math.max(U * 2, Math.ceil(xMax * 1.04 / U) * U);
  // 보여 줄 장수 (많으면 몇 개만)
  let idx = L.map((_, j) => j);
  if (L.length > 8) { const st = Math.ceil(L.length / 7); idx = idx.filter((j) => j === 0 || j === L.length - 1 || (j + 1) % st === 0); }
  const view = save.calc.view;
  const series = idx.map((j) => ({ color: LINE_COLORS[j % 8], label: `${j + 1}장`, ys: view === 'cdf' ? G.cdf(L[j].u) : L[j].u }));
  let yMax = 1;
  if (view === 'pmf') { yMax = 0; series.forEach((s) => { for (let i = 1; i < s.ys.length; i++) yMax = Math.max(yMax, s.ys[i]); }); yMax *= 1.1; }
  const yf = (v) => (view === 'pmf' ? (v * 100).toFixed(yMax < 0.02 ? 2 : 1) + '%' : Math.round(v * 100) + '%');
  lineChart($('chart'), {
    series, dx: U, xMax, yMax, step: view === 'cdf', fill: view === 'pmf' && series.length === 1,
    yFmt: yf, tipY: (v) => pct(v), xFmt: (v) => n0(v), tipX: (v) => `${n0(v)}번${view === 'cdf' ? ' 안에' : '째'}`,
    xLabel: '뽑기 수', aria: '뽑기 수에 따른 확률 그래프',
    budget: m.B ? { x: m.B, label: `가진 것 ${n0(m.B)}번` } : null
  });
  $('legend').innerHTML = series.map((s) => `<span><i style="background:${s.color}"></i>${s.label}</span>`).join('') + (m.B ? '<span><i style="background:#ff9fc0;height:0;border-top:2px dashed #ff9fc0"></i>가진 재화로 뽑을 수 있는 만큼</span>' : '');
}
let rsT = 0;
document.addEventListener('click', (e) => { if (e.target.closest('.theme-toggle')) setTimeout(() => { drawChart(); drawResult(); }, 0); });
window.addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(() => { drawChart(); drawRateChart(); }, 150); });

function drawCalcForm() {
  const c = save.calc, r = RULE;
  $('cTier').innerHTML = r.tiers.slice(0, -1).map((t, i) => `<option value="${i}" ${i === c.k ? 'selected' : ''}>${esc(t.name)}</option>`).join('');
  const tk = r.tiers[c.k];
  const canPick = tk.pick.rate > 0;
  $('cWant').value = canPick ? c.want : 'any';
  $('cWant').querySelector('[value=pick]').disabled = !canPick;
  $('cNSeg').innerHTML = [1, 2, 3, 4, 5, 6, 7].map((n) => `<button type="button" data-n="${n}" aria-pressed="${c.N === n}">${n}</button>`).join('');
  $('cN').value = c.N;
  const mb = $('cMode').querySelectorAll('button');
  const multiOk = r.multi.g >= 0;
  mb.forEach((b) => b.setAttribute('aria-pressed', (b.dataset.k === 'multi' && multiOk ? c.mode === 'multi' : b.dataset.k === 'single' && (c.mode !== 'multi' || !multiOk)) + ''));
  mb[1].disabled = !multiOk; mb[1].title = multiOk ? '' : '이 규칙은 10연 보장이 없어서 한 번씩과 같아요';
  // 지금 상태
  let h = '<div class="start-row">';
  for (let i = 0; i <= c.k; i++) {
    const t = r.tiers[i], size = G.counterSize(t);
    if (size <= 1) continue;
    h += `<div class="field"><label class="label-text" for="st${i}">${esc(t.name)} 안 나온 지 (0~${size - 1})</label><input class="input" id="st${i}" data-st="${i}" type="number" min="0" max="${size - 1}" inputmode="numeric" value="${Math.min(size - 1, c.cnt[i] | 0)}"></div>`;
  }
  const want = canPick && c.want === 'pick';
  if (want && tk.pick.guar > 0) {
    const L = tk.pick.guar;
    h += `<div class="field"><label class="label-text" for="stLoss">픽업 놓친 수</label><select class="input" id="stLoss">${Array.from({ length: L + 1 }, (_, i) => `<option value="${i}" ${i === Math.min(L, c.loss | 0) ? 'selected' : ''}>${i === L ? `${i}번 (다음은 확정)` : i + '번'}</option>`).join('')}</select></div>`;
  }
  if (want && r.spark) h += `<div class="field"><label class="label-text" for="stSpark">교환 포인트 (0~${r.spark - 1})</label><input class="input" id="stSpark" type="number" min="0" max="${r.spark - 1}" inputmode="numeric" value="${(c.spark | 0) % r.spark}"></div>`;
  h += '</div>';
  if (h === '<div class="start-row"></div>') h = '<p class="muted small" style="margin:0">이 규칙에는 천장 카운터가 없어요. 언제 뽑아도 확률이 같아요.</p>';
  else h += '<p class="muted small" style="margin:0">처음부터면 모두 0. \'뽑아 보기\'에서 \'지금 상태로 계산\'을 누르면 거기 상태가 들어와요.</p>';
  $('cStart').innerHTML = h;
  for (const [id, key] of [['mHave', 'have'], ['mTicket', 'ticket'], ['mOne', 'one'], ['mTen', 'ten'], ['mWon', 'won'], ['mGems', 'gems']]) if (document.activeElement !== $(id)) $(id).value = c[key];
  $('gPct').value = c.goal; $('gPulls').value = c.pulls;
  $('cView').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === c.view));
  drawMoneyNote();
}
function drawMoneyNote() {
  const c = save.calc, m = money();
  $('mNote').textContent = m.pullWon ? `1회에 약 ${won(m.pullWon)}${c.ten && c.ten !== c.one * 10 ? ` (10연은 1회당 ${won(c.ten / 10 * m.wpg)})` : ''} · 가진 것으로 ${n0(m.B)}번 뽑을 수 있어요.` : `가진 것으로 ${n0(m.B)}번 뽑을 수 있어요.`;
}
$('cTier').onchange = (e) => { save.calc.k = +e.target.value; store(); drawCalcForm(); scheduleCalc(); };
$('cWant').onchange = (e) => { save.calc.want = e.target.value; store(); drawCalcForm(); scheduleCalc(); };
$('cNSeg').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; save.calc.N = +b.dataset.n; store(); drawCalcForm(); scheduleCalc(); };
$('cN').oninput = (e) => { const v = Math.round(+e.target.value); if (v >= 1 && v <= 30) { save.calc.N = v; store(); $('cNSeg').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.n === v)); scheduleCalc(); } };
$('cN').onchange = () => drawCalcForm();
$('cMode').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; save.calc.mode = b.dataset.k; store(); drawCalcForm(); scheduleCalc(); };
$('cStart').addEventListener('input', (e) => {
  const el = e.target, c = save.calc;
  if (el.dataset.st != null) { const i = +el.dataset.st; c.cnt[i] = Math.max(0, Math.round(+el.value || 0)); }
  else if (el.id === 'stLoss') c.loss = +el.value;
  else if (el.id === 'stSpark') c.spark = Math.max(0, Math.round(+el.value || 0));
  store(); scheduleCalc();
});
for (const [id, key] of [['mHave', 'have'], ['mTicket', 'ticket'], ['mOne', 'one'], ['mTen', 'ten'], ['mWon', 'won'], ['mGems', 'gems']]) {
  $(id).addEventListener('input', (e) => { save.calc[key] = Math.max(0, +e.target.value || 0); store(); drawMoneyNote(); drawResult(); drawSimCost(); });
}
$('gPct').oninput = (e) => { save.calc.goal = +e.target.value; store(); drawGoal(); };
$('gPulls').oninput = (e) => { save.calc.pulls = +e.target.value; store(); drawGoal(); };
$('cView').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; save.calc.view = b.dataset.k; store(); drawCalcForm(); drawChart(); };

// ───────── 뽑아 보기 ─────────
function sim() {
  const id = save.cur;
  let s = save.sim[id];
  const n = RULE.tiers.length;
  if (!s || !s.st || s.st.cnt.length !== n || !s.tiers || s.tiers.length !== n) {
    s = save.sim[id] = { st: G.newState(RULE), n: 0, tiers: new Array(n).fill(0), want: 0, sparks: 0, top: [], log: [] };
  }
  return s;
}
function pickupFriends(count) {
  const start = Math.max(0, FRIENDS.findIndex((f) => f.id === save.friend));
  return Array.from({ length: count }, (_, i) => (i < FRIENDS.length ? (start + i) % FRIENDS.length : -1));
}
// 뽑은 결과에 그림(친구/물건) 붙이기
function dress(res) {
  const r = RULE, t = r.tiers[res.tier], last = res.tier === r.tiers.length - 1;
  res.f = -1; res.it = -1;
  if (res.tier <= 1 && !last) {
    if (res.pick) {
      const pf = res.tier === 0 ? pickupFriends(t.pick.count) : pickupFriends(t.pick.count + 1).slice(1);
      res.f = pf[res.which] == null ? -1 : pf[res.which];
      if (res.f < 0) res.f = (res.which + 3) % FRIENDS.length;
    } else {
      const ex = res.tier === 0 ? new Set(pickupFriends(t.pick.rate > 0 ? t.pick.count : 0)) : new Set();
      const pool = FRIENDS.map((_, i) => i).filter((i) => !ex.has(i));
      res.f = (pool.length ? pool : FRIENDS.map((_, i) => i))[Math.floor(Math.random() * (pool.length || FRIENDS.length))];
    }
  } else res.it = Math.floor(Math.random() * (last ? ITEMS.length : GEMS.length));
  return res;
}
const resName = (res) => {
  if (res.spark) return FRIENDS[res.f] ? FRIENDS[res.f].name : '교환';
  if (res.f >= 0) return FRIENDS[res.f].name;
  const last = res.tier === RULE.tiers.length - 1;
  return (last ? ITEMS : GEMS)[res.it % (last ? ITEMS.length : GEMS.length)].split(' ').slice(1).join(' ');
};
const resEmoji = (res) => { const last = res.tier === RULE.tiers.length - 1; return (last ? ITEMS : GEMS)[res.it % (last ? ITEMS.length : GEMS.length)].split(' ')[0]; };

function record(s, res) {
  s.n++;
  s.tiers[res.tier]++;
  const want = res.tier === 0 && res.pick && res.which === 0;
  if (want) s.want++;
  s.log.push([res.tier, res.pick ? (res.which === 0 ? 2 : 1) : 0]);
  if (s.log.length > 200) s.log.splice(0, s.log.length - 200);
  if (res.tier === 0) {
    s.top.push({ n: s.n, p: res.pity, k: res.pick ? (res.which === 0 ? 2 : 1) : 0, g: res.guar ? 1 : 0, f: res.f });
    if (s.top.length > 120) s.top.splice(0, s.top.length - 120);
  }
}
function exchange(s) {
  // 천장 교환: 원하는 픽업 하나
  s.st.spark -= RULE.spark; s.want++; s.sparks++;
  const res = { tier: 0, pick: true, which: 0, guar: true, pity: 0, spark: true, f: pickupFriends(1)[0], it: -1 };
  s.top.push({ n: s.n, p: 0, k: 2, g: 1, x: 1, f: res.f });
  return res;
}

let anim = null; // { cards, timers }
function pull(kind) {
  if (G.checkRule(RULE).length) { Syasi.toast('규칙에 문제가 있어요. 규칙 탭을 봐 주세요'); return; }
  finishAnim();
  const s = sim();
  let out;
  if (kind === 'ten') out = G.pullMulti(RULE, s.st, Math.random);
  else out = [G.pullOnce(RULE, s.st, Math.random, false)];
  out.forEach((r) => { dress(r); record(s, r); });
  store();
  showCards(out);
  drawPity(); drawSimStats();
}
function pullUntil() {
  if (G.checkRule(RULE).length) { Syasi.toast('규칙에 문제가 있어요. 규칙 탭을 봐 주세요'); return; }
  if (!(RULE.tiers[0].pick.rate > 0)) { Syasi.toast('이 규칙의 최고 등급엔 픽업이 없어요'); return; }
  finishAnim();
  const s = sim(), multi = save.calc.mode === 'multi' && RULE.multi.g >= 0;
  const want0 = s.want, n0s = s.n;
  let recent = [];
  for (let guard = 0; guard < 20000 && s.want === want0; ) {
    const out = multi ? G.pullMulti(RULE, s.st, Math.random) : [G.pullOnce(RULE, s.st, Math.random, false)];
    for (const r of out) { dress(r); record(s, r); recent.push(r); guard++; }
    if (RULE.spark && s.st.spark >= RULE.spark && s.want === want0) recent.push(exchange(s));
    if (recent.length > 30) recent = recent.slice(-10);
  }
  store();
  const used = s.n - n0s;
  showCards(recent.slice(-(multi ? 10 : Math.min(10, recent.length))));
  drawPity(); drawSimStats();
  const nm = FRIENDS[pickupFriends(1)[0]].name;
  Syasi.toast(s.want > want0 ? `${n0(used)}번 만에 ${nm}${josa(nm)} 나왔어요!` : '2만 번을 뽑아도 안 나왔어요…');
}
function drawCardFace(res) {
  const r = RULE, t = r.tiers[res.tier];
  const tc = tierColor(r, res.tier);
  const pk = res.spark ? '<span class="pk">교환</span>' : res.pick ? `<span class="pk">${res.which === 0 ? '픽업' : '픽업'}</span>` : '';
  const art = res.f >= 0 || res.spark ? '<canvas width="120" height="110"></canvas>' : `<div class="em">${resEmoji(res)}</div>`;
  return { tc, html: `<div class="in"><div class="b">★</div><div class="f">${pk}${art}<div class="tn">${esc(t.name)}</div><div class="cn">${esc(resName(res))}</div></div></div>` };
}
function showCards(out) {
  const st = $('stage');
  st.className = 'stage' + (out.length === 1 ? ' one' : '');
  st.innerHTML = '';
  const cards = out.map((res) => {
    const d = drawCardFace(res), el = document.createElement('div');
    el.className = `gcard t${Math.min(res.tier, 9)}`;
    el.style.setProperty('--tc', d.tc);
    el.innerHTML = d.html;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', `${RULE.tiers[res.tier].name} ${resName(res)}${res.pick ? ' 픽업' : ''}`);
    const cv = el.querySelector('canvas');
    if (cv) { const q = cv.getContext('2d'); drawBust(q, FRIENDS[res.f].ch, 60, 64, 92, { time: 1 }); }
    st.appendChild(el);
    return { el, res };
  });
  const fast = save.fast, best = Math.min(...out.map((r) => r.tier));
  const timers = [];
  let at = fast ? 80 : 260;
  // 좋은 게 있으면 뒷면이 먼저 빛남
  if (best < RULE.tiers.length - 1) cards.forEach((c) => { if (c.res.tier === best && best <= 1) c.el.classList.add('glow'); });
  cards.forEach((c, i) => {
    if (c.res.tier === 0 && !fast) at += 380;
    timers.push(setTimeout(() => openCard(c), at));
    at += fast ? 55 : c.res.tier === 0 ? 420 : 170;
  });
  anim = { cards, timers };
}
function openCard(c) {
  if (c.el.classList.contains('open')) return;
  c.el.classList.add('open');
  if (c.res.tier === 0) { const st = $('stage'); st.classList.remove('flash'); void st.offsetWidth; st.classList.add('flash'); }
}
function finishAnim() {
  if (!anim) return;
  anim.timers.forEach(clearTimeout);
  anim.cards.forEach(openCard);
  anim = null;
}
$('stage').addEventListener('click', (e) => {
  const el = e.target.closest('.gcard');
  if (!anim) return;
  const c = anim.cards.find((x) => x.el === el);
  if (c && !c.el.classList.contains('open')) openCard(c); else finishAnim();
});
function drawPity() {
  const r = RULE, s = sim();
  let h = '';
  r.tiers.slice(0, -1).forEach((t, i) => {
    const size = G.counterSize(t), c = s.st.cnt[i];
    const now = G.rateAt(t, Math.min(c, size - 1) + 1);
    h += `<div class="pbar" style="--tc:${tierColor(r, i)}"><span class="nm">${esc(t.name)}</span><div class="bar"><span style="width:${size > 1 ? Math.min(100, (c / (size - 1 || 1)) * 100) : 0}%"></span></div><span class="nv">${size > 1 ? `${c}/${size - 1}` : `${c}번째`} · 다음 ${pct(now)}</span></div>`;
  });
  const b = [];
  const t0 = r.tiers[0];
  if (t0.pick.rate > 0 && t0.pick.rate < 1) b.push(t0.pick.guar && s.st.loss[0] >= t0.pick.guar ? `<span class="badge on">다음 ${esc(t0.name)}는 픽업 확정</span>` : `<span class="badge">픽업 놓친 수 ${s.st.loss[0]}${t0.pick.guar ? '/' + t0.pick.guar : ''}</span>`);
  if (r.spark) b.push(`<span class="badge ${s.st.spark >= r.spark ? 'on' : ''}">교환 포인트 ${s.st.spark}/${r.spark}</span>${s.st.spark >= r.spark ? '<button class="btn small" id="sEx" type="button">🎁 교환하기</button>' : ''}`);
  if (r.multi.g >= 0) b.push(`<span class="badge">10연에 ${esc(r.tiers[r.multi.g].name)} 이상 보장</span>`);
  $('pity').innerHTML = h + (b.length ? `<div class="pbadges">${b.join('')}</div>` : '');
  const ex = $('sEx');
  if (ex) ex.onclick = () => { finishAnim(); const s2 = sim(); const res = exchange(s2); store(); showCards([res]); drawPity(); drawSimStats(); };
}
function drawSimCost() {
  const m = money(), c = save.calc;
  const w = c.gems > 0 ? c.won / c.gems : 0;
  $('sOneCost').textContent = c.one ? `${n0(c.one)} 재화` : '';
  $('sTenCost').textContent = c.ten ? `${n0(c.ten)} 재화${w ? ' · ' + won(c.ten * w) : ''}` : '';
  drawSimStats();
}
function drawSimStats() {
  const r = RULE, s = sim(), c = save.calc;
  const w = c.gems > 0 ? c.won / c.gems : 0;
  const gems = s.n * (c.one || 0);
  const fr = FRIENDS[pickupFriends(1)[0]];
  const topN = s.tiers[0];
  const k = (l, v, sub) => `<div class="kpi"><div class="l">${l}</div><div class="v">${v}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div>`;
  $('sStats').innerHTML = [
    k('뽑은 수', n0(s.n) + '번', gems ? `${n0(gems)} 재화${w ? ' · ' + won(gems * w) : ''}` : ''),
    k(`${esc(r.tiers[0].name)}`, n0(topN) + '장', s.n ? `실제 ${pct(topN / s.n)} · 평균 ${topN ? n1(s.n / topN) : '–'}번에 한 장` : ''),
    k(`원하는 픽업 (${esc(fr.name)})`, n0(s.want) + '장', s.want ? `평균 ${n1(s.n / s.want)}번에 한 장${s.sparks ? ` · 교환 ${s.sparks}` : ''}` : r.tiers[0].pick.rate > 0 ? '' : '이 규칙엔 픽업이 없어요')
  ].join('');
  // 등급 표
  let t = '<thead><tr><th>등급</th><th>나온 수</th><th>실제 비율</th><th>기본 확률</th></tr></thead><tbody>';
  r.tiers.forEach((tt, i) => { t += `<tr><td><span class="dot" style="background:${tierColor(r, i)}"></span>${esc(tt.name)}</td><td>${n0(s.tiers[i])}</td><td>${s.n ? pct(s.tiers[i] / s.n) : '–'}</td><td>${pct(tt.p)}</td></tr>`; });
  $('sTierTbl').innerHTML = t + '</tbody>';
  // 최고 등급 기록
  $('sTop').innerHTML = s.top.length ? s.top.slice().reverse().slice(0, 60).map((x) => {
    const f = FRIENDS[x.f];
    return `<span class="ti ${x.k === 2 ? 'pk' : ''}" style="--tc:${tierColor(r, 0)}"><b>${f ? esc(f.name) : '?'}</b> ${x.x ? '교환' : x.p + '번째'}${x.k === 2 ? ' ⭐' : x.k === 1 ? ' 픽업' : ''}${x.g && !x.x ? ' (확정)' : ''}</span>`;
  }).join('') : '<div class="empty" style="flex:1">아직 없어요</div>';
  $('sLog').innerHTML = s.log.length ? s.log.slice().reverse().map(([ti, pk]) => `<span class="${pk === 2 ? 'pk' : ''} ${ti === r.tiers.length - 1 ? 'low' : ''}" style="--tc:${tierColor(r, ti)}" title="${esc(r.tiers[ti] ? r.tiers[ti].name : '')}">${esc((r.tiers[ti] ? r.tiers[ti].name : '?').slice(0, 2))}</span>`).join('') : '<div class="empty" style="flex:1">1회나 10연을 눌러 보세요</div>';
}
function drawSim(resetStage) {
  drawPity(); drawSimCost();
  $('sFriend').innerHTML = FRIENDS.map((f) => `<option value="${f.id}" ${f.id === save.friend ? 'selected' : ''}>${f.name}</option>`).join('');
  $('sFast').checked = !!save.fast;
  $('sTen').disabled = false;
  if (resetStage) { finishAnim(); $('stage').className = 'stage'; $('stage').innerHTML = '<div class="hint">카드를 뽑아 보세요 ✨<br><small>키보드: 1 = 1회, 0 = 10연, Space = 모두 열기</small></div>'; }
}
$('sOne').onclick = () => pull('one');
$('sTen').onclick = () => pull('ten');
$('sUntil').onclick = pullUntil;
$('sFast').onchange = (e) => { save.fast = e.target.checked; store(); };
$('sFriend').onchange = (e) => { save.friend = e.target.value; store(); drawSimStats(); };
$('sReset').onclick = () => {
  if (!confirm('이 규칙에서 뽑은 기록과 천장 카운터를 모두 지울까요?')) return;
  delete save.sim[save.cur]; store(); drawSim(true);
};
$('sToCalc').onclick = () => {
  const s = sim(), c = save.calc;
  c.cnt = s.st.cnt.slice(); c.loss = s.st.loss[c.k] || 0; c.spark = s.st.spark;
  store(); setTab('calc'); drawCalcForm(); $('cStartBox').open = true; scheduleCalc();
  Syasi.toast('뽑아 보기의 지금 상태를 넣었어요');
};
document.addEventListener('keydown', (e) => {
  if (save.tab !== 'sim' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement && document.activeElement.tagName)) return;
  if (e.key === '1') { e.preventDefault(); pull('one'); }
  else if (e.key === '0' || e.key === 't' || e.key === 'T') { e.preventDefault(); pull('ten'); }
  else if (e.key === ' ' && anim) { e.preventDefault(); finishAnim(); }
});

// ───────── 규칙 만들기 ─────────
function drawEditor() {
  const raw = rawRule(save.cur), r = RULE, pre = isPreset(save.cur);
  $('eMode').textContent = pre ? '예시 규칙은 고칠 수 없어요 · 복사해서 고쳐요' : '고치면 바로 저장돼요';
  $('eName').value = raw.name; $('eName').disabled = pre;
  const dis = pre ? 'disabled' : '';
  const num = (label, key, i, val, o = '') => `<div class="field"><label class="label-text" for="e${key}${i}">${label}</label><input class="input" id="e${key}${i}" data-i="${i}" data-key="${key}" type="number" inputmode="decimal" step="any" min="0" value="${val}" ${o} ${dis}></div>`;
  $('eTiers').innerHTML = r.tiers.map((t, i) => {
    const lastT = i === r.tiers.length - 1;
    const head = `<h3><input class="input" data-i="${i}" data-key="name" value="${esc(t.name)}" maxlength="12" aria-label="등급 이름" ${dis}><span class="muted small">${i === 0 ? '가장 높은 등급' : lastT ? '가장 낮은 등급' : ''}</span></h3>`;
    if (lastT) return `<div class="tier-card" style="--tc:${tierColor(r, i)}">${head}<p class="last-note">나머지 확률 ${pct(t.p)}를 모두 가져가요.</p></div>`;
    return `<div class="tier-card" style="--tc:${tierColor(r, i)}">${head}<div class="tier-grid">
      ${num('기본 확률 %', 'p', i, pctIn(t.p))}
      ${num('천장 (번째, 0 = 없음)', 'hard', i, t.hard, 'step="1"')}
      ${num('소프트 천장 시작 (번째)', 'soft', i, t.soft, 'step="1"')}
      ${num('한 번마다 오르는 %', 'step', i, pctIn(t.step))}
      <div class="sub-title">픽업</div>
      ${num('픽업 확률 % (0 = 없음)', 'prate', i, pctIn(t.pick.rate))}
      ${num('픽업 수', 'pcount', i, t.pick.count, 'step="1" min="1"')}
      <div class="field"><label class="label-text" for="eguar${i}">놓치면 다음은 확정</label><select class="input" id="eguar${i}" data-i="${i}" data-key="guar" ${dis}>${[0, 1, 2, 3].map((g) => `<option value="${g}" ${g === t.pick.guar ? 'selected' : ''}>${g ? (g === 1 ? '1번 (반천장)' : g + '번 놓치면') : '없음'}</option>`).join('')}</select></div>
      ${i > 0 ? `<label class="chk" style="align-self:end;padding-bottom:6px"><input type="checkbox" data-i="${i}" data-key="resetUp" ${t.resetUp ? 'checked' : ''} ${dis}> 위 등급이 나와도 초기화</label>` : ''}
    </div></div>`;
  }).join('');
  $('eMulti').innerHTML = `<option value="-1">없음</option>` + r.tiers.slice(0, -1).map((t, i) => `<option value="${i}" ${r.multi.g === i ? 'selected' : ''}>${esc(t.name)} 이상 한 장</option>`).join('');
  $('eMulti').disabled = pre;
  $('eSpark').value = r.spark || ''; $('eSpark').disabled = pre;
  $('eAddTier').disabled = pre || r.tiers.length >= 6;
  $('eDelTier').disabled = pre || r.tiers.length <= 2;
  $('eDelete').hidden = pre;
  $('eCopy').textContent = pre ? '📋 복사해서 내 규칙으로' : '📋 이 규칙 복사';
  const w = G.checkRule(r);
  $('eWarn').innerHTML = w.length ? `<div class="warn">${w.map(esc).join('<br>')}</div>` : '';
  drawRateChart(); drawRuleTable();
}
function editRaw() { return save.rules.find((x) => x.id === save.cur); }
function ruleChanged(structure) {
  RULE = G.normRule(rawRule(save.cur));
  store(); drawRulePick();
  if (structure) { drawEditor(); drawCalcForm(); } else {
    const w = G.checkRule(RULE);
    $('eWarn').innerHTML = w.length ? `<div class="warn">${w.map(esc).join('<br>')}</div>` : '';
    const last = $('eTiers').querySelector('.tier-card:last-child .last-note');
    if (last) last.textContent = `나머지 확률 ${pct(RULE.tiers[RULE.tiers.length - 1].p)}를 모두 가져가요.`;
    drawRateChart(); drawRuleTable(); drawCalcForm();
  }
  if (sim().st.cnt.length !== RULE.tiers.length) drawSim(true); else drawSim(false);
  scheduleCalc();
}
$('eTiers').addEventListener('input', (e) => {
  const el = e.target, raw = editRaw(); if (!raw || el.dataset.i == null) return;
  const t = raw.tiers[+el.dataset.i], key = el.dataset.key, v = +el.value;
  t.pick = t.pick || { rate: 0, count: 1, guar: 0 };
  switch (key) {
    case 'name': t.name = el.value.slice(0, 12); break;
    case 'p': t.p = Math.max(0, v || 0) / 100; break;
    case 'hard': t.hard = Math.max(0, Math.round(v || 0)); break;
    case 'soft': t.soft = Math.max(0, Math.round(v || 0)); break;
    case 'step': t.step = Math.max(0, v || 0) / 100; break;
    case 'prate': t.pick.rate = Math.max(0, Math.min(100, v || 0)) / 100; break;
    case 'pcount': t.pick.count = Math.max(1, Math.round(v || 1)); break;
    case 'guar': t.pick.guar = +el.value; break;
    case 'resetUp': t.resetUp = el.checked; break;
  }
  ruleChanged(false);
});
$('eName').oninput = (e) => { const raw = editRaw(); if (!raw) return; raw.name = e.target.value.slice(0, 30) || '내 규칙'; ruleChanged(false); };
$('eMulti').onchange = (e) => { const raw = editRaw(); if (!raw) return; raw.multi = { g: +e.target.value }; ruleChanged(false); };
$('eSpark').oninput = (e) => { const raw = editRaw(); if (!raw) return; raw.spark = Math.max(0, Math.round(+e.target.value || 0)); ruleChanged(false); };
$('eAddTier').onclick = () => {
  const raw = editRaw(); if (!raw || raw.tiers.length >= 6) return;
  const lastT = raw.tiers[raw.tiers.length - 1];
  raw.tiers.splice(raw.tiers.length - 1, 0, { name: '새 등급', p: 0.1, hard: 0, soft: 0, step: 0, pick: { rate: 0, count: 1, guar: 0 } });
  lastT.name = lastT.name || '아래';
  if (raw.multi && raw.multi.g >= raw.tiers.length - 1) raw.multi.g = -1;
  ruleChanged(true);
};
$('eDelTier').onclick = () => {
  const raw = editRaw(); if (!raw || raw.tiers.length <= 2) return;
  raw.tiers.splice(raw.tiers.length - 2, 1);
  if (raw.multi && raw.multi.g >= raw.tiers.length - 1) raw.multi.g = -1;
  if (save.calc.k > raw.tiers.length - 2) save.calc.k = 0;
  ruleChanged(true);
};
$('eCopy').onclick = () => {
  const src = JSON.parse(JSON.stringify(G.normRule(rawRule(save.cur))));
  if (save.rules.length >= 30) { Syasi.toast('내 규칙은 30개까지 만들 수 있어요'); return; }
  const id = 'u' + Date.now().toString(36);
  const rule = { id, name: (rawRule(save.cur).name + ' (내 규칙)').slice(0, 30), tiers: src.tiers, multi: src.multi, spark: src.spark };
  save.rules.push(rule);
  setRule(id);
  Syasi.toast('내 규칙으로 복사했어요. 이제 고칠 수 있어요 ✏️');
};
$('eDelete').onclick = () => {
  if (isPreset(save.cur) || !confirm(`'${rawRule(save.cur).name}' 규칙을 지울까요? 이 규칙에서 뽑은 기록도 사라져요.`)) return;
  save.rules = save.rules.filter((x) => x.id !== save.cur);
  delete save.sim[save.cur];
  setRule(G.PRESETS[0].id);
};
function drawRateChart() {
  if ($('pRule').hidden) return;
  const r = RULE, tiers = r.tiers.slice(0, -1);
  let xMax = 10;
  tiers.forEach((t) => { const s = G.counterSize(t); xMax = Math.max(xMax, s > 1 ? s : 0, t.soft ? t.soft + 10 : 0); });
  xMax = Math.min(xMax, 2000);
  const series = tiers.map((t, i) => {
    const ys = new Float64Array(xMax + 1);
    for (let n = 1; n <= xMax; n++) ys[n] = G.rateAt(t, n);
    ys[0] = ys[1];
    return { color: tierColor(r, i), label: t.name, ys };
  });
  lineChart($('rateChart'), { series, dx: 1, xMax, yMax: 1, step: true, xFmt: (v) => n0(v), tipX: (v) => `${n0(Math.max(1, v))}번째`, tipY: pct, xLabel: '몇 번째', aria: '뽑기 번째에 따른 등급 확률' });
}
function drawRuleTable() {
  if ($('pRule').hidden) return;
  const r = RULE;
  if (G.checkRule(r).length) { $('eSumTbl').innerHTML = ''; return; }
  let h = '<thead><tr><th>등급</th><th>기본</th><th>실제 확률</th><th>평균</th><th>원하는 픽업 평균</th></tr></thead><tbody>';
  r.tiers.slice(0, -1).forEach((t, i) => {
    let mean = NaN, pm = null;
    try {
      const e = G.exact(r, { k: i, want: 'any', N: 1, eps: 1e-9, maxT: 20000 }); mean = G.stats(e.arrive[0]).mean;
      if (t.pick.rate > 0) { const e2 = G.exact(r, { k: i, want: 'pick', N: 1, eps: 1e-9, maxT: 20000 }); pm = G.stats(e2.arrive[0]).mean; }
    } catch (err) {}
    h += `<tr><td><span class="dot" style="background:${tierColor(r, i)}"></span>${esc(t.name)}</td><td>${pct(t.p)}</td><td>${mean > 0 ? pct(1 / mean) : '–'}</td><td>${mean > 0 ? n1(mean) + '번' : '–'}</td><td>${pm ? n1(pm) + '번' : '–'}</td></tr>`;
  });
  $('eSumTbl').innerHTML = h + '</tbody>';
}

// ───────── 탭 ─────────
function setTab(tab) {
  save.tab = tab; store();
  document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === tab));
  $('pCalc').hidden = tab !== 'calc'; $('pSim').hidden = tab !== 'sim'; $('pRule').hidden = tab !== 'rule';
  if (tab === 'calc') drawChart();
  if (tab === 'rule') drawEditor();
  if (tab !== 'sim') finishAnim();
}
$('tabs').onclick = (e) => { const b = e.target.closest('button'); if (b) setTab(b.dataset.tab); };

if (!allRules().some((r) => r.id === save.cur)) save.cur = G.PRESETS[0].id;
drawRulePick(); drawCalcForm(); drawSim(true);
setTab(['calc', 'sim', 'rule'].includes(save.tab) ? save.tab : 'calc');
scheduleCalc();
window.__gacha = { G, get RULE() { return RULE; }, get last() { return last; }, save };
