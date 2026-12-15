// 코코의 네모 그림: 화면, 입력, 그리기, 저장
import { PUZZLES, BOOKS } from './data.js';
import { newBoard, act, autoX, hint, starsFor, lineDone } from './game.js';
import { drawChibi, drawBust, PALETTES } from '../../../assets/kemo/char.js';
import { show, hide, bind, canvas, paint, load, save, loop, label, C, FONT, isTouch } from '../../../assets/kemo/ui.js';
import { sfx, beep } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_nemo_save_v1', BEST_KEY = 'kemo_nemo_best';
const NAMES = { cat: '미유', fox: '코코', wolf: '루', bear: '보리', rabbit: '토토', dog: '콩이', hamster: '모모', tanuki: '포코' };
const $ = (id) => document.getElementById(id);
const app = { mode: 'title', b: null, i: 0, book: 0, pm: 'fill', L: null, drag: null, doneT: 0, hover: null, save: load(SAVE_KEY, { done: {} }) };
window.__nemo = app;

const cvs = canvas('cv', layout);
const ctx = cvs.ctx;

function persist() { save(SAVE_KEY, app.save); save(BEST_KEY, Object.keys(app.save.done).length); }
const starStr = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
const totalStars = () => Object.values(app.save.done).reduce((a, v) => a + v, 0);

// ───────────── 배치 ─────────────
function layout(W, H) {
  const b = app.b; if (!b) { app.L = null; return; }
  const rmax = Math.max(...b.c.rows.map((r) => r.length)), cmax = Math.max(...b.c.cols.map((c) => c.length));
  const top = 56, bot = W < 700 ? 118 : 70;
  // 단서 칸은 판 칸의 0.62배 크기
  const k = 0.62;
  const cs = Math.floor(Math.min((W - 16) / (b.W + rmax * k), (H - top - bot) / (b.H + cmax * k), 44));
  const cw = Math.max(10, Math.floor(cs * k));
  const tw = rmax * cw + b.W * cs, th = cmax * cw + b.H * cs;
  const ox = Math.round((W - tw) / 2 + rmax * cw), oy = Math.round(top + (H - top - bot - th) / 2 + cmax * cw);
  app.L = { cs, cw, ox, oy, rmax, cmax };
}

// ───────────── 창 ─────────────
function titleScreen() {
  app.mode = 'title'; setPlayUI(false);
  const n = Object.keys(app.save.done).length;
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">코코의</div>
    <h1>네모 <em>그림</em></h1>
    <p class="lead">숫자 힌트를 보고 칸을 칠해서 숨은 그림을 찾아요.<br>그림을 완성하면 친구들이 놀러 와요!</p>
    <div class="stats"><div><b>${n}/${PUZZLES.length}</b><span>완성한 그림</span></div><div><b>${totalStars()}</b><span>모은 별</span></div><div><b>${BOOKS.length}</b><span>그림책</span></div></div>
    <div class="btns col">
      <button class="btn primary block" data-act="cont">${n ? '이어 하기' : '시작하기'}</button>
      <button class="btn block" data-act="pick">그림 고르기</button>
      <button class="btn block" data-act="help">하는 방법</button>
    </div>
  </div>`, 'narrow');
  paint($('pv'), 220, 110, (x) => {
    const g = [[0, 1, 0, 1, 0], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [0, 1, 1, 1, 0], [0, 0, 1, 0, 0]];
    g.forEach((r, y) => r.forEach((v, xx) => { x.fillStyle = v ? '#ff7b9c' : 'rgba(255,255,255,.08)'; x.fillRect(120 + xx * 16, 22 + y * 16, 14, 14); }));
    drawChibi(x, PALETTES.fox, 70, 104, 90, { t: 0.4, arms: 'up', happy: true });
  });
  bind({ cont: () => start(nextPuzzle()), pick: () => pickScreen(app.book), help: () => helpScreen(titleScreen) });
}
function nextPuzzle() {
  for (let i = 0; i < PUZZLES.length; i++) if (app.save.done[i] == null) return i;
  return 0;
}
function pickScreen(book) {
  app.mode = 'menu'; app.book = book; setPlayUI(false);
  const list = PUZZLES.map((p, i) => [p, i]).filter(([p]) => p.book === book);
  show(`<div class="head"><h2>그림 고르기</h2><button class="x" data-act="back" aria-label="뒤로">✕</button></div>
    <div class="tabs">${BOOKS.map((B, i) => `<button class="tab" data-act="book" data-i="${i}" aria-pressed="${i === book}">${B.name} ${B.size}×${B.size}</button>`).join('')}</div>
    <div class="grid">${list.map(([p, i]) => { const st = app.save.done[i]; return `<button class="tile" data-act="go" data-i="${i}"><div class="pic"><canvas data-i="${i}"></canvas></div><div class="nm">${st != null ? p.name : '???'}</div><div class="st">${st != null ? starStr(st) : '&nbsp;'}</div></button>`; }).join('')}</div>`, 'wide');
  document.querySelectorAll('.pic canvas').forEach((c) => {
    const i = +c.dataset.i, p = PUZZLES[i], n = p.rows.length, s = Math.floor(66 / n);
    paint(c, s * n, s * n, (x) => {
      p.rows.forEach((r, y) => [...r].forEach((ch, xx) => {
        x.fillStyle = app.save.done[i] != null ? (ch === '#' ? p.col : 'rgba(255,255,255,.05)') : 'rgba(255,255,255,.07)';
        x.fillRect(xx * s, y * s, s - (n > 10 ? 0 : 1), s - (n > 10 ? 0 : 1));
      }));
      if (app.save.done[i] == null) { x.fillStyle = '#b3a8d4'; x.font = `800 ${s * n * 0.4}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', s * n / 2, s * n / 2); }
    });
  });
  bind({ back: titleScreen, book: (b) => pickScreen(+b.dataset.i), go: (b) => start(+b.dataset.i) });
}
function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>숫자 힌트</h3>
      <p>줄 옆의 숫자는 그 줄에서 <b>이어서 칠해야 하는 칸 수</b>예요. 숫자가 "3 1"이면 3칸을 칠하고, 한 칸 이상 띄운 뒤 1칸을 칠해요.</p>
      <h3>칠하기와 X 표시</h3>
      <ul><li>칸을 누르면 칠해요. 누른 채로 밀면 한 줄을 쭉 칠할 수 있어요.</li>
      <li>'✕ 표시'로 바꾸면 비어 있어야 하는 칸에 X를 남길 수 있어요. 컴퓨터에서는 오른쪽 클릭도 X예요.</li>
      <li>틀린 칸을 칠하면 실수가 되고 그 칸에 X가 생겨요.</li></ul>
      <h3>별</h3>
      <p>실수와 힌트 없이 완성하면 ★★★, 합쳐서 3번 이하면 ★★예요.</p>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}
function pauseScreen() {
  app.mode = 'pause';
  show(`<div class="title"><h1>잠깐 쉬어요</h1><p class="lead">${BOOKS[PUZZLES[app.i].book].name} · 실수 ${app.b.miss}</p>
    <div class="btns col"><button class="btn primary block" data-act="resume">계속하기</button>
    <button class="btn block" data-act="restart">처음부터</button>
    <button class="btn block" data-act="pick">그림 고르기</button>
    <button class="btn block" data-act="help">하는 방법</button></div></div>`, 'narrow');
  bind({ resume, restart: () => start(app.i), pick: () => pickScreen(PUZZLES[app.i].book), help: () => helpScreen(pauseScreen) });
}
function resume() { hide(); app.mode = 'play'; setPlayUI(true); }
function resultScreen() {
  app.mode = 'result'; setPlayUI(false);
  const p = PUZZLES[app.i], st = starsFor(app.b), old = app.save.done[app.i];
  if (old == null || st > old) app.save.done[app.i] = st;
  persist();
  const next = nextPuzzle(), allDone = Object.keys(app.save.done).length === PUZZLES.length;
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <h1><em>${p.name}</em> 완성!</h1>
    <p class="gain">${starStr(st)}</p>
    <p class="lead">${NAMES[p.who]}: "와, ${p.name} 그림 완성이다! 정말 예쁘다~"<br>실수 ${app.b.miss} · 힌트 ${app.b.hints}</p>
    <div class="btns col">
      ${allDone && old != null ? '' : `<button class="btn primary block" data-act="next">다음 그림</button>`}
      <button class="btn block" data-act="pick">그림 고르기</button>
      <button class="btn block" data-act="title">처음 화면</button>
    </div></div>`, 'narrow');
  paint($('pv'), 240, 110, (x) => {
    const n = p.rows.length, s = Math.floor(90 / n);
    p.rows.forEach((r, y) => [...r].forEach((ch, xx) => { if (ch === '#') { x.fillStyle = p.col; x.fillRect(140 + xx * s, 10 + y * s, s, s); } }));
    drawChibi(x, PALETTES[p.who], 70, 104, 90, { t: 0.4, arms: 'up', happy: true });
  });
  bind({ next: () => start(next === app.i ? (app.i + 1) % PUZZLES.length : next), pick: () => pickScreen(p.book), title: titleScreen });
}

// ───────────── 진행 ─────────────
function start(i) {
  app.i = i; app.b = newBoard(PUZZLES[i]); app.mode = 'play'; app.doneT = 0; app.drag = null;
  layout(cvs.W, cvs.H); hide(); setPlayUI(true); updateInfo();
}
function setPlayUI(on) { $('bar').hidden = !on; $('pauseBtn').hidden = !on; }
function updateInfo() {
  const p = PUZZLES[app.i];
  $('info').innerHTML = `<span>${BOOKS[p.book].size}×${BOOKS[p.book].size}</span><span>실수 <b>${app.b.miss}</b></span><span>힌트 <b>${app.b.hints}</b></span>`;
}
function setMode(m) {
  app.pm = m;
  document.querySelectorAll('.mode').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === m)));
}
document.querySelectorAll('.mode').forEach((b) => (b.onclick = () => { setMode(b.dataset.m); sfx.click(); }));
$('hintBtn').onclick = () => { if (app.mode !== 'play' || app.b.done) return; if (hint(app.b)) { sfx.pop(); after('fill'); } };
$('pauseBtn').onclick = () => { if (app.mode === 'play') pauseScreen(); };

function after(r) {
  if (r === 'miss') { sfx.hurt(); if (navigator.vibrate) navigator.vibrate(60); }
  else if (r === 'fill') beep(700 + Math.random() * 200, 0.04, { type: 'triangle', vol: 0.08 });
  if (r === 'fill' || r === 'miss') autoX(app.b);
  updateInfo();
  if (app.b.done && !app.doneT) { app.doneT = 0.001; app.drag = null; sfx.win(); }
}

// ───────────── 입력 ─────────────
function cellAt(px, py) {
  const L = app.L, b = app.b; if (!L) return null;
  const x = Math.floor((px - L.ox) / L.cs), y = Math.floor((py - L.oy) / L.cs);
  return x >= 0 && y >= 0 && x < b.W && y < b.H ? [x, y] : null;
}
function apply(x, y) {
  const d = app.drag, b = app.b;
  if (d.done.has(x + ',' + y)) return;
  d.done.add(x + ',' + y);
  if (d.m === 'fill') after(act(b, x, y, 'fill'));
  else {
    const cur = b.cell[y][x];
    if (d.set && cur === 0) { b.cell[y][x] = 2; beep(400, 0.03, { type: 'sine', vol: 0.06 }); }
    if (!d.set && cur === 2) { b.cell[y][x] = 0; beep(300, 0.03, { type: 'sine', vol: 0.06 }); }
  }
}
cvs.cv.addEventListener('contextmenu', (e) => e.preventDefault());
cvs.cv.addEventListener('pointerdown', (e) => {
  if (app.mode !== 'play' || app.b.done) return;
  const c = cellAt(e.clientX, e.clientY); if (!c) return;
  const m = e.button === 2 ? 'x' : app.pm;
  const cur = app.b.cell[c[1]][c[0]];
  app.drag = { id: e.pointerId, m, x0: c[0], y0: c[1], axis: null, done: new Set(), set: cur === 0 };
  cvs.cv.setPointerCapture(e.pointerId);
  apply(c[0], c[1]);
});
cvs.cv.addEventListener('pointermove', (e) => {
  app.hover = cellAt(e.clientX, e.clientY);
  const d = app.drag; if (!d || e.pointerId !== d.id) return;
  const c = app.hover; if (!c) return;
  if (!d.axis && (c[0] !== d.x0 || c[1] !== d.y0)) d.axis = c[0] !== d.x0 ? 'x' : 'y';
  // 한 줄로만 칠하기 (지나친 칸도 채움)
  const tx = d.axis === 'y' ? d.x0 : c[0], ty = d.axis === 'x' ? d.y0 : c[1];
  const sx = Math.sign(tx - d.x0), sy = Math.sign(ty - d.y0);
  for (let x = d.x0, y = d.y0; ; x += sx, y += sy) { apply(x, y); if (x === tx && y === ty) break; if (app.b.done) break; }
});
const end = (e) => { if (app.drag && e.pointerId === app.drag.id) app.drag = null; };
cvs.cv.addEventListener('pointerup', end);
cvs.cv.addEventListener('pointercancel', end);
cvs.cv.addEventListener('pointerleave', () => { app.hover = null; });

// ───────────── 그리기 ─────────────
function draw(t) {
  cvs.begin();
  const W = cvs.W, H = cvs.H;
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1d1638'); g.addColorStop(1, '#2a1d4a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const b = app.b, L = app.L;
  if (!b || !L) return;
  const { cs, cw, ox, oy } = L, p = PUZZLES[app.i];
  const done = b.done, k = done ? Math.min(1, app.doneT / 0.8) : 0;
  // 줄 강조
  if (app.hover && !done) {
    ctx.fillStyle = 'rgba(255,159,192,.10)';
    ctx.fillRect(ox - L.rmax * cw, oy + app.hover[1] * cs, L.rmax * cw + b.W * cs, cs);
    ctx.fillRect(ox + app.hover[0] * cs, oy - L.cmax * cw, cs, L.cmax * cw + b.H * cs);
  }
  // 단서
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.max(9, Math.floor(cw * 0.72))}px ${FONT}`;
  b.c.rows.forEach((r, y) => {
    const ok = lineDone(b, true, y);
    ctx.fillStyle = ok ? 'rgba(179,168,212,.4)' : C.text;
    r.forEach((n, i) => ctx.fillText(String(n), ox - (r.length - i - 0.5) * cw - 2, oy + (y + 0.5) * cs));
  });
  b.c.cols.forEach((c, x) => {
    const ok = lineDone(b, false, x);
    ctx.fillStyle = ok ? 'rgba(179,168,212,.4)' : C.text;
    c.forEach((n, i) => ctx.fillText(String(n), ox + (x + 0.5) * cs, oy - (c.length - i - 0.5) * cw - 2));
  });
  // 판
  ctx.fillStyle = done ? mix('#efe9ff', '#221a3b', k) : '#efe9ff'; ctx.fillRect(ox, oy, b.W * cs, b.H * cs);
  for (let y = 0; y < b.H; y++) for (let x = 0; x < b.W; x++) {
    const v = b.cell[y][x], px = ox + x * cs, py = oy + y * cs;
    if (v === 1) {
      ctx.fillStyle = done ? mix('#3a2d63', p.col, k) : '#3a2d63';
      ctx.fillRect(px, py, cs, cs);
    } else if (v === 2 && !done) {
      ctx.strokeStyle = 'rgba(224,88,138,.55)'; ctx.lineWidth = Math.max(1.5, cs * 0.08);
      const m = cs * 0.28;
      ctx.beginPath(); ctx.moveTo(px + m, py + m); ctx.lineTo(px + cs - m, py + cs - m); ctx.moveTo(px + cs - m, py + m); ctx.lineTo(px + m, py + cs - m); ctx.stroke();
    }
  }
  // 격자 (5칸마다 굵게)
  if (k < 1) {
    ctx.globalAlpha = 1 - k;
    for (let i = 0; i <= b.W; i++) { ctx.fillStyle = i % 5 === 0 ? '#5a4a8a' : 'rgba(90,74,138,.35)'; ctx.fillRect(ox + i * cs - (i % 5 === 0 ? 1 : 0.5), oy, i % 5 === 0 ? 2 : 1, b.H * cs); }
    for (let i = 0; i <= b.H; i++) { ctx.fillStyle = i % 5 === 0 ? '#5a4a8a' : 'rgba(90,74,138,.35)'; ctx.fillRect(ox, oy + i * cs - (i % 5 === 0 ? 1 : 0.5), b.W * cs, i % 5 === 0 ? 2 : 1); }
    ctx.globalAlpha = 1;
  }
  if (done) {
    label(ctx, p.name + ' 완성!', W / 2, oy + b.H * cs + 26, { size: 22, color: C.gold });
  }
}
function mix(a, b, k) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return 'rgb(' + pa.map((v, i) => Math.round(v + (pb[i] - v) * k)).join(',') + ')';
}

loop((dt, t) => {
  if (app.doneT) { app.doneT += dt; if (app.doneT > 1.8 && app.mode === 'play') resultScreen(); }
  draw(t);
});

window.syasiLeaveGuard = () => (app.mode === 'play' && app.b && !app.b.done && app.b.cell.some((r) => r.some((v) => v === 1))) ? '그리는 중이에요. 나가면 이 그림은 처음부터 다시 해야 해요. 나갈까요?' : '';
app.start = start;
titleScreen();
