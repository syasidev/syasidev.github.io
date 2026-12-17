// 나비의 숨바꼭질: 화면, 입력, 그리기, 소리, 저장
import { makeLevel, newGame, move, step, search, listen, nearest, starsFor, FURN, FRIEND_NAMES, LEVEL_COUNT, LIGHT, HEAR, REACH, WRONG_COST, LISTEN_CD } from './game.js';
import { drawChibi, PALETTES, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, canvas, paint, load, save, loop, C } from '../../../assets/kemo/ui.js';
import { sfx, beep, ctx as actx, out, isMuted } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_hide_save_v1', BEST_KEY = 'kemo_hide_best';
const NABI = { animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' };
const PAL = (a) => PALETTES[a] || PALETTES.cat;
const $ = (id) => document.getElementById(id);
const app = { mode: 'title', g: null, keys: {}, joy: null, fx: [], trail: [], s: 48, save: load(SAVE_KEY, { lv: {} }) };
window.__hide = app;
const cvs = canvas('cv', (W, H) => { app.s = Math.max(34, Math.min(60, Math.min(W, H) / 9.5)); }), ctx = cvs.ctx;

const cleared = () => Object.keys(app.save.lv).length;
const totalStars = () => Object.values(app.save.lv).reduce((a, v) => a + v, 0);
const unlocked = (i) => i === 0 || app.save.lv[i - 1] != null || app.save.lv[i] != null;
const starStr = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
function persist() { save(SAVE_KEY, app.save); save(BEST_KEY, cleared()); }

// ───────────── 소리: 숨은 곳 쪽에서 들리는 킥킥 ─────────────
function giggle(dx, dist, loud) {
  if (isMuted()) return;
  const a = actx(); if (!a) return;
  const vol = Math.max(0.03, (loud ? 0.32 : 0.28) * (1 - Math.min(1, dist / (HEAR + 3))));
  const pan = a.createStereoPanner ? a.createStereoPanner() : null;
  if (pan) { pan.pan.value = Math.max(-1, Math.min(1, dx / 5)); pan.connect(out()); }
  const base = 700 + Math.random() * 300;
  for (let k = 0; k < 3; k++) {
    const t0 = a.currentTime + k * 0.12;
    const o = a.createOscillator(), g = a.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(base * (1 + k * 0.06), t0);
    o.frequency.exponentialRampToValueAtTime(base * 1.35, t0 + 0.08);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
    o.connect(g); g.connect(pan || out()); o.start(t0); o.stop(t0 + 0.11);
  }
}

// ───────────── 창 ─────────────
function titleScreen() {
  app.mode = 'title'; setPlayUI(false);
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">나비의</div>
    <h1>숨바꼭질</h1>
    <p class="lead">불 꺼진 집 어딘가에 친구들이 숨었어요.<br>킥킥 웃음소리를 따라가 모두 찾아 주세요!</p>
    <div class="stats"><div><b>${cleared()}/${LEVEL_COUNT}</b><span>찾은 집</span></div><div><b>${totalStars()}</b><span>모은 별</span></div><div><b>🎧</b><span>이어폰 추천</span></div></div>
    <div class="btns col">
      <button class="btn primary block" data-act="cont">${cleared() ? '이어 하기' : '시작하기'}</button>
      <button class="btn block" data-act="pick">집 고르기</button>
      <button class="btn block" data-act="help">하는 방법</button>
    </div></div>`, 'narrow');
  paint($('pv'), 240, 100, (x) => {
    drawChibi(x, PAL('rabbit'), 40, 96, 60, { t: 1, happy: true });
    drawChibi(x, NABI, 120, 96, 88, { t: 1, arms: 'front' });
    drawChibi(x, PAL('fox'), 200, 96, 60, { t: 2, happy: true, flip: true });
  });
  bind({ cont: () => start(nextLevel()), pick: pickScreen, help: () => helpScreen(titleScreen) });
}
function nextLevel() { for (let i = 0; i < LEVEL_COUNT; i++) if (app.save.lv[i] == null) return i; return LEVEL_COUNT - 1; }
function pickScreen() {
  app.mode = 'menu'; setPlayUI(false);
  show(`<div class="head"><h2>집 고르기</h2><button class="x" data-act="back" aria-label="뒤로">✕</button></div>
    <div class="grid lvs">${Array.from({ length: LEVEL_COUNT }, (_, i) => {
      const st = app.save.lv[i], open = unlocked(i);
      return `<button class="tile lv" data-act="go" data-i="${i}" ${open ? '' : 'disabled'}>${open ? i + 1 : '🔒'}<small>${st != null ? starStr(st) : '&nbsp;'}</small></button>`; }).join('')}</div>
    <p class="muted" style="font-size:13px;margin:10px 0 0">앞 집에서 친구를 모두 찾으면 다음 집이 열려요. 뒤로 갈수록 집이 넓고 숨은 친구가 많아요.</p>`, 'narrow');
  bind({ back: titleScreen, go: (b) => start(+b.dataset.i) });
}
function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>움직이기</h3>
      <p>방향키나 WASD로 걸어요. 휴대폰은 화면을 누른 채 끌면 그쪽으로 걸어요. 나비의 손전등은 가까운 곳만 비춰요.</p>
      <h3>듣기</h3>
      <p>숨은 친구들은 가끔 <b>킥킥</b> 웃어요. 가까울수록 크게 들리고, 왼쪽·오른쪽 소리로 방향을 알 수 있어요. 소리가 나는 곳에는 물결도 퍼지고, 숨은 가구가 살짝 들썩여요.</p>
      <p>👂 <b>귀 기울이기</b>를 누르면 모든 친구가 한 번에 웃어요. ${LISTEN_CD}초마다 쓸 수 있어요.</p>
      <h3>찾기</h3>
      <p>가구 옆에서 🔍 찾기(스페이스·E)를 누르거나 가구를 톡 눌러요. 비어 있으면 ${WRONG_COST}초가 줄어요.</p>
      <h3>별</h3>
      <p>시간이 많이 남을수록 별이 많아요.</p>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}
function pauseScreen() {
  app.mode = 'pause';
  const g = app.g;
  show(`<div class="title"><h1>${g.lv.i + 1}번째 집</h1><p class="lead">찾은 친구 ${g.found.length}/${g.lv.n} · 남은 시간 ${Math.ceil(g.left)}초</p>
    <div class="btns col"><button class="btn primary block" data-act="resume">계속하기</button>
    <button class="btn block" data-act="restart">처음부터</button>
    <button class="btn block" data-act="pick">집 고르기</button>
    <button class="btn block" data-act="help">하는 방법</button></div></div>`, 'narrow');
  bind({ resume, restart: () => start(g.lv.i), pick: pickScreen, help: () => helpScreen(pauseScreen) });
}
function resume() { hide(); app.mode = 'play'; setPlayUI(true); }
function resultScreen(win) {
  app.mode = 'result'; setPlayUI(false);
  const g = app.g, i = g.lv.i;
  let st = 0; const old = app.save.lv[i];
  if (win) { st = starsFor(g.left, g.lv.limit); if (old == null || st > old) app.save.lv[i] = st; persist(); }
  const last = i === LEVEL_COUNT - 1;
  const missing = g.lv.furn.filter((f) => f.who && !f.searched);
  show(`<div class="title"><canvas id="pv"></canvas>
    <h1>${win ? '모두 <em>찾았다!</em>' : '시간이 <em>다 됐어요</em>'}</h1>
    ${win ? `<p class="gain">${starStr(st)}</p>` : ''}
    <p class="lead">${win ? `남은 시간 ${Math.ceil(g.left)}초${old != null && st > old ? '<br><span class="gold">기록 갱신!</span>' : ''}`
      : `찾은 친구 ${g.found.length}/${g.lv.n}<br>${missing.map((f) => `${FRIEND_NAMES[f.who]}는 ${FURN[f.k].name}`).join(', ')}에 숨어 있었어요.`}</p>
    <div class="btns col">${win && !last ? '<button class="btn primary block" data-act="next">다음 집</button>' : ''}
    <button class="btn ${win ? '' : 'primary '}block" data-act="again">다시 하기</button><button class="btn block" data-act="pick">집 고르기</button></div></div>`, 'narrow');
  const who = win ? g.found : g.found.slice(0, 3);
  paint($('pv'), 260, 100, (x) => {
    drawChibi(x, NABI, 130, 96, 84, { t: 2, arms: win ? 'up' : 'down', happy: win, lose: !win });
    who.slice(0, 4).forEach((a, k) => drawChibi(x, PAL(a), [60, 200, 20, 240][k], 96, 54, { t: k, happy: true, flip: k % 2 === 1, arms: win ? 'up' : 'down' }));
  });
  bind({ next: () => start(i + 1), again: () => start(i), pick: pickScreen });
}

// ───────────── 진행 ─────────────
function start(i) {
  app.g = newGame(makeLevel(i)); app.fx = []; app.trail = []; app.joy = null;
  hide(); app.mode = 'play'; setPlayUI(true); info();
}
function setPlayUI(on) { $('bar').hidden = !on; $('pauseBtn').hidden = !on; }
function info() {
  const g = app.g;
  $('info').innerHTML = `<span>친구 <b>${g.found.length}</b>/${g.lv.n}</span><span class="${g.left < 15 ? 'warn' : ''}">⏱ <b>${Math.ceil(g.left)}</b>초</span>`;
  const lb = $('listenBtn'); lb.disabled = g.listen > 0;
  lb.querySelector('span').textContent = g.listen > 0 ? `${Math.ceil(g.listen)}초` : '귀 기울이기';
}
function doSearch(f) {
  if (app.mode !== 'play') return;
  const g = app.g;
  f = f || nearest(g);
  if (!f) { app.fx.push({ k: 'text', x: g.x, y: g.y - 1, txt: '가까이에 숨을 곳이 없어요', t: 0, col: C.muted }); return; }
  search(g, f);
}
function doListen() { if (app.mode === 'play' && listen(app.g)) { sfx.click(); info(); } }
$('listenBtn').onclick = doListen;
$('searchBtn').onclick = () => doSearch();
$('pauseBtn').onclick = () => { if (app.mode === 'play') pauseScreen(); };

addEventListener('keydown', (e) => {
  app.keys[e.code] = true;
  if (app.mode !== 'play') return;
  if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') { e.preventDefault(); doSearch(); }
  if (e.code === 'KeyQ') doListen();
  if (e.code === 'Escape') pauseScreen();
  if (e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', (e) => { app.keys[e.code] = false; });
addEventListener('blur', () => { app.keys = {}; app.joy = null; });

// 화면 좌표 ↔ 집 좌표
function cam() { const g = app.g, s = app.s; return { ox: cvs.W / 2 - g.x * s, oy: (cvs.H - 40) / 2 - g.y * s, s }; }
cvs.cv.addEventListener('pointerdown', (e) => {
  if (app.mode !== 'play') return;
  cvs.cv.setPointerCapture(e.pointerId);
  app.joy = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
});
cvs.cv.addEventListener('pointermove', (e) => {
  const j = app.joy; if (!j || j.id !== e.pointerId) return;
  j.x = e.clientX; j.y = e.clientY;
  if (Math.hypot(j.x - j.x0, j.y - j.y0) > 12) j.moved = true;
});
function endJoy(e) {
  const j = app.joy; if (!j || j.id !== e.pointerId) return;
  app.joy = null;
  if (!j.moved && app.mode === 'play') {
    const { ox, oy, s } = cam(), wx = (e.clientX - ox) / s, wy = (e.clientY - oy) / s;
    const f = app.g.lv.furn.find((f) => wx >= f.x - 0.15 && wx < f.x + f.w + 0.15 && wy >= f.y - 0.15 && wy < f.y + f.h + 0.15 && FURN[f.k].hide && !f.searched);
    doSearch(f || null);
  }
}
cvs.cv.addEventListener('pointerup', endJoy);
cvs.cv.addEventListener('pointercancel', (e) => { if (app.joy && app.joy.id === e.pointerId) app.joy = null; });

function update(dt) {
  const g = app.g;
  let dx = 0, dy = 0; const k = app.keys;
  if (k.ArrowLeft || k.KeyA) dx--; if (k.ArrowRight || k.KeyD) dx++;
  if (k.ArrowUp || k.KeyW) dy--; if (k.ArrowDown || k.KeyS) dy++;
  const j = app.joy;
  if (j && j.moved) { const ddx = j.x - j.x0, ddy = j.y - j.y0, l = Math.hypot(ddx, ddy); if (l > 10) { const m = Math.min(1, l / 50); dx = ddx / l * m; dy = ddy / l * m; } }
  const px = g.x, py = g.y;
  move(g, dx, dy, dt);
  if (Math.hypot(g.x - px, g.y - py) > 0.001) { app.trail.unshift([g.x, g.y, g.face]); if (app.trail.length > 200) app.trail.length = 200; }
  const sec = Math.ceil(g.left), ls = Math.ceil(g.listen);
  step(g, dt);
  for (const ev of g.events) {
    if (ev.k === 'sound') giggle(ev.x - g.x, ev.d, ev.loud);
    else if (ev.k === 'found') { sfx.win(); app.fx.push({ k: 'text', x: ev.f.x + ev.f.w / 2, y: ev.f.y - 0.3, txt: `${FRIEND_NAMES[ev.who]} 찾았다!`, t: 0, col: C.gold }); app.fx.push({ k: 'pop', x: ev.f.x + ev.f.w / 2, y: ev.f.y + ev.f.h / 2, who: ev.who, t: 0 }); }
    else if (ev.k === 'empty') { sfx.hurt(); app.fx.push({ k: 'text', x: ev.f.x + ev.f.w / 2, y: ev.f.y - 0.3, txt: `텅 비었어요 −${WRONG_COST}초`, t: 0, col: C.bad }); }
    else if (ev.k === 'far') app.fx.push({ k: 'text', x: g.x, y: g.y - 1, txt: '조금 더 가까이 가요', t: 0, col: C.muted });
  }
  const changed = g.events.some((e) => e.k === 'found' || e.k === 'empty');
  g.events.length = 0;
  if (changed || sec !== Math.ceil(g.left) || ls !== Math.ceil(g.listen)) info();
  $('searchBtn').classList.toggle('near', !!nearest(g));
  if (g.done) {
    app.mode = 'done';
    if (g.done === 'win') setTimeout(() => resultScreen(true), 1300);
    else { sfx.lose(); setTimeout(() => resultScreen(false), 600); }
  }
}

// ───────────── 그리기 ─────────────
const FLOORS = ['#3a2f55', '#33405a', '#45334a', '#2f4a48', '#4a4033', '#3d3560'];
const WOOD = ['#8a5a3a', '#7a6a9a', '#5a8a7a', '#a0664f'];
function drawFurn(f, s, t) {
  const x = f.x * s, y = f.y * s, w = f.w * s, h = f.h * s, p = s * 0.08;
  const wob = f.shake ? Math.sin(t * 50) * f.shake * s * 0.06 : 0;
  ctx.save(); ctx.translate(x + wob, y);
  ctx.globalAlpha = f.searched && !f.who ? 0.55 : 1;
  const wood = WOOD[f.col];
  ctx.fillStyle = 'rgba(0,0,0,.3)'; rr(ctx, p, p * 2, w - p, h - p, s * 0.12); ctx.fill();
  switch (f.k) {
    case 'wardrobe':
      ctx.fillStyle = wood; rr(ctx, p, p, w - p * 2, h - p * 2, s * 0.1); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w / 2, p * 2); ctx.lineTo(w / 2, h - p * 2); ctx.stroke();
      ctx.fillStyle = C.gold; ctx.fillRect(w / 2 - s * 0.1, h / 2, s * 0.06, s * 0.1); ctx.fillRect(w / 2 + s * 0.04, h / 2, s * 0.06, s * 0.1); break;
    case 'bed': {
      ctx.fillStyle = wood; rr(ctx, p, p, w - p * 2, h - p * 2, s * 0.1); ctx.fill();
      ctx.fillStyle = ['#e88aa8', '#8ab4e8', '#9ad49a', '#e8c86a'][f.col]; rr(ctx, p * 2, p * 2, w - p * 4, h - p * 4, s * 0.1); ctx.fill();
      ctx.fillStyle = '#f3efff'; const vert = f.h > f.w;
      if (vert) rr(ctx, p * 3, p * 3, w - p * 6, s * 0.3, s * 0.08); else rr(ctx, p * 3, p * 3, s * 0.3, h - p * 6, s * 0.08); ctx.fill(); break; }
    case 'sofa': {
      ctx.fillStyle = ['#b0557a', '#5578b0', '#6a9a5a', '#a07a40'][f.col]; rr(ctx, p, p, w - p * 2, h - p * 2, s * 0.18); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.18)'; const vert = f.h > f.w;
      if (vert) { rr(ctx, p * 3, p * 3, w - p * 6, h / 2 - p * 4, s * 0.1); ctx.fill(); rr(ctx, p * 3, h / 2 + p, w - p * 6, h / 2 - p * 4, s * 0.1); ctx.fill(); }
      else { rr(ctx, p * 3, p * 3, w / 2 - p * 4, h - p * 6, s * 0.1); ctx.fill(); rr(ctx, w / 2 + p, p * 3, w / 2 - p * 4, h - p * 6, s * 0.1); ctx.fill(); } break; }
    case 'box':
      ctx.fillStyle = '#c49a64'; ctx.fillRect(p * 1.5, p * 1.5, w - p * 3, h - p * 3);
      ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p * 1.5, p * 1.5); ctx.lineTo(w - p * 1.5, h - p * 1.5); ctx.moveTo(w - p * 1.5, p * 1.5); ctx.lineTo(p * 1.5, h - p * 1.5); ctx.stroke(); break;
    case 'curtain':
      ctx.fillStyle = ['#9a4a7a', '#4a6a9a', '#7a4aa0', '#3a7a6a'][f.col]; rr(ctx, p, p, w - p * 2, h - p * 2, s * 0.06); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.lineWidth = 2;
      for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(w * k / 4, p * 2); ctx.lineTo(w * k / 4, h - p * 2); ctx.stroke(); } break;
    case 'chest':
      ctx.fillStyle = '#e0588a'; rr(ctx, p * 1.5, p * 2, w - p * 3, h - p * 3.5, s * 0.1); ctx.fill();
      ctx.fillStyle = C.gold; ctx.fillRect(p * 1.5, h * 0.42, w - p * 3, s * 0.08); ctx.beginPath(); ctx.arc(w / 2, h * 0.46, s * 0.08, 0, 7); ctx.fill(); break;
    case 'basket':
      ctx.fillStyle = '#d4b07a'; ctx.beginPath(); ctx.ellipse(w / 2, h / 2, w / 2 - p, h / 2 - p, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#f3efff'; ctx.beginPath(); ctx.ellipse(w / 2, h / 2, w / 2 - p * 2.5, h / 2 - p * 2.5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#8ab4e8'; ctx.beginPath(); ctx.arc(w * 0.4, h * 0.45, s * 0.12, 0, 7); ctx.fill(); break;
    case 'plant':
      ctx.fillStyle = '#b06a4a'; ctx.beginPath(); ctx.arc(w / 2, h / 2, s * 0.22, 0, 7); ctx.fill();
      ctx.fillStyle = '#5aa86a'; for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3; ctx.beginPath(); ctx.ellipse(w / 2 + Math.cos(a) * s * 0.2, h / 2 + Math.sin(a) * s * 0.2, s * 0.2, s * 0.1, a, 0, 7); ctx.fill(); } break;
    case 'table':
      ctx.fillStyle = wood; ctx.beginPath(); ctx.arc(w / 2, h / 2, w / 2 - p * 1.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#f3efff'; ctx.beginPath(); ctx.arc(w / 2, h / 2, s * 0.1, 0, 7); ctx.fill(); break;
  }
  if (f.searched && !f.who) { ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.font = `700 ${s * 0.32}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✕', w / 2, h / 2); }
  ctx.restore();
}
function draw(t, dt) {
  cvs.begin();
  ctx.fillStyle = '#0c0818'; ctx.fillRect(0, 0, cvs.W, cvs.H);
  const g = app.g;
  if (!g || app.mode === 'title' || app.mode === 'menu') return;
  if (app.mode === 'play') update(dt);
  const lv = g.lv, { ox, oy, s } = cam();
  ctx.save(); ctx.translate(ox, oy);
  // 바닥과 벽
  for (let y = 0; y < lv.H; y++) for (let x = 0; x < lv.W; x++) {
    if (lv.grid[y][x]) { ctx.fillStyle = '#6a5a94'; ctx.fillRect(x * s, y * s, s + 0.5, s + 0.5); ctx.fillStyle = '#4a3d70'; ctx.fillRect(x * s, y * s + s * 0.7, s + 0.5, s * 0.3 + 0.5); }
    else { ctx.fillStyle = FLOORS[lv.room[y][x] % FLOORS.length]; ctx.fillRect(x * s, y * s, s + 0.5, s + 0.5); if ((x + y) % 2) { ctx.fillStyle = 'rgba(255,255,255,.03)'; ctx.fillRect(x * s, y * s, s, s); } }
  }
  for (const f of lv.furn) drawFurn(f, s, t);
  // 찾은 친구는 나비를 따라와요
  g.found.forEach((a, k) => {
    const p = app.trail[Math.min(app.trail.length - 1, (k + 1) * 14)] || [g.x, g.y, 1];
    drawChibi(ctx, PAL(a), p[0] * s, p[1] * s + s * 0.35, s * 0.8, { t: t + k, walk: g.moving, happy: true, flip: p[2] < 0 });
  });
  drawChibi(ctx, NABI, g.x * s, g.y * s + s * 0.35, s * 0.95, { t, walk: g.moving, flip: g.face < 0, arms: 'front' });
  // 깜깜함: 손전등 둘레만 밝게
  const R = LIGHT * s, cx = g.x * s, cy = g.y * s;
  const grd = ctx.createRadialGradient(cx, cy, R * 0.35, cx, cy, R);
  grd.addColorStop(0, 'rgba(8,5,20,0)'); grd.addColorStop(0.75, 'rgba(8,5,20,.55)'); grd.addColorStop(1, 'rgba(8,5,20,.93)');
  ctx.fillStyle = grd; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  ctx.fillStyle = 'rgba(8,5,20,.93)';
  const big = 4000;
  ctx.fillRect(cx - big, cy - big, big * 2, big - R); ctx.fillRect(cx - big, cy + R, big * 2, big);
  ctx.fillRect(cx - big, cy - R, big - R, R * 2); ctx.fillRect(cx + R, cy - R, big, R * 2);
  // 웃음소리 물결 (어둠 위로 보임)
  for (const r of g.rings) {
    if (r.d > HEAR && !r.loud) continue;
    const near = 1 - Math.min(1, r.d / (HEAR + 2));
    for (let k = 0; k < 3; k++) {
      const tt = r.t - k * 0.18; if (tt < 0) continue;
      const a = Math.max(0, 1 - tt / 1.3) * (0.35 + near * 0.6);
      ctx.strokeStyle = `rgba(255,159,192,${a})`; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(r.x * s, r.y * s, s * (0.3 + tt * 1.6), 0, 7); ctx.stroke();
    }
    if (r.t < 1) { ctx.fillStyle = `rgba(255,210,122,${1 - r.t})`; ctx.font = `800 ${s * 0.38}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('킥킥', r.x * s, r.y * s - s * (0.5 + r.t * 0.4)); }
  }
  // 효과
  for (const f of app.fx) {
    f.t += dt;
    if (f.k === 'text') { ctx.globalAlpha = Math.max(0, 1 - f.t / 1.6); ctx.font = `800 ${Math.max(13, s * 0.34)}px sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(12,8,24,.85)'; ctx.strokeText(f.txt, f.x * s, f.y * s - f.t * s * 0.5); ctx.fillStyle = f.col; ctx.fillText(f.txt, f.x * s, f.y * s - f.t * s * 0.5); ctx.globalAlpha = 1; }
    if (f.k === 'pop' && f.t < 1.2) { const up = Math.sin(Math.min(1, f.t * 2) * Math.PI / 2); drawChibi(ctx, PAL(f.who), f.x * s, f.y * s + s * 0.3 - up * s * 0.5, s * 0.9, { t, happy: true, arms: 'up' }); }
  }
  app.fx = app.fx.filter((f) => f.t < 1.6);
  ctx.restore();
  // 화면 밖 소리는 가장자리에 ♪ 로
  for (const r of g.rings) {
    if ((r.d > HEAR && !r.loud) || r.t > 1.2) continue;
    const sx = ox + r.x * s, sy = oy + r.y * s, m = 24;
    if (sx > m && sx < cvs.W - m && sy > 60 && sy < cvs.H - 70) continue;
    const ex = Math.max(m, Math.min(cvs.W - m, sx)), ey = Math.max(60, Math.min(cvs.H - 70, sy));
    ctx.globalAlpha = (1 - r.t / 1.2) * (0.5 + 0.5 * (1 - Math.min(1, r.d / (HEAR + 2))));
    ctx.fillStyle = C.pink; ctx.font = '800 22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('♪', ex, ey); ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
  }
  // 조이스틱
  const j = app.joy;
  if (j && j.moved) {
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(j.x0, j.y0, 50, 0, 7); ctx.stroke();
    const dx = j.x - j.x0, dy = j.y - j.y0, l = Math.hypot(dx, dy), m = Math.min(l, 50);
    ctx.fillStyle = 'rgba(255,159,192,.5)'; ctx.beginPath(); ctx.arc(j.x0 + dx / (l || 1) * m, j.y0 + dy / (l || 1) * m, 20, 0, 7); ctx.fill();
  }
}

loop((dt, t) => draw(t, dt));
window.syasiLeaveGuard = () => (app.mode === 'play' && app.g.found.length > 0) ? '숨바꼭질 중이에요. 나가면 이 집은 처음부터 다시 해야 해요. 나갈까요?' : '';
app.start = start; app.search = doSearch;
titleScreen();
