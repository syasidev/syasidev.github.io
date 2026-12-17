// 미유의 종이비행기: 화면, 입력, 그리기, 저장, 강화
import { newFlight, step, launch, boost, aimAngle, meters, UPGRADES, cost, MILESTONES, LAUNCH_HEIGHT } from './game.js';
import { drawChibi, PALETTES, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, canvas, paint, load, save, loop, label, C } from '../../../assets/kemo/ui.js';
import { sfx, beep, noise } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_plane_save_v1', BEST_KEY = 'kemo_plane_best';
const ARI = { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' };
const CHEER = [['코코', PALETTES.fox], ['토토', PALETTES.rabbit], ['콩이', PALETTES.dog], ['보리', PALETTES.bear], ['모모', PALETTES.hamster], ['포코', PALETTES.tanuki], ['루', PALETTES.wolf], ['아리', ARI]];
const $ = (id) => document.getElementById(id);
const app = { mode: 'title', f: null, cam: { x: 0, y: 0, s: 1 }, trail: [], pops: [], passed: 0, save: load(SAVE_KEY, { coins: 0, up: {}, best: 0, flights: 0 }) };
window.__plane = app;
const cvs = canvas('cv'), ctx = cvs.ctx;
const persist = () => { save(SAVE_KEY, app.save); save(BEST_KEY, app.save.best); };

// ───────────── 창 ─────────────
function titleScreen() {
  app.mode = 'title'; setPlayUI(false);
  const s = app.save;
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">미유의</div>
    <h1>종이<em>비행기</em></h1>
    <p class="lead">언덕 위에서 종이비행기를 슝! 바람 고리를 지나고 구름을 타고 멀리멀리 날려요.<br>모은 동전으로 비행기를 고쳐서 더 멀리!</p>
    <div class="stats"><div><b>${s.best.toLocaleString()}m</b><span>최고 거리</span></div><div><b>🪙 ${s.coins}</b><span>동전</span></div><div><b>${s.flights}</b><span>날린 횟수</span></div></div>
    <div class="btns col">
      <button class="btn primary block" data-act="fly">날리기</button>
      <button class="btn block" data-act="shop">비행기 고치기</button>
      <button class="btn block" data-act="help">하는 방법</button>
    </div></div>`, 'narrow');
  paint($('pv'), 220, 100, (x) => { drawChibi(x, PALETTES.cat, 80, 96, 88, { t: 1, arms: 'up', happy: true }); plane(x, 160, 40, -0.25, 1.3); });
  bind({ fly: start, shop: () => shopScreen(titleScreen), help: () => helpScreen(titleScreen) });
}
function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>던지기</h3>
      <p>미유 앞의 화살표가 위아래로 움직여요. 좋은 각도일 때 화면을 눌러 던져요.</p>
      <h3>날기</h3>
      <p>화면을 <b>누르고 있으면</b> 비행기 머리가 들려 올라가고, <b>떼면</b> 천천히 미끄러지듯 내려가요. 너무 오래 들면 느려져서 뚝 떨어지니 조심! 아래로 내려가며 속도를 얻고, 그 속도로 다시 올라가요.</p>
      <h3>하늘의 친구들</h3>
      <ul><li>🪙 동전: 모아서 비행기를 고쳐요.</li><li>⭕ 바람 고리: 지나가면 빨라져요.</li><li>☁️ 뭉게구름: 안에 들어가면 위로 붕 떠요.</li><li>🐦 새: 부딪히면 느려져요.</li></ul>
      <h3>바람 병</h3>
      <p>고치기에서 바람 병을 사면, 하늘에서 🌬️ 버튼(또는 <kbd>B</kbd>)으로 잠깐 힘차게 날 수 있어요.</p>
      <h3>키보드</h3>
      <p><kbd>스페이스</kbd>·<kbd>↑</kbd>: 던지기 / 머리 들기</p>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}
function shopScreen(back) {
  app.mode = 'shop'; setPlayUI(false);
  const s = app.save;
  show(`<div class="head"><h2>비행기 고치기</h2><span class="coins">🪙 ${s.coins}</span><button class="x" data-act="back" aria-label="뒤로">✕</button></div>
    <ul class="list">${UPGRADES.map((u) => {
      const lv = s.up[u.id] || 0, full = lv >= u.max, c = cost(u, lv);
      return `<li><div class="grow"><b>${u.name} <span class="lvl">${'●'.repeat(lv)}${'○'.repeat(u.max - lv)}</span></b><span class="sub">${u.desc}</span></div>
        <button class="btn small ${!full && s.coins >= c ? 'primary' : ''}" data-act="buy" data-id="${u.id}" ${full || s.coins < c ? 'disabled' : ''}>${full ? '최고' : '🪙 ' + c}</button></li>`; }).join('')}</ul>
    <div class="btns col" style="margin-top:14px"><button class="btn primary block" data-act="fly">날리기</button></div>`, 'narrow');
  bind({ back, fly: start, buy: (b) => {
    const u = UPGRADES.find((q) => q.id === b.dataset.id), lv = s.up[u.id] || 0, c = cost(u, lv);
    if (lv >= u.max || s.coins < c) return;
    s.coins -= c; s.up[u.id] = lv + 1; persist(); sfx.up(); shopScreen(back);
  } });
}
function pauseScreen() {
  app.mode = 'pause';
  show(`<div class="title"><h1>잠깐 쉬어요</h1><p class="lead">${meters(app.f)}m 날았어요</p>
    <div class="btns col"><button class="btn primary block" data-act="resume">계속하기</button>
    <button class="btn block" data-act="restart">다시 날리기</button>
    <button class="btn block" data-act="help">하는 방법</button>
    <button class="btn block" data-act="quit">그만두기</button></div></div>`, 'narrow');
  bind({ resume, restart: start, help: () => helpScreen(pauseScreen), quit: titleScreen });
}
function resume() { hide(); app.mode = 'play'; setPlayUI(true); }
function resultScreen() {
  app.mode = 'result'; setPlayUI(false);
  const f = app.f, m = meters(f), s = app.save, bonus = Math.floor(m / 5), got = f.coins + bonus, rec = m > s.best;
  s.coins += got; s.flights++; if (rec) s.best = m; persist();
  const can = UPGRADES.some((u) => (s.up[u.id] || 0) < u.max && s.coins >= cost(u, s.up[u.id] || 0));
  show(`<div class="title"><canvas id="pv"></canvas>
    <h1>${rec ? '<em>최고 기록!</em>' : '도착!'}</h1>
    <p class="big">${m.toLocaleString()}<small>m</small></p>
    <p class="lead">주운 동전 ${f.coins} + 거리 보너스 ${bonus} = <b class="gold">🪙 ${got}</b><br>최고 높이 ${Math.round(f.maxY / 10)}m · 바람 고리 ${f.rings}개${rec ? '' : `<br>최고 거리 ${s.best.toLocaleString()}m`}</p>
    <div class="btns col"><button class="btn primary block" data-act="again">다시 날리기</button><button class="btn block" data-syasi-share data-record="${m.toLocaleString()}m">📤 결과 공유</button>
    <button class="btn block ${can ? 'gold' : ''}" data-act="shop">비행기 고치기${can ? ' (살 수 있어요!)' : ''}</button><button class="btn block" data-act="title">처음 화면</button></div></div>`, 'narrow');
  paint($('pv'), 220, 100, (x) => drawChibi(x, PALETTES.cat, 110, 96, 88, { t: 2, arms: 'up', happy: true }));
  bind({ again: start, shop: () => shopScreen(resultScreen2), title: titleScreen });
}
function resultScreen2() { titleScreen(); }

// ───────────── 진행 ─────────────
function start() {
  app.f = newFlight(app.save.up); app.trail = []; app.pops = []; app.passed = 0;
  app.cam = { x: 0, y: 0, s: 1 };
  hide(); app.mode = 'play'; setPlayUI(true); hud();
}
function setPlayUI(on) { $('hud').hidden = !on; $('pauseBtn').hidden = !on; $('boostBtn').hidden = !on || !app.f || app.f.stats.boosts === 0; }
function hud() {
  const f = app.f;
  $('hud').innerHTML = `<div class="dist">${meters(f).toLocaleString()}<small>m</small></div><div class="sub">높이 ${Math.max(0, Math.round(f.y / 10))}m · 🪙 ${f.coins}</div>`;
  $('boostBtn').textContent = `🌬️ ${f.boosts}`;
  $('boostBtn').disabled = f.boosts <= 0 || f.phase !== 'fly';
}
function press(on) {
  const f = app.f; if (!f || app.mode !== 'play') return;
  if (on && f.phase === 'aim') { if (launch(f)) { noise(0.2, { freq: 2500, vol: 0.2 }); beep(500, 0.15, { type: 'triangle', to: 900, vol: 0.15 }); } return; }
  f.hold = on && f.phase === 'fly';
}
cvs.cv.addEventListener('pointerdown', (e) => { press(true); });
addEventListener('pointerup', () => press(false));
addEventListener('pointercancel', () => press(false));
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); press(true); }
  else if (e.code === 'KeyB' || e.code === 'ShiftLeft') doBoost();
  else if (e.code === 'Escape' && app.mode === 'play') pauseScreen();
});
addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') press(false); });
function doBoost() { if (app.mode === 'play' && boost(app.f)) hud(); }
$('boostBtn').onpointerdown = (e) => { e.stopPropagation(); doBoost(); };
$('pauseBtn').onclick = () => { if (app.mode === 'play') pauseScreen(); };

function handleEvents() {
  const f = app.f;
  for (const e of f.events) {
    if (e.k === 'coin') beep(1200 + Math.random() * 200, 0.06, { type: 'square', vol: 0.08 });
    else if (e.k === 'ring') { sfx.up(); app.pops.push({ text: '슝!', t: 0 }); }
    else if (e.k === 'bird') { sfx.hurt(); app.pops.push({ text: '앗, 새!', t: 0 }); }
    else if (e.k === 'boost') noise(0.6, { freq: 1800, vol: 0.25 });
    else if (e.k === 'touch') noise(0.3, { freq: 600, vol: 0.2 });
    else if (e.k === 'land') { sfx.win(); app.mode = 'landed'; setTimeout(resultScreen, 900); }
  }
  f.events.length = 0;
  const m = meters(f);
  while (app.passed < MILESTONES.length && m >= MILESTONES[app.passed]) { app.pops.push({ text: `${MILESTONES[app.passed].toLocaleString()}m 돌파!`, t: 0, gold: true }); sfx.coin(); app.passed++; }
}

// ───────────── 그리기 ─────────────
function plane(x, px, py, ang, s) {
  x.save(); x.translate(px, py); x.rotate(ang); x.scale(s, s);
  x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(22, 0); x.lineTo(-16, -10); x.lineTo(-10, 0); x.lineTo(-16, 8); x.closePath(); x.fill();
  x.fillStyle = '#d8ccff'; x.beginPath(); x.moveTo(22, 0); x.lineTo(-10, 0); x.lineTo(-16, 8); x.closePath(); x.fill();
  x.strokeStyle = '#b3a8d4'; x.lineWidth = 1; x.beginPath(); x.moveTo(22, 0); x.lineTo(-12, 1); x.stroke();
  x.fillStyle = '#ff9fc0'; x.beginPath(); x.arc(-4, -3, 2.2, 0, Math.PI * 2); x.fill();
  x.restore();
}
function skyAt(h) { // 높이(m)에 따라
  const k = Math.min(1, h / 160);
  const mix = (a, b) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const top = mix([120, 196, 255], [40, 40, 120]), bot = mix([214, 240, 255], [150, 150, 230]);
  return [`rgb(${top})`, `rgb(${bot})`];
}
function draw(t, dt) {
  cvs.begin();
  const W = cvs.W, H = cvs.H, f = app.f;
  const [s0, s1] = skyAt(f ? f.y / 10 : 0);
  const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, s0); gr.addColorStop(1, s1);
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  if (!f) return;
  // 카메라: 비행기를 따라가고 높이 날수록 멀리 보기
  const viewH = Math.max(520, Math.min(2200, f.y * 1.5 + 320));
  const ts = Math.min(H / viewH, W / 700);
  const cam = app.cam;
  cam.s += (ts - cam.s) * Math.min(1, dt * 2);
  const s = cam.s;
  cam.x = f.x - (W * 0.35) / s;
  const groundY = H - 50; // 높이 0의 화면 y (아래 여백)
  cam.y = Math.max(0, f.y - (groundY - H * 0.45) / s);
  const sx = (x) => (x - cam.x) * s, sy = (y) => groundY - (y - cam.y) * s;
  // 먼 산 (시차)
  for (const [k, col, hh] of [[0.2, 'rgba(150,140,220,.25)', 90], [0.45, 'rgba(90,150,120,.35)', 50]]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
    for (let px = 0; px <= W + 40; px += 40) { const wx = (px / s + cam.x * k); ctx.lineTo(px, sy(0) - (Math.sin(wx * 0.004) * 0.5 + 0.5) * hh * s - 10 * s + (cam.y * s) * (1 - k) * 0); }
    ctx.lineTo(W, H); ctx.fill();
  }
  // 하늘 물건
  for (const it of f.items) {
    if (it.gone) continue;
    const px = sx(it.x), py = sy(it.y);
    if (px < -200 || px > W + 200) continue;
    if (it.k === 'cloud') {
      const w = it.w * s, h = it.h * s;
      ctx.fillStyle = it.on ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.8)';
      for (const [ox, oy, r] of [[-0.3, 0.1, 0.32], [0, -0.1, 0.42], [0.3, 0.1, 0.32], [0, 0.2, 0.35]]) { ctx.beginPath(); ctx.ellipse(px + ox * w, py + oy * h, r * w * 0.8, r * h * 1.2, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = 'rgba(143,196,240,.9)'; ctx.lineWidth = 2.5 * s;
      for (let k = -1; k <= 1; k++) { const ax = px + k * w * 0.22, ay = py + h * 0.1 - ((t * 40) % 30) * s; ctx.beginPath(); ctx.moveTo(ax - 6 * s, ay + 6 * s); ctx.lineTo(ax, ay); ctx.lineTo(ax + 6 * s, ay + 6 * s); ctx.stroke(); }
    } else if (it.k === 'coin') {
      const w2 = Math.abs(Math.cos(t * 4 + it.x)) * 9 * s + 2;
      ctx.fillStyle = '#e0a020'; ctx.beginPath(); ctx.ellipse(px, py, w2, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.ellipse(px, py, w2 * 0.7, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
    } else if (it.k === 'ring') {
      ctx.strokeStyle = 'rgba(255,159,192,.9)'; ctx.lineWidth = 6 * s; ctx.beginPath(); ctx.ellipse(px, py, 12 * s, it.r * s, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2 * s; ctx.stroke();
    } else if (it.k === 'bird') {
      ctx.fillStyle = '#5a4a8a'; ctx.beginPath(); ctx.ellipse(px, py, 12 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffb04a'; ctx.beginPath(); ctx.moveTo(px - 12 * s, py); ctx.lineTo(px - 19 * s, py + 2 * s); ctx.lineTo(px - 12 * s, py + 3 * s); ctx.fill();
      ctx.strokeStyle = '#5a4a8a'; ctx.lineWidth = 3 * s; const wy = Math.sin(it.ph) * 10 * s;
      ctx.beginPath(); ctx.moveTo(px - 4 * s, py - 2 * s); ctx.lineTo(px + 4 * s, py - 8 * s - wy); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px - 6 * s, py - 2 * s, 2 * s, 0, Math.PI * 2); ctx.fill();
    }
  }
  // 땅
  const gy = sy(0);
  if (gy < H + 10) {
    ctx.fillStyle = '#6cc58a'; ctx.fillRect(0, gy, W, H - gy + 10);
    ctx.fillStyle = '#5aa878'; ctx.fillRect(0, gy, W, 6 * s);
    // 거리 표시 (50m마다)
    const step50 = s < 0.4 ? 1000 : 500;
    for (let wx = Math.floor(cam.x / step50) * step50; wx < cam.x + W / s + step50; wx += step50) {
      if (wx <= 0) continue;
      const px = sx(wx); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(px - 1, gy, 2, 12 * s);
      label(ctx, (wx / 10) + 'm', px, gy + 22 * s + 6, { size: Math.max(10, 13 * s), color: '#fff', lw: 3 });
    }
    // 이정표와 응원하는 친구
    MILESTONES.forEach((m, i) => {
      const px = sx(m * 10); if (px < -80 || px > W + 80) return;
      const [nm, ch] = CHEER[i % CHEER.length];
      ctx.fillStyle = '#7a5232'; ctx.fillRect(px - 2 * s, gy - 60 * s, 4 * s, 60 * s);
      ctx.fillStyle = '#ffd27a'; rr(ctx, px - 34 * s, gy - 78 * s, 68 * s, 24 * s, 6 * s); ctx.fill();
      label(ctx, m.toLocaleString() + 'm', px, gy - 66 * s, { size: Math.max(9, 13 * s), color: '#3a2408', stroke: false });
      drawChibi(ctx, ch, px + 30 * s, gy, 64 * s, { t, arms: 'up', happy: true, flip: true });
    });
    // 던지는 언덕과 미유
    const hx = sx(0), hy = sy(LAUNCH_HEIGHT - 30);
    if (hx > -200) {
      ctx.fillStyle = '#5aa878'; ctx.beginPath(); ctx.moveTo(hx - 260 * s, gy); ctx.quadraticCurveTo(hx - 140 * s, hy - 10 * s, hx - 20 * s, hy); ctx.lineTo(hx + 30 * s, hy); ctx.quadraticCurveTo(hx + 120 * s, hy, hx + 200 * s, gy); ctx.fill();
      drawChibi(ctx, PALETTES.cat, hx - 14 * s, hy + 2, 70 * s, { t, arms: f.phase === 'aim' ? 'front' : 'up', happy: true });
    }
  }
  // 조준
  if (f.phase === 'aim') {
    const a = aimAngle(f), px = sx(f.x), py = sy(f.y);
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 4; ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a) * 140, py - Math.sin(a) * 140); ctx.stroke(); ctx.setLineDash([]);
    label(ctx, '지금이다! 눌러서 던지기', W / 2, H * 0.3, { size: 20 });
    label(ctx, Math.round(a * 180 / Math.PI) + '°', px + Math.cos(a) * 160, py - Math.sin(a) * 160, { size: 15, color: C.gold });
  }
  // 자국과 비행기
  if (f.phase !== 'aim') {
    app.trail.push([f.x, f.y]); if (app.trail.length > 70) app.trail.shift();
    ctx.strokeStyle = f.boostT > 0 ? 'rgba(143,196,240,.8)' : 'rgba(255,255,255,.45)'; ctx.lineWidth = 3; ctx.beginPath();
    app.trail.forEach(([x, y], i) => i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y))); ctx.stroke();
  }
  const ang = f.phase === 'aim' ? -aimAngle(f) : f.phase === 'fly' ? -(Math.atan2(f.vy, f.vx) + f.a) : 0;
  plane(ctx, sx(f.x), sy(f.y) - (f.phase === 'aim' ? 0 : 0), ang, Math.max(0.9, s * 1.3));
  if (f.phase === 'fly' && f.a > 0.36) label(ctx, '너무 들었어요!', sx(f.x), sy(f.y) - 34, { size: 13, color: C.bad });
  for (const p of app.pops) { p.t += dt; label(ctx, p.text, W / 2, H * 0.26 - p.t * 30, { size: 26, color: p.gold ? C.gold : '#fff' }); }
  app.pops = app.pops.filter((p) => p.t < 1.3);
}

let hudT = 0;
loop((dt, t) => {
  if (app.mode === 'play' || app.mode === 'landed') { step(app.f, dt); handleEvents(); hudT += dt; if (hudT > 0.1) { hudT = 0; hud(); } }
  draw(t, dt);
});
window.syasiLeaveGuard = () => (app.mode === 'play' && app.f.phase === 'fly') ? '비행기가 날고 있어요. 나가면 이번 비행은 사라져요. 나갈까요?' : '';
app.start = start;
titleScreen();
