// 콩이의 미니골프: 화면, 입력, 그리기, 저장
import { COURSES, HOLES, MAX_STROKES } from './data.js';
import { loadHole, shoot, step, spinSeg, starsFor, scoreName, BALL_R, CUP_R } from './game.js';
import { drawChibi, PALETTES, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, canvas, paint, load, save, loop, label, C } from '../../../assets/kemo/ui.js';
import { sfx, beep, noise } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_golf_save_v1', BEST_KEY = 'kemo_golf_best';
const $ = (id) => document.getElementById(id);
const app = { mode: 'title', g: null, aim: null, L: null, splash: [], cheer: 0, save: load(SAVE_KEY, { h: {} }) };
window.__golf = app;
const cvs = canvas('cv', layout), ctx = cvs.ctx;

const totalStars = () => Object.values(app.save.h).reduce((a, v) => a + v.st, 0);
const unlocked = (i) => i === 0 || app.save.h[i - 1] != null || app.save.h[i] != null || (i % 6 === 0 && app.save.h[i - 1] != null);
const starStr = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
function persist() { save(SAVE_KEY, app.save); save(BEST_KEY, totalStars()); }

function layout(W, H) {
  const top = 52, bot = W <= 480 ? 58 : 20;
  const sc = Math.min((W - 16) / 360, (H - top - bot) / 560);
  app.L = { sc, ox: (W - 360 * sc) / 2, oy: top + (H - top - bot - 560 * sc) / 2 };
}
const toS = (x, y) => [app.L.ox + x * app.L.sc, app.L.oy + y * app.L.sc];

// ───────────── 창 ─────────────
function titleScreen() {
  app.mode = 'title'; setPlayUI(false);
  const done = Object.keys(app.save.h).length;
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">콩이의</div>
    <h1>미니<em>골프</em></h1>
    <p class="lead">공을 당겨서 톡! 벽에 튕기고 풍차를 피해 컵에 쏙 넣어요.<br>코스 3곳, 18홀을 적은 타수로 돌아 봐요.</p>
    <div class="stats"><div><b>${done}/${HOLES.length}</b><span>마친 홀</span></div><div><b>${totalStars()}</b><span>모은 별</span></div><div><b>${HOLES.length * 3}</b><span>별 최대</span></div></div>
    <div class="btns col">
      <button class="btn primary block" data-act="cont">${done ? '이어 하기' : '시작하기'}</button>
      <button class="btn block" data-act="pick">홀 고르기</button>
      <button class="btn block" data-act="help">하는 방법</button>
    </div></div>`, 'narrow');
  paint($('pv'), 220, 100, (x) => { drawChibi(x, PALETTES.dog, 90, 96, 88, { t: 1, arms: 'up', happy: true }); x.fillStyle = '#fff'; x.beginPath(); x.arc(150, 88, 7, 0, 7); x.fill(); x.fillStyle = '#ff6b8a'; x.fillRect(172, 40, 2, 50); x.beginPath(); x.moveTo(174, 40); x.lineTo(196, 48); x.lineTo(174, 56); x.fill(); });
  bind({ cont: () => start(nextHole()), pick: pickScreen, help: () => helpScreen(titleScreen) });
}
function nextHole() { for (let i = 0; i < HOLES.length; i++) if (app.save.h[i] == null) return i; return 0; }
function pickScreen() {
  app.mode = 'menu'; setPlayUI(false);
  show(`<div class="head"><h2>홀 고르기</h2><button class="x" data-act="back" aria-label="뒤로">✕</button></div>
    ${COURSES.map((c, ci) => `<h3 class="th">${c.name}</h3><div class="grid lvs">${HOLES.map((h, i) => [h, i]).filter(([h]) => h.c === ci).map(([h, i]) => {
      const r = app.save.h[i], open = unlocked(i);
      return `<button class="tile lv" data-act="go" data-i="${i}" ${open ? '' : 'disabled'}>${open ? i + 1 : '🔒'}<small>${r ? starStr(r.st) : '파 ' + h.par}</small></button>`; }).join('')}</div>`).join('')}
    <p class="muted" style="font-size:13px;margin:10px 0 0">앞 홀을 마치면 다음 홀이 열려요.</p>`, 'narrow');
  bind({ back: titleScreen, go: (b) => start(+b.dataset.i) });
}
function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>치기</h3>
      <p>화면 어디든 누른 채로 <b>치고 싶은 방향의 반대쪽</b>으로 끌었다가 놓아요. 많이 당길수록 세게 나가요. 화살표가 공이 갈 방향이에요.</p>
      <h3>코스</h3>
      <ul><li>🟫 모래: 공이 확 느려져요.</li><li>💧 물: 빠지면 친 자리로 돌아가고 1타가 더해져요.</li><li>➡️ 비탈: 화살표 쪽으로 공이 밀려요.</li><li>🍄 버섯: 세게 튕겨 내요.</li><li>🌀 풍차: 날개가 빙글빙글 돌아요. 틈을 노려요!</li></ul>
      <h3>별</h3>
      <p>파보다 적게 치면 ★★★, 파면 ★★, 그보다 많으면 ★. ${MAX_STROKES}타가 되면 그 홀은 끝나요.</p>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}
function pauseScreen() {
  app.mode = 'pause';
  const h = app.g.h;
  show(`<div class="title"><h1>${app.g.i + 1}번 홀 · ${h.name}</h1><p class="lead">파 ${h.par} · 지금 ${app.g.strokes}타</p>
    <div class="btns col"><button class="btn primary block" data-act="resume">계속하기</button>
    <button class="btn block" data-act="restart">이 홀 처음부터</button>
    <button class="btn block" data-act="pick">홀 고르기</button>
    <button class="btn block" data-act="help">하는 방법</button></div></div>`, 'narrow');
  bind({ resume, restart: () => start(app.g.i), pick: pickScreen, help: () => helpScreen(pauseScreen) });
}
function resume() { hide(); app.mode = 'play'; setPlayUI(true); }
function resultScreen(gaveUp) {
  app.mode = 'result'; setPlayUI(false);
  const g = app.g, i = g.i, par = g.h.par, s = g.strokes;
  const st = gaveUp ? 1 : starsFor(s, par), old = app.save.h[i];
  const rec = !old || s < old.s;
  app.save.h[i] = { s: old ? Math.min(old.s, s) : s, st: Math.max(st, old ? old.st : 0) };
  persist();
  const last = i === HOLES.length - 1;
  const courseDone = (i % 6 === 5);
  let card = '';
  if (courseDone) {
    const ci = g.h.c, list = HOLES.map((h, k) => [h, k]).filter(([h]) => h.c === ci);
    const tot = list.reduce((a, [, k]) => a + (app.save.h[k] ? app.save.h[k].s : 0), 0), tp = list.reduce((a, [h]) => a + h.par, 0);
    card = `<p class="lead"><b>${COURSES[ci].name}</b> 최고 기록 합계 ${tot}타 (파 ${tp})</p>`;
  }
  show(`<div class="title"><canvas id="pv"></canvas>
    <h1>${gaveUp ? '이번 홀은 <em>여기까지</em>' : `<em>${scoreName(s, par)}</em>`}</h1>
    <p class="gain">${starStr(st)}</p>
    <p class="lead">${i + 1}번 홀 · ${s}타 (파 ${par})${old && rec && !gaveUp ? '<br><span class="gold">기록 갱신!</span>' : ''}</p>${card}
    <div class="btns col">${last ? '' : '<button class="btn primary block" data-act="next">다음 홀</button>'}
    <button class="btn block" data-act="again">다시 치기</button><button class="btn block" data-act="pick">홀 고르기</button></div></div>`, 'narrow');
  paint($('pv'), 220, 100, (x) => drawChibi(x, PALETTES.dog, 110, 96, 88, { t: 2, arms: gaveUp ? 'down' : 'up', happy: !gaveUp }));
  bind({ next: () => start(i + 1), again: () => start(i), pick: pickScreen });
}

// ───────────── 진행 ─────────────
function start(i) { app.g = loadHole(i); app.aim = null; app.splash = []; app.cheer = 0; layout(cvs.W, cvs.H); hide(); app.mode = 'play'; setPlayUI(true); info(); }
function setPlayUI(on) { $('bar').hidden = !on; $('pauseBtn').hidden = !on; }
function info() {
  const g = app.g;
  $('bar').innerHTML = `<span class="nm">${COURSES[g.h.c].name} · ${g.h.name}</span><span>${g.i + 1}번 홀</span><span>파 <b>${g.h.par}</b></span><span>타수 <b>${g.strokes}</b></span>`;
}
function aimVec(e) {
  const a = app.aim, dx = a.x0 - e.clientX, dy = a.y0 - e.clientY;
  const len = Math.hypot(dx, dy), max = Math.min(170, Math.max(110, cvs.H * 0.2));
  return { ang: Math.atan2(dy, dx), pow: Math.min(1, len / max), len };
}
cvs.cv.addEventListener('pointerdown', (e) => {
  if (app.mode !== 'play' || app.g.moving || app.g.sunk) return;
  app.aim = { x0: e.clientX, y0: e.clientY, ang: 0, pow: 0 };
  cvs.cv.setPointerCapture(e.pointerId);
});
cvs.cv.addEventListener('pointermove', (e) => { if (app.aim) Object.assign(app.aim, aimVec(e)); });
cvs.cv.addEventListener('pointerup', (e) => {
  if (!app.aim) return;
  const v = aimVec(e); app.aim = null;
  if (v.len < 12 || app.mode !== 'play') return;
  if (shoot(app.g, v.ang, v.pow)) { beep(700 - v.pow * 300, 0.05, { type: 'triangle', vol: 0.2 }); noise(0.04, { freq: 3000, vol: 0.15 }); info(); }
});
cvs.cv.addEventListener('pointercancel', () => { app.aim = null; });
$('pauseBtn').onclick = () => { if (app.mode === 'play') pauseScreen(); };

function handleEvents() {
  const g = app.g;
  for (const e of g.events) {
    if (e.k === 'wall') beep(220, 0.03, { type: 'square', vol: 0.06 });
    else if (e.k === 'bump') beep(880, 0.08, { type: 'sine', to: 1300, vol: 0.15 });
    else if (e.k === 'water') { noise(0.3, { freq: 700, vol: 0.3 }); app.splash.push({ x: e.x, y: e.y, t: 0 }); info(); }
    else if (e.k === 'sink') { sfx.win(); app.cheer = 1.6; app.mode = 'sunk'; setTimeout(() => resultScreen(false), 1300); }
    else if (e.k === 'giveup') { app.mode = 'sunk'; sfx.lose(); setTimeout(() => resultScreen(true), 600); }
  }
  g.events.length = 0;
}

// ───────────── 그리기 ─────────────
function shape(a) { // 사각형 또는 원 경로
  if (a.r != null) { const [x, y] = toS(a.cx, a.cy); ctx.beginPath(); ctx.arc(x, y, a.r * app.L.sc, 0, Math.PI * 2); }
  else { const [x, y] = toS(a.x, a.y); ctx.beginPath(); ctx.rect(x, y, a.w * app.L.sc, a.h * app.L.sc); }
}
function poly(p) { ctx.beginPath(); p.forEach(([x, y], k) => { const [sx, sy] = toS(x, y); k ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); }); ctx.closePath(); }
function draw(t, dt) {
  cvs.begin();
  const W = cvs.W, H = cvs.H;
  ctx.fillStyle = '#1a1430'; ctx.fillRect(0, 0, W, H);
  const g = app.g, L = app.L;
  if (!g || !L || app.mode === 'title' || app.mode === 'menu') return;
  const h = g.h, sc = L.sc, course = COURSES[h.c];
  // 바깥 테두리 안을 잔디로
  ctx.save(); poly(h.walls[0]); ctx.fillStyle = course.grass[0]; ctx.fill(); ctx.clip();
  ctx.fillStyle = course.grass[1];
  for (let k = 0; k < 20; k++) { const [, y] = toS(0, k * 30); if (k % 2) ctx.fillRect(0, y, W, 30 * sc); }
  for (const s of h.slope || []) {
    shape(s); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill();
    const a = Math.atan2(s.fy, s.fx), off = (t * 30) % 30;
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 3 * sc;
    for (let yy = s.y + 20; yy < s.y + s.h; yy += 40) for (let xx = s.x + 20; xx < s.x + s.w; xx += 40) {
      const cx = xx + Math.cos(a) * (off - 15), cy = yy + Math.sin(a) * (off - 15); const [px, py] = toS(cx, cy);
      ctx.save(); ctx.translate(px, py); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-8 * sc, -7 * sc); ctx.lineTo(0, 0); ctx.lineTo(-8 * sc, 7 * sc); ctx.stroke(); ctx.restore();
    }
  }
  for (const s of h.sand || []) { shape(s); ctx.fillStyle = '#ecd59a'; ctx.fill(); ctx.strokeStyle = '#d8bd7a'; ctx.lineWidth = 2; ctx.stroke(); }
  for (const w of h.water || []) {
    shape(w); ctx.fillStyle = '#4aa8e8'; ctx.fill(); ctx.strokeStyle = '#8fd4ff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.save(); shape(w); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
    const bx = w.r != null ? w.cx - w.r : w.x, by = w.r != null ? w.cy - w.r : w.y, bw = w.r != null ? w.r * 2 : w.w, bh = w.r != null ? w.r * 2 : w.h;
    for (let yy = by + 12; yy < by + bh; yy += 18) { ctx.beginPath(); for (let xx = bx; xx <= bx + bw; xx += 6) { const [px, py] = toS(xx, yy + Math.sin(xx * 0.08 + t * 2 + yy) * 2.5); xx === bx ? ctx.moveTo(px, py) : ctx.lineTo(px, py); } ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
  // 컵과 깃발
  const [cx, cy] = toS(...h.cup);
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.arc(cx, cy, (CUP_R + 4) * sc, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1f2a24'; ctx.beginPath(); ctx.arc(cx, cy, CUP_R * sc, 0, Math.PI * 2); ctx.fill();
  if (!g.sunk || app.cheer > 0) {
    ctx.fillStyle = '#f3efff'; ctx.fillRect(cx - 1, cy - 44 * sc, 2.5, 44 * sc);
    const wv = Math.sin(t * 4) * 3 * sc;
    ctx.fillStyle = '#ff6b8a'; ctx.beginPath(); ctx.moveTo(cx + 1, cy - 44 * sc); ctx.lineTo(cx + 24 * sc, cy - 37 * sc + wv); ctx.lineTo(cx + 1, cy - 29 * sc); ctx.fill();
  }
  // 티
  const [tx, ty] = toS(...h.tee); ctx.fillStyle = 'rgba(255,255,255,.25)'; rr(ctx, tx - 14 * sc, ty - 6 * sc, 28 * sc, 12 * sc, 4 * sc); ctx.fill();
  // 버섯
  for (const [x, y, r] of h.bump || []) {
    const [px, py] = toS(x, y), R = r * sc;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.arc(px + 2, py + 3, R, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff7aa8'; ctx.beginPath(); ctx.arc(px, py, R, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; for (const [ox, oy, rr2] of [[-0.4, -0.3, 0.22], [0.35, -0.1, 0.18], [0, 0.4, 0.16]]) { ctx.beginPath(); ctx.arc(px + ox * R, py + oy * R, rr2 * R, 0, Math.PI * 2); ctx.fill(); }
  }
  // 벽
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  h.walls.forEach((p, k) => {
    poly(p);
    if (k) { ctx.fillStyle = '#8a5a3a'; ctx.fill(); }
    ctx.strokeStyle = '#6b4129'; ctx.lineWidth = 9 * sc; ctx.stroke();
    ctx.strokeStyle = '#b07a4e'; ctx.lineWidth = 4 * sc; ctx.stroke();
  });
  // 풍차
  for (const s of h.spin || []) {
    const [a, c] = spinSeg(s, g.t);
    const [ax, ay] = toS(...a), [bx, by] = toS(...c), [mx, my] = toS(s.x, s.y);
    ctx.strokeStyle = '#3a2d63'; ctx.lineWidth = 10 * sc; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 6 * sc; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = '#e8566e'; ctx.beginPath(); ctx.arc(mx, my, 8 * sc, 0, Math.PI * 2); ctx.fill();
  }
  // 콩이 (티 옆)
  drawChibi(ctx, PALETTES.dog, tx - 34 * sc, ty + 22 * sc, 60 * sc, { t, arms: app.cheer > 0 ? 'up' : (app.aim ? 'front' : 'down'), happy: true });
  // 조준
  const b = g.ball, [bx, by] = toS(b.x, b.y);
  if (app.aim && app.aim.pow > 0) {
    const a = app.aim, len = (30 + a.pow * 110) * sc;
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.setLineDash([5, 7]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a.ang) * len * 2.2, by + Math.sin(a.ang) * len * 2.2); ctx.stroke(); ctx.setLineDash([]);
    const col = a.pow < 0.5 ? '#6fdc8c' : a.pow < 0.8 ? '#ffd27a' : '#ff7b8a';
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 5 * sc;
    const ex = bx + Math.cos(a.ang) * len, ey = by + Math.sin(a.ang) * len;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(a.ang); ctx.beginPath(); ctx.moveTo(10 * sc, 0); ctx.lineTo(-4 * sc, -8 * sc); ctx.lineTo(-4 * sc, 8 * sc); ctx.fill(); ctx.restore();
    label(ctx, Math.round(a.pow * 100) + '%', bx, by - 24 * sc, { size: 13, color: col });
  }
  // 공
  if (!g.sunk) {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(bx + 2, by + 3, BALL_R * sc, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by, BALL_R * sc, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8d0ea'; ctx.beginPath(); ctx.arc(bx + 2 * sc, by + 2 * sc, BALL_R * sc * 0.45, 0, Math.PI * 2); ctx.fill();
    if (!g.moving && !app.aim && app.mode === 'play') { ctx.strokeStyle = `rgba(255,255,255,${0.4 + 0.3 * Math.sin(t * 5)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bx, by, (BALL_R + 7) * sc, 0, Math.PI * 2); ctx.stroke(); }
  }
  for (const s of app.splash) { s.t += dt; const [px, py] = toS(s.x, s.y); ctx.strokeStyle = `rgba(255,255,255,${1 - s.t})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, (8 + s.t * 30) * sc, 0, Math.PI * 2); ctx.stroke(); }
  app.splash = app.splash.filter((s) => s.t < 1);
  if (app.cheer > 0) { app.cheer -= dt; label(ctx, scoreName(g.strokes, h.par), W / 2, H * 0.45, { size: 34, color: C.gold }); }
}

loop((dt, t) => {
  const g = app.g;
  if (g && (app.mode === 'play' || app.mode === 'sunk')) { step(g, dt); if (app.mode === 'play' || g.events.length) handleEvents(); }
  else if (g && app.mode === 'pause') {}
  draw(t, dt);
});
window.syasiLeaveGuard = () => (app.mode === 'play' && app.g.strokes > 0) ? '홀을 도는 중이에요. 나가면 이 홀은 처음부터 다시 쳐야 해요. 나갈까요?' : '';
app.start = start; app.shoot = (a, p) => { shoot(app.g, a, p); info(); };
titleScreen();
