// 케모미미 상자 밀기: 화면, 입력, 그리기, 저장
import { LEVELS, WORLDS, PER_WORLD, HERO } from './data.js';
import { parse, newPlay, move, undo, pathTo, starsFor, boxesOnGoal, DIRS } from './game.js';
import { drawChibi, drawBust, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, canvas, paint, load, save, loop, label, C, FONT, isTouch } from '../../../assets/kemo/ui.js';
import { sfx, beep } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_box_save_v1', BEST_KEY = 'kemo_box_best';
const $ = (id) => document.getElementById(id);
const ALL = LEVELS.flat();
const app = { mode: 'title', P: null, lv: 0, world: 0, anim: null, queue: [], qT: 0, time: 0, L: null, clearT: 0, save: load(SAVE_KEY, { lv: {} }) };
window.__bx = app;

const cvs = canvas('cv', layout);
const ctx = cvs.ctx;

// ───────────── 저장 ─────────────
const rec = (i) => app.save.lv[i];
function totalStars() { return Object.values(app.save.lv).reduce((a, r) => a + (r.s || 0), 0); }
function clearedCount(w) { let n = 0; for (let i = 0; i < PER_WORLD; i++) if (rec(w * PER_WORLD + i)) n++; return n; }
function unlocked(i) { return i < 3 || !!(rec(i - 1) || rec(i - 2) || rec(i - 3)); }
function worldOpen(w) { return unlocked(w * PER_WORLD); }
function persist() { save(SAVE_KEY, app.save); save(BEST_KEY, totalStars()); }
const starStr = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

// ───────────── 배치 ─────────────
function layout(W, H) {
  const top = 74, bot = isTouch() ? 150 : 70;
  const P = app.P;
  if (!P) { app.L = null; return; }
  const M = P.map;
  const cs = Math.floor(Math.min((W - 16) / M.W, (H - top - bot) / M.H, 72));
  app.L = { cs, ox: Math.round((W - cs * M.W) / 2), oy: Math.round(top + (H - top - bot - cs * M.H) / 2) };
}

// ───────────── 창 ─────────────
function titleScreen() {
  app.mode = 'title'; setPlayUI(false);
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">케모미미</div>
    <h1>상자 <em>밀기</em></h1>
    <p class="lead">곰돌이 보리가 친구들의 상자를 제자리(발바닥 자국)로 밀어 넣어요.<br>상자는 밀 수만 있고 당길 수 없어요. 순서를 잘 생각해요!</p>
    <div class="stats"><div><b>${totalStars()}</b><span>모은 별</span></div><div><b>${Object.keys(app.save.lv).length}/${ALL.length}</b><span>깬 판</span></div><div><b>${WORLDS.length}</b><span>장소</span></div></div>
    <div class="btns col">
      <button class="btn primary block" data-act="cont">${Object.keys(app.save.lv).length ? '이어 하기' : '시작하기'}</button>
      <button class="btn block" data-act="worlds">판 고르기</button>
      <button class="btn block" data-act="help">하는 방법</button>
    </div>
  </div>`, 'narrow');
  paint($('pv'), 220, 110, (x) => {
    drawCrate(x, 120, 50, 54, WORLDS[0].crate, false, 0);
    drawChibi(x, HERO.pal, 90, 104, 90, { t: 0.5, arms: 'front', lean: 0.6 });
  });
  bind({ cont: () => startLevel(nextLevel()), worlds: () => worldScreen(app.world), help: () => helpScreen(titleScreen) });
}
function nextLevel() {
  for (let i = 0; i < ALL.length; i++) if (!rec(i) && unlocked(i)) return i;
  return 0;
}

function worldScreen(w) {
  app.mode = 'worlds'; setPlayUI(false); app.world = w;
  const W = WORLDS[w], open = worldOpen(w);
  show(`<div class="head"><h2>판 고르기</h2><button class="x" data-act="back" aria-label="뒤로">✕</button></div>
    <div class="tabs" style="flex-wrap:wrap">${WORLDS.map((x, i) => `<button class="tab" style="flex:1 1 30%" data-act="world" data-i="${i}" aria-pressed="${i === w}">${worldOpen(i) ? i + 1 : '🔒'}</button>`).join('')}</div>
    <div style="display:flex;gap:10px;align-items:center;margin:4px 0 12px"><canvas id="host"></canvas><div><b>${w + 1}. ${W.name}</b><div class="muted" style="font-size:13px">${open ? W.hello : '앞 장소의 판을 더 깨면 열려요'}</div><div class="gold" style="font-size:13px;margin-top:2px">${clearedCount(w)}/${PER_WORLD} 클리어</div></div></div>
    <div class="grid" style="grid-template-columns:repeat(5,1fr)">${Array.from({ length: PER_WORLD }, (_, k) => {
      const i = w * PER_WORLD + k, r = rec(i), u = unlocked(i);
      return `<button class="tile ${r ? 'on' : ''}" data-act="go" data-i="${i}" ${u ? '' : 'disabled'} style="padding:8px 2px"><b style="display:block;font-size:17px">${u ? k + 1 : '🔒'}</b><span style="font-size:11px" class="gold">${r ? starStr(r.s) : u ? '&nbsp;' : ''}</span></button>`;
    }).join('')}</div>
    <p class="muted" style="font-size:12px;margin:10px 0 0">바로 앞 세 판 중 하나를 깨면 다음 판이 열려요. 막히면 건너뛰어도 돼요.</p>`, 'narrow');
  paint($('host'), 56, 56, (x) => drawBust(x, W.host, 28, 62, 56, { time: 0 }));
  bind({ back: titleScreen, world: (b) => worldScreen(+b.dataset.i), go: (b) => startLevel(+b.dataset.i) });
}

function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>규칙</h3>
      <p>모든 상자를 발바닥 자국 위에 올리면 클리어! 상자는 앞으로 밀 수만 있고, 당기거나 두 개를 한꺼번에 밀 수는 없어요. 구석에 밀어 넣은 상자는 다시 못 빼요.</p>
      <h3>조작</h3>
      <ul>
        <li><b>키보드</b>: 방향키/WASD 이동, <kbd>Z</kbd> 되돌리기, <kbd>R</kbd> 처음부터, <kbd>Esc</kbd> 메뉴</li>
        <li><b>터치</b>: 화면을 밀어서(스와이프) 한 칸, 아래 십자 버튼(누르고 있으면 계속), 빈칸을 누르면 거기까지 걸어가요. 보리 바로 옆 상자를 누르면 밀어요.</li>
        <li><b>마우스</b>: 칸을 눌러 걸어가기, 옆 상자를 눌러 밀기</li>
      </ul>
      <h3>별</h3>
      <p>가장 적게 민 횟수(최소 밀기)로 깨면 ★★★, 조금 더 밀었으면 ★★, 깨기만 해도 ★. 되돌리기는 마음껏 써도 돼요.</p>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}

function menuScreen() {
  if (app.mode !== 'play') return;
  app.mode = 'menu'; setPlayUI(false);
  const w = Math.floor(app.lv / PER_WORLD);
  show(`<div class="title"><h1>${w + 1}-${app.lv % PER_WORLD + 1}</h1><p class="lead">${WORLDS[w].name} · 밀기 ${app.P.pushes} (최소 ${ALL[app.lv].push})</p>
    <div class="btns col"><button class="btn primary block" data-act="resume">계속하기</button>
    <button class="btn block" data-act="restart">처음부터</button>
    <button class="btn block" data-act="worlds">판 고르기</button>
    <button class="btn block" data-act="help">하는 방법</button></div></div>`, 'narrow');
  bind({ resume, restart: () => { resume(); restart(); }, worlds: () => worldScreen(w), help: () => helpScreen(() => { app.mode = 'play'; menuScreen(); }) });
}
function resume() { hide(); app.mode = 'play'; setPlayUI(true); }

function clearScreen() {
  app.mode = 'clear'; setPlayUI(false);
  const i = app.lv, P = app.P, best = ALL[i].push, s = starsFor(P.pushes, best);
  const old = rec(i), isNew = !old || s > old.s || P.pushes < old.p;
  app.save.lv[i] = { s: Math.max(s, old ? old.s : 0), p: Math.min(P.pushes, old ? old.p : 1e9) };
  persist();
  const w = Math.floor(i / PER_WORLD), lastOfWorld = i % PER_WORLD === PER_WORLD - 1;
  const hasNext = i + 1 < ALL.length;
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <h1><em>클리어!</em></h1>
    <div class="big gold" style="letter-spacing:4px">${starStr(s)}</div>
    <div class="stats"><div><b>${P.pushes}</b><span>민 횟수</span></div><div><b>${best}</b><span>최소 밀기</span></div><div><b>${P.moves}</b><span>걸음</span></div></div>
    <p class="lead">${s === 3 ? '완벽해요! 가장 짧게 풀었어요.' : `최소 ${best}번 밀기로 풀 수 있어요. ★★★에 도전해 봐요!`}${isNew && old ? '<br><span class="gold">기록 갱신!</span>' : ''}${lastOfWorld && hasNext ? `<br>다음 장소: <b>${WORLDS[w + 1].name}</b>` : ''}${!hasNext ? '<br><b>모든 판을 깼어요! 대단해요!</b>' : ''}</p>
    <div class="btns col">${hasNext ? '<button class="btn primary block" data-act="next">다음 판</button>' : ''}
    <button class="btn block" data-act="again">다시 하기</button><button class="btn block" data-act="worlds">판 고르기</button></div>
  </div>`, 'narrow');
  paint($('pv'), 200, 100, (x) => {
    drawChibi(x, HERO.pal, 70, 96, 84, { t: 1, arms: 'up', happy: true });
    drawChibi(x, WORLDS[w].host, 135, 96, 84, { t: 2, arms: 'up', happy: true, flip: true });
  });
  bind({ next: () => startLevel(i + 1), again: () => startLevel(i), worlds: () => worldScreen(w) });
  sfx.win();
}

// ───────────── 진행 ─────────────
function startLevel(i) {
  app.lv = i; app.world = Math.floor(i / PER_WORLD);
  app.P = newPlay(parse(ALL[i].map));
  app.anim = null; app.queue = []; app.clearT = 0;
  layout(cvs.W, cvs.H);
  hide(); app.mode = 'play'; setPlayUI(true);
  sfx.click();
}
function restart() { if (!app.P) return; app.P = newPlay(app.P.map); app.anim = null; app.queue = []; sfx.pop(); }
function doUndo() { if (app.mode !== 'play' || !app.P) return; app.queue = []; if (undo(app.P)) { app.anim = null; beep(440, 0.05, { type: 'triangle', vol: 0.1 }); } }

function step(dir) {
  const P = app.P;
  if (!P || P.won || app.mode !== 'play') return false;
  const fx = P.x, fy = P.y, wasOn = boxesOnGoal(P);
  const r = move(P, dir);
  if (!r) { app.bump = { dir, t: 0 }; return false; }
  app.anim = { fx, fy, t: 0, box: r.push ? r.to : -1, bfrom: r.from };
  if (r.push) {
    const on = boxesOnGoal(P);
    if (on > wasOn) beep(880, 0.08, { type: 'triangle', vol: 0.18 }), beep(1320, 0.1, { type: 'triangle', vol: 0.14, delay: 0.06 });
    else beep(180, 0.06, { type: 'square', vol: 0.06 });
  }
  if (P.won) { app.queue = []; app.clearT = 0.7; }
  return true;
}

function setPlayUI(on) {
  $('bar').hidden = !on;
  $('pad').hidden = !(on && isTouch());
  $('pauseBtn').hidden = !on;
  $('pauseBtn').onclick = menuScreen;
}

// ───────────── 입력 ─────────────
const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
window.addEventListener('keydown', (e) => {
  if (app.mode === 'play') {
    const d = KEYMAP[e.code];
    if (d) { e.preventDefault(); app.queue = []; if (!app.anim || app.anim.t > 0.5) step(d); else app.buffer = d; return; }
    if (e.code === 'KeyZ' || e.code === 'Backspace' || e.code === 'KeyU') { e.preventDefault(); doUndo(); }
    if (e.code === 'KeyR') restart();
    if (e.code === 'Escape') menuScreen();
  } else if (app.mode === 'menu' && e.code === 'Escape') resume();
  else if (app.mode === 'clear' && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); if (app.lv + 1 < ALL.length) startLevel(app.lv + 1); }
});
$('undoBtn').onclick = doUndo;
$('restartBtn').onclick = () => { if (app.P && app.P.moves > 0) restart(); };

let ptr = null;
cvs.cv.addEventListener('pointerdown', (e) => { if (app.mode === 'play') ptr = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
cvs.cv.addEventListener('pointerup', (e) => {
  if (!ptr || e.pointerId !== ptr.id || app.mode !== 'play') return;
  const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y; ptr = null;
  if (Math.hypot(dx, dy) > 24) { app.queue = []; step(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); return; }
  // 누른 칸
  const L = app.L, P = app.P;
  const cx = Math.floor((e.clientX - L.ox) / L.cs), cy = Math.floor((e.clientY - L.oy) / L.cs);
  if (cx < 0 || cy < 0 || cx >= P.map.W || cy >= P.map.H) return;
  const i = cy * P.map.W + cx;
  if (P.boxes.has(i)) {
    const ddx = cx - P.x, ddy = cy - P.y;
    if (Math.abs(ddx) + Math.abs(ddy) === 1) { app.queue = []; step(ddx ? (ddx > 0 ? 'right' : 'left') : (ddy > 0 ? 'down' : 'up')); }
    return;
  }
  const path = pathTo(P, cx, cy);
  if (path && path.length) { app.queue = path; app.qT = 0; app.target = { x: cx, y: cy, t: 0 }; }
  else if (!path) app.target = { x: cx, y: cy, t: 0, bad: true };
});
cvs.cv.addEventListener('pointercancel', () => { ptr = null; });

// 십자 버튼 (누르고 있으면 반복)
let hold = null;
document.querySelectorAll('#pad button').forEach((b) => {
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); app.queue = []; step(b.dataset.d); hold = { d: b.dataset.d, t: -0.28 }; });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => b.addEventListener(t, () => { hold = null; }));
});

// ───────────── 그리기 ─────────────
function drawCrate(c, x, y, s, col, on, t) {
  // x, y: 왼쪽 위, s: 크기
  const m = s * 0.08;
  c.save();
  if (on) { c.shadowColor = 'rgba(255,210,122,.8)'; c.shadowBlur = s * 0.35; }
  c.fillStyle = on ? '#ffd27a' : col;
  rr(c, x + m, y + m, s - m * 2, s - m * 2, s * 0.14); c.fill();
  c.shadowBlur = 0;
  c.strokeStyle = 'rgba(60,30,20,.45)'; c.lineWidth = Math.max(1.5, s * 0.05);
  rr(c, x + m, y + m, s - m * 2, s - m * 2, s * 0.14); c.stroke();
  // 나무 판자 줄
  c.strokeStyle = 'rgba(60,30,20,.25)'; c.lineWidth = Math.max(1, s * 0.035);
  c.beginPath(); c.moveTo(x + s * 0.2, y + s * 0.38); c.lineTo(x + s * 0.8, y + s * 0.38); c.moveTo(x + s * 0.2, y + s * 0.62); c.lineTo(x + s * 0.8, y + s * 0.62); c.stroke();
  // 발바닥 도장
  paw(c, x + s / 2, y + s / 2 + s * 0.02, s * 0.2, on ? '#e0588a' : 'rgba(80,40,30,.4)');
  // 윗면 반짝
  c.fillStyle = 'rgba(255,255,255,.2)'; rr(c, x + m * 1.6, y + m * 1.4, s - m * 3.2, s * 0.1, s * 0.05); c.fill();
  c.restore();
}
function paw(c, x, y, r, col) {
  c.fillStyle = col;
  c.beginPath(); c.ellipse(x, y + r * 0.35, r * 0.62, r * 0.5, 0, 0, Math.PI * 2); c.fill();
  for (const [dx, dy] of [[-0.62, -0.3], [-0.22, -0.62], [0.22, -0.62], [0.62, -0.3]]) { c.beginPath(); c.arc(x + dx * r, y + dy * r, r * 0.24, 0, Math.PI * 2); c.fill(); }
}

function render(t, dt) {
  const { W, H } = cvs;
  cvs.begin();
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1a1430'); g.addColorStop(1, '#241a42');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const P = app.P, L = app.L;
  if (!P || !L) return;
  const M = P.map, cs = L.cs, Wd = WORLDS[app.world];
  const X = (x) => L.ox + x * cs, Y = (y) => L.oy + y * cs;
  // 바닥
  for (let y = 0; y < M.H; y++) for (let x = 0; x < M.W; x++) {
    const i = y * M.W + x;
    if (M.out[i] || M.wall[i]) continue;
    ctx.fillStyle = Wd.floor[(x + y) % 2]; ctx.fillRect(X(x), Y(y), cs + 0.5, cs + 0.5);
    if (M.goal[i]) {
      const pulse = 0.55 + Math.sin(t * 3 + x + y) * 0.15;
      ctx.globalAlpha = pulse; paw(ctx, X(x) + cs / 2, Y(y) + cs / 2, cs * 0.26, '#ff9fc0'); ctx.globalAlpha = 1;
    }
  }
  // 걸어갈 곳 표시
  if (app.target) {
    app.target.t += dt;
    const tg = app.target, a = Math.max(0, 1 - tg.t * 2);
    if (a > 0) { ctx.strokeStyle = tg.bad ? `rgba(255,123,138,${a})` : `rgba(255,255,255,${a})`; ctx.lineWidth = 2; rr(ctx, X(tg.x) + 4, Y(tg.y) + 4, cs - 8, cs - 8, 6); ctx.stroke(); }
  }
  // 벽 (윗면 + 옆면)
  const wh = Math.round(cs * 0.18);
  for (let y = 0; y < M.H; y++) for (let x = 0; x < M.W; x++) {
    const i = y * M.W + x;
    if (!M.wall[i]) continue;
    ctx.fillStyle = Wd.wall[1]; rr(ctx, X(x) + 1, Y(y) + 1, cs - 2, cs - 2, cs * 0.16); ctx.fill();
    ctx.fillStyle = Wd.wall[0]; rr(ctx, X(x) + 1, Y(y) + 1, cs - 2, cs - 2 - wh, cs * 0.16); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.08)'; rr(ctx, X(x) + cs * 0.15, Y(y) + cs * 0.12, cs * 0.5, cs * 0.1, cs * 0.05); ctx.fill();
  }
  // 움직임 보간
  const A = app.anim;
  let k = 1;
  if (A) { A.t += dt / 0.09; k = Math.min(1, A.t); if (A.t >= 1.6) app.anim = null; }
  const ease = 1 - (1 - k) * (1 - k);
  // 상자
  for (const b of P.boxes) {
    let bx = b % M.W, by = (b / M.W) | 0;
    if (A && b === A.box && k < 1) {
      const fx = A.bfrom % M.W, fy = (A.bfrom / M.W) | 0;
      bx = fx + (bx - fx) * ease; by = fy + (by - fy) * ease;
    }
    drawCrate(ctx, X(bx), Y(by), cs, Wd.crate, M.goal[b] && (!A || b !== A.box || k >= 1), t);
  }
  // 보리
  let px = P.x, py = P.y;
  if (A && k < 1) { px = A.fx + (P.x - A.fx) * ease; py = A.fy + (P.y - A.fy) * ease; }
  if (app.bump) { app.bump.t += dt; const [dx, dy] = DIRS[app.bump.dir], s = Math.sin(Math.min(1, app.bump.t / 0.12) * Math.PI) * 0.08; px += dx * s; py += dy * s; if (app.bump.t > 0.12) app.bump = null; }
  const pushing = P.last && P.last.push && A;
  drawChibi(ctx, HERO.pal, X(px) + cs / 2, Y(py) + cs * 0.92, cs * 1.05, {
    t, walk: !!A && k < 1, flip: P.face === 'left', arms: pushing ? 'front' : P.won ? 'up' : 'down',
    lean: pushing ? (P.face === 'left' ? -0.5 : P.face === 'right' ? 0.5 : 0) : 0, happy: P.won
  });

  // 위쪽 정보
  const on = boxesOnGoal(P), total = P.boxes.size;
  label(ctx, `${app.world + 1}-${app.lv % PER_WORLD + 1}  ${Wd.name}`, W / 2, 56, { size: 14, color: C.muted, stroke: false, weight: 700 });
  const best = ALL[app.lv].push, r = rec(app.lv);
  const infoHtml = `<span>상자 <b>${on}/${total}</b></span><span>밀기 <b>${P.pushes}</b><small> / 최소 ${best}</small></span><span>걸음 <b>${P.moves}</b></span>${r ? `<span class="gold">${starStr(r.s)}</span>` : ''}`;
  if (infoHtml !== app.infoHtml) { app.infoHtml = infoHtml; $('info').innerHTML = infoHtml; }
  if (P.won) label(ctx, '클리어!', W / 2, L.oy + M.H * cs / 2, { size: 40, color: C.gold, lw: 6 });
}

loop((dt, now) => {
  app.time = now;
  if (app.mode === 'play' && app.P) {
    // 키를 미리 누른 것
    if (app.buffer && (!app.anim || app.anim.t > 0.5)) { const d = app.buffer; app.buffer = null; step(d); }
    // 걸어가기 줄
    if (app.queue.length) { app.qT -= dt; if (app.qT <= 0) { app.qT = 0.075; step(app.queue.shift()); } }
    if (hold) { hold.t += dt; if (hold.t >= 0.14) { hold.t = 0; step(hold.d); } }
    if (app.clearT > 0) { app.clearT -= dt; if (app.clearT <= 0) clearScreen(); }
    $('undoBtn').disabled = !app.P.hist.length;
  }
  render(now, dt);
});

window.syasiLeaveGuard = () => (app.mode === 'play' && app.P && app.P.moves > 0 && !app.P.won) ? '푸는 중이에요. 나가면 이 판은 처음부터 다시 해야 해요. 나갈까요?' : '';
app.start = startLevel;
titleScreen();
