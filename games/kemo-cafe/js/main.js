// 케모미미 카페: 화면, 입력, 그리기, 저장
import { MENU, STATIONS, UPGRADES, OWNER, DAY_LEN, target } from './data.js';
import { newDay, step, useStation, dropTray, serve, menuFor } from './game.js';
import { drawChibi, drawBust, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, canvas, paint, load, save, loop, label, C, FONT } from '../../../assets/kemo/ui.js';
import { sfx, beep } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_cafe_save_v1', BEST_KEY = 'kemo_cafe_best';
const $ = (id) => document.getElementById(id);
const app = { mode: 'title', G: null, pops: [], L: null, save: Object.assign({ day: 1, coins: 0, up: {}, stars: {} }, load(SAVE_KEY, {})) };
window.__cf = app;

const cvs = canvas('cv', () => { app.L = null; });
const ctx = cvs.ctx;

function persist() { save(SAVE_KEY, app.save); save(BEST_KEY, app.save.day); }

// ───────────── 배치 (논리 좌표) ─────────────
function geo() {
  if (app.L) return app.L;
  const { W, H } = cvs, G = app.G;
  const land = W / H > 1.05;
  const LW = land ? 1280 : 720, LH = land ? 760 : 1200;
  const s = Math.min(W / LW, H / LH), ox = (W - LW * s) / 2, oy = (H - LH * s) / 2;
  const n = G ? G.stations.length : 8;
  const cols = land ? Math.min(n, Math.ceil(n / 2) <= 5 ? Math.ceil(n / 2) : 6) : 4;
  const rows = Math.ceil(n / cols);
  const gx = 30, gy = land ? 440 : 700, gw = LW - 60, gh = LH - gy - 20;
  const cw = gw / cols, ch = Math.min(land ? 150 : 165, gh / rows);
  const slots = G ? G.slots : 3;
  const L = { land, LW, LH, s, ox, oy, cols, cw, ch, gx, gy, footY: land ? 300 : 470, counterY: land ? 290 : 455, trayY: land ? 375 : 600, slots, custSize: land ? 140 : 150 };
  L.slotX = (k) => (LW / (slots + 1)) * (k + 1) + (land ? 40 : 0);
  L.station = (i) => { const c = i % cols, r = Math.floor(i / cols); const rowN = Math.min(cols, n - r * cols); const off = (cols - rowN) * cw / 2; return { x: gx + off + c * cw + 6, y: gy + r * ch + 6, w: cw - 12, h: ch - 12 }; };
  app.L = L;
  return L;
}
function toLogical(e) { const L = geo(); return [(e.clientX - L.ox) / L.s, (e.clientY - L.oy) / L.s]; }

// ───────────── 창 ─────────────
function titleScreen() {
  app.mode = 'title'; $('pauseBtn').hidden = true;
  const sv = app.save;
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">미유의</div>
    <h1>카페 <em>냥냥</em></h1>
    <p class="lead">고양이 사장 '미유'의 작은 카페. 손님 주문을 보고 음료와 과자를 쟁반에 담아 내주세요.<br>번 돈으로 기계를 늘리고 카페를 꾸며요.</p>
    <div class="stats"><div><b>${sv.day}일째</b><span>영업</span></div><div><b>${sv.coins}</b><span>모은 냥</span></div><div><b>${Object.keys(sv.up).length}/${UPGRADES.length}</b><span>업그레이드</span></div></div>
    <div class="btns col">
      <button class="btn primary block" data-act="go">${sv.day > 1 ? sv.day + '일째 영업 시작' : '첫 영업 시작'}</button>
      <button class="btn block" data-act="shop">가게 꾸미기</button>
      <button class="btn block" data-act="help">하는 방법</button>
    </div>
  </div>`, 'narrow');
  paint($('pv'), 240, 110, (x) => {
    drawChibi(x, OWNER, 80, 104, 92, { t: 0.4, arms: 'front', happy: true });
    drawItem(x, 'latte', 150, 78, 34, 0); drawItem(x, 'cake', 190, 86, 30, 0); drawItem(x, 'cookie', 150, 100, 22, 0);
  });
  bind({ go: dayIntro, shop: () => shopScreen(titleScreen), help: () => helpScreen(titleScreen) });
}

function dayIntro() {
  const d = app.save.day, newMenu = Object.keys(MENU).filter((k) => MENU[k].day === d);
  show(`<div class="title"><h1>${d}일째</h1>
    <p class="lead">오늘 목표: <b class="gold">${target(d)}냥</b></p>
    ${newMenu.length && d > 1 ? `<p class="gain">새 메뉴: ${newMenu.map((k) => MENU[k].name).join(', ')}!</p><p class="lead">${newMenu.map(howTo).join('<br>')}</p>` : ''}
    <div class="menu-row">${menuFor(d).map((k) => `<span><canvas class="mi" data-k="${k}"></canvas>${MENU[k].name}<b>${MENU[k].price}냥</b></span>`).join('')}</div>
    <button class="btn primary block" data-act="start">문 열기</button></div>`, 'narrow');
  document.querySelectorAll('canvas.mi').forEach((c) => paint(c, 40, 40, (x) => drawItem(x, c.dataset.k, 20, 22, 30, 0)));
  bind({ start: startDay });
}
function howTo(k) {
  return { latte: '라테: 아메리카노를 들고 우유를 누르면 라테가 돼요.', tea: '홍차: 찻주전자를 눌러 우려요.', cake: '케이크: 진열대에서 바로 꺼내요.', croissant: '크루아상: 오븐에 구워요. 너무 오래 두면 타요!', smoothie: '스무디: 믹서로 갈아요.' }[k] || '';
}

function shopScreen(back) {
  app.mode = 'shop'; $('pauseBtn').hidden = true;
  const sv = app.save;
  show(`<div class="head"><h2>가게 꾸미기</h2><span class="gold" style="font-weight:800">${sv.coins}냥</span><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <ul class="list">${UPGRADES.map((U) => {
      const own = sv.up[U.id], lockDay = sv.day < U.need, lockReq = U.req && !sv.up[U.req];
      const can = !own && !lockDay && !lockReq && sv.coins >= U.cost;
      return `<li class="${own ? 'on' : ''}"><div class="grow"><b>${U.name}</b><span class="sub">${U.desc}</span></div>
        ${own ? '<span class="gold" style="font-weight:800">✓</span>' : lockDay ? `<span class="muted" style="font-size:12px">${U.need}일째부터</span>` : lockReq ? '<span class="muted" style="font-size:12px">앞 단계 먼저</span>' : `<button class="btn small ${can ? 'primary' : ''}" data-act="buy" data-id="${U.id}" ${can ? '' : 'disabled'}>${U.cost}냥</button>`}</li>`;
    }).join('')}</ul>`, 'narrow');
  bind({ back, buy: (b) => { const U = UPGRADES.find((u) => u.id === b.dataset.id); if (sv.coins >= U.cost) { sv.coins -= U.cost; sv.up[U.id] = true; persist(); sfx.coin(); shopScreen(back); } } });
}

function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>영업</h3>
      <p>손님 머리 위 말풍선이 주문이에요. 기계를 눌러 음료와 과자를 쟁반에 담고, 손님을 누르면 맞는 것을 내줘요. 주문을 다 받으면 돈을 내고 가요.</p>
      <h3>기계</h3>
      <ul><li>커피 머신·찻주전자·믹서·오븐은 한 번 눌러 만들기 시작, 다 되면 다시 눌러 담아요.</li>
      <li>라테는 아메리카노를 쟁반에 든 채 우유를 눌러요.</li>
      <li>크루아상은 다 구워진 뒤 오래 두면 타요. 탄 건 눌러서 치워요.</li>
      <li>잘못 담은 건 쟁반의 그 물건을 누르거나 쓰레기통으로 버려요.</li></ul>
      <h3>돈</h3>
      <p>빨리 내줄수록 팁을 더 받아요. 다섯 명 연속으로 기분 좋게 보내면 보너스! 하루 목표를 넘기면 다음 날로, 못 넘기면 그날을 다시 해요(번 돈은 그대로 남아요).</p>
      <h3>키보드</h3>
      <p>기계는 <kbd>1</kbd>~<kbd>9</kbd>, 손님은 <kbd>Q</kbd> <kbd>W</kbd> <kbd>E</kbd> <kbd>R</kbd> <kbd>T</kbd>, 버리기 <kbd>X</kbd>, 일시정지 <kbd>Esc</kbd></p>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}

function pauseScreen() {
  if (app.mode !== 'play') return;
  app.mode = 'pause'; $('pauseBtn').hidden = true;
  show(`<div class="title"><h1>일시정지</h1><p class="lead">${app.G.day}일째 · ${app.G.money}냥 / 목표 ${target(app.G.day)}냥</p>
    <div class="btns col"><button class="btn primary block" data-act="resume">계속하기</button><button class="btn block" data-act="help">하는 방법</button><button class="btn block danger" data-act="quit">그만하기 (오늘 번 돈은 사라져요)</button></div></div>`, 'narrow');
  bind({ resume, help: () => helpScreen(() => { app.mode = 'play'; pauseScreen(); }), quit: titleScreen });
}
function resume() { hide(); app.mode = 'play'; $('pauseBtn').hidden = false; }

function endScreen() {
  const G = app.G, sv = app.save, goal = target(G.day), ok = G.money >= goal;
  const st = G.money >= goal * 1.6 ? 3 : G.money >= goal * 1.25 ? 2 : ok ? 1 : 0;
  sv.coins += G.money;
  if (ok) { sv.stars[G.day] = Math.max(sv.stars[G.day] || 0, st); sv.day = G.day + 1; }
  persist();
  app.mode = 'end'; $('pauseBtn').hidden = true;
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <h1>${ok ? '<em>오늘 영업 끝!</em>' : '아쉬워요…'}</h1>
    ${ok ? `<div class="big gold" style="letter-spacing:4px">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</div>` : `<p class="lead">목표 ${goal}냥에 ${goal - G.money}냥 모자라요. 번 돈은 남으니 가게를 꾸미고 다시 해 봐요!</p>`}
    <div class="stats"><div><b>${G.money}</b><span>번 냥 (팁 ${G.tips})</span></div><div><b>${G.served}</b><span>손님</span></div><div><b>${G.angry}</b><span>화난 손님</span></div></div>
    <p class="lead">가진 돈 <b class="gold">${sv.coins}냥</b></p>
    <div class="btns col"><button class="btn primary block" data-act="next">${ok ? `${sv.day}일째로` : '다시 하기'}</button><button class="btn block" data-syasi-share data-record="${G.day}일째 ${G.money}냥">📤 결과 공유</button><button class="btn block" data-act="shop">가게 꾸미기</button><button class="btn block" data-act="title">처음 화면</button></div>
  </div>`, 'narrow');
  paint($('pv'), 120, 100, (x) => drawChibi(x, OWNER, 60, 96, 86, { happy: ok, lose: !ok, arms: ok ? 'up' : 'down', t: 1 }));
  bind({ next: dayIntro, shop: () => shopScreen(endScreenAgain), title: titleScreen });
  (ok ? sfx.win : sfx.lose)();
}
function endScreenAgain() { titleScreen(); }

// ───────────── 진행 ─────────────
function startDay() {
  app.G = newDay(app.save.day, { ...app.save.up });
  app.L = null; app.pops = []; app.press = null;
  hide(); app.mode = 'play'; $('pauseBtn').hidden = false; $('pauseBtn').onclick = pauseScreen;
  sfx.click();
}

function pop(text, x, y, col = C.gold) { app.pops.push({ text, x, y, t: 0, col }); }

function tapStation(i) {
  const G = app.G, r = useStation(G, i), L = geo(), b = L.station(i);
  app.press = { kind: 's', i, t: 0 };
  switch (r) {
    case 'start': beep(520, 0.06, { type: 'triangle', vol: 0.15 }); break;
    case 'take': case 'mix': sfx.pop(); break;
    case 'trash': noiseHit(); break;
    case 'clean': noiseHit(); break;
    case 'full': pop('쟁반이 가득!', b.x + b.w / 2, b.y + 10, C.bad); beep(200, 0.1, { vol: 0.1 }); break;
    case 'need': pop('아메리카노 먼저!', b.x + b.w / 2, b.y + 10, C.bad); beep(200, 0.1, { vol: 0.1 }); break;
    case 'busy': beep(300, 0.05, { vol: 0.06 }); break;
  }
}
function noiseHit() { beep(160, 0.08, { type: 'square', vol: 0.08 }); }
function tapCustomer(c) {
  const G = app.G, r = serve(G, c), L = geo();
  if (!r) return;
  const x = custX(c), y = L.footY - L.custSize * 1.25;
  app.press = { kind: 'c', id: c.id, t: 0 };
  if (!r.gave) { pop('주문과 달라요', x, y, C.bad); beep(200, 0.1, { vol: 0.1 }); return; }
  if (r.paid) {
    pop(`+${r.paid + r.tip}냥`, x, y - 10, C.gold);
    if (r.tip) pop(`팁 ${r.tip}`, x, y + 22, C.pink);
    if (r.streak >= 5 && r.streak % 5 === 0) pop(`${r.streak}연속! +5`, x, y - 44, C.good);
    sfx.coin();
  } else sfx.pop();
}

// ───────────── 입력 ─────────────
cvs.cv.addEventListener('pointerdown', (e) => {
  if (app.mode !== 'play') return;
  const [x, y] = toLogical(e), L = geo(), G = app.G;
  // 기계
  for (let i = 0; i < G.stations.length; i++) { const b = L.station(i); if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { tapStation(i); return; } }
  // 쟁반 물건
  const ts = trayRects();
  for (let k = ts.length - 1; k >= 0; k--) { const r = ts[k]; if (Math.hypot(x - r.x, y - r.y) < r.r) { dropTray(G, k); noiseHit(); return; } }
  // 손님 (가까운 사람)
  let best = null, bd = 1e9;
  for (const c of G.custs) {
    if (c.state !== 'wait') continue;
    const cx = custX(c), top = L.footY - L.custSize * 1.6;
    if (y < top - 20 || y > L.counterY + 60) continue;
    const d = Math.abs(x - cx);
    if (d < bd && d < L.LW / (L.slots + 1) * 0.55) { bd = d; best = c; }
  }
  if (best) tapCustomer(best);
});
window.addEventListener('keydown', (e) => {
  if (app.mode === 'play') {
    if (e.code === 'Escape') return pauseScreen();
    const n = /^Digit([1-9])$/.exec(e.code);
    if (n) { const i = +n[1] - 1; if (i < app.G.stations.length) tapStation(i); return; }
    const q = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT'].indexOf(e.code);
    if (q >= 0) { const c = app.G.custs.find((c) => c.slot === q && c.state === 'wait'); if (c) tapCustomer(c); return; }
    if (e.code === 'KeyX' && app.G.tray.length) { dropTray(app.G, app.G.tray.length - 1); noiseHit(); }
  } else if (app.mode === 'pause' && e.code === 'Escape') resume();
});
window.addEventListener('blur', () => { if (app.mode === 'play') pauseScreen(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && app.mode === 'play') pauseScreen(); });

// ───────────── 그림: 메뉴 ─────────────
function cup(x, cx, cy, s, liquid, foam) {
  x.fillStyle = '#fff'; rr(x, cx - s * 0.36, cy - s * 0.3, s * 0.72, s * 0.62, s * 0.14); x.fill();
  x.strokeStyle = '#b8a8d0'; x.lineWidth = Math.max(1, s * 0.04); rr(x, cx - s * 0.36, cy - s * 0.3, s * 0.72, s * 0.62, s * 0.14); x.stroke();
  x.strokeStyle = '#d8cce8'; x.lineWidth = s * 0.08; x.beginPath(); x.arc(cx + s * 0.38, cy, s * 0.15, -Math.PI / 2, Math.PI / 2); x.stroke();
  x.fillStyle = liquid; x.beginPath(); x.ellipse(cx, cy - s * 0.24, s * 0.3, s * 0.08, 0, 0, Math.PI * 2); x.fill();
  if (foam) { x.fillStyle = '#fff3e0'; x.beginPath(); x.moveTo(cx, cy - s * 0.2); x.bezierCurveTo(cx - s * 0.12, cy - s * 0.32, cx - s * 0.02, cy - s * 0.34, cx, cy - s * 0.27); x.bezierCurveTo(cx + s * 0.02, cy - s * 0.34, cx + s * 0.12, cy - s * 0.32, cx, cy - s * 0.2); x.fill(); }
  x.fillStyle = '#e8e0f5'; x.beginPath(); x.ellipse(cx, cy + s * 0.34, s * 0.45, s * 0.08, 0, 0, Math.PI * 2); x.fill();
}
export function drawItem(x, k, cx, cy, s, t) {
  x.save();
  switch (k) {
    case 'americano': cup(x, cx, cy, s, '#4a2a1a'); break;
    case 'latte': cup(x, cx, cy, s, '#c08a5a', true); break;
    case 'tea':
      x.fillStyle = '#fff'; x.beginPath(); x.ellipse(cx, cy - s * 0.1, s * 0.42, s * 0.12, 0, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.moveTo(cx - s * 0.42, cy - s * 0.1); x.quadraticCurveTo(cx - s * 0.36, cy + s * 0.3, cx, cy + s * 0.3); x.quadraticCurveTo(cx + s * 0.36, cy + s * 0.3, cx + s * 0.42, cy - s * 0.1); x.fill();
      x.strokeStyle = '#b8a8d0'; x.lineWidth = Math.max(1, s * 0.04); x.stroke();
      x.fillStyle = '#c0602a'; x.beginPath(); x.ellipse(cx, cy - s * 0.1, s * 0.34, s * 0.08, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#e8e0f5'; x.beginPath(); x.ellipse(cx, cy + s * 0.34, s * 0.48, s * 0.08, 0, 0, Math.PI * 2); x.fill();
      break;
    case 'cookie':
      x.fillStyle = '#d9a05a'; x.beginPath(); x.arc(cx, cy, s * 0.4, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#f0c080'; x.beginPath(); x.arc(cx - s * 0.05, cy - s * 0.05, s * 0.32, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#5a3020'; for (const [a, b] of [[-0.15, -0.1], [0.12, -0.18], [0.05, 0.12], [-0.18, 0.15], [0.2, 0.08]]) { x.beginPath(); x.arc(cx + a * s, cy + b * s, s * 0.05, 0, Math.PI * 2); x.fill(); }
      break;
    case 'cake':
      x.fillStyle = '#fff3e8'; x.beginPath(); x.moveTo(cx - s * 0.42, cy + s * 0.3); x.lineTo(cx + s * 0.42, cy + s * 0.3); x.lineTo(cx + s * 0.42, cy - s * 0.05); x.lineTo(cx - s * 0.2, cy - s * 0.28); x.lineTo(cx - s * 0.42, cy - s * 0.05); x.closePath(); x.fill();
      x.fillStyle = '#ff9fc0'; x.fillRect(cx - s * 0.42, cy + s * 0.06, s * 0.84, s * 0.07);
      x.fillStyle = '#ffd6e4'; x.beginPath(); x.moveTo(cx - s * 0.42, cy - s * 0.05); x.lineTo(cx - s * 0.2, cy - s * 0.28); x.lineTo(cx + s * 0.42, cy - s * 0.05); x.closePath(); x.fill();
      x.fillStyle = '#e8394a'; x.beginPath(); x.arc(cx - s * 0.05, cy - s * 0.26, s * 0.1, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#6fdc8c'; x.fillRect(cx - s * 0.06, cy - s * 0.38, s * 0.03, s * 0.06);
      break;
    case 'croissant':
      x.fillStyle = '#d98a3a';
      for (let i = -2; i <= 2; i++) { x.beginPath(); x.ellipse(cx + i * s * 0.16, cy + Math.abs(i) * s * 0.07, s * (0.16 - Math.abs(i) * 0.025), s * (0.24 - Math.abs(i) * 0.04), i * 0.35, 0, Math.PI * 2); x.fill(); }
      x.strokeStyle = '#a85a20'; x.lineWidth = s * 0.03;
      for (let i = -1; i <= 1; i += 2) { x.beginPath(); x.moveTo(cx + i * s * 0.08, cy - s * 0.18); x.lineTo(cx + i * s * 0.08, cy + s * 0.18); x.stroke(); }
      break;
    case 'smoothie':
      x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.moveTo(cx - s * 0.28, cy - s * 0.38); x.lineTo(cx + s * 0.28, cy - s * 0.38); x.lineTo(cx + s * 0.2, cy + s * 0.38); x.lineTo(cx - s * 0.2, cy + s * 0.38); x.closePath(); x.fill(); x.strokeStyle = '#b8a8d0'; x.lineWidth = Math.max(1, s * 0.04); x.stroke();
      x.fillStyle = '#ff7bac'; x.beginPath(); x.moveTo(cx - s * 0.25, cy - s * 0.26); x.lineTo(cx + s * 0.25, cy - s * 0.26); x.lineTo(cx + s * 0.19, cy + s * 0.33); x.lineTo(cx - s * 0.19, cy + s * 0.33); x.closePath(); x.fill();
      x.strokeStyle = '#6fdc8c'; x.lineWidth = s * 0.06; x.beginPath(); x.moveTo(cx + s * 0.05, cy - s * 0.2); x.lineTo(cx + s * 0.2, cy - s * 0.55); x.stroke();
      x.fillStyle = '#e8394a'; x.beginPath(); x.arc(cx - s * 0.2, cy - s * 0.36, s * 0.1, 0, Math.PI * 2); x.fill();
      break;
  }
  x.restore();
}

// ───────────── 그림: 가게 ─────────────
function custX(c) {
  const L = geo(), tx = L.slotX(c.slot);
  if (c.state === 'walk') return -80 + (tx + 80) * easeOut(c.walk);
  if (c.state === 'leave') return tx + (L.LW + 100 - tx) * easeIn(c.walk);
  return tx;
}
const easeOut = (k) => 1 - (1 - k) * (1 - k), easeIn = (k) => k * k;

function trayRects() {
  const L = geo(), G = app.G, n = G.trayMax, sp = 74;
  const x0 = L.LW / 2 - (n - 1) * sp / 2;
  return G.tray.map((k, i) => ({ x: x0 + i * sp, y: L.trayY, r: 34 }));
}

function drawStation(i, t) {
  const G = app.G, L = geo(), s = G.stations[i], S = STATIONS[s.type], b = L.station(i);
  const pressed = app.press && app.press.kind === 's' && app.press.i === i && app.press.t < 0.12;
  ctx.save();
  if (pressed) { ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.scale(0.95, 0.95); ctx.translate(-(b.x + b.w / 2), -(b.y + b.h / 2)); }
  const ready = s.state === 'ready', burnt = s.state === 'burnt';
  ctx.fillStyle = ready ? '#3d2f5c' : '#2a2147'; rr(ctx, b.x, b.y, b.w, b.h, 18); ctx.fill();
  ctx.strokeStyle = ready ? C.gold : burnt ? C.bad : '#3f3466'; ctx.lineWidth = ready ? 4 : 2; rr(ctx, b.x, b.y, b.w, b.h, 18); ctx.stroke();
  const cx = b.x + b.w / 2, cy = b.y + b.h * 0.46, is = Math.min(b.w, b.h) * 0.5;
  // 기계 몸통 그림
  if (s.type === 'coffee' || s.type === 'tea' || s.type === 'blender' || s.type === 'oven') {
    const col = { coffee: '#8a7aa8', tea: '#c98a8a', blender: '#7ab0a0', oven: '#a8806a' }[s.type];
    ctx.fillStyle = col; rr(ctx, cx - is * 0.75, cy - is * 0.7, is * 1.5, is * 1.25, 12); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.25)'; rr(ctx, cx - is * 0.55, cy - is * 0.45, is * 1.1, is * 0.85, 8); ctx.fill();
    if (s.type === 'oven' && s.state === 'busy') { ctx.fillStyle = `rgba(255,140,60,${0.4 + Math.sin(t * 8) * 0.15})`; rr(ctx, cx - is * 0.55, cy - is * 0.45, is * 1.1, is * 0.85, 8); ctx.fill(); }
    if (ready) drawItem(ctx, S.item, cx, cy, is * 0.85, t);
    else if (burnt) { ctx.fillStyle = '#2a1a14'; ctx.beginPath(); ctx.ellipse(cx, cy, is * 0.4, is * 0.22, 0, 0, Math.PI * 2); ctx.fill(); for (let k = 0; k < 3; k++) { ctx.fillStyle = `rgba(120,110,130,${0.5 - k * 0.12})`; ctx.beginPath(); ctx.arc(cx + Math.sin(t * 2 + k) * 10, cy - is * 0.5 - k * 14 - (t * 20 % 14), 10 + k * 4, 0, Math.PI * 2); ctx.fill(); } }
    else if (s.state === 'idle') drawItem(ctx, S.item, cx, cy, is * 0.6, t), ctx.fillStyle = 'rgba(42,33,71,.55)', ctx.fillRect(cx - is * 0.5, cy - is * 0.42, is, is * 0.8);
    if (s.state === 'busy') {
      const need = S.time * (s.type !== 'oven' && G.up.fast ? 0.7 : 1), k = s.t / need;
      ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(cx, cy, is * 0.32, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = C.pink; ctx.beginPath(); ctx.arc(cx, cy, is * 0.32, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke();
    }
    if (ready && S.burn) { const k = s.t / S.burn; ctx.fillStyle = k > 0.6 ? C.bad : C.gold; ctx.fillRect(b.x + 14, b.y + b.h - 34, (b.w - 28) * (1 - k), 5); }
  } else if (s.type === 'milk') {
    ctx.fillStyle = '#f5f0ff'; rr(ctx, cx - is * 0.3, cy - is * 0.5, is * 0.6, is * 1.0, 10); ctx.fill();
    ctx.fillStyle = '#8fc4f0'; ctx.fillRect(cx - is * 0.3, cy - is * 0.1, is * 0.6, is * 0.25);
    ctx.fillStyle = '#f5f0ff'; ctx.beginPath(); ctx.moveTo(cx - is * 0.3, cy - is * 0.5); ctx.lineTo(cx, cy - is * 0.75); ctx.lineTo(cx + is * 0.3, cy - is * 0.5); ctx.fill();
  } else if (s.type === 'cookie') {
    ctx.fillStyle = 'rgba(200,220,255,.35)'; rr(ctx, cx - is * 0.55, cy - is * 0.55, is * 1.1, is * 1.1, 16); ctx.fill();
    drawItem(ctx, 'cookie', cx - is * 0.15, cy + is * 0.15, is * 0.55, t); drawItem(ctx, 'cookie', cx + is * 0.2, cy, is * 0.55, t);
    ctx.fillStyle = '#c98a55'; ctx.fillRect(cx - is * 0.4, cy - is * 0.68, is * 0.8, is * 0.16);
  } else if (s.type === 'cake') {
    ctx.fillStyle = '#e8e0f5'; ctx.beginPath(); ctx.ellipse(cx, cy + is * 0.3, is * 0.7, is * 0.12, 0, 0, Math.PI * 2); ctx.fill();
    drawItem(ctx, 'cake', cx, cy, is * 0.9, t);
    ctx.strokeStyle = 'rgba(200,220,255,.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy + is * 0.3, is * 0.68, Math.PI, 0); ctx.stroke();
  } else if (s.type === 'trash') {
    ctx.fillStyle = '#6a6a8a'; rr(ctx, cx - is * 0.38, cy - is * 0.4, is * 0.76, is * 0.9, 8); ctx.fill();
    ctx.fillStyle = '#8a8aaa'; rr(ctx, cx - is * 0.46, cy - is * 0.55, is * 0.92, is * 0.18, 6); ctx.fill();
  }
  const keyN = i < 9 ? `${i + 1} ` : '';
  label(ctx, (L.land ? keyN : '') + (s.state === 'busy' ? '만드는 중' : ready ? '눌러서 담기' : burnt ? '탔어요! 치우기' : S.name), cx, b.y + b.h - 16, { size: 20, color: ready ? C.gold : burnt ? C.bad : C.muted, stroke: false, weight: 700 });
  ctx.restore();
}

function drawCustomer(c, t) {
  const L = geo(), x = custX(c), y = L.footY;
  const walking = c.state !== 'wait';
  const sz = L.custSize;
  drawChibi(ctx, c.pal, x, y, sz, { t: t + c.id, walk: walking, flip: c.state === 'leave' ? false : c.state === 'walk' ? false : false, happy: c.mood > 0, lose: c.mood < 0, arms: c.mood > 0 ? 'up' : 'down', hurt: false });
  if (c.state !== 'wait') { if (c.mood) label(ctx, c.mood > 0 ? '♥' : '💢', x + sz * 0.3, y - sz * 1.05, { size: 30, color: c.mood > 0 ? C.pink : C.bad }); return; }
  // 주문 말풍선
  const isz = L.land ? 64 : 54, n = c.order.length, bw = isz * n + 18, bh = isz + 18, bx = x - bw / 2, by = y - sz * 1.0 - bh - 18 - (!L.land && c.slot % 2 ? 70 : 0);
  const pressed = app.press && app.press.kind === 'c' && app.press.id === c.id && app.press.t < 0.15;
  ctx.fillStyle = pressed ? '#fff5fb' : '#fff'; rr(ctx, bx, by, bw, bh, 18); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 10, by + bh - 1); ctx.lineTo(x, by + bh + 14 + (!L.land && c.slot % 2 ? 0 : 0)); ctx.lineTo(x + 10, by + bh - 1); ctx.fill();
  c.order.forEach((k, i) => {
    const ix = bx + 9 + isz / 2 + i * isz, iy = by + bh / 2 - 4;
    ctx.globalAlpha = c.got[i] ? 0.3 : 1; drawItem(ctx, k, ix, iy, isz * 0.8, t); ctx.globalAlpha = 1;
    if (c.got[i]) label(ctx, '✓', ix, iy, { size: 32, color: C.good, stroke: '#fff' });
  });
  // 인내심
  const k = c.pat / c.max;
  ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(ctx, bx + 12, by + bh - 12, bw - 24, 6, 3); ctx.fill();
  ctx.fillStyle = k > 0.5 ? C.good : k > 0.25 ? C.gold : C.bad; rr(ctx, bx + 12, by + bh - 12, (bw - 24) * k, 6, 3); ctx.fill();
  if (L.land) label(ctx, 'QWERT'[c.slot], x, y + 18, { size: 16, color: C.muted, stroke: false });
}

function render(t, dt) {
  const { W, H } = cvs;
  cvs.begin();
  ctx.fillStyle = '#120d22'; ctx.fillRect(0, 0, W, H);
  const G = app.G;
  if (!G || !['play', 'pause', 'ending'].includes(app.mode)) {
    // 뒤 배경: 별
    for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(255,255,255,${0.2 + (i % 5) * 0.1})`; ctx.fillRect((i * 97) % W, (i * 53) % H, 2, 2); }
    return;
  }
  const L = geo();
  ctx.save(); ctx.translate(L.ox, L.oy); ctx.scale(L.s, L.s);
  // 벽과 창문
  const wg = ctx.createLinearGradient(0, 0, 0, L.counterY);
  wg.addColorStop(0, '#2a2050'); wg.addColorStop(1, '#3a2c66');
  ctx.fillStyle = wg; rr(ctx, 0, 0, L.LW, L.counterY + 10, 24); ctx.fill();
  for (let i = 0; i < 3; i++) {
    const wx = L.LW * (0.2 + i * 0.3) - 70, wy = 70;
    ctx.fillStyle = '#16112e'; rr(ctx, wx, wy, 140, 110, 60); ctx.fill();
    ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(wx + 100, wy + 40, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; for (let k = 0; k < 4; k++) ctx.fillRect(wx + 20 + k * 29 % 90, wy + 30 + (k * 37) % 60, 2, 2);
  }
  // 장식
  if (G.up.decor1) { ctx.fillStyle = '#5a9a6a'; ctx.beginPath(); ctx.arc(40, L.counterY - 60, 34, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#c98a55'; rr(ctx, 18, L.counterY - 40, 44, 40, 6); ctx.fill(); }
  if (G.up.decor2) for (let i = 0; i < 12; i++) { ctx.fillStyle = ['#ffd27a', '#ff9fc0', '#8fc4f0'][i % 3]; ctx.beginPath(); ctx.arc(30 + i * (L.LW - 60) / 11, 30 + Math.sin(i) * 8, 6 + Math.sin(t * 3 + i) * 1.5, 0, Math.PI * 2); ctx.fill(); }
  // 시계
  const prog = Math.min(1, G.t / DAY_LEN), hour = 9 + Math.floor(prog * 9), min = Math.floor((prog * 9 % 1) * 6) * 10;
  const ckx = L.land ? L.LW / 2 : L.LW - 220, bw = L.land ? 110 : 90; // 세로 화면은 왼쪽 위 홈·공유 버튼을 피해 오른쪽으로
  label(ctx, G.open ? `${hour}:${String(min).padStart(2, '0')}` : '문 닫음', ckx, 34, { size: 30, color: G.open ? '#fff' : C.bad, lw: 5 });
  ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(ctx, ckx - bw, 56, bw * 2, 8, 4); ctx.fill();
  ctx.fillStyle = C.pink; rr(ctx, ckx - bw, 56, bw * 2 * prog, 8, 4); ctx.fill();
  const goal = target(G.day);
  label(ctx, `${G.money}냥`, L.LW - 26, 104, { size: 30, align: 'right', color: G.money >= goal ? C.gold : '#fff', lw: 5 });
  label(ctx, `목표 ${goal}냥${G.money >= goal ? ' ✓' : ''}`, L.LW - 26, 136, { size: 18, align: 'right', color: G.money >= goal ? C.gold : C.muted, lw: 4 });
  label(ctx, `${G.day}일째`, 26, 104, { size: 22, align: 'left', color: C.muted, lw: 4 });
  // 손님
  for (const c of G.custs.slice().sort((a, b) => (a.state === 'wait') - (b.state === 'wait'))) drawCustomer(c, t);
  // 계산대
  ctx.fillStyle = '#7a5a8a'; rr(ctx, 0, L.counterY, L.LW, 46, 10); ctx.fill();
  ctx.fillStyle = '#9a7aaa'; ctx.fillRect(0, L.counterY, L.LW, 10);
  ctx.fillStyle = '#5a4270'; ctx.fillRect(0, L.counterY + 46, L.LW, L.trayY - L.counterY - 46 + 50);
  // 쟁반
  const n = G.trayMax, sp = 74;
  ctx.fillStyle = '#c9b8e0'; rr(ctx, L.LW / 2 - (n * sp) / 2 - 10, L.trayY - 36, n * sp + 20, 76, 30); ctx.fill();
  ctx.fillStyle = '#e0d4f0'; rr(ctx, L.LW / 2 - (n * sp) / 2, L.trayY - 30, n * sp, 64, 26); ctx.fill();
  trayRects().forEach((r, i) => drawItem(ctx, G.tray[i], r.x, r.y, 56, t));
  if (!G.tray.length) label(ctx, '쟁반', L.LW / 2, L.trayY, { size: 20, color: '#9a8aba', stroke: false });
  // 사장님
  drawChibi(ctx, OWNER, L.land ? 90 : 70, L.trayY + 50, L.land ? 110 : 100, { t, arms: 'front', happy: G.streak >= 3 });
  // 기계
  for (let i = 0; i < G.stations.length; i++) drawStation(i, t);
  // 떠오르는 글자
  for (const p of app.pops) { p.t += dt; ctx.globalAlpha = Math.max(0, 1 - p.t / 1.1); label(ctx, p.text, p.x, p.y - p.t * 50, { size: 28, color: p.col, lw: 5 }); }
  ctx.globalAlpha = 1;
  app.pops = app.pops.filter((p) => p.t < 1.1);
  if (app.press) app.press.t += dt;
  ctx.restore();
}

loop((dt, now) => {
  if (app.mode === 'play' && app.G) {
    const ev = step(app.G, dt);
    for (const e of ev) {
      if (e.type === 'ready') beep(988, 0.08, { type: 'triangle', vol: 0.12 });
      else if (e.type === 'burnt') { beep(150, 0.25, { type: 'sawtooth', vol: 0.1 }); }
      else if (e.type === 'angry') { sfx.hurt(); const L = geo(); pop('화났어요…', L.slotX(e.c.slot), L.footY - L.custSize * 1.3, C.bad); }
      else if (e.type === 'enter') beep(1320, 0.05, { type: 'sine', vol: 0.08 });
      else if (e.type === 'close') { const L = geo(); pop('문 닫을 시간!', L.LW / 2, L.counterY - 160, C.pink); }
      else if (e.type === 'end') setTimeout(endScreen, 500), app.mode = 'ending';
    }
  }
  render(now, dt);
});

window.syasiLeaveGuard = () => (app.mode === 'play' || app.mode === 'pause') ? '영업 중이에요. 나가면 오늘 번 돈이 사라져요. 나갈까요?' : '';
titleScreen();
