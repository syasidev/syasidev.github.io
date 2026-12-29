// 케모미미 마을 만들기: 화면·입력·창
import { show, hide, bind, pauseButton, canvas, paint, load, save, loop, label, C as COL, FONT, isTouch, clamp } from '../../../assets/kemo/ui.js';
import { drawChibi, drawBust } from '../../../assets/kemo/char.js';
import { sfx, beep } from '../../../assets/kemo/sound.js';
import * as G from './game.js';
import { BUILD, BUILD_LIST, CATS, RES, RES_ORDER, FOODS, FRIENDS, FRIEND_ORDER, STAGES, SEASONS, WEATHER, TAX, SCENARIOS, FREE_SIZES, ACHIEVEMENTS, HOUSE_LV, LV_MUL, TERRAIN, T, RESIDENT_ANIMALS, MAX_LV } from './data.js';
import { HW, HH, iso, drawGround, drawRoad, drawProp, drawBuilding, drawTrouble, drawBubble, drawFootprint, drawTileOutline, star } from './draw.js';
import { INTRO, STAGE_TALK, STORY, FRIEND_LINES, EVENT_TEXT } from './story.js';

const SLOT_KEY = (n) => 'kemo_town_slot' + n;
const META_KEY = 'kemo_town_save_v1';
const BEST_KEY = 'kemo_town_best';
const HOUR_SEC = 1.25; // 1배 빠르기에서 한 시간 = 1.25초 (하루 30초)
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (v) => Math.floor(v).toLocaleString('ko-KR');
function josa(s) {
  return String(s).replace(/(.)\[([^\]/]+)\/([^\]]+)\]/g, (m, ch, a, b) => {
    const c = ch.charCodeAt(0);
    if (c < 0xac00 || c > 0xd7a3) return ch + b;
    const jong = (c - 0xac00) % 28;
    if (a === '으로') return ch + (jong && jong !== 8 ? '으로' : '로');
    return ch + (jong ? a : b);
  });
}

// ───────── 상태 ─────────
let g = null, slot = 1, mode = 'title';
let speed = 1, acc = 0, lastSave = 0;
let cam = { x: 0, y: 0, z: 1 };
let tool = null; // { k: 'build', id } | { k: 'road', kind } | { k: 'doze' }
let ghost = null; // [x, y] 놓을 자리 (터치: 누른 곳, 마우스: 커서)
let paintDrag = null; // 길·부수기·여러 채 짓기: { a:[x,y], b:[x,y] }
let sel = null; // 고른 건물 k
let view = null; // 보기 겹침: water hap noise fun shop school health police fire land
let drawerCat = 'home';
let walkers = [];
let talkQ = [], talking = false, talkDone = null;
let feedSeen = new Set();
let readyShown = -1;
const meta = Object.assign({ last: 0, scen: {}, ach: {} }, load(META_KEY, {}));
const st = canvas('cv', layout);
const { ctx } = st;
window.__kt = () => ({ g, G, cam, mode });

function layout(W, H) {
  document.body.classList.toggle('portrait', H > W * 1.05);
  document.body.classList.toggle('narrow', W < 430);
  clampCam();
}

// ───────── 저장 ─────────
function saveNow() {
  if (!g) return;
  g.at = Date.now();
  try { localStorage.setItem(SLOT_KEY(slot), JSON.stringify(G.toSave(g))); } catch (e) { toastMsg('저장 공간이 모자라요', 'bad'); }
  meta.last = slot;
  for (const id in g.ach) meta.ach[id] = meta.ach[id] || 1;
  if (g.scen && g.won) { const o = meta.scen[g.scen] || {}; if (!o.stars || g.stars > o.stars) meta.scen[g.scen] = { stars: g.stars, day: g.won }; }
  if (Object.keys(meta.scen).length >= SCENARIOS.length) meta.ach.scen = 1;
  save(META_KEY, meta);
  const best = Math.max(load(BEST_KEY, 0) || 0, g.stats.maxPop || 0);
  if (best > 0) save(BEST_KEY, best);
}
function slotInfo(n) {
  try { const o = JSON.parse(localStorage.getItem(SLOT_KEY(n))); return o && o.b ? o : null; } catch (e) { return null; }
}

// ───────── 카메라 ─────────
const toScreen = (wx, wy) => [(wx - cam.x) * cam.z + st.W / 2, (wy - cam.y) * cam.z + st.H / 2];
function toTile(sx, sy) {
  const wx = (sx - st.W / 2) / cam.z + cam.x, wy = (sy - st.H / 2) / cam.z + cam.y;
  return [(wx / HW + wy / HH) / 2, (wy / HH - wx / HW) / 2];
}
const tileAt = (sx, sy) => { const [x, y] = toTile(sx, sy); return [Math.floor(x), Math.floor(y)]; };
function centerOn(x, y) { const [wx, wy] = iso(x, y); cam.x = wx; cam.y = wy; clampCam(); }
function clampCam() {
  if (!g) return;
  const [ax] = iso(0, g.h), [bx] = iso(g.w, 0), [, by] = iso(g.w, g.h);
  cam.x = clamp(cam.x, ax, bx); cam.y = clamp(cam.y, -40, by);
}
function setZoom(z, sx = st.W / 2, sy = st.H / 2) {
  const wx = (sx - st.W / 2) / cam.z + cam.x, wy = (sy - st.H / 2) / cam.z + cam.y;
  cam.z = clamp(z, 0.3, 2.2);
  cam.x = wx - (sx - st.W / 2) / cam.z; cam.y = wy - (sy - st.H / 2) / cam.z;
  clampCam();
}

// ───────── 입력 ─────────
const cv = st.cv;
const ptrs = new Map();
let drag = null, pinch = null;
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => {
  if (talking) { talkNext(); return; }
  if (mode !== 'play') return;
  cv.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, cx: cam.x, cy: cam.y };
    drag = null; paintDrag = null; return;
  }
  const t = tileAt(e.clientX, e.clientY);
  const pan = e.button === 1 || e.button === 2;
  drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false, pan, t };
  if (!pan && tool && paintable()) paintDrag = { a: t, b: t, live: false };
});
cv.addEventListener('pointermove', (e) => {
  if (mode !== 'play') return;
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && ptrs.size >= 2) {
    const [a, b] = [...ptrs.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    cam.x = pinch.cx - (mx - pinch.mx) / cam.z; cam.y = pinch.cy - (my - pinch.my) / cam.z;
    setZoom(pinch.z * d / pinch.d, mx, my);
    return;
  }
  const t = tileAt(e.clientX, e.clientY);
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 8) drag.moved = true;
    if (paintDrag && drag.moved) { paintDrag.b = t; paintDrag.live = true; }
    else if (drag.moved) { cam.x = drag.cx - dx / cam.z; cam.y = drag.cy - dy / cam.z; clampCam(); }
  }
  if (e.pointerType === 'mouse' && tool && tool.k === 'build') ghost = t;
  if (e.pointerType === 'mouse') hoverT = t;
});
let hoverT = null;
function endPtr(e) {
  ptrs.delete(e.pointerId);
  if (pinch) { if (ptrs.size < 2) { pinch = null; } drag = null; return; }
  if (!drag || mode !== 'play') return;
  const d = drag; drag = null;
  if (paintDrag && paintDrag.live) { applyPaint(); paintDrag = null; return; }
  paintDrag = null;
  if (d.moved) return;
  tap(d.t, e.pointerType === 'mouse');
}
cv.addEventListener('pointerup', endPtr);
cv.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); drag = null; pinch = null; paintDrag = null; });
cv.addEventListener('wheel', (e) => { if (mode !== 'play') return; e.preventDefault(); setZoom(cam.z * (e.deltaY < 0 ? 1.12 : 0.89), e.clientX, e.clientY); }, { passive: false });
const keys = new Set();
addEventListener('keydown', (e) => {
  if (talking && (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); talkNext(); return; }
  if (mode !== 'play' || e.target.tagName === 'INPUT') return;
  if (!$('screen').hidden) { if (e.key === 'Escape') { hide(); pauseButton(true); } return; }
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === ' ') { e.preventDefault(); setSpeed(speed === 0 ? (lastSpeed || 1) : 0); }
  else if (k === '0') setSpeed(0); else if (k === '1') setSpeed(1); else if (k === '2') setSpeed(2); else if (k === '3' || k === '4') setSpeed(4);
  else if (k === 'escape') { if (tool || sel) { setTool(null); closeInfo(); } else openMenu(); }
  else if (k === 'b') toggleDrawer(); else if (k === 'r') setTool(tool && tool.k === 'road' ? null : { k: 'road', kind: 1 });
  else if (k === 'x' || k === 'delete') setTool(tool && tool.k === 'doze' ? null : { k: 'doze' });
  else if (k === 't') tasksScreen(); else if (k === 'f') reqScreen(); else if (k === 'i') storeScreen(); else if (k === 'm') townScreen(); else if (k === 'v') viewMenu();
  else if (k === 'q' || k === '-') setZoom(cam.z * 0.85); else if (k === 'e' || k === '=' || k === '+') setZoom(cam.z * 1.18);
  else if (k === 'h') helpScreen();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
function panKeys(dt) {
  const v = 600 * dt / cam.z;
  if (keys.has('w') || keys.has('arrowup')) cam.y -= v;
  if (keys.has('s') || keys.has('arrowdown')) cam.y += v;
  if (keys.has('a') || keys.has('arrowleft')) cam.x -= v;
  if (keys.has('d') || keys.has('arrowright')) cam.x += v;
  if (keys.size) clampCam();
}

// 끌어서 칠하기가 되는 도구
function paintable() {
  if (!tool) return false;
  if (tool.k === 'road' || tool.k === 'doze') return true;
  if (tool.k === 'build') { const d = BUILD[tool.id]; return d.sz === 1 && (d.cat === 'home' || d.id === 'flowerbed' || d.id === 'park'); }
  return false;
}
// 길: ㄱ자 줄, 나머지: 네모 칸
function paintCells() {
  if (!paintDrag) return [];
  const [ax, ay] = paintDrag.a, [bx, by] = paintDrag.b, out = [];
  if (tool.k === 'road') {
    const sx = Math.sign(bx - ax) || 1, sy = Math.sign(by - ay) || 1;
    for (let x = ax; x !== bx + sx; x += sx) out.push([x, ay]);
    for (let y = ay + sy; y !== by + sy && ay !== by; y += sy) out.push([bx, y]);
    if (ay === by && out.length === 0) out.push([ax, ay]);
  } else {
    for (let y = Math.min(ay, by); y <= Math.max(ay, by); y++) for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) out.push([x, y]);
  }
  return out.filter(([x, y]) => G.inB(g, x, y)).slice(0, 400);
}
function applyPaint() {
  const cells = paintCells();
  if (tool.k === 'road') {
    const n = G.placeRoads(g, cells, tool.kind);
    if (n) { sfx.click(); } else toastMsg(g.r.coin < 4 ? '돈이 모자라요' : '길을 낼 수 없는 곳이에요', 'bad');
  } else if (tool.k === 'doze') {
    let n = 0;
    for (const [x, y] of cells) { const b = G.bAt(g, x, y); if (b && b.id === 'hall') continue; const r = G.bulldoze(g, x, y); if (r && r.ok) n++; }
    if (n) noiseSfx();
  } else if (tool.k === 'build') {
    let n = 0, why = '';
    for (const [x, y] of cells) {
      const r = G.place(g, tool.id, x, y);
      if (r.ok) n++; else if (!why || r.why === '재료가 모자라요') why = r.why;
      if (r.why === '재료가 모자라요') break;
    }
    if (n) { sfx.pop(); handleEvents(); }
    if (!n && why) toastMsg(why, 'bad');
  }
  refreshHud(true);
}
function noiseSfx() { beep(180, 0.12, { type: 'square', to: 90, vol: 0.12 }); }

function tap(t, mouse) {
  const [x, y] = t;
  if (tool && tool.k === 'build') {
    const d = BUILD[tool.id];
    const ox = x - (d.sz === 2 ? 1 : 0), oy = y - (d.sz === 2 ? 1 : 0);
    if (mouse || (ghost && ghost[0] === ox && ghost[1] === oy) || paintable()) { tryPlace(ox, oy); }
    else { ghost = [ox, oy]; updatePlaceBar(); }
    return;
  }
  if (tool && (tool.k === 'road' || tool.k === 'doze')) { paintDrag = { a: t, b: t, live: true }; applyPaint(); paintDrag = null; return; }
  // 고르기
  const b = G.bAt(g, x, y);
  if (b) { sel = b.k; openInfo(); sfx.click(); }
  else if (G.inB(g, x, y)) { sel = null; tileInfo(x, y); }
}
function tryPlace(x, y) {
  const r = G.place(g, tool.id, x, y);
  if (r.ok) {
    sfx.pop();
    const d = BUILD[tool.id];
    if (d.one || (d.sz === 2 && !isTouch())) { ghost = null; }
    handleEvents();
    if (d.one) setTool(null);
  } else { toastMsg(r.why || '여기엔 지을 수 없어요', 'bad'); sfx.hurt(); }
  updatePlaceBar(); refreshHud(true); renderCards();
}

function setTool(t) {
  tool = t; ghost = null; paintDrag = null;
  document.querySelectorAll('.tb').forEach((b) => b.classList.toggle('on', (b.dataset.tb === 'road' && t && t.k === 'road') || (b.dataset.tb === 'doze' && t && t.k === 'doze') || (b.dataset.tb === 'build' && !$('drawer').hidden)));
  if (t) closeInfo();
  updatePlaceBar();
}
function updatePlaceBar() {
  const bar = $('place');
  if (!tool) { bar.hidden = true; return; }
  bar.hidden = false;
  bar.classList.toggle('up', !$('drawer').hidden);
  let txt = '';
  const touch = isTouch();
  if (tool.k === 'road') txt = (tool.kind === 2 ? '돌길' : '흙길') + ': ' + (touch ? '끌어서 길 내기 (두 손가락으로 지도 이동)' : '끌어서 길 내기 (오른쪽 버튼으로 지도 이동)');
  else if (tool.k === 'doze') txt = touch ? '누르거나 끌어서 부수기 · 숲·바위 치우기' : '누르거나 끌어서 부수기 · 숲·바위 치우기';
  else {
    const d = BUILD[tool.id];
    const c = ghost ? G.canPlace(g, tool.id, ghost[0], ghost[1]) : null;
    txt = d.n + ' · ' + (paintable() ? '누르거나 끌어서 여러 채' : touch ? (ghost ? (c && c.ok ? '한 번 더 누르거나 ✓' : (c && c.why) || '') : '지을 곳을 누르세요') : '지을 곳을 누르세요');
  }
  $('placeTxt').textContent = txt;
  const ok = $('placeOk');
  ok.hidden = !(tool.k === 'build' && touch && ghost && !paintable());
  if (tool.k === 'road') { ok.hidden = !G.unlocked(g, 'road2'); ok.textContent = tool.kind === 2 ? '흙길로' : '돌길로'; }
  else ok.textContent = '✓ 짓기';
}
$('placeOk').onclick = () => {
  if (!tool) return;
  if (tool.k === 'road') { tool.kind = tool.kind === 2 ? 1 : 2; updatePlaceBar(); return; }
  if (ghost) tryPlace(ghost[0], ghost[1]);
};
$('placeX').onclick = () => { setTool(null); $('drawer').hidden = true; setTool(null); };

// ───────── 아래 막대 ─────────
document.querySelectorAll('.tb').forEach((b) => b.addEventListener('click', () => {
  if (talking) return;
  sfx.click();
  const k = b.dataset.tb;
  if (k === 'build') toggleDrawer();
  else if (k === 'road') { $('drawer').hidden = true; setTool(tool && tool.k === 'road' ? null : { k: 'road', kind: tool && tool.kind ? tool.kind : 1 }); }
  else if (k === 'doze') { $('drawer').hidden = true; setTool(tool && tool.k === 'doze' ? null : { k: 'doze' }); }
  else if (k === 'tasks') tasksScreen();
  else if (k === 'req') reqScreen();
  else if (k === 'store') storeScreen();
  else if (k === 'town') townScreen();
  else if (k === 'view') viewMenu();
}));
document.querySelectorAll('#speed button').forEach((b) => b.addEventListener('click', () => setSpeed(+b.dataset.sp)));
let lastSpeed = 1;
function setSpeed(v) {
  if (v > 0) lastSpeed = v;
  speed = v;
  document.querySelectorAll('#speed button').forEach((b) => b.classList.toggle('on', +b.dataset.sp === v));
}
$('sCoin').onclick = () => townScreen();
$('sPop').onclick = () => townScreen();
$('sHap').onclick = () => townScreen('hap');
$('sDate').onclick = () => townScreen();
function toggleDrawer() {
  const dr = $('drawer');
  dr.hidden = !dr.hidden;
  if (!dr.hidden) { if (tool && tool.k !== 'build') tool = null; closeInfo(); renderCats(); renderCards(); }
  else if (tool && tool.k === 'build') { /* 고른 건물은 그대로 */ }
  setTool(tool);
}

// 건물 그림 (작은 캔버스 → 그림 주소)
const iconCache = {};
function bIcon(id) {
  if (iconCache[id]) return iconCache[id];
  const d = BUILD[id], c = document.createElement('canvas'), W = 144, H = 120;
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  if (d.cat === 'road') {
    x.translate(72, 50); x.scale(1.6, 1.6);
    const fake = { w: 3, h: 3, t: new Uint8Array(9), road: new Uint8Array([0, 1, 0, 1, 1, 1, 0, 1, 0]).map((v) => v * (id === 'road2' ? 2 : 1)), occ: new Int32Array(9), byId: {} };
    x.translate(0, -HH * 2);
    for (let yy = 0; yy < 3; yy++) for (let xx = 0; xx < 3; xx++) { drawGround(x, fake, xx, yy, { season: 1, t: 0 }); }
    for (let yy = 0; yy < 3; yy++) for (let xx = 0; xx < 3; xx++) if (fake.road[yy * 3 + xx]) drawRoad(x, fake, xx, yy, { season: 1 });
  } else {
    const k = d.sz === 1 ? 1.25 : 0.72;
    x.translate(72, 112 - d.sz * 32 * k); x.scale(k, k);
    drawBuilding(x, null, { k: 3, id, x: 0, y: 0, lv: 1, hl: 2, occ: 1, e: 1 }, { t: 0.5, zoom: 1, season: 1, glows: [] });
  }
  iconCache[id] = c.toDataURL();
  return iconCache[id];
}
function renderCats() {
  $('cats').innerHTML = CATS.map((c) => `<button type="button" data-cat="${c.id}" class="${c.id === drawerCat ? 'on' : ''}">${c.e} ${esc(c.n)}</button>`).join('');
  $('cats').querySelectorAll('button').forEach((b) => b.onclick = () => { drawerCat = b.dataset.cat; sfx.click(); renderCats(); renderCards(); });
}
function costHtml(cost, sep = ' ') {
  return Object.keys(cost).filter((k) => cost[k] > 0).map((k) => {
    const have = k === 'coin' ? g.r.coin : g.r[k];
    const e = k === 'coin' ? '🪙' : RES[k].e;
    return `<span class="${have < cost[k] ? 'no' : ''}">${e}${fmt(cost[k])}</span>`;
  }).join(sep);
}
function renderCards() {
  if ($('drawer').hidden) return;
  const list = BUILD_LIST.filter((b) => b.cat === drawerCat && b.id !== 'hall');
  $('cards').innerHTML = list.map((d) => {
    const lock = !G.unlocked(g, d.id);
    const one = d.one && G.countB(g, d.id) > 0;
    const on = tool && tool.k === 'build' && tool.id === d.id;
    const why = lock ? (d.need === 'ari' && d.st <= g.stage ? '아리와 친구가 되면' : `${d.st + 1}단계`) : one ? '지었어요' : '';
    return `<button type="button" class="card ${lock || one ? 'lock' : ''} ${on ? 'on' : ''}" data-id="${d.id}">${why ? `<span class="lk">${lock ? '🔒 ' : '✓ '}${esc(why)}</span>` : ''}<img src="${bIcon(d.id)}" alt=""><b>${esc(d.n)}</b><div class="cost">${costHtml(G.costOf(g, d.id))}</div></button>`;
  }).join('');
  $('cards').querySelectorAll('.card').forEach((c) => c.onclick = () => {
    const id = c.dataset.id, d = BUILD[id];
    sfx.click();
    if (c.classList.contains('lock')) { buildInfo(id); return; }
    if (d.cat === 'road') { $('drawer').hidden = true; setTool({ k: 'road', kind: id === 'road2' ? 2 : 1 }); return; }
    setTool({ k: 'build', id }); renderCards();
    if (isTouch()) { toastMsg(josa(`${d.n} · ${d.d}`)); if (document.body.classList.contains('portrait')) { $('drawer').hidden = true; setTool(tool); } }
  });
}
// 잠긴 건물 설명
function buildInfo(id) {
  const d = BUILD[id];
  toastMsg(josa(`${d.n} · ${d.d}`) + ' · ' + (d.need === 'ari' && d.st <= g.stage ? '아리와 친구가 되면 열려요' : `마을 단계 ${d.st + 1}(${STAGES[d.st].n})에서 열려요`));
}

// ───────── 알림 ─────────
function toastMsg(msg, cls = '', onClick) {
  const f = $('feed');
  const el = document.createElement('div');
  el.className = cls; el.textContent = msg;
  if (onClick) el.onclick = onClick;
  f.prepend(el);
  while (f.children.length > 4) f.lastChild.remove();
  setTimeout(() => el.remove(), 5200);
}
function bName(k) { const b = g.byId[k]; return b ? BUILD[b.id].n : ''; }
function handleEvents() {
  const ev = g.ev.splice(0);
  for (const e of ev) {
    switch (e.k) {
      case 'firstMove': toastMsg(EVENT_TEXT.firstMove, 'good'); sfx.coin(); break;
      case 'friendHome': if (FRIEND_LINES[e.who]) say(e.who, FRIEND_LINES[e.who][0]); break;
      case 'fire': toastMsg(josa(`${bName(e.b)}에 불이 났어요! 눌러서 고쳐 주세요`), 'bad', () => focusB(e.b)); sfx.hurt(); break;
      case 'storm': toastMsg(EVENT_TEXT.storm.replace('{}', e.n), 'bad'); break;
      case 'parade': toastMsg(EVENT_TEXT.parade, 'gold'); break;
      case 'sick': toastMsg(EVENT_TEXT.sick, 'bad'); break;
      case 'harvest': toastMsg(EVENT_TEXT.harvest, 'good'); break;
      case 'prankStop': toastMsg(EVENT_TEXT.prankStop, 'good'); break;
      case 'prank':
        if (e.kind === 'coin') toastMsg(`아리가 동전 ${e.v}개를 슬쩍 가져갔어요!`, 'bad');
        else if (e.kind === 'trick') toastMsg(josa(`아리가 ${bName(e.b)}에 장난을 쳤어요 (내일 풀려요)`), 'bad', () => focusB(e.b));
        else if (e.kind === 'leaves') toastMsg(`아리가 ${RES[e.res].n} ${e.v}개를 나뭇잎으로 바꿨어요!`, 'bad');
        else toastMsg(`아리가 몰래 꽃 화단 ${e.v}개를 심어 놓았어요`, 'good');
        break;
      case 'ariGift': toastMsg(`아리의 선물: 동전 ${e.v}개`, 'gold'); sfx.coin(); break;
      case 'gift': toastMsg(`${FRIENDS[e.who].n}의 선물: ${RES[e.res].n} ${e.v}개`, 'good'); break;
      case 'fest': toastMsg(josa(`${e.name}[이/가] 열렸어요! 사흘 동안 모두 신나요`), 'gold'); sfx.win(); break;
      case 'req': toastMsg(EVENT_TEXT.req.replace('{}', FRIENDS[e.who].n), '', reqScreen); break;
      case 'ach': { const a = ACHIEVEMENTS.find((x) => x.id === e.id); if (a) { toastMsg('🏆 업적: ' + a.n, 'gold'); sfx.up(); } break; }
      case 'story': talk(STORY[e.id]); break;
      case 'won': talk(STORY.win, () => wonScreen()); sfx.win(); break;
    }
  }
}
function focusB(k) { const b = g.byId[k]; if (!b) return; const s = BUILD[b.id].sz; centerOn(b.x + s / 2, b.y + s / 2); sel = k; openInfo(); }

// ───────── 대화 ─────────
$('talk').addEventListener('click', () => { if (talking) talkNext(); });
function talk(lines, done) {
  if (!lines || !lines.length) { if (done) done(); return; }
  talkQ.push(...lines.map((l) => ({ who: l[0], text: l[1] })));
  if (done) talkQ.push({ done });
  if (!talking) talkNext();
}
function talkNext() {
  const box = $('talk');
  let it = talkQ.shift();
  while (it && it.done) { const f = it.done; it = talkQ.shift(); if (!it) { box.hidden = true; talking = false; f(); return; } setTimeout(f, 0); }
  if (!it) { box.hidden = true; talking = false; if (mode === 'play') pauseButton(true); return; }
  talking = true; box.hidden = false;
  const f = FRIENDS[it.who];
  $('talkWho').textContent = f ? f.n : '';
  $('talkText').textContent = it.text;
  paint($('talkFace'), 64, 64, (c) => { if (f) drawBust(c, f.ch, 32, 34, 60, { happy: true, time: performance.now() / 1000 }); });
  sfx.click();
}
function say(who, text) { toastMsg(`${FRIENDS[who].n} · ${text}`); }

// ───────── 윗막대 ─────────
let hudT = 0;
function refreshHud(force) {
  if (!g) return;
  const now = performance.now();
  if (!force && now - hudT < 250) return;
  hudT = now;
  const sea = SEASONS[G.seasonOf(g)], we = WEATHER[g.weather];
  $('sCoin').textContent = '🪙 ' + fmt(g.r.coin);
  $('sCoin').classList.toggle('bad', g.r.coin < 0);
  $('sPop').textContent = '👥 ' + fmt(g.pop) + (document.body.classList.contains('narrow') ? '' : '/' + fmt(g.cap));
  $('sHap').textContent = (g.hap >= 70 ? '😊 ' : g.hap >= 45 ? '🙂 ' : '😟 ') + Math.round(g.hap);
  $('sHap').classList.toggle('bad', g.hap < 40);
  const h = G.hourOf(g);
  $('sDate').innerHTML = `${sea.e} ${esc(G.dayOf(g) + '일째')} <span class="w">${we.e} ${String(h).padStart(2, '0')}:00</span>`;
  const ready = G.canAdvance(g);
  $('dotTasks').hidden = !ready;
  $('dotReq').hidden = !g.req.some((r) => g.r[r.res] >= r.n);
  if (ready && readyShown !== g.stage) { readyShown = g.stage; toastMsg('마을 단계를 올릴 수 있어요! 📋 할 일을 눌러 주세요', 'gold', tasksScreen); sfx.up(); }
  if (sel && !$('info').hidden) openInfo(true);
}

// ───────── 건물 정보 ─────────
const STATUS = {
  ok: '잘 일하고 있어요', noroad: '길과 이어지지 않았어요', nowork: '일꾼이 없어요 (주민이 더 필요해요)', nopower: '전기가 모자라요', noinput: '재료가 모자라요',
  full: '창고가 가득 찼어요', rest: '이번 계절엔 쉬어요', fire: '불이 났어요!', storm: '태풍에 부서졌어요', ari: '아리의 장난에 걸렸어요 (내일 풀려요)', off: '꺼 두었어요', nowater: '물이 없어요 (근처에 우물을 지어 주세요)'
};
const BUBBLE = { noroad: '🛣️', nowork: '👷', nopower: '⚡', noinput: '📦', full: '📦', nowater: '💧' };
const NEED_N = { road: '길', water: '물', food: '음식 {}가지', shop: '잡화점', cloth: '옷감', school: '학교', health: '진료소', power: '전기', toy: '장난감', market: '시장', fun: '즐길 곳 {}가지', cake: '케이크', perfume: '향수', land: '기념물', hap: '행복 {}' };
function needLabel(k, v) { return NEED_N[k].replace('{}', v == null ? '' : v); }
function closeInfo() { $('info').hidden = true; sel = null; }
function openInfo(refresh) {
  const b = sel && g.byId[sel];
  if (!b) { closeInfo(); return; }
  const d = BUILD[b.id], box = $('info');
  if (!refresh) { $('drawer').hidden = true; if (tool) { tool = null; setTool(null); } }
  // 버튼을 누르는 중이면 다시 그리지 않음
  if (refresh && box.matches(':hover') && !isTouch()) return;
  if (refresh && box.dataset.k === String(b.k) && performance.now() - (box.dataset.t || 0) < 1000) return;
  box.dataset.k = b.k; box.dataset.t = performance.now();
  const stc = G.status(g, b);
  const rows = [];
  let title = d.n, sub = '';
  if (d.home) {
    title = `${d.n} · ${HOUSE_LV[b.hl].n}`;
    sub = `${b.hl}단계 · 주민 ${b.occ}/${d.home[b.hl - 1]}명`;
    rows.push(['행복도', Math.round(b.hap == null ? g.hap : b.hap)]);
    rows.push(['세금 (하루)', '🪙 ' + (b.occ * HOUSE_LV[b.hl].tax * TAX[g.tax].m).toFixed(1)]);
  } else {
    sub = (d.cat === 'land' || d.cat === 'road' || d.id === 'flowerbed' ? '' : `${b.lv}단계 · `) + (CATS.find((c) => c.id === d.cat) || {}).n;
    if (d.jobs) rows.push(['일꾼', `${Math.round(d.jobs * [0, 1, 1.5, 2][b.lv] * G.effOf(g, d))}/${Math.round(d.jobs * [0, 1, 1.5, 2][b.lv])}명`]);
    if (d.make) for (const k in d.make) { const now = d.make[k] * LV_MUL[b.lv] * (b.e || 0), max = d.make[k] * LV_MUL[b.lv]; rows.push([`${RES[k].e} ${RES[k].n} 만들기`, `하루 ${now.toFixed(1)} / 최대 ${max.toFixed(0)}`]); }
    if (d.use) rows.push(['쓰는 것', Object.keys(d.use).map((k) => `${RES[k].e}${(d.use[k] * LV_MUL[b.lv]).toFixed(0)}`).join(' ') + ' /일']);
    if (d.near) rows.push(['주변 ' + d.near.t.map((t) => TERRAIN[t].n).join('·'), `${b.nearN || 0}칸 · 효율 ${Math.round(G.nearEff(d, b.nearN || 0) * 100)}%`]);
    if (d.pw > 0) rows.push(['⚡ 전기 만들기', Math.round(d.pw * LV_MUL[b.lv])]);
    if (d.pw < 0) rows.push(['⚡ 전기 쓰기', -d.pw]);
    if (d.cover) rows.push(['닿는 범위', `${d.cover.r + b.lv - 1}칸`]);
    if (d.fun) rows.push(['즐거움', `+${d.fun + (b.lv - 1) * Math.ceil(d.fun / 3)} (${(d.funR || (d.cover ? d.cover.r : 3)) + b.lv - 1}칸)`]);
    if (d.income) rows.push(['손님 (하루)', Math.round(b.cust || 0) + '명']);
    if (d.store) rows.push(['창고', '+' + Math.round(d.store * (b.lv === 1 ? 1 : b.lv === 2 ? 1.6 : 2.4))]);
    if (d.trash) rows.push(['쓰레기 치우기', Math.round(d.trash * LV_MUL[b.lv]) + '/일']);
    if (d.tour) rows.push(['손님 끌기', '+' + Math.round(d.tour * LV_MUL[b.lv])]);
    if (d.up) rows.push(['유지비', '🪙 ' + (d.up * (1 + 0.6 * (b.lv - 1)) * (1.4 + g.stage * 0.15)).toFixed(1) + '/일']);
    if (d.noise) rows.push(['시끄러움', '🔊'.repeat(Math.min(3, d.noise))]);
  }
  let html = `<button type="button" class="x" data-a="x" aria-label="닫기">✕</button><div class="ih"><img src="${bIcon(b.id)}" alt=""><div class="grow"><h3>${esc(title)}</h3><div class="sub">${esc(sub)}</div></div></div>`;
  html += `<div class="${stc === 'ok' ? 'sub' : 'warn'}">${esc(STATUS[stc] || '')}</div>`;
  // 친구
  const fr = d.friend && g.friends[d.friend] ? d.friend : null;
  if (fr) { const lines = FRIEND_LINES[fr]; html += `<div class="say"><canvas class="face" data-f="${fr}"></canvas><span><b>${esc(FRIENDS[fr].n)}</b> ${esc(lines[(G.dayOf(g) + b.k) % lines.length])}</span></div>`; }
  html += rows.map(([a, v]) => `<div class="row"><span>${esc(a)}</span><span>${esc(v)}</span></div>`).join('');
  if (d.home) {
    if (b.hl < 5) {
      const nx = G.houseNeed(g, b, b.hl + 1);
      html += `<div class="sub" style="margin-top:6px">${esc(HOUSE_LV[b.hl + 1].n)}[이/가] 되려면</div><div class="need">${nx.map(([k, ok, v]) => `<span class="${ok ? 'ok' : 'no'}">${ok ? '✓' : '✗'} ${esc(needLabel(k, v))}</span>`).join('')}</div>`;
    } else html += `<div class="sub" style="margin-top:6px">가장 큰 집이에요! ⭐</div>`;
  }
  if (d.id === 'hall') {
    html += `<div class="row"><span>마을 단계</span><span>${g.stage + 1}/9 · ${esc(STAGES[g.stage].n)}</span></div>`;
    html += `<div class="row"><span>창고 크기</span><span>${fmt(G.storeCap(g))}</span></div>`;
  }
  // 버튼
  const btns = [];
  if (b.dmg && b.dmg !== 'ari') btns.push(`<button type="button" class="btn primary small" data-a="fix">🔧 고치기 <span class="costl">${costHtml(G.repairCost(g, b))}</span></button>`);
  const up = G.canUpgrade(g, b);
  if (up.cost) btns.push(`<button type="button" class="btn small ${up.ok ? 'gold' : ''}" data-a="up" ${up.ok ? '' : 'disabled'}>⬆ ${b.lv + 1}단계 <span class="costl">${costHtml(up.cost)}</span></button>`);
  if (up.why && up.cost && !up.ok && up.why !== '재료가 모자라요') btns.push(`<span class="sub">${esc(up.why)}</span>`);
  if (d.id === 'hall') btns.push('<button type="button" class="btn small" data-a="tasks">📋 할 일</button><button type="button" class="btn small" data-a="store">📦 교역</button><button type="button" class="btn small" data-a="town">💰 세금</button>');
  if (d.id === 'square') { const f = G.canFest(g); btns.push(`<button type="button" class="btn small ${f.ok ? 'primary' : ''}" data-a="fest" ${f.ok ? '' : 'disabled'}>🎆 축제 열기 <span class="costl">${costHtml(G.festCost(g))}</span></button>${f.ok ? '' : `<span class="sub">${esc(f.why)}</span>`}`); }
  if (d.id !== 'hall' && (d.jobs || d.use || d.pw)) btns.push(`<button type="button" class="btn small" data-a="off">${b.off ? '▶ 켜기' : '⏸ 끄기'}</button>`);
  if (d.id !== 'hall') btns.push('<button type="button" class="btn small danger" data-a="doze">🧹 부수기</button>');
  html += `<div class="btns">${btns.join('')}</div>`;
  if (!d.home) html += `<p class="sub" style="margin:8px 0 0">${esc(d.d)}</p>`;
  box.innerHTML = josa(html);
  box.hidden = false;
  box.querySelectorAll('canvas.face').forEach((c) => paint(c, 44, 44, (x) => drawBust(x, FRIENDS[c.dataset.f].ch, 22, 23, 42, { happy: true })));
  box.onclick = (e) => {
    const a = e.target.closest('[data-a]');
    if (!a || a.disabled) return;
    const k = a.dataset.a;
    sfx.click();
    if (k === 'x') closeInfo();
    else if (k === 'fix') { const r = G.repair(g, b); if (!r.ok) toastMsg(r.why || '', 'bad'); else { sfx.up(); handleEvents(); } openInfo(); }
    else if (k === 'up') { const r = G.upgrade(g, b); if (r.ok) { sfx.up(); toastMsg(josa(`${d.n}[을/를] ${b.lv}단계로 강화했어요`), 'good'); handleEvents(); } else toastMsg(r.why, 'bad'); openInfo(); refreshHud(true); }
    else if (k === 'off') { b.off = !b.off; g.dirty = true; openInfo(); }
    else if (k === 'doze') { if (confirm(josa(`${d.n}[을/를] 부술까요? (값의 30%를 돌려받아요)`))) { G.bulldoze(g, b.x, b.y); noiseSfx(); closeInfo(); refreshHud(true); } }
    else if (k === 'tasks') tasksScreen(); else if (k === 'store') storeScreen(); else if (k === 'town') townScreen();
    else if (k === 'fest') { const r = G.holdFest(g); if (r.ok) handleEvents(); else toastMsg(r.why, 'bad'); openInfo(); }
  };
}
function tileInfo(x, y) {
  const i = G.idx(g, x, y), t = g.t[i];
  if (g.road[i]) { toastMsg(g.t[i] === T.WATER ? '다리' : g.road[i] === 2 ? '돌길' : '흙길'); return; }
  const cl = TERRAIN[t].clear;
  toastMsg(TERRAIN[t].n + (cl ? ` · 🧹로 치우면 ${Object.keys(cl.give).map((k) => RES[k].n + ' ' + cl.give[k]).join(', ')} (🪙${cl.coin})` : ''));
  closeInfo();
}

// ───────── 창들 ─────────
function openScreen(html, cls, map) {
  show(html, cls);
  bind(Object.assign({ close: () => { hide(); pauseButton(true); } }, map || {}));
}
const head = (t) => `<div class="head"><h2>${t}</h2><button type="button" class="x" data-act="close" aria-label="닫기">✕</button></div>`;

function tasksScreen() {
  closeInfo();
  const needs = G.stageNeeds(g);
  const NL = { pop: '주민 {}명', hap: '행복도 {}', b: '{} 짓기', hlv: '{} {}채', made: '{} {}개 만들기', fest: '축제 {}번 열기', tour: '손님 {}명 맞이하기' };
  const nl = (n) => {
    if (n.k === 'b') return josa(`${BUILD[n.id].n}`) + ' 짓기';
    if (n.k === 'hlv') return `${HOUSE_LV[n.lv].n} 넘는 집 ${n.v}채`;
    if (n.k === 'made') return `${RES[n.id].n} ${n.v}개 만들기`;
    return NL[n.k].replace('{}', fmt(n.v));
  };
  const next = STAGES[g.stage + 1];
  const unlock = next ? BUILD_LIST.filter((b) => b.st === g.stage + 1) : [];
  const sc = g.scen && SCENARIOS.find((s) => s.id === g.scen);
  let goal = '';
  if (sc) {
    const gg = sc.goal;
    goal = `<h3 style="margin:14px 0 6px;font-size:15px">🎯 ${esc(sc.n)}의 목표</h3><ul class="list"><li class="${g.stage >= gg.stage ? 'done' : ''}"><span class="ic">${g.stage >= gg.stage ? '✅' : '🏘️'}</span><div class="grow"><b>마을 단계 ${gg.stage + 1}: ${esc(STAGES[gg.stage].n)}</b></div></li>${gg.tour ? `<li class="${g.stats.tourT >= gg.tour ? 'done' : ''}"><span class="ic">${g.stats.tourT >= gg.tour ? '✅' : '🧳'}</span><div class="grow"><b>손님 ${fmt(gg.tour)}명</b><span class="sub">${fmt(g.stats.tourT)}명</span></div></li>` : ''}</ul><p class="sub" style="margin:6px 0 0">${g.won ? `<span>${g.won}일째에 깼어요</span> ${'★'.repeat(g.stars)}` : `★★★ <span>${sc.par[0]}일 안</span> · ★★ <span>${sc.par[1]}일 안</span>`}</p>`;
  }
  const html = `${head(`📋 할 일 · ${esc(STAGES[g.stage].n)} (${g.stage + 1}단계)`)}
    ${needs.length ? `<p class="lead">${esc(next.n)}[이/가] 되려면</p>` : '<p class="lead">마지막 단계, 꿈의 도시예요! 마음껏 마을을 키워 보세요.</p>'}
    <ul class="list">${needs.map((x) => `<li class="${x.ok ? 'done' : ''}"><span class="ic">${x.ok ? '✅' : '⬜'}</span><div class="grow"><b>${esc(nl(x.n))}</b><span class="sub">${fmt(x.cur)} / ${fmt(x.n.v)}</span><div class="prog"><i style="width:${Math.min(100, x.cur / x.n.v * 100)}%"></i></div></div></li>`).join('')}</ul>
    ${needs.length ? `<div class="btns col" style="margin-top:12px"><button type="button" class="btn primary block" data-act="adv" ${G.canAdvance(g) ? '' : 'disabled'}>🎉 ${esc(next.n)}[으로/로] 올리기</button></div>` : ''}
    ${unlock.length ? `<p class="sub" style="margin:12px 0 4px">다음 단계에서 열리는 건물</p><div class="chips">${unlock.map((b) => `<span class="st">${esc(b.n)}</span>`).join('')}</div>` : ''}
    ${goal}
    <div class="help" style="margin-top:14px"><h3>도움말</h3><ul><li>집은 물·음식·가게 같은 것이 채워지면 저절로 커져요. 집을 눌러 무엇이 필요한지 보세요.</li><li>건물 위 말풍선(🛣️💧👷⚡📦)은 문제가 있다는 뜻이에요.</li><li>🔍 보기로 물·행복·범위를 지도 위에 볼 수 있어요.</li></ul></div>`;
  openScreen(josa(html), 'wide', {
    adv: () => {
      const r = G.advance(g);
      if (!r.ok) return;
      hide(); sfx.win(); saveNow();
      const lines = (STAGE_TALK[g.stage] || []).slice();
      show(`<div class="title"><div class="series">마을 단계 ${g.stage + 1}</div><h1>${esc(STAGES[g.stage].n)}</h1><p class="lead">축하 선물 🪙 ${fmt(r.gift)}</p>${r.came.length ? `<p class="lead">새 친구: ${r.came.map((f) => esc(FRIENDS[f].n)).join(', ')}</p>` : ''}</div><canvas id="stCv"></canvas><div class="btns col" style="margin-top:12px"><button type="button" class="btn primary block" data-act="go">좋아요!</button></div>`, 'narrow');
      paint($('stCv'), 300, 110, (c) => { const ids = ['bori', ...r.came]; ids.forEach((f, k) => drawChibi(c, FRIENDS[f].ch, 150 + (k - (ids.length - 1) / 2) * 60, 100, 70, { happy: true, arms: 'up', t: k })); });
      bind({ go: () => { hide(); talk(lines, () => pauseButton(true)); handleEvents(); } });
    }
  });
}

function reqScreen() {
  closeInfo();
  const rq = g.req;
  const html = `${head('💌 친구들의 부탁')}
    ${rq.length ? '' : `<p class="lead">아직 부탁이 없어요. 친구들이 가끔 부탁하러 와요${G.countB(g, 'post') ? '' : ' (콩이의 우체국이 있으면 더 자주 와요)'}.</p>`}
    <ul class="list">${rq.map((r) => { const ok = g.r[r.res] >= r.n; const left = Math.ceil((r.until - g.hour) / 24); return `<li><canvas class="face" data-f="${r.who}"></canvas><div class="grow"><b><span>${esc(FRIENDS[r.who].n)}</span> · <span>${esc(RES[r.res].n)} ${r.n}개 가져다줄래?</span></b><span class="sub">${RES[r.res].e} ${fmt(g.r[r.res])}/${r.n} · 보상 🪙${fmt(r.reward)} · 행복 +${r.hap} · ${left}일 남음</span></div><div class="btns col"><button type="button" class="btn small ${ok ? 'primary' : ''}" data-act="give" data-id="${r.id}" ${ok ? '' : 'disabled'}>주기</button><button type="button" class="btn small" data-act="drop" data-id="${r.id}">거절</button></div></li>`; }).join('')}</ul>
    <p class="sub" style="margin-top:10px">들어준 부탁 ${g.stats.req || 0}번</p>`;
  openScreen(html, '', {
    give: (b) => { const r = G.giveReq(g, +b.dataset.id); if (r.ok) { sfx.coin(); toastMsg(`${FRIENDS[r.r.who].n}: 고마워! 🪙${r.r.reward}`, 'good'); } reqScreen(); refreshHud(true); },
    drop: (b) => { G.dropReq(g, +b.dataset.id); reqScreen(); }
  });
  document.querySelectorAll('#screenBox canvas.face').forEach((c) => paint(c, 44, 44, (x) => drawBust(x, FRIENDS[c.dataset.f].ch, 22, 23, 42, { happy: true })));
}

function storeScreen() {
  closeInfo();
  const cap = G.storeCap(g);
  const groups = [['raw', '원자재'], ['mat', '재료'], ['food', '음식'], ['lux', '사치품'], ['goods', '물건']];
  let rows = '';
  for (const [k, n] of groups) {
    const ks = RES_ORDER.filter((r) => RES[r].k === k);
    rows += `<tr class="grp"><td colspan="5">${esc(n)}</td></tr>`;
    rows += ks.map((r) => `<tr><td>${RES[r].e} ${esc(RES[r].n)}</td><td>${fmt(g.r[r])}</td><td class="${(g.py && g.py[r]) ? 'pos' : 'muted'}">+${((g.py && g.py[r]) || 0).toFixed(0)}</td><td><button type="button" class="btn small" data-act="sell" data-r="${r}" ${g.r[r] >= 1 ? '' : 'disabled'}>팔기 10 · ${G.sellValue(g, r, 10)}</button></td><td><button type="button" class="btn small" data-act="buy" data-r="${r}" ${g.r.coin >= G.buyPrice(g, r) * 10 ? '' : 'disabled'}>사기 10 · ${G.buyPrice(g, r) * 10}</button></td></tr>`).join('');
  }
  const html = `${head('📦 창고와 포코의 교역')}
    <p class="lead">창고 크기 <b>${fmt(cap)}</b> (자원마다) · 가득 차면 더 만들지 않아요. 창고를 지으면 늘어나요.<br>남는 것은 포코에게 팔고, 모자란 것은 사 올 수 있어요 (사는 값은 두 배 넘게 비싸고, 한꺼번에 많이 팔면 값이 내려가요).</p>
    <table class="tbl"><tr><th>자원</th><th>창고</th><th>어제</th><th></th><th></th></tr>${rows}</table>`;
  const top = document.getElementById('screenBox') ? document.getElementById('screenBox').scrollTop : 0;
  const keep = !$('screen').hidden && $('screenBox').dataset.s === 'store';
  openScreen(html, 'wide', {
    sell: (b) => { const n = Math.min(10, Math.floor(g.r[b.dataset.r])); const r = G.trade(g, b.dataset.r, -n); if (r.ok) sfx.coin(); else toastMsg(r.why, 'bad'); storeScreen(); refreshHud(true); },
    buy: (b) => { const r = G.trade(g, b.dataset.r, 10); if (r.ok) sfx.coin(); else toastMsg(r.why, 'bad'); storeScreen(); refreshHud(true); }
  });
  $('screenBox').dataset.s = 'store';
  if (keep) $('screenBox').scrollTop = top;
}

function townScreen(focus) {
  closeInfo();
  G.happiness(g);
  const L = g.last || { tax: 0, shop: 0, tour: 0, up: 0, trade: 0 };
  const net = L.tax + L.shop + L.trade - L.up;
  const hp = g.hapParts || {};
  const HP = [['base', '기본'], ['fun', '즐길 곳'], ['svc', '가게·공공 시설'], ['food', '음식'], ['tax', '세금'], ['fest', '축제'], ['weather', '날씨·사건'], ['noise', '시끄러움'], ['trash', '쓰레기'], ['jobs', '일자리 없음'], ['water', '물 없음'], ['cold', '추위'], ['power', '전기 부족'], ['debt', '빚']];
  const hl = [0, 0, 0, 0, 0, 0]; let houses = 0;
  g.b.forEach((b) => { if (b.occ != null) { hl[b.hl]++; houses++; } });
  const fneed = g.pop * 0.5;
  const unemp = Math.max(0, g.workers - g.jobs);
  const html = `${head('📊 우리 마을')}
    <div class="stats"><div><b>${fmt(g.pop)}</b><span>주민 / ${fmt(g.cap)}</span></div><div><b>${Math.round(g.hap)}</b><span>행복도</span></div><div><b>${g.stage + 1}</b><span>${esc(STAGES[g.stage].n)}</span></div></div>
    ${g.block === 'food' ? '<p class="warn">음식이 모자라 아무도 이사 오지 않아요!</p>' : g.block === 'jobs' ? '<p class="warn">일자리가 모자라 이사 오지 않아요. 일터를 더 지어 주세요.</p>' : ''}
    <h3 style="font-size:15px;margin:10px 0 6px">💰 어제 돈</h3>
    <div class="hapl"><span>세금</span><span class="pos">+${fmt(L.tax)}</span><span>가게·손님</span><span class="pos">+${fmt(L.shop)}</span><span>교역</span><span class="pos">+${fmt(L.trade)}</span><span>유지비</span><span class="neg">−${fmt(L.up)}</span><span><b>합계</b></span><span class="${net >= 0 ? 'pos' : 'neg'}">${net >= 0 ? '+' : '−'}${fmt(Math.abs(net))}</span></div>
    <h3 style="font-size:15px;margin:12px 0 6px">🏦 세금</h3>
    <div class="chips">${TAX.map((t, i) => `<button type="button" data-act="tax" data-v="${i}" class="${g.tax === i ? 'on' : ''}">${esc(t.n)} (×${t.m}, 행복 ${t.hap >= 0 ? '+' : ''}${t.hap})</button>`).join('')}</div>
    <h3 style="font-size:15px;margin:12px 0 6px" id="hapH">😊 행복도 내역 (평균)</h3>
    <div class="hapl">${HP.filter(([k]) => Math.abs(hp[k] || 0) >= 0.5).map(([k, n]) => `<span>${esc(n)}</span><span class="${hp[k] >= 0 ? 'pos' : 'neg'}">${hp[k] >= 0 ? '+' : ''}${Math.round(hp[k])}</span>`).join('')}</div>
    <h3 style="font-size:15px;margin:12px 0 6px">👷 일과 살림</h3>
    <div class="hapl">
      <span>일꾼 / 일자리</span><span>${fmt(g.workers)} / ${fmt(g.jobs)}${unemp > 4 ? ` <span class="neg">(${unemp}명 놀아요)</span>` : ''}</span>
      <span>음식 (어제 만듦 / 먹는 양)</span><span class="${(g.foodDay || 0) >= fneed ? 'pos' : 'neg'}">${fmt(g.foodDay || 0)} / ${fmt(fneed)} · ${g.variety}가지</span>
      <span>⚡ 전기</span><span class="${g.pw.ratio >= 1 ? 'pos' : 'neg'}">${Math.round(g.pw.make)} / ${Math.round(g.pw.use)}</span>
      <span>🗑️ 쓰레기 (하루 / 치우는 양)</span><span class="${g.trash.cap >= g.trash.make ? 'pos' : 'neg'}">${g.trash.make.toFixed(0)} / ${g.trash.cap.toFixed(0)}${g.trash.pile > 1 ? ` · 쌓임 ${Math.round(g.trash.pile)}` : ''}</span>
      <span>🧳 손님 (어제 / 모두)</span><span>${fmt(L.tour)} / ${fmt(g.stats.tourT)}</span>
      <span>🏠 집 ${houses}채</span><span>${[1, 2, 3, 4, 5].map((l) => `${l}단계 ${hl[l]}`).join(' · ')}</span>
    </div>
    <div class="btns" style="margin-top:14px"><button type="button" class="btn" data-act="ach">🏆 업적 ${Object.keys(g.ach).length}/${ACHIEVEMENTS.length}</button><button type="button" class="btn" data-act="fr">💞 친구들</button></div>`;
  openScreen(html, 'wide', {
    tax: (b) => { g.tax = +b.dataset.v; G.happiness(g); townScreen(); },
    ach: () => achScreen(townScreen),
    fr: () => friendsScreen()
  });
  if (focus === 'hap') { const h = $('hapH'); if (h) h.scrollIntoView(); }
}
function achScreen(back) {
  const all = ACHIEVEMENTS.map((a) => { const on = (g && g.ach[a.id]) || meta.ach[a.id]; return `<div class="${on ? 'on' : ''}"><b>${on ? '🏆' : '🔒'} ${esc(a.n)}</b>${esc(a.d)}</div>`; }).join('');
  openScreen(`${head('🏆 업적')}<div class="ach">${all}</div><div class="btns" style="margin-top:12px"><button type="button" class="btn" data-act="back">← 돌아가기</button></div>`, 'wide', { back: () => (back ? back() : titleScreen()) });
}
function friendsScreen() {
  const html = `${head('💞 마을의 친구들')}<ul class="list">${FRIEND_ORDER.map((f) => { const on = g.friends[f]; const d = FRIENDS[f]; const home = BUILD[d.home]; return `<li class="${on ? '' : 'lock'}" style="${on ? '' : 'opacity:.5'}"><canvas class="face" data-f="${f}"></canvas><div class="grow"><b>${on ? esc(d.n) : '???'} · ${esc(d.role)}</b><span class="sub">${on ? esc(home.n) + ' · ' + esc(FRIEND_LINES[f][0]) : (f === 'ari' ? '어딘가에서 마을을 지켜보고 있어요' : `마을 단계 ${d.stage + 1}에서 와요`)}</span></div></li>`; }).join('')}</ul>`;
  openScreen(html, '', {});
  document.querySelectorAll('#screenBox canvas.face').forEach((c) => paint(c, 44, 44, (x) => { if (g.friends[c.dataset.f]) drawBust(x, FRIENDS[c.dataset.f].ch, 22, 23, 42, { happy: true }); else { x.fillStyle = '#3f3466'; x.beginPath(); x.arc(22, 22, 18, 0, 7); x.fill(); } }));
}
const VIEWS = [[null, '끄기'], ['water', '💧 물'], ['hap', '😊 행복'], ['noise', '🔊 시끄러움'], ['fun', '🌳 즐길 곳'], ['shop', '🛍️ 잡화점'], ['market', '🧺 시장'], ['school', '🏫 학교'], ['health', '🩺 진료'], ['police', '🛡️ 경비'], ['fire', '🚒 소방'], ['land', '🗽 기념물'], ['conn', '🛣️ 길 이음']];
function viewMenu() {
  closeInfo();
  openScreen(`${head('🔍 지도 위에 보기')}<div class="chips">${VIEWS.map(([k, n]) => `<button type="button" data-act="v" data-v="${k || ''}" class="${view === k ? 'on' : ''}">${esc(n)}</button>`).join('')}</div><p class="sub" style="margin-top:10px">파란 칸이 닿는 곳이에요. 행복은 집마다 빨강(낮음)~초록(높음).</p>`, 'narrow', {
    v: (b) => { view = b.dataset.v || null; hide(); pauseButton(true); document.querySelector('[data-tb="view"]').classList.toggle('on', !!view); }
  });
}

// ───────── 메뉴 ─────────
function openMenu() {
  closeInfo();
  openScreen(`${head('≡ 메뉴')}<div class="btns col">
    <button type="button" class="btn block" data-act="close">▶ 계속하기</button>
    <button type="button" class="btn block" data-act="save">💾 저장하기 (칸 ${slot})</button>
    <button type="button" class="btn block" data-act="help">❓ 도움말</button>
    <button type="button" class="btn block" data-act="ach">🏆 업적</button>
    <button type="button" class="btn block" data-act="title">🏠 처음 화면으로 (저장됨)</button>
  </div><p class="sub" style="margin-top:12px">마을 하루마다 저절로 저장돼요. 이 마을: ${esc(g.name || (g.scen ? SCENARIOS.find((s) => s.id === g.scen).n : '자유 모드'))} · ${g.w}×${g.h}</p>`, 'narrow', {
    save: () => { saveNow(); toastMsg('저장했어요', 'good'); hide(); pauseButton(true); },
    help: () => helpScreen(),
    ach: () => achScreen(openMenu),
    title: () => { saveNow(); titleScreen(); }
  });
}
function helpScreen() {
  openScreen(`${head('❓ 마을 만들기 도움말')}<div class="help">
    <h3>시작하기</h3><ul><li>모든 건물은 <b>마을회관과 이어진 길</b> 옆에 있어야 일해요.</li><li>집에는 <b>물</b>(우물)이 필요하고, 주민이 먹을 <b>음식</b>(생선·과일·빵…)이 있어야 이사 와요.</li><li>주민은 일꾼이 되어 농장·공방·가게에서 일해요. 일꾼은 <b>음식·물·전기</b> 일터에 먼저 가고, 남은 일꾼은 다른 일터에 고루 나눠 가요.</li></ul>
    <h3>집이 커지려면</h3><ul><li>집은 필요한 것(음식 가짓수, 잡화점, 학교, 진료소, 전기, 옷감, 장난감, 시장, 즐길 곳, 케이크, 향수, 기념물…)이 채워지면 하루에 한 단계씩 저절로 커져요. 모자라면 다시 작아져요.</li><li>큰 집일수록 주민이 많고 세금도 많이 내요.</li></ul>
    <h3>행복도</h3><ul><li>공원·놀이터 같은 즐길 곳, 가게, 학교·진료소·경비소가 가까우면 올라가요.</li><li>공방·광산 같은 시끄러운 곳 옆, 쓰레기, 일자리 없음, 높은 세금은 행복을 내려요.</li></ul>
    <h3>계절과 사건</h3><ul><li>겨울엔 밭이 덜 자라고 집마다 난방 나무가 들어요. 가을에 모아 두세요.</li><li>태풍·불·아리의 장난이 일어나요. 소방서와 루의 경비소가 지켜 줘요. 부서진 건물은 눌러서 고쳐요.</li><li>나비의 축제 광장에서 축제를 열면 사흘 동안 행복과 손님이 늘어요.</li></ul>
    <h3>조작</h3><ul><li>휴대폰: 끌어서 지도 이동, 두 손가락으로 확대, 건물을 눌러 정보 보기. 길·부수기·집은 끌어서 여러 칸.</li><li>컴퓨터: 끌기·WASD·화살표로 이동, 휠로 확대, 오른쪽 버튼 끌기로 이동(길 그릴 때).<br>단축키: <kbd>B</kbd> 짓기 <kbd>R</kbd> 길 <kbd>X</kbd> 부수기 <kbd>T</kbd> 할 일 <kbd>F</kbd> 부탁 <kbd>I</kbd> 창고 <kbd>M</kbd> 마을 <kbd>V</kbd> 보기 <kbd>Space</kbd> 멈춤 <kbd>1</kbd><kbd>2</kbd><kbd>4</kbd> 빠르기 <kbd>Esc</kbd> 취소</li></ul>
  </div><div class="btns" style="margin-top:12px"><button type="button" class="btn primary" data-act="close">알겠어요</button></div>`, 'wide', {});
}

// ───────── 처음 화면 ─────────
window.__ktMusic = () => mode === 'play';
function titleScreen() {
  mode = 'title'; g = null; closeInfo(); setTool(null);
  $('hud').hidden = true; $('drawer').hidden = true; pauseButton(false);
  const last = slotInfo(meta.last || 1);
  show(`<div class="title"><canvas id="logo"></canvas><div class="series">케모미미</div><h1>마을 <em>만들기</em></h1><p class="lead">빈 들판에 길을 내고 집과 가게를 지어<br>친구들이 모여 사는 꿈의 도시를 만들어요.</p></div>
    <div class="btns col">
      ${last ? `<button type="button" class="btn primary block" data-act="cont">▶ 이어 하기 · ${esc(slotLabel(last))}</button>` : ''}
      <button type="button" class="btn ${last ? '' : 'primary'} block" data-act="new">🏗️ 새 마을</button>
      <button type="button" class="btn block" data-act="load">📂 불러오기</button>
      <div class="btns two"><button type="button" class="btn" data-act="ach">🏆 업적</button><button type="button" class="btn" data-act="help">❓ 도움말</button></div>
    </div>`, 'narrow');
  paintLogo();
  bind({ cont: () => startSlot(meta.last || 1), new: newScreen, load: loadScreen, ach: () => achScreen(), help: () => { helpScreen(); bind({ close: titleScreen }); } });
}
function slotLabel(o) {
  const sc = o.scen && SCENARIOS.find((s) => s.id === o.scen);
  return `${o.name || (sc ? sc.n : '자유 모드')} · ${STAGES[o.stage].n} · ${fmt(o.pop || 0)}명 · ${Math.floor(o.hour / 24) + 1}일째`;
}
function paintLogo() {
  paint($('logo'), 320, 150, (c) => {
    c.save(); c.translate(160, 40); c.scale(0.8, 0.8);
    const fake = { w: 5, h: 5, t: new Uint8Array(25), road: new Uint8Array(25), occ: new Int32Array(25), byId: {} };
    for (let i = 0; i < 5; i++) fake.road[2 * 5 + i] = 1;
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) drawGround(c, fake, x, y, { season: 0, t: 0 });
    for (let x = 0; x < 5; x++) drawRoad(c, fake, x, 2, { season: 0 });
    const lst = [{ id: 'house', x: 0, y: 0, hl: 3 }, { id: 'cafe', x: 1, y: 0 }, { id: 'hall', x: 3, y: 0 }, { id: 'house', x: 0, y: 3, hl: 2 }, { id: 'bakery', x: 1, y: 3 }, { id: 'park', x: 3, y: 3 }, { id: 'house', x: 4, y: 3, hl: 4 }, { id: 'fountain', x: 2, y: 4 }];
    lst.sort((a, b) => a.x + a.y - b.x - b.y).forEach((o, k) => drawBuilding(c, null, Object.assign({ k: k + 2, lv: 1, occ: 1, e: 1 }, o), { t: 0.3, zoom: 1, season: 0, glows: [] }));
    c.restore();
    ['bori', 'miyu', 'poko', 'toto', 'momo'].forEach((f, k) => drawChibi(c, FRIENDS[f].ch, 40 + k * 60, 146, 50, { happy: true, t: k }));
  });
}
function newScreen() {
  let tab = 'scen', size = 1;
  const draw = () => {
    const scen = SCENARIOS.map((s) => { const m = meta.scen[s.id]; return `<li class="scn" data-act="scn" data-id="${s.id}"><span class="ic">${{ river: '🏞️', snow: '🏔️', isles: '🏝️', forest: '🌲' }[s.id]}</span><div class="grow"><b>${esc(s.n)} <span class="stars">${m ? '★'.repeat(m.stars) + '☆'.repeat(3 - m.stars) : ''}</span></b><span class="sub">${esc(s.d)}</span><span class="sub">목표: ${STAGES[s.goal.stage].n}${s.goal.tour ? ` · 손님 ${fmt(s.goal.tour)}명` : ''} · ${s.size}×${s.size}</span></div></li>`; }).join('');
    const free = `<p class="lead">정해진 목표 없이 마음껏 마을을 키워요. 땅은 매번 새로 만들어져요.</p><div class="chips">${FREE_SIZES.map((f, i) => `<button type="button" data-act="size" data-v="${i}" class="${i === size ? 'on' : ''}">${esc(f.n)} ${f.size}×${f.size}</button>`).join('')}</div><p style="margin:12px 0 6px" class="sub">마을 이름 (없어도 돼요)</p><input class="name" id="tname" maxlength="14" placeholder="예: 별빛 마을"><div class="btns col" style="margin-top:12px"><button type="button" class="btn primary block" data-act="free">🌱 이 땅에서 시작</button></div>`;
    show(`${head('🏗️ 새 마을')}<div class="tabs"><button type="button" class="tab" data-act="tab" data-v="scen" aria-pressed="${tab === 'scen'}">🎯 시나리오</button><button type="button" class="tab" data-act="tab" data-v="free" aria-pressed="${tab === 'free'}">🌱 자유 모드</button></div>${tab === 'scen' ? `<ul class="list">${scen}</ul>` : free}`, 'wide');
    bind({
      close: titleScreen,
      tab: (b) => { tab = b.dataset.v; draw(); },
      size: (b) => { size = +b.dataset.v; const n = $('tname') && $('tname').value; draw(); if (n) $('tname').value = n; },
      scn: (b) => pickSlot((n) => startNew(n, { scen: b.dataset.id })),
      free: () => { const name = ($('tname').value || '').trim().slice(0, 14); pickSlot((n) => startNew(n, { size: FREE_SIZES[size].size, name })); }
    });
  };
  draw();
}
function pickSlot(then) {
  const items = [1, 2, 3].map((n) => { const o = slotInfo(n); return `<li data-act="slot" data-n="${n}"><span class="ic">${o ? '🏘️' : '➕'}</span><div class="grow"><b>칸 ${n}</b><span class="sub">${o ? esc(slotLabel(o)) : '비어 있음'}</span></div></li>`; }).join('');
  show(`${head('저장할 칸 고르기')}<div class="slots"><ul class="list">${items}</ul></div>`, 'narrow');
  bind({ close: newScreen, slot: (b) => { const n = +b.dataset.n; if (slotInfo(n) && !confirm(`칸 ${n}의 마을을 지우고 새로 시작할까요?`)) return; then(n); } });
}
function loadScreen() {
  const items = [1, 2, 3].map((n) => { const o = slotInfo(n); return `<li data-act="${o ? 'go' : ''}" data-n="${n}" style="${o ? '' : 'opacity:.5'}"><span class="ic">${o ? '🏘️' : '·'}</span><div class="grow"><b>칸 ${n}</b><span class="sub">${o ? esc(slotLabel(o)) : '비어 있음'}</span></div>${o ? `<button type="button" class="btn small danger" data-act="del" data-n="${n}">지우기</button>` : ''}</li>`; }).join('');
  show(`${head('📂 불러오기')}<div class="slots"><ul class="list">${items}</ul></div>`, 'narrow');
  bind({ close: titleScreen, go: (b, e) => { if (e.target.closest('[data-act="del"]')) return; startSlot(+b.dataset.n); }, del: (b) => { const n = +b.dataset.n; if (confirm(`칸 ${n}의 마을을 지울까요? 되돌릴 수 없어요.`)) { localStorage.removeItem(SLOT_KEY(n)); loadScreen(); } } });
}
function startNew(n, o) {
  slot = n;
  g = G.newGame(o);
  begin();
  saveNow();
  talk(INTRO, () => pauseButton(true));
}
function startSlot(n) {
  const o = slotInfo(n);
  if (!o) { newScreen(); return; }
  slot = n;
  try { g = G.fromSave(o); } catch (e) { console.error(e); toastMsg('저장을 읽지 못했어요', 'bad'); return; }
  begin();
  // 자리를 비운 동안 (실제 30초 = 마을 1시간, 최대 이틀)
  const away = (Date.now() - (g.at || Date.now())) / 1000;
  if (away > 120) {
    const r = G.catchUp(g, away / 30);
    if (r.hours >= 1) toastMsg(`자리를 비운 동안 ${r.hours}시간이 흘렀어요 · 주민 ${r.pop >= 0 ? '+' : ''}${r.pop} · 🪙 ${r.coin >= 0 ? '+' : ''}${fmt(r.coin)}`, 'gold');
    handleEvents();
  }
  readyShown = G.canAdvance(g) ? g.stage : -1;
}
function begin() {
  mode = 'play'; hide();
  $('hud').hidden = false; pauseButton(true, openMenu);
  const hall = g.b.find((b) => b.id === 'hall');
  cam.z = st.H > st.W ? 0.9 : 1.1;
  centerOn(hall.x + 1, hall.y + 1.5);
  walkers = []; sel = null; tool = null; view = null; acc = 0;
  setSpeed(1);
  G.tick(g); handleEvents();
  refreshHud(true);
  lastSave = g.hour;
}
function wonScreen() {
  const sc = SCENARIOS.find((s) => s.id === g.scen);
  saveNow();
  show(`<div class="title"><div class="series">${esc(sc.n)}</div><h1>목표 <em>달성!</em></h1><p class="lead">${g.won}일째 · ${'★'.repeat(g.stars)}${'☆'.repeat(3 - g.stars)}<br>주민 ${fmt(g.pop)}명 · 행복도 ${Math.round(g.hap)}</p></div>
    <div class="btns col"><button type="button" class="btn block" data-syasi-share data-record="${fmt(g.stats.maxPop)}명">📤 결과 공유</button><button type="button" class="btn primary block" data-act="go">계속 마을 키우기</button><button type="button" class="btn block" data-act="title">처음 화면으로</button></div>`, 'narrow');
  bind({ go: () => { hide(); pauseButton(true); }, title: titleScreen });
}
window.syasiShareRecord = () => (g ? { record: fmt(g.stats.maxPop || g.pop) + '명' } : null);
window.syasiLeaveGuard = () => { if (g) saveNow(); return null; };
addEventListener('pagehide', () => { if (g) saveNow(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && g) saveNow(); });

// ───────── 걷는 주민 ─────────
const PAL = RESIDENT_ANIMALS.map((a, i) => ({ animal: a, hair: ['#f2c46b', '#f08a4b', '#8d96a8', '#8a5a3c', '#9a7a5c', '#f4ede6', '#e8b07a', '#c9925a'][i], hair2: ['#d9a441', '#d0652b', '#646d80', '#6b4129', '#6a523c', '#d9cbbd', '#c98a55', '#8a5a32'][i], eye: '#4a3020', cloth: ['#f58fb0', '#7a5ad0', '#5a4a8a', '#4f8fd6', '#6aae6a', '#6cc58a', '#f2c94c', '#ff8a6b'][(i * 3) % 8] }));
let roadCache = null, roadVer = -1;
function updateWalkers(dt) {
  const want = Math.min(isTouch() ? 28 : 44, Math.floor(g.pop / 6));
  if (!roadCache || roadVer !== g.b.length + g.hour % 24) {
    roadVer = g.b.length + g.hour % 24;
    roadCache = [];
    for (let i = 0; i < g.road.length; i++) if (g.conn[i]) roadCache.push(i);
  }
  if (!roadCache.length) { walkers = []; return; }
  while (walkers.length < want) {
    const i = roadCache[Math.floor(Math.random() * roadCache.length)], x = i % g.w, y = (i / g.w) | 0;
    walkers.push({ x, y, fx: x, fy: y, tx: x, ty: y, p: 1, pal: PAL[Math.floor(Math.random() * PAL.length)], flip: false });
  }
  if (walkers.length > want) walkers.length = want;
  const v = dt * 1.4 * Math.min(2, Math.max(speed, 0.0001) ** 0.5) * (speed ? 1 : 0);
  for (const w of walkers) {
    w.p += v;
    if (w.p >= 1) {
      w.fx = w.tx; w.fy = w.ty; w.p = 0;
      const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => { const nx = w.fx + dx, ny = w.fy + dy; return G.inB(g, nx, ny) && g.road[G.idx(g, nx, ny)] && !(nx === w.px && ny === w.py); });
      if (!opts.length) { if (!g.road[G.idx(g, w.fx, w.fy)]) { w.dead = true; continue; } w.tx = w.px ?? w.fx; w.ty = w.py ?? w.fy; }
      else { const [dx, dy] = opts[Math.floor(Math.random() * opts.length)]; w.tx = w.fx + dx; w.ty = w.fy + dy; }
      w.px = w.fx; w.py = w.fy;
      w.flip = (w.tx - w.fx) - (w.ty - w.fy) < 0;
    }
    w.x = w.fx + (w.tx - w.fx) * w.p; w.y = w.fy + (w.ty - w.fy) * w.p;
  }
  walkers = walkers.filter((w) => !w.dead);
}

// ───────── 그리기 ─────────
let tNow = 0, particles = [];
function render() {
  const W = st.W, H = st.H, D = st.DPR;
  ctx.setTransform(D, 0, 0, D, 0, 0);
  ctx.fillStyle = '#1a1430'; ctx.fillRect(0, 0, W, H);
  if (!g) return;
  const z = cam.z;
  ctx.setTransform(D * z, 0, 0, D * z, D * (W / 2 - cam.x * z), D * (H / 2 - cam.y * z));
  const season = G.seasonOf(g), look = { season, t: tNow };
  // 보이는 칸
  const cs = [toTile(0, 0), toTile(W, 0), toTile(0, H), toTile(W, H + 120 * z)];
  const x0 = Math.max(0, Math.floor(Math.min(...cs.map((c) => c[0]))) - 2), x1 = Math.min(g.w - 1, Math.ceil(Math.max(...cs.map((c) => c[0]))) + 2);
  const y0 = Math.max(0, Math.floor(Math.min(...cs.map((c) => c[1]))) - 2), y1 = Math.min(g.h - 1, Math.ceil(Math.max(...cs.map((c) => c[1]))) + 2);
  const vis = (x, y) => { const [sx, sy] = toScreen(...iso(x + 0.5, y + 0.5)); return sx > -70 * z && sx < W + 70 * z && sy > -30 * z && sy < H + 140 * z; };
  // 땅 바깥 (바다)
  ctx.fillStyle = '#3f7fc0';
  const c0 = iso(0, 0), c1 = iso(g.w, 0), c2 = iso(g.w, g.h), c3 = iso(0, g.h);
  ctx.beginPath(); ctx.moveTo(c0[0], c0[1] - 6); ctx.lineTo(c1[0] + 6, c1[1]); ctx.lineTo(c2[0], c2[1] + 6); ctx.lineTo(c3[0] - 6, c3[1]); ctx.closePath(); ctx.fill();
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (vis(x, y)) drawGround(ctx, g, x, y, look);
  // 겹침
  if (view) drawView(x0, x1, y0, y1, vis);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (g.road[y * g.w + x] && vis(x, y)) drawRoad(ctx, g, x, y, look);
  // 놓을 자리 미리 보기
  const pv = previewSet();
  for (const [x, y, ok] of pv.cells) drawFootprint(ctx, x, y, 1, ok ? 'rgba(111,220,140,.45)' : 'rgba(255,123,138,.45)');
  if (pv.radius) drawRadius(pv.radius);
  // 깊이 순서로 물건·건물·주민
  const night = G.isNight(g), glows = [];
  const buckets = new Map();
  for (const w of walkers) { const s = Math.floor(w.x + 0.5) + Math.floor(w.y + 0.5); if (!buckets.has(s)) buckets.set(s, []); buckets.get(s).push(w); }
  const fest = g.fest.until > g.hour;
  const showSt = cam.z > 0.45 && view !== 'hap';
  for (let s = x0 + y0; s <= x1 + y1; s++) {
    for (let x = Math.max(x0, s - y1); x <= Math.min(x1, s - y0); x++) {
      const y = s - x, i = y * g.w + x;
      const k = g.occ[i];
      if (k) {
        const b = g.byId[k], d = BUILD[b.id];
        if (x === b.x + d.sz - 1 && y === b.y + d.sz - 1 && vis(b.x, b.y)) {
          const dim = tool && tool.k === 'doze';
          if (b.k === sel) { ctx.save(); ctx.shadowColor = '#ff9fc0'; ctx.shadowBlur = 12; }
          drawBuilding(ctx, g, b, { t: tNow, night, glows, zoom: z, season, fest, hour: G.hourOf(g) });
          if (b.k === sel) ctx.restore();
          if (view === 'hap' && b.occ != null) { const h = b.hap == null ? g.hap : b.hap; const [hx, hy] = iso(b.x + d.sz / 2, b.y + d.sz / 2, 30 + d.sz * 8); ctx.fillStyle = h >= 65 ? '#6fdc8c' : h >= 45 ? '#ffd27a' : '#ff7b8a'; ctx.beginPath(); ctx.arc(hx, hy, 6, 0, 7); ctx.fill(); ctx.strokeStyle = '#1a1430'; ctx.lineWidth = 1.5; ctx.stroke(); }
          else if (b.dmg) drawTrouble(ctx, b, b.dmg, tNow);
          else if (showSt) { const stc = G.status(g, b); if (BUBBLE[stc]) drawBubble(ctx, b, BUBBLE[stc], tNow); }
          if (d.friend && g.friends[d.friend] && z > 0.6 && !b.dmg) friendAt(b, d.friend);
          if (dim) { ctx.globalAlpha = 0.001; }
          ctx.globalAlpha = 1;
        }
      } else if (!g.road[i] && (g.t[i] === T.FOREST || g.t[i] === T.ROCK || g.t[i] === T.MOUNT) && vis(x, y)) drawProp(ctx, g, x, y, look);
      if (x === Math.min(x1, s - y0)) { const ws = buckets.get(s); if (ws && z > 0.5) for (const w of ws) { const [px, py] = iso(w.x + 0.5, w.y + 0.5); drawChibi(ctx, w.pal, px + (w.flip ? 3 : -3), py, 17, { t: tNow + w.fx, walk: speed > 0, flip: w.flip }); } }
    }
    // 고스트 건물
    if (pv.ghost && s === pv.ghost.x + pv.ghost.y + BUILD[pv.ghost.id].sz * 2 - 2) {
      ctx.globalAlpha = pv.ghost.ok ? 0.75 : 0.4;
      drawBuilding(ctx, g, Object.assign({ k: 7, lv: 1, hl: 1, occ: 0, e: 1 }, pv.ghost), { t: tNow, zoom: z, season, glows: [] });
      ctx.globalAlpha = 1;
    }
  }
  if (hoverT && !tool && G.inB(g, hoverT[0], hoverT[1])) drawTileOutline(ctx, hoverT[0], hoverT[1], 'rgba(255,255,255,.5)', 1.5);
  // 밤·날씨
  ctx.setTransform(D, 0, 0, D, 0, 0);
  const h = G.hourOf(g) + (speed ? acc / HOUR_SEC : 0);
  const dark = h >= 20 || h < 5 ? 0.45 : h >= 18 ? (h - 18) / 2 * 0.45 : h < 7 ? (7 - h) / 2 * 0.45 : 0;
  if (h >= 17 && h < 19) { ctx.fillStyle = `rgba(255,140,90,${0.12 * (1 - Math.abs(h - 18))})`; ctx.fillRect(0, 0, W, H); }
  if (dark > 0) {
    ctx.fillStyle = `rgba(16,10,48,${dark})`; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    ctx.setTransform(D * z, 0, 0, D * z, D * (W / 2 - cam.x * z), D * (H / 2 - cam.y * z));
    const a = dark / 0.45;
    for (const [gx, gy] of glows) { const gr = ctx.createRadialGradient(gx, gy, 0, gx, gy, 6); gr.addColorStop(0, `rgba(255,210,130,${0.3 * a})`); gr.addColorStop(1, 'rgba(255,210,130,0)'); ctx.fillStyle = gr; ctx.fillRect(gx - 6, gy - 6, 12, 12); }
    ctx.globalCompositeOperation = 'source-over';
    ctx.setTransform(D, 0, 0, D, 0, 0);
  }
  weather(W, H);
}
function friendAt(b, f) {
  const d = BUILD[b.id];
  const [px, py] = iso(b.x + d.sz + 0.15, b.y + d.sz - 0.35);
  drawChibi(ctx, FRIENDS[f].ch, px, py, 24, { t: tNow + b.k, happy: true });
}
function weather(W, H) {
  const wk = g.weather;
  const want = wk === 'rain' ? 90 : wk === 'storm' ? 150 : wk === 'snow' ? 70 : 0;
  while (particles.length < want) particles.push({ x: Math.random() * W, y: Math.random() * H, v: 0.5 + Math.random() });
  if (particles.length > want) particles.length = want;
  if (!want) return;
  ctx.strokeStyle = 'rgba(200,220,255,.5)'; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1;
  for (const p of particles) {
    if (wk === 'snow') { p.y += 0.6 * p.v; p.x += Math.sin(tNow + p.v * 9) * 0.4; ctx.beginPath(); ctx.arc(p.x, p.y, 1.5 + p.v, 0, 7); ctx.fill(); }
    else { p.y += 9 * p.v; p.x += wk === 'storm' ? -6 : -2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + (wk === 'storm' ? 6 : 2), p.y - 10); ctx.stroke(); }
    if (p.y > H) { p.y = -10; p.x = Math.random() * (W + 100); }
    if (p.x < -20) p.x = W + 10;
  }
  if (wk === 'storm') { ctx.fillStyle = 'rgba(40,40,70,.18)'; ctx.fillRect(0, 0, W, H); }
}
// 놓을 자리
function previewSet() {
  const out = { cells: [], ghost: null, radius: null };
  if (!tool) return out;
  if (paintDrag && paintDrag.live) {
    for (const [x, y] of paintCells()) {
      let ok = true;
      if (tool.k === 'road') ok = G.canRoad(g, x, y, tool.kind).ok || g.road[G.idx(g, x, y)] > 0;
      else if (tool.k === 'doze') ok = !!(G.bAt(g, x, y) || g.road[G.idx(g, x, y)] || TERRAIN[g.t[G.idx(g, x, y)]].clear);
      else ok = G.canPlace(g, tool.id, x, y).ok;
      out.cells.push([x, y, ok]);
    }
    return out;
  }
  if (tool.k === 'build' && ghost) {
    const d = BUILD[tool.id], c = G.canPlace(g, tool.id, ghost[0], ghost[1]);
    for (let y = 0; y < d.sz; y++) for (let x = 0; x < d.sz; x++) out.cells.push([ghost[0] + x, ghost[1] + y, c.ok]);
    out.ghost = { id: tool.id, x: ghost[0], y: ghost[1], ok: c.ok };
    const r = d.cover ? d.cover.r : d.funR || (d.land ? 8 : 0);
    if (r) out.radius = { x: ghost[0] + d.sz / 2, y: ghost[1] + d.sz / 2, r };
  }
  if (tool.k === 'doze' && hoverT) out.cells.push([hoverT[0], hoverT[1], true]);
  return out;
}
function drawRadius(R) {
  for (let y = Math.floor(R.y - R.r); y <= Math.ceil(R.y + R.r); y++) for (let x = Math.floor(R.x - R.r); x <= Math.ceil(R.x + R.r); x++) {
    if (!G.inB(g, x, y) || Math.hypot(x + 0.5 - R.x, y + 0.5 - R.y) > R.r) continue;
    drawFootprint(ctx, x, y, 1, 'rgba(143,196,240,.18)');
  }
}
function drawView(x0, x1, y0, y1, vis) {
  if (view === 'hap') return;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!vis(x, y)) continue;
    const i = y * g.w + x;
    let a = 0;
    if (view === 'noise') a = Math.min(1, g.noise[i] / 3) * 0.55;
    else if (view === 'fun') a = Math.min(1, g.fun[i] / 25) * 0.5;
    else if (view === 'conn') { if (g.road[i]) drawFootprint(ctx, x, y, 1, g.conn[i] ? 'rgba(111,220,140,.45)' : 'rgba(255,123,138,.6)'); continue; }
    else a = g.cov[view] && g.cov[view][i] ? 0.35 : 0;
    if (a > 0) drawFootprint(ctx, x, y, 1, view === 'noise' ? `rgba(255,123,138,${a})` : view === 'fun' ? `rgba(111,220,140,${a})` : `rgba(80,160,255,${a})`);
  }
}

// ───────── 한 프레임 ─────────
let frame = 0;
loop((dt, now) => {
  tNow = now;
  if (mode === 'play' && g) {
    panKeys(dt);
    const running = speed > 0 && $('screen').hidden && !talking;
    if (running) {
      acc += dt * speed;
      let n = 0;
      while (acc >= HOUR_SEC && n < 8) { acc -= HOUR_SEC; G.tick(g); n++; }
      if (n) { handleEvents(); refreshHud(); if (g.hour - lastSave >= 24) { lastSave = g.hour; saveNow(); } dayNotes(); }
    }
    updateWalkers(dt);
    refreshHud();
  }
  if (++frame % (isTouch() ? 2 : 1) === 0 || mode !== 'play') render();
});
// 하루 시작 알림 (태풍 예보, 겨울 예고)
let noteDay = 0;
function dayNotes() {
  const d = G.dayOf(g);
  if (d === noteDay || G.hourOf(g) !== 6) return;
  noteDay = d;
  if (g.tomorrow === 'storm') toastMsg('🌀 내일 태풍이 온대요! 소방서가 있으면 피해가 줄어요', 'bad');
  if (G.seasonOf(g) === 2 && G.seasonDay(g) === 5) toastMsg('🍁 곧 겨울이에요. 음식과 땔감 나무를 모아 두세요', 'gold');
  if (G.seasonDay(g) === 1) toastMsg(`${SEASONS[G.seasonOf(g)].e} ${SEASONS[G.seasonOf(g)].n}이 왔어요`);
  if (g.block === 'food') toastMsg('음식이 모자라요! 낚시터·과수원·빵집을 늘리거나 포코에게 사 오세요', 'bad');
}

titleScreen();
