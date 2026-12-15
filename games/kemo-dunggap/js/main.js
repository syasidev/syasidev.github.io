// 포코의 둔갑 퍼즐: 화면, 입력, 그리기, 저장
import { parse, step, won, starsFor, FLAPS } from './game.js';
import { LEVELS } from './data.js';
import { drawChibi, PALETTES, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, canvas, paint, load, save, loop, label, C } from '../../../assets/kemo/ui.js';
import { sfx, beep, noise } from '../../../assets/kemo/sound.js';
import { solve } from './game.js';

const SAVE_KEY = 'kemo_dunggap_save_v1', BEST_KEY = 'kemo_dunggap_best';
const $ = (id) => document.getElementById(id);
const POKO = PALETTES.tanuki;
const FORM_NAME = { p: '포코', r: '돌', b: '새', f: '물고기' };
const app = { mode: 'title', i: 0, M: null, s: null, hist: [], moves: 0, min: 0, view: null, puff: 0, L: null, save: load(SAVE_KEY, { lv: {} }) };
window.__dg = app;
const mins = {}; // 판별 최소 이동 수 (처음 열 때 풀이기로 계산)
const minOf = (i) => mins[i] ?? (mins[i] = solve(parse(LEVELS[i])));

const cvs = canvas('cv', layout);
const ctx = cvs.ctx;
const totalStars = () => Object.values(app.save.lv).reduce((a, v) => a + v, 0);
const unlocked = (i) => i === 0 || app.save.lv[i - 1] != null || app.save.lv[i] != null;
function persist() { save(SAVE_KEY, app.save); save(BEST_KEY, totalStars()); }
const starStr = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

function layout(Wd, H) {
  if (!app.M) { app.L = null; return; }
  const top = 64, bot = Wd < 700 ? 150 : 96;
  const cs = Math.floor(Math.min((Wd - 16) / app.M.W, (H - top - bot) / app.M.H, 72));
  app.L = { cs, ox: Math.round((Wd - app.M.W * cs) / 2), oy: Math.round(top + (H - top - bot - app.M.H * cs) / 2) };
}

// ───────────── 창 ─────────────
function titleScreen() {
  app.mode = 'title'; setPlayUI(false);
  const n = Object.keys(app.save.lv).length;
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">포코의</div>
    <h1>둔갑 <em>퍼즐</em></h1>
    <p class="lead">나뭇잎을 머리에 얹고 펑! 너구리 포코가 돌, 새, 물고기로 둔갑해요.<br>모습을 바꿔 가며 깃발까지 가 보세요.</p>
    <div class="stats"><div><b>${n}/${LEVELS.length}</b><span>깬 판</span></div><div><b>${totalStars()}</b><span>모은 별</span></div><div><b>${LEVELS.length * 3}</b><span>별 최대</span></div></div>
    <div class="btns col">
      <button class="btn primary block" data-act="cont">${n ? '이어 하기' : '시작하기'}</button>
      <button class="btn block" data-act="pick">판 고르기</button>
      <button class="btn block" data-act="help">하는 방법</button>
    </div></div>`, 'narrow');
  paint($('pv'), 260, 100, (x) => {
    drawChibi(x, POKO, 50, 96, 80, { t: 1, arms: 'up', happy: true });
    drawRock(x, 112, 76, 36, 1); drawBird(x, 168, 50, 36, 1); drawFish(x, 225, 74, 36, 1);
  });
  bind({ cont: () => start(nextLevel()), pick: pickScreen, help: () => helpScreen(titleScreen) });
}
function nextLevel() { for (let i = 0; i < LEVELS.length; i++) if (app.save.lv[i] == null) return i; return LEVELS.length - 1; }
function pickScreen() {
  app.mode = 'menu'; setPlayUI(false);
  show(`<div class="head"><h2>판 고르기</h2><button class="x" data-act="back" aria-label="뒤로">✕</button></div>
    <div class="grid lvs">${LEVELS.map((L, i) => { const st = app.save.lv[i], open = unlocked(i); return `<button class="tile lv" data-act="go" data-i="${i}" ${open ? '' : 'disabled'}><b>${open ? i + 1 : '🔒'}</b><span>${open ? L.name : ''}</span><small>${st != null ? starStr(st) : '&nbsp;'}</small></button>`; }).join('')}</div>
    <p class="muted" style="font-size:13px;margin:10px 0 0">앞 판을 깨면 다음 판이 열려요.</p>`, 'narrow');
  bind({ back: titleScreen, go: (b) => start(+b.dataset.i) });
}
function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>🦝 포코</h3><p>← → 로 걷고, 한 칸 높이는 폴짝 올라가요. 물에 빠지면 물 위로 떠올라요.</p>
      <h3>🪨 돌</h3><p>무거워서 아래로 쿵 떨어져요. <b>금 간 바닥</b>을 깨고, <b>단추</b>를 눌러 문을 열어요. 움직일 수는 없어요.</p>
      <h3>🐦 새</h3><p>사방으로 날아요. 위로는 둔갑할 때마다 ${FLAPS}칸까지만 올라가요. 물에는 못 들어가요.</p>
      <h3>🐟 물고기</h3><p>물속에서 사방으로 헤엄쳐요. 물 밖에서는 꼼짝 못 해요.</p>
      <h3>🍃 나뭇잎</h3><p>돌·새·물고기로 둔갑할 때마다 나뭇잎이 1장 들어요. 포코로 돌아오는 건 공짜예요. 길에 떨어진 나뭇잎은 주울 수 있어요.</p>
      <h3>⌨️ 키보드</h3><p>방향키·WASD 이동, 1~4 둔갑, Z 되돌리기, R 처음부터.</p>
      <h3>별</h3><p>가장 적은 횟수로 깨면 ★★★, 1.5배까지는 ★★예요.</p>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}
function pauseScreen() {
  app.mode = 'pause';
  show(`<div class="title"><h1>${app.i + 1}. ${LEVELS[app.i].name}</h1><p class="lead">움직인 횟수 ${app.moves} · 최소 ${app.min}</p>
    <div class="btns col"><button class="btn primary block" data-act="resume">계속하기</button>
    <button class="btn block" data-act="restart">처음부터</button>
    <button class="btn block" data-act="pick">판 고르기</button>
    <button class="btn block" data-act="help">하는 방법</button></div></div>`, 'narrow');
  bind({ resume, restart: () => start(app.i), pick: pickScreen, help: () => helpScreen(pauseScreen) });
}
function resume() { hide(); app.mode = 'play'; setPlayUI(true); }
function resultScreen() {
  app.mode = 'result'; setPlayUI(false);
  const st = starsFor(app.moves, app.min), old = app.save.lv[app.i];
  if (old == null || st > old) app.save.lv[app.i] = st;
  persist();
  const last = app.i === LEVELS.length - 1;
  show(`<div class="title"><canvas id="pv"></canvas>
    <h1>${app.i + 1}번 판 <em>성공!</em></h1>
    <p class="gain">${starStr(st)}</p>
    <p class="lead">움직인 횟수 ${app.moves} (최소 ${app.min})${old != null && st > old ? '<br><span class="gold">기록 갱신!</span>' : ''}${last ? '<br>모든 판을 깼어요! 포코는 이제 둔갑의 달인이에요.' : ''}</p>
    <div class="btns col">${last ? '' : '<button class="btn primary block" data-act="next">다음 판</button>'}
    <button class="btn block" data-act="again">다시 하기</button><button class="btn block" data-act="pick">판 고르기</button></div></div>`, 'narrow');
  paint($('pv'), 200, 100, (x) => { drawChibi(x, POKO, 80, 96, 86, { t: 1, arms: 'up', happy: true }); drawFlag(x, 140, 96, 50, 1); });
  bind({ next: () => start(app.i + 1), again: () => start(app.i), pick: pickScreen });
}

// ───────────── 진행 ─────────────
function start(i) {
  app.i = i; app.M = parse(LEVELS[i]); app.s = { ...app.M.start }; app.hist = []; app.moves = 0; app.min = minOf(i);
  app.view = { x: app.s.x, y: app.s.y }; app.puff = 0; app.face = 1;
  app.mode = 'play'; layout(cvs.W, cvs.H); hide(); setPlayUI(true); refresh();
  app.tip = LEVELS[i].tip || ''; app.tipT = app.tip ? 6 : 0;
}
function setPlayUI(on) { $('bar').hidden = !on; $('pauseBtn').hidden = !on; }
function refresh() {
  const s = app.s;
  $('info').innerHTML = `<span>${app.i + 1}. ${LEVELS[app.i].name}</span><span>🍃 <b>${s.n}</b></span><span>횟수 <b>${app.moves}</b>/${app.min}</span>${s.f === 'b' ? `<span>날갯짓 <b>${s.fl}</b></span>` : ''}`;
  for (const b of document.querySelectorAll('.form')) {
    const f = b.dataset.f;
    b.setAttribute('aria-pressed', String(f === s.f));
    b.disabled = f !== s.f && f !== 'p' && s.n <= 0;
  }
  $('undoBtn').disabled = !app.hist.length;
}
function act(a) {
  if (app.mode !== 'play') return;
  const n = step(app.M, app.s, a);
  if (!n) { beep(180, 0.06, { type: 'sine', vol: 0.08 }); return; }
  const o = app.s;
  app.hist.push(o); app.s = n; app.moves++;
  if (a === 'L') app.face = -1; if (a === 'R') app.face = 1;
  if (a[0] === 'T') {
    app.puff = 1; noise(0.18, { freq: 1200, vol: 0.15 }); beep(n.f === 'p' ? 520 : 760, 0.12, { type: 'triangle', vol: 0.12 });
  } else beep(n.f === 'f' ? 300 : 420, 0.04, { type: 'sine', vol: 0.06 });
  if (n.br !== o.br) { sfx.boom(); app.shake = 0.3; }
  if (n.op && !o.op) { sfx.up(); }
  if (n.n > o.n) sfx.coin();
  if (n.y > o.y + 1 && n.f !== 'f') noise(0.06, { freq: 400, vol: 0.12 });
  refresh();
  if (won(app.M, n)) { app.mode = 'win'; setPlayUI(false); sfx.win(); setTimeout(resultScreen, 900); }
}
function undo() {
  if (app.mode !== 'play' || !app.hist.length) return;
  app.s = app.hist.pop(); app.moves++; sfx.click(); refresh();
}

$('pauseBtn').onclick = () => { if (app.mode === 'play') pauseScreen(); };
$('undoBtn').onclick = undo;
for (const b of document.querySelectorAll('.pad button')) b.onclick = () => act(b.dataset.a);
for (const b of document.querySelectorAll('.form')) b.onclick = () => act('T' + b.dataset.f);
addEventListener('keydown', (e) => {
  if (app.mode !== 'play') return;
  const k = e.key.toLowerCase();
  const map = { arrowleft: 'L', a: 'L', arrowright: 'R', d: 'R', arrowup: 'U', w: 'U', arrowdown: 'D', s: 'D', 1: 'Tp', 2: 'Tr', 3: 'Tb', 4: 'Tf' };
  if (map[k]) { e.preventDefault(); act(map[k]); }
  else if (k === 'z') undo();
  else if (k === 'r') start(app.i);
  else if (k === 'escape') pauseScreen();
});
// 화면을 밀어서도 움직이기
let sw = null;
cvs.cv.addEventListener('pointerdown', (e) => { sw = { x: e.clientX, y: e.clientY }; });
cvs.cv.addEventListener('pointerup', (e) => {
  if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
  act(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'));
});

// ───────────── 그림 ─────────────
function ears(x, cx, cy, s) {
  for (const d of [-1, 1]) { x.fillStyle = POKO.hair; x.beginPath(); x.ellipse(cx + d * s * 0.28, cy, s * 0.13, s * 0.15, d * 0.3, 0, Math.PI * 2); x.fill(); x.fillStyle = '#3a2a20'; x.beginPath(); x.ellipse(cx + d * s * 0.28, cy + s * 0.02, s * 0.07, s * 0.08, d * 0.3, 0, Math.PI * 2); x.fill(); }
}
function face(x, cx, cy, s, happy) {
  x.fillStyle = '#2a1f3d';
  if (happy) { x.lineWidth = s * 0.04; x.strokeStyle = '#2a1f3d'; for (const d of [-1, 1]) { x.beginPath(); x.arc(cx + d * s * 0.14, cy, s * 0.05, Math.PI, 0); x.stroke(); } }
  else for (const d of [-1, 1]) { x.beginPath(); x.arc(cx + d * s * 0.14, cy, s * 0.045, 0, Math.PI * 2); x.fill(); }
  x.fillStyle = '#ff9fc0'; for (const d of [-1, 1]) { x.globalAlpha = 0.6; x.beginPath(); x.arc(cx + d * s * 0.24, cy + s * 0.08, s * 0.05, 0, Math.PI * 2); x.fill(); } x.globalAlpha = 1;
}
function leafOn(x, cx, cy, s) { x.fillStyle = '#6fdc8c'; x.beginPath(); x.ellipse(cx, cy, s * 0.16, s * 0.07, -0.5, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#3c9a5a'; x.lineWidth = s * 0.02; x.beginPath(); x.moveTo(cx - s * 0.12, cy + s * 0.06); x.lineTo(cx + s * 0.12, cy - s * 0.06); x.stroke(); }
// 돌 포코 (cx, 바닥 cy)
function drawRock(x, cx, cy, s, t) {
  ears(x, cx, cy - s * 0.78, s);
  x.fillStyle = '#8d8aa8'; x.beginPath(); x.moveTo(cx - s * 0.46, cy); x.quadraticCurveTo(cx - s * 0.5, cy - s * 0.7, cx, cy - s * 0.82); x.quadraticCurveTo(cx + s * 0.52, cy - s * 0.7, cx + s * 0.46, cy); x.closePath(); x.fill();
  x.fillStyle = '#a9a6c4'; x.beginPath(); x.ellipse(cx - s * 0.16, cy - s * 0.56, s * 0.14, s * 0.08, -0.4, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#6e6b8a'; x.lineWidth = s * 0.03; x.beginPath(); x.moveTo(cx + s * 0.2, cy - s * 0.2); x.lineTo(cx + s * 0.3, cy - s * 0.1); x.stroke();
  face(x, cx, cy - s * 0.38, s, false); leafOn(x, cx, cy - s * 0.86, s);
}
function drawBird(x, cx, cy, s, t) {
  const fl = Math.sin(t * 14) * 0.6;
  x.fillStyle = '#c99a6a';
  for (const d of [-1, 1]) { x.save(); x.translate(cx + d * s * 0.3, cy); x.rotate(d * (-0.3 + fl)); x.beginPath(); x.ellipse(d * s * 0.2, 0, s * 0.24, s * 0.1, 0, 0, Math.PI * 2); x.fill(); x.restore(); }
  ears(x, cx, cy - s * 0.3, s * 0.9);
  x.fillStyle = POKO.hair; x.beginPath(); x.arc(cx, cy, s * 0.34, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#f4e4cc'; x.beginPath(); x.ellipse(cx, cy + s * 0.1, s * 0.2, s * 0.18, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#ffb84d'; x.beginPath(); x.moveTo(cx - s * 0.06, cy + s * 0.02); x.lineTo(cx + s * 0.06, cy + s * 0.02); x.lineTo(cx, cy + s * 0.12); x.fill();
  face(x, cx, cy - s * 0.08, s * 0.9, false); leafOn(x, cx + s * 0.05, cy - s * 0.38, s * 0.9);
}
function drawFish(x, cx, cy, s, t) {
  const w = Math.sin(t * 8) * 0.25;
  x.fillStyle = '#e59a5a'; x.save(); x.translate(cx - s * 0.36, cy); x.rotate(w); x.beginPath(); x.moveTo(0, 0); x.lineTo(-s * 0.26, -s * 0.2); x.lineTo(-s * 0.26, s * 0.2); x.fill(); x.restore();
  ears(x, cx + s * 0.06, cy - s * 0.24, s * 0.8);
  x.fillStyle = '#f2b06e'; x.beginPath(); x.ellipse(cx, cy, s * 0.4, s * 0.26, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#ffe0b8'; x.beginPath(); x.ellipse(cx + s * 0.02, cy + s * 0.1, s * 0.26, s * 0.1, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#2a1f3d'; x.beginPath(); x.arc(cx + s * 0.2, cy - s * 0.04, s * 0.05, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#ff9fc0'; x.globalAlpha = 0.6; x.beginPath(); x.arc(cx + s * 0.22, cy + s * 0.06, s * 0.04, 0, Math.PI * 2); x.fill(); x.globalAlpha = 1;
  leafOn(x, cx + s * 0.06, cy - s * 0.3, s * 0.8);
}
function drawFlag(x, cx, by, s, t) {
  x.fillStyle = '#c9bfe6'; x.fillRect(cx - s * 0.03, by - s, s * 0.06, s);
  x.fillStyle = '#ff9fc0'; x.beginPath(); x.moveTo(cx + s * 0.03, by - s); x.quadraticCurveTo(cx + s * 0.3, by - s * 0.92 + Math.sin(t * 4) * s * 0.05, cx + s * 0.5, by - s * 0.8); x.lineTo(cx + s * 0.03, by - s * 0.6); x.fill();
  x.fillStyle = '#ffd27a'; x.beginPath(); x.arc(cx, by - s, s * 0.07, 0, Math.PI * 2); x.fill();
}
const tileAt = (x, y) => (app.M.rows[y] || [])[x];
function drawTiles(t) {
  const { cs, ox, oy } = app.L, M = app.M, s = app.s;
  const isGone = (x, y, ch) => {
    if (ch === '%') { const i = M.cracks.findIndex(([a, b]) => a === x && b === y); return (s.br >> i) & 1; }
    if (ch === 'L') { const i = M.leaves.findIndex(([a, b]) => a === x && b === y); return (s.got >> i) & 1; }
    return 0;
  };
  const solidAt = (x, y) => { const c = tileAt(x, y); return c === '#' || c === undefined; };
  const waterAt = (x, y) => { const c = tileAt(x, y); return c === '~' || c === 'b' || (c === 'd' && s.op); };
  // 하늘
  const g = ctx.createLinearGradient(0, oy, 0, oy + M.H * cs); g.addColorStop(0, '#2c2456'); g.addColorStop(1, '#3a2f68');
  ctx.fillStyle = g; ctx.fillRect(ox, oy, M.W * cs, M.H * cs);
  for (let y = 0; y < M.H; y++) for (let x = 0; x < M.W; x++) {
    const ch = M.rows[y][x], px = ox + x * cs, py = oy + y * cs;
    if (waterAt(x, y)) {
      ctx.fillStyle = 'rgba(80,150,230,.55)'; ctx.fillRect(px, py, cs, cs);
      if (!waterAt(x, y - 1) && !solidAt(x, y - 1)) { ctx.fillStyle = 'rgba(190,230,255,.7)'; ctx.fillRect(px, py + Math.sin(t * 3 + x) * 1.5, cs, 3); }
    }
    if (ch === '#') {
      ctx.fillStyle = '#5b4636'; ctx.fillRect(px, py, cs, cs);
      ctx.fillStyle = '#4a382b'; ctx.fillRect(px + cs * 0.15, py + cs * 0.55, cs * 0.18, cs * 0.12); ctx.fillRect(px + cs * 0.6, py + cs * 0.3, cs * 0.14, cs * 0.1);
      if (y > 0 && !solidAt(x, y - 1) && tileAt(x, y - 1) !== '%') { ctx.fillStyle = '#5fbf6e'; ctx.fillRect(px, py, cs, cs * 0.2); ctx.fillStyle = '#7ad98a'; ctx.fillRect(px, py, cs, cs * 0.07); }
    } else if (ch === '%' && !isGone(x, y, ch)) {
      ctx.fillStyle = '#9a8f86'; ctx.fillRect(px, py, cs, cs);
      ctx.strokeStyle = '#4a3f3a'; ctx.lineWidth = Math.max(1.5, cs * 0.04); ctx.beginPath();
      ctx.moveTo(px + cs * 0.2, py); ctx.lineTo(px + cs * 0.4, py + cs * 0.4); ctx.lineTo(px + cs * 0.3, py + cs * 0.7); ctx.lineTo(px + cs * 0.5, py + cs);
      ctx.moveTo(px + cs * 0.4, py + cs * 0.4); ctx.lineTo(px + cs * 0.8, py + cs * 0.5); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.strokeRect(px + 1, py + 1, cs - 2, cs - 2);
    } else if ((ch === 'D' || ch === 'd') && !s.op) {
      ctx.fillStyle = '#4a3a7a'; ctx.fillRect(px, py, cs, cs);
      ctx.fillStyle = '#b99cff'; for (let k = 0; k < 3; k++) ctx.fillRect(px + cs * (0.18 + k * 0.28), py + 2, cs * 0.1, cs - 4);
      ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.arc(px + cs / 2, py + cs / 2, cs * 0.12, 0, Math.PI * 2); ctx.fill();
    } else if (ch === 'D' || ch === 'd') {
      ctx.fillStyle = 'rgba(185,156,255,.25)'; ctx.fillRect(px, py, cs, cs * 0.12);
    } else if (ch === 'B' || ch === 'b') {
      const down = s.op;
      ctx.fillStyle = '#7a6a8a'; rr(ctx, px + cs * 0.12, py + cs * 0.82, cs * 0.76, cs * 0.18, 4); ctx.fill();
      ctx.fillStyle = down ? '#ffd27a' : '#ff7b8a'; rr(ctx, px + cs * 0.22, py + cs * (down ? 0.76 : 0.64), cs * 0.56, cs * (down ? 0.08 : 0.2), 4); ctx.fill();
    } else if (ch === 'G') drawFlag(ctx, px + cs * 0.35, py + cs, cs * 0.9, t);
    else if (ch === 'L' && !isGone(x, y, ch)) { ctx.save(); ctx.translate(0, Math.sin(t * 3 + x) * cs * 0.05); leafOn(ctx, px + cs / 2, py + cs / 2, cs * 1.4); ctx.restore(); }
  }
}
function draw(t, dt) {
  cvs.begin();
  const Wd = cvs.W, H = cvs.H;
  ctx.fillStyle = '#1a1430'; ctx.fillRect(0, 0, Wd, H);
  if (!app.M || !app.L) return;
  const { cs, ox, oy } = app.L;
  ctx.save();
  if (app.shake > 0) { app.shake -= dt; ctx.translate((Math.random() - 0.5) * 8 * app.shake, (Math.random() - 0.5) * 8 * app.shake); }
  drawTiles(t);
  // 포코
  const v = app.view, s = app.s, k = Math.min(1, dt * 14);
  v.x += (s.x - v.x) * k; v.y += (s.y - v.y) * k;
  const cx = ox + (v.x + 0.5) * cs, by = oy + (v.y + 1) * cs, cy = oy + (v.y + 0.5) * cs;
  ctx.save();
  if (s.f === 'p') { if (app.face < 0) { ctx.translate(cx * 2, 0); ctx.scale(-1, 1); } drawChibi(ctx, POKO, cx, by, cs * 1.1, { t, arms: app.mode === 'win' ? 'up' : 'down', happy: app.mode === 'win' }); }
  else if (s.f === 'r') drawRock(ctx, cx, by, cs * 0.95, t);
  else if (s.f === 'b') { if (app.face < 0) { ctx.translate(cx * 2, 0); ctx.scale(-1, 1); } drawBird(ctx, cx, cy, cs * 0.9, t); }
  else { if (app.face < 0) { ctx.translate(cx * 2, 0); ctx.scale(-1, 1); } drawFish(ctx, cx, cy, cs * 0.9, t); }
  ctx.restore();
  // 둔갑 연기
  if (app.puff > 0) {
    app.puff -= dt * 2.2; const p = 1 - app.puff;
    ctx.globalAlpha = Math.max(0, app.puff);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ctx.fillStyle = i % 2 ? '#ffffff' : '#e8dcff'; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * cs * 0.6 * p, cy + Math.sin(a) * cs * 0.6 * p, cs * (0.3 - p * 0.15), 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // 도움말
  if (app.tipT > 0 && app.mode === 'play') {
    app.tipT -= dt;
    ctx.globalAlpha = Math.min(1, app.tipT);
    const fs = Wd < 500 ? 13 : 15; ctx.font = `600 ${fs}px Pretendard Variable, Pretendard, sans-serif`;
    const w = Math.min(Wd - 24, ctx.measureText(app.tip).width + 28);
    ctx.fillStyle = 'rgba(34,26,59,.92)'; rr(ctx, (Wd - w) / 2, oy - 44, w, 32, 16); ctx.fill();
    label(ctx, app.tip, Wd / 2, oy - 28, { size: fs, color: C.text, lw: 0 });
    ctx.globalAlpha = 1;
  }
}

loop((dt, t) => draw(t, dt));
window.syasiLeaveGuard = () => (app.mode === 'play' && app.moves > 0) ? '퍼즐을 푸는 중이에요. 나가면 이 판은 처음부터 다시 해야 해요. 나갈까요?' : '';
app.start = start; app.act = act;
titleScreen();
