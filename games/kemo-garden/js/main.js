// 토토의 정원: 화면, 입력, 그리기, 저장 (꺼 둔 동안에도 꽃이 자람: 심은 시각으로 계산)
import { FLOWERS, F, BASE, UPGRADES, upCost, growTime, sellPrice, crossChance, cols, newSave, seedOpen, progress, left, plant, water, harvest, buyUp, bloomedSince, dexCount, fmtTime, recipeFor } from './game.js';
import { drawHead, drawPlant } from './draw.js';
import { drawChibi, PALETTES, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, canvas, paint, load, save, loop, toast, C } from '../../../assets/kemo/ui.js';
import { sfx, beep } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_garden_save_v1', BEST_KEY = 'kemo_garden_best';
const $ = (id) => document.getElementById(id);
const app = { mode: 'title', s: null, L: null, fx: [], toto: { x: 0, y: 0, tx: 0, ty: 0, face: 1, happy: 0 }, bloomed: new Set() };
window.__garden = app;
const cvs = canvas('cv', () => layout()), ctx = cvs.ctx;

function loadSave() {
  const s = load(SAVE_KEY, null);
  if (!s || !Array.isArray(s.plots)) return newSave(Date.now());
  s.seeds = s.seeds || {}; s.dex = s.dex || {}; s.up = s.up || {};
  return s;
}
app.s = loadSave();
function persist() { app.s.last = Date.now(); save(SAVE_KEY, app.s); save(BEST_KEY, dexCount(app.s)); }

// 밭 자리
function layout() {
  const s = app.s; if (!s) return;
  const n = s.plots.length, c = cols(n), r = Math.ceil(n / c);
  const top = cvs.W <= 600 ? 104 : 64, bot = 150;
  const size = Math.floor(Math.max(56, Math.min(130, (cvs.W - 40) / c, (cvs.H - top - bot) / r)));
  const gw = size * c, gh = size * r;
  const x0 = Math.round((cvs.W - gw) / 2), y0 = Math.round(top + Math.max(0, (cvs.H - top - bot - gh) / 2));
  app.L = { size, c, r, x0, y0, gw, gh };
  if (!app.toto.x) { app.toto.x = app.toto.tx = x0 + size * 0.2; app.toto.y = app.toto.ty = y0 + gh + 4; }
}
const plotXY = (i) => { const L = app.L; return [L.x0 + (i % L.c) * L.size, L.y0 + Math.floor(i / L.c) * L.size]; };

// ───────────── 창 ─────────────
function titleScreen(msg) {
  app.mode = 'title'; setPlayUI(false);
  const s = app.s, now = Date.now(), ready = s.plots.filter((p) => p && progress(p, now) >= 1).length;
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">토토의</div>
    <h1>정원</h1>
    <p class="lead">${msg || '씨앗을 심고 기다리면 꽃이 피어요.<br>게임을 꺼 둔 동안에도 꽃은 자라요!'}</p>
    <div class="stats"><div><b>${dexCount(s)}/${FLOWERS.length}</b><span>모은 꽃</span></div><div><b>${s.coins.toLocaleString()}</b><span>코인</span></div><div><b>${ready}</b><span>핀 꽃</span></div></div>
    <div class="btns col">
      <button class="btn primary block" data-act="go">정원으로</button>
      <button class="btn block" data-act="help">하는 방법</button>
    </div></div>`, 'narrow');
  paint($('pv'), 240, 100, (x) => {
    drawChibi(x, PALETTES.rabbit, 120, 96, 86, { t: 1, arms: 'up', happy: true });
    x.save(); x.translate(40, 70); drawHead(x, 'tulip', 44, 0); x.restore();
    x.save(); x.translate(200, 64); drawHead(x, 'sunflower', 48, 0); x.restore();
    x.save(); x.translate(26, 34); drawHead(x, 'daisy', 30, 0); x.restore();
    x.save(); x.translate(214, 24); drawHead(x, 'cherry', 30, 0); x.restore();
  });
  bind({ go: garden, help: () => helpScreen(() => titleScreen(msg)) });
}
function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>심기</h3>
      <p>아래에서 씨앗을 고르고 빈 밭을 눌러요. 기본 씨앗은 코인으로 사서 바로 심어요. 꽃을 한 번 피우면 다음 씨앗이 열려요.</p>
      <h3>물 주기</h3>
      <p>💧 표시가 있는 새싹을 누르면 물을 줘요. 남은 시간이 ${Math.round(0.25 * 100)}% 줄어요 (한 번만).</p>
      <h3>수확</h3>
      <p>꽃이 피면 눌러서 팔아요. 시간은 진짜 시계로 흘러서 <b>게임을 꺼 둔 동안에도</b> 꽃이 자라요. 오래 걸리는 꽃은 자기 전에 심어 두세요.</p>
      <h3>새 꽃 만들기</h3>
      <p>서로 다른 꽃 두 송이가 <b>바로 옆 칸에 함께 피어 있을 때</b> 하나를 수확하면, 짝이 맞으면 새 씨앗이 나올 때가 있어요. 도감에서 힌트를 볼 수 있어요.</p>
      <h3>가게</h3>
      <p>흙·포장·꿀벌 친구·밭 늘리기로 정원을 키워요.</p>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}
function dexScreen() {
  app.mode = 'menu'; setPlayUI(false);
  const s = app.s;
  const hint = (f) => {
    if (!f.from) return `씨앗 ${f.seed}코인`;
    const [a, b] = f.from;
    if (s.dex[a] && s.dex[b]) return `${F[a].name} + ${F[b].name}`;
    if (s.dex[a] || s.dex[b]) return `${F[s.dex[a] ? a : b].name} + ?`;
    return '? + ?';
  };
  show(`<div class="head"><h2>꽃 도감 ${dexCount(s)}/${FLOWERS.length}</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="dex">${FLOWERS.map((f) => `<div class="tile ${s.dex[f.id] ? '' : 'no'}"><canvas data-f="${f.id}"></canvas><b>${s.dex[f.id] ? f.name : '???'}</b><small>${s.dex[f.id] ? `${s.dex[f.id]}송이 · ${fmtTime(growTime(f.id, s))}` : ''}${f.from ? `<br>${hint(f)}` : (s.dex[f.id] ? '' : hint(f))}</small></div>`).join('')}</div>
    <p class="muted" style="font-size:13px;margin:10px 0 0">새 꽃은 두 꽃이 옆 칸에 함께 피어 있을 때 수확하면 씨앗이 나와요.</p>
    <button class="btn primary block" data-act="back" style="margin-top:12px">정원으로</button>`, 'narrow');
  document.querySelectorAll('.dex canvas').forEach((cv) => {
    const id = cv.dataset.f, known = !!s.dex[id];
    paint(cv, 52, 52, (x) => { x.translate(26, 26); if (!known) { x.globalAlpha = 0.9; x.filter = 'brightness(0) opacity(.35)'; } drawHead(x, id, 50, 0); });
  });
  bind({ back: garden });
}
function shopScreen() {
  app.mode = 'menu'; setPlayUI(false);
  const s = app.s;
  show(`<div class="head"><h2>가게</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <p class="muted" style="margin:0 0 10px">가진 코인 <b style="color:var(--gold)">🪙 ${s.coins.toLocaleString()}</b></p>
    <div class="ups">${UPGRADES.map((u) => { const lv = s.up[u.id] || 0, max = lv >= u.max, c = upCost(u, lv);
      return `<div class="up"><div><b>${u.name} <span class="muted">Lv.${lv}/${u.max}</span></b><small>${u.desc}${u.id === 'luck' ? ` (지금 ${Math.round(crossChance(s) * 100)}%)` : ''}</small></div>
      <button class="btn ${max ? '' : 'gold'}" data-act="buy" data-u="${u.id}" ${max || s.coins < c ? 'disabled' : ''}>${max ? '최고' : '🪙 ' + c.toLocaleString()}</button></div>`; }).join('')}</div>
    <button class="btn primary block" data-act="back" style="margin-top:12px">정원으로</button>`, 'narrow');
  bind({ back: garden, buy: (b) => { if (buyUp(s, b.dataset.u)) { sfx.up(); persist(); layout(); } shopScreen(); } });
}
function garden() { hide(); app.mode = 'play'; setPlayUI(true); seedBar(); info(); }
function setPlayUI(on) { $('bar').hidden = !on; $('coin').hidden = !on; $('pauseBtn').hidden = !on; }
function info() {
  const s = app.s, now = Date.now();
  $('coin').textContent = `🪙 ${s.coins.toLocaleString()}`;
  const ready = s.plots.filter((p) => p && progress(p, now) >= 1).length;
  $('allBtn').disabled = !ready;
  $('allBtn').textContent = ready ? `🌸 모두 수확 ${ready}` : '🌸 모두 수확';
}
// 씨앗 고르기 줄: 기본 씨앗(열린 것) + 가진 새 씨앗
function seedBar() {
  const s = app.s;
  const list = [...BASE.filter((f) => seedOpen(s, f.id)), ...FLOWERS.filter((f) => f.from && s.seeds[f.id] > 0)];
  if (!list.some((f) => f.id === s.sel)) s.sel = list[0].id;
  $('seeds').innerHTML = list.map((f) => `<button type="button" class="seed ${f.from ? 'hy' : ''} ${f.id === s.sel ? 'on' : ''}" data-f="${f.id}"><canvas></canvas><b>${f.name}</b><small>${f.from ? `씨앗 ${s.seeds[f.id]}개` : `🪙 ${f.seed}`}</small></button>`).join('')
    + (BASE.some((f) => !seedOpen(s, f.id)) ? `<button type="button" class="seed" disabled><canvas></canvas><b>???</b><small>꽃을 피우면</small></button>` : '');
  $('seeds').querySelectorAll('.seed').forEach((b) => {
    const id = b.dataset.f;
    paint(b.querySelector('canvas'), 34, 34, (x) => { x.translate(17, 17); if (id) drawHead(x, id, 32, 0); else { x.fillStyle = C.muted; x.font = '800 18px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 0, 1); } });
    if (id) b.onclick = () => { s.sel = id; sfx.click(); seedBar(); };
  });
}

// ───────────── 누르기 ─────────────
function tapPlot(i) {
  const s = app.s, now = Date.now(), p = s.plots[i];
  const [px, py] = plotXY(i), sz = app.L.size;
  app.toto.tx = px + sz * 0.15; app.toto.ty = py + sz * 0.98;
  if (!p) {
    const f = F[s.sel];
    if (plant(s, i, s.sel, now)) { beep(520, 0.08, { type: 'triangle', to: 780, vol: 0.18 }); fxText(i, f.from ? `${f.name} 심었어요` : `−${f.seed}`, f.from ? C.pink : C.muted); if (f.from) seedBar(); }
    else { sfx.hurt(); toast(f.from ? '씨앗이 없어요' : `코인이 모자라요 (🪙 ${f.seed})`); }
  } else if (progress(p, now) >= 1) {
    doHarvest(i, now);
  } else if (water(s, i, now)) {
    beep(900, 0.12, { type: 'sine', to: 500, vol: 0.18 }); app.fx.push({ k: 'drop', i, t: 0 }); fxText(i, '물 주기 💧', C.sky);
  } else fxText(i, `${fmtTime(left(p, now))} 남았어요`, C.muted);
  persist(); info();
}
function doHarvest(i, now) {
  const s = app.s, r = harvest(s, i, now);
  if (!r) return;
  app.bloomed.delete(i);
  sfx.coin(); app.toto.happy = 1.2;
  fxText(i, `+${r.gain}`, C.gold);
  if (r.first) { setTimeout(() => sfx.win(), 150); fxText(i, `새 꽃! ${F[r.f].name}`, C.pink, 0.35); }
  if (r.seed) { setTimeout(() => sfx.up(), 300); fxText(i, `씨앗 발견! ${F[r.seed].name}`, '#9ff0c0', r.first ? 0.7 : 0.35); toast(`새 씨앗: ${F[r.seed].name}! 아래 씨앗 줄에 생겼어요.`); }
  if (r.first || r.seed) seedBar();
}
function fxText(i, txt, col, delay = 0) { app.fx.push({ k: 'text', i, txt, col, t: -delay }); }
$('allBtn').onclick = () => {
  const now = Date.now();
  // 교배가 되도록 짝이 있는 꽃부터 수확
  const order = app.s.plots.map((p, i) => i).filter((i) => app.s.plots[i] && progress(app.s.plots[i], now) >= 1);
  order.forEach((i, k) => setTimeout(() => { if (app.s.plots[i] && progress(app.s.plots[i], Date.now()) >= 1) { doHarvest(i, Date.now()); persist(); info(); } }, k * 90));
};
$('dexBtn').onclick = dexScreen;
$('shopBtn').onclick = shopScreen;
$('pauseBtn').onclick = () => { if (app.mode === 'play') titleScreen(); };
cvs.cv.addEventListener('pointerdown', (e) => {
  if (app.mode !== 'play' || !app.L) return;
  const L = app.L, cx = Math.floor((e.clientX - L.x0) / L.size), cy = Math.floor((e.clientY - L.y0) / L.size);
  if (cx < 0 || cy < 0 || cx >= L.c || cy >= L.r) return;
  const i = cy * L.c + cx;
  if (i < app.s.plots.length) tapPlot(i);
});

// ───────────── 그리기 ─────────────
function drawGarden(t, dt) {
  const s = app.s, L = app.L, now = Date.now();
  // 울타리 풀밭
  ctx.fillStyle = '#2c4a3a'; rr(ctx, L.x0 - 10, L.y0 - 10, L.gw + 20, L.gh + 20, 18); ctx.fill();
  ctx.strokeStyle = '#d8c08a'; ctx.lineWidth = 3; rr(ctx, L.x0 - 10, L.y0 - 10, L.gw + 20, L.gh + 20, 18); ctx.stroke();
  s.plots.forEach((p, i) => {
    const [x, y] = plotXY(i), sz = L.size, pad = sz * 0.07;
    ctx.fillStyle = '#6a4a34'; rr(ctx, x + pad, y + pad, sz - pad * 2, sz - pad * 2, sz * 0.12); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.14)'; for (let k = 1; k < 3; k++) ctx.fillRect(x + pad * 2, y + pad + (sz - pad * 2) * k / 3, sz - pad * 4, 2);
    if (!p) { ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.font = `700 ${sz * 0.22}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('+', x + sz / 2, y + sz / 2); return; }
    const pr = progress(p, now);
    if (pr >= 1 && !app.bloomed.has(i)) { app.bloomed.add(i); if (app.mode === 'play') beep(1200, 0.08, { type: 'sine', vol: 0.1 }); info(); }
    if (pr >= 1) { const g = ctx.createRadialGradient(x + sz / 2, y + sz * 0.45, 2, x + sz / 2, y + sz * 0.45, sz * 0.5); g.addColorStop(0, 'rgba(255,230,150,.35)'); g.addColorStop(1, 'rgba(255,230,150,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, sz, sz); }
    drawPlant(ctx, p.f, x + sz / 2, y + sz * 0.8, sz, pr, t);
    if (pr < 1) {
      ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(ctx, x + pad * 1.5, y + sz - pad - 8, sz - pad * 3, 5, 3); ctx.fill();
      ctx.fillStyle = p.w ? C.sky : '#9ad49a'; rr(ctx, x + pad * 1.5, y + sz - pad - 8, (sz - pad * 3) * pr, 5, 3); ctx.fill();
      ctx.fillStyle = '#f3efff'; ctx.font = `700 ${Math.max(10, sz * 0.12)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(fmtTime(left(p, now)), x + sz / 2, y + pad + sz * 0.16);
      if (!p.w) { ctx.font = `${sz * 0.17}px sans-serif`; ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 3); ctx.fillText('💧', x + sz - pad - sz * 0.12, y + pad + sz * 0.38); ctx.globalAlpha = 1; }
    } else { ctx.fillStyle = C.gold; ctx.font = `800 ${Math.max(10, sz * 0.12)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(`🪙${sellPrice(p.f, s)}`, x + sz / 2, y + pad + sz * 0.16); }
  });
  // 나비 친구들 (핀 꽃 위를 날아다님)
  const open = s.plots.map((p, i) => i).filter((i) => s.plots[i] && progress(s.plots[i], now) >= 1);
  for (let k = 0; k < Math.min(3, open.length); k++) {
    const i = open[(k * 7 + Math.floor(t / 6)) % open.length], [x, y] = plotXY(i), sz = L.size;
    const bx = x + sz / 2 + Math.sin(t * 1.3 + k * 2) * sz * 0.3, by = y + sz * 0.3 + Math.cos(t * 1.9 + k) * sz * 0.15, fl = Math.abs(Math.sin(t * 12 + k));
    ctx.fillStyle = ['#ffd27a', '#ff9fc0', '#9fd8ff'][k];
    ctx.beginPath(); ctx.ellipse(bx - 4, by, 5 * fl + 1, 4, 0, 0, 7); ctx.ellipse(bx + 4, by, 5 * fl + 1, 4, 0, 0, 7); ctx.fill();
  }
  // 토토
  const T = app.toto;
  T.x += (T.tx - T.x) * Math.min(1, dt * 5); T.y += (T.ty - T.y) * Math.min(1, dt * 5);
  if (Math.abs(T.tx - T.x) > 2) T.face = T.tx > T.x ? 1 : -1;
  T.happy = Math.max(0, T.happy - dt);
  drawChibi(ctx, PALETTES.rabbit, T.x, T.y, L.size * 0.62, { t, walk: Math.hypot(T.tx - T.x, T.ty - T.y) > 3, happy: T.happy > 0, arms: T.happy > 0 ? 'up' : 'down', flip: T.face < 0 });
  // 효과
  for (const f of app.fx) {
    f.t += dt;
    if (f.t < 0) continue;
    const [x, y] = plotXY(f.i), sz = L.size;
    if (f.k === 'text') {
      ctx.globalAlpha = Math.max(0, 1 - f.t / 1.5); ctx.font = `800 ${Math.max(13, sz * 0.15)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const hw = ctx.measureText(f.txt).width / 2 + 6, tx = Math.max(hw, Math.min(cvs.W - hw, x + sz / 2)), ty = y + sz * 0.35 - f.t * 30;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(26,20,48,.9)'; ctx.strokeText(f.txt, tx, ty); ctx.fillStyle = f.col; ctx.fillText(f.txt, tx, ty); ctx.globalAlpha = 1;
    } else if (f.k === 'drop') {
      ctx.fillStyle = `rgba(143,196,240,${1 - f.t})`;
      for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x + sz * (0.3 + k * 0.1), y + sz * 0.2 + f.t * sz * 0.6 + (k % 2) * 8, 3, 0, 7); ctx.fill(); }
    }
  }
  app.fx = app.fx.filter((f) => f.t < 1.5);
}
let tick = 0;
function draw(t, dt) {
  cvs.begin();
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, cvs.W, cvs.H);
  // 밤하늘 별
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  for (let k = 0; k < 40; k++) { const x = (k * 97.3) % cvs.W, y = (k * 53.7) % (cvs.H * 0.9); ctx.globalAlpha = 0.3 + 0.3 * Math.sin(t * 1.5 + k); ctx.fillRect(x, y, 2, 2); }
  ctx.globalAlpha = 1;
  if (!app.L || app.mode === 'title') return;
  drawGarden(t, dt);
  tick += dt;
  if (tick > 1) { tick = 0; if (app.mode === 'play') info(); }
}

loop((dt, t) => draw(t, dt));
// 꺼 둔 사이에 핀 꽃 알려 주기
const now0 = Date.now(), away = now0 - (app.s.last || now0), bl = bloomedSince(app.s, app.s.last || now0, now0);
layout();
app.s.plots.forEach((p, i) => { if (p && progress(p, now0) >= 1) app.bloomed.add(i); });
addEventListener('pagehide', persist);
document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
setInterval(() => { if (app.mode === 'play') persist(); }, 15000);
app.tap = tapPlot; app.garden = garden;
titleScreen(away > 60000 && bl > 0 ? `토토가 기다렸어요! 자리를 비운 ${fmtTime(away / 1000)} 동안<br><b style="color:var(--gold)">${bl}송이</b>가 피었어요.` : undefined);
