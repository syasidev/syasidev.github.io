// 케모미미 방 탈출: 화면·입력·저장
import { drawBust } from '../../../assets/kemo/char.js';
import { show, hide, bind, pauseButton, paint, load, save, loop } from '../../../assets/kemo/ui.js';
import { sfx, beep, noise, isMuted, setMuted } from '../../../assets/kemo/sound.js';
import * as G from './game.js';
import { L } from './logic.js';
import { W } from './widgets.js';
import { kit, PAL, NAMES, VW, VH } from './draw.js';
import { ENDS } from './story.js';

const RUN = 'kemo_escape_run_v1', SAVE = 'kemo_escape_save_v1', BEST = 'kemo_escape_best';
const $ = (id) => document.getElementById(id);
const meta = Object.assign({ done: {}, ends: {} }, load(SAVE, {}));
let run = load(RUN, null), playing = false, pz = null, now = 0, taps = [], fade = 0, busy = false;
if (run && !G.roomOf(run.id)) run = null;
const saveRun = () => save(RUN, run);
const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

// ───────── 방 그리기 ─────────
const cv = $('stage'), x = cv.getContext('2d'), P = kit(x);
let CW = 0;
function draw(t) {
  now = t;
  const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
  if (!r.width) return;
  if (CW !== r.width * d) { CW = r.width * d; cv.width = Math.round(CW); cv.height = Math.round(CW * VH / VW); }
  x.setTransform(cv.width / VW, 0, 0, cv.width / VW, 0, 0);
  G.cur(run).draw(P, run.f, t);
  for (const q of taps) { const k = (t - q.t) / .45; x.globalAlpha = Math.max(0, 1 - k); P.ring(q.x, q.y, 6 + k * 20, q.c, 3); }
  x.globalAlpha = 1; taps = taps.filter((q) => t - q.t < .45);
  if (fade > 0) { x.fillStyle = `rgba(18,12,34,${fade})`; x.fillRect(0, 0, VW, VH); }
}
function thumb(el, r) { paint(el, 144, 104, (q) => { q.scale(.4, .4); q.translate(0, -48); r.views[0].draw(kit(q), r.id === 'nabi' ? { lit: 1 } : {}, 1); }); }
const bust = (el) => el.querySelectorAll('[data-bust]').forEach((c) => { const n = +c.dataset.size || 44; paint(c, n, n, (q) => drawBust(q, PAL[c.dataset.bust], n / 2, n * .58, n * .84, { time: 1 })); });

// ───────── 아래 판 ─────────
function say(text, who) {
  const el = $('msg'); el.innerHTML = `${who ? `<canvas data-bust="${who}" data-size="44"></canvas>` : ''}<p></p>`;
  el.querySelector('p').textContent = text; el.scrollTop = 0; if (who) bust(el);
}
let had = [];
function ui() {
  const r = G.roomOf(run.id);
  $('inv').innerHTML = run.inv.map((k) => `<button type="button" class="it${run.sel === k ? ' on' : ''}${had.includes(k) ? '' : ' new'}" data-i="${k}" title="${r.items[k].n}" aria-label="${r.items[k].n}" aria-pressed="${run.sel === k}">${r.items[k].i}</button>`).join('') + '<span class="slot"></span>'.repeat(Math.max(0, 4 - run.inv.length));
  had = run.inv.slice();
  const z = !!run.z; $('left').hidden = $('right').hidden = z || !!pz; $('back').hidden = !z || !!pz;
  $('dots').innerHTML = z || pz ? '' : r.views.map((_, i) => `<i class="${i === run.v ? 'on' : ''}"></i>`).join('');
}
$('inv').onclick = (e) => {
  const b = e.target.closest('[data-i]'); if (!b || busy) return;
  const k = b.dataset.i, it = G.roomOf(run.id).items[k];
  if (run.sel && run.sel !== k) {
    const m = G.mix(run, run.sel, k);
    if (m) { sfx.up(); after(m); return; }
    run.sel = k; sfx.click(); say(it.d);
  } else if (run.sel === k) { // 고른 물건을 한 번 더: 자세히 보기
    if (it.look) { after(G.examine(run, k)); return; }
    run.sel = null; sfx.click(); say(it.d);
  } else { run.sel = k; sfx.click(); say(it.d); }
  ui();
};
// 한 일의 결과를 보여 준다
function after(e) {
  if (e.wrong) { beep(180, .12, { type: 'triangle', vol: .15 }); say('여기에는 쓸 수 없는 것 같다.'); return; }
  if (e.get) sfx.coin(); else if (e.orb) sfx.win(); else if (e.set) beep(523, .1, { type: 'triangle', to: 784, vol: .18 }); else if (e.zoom || e.note) sfx.click();
  const r = G.roomOf(run.id);
  if (e.orb) say(run.id === 'ari' ? '열 명이 모두 웃고 있는 사진! 언제 찍었을까? 모두의 사진을 찾았다.' : '여우 구슬을 찾았다! 따뜻하고, 조금 외로운 빛이 난다.');
  else if (e.say) say(e.say, e.who ? r.id : null);
  if (e.note) note(e.note);
  if (e.pz) { say(G.puzzle(run, e.pz).q); openPz(e.pz); }
  if (e.exit) { leave(); return; }
  ui(); saveRun();
}
const NOTHING = ['특별한 건 보이지 않는다.', '아무것도 없다.', '다른 곳을 살펴보자.', '여기는 그냥 벽과 바닥이다.'];
let miss = 0;
cv.addEventListener('pointerdown', (e) => {
  if (!playing || pz || busy) return;
  const r = cv.getBoundingClientRect(), a = (e.clientX - r.left) / r.width * VW, b = (e.clientY - r.top) / r.height * VH, s = G.spotAt(run, a, b);
  taps.push({ x: a, y: b, t: now, c: s ? '#ffd27a' : 'rgba(255,255,255,.6)' });
  if (!s) { if (run.sel) after({ wrong: 1 }); else say(NOTHING[miss++ % NOTHING.length]); return; }
  after(G.tap(run, s));
});
function turn(d) {
  if (!playing || busy || pz) return;
  if (run.z) run.z = null; else if (d) run.v = (run.v + d + G.roomOf(run.id).views.length) % G.roomOf(run.id).views.length;
  G.look(run); noise(.08, { freq: 700, vol: .1 }); fade = .7; ui(); saveRun();
}
$('left').onclick = () => turn(-1); $('right').onclick = () => turn(1); $('back').onclick = () => turn(0);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (!$('screen').hidden) { const c = $('screenBox').querySelector('[data-act=x]'); if (c) c.click(); } else if (pz) closePz(); else if (playing && run.z) turn(0); else if (playing) menu(); return; }
  if (!playing || !$('screen').hidden) return;
  if (e.key === 'ArrowLeft' && !run.z) turn(-1); if (e.key === 'ArrowRight' && !run.z) turn(1);
});

// ───────── 장치 ─────────
function openPz(k) { const p = G.puzzle(run, k); pz = { k, p, s: L[p.k].init(p), done: false }; if (run.keep && run.keep[k]) pz.s = run.keep[k]; $('pz').hidden = false; renderPz(); if (p.k === 'simon') setTimeout(demo, 500); }
function closePz() { if (!pz || pz.done) return; (run.keep = run.keep || {})[pz.k] = pz.s; if (pz.p.k === 'simon' || pz.p.k === 'seq') delete run.keep[pz.k]; pz = null; $('pz').hidden = true; ui(); saveRun(); }
function renderPz() {
  const el = $('pz');
  el.innerHTML = `<p></p><div class="body">${W[pz.p.k](pz.s, pz.p)}</div><button type="button" class="btn small" data-close>닫기</button>`;
  el.querySelector('p').textContent = pz.p.q;
}
const KEY = [262, 294, 330, 349, 392, 440, 494, 523];
const tone = (i, p) => beep(p.piano ? KEY[i] : [392, 494, 587, 698, 784][i % 5], .28, { type: 'triangle', vol: .25 });
async function demo() {
  const my = pz; if (!my || my.demo) return; my.demo = true;
  for (const i of my.p.a) { if (pz !== my) return; const b = $('pz').querySelectorAll('.k')[i]; b.classList.add('flash'); tone(i, my.p); await new Promise((ok) => setTimeout(ok, 430)); b.classList.remove('flash'); await new Promise((ok) => setTimeout(ok, 170)); }
  my.demo = false;
}
$('pz').onclick = (e) => {
  if (!pz || pz.done) return;
  if (e.target.closest('[data-close]')) { sfx.click(); closePz(); return; }
  if (e.target.closest('[data-show]')) { pz.s = L[pz.p.k].init(pz.p); renderPz(); demo(); return; }
  const b = e.target.closest('[data-m]'); if (!b || pz.demo) return;
  const { k, p, s } = pz, v = JSON.parse(b.dataset.m), res = L[p.k].act(s, p, v);
  if (p.b) tone(v, p); else beep(res === 'no' ? 170 : 620, .05, { type: 'triangle', vol: .14 });
  renderPz();
  const body = $('pz').querySelector('.body');
  if (res === 'bad') { body.classList.add('bad'); setTimeout(() => beep(170, .25, { type: 'sawtooth', to: 110, vol: .14 }), 120); say(p.bad || '틀린 것 같다. 처음부터 다시.'); }
  if (res === 'no') { body.classList.add('bad'); say('큰 것은 작은 것 위에 올릴 수 없다.'); }
  if (L[p.k].won(s, p)) {
    pz.done = true; body.classList.add('done'); setTimeout(sfx.up, 150);
    if (run.keep) delete run.keep[k];
    const ev = G.solved(run, k); saveRun(); // 바로 저장하고 연출은 그다음
    setTimeout(() => { pz = null; $('pz').hidden = true; after(ev); }, 850);
  }
};

// ───────── 창 ─────────
const card = (n) => `<div class="card"><h3>${n.t}</h3><p>${n.x}</p>${n.svg || ''}</div>`;
function close() { hide(); pauseButton(true, menu); }
function note(k) { show(`${card(G.roomOf(run.id).notes[k])}<button class="btn primary block" data-act="x">확인</button><p class="lead" style="text-align:center;margin:10px 0 0">쪽지는 수첩에서 다시 볼 수 있어요.</p>`, 'narrow'); bind({ x: () => { sfx.click(); close(); } }); }
function menu() {
  const r = G.roomOf(run.id);
  show(`<div class="head"><h2>수첩</h2><button class="x" data-act="x" aria-label="닫기">✕</button></div><p class="lead">${r.e} ${r.n} · ⏱ ${mmss(run.t)} · 💡 ${run.hints}</p>
    ${run.notes.length ? run.notes.map((k) => card(r.notes[k])).join('') : '<p class="lead">아직 찾은 쪽지가 없어요.</p>'}
    <div class="btns two"><button class="btn" data-act="again">방 처음부터</button><button class="btn" data-act="home">방 고르기</button></div>
    <div class="btns two" style="margin-top:8px"><button class="btn" data-act="mute">${isMuted() ? '🔇 효과음 꺼짐' : '🔊 효과음 켜짐'}</button><button class="btn" data-act="help">하는 방법</button></div>`);
  bind({ x: () => { sfx.click(); close(); }, home: () => { sfx.click(); rooms(); }, mute: () => { setMuted(!isMuted()); menu(); }, help: () => help(menu), again: () => { if (confirm('이 방을 처음부터 다시 할까요?')) start(run.id); } });
}
$('hint').onclick = () => {
  if (!playing || busy) return;
  const h = G.hint(run); saveRun(); sfx.click();
  if (!h) { say('다 풀었어! 이제 나가기만 하면 돼.', 'kongi'); return; }
  show(`<div class="talk"><canvas data-bust="kongi" data-size="58"></canvas><div><b>콩이</b><p>${h.a}</p></div></div>${h.b ? `<div class="card"><h3>정답</h3><p>${h.b}</p></div>` : ''}
    <button class="btn primary block" data-act="x">알겠어요</button>${h.b ? '' : '<button class="btn block" data-act="more">정답까지 알려 줘</button>'}<p class="lead" style="text-align:center;margin:10px 0 0">이 방에서 본 힌트 ${run.hints}개 · ${G.FREE_HINTS}개까지는 별을 받아요</p>`, 'narrow');
  bust($('screenBox')); bind({ x: () => { sfx.click(); close(); }, more: () => $('hint').onclick() });
};
function talk(list, next, btn = '시작') {
  show(`${list.map(([w, s]) => `<div class="talk"><canvas data-bust="${w}" data-size="54"></canvas><div><b>${NAMES[w]}</b><p>${s}</p></div></div>`).join('')}<button class="btn primary block" data-act="go">${btn}</button>`, 'narrow');
  bust($('screenBox')); bind({ go: () => { sfx.click(); next(); } });
}
const home = (on) => { document.body.classList.toggle('home', on); playing = !on; };
function start(id) {
  run = G.newRoom(id); had = []; G.look(run); saveRun(); enter(true);
}
function enter(first) {
  pz = null; $('pz').hidden = true; home(false); busy = false; fade = 1; had = run.inv.slice(); ui();
  const r = G.roomOf(run.id); say(run.id === 'nabi' && !run.f.lit ? '깜깜하다. 희미하게 빛나는 것부터 눌러 보자.' : '수상한 곳을 눌러 살펴보자.');
  if (first) talk(r.intro, close); else close();
}
function leave() {
  busy = true; noise(.3, { freq: 500, vol: .2 }); ui();
  const r = G.roomOf(run.id), g = run, st = G.record(meta, g), last = r.id === 'nabi' || r.id === 'ari';
  save(SAVE, meta); save(BEST, G.total(meta)); run = null; saveRun(); playing = false; run = g;
  setTimeout(() => talk(r.out, () => result(r, g, st, last), '문을 나선다'), 700);
}
function result(r, g, st, last) {
  sfx.win(); const i = G.ORDER.indexOf(r.id), next = G.ORDER[i + 1], can = next && G.open(meta, next);
  show(`<div class="title"><div class="series">방 탈출 성공</div><h1>${r.e} ${r.n}</h1><div class="srow">${[1, 2, 3].map((k) => `<span class="${k <= st ? 'on' : ''}">⭐</span>`).join('')}</div></div>
    <ul class="why"><li class="on">✅ 방을 탈출했다</li><li class="${g.hints <= G.FREE_HINTS ? 'on' : ''}">${g.hints <= G.FREE_HINTS ? '✅' : '⬜'} 힌트 ${G.FREE_HINTS}개 이하</li><li class="${g.orb ? 'on' : ''}">${g.orb ? '✅' : '⬜'} ${r.orbN} 찾기</li></ul>
    <div class="stats"><div><b>${mmss(g.t)}</b><span>걸린 시간</span></div><div><b>${g.hints}</b><span>본 힌트</span></div><div><b>${G.orbs(meta)}/9</b><span>여우 구슬</span></div></div>
    ${last ? '<button class="btn primary block" data-act="end">이야기 보기</button>' : can ? '<button class="btn primary block" data-act="next">다음 방으로</button>' : ''}
    <button class="btn block" data-act="home">방 고르기</button><button class="btn block" data-syasi-share data-record="${r.n} · ${mmss(g.t)}">📤 결과 공유</button>`, 'narrow');
  bind({ next: () => { sfx.click(); start(next); }, home: () => { sfx.click(); rooms(); }, end: () => { sfx.click(); ending(r.id === 'ari' ? 'b' : 'a'); } });
  run = null;
}
function ending(k) {
  const e = ENDS[k], can = G.open(meta, 'ari') && k === 'a'; meta.ends[k] = 1; save(SAVE, meta); home(true);
  show(`<div class="title"><canvas id="ec"></canvas><div class="series">결말</div><h1>${e.e} ${e.n}</h1></div>${e.t.map((s) => `<p class="tale">${s}</p>`).join('')}${k === 'a' && !can ? `<p class="gain">모은 여우 구슬 ${G.orbs(meta)}/9</p>` : ''}
    ${can ? '<button class="btn primary block" data-act="ari">불 켜진 방으로 간다</button>' : ''}<button class="btn block" data-act="home">방 고르기</button>`);
  paint($('ec'), 300, 118, (q) => { const p = kit(q), l = k === 'b' ? ['kongi', 'miyu', 'toto', 'ru', 'ari', 'bori', 'koko', 'poko', 'momo', 'nabi'] : ['ari']; if (k === 'a') { p.x.fillStyle = '#141c48'; p.x.fillRect(0, 0, 300, 118); for (let i = 0; i < 40; i++) p.dot((i * 71) % 300, (i * 37) % 90, 1 + (i % 3) * .4, '#fff6d8'); p.dot(236, 34, 18, '#ffe9a8').box(0, 104, 300, 14, '#3a3050', 0); } l.forEach((c, i) => p.pal(c, k === 'a' ? 150 : 22 + i * 28.4, k === 'a' ? 106 : 112 - (i % 2) * 14, k === 'a' ? 84 : 78, i, { happy: k === 'b' })); });
  bind({ home: () => { sfx.click(); rooms(); }, ari: () => { sfx.click(); start('ari'); } });
}
function help(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="x" aria-label="닫기">✕</button></div><div class="help"><h3>살펴보기</h3><p>방 안의 물건을 누르면 살펴보거나 주울 수 있어요. ◀︎ ▶︎로 다른 벽을 봐요. 컴퓨터에서는 화살표 키도 돼요.</p>
    <h3>물건 쓰기</h3><p>아래 가방에서 물건을 고른 다음, 방에서 쓸 곳을 눌러요. 고른 물건을 다른 물건에 누르면 합쳐지기도 하고, 같은 물건을 한 번 더 누르면 자세히 봐요.</p>
    <h3>단서</h3><p>찾은 쪽지는 오른쪽 위 수첩에 모여요. 방 풍경 속에도 단서가 있으니 잘 세어 보세요.</p>
    <h3>별 세 개</h3><p>방 탈출, 힌트 ${G.FREE_HINTS}개 이하, 숨은 여우 구슬 찾기. 구슬 아홉 개를 모두 모으면 비밀의 방이 열려요.</p><h3>저장</h3><p>누를 때마다 저장돼서, 나갔다 와도 하던 곳부터 이어져요.</p></div><button class="btn primary block" data-act="x" style="margin-top:16px">알겠어요</button>`);
  bind({ x: () => { sfx.click(); back(); } });
}
function rooms() {
  home(true); pz = null; $('pz').hidden = true; if (!run) run = load(RUN, null);
  const all = G.orbs(meta) === 9 && meta.done.nabi;
  show(`<div class="head"><h2>방 고르기</h2><button class="x" data-act="x" aria-label="닫기">✕</button></div><p class="lead">⭐ ${G.total(meta)}/30 · 🔮 여우 구슬 ${G.orbs(meta)}/9</p><div class="rooms">${G.ROOMS.map((r, i) => { const op = G.open(meta, r.id), d = meta.done[r.id], hid = r.id === 'ari' && !op; return `<button class="rm" data-act="r" data-v="${r.id}" ${op ? '' : 'disabled'}><canvas data-th="${hid ? '' : r.id}"></canvas><b>${hid ? '???' : `${i + 1}. ${r.n}`}</b>${run && run.id === r.id ? '<small class="t">하는 중</small>' : d ? `<small>${'★'.repeat(G.starsOf(d))}${'☆'.repeat(3 - G.starsOf(d))}</small>` : `<small class="t">${op ? '도전!' : hid ? '구슬 아홉 개' : '🔒'}</small>`}</button>`; }).join('')}</div>${meta.ends.a || meta.ends.b ? `<div class="btns two">${meta.ends.a ? `<button class="btn" data-act="a">${ENDS.a.e} ${ENDS.a.n}</button>` : ''}${meta.ends.b ? `<button class="btn" data-act="b">${ENDS.b.e} ${ENDS.b.n}</button>` : ''}</div>` : ''}`, 'wide');
  $('screenBox').querySelectorAll('[data-th]').forEach((c) => { if (c.dataset.th) thumb(c, G.roomOf(c.dataset.th)); else paint(c, 144, 104, (q) => { q.fillStyle = '#120c22'; q.fillRect(0, 0, 144, 104); kit(q).txt('?', 72, 54, 44, '#6a5a90'); }); });
  bind({ x: () => { sfx.click(); title(); }, a: () => ending('a'), b: () => ending('b'), r: (b) => { sfx.click(); const id = b.dataset.v; if (run && run.id === id) enter(false); else if (!run || confirm('하던 방의 진행이 사라져요. 새 방을 시작할까요?')) start(id); } });
}
function title() {
  home(true); if (!run) run = load(RUN, null);
  const any = Object.keys(meta.done).length, nx = G.ORDER.find((id) => G.open(meta, id) && !meta.done[id]);
  show(`<div class="title"><canvas id="tc"></canvas><div class="series">케모미미</div><h1>케모미미 <em>방 탈출</em></h1></div><p class="lead" style="text-align:center">아리의 수수께끼 저택에 갇혔다! 구석구석 눌러 단서를 찾고, 장치를 풀어 방을 빠져나가자.</p>
    <div class="btns col">${run ? `<button class="btn primary block" data-act="cont">이어 하기: ${G.roomOf(run.id).n}</button>` : nx ? `<button class="btn primary block" data-act="next">${any ? '다음 방으로' : '저택에 들어가기'}</button>` : ''}<button class="btn block" data-act="rooms">방 고르기</button><button class="btn block" data-act="help">하는 방법</button></div>
    ${any ? `<p class="gain" style="margin:14px 0 0">⭐ ${G.total(meta)}/30 · 🔮 ${G.orbs(meta)}/9</p>` : ''}`, 'narrow');
  paint($('tc'), 300, 170, (q) => { const p = kit(q); p.x.save(); p.x.beginPath(); p.x.roundRect(0, 0, 300, 170, 14); p.x.clip(); p.x.fillStyle = '#1b2250'; p.x.fillRect(0, 0, 300, 170); for (let i = 0; i < 34; i++) p.dot((i * 71) % 300, (i * 37) % 110, 1 + (i % 3) * .4, '#fff6d8'); p.dot(244, 34, 17, '#ffe9a8'); p.poly('#3a2450', 70, 76, 150, 22, 230, 76).box(84, 72, 132, 80, '#4a2f62', 2).poly('#3a2450', 56, 92, 82, 48, 108, 92).poly('#3a2450', 192, 92, 218, 48, 244, 92).box(62, 88, 40, 64, '#553a70', 2).box(198, 88, 40, 64, '#553a70', 2); [[74, 104], [210, 104], [112, 88], [172, 88], [142, 48]].forEach(([a, b], i) => p.box(a, b, 16, 20, i === 4 ? '#ff9fd8' : '#ffe08a', 8)); p.box(136, 112, 28, 40, '#8a3f5a', 12).box(0, 150, 300, 20, '#2a1f42', 0); ['kongi', 'miyu', 'toto', 'koko', 'nabi'].forEach((c, i) => p.pal(c, [28, 72, 190, 236, 276][i], 166, 66, i, { happy: 1 })); p.pal('ari', 128, 166, 72, 1, {}); p.x.restore(); });
  bind({ cont: () => { sfx.click(); enter(false); }, next: () => { sfx.click(); start(nx); }, rooms: () => { sfx.click(); rooms(); }, help: () => { sfx.click(); help(title); } });
}
window.syasiShareRecord = () => ({ record: `⭐ ${G.total(meta)}/30` });

let acc = 0;
loop((dt, t) => {
  if (!run || document.body.classList.contains('home')) return;
  if (playing && $('screen').hidden) { run.t += dt; acc += dt; if (acc > 10) { acc = 0; saveRun(); } }
  fade = Math.max(0, fade - dt * 4); draw(t);
});
title();
