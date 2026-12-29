// 코코의 방탈출 추리: 화면·입력·저장
import { drawBust } from '../../../assets/kemo/char.js';
import { show, hide, bind, load, save, loop } from '../../../assets/kemo/ui.js';
import { sfx, beep, isMuted, setMuted } from '../../../assets/kemo/sound.js';
import { FRIENDS, CASES, CASE } from './data.js';
import * as E from './engine.js';
import { P } from './puzzles.js';
import V, { PW } from './pview.js';
import { SW, SH, drawBg, drawProp, hitRect, text, emoji } from './draw.js';
import { picture } from './art.js';
import './pics.js';

const SAVE = 'kemo_escape_save_v1', BEST = 'kemo_escape_best';
const $ = (id) => document.getElementById(id);
const T = (ko, en, ja, zh) => (window.Syasi ? Syasi.t(ko, en, ja, zh) : ko);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function josa(s) {
  return String(s).replace(/(.)\[([^\]/]+)\/([^\]]+)\]/g, (m, ch, a, b) => {
    const c = ch.charCodeAt(0);
    if (c < 0xac00 || c > 0xd7a3) return ch + b;
    const j = (c - 0xac00) % 28;
    if (a === '으로') return ch + (j && j !== 8 ? '으로' : '로');
    return ch + (j ? a : b);
  });
}
const meta = Object.assign({ done: {}, cur: null, shards: {}, seen: 0 }, load(SAVE, {}));
const saveMeta = () => { save(SAVE, meta); };

let C = null, S = null, mode = 'title', now = 0;
let queue = [], msg = null, banners = [], ripple = null, hover = null, drag = null, pz = null, blockTap = 0;

// ───────── 장면 그리기 ─────────
const cv = $('scene'), x = cv.getContext('2d');
let W = 0, H = 0, K = 1, OX = 0, OY = 0;
function fit() {
  const d = Math.min(2, window.devicePixelRatio || 1), r = cv.parentElement.getBoundingClientRect();
  const w = Math.round(r.width), h = Math.round(r.height);
  if (w !== W || h !== H) { W = w; H = h; cv.width = W * d; cv.height = H * d; }
  K = Math.min(W / SW, H / SH); OX = (W - SW * K) / 2; OY = (H - SH * K) / 2;
  x.setTransform(d, 0, 0, d, 0, 0);
}
const A = { t: 0, has: (e) => (S ? E.cond(S, e) : false) };
function draw(t) {
  now = t; A.t = t; fit();
  x.fillStyle = '#120c24'; x.fillRect(0, 0, W, H);
  if (!C) { drawTitleBg(t); return; }
  const Vw = C.views[S.view];
  // 남는 위·아래는 벽과 바닥 색으로
  if (Vw.bg.zoom) { x.fillStyle = Vw.bg.zoom; x.fillRect(0, 0, W, H); }
  else { x.fillStyle = Vw.bg.wall; x.fillRect(0, 0, W, OY + 2); x.fillStyle = Vw.bg.floor; x.fillRect(0, OY + SH * K - 2, W, H); }
  x.save(); x.translate(OX, OY); x.scale(K, K);
  x.beginPath(); x.rect(0, 0, SW, SH); x.clip();
  drawBg(x, Vw.bg, t);
  for (const p of E.props(C, S, S.view)) {
    drawProp(x, p, A);
    if (hover === p && (p.on || p.use)) { const [a, b, w, h] = hitRect(p); x.strokeStyle = 'rgba(255,210,122,.8)'; x.lineWidth = 2; x.setLineDash([5, 4]); x.strokeRect(a - 2, b - 2, w + 4, h + 4); x.setLineDash([]); }
  }
  if (Vw.back) { x.fillStyle = 'rgba(0,0,0,.0)'; }
  // 방 이름
  const room = Vw.back ? C.rooms[Vw.room].n + ' · ' + T('확대', 'Close-up', '拡大', '特写') : C.rooms[Vw.room].n;
  x.font = `700 12px ${FONTS}`; const tw = x.measureText(room).width;
  x.fillStyle = 'rgba(20,14,40,.6)'; x.beginPath(); x.roundRect ? x.roundRect(8, SH - 26, tw + 18, 20, 8) : x.rect(8, SH - 26, tw + 18, 20); x.fill();
  text(x, room, 17, SH - 16, { s: 12, c: '#f3efff', a: 'left' });
  if (ripple && t - ripple.t < 0.4) { const p = (t - ripple.t) / 0.4; x.strokeStyle = `rgba(255,159,192,${1 - p})`; x.lineWidth = 3; x.beginPath(); x.arc(ripple.x, ripple.y, 8 + p * 22, 0, 7); x.stroke(); }
  banners = banners.filter((b) => t - b.t < 2.6);
  banners.forEach((b, i) => {
    const p = (t - b.t) / 2.6, y = 30 + i * 38 - (p < 0.1 ? (0.1 - p) * 200 : 0);
    x.globalAlpha = p > 0.85 ? (1 - p) / 0.15 : 1;
    x.font = `800 14px ${FONTS}`; const w = Math.min(SW - 30, x.measureText(b.s).width + 50);
    x.fillStyle = b.c || 'rgba(42,33,71,.95)'; x.beginPath(); x.roundRect ? x.roundRect(SW / 2 - w / 2, y - 15, w, 30, 14) : x.rect(SW / 2 - w / 2, y - 15, w, 30); x.fill();
    x.strokeStyle = '#ffd27a'; x.lineWidth = 1.5; x.stroke();
    text(x, b.s, SW / 2, y + 1, { s: 14, c: '#fff' }); x.globalAlpha = 1;
  });
  x.restore();
  if (drag && drag.on) { emoji(x, C.items[drag.item].e, drag.x - cv.getBoundingClientRect().left, drag.y - cv.getBoundingClientRect().top, 34); }
  if (mode === 'puzzle' && pz) drawPuzzle(t);
}
const FONTS = '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
function drawTitleBg(t) {
  for (let k = 0; k < 60; k++) { x.fillStyle = `rgba(255,250,220,${0.25 + 0.25 * Math.sin(t * 1.5 + k)})`; x.beginPath(); x.arc((k * 97) % W, (k * 53) % H, 1 + (k % 3) * 0.5, 0, 7); x.fill(); }
}

// ───────── 장면 누르기 ─────────
function toScene(ev) { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left - OX) / K, (ev.clientY - r.top - OY) / K]; }
function spotAt(px, py) {
  const ps = E.props(C, S, S.view);
  for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i]; if (!p.on && !p.use) continue; const [a, b, w, h] = hitRect(p); if (px >= a && py >= b && px <= a + w && py <= b + h) return p; }
  return null;
}
cv.addEventListener('pointermove', (ev) => {
  if (mode !== 'play' || !C) return;
  const [px, py] = toScene(ev); const s = spotAt(px, py); hover = ev.pointerType === 'mouse' ? s : null; cv.style.cursor = s ? 'pointer' : 'default';
});
cv.addEventListener('pointerleave', () => { hover = null; });
cv.addEventListener('pointerdown', (ev) => {
  if (mode !== 'play' || !C) return;
  if (queue.length) { nextMsg(); return; }
  const [px, py] = toScene(ev); ripple = { x: px, y: py, t: now };
  const s = spotAt(px, py);
  if (!s) { if (S.sel) { S.sel = null; renderInv(); } return; }
  sfx.click();
  if (S.sel) { const it = S.sel; S.sel = null; run(E.useOn(C, S, it, s)); }
  else run(E.tap(C, S, s));
});

// ───────── 사건 진행 ─────────
function run(ev) {
  for (const e of ev) {
    if (e.k === 'get') { banners.push({ s: C.items[e.item].e + ' ' + josa(T(C.items[e.item].n + '[을/를] 얻었다!', 'Got: ' + C.items[e.item].n)), t: now }); sfx.coin(); log('n', josa(C.items[e.item].n + '[을/를] 얻었다!')); }
    else if (e.k === 'clue') { banners.push({ s: '📖 ' + T('단서', 'Clue', '手がかり', '线索') + ': ' + C.clues[e.id].n, t: now + 0.15, c: 'rgba(58,36,72,.95)' }); sfx.up(); pulse(); }
    else if (e.k === 'shard') { const n = shardCount() + 1; banners.push({ s: '🪞 ' + T('거울 조각', 'Mirror shard', '鏡のかけら', '镜子碎片') + ' (' + n + '/8)', t: now + 0.3, c: 'rgba(40,60,110,.95)' }); beep(1568, 0.3, { type: 'triangle', vol: 0.15 }); beep(2093, 0.4, { type: 'triangle', vol: 0.12, delay: 0.12 }); }
    else if (e.k === 'solved') { sfx.win(); }
    queue.push(e);
  }
  saveCur(); renderAll();
  if (!msg || queue.length) nextMsg(true);
}
function nextMsg(first) {
  while (queue.length) {
    const e = queue.shift();
    if (e.k === 'say') { msg = e; log(e.who, e.t); paintMsg(); if (e.bad) sfx.hurt(); return; }
    if (e.k === 'view') { S.view = e.v; S.sel = null; hover = null; renderAll(); saveCur(); continue; }
    if (e.k === 'puzzle') { openPuzzle(e.id); continue; }
    if (e.k === 'win') { setTimeout(() => startDeduce(), 350); queue = []; return; }
  }
  paintMsg();
}
function log(who, t) { if (!S) return; S.log.push([who, t]); if (S.log.length > 80) S.log.shift(); }
function shardCount() { return Object.keys(meta.shards).filter((k) => meta.shards[k]).length; }
function speaker(w) {
  if (w === 'n') return null;
  if (w === 'k') return 'koko';
  if (w === 'h') return C.helper;
  return w;
}
function paintMsg() {
  const el = $('msg');
  if (!msg) { el.innerHTML = `<div class="mt muted">${esc(C ? T('물건을 눌러 살펴보자.', 'Tap things to look at them.', '物をタップして調べよう。', '点击物品进行调查。') : '')}</div>`; return; }
  const who = speaker(msg.who), cast = C && C.cast && C.cast[who], F = FRIENDS[who];
  const name = F ? F.name : cast ? cast.n : '';
  el.innerHTML = `${F || cast ? '<canvas id="face" width="52" height="52"></canvas>' : ''}<div class="mt${who ? '' : ' nar'}">${name ? `<b>${esc(name)}</b>` : ''}<span>${esc(msg.t)}</span></div>${queue.some((q) => q.k === 'say') ? '<i class="more">▼</i>' : ''}`;
  const fc = $('face');
  if (fc) { const d = Math.min(2, devicePixelRatio || 1); fc.width = 52 * d; fc.height = 52 * d; fc.style.width = fc.style.height = '52px'; const c = fc.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); if (F) drawBust(c, F.ch, 26, 30, 50, { time: now }); else { emoji(c, cast.e, 26, 28, 36); } }
}
$('msg').addEventListener('pointerdown', () => { if (mode === 'play' && queue.length) nextMsg(); });

function renderAll() { renderInv(); renderNav(); }
function renderNav() {
  if (!C) return;
  const sd = E.sides(C, S.view), V0 = C.views[S.view];
  $('navL').hidden = $('navR').hidden = !sd || mode !== 'play';
  $('backBtn').hidden = !V0.back || mode !== 'play';
}
function renderInv() {
  const el = $('inv');
  if (!C) { el.innerHTML = ''; return; }
  el.innerHTML = S.inv.length ? S.inv.map((it, i) => `<button class="slot${S.sel === it ? ' on' : ''}" data-it="${it}" title="${esc(C.items[it].n)}"><span>${C.items[it].e}</span><small>${esc(C.items[it].n)}</small>${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}</button>`).join('') : `<div class="empty">${T('가방이 비어 있다', 'Your bag is empty', 'かばんは空っぽ', '包里是空的')}</div>`;
}
function pickItem(it) {
  if (mode !== 'play') return;
  if (queue.length) { nextMsg(); return; }
  sfx.click();
  if (S.sel === it) { S.sel = null; renderInv(); run(E.examine(C, S, it)); return; }
  if (S.sel) { const a = S.sel; S.sel = null; run(E.combine(C, S, a, it)); return; }
  S.sel = it; renderInv();
  msg = { who: 'n', t: josa(T(C.items[it].n + '[을/를] 골랐다. 쓸 곳을 누르거나, 다른 아이템을 눌러 합쳐 보자. (한 번 더 누르면 살펴보기)', 'Selected: ' + C.items[it].n + '. Tap where to use it, or tap another item to combine. (Tap again to examine.)')) }; paintMsg();
}
// 가방: 누르기·끌어서 쓰기
$('inv').addEventListener('pointerdown', (ev) => {
  const b = ev.target.closest('.slot'); if (!b) return;
  drag = { item: b.dataset.it, sx: ev.clientX, sy: ev.clientY, x: ev.clientX, y: ev.clientY, on: false, id: ev.pointerId };
});
window.addEventListener('pointermove', (ev) => {
  if (!drag) return; drag.x = ev.clientX; drag.y = ev.clientY;
  if (!drag.on && Math.hypot(drag.x - drag.sx, drag.y - drag.sy) > 12) drag.on = true;
});
window.addEventListener('pointerup', (ev) => {
  if (!drag) return; const d = drag; drag = null;
  if (!d.on) { pickItem(d.item); return; }
  if (mode !== 'play') return;
  const el = document.elementFromPoint(ev.clientX, ev.clientY);
  const slot = el && el.closest && el.closest('.slot');
  if (slot && slot.dataset.it !== d.item) { S.sel = null; run(E.combine(C, S, d.item, slot.dataset.it)); return; }
  if (el === cv) { const [px, py] = toScene(ev); const s = spotAt(px, py); if (s) { S.sel = null; ripple = { x: px, y: py, t: now }; run(E.useOn(C, S, d.item, s)); } }
});
window.addEventListener('pointercancel', () => { drag = null; });

function turn(dir) {
  if (mode !== 'play' || !C) return;
  const sd = E.sides(C, S.view); if (!sd) return;
  S.view = sd[dir > 0 ? 1 : 0]; hover = null; sfx.click(); renderAll(); saveCur();
}
function goBack() { if (mode !== 'play' || !C) return; const b = C.views[S.view].back; if (b) { S.view = b; hover = null; renderAll(); saveCur(); } }
$('navL').onclick = () => turn(-1); $('navR').onclick = () => turn(1); $('backBtn').onclick = goBack;
function pulse() { const b = $('pauseBtn'); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }

// ───────── 저장 ─────────
function saveCur() { if (S && C) { meta.cur = S; saveMeta(); } }
setInterval(() => saveCur(), 5000);

// ───────── 퍼즐 ─────────
const picCache = new Map();
function pic(id, w, h = w) { const k = id + ':' + w + ':' + h; if (!picCache.has(k)) picCache.set(k, picture(id, w, h)); return picCache.get(k); }
function openPuzzle(id) {
  const Z = C.puzzles[id], Vw = V[Z.type];
  mode = 'puzzle'; pz = { id, Z, ui: { sel: -1, flash: null, fell: null, weighed: false, pic } };
  E.puzzleState(C, S, id);
  const btns = (Z.btns || Vw.btns || []).map(([a, l]) => `<button class="btn${a === 'ok' || a === 'go' ? ' primary' : ''}" data-act="pa" data-a="${a}">${l}</button>`).join('');
  const pad = Vw.pad || (Vw.keys && Vw.keys.ArrowUp) ? `<div class="pad">${[['U', '▲'], ['L', '◀'], ['D', '▼'], ['R', '▶']].map(([a, l]) => `<button class="btn" data-act="pa" data-a="${a}">${l}</button>`).join('')}</div>` : '';
  show(`<div class="head"><h2>🧩 ${esc(Z.title)}</h2><button class="btn small" data-act="hint">💡 ${T('힌트', 'Hint', 'ヒント', '提示')}</button><button class="x" data-act="pclose" aria-label="닫기">✕</button></div>
    <p class="ask">${esc(Z.ask)}</p><div class="pzw"><canvas id="pzc"></canvas></div><div id="pmsg" class="pmsg"></div>${btns ? `<div class="btns two">${btns}</div>` : ''}${pad}`, 'puzzle');
  bind({ pclose: closePuzzle, hint: showHint, pa: (b) => pAct(b.dataset.a) });
  const pc = $('pzc');
  pc.addEventListener('pointerdown', (ev) => {
    const r = pc.getBoundingClientRect(), k = PW / r.width, px = (ev.clientX - r.left) * k, py = (ev.clientY - r.top) * k;
    const s = S.ps[id], c = Vw.ctl(s, Z.p).slice().reverse().find((c) => px >= c.x && py >= c.y && px <= c.x + c.w && py <= c.y + c.h);
    if (c) pAct(c.a);
  });
  $('pauseBtn').hidden = true;
}
function pAct(a) {
  if (!pz) return;
  const { id, Z, ui } = pz, Tp = P[Z.type], p = Z.p;
  let s = S.ps[id];
  if (a === 'x' && Z.type !== 'mix' && Z.type !== 'safe') { S.ps[id] = Tp.init(p); ui.sel = -1; ui.weighed = false; pmsg(''); sfx.click(); return; }
  if (Z.type === 'jug' && a[0] === 'j') { const i = +a.slice(1); if (ui.sel < 0) { if (s.v[i] > 0) ui.sel = i; sfx.click(); return; } if (ui.sel === i) { ui.sel = -1; return; } a = 'p' + ui.sel + i; ui.sel = -1; }
  if (Z.type === 'scale') ui.weighed = a === 'ok';
  const r = Tp.apply(s, a, p); S.ps[id] = r.s;
  ui.flash = { a, t: now };
  if (Z.type === 'seq') { const k = p.keys.find((q) => 'k' + q.id === a); if (k && k.f) beep(k.f, 0.35, { type: Z.kind === 'bell' ? 'triangle' : 'sine', vol: 0.2 }); else if (Z.kind === 'knock') beep(a === 'kL' ? 140 : 220, a === 'kL' ? 0.25 : 0.08, { type: 'square', vol: 0.15 }); else sfx.click(); }
  else if (!r.bad) sfx.click();
  if (r.fell) ui.fell = { at: r.fell, t: now };
  if (r.bad) { sfx.hurt(); pmsg(Z.badMsg || badText(Z.type)); shakeBox(); }
  else pmsg(statusText(Z, r.s));
  if (Tp.done(r.s, p)) {
    setTimeout(() => {
      if (!pz || pz.id !== id) return;
      closePuzzle(true);
      run(E.solvePuzzle(C, S, id));
    }, Z.type === 'mirror' || Z.type === 'pipe' || Z.type === 'gears' || Z.type === 'rotate' || Z.type === 'slide' ? 700 : 350);
    pmsg('✨ ' + T('풀렸다!', 'Solved!', '解けた!', '解开了!'));
  }
  saveCur();
}
function statusText(Z, s) {
  if (Z.type === 'overlay') { const r = P.overlay.read(s, Z.p); return T('구멍으로 보이는 글자', 'Letters showing through', '穴から見える文字', '从孔里看到的字') + ': ' + r; }
  return '';
}
function badText(type) {
  return { dial: '딸깍… 안 열린다.', seq: '삐— 처음부터 다시.', scale: '저울이 기울었다. 안 맞는다.', clock: '시계가 조용하다. 다른 시각인가 봐.', rings: '맞지 않는다.', mix: '색이 다르다. 물감을 비웠다.', switches: '덜컹… 아무 일도 없다.', coord: '여기가 아닌 것 같다.', safe: '안 열린다. 다이얼이 처음으로 돌아갔다.', river: '앗! 둘만 남겨 두면 안 돼. 처음부터 다시.', path: '풍덩! 틀린 돌이다. 처음으로.', track: '기차가 다른 승강장에 섰다.', hanoi: '큰 층을 작은 층 위에 올릴 수는 없어.' }[type] || '아니야.';
}
function pmsg(t) { const el = $('pmsg'); if (el) el.textContent = t; }
function shakeBox() { const b = $('screenBox'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
function closePuzzle(solved) {
  pz = null; hide(); mode = 'play'; $('pauseBtn').hidden = false; renderAll();
  if (!solved) { msg = msg || null; paintMsg(); }
}
function drawPuzzle(t) {
  const pc = $('pzc'); if (!pc || !pz) return;
  const { Z, ui } = pz, Vw = V[Z.type], h = Vw.h(Z.p), s = S.ps[pz.id];
  const d = Math.min(2, devicePixelRatio || 1), cw = pc.clientWidth || PW;
  if (pc.width !== Math.round(cw * d)) { pc.width = Math.round(cw * d); pc.height = Math.round(cw * d * h / PW); }
  pc.style.aspectRatio = PW + ' / ' + h;
  const c = pc.getContext('2d'), k = pc.width / PW;
  c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, PW, h);
  Vw.draw(c, s, Z.p, t, ui);
  if (Vw.ctl && Z.type !== 'path') { /* 누를 수 있는 곳은 그림이 보여 준다 */ }
}

// ───────── 힌트 ─────────
function showHint() {
  if (!C) return;
  const step = E.hintStep(C, S);
  if (step === -1) { toastBox(T('지금은 힌트가 필요 없어 보여!', 'No hints needed right now!', '今はヒントはいらなさそう!', '现在好像不需要提示!')); return; }
  const opened = S.hint[step] || 0, txt = E.hintText(C, S, step);
  const list = txt.slice(0, opened).map((h, i) => `<li><b>${i + 1}</b> ${esc(h)}</li>`).join('');
  const back = mode === 'puzzle' && pz ? pz.id : null;
  const F = FRIENDS[C.helper];
  show(`<div class="head"><h2>💡 ${T('힌트', 'Hint', 'ヒント', '提示')}</h2><button class="x" data-act="close">✕</button></div>
    <p class="lead">${esc(josa(T(F.name + '[이/가] 귀띔해 준다. 힌트를 열면 별 기준(힌트 2개 이하)에 들어가요.', F.name + ' gives you a tip. Opened hints count toward the star rule (2 or fewer).')))}</p>
    <ol class="hints">${list || `<li class="muted">${T('아직 연 힌트가 없어요.', 'No hints opened yet.', 'まだ開いたヒントはありません。', '还没有打开提示。')}</li>`}</ol>
    <p class="muted small">${T('지금까지 쓴 힌트', 'Hints used', '使ったヒント', '已用提示')}: ${S.hp + S.miss}</p>
    <div class="btns two">${opened < txt.length ? `<button class="btn gold" data-act="more">💡 ${opened ? T('더 자세히', 'More detail', 'もっと詳しく', '更详细') : T('힌트 보기', 'Show hint', 'ヒントを見る', '查看提示')} (${opened + 1}/3)</button>` : ''}<button class="btn" data-act="close">${T('닫기', 'Close', '閉じる', '关闭')}</button></div>`, 'narrow');
  bind({ more: () => { E.useHint(C, S); saveCur(); showHint(); }, close: () => { if (back) { const id = back; pz = null; openPuzzle(id); } else { hide(); mode = 'play'; $('pauseBtn').hidden = false; renderAll(); } } });
  mode = back ? 'puzzle-hint' : 'menu';
}
function toastBox(t) { if (window.Syasi) Syasi.toast(t); }

// ───────── 수첩 ─────────
let noteTab = 'clue';
function notebook() {
  if (!C || mode !== 'play') return;
  mode = 'menu';
  const tabs = [['clue', '🔎 ' + T('단서', 'Clues', '手がかり', '线索')], ['log', '💬 ' + T('대화', 'Talk', '会話', '对话')], ['case', '📁 ' + T('사건', 'Case', '事件', '案件')]];
  let body = '';
  if (noteTab === 'clue') {
    const got = Object.keys(C.clues).filter((k) => S.f['clue:' + k]);
    body = got.length ? `<ul class="clues">${got.map((k) => `<li><b>${esc(C.clues[k].n)}</b><span>${esc(C.clues[k].t)}</span></li>`).join('')}</ul>` : `<p class="muted">${T('아직 모은 단서가 없어요.', 'No clues yet.', 'まだ手がかりはありません。', '还没有线索。')}</p>`;
    body += `<p class="muted small">${T('모은 단서', 'Clues found', '集めた手がかり', '已收集线索')} ${got.length} / ${Object.keys(C.clues).length}</p>`;
  } else if (noteTab === 'log') {
    body = `<div class="logs">${S.log.slice().reverse().map(([w, t]) => { const who = speaker(w), F = FRIENDS[who], ca = C.cast && C.cast[who]; return `<p>${F || ca ? `<b>${esc(F ? F.name : ca.n)}</b> ` : ''}${esc(t)}</p>`; }).join('')}</div>`;
  } else {
    const F = FRIENDS[C.helper];
    body = `<div class="cinfo"><p><b>${T('사건', 'Case', '事件', '案件')} ${C.n}</b> ${esc(C.title)}</p><p>${T('장소', 'Place', '場所', '地点')}: ${esc(C.place)} · ${T('조수', 'Partner', '助手', '助手')}: ${esc(F.name)}</p>
      <p>${T('걸린 시간', 'Time', '経過時間', '用时')}: ${fmtT(S.t)} / ${T('기준', 'Goal', '目安', '目标')} ${C.par}${T('분', ' min', '分', '分钟')}</p><p>${T('힌트', 'Hints', 'ヒント', '提示')}: ${S.hp + S.miss} (${T('별을 받으려면 2 이하', '2 or fewer for a star', '星は2以下', '2个以下得星')})</p>
      <p>🪞 ${T('거울 조각', 'Mirror shard', '鏡のかけら', '镜子碎片')}: ${S.f.shard || meta.shards[C.id] ? T('찾았다!', 'Found!', '見つけた!', '找到了!') : T('아직', 'Not yet', 'まだ', '还没有')}</p></div>
      <div class="btns col"><button class="btn" data-act="snd">${isMuted() ? '🔇' : '🔊'} ${T('효과음', 'Sound', '効果音', '音效')}</button><button class="btn" data-act="help">❔ ${T('하는 방법', 'How to play', '遊び方', '玩法')}</button><button class="btn" data-act="list">📚 ${T('사건 목록으로 (저장됨)', 'Back to cases (saved)', '事件リストへ (保存済み)', '返回案件列表 (已保存)')}</button><button class="btn danger" data-act="restart">↺ ${T('이 사건 처음부터', 'Restart this case', 'この事件を最初から', '从头开始此案件')}</button></div>`;
  }
  show(`<div class="head"><h2>📖 ${T('코코의 수첩', "Koko's notebook", 'ココの手帳', '可可的笔记本')}</h2><button class="x" data-act="close">✕</button></div>
    <div class="tabs">${tabs.map(([k, l]) => `<button class="tab" data-act="tab" data-k="${k}" aria-pressed="${noteTab === k}">${l}</button>`).join('')}</div>${body}`);
  bind({ close: resume, tab: (b) => { noteTab = b.dataset.k; mode = 'play'; notebook(); }, snd: () => { setMuted(!isMuted()); mode = 'play'; notebook(); }, help: () => help(() => { mode = 'play'; notebook(); }), list: () => { saveCur(); C = null; S = null; caseList(); },
    restart: () => { if (confirm(T('이 사건을 처음부터 다시 할까요?', 'Restart this case from the beginning?', 'この事件を最初からやり直しますか?', '要从头重新开始这个案件吗?'))) startCase(C.id, true); } });
}
function resume() { hide(); mode = 'play'; $('pauseBtn').hidden = false; renderAll(); }
const fmtT = (t) => { const m = Math.floor(t / 60), s = Math.floor(t % 60); return m + ':' + String(s).padStart(2, '0'); };

// ───────── 추리 ─────────
function startDeduce() {
  mode = 'deduce'; S.ded = S.ded || []; saveCur();
  const i = S.ded.length, D = C.deduce[i];
  if (!D) { finish(); return; }
  const got = Object.keys(C.clues).filter((k) => S.f['clue:' + k]);
  show(`<div class="head"><h2>🔎 ${T('추리 시간', 'Deduction', '推理タイム', '推理时间')} <small>${i + 1} / ${C.deduce.length}</small></h2></div>
    <div class="ded"><canvas id="dedFace" width="60" height="60"></canvas><p class="q">${esc(D.q)}</p></div>
    <div class="opts">${D.o.map((o, k) => `<button class="btn block opt" data-act="ans" data-k="${k}">${esc(o)}</button>`).join('')}</div>
    <p id="dmsg" class="pmsg"></p>
    <details class="dclues"><summary>📖 ${T('모은 단서 보기', 'See collected clues', '集めた手がかりを見る', '查看已收集线索')} (${got.length})</summary><ul class="clues">${got.map((k) => `<li><b>${esc(C.clues[k].n)}</b><span>${esc(C.clues[k].t)}</span></li>`).join('')}</ul></details>`);
  const fc = $('dedFace'), d = Math.min(2, devicePixelRatio || 1); fc.width = fc.height = 60 * d; fc.style.width = fc.style.height = '60px'; const c = fc.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); drawBust(c, FRIENDS.koko.ch, 30, 34, 56, { time: now });
  bind({ ans: (b) => {
    const k = +b.dataset.k;
    if (k === D.a) { sfx.up(); S.ded.push(k); saveCur(); b.classList.add('right'); setTimeout(startDeduce, 600); }
    else { sfx.hurt(); S.miss++; saveCur(); b.disabled = true; b.classList.add('wrong'); $('dmsg').textContent = T('음… 단서와 맞지 않아. 다시 생각해 보자. (힌트 +1)', "Hmm… that doesn't fit the clues. Think again. (Hint +1)", 'うーん…手がかりと合わない。もう一度考えよう。(ヒント+1)', '嗯……和线索对不上。再想想。(提示+1)'); shakeBox(); }
  } });
}
function finish() {
  S.f.done = 1;
  const st = E.stars(C, S), prev = meta.done[C.id];
  meta.done[C.id] = { st: Math.max(st, prev ? prev.st : 0), t: prev ? Math.min(prev.t, S.t) : S.t, n: (prev ? prev.n : 0) + 1 };
  if (S.f.shard) meta.shards[C.id] = 1;
  const total = Object.values(meta.done).reduce((a, d) => a + d.st, 0);
  save(BEST, total);
  const trueEnd = C.trueEnd && shardCount() >= 8;
  const lines = [...C.outro, ...(trueEnd ? C.trueEnd : C.normalEnd || [])];
  const thisRun = { st, t: S.t, hp: S.hp + S.miss, shard: !!S.f.shard, trueEnd };
  meta.cur = null; saveMeta();
  story(lines, () => result(thisRun));
}
function story(lines, then) {
  mode = 'story'; let i = 0;
  const step = () => {
    if (i >= lines.length) { then(); return; }
    const [w, t] = lines[i++], who = speaker(w), F = FRIENDS[who], ca = C.cast && C.cast[who];
    show(`<div class="story">${F || ca ? '<canvas id="stFace"></canvas>' : ''}<div class="st">${F || ca ? `<b>${esc(F ? F.name : ca.n)}</b>` : ''}<p class="${who ? '' : 'nar'}">${esc(t)}</p></div></div><button class="btn primary block" data-act="next">${i < lines.length ? T('다음 ▶', 'Next ▶', '次へ ▶', '下一步 ▶') : T('사건 해결! ▶', 'Case closed! ▶', '事件解決! ▶', '案件解决! ▶')}</button>`, 'narrow');
    const fc = $('stFace');
    if (fc) { const d = Math.min(2, devicePixelRatio || 1); fc.width = fc.height = 84 * d; fc.style.width = fc.style.height = '84px'; const c = fc.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); if (F) drawBust(c, F.ch, 42, 48, 80, { time: now }); else emoji(c, ca.e, 42, 44, 58); }
    bind({ next: step });
  };
  step();
}
function result(r) {
  mode = 'result';
  const stars = '★'.repeat(r.st) + '☆'.repeat(3 - r.st), next = CASES[CASES.indexOf(C) + 1];
  const total = Object.values(meta.done).reduce((a, d) => a + d.st, 0);
  const rec = T('별 ' + total + '개', total + ' stars', '星' + total + '個', total + '颗星');
  show(`<div class="title"><div class="series">${T('사건 해결', 'Case closed', '事件解決', '案件解决')}</div><h1>${esc(C.title)}</h1></div>
    <div class="bigstars">${stars}</div>
    <div class="stats"><div><b>${fmtT(r.t)}</b><span>${T('걸린 시간', 'Time', '経過時間', '用时')} (${C.par}${T('분', ' min', '分', '分钟')} ${r.t <= C.par * 60 ? '✓' : '✗'})</span></div><div><b>${r.hp}</b><span>${T('힌트', 'Hints', 'ヒント', '提示')} (≤2 ${r.hp <= 2 ? '✓' : '✗'})</span></div><div><b>${r.shard || meta.shards[C.id] ? '🪞' : '—'}</b><span>${T('거울 조각', 'Mirror shard', '鏡のかけら', '镜子碎片')}</span></div></div>
    ${C.id === 'c9' ? `<p class="gain">${r.trueEnd ? T('🌈 진짜 결말을 보았다!', '🌈 You saw the true ending!', '🌈 真のエンディングを見た!', '🌈 看到了真结局!') : T('거울 조각 8개를 모두 모으면 다른 결말이 기다려요.', 'Collect all 8 mirror shards for a different ending.', '鏡のかけらを8つ集めると別の結末が待っています。', '集齐8块镜子碎片会有不同的结局。')}</p>` : ''}
    <div class="btns col">${next ? `<button class="btn primary block" data-act="next">▶ ${T('다음 사건', 'Next case', '次の事件', '下一个案件')}: ${esc(next.title)}</button>` : ''}<button class="btn block" data-act="list">📚 ${T('사건 목록', 'Case list', '事件リスト', '案件列表')}</button><button class="btn block" data-syasi-share data-record="${esc(rec)}">📤 ${T('결과 공유', 'Share result', '結果をシェア', '分享结果')}</button></div>`, 'narrow');
  bind({ next: () => startCase(next.id, true), list: () => { C = null; S = null; caseList(); } });
}

// ───────── 처음 화면·사건 목록 ─────────
function title() {
  mode = 'title'; C = null; S = null; $('pauseBtn').hidden = true; $('hintBtn').hidden = true; renderAll(); paintMsgOff();
  const total = Object.values(meta.done).reduce((a, d) => a + d.st, 0), cur = meta.cur && CASE[meta.cur.c];
  show(`<div class="title"><canvas id="tFace"></canvas><div class="series">${T('코코의', "Koko's", 'ココの', '可可的')}</div><h1>${T('방탈출 <em>추리</em>', 'Escape <em>Mysteries</em>', '脱出<em>推理</em>', '密室<em>推理</em>')}</h1>
    <p class="lead">${T('꼬마 탐정 코코와 친구들이 잠긴 방에서 단서를 모으고, 퍼즐을 풀고, 범인을 밝혀요. 그리고 사건마다 남겨진 수수께끼의 카드 “거울 여우”의 정체는…?', 'Little detective Koko and friends gather clues in locked rooms, solve puzzles and name the culprit. And who is the mysterious “Mirror Fox” who leaves a card at every case…?', 'ちびっこ探偵ココと友だちが、閉じこめられた部屋で手がかりを集め、パズルを解き、犯人を見つけます。事件ごとに残される謎のカード「鏡のキツネ」の正体は…?', '小侦探可可和朋友们在锁住的房间里收集线索、解开谜题、找出犯人。而每个案件都留下卡片的神秘“镜子狐狸”究竟是谁……?')}</p>
    <div class="stats"><div><b>${Object.keys(meta.done).length}/9</b><span>${T('해결한 사건', 'Solved', '解決した事件', '已解决')}</span></div><div><b>★ ${total}</b><span>${T('모은 별', 'Stars', '集めた星', '收集的星星')}</span></div><div><b>🪞 ${shardCount()}/8</b><span>${T('거울 조각', 'Mirror shards', '鏡のかけら', '镜子碎片')}</span></div></div>
    <div class="btns col">${cur ? `<button class="btn primary block" data-act="cont">▶ ${T('이어 하기', 'Continue', '続きから', '继续')}: ${esc(cur.title)}</button>` : ''}<button class="btn ${cur ? '' : 'primary '}block" data-act="list">📚 ${T('사건 고르기', 'Choose a case', '事件を選ぶ', '选择案件')}</button><button class="btn block" data-act="help">❔ ${T('하는 방법', 'How to play', '遊び方', '玩法')}</button></div></div>`, 'narrow');
  const fc = $('tFace'), d = Math.min(2, devicePixelRatio || 1); fc.width = 120 * d; fc.height = 110 * d; fc.style.width = '120px'; fc.style.height = '110px'; const c = fc.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); drawBust(c, FRIENDS.koko.ch, 60, 64, 100, { time: 0 }); emoji(c, '🔍', 98, 82, 30);
  bind({ cont: () => startCase(cur.id, false), list: caseList, help: () => help(title) });
}
function paintMsgOff() { $('msg').innerHTML = ''; }
function unlocked(i) { return i === 0 || !!meta.done[CASES[i - 1].id]; }
function caseList() {
  mode = 'list'; C = null; S = null; $('pauseBtn').hidden = true; $('hintBtn').hidden = true; renderAll(); paintMsgOff();
  const total = Object.values(meta.done).reduce((a, d) => a + d.st, 0);
  show(`<div class="head"><h2>📚 ${T('사건 파일', 'Case files', '事件ファイル', '案件档案')}</h2><span class="gold">★ ${total}/27 · 🪞 ${shardCount()}/8</span><button class="x" data-act="back">✕</button></div>
    <ul class="list cases">${CASES.map((c, i) => {
      const d = meta.done[c.id], open = unlocked(i), F = FRIENDS[c.helper], cur = meta.cur && meta.cur.c === c.id;
      return `<li class="${cur ? 'on' : ''}${open ? '' : ' locked'}"><span class="cn" style="background:${c.color}">${open ? c.icon : '🔒'}</span><div class="grow"><b>${T('사건', 'Case', '事件', '案件')} ${c.n}. ${esc(open ? c.title : '???')}</b><span class="sub">${esc(c.place)} · ${T('조수', 'Partner', '助手', '助手')} ${esc(F.name)}${cur ? ' · ' + T('하던 중', 'In progress', '進行中', '进行中') : ''}</span></div><span class="st">${d ? '★'.repeat(d.st) + '☆'.repeat(3 - d.st) : ''}${meta.shards[c.id] ? ' 🪞' : ''}</span>${open ? `<button class="btn small${cur || !d ? ' primary' : ''}" data-act="go" data-id="${c.id}">${cur ? T('이어 하기', 'Continue', '続きから', '继续') : d ? T('다시', 'Replay', 'もう一度', '再玩') : T('시작', 'Start', 'スタート', '开始')}</button>` : ''}</li>`;
    }).join('')}</ul>
    <p class="muted small">${T('앞 사건을 해결하면 다음 사건이 열려요. 별: 해결 ★ · 힌트 2개 이하 ★ · 기준 시간 안 ★', 'Solving a case opens the next. Stars: solve ★ · 2 hints or fewer ★ · within the goal time ★', '前の事件を解決すると次が開きます。星: 解決★・ヒント2つ以下★・目安時間内★', '解决前一个案件后开启下一个。星星：解决★·提示2个以下★·目标时间内★')}</p>`);
  bind({ back: title, go: (b) => {
    const id = b.dataset.id, cur = meta.cur && meta.cur.c === id;
    if (!cur && meta.cur && CASE[meta.cur.c] && !confirm(T('하던 사건(' + CASE[meta.cur.c].title + ')은 처음부터 다시 해야 해요. 새 사건을 시작할까요?', 'Your case in progress (' + CASE[meta.cur.c].title + ') will be lost. Start the new case?'))) return;
    startCase(id, !cur);
  } });
}
function help(back) {
  show(`<div class="head"><h2>❔ ${T('하는 방법', 'How to play', '遊び方', '玩法')}</h2><button class="x" data-act="back">✕</button></div>
    <div class="help"><h3>🔍 ${T('살펴보기', 'Look around', '調べる', '调查')}</h3><p>${T('방 안의 물건을 누르면 살펴보고, 아이템과 단서를 얻어요. 양옆의 ‹ › 로 방을 둘러보고, 문을 눌러 다른 방으로 가요.', 'Tap things to examine them and find items and clues. Use ‹ › to look around the room, and tap doors to move.', '部屋の物をタップすると調べて、アイテムや手がかりが手に入ります。左右の ‹ › で見回し、ドアで別の部屋へ。', '点击房间里的物品进行调查，获得道具和线索。用两侧的 ‹ › 环顾房间，点击门去别的房间。')}</p>
    <h3>🎒 ${T('가방', 'Bag', 'かばん', '背包')}</h3><p>${T('아이템을 누른 뒤 쓸 곳을 누르거나, 장면으로 끌어다 놓아요. 아이템을 누르고 다른 아이템을 누르면 합쳐 봐요. 같은 아이템을 한 번 더 누르면 자세히 살펴봐요.', 'Tap an item, then tap where to use it — or drag it onto the scene. Tap an item and then another to combine them. Tap the same item again to examine it.', 'アイテムを選んで使う場所をタップ、または場面へドラッグ。アイテムを選んで別のアイテムを押すと組み合わせ。同じアイテムをもう一度押すと詳しく調べます。', '先点选道具再点击要用的地方，或拖到场景上。点一个道具再点另一个可以组合。再点一次同一道具可以仔细查看。')}</p>
    <h3>🧩 ${T('퍼즐', 'Puzzles', 'パズル', '谜题')}</h3><p>${T('자물쇠와 장치의 답은 언제나 방 안 단서에 있어요. 📖 수첩에 모은 단서가 적혀 있어요. 아이템을 잘못 써도 망가지지 않으니 마음껏 시험해 봐요.', 'The answer to every lock is always somewhere in the rooms. Your 📖 notebook keeps the clues. Using the wrong item never breaks anything, so experiment!', '鍵や仕掛けの答えはいつも部屋の手がかりにあります。📖手帳に手がかりが記録されます。アイテムを間違えて使っても壊れないので、どんどん試そう。', '锁和机关的答案总在房间的线索里。📖笔记本记录着线索。用错道具也不会坏，尽管尝试。')}</p>
    <h3>🔎 ${T('추리', 'Deduction', '推理', '推理')}</h3><p>${T('방에서 나가면 모은 단서로 범인·방법·이유를 골라요. 틀리면 힌트 1개로 세어요.', 'Once you escape, use the clues to name the culprit, the method and the motive. A wrong answer counts as one hint.', '部屋を出たら、手がかりで犯人・方法・理由を選びます。間違えるとヒント1つと数えます。', '逃出房间后，用线索选出犯人、方法和理由。答错算用了1个提示。')}</p>
    <h3>⭐ ${T('별과 거울 조각', 'Stars & shards', '星と鏡のかけら', '星星与碎片')}</h3><p>${T('해결 ★, 힌트 2개 이하 ★, 기준 시간 안 ★. 사건마다 숨겨진 🪞 거울 조각을 8개 모두 모으면 마지막 사건의 진짜 결말을 볼 수 있어요.', 'Solve ★, 2 hints or fewer ★, within the goal time ★. Find the hidden 🪞 mirror shard in each case — all 8 unlock the true ending of the last case.', '解決★、ヒント2つ以下★、目安時間内★。事件ごとに隠された🪞鏡のかけらを8つ集めると、最後の事件の真のエンディングが見られます。', '解决★、提示2个以下★、目标时间内★。集齐每个案件隐藏的🪞镜子碎片（共8块），就能看到最后案件的真结局。')}</p>
    <h3>⌨️ ${T('키보드', 'Keyboard', 'キーボード', '键盘')}</h3><p><kbd>←</kbd><kbd>→</kbd> ${T('둘러보기', 'look around', '見回す', '环顾')} · <kbd>Esc</kbd> ${T('돌아가기', 'back', '戻る', '返回')} · <kbd>1</kbd>~<kbd>9</kbd> ${T('아이템', 'items', 'アイテム', '道具')} · <kbd>H</kbd> ${T('힌트', 'hint', 'ヒント', '提示')} · <kbd>N</kbd> ${T('수첩', 'notebook', '手帳', '笔记本')} · <kbd>Space</kbd> ${T('다음 말', 'next line', '次のセリフ', '下一句')}</p></div>
    <button class="btn primary block" data-act="back">${T('알겠어요', 'Got it', 'わかった', '知道了')}</button>`);
  bind({ back });
}
function startCase(id, fresh) {
  C = CASE[id];
  if (fresh || !meta.cur || meta.cur.c !== id) { S = E.newState(C); meta.cur = S; saveMeta(); }
  else S = meta.cur;
  S.sel = null; queue = []; msg = null; banners = []; pz = null;
  hide(); mode = 'play'; $('pauseBtn').hidden = false; $('hintBtn').hidden = false; renderAll(); paintMsg();
  if (S.f.escaped && !S.f.done) { startDeduce(); return; }
  if (fresh || !S.log.length) run(C.intro.map(([w, t]) => ({ k: 'say', who: w, t })));
  else { const last = S.log[S.log.length - 1]; if (last) { msg = { who: last[0], t: last[1] }; paintMsg(); } }
}

// ───────── 키보드·단추 ─────────
$('pauseBtn').onclick = notebook;
$('hintBtn').onclick = () => { if (mode === 'play') showHint(); };
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  const k = e.key;
  if (mode === 'puzzle' && pz) {
    const Vw = V[pz.Z.type];
    if (Vw.keys && Vw.keys[k]) { e.preventDefault(); pAct(Vw.keys[k]); return; }
    if (k === 'Escape') { closePuzzle(); return; }
    if (k === 'Enter' && (pz.Z.btns || Vw.btns || []).some(([a]) => a === 'ok')) { pAct('ok'); return; }
    if (k === 'h' || k === 'H') showHint();
    return;
  }
  if (mode === 'menu' || mode === 'puzzle-hint') { if (k === 'Escape') { if (mode === 'menu') resume(); } return; }
  if (mode !== 'play') return;
  if (k === 'ArrowLeft') turn(-1);
  else if (k === 'ArrowRight') turn(1);
  else if (k === 'Escape' || k === 'Backspace') { if (S.sel) { S.sel = null; renderInv(); } else goBack(); }
  else if (k === ' ' || k === 'Enter') { e.preventDefault(); if (queue.length) nextMsg(); }
  else if (k === 'h' || k === 'H') showHint();
  else if (k === 'n' || k === 'N' || k === 'Tab') { e.preventDefault(); notebook(); }
  else if (/^[1-9]$/.test(k)) { const it = S.inv[+k - 1]; if (it) pickItem(it); }
});

// 시간 재기 (게임 화면이나 퍼즐을 보는 동안)
loop((dt, t) => { if (S && !document.hidden && (mode === 'play' || mode === 'puzzle') && !queue.length) S.t += dt; draw(t); });
window.__escPlaying = () => mode === 'play' || mode === 'puzzle' || mode === 'puzzle-hint' || mode === 'menu';
window.syasiShareRecord = () => { const n = Object.values(meta.done).reduce((a, d) => a + d.st, 0); return n ? { record: T('별 ' + n + '개', n + ' stars', '星' + n + '個', n + '颗星') } : {}; };
window.__esc = { meta, get S() { return S; }, get C() { return C; }, startCase, run, E, openPuzzle, solve: (id) => run(E.solvePuzzle(C, S, id)) };
title();
