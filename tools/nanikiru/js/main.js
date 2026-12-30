import * as M from './mahjong.js';
import { tileSVG } from './tiles.js';

const $ = (id) => document.getElementById(id);
const KEY = 'nanikiru';
const save = Object.assign({ level: 'normal', mode: 'mix', st: {}, cur: null, tab: 'quiz' }, Syasi.get(KEY, {}));
const store = () => Syasi.set(KEY, save);

const shLabel = (s) => s < 0 ? '화료' : s === 0 ? '텐파이' : s + '샹텐';
const FORM = { normal: '', chiitoi: '치또이츠', kokushi: '국사무쌍' };
const tileBtn = (t, attrs = '') => `<button class="tile" type="button" data-t="${t}" aria-label="${M.tileName(t)}" ${attrs}>${tileSVG(t)}</button>`;
const tileImg = (t) => `<span class="tile" title="${M.tileName(t)}">${tileSVG(t)}</span>`;

// ── 결과 표 ──
function table(res, mine) {
  const top = res[0];
  const same = res.filter((r) => r.s === top.s), worse = res.filter((r) => r.s > top.s);
  const row = (r) => `<tr class="${r.best ? 'best' : ''} ${r.d === mine ? 'mine' : ''}">
    <td class="dt">${tileImg(r.d)}</td>
    <td class="sh">${r.best ? '★ ' : ''}${shLabel(r.s)}${FORM[r.form] ? `<div class="form">${FORM[r.form]}</div>` : ''}</td>
    <td><div class="uk">${r.tiles.map((u) => tileImg(u.t)).join('')}</div></td>
    <td class="num"><b>${r.total}</b>장<div class="form">${r.tiles.length}종</div></td></tr>`;
  let h = `<table class="rtable"><thead><tr><th>버림</th><th>샹텐</th><th>유효패</th><th class="num">장수</th></tr></thead><tbody>${same.map(row).join('')}</tbody></table>`;
  if (worse.length) {
    const w = worse.find((r) => r.d === mine);
    h += `<p class="more muted">샹텐이 늘어나는 버림패: ${worse.map((r) => M.tileName(r.d)).join(', ')}</p>`;
    if (w) h += `<table class="rtable"><tbody>${row(w)}</tbody></table>`;
  }
  return h;
}

// ── 문제 풀기 ──
let prob = null, answered = null;
function stat() {
  const k = save.level + ':' + save.mode;
  return (save.st[k] = save.st[k] || { n: 0, ok: 0, run: 0, best: 0 });
}
function drawStats() {
  const s = stat();
  $('stats').innerHTML = `<span>푼 문제 <b>${s.n}</b></span><span>정답률 <b>${s.n ? Math.round(s.ok / s.n * 100) : 0}%</b></span><span>연속 정답 <b>${s.run}</b></span><span>최고 연속 <b>${s.best}</b></span>`;
}
function newProblem(seed) {
  $('quiz').innerHTML = '<div class="empty">문제를 만드는 중…</div>';
  setTimeout(() => {
    for (let i = 0; i < 6 && !prob; i++) {
      prob = M.makeProblem(seed || (Math.random() * 2 ** 31) >>> 0, save.level, save.mode);
      if (!prob) seed = 0;
    }
    answered = null;
    save.cur = { seed: prob.seed, level: save.level, mode: save.mode };
    store();
    drawQuiz();
  }, 20);
}
function drawQuiz() {
  const p = prob, hand = p.hand;
  const sel = answered;
  const tiles = hand.slice(0, 13).map((t, i) => tileBtn(t, `data-i="${i}" ${sel !== null ? 'disabled' : ''}`)).join('')
    + '<span class="gap"></span>' + tileBtn(hand[13], `data-i="13" ${sel !== null ? 'disabled' : ''}`);
  let h = `<p class="q">무엇을 버릴까요?<small>${shLabel(p.shanten)} · ${M.LEVELS[p.level].name}</small></p>
    <div class="hand" id="qhand">${tiles}</div>
    <div class="hand-label"><span>손패</span><span>쯔모 ↑</span></div>`;
  if (sel !== null) {
    const r = p.res.find((x) => x.d === sel.t), top = p.res[0];
    const bests = p.res.filter((x) => x.best).map((x) => M.tileName(x.d)).join(' 또는 ');
    let cls, title, why;
    if (r.best) { cls = 'ok'; title = `정답! ${M.tileName(r.d)} 버림`; why = `${shLabel(r.s)}, 유효패 ${r.tiles.length}종 ${r.total}장으로 가장 넓어요.`; }
    else if (r.s === top.s && top.total - r.total <= 2) { cls = 'near'; title = `아까워요. 정답은 ${bests}`; why = `${M.tileName(r.d)}도 ${shLabel(r.s)}이지만 유효패가 ${top.total - r.total}장 적어요 (${r.total}장 → ${top.total}장).`; }
    else if (r.s > top.s) { cls = 'bad'; title = `아쉬워요. 정답은 ${bests}`; why = `${M.tileName(r.d)}를 버리면 ${shLabel(r.s)}으로 한 걸음 멀어져요. 먼저 샹텐 수가 그대로인 패 중에서 골라요.`; }
    else { cls = 'bad'; title = `아쉬워요. 정답은 ${bests}`; why = `둘 다 ${shLabel(r.s)}이지만 유효패가 ${r.total}장 → ${top.total}장으로 차이가 나요.`; }
    if (FORM[top.form] && r.best) why += ` (${FORM[top.form]} 기준)`;
    h += `<div class="verdict ${cls}">${title}<p>${why}</p></div>
      ${table(p.res, sel.t)}
      <div class="row"><button class="btn" id="next" type="button" style="flex:1">다음 문제 ▶</button><button class="btn ghost" id="toAna" type="button">분석기로 보기</button></div>`;
  }
  $('quiz').innerHTML = h;
  if (sel !== null) {
    const btns = $('qhand').querySelectorAll('.tile');
    btns.forEach((b) => {
      const t = +b.dataset.t;
      if (+b.dataset.i === sel.i) b.classList.add('pick');
      else if (p.res.find((x) => x.d === t).best) b.classList.add('good');
    });
    $('next').onclick = () => { prob = null; newProblem(); };
    $('next').focus({ preventScroll: true });
    $('toAna').onclick = () => { ana = p.hand.slice(); setTab('ana'); };
  }
}
$('quiz').addEventListener('click', (e) => {
  const b = e.target.closest('#qhand .tile');
  if (!b || answered !== null || !prob) return;
  const t = +b.dataset.t, r = prob.res.find((x) => x.d === t), s = stat();
  answered = { t, i: +b.dataset.i };
  s.n++;
  if (r.best) { s.ok++; s.run++; s.best = Math.max(s.best, s.run); } else s.run = 0;
  save.cur = null; store();
  drawStats(); drawQuiz();
});

function seg(id, key, opts) {
  const el = $(id);
  el.innerHTML = Object.entries(opts).map(([k, v]) => `<button type="button" data-k="${k}" aria-pressed="${save[key] === k}">${v.name}</button>`).join('');
  el.onclick = (e) => {
    const b = e.target.closest('button'); if (!b || save[key] === b.dataset.k) return;
    save[key] = b.dataset.k; store();
    el.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    drawStats(); prob = null; newProblem();
  };
}

// ── 손패 분석기 ──
let ana = [];
function drawAna() {
  const c = M.counts(ana);
  $('palette').innerHTML = Array.from({ length: 34 }, (_, t) => tileBtn(t, `${c[t] >= 4 || ana.length >= 14 ? 'disabled' : ''}`).replace('</button>', c[t] ? `<span class="cnt">${c[t]}</span></button>` : '</button>')).join('');
  const sorted = ana.slice().sort((a, b) => a - b);
  $('ahand').innerHTML = ana.length ? `<div class="hand analyze">${sorted.map((t) => tileBtn(t)).join('')}</div><div class="hand-label"><span>${ana.length}장 · 패를 누르면 빼요</span></div>` : '<div class="empty">아래에서 패를 골라 13장이나 14장을 만들어요</div>';
  if (document.activeElement !== $('nota')) $('nota').value = M.stringify(ana);
  let out = '';
  if (ana.length === 14) {
    const res = M.analyze(ana), sh = M.shanten(M.counts(ana));
    out = sh.s < 0 ? '<div class="verdict ok">화료 모양이에요! 🎉</div>' : `<p class="q">버림패별 결과<small>지금 ${shLabel(sh.s)}</small></p>${table(res, -1)}`;
  } else if (ana.length === 13) {
    const cc = M.counts(ana), u = M.ukeire(cc, cc), sh = M.shanten(cc);
    out = `<p class="q">${shLabel(u.base)}${FORM[sh.form] ? `<small>${FORM[sh.form]}</small>` : ''}</p>
      ${u.base >= 0 ? `<p class="muted" style="margin:4px 0 8px">${u.base === 0 ? '기다리는 패' : '유효패'} ${u.tiles.length}종 <b>${u.total}장</b></p><div class="uk" style="--w:26px">${u.tiles.map((x) => `<span title="${M.tileName(x.t)} ${x.left}장">${tileImg(x.t)}</span>`).join('')}</div>` : ''}`;
  } else if (ana.length) out = `<p class="muted">13장(유효패) 또는 14장(무엇을 버릴지)일 때 계산해요. 지금 ${ana.length}장.</p>`;
  $('aout').innerHTML = out;
}
$('palette').addEventListener('click', (e) => { const b = e.target.closest('.tile'); if (!b || b.disabled) return; ana.push(+b.dataset.t); drawAna(); });
$('ahand').addEventListener('click', (e) => { const b = e.target.closest('.tile'); if (!b) return; ana.splice(ana.indexOf(+b.dataset.t), 1); drawAna(); });
$('clear').onclick = () => { ana = []; drawAna(); };
$('rand').onclick = () => { const wall = []; for (let t = 0; t < 34; t++) for (let k = 0; k < 4; k++) wall.push(t); ana = Syasi.shuffle(wall).slice(0, 14); drawAna(); };
function readNota() {
  try {
    const t = M.parse($('nota').value), c = M.counts(t);
    if (t.length > 14) throw new Error('14장까지만 넣을 수 있어요');
    if (c.some((x) => x > 4)) throw new Error('같은 패는 4장까지예요');
    ana = t; drawAna();
  } catch (err) { Syasi.toast(err.message); }
}
$('notaGo').onclick = readNota;
$('nota').addEventListener('keydown', (e) => { if (e.key === 'Enter') readNota(); });

// ── 탭 ──
function setTab(tab) {
  save.tab = tab; store();
  document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === tab));
  $('pQuiz').hidden = tab !== 'quiz'; $('pAna').hidden = tab !== 'ana';
  if (tab === 'ana') drawAna();
}
$('tabs').onclick = (e) => { const b = e.target.closest('button'); if (b) setTab(b.dataset.tab); };

seg('lvl', 'level', M.LEVELS);
seg('mode', 'mode', M.MODES);
drawStats();
setTab(save.tab);
const cur = save.cur;
if (cur && cur.level === save.level && cur.mode === save.mode) newProblem(cur.seed); else newProblem();
window.__nk = { M, get prob() { return prob; } };
