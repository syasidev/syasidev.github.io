import { Session, mergeStat, weakKeys } from './engine.js';
import { keys, compose, isHangul } from './hangul.js';
import * as D from './drill.js';
import { buildKeyboard, highlight, heat } from './keyboard.js';
import { lineChart } from './chart.js';
import { PALETTES, drawChibi } from '../../../assets/kemo/char.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'typing';
const save = Object.assign({
  lang: 'ko', mode: 'drill', tab: 'play', kb: true, strict: false, friend: 'random',
  wordN: 30, shortKind: 'mix', shortN: 10,
  hist: [], best: {}, stage: { ko: {}, en: {} }, story: { ko: {}, en: {} }, keys: { ko: {}, en: {} }
}, Syasi.get(KEY, {}));
for (const k of ['stage', 'story', 'keys']) save[k] = Object.assign({ ko: {}, en: {} }, save[k]);
const store = () => Syasi.set(KEY, save);

// ── 친구 (friends/js/main.js와 같은 색) ──
const FRIENDS = [
  { id: 'miyu', name: '미유', ch: PALETTES.cat, cheer: ['일단 해 보자냥!', '좋아, 그 기세다냥!', '쿠키 하나 줄게냥!'] },
  { id: 'koko', name: '코코', ch: PALETTES.fox, cheer: ['빨리 치는 꾀? 그런 건 없어!', '오, 제법인데?', '지는 건 싫다고!'] },
  { id: 'ru', name: '루', ch: PALETTES.wolf, cheer: ['…괜찮아. 천천히.', '좋아.', '…잘하고 있어.'] },
  { id: 'bori', name: '보리', ch: PALETTES.bear, cheer: ['천천히 해도 괜찮아~', '음~ 좋은 소리야~', '꿀처럼 부드럽게~'] },
  { id: 'toto', name: '토토', ch: PALETTES.rabbit, cheer: ['손목 아프면 바로 말해 줘!', '자세 좋아요!', '어깨 힘 빼고!'] },
  { id: 'kongi', name: '콩이', ch: PALETTES.dog, cheer: ['멍! 누가 더 빠른지 경주야!', '우와 빠르다!', '멍멍! 최고!'] },
  { id: 'momo', name: '모모', ch: PALETTES.hamster, cheer: ['다 치면 간식 먹자!', '냠… 아니 잘한다!', '배고파도 힘내!'] },
  { id: 'poko', name: '포코', ch: PALETTES.tanuki, cheer: ['이번엔 진짜 성공이야!', '둔갑보다 쉽네!', '좋아, 한 줄 더!'] },
  { id: 'nabi', name: '나비', ch: { animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' }, cheer: ['쉿… 키 소리가 고와.', '타닥타닥, 좋은 소리.', '귀 기울이면 리듬이 들려.'] },
  { id: 'ari', name: '아리', ch: { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' }, cheer: ['후훗, 아직 멀었단다.', '어머, 제법이네?', '조금은 인정해 줄게.'] }
];
const friendOf = (id) => FRIENDS.find((f) => f.id === id) || FRIENDS[0];
const MODE_NAME = { drill: '자리 연습', word: '낱말 연습', short: '짧은 글', long: '긴 글', weak: '약한 키 연습' };
const LANG_NAME = { ko: '한글', en: '영어' };

// ── 작은 도구 ──
function seg(el, value, on) {
  el.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === String(value))));
  el.onclick = (e) => { const b = e.target.closest('button[data-v]'); if (b) on(b.dataset.v); };
}
const mmss = (ms) => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const pct = (a) => Math.round(a * 1000) / 10 + '%';
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const keyLabel = (k) => (k === ' ' ? '띄어쓰기' : k);
function show(which) {
  for (const [id, w] of [['pSetup', 'setup'], ['pPlay', 'play'], ['pResult', 'result'], ['pRec', 'rec']]) $(id).hidden = which !== w;
  $('tabs').hidden = which === 'play';
  $('help').hidden = which === 'play' || which === 'result';
  $('head').classList.toggle('compact', which === 'play');
  document.body.classList.toggle('typing', which === 'play');
}

// ── 탭 ──
function setTab(t) {
  save.tab = t; store();
  $('tabs').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === t)));
  if (t === 'rec') { show('rec'); drawRecords(); } else { show('setup'); drawSetup(); }
}
$('tabs').onclick = (e) => { const b = e.target.closest('button[data-tab]'); if (b) setTab(b.dataset.tab); };

// ── 고르기 화면 ──
function drawSetup() {
  seg($('lang'), save.lang, (v) => { save.lang = v; store(); drawSetup(); });
  seg($('mode'), save.mode, (v) => { save.mode = v; store(); drawSetup(); });
  const L = save.lang, P = $('modePanel');
  if (save.mode === 'drill') {
    const st = save.stage[L];
    let next = D.STAGES[L].findIndex((_, i) => !(st[i] && st[i].a >= 0.9));
    if (next < 0) next = D.STAGES[L].length - 1;
    P.innerHTML = `<p class="muted small">손가락 자리를 익혀요. 앞 줄은 낱자, 뒤 줄은 배운 키로만 된 낱말이에요. 정확도 90% 넘게 끝내면 ✓.</p>
      <div class="stages">${D.STAGES[L].map((s, i) => {
        const b = st[i];
        return `<button class="stagebtn ${b && b.a >= 0.9 ? 'done' : ''} ${i === next ? 'next' : ''}" type="button" data-i="${i}">
          <span class="sn">${i + 1}</span><span class="sname">${esc(s.name)}<small>${esc(s.new ? [...s.new].slice(0, 9).join(' ') : '배운 키 모두')}</small></span>
          <span class="sres">${b ? `${b.a >= 0.9 ? '✓ ' : ''}${b.c}타<small>${pct(b.a)}</small>` : ''}</span></button>`;
      }).join('')}</div>`;
    P.querySelectorAll('.stagebtn').forEach((b) => (b.onclick = () => {
      const i = +b.dataset.i;
      start({ lines: D.drillLines(L, i), mode: 'drill', title: `자리 연습 ${i + 1} · ${D.STAGES[L][i].name}`, id: String(i) });
    }));
  } else if (save.mode === 'word') {
    P.innerHTML = `<p class="muted small">낱말을 하나씩 치고 띄어쓰기로 넘어가요.</p>
      <div class="row"><div class="segmented grow" id="wN">${[20, 30, 50].map((n) => `<button type="button" data-v="${n}">${n}개</button>`).join('')}</div>
      <button class="btn" id="go" type="button">시작</button></div>`;
    seg($('wN'), save.wordN, (v) => { save.wordN = +v; store(); drawSetup(); });
    $('go').onclick = () => start({ lines: D.wordLines(L, save.wordN), mode: 'word', title: `낱말 연습 ${save.wordN}개` });
  } else if (save.mode === 'short') {
    const b = save.best[L + ':short'];
    P.innerHTML = `<p class="muted small">속담과 짧은 글을 한 줄씩 쳐요.${b ? ` 최고 <b>${b.c}타</b> (${pct(b.a)})` : ''}</p>
      <div class="segmented" id="sK"><button type="button" data-v="mix">섞어서</button><button type="button" data-v="proverb">속담</button><button type="button" data-v="sentence">짧은 글</button></div>
      <div class="row"><div class="segmented grow" id="sN">${[5, 10, 20].map((n) => `<button type="button" data-v="${n}">${n}줄</button>`).join('')}</div>
      <button class="btn" id="go" type="button">시작</button></div>`;
    seg($('sK'), save.shortKind, (v) => { save.shortKind = v; store(); drawSetup(); });
    seg($('sN'), save.shortN, (v) => { save.shortN = +v; store(); drawSetup(); });
    $('go').onclick = () => start({ lines: D.shortLines(L, save.shortKind, save.shortN), mode: 'short', title: `짧은 글 ${save.shortN}줄` });
  } else {
    P.innerHTML = `<p class="muted small">케모미미 친구들의 짧은 이야기를 처음부터 끝까지 쳐요.</p>
      <div class="stories">${D.stories(L).map((s) => {
        const b = save.story[L][s.id];
        return `<button class="storybtn" type="button" data-id="${s.id}"><canvas width="96" height="96" data-who="${s.who}"></canvas>
          <span class="sname">${esc(s.title)}<small>${s.lines.length}줄 · ${s.lines.reduce((a, l) => a + keys(l).length, 0)}타</small></span>
          <span class="sres">${b ? `${b.c}타<small>${pct(b.a)}</small>` : ''}</span></button>`;
      }).join('')}</div>`;
    P.querySelectorAll('canvas[data-who]').forEach((c) => {
      const ctx = c.getContext('2d');
      drawChibi(ctx, friendOf(c.dataset.who).ch, 48, 90, 80, {});
    });
    P.querySelectorAll('.storybtn').forEach((b) => (b.onclick = () => {
      const s = D.stories(L).find((x) => x.id === b.dataset.id);
      start({ lines: s.lines, mode: 'long', title: s.title, id: s.id, who: s.who });
    }));
  }
  // 설정
  $('optKb').checked = save.kb; $('optKb').onchange = (e) => { save.kb = e.target.checked; store(); };
  $('optStrict').checked = save.strict; $('optStrict').onchange = (e) => { save.strict = e.target.checked; store(); };
  $('optFriend').innerHTML = '<option value="random">무작위</option>' + FRIENDS.map((f) => `<option value="${f.id}">${f.name}</option>`).join('');
  $('optFriend').value = save.friend; $('optFriend').onchange = (e) => { save.friend = e.target.value; store(); };
  // 약한 키 (쌓인 기록)
  const weak = weakKeys(save.keys[L], 8, 5);
  $('weakBox').innerHTML = weak.length
    ? `<div class="weakline"><span>지금까지 약한 키: ${weak.map((w) => `<b class="kchip">${esc(keyLabel(w.k))}</b>`).join(' ')}</span><button class="btn small" id="weakGo" type="button">약한 키 연습</button></div>`
    : '';
  if (weak.length) $('weakGo').onclick = () => startWeak(weak);
}
function startWeak(weak) {
  start({ lines: D.weakDrill(save.lang, weak), mode: 'weak', title: '약한 키 연습 · ' + weak.map((w) => keyLabel(w.k)).join(' ') });
}

// ── 치기 ──
let latinUntil = 0;
let S = null, cfg = null, composing = false, pendingNext = false, lastAdvance = 0, friend = null, lastOut = 0;
const inp = $('inp');
let msg = { text: '', until: 0 }, bounce = 0, streak = 0, mile = 0, prevErrors = 0, prevCorrect = 0;

function start(c) {
  cfg = Object.assign({ lang: save.lang }, c);
  S = new Session({ lines: cfg.lines, lang: cfg.lang, mode: cfg.mode, title: cfg.title, id: cfg.id || '' });
  friend = cfg.who ? friendOf(cfg.who) : save.friend === 'random' ? FRIENDS[Math.floor(Math.random() * FRIENDS.length)] : friendOf(save.friend);
  streak = 0; mile = 0; prevErrors = 0; prevCorrect = 0;
  say(friend.cheer[0], 4000);
  $('pTitle').textContent = cfg.title;
  $('kb').hidden = !save.kb;
  if (save.kb) buildKeyboard($('kb'), cfg.lang);
  inp.value = '';
  latinUntil = 0;
  inp.lang = cfg.lang;
  inp.placeholder = cfg.lang === 'ko' ? '여기에 치세요 (한글)' : 'Type here (English)';
  show('play');
  render();
  setTimeout(() => inp.focus(), 50);
  loop();
}
function say(text, ms = 2200) { msg = { text, until: performance.now() + ms }; $('bubble').textContent = text; $('bubble').classList.add('on'); }

function render() {
  if (!S) return;
  // 목표 글
  const st = S.charStates();
  const chars = [...S.text];
  const cur = chars.map((c, i) => `<span class="c ${st[i]}${c === ' ' ? ' sp' : ''}">${c === ' ' ? ' ' : esc(c)}</span>`).join('');
  let h = '';
  if (cfg.mode === 'word') {
    const rest = S.lines.slice(S.idx + 1, S.idx + 6);
    h = `<div class="tline cur word">${cur}</div><div class="queue">${rest.map((w) => `<span>${esc(w)}</span>`).join('')}</div>`;
  } else {
    const prev = S.idx > 0 ? `<div class="tline prev">${esc(S.lines[S.idx - 1])}</div>` : '';
    const nx = S.lines.slice(S.idx + 1, S.idx + 3).map((l) => `<div class="tline after">${esc(l)}</div>`).join('');
    h = prev + `<div class="tline cur">${cur}</div>` + nx;
  }
  $('target').innerHTML = h;
  // 숫자
  $('lvCpm').textContent = S.cpm() + (cfg.lang === 'en' ? '' : '');
  $('lvAcc').textContent = Math.round(S.acc() * 100) + '%';
  $('lvTime').textContent = mmss(S.ms);
  $('lvLine').textContent = `${S.idx + 1}/${S.lines.length}`;
  $('lvBar').style.width = (S.progress() * 100).toFixed(1) + '%';
  // 다음 키
  const nk = S.nextKey();
  let hint = save.kb ? highlight($('kb'), nk) : (nk === 'BS' ? '틀린 곳을 지워요 (⌫)' : nk === 'ENTER' ? '줄 끝! Enter나 띄어쓰기로 다음 줄' : '');
  const v = inp.value;
  if (cfg.lang === 'ko' && (/[a-zA-Z]/.test(v) || performance.now() < latinUntil)) hint = '⌨️ 영어 자판 상태예요 — 그대로 쳐도 한글로 바꿔 줄게요 (한/영 키로 바꾸면 더 편해요)';
  if (cfg.lang === 'en' && [...v].some(isHangul)) hint = '⌨️ 한글 자판 상태예요 — 한/영 키를 눌러 영어로 바꿔 주세요';
  $('hint').textContent = hint;
  $('hint').classList.toggle('bad', nk === 'BS');
  $('nextBtn').disabled = !canGo();
}
const canGo = () => S && S.canFinish() && (!save.strict || S.firstError() < 0);

function onInput() {
  if (!S || S.done) return;
  let v = inp.value;
  // 한글 연습인데 영문 글자가 섞이면 (한/영 안 바꿈) 두벌식으로 바꿔 보여 줌. 조합 중이 아닐 때만 고침
  if (!composing && cfg.lang === 'ko' && /[a-zA-Z]/.test(v)) {
    const nv = compose(keys(v, 'ko'));
    if (nv !== v) { inp.value = v = nv; latinUntil = performance.now() + 5000; }
  }
  const r = S.input(v, performance.now());
  reactions();
  if (r.advance) {
    if (save.strict && S.firstError() >= 0) {
      inp.value = v.replace(/ $/, '');
      S.input(inp.value, performance.now());
      nudge('틀린 곳을 고쳐야 넘어가요');
    } else { advance(); return; }
  }
  // 낱말 연습: 마지막 낱말을 다 맞게 치면 바로 끝
  if (S.idx === S.lines.length - 1 && S.perfect() && !composing && cfg.mode !== 'drill') { advance(); return; }
  render();
}
function reactions() {
  const e = S.errors, c = S.correct();
  if (e > prevErrors) { streak = 0; mile = 0; if (Math.random() < 0.35) say(['괜찮아, 천천히!', '앗, 한 번 더!', '지우고 다시!'][Math.floor(Math.random() * 3)], 1500); }
  else if (c > prevCorrect) {
    streak += c - prevCorrect;
    if (Math.floor(streak / 40) > mile) { mile = Math.floor(streak / 40); say(`${mile * 40}타 연속 정확!`); bounce = 1; }
  }
  prevErrors = e; prevCorrect = c;
}
function nudge(text) {
  $('form').classList.remove('shake'); void $('form').offsetWidth; $('form').classList.add('shake');
  if (text) Syasi.toast(text);
}
function advance() {
  if (!S) return;
  const now = performance.now();
  if (now - lastAdvance < 250) return;
  lastAdvance = now;
  const more = S.next();
  inp.value = '';
  bounce = 1;
  if (!more) { finish(); return; }
  if (S.idx % 3 === 0) say(friend.cheer[1 + Math.floor(Math.random() * (friend.cheer.length - 1))]);
  render();
}
inp.addEventListener('compositionstart', () => { composing = true; });
inp.addEventListener('compositionend', () => {
  composing = false;
  setTimeout(() => {
    onInput();
    if (pendingNext) { pendingNext = false; tryNext(); }
  }, 0);
});
inp.addEventListener('input', onInput);
inp.addEventListener('paste', (e) => { e.preventDefault(); Syasi.toast('붙여 넣기는 안 돼요 ✋'); });
inp.addEventListener('drop', (e) => e.preventDefault());
function tryNext() {
  if (!S) return;
  if (canGo()) advance();
  else if (performance.now() - lastAdvance > 400) nudge(S.canFinish() ? '틀린 곳을 고쳐야 넘어가요' : '줄을 끝까지 쳐 주세요');
}
$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  if (composing || e.isComposing) { pendingNext = true; return; }
  tryNext();
  inp.focus();
});
$('target').addEventListener('click', () => inp.focus());
$('quit').onclick = () => {
  if (S && S.typed > 20 && !confirm('연습을 그만할까요? 이번 기록은 남지 않아요.')) return;
  S = null; setTab('play');
};
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && S && !$('pPlay').hidden) $('quit').click();
  if (e.key === 'Enter' && !$('pResult').hidden && !e.isComposing && performance.now() - resultAt > 1500) { const b = $('again'); if (b) { e.preventDefault(); b.click(); } }
});
// 시간 표시 (쉬는 동안은 안 감)
setInterval(() => { if (S && !S.done && !$('pPlay').hidden) $('lvTime').textContent = mmss(S.ms); }, 500);

// 친구 그림
const cv = $('chibi'), cx = cv.getContext('2d');
let raf = 0;
function loop() {
  cancelAnimationFrame(raf);
  const tick = (t) => {
    if ($('pPlay').hidden || !S) return;
    raf = requestAnimationFrame(tick);
    if (t - lastOut < 33) return;
    lastOut = t;
    cx.clearRect(0, 0, 160, 160);
    bounce = Math.max(0, bounce - 0.06);
    const hop = Math.sin(bounce * Math.PI) * 14;
    drawChibi(cx, friend.ch, 80, 154 - hop, 132, { t: t / 1000, walk: bounce > 0.2, hurt: S.nextKey() === 'BS' });
    if (msg.text && t > msg.until) { msg.text = ''; $('bubble').classList.remove('on'); }
  };
  raf = requestAnimationFrame(tick);
}

// ── 결과 ──
function finish() {
  const r = S.result();
  const L = r.lang, t = Date.now();
  // 기록
  save.hist.push({ t, d: today(), l: L, m: r.mode, c: r.cpm, a: Math.round(r.acc * 1000) / 1000, s: Math.round(r.ms / 1000), k: r.correct, n: r.title });
  if (save.hist.length > 500) save.hist.splice(0, save.hist.length - 500);
  mergeStat(save.keys[L], r.keyStat);
  const bk = L + ':' + r.mode;
  const valid = r.correct >= 30;
  const old = save.best[bk];
  const newBest = valid && (!old || r.cpm > old.c);
  if (newBest) save.best[bk] = { c: r.cpm, a: r.acc, t };
  if (r.mode === 'drill') {
    const o = save.stage[L][r.id];
    if (!o || r.acc > o.a || (r.acc === o.a && r.cpm > o.c)) save.stage[L][r.id] = { c: r.cpm, a: Math.round(r.acc * 1000) / 1000 };
  }
  if (r.mode === 'long') {
    const o = save.story[L][r.id];
    if (!o || r.cpm > o.c) save.story[L][r.id] = { c: r.cpm, a: Math.round(r.acc * 1000) / 1000 };
  }
  // 순위용 최고 기록: 한글 짧은 글·긴 글, 60타 넘게, 정확도 85% 넘게
  let rankBest = false;
  if (L === 'ko' && (r.mode === 'short' || r.mode === 'long') && r.correct >= 60 && r.acc >= 0.85) {
    const prev = +Syasi.get('typing-best', 0) || 0;
    if (r.cpm > prev) { Syasi.set('typing-best', Math.min(r.cpm, 3000)); rankBest = true; }
  }
  store();
  drawResult(r, { newBest, rankBest, old });
  S = null;
}

function grade(cpm, lang) {
  const T = lang === 'ko' ? [[600, '번개 손 ⚡'], [450, '아주 빨라요'], [300, '빠른 편이에요'], [200, '보통이에요'], [100, '익히는 중'], [0, '첫걸음']]
    : [[400, 'Lightning ⚡'], [300, '아주 빨라요'], [200, '빠른 편이에요'], [130, '보통이에요'], [70, '익히는 중'], [0, '첫걸음']];
  return T.find(([n]) => cpm >= n)[1];
}

let resultAt = 0;
function drawResult(r, { newBest, rankBest, old }) {
  show('result');
  resultAt = performance.now();
  const f = friend;
  const words = r.acc >= 0.97 ? f.cheer[1] : r.acc >= 0.9 ? f.cheer[2] : f.cheer[0];
  const bars = r.lines.length > 1 ? `<div class="lbars" title="줄마다 타수">${(() => {
    const mx = Math.max(1, ...r.lines.map((l) => l.cpm));
    return r.lines.map((l, i) => `<i style="height:${Math.max(4, l.cpm / mx * 100)}%" title="${i + 1}줄: ${l.cpm}타 · ${pct(l.acc)}"></i>`).join('');
  })()}</div><p class="muted tiny">줄마다 타수 (막대에 손가락이나 마우스를 대 보세요)</p>` : '';
  const wrong = r.wrong.slice(0, 8);
  const weak = r.weak;
  $('result').innerHTML = `
    <div class="rhead"><canvas id="rChibi" width="120" height="120"></canvas>
      <div><p class="rtitle">${esc(r.title)}</p><p class="rsay">“${esc(words)}”</p>
      ${newBest ? `<p class="badge">🏆 ${LANG_NAME[r.lang]} ${MODE_NAME[r.mode]} 새 최고 기록!${old ? ` (전 ${old.c}타)` : ''}</p>` : ''}
      ${rankBest ? `<p class="badge gold">🏅 홈 화면 순위에 올라갈 최고 타수예요</p>` : ''}</div></div>
    <div class="stats big">
      <div class="stat"><div class="label">타수</div><div class="value">${r.cpm}<small>타</small></div><div class="label">${grade(r.cpm, r.lang)}${r.lang === 'en' ? ` · ${r.wpm} WPM` : ''}</div></div>
      <div class="stat"><div class="label">정확도</div><div class="value">${pct(r.acc)}</div><div class="label">틀린 키 ${r.errors}개</div></div>
      <div class="stat"><div class="label">시간</div><div class="value">${mmss(r.ms)}</div><div class="label">맞게 친 ${r.lang === 'ko' ? '자모' : '글자'} ${r.correct}개</div></div>
    </div>
    ${bars}
    <div>
      <h3 class="sub">틀린 ${r.lang === 'ko' ? '자모' : '글자'} 순위</h3>
      ${wrong.length ? `<ol class="wrong">${wrong.map((w) => `<li><b class="kchip">${esc(keyLabel(w.exp))}</b> 자리에 ${w.got.slice(0, 3).map(([g, n]) => `<b class="kchip bad">${esc(keyLabel(g))}</b>${n > 1 ? `×${n}` : ''}`).join(' ')}<span class="muted"> · ${w.n}번</span></li>`).join('')}</ol>` : '<p class="muted">하나도 안 틀렸어요! 완벽해요 ✨</p>'}
    </div>
    ${weak.length ? `<div class="weakline"><span>약한 키: ${weak.map((w) => `<b class="kchip">${esc(keyLabel(w.k))}</b><small class="muted">${Math.round(w.rate * 100)}%</small>`).join(' ')}</span><button class="btn small" id="rWeakGo" type="button">약한 키 연습</button></div>` : ''}
    <div class="row">
      <button class="btn" id="again" type="button">한 번 더</button>
      ${r.mode === 'long' ? '<button class="btn ghost" id="nextStory" type="button">다음 이야기</button>' : ''}
      ${r.mode === 'drill' && +r.id < D.STAGES[r.lang].length - 1 ? '<button class="btn ghost" id="nextStage" type="button">다음 단계</button>' : ''}
      <button class="btn ghost" id="back" type="button">고르기로</button>
    </div>`;
  drawChibi($('rChibi').getContext('2d'), f.ch, 60, 112, 96, { t: 0 });
  const redo = cfg;
  $('again').onclick = () => {
    const c = Object.assign({}, redo);
    if (c.mode === 'drill') c.lines = D.drillLines(c.lang, +c.id);
    else if (c.mode === 'word') c.lines = D.wordLines(c.lang, save.wordN);
    else if (c.mode === 'short') c.lines = D.shortLines(c.lang, save.shortKind, save.shortN);
    else if (c.mode === 'weak') c.lines = D.weakDrill(c.lang, weak.length ? weak : weakKeys(save.keys[c.lang], 8, 5));
    start(c);
  };
  if ($('nextStory')) $('nextStory').onclick = () => {
    const list = D.stories(redo.lang);
    const s = list[(list.findIndex((x) => x.id === redo.id) + 1) % list.length];
    start({ lang: redo.lang, lines: s.lines, mode: 'long', title: s.title, id: s.id, who: s.who });
  };
  if ($('nextStage')) $('nextStage').onclick = () => {
    const i = +redo.id + 1;
    start({ lang: redo.lang, lines: D.drillLines(redo.lang, i), mode: 'drill', title: `자리 연습 ${i + 1} · ${D.STAGES[redo.lang][i].name}`, id: String(i) });
  };
  if ($('rWeakGo')) $('rWeakGo').onclick = () => { save.lang = redo.lang; startWeak(weak); };
  $('back').onclick = () => setTab('play');
  $('result').scrollIntoView({ block: 'start' });
  window.scrollTo(0, 0);
}

// ── 기록 ──
let recLang = save.lang;
function drawRecords() {
  seg($('rLang'), recLang, (v) => { recLang = v; drawRecords(); });
  const H = save.hist.filter((h) => h.l === recLang);
  const totalMs = H.reduce((a, h) => a + h.s, 0) * 1000;
  const days = new Set(H.map((h) => h.d)).size;
  const best = H.reduce((m, h) => Math.max(m, h.c), 0);
  $('rSum').innerHTML = `<div class="stats">
    <div class="stat"><div class="label">연습</div><div class="value">${H.length}<small>번</small></div></div>
    <div class="stat"><div class="label">연습한 날</div><div class="value">${days}<small>일</small></div></div>
    <div class="stat"><div class="label">모두 합친 시간</div><div class="value">${mmss(totalMs)}</div></div>
    <div class="stat"><div class="label">최고 타수</div><div class="value">${best}<small>타</small></div></div></div>`;
  // 날짜별 (최근 30일 중 연습한 날)
  const byDay = {};
  for (const h of H) (byDay[h.d] = byDay[h.d] || []).push(h);
  const ds = Object.keys(byDay).sort().slice(-30);
  const md = (d) => d.slice(5).replace('-', '/');
  lineChart($('cCpm'), ds.map((d) => {
    const c = Math.max(...byDay[d].map((h) => h.c));
    return { x: md(d), y: c, tip: `<b>${d}</b><br>최고 ${c}타 · ${byDay[d].length}번 연습` };
  }), { unit: '타수', fmt: (v) => Math.round(v) });
  lineChart($('cAcc'), ds.map((d) => {
    const L = byDay[d], a = L.reduce((s, h) => s + h.a * h.k, 0) / Math.max(1, L.reduce((s, h) => s + h.k, 0));
    return { x: md(d), y: Math.round(a * 1000) / 10, tip: `<b>${d}</b><br>평균 정확도 ${Math.round(a * 1000) / 10}%` };
  }), { unit: '정확도', max: 100, fmt: (v) => Math.round(v) + '%' });
  // 연습별 최고
  const rows = ['drill', 'word', 'short', 'long', 'weak'].map((m) => {
    const b = save.best[recLang + ':' + m];
    return `<tr><td>${MODE_NAME[m]}</td><td class="num">${b ? `<b>${b.c}</b>타` : '—'}</td><td class="num">${b ? pct(b.a) : ''}</td><td class="num muted">${b ? new Date(b.t).toLocaleDateString('ko-KR') : ''}</td></tr>`;
  }).join('');
  const rank = recLang === 'ko' ? `<p class="muted tiny">홈 화면 순위에는 한글 짧은 글·긴 글의 최고 타수가 올라가요 (60타 넘게 치고 정확도 85% 넘게). 지금: <b>${Syasi.get('typing-best', 0) || 0}타</b></p>` : '';
  $('rBest').innerHTML = `<table class="rtable"><thead><tr><th>연습</th><th class="num">타수</th><th class="num">정확도</th><th class="num">날짜</th></tr></thead><tbody>${rows}</tbody></table>${rank}`;
  // 약한 키 지도
  buildKeyboard($('rKb'), recLang);
  heat($('rKb'), save.keys[recLang]);
  const weak = weakKeys(save.keys[recLang], 8, 8);
  $('rWeak').innerHTML = weak.length
    ? `<div class="weakline"><span>${weak.map((w) => `<b class="kchip">${esc(keyLabel(w.k))}</b><small class="muted">${Math.round(w.rate * 100)}%</small>`).join(' ')}</span><button class="btn small" id="rwGo" type="button">약한 키 연습</button></div>`
    : '<p class="muted">아직 약한 키를 알 만큼 치지 않았어요.</p>';
  if (weak.length) $('rwGo').onclick = () => { save.lang = recLang; startWeak(weak.slice(0, 5)); };
  // 최근
  const recent = H.slice(-20).reverse();
  $('rList').innerHTML = recent.length ? `<table class="rtable"><thead><tr><th>날짜</th><th>연습</th><th class="num">타수</th><th class="num">정확도</th></tr></thead><tbody>${recent.map((h) =>
    `<tr><td class="muted nowrap">${h.d.slice(5).replace('-', '/')}</td><td>${esc(h.n || MODE_NAME[h.m])}</td><td class="num"><b>${h.c}</b></td><td class="num">${pct(h.a)}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">아직 기록이 없어요</div>';
  $('reset').onclick = () => {
    if (!confirm('타자 연습 기록을 모두 지울까요? (순위에 올라간 최고 타수는 남아요)')) return;
    Object.assign(save, { hist: [], best: {}, stage: { ko: {}, en: {} }, story: { ko: {}, en: {} }, keys: { ko: {}, en: {} } });
    store(); drawRecords();
  };
}

setTab(save.tab === 'rec' ? 'rec' : 'play');
window.__typing = { get S() { return S; }, save };
