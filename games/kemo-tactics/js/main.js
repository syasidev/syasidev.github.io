// 케모미미 별의 기사단: 화면·입력·전투 진행·진영
import { show, hide, bind, pauseButton, canvas, paint, load, save, loop, label, C as COL, FONT, isTouch, clamp } from '../../../assets/kemo/ui.js';
import { drawChibi, drawBust, rr } from '../../../assets/kemo/char.js';
import { sfx, beep, noise } from '../../../assets/kemo/sound.js';
import * as G from './game.js';
import * as AI from './ai.js';
import * as K from './campaign.js';
import { TERRAIN, ITEMS, CLASSES, FRIENDS, ORDER, STATS, STAT_N, SKILLS, WTYPE_N, RANK_N, SUPPORT_PAIRS, SUPPORT_RANK, isWeapon } from './data.js';
import { CHAPTERS, SIDES, ALL } from './maps.js';
import { STORY, INTRO, BOSS, RETREAT, SUPPORT, SPEAKERS } from './story.js';
import { renderMap, drawAnim, drawUnit, drawIcon, drawFace, drawBaku, unitPalette, star, REGION, drawWeapon } from './draw.js';

const SLOT_KEY = (n) => 'kemo_tactics_slot' + n;
const BEST_KEY = 'kemo_tactics_best';
const OPT_KEY = 'kemo_tactics_opt';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function josa(s) {
  return String(s).replace(/(.)\[([^\]/]+)\/([^\]]+)\]/g, (m, ch, a, b) => {
    const c = ch.charCodeAt(0);
    if (c < 0xac00 || c > 0xd7a3) return ch + b;
    const jong = (c - 0xac00) % 28;
    if (a === '으로' || a === '로') return ch + (jong && jong !== 8 ? '으로' : '로');
    return ch + (jong ? a : b);
  });
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms / speed()));
const opt = Object.assign({ fast: false, autoEnd: true, danger: false }, load(OPT_KEY, {}));
const speed = () => (opt.fast ? 2 : 1) * (skipping ? 3 : 1);
let skipping = false;

// ───────── 상태 ─────────
let camp = null, slot = 1, mode = 'title'; // title | camp | battle
let b = null, ch = null, mapCv = null, mapDirty = true;
let S = 48, zoom = 1, camX = 0, camY = 0, camTX = null, camTY = null;
let ui = 'idle', sel = null, R = null, stopSet = null, atkSet = null, healSet = null, path = null, hover = null, marked = new Set();
let pos = {}; // uid → {x, y} 그려지는 자리 (움직임 애니메이션)
let fx = [], shake = 0, flashU = {}, lunge = {}, fade = {};
let busy = false, snap = null, threatCache = null, bossSeen = {};
const st = canvas('cv', layout);
const { ctx } = st;

function layout(W, H) {
  const portrait = H > W;
  const bw = b ? b.w : 16, bh = b ? b.h : 10;
  // 지도 전체가 들어가면 좋고, 너무 작아지면 일부만 보이게
  const fit = portrait ? Math.min(W / Math.min(bw, 9), (H - 200) / Math.min(bh, 13)) : Math.min((H - 150) / Math.min(bh, 11), (W - 40) / Math.min(bw, 20));
  S = Math.round(clamp(fit, portrait ? 36 : 40, 76) * zoom);
  document.body.classList.toggle('portrait', portrait);
  document.body.classList.toggle('touch', isTouch());
  mapDirty = true;
}

// ───────── 저장 ─────────
function saveNow() {
  if (!camp) return;
  camp.at = Date.now();
  save(SLOT_KEY(slot), camp);
  const best = Math.max(load(BEST_KEY, 0) || 0, CHAPTERS.filter((c) => camp.cleared[c.id]).length);
  if (best > 0) save(BEST_KEY, best);
}

// ───────── 입력 ─────────
const ptrs = new Map();
let drag = null, pinch = null;
const cv = st.cv;
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => {
  if (talking) { talkNext(); return; }
  if (mode !== 'battle') return;
  cv.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) { const [a, c] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - c.x, a.y - c.y), z: zoom }; drag = null; return; }
  drag = { x: e.clientX, y: e.clientY, cx: camX, cy: camY, moved: false, btn: e.button };
});
cv.addEventListener('pointermove', (e) => {
  if (mode !== 'battle') return;
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && ptrs.size === 2) { const [a, c] = [...ptrs.values()]; setZoom(pinch.z * Math.hypot(a.x - c.x, a.y - c.y) / pinch.d); return; }
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 9) drag.moved = true;
    if (drag.moved) { camX = drag.cx - dx; camY = drag.cy - dy; camTX = camTY = null; clampCam(); }
  }
  if (e.pointerType === 'mouse') { hover = screenTile(e.clientX, e.clientY); onHover(); }
});
const up = (e) => {
  ptrs.delete(e.pointerId);
  if (pinch) { if (ptrs.size < 2) pinch = null; drag = null; return; }
  if (!drag || mode !== 'battle') return;
  const d = drag; drag = null;
  if (d.moved) return;
  if (busy) { skipping = true; return; }
  const t = screenTile(e.clientX, e.clientY);
  if (d.btn === 2) { cancel(); return; }
  tap(t);
};
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); drag = null; pinch = null; });
cv.addEventListener('wheel', (e) => { if (mode === 'battle') { e.preventDefault(); setZoom(zoom * (e.deltaY < 0 ? 1.1 : 0.9)); } }, { passive: false });
addEventListener('keydown', (e) => {
  if (talking && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); talkNext(); return; }
  if (mode !== 'battle') return;
  if (e.key === 'Escape') { if (ui === 'idle' && !busy) openBattleMenu(); else cancel(); }
  else if (e.key === 'e' && !busy) endTurn();
  else if (e.key === 'd') toggleDanger();
  else if (busy && (e.key === ' ' || e.key === 'Enter')) skipping = true;
});
function setZoom(z) {
  const cxT = (camX + st.W / 2) / S, cyT = (camY + st.H / 2) / S;
  zoom = clamp(z, 0.6, 1.8);
  layout(st.W, st.H);
  camX = cxT * S - st.W / 2; camY = cyT * S - st.H / 2; clampCam();
}
function screenTile(sx, sy) { return [Math.floor((sx + camX) / S), Math.floor((sy + camY) / S)]; }
function clampCam() {
  if (!b) return;
  const portrait = st.H > st.W, mw = b.w * S, mh = b.h * S, padT = portrait ? 100 : 56, padB = portrait ? 150 : 110;
  camX = mw + 40 < st.W ? (mw - st.W) / 2 : clamp(camX, -40, mw - st.W + 40);
  camY = mh + padT + padB < st.H ? (mh - st.H) / 2 - (padB - padT) / 2 : clamp(camY, -padT, mh - st.H + padB);
}
function focus(x, y, now) {
  camTX = x * S + S / 2 - st.W / 2; camTY = y * S + S / 2 - st.H / 2 + 30;
  if (now) { camX = camTX; camY = camTY; camTX = camTY = null; clampCam(); }
}
function onScreen(x, y) { const sx = x * S - camX, sy = y * S - camY; return sx > S && sy > 70 && sx < st.W - 2 * S && sy < st.H - 150; }

// ───────── 대화 ─────────
let talking = false, talkQ = [], talkDone = null;
function talk(lines, after) {
  return new Promise((res) => {
    if (!lines || !lines.length) { if (after) after(); res(); return; }
    talkQ = lines.slice(); talking = true;
    talkDone = () => { talking = false; $('talk').hidden = true; if (after) after(); res(); };
    showLine();
  });
}
function talkNext() { if (!talking) return; talkQ.shift(); if (!talkQ.length) talkDone(); else showLine(); }
function showLine() {
  const [who, text] = talkQ[0];
  const sp = SPEAKERS[who], F = FRIENDS[who];
  $('talk').hidden = false;
  $('talk').classList.toggle('sys', who === 'sys');
  $('talk').classList.toggle('foe', !!(sp && sp.foe));
  $('talkWho').textContent = who === 'sys' ? '' : sp ? sp.n : F ? F.n : who;
  $('talkText').textContent = josa(text);
  paint($('talkFace'), 72, 72, (c) => drawFace(c, who, 72, performance.now() / 1000, sp));
  beep(sp && sp.foe ? 300 : who === 'ari' ? 540 : 760, 0.04, { type: 'triangle', vol: 0.05 });
}
// 전투 중 한 줄 (보스 등): who = 유닛
function unitLine(u, text) {
  if (!text) return Promise.resolve();
  const F = u.id && FRIENDS[u.id];
  const key = F ? u.id : '__u';
  if (!F) SPEAKERS.__u = { n: G.name(u), ch: unitPalette(u), foe: u.team === 'e', baku: u.cls === 'e_baku' };
  return talk([[key, text]]);
}

// ───────── 배너 / 글자 ─────────
function banner(text, sub, cls) {
  const el = $('banner');
  el.hidden = true; void el.offsetWidth;
  el.className = cls || '';
  el.innerHTML = esc(text) + (sub ? `<small>${esc(sub)}</small>` : '');
  el.hidden = false;
  clearTimeout(banner.t); banner.t = setTimeout(() => { el.hidden = true; }, 1400);
}
function pop(x, y, text, col, big) { fx.push({ x, y, text, col: col || '#fff', t: 0, big }); }

// ───────── 그리기 ─────────
let T = 0;
loop((dt) => {
  T += dt;
  if (mode !== 'battle' || !b) { drawBackdrop(); return; }
  if (camTX != null) { camX += (camTX - camX) * Math.min(1, dt * 8 * speed()); camY += (camTY - camY) * Math.min(1, dt * 8 * speed()); if (Math.abs(camTX - camX) < 1 && Math.abs(camTY - camY) < 1) camTX = camTY = null; clampCam(); }
  for (const f of fx) f.t += dt * speed();
  fx = fx.filter((f) => f.t < 1.2);
  shake = Math.max(0, shake - dt * 3);
  render();
});
function drawBackdrop() {
  st.begin();
  const g = ctx.createLinearGradient(0, 0, 0, st.H);
  g.addColorStop(0, '#1a1430'); g.addColorStop(1, '#2a1f4a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, st.W, st.H);
  for (let k = 0; k < 60; k++) { const x = (k * 137.5) % st.W, y = (k * 91.3) % st.H, a = 0.3 + 0.7 * Math.abs(Math.sin(T + k)); ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.fillRect(x, y, 2, 2); }
  ctx.globalAlpha = 1;
  // 검은 달
  ctx.fillStyle = camp && K.done(camp) ? '#fff8d0' : '#2a1a3a'; ctx.beginPath(); ctx.arc(st.W * 0.78, st.H * 0.2, Math.min(st.W, st.H) * 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = camp && K.done(camp) ? 'rgba(255,240,200,.4)' : 'rgba(180,90,220,.5)'; ctx.lineWidth = 6; ctx.stroke();
}
function render() {
  st.begin();
  ctx.fillStyle = '#120c24'; ctx.fillRect(0, 0, st.W, st.H);
  if (mapDirty || !mapCv) { mapCv = renderMap(b, S, ch.region); mapDirty = false; threatCache = null; }
  const sx = Math.round(-camX + (shake ? (Math.random() - 0.5) * shake * 8 : 0)), sy = Math.round(-camY + (shake ? (Math.random() - 0.5) * shake * 8 : 0));
  ctx.save(); ctx.translate(sx, sy);
  ctx.drawImage(mapCv, 0, 0);
  const x0 = Math.floor(camX / S) - 1, y0 = Math.floor(camY / S) - 1, x1 = x0 + Math.ceil(st.W / S) + 2, y1 = y0 + Math.ceil(st.H / S) + 2;
  drawAnim(ctx, b, S, T, x0, y0, x1, y1);
  const vis = visibleSet();
  // 위험 범위
  if (opt.danger || marked.size) {
    const dz = dangerSet(vis);
    ctx.fillStyle = 'rgba(200,60,200,.22)';
    for (const i of dz) ctx.fillRect((i % b.w) * S, ((i / b.w) | 0) * S, S, S);
  }
  // 고른 유닛 범위
  if (sel && (ui === 'move' || ui === 'canto')) {
    for (const i of atkSet || []) { if (stopSet.has(i)) continue; tileFill(i, healSet && healSet.has(i) ? 'rgba(90,220,140,.35)' : 'rgba(255,80,100,.32)'); }
    for (const i of stopSet) tileFill(i, 'rgba(60,130,255,.5)', true);
    if (path) drawPath();
  }
  if (ui === 'target' && tgt) {
    for (const v of tgt.list) tileFill(v.y * b.w + v.x, tgt.kind === 'heal' || tgt.kind === 'dance' || tgt.kind === 'trade' || tgt.kind === 'talk' ? 'rgba(90,220,140,.45)' : 'rgba(255,80,100,.45)');
    if (tgt.cur) { ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 3; ctx.strokeRect(tgt.cur.x * S + 2, tgt.cur.y * S + 2, S - 4, S - 4); }
  }
  if (b.goal.type === 'defend') for (const [x, y] of b.goal.tiles) { ctx.strokeStyle = 'rgba(255,210,122,' + (0.5 + 0.4 * Math.sin(T * 4)) + ')'; ctx.lineWidth = 3; ctx.strokeRect(x * S + 3, y * S + 3, S - 6, S - 6); }
  // 유닛 (위에서 아래로)
  const list = b.units.filter((u) => (u.alive || fade[u.uid] != null)).sort((a, c) => (pos[a.uid] ? pos[a.uid].y : a.y) - (pos[c.uid] ? pos[c.uid].y : c.y));
  for (const u of list) {
    const p = pos[u.uid] || u;
    if (vis && u.team === 'e' && !vis.has(Math.round(p.y) * b.w + Math.round(p.x))) continue;
    let px = p.x * S + S / 2, py = p.y * S + S;
    const l = lunge[u.uid];
    if (l) { px += l.dx * S * 0.3 * l.k; py += l.dy * S * 0.3 * l.k; }
    const a = fade[u.uid] != null ? fade[u.uid] : 1;
    drawUnit(ctx, u, px, py, S, T, { acted: u.acted && b.phase === u.team && u.team !== 'e', alpha: a, hurt: flashU[u.uid] > T, atk: !!l, flip: u.team === 'e' ? true : (u.team === 'g' ? true : false) });
    // HP 막대
    if (u.alive) {
      const w = S * 0.7, r = u.hp / u.st.hp;
      ctx.fillStyle = 'rgba(20,12,40,.8)'; ctx.fillRect(px - w / 2, py - S * 0.08, w, Math.max(3, S * 0.07));
      ctx.fillStyle = u.team === 'e' ? '#ff6a7a' : u.team === 'g' ? '#6fdc8c' : r < 0.35 ? '#ffb04a' : '#6ad0ff';
      ctx.fillRect(px - w / 2, py - S * 0.08, w * r, Math.max(3, S * 0.07));
    }
  }
  // 커서
  if (hover && !busy && G.tAt(b, hover[0], hover[1]) != null) { ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.strokeRect(hover[0] * S + 1, hover[1] * S + 1, S - 2, S - 2); }
  if (sel && sel.alive) { const p = pos[sel.uid] || sel; ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 3; const k = 2 + Math.sin(T * 6) * 2; ctx.strokeRect(p.x * S + k, p.y * S + k, S - 2 * k, S - 2 * k); }
  // 안개
  if (vis) {
    ctx.fillStyle = 'rgba(10,8,30,.62)';
    for (let y = Math.max(0, y0); y <= Math.min(b.h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(b.w - 1, x1); x++) if (!vis.has(y * b.w + x)) ctx.fillRect(x * S, y * S, S, S);
  }
  // 떠오르는 글자
  for (const f of fx) {
    const k = Math.min(1, f.t * 4);
    label(ctx, f.text, f.x * S + S / 2, f.y * S + S * 0.2 - f.t * S * 0.5, { size: Math.round(S * (f.big ? 0.5 : 0.36) * (0.6 + 0.4 * k)), color: f.col, lw: 4 });
  }
  ctx.restore();
  // 지역 분위기
  if (ch.region === 'night' || ch.region === 'dream' || ch.region === 'castle2') { ctx.fillStyle = ch.region === 'night' ? 'rgba(20,20,60,.18)' : 'rgba(60,20,90,.12)'; ctx.fillRect(0, 0, st.W, st.H); }
  if (ch.region === 'snow') for (let k = 0; k < 40; k++) { const x = ((k * 97 + T * 30 * (1 + k % 3)) % (st.W + 20)) - 10, y = ((k * 53 + T * 50 * (1 + k % 2)) % (st.H + 20)) - 10; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x, y, 3, 3); }
}
function tileFill(i, col, border) {
  const x = (i % b.w) * S, y = ((i / b.w) | 0) * S;
  ctx.fillStyle = col; ctx.fillRect(x + 1, y + 1, S - 2, S - 2);
  if (border) { ctx.strokeStyle = 'rgba(200,230,255,.5)'; ctx.lineWidth = 1; ctx.strokeRect(x + 1.5, y + 1.5, S - 3, S - 3); }
}
function drawPath() {
  if (path.length < 2) return;
  ctx.strokeStyle = 'rgba(255,240,180,.9)'; ctx.lineWidth = Math.max(3, S * 0.12); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  path.forEach(([x, y], k) => { const px = x * S + S / 2, py = y * S + S / 2; if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
  ctx.stroke();
  const [ex, ey] = path[path.length - 1];
  ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.arc(ex * S + S / 2, ey * S + S / 2, S * 0.12, 0, Math.PI * 2); ctx.fill();
}
function visibleSet() {
  if (!b.fog) return null;
  const v = new Set();
  for (const u of b.units) {
    if (!u.alive || u.team === 'e') continue;
    const r = b.fog + (G.cls(u).mv === 'fly' ? 1 : 0);
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) + Math.abs(dy) <= r) { const x = u.x + dx, y = u.y + dy; if (x >= 0 && y >= 0 && x < b.w && y < b.h) v.add(y * b.w + x); }
  }
  return v;
}
function dangerSet(vis) {
  const key = b.units.map((u) => u.alive ? u.uid + u.x + ',' + u.y : '').join('|') + [...marked].join() + opt.danger;
  if (threatCache && threatCache.key === key) return threatCache.set;
  const out = new Set();
  for (const u of b.units) {
    if (!u.alive || u.team !== 'e') continue;
    if (!opt.danger && !marked.has(u.uid)) continue;
    if (vis && !vis.has(u.y * b.w + u.x)) continue;
    for (const i of G.threat(b, u)) out.add(i);
  }
  threatCache = { key, set: out };
  return out;
}

// ───────── 전투 화면 HUD ─────────
const GOAL_N = { rout: '적을 모두 쓰러뜨리기', boss: '우두머리 쓰러뜨리기', seize: '미유가 옥좌 점령', survive: '{}턴 버티기', defend: '{}턴 동안 지키기', escape: '미유가 출구로 탈출' };
function hudTop() {
  const ph = b.phase === 'p' ? '플레이어' : b.phase === 'e' ? '적' : '동료';
  $('turnTxt').textContent = `${b.turn}턴 · ${ph}`;
  let g = GOAL_N[b.goal.type];
  if (b.goal.turns) g = g.replace('{}', b.goal.turns);
  $('goalTxt').textContent = '목표: ' + g;
}
function showHud(on) { $('hud').hidden = !on; pauseButton(on, openBattleMenu); }
function setButtons() {
  const can = b && b.phase === 'p' && !busy && !b.result;
  $('bEnd').disabled = !can;
  $('bDanger').classList.toggle('on', opt.danger);
}
$('bEnd').onclick = () => endTurn();
$('bDanger').onclick = () => toggleDanger();
function toggleDanger() { opt.danger = !opt.danger; save(OPT_KEY, opt); threatCache = null; setButtons(); }

// 아래 정보판: 칸과 유닛
function panelFor(t) {
  const el = $('panel');
  if (!t || !b || G.tAt(b, t[0], t[1]) === '#' && t[0] < 0) { el.hidden = true; return; }
  const [x, y] = t;
  if (x < 0 || y < 0 || x >= b.w || y >= b.h) { el.hidden = true; return; }
  const T0 = G.terr(b, x, y), u = G.unitAt(b, x, y);
  const vis = visibleSet();
  const showU = u && !(vis && u.team === 'e' && !vis.has(y * b.w + x));
  let h = '';
  if (showU) {
    const w = G.equipped(u);
    h += `<div class="row"><canvas id="pFace"></canvas><div class="grow" style="flex:1;min-width:0"><b>${esc(G.name(u))}</b> <span class="cl">${esc(CLASSES[u.cls].n)} Lv ${u.lv}</span>
      <div class="hpb ${u.team === 'e' ? 'e' : ''}"><i style="width:${Math.round(u.hp / u.st.hp * 100)}%"></i></div>
      <div class="cl">HP ${u.hp}/${u.st.hp}${w ? ' · ' + esc(w.n) : ''}${u.boss ? ' · 👑' : ''}</div></div></div>`;
    h += `<div class="st">${['str', 'mag', 'skl', 'spd', 'lck', 'def', 'res'].map((s) => `<span>${STAT_N[s]}<em>${u.st[s]}</em></span>`).join('')}<span>${STAT_N.mov}<em>${G.mov(u)}</em></span></div>`;
  }
  const bits = [];
  if (T0.def) bits.push('수비 +' + T0.def);
  if (T0.av) bits.push('회피 ' + (T0.av > 0 ? '+' : '') + T0.av);
  if (T0.heal) bits.push('회복');
  if (T0.burn) bits.push('뜨거움');
  h += `<div class="terr">${esc(T0.n)}${bits.length ? ' · ' + bits.join(' · ') : ''}</div>`;
  el.innerHTML = h;
  el.hidden = false;
  // 고른 칸을 가리지 않게 반대쪽에
  const sx = x * S + S / 2 - camX, sy = y * S + S / 2 - camY, portrait = st.H > st.W;
  el.classList.toggle('top', portrait && sy > st.H * 0.55);
  el.classList.toggle('right', !portrait && sx < st.W * 0.4 && sy > st.H - 260);
  if (showU) paint($('pFace'), 40, 40, (c) => unitIcon(c, u, 40));
}
function unitIcon(c, u, s) {
  if (u.cls === 'e_baku') { drawBaku(c, s * 0.45, s * 0.95, s * 0.9, 0); return; }
  if (G.cls(u).foe && !['e_sword', 'e_lance', 'e_axe', 'e_bow', 'e_mage', 'e_priest', 'e_cav', 'e_knight', 'e_thief', 'e_ari', 'e_rival', 'villager'].includes(u.cls)) { drawUnit(c, Object.assign({}, u, { boss: false }), s / 2, s * 0.95, s * 0.9, 0, { team: u.team }); return; }
  drawBust(c, unitPalette(u), s / 2, s * 0.72, s * 0.9, {});
}
function onHover() { if (!busy && ui !== 'target') panelFor(hover); if (sel && ui === 'move' && hover) updatePath(hover); }

// ───────── 고르기·움직이기 ─────────
function tap(t) {
  if (b.phase !== 'p' || b.result) { panelFor(t); return; }
  const [x, y] = t;
  if (x < 0 || y < 0 || x >= b.w || y >= b.h) { cancel(); return; }
  const i = y * b.w + x, u = G.unitAt(b, x, y);
  hover = t;
  if (ui === 'target') { tapTarget(u, t); return; }
  if (ui === 'action') { closeAct(); G.undoMove(b, sel); pos[sel.uid] = null; select(sel); return; }
  if (ui === 'canto') {
    if (stopSet.has(i)) { moveAnim(sel, x, y).then(() => { G.finish(b, sel); afterAction(); }); return; }
    G.finish(b, sel); afterAction(); return;
  }
  if (ui === 'move' && sel) {
    if (u === sel || (stopSet.has(i) && !u)) { goTo(sel, x, y); return; }
    // 공격 범위 안의 적을 누르면 가까운 칸으로 가서 공격
    if (u && !G.allied(u.team, sel.team) && atkSet.has(i)) { const sp = bestSpotFor(sel, u); if (sp) { goTo(sel, sp[0], sp[1], u); return; } }
    if (u && u.team === 'p' && !u.acted) { select(u); return; }
    cancel(); panelFor(t); return;
  }
  // 아무것도 안 고른 상태
  panelFor(t);
  if (u && u.team === 'p' && !u.acted) { select(u); return; }
  if (u && u.team === 'e') { if (marked.has(u.uid)) marked.delete(u.uid); else marked.add(u.uid); threatCache = null; sfx.click(); }
}
function select(u) {
  sel = u; ui = 'move';
  R = G.reach(b, u);
  stopSet = new Set(G.stops(b, u, R));
  atkSet = new Set(); healSet = new Set();
  const ws = G.weapons(u), sv = G.staves(u);
  let mx = 0, mn = 9;
  for (const w of ws) { const [a, c] = G.rngOf(u, w); mx = Math.max(mx, c); mn = Math.min(mn, a); }
  let hx = 0; for (const s of sv) hx = Math.max(hx, s.area ? 0 : s.rng[1]);
  for (const i of stopSet) {
    const x = i % b.w, y = (i / b.w) | 0;
    const M = Math.max(mx, hx);
    for (let dy = -M; dy <= M; dy++) for (let dx = -M; dx <= M; dx++) {
      const d = Math.abs(dx) + Math.abs(dy);
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= b.w || ny >= b.h) continue;
      const j = ny * b.w + nx;
      if (ws.length && d >= mn && d <= mx) atkSet.add(j);
      else if (sv.length && d >= 1 && d <= hx) { atkSet.add(j); healSet.add(j); }
    }
  }
  path = [[u.x, u.y]];
  sfx.click();
  panelFor([u.x, u.y]);
  focusIfNeeded(u);
}
function focusIfNeeded(u) { if (!onScreen(u.x, u.y)) focus(u.x, u.y); }
function updatePath(t) {
  const i = t[1] * b.w + t[0];
  if (!R.has(i)) return;
  path = G.pathTo(b, R, i);
}
function bestSpotFor(u, v) {
  let best = null;
  for (const i of stopSet) {
    const x = i % b.w, y = (i / b.w) | 0, d = Math.abs(v.x - x) + Math.abs(v.y - y);
    for (const w of G.weapons(u)) {
      if (!G.inRange(u, w, d)) continue;
      const f = G.forecast(b, u, v, w, x, y);
      const sc = (x === u.x && y === u.y ? 5 : 0) + G.terr(b, x, y).av * 0.2 - (f.d ? f.d.dmg * f.d.n * f.d.hit / 100 : 0) - R.get(i).c * 0.1;
      if (!best || sc > best.sc) best = { sc, x, y };
    }
  }
  return best && [best.x, best.y];
}
function cancel() {
  if (busy) return;
  if (ui === 'target') { tgt = null; $('fc').hidden = true; openAct(); return; }
  if (ui === 'action') { closeAct(); G.undoMove(b, sel); pos[sel.uid] = null; select(sel); return; }
  if (ui === 'canto') { G.finish(b, sel); afterAction(); return; }
  sel = null; ui = 'idle'; R = null; stopSet = null; atkSet = null; path = null;
  $('act').hidden = true; $('fc').hidden = true;
}
async function goTo(u, x, y, target) {
  if (R.has(y * b.w + x)) path = G.pathTo(b, R, y * b.w + x);
  await moveAnim(u, x, y);
  u.moveCost = R.get(y * b.w + x) ? R.get(y * b.w + x).c : 0;
  if (target) { const ws = G.weapons(u).filter((w) => G.inRange(u, w, G.dist(u, target))); if (ws.length) { startTarget('attack', u, target); return; } }
  openAct();
}
async function moveAnim(u, x, y) {
  busy = true; setButtons();
  const pts = path && path.length && path[path.length - 1][0] === x && path[path.length - 1][1] === y ? path : [[u.x, u.y], [x, y]];
  const from = [u.x, u.y];
  G.moveUnit(b, u, x, y);
  u.fromX = from[0]; u.fromY = from[1];
  for (let k = 1; k < pts.length; k++) {
    const [ax, ay] = pts[k - 1], [bx, by] = pts[k];
    const steps = 4;
    for (let s = 1; s <= steps; s++) { pos[u.uid] = { x: ax + (bx - ax) * s / steps, y: ay + (by - ay) * s / steps }; await wait(14); }
    if (k % 2) beep(300 + k * 20, 0.02, { type: 'square', vol: 0.03 });
  }
  pos[u.uid] = null;
  busy = false; setButtons();
}

// ───────── 행동 메뉴 ─────────
function actions(u) {
  const out = [];
  if (G.anyTargets(b, u)) out.push(['attack', '공격', 'main']);
  if (G.staves(u).some((s) => G.staffTargets(b, u, s).length)) out.push(['staff', '지팡이']);
  if (G.danceTargets(b, u).length) out.push(['dance', '춤']);
  if (G.stealTargets(b, u).length) out.push(['steal', '훔치기']);
  if (G.talkTargets(b, u).length) out.push(['talk', '대화', 'main']);
  if (G.canSeize(b, u)) out.push(['seize', '점령', 'main']);
  if (G.canEscape(b, u)) out.push(['escape', '탈출', 'main']);
  const T0 = G.terr(b, u.x, u.y);
  if (T0.visit && !b.visited[u.x + ',' + u.y] && u.team === 'p') out.push(['visit', '방문']);
  if (T0.chest && b.chests[u.x + ',' + u.y] && G.canOpen(b, u)) out.push(['chest', '상자 열기']);
  if (G.doorsNear(b, u).length && G.canOpen(b, u)) out.push(['door', '문 열기']);
  if (u.items.length) out.push(['item', '아이템']);
  if (b.units.some((v) => v.alive && v.team === 'p' && v !== u && G.dist(u, v) === 1)) out.push(['trade', '교환']);
  out.push(['wait', '대기']);
  out.push(['back', '취소', 'cancel']);
  return out;
}
function openAct() {
  ui = 'action';
  const u = sel, el = $('act');
  el.innerHTML = actions(u).map(([k, n, c]) => `<button type="button" data-a="${k}" class="${c || ''}">${esc(n)}</button>`).join('');
  el.hidden = false;
  // 유닛 옆에 붙이기
  const sx = u.x * S - camX, sy = u.y * S - camY;
  const w = 130, h = el.offsetHeight || 200;
  let lx = sx + S + 8; if (lx + w > st.W - 8) lx = sx - w - 8;
  let ly = clamp(sy - h / 2, 70, st.H - h - 70);
  el.style.left = clamp(lx, 8, st.W - w - 8) + 'px'; el.style.top = ly + 'px';
  el.onclick = (e) => { const bt = e.target.closest('[data-a]'); if (bt) doAction(bt.dataset.a); };
  panelFor([u.x, u.y]);
}
function closeAct() { $('act').hidden = true; }
async function doAction(a) {
  const u = sel;
  closeAct();
  switch (a) {
    case 'attack': startTarget('attack', u); return;
    case 'staff': startTarget('heal', u); return;
    case 'dance': startTarget('dance', u); return;
    case 'steal': startTarget('steal', u); return;
    case 'talk': startTarget('talk', u); return;
    case 'trade': startTarget('trade', u); return;
    case 'door': { const [x, y] = G.doorsNear(b, u)[0]; G.openDoor(b, u, x, y); sfx.pop(); mapDirty = true; break; }
    case 'chest': G.openChest(b, u); sfx.coin(); mapDirty = true; break;
    case 'visit': G.visit(b, u); sfx.coin(); mapDirty = true; break;
    case 'seize': G.seize(b, u); break;
    case 'escape': G.escape(b, u); break;
    case 'item': openItems(u); return;
    case 'wait': G.finish(b, u); break;
    case 'back': cancel(); return;
  }
  await playEvents();
  afterAction(a !== 'wait');
}
function afterAction(acted) {
  const u = sel;
  // 다시 달리기 (기병): 공격·지팡이 뒤 남은 이동력
  if (acted && u && u.alive && G.hasSkill(u, 'canto') && !b.result && ui !== 'canto') {
    const left = G.mov(u) - (u.moveCost || 0);
    if (left > 0) {
      u.acted = false;
      R = G.reach(b, u, { mov: left }); stopSet = new Set(G.stops(b, u, R)); atkSet = new Set(); healSet = null; path = [[u.x, u.y]];
      ui = 'canto'; sel = u; u.cantoing = true;
      toast('남은 만큼 더 움직일 수 있어요');
      return;
    }
  }
  if (u) { u.cantoing = false; u.acted = true; }
  sel = null; ui = 'idle'; R = null; stopSet = null; atkSet = null; path = null; tgt = null;
  $('fc').hidden = true;
  hudTop(); setButtons();
  saveBattle();
  if (b.result) { endBattle(); return; }
  if (opt.autoEnd && !G.ready(b, 'p').length) setTimeout(() => endTurn(true), 300 / speed());
}
function toast(m) { if (window.Syasi) Syasi.toast(m); }

// ───────── 대상 고르기 (공격·지팡이·춤·훔치기·대화·교환) ─────────
let tgt = null;
function startTarget(kind, u, first) {
  let list = [];
  let ws = [];
  if (kind === 'attack') { ws = G.weapons(u).filter((w) => G.targets(b, u, w).length); list = G.targets(b, u, ws[0]); }
  else if (kind === 'heal') { ws = G.staves(u).filter((s) => G.staffTargets(b, u, s).length); list = ws[0].area ? [u] : G.staffTargets(b, u, ws[0]); }
  else if (kind === 'dance') list = G.danceTargets(b, u);
  else if (kind === 'steal') list = G.stealTargets(b, u);
  else if (kind === 'talk') list = b.units.filter((v) => v.alive && G.talkTargets(b, u).some((t) => v.id === t.b || v.uid === t.bu) && G.dist(u, v) === 1);
  else if (kind === 'trade') list = b.units.filter((v) => v.alive && v.team === 'p' && v !== u && G.dist(u, v) === 1);
  if (!list.length) { openAct(); return; }
  tgt = { kind, u, list, ws, wi: 0, cur: first && list.includes(first) ? first : list[0] };
  if (kind === 'attack' && first) { const k = ws.findIndex((w) => G.inRange(u, w, G.dist(u, first))); if (k >= 0) { tgt.wi = k; tgt.list = G.targets(b, u, ws[k]); } }
  ui = 'target';
  showForecast();
}
function tapTarget(v, t) {
  if (!tgt) return;
  if (v && tgt.list.includes(v)) { if (tgt.cur === v) { confirmTarget(); return; } tgt.cur = v; showForecast(); sfx.click(); return; }
  cancel();
}
function showForecast() {
  const { kind, u, cur } = tgt;
  const el = $('fc');
  let h = '';
  if (kind === 'attack') {
    const w = tgt.ws[tgt.wi];
    const f = G.forecast(b, u, cur, w);
    const after = (hp, dmg, n) => Math.max(0, hp - dmg * n);
    h = `<div class="sides">
      <div class="sd p"><b>${esc(G.name(u))}</b><span class="nm">${esc(w.n)}</span></div>
      <div class="mid"><span>HP</span><span>피해</span><span>명중</span><span>치명</span></div>
      <div class="sd e"><b>${esc(G.name(cur))}</b><span class="nm">${f.wd ? esc(f.wd.n) : '반격 없음'}</span></div>
      <div class="val sd">${u.hp} → ${f.d ? after(u.hp, f.d.dmg, f.d.n) : u.hp}<span>${f.a.dmg}${f.a.n > 1 ? ' <em class="x2">×2</em>' : ''}${f.a.eff ? ' <em class="eff">특효</em>' : ''}${f.a.tri > 0 ? ' ▲' : f.a.tri < 0 ? ' ▼' : ''}</span><span>${f.a.hit}%</span><span>${f.a.crit}%</span></div>
      <div></div>
      <div class="val sd">${cur.hp} → ${after(cur.hp, f.a.dmg, f.a.n)}<span>${f.d ? f.d.dmg + (f.d.n > 1 ? ' <em class="x2">×2</em>' : '') + (f.d.eff ? ' <em class="eff">특효</em>' : '') : '-'}</span><span>${f.d ? f.d.hit + '%' : '-'}</span><span>${f.d ? f.d.crit + '%' : '-'}</span></div>
    </div>`;
    if (tgt.ws.length > 1) h += `<div class="wsel"><button type="button" data-f="wp">◀</button><span>${esc(w.n)}</span><button type="button" data-f="wn">▶</button></div>`;
  } else if (kind === 'heal') {
    const w = tgt.ws[tgt.wi];
    const amt = G.healAmt(u, w);
    h = `<div class="sides"><div class="sd p"><b>${esc(G.name(u))}</b><span class="nm">${esc(w.n)}</span></div><div class="mid"><span>회복</span></div><div class="sd p"><b>${w.area ? '3칸 안의 친구 모두' : esc(G.name(cur))}</b><span class="nm">${w.area ? '' : `HP ${cur.hp} → ${Math.min(cur.st.hp, cur.hp + amt)}`}</span></div></div>`;
    if (tgt.ws.length > 1) h += `<div class="wsel"><button type="button" data-f="wp">◀</button><span>${esc(w.n)}</span><button type="button" data-f="wn">▶</button></div>`;
  } else {
    const n = { dance: '한 번 더 움직이게 할까요?', steal: '물건을 훔칠까요?', talk: '이야기를 나눌까요?', trade: '물건을 바꿀까요?' }[kind];
    h = `<div style="text-align:center"><b>${esc(G.name(cur))}</b><div class="muted" style="font-size:13px;margin-top:4px">${esc(n)}</div></div>`;
  }
  h += `<div class="btns two"><button type="button" class="btn" data-f="no">취소</button><button type="button" class="btn primary" data-f="ok">${{ attack: '공격', heal: '회복', dance: '춤', steal: '훔치기', talk: '대화', trade: '교환' }[kind]}</button></div>`;
  el.innerHTML = h;
  el.hidden = false;
  el.onclick = (e) => {
    const bt = e.target.closest('[data-f]'); if (!bt) return;
    const f = bt.dataset.f;
    if (f === 'ok') confirmTarget();
    else if (f === 'no') cancel();
    else { tgt.wi = (tgt.wi + (f === 'wn' ? 1 : tgt.ws.length - 1)) % tgt.ws.length; if (kind === 'attack') { tgt.list = G.targets(b, u, tgt.ws[tgt.wi]); if (!tgt.list.includes(tgt.cur)) tgt.cur = tgt.list[0]; } else if (kind === 'heal') { const w = tgt.ws[tgt.wi]; tgt.list = w.area ? [u] : G.staffTargets(b, u, w); tgt.cur = tgt.list[0]; } showForecast(); }
  };
  panelFor([cur.x, cur.y]);
}
async function confirmTarget() {
  const { kind, u, cur } = tgt;
  $('fc').hidden = true;
  ui = 'busy';
  if (kind === 'attack') {
    await bossIntro(u, cur);
    G.fight(b, u, cur, tgt.ws[tgt.wi]);
    G.finish(b, u);
  } else if (kind === 'heal') { G.useStaff(b, u, tgt.ws[tgt.wi], cur); sfx.up(); }
  else if (kind === 'dance') { G.dance(b, u, cur); sfx.up(); }
  else if (kind === 'steal') { G.steal(b, u, cur); sfx.coin(); }
  else if (kind === 'talk') { const t = G.talkTargets(b, u).find((t) => cur.id === t.b || cur.uid === t.bu); G.doTalk(b, u, t); }
  else if (kind === 'trade') { tgt = null; openTrade(u, cur); return; }
  tgt = null;
  await playEvents();
  afterAction(true);
}
async function bossIntro(a, d) {
  const boss = a.boss && a.team === 'e' ? a : d.boss && d.team === 'e' ? d : null;
  if (!boss || bossSeen[boss.uid]) return;
  bossSeen[boss.uid] = 1; b.bossSeen = bossSeen;
  const line = (BOSS[b.ch] || [])[0];
  if (line) await unitLine(boss, line);
}

// ───────── 이벤트 재생 (전투 애니메이션 등) ─────────
async function playEvents() {
  busy = true; setButtons();
  while (b.ev.length) {
    const e = b.ev.shift();
    await playOne(e);
  }
  busy = false; skipping = false; setButtons(); hudTop();
}
const U = (uid) => b.units.find((u) => u.uid === uid);
async function playOne(e) {
  switch (e.type) {
    case 'fight': await playFight(e.res); break;
    case 'levelup': await showLevelUp(U(e.uid), e.ups, e.lv); break;
    case 'heal': { const u = U(e.uid); if (u && e.n) { pop(u.x, u.y, '+' + e.n, '#6fdc8c'); await wait(e.terrain ? 150 : 350); } break; }
    case 'burn': { const u = U(e.uid); if (u) { pop(u.x, u.y, '-' + e.n, '#ff8a4a'); flashU[u.uid] = T + 0.3; await wait(300); } break; }
    case 'got': { const it = ITEMS[e.id], u = U(e.uid); toast(josa(`${it.n}[을/를] 얻었어요${e.sent ? ' (창고로 보냈어요)' : ''}`)); sfx.coin(); await wait(350); break; }
    case 'gold': { const u = U(e.uid); if (u) pop(u.x, u.y, `+${e.n}G`, '#ffd27a'); toast(`금화 ${e.n}G를 얻었어요`); await wait(300); break; }
    case 'raid': { const u = U(e.uid); toast(e.chest ? '그림자 도둑이 보물 상자를 털었어요!' : '그림자 도둑이 마을을 부쉈어요!'); mapDirty = true; sfx.hurt(); if (u) focus(u.x, u.y); await wait(500); break; }
    case 'door': mapDirty = true; break;
    case 'dance': { const v = U(e.to); if (v) pop(v.x, v.y, '♪', '#ff9fc0', true); await wait(300); break; }
    case 'boost': { const u = U(e.uid); toast(josa(`${G.name(u)}의 능력이 올랐어요!`)); sfx.up(); break; }
    case 'endure': { const u = U(e.uid); if (u) pop(u.x, u.y, '버티기!', '#ffd27a', true); await wait(400); break; }
    case 'dead': await playDeath(U(e.uid)); break;
    case 'escape': { const u = U(e.uid); toast(josa(`${G.name(u)}[이/가] 빠져나갔어요`)); break; }
    case 'talk': { await talk(STORY[e.key]); const v = U(e.to) || b.units.find((w) => w.alive && w.uid === 'p_' + (U(e.to) || {}).id); sfx.win(); break; }
    case 'say': await talk(STORY[e.key]); break;
    case 'story': await talk(STORY[e.key]); break;
    case 'reinf': { banner('적 지원군!', '', 'e'); sfx.hurt(); if (e.say) await talk(STORY[e.say]); const f = b.units.filter((u) => u.fresh); for (const u of f) u.fresh = 0; if (f[0]) { focus(f[0].x, f[0].y); await wait(700); } break; }
    case 'phase': { const [n, c] = PH_N[e.phase]; hudTop(); banner(n, `${e.turn}턴`, c); if (e.phase === 'p') sfx.pop(); await wait(e.phase === 'p' ? 900 : 1000); break; }
    case 'lose': b.loseWhy = e.why; break;
    case 'win': break;
  }
}
async function playFight(res) {
  const a = U(res.a), d = U(res.d);
  const before = { a: hpBefore(a, d, res, 'a'), d: hpBefore(a, d, res, 'd') };
  if (!onScreen(a.x, a.y) || !onScreen(d.x, d.y)) { focus((a.x + d.x) / 2, (a.y + d.y) / 2); await wait(300); }
  cmbPanel(a, d, before.a, before.d, res);
  await wait(250);
  let hp = { a: before.a, d: before.d };
  for (const s of res.strikes) {
    const x = s.by === 'a' ? a : d, y = s.by === 'a' ? d : a;
    const dx = Math.sign(y.x - x.x), dy = Math.sign(y.y - x.y);
    const ranged = G.dist(x, y) > 1;
    for (let k = 0; k <= 4; k++) { lunge[x.uid] = { dx, dy, k: (ranged ? 0.4 : 1) * k / 4 }; await wait(16); }
    if (ranged) await shot(x, y);
    if (s.hit) {
      flashU[y.uid] = T + 0.3;
      shake = s.crit ? 1 : 0.4;
      pop(y.x, y.y, (s.crit ? '치명타! ' : '') + s.dmg, s.crit ? '#ffd27a' : '#fff', s.crit);
      if (s.crit) { noise(0.2, { freq: 1600, vol: 0.4 }); beep(180, 0.2, { type: 'square', vol: 0.15 }); } else sfx.hit();
      if (s.dmg === 0) pop(y.x, y.y, '피해 없음', '#b3a8d4');
      hp[s.by === 'a' ? 'd' : 'a'] = s.hp;
    } else { pop(y.x, y.y, '빗나감', '#b3a8d4'); beep(900, 0.05, { type: 'sine', to: 1300, vol: 0.06 }); }
    cmbUpdate(hp.a, hp.d);
    for (let k = 4; k >= 0; k--) { lunge[x.uid] = { dx, dy, k: (ranged ? 0.4 : 1) * k / 4 }; await wait(16); }
    delete lunge[x.uid];
    await wait(260);
  }
  // 경험치
  for (const by of ['a', 'd']) {
    const ex = res['exp_' + by];
    if (!ex) continue;
    const u = by === 'a' ? a : d;
    pop(u.x, u.y - 0.4, `EXP +${ex.gain}`, '#8fc4f0');
    await wait(400);
  }
  await wait(250);
  $('cmb').hidden = true;
}
function hpBefore(a, d, res, who) {
  // 맞은 만큼 되돌려 계산
  const u = who === 'a' ? a : d;
  let hp = u.hp;
  for (const s of res.strikes) if ((who === 'a' && s.by === 'd' || who === 'd' && s.by === 'a') && s.hit) hp += s.dmg;
  const w = ITEMS[who === 'a' ? res.w : res.wd];
  if (w && w.drain) { const hits = res.strikes.filter((s) => s.by === who && s.hit).length; hp -= Math.min(hits * w.drain, hp); }
  return Math.min(u.st.hp, hp);
}
async function shot(x, y) {
  const n = 8;
  const w = G.equipped(x);
  const col = w && (w.t === 'magic' || w.t === 'light') ? (w.t === 'light' ? '#fff4b0' : '#ff9a4a') : '#e8e0d0';
  for (let k = 0; k <= n; k++) {
    const px = x.x + (y.x - x.x) * k / n, py = y.y + 0 + (y.y - x.y) * (k / n - 1);
    fx.push({ x: px, y: py + 0.3, text: w && w.t === 'bow' ? '➶' : '●', col, t: 0.9 });
    await wait(18);
  }
  if (w && w.t === 'bow') sfx.shoot(); else if (w && (w.t === 'magic' || w.t === 'light')) beep(600, 0.15, { type: 'sawtooth', to: 200, vol: 0.08 });
}
function cmbPanel(a, d, ha, hd, res) {
  const el = $('cmb');
  const L = a.team === 'e' ? d : a, Rr = a.team === 'e' ? a : d;
  const side = (u, hp, cls) => `<div class="s ${cls} ${u.team === 'e' ? 'e' : ''}"><canvas data-u="${u.uid}"></canvas><div class="info"><b>${esc(G.name(u))}</b><span class="hpn" data-hp="${u.uid}">${hp}</span><span class="nums"> / ${u.st.hp}</span><div class="hpb"><i data-bar="${u.uid}" style="width:${hp / u.st.hp * 100}%"></i></div></div></div>`;
  el.innerHTML = side(L, L === a ? ha : hd, '') + side(Rr, Rr === a ? ha : hd, 'r');
  el.hidden = false;
  el.querySelectorAll('canvas').forEach((c) => { const u = U(c.dataset.u); paint(c, 48, 48, (x) => unitIcon(x, u, 48)); });
  cmbUpdate.a = a; cmbUpdate.d = d;
}
function cmbUpdate(ha, hd) {
  for (const [u, hp] of [[cmbUpdate.a, ha], [cmbUpdate.d, hd]]) {
    const n = document.querySelector(`[data-hp="${u.uid}"]`), bar = document.querySelector(`[data-bar="${u.uid}"]`);
    if (n) n.textContent = hp;
    if (bar) bar.style.width = (hp / u.st.hp * 100) + '%';
  }
}
async function playDeath(u) {
  if (!u) return;
  if (u.team === 'p' && u.id) { await talk([[u.id, RETREAT[u.id] || '…']]); }
  if (u.boss && u.team === 'e') { const line = (BOSS[b.ch] || [])[1]; if (line) await unitLine(u, line); }
  fade[u.uid] = 1;
  for (let k = 10; k >= 0; k--) { fade[u.uid] = k / 10; await wait(30); }
  delete fade[u.uid];
  if (u.team === 'e') beep(220, 0.15, { type: 'triangle', to: 80, vol: 0.12 });
  else sfx.lose();
}
function showLevelUp(u, ups, lv) {
  return new Promise((res) => {
    sfx.up();
    const rows = ['hp', ...STATS.filter((s) => s !== 'hp')].map((s) => `<div class="${ups[s] ? 'up' : ''}"><span>${STAT_N[s]}</span><b>${u.st[s]}${ups[s] ? ' +' + ups[s] : ''}</b></div>`).join('');
    show(`<div class="lvup"><canvas id="lvFace"></canvas><h2 style="margin:6px 0 2px">레벨 업!</h2><p class="muted" style="margin:0 0 6px">${esc(G.name(u))} · ${esc(CLASSES[u.cls].n)} Lv ${lv}</p><div class="stgrid">${rows}</div><button type="button" class="btn primary block" data-act="ok">좋아요</button></div>`, 'narrow');
    paint($('lvFace'), 90, 90, (c) => drawBust(c, unitPalette(u), 45, 64, 82, { happy: true }));
    pauseButton(false);
    let done = false;
    const close = () => { if (done) return; done = true; hide(); pauseButton(true, openBattleMenu); res(); };
    bind({ ok: close });
    if (skipping) setTimeout(() => { if ($('lvFace')) close(); }, 900);
  });
}

// ───────── 턴 끝·적 턴 ─────────
const PH_N = { p: ['플레이어 턴', 'p'], e: ['적 턴', 'e'], g: ['동료 턴', 'g'] };
async function endTurn(auto) {
  if (!b || busy || b.phase !== 'p' || b.result || talking) return;
  if (ui !== 'idle') { if (ui === 'canto' && sel) { G.finish(b, sel); } closeAct(); $('fc').hidden = true; sel = null; ui = 'idle'; R = stopSet = atkSet = path = null; tgt = null; }
  for (const u of G.ready(b, 'p')) G.finish(b, u);
  G.endPhase(b);
  await runPhases();
}
async function runPhases() {
  busy = true; setButtons(); $('panel').hidden = true;
  while (!b.result && b.phase !== 'p') {
    await playEventsRaw();
    if (b.result) break;
    let u, guard = 0;
    while (!b.result && (u = AI.nextUnit(b, b.phase)) && guard++ < 200) {
      const plan = AI.decide(b, u) || { move: [u.x, u.y], act: { type: 'wait' } };
      const [x, y] = plan.move;
      const vis = visibleSet();
      const seen = !vis || vis.has(u.y * b.w + u.x) || vis.has(y * b.w + x);
      if ((x !== u.x || y !== u.y) && seen) {
        if (!onScreen(u.x, u.y) && !onScreen(x, y)) { focus(x, y); await wait(250); }
        const RR = G.reach(b, u);
        const pth = RR.has(y * b.w + x) ? G.pathTo(b, RR, y * b.w + x) : [[u.x, u.y], [x, y]];
        for (let k = 1; k < pth.length; k++) {
          const [ax, ay] = pth[k - 1], [bx, by] = pth[k];
          for (let s = 1; s <= 3; s++) { pos[u.uid] = { x: ax + (bx - ax) * s / 3, y: ay + (by - ay) * s / 3 }; await wait(16); }
        }
      }
      if (plan.act.type === 'attack') { const v = U(plan.act.to); if (v) await bossIntro(u, v); }
      AI.perform(b, u, plan);
      pos[u.uid] = null;
      G.checkEnd(b);
      if (plan.act.type !== 'wait' || seen && (x !== u.x || y !== u.y)) await playEventsRaw();
    }
    if (b.result) break;
    G.endPhase(b);
  }
  await playEventsRaw();
  busy = false; skipping = false; setButtons(); hudTop();
  if (b.result) { endBattle(); return; }
  turnStart();
}
async function playEventsRaw() { while (b.ev.length) await playOne(b.ev.shift()); hudTop(); }
// 플레이어 턴 시작: 되돌리기 지점, 저장
function turnStart() {
  snap = JSON.stringify(Object.assign({}, b, { ev: [] }));
  camp.snap = snap;
  saveBattle();
  const lord = b.units.find((u) => G.isLord(u) && u.alive);
  const first = G.ready(b, 'p')[0] || lord;
  if (first && !onScreen(first.x, first.y)) focus(first.x, first.y);
}
function saveBattle() { if (camp && b && !b.result) { camp.battle = b; saveNow(); } }
const RW_N = { easy: -1, normal: 3, hard: 1 };
function rewindsLeft() { return b.rw == null ? RW_N[b.diff] : b.rw; }
function rewind() {
  if (!snap || busy) return;
  const left = rewindsLeft();
  if (left === 0) return;
  const nb = JSON.parse(snap);
  nb.rw = left < 0 ? -1 : left - 1;
  nb.ev = [];
  b = nb; camp.battle = b;
  snap = JSON.stringify(Object.assign({}, b, { ev: [] })); camp.snap = snap;
  G.syncUid(b);
  bossSeen = b.bossSeen || {};
  sel = null; ui = 'idle'; R = stopSet = atkSet = path = null; tgt = null; pos = {}; fade = {}; lunge = {}; fx = [];
  mapDirty = true; threatCache = null;
  $('fc').hidden = true; $('act').hidden = true; $('cmb').hidden = true;
  hide(); showHud(true); hudTop(); setButtons();
  banner('턴 되돌리기', `${b.turn}턴 처음으로`, 'p');
  saveNow();
  sfx.pop();
}

// ───────── 전투 메뉴 ─────────
function openBattleMenu() {
  if (!b || busy) return;
  const left = rewindsLeft();
  const rwTxt = left < 0 ? '무제한' : `${left}번 남음`;
  show(`<div class="head"><h2>${esc(ch.n)}</h2><button type="button" class="x" data-act="close" aria-label="닫기">✕</button></div>
    <p class="lead">${esc($('goalTxt').textContent)} · ${b.turn}턴</p>
    <div class="btns col">
      <button type="button" class="btn block primary" data-act="close">계속하기</button>
      <button type="button" class="btn block" data-act="rewind" ${left === 0 || !snap ? 'disabled' : ''}>↺ 이번 턴 처음으로 (${rwTxt})</button>
      <button type="button" class="btn block" data-act="units">부대 보기</button>
      <button type="button" class="btn block" data-act="opts">설정</button>
      <button type="button" class="btn block" data-act="help">도움말</button>
      <button type="button" class="btn block" data-act="quit">저장하고 진영으로</button>
      <button type="button" class="btn block danger" data-act="giveup">이 전투 포기하기</button>
    </div>`, 'narrow');
  bind({
    close: () => { hide(); showHud(true); },
    rewind: () => rewind(),
    units: () => battleUnits(),
    opts: () => optScreen(openBattleMenu),
    help: () => helpScreen(openBattleMenu),
    quit: () => { saveBattle(); leaveBattle(); campScreen(); },
    giveup: () => confirmBox('이 전투를 포기할까요? 전투 전 상태로 돌아가요.', () => { camp.battle = null; camp.snap = null; saveNow(); leaveBattle(); campScreen(); }, openBattleMenu)
  });
}
function confirmBox(text, yes, no) {
  show(`<p class="lead" style="font-size:15px;color:var(--text)">${esc(text)}</p><div class="btns two"><button type="button" class="btn" data-act="no">아니요</button><button type="button" class="btn primary" data-act="yes">네</button></div>`, 'narrow');
  bind({ yes, no });
}
function battleUnits() {
  const list = b.units.filter((u) => u.alive && u.team === 'p');
  show(`<div class="head"><h2>부대</h2><button type="button" class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="units">${list.map((u) => `<button type="button" class="ucard ${u.acted ? 'off' : ''}" data-act="u" data-u="${u.uid}"><canvas data-f="${u.uid}"></canvas><div style="min-width:0"><b>${esc(G.name(u))}</b><span>${esc(CLASSES[u.cls].n)} Lv ${u.lv}</span><span>HP ${u.hp}/${u.st.hp}</span></div></button>`).join('')}</div>`, 'wide');
  document.querySelectorAll('[data-f]').forEach((c) => { const u = U(c.dataset.f); paint(c, 40, 40, (x) => unitIcon(x, u, 40)); });
  bind({ back: openBattleMenu, u: (el) => { const u = U(el.dataset.u); unitDetail(statsOf(u, true), battleUnits, null); } });
}
function optScreen(back) {
  const row = (k, n, d) => `<li><div class="grow"><b>${n}</b><span class="sub">${d}</span></div><button type="button" class="btn small ${opt[k] ? 'primary' : ''}" data-act="t" data-k="${k}">${opt[k] ? '켜짐' : '꺼짐'}</button></li>`;
  show(`<div class="head"><h2>설정</h2><button type="button" class="x" data-act="back" aria-label="닫기">✕</button></div>
    <ul class="list">${row('fast', '빠르게', '움직임과 전투 연출을 두 배로')}${row('autoEnd', '자동 턴 끝', '모두 움직이면 저절로 턴을 넘겨요')}${row('danger', '위험 범위 늘 보기', '적이 다음 턴에 닿는 칸을 보라색으로')}</ul>
    <p class="muted" style="font-size:12px;margin:10px 0 0">전투 중에 화면을 누르고 있으면 연출이 빨라져요. 적을 누르면 그 적의 범위만 볼 수 있어요.</p>`, 'narrow');
  bind({ back, t: (el) => { opt[el.dataset.k] = !opt[el.dataset.k]; save(OPT_KEY, opt); threatCache = null; if (b) setButtons(); optScreen(back); } });
}
// 전투 중 아이템 창
function openItems(u) {
  const rows = u.items.map((s, k) => {
    const it = ITEMS[s.id];
    const eq = G.equipped(u) === it && isWeapon(it);
    const canEq = isWeapon(it) && G.canUse(u, it) && !eq;
    const canUse = it.use === 'heal' ? u.hp < u.st.hp : it.use === 'boost';
    return `<li class="${eq ? 'eq' : ''} ${isWeapon(it) && !G.canUse(u, it) ? 'dim' : ''}"><canvas data-i="${s.id}"></canvas><div class="grow"><b>${esc(it.n)}${eq ? ' (장비)' : ''}</b><span class="sub">${itemSub(it, s)}</span></div>
      ${canEq ? `<button type="button" class="btn small" data-act="eq" data-k="${k}">장비</button>` : ''}${canUse ? `<button type="button" class="btn small primary" data-act="use" data-k="${k}">사용</button>` : ''}</li>`;
  }).join('');
  show(`<div class="head"><h2>${esc(G.name(u))}의 가방</h2><button type="button" class="x" data-act="back" aria-label="닫기">✕</button></div><ul class="items">${rows}</ul>`, 'narrow');
  paintIcons();
  bind({
    back: () => { hide(); showHud(true); openAct(); },
    eq: (el) => { G.equip(u, u.items[+el.dataset.k].id); sfx.click(); openItems(u); },
    use: async (el) => { hide(); showHud(true); G.useItem(b, u, +el.dataset.k); sfx.up(); await playEvents(); afterAction(true); }
  });
}
function paintIcons() { document.querySelectorAll('canvas[data-i]').forEach((c) => paint(c, 30, 30, (x) => drawIcon(x, c.dataset.i, 15, 15, 30))); }
function itemSub(it, s) {
  const bits = [];
  if (it.t && WTYPE_N[it.t]) bits.push(WTYPE_N[it.t]);
  if (isWeapon(it)) { bits.push(`위력 ${it.mt}`, `명중 ${it.hit}`); if (it.crit) bits.push(`치명 ${it.crit}`); bits.push(`사거리 ${it.rng[0] === it.rng[1] ? it.rng[0] : it.rng[0] + '~' + it.rng[1]}`); if (it.wt) bits.push(`무게 ${it.wt}`); }
  if (it.t === 'staff') bits.push(it.area ? `${it.area}칸 안 모두 회복` : `회복 ${it.heal}+마력`);
  if (it.eff) bits.push(`${{ fly: '날짐승', horse: '기마', armor: '중갑', monster: '악몽' }[it.eff] || it.eff}에 특효`);
  if (it.uses) bits.push(`전투마다 ${it.uses}번`);
  if (it.use === 'heal') bits.push(`HP ${it.amt} 회복`);
  if (it.use === 'boost') bits.push(`${STAT_N[it.st]} +${it.amt}`);
  if (it.use === 'key') bits.push('문·상자 열기');
  if (it.use === 'promote') bits.push('Lv 10 이상 전직');
  if (it.own) bits.push(`${FRIENDS[it.own].n} 전용`);
  if (it.drain) bits.push(`맞히면 HP ${it.drain} 흡수`);
  if (it.d || it.desc) bits.push(it.d || it.desc);
  if (s && it.n0 > 1) bits.push(`${s.n}/${it.n0}개`);
  return esc(bits.join(' · '));
}
// 교환
function openTrade(u, v, pick) {
  const col = (w, side) => `<div><b>${esc(G.name(w))}</b><ul class="items">${[0, 1, 2, 3, 4].map((k) => { const s = w.items[k]; const it = s && ITEMS[s.id]; return `<li data-act="pk" data-s="${side}" data-k="${k}" class="${pick && pick.s === side && pick.k === k ? 'sel' : ''}">${it ? `<canvas data-i="${s.id}"></canvas><div class="grow">${esc(it.n)}${it.n0 > 1 ? ` <span class="sub">${s.n}/${it.n0}</span>` : ''}</div>` : '<div class="grow muted">(빈 칸)</div>'}</li>`; }).join('')}</ul></div>`;
  show(`<div class="head"><h2>교환</h2><button type="button" class="x" data-act="done" aria-label="닫기">✕</button></div><p class="muted" style="font-size:13px;margin:0 0 8px">바꿀 물건을 하나씩 눌러요.</p><div class="trade">${col(u, 'a')}${col(v, 'b')}</div><button type="button" class="btn primary block" data-act="done" style="margin-top:10px">끝</button>`, 'wide');
  paintIcons();
  bind({
    done: () => { hide(); showHud(true); u.traded = 1; openAct(); },
    pk: (el) => {
      const s = el.dataset.s, k = +el.dataset.k;
      if (!pick) { if ((s === 'a' ? u : v).items[k]) openTrade(u, v, { s, k }); return; }
      if (pick.s === s) { openTrade(u, v, (s === 'a' ? u : v).items[k] ? { s, k } : null); return; }
      const ka = s === 'a' ? k : pick.k, kb = s === 'b' ? k : pick.k;
      G.trade(u, u.items[ka] ? ka : null, v, v.items[kb] ? kb : null);
      sfx.click(); openTrade(u, v, null);
    }
  });
}

// ───────── 전투 시작·끝 ─────────
function enterBattle(nb) {
  b = nb; ch = b.ch === 'sk' ? camp.skCh : ALL[b.ch];
  G.syncUid(b);
  mode = 'battle';
  bossSeen = b.bossSeen || {};
  sel = null; ui = 'idle'; R = stopSet = atkSet = path = null; tgt = null; pos = {}; fade = {}; lunge = {}; fx = []; marked = new Set();
  mapDirty = true; threatCache = null;
  zoom = 1; layout(st.W, st.H);
  hide(); showHud(true); hudTop(); setButtons();
  const lord = b.units.find((u) => G.isLord(u)) || b.units[0];
  focus(lord.x, lord.y, true);
}
function leaveBattle() { mode = 'camp'; showHud(false); $('fc').hidden = true; $('act').hidden = true; $('cmb').hidden = true; $('panel').hidden = true; b = null; }
async function beginBattle(chId, deploy) {
  const nb = K.startBattle(camp, chId, deploy);
  camp.snap = null;
  enterBattle(nb);
  banner(ch.n, $('goalTxt').textContent, 'win');
  await wait(1300);
  await playEvents();
  turnStart();
}
function resumeBattle() {
  enterBattle(camp.battle);
  snap = camp.snap || JSON.stringify(Object.assign({}, b, { ev: [] }));
  banner(`${b.turn}턴`, ch.n, 'p');
}
async function endBattle() {
  busy = true; setButtons();
  $('fc').hidden = true; $('act').hidden = true;
  await wait(400);
  if (b.result === 'win') {
    banner('승리!', ch.n, 'win'); sfx.win();
    await wait(1600);
    showHud(false);
    const id = ch.id;
    await talk(STORY[(id === 'sk' ? 'none' : id) + '_post']);
    const out = K.finishBattle(camp, b);
    camp.snap = null;
    const turns = b.turn;
    b = null; mode = 'camp'; busy = false;
    saveNow();
    resultScreen(id, out, turns);
  } else {
    banner('패배…', '', 'e'); sfx.lose();
    await wait(1500);
    busy = false;
    loseScreen();
  }
}
function loseScreen() {
  const left = rewindsLeft();
  const why = { lord: '미유가 쓰러졌어요.', protect: '지켜야 할 친구가 쓰러졌어요.', defend: '적이 지켜야 할 곳에 들어왔어요.' };
  const lastLose = [...(b.evLog || [])].pop();
  show(`<div class="title"><h1>패배</h1><p class="lead">${esc(why[b.loseWhy] || '전투에서 졌어요.')}<br>괜찮아요, 다시 해 봐요!</p></div>
    <div class="btns col">
      <button type="button" class="btn primary block" data-act="rw" ${left === 0 || !snap ? 'disabled' : ''}>↺ 이번 턴 처음으로 (${left < 0 ? '무제한' : left + '번 남음'})</button>
      <button type="button" class="btn block" data-act="again">처음부터 다시 도전</button>
      <button type="button" class="btn block" data-act="camp">진영으로 돌아가기</button>
    </div>`, 'narrow');
  bind({
    rw: () => { b.result = null; rewind(); },
    again: () => { const id = b.ch, dep = b.deploy; camp.battle = null; camp.snap = null; leaveBattle(); if (id === 'sk') beginBattle('sk', dep); else beginBattle(id, dep.filter((d) => K.alive(camp).includes(d) || d === 'miyu')); },
    camp: () => { camp.battle = null; camp.snap = null; saveNow(); leaveBattle(); campScreen(); }
  });
}
function resultScreen(id, out, turns) {
  const ITN = (s) => esc(ITEMS[s.id || s].n);
  const bits = [];
  if (out.reward) bits.push(`<li><div class="grow"><b>보상 금화</b></div><span class="coins">+${out.reward}G</span></li>`);
  if (out.gold) bits.push(`<li><div class="grow"><b>전투 중 얻은 금화</b></div><span class="coins">+${out.gold}G</span></li>`);
  for (const s of out.got) bits.push(`<li><canvas data-i="${s.id}"></canvas><div class="grow"><b>${ITN(s)}</b><span class="sub">창고로 보냈어요</span></div></li>`);
  for (const g of out.gifts) bits.push(`<li><canvas data-i="${g}"></canvas><div class="grow"><b>${ITN(g)}</b><span class="sub">선물 · 창고에 넣었어요</span></div></li>`);
  for (const f of out.fell) bits.push(`<li><div class="grow"><b>${esc(FRIENDS[f].n)}</b><span class="sub">${camp.mode === 'classic' && f !== 'miyu' ? '쓰러져서 부대를 떠났어요' : '쓰러졌지만 다음 전투에 돌아와요'}</span></div></li>`);
  const fin = id === 'c16';
  show(`<div class="title"><div class="series">${id === 'sk' ? '연습 전투' : id[0] === 'x' ? '외전' : '제 ' + id.slice(1) + '장'}</div><h1>승리!</h1><p class="lead">${esc(id === 'sk' ? '연습 전투' : ALL[id].n)} · ${turns}턴</p></div>
    <ul class="list">${bits.join('') || '<li><div class="grow muted">얻은 것 없음</div></li>'}</ul>
    <div class="btns col" style="margin-top:14px"><button type="button" class="btn primary block" data-act="go">${fin ? '이야기의 끝으로' : '진영으로'}</button></div>`, 'narrow');
  paintIcons();
  bind({ go: async () => {
    if (fin && !camp.endSeen) { hide(); await talk(STORY.ending); camp.endSeen = 1; saveNow(); endingScreen(); return; }
    campScreen();
  } });
}
function endingScreen() {
  const n = CHAPTERS.filter((c) => camp.cleared[c.id]).length;
  show(`<div class="title"><canvas id="endCv"></canvas><div class="series">케모미미</div><h1>별의 기사단 <em>완결</em></h1>
    <p class="lead">${{ easy: '쉬움', normal: '보통', hard: '어려움' }[camp.diff]} · ${camp.mode === 'classic' ? '고전' : '기본'} 모드<br>전투 ${camp.battles}번 · ${camp.turns}턴 · 쓰러뜨린 적 ${camp.kills}</p></div>
    <div class="btns col"><button type="button" class="btn block" data-syasi-share data-record="${n}장 완결">📤 결과 공유</button><button type="button" class="btn primary block" data-act="go">진영으로 (외전·연습 전투)</button></div>`, 'narrow');
  paint($('endCv'), 300, 150, (c) => {
    const ids = K.alive(camp).slice(0, 10);
    ids.forEach((id, k) => drawChibi(c, FRIENDS[id].ch, 30 + k * (240 / Math.max(1, ids.length - 1)), 120 + (k % 2) * 14, 56, { happy: true, t: k }));
    drawBaku(c, 150, 70, 40, 0, { baby: true });
  });
  bind({ go: campScreen });
}

// ───────── 진영 ─────────
window.__ktMusic = () => mode !== 'title';
function campScreen() {
  mode = 'camp'; showHud(false);
  if (camp.battle) { resumeBattle(); return; }
  const nx = K.nextChapter(camp), sides = K.sidesOpen(camp);
  const sup = K.supportList(camp).filter((s) => s.rank > s.seen).length;
  const pro = K.alive(camp).filter((id) => K.canPromote(camp, id)).length;
  show(`<div class="camp-top"><canvas id="campCv"></canvas><div class="grow"><h2>${nx ? `제 ${CHAPTERS.indexOf(nx) + 1}장 · ${esc(nx.n)}` : '모든 이야기를 끝냈어요!'}</h2><p>${{ easy: '쉬움', normal: '보통', hard: '어려움' }[camp.diff]} · ${camp.mode === 'classic' ? '고전' : '기본'} · 친구 ${K.alive(camp).length}명</p></div><span class="coins">${camp.gold}G</span></div>
    <div class="campgrid">
      ${nx ? `<button type="button" class="btn primary" data-act="go">출격<small>다음 장으로</small></button>` : `<button type="button" class="btn primary" data-act="ending">엔딩 다시 보기<small>별의 기사단</small></button>`}
      ${sides.map((s) => `<button type="button" class="btn gold" data-act="side" data-id="${s.id}">외전<small>${esc(s.n)}</small></button>`).join('')}
      <button type="button" class="btn" data-act="sk">연습 전투<small>경험치·금화 모으기</small></button>
      <button type="button" class="btn" data-act="units">부대${pro ? ' ★' : ''}<small>능력치·가방·전직</small></button>
      <button type="button" class="btn" data-act="shop">상점<small>무기·물약</small></button>
      <button type="button" class="btn" data-act="convoy">창고<small>${camp.convoy.length}개</small></button>
      <button type="button" class="btn" data-act="sup">지원 대화${sup ? ` (${sup})` : ''}<small>친구 사이</small></button>
      <button type="button" class="btn" data-act="rec">기록<small>지난 장 이야기</small></button>
      <button type="button" class="btn" data-act="help">도움말<small>규칙</small></button>
      <button type="button" class="btn" data-act="opts">설정<small>속도</small></button>
      <button type="button" class="btn" data-act="title">처음 화면<small>저장됨</small></button>
    </div>`, 'wide');
  paint($('campCv'), 64, 64, (c) => drawBust(c, FRIENDS.miyu.ch, 32, 46, 58, { happy: true }));
  bind({
    go: async () => { const c0 = nx; hide(); await talk(STORY[c0.id + '_pre']); deployScreen(c0.id); },
    side: async (el) => { const s = ALL[el.dataset.id]; hide(); await talk(STORY[s.id + '_pre']); deployScreen(s.id); },
    sk: () => { K.makeSkirmish(camp); saveNow(); deployScreen('sk'); },
    ending: async () => { hide(); await talk(STORY.ending); endingScreen(); },
    units: () => unitList(),
    shop: () => shopScreen('buy'),
    convoy: () => convoyScreen(),
    sup: () => supportScreen(),
    rec: () => recordScreen(),
    help: () => helpScreen(campScreen),
    opts: () => optScreen(campScreen),
    title: () => { saveNow(); titleScreen(); }
  });
}
// 출격 준비
function deployScreen(chId, picked) {
  const c0 = chId === 'sk' ? camp.skCh : ALL[chId];
  const newbies = (c0.newcomers || []).map((n) => n.id).filter((id) => !camp.joined.includes(id));
  for (const id of newbies) K.join(camp, id);
  const must = K.forced(camp, c0).filter((id) => camp.joined.includes(id));
  let dep = picked || K.defaultDeploy(camp, c0);
  const pool = K.alive(camp);
  const goalT = GOAL_N[c0.goal.type].replace('{}', c0.goal.turns || '');
  const foes = (c0.enemies || []).length;
  const avgLv = foes ? Math.round(c0.enemies.reduce((s, e) => s + e[1], 0) / foes) + (G.DIFF[camp.diff] || 0) : 0;
  show(`<div class="head"><h2>출격 준비</h2><button type="button" class="x" data-act="back" aria-label="닫기">✕</button></div>
    <p class="lead" style="margin-bottom:8px"><b style="color:var(--text)">${esc(c0.n)}</b> · 목표: ${esc(goalT)}<br>적 ${foes}${avgLv ? ` · 적 레벨 약 ${avgLv}` : ''} · 나갈 친구 <b style="color:var(--gold)">${dep.length}/${c0.deploy}</b></p>
    <div class="units">${pool.map((id) => { const r = camp.roster[id], on = dep.includes(id), lock = must.includes(id); return `<button type="button" class="ucard ${on ? 'on' : ''} ${lock ? 'lock' : ''}" data-act="t" data-id="${id}"><canvas data-b="${id}"></canvas><div style="min-width:0"><b>${esc(FRIENDS[id].n)}${lock ? ' <span class="tagp">꼭</span>' : ''}</b><span>${esc(CLASSES[r.cls].n)} Lv ${r.lv}</span><span>${esc(r.items.map((s) => ITEMS[s.id].n).slice(0, 2).join(', '))}</span></div></button>`; }).join('')}</div>
    <div class="btns two" style="margin-top:12px"><button type="button" class="btn" data-act="prep">부대·가방</button><button type="button" class="btn primary" data-act="go">출격!</button></div>`, 'wide');
  document.querySelectorAll('canvas[data-b]').forEach((c) => paint(c, 40, 40, (x) => drawBust(x, FRIENDS[c.dataset.b].ch, 20, 29, 36, {})));
  bind({
    back: campScreen,
    t: (el) => {
      const id = el.dataset.id;
      if (must.includes(id)) { toast('이번 장에는 꼭 나가야 해요'); return; }
      if (dep.includes(id)) dep = dep.filter((d) => d !== id);
      else if (dep.length < c0.deploy) dep.push(id);
      else { toast(`최대 ${c0.deploy}명까지 나갈 수 있어요`); return; }
      sfx.click(); deployScreen(chId, dep);
    },
    prep: () => unitList(() => deployScreen(chId, dep)),
    go: () => { saveNow(); beginBattle(chId, dep); }
  });
}
// 부대
function statsOf(src, live) {
  // 기록(rec) 또는 전투 유닛을 같은 모양으로
  return live ? { id: src.id, cls: src.cls, lv: src.lv, exp: src.exp, st: src.st, hp: src.hp, items: src.items, live: src } : Object.assign({ hp: src.st.hp }, src);
}
function unitList(back) {
  back = back || campScreen;
  const ids = K.alive(camp);
  show(`<div class="head"><h2>부대 <span class="coins" style="font-size:13px">${camp.gold}G</span></h2><button type="button" class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="units">${ids.map((id) => { const r = camp.roster[id]; return `<button type="button" class="ucard" data-act="u" data-id="${id}"><canvas data-b="${id}"></canvas><div style="min-width:0"><b>${esc(FRIENDS[id].n)}${K.canPromote(camp, id) ? ' <span class="tagp">★전직</span>' : ''}</b><span>${esc(CLASSES[r.cls].n)} Lv ${r.lv}</span><span>EXP ${r.exp}</span></div></button>`; }).join('')}</div>
    ${camp.fallen.length ? `<p class="muted" style="font-size:12px">떠난 친구: ${camp.fallen.map((id) => esc(FRIENDS[id].n)).join(', ')}</p>` : ''}`, 'wide');
  document.querySelectorAll('canvas[data-b]').forEach((c) => paint(c, 40, 40, (x) => drawBust(x, FRIENDS[c.dataset.b].ch, 20, 29, 36, {})));
  bind({ back, u: (el) => unitDetail(statsOf(Object.assign({ id: el.dataset.id }, camp.roster[el.dataset.id])), () => unitList(back), el.dataset.id) });
}
function unitDetail(r, back, campId) {
  const cl = CLASSES[r.cls], F = FRIENDS[r.id];
  const live = r.live;
  const capFor = (s) => G.capOf({ cls: r.cls }, s);
  const grid = ['hp', ...STATS.filter((s) => s !== 'hp')].map((s) => { const v = r.st[s], cap = capFor(s); return `<div><span>${STAT_N[s]}</span><b class="${v >= cap ? 'max' : ''}">${s === 'hp' && live ? r.hp + '/' : ''}${v}</b></div>`; }).join('') + `<div><span>${STAT_N.mov}</span><b>${cl.mov + (r.st.mov || 0)}</b></div>`;
  const sk = cl.skill && SKILLS[cl.skill];
  const fsk = F && F.skill && SKILLS[F.skill];
  const items = r.items.map((s, k) => {
    const it = ITEMS[s.id];
    const canEq = isWeapon(it) && k > 0 && G.canUse({ cls: r.cls, id: r.id, st: r.st, items: r.items }, it);
    const canUse = campId && it.use === 'boost';
    return `<li class="${k === 0 && isWeapon(it) ? 'eq' : ''}"><canvas data-i="${s.id}"></canvas><div class="grow"><b>${esc(it.n)}</b><span class="sub">${itemSub(it, s)}</span></div>
      ${campId && canEq ? `<button type="button" class="btn small" data-act="eq" data-k="${k}">장비</button>` : ''}${canUse ? `<button type="button" class="btn small primary" data-act="use" data-k="${k}">사용</button>` : ''}${campId ? `<button type="button" class="btn small" data-act="send" data-k="${k}">창고로</button>` : ''}</li>`;
  }).join('');
  const pro = campId && K.canPromote(camp, campId);
  const seal = campId && K.sealSource(camp, campId);
  const up = cl.up && CLASSES[cl.up];
  show(`<div class="camp-top"><canvas id="udCv"></canvas><div class="grow"><h2>${esc(F ? F.n : G.name(r))}</h2><p>${esc(cl.n)} Lv ${r.lv} · EXP ${r.exp}/100</p><p>${esc(cl.w.map((w) => WTYPE_N[w]).join(' · '))}</p></div><button type="button" class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="stgrid">${grid}</div>
    ${sk ? `<p style="font-size:13px;margin:4px 0"><b style="color:var(--pink)">${esc(sk.n)}</b> <span class="muted">${esc(sk.d)}</span></p>` : ''}
    ${fsk && fsk !== sk ? `<p style="font-size:13px;margin:4px 0"><b style="color:var(--pink)">${esc(fsk.n)}</b> <span class="muted">${esc(fsk.d)}</span></p>` : ''}
    <h3 class="sec">가방 (${r.items.length}/5)</h3><ul class="items">${items || '<li class="muted">비어 있어요</li>'}</ul>
    ${campId ? `<div class="btns"><button type="button" class="btn small" data-act="take" ${r.items.length >= 5 || !camp.convoy.length ? 'disabled' : ''}>창고에서 꺼내기</button></div>` : ''}
    ${campId && up ? `<h3 class="sec">전직: ${esc(up.n)}</h3><p class="muted" style="font-size:13px;margin:0 0 8px">${esc(up.desc || '')} ${Object.entries(up.pro || {}).map(([s, v]) => STAT_N[s] + '+' + v).join(' · ')}<br>Lv 10 이상 + 별의 증표 1개 ${r.lv < 10 ? '(레벨이 모자라요)' : !seal ? '(증표가 없어요)' : ''}</p><button type="button" class="btn gold block" data-act="pro" ${pro && seal ? '' : 'disabled'}>전직하기</button>` : ''}`, 'narrow');
  paint($('udCv'), 72, 72, (c) => drawBust(c, F ? F.ch : unitPalette(r), 36, 52, 66, {}));
  paintIcons();
  const rec = campId && camp.roster[campId];
  const again = () => unitDetail(statsOf(Object.assign({ id: campId }, camp.roster[campId])), back, campId);
  bind({
    back,
    eq: (el) => { const [s] = rec.items.splice(+el.dataset.k, 1); rec.items.unshift(s); saveNow(); again(); },
    use: (el) => { const k = +el.dataset.k, s = rec.items[k], it = ITEMS[s.id]; G.boost(rec, it); if (--s.n <= 0) rec.items.splice(k, 1); sfx.up(); toast(`${STAT_N[it.st]} +${it.amt}`); saveNow(); again(); },
    send: (el) => { const [s] = rec.items.splice(+el.dataset.k, 1); camp.convoy.push(s); saveNow(); again(); },
    take: () => convoyScreen({ to: campId, back: again }),
    pro: () => {
      if (!K.promote(camp, campId)) return;
      sfx.win(); saveNow();
      const nr = camp.roster[campId];
      show(`<div class="lvup"><canvas id="proCv"></canvas><h2 style="margin:6px 0 2px">전직!</h2><p class="muted" style="margin:0 0 10px">${esc(josa(`${FRIENDS[campId].n}[이/가] ${CLASSES[nr.cls].n}[이/가] 되었어요!`))}</p><button type="button" class="btn primary block" data-act="ok">좋아요</button></div>`, 'narrow');
      paint($('proCv'), 100, 100, (c) => { star(c, 50, 50, 46, 'rgba(255,210,122,.35)'); drawBust(c, FRIENDS[campId].ch, 50, 72, 90, { happy: true }); });
      bind({ ok: again });
    }
  });
}
// 창고
function convoyScreen(o = {}) {
  const back = o.back || campScreen;
  const rows = camp.convoy.map((s, k) => { const it = ITEMS[s.id]; return `<li><canvas data-i="${s.id}"></canvas><div class="grow"><b>${esc(it.n)}</b><span class="sub">${itemSub(it, s)}</span></div><button type="button" class="btn small ${o.to ? 'primary' : ''}" data-act="give" data-k="${k}">${o.to ? '꺼내기' : '주기'}</button></li>`; }).join('');
  show(`<div class="head"><h2>창고${o.to ? ' → ' + esc(FRIENDS[o.to].n) : ''}</h2><button type="button" class="x" data-act="back" aria-label="닫기">✕</button></div><ul class="items">${rows || '<li class="muted">비어 있어요</li>'}</ul>`, 'narrow');
  paintIcons();
  bind({
    back,
    give: (el) => {
      const k = +el.dataset.k;
      if (o.to) { const r = camp.roster[o.to]; if (r.items.length >= 5) { toast('가방이 꽉 찼어요'); return; } r.items.push(camp.convoy.splice(k, 1)[0]); saveNow(); back(); return; }
      pickUnit('누구에게 줄까요?', (id) => { const r = camp.roster[id]; if (r.items.length >= 5) { toast('가방이 꽉 찼어요'); return false; } r.items.push(camp.convoy.splice(k, 1)[0]); saveNow(); toast(`${FRIENDS[id].n}에게 줬어요`); return true; }, () => convoyScreen(o));
    }
  });
}
function pickUnit(title, fn, back) {
  const ids = K.alive(camp);
  show(`<div class="head"><h2>${esc(title)}</h2><button type="button" class="x" data-act="back" aria-label="닫기">✕</button></div><div class="units">${ids.map((id) => `<button type="button" class="ucard ${camp.roster[id].items.length >= 5 ? 'off' : ''}" data-act="p" data-id="${id}"><canvas data-b="${id}"></canvas><div><b>${esc(FRIENDS[id].n)}</b><span>가방 ${camp.roster[id].items.length}/5</span></div></button>`).join('')}</div>`, 'wide');
  document.querySelectorAll('canvas[data-b]').forEach((c) => paint(c, 40, 40, (x) => drawBust(x, FRIENDS[c.dataset.b].ch, 20, 29, 36, {})));
  bind({ back, p: (el) => { if (fn(el.dataset.id) !== false) back(); } });
}
// 상점
function shopScreen(tab) {
  let rows = '';
  if (tab === 'buy') rows = K.shopList(camp).map((id) => { const it = ITEMS[id]; return `<li><canvas data-i="${id}"></canvas><div class="grow"><b>${esc(it.n)}</b><span class="sub">${itemSub(it, { n: it.n0 })}</span></div><button type="button" class="btn small primary" data-act="buy" data-id="${id}" ${camp.gold < it.price ? 'disabled' : ''}>${it.price}G</button></li>`; }).join('');
  else rows = camp.convoy.map((s, k) => { const it = ITEMS[s.id], p = K.sellPrice(s); return `<li><canvas data-i="${s.id}"></canvas><div class="grow"><b>${esc(it.n)}</b><span class="sub">${itemSub(it, s)}</span></div><button type="button" class="btn small" data-act="sell" data-k="${k}" ${p <= 0 || it.own ? 'disabled' : ''}>${p}G</button></li>`; }).join('') || '<li class="muted">창고가 비어 있어요. 친구 가방의 물건은 먼저 창고로 보내요.</li>';
  show(`<div class="head"><h2>상점 <span class="coins" style="font-size:14px">${camp.gold}G</span></h2><button type="button" class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="tabs"><button type="button" class="tab" data-act="tb" data-t="buy" aria-pressed="${tab === 'buy'}">사기</button><button type="button" class="tab" data-act="tb" data-t="sell" aria-pressed="${tab === 'sell'}">팔기 (창고)</button></div>
    <p class="muted" style="font-size:12px;margin:0 0 6px">산 물건은 창고로 가요. 장이 나아갈수록 좋은 물건이 들어와요.</p>
    <ul class="items">${rows}</ul>`, 'narrow');
  paintIcons();
  const keep = $('screenBox').scrollTop;
  bind({
    back: campScreen,
    tb: (el) => shopScreen(el.dataset.t),
    buy: (el) => { const sc = $('screenBox').scrollTop; if (K.buy(camp, el.dataset.id)) { sfx.coin(); saveNow(); shopScreen('buy'); $('screenBox').scrollTop = sc; } },
    sell: (el) => { const sc = $('screenBox').scrollTop; const k = +el.dataset.k; camp.gold += K.sellPrice(camp.convoy[k]); camp.convoy.splice(k, 1); sfx.coin(); saveNow(); shopScreen('sell'); $('screenBox').scrollTop = sc; }
  });
}
// 지원
function supportScreen() {
  const list = K.supportList(camp);
  const rows = list.map((s) => `<li><span class="rk">${RANK_N[s.rank] || '-'}</span><div class="grow"><b>${esc(FRIENDS[s.a].n)} & ${esc(FRIENDS[s.b].n)}</b><span class="sub">${s.rank >= 3 && s.seen >= 3 ? '최고 사이!' : `다음 단계까지 ${Math.max(0, SUPPORT_RANK[Math.min(3, s.rank + 1)] - s.pts)}점`}</span></div>${s.rank > s.seen ? `<button type="button" class="btn small primary" data-act="see" data-k="${s.k}">대화 보기</button>` : s.seen ? `<button type="button" class="btn small" data-act="re" data-k="${s.k}">다시 보기</button>` : ''}</li>`).join('');
  show(`<div class="head"><h2>지원 대화</h2><button type="button" class="x" data-act="back" aria-label="닫기">✕</button></div>
    <p class="muted" style="font-size:12px;margin:0 0 8px">전투에서 턴이 끝날 때 바로 옆에 있으면 사이가 깊어져요. 대화를 보면 C·B·A 단계가 올라가고, 2칸 안에 있을 때 명중·회피·치명이 올라요.</p>
    <ul class="list supl">${rows || '<li class="muted">아직 친구가 적어요</li>'}</ul>`, 'narrow');
  bind({
    back: campScreen,
    see: async (el) => { const k = el.dataset.k, n = camp.supSeen[k] || 0; hide(); await talk(SUPPORT[k] && SUPPORT[k][n]); camp.supSeen[k] = n + 1; sfx.up(); saveNow(); supportScreen(); },
    re: (el) => {
      const k = el.dataset.k, n = camp.supSeen[k] || 0;
      show(`<div class="head"><h2>다시 보기</h2><button type="button" class="x" data-act="back" aria-label="닫기">✕</button></div><div class="btns col">${[0, 1, 2].slice(0, n).map((r) => `<button type="button" class="btn block" data-act="r" data-r="${r}">${RANK_N[r + 1]} 대화</button>`).join('')}</div>`, 'narrow');
      bind({ back: supportScreen, r: async (bt) => { hide(); await talk(SUPPORT[k][+bt.dataset.r]); supportScreen(); } });
    }
  });
}
// 기록·지난 이야기
function recordScreen() {
  const done = [...CHAPTERS, ...SIDES].filter((c) => camp.cleared[c.id]);
  const ids = K.alive(camp).slice().sort((a, c) => (camp.roster[c].kills || 0) - (camp.roster[a].kills || 0));
  show(`<div class="head"><h2>기록</h2><button type="button" class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="stats"><div><b>${camp.battles}</b><span>전투</span></div><div><b>${camp.turns}</b><span>턴</span></div><div><b>${camp.kills}</b><span>쓰러뜨린 적</span></div></div>
    <h3 class="sec">친구별</h3><ul class="list">${ids.map((id) => `<li><div class="grow"><b>${esc(FRIENDS[id].n)}</b><span class="sub">${esc(CLASSES[camp.roster[id].cls].n)} Lv ${camp.roster[id].lv} · 전투 ${camp.roster[id].battles || 0}번</span></div><span>${camp.roster[id].kills || 0}승</span></li>`).join('')}</ul>
    <h3 class="sec">지난 이야기</h3><div class="btns">${done.map((c) => `<button type="button" class="btn small" data-act="st" data-id="${c.id}">${esc(c.n)}</button>`).join('') || '<span class="muted">아직 없어요</span>'}</div>`, 'narrow');
  bind({ back: campScreen, st: async (el) => { hide(); await talk([...(STORY[el.dataset.id + '_pre'] || []), ...(STORY[el.dataset.id + '_post'] || [])]); recordScreen(); } });
}
function helpScreen(back) {
  show(`<div class="head"><h2>도움말</h2><button type="button" class="x" data-act="back" aria-label="닫기">✕</button></div>
  <div class="help">
    <h3>움직이기</h3><p>친구를 누르면 갈 수 있는 칸(파랑)과 닿는 칸(빨강)이 보여요. 칸을 누르면 가고, 할 일을 골라요. 빨간 칸의 적을 바로 누르면 알아서 다가가 공격 준비를 해요. 화면을 끌면 지도가 움직이고, 두 손가락이나 휠로 크기를 바꿔요.</p>
    <h3>무기 상성</h3><p>검은 도끼에, 도끼는 창에, 창은 검에 강해요 (명중 +15, 피해 +1). 활은 날짐승에, 빛 마법과 별빛 무기는 악몽 몬스터에 특효(위력 세 배)예요. 마법은 마방으로 막아요.</p>
    <h3>두 번 공격</h3><p>속도가 상대보다 4 이상 빠르면 두 번 공격해요. 무거운 무기는 속도를 깎아요.</p>
    <h3>지형</h3><p>숲·요새·기둥 위에서는 덜 맞고, 요새·마을에서는 턴마다 HP가 차요. 날개 기사는 지형 효과를 못 받지만 어디든 날아가요.</p>
    <h3>목표와 패배</h3><p>장마다 목표가 달라요. 미유가 쓰러지면 져요. 기본 모드에서는 쓰러진 친구가 다음 전투에 돌아오고, 고전 모드에서는 떠나요.</p>
    <h3>턴 되돌리기</h3><p>메뉴(≡)에서 이번 턴을 처음부터 다시 할 수 있어요. 쉬움은 무제한, 보통은 전투마다 3번, 어려움은 1번.</p>
    <h3>레벨·전직</h3><p>경험치 100마다 레벨이 올라요. Lv 10이 넘으면 별의 증표로 전직해서 더 강해지고, 새 무기를 쓸 수 있어요.</p>
    <h3>지원</h3><p>턴이 끝날 때 옆에 붙어 있던 친구들은 사이가 깊어져요. 진영에서 대화를 보면 서로 2칸 안에 있을 때 더 잘 싸워요.</p>
    <h3>그 밖</h3><p>마을에 들르면 선물을 받아요 (도둑보다 먼저!). 잠긴 문과 상자는 열쇠나 모모가 열어요. ⚠ 버튼은 적이 닿는 칸 전체를, 적을 누르면 그 적의 범위를 보여 줘요. 컴퓨터는 E 턴 끝, D 위험 범위, Esc 취소.</p>
  </div>`, 'narrow');
  bind({ back });
}

// ───────── 처음 화면 ─────────
function slotInfo(n) { return load(SLOT_KEY(n), null); }
function lastSlot() { let best = null; for (const n of [1, 2, 3]) { const c = slotInfo(n); if (c && (!best || c.at > best.c.at)) best = { n, c }; } return best; }
function titleScreen() {
  mode = 'title'; showHud(false);
  const last = lastSlot();
  show(`<div class="title"><canvas id="logo"></canvas><div class="series">케모미미</div><h1>별의 <em>기사단</em></h1>
    <p class="lead">꿈먹는 왕이 띄운 검은 달. 잠에서 깨지 않는 골짜기를 구하러,<br>견습 기사 미유와 친구들이 길을 나서요.</p></div>
    <div class="btns col">
      ${last ? `<button type="button" class="btn primary block" data-act="cont">이어하기 <span style="font-weight:600;font-size:13px;opacity:.85">· ${esc(slotLabel(last.c))}</span></button>` : ''}
      <button type="button" class="btn ${last ? '' : 'primary'} block" data-act="new">새로 시작</button>
      ${last ? `<button type="button" class="btn block" data-act="load">불러오기</button>` : ''}
      <button type="button" class="btn block" data-act="help">도움말</button>
    </div>`, 'narrow');
  paint($('logo'), 300, 160, (c) => {
    for (let k = 0; k < 30; k++) { c.fillStyle = `rgba(255,255,255,${0.3 + (k % 5) / 8})`; c.fillRect((k * 71) % 300, (k * 37) % 90, 2, 2); }
    c.fillStyle = '#2a1a3a'; c.beginPath(); c.arc(240, 40, 26, 0, Math.PI * 2); c.fill(); c.strokeStyle = 'rgba(180,90,220,.6)'; c.lineWidth = 4; c.stroke();
    drawChibi(c, FRIENDS.koko.ch, 80, 150, 70, { t: 0.5 });
    drawChibi(c, FRIENDS.ru.ch, 220, 150, 70, { t: 1, flip: true });
    drawChibi(c, FRIENDS.miyu.ch, 150, 156, 88, { happy: true, arms: 'up' });
    drawWeapon(c, 'sword', 178, 88, 34, false, ITEMS.starsword);
    star(c, 150, 30, 12, '#ffd27a');
  });
  bind({
    cont: () => openSlot(last.n),
    new: () => slotScreen('new'),
    load: () => slotScreen('load'),
    help: () => helpScreen(titleScreen)
  });
}
function slotLabel(c) {
  const nx = CHAPTERS[c.next];
  return (nx ? `제 ${c.next + 1}장 ${nx.n}` : '완결') + (c.battle ? ' (전투 중)' : '');
}
function slotScreen(kind) {
  const rows = [1, 2, 3].map((n) => { const c = slotInfo(n); return `<button type="button" class="tile slot" data-act="s" data-n="${n}" ${kind === 'load' && !c ? 'disabled' : ''}><b>저장 ${n}</b><div class="chap">${c ? esc(slotLabel(c)) + ' · ' + { easy: '쉬움', normal: '보통', hard: '어려움' }[c.diff] + (c.mode === 'classic' ? ' · 고전' : '') : '비어 있음'}</div></button>`; }).join('');
  show(`<div class="head"><h2>${kind === 'new' ? '어디에 저장할까요?' : '불러오기'}</h2><button type="button" class="x" data-act="back" aria-label="닫기">✕</button></div><div class="btns col">${rows}</div>`, 'narrow');
  bind({
    back: titleScreen,
    s: (el) => {
      const n = +el.dataset.n;
      if (kind === 'load') { openSlot(n); return; }
      if (slotInfo(n)) confirmBox(`저장 ${n}의 모험을 지우고 새로 시작할까요?`, () => diffScreen(n), () => slotScreen(kind));
      else diffScreen(n);
    }
  });
}
function diffScreen(n, sel0 = { diff: 'normal', mode: 'casual' }) {
  const t = (k, v, name, d) => `<button type="button" class="tile ${sel0[k] === v ? 'on' : ''}" data-act="p" data-k="${k}" data-v="${v}"><b>${name}</b><span>${d}</span></button>`;
  show(`<div class="head"><h2>새 모험</h2><button type="button" class="x" data-act="back" aria-label="닫기">✕</button></div>
    <h3 class="sec" style="margin-top:0">난이도</h3><div class="grid diffs">${t('diff', 'easy', '쉬움', '적이 약하고 경험치를 더 받아요. 되돌리기 무제한')}${t('diff', 'normal', '보통', '알맞은 긴장감. 되돌리기 3번')}${t('diff', 'hard', '어려움', '적이 3레벨 높아요. 되돌리기 1번')}</div>
    <h3 class="sec">모드</h3><div class="grid diffs">${t('mode', 'casual', '기본', '쓰러진 친구는 다음 전투에 돌아와요')}${t('mode', 'classic', '고전', '쓰러진 친구는 부대를 떠나요 (미유 빼고)')}</div>
    <button type="button" class="btn primary block" data-act="go" style="margin-top:14px">시작하기</button>`, 'narrow');
  bind({
    back: () => slotScreen('new'),
    p: (el) => { sel0[el.dataset.k] = el.dataset.v; sfx.click(); diffScreen(n, sel0); },
    go: async () => { slot = n; camp = K.newCampaign(sel0.diff, sel0.mode); saveNow(); hide(); mode = 'camp'; await talk(INTRO); await talk(STORY.c1_pre); deployScreen('c1'); }
  });
}
function openSlot(n) {
  const c = slotInfo(n);
  if (!c) return;
  slot = n; camp = c;
  mode = 'camp';
  campScreen();
}

// 나가기 전 확인 (전투 중)
window.syasiLeaveGuard = () => (mode === 'battle' && b && !b.result ? '전투는 이번 턴 처음부터 이어서 할 수 있어요. 나갈까요?' : null);
// 화면을 누르고 있으면 연출 빠르게
cv.addEventListener('pointerdown', () => { if (busy) skipping = true; });
addEventListener('pointerup', () => { setTimeout(() => { if (!busy) skipping = false; }, 50); });
$('talk').addEventListener('click', () => talkNext());
titleScreen();
// 검사용
window.__kt = { get b() { return b; }, get camp() { return camp; }, get ui() { return ui; }, get busy() { return busy || talking; }, tap: (x, y) => tap([x, y]), stops: () => [...(stopSet || [])], acts: () => [...document.querySelectorAll("#act [data-a]")].map((e) => e.dataset.a), act: (a) => doAction(a), confirm: () => confirmTarget(), end: () => { const why = !b ? 'nob' : busy ? 'busy' : b.phase !== 'p' ? 'phase' : b.result ? 'result' : talking ? 'talking' : 'ok'; endTurn(); return why; }, rewind: () => rewind(), campScreen: () => campScreen(), deploy: (id) => deployScreen(id), K, G };
