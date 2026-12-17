// 토토의 낚시 일기: 화면, 입력, 그리기, 저장
import { FISH, SPOTS, RODS, BAITS, RAR_NAME, RAR_COL } from './data.js';
import { newSession, step, pressDown, pressUp, reset } from './game.js';
import { drawChibi, rr, PALETTES } from '../../../assets/kemo/char.js';
import { show, hide, bind, canvas, paint, load, save, loop, label, C } from '../../../assets/kemo/ui.js';
import { sfx, beep, noise } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_fishing_save_v1', BEST_KEY = 'kemo_fishing_best';
const $ = (id) => document.getElementById(id);
const HERO = PALETTES.rabbit; // 토토 (케모미미 프렌즈)
const app = { mode: 'title', G: null, splash: [], save: Object.assign({ coins: 0, rod: 0, bait: 0, spot: 0, rods: [0], baits: [0], spots: [0], dex: {}, total: 0 }, load(SAVE_KEY, {})) };
window.__fs = app;

const cvs = canvas('cv');
const ctx = cvs.ctx;

function persist() { save(SAVE_KEY, app.save); save(BEST_KEY, Object.keys(app.save.dex).length); }

// ───────────── 물고기 그림 ─────────────
// x, y: 가운데, len: 길이(px), dir: 1 오른쪽 / -1 왼쪽, shadow: 그림자만
export function drawFish(c, F, x, y, len, dir, t, shadow) {
  c.save(); c.translate(x, y); c.scale(dir, 1);
  const L = len, H = { round: 0.62, puffer: 0.8, flat: 0.5, eel: 0.16, long: 0.3, big: 0.42, basic: 0.36, boot: 0.8 }[F.shape] * L;
  const [c1, c2] = F.c, sw = Math.sin(t * 6) * 0.25;
  if (shadow) c.fillStyle = 'rgba(5,10,25,.45)';
  if (F.glow && !shadow) { c.shadowColor = c1; c.shadowBlur = L * 0.3; }
  if (F.shape === 'boot') {
    const fc = shadow ? c.fillStyle : c1;
    c.fillStyle = fc; rr(c, -L * 0.2, -H * 0.5, L * 0.32, H * 0.8, 4); c.fill(); rr(c, -L * 0.2, H * 0.1, L * 0.62, H * 0.3, 6); c.fill();
    if (!shadow) { c.fillStyle = c2; c.fillRect(-L * 0.2, -H * 0.5, L * 0.32, H * 0.1); }
    c.restore(); return;
  }
  if (F.shape === 'eel') {
    c.strokeStyle = shadow ? 'rgba(5,10,25,.45)' : c1; c.lineWidth = H; c.lineCap = 'round';
    c.beginPath(); for (let i = 0; i <= 12; i++) { const k = i / 12, px = L * 0.5 - k * L, py = Math.sin(t * 5 + k * 6) * H * 0.6 * k; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
    if (!shadow) { c.fillStyle = '#1a1430'; c.beginPath(); c.arc(L * 0.42, -H * 0.15, H * 0.18, 0, Math.PI * 2); c.fill(); if (F.rainbow || F.c[1]) { c.strokeStyle = c2; c.lineWidth = H * 0.25; c.beginPath(); c.moveTo(L * 0.35, -H * 0.1); c.lineTo(-L * 0.45, Math.sin(t * 5 + 6) * H * 0.6 - H * 0.1); c.stroke(); } }
    c.restore(); return;
  }
  // 꼬리
  if (!shadow) c.fillStyle = c2;
  c.save(); c.translate(-L * 0.42, 0); c.rotate(sw);
  c.beginPath(); c.moveTo(0, 0); c.lineTo(-L * 0.2, -H * 0.45); c.lineTo(-L * 0.14, 0); c.lineTo(-L * 0.2, H * 0.45); c.closePath(); c.fill();
  c.restore();
  // 몸
  if (!shadow) {
    if (F.rainbow) { const g = c.createLinearGradient(-L / 2, 0, L / 2, 0); ['#ff7bac', '#ffd27a', '#6fdc8c', '#8fc4f0', '#b99cff'].forEach((col, i) => g.addColorStop(i / 4, col)); c.fillStyle = g; }
    else c.fillStyle = c1;
  }
  c.beginPath(); c.ellipse(0, 0, L * 0.46, H / 2, 0, 0, Math.PI * 2); c.fill();
  c.shadowBlur = 0;
  if (!shadow) {
    // 배와 무늬
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(L * 0.02, H * 0.18, L * 0.32, H * 0.2, 0, 0, Math.PI * 2); c.fill();
    if (F.shape !== 'puffer' && F.shape !== 'flat') { c.fillStyle = c2; c.globalAlpha = 0.6; c.beginPath(); c.ellipse(-L * 0.05, -H * 0.12, L * 0.3, H * 0.1, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; }
    if (F.shape === 'puffer') { c.fillStyle = c2; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; c.beginPath(); c.arc(Math.cos(a) * L * 0.38, Math.sin(a) * H * 0.42, L * 0.03, 0, Math.PI * 2); c.fill(); } }
    if (F.shape === 'flat') { c.fillStyle = c2; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-L * 0.25 + i * L * 0.1, (i % 2 ? 1 : -1) * H * 0.12, L * 0.035, 0, Math.PI * 2); c.fill(); } }
    // 지느러미
    c.fillStyle = c2; c.beginPath(); c.moveTo(-L * 0.1, -H * 0.45); c.quadraticCurveTo(L * 0.05, -H * 0.85, L * 0.15, -H * 0.42); c.fill();
    // 눈
    c.fillStyle = '#fff'; c.beginPath(); c.arc(L * 0.28, -H * 0.08, Math.max(2, L * 0.06), 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1a1430'; c.beginPath(); c.arc(L * 0.29, -H * 0.08, Math.max(1.2, L * 0.035), 0, Math.PI * 2); c.fill();
    if (F.id === 'catfish' || F.id === 'nebula' || F.id === 'loach') { c.strokeStyle = c2; c.lineWidth = 1.5; c.beginPath(); c.moveTo(L * 0.42, H * 0.05); c.quadraticCurveTo(L * 0.55, H * 0.2, L * 0.5, H * 0.4); c.moveTo(L * 0.42, H * 0.05); c.quadraticCurveTo(L * 0.6, 0, L * 0.62, H * 0.2); c.stroke(); }
  }
  c.restore();
}

// ───────────── 창 ─────────────
function setBar(on) { $('bar').hidden = !on; }
function titleScreen() {
  app.mode = 'title'; setBar(false);
  const sv = app.save;
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">토토의</div>
    <h1>낚시 <em>일기</em></h1>
    <p class="lead">토끼귀 소녀 '토토'와 느긋하게 낚시해요. 꾹 눌러 던지고, 찌가 쑥 들어가면 낚아채고, 줄이 끊어지지 않게 감아 올려요.</p>
    <div class="stats"><div><b>${Object.keys(sv.dex).length}/${FISH.length}</b><span>도감</span></div><div><b>${sv.total}</b><span>잡은 수</span></div><div><b>${sv.coins}</b><span>가진 냥</span></div></div>
    <div class="btns col"><button class="btn primary block" data-act="go">낚시하러 가기</button><button class="btn block" data-act="help">하는 방법</button></div>
  </div>`, 'narrow');
  paint($('pv'), 220, 110, (x) => { drawChibi(x, HERO, 70, 104, 92, { t: 0.5, arms: 'up', happy: true }); drawFish(x, FISH[4], 160, 60, 70, -1, 0); });
  bind({ go: startFishing, help: () => helpScreen(titleScreen) });
}
function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>던지기</h3><p>화면을 꾹 누르면 힘 막대가 오르내려요. 손을 떼면 던져요. 세게 던질수록 멀리, 깊이 가라앉아요. 물고기마다 사는 깊이가 달라요.</p>
      <h3>입질과 챔질</h3><p>찌가 톡톡 흔들리는 건 간 보는 중(이때 누르면 도망가요). 찌가 쑥 들어가고 <b>!</b>가 뜨면 바로 눌러 낚아채요.</p>
      <h3>감아올리기</h3><p>누르고 있으면 줄을 감아요. 긴장도가 빨간색까지 차면 줄이 끊어져요. 물고기가 세게 당길 땐 잠깐 손을 떼요. 너무 오래 놓으면 도망가요.</p>
      <h3>도감과 가게</h3><p>잡은 물고기는 바로 팔려서 냥이 돼요. 냥으로 낚싯대·미끼를 사고 새 장소를 열어요. 좋은 미끼일수록 귀한 물고기가 잘 와요.</p>
      <h3>키보드</h3><p><kbd>Space</kbd>로 누르기 대신, <kbd>B</kbd> 도감, <kbd>S</kbd> 가게, <kbd>M</kbd> 장소</p>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}

function dexScreen() {
  app.mode = 'menu'; setBar(false);
  const sv = app.save;
  show(`<div class="head"><h2>물고기 도감 <span class="muted" style="font-size:14px">${Object.keys(sv.dex).length}/${FISH.length}</span></h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    ${SPOTS.map((S, si) => `<p class="muted" style="margin:10px 0 6px;font-size:13px">${S.name}</p><div class="grid dex">${FISH.filter((F) => F.spot === si).map((F) => {
      const d = sv.dex[F.id];
      return `<div class="tile ${d ? 'on' : ''}"><canvas class="fc" data-id="${F.id}" data-k="${d ? 1 : 0}"></canvas><b>${d ? F.name : '???'}</b><span style="color:${RAR_COL[F.rar]}">${'★'.repeat(F.rar)}</span><span class="muted">${d ? `최대 ${d.max}cm · ${d.n}마리` : RAR_NAME[F.rar]}</span></div>`;
    }).join('')}</div>`).join('')}`, 'wide');
  document.querySelectorAll('canvas.fc').forEach((c) => { const F = FISH.find((f) => f.id === c.dataset.id); paint(c, 80, 50, (x) => drawFish(x, F, 40, 26, 62, 1, 0, c.dataset.k === '0')); });
  bind({ back: resume });
}

function shopScreen() {
  app.mode = 'menu'; setBar(false);
  const sv = app.save;
  const row = (kind, list, cur, own) => list.map((it, i) => {
    const has = own.includes(i), eq = cur === i;
    const extra = kind === 'rod' ? `감기 ${Math.round(it.reel * 100)} · 버티기 ${Math.round(it.tough * 100)}` : `귀한 물고기 ×${it.rare}`;
    return `<li class="${eq ? 'on' : ''}"><div class="grow"><b>${it.name}</b><span class="sub">${extra}</span></div>${eq ? '<span class="gold" style="font-weight:800">사용 중</span>' : has ? `<button class="btn small" data-act="eq" data-k="${kind}" data-i="${i}">쓰기</button>` : `<button class="btn small ${sv.coins >= it.cost ? 'primary' : ''}" data-act="buy" data-k="${kind}" data-i="${i}" ${sv.coins >= it.cost ? '' : 'disabled'}>${it.cost}냥</button>`}</li>`;
  }).join('');
  show(`<div class="head"><h2>낚시 가게</h2><span class="gold" style="font-weight:800">${sv.coins}냥</span><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <p class="muted" style="margin:0 0 6px;font-size:13px">낚싯대</p><ul class="list">${row('rod', RODS, sv.rod, sv.rods)}</ul>
    <p class="muted" style="margin:12px 0 6px;font-size:13px">미끼 (한 번 사면 계속 써요)</p><ul class="list">${row('bait', BAITS, sv.bait, sv.baits)}</ul>`, 'narrow');
  bind({
    back: resume,
    buy: (b) => { const k = b.dataset.k, i = +b.dataset.i, it = (k === 'rod' ? RODS : BAITS)[i]; if (sv.coins < it.cost) return; sv.coins -= it.cost; (k === 'rod' ? sv.rods : sv.baits).push(i); sv[k] = i; persist(); sfx.coin(); applyGear(); shopScreen(); },
    eq: (b) => { sv[b.dataset.k] = +b.dataset.i; persist(); applyGear(); shopScreen(); }
  });
}

function mapScreen() {
  app.mode = 'menu'; setBar(false);
  const sv = app.save;
  show(`<div class="head"><h2>낚시터</h2><span class="gold" style="font-weight:800">${sv.coins}냥</span><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <ul class="list">${SPOTS.map((S, i) => {
      const own = sv.spots.includes(i), here = sv.spot === i, found = FISH.filter((F) => F.spot === i && sv.dex[F.id]).length, all = FISH.filter((F) => F.spot === i).length;
      return `<li class="${here ? 'on' : ''}"><canvas class="sp" data-i="${i}"></canvas><div class="grow"><b>${S.name}</b><span class="sub">도감 ${found}/${all}</span></div>${here ? '<span class="gold" style="font-weight:800">여기</span>' : own ? `<button class="btn small primary" data-act="go" data-i="${i}">가기</button>` : `<button class="btn small ${sv.coins >= S.cost ? 'primary' : ''}" data-act="buy" data-i="${i}" ${sv.coins >= S.cost ? '' : 'disabled'}>${S.cost}냥</button>`}</li>`;
    }).join('')}</ul>`, 'narrow');
  document.querySelectorAll('canvas.sp').forEach((c) => { const S = SPOTS[+c.dataset.i]; paint(c, 54, 40, (x) => { const g = x.createLinearGradient(0, 0, 0, 40); g.addColorStop(0, S.sky[1]); g.addColorStop(0.45, S.sky[1]); g.addColorStop(0.46, S.water[0]); g.addColorStop(1, S.water[1]); x.fillStyle = g; rr(x, 0, 0, 54, 40, 8); x.fill(); }); });
  bind({
    back: resume,
    go: (b) => { sv.spot = +b.dataset.i; persist(); startFishing(); },
    buy: (b) => { const i = +b.dataset.i; if (sv.coins < SPOTS[i].cost) return; sv.coins -= SPOTS[i].cost; sv.spots.push(i); sv.spot = i; persist(); sfx.up(); startFishing(); }
  });
}

function caughtScreen(res) {
  app.mode = 'menu'; setBar(false);
  const sv = app.save, f = res.f, F = f.F;
  const d = sv.dex[F.id], isNew = !d, isBig = d && f.size > d.max;
  sv.dex[F.id] = { n: (d ? d.n : 0) + 1, max: Math.max(d ? d.max : 0, f.size) };
  sv.coins += res.price; sv.total++;
  persist();
  show(`<div class="title">
    ${isNew ? '<p class="gain" style="margin:0">✨ 새로운 물고기! ✨</p>' : isBig ? '<p class="gain" style="margin:0">최대 크기 갱신!</p>' : ''}
    <canvas id="pv"></canvas>
    <h1>${F.name}</h1>
    <p style="margin:0 0 6px;color:${RAR_COL[F.rar]};font-weight:800">${'★'.repeat(F.rar)} ${RAR_NAME[F.rar]}</p>
    <div class="stats"><div><b>${f.size}cm</b><span>크기</span></div><div><b class="gold">+${res.price}</b><span>냥</span></div><div><b>${Object.keys(sv.dex).length}/${FISH.length}</b><span>도감</span></div></div>
    <button class="btn primary block" data-act="ok">좋아요!</button></div>`, 'narrow');
  paint($('pv'), 240, 120, (x) => { drawFish(x, F, 120, 64, Math.min(200, 70 + f.sf * 60 + F.rar * 14), 1, 0.3); });
  bind({ ok: () => { reset(app.G); resume(); } });
  isNew ? sfx.win() : sfx.coin();
}

function resume() { hide(); app.mode = 'play'; setBar(true); }

function startFishing() {
  const sv = app.save;
  app.G = newSession(sv.spot, sv.rod, sv.bait);
  app.msg = null;
  resume();
}
function applyGear() { if (app.G) { app.G.rod = RODS[app.save.rod]; app.G.bait = BAITS[app.save.bait]; } }

// ───────────── 입력 ─────────────
function down() {
  if (app.mode !== 'play') return;
  const r = pressDown(app.G);
  if (r === 'charge') setBar(false);
  if (r === 'hook') { sfx.pop(); msg('낚았다! 꾹 눌러 감아요', C.gold); }
  if (r === 'scare') { msg('앗, 너무 일찍 당겼어요', C.bad); beep(240, 0.1, { vol: 0.1 }); }
  if (r === 'reelin') setBar(true);
}
function up() {
  if (app.mode !== 'play') return;
  const r = pressUp(app.G);
  if (r === 'cast') beep(700, 0.15, { type: 'sine', to: 300, vol: 0.12 });
}
cvs.cv.addEventListener('pointerdown', (e) => { e.preventDefault(); down(); });
window.addEventListener('pointerup', up);
window.addEventListener('pointercancel', up);
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) down(); }
  if (app.mode === 'play' && app.G.phase === 'idle') {
    if (e.code === 'KeyB') dexScreen(); else if (e.code === 'KeyS') shopScreen(); else if (e.code === 'KeyM') mapScreen();
  }
});
window.addEventListener('keyup', (e) => { if (e.code === 'Space') up(); });
$('dexBtn').onclick = dexScreen; $('shopBtn').onclick = shopScreen; $('mapBtn').onclick = mapScreen;

function msg(text, col) { app.msg = { text, col, t: 0 }; }

// ───────────── 그리기 ─────────────
function geo() {
  const { W, H } = cvs;
  const hz = Math.round(H * 0.3), landW = Math.max(110, W * 0.2), bottom = H - 70;
  return { W, H, hz, landW, wx: (x) => landW * 0.7 + x * (W - landW * 0.7 - 20), wy: (d) => hz + 34 + d * (bottom - hz - 50), bottom };
}

function render(t, dt) {
  const { W, H } = cvs;
  cvs.begin();
  const sv = app.save, S = SPOTS[app.G ? app.G.spot : sv.spot], G = app.G, L = geo();
  // 하늘
  let g = ctx.createLinearGradient(0, 0, 0, L.hz);
  g.addColorStop(0, S.sky[0]); g.addColorStop(1, S.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, L.hz);
  for (let i = 0; i < 50; i++) { ctx.globalAlpha = 0.3 + ((i * 37) % 10) / 15 + Math.sin(t + i) * 0.1; ctx.fillStyle = '#fff'; ctx.fillRect((i * 173) % W, (i * 71) % (L.hz - 10), 2, 2); }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(W * 0.8, L.hz * 0.35, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = S.sky[0]; ctx.beginPath(); ctx.arc(W * 0.8 + 9, L.hz * 0.35 - 6, 19, 0, Math.PI * 2); ctx.fill();
  // 물
  g = ctx.createLinearGradient(0, L.hz, 0, H);
  g.addColorStop(0, S.water[0]); g.addColorStop(1, S.water[1]);
  ctx.fillStyle = g; ctx.fillRect(0, L.hz, W, H - L.hz);
  ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) { const y = L.hz + 8 + i * 18; ctx.beginPath(); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, y + Math.sin(x * 0.03 + t * 1.5 + i) * 2); ctx.stroke(); }
  // 물고기 (그림자)
  if (G) for (const f of G.fish) {
    if (f.state === 'hooked') continue;
    const len = 18 + Math.min(70, f.size * 0.55);
    drawFish(ctx, f.F, L.wx(f.x), L.wy(f.d), len, f.dir, t + f.t, true);
    if (f.F.glow) { ctx.fillStyle = `rgba(255,240,200,${0.25 + Math.sin(t * 3 + f.t) * 0.15})`; ctx.beginPath(); ctx.arc(L.wx(f.x), L.wy(f.d), 3, 0, Math.PI * 2); ctx.fill(); }
  }
  // 바닥
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 40) ctx.lineTo(x, L.bottom + 10 + Math.sin(x * 0.05) * 8); ctx.lineTo(W, H); ctx.fill();
  // 땅과 주인공
  ctx.fillStyle = S.land; rr(ctx, -20, L.hz - 14, L.landW + 20, H - L.hz + 14, 20); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(0, L.hz - 14, L.landW, 6);
  const px = L.landW - 34, py = L.hz - 12;
  const phase = G ? G.phase : 'idle';
  drawChibi(ctx, HERO, px, py, 84, { t, arms: phase === 'fight' ? 'up' : 'front', happy: phase === 'caught', lean: phase === 'fight' ? -0.4 : 0 });
  // 낚싯대와 줄
  const tipX = px + 44, tipY = py - 92 + (phase === 'fight' ? Math.sin(t * 20) * 3 : 0);
  ctx.strokeStyle = '#8a5a32'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(px + 8, py - 40); ctx.lineTo(tipX, tipY); ctx.stroke();
  if (G && G.hook) {
    let bx, by;
    if (phase === 'cast') { const k = G.castT / 0.6; bx = tipX + (L.wx(G.hook.x) - tipX) * k; by = tipY + (L.hz + 2 - tipY) * k - Math.sin(k * Math.PI) * 80; }
    else { bx = L.wx(G.hook.x); by = L.hz + 2; }
    let dip = 0;
    if (G.target && G.target.state === 'nibble') dip = Math.max(0, Math.sin(t * 25)) * 4 * (G.target.nt < 0.2 ? 1 : 0.3);
    if (phase === 'bite') dip = 12;
    if (phase === 'fight') { bx = L.wx(G.fight.f.x); by = L.hz + 4 + Math.sin(t * 18) * 3; }
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.quadraticCurveTo((tipX + bx) / 2, Math.min(tipY, by) + (phase === 'fight' ? 0 : 40), bx, by + dip); ctx.stroke();
    if (phase !== 'cast') {
      // 물속 줄과 바늘
      const hy = phase === 'fight' ? L.wy(G.fight.f.d) : L.wy(G.hook.d);
      ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(bx, by + dip); ctx.lineTo(bx, hy); ctx.stroke(); ctx.setLineDash([]);
      if (phase === 'fight') drawFish(ctx, G.fight.f.F, bx, hy, 18 + Math.min(70, G.fight.f.size * 0.55), Math.sin(t * 4) > 0 ? 1 : -1, t * 3, true);
      else { ctx.strokeStyle = '#ddd'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bx - 3, hy, 4, 0, Math.PI); ctx.stroke(); ctx.fillStyle = '#ff9a9a'; ctx.beginPath(); ctx.arc(bx, hy - 2, 3, 0, Math.PI * 2); ctx.fill(); }
    }
    // 찌
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by + dip, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff5a7a'; ctx.beginPath(); ctx.arc(bx, by + dip, 6, Math.PI, 0); ctx.fill();
    if (phase === 'bite') label(ctx, '!', bx, by - 30, { size: 40, color: C.gold, lw: 6 });
  }
  // 물보라
  for (const s of app.splash) { s.t += dt; const k = s.t / 0.6; ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(s.x, s.y, 10 + k * 30, 3 + k * 8, 0, 0, Math.PI * 2); ctx.stroke(); }
  app.splash = app.splash.filter((s) => s.t < 0.6);

  if (!G) return;
  // 위쪽 정보
  label(ctx, `${sv.coins}냥`, W - 70, 24, { size: 18, align: 'right', color: C.gold, lw: 4 });
  const ty = W < 520 ? 66 : 24; // 좁은 화면은 왼쪽 위 홈·공유 버튼 아래로
  label(ctx, S.name, W / 2, ty, { size: 16, color: '#fff', lw: 4 });
  label(ctx, `${RODS[sv.rod].name} · ${BAITS[sv.bait].name}`, W / 2, ty + 22, { size: 12, color: C.muted, lw: 3 });
  // 힘 모으기
  if (phase === 'charge') {
    const bx2 = px - 50, by2 = py - 140, h = 110;
    ctx.fillStyle = 'rgba(0,0,0,.5)'; rr(ctx, bx2, by2, 16, h, 8); ctx.fill();
    const gg = ctx.createLinearGradient(0, by2 + h, 0, by2); gg.addColorStop(0, C.good); gg.addColorStop(1, C.pink);
    ctx.fillStyle = gg; rr(ctx, bx2, by2 + h * (1 - G.pow), 16, h * G.pow, 8); ctx.fill();
    label(ctx, '떼면 던지기', px, by2 - 14, { size: 14, color: '#fff', lw: 4 });
    // 떨어질 곳 미리보기
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.setLineDash([4, 6]);
    const ex = L.wx(0.22 + G.pow * 0.7), ey = L.wy(0.12 + G.pow * 0.86);
    ctx.beginPath(); ctx.moveTo(ex, L.hz); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(ex, ey, 5, 0, Math.PI * 2); ctx.fill();
  }
  // 싸움
  if (phase === 'fight') {
    const fi = G.fight, gx = W - 46, gy = L.hz + 30, gh = Math.min(260, L.bottom - L.hz - 60);
    ctx.fillStyle = 'rgba(0,0,0,.5)'; rr(ctx, gx, gy, 22, gh, 11); ctx.fill();
    ctx.fillStyle = 'rgba(255,123,138,.35)'; rr(ctx, gx, gy, 22, gh * 0.2, 11); ctx.fill();
    ctx.fillStyle = fi.T > 0.8 ? C.bad : fi.T > 0.55 ? C.gold : C.good;
    rr(ctx, gx + 3, gy + gh * (1 - Math.min(1, fi.T)) + 3, 16, Math.max(0, gh * Math.min(1, fi.T) - 6), 8); ctx.fill();
    label(ctx, '긴장도', gx + 11, gy - 14, { size: 12, color: '#fff', lw: 3 });
    // 진행 막대
    const pw = Math.min(360, W - 140), pxx = (W - pw) / 2, pyy = L.bottom + 18;
    ctx.fillStyle = 'rgba(0,0,0,.5)'; rr(ctx, pxx, pyy, pw, 16, 8); ctx.fill();
    ctx.fillStyle = C.sky; rr(ctx, pxx, pyy, pw * Math.max(0, Math.min(1, fi.P)), 16, 8); ctx.fill();
    label(ctx, fi.hold ? '감는 중…' : (fi.burst > 0 ? '세게 당겨요! 잠깐 놓기' : '꾹 눌러 감기'), W / 2, pyy - 16, { size: 16, color: fi.burst > 0 ? C.bad : '#fff', lw: 4 });
  } else if (phase === 'idle') label(ctx, '꾹 눌렀다 떼서 던지기', W / 2, L.hz + (L.bottom - L.hz) * 0.5, { size: 18, color: 'rgba(255,255,255,.75)', lw: 4 });
  else if (phase === 'wait') label(ctx, '찌가 쑥 들어가면 누르기', W / 2, L.bottom + 26, { size: 14, color: C.muted, lw: 3 });
  // 알림
  if (app.msg) { app.msg.t += dt; const m = app.msg; if (m.t > 1.6) app.msg = null; else { ctx.globalAlpha = Math.min(1, (1.6 - m.t) * 3); label(ctx, m.text, W / 2, L.hz - 40, { size: 20, color: m.col, lw: 5 }); ctx.globalAlpha = 1; } }
}

loop((dt, now) => {
  if (app.mode === 'play' && app.G) {
    const ev = step(app.G, dt), L = geo();
    for (const e of ev) {
      if (e.type === 'splash') { noise(0.25, { freq: 900, vol: 0.2 }); app.splash.push({ x: L.wx(app.G.hook.x), y: L.hz + 2, t: 0 }); }
      else if (e.type === 'nibble') beep(420, 0.04, { type: 'sine', vol: 0.08 });
      else if (e.type === 'bite') { beep(880, 0.12, { type: 'square', vol: 0.15 }); app.splash.push({ x: L.wx(app.G.hook.x), y: L.hz + 2, t: 0 }); if (navigator.vibrate) navigator.vibrate(60); }
      else if (e.type === 'miss') msg('미끼만 먹고 도망갔어요', C.muted);
      else if (e.type === 'burst') noise(0.2, { freq: 600, vol: 0.12 });
      else if (e.type === 'snap') { sfx.hurt(); msg('줄이 끊어졌어요!', C.bad); setTimeout(() => { reset(app.G); setBar(true); }, 900); }
      else if (e.type === 'escape') { beep(300, 0.2, { vol: 0.1 }); msg('도망갔어요…', C.muted); setTimeout(() => { reset(app.G); setBar(true); }, 900); }
      else if (e.type === 'caught') { const res = app.G.result; app.splash.push({ x: L.wx(res.f.x), y: L.hz, t: 0 }); setTimeout(() => caughtScreen(res), 350); }
    }
  }
  if (app.G || app.mode === 'title') render(now, dt);
});

window.syasiLeaveGuard = () => (app.mode === 'play' && app.G && app.G.phase === 'fight') ? '물고기와 씨름 중이에요. 나갈까요?' : '';
titleScreen();
