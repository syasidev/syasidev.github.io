// 아리의 오늘의 미로: 화면, 입력, 그리기, 저장, 오늘의 순위
import { dailyMaze, makeMaze, slide, today, dayLabel, addDays, PRACTICE, N, E, S, W } from './game.js';
import { drawChibi, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, canvas, paint, load, save, loop, label, C } from '../../../assets/kemo/ui.js';
import { sfx, beep } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_maze_save_v1', BEST_KEY = 'kemo_maze_best';
const ARI = { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' };
const ORB_BONUS = 3000;
const $ = (id) => document.getElementById(id);
const app = { mode: 'title', m: null, kind: null, day: null, pos: null, walk: null, queue: null, t0: 0, ms: 0, got: [], trail: new Set(), L: null,
  save: load(SAVE_KEY, { days: {}, prac: {} }) };
window.__maze = app;
const cvs = canvas('cv', layout), ctx = cvs.ctx;
const boardId = (d) => 'kemo-maze-d' + d;
const fmt = (ms) => (ms / 1000).toFixed(2) + '초';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function persist() { save(SAVE_KEY, app.save); save(BEST_KEY, Object.keys(app.save.days).length); }
function streak() { let n = 0, d = today(); if (!app.save.days[d]) d = addDays(d, -1); while (app.save.days[d]) { n++; d = addDays(d, -1); } return n; }

function layout(Wd, H) {
  const m = app.m; if (!m) return;
  const top = 56, bot = 64;
  const cs = Math.floor(Math.min((Wd - 20) / m.w, (H - top - bot) / m.h, 44));
  app.L = { cs, ox: Math.round((Wd - m.w * cs) / 2), oy: Math.round(top + (H - top - bot - m.h * cs) / 2) };
}

// ───────────── 창 ─────────────
function titleScreen() {
  app.mode = 'title'; setPlayUI(false);
  const d = today(), mine = app.save.days[d];
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">아리의</div>
    <h1>오늘의 <em>미로</em></h1>
    <p class="lead">날마다 새 미로가 하나씩 열려요. 모두 같은 미로를 풀어요!<br>가장 빨리 빠져나가서 오늘의 순위 1등을 노려 봐요.</p>
    <div class="today"><b>${dayLabel(d)}의 미로</b><span>${mine ? '내 기록 ' + fmt(mine) : '아직 도전 전'}</span></div>
    <div class="stats"><div><b>${Object.keys(app.save.days).length}일</b><span>완주한 날</span></div><div><b>${streak()}일</b><span>연속 완주</span></div><div><b>${mine ? fmt(mine).replace('초', '') : '-'}</b><span>오늘 기록(초)</span></div></div>
    <div class="btns col">
      <button class="btn primary block" data-act="daily">${mine ? '오늘의 미로 다시 도전' : '오늘의 미로 도전'}</button>
      <button class="btn block" data-act="rank">오늘의 순위</button>
      <button class="btn block" data-act="past">지난 미로</button>
      <button class="btn block" data-act="prac">연습 미로</button>
      <button class="btn block" data-act="help">하는 방법</button>
    </div></div>`, 'narrow');
  paint($('pv'), 200, 92, (x) => drawChibi(x, ARI, 100, 88, 80, { t: 1, arms: 'up', happy: true }));
  bind({ daily: () => start('daily', d), rank: () => rankScreen(d, titleScreen), past: pastScreen, prac: pracScreen, help: () => helpScreen(titleScreen) });
}
function pastScreen() {
  const d0 = today();
  const rows = Array.from({ length: 7 }, (_, i) => addDays(d0, -(i + 1))).map((d) => {
    const v = app.save.days[d];
    return `<li><div class="grow"><b>${dayLabel(d)}의 미로</b><span class="sub">${v ? '내 기록 ' + fmt(v) : '못 풀었어요'}</span></div>
      <button class="btn small" data-act="rank" data-d="${d}">순위</button><button class="btn small primary" data-act="go" data-d="${d}">풀기</button></li>`;
  }).join('');
  show(`<div class="head"><h2>지난 미로</h2><button class="x" data-act="back" aria-label="뒤로">✕</button></div>
    <ul class="list">${rows}</ul>
    <p class="muted" style="font-size:13px;margin:10px 0 0">지난 미로를 풀어도 완주한 날에 들어가요. 순위에는 그날 안에 푼 기록만 올라가요.</p>`, 'narrow');
  bind({ back: titleScreen, go: (b) => start('past', b.dataset.d), rank: (b) => rankScreen(b.dataset.d, pastScreen) });
}
function pracScreen() {
  show(`<div class="head"><h2>연습 미로</h2><button class="x" data-act="back" aria-label="뒤로">✕</button></div>
    <p class="lead">할 때마다 새로 만들어지는 미로예요.</p>
    <ul class="list">${PRACTICE.map((p) => `<li><div class="grow"><b>${p.name}</b><span class="sub">${p.w}×${p.h} · 최고 ${app.save.prac[p.id] ? fmt(app.save.prac[p.id]) : '-'}</span></div><button class="btn small primary" data-act="go" data-id="${p.id}">풀기</button></li>`).join('')}</ul>`, 'narrow');
  bind({ back: titleScreen, go: (b) => start('prac', b.dataset.id) });
}
function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>움직이기</h3>
      <p>화면을 밀거나(스와이프) 방향키·WASD를 눌러요. 아리는 <b>갈림길이 나올 때까지</b> 알아서 달려가요. 달리는 동안 다음 방향을 미리 넣어 둘 수도 있어요.</p>
      <h3>도착</h3>
      <p>왼쪽에서 출발해서 오른쪽 끝의 <b>신사 문</b>까지 가면 끝! 첫 걸음을 떼는 순간부터 시간이 흘러요.</p>
      <h3>여우 구슬</h3>
      <p>미로 곳곳의 여우 구슬을 주우면 기록에서 3초씩 빠져요. 돌아가서 주울지, 곧장 달릴지 골라요.</p>
      <h3>오늘의 순위</h3>
      <p>날마다 한국 시각 자정에 새 미로가 나와요. 오늘의 미로를 풀면 기록이 순위에 올라가요. 다시 도전해서 더 빨라지면 고쳐져요.</p>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}
function pauseScreen() {
  app.mode = 'pause'; app.pauseAt = performance.now();
  show(`<div class="title"><h1>${titleOf()}</h1><p class="lead">잠깐 쉬는 동안에는 시간이 멈춰요.<br>미로는 가려 둘게요.</p>
    <div class="btns col"><button class="btn primary block" data-act="resume">계속하기</button>
    <button class="btn block" data-act="restart">처음부터</button>
    <button class="btn block" data-act="quit">그만두기</button></div></div>`, 'narrow');
  bind({ resume, restart: () => start(app.kind, app.arg), quit: titleScreen });
}
function resume() {
  if (app.t0) app.t0 += performance.now() - app.pauseAt;
  hide(); app.mode = 'play'; setPlayUI(true);
}
function titleOf() { return app.kind === 'prac' ? PRACTICE.find((p) => p.id === app.arg).name : dayLabel(app.day) + '의 미로'; }

function rankHTML(rows) {
  if (!rows) return '<li class="msg">순위를 불러오는 중…</li>';
  if (rows === 'err') return '<li class="msg">순위를 불러오지 못했어요. 잠시 뒤에 다시 봐 주세요.</li>';
  if (!rows.length) return '<li class="msg">아직 아무도 풀지 않았어요. 첫 번째가 되어 보세요!</li>';
  return rows.map((r, i) => `<li${r.me ? ' class="me"' : ''}><span class="rk">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span><span class="nm">${esc(r.name)}${r.me ? ' (나)' : ''}</span><span class="sc">${fmt(r.score)}</span></li>`).join('');
}
function loadRank(d) {
  const ul = $('rank'); if (!ul) return;
  if (!window.KemoBoard) { ul.innerHTML = rankHTML('err'); return; }
  KemoBoard.top(boardId(d), 'ms', 20).then((rows) => { if ($('rank')) $('rank').innerHTML = rankHTML(rows); }, () => { if ($('rank')) $('rank').innerHTML = rankHTML('err'); });
}
function rankScreen(d, back) {
  show(`<div class="head"><h2>${dayLabel(d)}의 순위</h2><button class="x" data-act="back" aria-label="뒤로">✕</button></div>
    <ol class="rank" id="rank">${rankHTML(null)}</ol>`, 'narrow');
  bind({ back });
  loadRank(d);
}
function nameForm() {
  const name = window.KemoBoard ? KemoBoard.name() : '';
  return `<form class="name" id="nameForm"><label>순위에 쓸 이름</label><div><input id="nameIn" maxlength="12" value="${esc(name)}" placeholder="이름 (12자까지)" autocomplete="off"><button class="btn small primary" type="submit">${name ? '바꾸기' : '올리기'}</button></div></form>`;
}
function resultScreen(ms, raw) {
  app.mode = 'result'; setPlayUI(false);
  const k = app.kind, d = app.day;
  let rec = false, ranked = false;
  if (k === 'prac') { const o = app.save.prac[app.arg]; if (!o || ms < o) { app.save.prac[app.arg] = ms; rec = !!o; } }
  else { const o = app.save.days[d]; if (!o || ms < o) { app.save.days[d] = ms; rec = !!o; } ranked = k === 'daily' && d === today(); }
  persist();
  const best = k === 'prac' ? app.save.prac[app.arg] : app.save.days[d];
  show(`<div class="title"><canvas id="pv"></canvas>
    <h1>${titleOf()} <em>완주!</em></h1>
    <p class="big">${fmt(ms).replace('초', '')}<small>초</small></p>
    <p class="lead">걸린 시간 ${fmt(raw)} · 여우 구슬 ${app.got.length}개 (−${app.got.length * 3}초)${rec ? '<br><span class="gold">기록 갱신!</span>' : best < ms ? `<br>최고 기록 ${fmt(best)}` : ''}</p>
    ${ranked ? `<h3 class="rank-h">오늘의 순위</h3>${nameForm()}<ol class="rank" id="rank">${rankHTML(null)}</ol>` : ''}
    <div class="btns col" style="margin-top:12px"><button class="btn primary block" data-act="again">다시 도전</button><button class="btn block" data-syasi-share data-record="${fmt(ms)}" data-label="${titleOf()}">📤 결과 공유</button>
    <button class="btn block" data-act="title">처음 화면</button></div></div>`, 'narrow');
  paint($('pv'), 220, 100, (x) => drawChibi(x, ARI, 110, 96, 88, { t: 2, arms: 'up', happy: true }));
  bind({ again: () => start(k, app.arg), title: titleScreen });
  if (ranked) {
    const send = () => {
      const mine = (window.KemoBoard && KemoBoard.name()) ? Syasi.get('lb-sent', {})[boardId(d)] : null;
      const p = (mine == null || best < mine) ? KemoBoard.submit(boardId(d), best) : Promise.resolve(true);
      p.catch(() => {}).then(() => loadRank(d));
    };
    $('nameForm').onsubmit = (e) => {
      e.preventDefault();
      if (!window.KemoBoard || !KemoBoard.setName($('nameIn').value)) { Syasi.toast('이름을 적어 주세요'); return; }
      Syasi.toast('이름을 정했어요'); send();
    };
    if (window.KemoBoard && KemoBoard.name()) send(); else loadRank(d);
  }
}

// ───────────── 진행 ─────────────
function start(kind, arg) {
  app.kind = kind; app.arg = arg;
  if (kind === 'prac') { const p = PRACTICE.find((q) => q.id === arg); app.m = makeMaze(p.w, p.h, (Math.random() * 4294967296) >>> 0, 0.1); app.day = null; }
  else { app.day = arg; app.m = dailyMaze(arg); }
  const m = app.m;
  app.pos = { x: m.start[0], y: m.start[1] }; app.walk = null; app.queue = null; app.t0 = 0; app.got = [];
  app.trail = new Set([m.start.join(',')]); app.face = 1;
  layout(cvs.W, cvs.H); hide(); app.mode = 'play'; setPlayUI(true);
}
function setPlayUI(on) { $('bar').hidden = !on; $('pauseBtn').hidden = !on; }
function elapsed() { return app.t0 ? performance.now() - app.t0 : 0; }

function go(d) {
  if (app.mode !== 'play') return;
  if (app.walk) { app.queue = d; return; }
  const path = slide(app.m, app.pos.x, app.pos.y, d);
  if (!path.length) { beep(180, 0.05, { type: 'sine', vol: 0.08 }); return; }
  if (!app.t0) app.t0 = performance.now();
  if (d === E) app.face = 1; else if (d === W) app.face = -1;
  app.walk = { path, i: 0, f: 0, from: { ...app.pos }, d };
  beep(520 + Math.random() * 60, 0.03, { type: 'triangle', vol: 0.06 });
}
function step(dt) {
  const w = app.walk; if (!w) return;
  w.f += dt * 13;
  while (w.f >= 1 && app.walk) {
    w.f -= 1;
    const [x, y] = w.path[w.i];
    app.pos = { x, y }; app.trail.add(x + ',' + y);
    const oi = app.m.orbs.findIndex((o) => o[0] === x && o[1] === y);
    if (oi >= 0 && !app.got.some((g) => g[0] === x && g[1] === y)) { app.got.push([x, y]); sfx.coin(); }
    if (x === app.m.goal[0] && y === app.m.goal[1]) { finish(); return; }
    w.i++; w.from = { x, y };
    if (w.i >= w.path.length) {
      app.walk = null;
      if (app.queue) { const q = app.queue; app.queue = null; go(q); }
      return;
    }
  }
}
function finish() {
  const raw = Math.round(elapsed()), ms = Math.max(0, raw - app.got.length * ORB_BONUS);
  app.walk = null; app.mode = 'done'; sfx.win();
  setTimeout(() => resultScreen(ms, raw), 600);
}

// 입력: 방향키, 스와이프(누른 채 끌면 계속 방향을 바꿀 수 있음)
const KEYS = { ArrowUp: N, KeyW: N, ArrowRight: E, KeyD: E, ArrowDown: S, KeyS: S, ArrowLeft: W, KeyA: W };
addEventListener('keydown', (e) => {
  if (KEYS[e.code]) { e.preventDefault(); go(KEYS[e.code]); }
  else if (e.code === 'Escape' && app.mode === 'play') pauseScreen();
});
let drag = null;
cvs.cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y, th = 22;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < th) return;
  go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? E : W) : (dy > 0 ? S : N));
  drag = { x: e.clientX, y: e.clientY };
});
addEventListener('pointerup', () => { drag = null; });
addEventListener('pointercancel', () => { drag = null; });
$('pauseBtn').onclick = () => { if (app.mode === 'play') pauseScreen(); };

// ───────────── 그리기 ─────────────
function draw(t) {
  cvs.begin();
  const Wd = cvs.W, H = cvs.H;
  ctx.fillStyle = '#1a1430'; ctx.fillRect(0, 0, Wd, H);
  // 별
  for (let i = 0; i < 40; i++) { const sx = (i * 97.3) % Wd, sy = (i * 53.7) % H; ctx.fillStyle = `rgba(255,255,255,${0.15 + 0.15 * Math.sin(t * 2 + i)})`; ctx.fillRect(sx, sy, 2, 2); }
  const m = app.m, L = app.L;
  if (!m || !L || app.mode === 'title' || app.mode === 'pause') return;
  const { cs, ox, oy } = L;
  ctx.fillStyle = '#241c40'; rr(ctx, ox - 6, oy - 6, m.w * cs + 12, m.h * cs + 12, 12); ctx.fill();
  // 지나온 길
  ctx.fillStyle = 'rgba(255,159,192,.16)';
  for (const k of app.trail) { const [x, y] = k.split(',').map(Number); ctx.fillRect(ox + x * cs + 1, oy + y * cs + 1, cs - 2, cs - 2); }
  // 벽
  ctx.strokeStyle = '#8f80c9'; ctx.lineWidth = Math.max(2, cs * 0.14); ctx.lineCap = 'round';
  ctx.beginPath();
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const c = m.cells[y][x], px = ox + x * cs, py = oy + y * cs;
    if (!(c & N)) { ctx.moveTo(px, py); ctx.lineTo(px + cs, py); }
    if (!(c & W) && !(x === 0 && y === m.start[1])) { ctx.moveTo(px, py); ctx.lineTo(px, py + cs); }
    if (y === m.h - 1 && !(c & S)) { ctx.moveTo(px, py + cs); ctx.lineTo(px + cs, py + cs); }
    if (x === m.w - 1 && !(c & E) && y !== m.goal[1]) { ctx.moveTo(px + cs, py); ctx.lineTo(px + cs, py + cs); }
  }
  ctx.stroke();
  // 여우 구슬
  for (const [x, y] of m.orbs) {
    if (app.got.some((g) => g[0] === x && g[1] === y)) continue;
    const cx = ox + (x + 0.5) * cs, cy = oy + (y + 0.5) * cs + Math.sin(t * 3 + x) * cs * 0.06;
    ctx.fillStyle = 'rgba(255,159,192,.3)'; ctx.beginPath(); ctx.arc(cx, cy, cs * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb8d2'; ctx.beginPath(); ctx.arc(cx, cy, cs * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx - cs * 0.07, cy - cs * 0.07, cs * 0.07, 0, Math.PI * 2); ctx.fill();
  }
  // 신사 문 (도착)
  const gx = ox + (m.goal[0] + 0.5) * cs, gy = oy + (m.goal[1] + 0.5) * cs, g = cs * 0.42;
  ctx.fillStyle = 'rgba(255,210,122,.22)'; ctx.beginPath(); ctx.arc(gx, gy, cs * (0.6 + 0.08 * Math.sin(t * 4)), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e0484f';
  ctx.fillRect(gx - g, gy - g * 0.85, g * 2, g * 0.26); ctx.fillRect(gx - g * 0.8, gy - g * 0.45, g * 1.6, g * 0.18);
  ctx.fillRect(gx - g * 0.62, gy - g * 0.7, g * 0.22, g * 1.6); ctx.fillRect(gx + g * 0.4, gy - g * 0.7, g * 0.22, g * 1.6);
  // 아리
  let px = app.pos.x, py = app.pos.y;
  if (app.walk) { const [nx, ny] = app.walk.path[app.walk.i]; px += (nx - px) * app.walk.f; py += (ny - py) * app.walk.f; }
  const ax = ox + (px + 0.5) * cs, ay = oy + (py + 0.5) * cs;
  ctx.fillStyle = 'rgba(255,159,192,.18)'; ctx.beginPath(); ctx.arc(ax, ay, cs * 0.9, 0, Math.PI * 2); ctx.fill();
  drawChibi(ctx, ARI, ax, ay + cs * 0.55, Math.max(26, cs * 1.45), { t, walk: !!app.walk, happy: true, flip: app.face < 0 });
  // 위쪽 정보
  if (app.mode === 'play' || app.mode === 'done') {
    const ms = Math.max(0, elapsed() - app.got.length * ORB_BONUS);
    $('info').innerHTML = `<span>${titleOf()}</span><span>⏱ <b>${(ms / 1000).toFixed(1)}</b>초</span><span>구슬 <b>${app.got.length}</b>/${m.orbs.length}</span>`;
  }
}

loop((dt, t) => { if (app.mode === 'play') step(dt); draw(t); });
window.syasiLeaveGuard = () => (app.mode === 'play' && app.t0) ? '미로를 푸는 중이에요. 나가면 이번 기록은 사라져요. 나갈까요?' : '';
app.start = start; app.go = go;
titleScreen();
