// 케모미미 디펜스: 화면, 입력, 그리기, 저장
import { COLS, ROWS, WAVES, TOWERS, ENEMIES, STAGES, starsFor } from './data.js';
import { newGame, step, startWave, build, upgrade, sell, cellFree, towerAt, towerStats, upCost, sellValue } from './game.js';
import { drawChibi, drawBust, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, canvas, paint, load, save, toast, loop, label, C, FONT } from '../../../assets/kemo/ui.js';
import { sfx, beep } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_defense_save_v1', BEST_KEY = 'kemo_defense_best';
const $ = (id) => document.getElementById(id);
const app = { mode: 'title', G: null, speed: 1, sel: null, tsel: null, hover: null, time: 0, L: null, save: load(SAVE_KEY, { stars: {} }) };
window.__td = app;

const cvs = canvas('cv', layout);
const ctx = cvs.ctx;

// ───────────── 배치 ─────────────
function layout(W, H) {
  const narrow = W < 560;
  const top = narrow ? 80 : 48, bot = 92;
  const aw = W - 16, ah = H - top - bot - 8;
  const tr = ah > aw * 1.15; // 세로 화면이면 지도를 눕힘
  const cols = tr ? ROWS : COLS, rows = tr ? COLS : ROWS;
  const cs = Math.floor(Math.min(aw / cols, ah / rows));
  const ox = Math.round((W - cols * cs) / 2), oy = Math.round(top + (ah - rows * cs) / 2 + 4);
  app.L = { tr, cs, ox, oy, cols, rows, hudY: narrow ? 58 : 24 };
}
function toScreen(x, y) {
  const L = app.L;
  return L.tr ? [L.ox + y * L.cs, L.oy + x * L.cs] : [L.ox + x * L.cs, L.oy + y * L.cs];
}
function toCell(sx, sy) {
  const L = app.L;
  const a = Math.floor((sx - L.ox) / L.cs), b = Math.floor((sy - L.oy) / L.cs);
  return L.tr ? [b, a] : [a, b];
}

// ───────────── 저장 ─────────────
function totalStars() { return Object.values(app.save.stars).reduce((a, b) => a + b, 0); }
function unlocked(i) { return i === 0 || app.save.stars[i - 1] > 0; }
function persist() { save(SAVE_KEY, app.save); save(BEST_KEY, totalStars()); }

// ───────────── 창 ─────────────
function starStr(n) { return '★'.repeat(n) + '☆'.repeat(3 - n); }

function titleScreen() {
  app.mode = 'title';
  setBar(false);
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">케모미미</div>
    <h1>디펜스</h1>
    <p class="lead">길을 따라 몰려오는 몬스터를 케모미미 수비대로 막아요.<br>수비대를 세우고 강화해서 15웨이브를 버티면 승리!</p>
    <div class="stats"><div><b>${totalStars()}</b><span>모은 별</span></div><div><b>${Object.keys(app.save.stars).length}/${STAGES.length}</b><span>깬 지도</span></div><div><b>${TOWERS.length}</b><span>수비대</span></div></div>
    <div class="btns col">
      <button class="btn primary block" data-act="stages">지도 고르기</button>
      <button class="btn block" data-act="help">하는 방법</button>
    </div>
  </div>`, 'narrow');
  paint($('pv'), 260, 110, (x) => TOWERS.forEach((T, i) => drawChibi(x, T.pal, 30 + i * 50, 104, 84, { t: 0.4 + i, arms: i % 2 ? 'up' : 'down' })));
  bind({ stages: stageScreen, help: () => helpScreen(titleScreen) });
}

function stageScreen() {
  app.mode = 'stages';
  setBar(false);
  show(`<div class="head"><h2>지도 고르기</h2><button class="x" data-act="back" aria-label="뒤로">✕</button></div>
    <ul class="list">${STAGES.map((S, i) => {
      const st = app.save.stars[i] || 0, open = unlocked(i);
      return `<li class="${st ? 'on' : ''}"><div class="grow"><b>${i + 1}. ${S.name}</b><span class="sub">${open ? (st ? '<span class="gold">' + starStr(st) + '</span>' : '아직 안 깼어요') : '앞 지도를 깨면 열려요'}</span></div>
        <button class="btn small ${open ? 'primary' : ''}" data-act="go" data-i="${i}" ${open ? '' : 'disabled'}>${open ? '출발' : '잠김'}</button></li>`;
    }).join('')}</ul>`, 'narrow');
  bind({ back: titleScreen, go: (b) => startGame(+b.dataset.i) });
}

function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>기본</h3>
      <p>아래에서 수비대를 고르고 길 옆 빈칸을 누르면 세워져요. 세운 수비대를 누르면 강화하거나 팔 수 있어요(낸 돈의 60%).
      몬스터가 길 끝까지 가면 생명이 줄어요(보스는 5). 생명 20이 다 없어지면 실패, 15웨이브를 막으면 승리예요.</p>
      <h3>웨이브</h3>
      <p>첫 웨이브는 <b>웨이브 시작</b>을 눌러야 와요. 그다음부터는 12초 뒤에 저절로 오고, 일찍 부르면 남은 시간만큼 돈을 더 받아요. 마지막 15웨이브에는 보스가 나와요.</p>
      <h3>수비대</h3>
      <ul>${TOWERS.map((T) => `<li><b>${T.name}</b> (${T.cost}골드) — ${T.desc}</li>`).join('')}</ul>
      <h3>몬스터</h3>
      <ul><li><b>슬라임</b> 보통</li><li><b>박쥐</b> 빠름</li><li><b>돌골렘</b> 느리지만 튼튼하고 갑옷이 있음 (약한 공격은 덜 아픔)</li><li><b>유령</b> 얼음이 안 통함</li><li><b>대왕 슬라임</b> 마지막 보스</li></ul>
      <h3>조작</h3>
      <p>PC: 숫자 <kbd>1</kbd>~<kbd>5</kbd> 수비대 고르기, <kbd>Space</kbd> 웨이브 시작, <kbd>F</kbd> 빠르게, <kbd>Esc</kbd> 취소/일시정지.</p>
      <h3>별</h3>
      <p>생명이 18 이상 남으면 별 3개, 10 이상이면 2개, 그 밖엔 1개.</p>
    </div>
    <button class="btn block" data-act="back">돌아가기</button>`);
  bind({ back });
}

function pauseScreen() {
  if (app.mode !== 'play') return;
  app.mode = 'pause';
  show(`<div class="head"><h2>잠깐 멈춤</h2></div>
    <div class="btns col">
      <button class="btn primary block" data-act="resume">계속하기</button>
      <button class="btn block" data-act="help">하는 방법</button>
      <button class="btn block" data-act="retry">처음부터 다시</button>
      <button class="btn block danger" data-act="quit">지도 고르기로</button>
    </div>`, 'narrow');
  bind({ resume, help: () => helpScreen(() => { app.mode = 'play'; pauseScreen(); }), retry: () => startGame(app.G.stage), quit: stageScreen });
}
function resume() { app.mode = 'play'; hide(); setBar(true); }

function resultScreen() {
  const G = app.G;
  app.mode = 'result';
  setBar(false);
  let st = 0;
  if (G.win) {
    st = starsFor(G.lives);
    app.save.stars[G.stage] = Math.max(app.save.stars[G.stage] || 0, st);
    persist();
  }
  const next = G.stage + 1 < STAGES.length;
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <h1>${G.win ? '<em>지켜냈어요!</em>' : '뚫렸어요…'}</h1>
    ${G.win ? `<div class="big gold">${starStr(st)}</div>` : `<p class="lead">${G.wave}웨이브까지 버텼어요.</p>`}
    <div class="stats"><div><b>${G.lives}</b><span>남은 생명</span></div><div><b>${G.kills}</b><span>물리친 몬스터</span></div><div><b>${G.towers.length}</b><span>수비대</span></div></div>
    <div class="btns col">
      ${G.win && next ? '<button class="btn primary block" data-act="next">다음 지도</button>' : ''}
      <button class="btn ${G.win && next ? '' : 'primary '}block" data-act="retry">다시 하기</button>
      <button class="btn block" data-act="stages">지도 고르기</button>
    </div></div>`, 'narrow');
  paint($('pv'), 200, 110, (x) => [0, 2, 4].forEach((k, i) => drawChibi(x, TOWERS[k].pal, 50 + i * 50, 104, 84, { t: i, happy: G.win, lose: !G.win, arms: G.win ? 'up' : 'down' })));
  bind({ next: () => startGame(G.stage + 1), retry: () => startGame(G.stage), stages: stageScreen });
}

function startGame(i) {
  hide();
  app.G = newGame(i);
  app.mode = 'play';
  app.sel = null; app.tsel = null; app.speed = 1;
  setBar(true);
  refreshBar();
}

// ───────────── 아래 막대 ─────────────
function setBar(on) {
  $('bar').hidden = !on;
  $('pauseBtn').hidden = !on;
  if (!on) $('info').hidden = true;
}
function makeBar() {
  $('towers').innerHTML = TOWERS.map((T, i) => `<button class="tw" data-i="${i}" title="${T.name} (${T.key})"><canvas></canvas><span>${T.cost}</span></button>`).join('');
  document.querySelectorAll('.tw').forEach((b) => {
    const T = TOWERS[+b.dataset.i];
    paint(b.querySelector('canvas'), 40, 40, (x) => drawBust(x, T.pal, 20, 24, 30, { time: 0.5 }));
    b.addEventListener('click', () => selectType(+b.dataset.i));
  });
  $('waveBtn').addEventListener('click', callWave);
  $('speedBtn').addEventListener('click', toggleSpeed);
  $('pauseBtn').addEventListener('click', pauseScreen);
  $('info').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b || !app.tsel) return;
    const G = app.G, t = app.tsel;
    if (b.dataset.act === 'up') { if (upgrade(G, t)) { sfx.up(); } else toast('골드가 모자라요'); }
    if (b.dataset.act === 'sell') { sell(G, t); sfx.coin(); app.tsel = null; }
    if (b.dataset.act === 'close') app.tsel = null;
    refreshBar();
  });
}
function selectType(i) {
  app.sel = app.sel === i ? null : i;
  app.tsel = null;
  if (app.sel != null && app.G.gold < TOWERS[i].cost) toast('골드가 모자라요');
  refreshBar();
}
function callWave() { const G = app.G; if (G && startWave(G)) { beep(440, 0.12, { type: 'triangle' }); refreshBar(); } }
function toggleSpeed() { app.speed = app.speed === 1 ? 2 : 1; refreshBar(); }

let lastBar = '';
function refreshBar() {
  const G = app.G; if (!G) return;
  document.querySelectorAll('.tw').forEach((b) => {
    const i = +b.dataset.i;
    b.classList.toggle('on', app.sel === i);
    b.classList.toggle('poor', G.gold < TOWERS[i].cost);
  });
  const wb = $('waveBtn');
  wb.disabled = G.waveOn || G.wave >= WAVES;
  wb.textContent = G.waveOn ? `${G.wave}웨이브 중` : G.wave === 0 ? '웨이브 시작' : `다음 ▶ ${Math.ceil(Math.max(0, G.nextT))}`;
  $('speedBtn').textContent = '×' + app.speed;
  const info = $('info'), t = app.tsel;
  if (!t) { info.hidden = true; lastBar = ''; return; }
  const T = TOWERS[t.type], s = towerStats(t), uc = upCost(t);
  const html = `<div class="ih"><b>${T.name}</b><span class="gold">${'★'.repeat(t.lv + 1)}</span><button class="x" data-act="close" aria-label="닫기">✕</button></div>
    <p class="muted">공격 ${Math.round(s.dmg)} · 사거리 ${s.range.toFixed(1)} · 초당 ${s.rate.toFixed(1)}회 · 물리침 ${t.kills || 0}</p>
    <div class="btns two"><button class="btn small primary" data-act="up" ${uc == null || G.gold < uc ? 'disabled' : ''}>${uc == null ? '최대 강화' : '강화 ' + uc + '골드'}</button>
    <button class="btn small" data-act="sell">팔기 +${sellValue(t)}</button></div>`;
  if (html !== lastBar) { info.innerHTML = html; lastBar = html; }
  info.hidden = false;
}

// ───────────── 입력 ─────────────
cvs.cv.addEventListener('pointerdown', (e) => {
  if (app.mode !== 'play') return;
  const G = app.G;
  const [c, r] = toCell(e.clientX, e.clientY);
  if (c < 0 || r < 0 || c >= COLS || r >= ROWS) { app.sel = null; app.tsel = null; refreshBar(); return; }
  const tw = towerAt(G, c, r);
  if (tw) { app.tsel = tw; app.sel = null; sfx.click(); refreshBar(); return; }
  if (app.sel != null) {
    if (!cellFree(G, c, r)) { toast('여기엔 세울 수 없어요'); return; }
    if (G.gold < TOWERS[app.sel].cost) { toast('골드가 모자라요'); return; }
    build(G, app.sel, c, r);
    sfx.pop();
    if (G.gold < TOWERS[app.sel].cost) app.sel = null;
    refreshBar();
    return;
  }
  app.tsel = null; refreshBar();
});
cvs.cv.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') app.hover = toCell(e.clientX, e.clientY); });
cvs.cv.addEventListener('pointerleave', () => { app.hover = null; });
window.addEventListener('keydown', (e) => {
  if (app.mode === 'pause' && e.key === 'Escape') { resume(); return; }
  if (app.mode !== 'play') return;
  const i = TOWERS.findIndex((T) => T.key === e.key);
  if (i >= 0) { selectType(i); return; }
  if (e.code === 'Space') { e.preventDefault(); callWave(); }
  if (e.key === 'f' || e.key === 'F') toggleSpeed();
  if (e.key === 'Escape') { if (app.sel != null || app.tsel) { app.sel = null; app.tsel = null; refreshBar(); } else pauseScreen(); }
});
window.addEventListener('blur', () => { if (app.mode === 'play') pauseScreen(); });
window.syasiLeaveGuard = () => (app.mode === 'play' || app.mode === 'pause') ? '수비 중이에요. 나가면 이번 판은 사라져요. 나갈까요?' : '';

// ───────────── 그리기 ─────────────
function drawMap(G, t) {
  const L = app.L, cs = L.cs;
  ctx.fillStyle = '#151027';
  ctx.fillRect(L.ox - 6, L.oy - 6, L.cols * cs + 12, L.rows * cs + 12);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const [x, y] = toScreen(c, r), k = r * COLS + c;
    if (G.P.cells.has(k)) { ctx.fillStyle = '#4a3d6a'; ctx.fillRect(x, y, cs, cs); ctx.fillStyle = 'rgba(255,255,255,.04)'; ctx.fillRect(x + 2, y + 2, cs - 4, cs - 4); }
    else { ctx.fillStyle = (r + c) % 2 ? '#25304a' : '#283550'; ctx.fillRect(x, y, cs, cs); }
  }
  // 장식
  for (const [k, kind] of G.decor) {
    const [x, y] = toScreen(k % COLS + 0.5, Math.floor(k / COLS) + 0.5);
    if (kind === 'tree') {
      ctx.fillStyle = '#3a2a22'; ctx.fillRect(x - cs * 0.06, y, cs * 0.12, cs * 0.3);
      ctx.fillStyle = '#2f6a55'; ctx.beginPath(); ctx.arc(x, y - cs * 0.05, cs * 0.32, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3d8268'; ctx.beginPath(); ctx.arc(x - cs * 0.08, y - cs * 0.12, cs * 0.18, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#5a5470'; ctx.beginPath(); ctx.ellipse(x, y + cs * 0.1, cs * 0.3, cs * 0.22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.ellipse(x - cs * 0.08, y, cs * 0.1, cs * 0.06, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // 입구와 출구
  const w = G.P.way;
  const [ix, iy] = toScreen(Math.max(0.5, Math.min(COLS - 0.5, w[0].x)), Math.max(0.5, Math.min(ROWS - 0.5, w[0].y)));
  ctx.fillStyle = `rgba(180,90,255,${0.35 + 0.15 * Math.sin(t * 4)})`; ctx.beginPath(); ctx.arc(ix, iy, cs * 0.45, 0, Math.PI * 2); ctx.fill();
  const lw = w[w.length - 1];
  const [ex, ey] = toScreen(Math.max(0.5, Math.min(COLS - 0.5, lw.x)), Math.max(0.5, Math.min(ROWS - 0.5, lw.y)));
  ctx.fillStyle = '#ff9fc0'; ctx.fillRect(ex - 1.5, ey - cs * 0.4, 3, cs * 0.7);
  ctx.beginPath(); ctx.moveTo(ex + 1.5, ey - cs * 0.4); ctx.lineTo(ex + cs * 0.35, ey - cs * 0.28); ctx.lineTo(ex + 1.5, ey - cs * 0.16); ctx.fill();
}

function drawEnemy(e, t) {
  const cs = app.L.cs, E = ENEMIES[e.type];
  const [x, y0] = toScreen(e.x, e.y);
  const r = E.r * cs, y = y0 + Math.sin(t * 6 + e.wob) * cs * 0.03;
  ctx.save();
  if (e.hitT > 0) ctx.globalAlpha = 0.75;
  switch (e.type) {
    case 'slime': case 'boss': {
      const sq = 1 + Math.sin(t * 7 + e.wob) * 0.08;
      ctx.fillStyle = e.type === 'boss' ? '#a050d8' : '#6fd08a';
      ctx.beginPath(); ctx.ellipse(x, y + r * 0.2, r * sq, r * 0.85 / sq, 0, Math.PI, 0); ctx.lineTo(x + r * sq, y + r * 0.45); ctx.lineTo(x - r * sq, y + r * 0.45); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.25, r * 0.18, r * 0.1, -0.5, 0, Math.PI * 2); ctx.fill();
      if (e.type === 'boss') { ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.moveTo(x - r * 0.4, y - r * 0.55); ctx.lineTo(x - r * 0.45, y - r * 0.95); ctx.lineTo(x - r * 0.15, y - r * 0.7); ctx.lineTo(x, y - r * 1.05); ctx.lineTo(x + r * 0.15, y - r * 0.7); ctx.lineTo(x + r * 0.45, y - r * 0.95); ctx.lineTo(x + r * 0.4, y - r * 0.55); ctx.fill(); }
      break;
    }
    case 'bat': {
      const f = Math.sin(t * 18 + e.wob) * 0.5;
      ctx.fillStyle = '#8a6ad8';
      for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sd * r * 1.6, y - r * (0.8 + f), x + sd * r * 1.8, y + r * 0.2); ctx.quadraticCurveTo(x + sd * r, y + r * 0.1, x, y + r * 0.3); ctx.fill(); }
      ctx.fillStyle = '#5a3aa8'; ctx.beginPath(); ctx.arc(x, y, r * 0.6, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'golem':
      ctx.fillStyle = '#8a8ea0'; rr(ctx, x - r, y - r * 0.9, r * 2, r * 1.6, r * 0.3); ctx.fill();
      ctx.fillStyle = '#6a6e80'; ctx.fillRect(x - r * 0.9, y - r * 0.1, r * 1.8, r * 0.15);
      ctx.fillStyle = '#5ad8ff'; ctx.fillRect(x - r * 0.5, y - r * 0.45, r * 0.25, r * 0.2); ctx.fillRect(x + r * 0.25, y - r * 0.45, r * 0.25, r * 0.2);
      break;
    case 'ghost': {
      ctx.globalAlpha *= 0.85;
      ctx.fillStyle = '#e8ecff';
      ctx.beginPath(); ctx.arc(x, y - r * 0.2, r, Math.PI, 0);
      for (let k = 0; k <= 4; k++) ctx.lineTo(x + r - k * r / 2, y + r * 0.6 + (k % 2 ? -r * 0.2 : 0) + Math.sin(t * 8 + k) * r * 0.06);
      ctx.fill();
      break;
    }
  }
  // 눈
  if (e.type !== 'golem') {
    ctx.fillStyle = e.type === 'ghost' ? '#3a2a5a' : '#1a1430';
    ctx.beginPath(); ctx.arc(x - r * 0.28, y - r * 0.1, r * 0.11, 0, Math.PI * 2); ctx.arc(x + r * 0.28, y - r * 0.1, r * 0.11, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  if (e.slowT > 0) { ctx.strokeStyle = 'rgba(150,210,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r * 1.15, 0, Math.PI * 2); ctx.stroke(); }
  if (e.burnT > 0) { ctx.fillStyle = 'rgba(255,140,60,.7)'; ctx.beginPath(); ctx.arc(x + r * 0.5, y - r * 0.7 - Math.sin(t * 12) * 2, r * 0.18, 0, Math.PI * 2); ctx.fill(); }
  // 체력
  if (e.hp < e.maxhp) {
    const w = Math.max(cs * 0.6, r * 2), hy = y - r - 7;
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(x - w / 2, hy, w, 4);
    ctx.fillStyle = e.hp / e.maxhp < 0.35 ? '#ff7b8a' : '#6fdc8c'; ctx.fillRect(x - w / 2, hy, w * Math.max(0, e.hp / e.maxhp), 4);
  }
}

function drawTower(tw, t) {
  const cs = app.L.cs, T = TOWERS[tw.type];
  const [x, y] = toScreen(tw.c + 0.5, tw.r + 0.5);
  ctx.fillStyle = '#3f3466'; ctx.beginPath(); ctx.ellipse(x, y + cs * 0.3, cs * 0.38, cs * 0.15, 0, 0, Math.PI * 2); ctx.fill();
  drawChibi(ctx, T.pal, x, y + cs * 0.32, cs * 0.95, { t: t + tw.id, flip: tw.face < 0, arms: tw.anim > 0 ? 'up' : 'down', happy: tw.anim > 0 });
  // 무기 표시
  ctx.fillStyle = '#ffd27a'; ctx.font = `800 ${Math.max(9, cs * 0.2)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('★'.repeat(tw.lv + 1), x, y + cs * 0.44);
}

function drawShots(G) {
  const cs = app.L.cs;
  for (const s of G.shots) {
    const [x, y] = toScreen(s.x, s.y);
    if (s.kind === 'arrow') {
      const [tx, ty] = toScreen(s.tx, s.ty), a = Math.atan2(ty - y, tx - x);
      ctx.strokeStyle = '#ffe9b0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * cs * 0.25, y - Math.sin(a) * cs * 0.25); ctx.lineTo(x, y); ctx.stroke();
    } else if (s.kind === 'ice') {
      ctx.fillStyle = '#9fd8ff'; ctx.beginPath(); ctx.arc(x, y, cs * 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 1, y - 1, cs * 0.04, 0, Math.PI * 2); ctx.fill();
    } else if (s.kind === 'fire') {
      ctx.fillStyle = '#ff7a3a'; ctx.beginPath(); ctx.arc(x, y, cs * 0.14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.arc(x, y, cs * 0.07, 0, Math.PI * 2); ctx.fill();
    } else if (s.kind === 'snipe') {
      const [tx, ty] = toScreen(s.tx, s.ty), a = Math.atan2(ty - y, tx - x);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * cs * 0.6, y - Math.sin(a) * cs * 0.6); ctx.lineTo(x, y); ctx.stroke();
    }
  }
}

function drawFx(G) {
  const cs = app.L.cs;
  for (const f of G.fx) {
    const k = f.t / f.life, [x, y] = toScreen(f.x, f.y);
    ctx.globalAlpha = 1 - k;
    if (f.kind === 'ring') { ctx.strokeStyle = f.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, (f.r || 0.6) * cs * (0.4 + k * 0.6), 0, Math.PI * 2); ctx.stroke(); }
    else if (f.kind === 'boom') { ctx.fillStyle = f.color; ctx.beginPath(); ctx.arc(x, y, f.r * cs * (0.5 + k * 0.5), 0, Math.PI * 2); ctx.fill(); }
    else if (f.kind === 'pop') { ctx.fillStyle = f.color; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ctx.beginPath(); ctx.arc(x + Math.cos(a) * cs * 0.5 * k, y + Math.sin(a) * cs * 0.5 * k, cs * 0.07, 0, Math.PI * 2); ctx.fill(); } }
    else if (f.kind === 'spark') { ctx.fillStyle = f.color; ctx.beginPath(); ctx.arc(x, y, cs * 0.2 * (1 - k), 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  for (const tx of G.texts) {
    const [x, y] = toScreen(tx.x, tx.y);
    ctx.globalAlpha = Math.min(1, (1 - tx.t / tx.life) * 2);
    label(ctx, tx.text, x, y, { size: tx.big ? 24 : 14, color: tx.color });
  }
  ctx.globalAlpha = 1;
}

function drawRange(c, r, range, ok) {
  const cs = app.L.cs, [x, y] = toScreen(c + 0.5, r + 0.5);
  ctx.fillStyle = ok ? 'rgba(255,159,192,.12)' : 'rgba(255,90,90,.12)';
  ctx.strokeStyle = ok ? 'rgba(255,159,192,.7)' : 'rgba(255,90,90,.7)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, range * cs, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}

function drawHud(G) {
  const W = cvs.W;
  const items = [['💰', G.gold], ['❤', G.lives], ['웨이브', G.wave + '/' + WAVES]];
  ctx.font = `800 15px ${FONT}`;
  const parts = items.map(([a, b]) => a + ' ' + b);
  const txt = parts.join('   ');
  const hy = app.L.hudY;
  label(ctx, txt, W / 2, hy, { size: 15, color: '#fff' });
  if (!G.waveOn && G.nextT > 0) label(ctx, `다음 웨이브까지 ${Math.ceil(G.nextT)}초`, W / 2, hy + 18, { size: 12, color: C.muted, lw: 3 });
}

function frame(dt) {
  app.time += dt;
  cvs.begin();
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, cvs.W, cvs.H);
  const G = app.G;
  if (!G || app.mode === 'title' || app.mode === 'stages') {
    // 배경: 별
    for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(255,246,216,${0.3 + 0.3 * Math.sin(app.time + i)})`; ctx.fillRect((i * 137) % cvs.W, (i * 89) % cvs.H, 2, 2); }
    return;
  }
  if (app.mode === 'play') {
    const n = app.speed;
    for (let k = 0; k < n; k++) {
      const ev = step(G, dt);
      for (const e of ev) {
        if (e === 'kill') sfx.pop(); else if (e === 'leak') sfx.hurt(); else if (e === 'boss') sfx.boom(); else if (e === 'bossdie') sfx.boom();
        else if (e === 'clear') sfx.up(); else if (e === 'win') sfx.win(); else if (e === 'lose') sfx.lose();
        else if (e === 'arrow' && Math.random() < 0.3) beep(1200, 0.03, { type: 'triangle', vol: 0.05 });
      }
    }
    if (app.tsel && !G.towers.includes(app.tsel)) app.tsel = null;
    if (G.over) { app.overT = (app.overT || 0) + dt; if (app.overT > 1.2) { app.overT = 0; resultScreen(); } }
    app.barT = (app.barT || 0) + dt;
    if (app.barT > 0.2) { app.barT = 0; refreshBar(); }
  }
  drawMap(G, app.time);
  // 사거리 미리보기
  if (app.tsel) drawRange(app.tsel.c, app.tsel.r, towerStats(app.tsel).range, true);
  else if (app.sel != null && app.hover) {
    const [c, r] = app.hover;
    if (c >= 0 && r >= 0 && c < COLS && r < ROWS) drawRange(c, r, TOWERS[app.sel].range, cellFree(G, c, r) && G.gold >= TOWERS[app.sel].cost);
  }
  // 세울 수 있는 칸 표시
  if (app.sel != null) {
    const cs = app.L.cs;
    ctx.fillStyle = 'rgba(255,255,255,.06)';
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (cellFree(G, c, r)) { const [x, y] = toScreen(c, r); ctx.fillRect(x + 3, y + 3, cs - 6, cs - 6); }
  }
  // 위에서 아래 순서로 (겹침)
  const things = [...G.towers.map((t) => ({ y: toScreen(t.c + 0.5, t.r + 0.5)[1], f: () => drawTower(t, app.time) })), ...G.enemies.map((e) => ({ y: toScreen(e.x, e.y)[1], f: () => drawEnemy(e, app.time) }))];
  things.sort((a, b) => a.y - b.y).forEach((o) => o.f());
  drawShots(G);
  drawFx(G);
  drawHud(G);
}

makeBar();
titleScreen();
loop(frame);
