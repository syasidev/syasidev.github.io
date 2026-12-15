// 케모미미 점프 모험: 화면, 입력, 그리기, 저장
import { TILE, ROWS, WORLDS, PER_WORLD } from './data.js';
import { newGame, step, PH } from './game.js';
import { drawChibi, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, pauseButton, canvas, paint, load, save, loop, label, isTouch, clamp, C } from '../../../assets/kemo/ui.js';
import { sfx, beep } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_jump_save_v1', BEST_KEY = 'kemo_jump_best';
const $ = (id) => document.getElementById(id);
const HERO = { animal: 'dog', hair: '#c9925a', hair2: '#8a5a32', eye: '#4a3020', cloth: '#ff8a6b' };
const TOTAL = WORLDS.length * PER_WORLD;
const app = { mode: 'title', G: null, cam: 0, t: 0, save: Object.assign({ lv: {} }, load(SAVE_KEY, {})) };
window.__kj = app;

let V = { s: 1, ox: 0, oy: 0, vw: 0, vh: 0, ctrl: false, btns: [] };
let ready = false;
const cvs = canvas('cv', () => { if (ready) layout(); });
const ctx = cvs.ctx;

function starsOf(i) { const r = app.save.lv[i]; return r ? r.st.filter(Boolean).length : 0; }
function totalStars() { let n = 0; for (let i = 0; i < TOTAL; i++) n += starsOf(i); return n; }
function opened(i) { return i === 0 || !!app.save.lv[i - 1]; }
function persist() { save(SAVE_KEY, app.save); save(BEST_KEY, totalStars()); }

// ───────────── 배치 ─────────────
function layout() {
  const W = cvs.W, H = cvs.H, touch = isTouch();
  const portrait = H > W;
  const ctrlH = touch && portrait ? Math.min(190, H * 0.26) : 0;
  const availH = H - ctrlH;
  const s = Math.min(availH / (ROWS * TILE), W / (12 * TILE));
  V = { s, vw: W / s, vh: ROWS * TILE, ox: 0, oy: Math.max(0, (availH - ROWS * TILE * s) / 2), ctrl: touch, btns: [] };
  if (touch) {
    const r = portrait ? Math.min(46, ctrlH * 0.3) : Math.min(42, H * 0.09);
    const by = portrait ? H - ctrlH / 2 - 6 : H - r - 22;
    V.btns = [
      { k: 'left', x: r + 22, y: by, r },
      { k: 'right', x: r * 3 + 36, y: by, r },
      { k: 'jump', x: W - r * 1.2 - 22, y: by, r: r * 1.2 }
    ];
  }
}

// ───────────── 입력 ─────────────
const keys = { left: false, right: false, jump: false };
let jumpPressed = false;
const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyZ: 'jump', KeyK: 'jump' };
window.addEventListener('keydown', (e) => {
  const k = KEYMAP[e.code];
  if (k) { e.preventDefault(); if (k === 'jump' && !keys.jump && !e.repeat) jumpPressed = true; keys[k] = true; }
  if ((e.code === 'Escape' || e.code === 'KeyP') && app.mode === 'play') pauseScreen();
});
window.addEventListener('keyup', (e) => { const k = KEYMAP[e.code]; if (k) keys[k] = false; });
const touches = new Map();
function touchState() {
  const st = { left: false, right: false, jump: false };
  for (const p of touches.values()) for (const b of V.btns) {
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    if (d < b.r * 1.35) st[b.k] = true;
  }
  // 왼/오 버튼 사이를 누르면 가까운 쪽
  return st;
}
function onPtr(e) {
  if (e.pointerType === 'mouse') return;
  e.preventDefault();
  const wasJump = touchState().jump;
  if (e.type === 'pointerup' || e.type === 'pointercancel') touches.delete(e.pointerId);
  else touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const now = touchState();
  if (now.jump && !wasJump) jumpPressed = true;
}
['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((t) => cvs.cv.addEventListener(t, onPtr, { passive: false }));
function input() {
  const ts = touchState();
  const r = { left: keys.left || ts.left, right: keys.right || ts.right, jump: keys.jump || ts.jump, jumpPressed };
  jumpPressed = false;
  return r;
}

// ───────────── 창 ─────────────
function titleScreen() {
  app.mode = 'title'; pauseButton(false);
  const done = Object.keys(app.save.lv).length;
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">케모미미</div>
    <h1>점프 <em>모험</em></h1>
    <p class="lead">강아지귀 '콩이'와 달리고 뛰어서 깃발까지! 판마다 숨은 별 3개를 모두 모아 보세요.</p>
    <div class="stats"><div><b>${done}/${TOTAL}</b><span>깬 판</span></div><div><b class="gold">${totalStars()}/${TOTAL * 3}</b><span>별</span></div><div><b>${WORLDS.length}</b><span>월드</span></div></div>
    <div class="btns col"><button class="btn primary block" data-act="go">모험 떠나기</button><button class="btn block" data-act="help">하는 방법</button></div>
  </div>`, 'narrow');
  paint($('pv'), 220, 110, (x) => { drawChibi(x, HERO, 110, 104, 92, { t: 0.5, arms: 'up', happy: true }); drawStar(x, 40, 40, 14, 0); drawStar(x, 180, 30, 11, 1); });
  bind({ go: () => selectScreen(), help: () => helpScreen(titleScreen) });
}

function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>움직이기</h3>
      <p>${isTouch() ? '왼쪽 아래 ◀ ▶ 버튼으로 걷고, 오른쪽 아래 큰 버튼으로 점프해요.' : '← → (또는 A D)로 걷고, 스페이스·Z·↑로 점프해요. 오래 누를수록 높이 뛰어요. P는 일시정지.'}</p>
      <h3>모험</h3>
      <ul>
        <li>오른쪽 끝의 깃발에 닿으면 판을 깨요.</li>
        <li>슬라임과 박쥐는 위에서 밟으면 사라져요. <b>고슴도치</b>는 가시가 있어서 밟으면 아파요.</li>
        <li>가시와 낭떠러지를 조심하세요. 하트 3개가 모두 없어지면 처음부터 다시.</li>
        <li>중간 깃발을 지나면 떨어져도 거기서 다시 시작해요.</li>
        <li>노란 ? 상자를 아래에서 치면 코인이 나와요.</li>
        <li>판마다 별이 3개 숨어 있어요. 모으면 이름 옆에 별이 쌓여요.</li>
      </ul>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}

function selectScreen(world) {
  app.mode = 'menu'; pauseButton(false);
  if (world == null) { world = 0; for (let w = 0; w < WORLDS.length; w++) if (opened(w * PER_WORLD)) world = w; }
  app.world = world;
  const tabs = WORLDS.map((W, w) => `<button class="tab" data-act="tab" data-w="${w}" aria-pressed="${w === world}" ${opened(w * PER_WORLD) ? '' : 'disabled'}>${opened(w * PER_WORLD) ? W.name : '🔒'}</button>`).join('');
  let tiles = '';
  for (let k = 0; k < PER_WORLD; k++) {
    const i = world * PER_WORLD + k, r = app.save.lv[i], op = opened(i), n = starsOf(i);
    tiles += `<button class="tile ${r ? 'on' : ''}" data-act="play" data-i="${i}" ${op ? '' : 'disabled'}><b style="font-size:18px">${op ? `${world + 1}-${k + 1}` : '🔒'}</b><div class="gold" style="font-size:15px;letter-spacing:2px">${'★'.repeat(n)}<span class="muted">${'☆'.repeat(3 - n)}</span></div>${r ? `<span class="muted" style="font-size:11px">${fmtTime(r.t)}</span>` : '<span class="muted" style="font-size:11px">&nbsp;</span>'}</button>`;
  }
  show(`<div class="head"><h2>판 고르기</h2><span class="gold" style="font-weight:800">★ ${totalStars()}</span><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="tabs">${tabs}</div>
    <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(96px,1fr))">${tiles}</div>`, 'narrow');
  bind({ back: titleScreen, tab: (b) => selectScreen(+b.dataset.w), play: (b) => startLevel(+b.dataset.i) });
}

function fmtTime(t) { const m = Math.floor(t / 60), s = Math.floor(t % 60); return `${m}:${String(s).padStart(2, '0')}`; }

function startLevel(i) {
  app.idx = i;
  const w = Math.floor(i / PER_WORLD), k = i % PER_WORLD;
  app.G = newGame(w, k);
  app.cam = 0; app.banner = 1.6; app.parts = [];
  keys.left = keys.right = keys.jump = false; touches.clear();
  hide(); app.mode = 'play'; pauseButton(true, pauseScreen);
  clock.reset();
}

function pauseScreen() {
  if (app.mode !== 'play') return;
  app.mode = 'pause'; pauseButton(false);
  const G = app.G;
  show(`<div class="head"><h2>잠깐 쉬어요</h2></div>
    <p class="muted" style="margin:0 0 12px">${G.L.name} · ${WORLDS[G.w].name}</p>
    <div class="btns col"><button class="btn primary block" data-act="resume">계속하기</button><button class="btn block" data-act="retry">처음부터</button><button class="btn block" data-act="help">하는 방법</button><button class="btn block" data-act="sel">판 고르기</button></div>`, 'narrow');
  bind({ resume, retry: () => startLevel(app.idx), help: () => helpScreen(pauseScreen2), sel: () => selectScreen(G.w) });
}
function pauseScreen2() { app.mode = 'play'; pauseScreen(); }
function resume() { hide(); app.mode = 'play'; pauseButton(true, pauseScreen); clock.reset(); }

function clearScreen() {
  app.mode = 'menu'; pauseButton(false);
  const G = app.G, i = app.idx, old = app.save.lv[i];
  const st = G.stars.map((v, j) => v || !!(old && old.st[j]));
  const newBest = !old || G.t < old.t;
  app.save.lv[i] = { st, c: Math.max(G.coins, old ? old.c : 0), t: old ? Math.min(old.t, G.t) : G.t };
  persist();
  const got = G.stars.filter(Boolean).length;
  const next = i + 1 < TOTAL ? i + 1 : null;
  const worldDone = next != null && next % PER_WORLD === 0;
  show(`<div class="title">
    <p class="gain" style="margin:0">${G.L.name} 클리어!</p>
    <canvas id="pv"></canvas>
    <div class="big gold" style="letter-spacing:6px">${G.stars.map((v) => v ? '★' : '<span class="muted">☆</span>').join('')}</div>
    <div class="stats"><div><b>${fmtTime(G.t)}</b><span>${newBest && old ? '최고 기록!' : '걸린 시간'}</span></div><div><b class="gold">${G.coins}</b><span>코인</span></div><div><b>${starsOf(i)}/3</b><span>모은 별</span></div></div>
    ${worldDone ? `<p class="gain">새 월드 '${WORLDS[next / PER_WORLD].name}' 열림!</p>` : ''}
    ${next == null ? '<p class="gain">모든 월드를 깼어요! 별을 다 모아 보세요.</p>' : ''}
    <div class="btns col">${next != null ? '<button class="btn primary block" data-act="next">다음 판</button>' : ''}<div class="btns two"><button class="btn" data-act="retry">다시 하기</button><button class="btn" data-act="sel">판 고르기</button></div></div>
  </div>`, 'narrow');
  paint($('pv'), 160, 100, (x) => drawChibi(x, HERO, 80, 96, 86, { t: 1, arms: 'up', happy: true }));
  bind({ next: () => startLevel(next), retry: () => startLevel(i), sel: () => selectScreen(Math.floor(i / PER_WORLD)) });
  sfx.win();
  if (got === 3) setTimeout(() => sfx.up(), 400);
}

function loseScreen() {
  app.mode = 'menu'; pauseButton(false);
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <h1>하트가 모두 떨어졌어요</h1>
    <p class="lead">${app.G.L.name} · 조금만 더 하면 될 거예요!</p>
    <div class="btns col"><button class="btn primary block" data-act="retry">다시 도전</button><button class="btn block" data-act="sel">판 고르기</button></div>
  </div>`, 'narrow');
  paint($('pv'), 160, 100, (x) => drawChibi(x, HERO, 80, 96, 86, { t: 1, lose: true }));
  bind({ retry: () => startLevel(app.idx), sel: () => selectScreen(app.G.w) });
  sfx.lose();
}

// ───────────── 소리 ─────────────
function sounds(ev) {
  for (const e of ev) {
    if (e.type === 'jump') beep(420, 0.12, { type: 'square', to: 760, vol: 0.06 });
    else if (e.type === 'coin') beep(990, 0.07, { type: 'square', vol: 0.06 }), beep(1320, 0.1, { type: 'square', vol: 0.06, delay: 0.06 });
    else if (e.type === 'star') sfx.up();
    else if (e.type === 'stomp') beep(300, 0.12, { type: 'triangle', to: 120, vol: 0.14 });
    else if (e.type === 'hurt' || e.type === 'fall') sfx.hurt();
    else if (e.type === 'bump') beep(150, 0.06, { type: 'square', vol: 0.05 });
    else if (e.type === 'checkpoint') sfx.coin();
  }
}

// ───────────── 그리기 ─────────────
function drawStar(c, x, y, r, t) {
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 2) * 0.15);
  c.shadowColor = '#ffd27a'; c.shadowBlur = r;
  c.fillStyle = '#ffd27a'; c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
  c.closePath(); c.fill(); c.shadowBlur = 0;
  c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(-r * 0.2, -r * 0.2, r * 0.18, 0, Math.PI * 2); c.fill();
  c.restore();
}

function hillY(x, k, amp, base) { return base - (Math.sin(x * 0.004 * k) * 0.6 + Math.sin(x * 0.011 * k + 1.3) * 0.4) * amp; }

function drawBackground(Wd) {
  const W = cvs.W, H = cvs.H;
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, Wd.sky[0]); g.addColorStop(1, Wd.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // 별
  for (let i = 0; i < 60; i++) {
    const sx = ((i * 137.5 - app.cam * V.s * 0.1) % W + W) % W, sy = (i * 71.3) % (H * 0.6);
    ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(app.t * 1.5 + i)); ctx.fillStyle = '#fff';
    ctx.fillRect(sx, sy, i % 5 ? 1.5 : 2.5, i % 5 ? 1.5 : 2.5);
  }
  ctx.globalAlpha = 1;
  // 달
  ctx.fillStyle = '#fff3c4'; ctx.shadowColor = '#fff3c4'; ctx.shadowBlur = 30;
  ctx.beginPath(); ctx.arc(W * 0.72, Math.max(130, V.oy + 70 * V.s), 24 * V.s, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  // 언덕 두 겹
  const base = V.oy + 12 * TILE * V.s;
  for (const [col, par, amp, k, off] of [[Wd.hill2, 0.2, 70, 1, -40], [Wd.hill, 0.45, 45, 1.7, 0]]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, hillY(x / V.s + app.cam * par, k, amp, base / V.s + off) * V.s);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  }
}

function solidAt(L, c, r) { if (r < 0 || r >= ROWS || c < 0 || c >= L.W) return false; const t = L.grid[r][c]; return t === '#' || t === '=' || t === '?' || t === 'X'; }

function drawTiles(G, Wd) {
  const L = G.L, c0 = Math.max(0, Math.floor(app.cam / TILE) - 1), c1 = Math.min(L.W - 1, Math.ceil((app.cam + V.vw) / TILE) + 1);
  for (let r = 0; r < ROWS; r++) for (let c = c0; c <= c1; c++) {
    const t = L.grid[r][c], x = c * TILE, y = r * TILE;
    if (t === '#') {
      ctx.fillStyle = Wd.ground[1]; ctx.fillRect(x, y, TILE + 0.5, TILE + 0.5);
      ctx.fillStyle = Wd.ground[2];
      ctx.fillRect(x + ((c * 7 + r * 3) % 20) + 4, y + ((c * 5 + r * 11) % 18) + 6, 4, 4);
      if (!solidAt(L, c, r - 1)) {
        ctx.fillStyle = Wd.ground[0]; ctx.fillRect(x, y, TILE + 0.5, 9);
        ctx.beginPath(); for (let i = 0; i < 4; i++) { ctx.moveTo(x + i * 8, y + 8); ctx.arc(x + i * 8 + 4, y + 8, 4, Math.PI, 0, true); } ctx.fill();
      }
    } else if (t === '=') {
      ctx.fillStyle = Wd.brick; ctx.fillRect(x, y, TILE, TILE);
      ctx.strokeStyle = 'rgba(40,20,40,.45)'; ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
      ctx.beginPath(); ctx.moveTo(x, y + 16); ctx.lineTo(x + TILE, y + 16); ctx.moveTo(x + 16, y); ctx.lineTo(x + 16, y + 16); ctx.moveTo(x + 8, y + 16); ctx.lineTo(x + 8, y + 32); ctx.moveTo(x + 24, y + 16); ctx.lineTo(x + 24, y + 32); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x + 2, y + 2, TILE - 4, 3);
    } else if (t === '?' || t === 'X') {
      const on = t === '?';
      const bob = on ? Math.sin(app.t * 4 + c) * 1 : 0;
      ctx.fillStyle = on ? '#f2b33a' : '#7a6a8a'; rr(ctx, x + 1, y + 1 + bob, TILE - 2, TILE - 2, 5); ctx.fill();
      ctx.strokeStyle = on ? '#a8701a' : '#4a3f5a'; ctx.lineWidth = 2; ctx.stroke();
      if (on) label(ctx, '?', x + 16, y + 17 + bob, { size: 20, color: '#fff6d8', stroke: '#a8701a', lw: 3 });
      else { ctx.fillStyle = '#4a3f5a'; [[7, 7], [25, 7], [7, 25], [25, 25]].forEach(([a, b]) => ctx.fillRect(x + a - 1.5, y + b - 1.5, 3, 3)); }
    } else if (t === '^') {
      ctx.fillStyle = '#cfd3e8'; ctx.strokeStyle = '#6a6f8a'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + i * 8, y + 32); ctx.lineTo(x + i * 8 + 4, y + 14); ctx.lineTo(x + i * 8 + 8, y + 32); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    }
  }
}

function drawFlag(x, y, h, col, big) {
  ctx.fillStyle = '#e8e2f8'; ctx.fillRect(x - 2, y - h, 4, h);
  ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(x, y - h, big ? 6 : 4, 0, Math.PI * 2); ctx.fill();
  const w = Math.sin(app.t * 5) * 3;
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x + 2, y - h + 4); ctx.quadraticCurveTo(x + 18, y - h + 8 + w, x + (big ? 34 : 24), y - h + 14 + w); ctx.lineTo(x + 2, y - h + (big ? 28 : 22)); ctx.fill();
  if (big) { ctx.fillStyle = '#fff'; ctx.font = `800 12px ${'sans-serif'}`; ctx.textAlign = 'center'; ctx.fillText('🐾', x + 14, y - h + 19 + w / 2); }
}

function drawEnemy(e) {
  const t = app.t;
  if (!e.alive) {
    if (e.dead > 0.4) return;
    ctx.globalAlpha = 1 - e.dead / 0.4;
  }
  const cx = e.x + e.w / 2, by = e.y + e.h;
  if (e.k === 'slime') {
    const sq = e.alive ? 1 + Math.sin(t * 8 + e.x) * 0.08 : 0.35;
    ctx.fillStyle = '#7ad67a'; ctx.beginPath(); ctx.ellipse(cx, by - 10 * sq, 14 / Math.sqrt(sq), 11 * sq, 0, Math.PI, 0); ctx.lineTo(cx + 14, by); ctx.lineTo(cx - 14, by); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.arc(cx - 5, by - 15 * sq, 3, 0, Math.PI * 2); ctx.fill();
    const d = e.vx > 0 ? 3 : -3;
    ctx.fillStyle = '#1a1430'; ctx.fillRect(cx - 5 + d, by - 11 * sq, 3, 4); ctx.fillRect(cx + 3 + d, by - 11 * sq, 3, 4);
  } else if (e.k === 'hog') {
    const f = e.vx > 0 ? 1 : -1;
    ctx.fillStyle = '#5a3f33';
    for (let i = 0; i < 6; i++) { const a = Math.PI + 0.3 + i * 0.5; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a - 0.2) * 11, by - 9 + Math.sin(a - 0.2) * 10); ctx.lineTo(cx + Math.cos(a) * 19, by - 9 + Math.sin(a) * 17); ctx.lineTo(cx + Math.cos(a + 0.2) * 11, by - 9 + Math.sin(a + 0.2) * 10); ctx.fill(); }
    ctx.fillStyle = '#8a6448'; ctx.beginPath(); ctx.ellipse(cx, by - 9, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8c8a8'; ctx.beginPath(); ctx.ellipse(cx + f * 10, by - 7, 6, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1430'; ctx.beginPath(); ctx.arc(cx + f * 15, by - 8, 2, 0, Math.PI * 2); ctx.arc(cx + f * 8, by - 11, 1.6, 0, Math.PI * 2); ctx.fill();
    const st = Math.sin(t * 12 + e.x) * 2; ctx.fillRect(cx - 7 + st, by - 2, 4, 2); ctx.fillRect(cx + 3 - st, by - 2, 4, 2);
  } else if (e.k === 'bat') {
    const fl = Math.sin(t * 16 + e.x0) * 0.6, cy = e.y + e.h / 2;
    ctx.fillStyle = '#7a5ad0';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * 5, cy); ctx.quadraticCurveTo(cx + s * 14, cy - 12 * fl - 4, cx + s * 20, cy - 2 - 8 * fl); ctx.quadraticCurveTo(cx + s * 14, cy + 2, cx + s * 5, cy + 5); ctx.fill(); }
    ctx.fillStyle = '#5a3fa0'; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - 6, cy - 4); ctx.lineTo(cx - 4, cy - 12); ctx.lineTo(cx - 1, cy - 6); ctx.moveTo(cx + 6, cy - 4); ctx.lineTo(cx + 4, cy - 12); ctx.lineTo(cx + 1, cy - 6); ctx.fill();
    ctx.fillStyle = '#ffd27a'; ctx.fillRect(cx - 4, cy - 2, 2.5, 2.5); ctx.fillRect(cx + 1.5, cy - 2, 2.5, 2.5);
  }
  ctx.globalAlpha = 1;
}

function drawWorld() {
  const G = app.G, Wd = WORLDS[G.w], p = G.p;
  drawBackground(Wd);
  ctx.save();
  ctx.translate(V.ox, V.oy); ctx.scale(V.s, V.s); ctx.translate(-app.cam, 0);
  // 바닥 아래 채우기 (세로 화면)
  drawTiles(G, Wd);
  // 깃발
  drawFlag(G.L.cpCol * TILE + 8, 12 * TILE, 64, G.cpOn ? C.pink : '#6a6090', false);
  if (G.goal) {
    const gx = G.goal.x + 16, gy = 12 * TILE;
    ctx.fillStyle = 'rgba(255,210,122,.15)'; ctx.beginPath(); ctx.arc(gx, gy - 60, 50 + Math.sin(app.t * 3) * 6, 0, Math.PI * 2); ctx.fill();
    drawFlag(gx, gy, 120, C.accent, true);
  }
  // 아이템
  for (const it of G.items) {
    if (it.got || Math.abs(it.x - app.cam - V.vw / 2) > V.vw) continue;
    if (it.k === 'coin') {
      const sx = Math.abs(Math.cos(app.t * 3 + it.x * 0.05));
      ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.ellipse(it.x, it.y, 7 * sx + 1, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e0a030'; ctx.beginPath(); ctx.ellipse(it.x, it.y, 3.5 * sx + 0.5, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    } else drawStar(ctx, it.x, it.y + Math.sin(app.t * 3 + it.i) * 3, 12, app.t + it.i);
  }
  for (const e of G.en) if (Math.abs(e.x - app.cam - V.vw / 2) < V.vw) drawEnemy(e);
  // 효과
  for (const f of G.fx) {
    const k = f.t / 0.6;
    if (f.k === 'coinpop') { ctx.globalAlpha = 1 - k; ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.ellipse(f.x, f.y - k * 40, 7 * Math.abs(Math.cos(k * 12)) + 1, 8, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (f.k === 'poof') { ctx.globalAlpha = 1 - k; ctx.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * k * 22, f.y + Math.sin(a) * k * 22, 4 * (1 - k) + 1, 0, Math.PI * 2); ctx.fill(); } }
    else if (f.k === 'sparkle') { ctx.globalAlpha = 1 - k; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; drawStar(ctx, f.x + Math.cos(a) * k * 36, f.y + Math.sin(a) * k * 36, 5, 0); } }
    ctx.globalAlpha = 1;
  }
  // 콩이
  if (!(p.inv > 0 && p.dead <= 0 && Math.floor(app.t * 14) % 2)) {
    const run = p.ground && Math.abs(p.vx) > 30;
    const air = !p.ground;
    drawChibi(ctx, HERO, p.x + PH.pw / 2, p.y + PH.ph + 1, 46, { t: app.t, walk: run, flip: p.face < 0, lean: air ? 0 : p.vx / PH.run * 0.6, arms: air ? 'up' : 'down', hurt: p.inv > 1.0 || p.dead > 0, lose: p.dead > 0, happy: G.won });
  }
  ctx.restore();
  // 아래 빈 곳 (세로 화면): 땅 색으로
  const bottom = V.oy + ROWS * TILE * V.s;
  if (bottom < cvs.H - 1) { ctx.fillStyle = Wd.ground[2]; ctx.fillRect(0, bottom - 1, cvs.W, cvs.H - bottom + 1); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, bottom - 1, cvs.W, cvs.H - bottom + 1); }
}

function drawHud() {
  const G = app.G, W = cvs.W;
  const top = 56;
  // 하트
  for (let i = 0; i < 3; i++) heart(16 + i * 28, top, 11, i < G.hearts);
  label(ctx, `🪙 ${G.coins}`, 100, top, { size: 16, align: 'left' });
  for (let i = 0; i < 3; i++) { if (G.stars[i]) drawStar(ctx, W - 80 + i * 26, top, 10, 0); else { ctx.globalAlpha = 0.35; drawStar(ctx, W - 80 + i * 26, top, 10, 0); ctx.globalAlpha = 1; } }
  label(ctx, `${G.L.name}  ${fmtTime(G.t)}`, W / 2, top, { size: 15, color: C.muted });
  if (app.banner > 0) {
    ctx.globalAlpha = Math.min(1, app.banner);
    label(ctx, `${G.L.name} ${WORLDS[G.w].name}`, W / 2, cvs.H * 0.32, { size: 30, color: C.gold, lw: 6 });
    ctx.globalAlpha = 1;
  }
  // 터치 버튼
  if (V.ctrl) {
    const st = touchState();
    for (const b of V.btns) {
      ctx.fillStyle = st[b.k] ? 'rgba(255,159,192,.45)' : 'rgba(42,33,71,.55)';
      ctx.strokeStyle = 'rgba(243,239,255,.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      label(ctx, b.k === 'left' ? '◀' : b.k === 'right' ? '▶' : '점프', b.x, b.y + 1, { size: b.k === 'jump' ? 17 : 22, stroke: false, color: 'rgba(243,239,255,.9)' });
    }
  }
}
function heart(x, y, r, on) {
  ctx.fillStyle = on ? '#ff7b8a' : 'rgba(255,255,255,.18)';
  ctx.beginPath(); ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.4, x, y - r * 0.45);
  ctx.bezierCurveTo(x + r * 0.6, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r * 0.9);
  ctx.fill();
}

// ───────────── 루프 ─────────────
const clock = loop((dt) => {
  app.t += dt;
  cvs.begin();
  if (!app.G) {
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, cvs.W, cvs.H);
    return;
  }
  if (app.mode === 'play') {
    const inp = input();
    const n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n;
    for (let i = 0; i < n; i++) {
      const ev = step(app.G, h, i === 0 ? inp : { ...inp, jumpPressed: false });
      sounds(ev);
      if (app.G.won) { setTimeout(clearScreen, 500); app.mode = 'ending'; break; }
      if (app.G.over) { setTimeout(loseScreen, 300); app.mode = 'ending'; break; }
    }
    if (app.banner > 0) app.banner -= dt;
  }
  // 카메라
  const p = app.G.p;
  const target = clamp(p.x + PH.pw / 2 - V.vw * 0.4 + p.face * 30, 0, Math.max(0, app.G.L.W * TILE - V.vw));
  app.cam += (target - app.cam) * Math.min(1, dt * 6);
  drawWorld();
  drawHud();
});

window.addEventListener('blur', () => pauseScreen());
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseScreen(); });
window.syasiLeaveGuard = () => (app.mode === 'play' || app.mode === 'pause') ? '모험 중이에요. 나갈까요?' : '';

ready = true; layout();
titleScreen();
