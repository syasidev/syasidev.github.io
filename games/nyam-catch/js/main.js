// 모모의 냠냠 캐치: 화면, 입력, 그리기, 저장
import { VW, VH, GROUND, CATCH_Y, MAX_HP, FOODS, BADS, SPECIALS, SHOP, MAGNET_T, SLOW_T, weightStep, comboMul, coinsFor } from './data.js';
import { newGame, step, catchWidth } from './game.js';
import { drawItem, drawDanger, drawMomo, rr } from './draw.js';

const SAVE_KEY = 'nyam_catch_save_v1';
const BEST_KEY = 'nyam_catch_best';
const FONT = '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

const $ = (id) => document.getElementById(id);
const cv = $('cv');
const ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;

const app = { mode: 'title', G: null, time: 0, sc: 1, ox: 0, oy: 0, keys: { l: false, r: false }, drag: null, save: null, best: null, last: null };
window.__nc = app; // 테스트용

// ───────────── 저장 ─────────────

function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) {}
  if (!s || typeof s !== 'object') s = {};
  s.coins = Math.max(0, Math.floor(+s.coins || 0));
  s.own = s.own || {};
  s.eq = s.eq || {};
  for (const cat of Object.keys(SHOP)) {
    const free = SHOP[cat].items.filter((i) => !i.price).map((i) => i.id);
    s.own[cat] = Array.from(new Set([...(s.own[cat] || []), ...free]));
    if (!s.own[cat].includes(s.eq[cat])) s.eq[cat] = free[0];
  }
  app.save = s;
  let b = null;
  try { b = JSON.parse(localStorage.getItem(BEST_KEY)); } catch (e) {}
  app.best = b && typeof b === 'object' ? b : { s: 0, c: 0 };
}
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(app.save)); } catch (e) {}
}
function look() { return { ear: app.save.eq.ear, hat: app.save.eq.hat, cloth: app.save.eq.cloth }; }

// ───────────── 화면 크기 ─────────────

function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  // 판은 가로 VW를 기준으로, 세로는 화면에 맞춘다. 땅이 화면 아래에 오게.
  app.sc = Math.min(W / VW, H / VH);
  app.ox = (W - VW * app.sc) / 2;
  app.oy = H - VH * app.sc;
  if (app.G) app.G.top = -app.oy / app.sc - 10;
}
window.addEventListener('resize', resize);

// ───────────── DOM 화면 ─────────────

function show(html, cls = '') {
  $('screen').hidden = false;
  const box = $('screenBox');
  box.className = 'box ' + cls;
  box.innerHTML = html;
  $('pauseBtn').hidden = true;
}
function hideScreen() { $('screen').hidden = true; }
function bind(map) {
  $('screenBox').onclick = (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const f = map[b.dataset.act];
    if (f) f(b);
  };
}

function preview(id, w, h, o) {
  const c = document.getElementById(id);
  if (!c) return;
  const d = Math.min(2, window.devicePixelRatio || 1);
  c.width = w * d; c.height = h * d;
  c.style.width = w + 'px'; c.style.height = h + 'px';
  const x = c.getContext('2d');
  x.setTransform(d, 0, 0, d, 0, 0);
  x.clearRect(0, 0, w, h);
  drawMomo(x, w / 2, h - 10, (h - 20) / 150, { ...look(), ...o, t: 0.5 });
}

function titleScreen() {
  app.mode = 'title';
  const b = app.best;
  show(`<div class="title">
    <canvas id="pv" aria-hidden="true"></canvas>
    <h1>모모의 <em>냠냠</em> 캐치</h1>
    <p class="lead">하늘에서 떨어지는 음식을 받아먹어요.<br>음식이 아닌 건 피하고, 연속으로 먹으면 콤보!</p>
    <div class="stats">
      <div><b>${(b.s || 0).toLocaleString('ko-KR')}</b><span>최고 점수</span></div>
      <div><b>${b.c || 0}</b><span>최고 콤보</span></div>
      <div><b>${app.save.coins.toLocaleString('ko-KR')}</b><span>코인</span></div>
    </div>
    <div class="btns col">
      <button class="btn primary block" data-act="play">시작하기</button>
      <div class="btns two">
        <button class="btn block" data-act="shop">꾸미기</button>
        <button class="btn block" data-act="help">하는 방법</button>
      </div>
    </div>
  </div>`, 'narrow');
  preview('pv', 130, 160, {});
  bind({ play: startGame, shop: () => shopScreen(titleScreen), help: () => helpScreen(titleScreen) });
}

function itemRow(kind, id, def) {
  return `<li><canvas class="ic" data-kind="${kind}" data-id="${id}" width="40" height="40"></canvas><div><b>${def.name}</b><span>${def.desc || (def.dmg ? '체력 -' + def.dmg : (def.w < 0 ? '점수 ' + def.pts + ' · 날씬해짐' : '점수 ' + def.pts))}</span></div></li>`;
}
function paintIcons() {
  document.querySelectorAll('canvas.ic').forEach((c) => {
    const d = Math.min(2, window.devicePixelRatio || 1);
    c.width = 40 * d; c.height = 40 * d; c.style.width = '40px'; c.style.height = '40px';
    const x = c.getContext('2d');
    x.setTransform(d, 0, 0, d, 0, 0);
    drawItem(x, c.dataset.id, 20, 21, 14, 0, 0.3);
  });
}

function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>조작</h3>
      <p>PC: <kbd>←</kbd> <kbd>→</kbd> 또는 <kbd>A</kbd> <kbd>D</kbd>, 아니면 마우스를 좌우로 움직여요. <kbd>Esc</kbd> 일시정지.<br>
      휴대폰: 화면 아무 데나 누른 채 좌우로 끌어요. 손가락이 모모를 가리지 않아요.</p>
      <h3>규칙</h3>
      <p>음식을 입으로 받으면 점수, 연속으로 받으면 콤보예요. 10콤보마다 점수 배율이 ×2, ×3… 최대 ×5까지 올라요.
      음식을 땅에 떨어뜨리거나 이상한 걸 먹으면 콤보가 끊겨요. 이상한 걸 먹으면 체력(하트 5개)이 깎이고, 다 깎이면 끝.
      시간이 갈수록 빨라지고 위험한 게 많아져요.</p>
      <h3>통통함</h3>
      <p>먹을수록 통통 게이지가 차요. 통통해지면 몸이 넓어져서 받기는 쉽지만 느려져요. 샐러드를 먹으면 가벼워져요.</p>
      <h3>음식</h3>
      <ul class="items">${Object.entries(FOODS).map(([k, d]) => itemRow('food', k, d)).join('')}</ul>
      <h3>특별한 것</h3>
      <ul class="items">${Object.entries(SPECIALS).map(([k, d]) => itemRow('special', k, d)).join('')}</ul>
      <h3>먹으면 안 되는 것</h3>
      <ul class="items">${Object.entries(BADS).map(([k, d]) => itemRow('bad', k, d)).join('')}</ul>
      <h3>코인과 꾸미기</h3>
      <p>한 판이 끝나면 점수 40점마다 1코인, 황금 사과 하나에 5코인을 받아요. 코인으로 귀, 머리 장식, 옷을 사서 모모를 꾸며요.</p>
    </div>
    <button class="btn block" data-act="back">돌아가기</button>`);
  paintIcons();
  bind({ back });
}

let shopTab = 'ear';
function shopScreen(back) {
  app.mode = 'shop';
  const s = app.save;
  const tab = SHOP[shopTab];
  show(`<div class="head"><h2>꾸미기</h2><span class="coin">${s.coins.toLocaleString('ko-KR')} 코인</span><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="shop">
      <div class="stage"><canvas id="pv"></canvas></div>
      <div class="shop-main">
        <div class="tabs">${Object.keys(SHOP).map((k) => `<button class="tab" data-act="tab" data-k="${k}" aria-pressed="${k === shopTab}">${SHOP[k].name}</button>`).join('')}</div>
        <ul class="goods">${tab.items.map((it) => {
          const own = s.own[shopTab].includes(it.id), on = s.eq[shopTab] === it.id;
          const sw = it.c ? `<i class="sw" style="background:${it.c}"></i>` : '';
          let btn;
          if (on) btn = `<button class="btn small" disabled>착용 중</button>`;
          else if (own) btn = `<button class="btn small" data-act="wear" data-id="${it.id}">착용</button>`;
          else btn = `<button class="btn small primary" data-act="buy" data-id="${it.id}" ${s.coins < it.price ? 'disabled' : ''}>${it.price.toLocaleString('ko-KR')} 코인</button>`;
          return `<li class="${on ? 'on' : ''}" data-act="try" data-id="${it.id}">${sw}<span>${it.name}</span>${btn}</li>`;
        }).join('')}</ul>
        <p class="hint">이름을 누르면 미리 입어볼 수 있어요.</p>
      </div>
    </div>`);
  preview('pv', 150, 190, {});
  bind({
    back,
    tab: (b) => { shopTab = b.dataset.k; shopScreen(back); },
    try: (b) => preview('pv', 150, 190, { [shopTab]: b.dataset.id }),
    wear: (b) => { s.eq[shopTab] = b.dataset.id; persist(); shopScreen(back); },
    buy: (b) => {
      const it = SHOP[shopTab].items.find((i) => i.id === b.dataset.id);
      if (!it || s.coins < it.price) return;
      s.coins -= it.price;
      s.own[shopTab].push(it.id);
      s.eq[shopTab] = it.id;
      persist();
      if (window.Syasi) Syasi.toast(it.name + '을(를) 샀어요!');
      shopScreen(back);
    }
  });
}

function pauseScreen() {
  if (app.mode !== 'play') return;
  app.mode = 'pause';
  show(`<div class="head"><h2>잠깐 멈춤</h2></div>
    <div class="btns col">
      <button class="btn primary block" data-act="resume">계속하기</button>
      <button class="btn block" data-act="retry">처음부터 다시</button>
      <button class="btn block danger" data-act="quit">그만하기</button>
    </div>`, 'narrow');
  bind({
    resume: resume,
    retry: startGame,
    quit: titleScreen
  });
}
function resume() { app.mode = 'play'; hideScreen(); $('pauseBtn').hidden = false; app.last = null; }

function resultScreen() {
  const G = app.G;
  app.mode = 'result';
  const coins = coinsFor(G.score, G.golds);
  app.save.coins += coins;
  persist();
  const b = app.best;
  const newBest = G.score > (b.s || 0);
  const nb = { s: Math.max(b.s || 0, G.score), c: Math.max(b.c || 0, G.maxCombo) };
  app.best = nb;
  try { localStorage.setItem(BEST_KEY, JSON.stringify(nb)); } catch (e) {}
  const mm = Math.floor(G.t / 60), ss = Math.floor(G.t % 60);
  show(`<div class="title">
    <canvas id="pv" aria-hidden="true"></canvas>
    <h1>${newBest ? '<em>최고 기록!</em>' : '배불러…'}</h1>
    <div class="big">${G.score.toLocaleString('ko-KR')}<small>점</small></div>
    <div class="stats">
      <div><b>${G.maxCombo}</b><span>최대 콤보</span></div>
      <div><b>${G.eaten}</b><span>먹은 것</span></div>
      <div><b>${mm}:${String(ss).padStart(2, '0')}</b><span>버틴 시간</span></div>
    </div>
    <p class="gain">+${coins.toLocaleString('ko-KR')} 코인 <span>(가진 코인 ${app.save.coins.toLocaleString('ko-KR')})</span></p>
    <div class="btns col">
      <button class="btn primary block" data-act="play">한 판 더</button><button class="btn block" data-syasi-share data-record="${G.score.toLocaleString('ko-KR')}점">📤 결과 공유</button>
      <div class="btns two">
        <button class="btn block" data-act="shop">꾸미기</button>
        <button class="btn block" data-act="title">처음으로</button>
      </div>
    </div>
  </div>`, 'narrow');
  preview('pv', 120, 150, { lose: !newBest, eat: newBest, fat: weightStep(G.weight).width - 1 });
  bind({ play: startGame, shop: () => shopScreen(resultScreenAgain), title: titleScreen });
}
// 상점에서 돌아오면 결과 대신 처음 화면으로 (코인을 두 번 받지 않게)
function resultScreenAgain() { titleScreen(); }

function startGame() {
  hideScreen();
  app.G = newGame(-app.oy / app.sc - 10);
  app.mode = 'play';
  app.readyT = 1.6;
  app.keys.l = app.keys.r = false;
  app.drag = null;
  app.last = null;
  $('pauseBtn').hidden = false;
}

$('pauseBtn').addEventListener('click', pauseScreen);
window.syasiLeaveGuard = () => (app.mode === 'play' || app.mode === 'pause') ? '게임 중이에요. 나가면 이번 판 점수와 코인은 사라져요. 나갈까요?' : '';

// ───────────── 입력 ─────────────

function updKey() { if (app.G) app.G.keyDir = (app.keys.r ? 1 : 0) - (app.keys.l ? 1 : 0); }
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
    if (app.mode === 'play') { pauseScreen(); e.preventDefault(); }
    else if (app.mode === 'pause' && e.key === 'Escape') { resume(); e.preventDefault(); }
    return;
  }
  if (app.mode !== 'play') return;
  const k = e.key.toLowerCase();
  if (k === 'arrowleft' || k === 'a') { app.keys.l = true; e.preventDefault(); }
  if (k === 'arrowright' || k === 'd') { app.keys.r = true; e.preventDefault(); }
  updKey();
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'arrowleft' || k === 'a') app.keys.l = false;
  if (k === 'arrowright' || k === 'd') app.keys.r = false;
  updKey();
});
window.addEventListener('blur', () => { app.keys.l = app.keys.r = false; updKey(); if (app.mode === 'play') pauseScreen(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && app.mode === 'play') pauseScreen(); });

const worldX = (cx) => (cx - app.ox) / app.sc;
cv.addEventListener('pointerdown', (e) => {
  if (app.mode !== 'play' || !app.G) return;
  if (e.pointerType === 'mouse') { app.G.target = worldX(e.clientX); return; }
  app.drag = { id: e.pointerId, x: e.clientX, px: app.G.px };
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
});
cv.addEventListener('pointermove', (e) => {
  if (app.mode !== 'play' || !app.G) return;
  if (e.pointerType === 'mouse') { app.G.target = worldX(e.clientX); return; }
  const d = app.drag;
  if (!d || d.id !== e.pointerId) return;
  app.G.target = d.px + ((e.clientX - d.x) / app.sc) * 1.25;
});
const endDrag = (e) => { if (app.drag && app.drag.id === e.pointerId) app.drag = null; };
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);

// ───────────── 그리기 ─────────────

const clouds = Array.from({ length: 6 }, () => ({ x: Math.random(), y: 0.08 + Math.random() * 0.45, s: 0.6 + Math.random() * 0.8, v: 0.005 + Math.random() * 0.008 }));
const stars = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random() * 0.7, r: 0.6 + Math.random() * 1.4, p: Math.random() * 6 }));

function drawBg(t) {
  // 밤하늘 (사이트 공통 색)
  ctx.fillStyle = '#1f1842';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(10,6,30,.35)'; ctx.fillRect(0, 0, W, H * 0.3);
  ctx.fillStyle = 'rgba(90,60,140,.18)'; ctx.fillRect(0, H * 0.55, W, H * 0.45);
  for (const st of stars) {
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 1.6 + st.p);
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.arc(st.x * W, st.y * H, st.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // 달
  ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(W - 70, 110, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(220,200,140,.45)';
  ctx.beginPath(); ctx.arc(W - 80, 102, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(W - 60, 122, 4, 0, Math.PI * 2); ctx.fill();
  // 옅은 구름
  for (const c of clouds) {
    const x = ((c.x + t * c.v) % 1.2) * (W + 200) - 150, y = c.y * H;
    ctx.fillStyle = 'rgba(200,180,255,.1)';
    for (const [dx, dy, r] of [[0, 0, 26], [26, -10, 30], [54, 0, 24], [26, 8, 26]]) {
      ctx.beginPath(); ctx.arc(x + dx * c.s, y + dy * c.s, r * c.s, 0, Math.PI * 2); ctx.fill();
    }
  }
  // 땅 (화면 전체 폭)
  const gy = app.oy + GROUND * app.sc;
  ctx.fillStyle = '#3f7a48'; ctx.fillRect(0, gy, W, H - gy);
  ctx.fillStyle = '#56a05c'; ctx.fillRect(0, gy, W, 6 * app.sc);
  ctx.fillStyle = '#4a3328'; ctx.fillRect(0, gy + 18 * app.sc, W, H);
  // 판 양옆이 넓으면 경계 표시
  if (app.ox > 8) {
    ctx.fillStyle = 'rgba(255,159,192,.18)';
    ctx.fillRect(app.ox - 3, 0, 3, gy);
    ctx.fillRect(app.ox + VW * app.sc, 0, 3, gy);
  }
}

function drawWorld() {
  const G = app.G, t = app.time;
  ctx.save();
  if (G.shake > 0) ctx.translate((Math.random() - 0.5) * 16 * G.shake, (Math.random() - 0.5) * 16 * G.shake);
  ctx.translate(app.ox, app.oy);
  ctx.scale(app.sc, app.sc);

  // 자석 범위
  if (G.magnet > 0) {
    ctx.fillStyle = `rgba(255,120,120,${0.05 + 0.03 * Math.sin(t * 6)})`;
    ctx.fillRect(G.px - 240, G.top, 480, CATCH_Y - G.top);
  }
  // 모모
  const ws = weightStep(G.weight);
  drawMomo(ctx, G.px, GROUND + 2, 1, {
    ...look(), t, fat: ws.width - 1, eat: G.eatT > 0, hurt: G.hurtT > 0, lose: G.over,
    walk: Math.abs(G.pvx) > 30, lean: G.pvx / 600, face: G.face
  });
  // 받는 폭 표시 (바닥에 옅게)
  const cw = catchWidth(G);
  ctx.fillStyle = 'rgba(255,255,255,.3)';
  rr(ctx, G.px - cw / 2, GROUND + 8, cw, 5, 2.5); ctx.fill();

  // 떨어지는 것
  for (const it of G.items) {
    if (it.kind === 'bad') drawDanger(ctx, it.x, it.y, it.r, t);
    drawItem(ctx, it.id, it.x, it.y, it.r, it.rot, t);
  }
  // 조각
  for (const p of G.parts) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // 글자
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  for (const tx of G.texts) {
    const k = tx.t / tx.life;
    ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
    ctx.font = `800 ${tx.big ? 26 : 19}px ${FONT}`;
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(60,35,20,.8)';
    ctx.strokeText(tx.text, tx.x, tx.y);
    ctx.fillStyle = tx.color;
    ctx.fillText(tx.text, tx.x, tx.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  if (G.flash > 0) { ctx.fillStyle = `rgba(255,60,60,${G.flash * 0.6})`; ctx.fillRect(0, 0, W, H); }
}

function heart(x, y, s, full) {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, s * 0.9);
  ctx.bezierCurveTo(-s * 1.3, s * 0.1, -s * 0.9, -s, 0, -s * 0.35);
  ctx.bezierCurveTo(s * 0.9, -s, s * 1.3, s * 0.1, 0, s * 0.9);
  ctx.fillStyle = full ? '#ff5c93' : 'rgba(255,255,255,.18)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = full ? '#fff' : 'rgba(255,255,255,.3)'; ctx.stroke();
  ctx.restore();
}

function drawHud() {
  const G = app.G, t = app.time;
  const left = Math.max(12, app.ox + 12), right = Math.min(W - 12, app.ox + VW * app.sc - 12);
  const top = 54;
  ctx.textBaseline = 'middle';
  // 점수 (가운데 위)
  ctx.textAlign = 'center';
  ctx.font = `800 30px ${FONT}`;
  ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(20,12,40,.9)'; ctx.lineJoin = 'round';
  const sx = W / 2;
  ctx.strokeText(G.score.toLocaleString('ko-KR'), sx, 26);
  ctx.fillStyle = '#fff'; ctx.fillText(G.score.toLocaleString('ko-KR'), sx, 26);
  // 콤보
  if (G.combo > 0) {
    const mul = comboMul(G.combo);
    const pop = 1 + Math.max(0, G.eatT) * 0.6;
    ctx.save(); ctx.translate(sx, 60); ctx.scale(pop, pop);
    ctx.font = `800 ${G.combo >= 10 ? 22 : 18}px ${FONT}`;
    const txt = G.combo + ' 콤보' + (mul > 1 ? '  ×' + mul : '');
    ctx.strokeText(txt, 0, 0);
    ctx.fillStyle = mul >= 3 ? '#ff8a5b' : mul > 1 ? '#ffd27a' : '#e4dcff';
    ctx.fillText(txt, 0, 0);
    ctx.restore();
  }
  // 하트 (왼쪽)
  for (let i = 0; i < MAX_HP; i++) heart(left + 14 + i * 26, top + 40, 10, i < G.hp);
  // 통통 게이지 (오른쪽)
  const gw = Math.min(120, (right - left) * 0.3), gx = right - gw, gy = top + 34;
  const ws = weightStep(G.weight);
  ctx.textAlign = 'right';
  ctx.font = `700 12px ${FONT}`;
  ctx.fillStyle = '#e4dcff';
  ctx.fillText('통통함 · ' + ws.name, right, gy - 10);
  ctx.fillStyle = 'rgba(255,255,255,.15)'; rr(ctx, gx, gy, gw, 10, 5); ctx.fill();
  ctx.fillStyle = G.weight >= 70 ? '#ff7a59' : G.weight >= 40 ? '#ffb347' : '#7cc25a';
  if (G.weight > 0.5) { rr(ctx, gx, gy, Math.max(10, gw * G.weight / 100), 10, 5); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.fillRect(gx + gw * 0.4, gy, 1.5, 10); ctx.fillRect(gx + gw * 0.7, gy, 1.5, 10);
  // 효과 시간
  let bx = left, by = top + 66;
  const buff = (label, left_, total, col) => {
    ctx.fillStyle = 'rgba(255,255,255,.12)'; rr(ctx, bx, by, 96, 22, 11); ctx.fill();
    ctx.fillStyle = col; rr(ctx, bx, by, 96 * left_ / total, 22, 11); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = `700 12px ${FONT}`;
    ctx.fillText(label + ' ' + left_.toFixed(1), bx + 48, by + 11);
    by += 28;
  };
  if (G.magnet > 0) buff('자석', G.magnet, MAGNET_T, 'rgba(255,120,120,.55)');
  if (G.slow > 0) buff('느릿느릿', G.slow, SLOW_T, 'rgba(120,190,255,.6)');
  ctx.textBaseline = 'alphabetic';

  // 시작 카운트
  if (app.readyT > 0) {
    ctx.textAlign = 'center';
    ctx.font = `800 44px ${FONT}`;
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(20,12,40,.9)';
    const s = app.readyT > 0.6 ? '준비~' : '냠냠!';
    ctx.strokeText(s, W / 2, H * 0.4);
    ctx.fillStyle = '#ff9fc0'; ctx.fillText(s, W / 2, H * 0.4);
  }
}

function frame(now) {
  const dt = app.last == null ? 0 : Math.min(0.05, (now - app.last) / 1000);
  app.last = now;
  app.time += dt;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawBg(app.time);
  const G = app.G;
  if (G && (app.mode === 'play' || app.mode === 'pause' || app.mode === 'result')) {
    if (app.mode === 'play') {
      if (app.readyT > 0) { app.readyT -= dt; step(G, 0); }
      else step(G, dt);
      if (G.over && G.overT > 1.3) { $('pauseBtn').hidden = true; resultScreen(); }
    }
    drawWorld();
    if (app.mode !== 'result') drawHud();
  } else {
    // 처음 화면 뒤: 모모가 서 있는 땅
    ctx.save();
    ctx.translate(app.ox, app.oy); ctx.scale(app.sc, app.sc);
    drawMomo(ctx, VW / 2, GROUND + 2, 1, { ...look(), t: app.time });
    ctx.restore();
  }
  requestAnimationFrame(frame);
}

load();
resize();
titleScreen();
requestAnimationFrame(frame);
