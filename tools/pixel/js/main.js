// 케모미미 도트 그림판: 화면·입력
import * as M from './model.js';
import * as O from './ops.js';
import { Editor } from './editor.js';
import { Store } from './store.js';
import { encode, decode, LIMIT } from './codec.js';
import { decodeGif } from './gif.js';
import * as IO from './io.js';
import { SAMPLES, sampleDoc } from './samples.js';
import { ICON } from './icons.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = (m) => window.Syasi ? Syasi.toast(m) : console.log(m);
const fmtN = (n) => n.toLocaleString('ko-KR');

// ── 상태 ──
const store = new Store();
const idx = store.index();
const opt = Object.assign({
  grid: true, onion: false, tab: 'layers', scale: 8, bg: 'none', bgc: '#ffffff', cols: 0,
  tool: 'pen', size: 1, fillMode: 'c4', shapeFill: false, recent: [],
}, idx.opt);
idx.opt = opt;
let docId = null;
const ed = new Editor(M.newDoc());
ed.tool = opt.tool; ed.size = opt.size; ed.fillMode = opt.fillMode; ed.shapeFill = opt.shapeFill;
ed.recent = (opt.recent || []).filter((v) => typeof v === 'number');
let lastColor = ed.color;
const doc = () => ed.doc;

const TOOL_INFO = {
  pen: ['펜', 'B'], eraser: ['지우개', 'E'], fill: ['채우기', 'G'], line: ['선', 'L'],
  rect: ['네모', 'U'], ellipse: ['원', 'O'], picker: ['스포이드', 'I'], select: ['선택', 'M'], hand: ['손 (화면 옮기기)', 'H'],
};

// ── 그림판 화면 ──
const stage = $('stage'), cv = $('cv'), ctx = cv.getContext('2d');
const view = { z: 8, ox: 0, oy: 0, W: 0, H: 0, dpr: 1, hover: null };
const oc = document.createElement('canvas'), octx = oc.getContext('2d');
let needDraw = false, antsTimer = 0;

function resize() {
  const r = stage.getBoundingClientRect();
  view.dpr = Math.min(3, window.devicePixelRatio || 1);
  const W = Math.round(r.width), H = Math.round(r.height);
  if (W === view.W && H === view.H && cv.width === Math.round(W * view.dpr)) return;
  const first = !view.W;
  // 가운데를 유지
  if (!first) { view.ox += (W - view.W) / 2; view.oy += (H - view.H) / 2; }
  view.W = W; view.H = H;
  cv.width = Math.round(W * view.dpr); cv.height = Math.round(H * view.dpr);
  if (first) fit(); else draw();
}
function fit() {
  const d = doc();
  const z = Math.min((view.W - 24) / d.w, (view.H - 56) / d.h);
  view.z = z >= 2 ? Math.floor(z) : Math.max(0.5, Math.floor(z * 4) / 4);
  view.ox = Math.round((view.W - d.w * view.z) / 2);
  view.oy = Math.round((view.H - 44 - d.h * view.z) / 2);
  draw(); zoomLabel();
}
function zoomAt(nz, sx, sy) {
  nz = Math.max(0.5, Math.min(96, nz));
  const cx = (sx - view.ox) / view.z, cy = (sy - view.oy) / view.z;
  view.z = nz; view.ox = sx - cx * nz; view.oy = sy - cy * nz;
  draw(); zoomLabel();
}
function zoomStep(dir, sx = view.W / 2, sy = view.H / 2) {
  const z = view.z;
  let nz = dir > 0 ? (z < 1 ? z * 2 : z < 4 ? Math.floor(z) + 1 : Math.round(z * 1.25)) : (z <= 1 ? z / 2 : z <= 4 ? Math.ceil(z) - 1 : Math.round(z / 1.25));
  zoomAt(nz, sx, sy);
}
function zoomLabel() { $('zFit').textContent = Math.round(view.z * 100) + '%'; }

function draw() { if (!needDraw) { needDraw = true; requestAnimationFrame(render); } }

let checkerPat = null, checkerTheme = '';
function checker() {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  const key = (dark ? 'd' : 'l') + view.dpr;
  if (checkerPat && checkerTheme === key) return checkerPat;
  const s = Math.round(8 * view.dpr), c = document.createElement('canvas');
  c.width = c.height = s * 2;
  const x = c.getContext('2d');
  x.fillStyle = dark ? '#3b3259' : '#ffffff'; x.fillRect(0, 0, s * 2, s * 2);
  x.fillStyle = dark ? '#2f2749' : '#e6e0f2'; x.fillRect(0, 0, s, s); x.fillRect(s, s, s, s);
  checkerPat = ctx.createPattern(c, 'repeat'); checkerTheme = key;
  return checkerPat;
}

// 지금 프레임 그림 (도형 미리 보기·떠 있는 조각 포함)
function viewRGBA(f) {
  const d = doc();
  let override = null;
  const fl = ed.float;
  if (f === ed.f && (ed.preview || (fl && fl.f === f))) {
    const l = fl ? fl.l : ed.l;
    const base = d.cels[f][l];
    const c = base ? base.slice() : M.blank(d);
    if (fl) O.stamp(c, d.w, d.h, fl, fl.x, fl.y);
    if (ed.preview && ed.stroke) {
      const sz = ed.stroke.t === 'line' ? ed.size : 1;
      for (const [x, y] of ed.preview) O.brush(c, d.w, d.h, x, y, ed.stroke.v, sz);
    }
    override = { l, cel: c };
  }
  return M.composite(d, f, { override });
}
let imgData = null;
function blit(rgba, alpha) {
  const d = doc();
  if (oc.width !== d.w || oc.height !== d.h) { oc.width = d.w; oc.height = d.h; imgData = null; }
  if (!imgData) imgData = octx.createImageData(d.w, d.h);
  imgData.data.set(rgba);
  octx.putImageData(imgData, 0, 0);
  ctx.globalAlpha = alpha;
  ctx.drawImage(oc, 0, 0, d.w, d.h, view.ox * view.dpr, view.oy * view.dpr, d.w * view.z * view.dpr, d.h * view.z * view.dpr);
  ctx.globalAlpha = 1;
}

function render() {
  needDraw = false;
  const d = doc(), r = view.dpr, z = view.z * r, X = view.ox * r, Y = view.oy * r, W = d.w * z, H = d.h * z;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.imageSmoothingEnabled = false;
  // 바둑판 (투명)
  ctx.save();
  ctx.translate(X, Y);
  ctx.fillStyle = checker();
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  // 양파 껍질
  if (opt.onion && d.frames.length > 1 && !playing) {
    if (ed.f > 0) blit(M.composite(d, ed.f - 1), 0.28);
    if (ed.f < d.frames.length - 1) blit(M.composite(d, ed.f + 1), 0.14);
  }
  blit(viewRGBA(playing ? playF : ed.f), 1);
  // 격자
  if (opt.grid && z >= 6) {
    ctx.beginPath();
    for (let x = 1; x < d.w; x++) { const px = Math.round(X + x * z) + 0.5; ctx.moveTo(px, Y); ctx.lineTo(px, Y + H); }
    for (let y = 1; y < d.h; y++) { const py = Math.round(Y + y * z) + 0.5; ctx.moveTo(X, py); ctx.lineTo(X + W, py); }
    ctx.strokeStyle = 'rgba(120, 110, 160, .28)'; ctx.lineWidth = 1; ctx.stroke();
    if (d.w >= 16 || d.h >= 16) {
      ctx.beginPath();
      for (let x = 8; x < d.w; x += 8) { const px = Math.round(X + x * z) + 0.5; ctx.moveTo(px, Y); ctx.lineTo(px, Y + H); }
      for (let y = 8; y < d.h; y += 8) { const py = Math.round(Y + y * z) + 0.5; ctx.moveTo(X, py); ctx.lineTo(X + W, py); }
      ctx.strokeStyle = 'rgba(120, 110, 160, .55)'; ctx.stroke();
    }
  }
  // 테두리
  ctx.strokeStyle = 'rgba(120, 110, 160, .8)'; ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(X) - 0.5, Math.round(Y) - 0.5, Math.round(W) + 1, Math.round(H) + 1);
  // 대칭 축
  if ((ed.sym.x || ed.sym.y) && ['pen', 'eraser', 'fill', 'line', 'rect', 'ellipse'].includes(ed.tool)) {
    ctx.save(); ctx.setLineDash([6 * r, 4 * r]); ctx.strokeStyle = '#ff9fc0'; ctx.lineWidth = 1.5 * r;
    ctx.beginPath();
    if (ed.sym.x) { ctx.moveTo(X + W / 2, Y - 8 * r); ctx.lineTo(X + W / 2, Y + H + 8 * r); }
    if (ed.sym.y) { ctx.moveTo(X - 8 * r, Y + H / 2); ctx.lineTo(X + W + 8 * r, Y + H / 2); }
    ctx.stroke(); ctx.restore();
  }
  // 선택 영역
  const sel = ed.float ? { x: ed.float.x, y: ed.float.y, w: ed.float.w, h: ed.float.h } : ed.sel;
  if (sel) {
    const t = (performance.now() / 60) % 16;
    const sx = Math.round(X + sel.x * z) + 0.5, sy = Math.round(Y + sel.y * z) + 0.5, sw = Math.round(sel.w * z), sh = Math.round(sel.h * z);
    ctx.save(); ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#1a1430'; ctx.setLineDash([]); ctx.strokeRect(sx, sy, sw, sh);
    ctx.strokeStyle = '#ffffff'; ctx.setLineDash([5 * r, 3 * r]); ctx.lineDashOffset = -t * r; ctx.strokeRect(sx, sy, sw, sh);
    ctx.restore();
    clearTimeout(antsTimer); antsTimer = setTimeout(draw, 90);
  }
  // 마우스 붓 자리
  const hv = view.hover;
  if (hv && !ed.stroke && ['pen', 'eraser', 'line'].includes(ed.tool)) {
    const s = ed.size, o = (s - 1) >> 1;
    ctx.strokeStyle = 'rgba(255, 159, 192, .95)'; ctx.lineWidth = 1.5;
    for (const [a, b] of O.mirrorPt(hv.x, hv.y, d.w, d.h, ed.sym, s)) ctx.strokeRect(Math.round(X + (a - o) * z) + 0.5, Math.round(Y + (b - o) * z) + 0.5, Math.round(s * z), Math.round(s * z));
  } else if (hv && !ed.stroke && ed.inside(hv.x, hv.y) && ['fill', 'picker', 'rect', 'ellipse'].includes(ed.tool)) {
    ctx.strokeStyle = 'rgba(255, 159, 192, .95)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(Math.round(X + hv.x * z) + 0.5, Math.round(Y + hv.y * z) + 0.5, Math.round(z), Math.round(z));
  }
}

// ── 입력 ──
const pointers = new Map();
let gesture = null, pan = null, pending = null, drawing = false, spaceDown = false;

function cellAt(e) {
  const r = cv.getBoundingClientRect();
  const sx = e.clientX - r.left, sy = e.clientY - r.top;
  return { sx, sy, x: Math.floor((sx - view.ox) / view.z), y: Math.floor((sy - view.oy) / view.z) };
}
const mods = (e) => ({ shift: e.shiftKey, alt: e.altKey });

function startDraw(p, e, btn) {
  drawing = true;
  stopPlay();
  const before = ed.tool;
  ed.down(p.x, p.y, btn, mods(e));
  if (before === 'picker' && ed.tool === 'picker') { /* 스포이드는 up에서 도구 되돌림 */ }
  draw();
}

cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  try { cv.setPointerCapture(e.pointerId); } catch (err) { /* 흉내 낸 입력 */ }
  const p = cellAt(e);
  pointers.set(e.pointerId, { sx: p.sx, sy: p.sy, type: e.pointerType });
  if (pointers.size === 2) {
    // 두 손가락: 그리던 것 취소하고 확대·이동
    if (pending) { clearTimeout(pending.timer); pending = null; }
    if (drawing) { ed.cancelStroke(); drawing = false; }
    pan = null;
    const [a, b] = [...pointers.values()];
    gesture = { d: Math.hypot(a.sx - b.sx, a.sy - b.sy) || 1, mx: (a.sx + b.sx) / 2, my: (a.sy + b.sy) / 2, z: view.z, ox: view.ox, oy: view.oy };
    draw();
    return;
  }
  if (pointers.size > 2) return;
  if (e.button === 1 || spaceDown || ed.tool === 'hand') { pan = { sx: p.sx, sy: p.sy, ox: view.ox, oy: view.oy }; cv.style.cursor = 'grabbing'; return; }
  const btn = e.button === 2 ? 2 : 0;
  if (e.pointerType === 'touch') {
    // 손가락은 잠깐 기다렸다가 (두 번째 손가락이 오면 확대로)
    pending = { p, e: { shiftKey: false, altKey: false }, btn, timer: setTimeout(() => { if (pending) { const q = pending; pending = null; startDraw(q.p, q.e, q.btn); } }, 70) };
    return;
  }
  startDraw(p, e, btn);
});
cv.addEventListener('pointermove', (e) => {
  const p = cellAt(e);
  const pt = pointers.get(e.pointerId);
  if (pt) { pt.sx = p.sx; pt.sy = p.sy; }
  if (gesture && pointers.size >= 2) {
    const [a, b] = [...pointers.values()];
    const dd = Math.hypot(a.sx - b.sx, a.sy - b.sy) || 1, mx = (a.sx + b.sx) / 2, my = (a.sy + b.sy) / 2;
    const nz = Math.max(0.5, Math.min(96, gesture.z * dd / gesture.d));
    const cx = (gesture.mx - gesture.ox) / gesture.z, cy = (gesture.my - gesture.oy) / gesture.z;
    view.z = nz; view.ox = mx - cx * nz; view.oy = my - cy * nz;
    draw(); zoomLabel();
    return;
  }
  if (pan) { view.ox = pan.ox + p.sx - pan.sx; view.oy = pan.oy + p.sy - pan.sy; draw(); return; }
  if (pending) {
    if (Math.hypot(p.sx - pending.p.sx, p.sy - pending.p.sy) > 6) { const q = pending; clearTimeout(q.timer); pending = null; startDraw(q.p, q.e, q.btn); }
    else return;
  }
  if (e.pointerType === 'mouse') { view.hover = { x: p.x, y: p.y }; hud(p); }
  if (drawing) {
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ce of evs.length ? evs : [e]) { const q = cellAt(ce); ed.move(q.x, q.y, mods(e)); }
    if (e.pointerType !== 'mouse') hud(p);
  }
  draw();
});
function endPointer(e) {
  pointers.delete(e.pointerId);
  if (gesture) { if (pointers.size < 2) gesture = null; if (!pointers.size) refreshOpts(); return; }
  if (pan) { pan = null; cv.style.cursor = ''; return; }
  if (pending) {
    const q = pending; clearTimeout(q.timer); pending = null;
    if (e.type === 'pointercancel') return;
    startDraw(q.p, q.e, q.btn);
  }
  if (drawing) {
    drawing = false;
    ed.up();
    if (ed.tool === 'picker' && pickerBack) { setTool(pickerBack); pickerBack = null; }
    refreshOpts();
    draw();
  }
}
cv.addEventListener('pointerup', endPointer);
cv.addEventListener('pointercancel', endPointer);
cv.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { view.hover = null; hud(null); draw(); } });
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('wheel', (e) => {
  e.preventDefault();
  const p = cellAt(e);
  if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
    const k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022));
    zoomAt(view.z * k, p.sx, p.sy);
  } else { view.ox -= e.deltaX; view.oy -= e.deltaY; draw(); }
}, { passive: false });

function hud(p) {
  const d = doc();
  const parts = [];
  if (p && p.x >= 0 && p.y >= 0 && p.x < d.w && p.y < d.h) parts.push(`${p.x}, ${p.y}`);
  const s = ed.float || ed.sel;
  if (s) parts.push(`선택 ${s.w}×${s.h}`);
  if (ed.layer.hidden) parts.push('숨긴 레이어에 그리는 중');
  $('hud').textContent = parts.join(' · ');
}

// ── 도구 ──
let pickerBack = null;
function setTool(t) {
  if (t !== 'select') ed.commitFloat();
  if (t === 'picker' && ed.tool !== 'picker') pickerBack = ed.tool;
  else if (t !== 'picker') pickerBack = null;
  ed.tool = t; opt.tool = t === 'picker' || t === 'hand' ? opt.tool : t;
  cv.style.cursor = t === 'hand' ? 'grab' : 'crosshair';
  buildTools(); refreshOpts(); draw(); saveOpt();
}
function buildTools() {
  $('tools').innerHTML = Object.entries(TOOL_INFO).map(([t, [nm, k]]) =>
    `<button class="px-ib" type="button" data-tool="${t}" aria-pressed="${ed.tool === t}" title="${nm} (${k})" aria-label="${nm}">${ICON[t]}</button>`).join('');
}
$('tools').addEventListener('click', (e) => { const b = e.target.closest('[data-tool]'); if (b) setTool(b.dataset.tool); });

function seg(name, items, cur) {
  return `<div class="segmented" data-seg="${name}">${items.map(([v, l, tt]) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(cur)}"${tt ? ` title="${tt}"` : ''}>${l}</button>`).join('')}</div>`;
}
function refreshOpts() {
  const t = ed.tool, h = [];
  const symBtns = `<span class="grp"><span class="lbl">대칭</span><button class="px-ib" type="button" data-act="symx" aria-pressed="${ed.sym.x}" title="좌우 대칭">${ICON.symx}</button><button class="px-ib" type="button" data-act="symy" aria-pressed="${ed.sym.y}" title="상하 대칭">${ICON.symy}</button></span>`;
  if (t === 'pen' || t === 'eraser' || t === 'line') {
    h.push(`<span class="grp"><span class="lbl">크기</span>${seg('size', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], ed.size)}</span>`, symBtns);
  } else if (t === 'rect' || t === 'ellipse') {
    h.push(seg('shapeFill', [['0', '테두리'], ['1', '채움']], ed.shapeFill ? '1' : '0'), symBtns);
  } else if (t === 'fill') {
    h.push(seg('fillMode', [['c4', '이어진 칸'], ['c8', '대각선까지'], ['all', '같은 색 전부']], ed.fillMode), symBtns);
  } else if (t === 'picker') {
    h.push('<span class="lbl hint">그림에서 색을 누르면 그 색을 골라요 (투명한 곳은 투명)</span>');
  } else if (t === 'hand') {
    h.push('<span class="lbl">끌어서 화면을 옮겨요</span><button class="btn ghost small" type="button" data-act="fit">화면에 맞추기</button>');
  } else if (t === 'select') {
    const any = !!(ed.sel || ed.float);
    const b = (act, label, title, dis) => `<button class="btn ghost small" type="button" data-act="${act}" ${title ? `title="${title}"` : ''} ${dis ? 'disabled' : ''}>${label}</button>`;
    h.push(b('all', '모두 선택', 'Ctrl+A'), b('copy', '복사', 'Ctrl+C', !any), b('cut', '잘라내기', 'Ctrl+X', !any), b('paste', '붙여넣기', 'Ctrl+V', !ed.clip), b('del', '지우기', 'Delete', !any),
      '<span class="sep"></span>',
      `<button class="px-ib" type="button" data-act="fh" title="좌우 뒤집기">${ICON.symx}</button>`,
      `<button class="px-ib" type="button" data-act="fv" title="상하 뒤집기">${ICON.symy}</button>`,
      `<button class="px-ib" type="button" data-act="rcw" title="시계 방향으로 돌리기">↻</button>`,
      `<button class="px-ib" type="button" data-act="rccw" title="반시계 방향으로 돌리기">↺</button>`);
    if (ed.float) h.push(b('ok', '✓ 놓기', 'Enter'), b('cancel', '취소', 'Esc'));
    else if (ed.sel) h.push(b('none', '선택 풀기', 'Esc'));
    if (!any) h.push('<span class="lbl hint" title="끌어서 고르고, 고른 곳 안을 끌면 옮겨요 (Alt = 복사해서 옮기기). 고르지 않고 뒤집으면 레이어 전체">끌어서 고르고, 고른 곳 안을 끌면 옮겨요 (Alt = 복사해서 옮기기). 고르지 않고 뒤집으면 레이어 전체</span>');
  }
  $('opts').innerHTML = h.join('');
  hud(null);
}
$('opts').addEventListener('click', (e) => {
  const sb = e.target.closest('[data-seg] button');
  if (sb) {
    const name = sb.parentElement.dataset.seg, v = sb.dataset.v;
    if (name === 'size') ed.size = opt.size = +v;
    if (name === 'shapeFill') ed.shapeFill = opt.shapeFill = v === '1';
    if (name === 'fillMode') ed.fillMode = opt.fillMode = v;
    refreshOpts(); saveOpt(); draw();
    return;
  }
  const b = e.target.closest('[data-act]'); if (!b) return;
  selAction(b.dataset.act);
});
function selAction(a) {
  switch (a) {
    case 'symx': ed.sym.x = !ed.sym.x; break;
    case 'symy': ed.sym.y = !ed.sym.y; break;
    case 'fit': fit(); break;
    case 'all': ed.selectAll(); if (ed.tool !== 'select') ed.tool = 'select', buildTools(); break;
    case 'copy': if (ed.copy()) toast('복사했어요'); break;
    case 'cut': ed.cut(); break;
    case 'paste': if (ed.paste()) buildTools(); break;
    case 'del': ed.erase(); break;
    case 'fh': ed.transform('h'); break;
    case 'fv': ed.transform('v'); break;
    case 'rcw': ed.transform('cw'); break;
    case 'rccw': ed.transform('ccw'); break;
    case 'ok': ed.commitFloat(); break;
    case 'cancel': ed.cancelFloat(); break;
    case 'none': ed.deselect(); break;
  }
  refreshOpts(); draw();
}

// ── 색 ──
const cssCol = (v) => (v ? M.hex(v) : 'transparent');
function setColor(v, remember = true) {
  if (v && remember) lastColor = v;
  ed.color = v;
  if (ed.tool === 'eraser' && v) setTool('pen');
  buildColors();
}
ed.onColor = (v) => { if (v) lastColor = v; buildColors(); };
function buildColors() {
  const d = doc(), c = ed.color;
  const sw = (v, extra = '') => `<button class="sw ${v === c ? 'on' : ''} ${extra}" type="button" data-c="${v}" style="background-color:${cssCol(v)}" title="${v ? M.hex(v) : '투명'}" aria-label="${v ? M.hex(v) : '투명'}"></button>`;
  $('colors').innerHTML = `
    <div><button class="px-cur ${c ? '' : 'checker'}" id="curCol" type="button" style="${c ? `background:${M.hex(c)}` : ''}" title="색 직접 고르기"><small>${c ? M.hex(c) : '투명'}</small></button></div>
    <div>
      <div class="px-recent"><span class="lbl">최근</span>${ed.recent.map((v) => sw(v)).join('') || '<span class="lbl">아직 없어요</span>'}</div>
      <div class="px-pal ${palEdit ? 'edit' : ''}" id="pal">${sw(0, 'tr')}${d.palette.map((v) => sw(v)).join('')}<button class="sw add" type="button" id="palAdd" title="새 색 만들기">＋</button></div>
      <div class="px-paltools">
        <button class="btn ghost small" type="button" data-pal="add">지금 색 넣기</button>
        <button class="btn ghost small" type="button" data-pal="collect">그림에서 색 모으기</button>
        <button class="btn ghost small" type="button" data-pal="reset">기본 팔레트</button>
        <button class="btn ghost small" type="button" data-pal="edit" aria-pressed="${palEdit}">${palEdit ? '다 지웠어요' : '색 빼기'}</button>
      </div>
    </div>`;
}
let palEdit = false, colorTarget = 'cur';
$('colors').addEventListener('click', (e) => {
  const s = e.target.closest('[data-c]');
  if (s) {
    const v = +s.dataset.c;
    if (palEdit && s.closest('#pal') && v) {
      const d = doc(); d.palette = d.palette.filter((x) => x !== v); scheduleSave(); buildColors(); return;
    }
    setColor(v); return;
  }
  if (e.target.closest('#curCol')) { colorTarget = 'cur'; openColor(ed.color || lastColor); return; }
  if (e.target.closest('#palAdd')) { colorTarget = 'add'; openColor(ed.color || lastColor); return; }
  const p = e.target.closest('[data-pal]'); if (!p) return;
  const d = doc();
  if (p.dataset.pal === 'add') { if (ed.color && !d.palette.includes(ed.color)) { d.palette.push(ed.color); scheduleSave(); } else toast(ed.color ? '이미 팔레트에 있어요' : '투명은 넣지 않아도 돼요'); }
  if (p.dataset.pal === 'collect') {
    const got = IO.paletteFromDoc(d, 64);
    if (!got.length) { toast('그림에 색이 없어요'); return; }
    d.palette = got; scheduleSave(); toast(`그림에 쓰인 색 ${got.length}개로 바꿨어요`);
  }
  if (p.dataset.pal === 'reset') { d.palette = M.DEFAULT_PALETTE.slice(); scheduleSave(); }
  if (p.dataset.pal === 'edit') palEdit = !palEdit;
  buildColors();
});
const colorIn = $('colorIn');
function openColor(v) {
  colorIn.value = M.hex(v || M.DEFAULT_PALETTE[0]);
  // 숨긴 input은 일부 브라우저에서 창이 안 뜨므로 잠깐 보이게
  colorIn.hidden = false; colorIn.style.cssText = 'position:fixed;left:50%;top:40%;width:1px;height:1px;opacity:0;';
  colorIn.click();
  setTimeout(() => { colorIn.hidden = true; }, 500);
}
colorIn.addEventListener('input', () => { if (colorTarget === 'cur') { ed.color = M.col(colorIn.value); lastColor = ed.color; buildColors(); } });
colorIn.addEventListener('change', () => {
  const v = M.col(colorIn.value), d = doc();
  if (!d.palette.includes(v)) { d.palette.push(v); scheduleSave(); }
  setColor(v);
});

// ── 옆 판 ──
const TABS = { layers: 'pLayers', frames: 'pFrames', file: 'pFile' };
function setTab(t) {
  opt.tab = t;
  for (const [k, id] of Object.entries(TABS)) $(id).hidden = k !== t;
  $('ptabs').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.p === t)));
  if (t === 'layers') buildLayers(); else if (t === 'frames') buildFrames(); else buildFile();
  saveOpt();
}
$('ptabs').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) { if (b.dataset.p !== 'frames') stopPlay(); setTab(b.dataset.p); } });
function refreshPanel() { setTab(opt.tab); }

const CHECK_BG = 'background-image:linear-gradient(45deg,#c9c2dc 25%,transparent 25%,transparent 75%,#c9c2dc 75%),linear-gradient(45deg,#c9c2dc 25%,transparent 25%,transparent 75%,#c9c2dc 75%);background-color:#fff;';
function thumbCanvas(rgba, w, h, cls = 'thumb') {
  const c = document.createElement('canvas');
  c.width = w; c.height = h; c.className = cls; c.style.cssText = CHECK_BG;
  const x = c.getContext('2d'), id = x.createImageData(w, h);
  id.data.set(rgba); x.putImageData(id, 0, 0);
  return c;
}
function celRGBA(cel, n) {
  const out = new Uint8ClampedArray(n * 4);
  if (cel) for (let i = 0; i < n; i++) { const v = cel[i]; if (v) { out[i * 4] = v >> 16 & 255; out[i * 4 + 1] = v >> 8 & 255; out[i * 4 + 2] = v & 255; out[i * 4 + 3] = 255; } }
  return out;
}

function buildLayers() {
  const d = doc(), el = $('pLayers');
  const L = ed.layer;
  el.innerHTML = `
    <div class="lay" id="layList"></div>
    <div class="lay-ctl">
      <div class="opline">불투명도 <input type="range" id="layOp" min="0" max="100" value="${L.opacity}"><b id="layOpV">${L.opacity}%</b></div>
      <div class="row">
        <button class="btn small" type="button" data-l="add">＋ 새 레이어</button>
        <button class="btn ghost small" type="button" data-l="dup">복제</button>
        <button class="btn ghost small" type="button" data-l="up" ${ed.l >= d.layers.length - 1 ? 'disabled' : ''}>▲ 위로</button>
        <button class="btn ghost small" type="button" data-l="down" ${ed.l <= 0 ? 'disabled' : ''}>▼ 아래로</button>
        <button class="btn ghost small" type="button" data-l="merge" ${ed.l <= 0 ? 'disabled' : ''} title="아래 레이어와 합치기 (모든 프레임)">아래와 합치기</button>
        <button class="btn ghost small" type="button" data-l="ren">이름</button>
        <button class="btn ghost small" type="button" data-l="del" ${d.layers.length < 2 ? 'disabled' : ''}>지우기</button>
      </div>
      <div class="row"><span class="lbl muted" style="font-size:12px">이 프레임의 레이어</span>
        <button class="px-ib" type="button" data-l="sl" title="왼쪽으로 한 칸 밀기">←</button>
        <button class="px-ib" type="button" data-l="su" title="위로 한 칸 밀기">↑</button>
        <button class="px-ib" type="button" data-l="sd" title="아래로 한 칸 밀기">↓</button>
        <button class="px-ib" type="button" data-l="sr" title="오른쪽으로 한 칸 밀기">→</button>
        <button class="btn ghost small" type="button" data-l="clear">비우기</button>
      </div>
    </div>`;
  const list = $('layList'), n = d.w * d.h;
  for (let l = d.layers.length - 1; l >= 0; l--) {
    const Ly = d.layers[l];
    const row = document.createElement('div');
    row.className = 'lay-row' + (l === ed.l ? ' on' : '');
    row.dataset.i = l;
    row.innerHTML = `<button class="eye ${Ly.hidden ? 'off' : ''}" type="button" data-eye="${l}" title="${Ly.hidden ? '보이기' : '숨기기'}" aria-label="${Ly.hidden ? '보이기' : '숨기기'}">${Ly.hidden ? '◌' : '👁'}</button><span class="th"></span><span class="nm">${esc(Ly.name)}</span><span class="op">${Ly.opacity < 100 ? Ly.opacity + '%' : ''}</span>`;
    row.querySelector('.th').replaceWith(thumbCanvas(celRGBA(d.cels[ed.f][l], n), d.w, d.h));
    list.appendChild(row);
  }
  const op = $('layOp');
  op.addEventListener('input', () => { ed.layer.opacity = +op.value; $('layOpV').textContent = op.value + '%'; draw(); });
  op.addEventListener('change', () => { scheduleSave(); buildLayers(); });
}
$('pLayers').addEventListener('click', async (e) => {
  const d = doc();
  const eye = e.target.closest('[data-eye]');
  if (eye) { const L = d.layers[+eye.dataset.eye]; L.hidden = !L.hidden; scheduleSave(); buildLayers(); draw(); hud(null); return; }
  const row = e.target.closest('.lay-row');
  if (row) { ed.commitFloat(); ed.l = +row.dataset.i; buildLayers(); refreshOpts(); draw(); return; }
  const b = e.target.closest('[data-l]'); if (!b) return;
  const a = b.dataset.l;
  if (a === 'add') ed.structural(() => { ed.l = M.addLayer(d, ed.l + 1); }, '레이어 추가');
  if (a === 'dup') ed.structural(() => { ed.l = M.duplicateLayer(d, ed.l); }, '레이어 복제');
  if (a === 'up') ed.structural(() => { if (!M.moveLayer(d, ed.l, ed.l + 1)) return false; ed.l++; });
  if (a === 'down') ed.structural(() => { if (!M.moveLayer(d, ed.l, ed.l - 1)) return false; ed.l--; });
  if (a === 'merge') ed.structural(() => { if (!M.mergeDown(d, ed.l)) return false; ed.l--; });
  if (a === 'del') { if (!confirm(`'${ed.layer.name}' 레이어를 지울까요? (모든 프레임)`)) return; ed.structural(() => M.removeLayer(d, ed.l)); }
  if (a === 'ren') {
    const nm = await ask('레이어 이름', ed.layer.name, 24);
    if (nm !== null) { ed.structural(() => { d.layers[ed.l].name = nm || '레이어'; }); }
  }
  if (a === 'sl') ed.shiftLayer(-1, 0);
  if (a === 'sr') ed.shiftLayer(1, 0);
  if (a === 'su') ed.shiftLayer(0, -1);
  if (a === 'sd') ed.shiftLayer(0, 1);
  if (a === 'clear' && ed.cel) { ed.commitFloat(); const c = ed.cel; ed.doc.cels[ed.f][ed.l] = null; ed.push({ t: 'cel', a: c, b: null }); }
  buildLayers(); draw();
});

// 프레임
let playing = false, playF = 0, playTimer = 0;
function buildFrames() {
  const d = doc(), el = $('pFrames');
  const k = d.frames[ed.f].k || 1;
  el.innerHTML = `
    <div class="frames" id="frList"></div>
    <div class="row">
      <button class="btn small" type="button" data-f="add">＋ 새 프레임</button>
      <button class="btn ghost small" type="button" data-f="dup">복제</button>
      <button class="btn ghost small" type="button" data-f="left" ${ed.f <= 0 ? 'disabled' : ''}>◀ 앞으로</button>
      <button class="btn ghost small" type="button" data-f="right" ${ed.f >= d.frames.length - 1 ? 'disabled' : ''}>뒤로 ▶</button>
      <button class="btn ghost small" type="button" data-f="del" ${d.frames.length < 2 ? 'disabled' : ''}>지우기</button>
    </div>
    <h3>재생</h3>
    <div class="prev-wrap">
      <span id="prevBox"></span>
      <div style="display:grid;gap:8px;flex:1;min-width:180px">
        <button class="btn small" type="button" data-f="play">${playing ? '⏸ 멈춤' : '▶ 재생'}</button>
        <div class="opline">속도 <input type="range" id="fps" min="1" max="30" value="${d.fps}"><b id="fpsV">${d.fps} fps</b></div>
        <label class="inl">이 프레임 길이 <select class="input" id="frK">${[1, 2, 3, 4, 5, 6, 8].map((v) => `<option value="${v}" ${v === k ? 'selected' : ''}>×${v} (${v * Math.round(1000 / d.fps)}ms)</option>`).join('')}</select></label>
        <label class="inl"><input type="checkbox" id="onion" ${opt.onion ? 'checked' : ''}> 양파 껍질 (앞뒤 프레임 비쳐 보기)</label>
      </div>
    </div>`;
  const list = $('frList');
  d.frames.forEach((fr, f) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'fr' + (f === ed.f ? ' on' : ''); b.dataset.i = f;
    b.appendChild(thumbCanvas(M.composite(d, f), d.w, d.h));
    b.append(`${f + 1}${fr.k > 1 ? ' ×' + fr.k : ''}`);
    list.appendChild(b);
  });
  const add = document.createElement('button');
  add.type = 'button'; add.className = 'fr add'; add.dataset.f = 'add'; add.textContent = '＋'; add.title = '새 프레임';
  list.appendChild(add);
  const cur = list.querySelector('.fr.on'); if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const pv = thumbCanvas(M.composite(d, playing ? playF : ed.f), d.w, d.h, 'prev');
  pv.id = 'prevCv'; $('prevBox').replaceWith(pv);
  const fps = $('fps');
  fps.addEventListener('input', () => { d.fps = +fps.value; $('fpsV').textContent = d.fps + ' fps'; });
  fps.addEventListener('change', () => { scheduleSave(); buildFrames(); });
  $('frK').addEventListener('change', (e) => { const v = +e.target.value; ed.structural(() => { d.frames[ed.f].k = v; }); buildFrames(); });
  $('onion').addEventListener('change', (e) => { opt.onion = e.target.checked; $('vOnion').setAttribute('aria-pressed', String(opt.onion)); saveOpt(); draw(); });
}
function goFrame(f) {
  const d = doc();
  ed.commitFloat();
  ed.f = (f + d.frames.length) % d.frames.length;
  if (opt.tab === 'frames') buildFrames(); else if (opt.tab === 'layers') buildLayers();
  draw();
}
$('pFrames').addEventListener('click', (e) => {
  const d = doc();
  const fb = e.target.closest('.fr[data-i]');
  if (fb) { stopPlay(); goFrame(+fb.dataset.i); return; }
  const b = e.target.closest('[data-f]'); if (!b) return;
  const a = b.dataset.f;
  if (a === 'play') { playing ? stopPlay() : startPlay(); return; }
  stopPlay();
  if (a === 'add') ed.structural(() => { ed.f = M.addFrame(d, ed.f + 1); });
  if (a === 'dup') ed.structural(() => { ed.f = M.addFrame(d, ed.f + 1, ed.f); });
  if (a === 'left') ed.structural(() => { if (!M.moveFrame(d, ed.f, ed.f - 1)) return false; ed.f--; });
  if (a === 'right') ed.structural(() => { if (!M.moveFrame(d, ed.f, ed.f + 1)) return false; ed.f++; });
  if (a === 'del') { if (!confirm(`${ed.f + 1}번 프레임을 지울까요?`)) return; ed.structural(() => M.removeFrame(d, ed.f)); }
  buildFrames(); draw();
});
function startPlay() {
  const d = doc();
  if (d.frames.length < 2) { toast('프레임이 두 개 이상일 때 재생돼요'); return; }
  ed.commitFloat();
  playing = true; playF = ed.f;
  const step = () => {
    if (!playing) return;
    const pv = $('prevCv');
    if (pv) { const x = pv.getContext('2d'), id = x.createImageData(d.w, d.h); id.data.set(M.composite(d, playF)); x.putImageData(id, 0, 0); }
    draw();
    const ms = M.frameMs(d, playF);
    playF = (playF + 1) % d.frames.length;
    playTimer = setTimeout(step, ms);
  };
  step();
  if (opt.tab === 'frames') { const b = $('pFrames').querySelector('[data-f="play"]'); if (b) b.textContent = '⏸ 멈춤'; }
}
function stopPlay() {
  if (!playing) return;
  playing = false; clearTimeout(playTimer);
  if (opt.tab === 'frames') buildFrames();
  draw();
}

// 파일
function buildFile() {
  const d = doc(), el = $('pFile');
  const len = lastLen || encode(d).length;
  const pct = Math.min(100, len / LIMIT * 100);
  const scales = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32];
  el.innerHTML = `
    <h3>그림</h3>
    <div class="row">
      <button class="btn small" type="button" data-x="new">＋ 새 그림</button>
      <button class="btn ghost small" type="button" data-x="gallery">📁 그림 목록</button>
      <button class="btn ghost small" type="button" data-x="ren">이름 바꾸기</button>
      <button class="btn ghost small" type="button" data-x="copy">복제해서 새로</button>
    </div>
    <h3>캔버스 (${d.w}×${d.h}칸)</h3>
    <div class="row">
      <button class="btn ghost small" type="button" data-x="resize">캔버스 크기</button>
      <button class="btn ghost small" type="button" data-x="scale">그림 늘이기·줄이기</button>
    </div>
    <h3>내보내기</h3>
    <div class="row">
      <label class="inl">배율 <select class="input" id="exScale">${scales.map((s) => `<option value="${s}" ${s === opt.scale ? 'selected' : ''}>${s}배 (${d.w * s}×${d.h * s})</option>`).join('')}</select></label>
      <label class="inl">배경 <select class="input" id="exBg"><option value="none" ${opt.bg === 'none' ? 'selected' : ''}>투명</option><option value="color" ${opt.bg === 'color' ? 'selected' : ''}>색 채우기</option></select></label>
      <input type="color" id="exBgc" value="${opt.bgc}" ${opt.bg === 'color' ? '' : 'hidden'} aria-label="배경색">
    </div>
    <div class="row" style="margin-top:8px">
      <button class="btn small" type="button" data-x="png">PNG (지금 프레임)</button>
      <button class="btn small" type="button" data-x="gif" ${d.frames.length < 2 ? 'title="프레임이 하나면 멈춘 GIF가 돼요"' : ''}>GIF 애니메이션</button>
      <button class="btn ghost small" type="button" data-x="sheet">스프라이트 시트 PNG</button>
      <label class="inl">가로 <select class="input" id="exCols"><option value="0">모두 한 줄</option>${[2, 3, 4, 5, 6, 8, 10, 12, 16].filter((c) => c < d.frames.length).map((c) => `<option value="${c}" ${c === opt.cols ? 'selected' : ''}>${c}칸씩</option>`).join('')}</select></label>
    </div>
    <p class="note">GIF는 투명이 반만 비치는 색(불투명도가 낮은 레이어)은 50%를 기준으로 투명/불투명으로 나눠요.</p>
    <h3>가져오기</h3>
    <div class="row">
      <button class="btn ghost small" type="button" data-x="import">그림 파일 (PNG·JPG·GIF)</button>
      <button class="btn ghost small" type="button" data-x="projLoad">프로젝트 파일 열기</button>
      <button class="btn ghost small" type="button" data-x="projPaste">프로젝트 글자 붙여넣기</button>
    </div>
    <h3>프로젝트 보관</h3>
    <div class="row">
      <button class="btn ghost small" type="button" data-x="projSave">프로젝트 파일 저장</button>
      <button class="btn ghost small" type="button" data-x="projCopy">프로젝트 글자 복사</button>
    </div>
    <p class="note">레이어·프레임까지 그대로 담긴 글자예요. 다른 기기에서 '프로젝트 글자 붙여넣기'로 열 수 있어요.</p>
    <h3>저장 공간</h3>
    <div class="note">이 그림: ${fmtN(len)}자 / ${fmtN(LIMIT)}자 (${pct.toFixed(1)}%) · 레이어 ${d.layers.length} · 프레임 ${d.frames.length}</div>
    <div class="stor ${len > LIMIT ? 'over' : pct > 70 ? 'hi' : ''}"><i style="width:${pct}%"></i></div>`;
  $('exScale').addEventListener('change', (e) => { opt.scale = +e.target.value; saveOpt(); });
  $('exBg').addEventListener('change', (e) => { opt.bg = e.target.value; $('exBgc').hidden = opt.bg !== 'color'; saveOpt(); });
  $('exBgc').addEventListener('input', (e) => { opt.bgc = e.target.value; saveOpt(); });
  $('exCols').addEventListener('change', (e) => { opt.cols = +e.target.value; saveOpt(); });
}
$('pFile').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-x]'); if (!b) return;
  const d = doc(), a = b.dataset.x;
  const bg = opt.bg === 'color' ? parseInt(opt.bgc.slice(1), 16) : null;
  const s = opt.scale;
  const fname = (d.name || 'pixel').replace(/[\\/:*?"<>|]/g, '_').trim() || 'pixel';
  ed.commitFloat();
  if (a === 'new') newDocDialog();
  if (a === 'gallery') galleryDialog();
  if (a === 'ren') renameDoc();
  if (a === 'copy') { const c = M.cloneDoc(d); c.name = d.name + ' 복사'; openNew(c); toast('복제한 그림을 열었어요'); }
  if (a === 'resize') resizeDialog('canvas');
  if (a === 'scale') resizeDialog('scale');
  if (a === 'png') {
    if (!checkOut(d.w * s, d.h * s)) return;
    downloadRGBA(IO.scaleRGBA(M.composite(d, ed.f), d.w, d.h, s, bg), d.w * s, d.h * s, `${fname}${d.frames.length > 1 ? '-' + (ed.f + 1) : ''}.png`);
  }
  if (a === 'sheet') {
    const sh = IO.sheet(d, s, opt.cols || d.frames.length, bg);
    if (!checkOut(sh.w, sh.h)) return;
    downloadRGBA(sh.rgba, sh.w, sh.h, `${fname}-sheet.png`);
  }
  if (a === 'gif') {
    if (!checkOut(d.w * s, d.h * s, 2048)) return;
    toast('GIF를 만드는 중…');
    setTimeout(() => {
      const bytes = IO.gif(d, s, bg);
      download(new Blob([bytes], { type: 'image/gif' }), `${fname}.gif`);
    }, 30);
  }
  if (a === 'import') $('fileIn').click();
  if (a === 'projLoad') $('projIn').click();
  if (a === 'projPaste') {
    const txt = await ask('프로젝트 글자 붙여넣기', '', 0, true);
    if (txt) openProject(txt.trim());
  }
  if (a === 'projSave') download(new Blob([encode(d)], { type: 'text/plain' }), `${fname}.pxl.txt`);
  if (a === 'projCopy') {
    const t = encode(d);
    try { await navigator.clipboard.writeText(t); toast(`복사했어요 (${fmtN(t.length)}자)`); } catch (err) { toast('복사하지 못했어요. 파일로 저장해 주세요'); }
  }
});
function checkOut(w, h, max = IO.MAX_OUT) {
  if (w > max || h > max) { toast(`너무 커요 (${w}×${h}). 배율을 낮춰 주세요 (한 변 ${max} 이하)`); return false; }
  return true;
}
function downloadRGBA(rgba, w, h, name) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'), id = x.createImageData(w, h); id.data.set(rgba); x.putImageData(id, 0, 0);
  c.toBlob((blob) => blob ? download(blob, name) : toast('그림을 만들지 못했어요'), 'image/png');
}
function download(blob, name) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast(`${name} 저장 (${fmtN(Math.ceil(blob.size / 1024))}KB)`);
}
$('projIn').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = '';
  if (f) openProject((await f.text()).trim());
});
function openProject(txt) {
  let d;
  try { d = decode(txt); } catch (err) { toast('열 수 없어요: ' + err.message); return; }
  openNew(d); toast(`'${d.name}'을(를) 열었어요`);
}

// ── 창 ──
const dlg = $('dlg');
function dialog(title, body, buttons = [], onOpen) {
  return new Promise((res) => {
    $('dlgTitle').textContent = title;
    const bd = $('dlgBody'); bd.innerHTML = '';
    if (typeof body === 'string') bd.innerHTML = body; else bd.appendChild(body);
    const ft = $('dlgFoot'); ft.innerHTML = '';
    for (const b of buttons) {
      const el = document.createElement('button');
      el.className = 'btn ' + (b.cls || ''); el.type = b.submit === false ? 'button' : 'submit'; el.value = b.value; el.textContent = b.label;
      if (b.click) el.addEventListener('click', (e) => { if (b.click(e) === false) e.preventDefault(); });
      ft.appendChild(el);
    }
    const done = () => { dlg.removeEventListener('close', done); res(dlg.returnValue); };
    dlg.addEventListener('close', done);
    dlg.returnValue = 'cancel';
    dlg.showModal();
    if (onOpen) onOpen(bd);
  });
}
function ask(title, value, max = 30, area = false) {
  const f = area
    ? `<textarea class="input" id="askIn" rows="6" spellcheck="false" style="font-family:ui-monospace,monospace;font-size:12px"></textarea>`
    : `<input class="input" id="askIn" maxlength="${max}" autocomplete="off">`;
  return dialog(title, f, [{ label: '취소', value: 'cancel', cls: 'ghost' }, { label: '확인', value: 'ok' }], (bd) => {
    const i = bd.querySelector('#askIn'); i.value = value; i.focus(); if (!area) i.select();
  }).then((v) => (v === 'ok' ? $('askIn').value.trim() : null));
}
async function renameDoc() {
  const nm = await ask('그림 이름', doc().name, 30);
  if (nm === null) return;
  doc().name = nm || '이름 없는 그림';
  $('docName').textContent = doc().name; scheduleSave(true);
}
$('docName').addEventListener('click', renameDoc);

function newDocDialog() {
  const P = [[16, 16], [24, 24], [32, 32], [48, 48], [64, 64], [96, 96], [128, 128], [32, 16], [16, 32], [64, 32], [128, 64]];
  let w = 32, h = 32;
  dialog('새 그림', `
    <div class="field"><label for="nName">이름</label><input class="input" id="nName" maxlength="30" value="새 그림 ${idx.list.length + 1}"></div>
    <div class="field"><label>크기 (칸, ${M.MIN}~${M.MAX})</label><div class="presets" id="nPre">${P.map(([a, b]) => `<button class="btn ghost small" type="button" data-wh="${a}x${b}">${a}×${b}</button>`).join('')}</div></div>
    <div class="two"><div class="field"><label for="nW">가로</label><input class="input" id="nW" type="number" min="${M.MIN}" max="${M.MAX}" value="32" inputmode="numeric"></div>
    <div class="field"><label for="nH">세로</label><input class="input" id="nH" type="number" min="${M.MIN}" max="${M.MAX}" value="32" inputmode="numeric"></div></div>`,
  [{ label: '취소', value: 'cancel', cls: 'ghost' }, { label: '만들기', value: 'ok' }], (bd) => {
    bd.querySelector('#nPre').addEventListener('click', (e) => {
      const b = e.target.closest('[data-wh]'); if (!b) return;
      [w, h] = b.dataset.wh.split('x').map(Number); $('nW').value = w; $('nH').value = h;
    });
  }).then((v) => {
    if (v !== 'ok') return;
    const d = M.newDoc(M.clampSize($('nW').value), M.clampSize($('nH').value), $('nName').value.trim() || '새 그림');
    d.palette = doc().palette.slice();
    openNew(d);
  });
}

function resizeDialog(mode) {
  const d = doc();
  let ax = 0.5, ay = 0.5;
  dialog(mode === 'canvas' ? '캔버스 크기' : '그림 늘이기·줄이기', `
    <p class="muted" style="margin:0;font-size:13px">${mode === 'canvas' ? '그림은 그대로 두고 바탕 크기만 바꿔요. 작게 하면 바깥은 잘려요.' : '모든 레이어·프레임을 새 크기로 늘이거나 줄여요 (가까운 칸 방식).'} 지금 ${d.w}×${d.h}칸.</p>
    <div class="two"><div class="field"><label for="rW">가로</label><input class="input" id="rW" type="number" min="${M.MIN}" max="${M.MAX}" value="${d.w}" inputmode="numeric"></div>
    <div class="field"><label for="rH">세로</label><input class="input" id="rH" type="number" min="${M.MIN}" max="${M.MAX}" value="${d.h}" inputmode="numeric"></div></div>
    ${mode === 'scale' ? `<div class="presets">${[0.5, 2, 3, 4].map((k) => `<button class="btn ghost small" type="button" data-k="${k}">×${k}</button>`).join('')}</div><label class="inl muted" style="font-size:13px"><input type="checkbox" id="rKeep" checked> 비율 유지</label>`
    : `<div class="field"><label>그림을 붙일 곳</label><div class="anchor" id="rAnc">${[0, 0.5, 1].flatMap((y) => [0, 0.5, 1].map((x) => `<button type="button" data-a="${x},${y}" aria-pressed="${x === 0.5 && y === 0.5}">${x === 0.5 && y === 0.5 ? '●' : '·'}</button>`)).join('')}</div></div>`}`,
  [{ label: '취소', value: 'cancel', cls: 'ghost' }, { label: '바꾸기', value: 'ok' }], (bd) => {
    const anc = bd.querySelector('#rAnc');
    if (anc) anc.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      [ax, ay] = b.dataset.a.split(',').map(Number);
      anc.querySelectorAll('button').forEach((x) => { const on = x === b; x.setAttribute('aria-pressed', String(on)); x.textContent = on ? '●' : '·'; });
    });
    if (mode === 'scale') {
      const W = $('rW'), H = $('rH'), keep = () => $('rKeep').checked;
      W.addEventListener('input', () => { if (keep()) H.value = Math.round(+W.value * d.h / d.w); });
      H.addEventListener('input', () => { if (keep()) W.value = Math.round(+H.value * d.w / d.h); });
      bd.querySelector('.presets').addEventListener('click', (e) => {
        const b = e.target.closest('[data-k]'); if (!b) return;
        W.value = M.clampSize(d.w * b.dataset.k); H.value = M.clampSize(d.h * b.dataset.k);
      });
    }
  }).then((v) => {
    if (v !== 'ok') return;
    const w = M.clampSize($('rW').value), h = M.clampSize($('rH').value);
    if (w === d.w && h === d.h) return;
    ed.structural(() => { if (mode === 'canvas') M.resizeCanvas(d, w, h, ax, ay); else M.scaleImage(d, w, h); }, '크기');
    ed.sel = null; imgData = null;
    fit(); refreshPanel();
  });
}

// 그림 목록
function galleryDialog() {
  saveNow();
  const wrap = document.createElement('div');
  wrap.style.cssText = 'display:grid;gap:12px';
  const mk = () => {
    wrap.innerHTML = `<div class="row"><button class="btn small" type="button" data-g="new">＋ 새 그림</button><button class="btn ghost small" type="button" data-g="proj">프로젝트 파일 열기</button><button class="btn ghost small" type="button" data-g="img">그림 파일 가져오기</button></div>
      <p class="gal-h">내 그림 (${idx.list.length})</p><div class="gal" id="galMine"></div>
      <p class="gal-h">예시 그림 · 케모미미 친구들 (누르면 복사본을 만들어 열어요)</p><div class="gal" id="galEx"></div>`;
    const mine = wrap.querySelector('#galMine');
    if (!idx.list.length) mine.innerHTML = '<p class="muted" style="font-size:13px;margin:0">아직 저장한 그림이 없어요</p>';
    for (const m of idx.list) {
      const it = document.createElement('div');
      it.className = 'gal-item' + (m.id === docId ? ' on' : '');
      let d = null;
      try { d = m.id === docId ? doc() : store.load(m.id); } catch (e) { d = null; }
      const cvs = d ? thumbCanvas(M.composite(d, 0), d.w, d.h, '') : document.createElement('canvas');
      cvs.dataset.open = m.id;
      it.appendChild(cvs);
      const when = new Date(m.at);
      it.insertAdjacentHTML('beforeend', `<div class="t">${esc(m.name)}</div><div class="m">${m.w}×${m.h} · 프레임 ${m.fr} · ${when.getMonth() + 1}/${when.getDate()} ${String(when.getHours()).padStart(2, '0')}:${String(when.getMinutes()).padStart(2, '0')}${d ? '' : ' · 읽을 수 없음'}</div>
        <div class="acts"><button class="btn small" type="button" data-open="${m.id}">열기</button><button class="btn ghost small" type="button" data-dup="${m.id}">복제</button><button class="btn ghost small" type="button" data-del="${m.id}">지우기</button></div>`);
      mine.appendChild(it);
    }
    const ex = wrap.querySelector('#galEx');
    SAMPLES.forEach((s, i) => {
      const d = sampleDoc(i);
      const it = document.createElement('div'); it.className = 'gal-item';
      const cvs = thumbCanvas(M.composite(d, 0), d.w, d.h, ''); cvs.dataset.ex = i;
      it.appendChild(cvs);
      it.insertAdjacentHTML('beforeend', `<div class="t">${esc(s.name)}</div><div class="m">16×16 · 레이어 2${d.frames.length > 1 ? ' · 프레임 ' + d.frames.length : ''}</div>`);
      ex.appendChild(it);
    });
  };
  mk();
  wrap.addEventListener('click', (e) => {
    const t = e.target;
    const o = t.closest('[data-open]'); if (o) { if (o.dataset.open !== docId) openSaved(o.dataset.open); dlg.close(); return; }
    const x = t.closest('[data-ex]'); if (x) { const d = sampleDoc(+x.dataset.ex); openNew(d); dlg.close(); toast(`예시 '${d.name}'을(를) 열었어요`); return; }
    const du = t.closest('[data-dup]');
    if (du) {
      try { const d = du.dataset.dup === docId ? M.cloneDoc(doc()) : store.load(du.dataset.dup); d.name += ' 복사'; const id = M.newId(); const r = store.save(idx, id, d); if (!r.ok) saveFail(r); } catch (err) { toast('복제하지 못했어요'); }
      mk(); return;
    }
    const de = t.closest('[data-del]');
    if (de) {
      const m = idx.list.find((q) => q.id === de.dataset.del);
      if (!confirm(`'${m.name}'을(를) 지울까요? 되돌릴 수 없어요.`)) return;
      store.remove(idx, m.id);
      if (m.id === docId) {
        if (idx.list.length) openSaved(idx.list[0].id); else openNew(M.newDoc(32, 32, '새 그림'));
      }
      mk(); return;
    }
    const g = t.closest('[data-g]'); if (!g) return;
    dlg.close();
    if (g.dataset.g === 'new') setTimeout(newDocDialog, 50);
    if (g.dataset.g === 'proj') $('projIn').click();
    if (g.dataset.g === 'img') $('fileIn').click();
  });
  dialog('그림 목록', wrap, []);
}
$('bGallery').addEventListener('click', galleryDialog);

// 그림 파일 가져오기
$('fileIn').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try { await importDialog(f); } catch (err) { console.error(err); toast('그림을 읽지 못했어요'); }
});
async function importDialog(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  let gif = null, src;
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) { try { gif = decodeGif(buf); } catch (e) { gif = null; } }
  if (gif && gif.frames.length) src = { w: gif.w, h: gif.h, rgba: gif.frames[0].rgba };
  else {
    const bmp = await createImageBitmap(new Blob([buf]));
    // 너무 큰 그림은 먼저 1024 안쪽으로
    const k = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.drawImage(bmp, 0, 0, w, h);
    src = { w, h, rgba: x.getImageData(0, 0, w, h).data };
  }
  const d = doc();
  const long = Math.max(src.w, src.h);
  const defLong = long <= M.MAX ? Math.max(M.MIN, long) : 32;
  const nw = M.clampSize(src.w >= src.h ? defLong : defLong * src.w / src.h), nh = M.clampSize(src.h >= src.w ? defLong : defLong * src.h / src.w);
  const st = { as: 'new', w: nw, h: nh, fit: 'contain', colors: long <= M.MAX ? 0 : 32, all: true };
  const body = `
    <p class="muted" style="margin:0;font-size:13px">${esc(file.name)} · ${src.w}×${src.h}${gif && gif.frames.length > 1 ? ` · GIF ${gif.frames.length}프레임` : ''}</p>
    <div class="segmented" id="iAs"><button type="button" data-v="new" aria-pressed="true">새 그림으로</button><button type="button" data-v="layer" aria-pressed="false">지금 그림에 새 레이어로 (${d.w}×${d.h})</button></div>
    <div class="two" id="iSize"><div class="field"><label for="iW">가로 칸</label><input class="input" id="iW" type="number" min="${M.MIN}" max="${M.MAX}" value="${nw}"></div>
    <div class="field"><label for="iH">세로 칸</label><input class="input" id="iH" type="number" min="${M.MIN}" max="${M.MAX}" value="${nh}"></div></div>
    <div class="row"><label class="inl">맞추기 <select class="input" id="iFit"><option value="contain">비율 유지</option><option value="stretch">꽉 채우기</option></select></label>
    <label class="inl">색 수 <select class="input" id="iCol">${[[0, '그대로'], [4, '4색'], [8, '8색'], [16, '16색'], [32, '32색'], [64, '64색']].map(([v, l]) => `<option value="${v}" ${v === st.colors ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    ${gif && gif.frames.length > 1 ? `<label class="inl" id="iAllL"><input type="checkbox" id="iAll" checked> 모든 프레임 가져오기 (최대 64장)</label>` : ''}
    <canvas class="imp-prev" id="iPrev"></canvas>`;
  const target = () => (st.as === 'new' ? [st.w, st.h] : [d.w, d.h]);
  const preview = () => {
    const [w, h] = target();
    const cel = IO.fitImage(src.rgba, src.w, src.h, w, h, st);
    const pc = $('iPrev'); pc.width = w; pc.height = h; pc.style.cssText = CHECK_BG;
    const x = pc.getContext('2d'), id = x.createImageData(w, h); id.data.set(celRGBA(cel, w * h)); x.putImageData(id, 0, 0);
    return cel;
  };
  const v = await dialog('그림 가져오기', body, [{ label: '취소', value: 'cancel', cls: 'ghost' }, { label: '가져오기', value: 'ok' }], (bd) => {
    preview();
    bd.querySelector('#iAs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      st.as = b.dataset.v;
      bd.querySelectorAll('#iAs button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      $('iSize').hidden = st.as !== 'new';
      const al = $('iAllL'); if (al) al.hidden = st.as !== 'new';
      preview();
    });
    const upd = () => { st.w = M.clampSize($('iW').value); st.h = M.clampSize($('iH').value); st.fit = $('iFit').value; st.colors = +$('iCol').value; if ($('iAll')) st.all = $('iAll').checked; preview(); };
    ['iW', 'iH', 'iFit', 'iCol', 'iAll'].forEach((id) => { const el = $(id); if (el) el.addEventListener('change', upd); });
  });
  if (v !== 'ok') return;
  const name = file.name.replace(/\.[^.]+$/, '').slice(0, 30) || '가져온 그림';
  if (st.as === 'new') {
    let nd;
    if (gif && gif.frames.length > 1 && st.all) {
      const r = IO.docFromGif(buf, st.w, st.h, { ...st, name });
      nd = r.doc;
      if (r.total > 64) toast(`프레임이 ${r.total}장이라 앞의 64장만 가져왔어요`);
    } else {
      nd = M.newDoc(st.w, st.h, name);
      nd.cels[0][0] = IO.fitImage(src.rgba, src.w, src.h, st.w, st.h, st);
    }
    nd.palette = IO.paletteFromDoc(nd, 48);
    if (!nd.palette.length) nd.palette = M.DEFAULT_PALETTE.slice();
    openNew(nd);
  } else {
    const cel = IO.fitImage(src.rgba, src.w, src.h, d.w, d.h, st);
    ed.structural(() => { ed.l = M.addLayer(d, ed.l + 1, name.slice(0, 20)); d.cels[ed.f][ed.l] = cel; }, '가져오기');
    refreshPanel(); draw();
  }
  toast('가져왔어요');
}

// ── 저장 ──
let saveTimer = 0, lastLen = 0;
function scheduleSave(soon) {
  $('saveDot').className = 'px-save wait'; $('saveDot').title = '저장 기다리는 중';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, soon ? 100 : 800);
}
function saveNow() {
  clearTimeout(saveTimer);
  if (!docId) return;
  const d = ed.float ? null : doc();
  let target = d;
  if (!target) { // 떠 있는 조각은 찍은 상태로 저장
    target = M.cloneDoc(doc());
    const fl = ed.float, c = (target.cels[fl.f][fl.l] || M.blank(target)).slice();
    O.stamp(c, target.w, target.h, fl, fl.x, fl.y); target.cels[fl.f][fl.l] = c;
  }
  const r = store.save(idx, docId, target);
  idx.cur = docId; store.saveIndex(idx);
  if (r.ok) {
    lastLen = r.len;
    $('saveDot').className = 'px-save'; $('saveDot').title = `저장됨 (${fmtN(r.len)}자)`;
    $('warn').hidden = true;
  } else saveFail(r);
  if (opt.tab === 'file') buildFile();
}
function saveFail(r) {
  lastLen = r.len || lastLen;
  $('saveDot').className = 'px-save bad';
  const w = $('warn');
  w.hidden = false;
  w.textContent = r.err === 'big'
    ? `⚠ 그림이 너무 커서 저장하지 못했어요 (${fmtN(r.len)}자 / ${fmtN(LIMIT)}자). 프레임·레이어를 줄이거나 '파일 → 프로젝트 파일 저장'으로 보관하세요.`
    : r.err === 'quota' ? '⚠ 브라우저 저장 공간이 가득 찼어요. 그림 목록에서 안 쓰는 그림을 지우거나 프로젝트 파일로 보관하세요.'
      : '⚠ 저장하지 못했어요: ' + (r.msg || r.err);
  $('saveDot').title = w.textContent;
}
let optTimer = 0;
function saveOpt() {
  clearTimeout(optTimer);
  optTimer = setTimeout(() => { opt.recent = ed.recent; store.saveIndex(idx); }, 300);
}
ed.onChange = (e) => {
  scheduleSave();
  if (e && e.t === 'cel' && opt.tab === 'frames' && !playing) buildFrames();
  else if (opt.tab !== 'file') refreshPanel();
  refreshUndo();
  buildColorsRecent();
};
function buildColorsRecent() { if (ed.recent.join() !== (buildColorsRecent.last || '')) { buildColorsRecent.last = ed.recent.join(); buildColors(); saveOpt(); } }
function refreshUndo() { $('bUndo').disabled = !ed.hist.length && !ed.float; $('bRedo').disabled = !ed.redoStack.length; }

function loadIntoEditor(d, id) {
  stopPlay();
  ed.load(d); docId = id; lastLen = 0; imgData = null;
  $('docName').textContent = d.name;
  idx.cur = id; store.saveIndex(idx);
  $('warn').hidden = true;
  fit(); buildColors(); refreshPanel(); refreshOpts(); refreshUndo();
}
function openNew(d) {
  if (docId) saveNow();
  const id = M.newId();
  loadIntoEditor(d, id);
  saveNow();
}
function openSaved(id) {
  if (docId) saveNow();
  let d;
  try { d = store.load(id); } catch (e) { toast('그림을 읽지 못했어요: ' + e.message); return false; }
  if (!d) { toast('그림을 찾지 못했어요'); return false; }
  loadIntoEditor(d, id);
  $('saveDot').className = 'px-save';
  return true;
}

// ── 단추·단축키 ──
$('bUndo').addEventListener('click', () => { ed.undo(); refreshOpts(); draw(); refreshUndo(); });
$('bRedo').addEventListener('click', () => { ed.redo(); refreshOpts(); draw(); refreshUndo(); });
$('zIn').addEventListener('click', () => zoomStep(1));
$('zOut').addEventListener('click', () => zoomStep(-1));
$('zFit').addEventListener('click', fit);
$('vGrid').addEventListener('click', () => { opt.grid = !opt.grid; $('vGrid').setAttribute('aria-pressed', String(opt.grid)); saveOpt(); draw(); });
$('vOnion').addEventListener('click', () => { opt.onion = !opt.onion; $('vOnion').setAttribute('aria-pressed', String(opt.onion)); saveOpt(); draw(); if (opt.tab === 'frames') buildFrames(); });

const KEYS = { b: 'pen', e: 'eraser', g: 'fill', l: 'line', u: 'rect', o: 'ellipse', i: 'picker', m: 'select', h: 'hand' };
document.addEventListener('keydown', (e) => {
  if (dlg.open) return;
  const tg = e.target;
  if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return;
  const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  let done = true;
  if (mod && k === 'z') { e.shiftKey ? ed.redo() : ed.undo(); refreshUndo(); refreshOpts(); }
  else if (mod && k === 'y') { ed.redo(); refreshUndo(); refreshOpts(); }
  else if (mod && k === 'a') { ed.selectAll(); if (ed.tool !== 'select') { ed.tool = 'select'; buildTools(); } refreshOpts(); }
  else if (mod && k === 'c') { if (ed.copy()) toast('복사했어요'); refreshOpts(); }
  else if (mod && k === 'x') { ed.cut(); refreshOpts(); }
  else if (mod && k === 'v') { if (ed.paste()) { buildTools(); refreshOpts(); } }
  else if (mod && k === 'd') { ed.deselect(); refreshOpts(); }
  else if (mod) done = false;
  else if (KEYS[k] && !e.altKey) setTool(KEYS[k]);
  else if (e.key === '[') { ed.size = opt.size = Math.max(1, ed.size - 1); refreshOpts(); saveOpt(); }
  else if (e.key === ']') { ed.size = opt.size = Math.min(4, ed.size + 1); refreshOpts(); saveOpt(); }
  else if (k === 'x') setColor(ed.color ? 0 : lastColor, false);
  else if (e.key === '#' || (e.shiftKey && e.code === 'Digit3')) $('vGrid').click();
  else if (e.key === '0') fit();
  else if (e.key === '+' || e.key === '=') zoomStep(1);
  else if (e.key === '-' || e.key === '_') zoomStep(-1);
  else if (e.key === ',') { stopPlay(); goFrame(ed.f - 1); }
  else if (e.key === '.') { stopPlay(); goFrame(ed.f + 1); }
  else if (e.key === 'Enter') { if (ed.float) { ed.commitFloat(); refreshOpts(); } else playing ? stopPlay() : startPlay(); }
  else if (e.key === 'Escape') { if (ed.stroke) { ed.cancelStroke(); drawing = false; } else if (ed.float) ed.cancelFloat(); else ed.sel = null; refreshOpts(); }
  else if (e.key === 'Delete' || e.key === 'Backspace') { ed.erase(); refreshOpts(); }
  else if (e.key.startsWith('Arrow') && (ed.sel || ed.float)) {
    const n = e.shiftKey ? 4 : 1;
    ed.nudge(e.key === 'ArrowLeft' ? -n : e.key === 'ArrowRight' ? n : 0, e.key === 'ArrowUp' ? -n : e.key === 'ArrowDown' ? n : 0);
    refreshOpts();
  } else if (e.key === ' ') { spaceDown = true; cv.style.cursor = 'grab'; }
  else done = false;
  if (done) { e.preventDefault(); draw(); }
});
document.addEventListener('keyup', (e) => { if (e.key === ' ') { spaceDown = false; cv.style.cursor = ed.tool === 'hand' ? 'grab' : 'crosshair'; } });
window.addEventListener('pagehide', saveNow);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
new ResizeObserver(resize).observe(stage);
new MutationObserver(() => { checkerPat = null; draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

// ── 시작 ──
$('bUndo').innerHTML = ICON.undo; $('bRedo').innerHTML = ICON.redo;
$('vGrid').innerHTML = ICON.grid; $('vOnion').innerHTML = ICON.onion;
$('vGrid').setAttribute('aria-pressed', String(opt.grid));
$('vOnion').setAttribute('aria-pressed', String(opt.onion));
buildTools();
cv.style.cursor = ed.tool === 'hand' ? 'grab' : 'crosshair';
resize();
{
  // 목록에 없는 그림 키가 남아 있으면 무시, 마지막 그림 열기
  const ok = idx.cur && idx.list.some((m) => m.id === idx.cur) && openSaved(idx.cur);
  if (!ok) {
    if (idx.list.length && openSaved(idx.list[0].id)) { /* 열림 */ }
    else openNew(M.newDoc(32, 32, '첫 그림'));
  }
}
if (ed.tool === 'picker' || ed.tool === 'hand') setTool('pen');
// 시험용
window.__px = { ed, store, idx, view, M, encode, decode, saveNow, openNew };
