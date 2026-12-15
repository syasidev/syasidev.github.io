// 모모의 도시락 채우기: 화면, 입력, 그리기, 저장
import { makeLevel, occupancy, fits, full, rot, dims, starsFor, FOODS, LEVEL_COUNT } from './game.js';
import { drawChibi, PALETTES, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, canvas, paint, load, save, loop, label, C } from '../../../assets/kemo/ui.js';
import { sfx, beep, noise } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_dosirak_save_v1', BEST_KEY = 'kemo_dosirak_best';
const $ = (id) => document.getElementById(id);
const MOMO = PALETTES.hamster;
const app = { mode: 'title', i: 0, lv: null, L: null, time: 0, hints: 0, drag: null, slots: [], bounce: {}, save: load(SAVE_KEY, { lv: {} }) };
window.__dosirak = app;

const cvs = canvas('cv', layout);
const ctx = cvs.ctx;
const totalStars = () => Object.values(app.save.lv).reduce((a, v) => a + v, 0);
const unlocked = (i) => i === 0 || app.save.lv[i - 1] != null || app.save.lv[i] != null;
function persist() { save(SAVE_KEY, app.save); save(BEST_KEY, totalStars()); }
const starStr = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
const fmtT = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function layout(Wd, H) {
  const lv = app.lv; if (!lv) { app.L = null; return; }
  const land = Wd > H * 1.15, top = land ? 70 : 118, bot = 76;
  let box, tray;
  if (land) {
    const bw = Wd * 0.58;
    box = { x: 10, y: top, w: bw - 20, h: H - top - bot };
    tray = { x: bw + 10, y: top, w: Wd - bw - 20, h: H - top - bot };
  } else {
    const avail = H - top - bot, bh = avail * 0.52;
    box = { x: 10, y: top, w: Wd - 20, h: bh };
    tray = { x: 10, y: top + bh + 8, w: Wd - 20, h: avail - bh - 8 };
  }
  const cs = Math.floor(Math.min((box.w - 30) / lv.w, (box.h - 30) / lv.h, 84));
  app.L = { cs, ox: Math.round(box.x + (box.w - lv.w * cs) / 2), oy: Math.round(box.y + (box.h - lv.h * cs) / 2), tray, land };
}

// ───────────── 창 ─────────────
function titleScreen() {
  app.mode = 'title'; setPlayUI(false);
  const n = Object.keys(app.save.lv).length;
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">모모의</div>
    <h1>도시락 <em>채우기</em></h1>
    <p class="lead">먹보 햄스터 모모의 소풍 도시락! 반찬 조각을 돌리고 끼워서<br>도시락 통을 빈틈없이 꽉 채워 주세요.</p>
    <div class="stats"><div><b>${n}/${LEVEL_COUNT}</b><span>채운 도시락</span></div><div><b>${totalStars()}</b><span>모은 별</span></div><div><b>${LEVEL_COUNT * 3}</b><span>별 최대</span></div></div>
    <div class="btns col">
      <button class="btn primary block" data-act="cont">${n ? '이어 하기' : '시작하기'}</button>
      <button class="btn block" data-act="pick">판 고르기</button>
      <button class="btn block" data-act="help">하는 방법</button>
    </div></div>`, 'narrow');
  paint($('pv'), 240, 100, (x) => {
    drawChibi(x, MOMO, 60, 96, 84, { t: 1, arms: 'up', happy: true });
    const demo = [[0, 0], [1, 0], [0, 1]];
    drawPiece(x, { shape: demo, food: 0 }, 120, 30, 26); drawPiece(x, { shape: [[0, 0], [0, 1], [1, 1]], food: 1 }, 150, 30, 26); drawPiece(x, { shape: [[0, 0], [1, 0]], food: 3 }, 120, 82, 26);
  });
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
      <h3>담기</h3><p>아래 반찬 조각을 끌어서 도시락 통에 놓아요. 들어갈 수 있으면 초록색 그림자가 보여요.</p>
      <h3>돌리기</h3><p>조각을 <b>톡 누르면</b> 돌아가요. 통에 담긴 조각을 다시 끌어서 옮기거나 빼낼 수도 있어요.</p>
      <h3>칸막이</h3><p>초록 잎 칸막이 자리는 비워 둬요.</p>
      <h3>별</h3><p>빨리 채울수록 별이 많아요. 힌트를 쓰면 15초가 더해져요.</p>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}
function pauseScreen() {
  app.mode = 'pause';
  show(`<div class="title"><h1>${app.i + 1}번 도시락</h1><p class="lead">걸린 시간 ${fmtT(app.time)}</p>
    <div class="btns col"><button class="btn primary block" data-act="resume">계속하기</button>
    <button class="btn block" data-act="restart">처음부터</button>
    <button class="btn block" data-act="pick">판 고르기</button>
    <button class="btn block" data-act="help">하는 방법</button></div></div>`, 'narrow');
  bind({ resume, restart: () => start(app.i), pick: pickScreen, help: () => helpScreen(pauseScreen) });
}
function resume() { hide(); app.mode = 'play'; setPlayUI(true); }
function resultScreen() {
  app.mode = 'result'; setPlayUI(false);
  const lv = app.lv, sec = app.time + app.hints * 15;
  const st = starsFor(sec, lv.par), old = app.save.lv[app.i];
  if (old == null || st > old) app.save.lv[app.i] = st;
  persist();
  const foods = [...new Set(lv.pieces.map((p) => p.food))].map((f) => FOODS[f].emoji + ' ' + FOODS[f].name).join(', ');
  const last = app.i === LEVEL_COUNT - 1;
  const say = ['잘 먹겠습니다!', '냠냠, 최고의 도시락이야!', '이거 다 내 거지?', '배불러… 아니, 아직 들어가!'][app.i % 4];
  show(`<div class="title"><canvas id="pv"></canvas>
    <h1>“${say}”</h1>
    <p class="gain">${starStr(st)}</p>
    <p class="lead">걸린 시간 ${fmtT(sec)}${app.hints ? ` (힌트 ${app.hints}번 포함)` : ''}<br><span class="muted" style="font-size:13px">${foods}</span>${old != null && st > old ? '<br><span class="gold">기록 갱신!</span>' : ''}</p>
    <div class="btns col">${last ? '' : '<button class="btn primary block" data-act="next">다음 도시락</button>'}
    <button class="btn block" data-act="again">다시 하기</button><button class="btn block" data-act="pick">판 고르기</button></div></div>`, 'narrow');
  paint($('pv'), 220, 100, (x) => { drawChibi(x, MOMO, 70, 96, 86, { t: 1, arms: 'up', happy: true }); drawMiniBox(x, 130, 40, 80, 54); });
  bind({ next: () => start(app.i + 1), again: () => start(app.i), pick: pickScreen });
}
function drawMiniBox(x, bx, by, w, h) {
  const lv = app.lv; const cs = Math.min(w / lv.w, h / lv.h);
  x.fillStyle = '#c0392b'; rr(x, bx - 5, by - 5, lv.w * cs + 10, lv.h * cs + 10, 8); x.fill();
  for (const p of lv.pieces) if (p.at) drawPiece(x, p, bx + p.at[0] * cs, by + p.at[1] * cs, cs, true);
}

// ───────────── 진행 ─────────────
function start(i) {
  app.i = i; app.lv = makeLevel(i); app.time = 0; app.hints = 0; app.drag = null; app.bounce = {};
  app.mode = 'play'; layout(cvs.W, cvs.H); hide(); setPlayUI(true); refresh();
}
function setPlayUI(on) { $('bar').hidden = !on; $('pauseBtn').hidden = !on; }
function refresh() {
  const left = app.lv.pieces.filter((p) => !p.at).length;
  $('info').innerHTML = `<span>${app.i + 1}번 도시락</span><span>⏱ <b>${fmtT(app.time)}</b></span><span>남은 반찬 <b>${left}</b></span>`;
}
function checkWin() {
  if (full(app.lv)) { app.mode = 'win'; setPlayUI(false); sfx.win(); setTimeout(resultScreen, 1100); }
}
function hint() {
  if (app.mode !== 'play') return;
  const lv = app.lv;
  // 아직 제자리에 있지 않은 조각 하나를 제자리로
  const p = lv.pieces.find((q) => !(q.at && q.at[0] === q.sol.x && q.at[1] === q.sol.y && JSON.stringify(q.shape) === JSON.stringify(q.sol.shape)));
  if (!p) return;
  p.shape = p.sol.shape; p.at = null;
  // 그 자리를 막는 조각은 빼낸다
  const g = occupancy(lv);
  for (const [dx, dy] of p.shape) { const o = g[p.sol.y + dy][p.sol.x + dx]; if (o >= 0) lv.pieces[o].at = null; }
  p.at = [p.sol.x, p.sol.y]; app.bounce[p.id] = 1;
  app.hints++; sfx.up(); refresh(); checkWin();
}
$('pauseBtn').onclick = () => { if (app.mode === 'play') pauseScreen(); };
$('hintBtn').onclick = hint;
$('resetBtn').onclick = () => { if (app.mode === 'play') { for (const p of app.lv.pieces) p.at = null; refresh(); sfx.click(); } };

// ───────────── 끌기 ─────────────
function trayLayout() {
  const { tray, cs } = app.L;
  const list = app.lv.pieces.filter((p) => !p.at && (!app.drag || app.drag.p !== p));
  // 들어갈 크기 찾기: 줄 단위로 흘려 놓기
  let ts = Math.min(cs * 0.75, 44);
  for (; ts > 10; ts -= 2) {
    let x = 0, y = 0, rowH = 0, ok = true; const out = [];
    for (const p of list) {
      const [w, h] = dims(p.shape), pw = Math.max(w, 2) * ts + 14, ph = Math.max(h, 2) * ts + 14;
      if (x + pw > tray.w) { x = 0; y += rowH; rowH = 0; }
      if (y + ph > tray.h) { ok = false; break; }
      out.push({ p, x: tray.x + x + (pw - w * ts) / 2, y: tray.y + y + (ph - h * ts) / 2, ts, w: pw, h: ph });
      x += pw; rowH = Math.max(rowH, ph);
    }
    if (ok) {
      return out;
    }
  }
  return [];
}
function cellAt(px, py) { const { cs, ox, oy } = app.L; return [Math.floor((px - ox) / cs), Math.floor((py - oy) / cs)]; }
cvs.cv.addEventListener('pointerdown', (e) => {
  if (app.mode !== 'play' || !app.L) return;
  const { cs, ox, oy } = app.L, lv = app.lv;
  const [cx, cy] = cellAt(e.clientX, e.clientY);
  let hit = null;
  if (cx >= 0 && cy >= 0 && cx < lv.w && cy < lv.h) {
    const o = occupancy(lv)[cy][cx];
    if (o >= 0) { const p = lv.pieces[o]; hit = { p, gx: cx - p.at[0], gy: cy - p.at[1], from: 'box', size: cs }; }
  }
  if (!hit) for (const s of app.slots) {
    const [w, h] = dims(s.p.shape), fx = (e.clientX - s.x) / s.ts, fy = (e.clientY - s.y) / s.ts;
    if (fx < -0.3 || fy < -0.3 || fx > w + 0.3 || fy > h + 0.3) continue;
    const c = nearestCell(s.p.shape, fx, fy);
    hit = { p: s.p, gx: c[0], gy: c[1], from: 'tray', size: s.ts }; break;
  }
  if (!hit) return;
  cvs.cv.setPointerCapture(e.pointerId);
  app.drag = { ...hit, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t0: performance.now(), moved: false, at: hit.p.at };
  if (hit.from === 'box') hit.p.at = null;
  beep(600, 0.04, { type: 'sine', vol: 0.08 });
});
function nearestCell(shape, fx, fy) {
  let best = shape[0], bd = 1e9;
  for (const c of shape) { const d = (c[0] + 0.5 - fx) ** 2 + (c[1] + 0.5 - fy) ** 2; if (d < bd) { bd = d; best = c; } }
  return best;
}
cvs.cv.addEventListener('pointermove', (e) => {
  const d = app.drag; if (!d) return;
  d.x = e.clientX; d.y = e.clientY;
  if (Math.hypot(d.x - d.sx, d.y - d.sy) > 8) d.moved = true;
});
function dropTarget(d) {
  const { cs, ox, oy } = app.L;
  // 잡은 칸이 손가락 아래에 오도록 (손가락보다 살짝 위에 보여 줌)
  const lift = d.moved && matchMedia('(pointer: coarse)').matches ? cs * 0.6 : 0;
  const x0 = d.x - (d.gx + 0.5) * cs, y0 = d.y - lift - (d.gy + 0.5) * cs;
  return { gx: Math.round((x0 - ox) / cs), gy: Math.round((y0 - oy) / cs), x0, y0 };
}
cvs.cv.addEventListener('pointerup', (e) => {
  const d = app.drag; if (!d) return; app.drag = null;
  const p = d.p;
  if (!d.moved && performance.now() - d.t0 < 400) {
    // 톡: 돌리기
    const ns = rot(p.shape);
    if (d.from === 'box') {
      // 잡은 칸을 기준으로 돌려 본다
      const ox = d.at[0] + d.gx, oy = d.at[1] + d.gy; // 잡은 칸 위치
      const mx = Math.min(...p.shape.map(([x, y]) => -y));
      const nx = ox - (-d.gy - mx), ny = oy - d.gx;
      p.shape = ns;
      if (fits(app.lv, p, nx, ny)) p.at = [nx, ny];
      else if (fits(app.lv, p, d.at[0], d.at[1])) p.at = d.at;
      else p.at = null;
    } else p.shape = ns;
    app.bounce[p.id] = 1;
    noise(0.04, { freq: 3000, vol: 0.08 });
    refresh(); checkWin(); return;
  }
  const t = dropTarget(d);
  if (fits(app.lv, p, t.gx, t.gy)) {
    p.at = [t.gx, t.gy]; app.bounce[p.id] = 1;
    beep(520, 0.06, { type: 'triangle', vol: 0.12 }); beep(780, 0.08, { type: 'triangle', vol: 0.1, delay: 0.05 });
  } else {
    p.at = null;
    if (d.from === 'box') beep(300, 0.06, { type: 'sine', vol: 0.06 });
  }
  refresh(); checkWin();
});

// ───────────── 그리기 ─────────────
// 반찬 조각: (x,y)는 조각 왼쪽 위, s는 칸 크기
function drawPiece(x, p, px, py, s, flat, alpha = 1) {
  const F = FOODS[p.food], set = new Set(p.shape.map(([a, b]) => a + ',' + b));
  const pad = s * 0.06, r = s * 0.22;
  x.save(); x.globalAlpha = alpha;
  if (!flat) { x.fillStyle = 'rgba(0,0,0,.25)'; for (const [a, b] of p.shape) { rr(x, px + a * s + pad, py + b * s + pad + s * 0.06, s - pad * 2, s - pad * 2, r); x.fill(); } }
  x.fillStyle = F.col;
  for (const [a, b] of p.shape) {
    rr(x, px + a * s + pad, py + b * s + pad, s - pad * 2, s - pad * 2, r); x.fill();
    if (set.has(a + 1 + ',' + b)) x.fillRect(px + a * s + s / 2, py + b * s + pad, s, s - pad * 2);
    if (set.has(a + ',' + (b + 1))) x.fillRect(px + a * s + pad, py + b * s + s / 2, s - pad * 2, s);
    if (set.has(a + 1 + ',' + b) && set.has(a + ',' + (b + 1)) && set.has(a + 1 + ',' + (b + 1))) x.fillRect(px + a * s + s / 2, py + b * s + s / 2, s, s);
  }
  // 무늬
  x.fillStyle = F.dot;
  for (const [a, b] of p.shape) {
    const cx = px + a * s + s / 2, cy = py + b * s + s / 2;
    if (F.id === 'kimbap') { x.fillStyle = '#f4f1ea'; x.beginPath(); x.arc(cx, cy, s * 0.3, 0, Math.PI * 2); x.fill(); x.fillStyle = '#ffd86b'; x.fillRect(cx - s * 0.08, cy - s * 0.08, s * 0.16, s * 0.16); x.fillStyle = '#6fcf7a'; x.fillRect(cx + s * 0.08, cy - s * 0.04, s * 0.1, s * 0.1); x.fillStyle = '#ff8a8a'; x.fillRect(cx - s * 0.18, cy, s * 0.1, s * 0.1); x.fillStyle = F.dot; continue; }
    if (F.id === 'egg') { x.strokeStyle = F.dot; x.lineWidth = Math.max(1, s * 0.05); x.beginPath(); x.arc(cx, cy, s * 0.22, 0, Math.PI * 1.6); x.stroke(); continue; }
    if (F.id === 'broc') { for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(cx + Math.cos(k * 1.6) * s * 0.18, cy + Math.sin(k * 1.6) * s * 0.18, s * 0.12, 0, Math.PI * 2); x.fill(); } continue; }
    for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(cx + [-0.2, 0.18, 0.02][k] * s, cy + [-0.15, -0.05, 0.2][k] * s, s * 0.045, 0, Math.PI * 2); x.fill(); }
  }
  // 이모지는 가운데에 가까운 칸 하나에
  const [w, h] = dims(p.shape); const c = nearestCell(p.shape, w / 2, h / 2);
  x.font = `${Math.round(s * 0.55)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#fff'; x.fillText(F.emoji, px + (c[0] + 0.5) * s, py + (c[1] + 0.55) * s);
  x.restore();
}
function drawBox(t) {
  const { cs, ox, oy } = app.L, lv = app.lv;
  // 통
  ctx.fillStyle = 'rgba(0,0,0,.3)'; rr(ctx, ox - 14, oy - 10, lv.w * cs + 28, lv.h * cs + 28, 18); ctx.fill();
  ctx.fillStyle = '#c0392b'; rr(ctx, ox - 14, oy - 14, lv.w * cs + 28, lv.h * cs + 28, 18); ctx.fill();
  ctx.fillStyle = '#e0584a'; rr(ctx, ox - 14, oy - 14, lv.w * cs + 28, 8, 4); ctx.fill();
  ctx.fillStyle = '#3a1f2a'; rr(ctx, ox - 4, oy - 4, lv.w * cs + 8, lv.h * cs + 8, 10); ctx.fill();
  for (let y = 0; y < lv.h; y++) for (let x = 0; x < lv.w; x++) {
    ctx.fillStyle = (x + y) % 2 ? '#4a2a36' : '#52303c'; ctx.fillRect(ox + x * cs, oy + y * cs, cs, cs);
  }
  // 칸막이 (바란 잎)
  for (const [x, y] of lv.holes) {
    const px = ox + x * cs, py = oy + y * cs;
    ctx.fillStyle = '#3f9a50'; ctx.beginPath(); ctx.moveTo(px + cs * 0.1, py + cs * 0.9);
    for (let k = 0; k <= 6; k++) ctx.lineTo(px + cs * (0.1 + k * 0.133), py + cs * (k % 2 ? 0.15 : 0.3));
    ctx.lineTo(px + cs * 0.9, py + cs * 0.9); ctx.fill();
    ctx.fillStyle = '#6fcf7a'; ctx.fillRect(px + cs * 0.15, py + cs * 0.5, cs * 0.7, cs * 0.06);
  }
}
function draw(t, dt) {
  cvs.begin();
  const Wd = cvs.W, H = cvs.H;
  ctx.fillStyle = '#1a1430'; ctx.fillRect(0, 0, Wd, H);
  const lv = app.lv, L = app.L;
  if (!lv || !L) return;
  if (app.mode === 'play') { app.time += dt; if (Math.floor(app.time) !== Math.floor(app.time - dt)) refresh(); }
  const { cs, ox, oy, tray } = L;
  // 소풍 돗자리
  ctx.fillStyle = '#241d40'; rr(ctx, tray.x - 4, tray.y - 4, tray.w + 8, tray.h + 8, 14); ctx.fill();
  ctx.strokeStyle = '#3f3466'; ctx.lineWidth = 1; ctx.stroke();
  drawBox(t);
  // 담긴 조각
  for (const p of lv.pieces) if (p.at) {
    let s = 1; if (app.bounce[p.id]) { app.bounce[p.id] = Math.max(0, app.bounce[p.id] - dt * 4); s = 1 + Math.sin(app.bounce[p.id] * Math.PI) * 0.06; }
    const [w, h] = dims(p.shape), cx = ox + (p.at[0] + w / 2) * cs, cy = oy + (p.at[1] + h / 2) * cs;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); drawPiece(ctx, p, -w / 2 * cs, -h / 2 * cs, cs, true); ctx.restore();
  }
  // 모모
  const win = app.mode === 'win' || app.mode === 'result';
  drawChibi(ctx, MOMO, ox - 4, oy - 2, Math.min(cs * 1.3, 76), { t, arms: win ? 'up' : 'front', happy: win });
  // 돗자리 위 조각
  app.slots = trayLayout();
  for (const s of app.slots) {
    let k = 1; if (app.bounce[s.p.id]) { app.bounce[s.p.id] = Math.max(0, app.bounce[s.p.id] - dt * 4); k = 1 + Math.sin(app.bounce[s.p.id] * Math.PI) * 0.12; }
    const [w, h] = dims(s.p.shape);
    ctx.save(); ctx.translate(s.x + w * s.ts / 2, s.y + h * s.ts / 2); ctx.scale(k, k); drawPiece(ctx, s.p, -w * s.ts / 2, -h * s.ts / 2, s.ts); ctx.restore();
  }
  if (!app.slots.length && app.mode === 'play' && !app.drag) label(ctx, '반찬을 모두 담았어요! 빈칸을 확인해 봐요', tray.x + tray.w / 2, tray.y + tray.h / 2, { size: 14, color: C.muted, lw: 0 });
  // 끄는 조각
  const d = app.drag;
  if (d) {
    const tg = dropTarget(d);
    if (fits(lv, d.p, tg.gx, tg.gy)) {
      ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#6fdc8c';
      for (const [a, b] of d.p.shape) ctx.fillRect(ox + (tg.gx + a) * cs + 2, oy + (tg.gy + b) * cs + 2, cs - 4, cs - 4);
      ctx.restore();
    }
    drawPiece(ctx, d.p, tg.x0, tg.y0, cs, false, 0.92);
  }
}

loop((dt, t) => draw(t, dt));
window.syasiLeaveGuard = () => (app.mode === 'play' && app.lv.pieces.some((p) => p.at)) ? '도시락을 채우는 중이에요. 나가면 이 판은 처음부터 다시 해야 해요. 나갈까요?' : '';
app.start = start;
titleScreen();
