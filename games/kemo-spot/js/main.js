// 토토의 다른 그림 찾기: 화면, 입력, 그리기, 저장
import { makeLevel, hitDiff, starsFor, THEMES, PER_THEME, LEVEL_COUNT, PW, PH } from './game.js';
import { drawScene } from './draw.js';
import { drawChibi, PALETTES, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, canvas, paint, load, save, loop, label, C } from '../../../assets/kemo/ui.js';
import { sfx, beep } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_spot_save_v1', BEST_KEY = 'kemo_spot_best';
const HINT_COST = 10, MISS_COST = 5;
const $ = (id) => document.getElementById(id);
const app = { mode: 'title', lv: null, found: new Set(), left: 0, hints: 0, misses: 0, marks: [], fx: [], hint: null, L: null, save: load(SAVE_KEY, { lv: {} }) };
window.__spot = app;
const cvs = canvas('cv', layout), ctx = cvs.ctx;

const cleared = () => Object.keys(app.save.lv).length;
const totalStars = () => Object.values(app.save.lv).reduce((a, v) => a + v, 0);
const unlocked = (i) => i === 0 || app.save.lv[i - 1] != null || app.save.lv[i] != null;
const starStr = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
function persist() { save(SAVE_KEY, app.save); save(BEST_KEY, cleared()); }

// 그림 두 장의 자리: 가로 화면은 나란히, 세로 화면은 위아래로
function layout(Wd, H) {
  const top = 54, bot = 76, gap = 10;
  const side = Wd > H * 1.05;
  let w;
  if (side) w = Math.min((Wd - 24 - gap) / 2, (H - top - bot) * PW / PH);
  else w = Math.min(Wd - 16, ((H - top - bot - gap) / 2) * PW / PH);
  w = Math.floor(w); const h = Math.floor(w * PH / PW), sc = w / PW;
  if (side) { const x0 = Math.round((Wd - 2 * w - gap) / 2), y0 = Math.round(top + (H - top - bot - h) / 2); app.L = { w, h, sc, pics: [[x0, y0], [x0 + w + gap, y0]] }; }
  else { const x0 = Math.round((Wd - w) / 2), y0 = Math.round(top + (H - top - bot - 2 * h - gap) / 2); app.L = { w, h, sc, pics: [[x0, y0], [x0, y0 + h + gap]] }; }
}

// ───────────── 창 ─────────────
function titleScreen() {
  app.mode = 'title'; setPlayUI(false);
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">토토의</div>
    <h1>다른 그림 <em>찾기</em></h1>
    <p class="lead">토토가 그린 그림 두 장, 어딘가가 조금씩 달라요.<br>시간 안에 다른 곳을 모두 찾아 주세요!</p>
    <div class="stats"><div><b>${cleared()}/${LEVEL_COUNT}</b><span>성공한 판</span></div><div><b>${totalStars()}</b><span>모은 별</span></div><div><b>${THEMES.length}곳</b><span>장소</span></div></div>
    <div class="btns col">
      <button class="btn primary block" data-act="cont">${cleared() ? '이어 하기' : '시작하기'}</button>
      <button class="btn block" data-act="pick">판 고르기</button>
      <button class="btn block" data-act="help">하는 방법</button>
    </div></div>`, 'narrow');
  paint($('pv'), 220, 100, (x) => { drawChibi(x, PALETTES.rabbit, 110, 96, 88, { t: 1, arms: 'up', happy: true }); });
  bind({ cont: () => start(nextLevel()), pick: pickScreen, help: () => helpScreen(titleScreen) });
}
function nextLevel() { for (let i = 0; i < LEVEL_COUNT; i++) if (app.save.lv[i] == null) return i; return LEVEL_COUNT - 1; }
function pickScreen() {
  app.mode = 'menu'; setPlayUI(false);
  show(`<div class="head"><h2>판 고르기</h2><button class="x" data-act="back" aria-label="뒤로">✕</button></div>
    ${THEMES.map((th, ti) => `<h3 class="th">${th.name}</h3><div class="grid lvs">${Array.from({ length: PER_THEME }, (_, k) => {
      const i = ti * PER_THEME + k, st = app.save.lv[i], open = unlocked(i);
      return `<button class="tile lv" data-act="go" data-i="${i}" ${open ? '' : 'disabled'}>${open ? i + 1 : '🔒'}<small>${st != null ? starStr(st) : '&nbsp;'}</small></button>`; }).join('')}</div>`).join('')}
    <p class="muted" style="font-size:13px;margin:10px 0 0">앞 판을 성공하면 다음 판이 열려요.</p>`, 'narrow');
  bind({ back: titleScreen, go: (b) => start(+b.dataset.i) });
}
function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>찾기</h3>
      <p>두 그림에서 다른 곳을 찾으면 <b>어느 그림이든</b> 그 자리를 톡 눌러요. 색이 바뀐 것, 없어진 것, 커지거나 작아진 것, 방향이 뒤집힌 것이 있어요.</p>
      <h3>시간</h3>
      <p>엉뚱한 곳을 누르면 ${MISS_COST}초가 줄어요. 시간이 다 되면 실패예요.</p>
      <h3>힌트</h3>
      <p>막히면 💡 힌트를 눌러요. 다른 곳 하나가 반짝이지만 ${HINT_COST}초가 줄고, 별은 ★★까지만 받아요.</p>
      <h3>별</h3>
      <p>시간이 많이 남을수록 별이 많아요.</p>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}
function pauseScreen() {
  app.mode = 'pause';
  show(`<div class="title"><h1>${app.lv.i + 1}번 그림</h1><p class="lead">찾은 곳 ${app.found.size}/${app.lv.diffs.length} · 남은 시간 ${Math.ceil(app.left)}초<br>쉬는 동안 그림은 가려 둘게요.</p>
    <div class="btns col"><button class="btn primary block" data-act="resume">계속하기</button>
    <button class="btn block" data-act="restart">처음부터</button>
    <button class="btn block" data-act="pick">판 고르기</button>
    <button class="btn block" data-act="help">하는 방법</button></div></div>`, 'narrow');
  bind({ resume, restart: () => start(app.lv.i), pick: pickScreen, help: () => helpScreen(pauseScreen) });
}
function resume() { hide(); app.mode = 'play'; setPlayUI(true); }
function resultScreen(win) {
  app.mode = 'result'; setPlayUI(false);
  const i = app.lv.i;
  let st = 0, old = app.save.lv[i];
  if (win) { st = starsFor(app.left, app.lv.limit, app.hints, app.misses); if (old == null || st > old) app.save.lv[i] = st; persist(); }
  const last = i === LEVEL_COUNT - 1;
  show(`<div class="title"><canvas id="pv"></canvas>
    <h1>${win ? `${i + 1}번 그림 <em>다 찾았다!</em>` : '시간이 <em>다 됐어요</em>'}</h1>
    ${win ? `<p class="gain">${starStr(st)}</p>` : ''}
    <p class="lead">${win ? `남은 시간 ${Math.ceil(app.left)}초 · 헛짚기 ${app.misses}번${app.hints ? ` · 힌트 ${app.hints}번` : ''}${old != null && st > old ? '<br><span class="gold">기록 갱신!</span>' : ''}`
      : `찾은 곳 ${app.found.size}/${app.lv.diffs.length}. 못 찾은 곳은 그림에 표시해 둘게요.`}</p>
    <div class="btns col">${win && !last ? '<button class="btn primary block" data-act="next">다음 그림</button>' : ''}
    ${win ? '' : '<button class="btn block" data-act="look">그림 다시 보기</button>'}
    <button class="btn ${win ? '' : 'primary '}block" data-act="again">다시 하기</button><button class="btn block" data-act="pick">판 고르기</button></div></div>`, 'narrow');
  paint($('pv'), 220, 100, (x) => drawChibi(x, PALETTES.rabbit, 110, 96, 88, { t: 2, arms: win ? 'up' : 'down', happy: win, lose: !win }));
  bind({ next: () => start(i + 1), again: () => start(i), pick: pickScreen, look: () => { hide(); app.mode = 'look'; $('pauseBtn').hidden = false; } });
}

// ───────────── 진행 ─────────────
function start(i) {
  app.lv = makeLevel(i); app.found = new Set(); app.left = app.lv.limit; app.hints = 0; app.misses = 0; app.marks = []; app.fx = []; app.hint = null;
  layout(cvs.W, cvs.H); hide(); app.mode = 'play'; setPlayUI(true); info();
}
function setPlayUI(on) { $('bar').hidden = !on; $('pauseBtn').hidden = !on; }
function info() {
  $('info').innerHTML = `<span>${app.lv.th.name}</span><span>찾은 곳 <b>${app.found.size}</b>/${app.lv.diffs.length}</span><span class="${app.left < 10 ? 'warn' : ''}">⏱ <b>${Math.ceil(app.left)}</b>초</span>`;
}
function useHint() {
  if (app.mode !== 'play') return;
  const k = app.lv.diffs.findIndex((_, j) => !app.found.has(j));
  if (k < 0) return;
  app.hints++; app.left = Math.max(0, app.left - HINT_COST); app.hint = { k, t: 2.4 }; sfx.pop(); info();
}
$('hintBtn').onclick = useHint;
$('pauseBtn').onclick = () => { if (app.mode === 'play') pauseScreen(); else if (app.mode === 'look') resultScreen(false); };

cvs.cv.addEventListener('pointerdown', (e) => {
  if (app.mode !== 'play' || !app.L) return;
  const { w, h, sc, pics } = app.L;
  let lx = null, ly = null;
  for (const [px, py] of pics) if (e.clientX >= px && e.clientX < px + w && e.clientY >= py && e.clientY < py + h) { lx = (e.clientX - px) / sc; ly = (e.clientY - py) / sc; }
  if (lx == null) return;
  const k = hitDiff(app.lv, lx, ly, app.found);
  if (k >= 0) {
    app.found.add(k); sfx.coin();
    if (app.hint && app.hint.k === k) app.hint = null;
    app.fx.push({ x: app.lv.diffs[k].x, y: app.lv.diffs[k].y, t: 0, ok: true });
    if (app.found.size === app.lv.diffs.length) { app.mode = 'done'; setTimeout(() => { sfx.win(); resultScreen(true); }, 700); }
  } else {
    app.misses++; app.left = Math.max(0, app.left - MISS_COST); sfx.hurt();
    app.fx.push({ x: lx, y: ly, t: 0, ok: false });
  }
  info();
});

// ───────────── 그리기 ─────────────
function draw(t, dt) {
  cvs.begin();
  ctx.fillStyle = '#1a1430'; ctx.fillRect(0, 0, cvs.W, cvs.H);
  const lv = app.lv, L = app.L;
  if (!lv || !L || app.mode === 'title' || app.mode === 'menu' || app.mode === 'pause') return;
  if (app.mode === 'play') {
    app.left -= dt;
    if (app.left <= 0) { app.left = 0; app.mode = 'done'; sfx.lose(); setTimeout(() => resultScreen(false), 500); }
    if (Math.floor(app.left + dt) !== Math.floor(app.left)) info();
  }
  if (app.hint) { app.hint.t -= dt; if (app.hint.t <= 0) app.hint = null; }
  L.pics.forEach(([px, py], side) => {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.3)'; rr(ctx, px - 3, py - 1, L.w + 6, L.h + 6, 12); ctx.fill();
    rr(ctx, px, py, L.w, L.h, 10); ctx.clip();
    ctx.translate(px, py); ctx.scale(L.sc, L.sc);
    drawScene(ctx, lv.th, side ? lv.B : lv.A, t);
    // 찾은 곳 동그라미
    const showAll = app.mode === 'look' || (app.mode === 'result');
    lv.diffs.forEach((d, k) => {
      const f = app.found.has(k);
      if (!f && !showAll) return;
      ctx.strokeStyle = f ? '#ff4f8a' : '#ffd27a'; ctx.lineWidth = 3.5 / L.sc * 1.2; ctx.setLineDash(f ? [] : [6, 5]);
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    });
    if (app.hint) { const d = lv.diffs[app.hint.k]; ctx.fillStyle = `rgba(255,210,122,${0.25 + 0.2 * Math.sin(t * 10)})`; ctx.beginPath(); ctx.arc(d.x, d.y, d.r + 10, 0, Math.PI * 2); ctx.fill(); }
    for (const f of app.fx) {
      const a = 1 - f.t;
      if (f.ok) { ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, 20 + f.t * 30, 0, Math.PI * 2); ctx.stroke(); }
      else { ctx.strokeStyle = `rgba(255,90,110,${a})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(f.x - 10, f.y - 10); ctx.lineTo(f.x + 10, f.y + 10); ctx.moveTo(f.x + 10, f.y - 10); ctx.lineTo(f.x - 10, f.y + 10); ctx.stroke(); }
    }
    ctx.restore();
  });
  for (const f of app.fx) f.t += dt * 1.6;
  app.fx = app.fx.filter((f) => f.t < 1);
}

loop((dt, t) => draw(t, dt));
window.syasiLeaveGuard = () => (app.mode === 'play' && app.found.size > 0) ? '그림을 찾는 중이에요. 나가면 이 판은 처음부터 다시 해야 해요. 나갈까요?' : '';
app.start = start;
titleScreen();
