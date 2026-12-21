// 보리의 탑 쌓기: 화면, 입력, 그리기, 저장
import { newGame, step, release, hook, floors, top, balance, BW, BH, ROPE, LIVES } from './game.js';
import { drawChibi, drawBust, PALETTES, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, canvas, paint, load, save, loop, label, C } from '../../../assets/kemo/ui.js';
import { sfx, beep, noise } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_tower_save_v1', BEST_KEY = 'kemo_tower_best';
const $ = (id) => document.getElementById(id);
const CRATES = ['#e0a060', '#7a9ae0', '#e8798e', '#6cc58a', '#b99cff', '#f2c94c', '#5ec4c8', '#f2a24c'];
const MOVERS = ['cat', 'fox', 'rabbit', 'dog', 'hamster', 'tanuki', 'wolf']; // 5층마다 이사 오는 친구
const app = { mode: 'title', g: null, cam: 0, pops: [], save: load(SAVE_KEY, { best: 0, games: 0, perfect: 0 }) };
window.__tower = app;
const cvs = canvas('cv'), ctx = cvs.ctx;
let K = 1; // 화면 배율

// ───────────── 창 ─────────────
function titleScreen() {
  app.mode = 'title'; setPlayUI(false);
  const s = app.save;
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">보리의</div>
    <h1>탑 <em>쌓기</em></h1>
    <p class="lead">크레인에 매달려 흔들리는 상자를 딱 맞춰 떨어뜨려요.<br>한쪽으로 기울면 와르르! 균형을 잡으며 하늘까지 쌓아 봐요.</p>
    <div class="stats"><div><b>${s.best}층</b><span>최고 높이</span></div><div><b>${s.perfect}</b><span>딱 맞춘 수</span></div><div><b>${s.games}</b><span>쌓은 판</span></div></div>
    <div class="btns col">
      <button class="btn primary block" data-act="play">쌓기 시작</button>
      <button class="btn block" data-act="help">하는 방법</button>
    </div></div>`, 'narrow');
  paint($('pv'), 220, 110, (x) => {
    for (let i = 0; i < 3; i++) crate(x, 150, 104 - i * 26, 40, 26, i, false);
    drawChibi(x, PALETTES.bear, 70, 104, 92, { t: 1, arms: 'up', happy: true });
  });
  bind({ play: start, help: () => helpScreen(titleScreen) });
}
function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>떨어뜨리기</h3>
      <p>화면 아무 곳이나 누르거나 <kbd>스페이스</kbd>를 누르면 상자를 놓아요. 상자는 흔들리던 방향으로 조금 날아가니 미리 생각하고 놓아요.</p>
      <h3>딱 맞아!</h3>
      <p>아래 상자와 거의 같은 자리에 놓으면 가운데로 딱 붙어요. 연속으로 맞추면 콤보!</p>
      <h3>떨어지는 상자</h3>
      <p>상자가 절반 넘게 삐져나오면 굴러떨어져요. 하트 ${LIVES}개를 다 잃으면 끝이에요.</p>
      <h3>균형</h3>
      <p>위쪽 상자들이 한쪽으로 쏠리면 탑이 기울다가 <b>와르르</b> 무너져요. 탑이 기울면 반대쪽으로 놓아서 균형을 잡아요.</p>
      <h3>이사 오는 친구</h3>
      <p>5층마다 친구가 한 명씩 이사 와요. 높이 올라가면 하늘 색도 바뀌어요.</p>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}
function pauseScreen() {
  app.mode = 'pause';
  show(`<div class="title"><h1>${floors(app.g)}층</h1><p class="lead">하트 ${'❤️'.repeat(app.g.lives)}</p>
    <div class="btns col"><button class="btn primary block" data-act="resume">계속하기</button>
    <button class="btn block" data-act="restart">처음부터</button>
    <button class="btn block" data-act="help">하는 방법</button>
    <button class="btn block" data-act="quit">그만두기</button></div></div>`, 'narrow');
  bind({ resume, restart: start, help: () => helpScreen(pauseScreen), quit: titleScreen });
}
function resume() { hide(); app.mode = 'play'; setPlayUI(true); }
function resultScreen() {
  app.mode = 'result'; setPlayUI(false);
  const g = app.g, n = floors(g), s = app.save, rec = n > s.best;
  s.games++; s.perfect += g.perfect; if (rec) s.best = n;
  save(SAVE_KEY, s); save(BEST_KEY, s.best);
  show(`<div class="title"><canvas id="pv"></canvas>
    <h1>${g.collapse ? '와르르!' : '상자가 <em>다 떨어졌어요</em>'}</h1>
    <p class="big">${n}<small>층</small></p>
    <p class="lead">딱 맞춘 수 ${g.perfect} · 최고 콤보 ${g.bestCombo}${rec ? '<br><span class="gold">최고 기록!</span>' : `<br>최고 높이 ${s.best}층`}</p>
    <div class="btns col"><button class="btn primary block" data-act="again">다시 쌓기</button><button class="btn block" data-syasi-share data-record="${n}층">📤 결과 공유</button><button class="btn block" data-act="title">처음 화면</button></div></div>`, 'narrow');
  paint($('pv'), 220, 100, (x) => drawChibi(x, PALETTES.bear, 110, 96, 88, { t: 2, arms: rec ? 'up' : 'down', happy: rec, lose: !rec }));
  bind({ again: start, title: titleScreen });
}

// ───────────── 진행 ─────────────
function start() { app.g = newGame(); app.cam = 0; app.pops = []; hide(); app.mode = 'play'; setPlayUI(true); hud(); }
function setPlayUI(on) { $('hud').hidden = !on; $('pauseBtn').hidden = !on; }
function hud() {
  const g = app.g;
  $('hud').innerHTML = `<div class="fl">${floors(g)}<small>층</small></div><div class="hearts">${'❤️'.repeat(g.lives)}${'🤍'.repeat(LIVES - g.lives)}</div>${g.combo > 1 ? `<div class="combo">콤보 ${g.combo}</div>` : ''}`;
}
function tap() {
  if (app.mode !== 'play') return;
  if (release(app.g)) beep(300, 0.06, { type: 'triangle', vol: 0.12 });
}
cvs.cv.addEventListener('pointerdown', tap);
addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); tap(); }
  else if (e.code === 'Escape' && app.mode === 'play') pauseScreen();
});
$('pauseBtn').onclick = () => { if (app.mode === 'play') pauseScreen(); };

function handleEvents() {
  const g = app.g;
  for (const e of g.events) {
    if (e.k === 'land') { noise(0.08, { freq: 500, vol: 0.3 }); beep(140, 0.1, { type: 'sine', vol: 0.25 }); const n = floors(g); if (n % 5 === 0) { app.pops.push({ text: `${moverName(n)}가 이사 왔어요!`, t: 0, y: 0.45 }); sfx.up(); } }
    else if (e.k === 'perfect') { app.pops.push({ text: e.combo > 1 ? `딱 맞아! ×${e.combo}` : '딱 맞아!', t: 0, y: 0.32, gold: true }); sfx.coin(); }
    else if (e.k === 'miss') { app.pops.push({ text: '앗!', t: 0, y: 0.38 }); sfx.hurt(); }
    else if (e.k === 'collapse') { app.pops.push({ text: '와르르!', t: 0, y: 0.4 }); sfx.boom(); }
    hud();
  }
  g.events.length = 0;
}
const NAMES = { cat: '미유', fox: '코코', rabbit: '토토', dog: '콩이', hamster: '모모', tanuki: '포코', wolf: '루' };
function moverName(n) { return NAMES[MOVERS[(n / 5 - 1) % MOVERS.length]]; }

// ───────────── 그리기 ─────────────
function crate(x, cx, by, w, h, c, friend, t = 0) {
  const col = CRATES[c % CRATES.length];
  x.fillStyle = col; rr(x, cx - w / 2, by - h, w, h, Math.max(2, w * 0.06)); x.fill();
  x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(cx - w / 2, by - h * 0.18, w, h * 0.18);
  x.strokeStyle = 'rgba(60,30,10,.35)'; x.lineWidth = Math.max(1, w * 0.025);
  x.strokeRect(cx - w / 2 + w * 0.06, by - h + h * 0.1, w * 0.88, h * 0.8);
  if (friend) {
    const ww = w * 0.36, wh = h * 0.56, wx = cx - ww / 2, wy = by - h + h * 0.16;
    x.fillStyle = '#ffe9a8'; rr(x, wx, wy, ww, wh, 3); x.fill();
    x.save(); rr(x, wx, wy, ww, wh, 3); x.clip();
    drawBust(x, PALETTES[friend], cx, wy + wh * 0.6, Math.min(ww, wh) * 1.05, { time: t });
    x.restore();
    x.strokeStyle = '#7a5232'; x.lineWidth = Math.max(1.5, w * 0.03); rr(x, wx, wy, ww, wh, 3); x.stroke();
  } else {
    x.beginPath(); x.moveTo(cx - w * 0.38, by - h * 0.82); x.lineTo(cx + w * 0.38, by - h * 0.28); x.stroke();
  }
}
function skyColors(h) {
  const stops = [[0, '#8fd0ff', '#d8f0ff'], [18, '#ffb88a', '#ffe0c0'], [32, '#5a3a8a', '#c87aa8'], [48, '#1a1440', '#3a2a6a'], [70, '#05030f', '#1a1430']];
  let i = 0; while (i < stops.length - 1 && h > stops[i + 1][0]) i++;
  const a = stops[i], b = stops[Math.min(i + 1, stops.length - 1)], f = a === b ? 0 : Math.min(1, (h - a[0]) / (b[0] - a[0]));
  const mix = (p, q) => { const P = parseInt(p.slice(1), 16), Q = parseInt(q.slice(1), 16); const ch = (s) => Math.round(((P >> s) & 255) * (1 - f) + ((Q >> s) & 255) * f); return `rgb(${ch(16)},${ch(8)},${ch(0)})`; };
  return [mix(a[1], b[1]), mix(a[2], b[2])];
}
function draw(t, dt) {
  cvs.begin();
  const W = cvs.W, H = cvs.H;
  K = Math.min(W / 380, H / 700);
  const g = app.g;
  const tf = g ? (top(g).y / BH) : 0;
  const [s0, s1] = skyColors(g ? floors(g) : 0);
  const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, s0); gr.addColorStop(1, s1);
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  if (!g) return;
  // 카메라: 꼭대기가 화면 아래쪽 60% 근처에 오게
  const target = Math.max(0, top(g).y - 260);
  app.cam += (target - app.cam) * Math.min(1, dt * 3);
  const gy = H - 70; // 땅(높이 0)의 화면 위치 (카메라 0일 때)
  const sx = (wx) => W / 2 + wx * K, sy = (wy) => gy - (wy - app.cam) * K;
  // 별 (밤)
  const n = floors(g);
  if (n > 28) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.9, (n - 28) / 15)})`; for (let i = 0; i < 60; i++) { const px = (i * 137.5) % W, py = ((i * 71.3 + app.cam * K * 0.2) % H); ctx.fillRect(px, py, 2, 2); } }
  // 구름 (낮은 하늘)
  for (let i = 0; i < 8; i++) {
    const wy = 300 + i * 520, px = ((i * 211 + t * 12) % (W + 200)) - 100, py = sy(wy) * 0.6 + (H * 0.4) * 0;
    if (py < -60 || py > H + 60) continue;
    ctx.fillStyle = 'rgba(255,255,255,.55)'; for (const [ox, oy, r] of [[-30, 6, 22], [0, -4, 30], [32, 6, 22]]) { ctx.beginPath(); ctx.arc(px + ox * K, py + oy * K, r * K, 0, Math.PI * 2); ctx.fill(); }
  }
  // 땅과 받침
  const groundY = sy(0);
  if (groundY < H + 20) {
    ctx.fillStyle = '#5aa85a'; ctx.fillRect(0, groundY, W, H - groundY + 10);
    ctx.fillStyle = '#4a8a4a'; ctx.fillRect(0, groundY, W, 8 * K);
    drawChibi(ctx, PALETTES.bear, sx(-BW * 1.3), groundY + 4, 96 * K, { t, arms: g.collapse ? 'down' : 'up', happy: !g.collapse, hurt: !!g.collapse });
  }
  // 탑 (보기용 흔들림: 위로 갈수록 크게)
  const N = g.boxes.length;
  g.boxes.forEach((b, i) => {
    const f = Math.pow(i / Math.max(6, N), 1.4);
    const vx = b.x + (g.wobble * 0.25 + g.lean * 400) * f;
    const bx = sx(vx), by = sy(b.y);
    if (by < -BH * K * 2 || by - BH * K > H + 40) return;
    if (i === 0) { // 받침돌: 물리에서 높이 BH라 그림도 BH (예전엔 반만 그려서 첫 상자가 떠 보였음)
      const L = bx - BW * 0.65 * K, T = by - BH * K, w = BW * 1.3 * K, h = BH * K;
      ctx.fillStyle = '#8a8aa0'; rr(ctx, L, T, w, h, 6 * K); ctx.fill();
      ctx.fillStyle = '#a8a8c0'; ctx.fillRect(L, T, w, 6 * K);
      ctx.strokeStyle = 'rgba(40,30,70,.25)'; ctx.lineWidth = Math.max(1, 2 * K);
      ctx.beginPath(); ctx.moveTo(L, T + h * 0.5); ctx.lineTo(L + w, T + h * 0.5); ctx.moveTo(L + w * 0.35, T + 6 * K); ctx.lineTo(L + w * 0.35, T + h * 0.5); ctx.moveTo(L + w * 0.7, T + h * 0.5); ctx.lineTo(L + w * 0.7, T + h); ctx.stroke();
      return; }
    ctx.save(); ctx.translate(bx, by); ctx.rotate((g.wobble * 0.0006 + g.lean) * f * 2);
    crate(ctx, 0, 0, BW * K, BH * K, b.c, i % 5 === 0 ? MOVERS[(i / 5 - 1) % MOVERS.length] : null, t);
    ctx.restore();
  });
  // 기울기 경고
  const bal = balance(g);
  if (bal.worst > 0.75 && !g.collapse && app.mode === 'play') label(ctx, '흔들흔들! 반대쪽으로 놓아요', W / 2, 96, { size: 15, color: C.bad });
  // 크레인
  if (!g.collapse) {
    const h = hook(g);
    const px = sx(h.px), py = sy(h.py);
    ctx.fillStyle = '#f2c94c'; ctx.fillRect(px - W, py - 10 * K, W * 2, 10 * K); // 크레인 팔
    ctx.fillStyle = '#3a2d63'; ctx.beginPath(); ctx.arc(px, py, 7 * K, 0, Math.PI * 2); ctx.fill();
    if (g.hold) {
      const bx = sx(h.x), by = sy(h.y);
      ctx.strokeStyle = '#3a2d63'; ctx.lineWidth = 3 * K; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(bx, by - BH * K); ctx.stroke();
      ctx.save(); ctx.translate(bx, by); ctx.rotate(-h.a * 0.6);
      crate(ctx, 0, 0, BW * K, BH * K, n + 1, null, t); ctx.restore();
      // 떨어질 자리 안내선
      ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.setLineDash([4 * K, 6 * K]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bx, by + 4); ctx.lineTo(bx, sy(top(g).y + BH)); ctx.stroke(); ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = '#3a2d63'; ctx.lineWidth = 3 * K; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + 40 * K); ctx.stroke();
    }
  }
  if (g.drop) { const d = g.drop; crate(ctx, sx(d.x), sy(d.y), BW * K, BH * K, n + 1, null, t); }
  for (const f of g.falling) { ctx.save(); ctx.translate(sx(f.x), sy(f.y) - BH * K / 2); ctx.rotate(-f.a); crate(ctx, 0, BH * K / 2, BW * K, BH * K, f.c, null, t); ctx.restore(); }
  // 떠오르는 글자
  for (const p of app.pops) { p.t += dt; label(ctx, p.text, W / 2, H * p.y - p.t * 30, { size: 24, color: p.gold ? C.gold : '#fff' }); }
  app.pops = app.pops.filter((p) => p.t < 1.4);
}

loop((dt, t) => {
  if (app.mode === 'play') { step(app.g, dt); handleEvents(); if (app.g.over) { app.mode = 'done'; setTimeout(resultScreen, 700); } }
  else if (app.mode === 'done' && app.g) { step(app.g, dt); app.g.events.length = 0; }
  draw(t, dt);
});
window.syasiLeaveGuard = () => (app.mode === 'play' && floors(app.g) > 2) ? '탑을 쌓는 중이에요. 나가면 이번 탑은 사라져요. 나갈까요?' : '';
app.start = start;
titleScreen();
