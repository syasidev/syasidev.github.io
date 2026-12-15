// 콩이의 기찻길: 화면, 입력, 그리기, 저장
import { makeLevel, trace, rotate, conn, starsFor, LEVEL_COUNT, DX, DY, OPP, N, E, S, W } from './game.js';
import { drawChibi, drawBust, PALETTES, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, canvas, paint, load, save, loop, label, C, FONT } from '../../../assets/kemo/ui.js';
import { sfx, beep, noise } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_train_save_v1', BEST_KEY = 'kemo_train_best';
const $ = (id) => document.getElementById(id);
// 역에서 기다리는 친구 (판마다 돌아가며)
const RIDERS = ['cat', 'fox', 'wolf', 'bear', 'rabbit', 'hamster', 'tanuki'];
const app = { mode: 'title', lv: null, i: 0, moves: 0, L: null, anim: {}, run: null, lit: null, save: load(SAVE_KEY, { lv: {} }) };
window.__train = app;

const cvs = canvas('cv', layout);
const ctx = cvs.ctx;

const totalStars = () => Object.values(app.save.lv).reduce((a, v) => a + v, 0);
const unlocked = (i) => i === 0 || app.save.lv[i - 1] != null || app.save.lv[i] != null;
function persist() { save(SAVE_KEY, app.save); save(BEST_KEY, totalStars()); }
const starStr = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

function layout(Wd, H) {
  const lv = app.lv; if (!lv) { app.L = null; return; }
  const top = 60, bot = 100;
  const cs = Math.floor(Math.min((Wd - 24) / (lv.w + 2.2), (H - top - bot) / (lv.h + 0.6), 96));
  app.L = { cs, ox: Math.round((Wd - lv.w * cs) / 2), oy: Math.round(top + (H - top - bot - lv.h * cs) / 2) };
}

// ───────────── 창 ─────────────
function titleScreen() {
  app.mode = 'title'; setPlayUI(false);
  const n = Object.keys(app.save.lv).length;
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">콩이의</div>
    <h1>기찻<em>길</em></h1>
    <p class="lead">선로 조각을 눌러 돌려서 터널부터 역까지 길을 이어요.<br>길이 이어지면 콩이가 기차를 몰고 친구를 태우러 가요!</p>
    <div class="stats"><div><b>${n}/${LEVEL_COUNT}</b><span>깬 판</span></div><div><b>${totalStars()}</b><span>모은 별</span></div><div><b>${LEVEL_COUNT * 3}</b><span>별 최대</span></div></div>
    <div class="btns col">
      <button class="btn primary block" data-act="cont">${n ? '이어 하기' : '시작하기'}</button>
      <button class="btn block" data-act="pick">판 고르기</button>
      <button class="btn block" data-act="help">하는 방법</button>
    </div></div>`, 'narrow');
  paint($('pv'), 240, 100, (x) => { drawTrainAt(x, 130, 70, 0, 1.2, 0.3); });
  bind({ cont: () => start(nextLevel()), pick: pickScreen, help: () => helpScreen(titleScreen) });
}
function nextLevel() { for (let i = 0; i < LEVEL_COUNT; i++) if (app.save.lv[i] == null) return i; return LEVEL_COUNT - 1; }
function pickScreen() {
  app.mode = 'menu'; setPlayUI(false);
  show(`<div class="head"><h2>판 고르기</h2><button class="x" data-act="back" aria-label="뒤로">✕</button></div>
    <div class="grid lvs">${Array.from({ length: LEVEL_COUNT }, (_, i) => { const st = app.save.lv[i], open = unlocked(i); return `<button class="tile lv" data-act="go" data-i="${i}" ${open ? '' : 'disabled'}>${open ? i + 1 : '🔒'}<small>${st != null ? starStr(st) : '&nbsp;'}</small></button>`; }).join('')}</div>
    <p class="muted" style="font-size:13px;margin:10px 0 0">앞 판을 깨면 다음 판이 열려요.</p>`, 'narrow');
  bind({ back: titleScreen, go: (b) => start(+b.dataset.i) });
}
function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>길 잇기</h3>
      <p>선로 조각을 누를 때마다 시계 방향으로 한 번 돌아가요. 왼쪽 <b>터널</b>에서 오른쪽 <b>역</b>까지 끊기지 않게 이어 주세요.</p>
      <h3>반짝이는 선로</h3>
      <p>터널에서부터 이어진 선로는 금색으로 빛나요. 어디까지 이어졌는지 보면서 풀어요.</p>
      <h3>별</h3>
      <p>가장 적게 돌려서 풀면 ★★★, 4번까지 더 돌리면 ★★예요. 쓸모없는 조각도 섞여 있어요!</p>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}
function pauseScreen() {
  app.mode = 'pause';
  show(`<div class="title"><h1>${app.i + 1}번 판</h1><p class="lead">돌린 횟수 ${app.moves} · 최소 ${app.lv.min}</p>
    <div class="btns col"><button class="btn primary block" data-act="resume">계속하기</button>
    <button class="btn block" data-act="restart">처음부터</button>
    <button class="btn block" data-act="pick">판 고르기</button>
    <button class="btn block" data-act="help">하는 방법</button></div></div>`, 'narrow');
  bind({ resume, restart: () => start(app.i), pick: pickScreen, help: () => helpScreen(pauseScreen) });
}
function resume() { hide(); app.mode = 'play'; setPlayUI(true); }
function resultScreen() {
  app.mode = 'result'; setPlayUI(false);
  const st = starsFor(app.moves, app.lv.min), old = app.save.lv[app.i];
  if (old == null || st > old) app.save.lv[app.i] = st;
  persist();
  const rider = RIDERS[app.i % RIDERS.length];
  const last = app.i === LEVEL_COUNT - 1;
  show(`<div class="title"><canvas id="pv"></canvas>
    <h1>${app.i + 1}번 판 <em>도착!</em></h1>
    <p class="gain">${starStr(st)}</p>
    <p class="lead">돌린 횟수 ${app.moves} (최소 ${app.lv.min})${old != null && st > old ? '<br><span class="gold">기록 갱신!</span>' : ''}</p>
    <div class="btns col">${last ? '' : '<button class="btn primary block" data-act="next">다음 판</button>'}
    <button class="btn block" data-act="again">다시 하기</button><button class="btn block" data-act="pick">판 고르기</button></div></div>`, 'narrow');
  paint($('pv'), 220, 100, (x) => { drawChibi(x, PALETTES.dog, 70, 96, 84, { t: 1, arms: 'up', happy: true }); drawChibi(x, PALETTES[rider], 150, 96, 84, { t: 2, arms: 'up', happy: true, flip: true }); });
  bind({ next: () => start(app.i + 1), again: () => start(app.i), pick: pickScreen });
}

// ───────────── 진행 ─────────────
function start(i) {
  app.i = i; app.lv = makeLevel(i); app.moves = 0; app.run = null; app.anim = {};
  app.mode = 'play'; layout(cvs.W, cvs.H); hide(); setPlayUI(true); refresh();
}
function setPlayUI(on) { $('bar').hidden = !on; $('pauseBtn').hidden = !on; }
function refresh() {
  const tr = trace(app.lv);
  app.lit = new Set(tr.cells.map(([x, y]) => x + ',' + y));
  $('info').innerHTML = `<span>${app.i + 1}번 판</span><span>돌린 횟수 <b>${app.moves}</b></span><span>최소 <b>${app.lv.min}</b></span>`;
  if (tr.ok) {
    app.run = { cells: tr.cells, s: -2.2, done: false };
    app.mode = 'run'; $('pauseBtn').hidden = true;
    sfx.up(); setTimeout(() => beep(880, 0.25, { type: 'triangle', vol: 0.15 }), 300);
  }
}
$('pauseBtn').onclick = () => { if (app.mode === 'play') pauseScreen(); };
$('resetBtn').onclick = () => { if (app.mode === 'play') start(app.i); };

cvs.cv.addEventListener('pointerdown', (e) => {
  if (app.mode !== 'play' || !app.L) return;
  const { cs, ox, oy } = app.L;
  const x = Math.floor((e.clientX - ox) / cs), y = Math.floor((e.clientY - oy) / cs);
  if (x < 0 || y < 0 || x >= app.lv.w || y >= app.lv.h) return;
  if (!rotate(app.lv, x, y)) { beep(200, 0.05, { type: 'sine', vol: 0.08 }); return; }
  app.moves++;
  app.anim[x + ',' + y] = 1; // 돌아가는 동안 -90도에서 0도로
  noise(0.05, { freq: 2500, vol: 0.12 });
  refresh();
});

// ───────────── 선로 위치 ─────────────
// 칸 안의 진행 비율 f에 대한 점과 방향 (칸 크기 1 기준, 칸 중심 0,0)
function cellPoint(from, to, f) {
  const ax = DX[from] * 0.5, ay = DY[from] * 0.5, bx = DX[to] * 0.5, by = DY[to] * 0.5;
  if (from === OPP[to]) return { x: ax + (bx - ax) * f, y: ay + (by - ay) * f, a: Math.atan2(by - ay, bx - ax) };
  const cx = ax + bx, cy = ay + by; // 두 변이 만나는 모서리
  const a0 = Math.atan2(ay - cy, ax - cx), a1 = Math.atan2(by - cy, bx - cx);
  let d = a1 - a0; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
  const a = a0 + d * f;
  return { x: cx + Math.cos(a) * 0.5, y: cy + Math.sin(a) * 0.5, a: a + Math.sign(d) * Math.PI / 2 };
}
// 길 전체에서 s칸째 위치 (s<0 은 터널 밖, 끝을 넘으면 역 안)
function pathPoint(cells, s) {
  const { cs, ox, oy } = app.L;
  if (s < 0) { const [x, y] = cells[0]; return { x: ox + (x - 0.5 + s) * cs + cs / 2, y: oy + (y + 0.5) * cs, a: 0 }; }
  if (s >= cells.length) { const [x, y] = cells[cells.length - 1]; return { x: ox + (x + 0.5 + (s - cells.length) + 0.5) * cs, y: oy + (y + 0.5) * cs, a: 0 }; }
  const k = Math.floor(s), [x, y, from, to] = cells[k];
  const p = cellPoint(from, to, s - k);
  return { x: ox + (x + 0.5 + p.x) * cs, y: oy + (y + 0.5 + p.y) * cs, a: p.a };
}

// ───────────── 그리기 ─────────────
function drawTrack(x, bits, cs, lit) {
  // 칸 중심 기준으로 그린다
  const rail = lit ? '#ffd27a' : '#c9bfe6', sleep = lit ? '#b0844a' : '#7a6a5a';
  const segs = [];
  const dirs = [N, E, S, W].filter((d) => bits & d);
  if (dirs.length !== 2) return;
  const [d1, d2] = dirs;
  // 침목
  for (let i = 0; i <= 4; i++) {
    const p = cellPoint(d1, d2, (i + 0.5) / 5);
    x.save(); x.translate(p.x * cs, p.y * cs); x.rotate(p.a);
    x.fillStyle = sleep; x.fillRect(-cs * 0.05, -cs * 0.2, cs * 0.1, cs * 0.4);
    x.restore();
  }
  // 레일 두 줄
  x.strokeStyle = rail; x.lineWidth = Math.max(2, cs * 0.045); x.lineCap = 'butt';
  for (const off of [-0.13, 0.13]) {
    x.beginPath();
    for (let i = 0; i <= 12; i++) {
      const p = cellPoint(d1, d2, i / 12), nx = -Math.sin(p.a), ny = Math.cos(p.a);
      const px = (p.x + nx * off) * cs, py = (p.y + ny * off) * cs;
      if (i) x.lineTo(px, py); else x.moveTo(px, py);
    }
    x.stroke();
  }
  if (lit) { x.save(); x.globalAlpha = 0.25; x.strokeStyle = '#ffd27a'; x.lineWidth = cs * 0.38; x.beginPath(); for (let i = 0; i <= 12; i++) { const p = cellPoint(d1, d2, i / 12); if (i) x.lineTo(p.x * cs, p.y * cs); else x.moveTo(p.x * cs, p.y * cs); } x.stroke(); x.restore(); }
}

// 기차 한 칸 (기관차 kind 0, 객차 1)
function drawCar(x, px, py, a, sz, kind, rider, t) {
  x.save(); x.translate(px, py); x.rotate(a);
  x.fillStyle = 'rgba(0,0,0,.25)'; rr(x, -sz * 0.42, -sz * 0.24, sz * 0.84, sz * 0.52, sz * 0.1); x.fill();
  if (kind === 0) {
    x.fillStyle = '#e8566e'; rr(x, -sz * 0.4, -sz * 0.26, sz * 0.8, sz * 0.52, sz * 0.12); x.fill();
    x.fillStyle = '#3a2d63'; x.beginPath(); x.arc(sz * 0.22, 0, sz * 0.14, 0, Math.PI * 2); x.fill(); // 굴뚝
    x.fillStyle = '#ffd27a'; x.beginPath(); x.arc(sz * 0.42, 0, sz * 0.07, 0, Math.PI * 2); x.fill(); // 불빛
  } else {
    x.fillStyle = ['#7a9ae0', '#6cc58a', '#f2c94c'][rider % 3]; rr(x, -sz * 0.4, -sz * 0.26, sz * 0.8, sz * 0.52, sz * 0.12); x.fill();
  }
  x.restore();
}
function drawTrainAt(x, px, py, a, sz, t) {
  drawCar(x, px, py, a, sz * 40, 0, 0, t);
  drawChibi(x, PALETTES.dog, px - 8, py + 6, 44, { t, arms: 'front', happy: true });
}

function draw(t, dt) {
  cvs.begin();
  const Wd = cvs.W, H = cvs.H;
  ctx.fillStyle = '#1a1430'; ctx.fillRect(0, 0, Wd, H);
  const lv = app.lv, L = app.L;
  if (!lv || !L) return;
  const { cs, ox, oy } = L;
  // 땅
  ctx.fillStyle = '#243a35'; rr(ctx, ox - 8, oy - 8, lv.w * cs + 16, lv.h * cs + 16, 16); ctx.fill();
  for (let y = 0; y < lv.h; y++) for (let x = 0; x < lv.w; x++) {
    ctx.fillStyle = (x + y) % 2 ? '#2c4a40' : '#30513f';
    ctx.fillRect(ox + x * cs, oy + y * cs, cs, cs);
  }
  // 꾸미기
  for (const d of lv.deco) {
    const cx = ox + (d.x + 0.5) * cs, cy = oy + (d.y + 0.5) * cs;
    if (d.k === 'tree') { ctx.fillStyle = '#6b4a2e'; ctx.fillRect(cx - cs * 0.05, cy, cs * 0.1, cs * 0.25); ctx.fillStyle = '#4fae6a'; ctx.beginPath(); ctx.arc(cx, cy - cs * 0.05, cs * 0.25, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#6fdc8c'; ctx.beginPath(); ctx.arc(cx - cs * 0.07, cy - cs * 0.12, cs * 0.1, 0, Math.PI * 2); ctx.fill(); }
    else if (d.k === 'rock') { ctx.fillStyle = '#8a8aa0'; ctx.beginPath(); ctx.ellipse(cx, cy + cs * 0.05, cs * 0.25, cs * 0.18, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#a8a8c0'; ctx.beginPath(); ctx.ellipse(cx - cs * 0.06, cy - cs * 0.02, cs * 0.1, cs * 0.06, 0, 0, Math.PI * 2); ctx.fill(); }
    else { for (let k = 0; k < 3; k++) { ctx.fillStyle = ['#ff9fc0', '#ffd27a', '#b99cff'][k]; ctx.beginPath(); ctx.arc(cx + (k - 1) * cs * 0.18, cy + (k % 2) * cs * 0.12, cs * 0.07, 0, Math.PI * 2); ctx.fill(); } }
  }
  // 선로
  for (let y = 0; y < lv.h; y++) for (let x = 0; x < lv.w; x++) {
    const tile = lv.grid[y][x]; if (!tile) continue;
    const key = x + ',' + y;
    let ang = 0;
    if (app.anim[key]) { app.anim[key] = Math.max(0, app.anim[key] - dt * 7); ang = -app.anim[key] * Math.PI / 2; if (!app.anim[key]) delete app.anim[key]; }
    ctx.save(); ctx.translate(ox + (x + 0.5) * cs, oy + (y + 0.5) * cs); ctx.rotate(ang);
    ctx.fillStyle = 'rgba(255,255,255,.06)'; rr(ctx, -cs * 0.46, -cs * 0.46, cs * 0.92, cs * 0.92, cs * 0.14); ctx.fill();
    drawTrack(ctx, conn(tile), cs, app.lit.has(key));
    ctx.restore();
  }
  // 터널 (왼쪽)
  const ty = oy + (lv.r0 + 0.5) * cs;
  ctx.fillStyle = '#5a4a8a'; ctx.beginPath(); ctx.arc(ox - cs * 0.15, ty, cs * 0.42, Math.PI / 2, Math.PI * 1.5); ctx.lineTo(ox, ty - cs * 0.42); ctx.lineTo(ox, ty + cs * 0.42); ctx.fill();
  ctx.fillStyle = '#120c22'; ctx.beginPath(); ctx.arc(ox - cs * 0.1, ty, cs * 0.28, Math.PI / 2, Math.PI * 1.5); ctx.lineTo(ox, ty - cs * 0.28); ctx.lineTo(ox, ty + cs * 0.28); ctx.fill();
  label(ctx, '터널', ox - cs * 0.45, ty - cs * 0.55, { size: Math.max(11, cs * 0.18), color: C.muted, lw: 3 });
  // 역 (오른쪽)
  const sx = ox + lv.w * cs, sy = oy + (lv.r1 + 0.5) * cs;
  ctx.fillStyle = '#c9bfe6'; ctx.fillRect(sx, sy - cs * 0.13 - 2, cs * 0.9, 3); ctx.fillRect(sx, sy + cs * 0.13 - 1, cs * 0.9, 3);
  ctx.fillStyle = '#7a5ad0'; rr(ctx, sx + cs * 0.1, sy - cs * 0.62, cs * 0.75, cs * 0.3, 6); ctx.fill();
  label(ctx, '역', sx + cs * 0.48, sy - cs * 0.47, { size: Math.max(12, cs * 0.2), lw: 3 });
  const rider = RIDERS[app.i % RIDERS.length];
  const arrived = app.run && app.run.s > app.run.cells.length - 0.3;
  drawChibi(ctx, PALETTES[rider], sx + cs * 0.55, sy + cs * 0.75, cs * 0.75, { t, arms: arrived || app.run ? 'up' : 'down', happy: true, flip: true });
  // 기차
  if (app.run) {
    const r = app.run;
    r.s += dt * 2.4;
    for (let k = 2; k >= 0; k--) {
      const p = pathPoint(r.cells, r.s - k * 0.62);
      if (p.x < ox - cs * 0.1) continue; // 터널 안
      drawCar(ctx, p.x, p.y, p.a, cs * 0.6, k === 0 ? 0 : 1, k, t);
      if (k === 0) drawChibi(ctx, PALETTES.dog, p.x, p.y + cs * 0.18, cs * 0.5, { t, arms: 'front', happy: true });
    }
    if (Math.floor(r.s * 2) !== Math.floor((r.s - dt * 2.4) * 2)) noise(0.03, { freq: 600, vol: 0.06 });
    if (r.s > r.cells.length + 0.6 && !r.done) { r.done = true; sfx.win(); setTimeout(resultScreen, 700); }
  }
}

loop((dt, t) => draw(t, dt));
window.syasiLeaveGuard = () => (app.mode === 'play' && app.moves > 0) ? '길을 잇는 중이에요. 나가면 이 판은 처음부터 다시 해야 해요. 나갈까요?' : '';
app.start = start;
titleScreen();
