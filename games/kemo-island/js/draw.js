// 케모미미 꿈섬 개척기: 그림 (땅 조각 캐시, 물건, 몬스터, 아이템 그림)
import { T, ITEMS, OBJ_LIST, FRIENDS } from './data.js';
import { hash } from './world.js';
import { drawChibi, rr } from '../../../assets/kemo/char.js';

const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const TCOL = {
  [T.DEEP]: '#2f5f9e', [T.WATER]: '#55a6d8', [T.SAND]: '#f2dca2', [T.GRASS]: '#7fc66c', [T.FOREST]: '#4e9a55', [T.DIRT]: '#a07a52',
  [T.CLIFF]: '#a596a8', [T.FOG]: '#cfc6ec', [T.BRIDGE]: '#c08a58', [T.FWOOD]: '#d39a62', [T.FSTONE]: '#bdb8ca', [T.FBRICK]: '#c9705a', [T.FRUG]: '#c890dc',
  [T.PIT]: '#0c0818', [T.RUIN]: '#9c97a6', [T.ICE]: '#cfefff',
  [T.SNOW]: '#eef3fb', [T.DSAND]: '#ecc678', [T.LAVA]: '#f2662a', [T.ASH]: '#75666e', [T.SBRIDGE]: '#8a8496', [T.FSAND]: '#e0b878', [T.FOBS]: '#3e3050', [T.FCLOUD]: '#f4f6ff', [T.PYR]: '#d8a860'
};
const LEVEL = { [T.DEEP]: 0, [T.WATER]: 1, [T.LAVA]: 1, [T.SAND]: 2, [T.GRASS]: 3, [T.DIRT]: 3, [T.SNOW]: 3, [T.DSAND]: 3, [T.ASH]: 3, [T.FOREST]: 4 };
export function tileColor(t, theme) {
  if (t === T.DFLOOR) return theme ? theme.floor : '#3a4a6a';
  if (t === T.DWALL) return theme ? theme.wall : '#1e2640';
  if (t === T.DWATER) return theme ? theme.water : '#2a6a9a';
  return TCOL[t] || '#000';
}

// ───────── 땅 조각 (8×8칸) ─────────
export function renderChunk(cv, A, cx, cy, s, theme) {
  const n = 8, px = Math.ceil(n * s);
  if (cv.width !== px) { cv.width = px; cv.height = px; }
  const c = cv.getContext('2d');
  c.clearRect(0, 0, px, px);
  for (let ly = 0; ly < n; ly++) for (let lx = 0; lx < n; lx++) {
    const x = cx * n + lx, y = cy * n + ly;
    drawTile(c, A, x, y, lx * s, ly * s, s, theme);
  }
}
function drawTile(c, A, x, y, X, Y, s, theme) {
  const t = A.t(x, y), h = hash(x, y, 77), h2 = hash(x, y, 78);
  const S = Math.ceil(s) + 0.5;
  if (A.kind === 'dungeon') return drawDunTile(c, A, x, y, X, Y, s, theme, t, h);
  if (LEVEL[t] != null) {
    const L = LEVEL[t];
    const nb = [A.t(x, y - 1), A.t(x + 1, y), A.t(x, y + 1), A.t(x - 1, y)].map((v) => (LEVEL[v] ?? (v === T.CLIFF || v === T.RUIN || v === T.PYR || v === T.FOG ? 3 : FLOORISH(v) ? 3 : 1)));
    const nt = [A.t(x, y - 1), A.t(x + 1, y), A.t(x, y + 1), A.t(x - 1, y)];
    let low = L, lowT = t;
    nb.forEach((v, k) => { if (v < low) { low = v; lowT = nt[k] === T.BRIDGE ? T.WATER : nt[k]; } });
    if (low < L) { c.fillStyle = TCOL[LEVEL[lowT] != null ? lowT : T.WATER]; c.fillRect(X, Y, S, S); }
    if (t === T.LAVA && low < L) { c.fillStyle = TCOL[T.WATER]; c.fillRect(X, Y, S, S); }
    const r = s * 0.42;
    const rad = [nb[0] < L && nb[3] < L ? r : 0, nb[0] < L && nb[1] < L ? r : 0, nb[2] < L && nb[1] < L ? r : 0, nb[2] < L && nb[3] < L ? r : 0];
    c.fillStyle = TCOL[t];
    c.beginPath();
    if (c.roundRect) c.roundRect(X, Y, S, S, rad); else c.rect(X, Y, S, S);
    c.fill();
    // 무늬
    if (t === T.GRASS || t === T.FOREST) {
      c.strokeStyle = t === T.GRASS ? 'rgba(60,130,60,.45)' : 'rgba(30,80,40,.5)'; c.lineWidth = Math.max(1, s * 0.04);
      for (let k = 0; k < 2; k++) { const gx = X + s * (0.2 + hash(x, y, 80 + k) * 0.6), gy = Y + s * (0.3 + hash(x, y, 90 + k) * 0.55); c.beginPath(); c.moveTo(gx - s * 0.05, gy); c.lineTo(gx - s * 0.08, gy - s * 0.12); c.moveTo(gx, gy); c.lineTo(gx, gy - s * 0.15); c.moveTo(gx + s * 0.05, gy); c.lineTo(gx + s * 0.09, gy - s * 0.11); c.stroke(); }
      if (h > 0.9 && t === T.GRASS) { c.fillStyle = h2 > 0.5 ? '#fff6' : '#ffe58a99'; c.beginPath(); c.arc(X + s * 0.7, Y + s * 0.3, s * 0.05, 0, 7); c.fill(); }
    } else if (t === T.SAND) {
      c.fillStyle = 'rgba(200,160,90,.35)';
      for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(X + s * hash(x, y, 100 + k), Y + s * hash(x, y, 110 + k), s * 0.035, 0, 7); c.fill(); }
    } else if (t === T.SNOW) {
      c.fillStyle = 'rgba(170,190,230,.35)';
      for (let k = 0; k < 2; k++) { c.beginPath(); c.ellipse(X + s * hash(x, y, 100 + k), Y + s * hash(x, y, 110 + k), s * 0.12, s * 0.05, 0, 0, 7); c.fill(); }
      if (h > 0.85) { c.fillStyle = '#fff'; c.beginPath(); c.arc(X + s * 0.3, Y + s * 0.6, s * 0.04, 0, 7); c.fill(); }
    } else if (t === T.DSAND) {
      c.strokeStyle = 'rgba(190,130,60,.35)'; c.lineWidth = Math.max(1, s * 0.04);
      const yy = Y + s * (0.3 + h * 0.4); c.beginPath(); c.moveTo(X + s * 0.1, yy); c.quadraticCurveTo(X + s * 0.5, yy - s * 0.12, X + s * 0.9, yy); c.stroke();
    } else if (t === T.ASH) {
      c.fillStyle = 'rgba(40,30,40,.35)';
      for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(X + s * hash(x, y, 100 + k), Y + s * hash(x, y, 110 + k), s * 0.04, 0, 7); c.fill(); }
      if (h > 0.93) { c.fillStyle = '#ff8a3a'; c.beginPath(); c.arc(X + s * 0.6, Y + s * 0.4, s * 0.035, 0, 7); c.fill(); }
    } else if (t === T.LAVA) {
      c.fillStyle = '#ffb03a'; c.beginPath(); c.ellipse(X + s * (0.3 + h * 0.4), Y + s * (0.3 + h2 * 0.4), s * 0.2, s * 0.1, h * 3, 0, 7); c.fill();
      c.fillStyle = 'rgba(120,20,10,.35)'; c.beginPath(); c.arc(X + s * h2, Y + s * h, s * 0.12, 0, 7); c.fill();
    } else if (t === T.DIRT) {
      c.fillStyle = 'rgba(70,45,25,.35)'; c.beginPath(); c.ellipse(X + s / 2, Y + s / 2, s * 0.32, s * 0.22, 0, 0, 7); c.fill();
    } else if (t === T.WATER || t === T.DEEP) {
      // 물가 거품
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = Math.max(1.2, s * 0.06); c.lineCap = 'round';
      const land = (v) => LEVEL[v] >= 2 || v === T.CLIFF || v === T.FOG || v === T.RUIN;
      if (t === T.WATER) {
        if (land(nt[0])) { c.beginPath(); c.moveTo(X + s * 0.1, Y + s * 0.12); c.lineTo(X + s * 0.9, Y + s * 0.12); c.stroke(); }
        if (land(nt[2])) { c.beginPath(); c.moveTo(X + s * 0.1, Y + s * 0.88); c.lineTo(X + s * 0.9, Y + s * 0.88); c.stroke(); }
        if (land(nt[1])) { c.beginPath(); c.moveTo(X + s * 0.88, Y + s * 0.1); c.lineTo(X + s * 0.88, Y + s * 0.9); c.stroke(); }
        if (land(nt[3])) { c.beginPath(); c.moveTo(X + s * 0.12, Y + s * 0.1); c.lineTo(X + s * 0.12, Y + s * 0.9); c.stroke(); }
      }
      if (h > 0.8) { c.strokeStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.moveTo(X + s * 0.25, Y + s * 0.5); c.quadraticCurveTo(X + s * 0.4, Y + s * 0.4, X + s * 0.55, Y + s * 0.5); c.stroke(); }
    }
    return;
  }
  // 그 밖의 땅
  const under = A.base ? A.base.tile[A.i(x, y)] : T.GRASS;
  switch (t) {
    case T.CLIFF: {
      const below = A.t(x, y + 1) !== T.CLIFF;
      c.fillStyle = TCOL[LEVEL[under] != null && under !== T.CLIFF ? under : T.GRASS]; c.fillRect(X, Y, S, S);
      c.fillStyle = '#7a6a82'; c.fillRect(X, Y, S, S);
      c.fillStyle = '#a99bb0'; c.fillRect(X, Y, S, below ? s * 0.55 : S);
      if (below) { c.fillStyle = '#6a5a72'; c.fillRect(X, Y + s * 0.55, S, s * 0.45); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(X + s * 0.2, Y + s * 0.62, s * 0.08, s * 0.3); c.fillRect(X + s * 0.62, Y + s * 0.7, s * 0.08, s * 0.24); }
      c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(X + s * 0.1 + h * s * 0.4, Y + s * 0.15, s * 0.25, s * 0.08);
      if (A.t(x, y - 1) !== T.CLIFF) { const up = A.t(x, y - 1); c.fillStyle = up === T.SNOW || up === T.FOG ? '#f4f8ff' : up === T.DSAND ? '#ecc678' : up === T.ASH || up === T.LAVA ? '#8a7a80' : '#86c070'; c.fillRect(X, Y, S, s * 0.1); }
      break;
    }
    case T.RUIN: {
      const below = A.t(x, y + 1) !== T.RUIN;
      c.fillStyle = '#8a8496'; c.fillRect(X, Y, S, S);
      c.fillStyle = below ? '#6f6880' : '#9c97a6'; c.fillRect(X, Y + (below ? s * 0.5 : 0), S, below ? s * 0.5 : S);
      c.strokeStyle = 'rgba(40,30,50,.35)'; c.lineWidth = 1;
      c.strokeRect(X + 0.5, Y + 0.5, s - 1, s * 0.5 - 1); if (below) c.strokeRect(X + 0.5 + (h > 0.5 ? s * 0.5 : 0), Y + s * 0.5, s * 0.5, s * 0.5 - 1);
      if (h > 0.6) { c.fillStyle = 'rgba(90,160,80,.6)'; c.beginPath(); c.arc(X + s * h, Y + s * 0.2, s * 0.12, 0, 7); c.fill(); }
      break;
    }
    case T.PYR: {
      const below = A.t(x, y + 1) !== T.PYR, edge = A.t(x - 1, y) !== T.PYR || A.t(x + 1, y) !== T.PYR;
      c.fillStyle = TCOL[T.DSAND]; c.fillRect(X, Y, S, S);
      c.fillStyle = below ? '#b8884a' : '#d8a860'; c.fillRect(X, Y, S, S);
      c.fillStyle = edge ? '#e8c080' : '#dcb06a'; c.fillRect(X, Y, S, s * 0.5);
      c.strokeStyle = 'rgba(110,70,30,.35)'; c.lineWidth = 1; c.strokeRect(X + 0.5 + ((y % 2) ? s * 0.5 : 0), Y + 0.5, s * 0.5, s * 0.5 - 1); c.strokeRect(X + 0.5, Y + s * 0.5, s - 1, s * 0.5 - 1);
      break;
    }
    case T.FOG: {
      c.fillStyle = '#d9d2f0'; c.fillRect(X, Y, S, S);
      for (let k = 0; k < 3; k++) {
        const a = hash(x, y, 120 + k), b = hash(x, y, 130 + k);
        c.fillStyle = k === 2 ? 'rgba(190,178,230,.5)' : 'rgba(255,255,255,.55)';
        c.beginPath(); c.arc(X + s * a, Y + s * b, s * (0.3 + hash(x, y, 140 + k) * 0.35), 0, 7); c.fill();
      }
      break;
    }
    case T.BRIDGE: case T.FWOOD: {
      if (t === T.BRIDGE) { c.fillStyle = TCOL[T.WATER]; c.fillRect(X, Y, S, S); }
      c.fillStyle = t === T.BRIDGE ? '#b98250' : '#d39a62'; c.fillRect(X + (t === T.BRIDGE ? s * 0.04 : 0), Y, t === T.BRIDGE ? s * 0.92 : S, S);
      c.strokeStyle = 'rgba(90,50,20,.45)'; c.lineWidth = Math.max(1, s * 0.03);
      const horiz = t === T.BRIDGE ? (A.t(x - 1, y) === T.BRIDGE || A.t(x + 1, y) === T.BRIDGE) && !(A.t(x, y - 1) === T.BRIDGE || A.t(x, y + 1) === T.BRIDGE) : false;
      for (let k = 1; k < 4; k++) { c.beginPath(); if (horiz) { c.moveTo(X + s * k / 4, Y); c.lineTo(X + s * k / 4, Y + s); } else { c.moveTo(X, Y + s * k / 4); c.lineTo(X + s, Y + s * k / 4); } c.stroke(); }
      if (t === T.BRIDGE) { c.fillStyle = '#7a4a28'; for (const [a, b] of [[0.06, 0.06], [0.86, 0.06], [0.06, 0.86], [0.86, 0.86]]) c.fillRect(X + s * a, Y + s * b, s * 0.08, s * 0.08); }
      break;
    }
    case T.FSTONE: {
      c.fillStyle = TCOL[T.GRASS]; c.fillRect(X, Y, S, S);
      c.fillStyle = '#c4bfd0';
      for (const [a, b, w, hh] of [[0.05, 0.05, 0.42, 0.42], [0.53, 0.05, 0.42, 0.42], [0.05, 0.53, 0.42, 0.42], [0.53, 0.53, 0.42, 0.42]]) { rr(c, X + s * a, Y + s * b, s * w, s * hh, s * 0.08); c.fill(); }
      break;
    }
    case T.FBRICK: {
      c.fillStyle = '#b55a46'; c.fillRect(X, Y, S, S);
      c.fillStyle = '#d27a62';
      for (let r2 = 0; r2 < 3; r2++) for (let k = -1; k < 2; k++) c.fillRect(X + s * (k * 0.5 + (r2 % 2) * 0.25) + 1, Y + s * r2 / 3 + 1, s * 0.5 - 2, s / 3 - 2);
      break;
    }
    case T.SBRIDGE: {
      c.fillStyle = TCOL[T.LAVA]; c.fillRect(X, Y, S, S);
      c.fillStyle = '#9c97a6'; c.fillRect(X + s * 0.04, Y, s * 0.92, S);
      c.strokeStyle = 'rgba(40,30,50,.4)'; c.lineWidth = Math.max(1, s * 0.03);
      c.strokeRect(X + s * 0.08, Y + s * 0.05, s * 0.4, s * 0.42); c.strokeRect(X + s * 0.52, Y + s * 0.05, s * 0.4, s * 0.42); c.strokeRect(X + s * 0.25, Y + s * 0.52, s * 0.5, s * 0.42);
      break;
    }
    case T.FSAND: case T.FOBS: case T.FCLOUD: {
      const base = A.base ? A.base.tile[A.i(x, y)] : T.GRASS;
      c.fillStyle = TCOL[LEVEL[base] >= 2 ? base : T.GRASS]; c.fillRect(X, Y, S, S);
      c.fillStyle = TCOL[t];
      if (t === T.FCLOUD) { for (const [a, b] of [[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7], [0.5, 0.5]]) { c.beginPath(); c.arc(X + s * a, Y + s * b, s * 0.3, 0, 7); c.fill(); } }
      else { rr(c, X + s * 0.03, Y + s * 0.03, s * 0.94, s * 0.94, s * 0.08); c.fill(); c.strokeStyle = t === T.FOBS ? 'rgba(160,120,220,.4)' : 'rgba(150,100,40,.35)'; c.lineWidth = Math.max(1, s * 0.03); c.beginPath(); c.moveTo(X + s * 0.5, Y + s * 0.05); c.lineTo(X + s * 0.5, Y + s * 0.95); c.moveTo(X + s * 0.05, Y + s * 0.5); c.lineTo(X + s * 0.95, Y + s * 0.5); c.stroke(); }
      break;
    }
    case T.FRUG: {
      c.fillStyle = '#c890dc'; c.fillRect(X, Y, S, S);
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = Math.max(1, s * 0.05); c.strokeRect(X + s * 0.15, Y + s * 0.15, s * 0.7, s * 0.7);
      break;
    }
    default: c.fillStyle = TCOL[t] || '#333'; c.fillRect(X, Y, S, S);
  }
}
const FLOORISH = (v) => v === T.BRIDGE || v === T.FWOOD || v === T.FSTONE || v === T.FBRICK || v === T.FRUG || v === T.SBRIDGE || v === T.FSAND || v === T.FOBS || v === T.FCLOUD;
function drawDunTile(c, A, x, y, X, Y, s, th, t, h) {
  const S = Math.ceil(s) + 0.5;
  if (t === T.DWALL) {
    const below = A.t(x, y + 1) !== T.DWALL;
    c.fillStyle = th.wall; c.fillRect(X, Y, S, S);
    if (below) {
      c.fillStyle = th.top; c.fillRect(X, Y + s * 0.35, S, s * 0.65);
      c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 1;
      c.strokeRect(X + 0.5, Y + s * 0.35 + 0.5, s * 0.5, s * 0.32); c.strokeRect(X + s * 0.5 + 0.5, Y + s * 0.35 + 0.5, s * 0.5 - 1, s * 0.32);
      c.strokeRect(X + s * 0.25 + 0.5, Y + s * 0.67 + 0.5, s * 0.5, s * 0.32);
    } else if (h > 0.85) { c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(X + s * 0.3, Y + s * 0.3, s * 0.3, s * 0.3); }
    return;
  }
  if (t === T.DICE) {
    c.fillStyle = th.ice || '#cfeaff'; c.fillRect(X, Y, S, S);
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(1, s * 0.05);
    c.beginPath(); c.moveTo(X + s * (0.15 + h * 0.2), Y + s * 0.25); c.lineTo(X + s * (0.45 + h * 0.2), Y + s * 0.15); c.stroke();
    c.strokeStyle = 'rgba(80,120,180,.2)'; c.lineWidth = 1; c.strokeRect(X + 0.5, Y + 0.5, s - 1, s - 1);
    return;
  }
  if (t === T.DLAVA) {
    c.fillStyle = '#e8501e'; c.fillRect(X, Y, S, S);
    c.fillStyle = '#ffb03a'; c.beginPath(); c.ellipse(X + s * (0.3 + h * 0.4), Y + s * 0.5, s * 0.22, s * 0.1, h * 3, 0, 7); c.fill();
    if (A.t(x, y - 1) !== T.DLAVA) { c.fillStyle = 'rgba(60,10,0,.4)'; c.fillRect(X, Y, S, s * 0.15); }
    return;
  }
  if (t === T.PIT) { if (th.pit) { c.fillStyle = th.pit; c.fillRect(X, Y, S, S); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(X + s * h, Y + s * 0.5, s * 0.18, 0, 7); c.fill(); return; } c.fillStyle = '#0a0614'; c.fillRect(X, Y, S, S); if (A.t(x, y - 1) !== T.PIT) { c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(X, Y, S, s * 0.15); } return; }
  if (t === T.DWATER) {
    c.fillStyle = th.water; c.fillRect(X, Y, S, S);
    c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = Math.max(1, s * 0.05);
    c.beginPath(); c.moveTo(X + s * 0.2, Y + s * (0.3 + h * 0.4)); c.quadraticCurveTo(X + s * 0.4, Y + s * (0.2 + h * 0.4), X + s * 0.6, Y + s * (0.3 + h * 0.4)); c.stroke();
    return;
  }
  c.fillStyle = (x + y) % 2 ? th.floor : th.floor2; c.fillRect(X, Y, S, S);
  c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 1; c.strokeRect(X + 0.5, Y + 0.5, s - 1, s - 1);
  if (h > 0.88) { c.fillStyle = 'rgba(255,255,255,.07)'; c.beginPath(); c.arc(X + s * 0.6, Y + s * 0.4, s * 0.12, 0, 7); c.fill(); }
  if (A.t(x, y - 1) === T.DWALL) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X, Y, S, s * 0.18); }
}

// ───────── 물건 ─────────
const STATIC_SKIP = new Set(['campfire', 'torch', 'altar', 'brazier', 'wtorch', 'cage', 'flag', 'spike', 'door', 'wchest', 'dchest', 'lever', 'furnace', 'lamp', 'streetlamp', 'frozen', 'jet', 'crystal', 'rainbow', 'dreamgate', 'lava_lamp', 'fireplace', 'fountain', 'onsen', 'clock', 'xtree', 'forge', 'ice_lamp', 'turret']);
const spriteCache = new Map();
let cacheS = 0;
export function clearSprites() { spriteCache.clear(); }
// 칸 왼쪽 위가 (X, Y), 칸 크기 s
export function drawObj(c, id, X, Y, s, o = {}) {
  if (!STATIC_SKIP.has(id) && !o.nocache) {
    const dpr = o.dpr || 1;
    if (cacheS !== s * dpr) { spriteCache.clear(); cacheS = s * dpr; }
    const key = id + (o.v != null ? ':' + o.v : '');
    let sp = spriteCache.get(key);
    if (!sp) {
      sp = (typeof OffscreenCanvas !== 'undefined') ? new OffscreenCanvas(Math.ceil(s * 2 * dpr), Math.ceil(s * 3 * dpr)) : Object.assign(document.createElement('canvas'), { width: Math.ceil(s * 2 * dpr), height: Math.ceil(s * 3 * dpr) });
      const cc = sp.getContext('2d'); cc.scale(dpr, dpr);
      objArt(cc, id, s * 0.5, s * 2, s, { ...o, t: 0 });
      spriteCache.set(key, sp);
    }
    c.drawImage(sp, X - s * 0.5, Y - s * 2, s * 2, s * 3);
    return;
  }
  objArt(c, id, X, Y, s, o);
}
function shadow(c, X, Y, s, w = 0.4, hh = 0.13) { c.fillStyle = 'rgba(20,30,20,.22)'; c.beginPath(); c.ellipse(X + s / 2, Y + s * 0.85, s * w, s * hh, 0, 0, 7); c.fill(); }
function circ(c, x, y, r, f) { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
function flame(c, x, y, s, t, k = 1) {
  const f = Math.sin(t * 18) * 0.06 + Math.sin(t * 11) * 0.05;
  c.fillStyle = '#ff8a3a'; c.beginPath(); c.ellipse(x, y - s * 0.12 * k, s * 0.13 * k, s * (0.2 + f) * k, 0, 0, 7); c.fill();
  c.fillStyle = '#ffd86a'; c.beginPath(); c.ellipse(x, y - s * 0.08 * k, s * 0.07 * k, s * (0.12 + f) * k, 0, 0, 7); c.fill();
}
function objArt(c, id, X, Y, s, o) {
  const v = o.v || 0, t = o.t || 0;
  const cx = X + s / 2;
  c.lineCap = 'round'; c.lineJoin = 'round';
  switch (id) {
    case 'tree': {
      shadow(c, X, Y, s, 0.42);
      c.fillStyle = '#8a5a34'; c.fillRect(cx - s * 0.09, Y + s * 0.3, s * 0.18, s * 0.55);
      const g1 = ['#3f9a4a', '#4aa850', '#3a8f52'][v % 3], g2 = ['#5fbf5a', '#6ccc62', '#58b86a'][v % 3];
      circ(c, cx - s * 0.25, Y + s * 0.05, s * 0.34, g1); circ(c, cx + s * 0.25, Y + s * 0.05, s * 0.34, g1); circ(c, cx, Y - s * 0.3, s * 0.42, g1);
      circ(c, cx - s * 0.12, Y - s * 0.38, s * 0.22, g2); circ(c, cx + s * 0.2, Y - s * 0.05, s * 0.16, g2);
      if (v % 4 === 1) { circ(c, cx + s * 0.18, Y + s * 0.12, s * 0.07, '#e84a4a'); circ(c, cx - s * 0.26, Y - s * 0.1, s * 0.07, '#e84a4a'); }
      break;
    }
    case 'pine': {
      shadow(c, X, Y, s, 0.36);
      c.fillStyle = '#7a4a2a'; c.fillRect(cx - s * 0.08, Y + s * 0.5, s * 0.16, s * 0.35);
      const cols = ['#2f7a48', '#378a52', '#4a9a60'];
      for (let k = 0; k < 3; k++) { c.fillStyle = cols[k]; c.beginPath(); const yy = Y + s * (0.6 - k * 0.42), w = s * (0.5 - k * 0.1); c.moveTo(cx - w, yy); c.lineTo(cx, yy - s * 0.6); c.lineTo(cx + w, yy); c.closePath(); c.fill(); }
      break;
    }
    case 'palm': {
      shadow(c, X, Y, s, 0.3);
      c.strokeStyle = '#a7784a'; c.lineWidth = s * 0.13;
      c.beginPath(); c.moveTo(cx, Y + s * 0.85); c.quadraticCurveTo(cx + s * 0.25, Y + s * 0.2, cx + s * 0.05, Y - s * 0.5); c.stroke();
      c.strokeStyle = '#3fa65a'; c.lineWidth = s * 0.12;
      for (const a of [-2.6, -2, -1.2, -0.5, 0.2]) { c.beginPath(); c.moveTo(cx + s * 0.05, Y - s * 0.5); c.quadraticCurveTo(cx + Math.cos(a) * s * 0.5, Y - s * 0.75 + Math.sin(a) * s * 0.2, cx + Math.cos(a) * s * 0.7, Y - s * 0.35 + Math.sin(a) * s * 0.35 + s * 0.2); c.stroke(); }
      circ(c, cx - s * 0.04, Y - s * 0.4, s * 0.08, '#8a5a2a'); circ(c, cx + s * 0.12, Y - s * 0.38, s * 0.08, '#7a4a20');
      break;
    }
    case 'bush': case 'bush_e':
      shadow(c, X, Y, s, 0.38);
      circ(c, cx - s * 0.18, Y + s * 0.5, s * 0.26, '#3f9a4a'); circ(c, cx + s * 0.18, Y + s * 0.5, s * 0.26, '#3f9a4a'); circ(c, cx, Y + s * 0.32, s * 0.3, '#4fae55');
      if (id === 'bush') for (const [a, b] of [[-0.2, 0.3], [0.15, 0.45], [0.05, 0.2], [-0.25, 0.55], [0.25, 0.3]]) circ(c, cx + s * a, Y + s * b, s * 0.06, '#e8435a');
      break;
    case 'twig':
      c.strokeStyle = '#8a5a34'; c.lineWidth = s * 0.07;
      c.beginPath(); c.moveTo(X + s * 0.25, Y + s * 0.7); c.lineTo(X + s * 0.75, Y + s * 0.45); c.moveTo(X + s * 0.5, Y + s * 0.58); c.lineTo(X + s * 0.55, Y + s * 0.4); c.moveTo(X + s * 0.3, Y + s * 0.45); c.lineTo(X + s * 0.65, Y + s * 0.72); c.stroke();
      break;
    case 'pebble':
      circ(c, X + s * 0.4, Y + s * 0.6, s * 0.12, '#9a96a6'); circ(c, X + s * 0.6, Y + s * 0.66, s * 0.09, '#b4b0c0'); circ(c, X + s * 0.37, Y + s * 0.56, s * 0.04, '#d8d4e4');
      break;
    case 'tuft':
      c.strokeStyle = '#3e9a48'; c.lineWidth = s * 0.06;
      for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(cx + k * s * 0.08, Y + s * 0.75); c.quadraticCurveTo(cx + k * s * 0.1, Y + s * 0.5, cx + k * s * 0.16, Y + s * (0.3 + Math.abs(k) * 0.08)); c.stroke(); }
      break;
    case 'flower': {
      const pc = ['#ff8fb4', '#ffd45a', '#8fb4ff', '#ffffff', '#c89aff'][v % 5];
      c.strokeStyle = '#3e9a48'; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(cx, Y + s * 0.8); c.lineTo(cx, Y + s * 0.45); c.stroke();
      for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28; circ(c, cx + Math.cos(a) * s * 0.11, Y + s * 0.4 + Math.sin(a) * s * 0.11, s * 0.09, pc); }
      circ(c, cx, Y + s * 0.4, s * 0.07, '#ffb43a');
      break;
    }
    case 'mushroom':
      c.fillStyle = '#f4ead8'; c.fillRect(cx - s * 0.07, Y + s * 0.45, s * 0.14, s * 0.3);
      c.fillStyle = '#e04a4a'; c.beginPath(); c.ellipse(cx, Y + s * 0.47, s * 0.24, s * 0.17, 0, Math.PI, 0); c.fill();
      circ(c, cx - s * 0.1, Y + s * 0.4, s * 0.04, '#fff'); circ(c, cx + s * 0.08, Y + s * 0.37, s * 0.05, '#fff');
      break;
    case 'shell':
      c.fillStyle = '#ffc0cc'; c.beginPath(); c.moveTo(cx, Y + s * 0.72); c.arc(cx, Y + s * 0.72, s * 0.22, Math.PI * 1.1, Math.PI * 1.9); c.closePath(); c.fill();
      c.strokeStyle = '#e88aa0'; c.lineWidth = s * 0.03; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(cx, Y + s * 0.72); c.lineTo(cx + k * s * 0.07, Y + s * 0.53); c.stroke(); }
      break;
    case 'driftwood':
      c.fillStyle = '#b8946a'; rr(c, X + s * 0.15, Y + s * 0.5, s * 0.7, s * 0.2, s * 0.1); c.fill();
      c.strokeStyle = '#8a6a4a'; c.lineWidth = s * 0.03; c.beginPath(); c.moveTo(X + s * 0.3, Y + s * 0.6); c.lineTo(X + s * 0.7, Y + s * 0.6); c.stroke();
      break;
    case 'rock': case 'copper_rock':
      shadow(c, X, Y, s, 0.4);
      c.fillStyle = '#8f8a9e'; c.beginPath(); c.ellipse(cx, Y + s * 0.55, s * 0.4, s * 0.32, 0, 0, 7); c.fill();
      c.fillStyle = '#aaa6b8'; c.beginPath(); c.ellipse(cx - s * 0.06, Y + s * 0.46, s * 0.3, s * 0.2, 0, 0, 7); c.fill();
      if (id === 'copper_rock') for (const [a, b] of [[-0.15, 0.5], [0.14, 0.6], [0.05, 0.4], [-0.02, 0.68]]) circ(c, cx + s * a, Y + s * b, s * 0.065, '#e8894a');
      break;
    case 'boulder':
      shadow(c, X, Y, s, 0.5, 0.16);
      c.fillStyle = '#6f6a80'; c.beginPath(); c.ellipse(cx, Y + s * 0.45, s * 0.52, s * 0.5, 0, 0, 7); c.fill();
      c.fillStyle = '#8f8aa2'; c.beginPath(); c.ellipse(cx - s * 0.1, Y + s * 0.3, s * 0.36, s * 0.3, 0, 0, 7); c.fill();
      c.strokeStyle = 'rgba(40,30,50,.4)'; c.lineWidth = s * 0.04; c.beginPath(); c.moveTo(cx + s * 0.1, Y + s * 0.2); c.lineTo(cx + s * 0.2, Y + s * 0.5); c.lineTo(cx + s * 0.1, Y + s * 0.7); c.stroke();
      break;
    case 'bramble':
      shadow(c, X, Y, s, 0.45);
      c.strokeStyle = '#4a3a5a'; c.lineWidth = s * 0.07;
      for (let k = 0; k < 5; k++) { const a = k * 1.3; c.beginPath(); c.moveTo(cx + Math.cos(a) * s * 0.4, Y + s * 0.5 + Math.sin(a) * s * 0.35); c.quadraticCurveTo(cx, Y + s * 0.2, cx - Math.cos(a) * s * 0.4, Y + s * 0.5 - Math.sin(a) * s * 0.3); c.stroke(); }
      c.fillStyle = '#6a4a7a'; for (let k = 0; k < 8; k++) { const a = k * 0.8; c.beginPath(); const x0 = cx + Math.cos(a) * s * 0.3, y0 = Y + s * 0.45 + Math.sin(a) * s * 0.25; c.moveTo(x0, y0); c.lineTo(x0 + s * 0.08, y0 - s * 0.03); c.lineTo(x0 + s * 0.02, y0 - s * 0.1); c.fill(); }
      circ(c, cx - s * 0.1, Y + s * 0.3, s * 0.05, '#c25a8a');
      break;
    case 'sapling':
      c.strokeStyle = '#6a8a3a'; c.lineWidth = s * 0.06; c.beginPath(); c.moveTo(cx, Y + s * 0.8); c.lineTo(cx, Y + s * 0.4); c.stroke();
      c.fillStyle = '#6ccc62'; c.beginPath(); c.ellipse(cx - s * 0.1, Y + s * 0.45, s * 0.12, s * 0.06, -0.5, 0, 7); c.fill(); c.beginPath(); c.ellipse(cx + s * 0.1, Y + s * 0.38, s * 0.12, s * 0.06, 0.5, 0, 7); c.fill();
      break;
    // ── 지은 것
    case 'bench':
      shadow(c, X, Y, s, 0.45);
      c.fillStyle = '#9a6a3a'; c.fillRect(X + s * 0.12, Y + s * 0.5, s * 0.08, s * 0.35); c.fillRect(X + s * 0.8, Y + s * 0.5, s * 0.08, s * 0.35);
      c.fillStyle = '#c8905a'; rr(c, X + s * 0.05, Y + s * 0.3, s * 0.9, s * 0.25, s * 0.05); c.fill();
      c.fillStyle = '#9aa0b4'; c.fillRect(X + s * 0.2, Y + s * 0.22, s * 0.25, s * 0.1);
      c.fillStyle = '#7a4a28'; c.fillRect(X + s * 0.55, Y + s * 0.15, s * 0.06, s * 0.2); c.fillStyle = '#b8bcc8'; c.fillRect(X + s * 0.5, Y + s * 0.12, s * 0.18, s * 0.08);
      break;
    case 'campfire':
      shadow(c, X, Y, s, 0.4);
      for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28; circ(c, cx + Math.cos(a) * s * 0.3, Y + s * 0.6 + Math.sin(a) * s * 0.16, s * 0.09, '#8a8496'); }
      c.strokeStyle = '#7a4a28'; c.lineWidth = s * 0.08; c.beginPath(); c.moveTo(cx - s * 0.2, Y + s * 0.68); c.lineTo(cx + s * 0.2, Y + s * 0.55); c.moveTo(cx + s * 0.2, Y + s * 0.68); c.lineTo(cx - s * 0.2, Y + s * 0.55); c.stroke();
      flame(c, cx, Y + s * 0.6, s, t, 1.5);
      break;
    case 'furnace':
      shadow(c, X, Y, s, 0.45);
      c.fillStyle = '#8a8496'; c.beginPath(); c.moveTo(X + s * 0.1, Y + s * 0.85); c.lineTo(X + s * 0.1, Y + s * 0.2); c.quadraticCurveTo(cx, Y - s * 0.3, X + s * 0.9, Y + s * 0.2); c.lineTo(X + s * 0.9, Y + s * 0.85); c.fill();
      c.fillStyle = '#5a5468'; c.fillRect(cx - s * 0.08, Y - s * 0.25, s * 0.16, s * 0.2);
      c.fillStyle = '#2a1a14'; rr(c, cx - s * 0.2, Y + s * 0.45, s * 0.4, s * 0.3, s * 0.1); c.fill();
      c.fillStyle = `rgba(255,${140 + Math.sin(t * 6) * 40},60,.9)`; rr(c, cx - s * 0.15, Y + s * 0.55, s * 0.3, s * 0.18, s * 0.06); c.fill();
      break;
    case 'chest': case 'dchest': case 'wchest': {
      const open = o.open, gold = id !== 'chest';
      shadow(c, X, Y, s, 0.4);
      c.fillStyle = gold ? '#c8783a' : '#a8703a'; rr(c, X + s * 0.12, Y + s * 0.38, s * 0.76, s * 0.45, s * 0.06); c.fill();
      c.fillStyle = gold ? '#e89a4a' : '#c8905a'; rr(c, X + s * 0.1, Y + (open ? s * 0.12 : s * 0.25), s * 0.8, s * (open ? 0.18 : 0.22), s * 0.08); c.fill();
      c.fillStyle = gold ? '#ffd27a' : '#d8c08a'; c.fillRect(X + s * 0.12, Y + s * 0.5, s * 0.76, s * 0.05); c.fillRect(cx - s * 0.06, Y + s * 0.42, s * 0.12, s * 0.16);
      if (open) { c.fillStyle = '#2a1a10'; c.fillRect(X + s * 0.16, Y + s * 0.32, s * 0.68, s * 0.08); }
      break;
    }
    case 'bed':
      shadow(c, X, Y, s, 0.45);
      c.fillStyle = '#9a6a3a'; rr(c, X + s * 0.08, Y + s * 0.05, s * 0.84, s * 0.85, s * 0.1); c.fill();
      c.fillStyle = '#fff6ee'; rr(c, X + s * 0.16, Y + s * 0.12, s * 0.68, s * 0.22, s * 0.08); c.fill();
      c.fillStyle = '#f58fb0'; rr(c, X + s * 0.12, Y + s * 0.38, s * 0.76, s * 0.46, s * 0.08); c.fill();
      c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(X + s * 0.12, Y + s * 0.42, s * 0.76, s * 0.06);
      break;
    case 'wall_wood': case 'wall_stone': case 'wall_brick': case 'window': case 'door': {
      const top = { wall_wood: '#c8925c', wall_stone: '#b4b0c4', wall_brick: '#d8806a', window: '#c8925c', door: '#c8925c' }[id];
      const face = { wall_wood: '#a06a3c', wall_stone: '#8a86a0', wall_brick: '#b55a46', window: '#a06a3c', door: '#a06a3c' }[id];
      const hgt = s * 0.5;
      if (id === 'door' && o.open) {
        c.fillStyle = face; c.fillRect(X, Y - hgt, s * 0.12, s + hgt); c.fillRect(X + s * 0.88, Y - hgt, s * 0.12, s + hgt); c.fillRect(X, Y - hgt, s, s * 0.14);
        c.fillStyle = '#7a4a28'; c.fillRect(X + s * 0.12, Y - hgt + s * 0.14, s * 0.14, s * 1.2);
        break;
      }
      c.fillStyle = face; c.fillRect(X, Y + s - hgt, s, hgt);
      c.fillStyle = top; c.fillRect(X, Y - hgt, s, s);
      c.strokeStyle = 'rgba(40,20,10,.25)'; c.lineWidth = Math.max(1, s * 0.03);
      if (id === 'wall_wood' || id === 'window' || id === 'door') { for (let k = 1; k < 3; k++) { c.beginPath(); c.moveTo(X + s * k / 3, Y + s - hgt); c.lineTo(X + s * k / 3, Y + s); c.stroke(); } }
      else { for (let r2 = 0; r2 < 2; r2++) { c.beginPath(); c.moveTo(X, Y + s - hgt + r2 * hgt / 2); c.lineTo(X + s, Y + s - hgt + r2 * hgt / 2); c.stroke(); c.beginPath(); c.moveTo(X + s * (r2 ? 0.25 : 0.75), Y + s - hgt + r2 * hgt / 2); c.lineTo(X + s * (r2 ? 0.25 : 0.75), Y + s - hgt + (r2 + 1) * hgt / 2); c.stroke(); } }
      c.strokeRect(X + 0.5, Y - hgt + 0.5, s - 1, s - 1);
      if (id === 'window') { c.fillStyle = '#9ad8ff'; c.fillRect(X + s * 0.2, Y + s - hgt + s * 0.12, s * 0.6, hgt * 0.6); c.fillStyle = '#fff8'; c.fillRect(X + s * 0.25, Y + s - hgt + s * 0.15, s * 0.12, hgt * 0.5); }
      if (id === 'door') { c.fillStyle = '#7a4a28'; c.fillRect(X + s * 0.15, Y + s - hgt - s * 0.1, s * 0.7, hgt + s * 0.1); circ(c, X + s * 0.72, Y + s - hgt * 0.45, s * 0.05, '#ffd27a'); }
      break;
    }
    case 'fence':
      c.fillStyle = '#b8864e';
      c.fillRect(X + s * 0.1, Y + s * 0.2, s * 0.12, s * 0.65); c.fillRect(X + s * 0.78, Y + s * 0.2, s * 0.12, s * 0.65);
      c.fillStyle = '#c8965e'; c.fillRect(X, Y + s * 0.35, s, s * 0.1); c.fillRect(X, Y + s * 0.6, s, s * 0.1);
      break;
    case 'torch':
      c.fillStyle = '#7a4a28'; c.fillRect(cx - s * 0.04, Y + s * 0.35, s * 0.08, s * 0.5);
      flame(c, cx, Y + s * 0.38, s, t);
      break;
    case 'lamp':
      shadow(c, X, Y, s, 0.25);
      c.fillStyle = '#c8784a'; c.fillRect(cx - s * 0.05, Y + s * 0.35, s * 0.1, s * 0.5);
      c.fillStyle = '#e8584a'; rr(c, cx - s * 0.2, Y - s * 0.05, s * 0.4, s * 0.45, s * 0.15); c.fill();
      c.fillStyle = `rgba(255,${220 + Math.sin(t * 3) * 20},140,.95)`; rr(c, cx - s * 0.12, Y + s * 0.03, s * 0.24, s * 0.3, s * 0.08); c.fill();
      break;
    case 'streetlamp':
      shadow(c, X, Y, s, 0.25);
      c.fillStyle = '#4a4458'; c.fillRect(cx - s * 0.05, Y - s * 0.9, s * 0.1, s * 1.75);
      c.fillStyle = '#5a5468'; rr(c, cx - s * 0.18, Y - s * 1.1, s * 0.36, s * 0.3, s * 0.08); c.fill();
      c.fillStyle = '#fff0b0'; rr(c, cx - s * 0.12, Y - s * 1.05, s * 0.24, s * 0.2, s * 0.05); c.fill();
      break;
    case 'table':
      shadow(c, X, Y, s, 0.45);
      c.fillStyle = '#8a5a34'; c.fillRect(X + s * 0.15, Y + s * 0.4, s * 0.08, s * 0.45); c.fillRect(X + s * 0.77, Y + s * 0.4, s * 0.08, s * 0.45);
      c.fillStyle = '#c8905a'; rr(c, X + s * 0.06, Y + s * 0.2, s * 0.88, s * 0.32, s * 0.1); c.fill();
      circ(c, X + s * 0.65, Y + s * 0.32, s * 0.07, '#ff9fc0');
      break;
    case 'chair':
      c.fillStyle = '#9a6a3a'; c.fillRect(X + s * 0.25, Y + s * 0.15, s * 0.5, s * 0.3);
      c.fillStyle = '#c8905a'; rr(c, X + s * 0.22, Y + s * 0.45, s * 0.56, s * 0.2, s * 0.05); c.fill();
      c.fillStyle = '#8a5a34'; c.fillRect(X + s * 0.25, Y + s * 0.65, s * 0.07, s * 0.2); c.fillRect(X + s * 0.68, Y + s * 0.65, s * 0.07, s * 0.2);
      break;
    case 'sofa':
      shadow(c, X, Y, s, 0.48);
      c.fillStyle = '#b86aa8'; rr(c, X + s * 0.04, Y + s * 0.15, s * 0.92, s * 0.4, s * 0.15); c.fill();
      c.fillStyle = '#d88ac8'; rr(c, X + s * 0.1, Y + s * 0.45, s * 0.8, s * 0.35, s * 0.12); c.fill();
      c.fillStyle = '#a85a98'; rr(c, X, Y + s * 0.35, s * 0.16, s * 0.48, s * 0.08); c.fill(); rr(c, X + s * 0.84, Y + s * 0.35, s * 0.16, s * 0.48, s * 0.08); c.fill();
      break;
    case 'pot':
      shadow(c, X, Y, s, 0.25);
      c.fillStyle = '#c8704a'; c.beginPath(); c.moveTo(cx - s * 0.2, Y + s * 0.45); c.lineTo(cx + s * 0.2, Y + s * 0.45); c.lineTo(cx + s * 0.15, Y + s * 0.82); c.lineTo(cx - s * 0.15, Y + s * 0.82); c.fill();
      circ(c, cx - s * 0.1, Y + s * 0.3, s * 0.1, '#ff8fb4'); circ(c, cx + s * 0.1, Y + s * 0.28, s * 0.1, '#ffd45a'); circ(c, cx, Y + s * 0.18, s * 0.1, '#8fb4ff');
      c.fillStyle = '#4fae55'; c.fillRect(cx - s * 0.02, Y + s * 0.25, s * 0.04, s * 0.2);
      break;
    case 'flowerbed':
      c.fillStyle = '#8a5a34'; rr(c, X + s * 0.05, Y + s * 0.3, s * 0.9, s * 0.55, s * 0.1); c.fill();
      c.fillStyle = '#6a4024'; rr(c, X + s * 0.1, Y + s * 0.35, s * 0.8, s * 0.45, s * 0.08); c.fill();
      for (let k = 0; k < 6; k++) circ(c, X + s * (0.2 + (k % 3) * 0.3), Y + s * (0.45 + Math.floor(k / 3) * 0.2), s * 0.08, ['#ff8fb4', '#ffd45a', '#c89aff'][k % 3]);
      break;
    case 'statue':
      shadow(c, X, Y, s, 0.35);
      c.fillStyle = '#9c97a6'; c.fillRect(X + s * 0.2, Y + s * 0.5, s * 0.6, s * 0.35);
      c.fillStyle = '#c8c4d4'; c.beginPath();
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? s * 0.16 : s * 0.38; c.lineTo(cx + Math.cos(a) * r, Y + s * 0.05 + Math.sin(a) * r); }
      c.closePath(); c.fill();
      break;
    case 'flag': {
      c.fillStyle = '#7a5a3a'; c.fillRect(X + s * 0.3, Y - s * 0.8, s * 0.07, s * 1.65);
      const w = Math.sin(t * 4) * s * 0.06;
      c.fillStyle = '#ff7aa8'; c.beginPath(); c.moveTo(X + s * 0.37, Y - s * 0.78); c.quadraticCurveTo(X + s * 0.6, Y - s * 0.7 + w, X + s * 0.85, Y - s * 0.62); c.lineTo(X + s * 0.37, Y - s * 0.42); c.fill();
      break;
    }
    case 'nameplate':
      c.fillStyle = '#8a5a34'; c.fillRect(cx - s * 0.04, Y + s * 0.4, s * 0.08, s * 0.45);
      c.fillStyle = '#e8c08a'; rr(c, X + s * 0.15, Y + s * 0.12, s * 0.7, s * 0.34, s * 0.08); c.fill();
      c.fillStyle = '#ff7aa8'; c.beginPath(); c.arc(cx - s * 0.05, Y + s * 0.26, s * 0.06, 0, 7); c.arc(cx + s * 0.05, Y + s * 0.26, s * 0.06, 0, 7); c.fill();
      c.beginPath(); c.moveTo(cx - s * 0.11, Y + s * 0.28); c.lineTo(cx, Y + s * 0.38); c.lineTo(cx + s * 0.11, Y + s * 0.28); c.fill();
      break;
    // ── 정해진 곳
    case 'altar': {
      shadow(c, X, Y, s, 0.6, 0.2);
      c.fillStyle = '#b4aed0'; c.beginPath(); c.ellipse(cx, Y + s * 0.6, s * 0.62, s * 0.3, 0, 0, 7); c.fill();
      c.fillStyle = '#d4cee8'; c.beginPath(); c.ellipse(cx, Y + s * 0.5, s * 0.5, s * 0.22, 0, 0, 7); c.fill();
      c.fillStyle = '#a49ec0'; c.fillRect(cx - s * 0.15, Y - s * 0.3, s * 0.3, s * 0.8);
      const glow = 0.5 + Math.sin(t * 2) * 0.2;
      c.fillStyle = `rgba(255,210,122,${glow})`; c.beginPath(); c.arc(cx, Y - s * 0.4, s * 0.22, 0, 7); c.fill();
      const n = o.stars || 0;
      for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28 - Math.PI / 2; circ(c, cx + Math.cos(a) * s * 0.42, Y + s * 0.5 + Math.sin(a) * s * 0.17, s * 0.055, k < n ? '#ffd27a' : '#6a6488'); }
      break;
    }
    case 'cave':
      c.fillStyle = '#1a1228'; c.beginPath(); c.moveTo(X - s * 0.1, Y + s * 0.6); c.lineTo(X - s * 0.1, Y - s * 0.1); c.quadraticCurveTo(cx, Y - s * 0.8, X + s * 1.1, Y - s * 0.1); c.lineTo(X + s * 1.1, Y + s * 0.6); c.fill();
      c.fillStyle = '#2a2040'; c.beginPath(); c.ellipse(cx, Y + s * 0.6, s * 0.6, s * 0.15, 0, 0, 7); c.fill();
      break;
    case 'temple':
      c.fillStyle = '#1a1a14'; c.fillRect(X + s * 0.1, Y - s * 0.4, s * 0.8, s * 1.2);
      c.strokeStyle = '#4a8a4a'; c.lineWidth = s * 0.06; c.beginPath(); c.moveTo(X + s * 0.1, Y - s * 0.4); c.quadraticCurveTo(cx, Y - s * 0.1, X + s * 0.9, Y - s * 0.4); c.stroke();
      break;
    case 'sign':
      c.fillStyle = '#8a5a34'; c.fillRect(cx - s * 0.05, Y + s * 0.35, s * 0.1, s * 0.5);
      c.fillStyle = '#d8a86a'; rr(c, X + s * 0.1, Y + s * 0.05, s * 0.8, s * 0.38, s * 0.06); c.fill();
      c.fillStyle = '#7a4a28'; c.fillRect(X + s * 0.22, Y + s * 0.16, s * 0.56, s * 0.04); c.fillRect(X + s * 0.22, Y + s * 0.27, s * 0.4, s * 0.04);
      break;
    case 'raft':
      c.fillStyle = '#9a7048';
      for (let k = 0; k < 4; k++) { c.save(); c.translate(X + s * (0.2 + k * 0.22), Y + s * 0.5); c.rotate(0.2 * (k - 1.5)); c.fillRect(-s * 0.09, -s * 0.4, s * 0.17, s * 0.8); c.restore(); }
      break;
    case 'pillar':
      shadow(c, X, Y, s, 0.35);
      c.fillStyle = '#8a8496'; c.fillRect(X + s * 0.22, Y - s * 0.9, s * 0.56, s * 1.75);
      c.fillStyle = '#aaa6b8'; c.fillRect(X + s * 0.15, Y - s * 1.0, s * 0.7, s * 0.18); c.fillRect(X + s * 0.15, Y + s * 0.7, s * 0.7, s * 0.15);
      c.fillStyle = 'rgba(80,150,80,.6)'; c.beginPath(); c.arc(X + s * 0.35, Y - s * 0.2, s * 0.14, 0, 7); c.fill();
      break;
    // ── 던전
    case 'block':
      c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(X + s * 0.06, Y + s * 0.12, s * 0.92, s * 0.9);
      c.fillStyle = '#7a7690'; c.fillRect(X + s * 0.04, Y + s * 0.18, s * 0.92, s * 0.78);
      c.fillStyle = '#a6a2bc'; c.fillRect(X + s * 0.04, Y - s * 0.04, s * 0.92, s * 0.3);
      c.strokeStyle = '#5a5670'; c.lineWidth = s * 0.05; c.strokeRect(X + s * 0.3, Y + s * 0.4, s * 0.4, s * 0.35);
      break;
    case 'brazier':
      shadow(c, X, Y, s, 0.3);
      c.fillStyle = '#5a5468'; c.fillRect(cx - s * 0.07, Y + s * 0.4, s * 0.14, s * 0.45);
      c.fillStyle = '#8a8496'; c.beginPath(); c.ellipse(cx, Y + s * 0.38, s * 0.3, s * 0.13, 0, 0, Math.PI); c.fill(); c.fillRect(cx - s * 0.3, Y + s * 0.3, s * 0.6, s * 0.08);
      if (o.lit) flame(c, cx, Y + s * 0.3, s, t, 1.6); else { c.fillStyle = '#2a2430'; c.fillRect(cx - s * 0.2, Y + s * 0.28, s * 0.4, s * 0.06); }
      break;
    case 'lever':
      c.fillStyle = '#5a5468'; rr(c, X + s * 0.2, Y + s * 0.55, s * 0.6, s * 0.3, s * 0.06); c.fill();
      c.strokeStyle = '#8a7a6a'; c.lineWidth = s * 0.08; c.beginPath(); c.moveTo(cx, Y + s * 0.6); c.lineTo(cx + (o.on ? s * 0.3 : -s * 0.3), Y + s * 0.15); c.stroke();
      circ(c, cx + (o.on ? s * 0.3 : -s * 0.3), Y + s * 0.15, s * 0.09, o.on ? '#6fdc8c' : '#ff7b8a');
      break;
    case 'gate':
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(X, Y, s, s);
      c.strokeStyle = '#a8a4b8'; c.lineWidth = s * 0.08;
      for (let k = 1; k < 5; k++) { c.beginPath(); c.moveTo(X + s * k / 5, Y - s * 0.4); c.lineTo(X + s * k / 5, Y + s); c.stroke(); }
      c.beginPath(); c.moveTo(X, Y - s * 0.2); c.lineTo(X + s, Y - s * 0.2); c.moveTo(X, Y + s * 0.5); c.lineTo(X + s, Y + s * 0.5); c.stroke();
      break;
    case 'lock': case 'bossdoor': {
      const big = id === 'bossdoor';
      c.fillStyle = big ? '#6a2a4a' : '#7a4a28'; c.fillRect(X, Y - s * 0.4, s, s * 1.4);
      c.strokeStyle = big ? '#ffd27a' : '#c8905a'; c.lineWidth = s * 0.05; c.strokeRect(X + s * 0.08, Y - s * 0.32, s * 0.84, s * 1.25);
      circ(c, cx, Y + s * 0.25, s * (big ? 0.22 : 0.15), big ? '#ffd27a' : '#d8c08a');
      c.fillStyle = '#1a1020'; circ(c, cx, Y + s * 0.2, s * 0.06, '#1a1020'); c.fillRect(cx - s * 0.03, Y + s * 0.2, s * 0.06, s * 0.14);
      if (big) { c.fillStyle = '#ff9fc0'; c.beginPath(); c.arc(cx, Y - s * 0.12, s * 0.1, 0, 7); c.fill(); }
      break;
    }
    case 'jar':
      shadow(c, X, Y, s, 0.3);
      c.fillStyle = '#c87a4a'; c.beginPath(); c.ellipse(cx, Y + s * 0.55, s * 0.28, s * 0.3, 0, 0, 7); c.fill();
      c.fillStyle = '#a85a34'; c.fillRect(cx - s * 0.14, Y + s * 0.18, s * 0.28, s * 0.12);
      c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(cx - s * 0.1, Y + s * 0.48, s * 0.06, s * 0.12, 0, 0, 7); c.fill();
      break;
    case 'spike': {
      const up = o.up;
      c.fillStyle = '#2a2236'; c.fillRect(X + s * 0.08, Y + s * 0.08, s * 0.84, s * 0.84);
      for (let k = 0; k < 4; k++) {
        const x0 = X + s * (0.25 + (k % 2) * 0.5), y0 = Y + s * (0.32 + Math.floor(k / 2) * 0.45);
        if (up) { c.fillStyle = '#d8d4e4'; c.beginPath(); c.moveTo(x0 - s * 0.12, y0 + s * 0.08); c.lineTo(x0, y0 - s * 0.22); c.lineTo(x0 + s * 0.12, y0 + s * 0.08); c.fill(); }
        else circ(c, x0, y0, s * 0.05, '#5a5468');
      }
      break;
    }
    case 'wtorch':
      c.fillStyle = '#5a5468'; c.fillRect(cx - s * 0.12, Y + s * 0.5, s * 0.24, s * 0.12);
      c.fillStyle = '#7a4a28'; c.fillRect(cx - s * 0.04, Y + s * 0.2, s * 0.08, s * 0.4);
      flame(c, cx, Y + s * 0.22, s, t, 1.2);
      break;
    case 'exit':
      for (let k = 0; k < 4; k++) { c.fillStyle = `rgb(${130 - k * 22},${120 - k * 22},${150 - k * 22})`; c.fillRect(X + s * 0.08, Y + s * (0.08 + k * 0.22), s * 0.84, s * 0.2); }
      break;
    // ── 2차: 눈산
    case 'snowpine': {
      shadow(c, X, Y, s, 0.36);
      c.fillStyle = '#6a4a3a'; c.fillRect(cx - s * 0.08, Y + s * 0.5, s * 0.16, s * 0.35);
      for (let k = 0; k < 3; k++) { const yy = Y + s * (0.6 - k * 0.42), w = s * (0.5 - k * 0.1); c.fillStyle = ['#2a6a58', '#327a62', '#3e8a70'][k]; c.beginPath(); c.moveTo(cx - w, yy); c.lineTo(cx, yy - s * 0.6); c.lineTo(cx + w, yy); c.closePath(); c.fill(); c.fillStyle = '#f4f8ff'; c.beginPath(); c.moveTo(cx - w * 0.45, yy - s * 0.33); c.lineTo(cx, yy - s * 0.6); c.lineTo(cx + w * 0.45, yy - s * 0.33); c.quadraticCurveTo(cx, yy - s * 0.25, cx - w * 0.45, yy - s * 0.33); c.fill(); }
      break;
    }
    case 'ice_rock': case 'iron_rock': case 'sandstone_rock': case 'gold_rock': case 'ember_rock': case 'obsidian_rock': {
      shadow(c, X, Y, s, 0.4);
      const [a1, a2, dot] = { ice_rock: ['#9ac8e8', '#c8e8fa', '#fff'], iron_rock: ['#7a7486', '#9a94a8', '#d8c8b8'], sandstone_rock: ['#c8985a', '#e0b878', null], gold_rock: ['#8f8a9e', '#aaa6b8', '#ffd24a'], ember_rock: ['#5a4448', '#7a6066', '#ff7a2a'], obsidian_rock: ['#2e2440', '#4a3a66', '#b48aff'] }[id];
      c.fillStyle = a1; c.beginPath(); c.ellipse(cx, Y + s * 0.55, s * 0.4, s * 0.32, 0, 0, 7); c.fill();
      c.fillStyle = a2; c.beginPath(); c.ellipse(cx - s * 0.06, Y + s * 0.46, s * 0.3, s * 0.2, 0, 0, 7); c.fill();
      if (id === 'ice_rock' || id === 'obsidian_rock') { c.fillStyle = a2; c.beginPath(); c.moveTo(cx - s * 0.1, Y + s * 0.4); c.lineTo(cx, Y + s * 0.05); c.lineTo(cx + s * 0.12, Y + s * 0.4); c.fill(); }
      if (dot) for (const [a, b] of [[-0.15, 0.5], [0.14, 0.6], [0.05, 0.4], [-0.02, 0.68]]) circ(c, cx + s * a, Y + s * b, s * 0.06, dot);
      break;
    }
    case 'bigice':
      shadow(c, X, Y, s, 0.5, 0.16);
      c.fillStyle = '#8ac0e8'; c.beginPath(); c.moveTo(X, Y + s * 0.85); c.lineTo(X + s * 0.1, Y - s * 0.2); c.lineTo(cx, Y - s * 0.5); c.lineTo(X + s * 0.92, Y - s * 0.1); c.lineTo(X + s, Y + s * 0.85); c.fill();
      c.fillStyle = '#c8e8fa'; c.beginPath(); c.moveTo(X + s * 0.15, Y + s * 0.6); c.lineTo(X + s * 0.22, Y - s * 0.1); c.lineTo(cx, Y - s * 0.38); c.lineTo(cx, Y + s * 0.6); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = s * 0.04; c.beginPath(); c.moveTo(X + s * 0.65, Y); c.lineTo(X + s * 0.75, Y + s * 0.4); c.stroke();
      break;
    case 'frostbush': case 'frostbush_e':
      shadow(c, X, Y, s, 0.38);
      circ(c, cx - s * 0.18, Y + s * 0.5, s * 0.26, '#4a8a8a'); circ(c, cx + s * 0.18, Y + s * 0.5, s * 0.26, '#4a8a8a'); circ(c, cx, Y + s * 0.32, s * 0.3, '#5aa0a0');
      circ(c, cx - s * 0.1, Y + s * 0.18, s * 0.12, '#f4f8ff'); circ(c, cx + s * 0.15, Y + s * 0.3, s * 0.08, '#f4f8ff');
      if (id === 'frostbush') for (const [a, b] of [[-0.2, 0.4], [0.15, 0.5], [0.05, 0.3], [-0.25, 0.6]]) circ(c, cx + s * a, Y + s * b, s * 0.06, '#6a8aff');
      break;
    case 'snowpile':
      c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(cx, Y + s * 0.68, s * 0.32, s * 0.16, 0, Math.PI, 0); c.fill();
      c.fillStyle = '#d8e4f4'; c.fillRect(cx - s * 0.32, Y + s * 0.66, s * 0.64, s * 0.05);
      break;
    case 'snowman':
      shadow(c, X, Y, s, 0.35);
      circ(c, cx, Y + s * 0.55, s * 0.3, '#fff'); circ(c, cx, Y + s * 0.12, s * 0.22, '#fff');
      circ(c, cx - s * 0.07, Y + s * 0.08, s * 0.03, '#222'); circ(c, cx + s * 0.07, Y + s * 0.08, s * 0.03, '#222');
      c.fillStyle = '#ff8a3a'; c.beginPath(); c.moveTo(cx, Y + s * 0.13); c.lineTo(cx + s * 0.16, Y + s * 0.16); c.lineTo(cx, Y + s * 0.18); c.fill();
      c.fillStyle = '#e0588a'; c.fillRect(cx - s * 0.2, Y + s * 0.27, s * 0.4, s * 0.07);
      c.fillStyle = '#3a3048'; c.fillRect(cx - s * 0.16, Y - s * 0.14, s * 0.32, s * 0.06); c.fillRect(cx - s * 0.1, Y - s * 0.32, s * 0.2, s * 0.2);
      break;
    case 'ice_lamp': case 'lava_lamp': {
      shadow(c, X, Y, s, 0.25);
      const ice = id === 'ice_lamp';
      c.fillStyle = '#5a5468'; c.fillRect(cx - s * 0.05, Y + s * 0.35, s * 0.1, s * 0.5); c.fillRect(cx - s * 0.18, Y + s * 0.78, s * 0.36, s * 0.08);
      const gl = 0.75 + Math.sin(t * 3) * 0.2;
      c.fillStyle = ice ? `rgba(160,220,255,${gl})` : `rgba(255,${110 + Math.sin(t * 4) * 30},60,${gl})`;
      c.beginPath(); c.moveTo(cx, Y - s * 0.2); c.lineTo(cx + s * 0.18, Y + s * 0.12); c.lineTo(cx, Y + s * 0.4); c.lineTo(cx - s * 0.18, Y + s * 0.12); c.fill();
      c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(cx - s * 0.05, Y + s * 0.05, s * 0.04, s * 0.1, 0, 0, 7); c.fill();
      break;
    }
    case 'frozen': {
      shadow(c, X, Y, s, 0.55, 0.16);
      if (o.friend) drawChibi(c, FRIENDS[o.friend].ch, cx, Y + s * 0.85, s * 1.3, { t: 0, lose: true });
      c.fillStyle = 'rgba(170,220,250,.72)'; c.beginPath(); c.moveTo(X - s * 0.15, Y + s * 0.9); c.lineTo(X - s * 0.05, Y - s * 0.6); c.lineTo(cx, Y - s * 0.95); c.lineTo(X + s * 1.05, Y - s * 0.5); c.lineTo(X + s * 1.15, Y + s * 0.9); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(X + s * 0.05, Y - s * 0.3); c.lineTo(X + s * 0.15, Y + s * 0.3); c.moveTo(X + s * 0.8, Y - s * 0.4); c.lineTo(X + s * 0.85, Y - s * 0.1); c.stroke();
      const sp = (t * 2) % 3; if (sp < 1) circ(c, X + s * (0.2 + sp * 0.6), Y - s * 0.4 + sp * s * 0.5, s * 0.05, '#fff');
      break;
    }
    case 'onsen': {
      c.fillStyle = '#8a8496'; c.beginPath(); c.ellipse(cx, Y + s * 0.55, s * 0.9, s * 0.5, 0, 0, 7); c.fill();
      c.fillStyle = '#6ac8d8'; c.beginPath(); c.ellipse(cx, Y + s * 0.55, s * 0.74, s * 0.38, 0, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = s * 0.06;
      for (let k = -1; k <= 1; k++) { const yy = Y + s * 0.1 - ((t * 0.6 + k * 0.3) % 1) * s * 0.6; c.beginPath(); c.moveTo(cx + k * s * 0.3, yy + s * 0.25); c.quadraticCurveTo(cx + k * s * 0.3 + s * 0.1, yy + s * 0.12, cx + k * s * 0.3, yy); c.stroke(); }
      break;
    }
    case 'icecave':
      c.fillStyle = '#16203a'; c.beginPath(); c.moveTo(X - s * 0.1, Y + s * 0.6); c.lineTo(X - s * 0.1, Y - s * 0.1); c.quadraticCurveTo(cx, Y - s * 0.8, X + s * 1.1, Y - s * 0.1); c.lineTo(X + s * 1.1, Y + s * 0.6); c.fill();
      c.fillStyle = '#c8e8fa'; for (let k = 0; k < 5; k++) { const xx = X + s * (0.05 + k * 0.22); c.beginPath(); c.moveTo(xx - s * 0.06, Y - s * 0.25 + Math.abs(k - 2) * s * 0.1); c.lineTo(xx, Y + Math.abs(k - 2) * s * 0.1); c.lineTo(xx + s * 0.06, Y - s * 0.25 + Math.abs(k - 2) * s * 0.1); c.fill(); }
      break;
    // ── 사막
    case 'cactus':
      shadow(c, X, Y, s, 0.3);
      c.fillStyle = '#4a9a5a'; rr(c, cx - s * 0.14, Y - s * 0.3, s * 0.28, s * 1.15, s * 0.14); c.fill();
      rr(c, cx - s * 0.42, Y + s * 0.05, s * 0.2, s * 0.4, s * 0.1); c.fill(); rr(c, cx + s * 0.22, Y - s * 0.1, s * 0.2, s * 0.4, s * 0.1); c.fill();
      c.fillRect(cx - s * 0.3, Y + s * 0.32, s * 0.2, s * 0.12); c.fillRect(cx + s * 0.1, Y + s * 0.18, s * 0.2, s * 0.12);
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = s * 0.02; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(cx - s * 0.05, Y - s * 0.15 + k * s * 0.2); c.lineTo(cx + s * 0.03, Y - s * 0.12 + k * s * 0.2); c.stroke(); }
      if (v % 3 === 0) circ(c, cx, Y - s * 0.32, s * 0.08, '#ff7aa8');
      break;
    case 'drybush':
      c.strokeStyle = '#a8804a'; c.lineWidth = s * 0.05;
      for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.4; c.beginPath(); c.moveTo(cx, Y + s * 0.8); c.quadraticCurveTo(cx + Math.cos(a) * s * 0.2, Y + s * 0.6, cx + Math.cos(a) * s * 0.38, Y + s * 0.8 + Math.sin(a) * s * 0.4); c.stroke(); }
      break;
    case 'bones':
      c.fillStyle = '#f0e8d8';
      c.save(); c.translate(cx, Y + s * 0.62); c.rotate(0.4); c.fillRect(-s * 0.25, -s * 0.04, s * 0.5, s * 0.08); circ(c, -s * 0.25, -s * 0.04, s * 0.06, '#f0e8d8'); circ(c, -s * 0.25, s * 0.04, s * 0.06, '#f0e8d8'); circ(c, s * 0.25, -s * 0.04, s * 0.06, '#f0e8d8'); circ(c, s * 0.25, s * 0.04, s * 0.06, '#f0e8d8'); c.restore();
      break;
    case 'fossil':
      shadow(c, X, Y, s, 0.4);
      c.fillStyle = '#c8a878'; c.beginPath(); c.ellipse(cx, Y + s * 0.55, s * 0.4, s * 0.3, 0, 0, 7); c.fill();
      c.strokeStyle = '#7a5a3a'; c.lineWidth = s * 0.04; c.beginPath(); for (let a = 0; a < 12; a += 0.4) { const r = s * 0.02 * a; c.lineTo(cx + Math.cos(a) * r, Y + s * 0.52 + Math.sin(a) * r * 0.8); } c.stroke();
      break;
    case 'pyramid':
      c.fillStyle = '#1a1208'; c.fillRect(X + s * 0.15, Y - s * 0.3, s * 0.7, s * 1.1);
      c.fillStyle = '#e0b878'; c.beginPath(); c.moveTo(X, Y - s * 0.3); c.lineTo(cx, Y - s * 0.75); c.lineTo(X + s, Y - s * 0.3); c.fill();
      circ(c, cx, Y - s * 0.45, s * 0.08, '#4ad8c8');
      break;
    case 'obelisk':
      shadow(c, X, Y, s, 0.35);
      c.fillStyle = '#b48a5a'; c.beginPath(); c.moveTo(X + s * 0.25, Y + s * 0.85); c.lineTo(X + s * 0.32, Y - s * 1.1); c.lineTo(cx, Y - s * 1.35); c.lineTo(X + s * 0.68, Y - s * 1.1); c.lineTo(X + s * 0.75, Y + s * 0.85); c.fill();
      c.fillStyle = '#d8b07a'; c.fillRect(X + s * 0.32, Y - s * 1.1, s * 0.16, s * 1.95);
      c.fillStyle = '#4ad8c8'; for (let k = 0; k < 3; k++) c.fillRect(cx - s * 0.06, Y - s * (0.8 - k * 0.45), s * 0.12, s * 0.12);
      break;
    case 'wall_sand': case 'wall_obsidian': {
      const top = id === 'wall_sand' ? '#e8c890' : '#5a4a78', face = id === 'wall_sand' ? '#c8985a' : '#2e2440', hgt = s * 0.5;
      c.fillStyle = face; c.fillRect(X, Y + s - hgt, s, hgt);
      c.fillStyle = top; c.fillRect(X, Y - hgt, s, s);
      c.strokeStyle = id === 'wall_sand' ? 'rgba(120,80,30,.3)' : 'rgba(180,140,255,.3)'; c.lineWidth = Math.max(1, s * 0.03);
      c.strokeRect(X + 0.5, Y - hgt + 0.5, s - 1, s - 1); c.beginPath(); c.moveTo(X, Y + s - hgt / 2); c.lineTo(X + s, Y + s - hgt / 2); c.stroke();
      break;
    }
    // ── 화산
    case 'ashtree':
      shadow(c, X, Y, s, 0.36);
      c.strokeStyle = '#3a2a2e'; c.lineWidth = s * 0.14; c.beginPath(); c.moveTo(cx, Y + s * 0.85); c.lineTo(cx, Y - s * 0.1); c.stroke();
      c.lineWidth = s * 0.07; c.beginPath(); c.moveTo(cx, Y + s * 0.2); c.lineTo(cx - s * 0.35, Y - s * 0.25); c.moveTo(cx, Y); c.lineTo(cx + s * 0.32, Y - s * 0.38); c.moveTo(cx, Y - s * 0.1); c.lineTo(cx + s * 0.05, Y - s * 0.5); c.stroke();
      circ(c, cx - s * 0.36, Y - s * 0.3, s * 0.07, '#ff7a2a'); circ(c, cx + s * 0.32, Y - s * 0.42, s * 0.06, '#ffb03a');
      break;
    case 'pepper': case 'pepper_e':
      c.strokeStyle = '#3e8a48'; c.lineWidth = s * 0.06; c.beginPath(); c.moveTo(cx, Y + s * 0.85); c.lineTo(cx, Y + s * 0.3); c.stroke();
      c.fillStyle = '#4aa858'; c.beginPath(); c.ellipse(cx - s * 0.14, Y + s * 0.4, s * 0.14, s * 0.07, -0.5, 0, 7); c.fill(); c.beginPath(); c.ellipse(cx + s * 0.14, Y + s * 0.5, s * 0.14, s * 0.07, 0.5, 0, 7); c.fill();
      if (id === 'pepper') { c.fillStyle = '#e8302a'; for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(cx + sd * s * 0.18, Y + s * 0.62, s * 0.06, s * 0.16, sd * 0.3, 0, 7); c.fill(); } }
      break;
    case 'ashpile':
      c.fillStyle = '#4a3e44'; c.beginPath(); c.ellipse(cx, Y + s * 0.7, s * 0.3, s * 0.12, 0, Math.PI, 0); c.fill();
      circ(c, cx + s * 0.05, Y + s * 0.62, s * 0.03, '#ff7a2a');
      break;
    case 'forge': {
      c.fillStyle = '#2a1418'; c.beginPath(); c.moveTo(X - s * 0.1, Y + s * 0.85); c.lineTo(X, Y - s * 0.4); c.lineTo(X + s, Y - s * 0.4); c.lineTo(X + s * 1.1, Y + s * 0.85); c.fill();
      c.fillStyle = '#5a3a3a'; c.fillRect(X - s * 0.05, Y - s * 0.55, s * 1.1, s * 0.2);
      c.fillStyle = `rgba(255,${120 + Math.sin(t * 5) * 40},40,.95)`; rr(c, X + s * 0.2, Y, s * 0.6, s * 0.85, s * 0.2); c.fill();
      c.fillStyle = '#1a0a0c'; rr(c, X + s * 0.28, Y + s * 0.12, s * 0.44, s * 0.73, s * 0.15); c.fill();
      break;
    }
    // ── 가구
    case 'trophy':
      shadow(c, X, Y, s, 0.25);
      c.fillStyle = '#8a6a3a'; c.fillRect(cx - s * 0.18, Y + s * 0.7, s * 0.36, s * 0.14);
      c.fillStyle = '#ffd24a'; c.fillRect(cx - s * 0.04, Y + s * 0.45, s * 0.08, s * 0.25); c.beginPath(); c.moveTo(cx - s * 0.22, Y + s * 0.05); c.lineTo(cx + s * 0.22, Y + s * 0.05); c.quadraticCurveTo(cx + s * 0.2, Y + s * 0.48, cx, Y + s * 0.48); c.quadraticCurveTo(cx - s * 0.2, Y + s * 0.48, cx - s * 0.22, Y + s * 0.05); c.fill();
      c.strokeStyle = '#ffd24a'; c.lineWidth = s * 0.04; c.beginPath(); c.arc(cx - s * 0.22, Y + s * 0.18, s * 0.08, Math.PI * 0.5, Math.PI * 1.5); c.arc(cx + s * 0.22, Y + s * 0.18, s * 0.08, -Math.PI * 0.5, Math.PI * 0.5); c.stroke();
      break;
    case 'bookshelf':
      shadow(c, X, Y, s, 0.45);
      c.fillStyle = '#8a5a34'; c.fillRect(X + s * 0.05, Y - s * 0.5, s * 0.9, s * 1.35);
      c.fillStyle = '#5a3a20'; c.fillRect(X + s * 0.1, Y - s * 0.44, s * 0.8, s * 1.22);
      for (let r2 = 0; r2 < 3; r2++) { for (let k = 0; k < 5; k++) { c.fillStyle = ['#e0588a', '#5a8ae0', '#ffd27a', '#6ac88a', '#c89aff'][(k + r2) % 5]; c.fillRect(X + s * (0.12 + k * 0.15), Y - s * 0.4 + r2 * s * 0.4, s * 0.12, s * 0.32); } c.fillStyle = '#8a5a34'; c.fillRect(X + s * 0.1, Y - s * 0.08 + r2 * s * 0.4, s * 0.8, s * 0.06); }
      break;
    case 'clock': {
      shadow(c, X, Y, s, 0.3);
      c.fillStyle = '#8a5a34'; rr(c, cx - s * 0.2, Y - s * 0.6, s * 0.4, s * 1.45, s * 0.08); c.fill();
      circ(c, cx, Y - s * 0.3, s * 0.16, '#fff6ee');
      c.strokeStyle = '#3a2a2a'; c.lineWidth = s * 0.03; c.beginPath(); c.moveTo(cx, Y - s * 0.3); c.lineTo(cx + Math.cos(t) * s * 0.12, Y - s * 0.3 + Math.sin(t) * s * 0.12); c.moveTo(cx, Y - s * 0.3); c.lineTo(cx, Y - s * 0.4); c.stroke();
      const sw = Math.sin(t * 3) * s * 0.08; c.strokeStyle = '#ffd24a'; c.beginPath(); c.moveTo(cx, Y); c.lineTo(cx + sw, Y + s * 0.5); c.stroke(); circ(c, cx + sw, Y + s * 0.55, s * 0.07, '#ffd24a');
      break;
    }
    case 'fountain':
      shadow(c, X, Y, s, 0.55, 0.16);
      c.fillStyle = '#9c97a6'; c.beginPath(); c.ellipse(cx, Y + s * 0.6, s * 0.48, s * 0.25, 0, 0, 7); c.fill();
      c.fillStyle = '#6ab8e8'; c.beginPath(); c.ellipse(cx, Y + s * 0.56, s * 0.38, s * 0.17, 0, 0, 7); c.fill();
      c.fillStyle = '#b4aec0'; c.fillRect(cx - s * 0.06, Y - s * 0.1, s * 0.12, s * 0.6);
      c.strokeStyle = 'rgba(180,230,255,.85)'; c.lineWidth = s * 0.05; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(cx, Y - s * 0.12); c.quadraticCurveTo(cx + sd * s * 0.25, Y - s * (0.35 + Math.sin(t * 6) * 0.03), cx + sd * s * 0.3, Y + s * 0.45); c.stroke(); }
      break;
    case 'piano':
      shadow(c, X, Y, s, 0.48);
      c.fillStyle = '#2a2236'; rr(c, X + s * 0.02, Y - s * 0.35, s * 0.96, s * 1.15, s * 0.08); c.fill();
      c.fillStyle = '#fff'; c.fillRect(X + s * 0.08, Y + s * 0.3, s * 0.84, s * 0.22);
      c.fillStyle = '#222'; for (let k = 0; k < 6; k++) if (k !== 2) c.fillRect(X + s * (0.15 + k * 0.13), Y + s * 0.3, s * 0.06, s * 0.13);
      c.fillStyle = '#4a3a5a'; c.fillRect(X + s * 0.15, Y - s * 0.25, s * 0.7, s * 0.4);
      break;
    case 'teddy':
      shadow(c, X, Y, s, 0.3);
      circ(c, cx, Y + s * 0.55, s * 0.24, '#c8905a'); circ(c, cx, Y + s * 0.2, s * 0.2, '#c8905a'); circ(c, cx - s * 0.16, Y + s * 0.04, s * 0.08, '#c8905a'); circ(c, cx + s * 0.16, Y + s * 0.04, s * 0.08, '#c8905a');
      circ(c, cx, Y + s * 0.26, s * 0.08, '#f0d0a0'); circ(c, cx - s * 0.07, Y + s * 0.16, s * 0.025, '#222'); circ(c, cx + s * 0.07, Y + s * 0.16, s * 0.025, '#222');
      c.fillStyle = '#e0588a'; c.beginPath(); c.moveTo(cx - s * 0.12, Y + s * 0.34); c.lineTo(cx + s * 0.12, Y + s * 0.44); c.lineTo(cx + s * 0.12, Y + s * 0.34); c.lineTo(cx - s * 0.12, Y + s * 0.44); c.fill();
      break;
    case 'xtree': {
      shadow(c, X, Y, s, 0.4);
      c.fillStyle = '#7a4a2a'; c.fillRect(cx - s * 0.08, Y + s * 0.6, s * 0.16, s * 0.25);
      for (let k = 0; k < 3; k++) { c.fillStyle = '#2f8a4a'; c.beginPath(); const yy = Y + s * (0.65 - k * 0.4), w = s * (0.48 - k * 0.12); c.moveTo(cx - w, yy); c.lineTo(cx, yy - s * 0.55); c.lineTo(cx + w, yy); c.fill(); }
      for (let k = 0; k < 7; k++) circ(c, cx + Math.sin(k * 2.3) * s * 0.25, Y + s * (0.5 - k * 0.12), s * 0.05, Math.sin(t * 4 + k) > 0 ? ['#ff5a6a', '#ffd24a', '#6ad8ff'][k % 3] : '#fff');
      c.fillStyle = '#ffd24a'; c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? s * 0.06 : s * 0.14; c.lineTo(cx + Math.cos(a) * r, Y - s * 0.6 + Math.sin(a) * r); } c.fill();
      break;
    }
    case 'cloud_bed':
      shadow(c, X, Y, s, 0.45);
      for (const [a, b, r] of [[0.25, 0.55, 0.28], [0.5, 0.45, 0.32], [0.75, 0.55, 0.28], [0.5, 0.7, 0.3]]) circ(c, X + s * a, Y + s * b, s * r, '#f4f6ff');
      c.fillStyle = '#c8d0f8'; rr(c, X + s * 0.2, Y + s * 0.15, s * 0.6, s * 0.2, s * 0.1); c.fill();
      c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(X + s * 0.8, Y + s * 0.2, s * 0.06, 0, 7); c.fill();
      break;
    case 'fireplace':
      shadow(c, X, Y, s, 0.48);
      c.fillStyle = '#b55a46'; c.fillRect(X + s * 0.02, Y - s * 0.3, s * 0.96, s * 1.15);
      c.fillStyle = '#d27a62'; c.fillRect(X - s * 0.04, Y - s * 0.4, s * 1.08, s * 0.14);
      c.fillStyle = '#1a0a0a'; rr(c, X + s * 0.2, Y + s * 0.15, s * 0.6, s * 0.7, s * 0.2); c.fill();
      flame(c, cx, Y + s * 0.78, s, t, 1.4);
      break;
    // ── 무지개·꿈의 문
    case 'rainbow': {
      const cols = ['#ff7a8a', '#ffb05a', '#ffe06a', '#7ad88a', '#6ab8ff', '#b48aff'];
      cols.forEach((col, k) => { c.strokeStyle = col; c.lineWidth = s * 0.12; c.beginPath(); c.arc(cx, Y + s * 0.85, s * (0.95 - k * 0.12), Math.PI, 0); c.stroke(); });
      for (let k = 0; k < 4; k++) { c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(cx - s * 0.3 + k * s * 0.05, Y + s * (0.7 - k * 0.15), s * 0.4, s * 0.1); }
      circ(c, cx - s * 0.9, Y + s * 0.8, s * 0.2, '#fff'); circ(c, cx + s * 0.9, Y + s * 0.8, s * 0.2, '#fff');
      break;
    }
    case 'dreamgate': {
      const gl = 0.6 + Math.sin(t * 2) * 0.25;
      c.fillStyle = '#3a2a60'; c.beginPath(); c.moveTo(X - s * 0.2, Y + s * 0.9); c.lineTo(X - s * 0.2, Y - s * 0.4); c.quadraticCurveTo(cx, Y - s * 1.4, X + s * 1.2, Y - s * 0.4); c.lineTo(X + s * 1.2, Y + s * 0.9); c.fill();
      c.fillStyle = `rgba(255,159,192,${gl})`; c.beginPath(); c.moveTo(X, Y + s * 0.9); c.lineTo(X, Y - s * 0.3); c.quadraticCurveTo(cx, Y - s * 1.15, X + s, Y - s * 0.3); c.lineTo(X + s, Y + s * 0.9); c.fill();
      for (let k = 0; k < 9; k++) { const a = t * 0.8 + k / 9 * 6.28; circ(c, cx + Math.cos(a) * s * 0.75, Y - s * 0.1 + Math.sin(a) * s * 0.75, s * 0.06, '#ffd27a'); }
      break;
    }
    // ── 던전 장치
    case 'crystal': {
      shadow(c, X, Y, s, 0.3);
      const on = o.cs; const col = on ? '#5a9aff' : '#ff6a7a';
      c.fillStyle = '#5a5468'; c.fillRect(cx - s * 0.2, Y + s * 0.65, s * 0.4, s * 0.2);
      c.fillStyle = col; c.beginPath(); c.moveTo(cx, Y - s * 0.3 + Math.sin(t * 3) * s * 0.05); c.lineTo(cx + s * 0.25, Y + s * 0.2); c.lineTo(cx, Y + s * 0.65); c.lineTo(cx - s * 0.25, Y + s * 0.2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(cx, Y - s * 0.25); c.lineTo(cx - s * 0.12, Y + s * 0.2); c.lineTo(cx, Y + s * 0.3); c.fill();
      break;
    }
    case 'rpost': case 'bpost': {
      const col = id === 'rpost' ? ['#c83a4a', '#ff6a7a'] : ['#3a5ac8', '#6a9aff'];
      c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(X + s * 0.06, Y + s * 0.12, s * 0.92, s * 0.9);
      c.fillStyle = col[0]; c.fillRect(X + s * 0.06, Y + s * 0.18, s * 0.88, s * 0.78);
      c.fillStyle = col[1]; c.fillRect(X + s * 0.06, Y - s * 0.04, s * 0.88, s * 0.3);
      break;
    }
    case 'rpost_d': case 'bpost_d': {
      const col = id === 'rpost_d' ? '#c83a4a' : '#3a5ac8';
      c.strokeStyle = col; c.lineWidth = s * 0.06; c.setLineDash([s * 0.12, s * 0.08]); c.strokeRect(X + s * 0.12, Y + s * 0.12, s * 0.76, s * 0.76); c.setLineDash([]);
      break;
    }
    case 'iceblock':
      c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(X + s * 0.06, Y + s * 0.12, s * 0.92, s * 0.9);
      c.fillStyle = 'rgba(150,210,250,.9)'; c.fillRect(X + s * 0.04, Y + s * 0.18, s * 0.92, s * 0.78);
      c.fillStyle = 'rgba(210,240,255,.95)'; c.fillRect(X + s * 0.04, Y - s * 0.04, s * 0.92, s * 0.3);
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(X + s * 0.2, Y + s * 0.35); c.lineTo(X + s * 0.35, Y + s * 0.75); c.stroke();
      break;
    case 'jet': {
      c.fillStyle = '#2a1a1a'; c.beginPath(); c.arc(cx, Y + s * 0.5, s * 0.3, 0, 7); c.fill();
      c.fillStyle = '#5a3a3a'; c.beginPath(); c.arc(cx, Y + s * 0.5, s * 0.18, 0, 7); c.fill();
      if (o.on) { flame(c, cx, Y + s * 0.5, s, t, 2.4); } else if (o.warn) { circ(c, cx, Y + s * 0.5, s * 0.12, '#ff7a2a'); }
      break;
    }
    case 'spring': {
      const d = o.dir || [0, -1];
      c.fillStyle = 'rgba(255,255,255,.95)';
      for (const [a, b, r] of [[0.3, 0.55, 0.22], [0.55, 0.45, 0.25], [0.72, 0.58, 0.2]]) circ(c, X + s * a, Y + s * b, s * r, '#fff');
      c.save(); c.translate(cx, Y + s * 0.5); c.rotate(Math.atan2(d[1], d[0]) + Math.PI / 2);
      c.fillStyle = '#6a8ad8'; c.beginPath(); c.moveTo(0, -s * 0.25); c.lineTo(s * 0.16, 0); c.lineTo(-s * 0.16, 0); c.fill(); c.fillRect(-s * 0.06, 0, s * 0.12, s * 0.18);
      c.restore();
      break;
    }
    case 'turret': {
      const d = o.dir || [0, 1];
      shadow(c, X, Y, s, 0.4);
      c.fillStyle = '#6a5a5a'; rr(c, X + s * 0.12, Y + s * 0.1, s * 0.76, s * 0.75, s * 0.12); c.fill();
      c.fillStyle = '#8a7a7a'; rr(c, X + s * 0.18, Y - s * 0.15, s * 0.64, s * 0.45, s * 0.12); c.fill();
      circ(c, cx - s * 0.13, Y + s * 0.05, s * 0.06, '#ff7a2a'); circ(c, cx + s * 0.13, Y + s * 0.05, s * 0.06, '#ff7a2a');
      c.fillStyle = '#2a1a1a'; circ(c, cx + d[0] * s * 0.3, Y + s * 0.45 + d[1] * s * 0.3, s * 0.12, '#2a1a1a');
      break;
    }
    case 'cage': {
      c.fillStyle = 'rgba(255,210,240,.25)'; c.beginPath(); c.arc(cx, Y + s * 0.2, s * 0.75, 0, 7); c.fill();
      if (o.friend) drawChibi(c, FRIENDS[o.friend].ch, cx, Y + s * 0.85, s * 1.3, { t, lose: true });
      c.strokeStyle = '#ffd27a'; c.lineWidth = s * 0.05;
      for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(cx + k * s * 0.22, Y + s * 0.9); c.lineTo(cx + k * s * 0.22, Y - s * 0.5); c.stroke(); }
      c.beginPath(); c.ellipse(cx, Y - s * 0.5, s * 0.5, s * 0.15, 0, 0, 7); c.stroke(); c.beginPath(); c.ellipse(cx, Y + s * 0.9, s * 0.5, s * 0.15, 0, 0, 7); c.stroke();
      break;
    }
  }
}
export function drawPlate(c, X, Y, s, pressed) {
  c.fillStyle = pressed ? '#6fdc8c' : '#8a86a0'; rr(c, X + s * 0.12, Y + s * 0.12, s * 0.76, s * 0.76, s * 0.1); c.fill();
  c.fillStyle = pressed ? '#4aa86a' : '#5a5670'; rr(c, X + s * 0.22, Y + s * 0.22, s * 0.56, s * 0.56, s * 0.08); c.fill();
}

// ───────── 아이템 그림 ─────────
const TIERC = ['#b98a52', '#9aa0b0', '#e48a4a', '#dfe4f0', '#5a4a80', '#ffd24a'];
export function drawIcon(c, id, x, y, size) { // (x,y) 가운데
  const it = ITEMS[id];
  if (!it) return;
  if (it.tool) { drawTool(c, it.tool, it.tier, x, y, size, -0.6); return; }
  c.save();
  c.font = `${Math.round(size * 0.82)}px ${EMOJI}`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (it.col) { c.fillStyle = it.col; rr(c, x - size * 0.38, y - size * 0.38, size * 0.76, size * 0.76, size * 0.12); c.fill(); }
  else c.fillText(it.i, x, y + size * 0.04);
  c.restore();
}
export function drawTool(c, tool, tier, x, y, size, rot) {
  c.save(); c.translate(x, y); c.rotate(rot); const s = size;
  c.lineCap = 'round';
  const head = TIERC[tier] || TIERC[1];
  c.strokeStyle = '#8a5a34'; c.lineWidth = s * 0.11;
  if (tool === 'sword') {
    c.strokeStyle = tier === 0 ? '#b98a52' : head; c.lineWidth = s * 0.14;
    c.beginPath(); c.moveTo(0, s * 0.18); c.lineTo(0, -s * 0.42); c.stroke();
    c.strokeStyle = '#fff6'; c.lineWidth = s * 0.04; c.beginPath(); c.moveTo(-s * 0.02, s * 0.1); c.lineTo(-s * 0.02, -s * 0.36); c.stroke();
    c.strokeStyle = '#6a4a2a'; c.lineWidth = s * 0.08; c.beginPath(); c.moveTo(-s * 0.14, s * 0.2); c.lineTo(s * 0.14, s * 0.2); c.moveTo(0, s * 0.2); c.lineTo(0, s * 0.38); c.stroke();
  } else {
    c.beginPath(); c.moveTo(0, s * 0.4); c.lineTo(0, -s * 0.35); c.stroke();
    c.fillStyle = head;
    if (tool === 'axe') { c.beginPath(); c.moveTo(0, -s * 0.36); c.quadraticCurveTo(s * 0.38, -s * 0.38, s * 0.3, -s * 0.05); c.lineTo(0, -s * 0.12); c.fill(); }
    else if (tool === 'pick') { c.strokeStyle = head; c.lineWidth = s * 0.1; c.beginPath(); c.moveTo(-s * 0.34, -s * 0.18); c.quadraticCurveTo(0, -s * 0.48, s * 0.34, -s * 0.18); c.stroke(); }
    else if (tool === 'shovel') { c.beginPath(); c.moveTo(-s * 0.14, -s * 0.2); c.lineTo(s * 0.14, -s * 0.2); c.lineTo(s * 0.12, -s * 0.42); c.quadraticCurveTo(0, -s * 0.52, -s * 0.12, -s * 0.42); c.fill(); }
    else if (tool === 'hammer') { c.fillRect(-s * 0.22, -s * 0.44, s * 0.44, s * 0.2); }
  }
  c.restore();
}

// ───────── 몬스터 ─────────
export function drawFoe(c, e, X, Y, s, t) {
  const d = e.def, k = s;
  c.save(); c.translate(X, Y);
  if (e.iframe > 0 && Math.floor(t * 30) % 2) c.globalAlpha = 0.5;
  if (e.frozen > 0) c.filter = 'none';
  c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0, k * 0.05, k * e.r * 1.05, k * e.r * 0.4, 0, 0, 7); c.fill();
  const look = Math.sign(Math.cos(e.dir || 0)) || 1;
  const eyes = (y, sp = 0.12, r = 0.06) => { circ(c, -k * sp, y, k * r, '#fff'); circ(c, k * sp, y, k * r, '#fff'); circ(c, -k * sp + look * k * 0.02, y, k * r * 0.55, '#1e1428'); circ(c, k * sp + look * k * 0.02, y, k * r * 0.55, '#1e1428'); };
  switch (d.ai) {
    case 'hop': {
      const hop = e.hop > 0 ? Math.sin((0.38 - e.hop) / 0.38 * Math.PI) * k * 0.3 : 0, sq = e.hop > 0 ? 0.9 : 1 + Math.sin(t * 6) * 0.04;
      c.translate(0, -hop);
      c.fillStyle = d.col; c.beginPath(); c.ellipse(0, -k * 0.2 * sq, k * 0.34 / sq, k * 0.28 * sq, 0, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-k * 0.12, -k * 0.32, k * 0.08, k * 0.05, -0.5, 0, 7); c.fill();
      eyes(-k * 0.22);
      if (e.type === 'nslime') { c.fillStyle = '#ffd27a'; c.beginPath(); c.moveTo(-k * 0.1, -k * 0.48); c.lineTo(0, -k * 0.62); c.lineTo(k * 0.1, -k * 0.48); c.fill(); }
      break;
    }
    case 'crab': case 'boss_crab': {
      const big = d.ai === 'boss_crab' ? 2.8 : 1;
      c.scale(big, big);
      const w = Math.sin(t * 12) * k * 0.03;
      c.strokeStyle = d.col; c.lineWidth = k * 0.06;
      for (const sd of [-1, 1]) for (let j = 0; j < 3; j++) { c.beginPath(); c.moveTo(sd * k * 0.2, -k * 0.12 + j * k * 0.06); c.lineTo(sd * k * 0.4, -k * 0.02 + j * k * 0.08 + (j % 2 ? w : -w)); c.stroke(); }
      c.fillStyle = d.col; c.beginPath(); c.ellipse(0, -k * 0.18, k * 0.3, k * 0.2, 0, 0, 7); c.fill();
      for (const sd of [-1, 1]) { circ(c, sd * k * 0.38, -k * 0.34 + (e.st === 'charge' ? -k * 0.05 : 0), k * 0.12, d.col); c.fillStyle = '#fff4'; c.fillRect(sd * k * 0.38 - k * 0.02, -k * 0.42, k * 0.04, k * 0.1); }
      c.strokeStyle = d.col; c.lineWidth = k * 0.04; c.beginPath(); c.moveTo(-k * 0.08, -k * 0.3); c.lineTo(-k * 0.1, -k * 0.4); c.moveTo(k * 0.08, -k * 0.3); c.lineTo(k * 0.1, -k * 0.4); c.stroke();
      circ(c, -k * 0.1, -k * 0.42, k * 0.05, '#fff'); circ(c, k * 0.1, -k * 0.42, k * 0.05, '#fff'); circ(c, -k * 0.1, -k * 0.42, k * 0.025, '#111'); circ(c, k * 0.1, -k * 0.42, k * 0.025, '#111');
      if (big > 1) { c.fillStyle = '#ffd27a'; c.beginPath(); c.moveTo(-k * 0.12, -k * 0.36); c.lineTo(-k * 0.06, -k * 0.46); c.lineTo(0, -k * 0.38); c.lineTo(k * 0.06, -k * 0.46); c.lineTo(k * 0.12, -k * 0.36); c.fill(); }
      if (e.tele > 0) { c.strokeStyle = '#ff5a6a'; c.lineWidth = k * 0.03; c.beginPath(); c.arc(0, -k * 0.2, k * (0.45 + Math.sin(t * 30) * 0.03), 0, 7); c.stroke(); }
      break;
    }
    case 'bat': {
      const f = Math.sin(t * 20) * 0.6, y = -k * 0.45 + Math.sin(t * 5) * k * 0.05;
      c.fillStyle = d.col;
      for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * k * 0.08, y); c.quadraticCurveTo(sd * k * 0.35, y - k * 0.25 * f - k * 0.1, sd * k * 0.45, y + k * 0.05); c.quadraticCurveTo(sd * k * 0.28, y, sd * k * 0.08, y + k * 0.08); c.fill(); }
      circ(c, 0, y, k * 0.15, d.col); circ(c, -k * 0.05, y - k * 0.02, k * 0.035, '#ffd27a'); circ(c, k * 0.05, y - k * 0.02, k * 0.035, '#ffd27a');
      break;
    }
    case 'shooter': {
      const pu = e.cd < 0.4 ? 1.1 : 1;
      c.fillStyle = '#f4ead8'; c.fillRect(-k * 0.12, -k * 0.3, k * 0.24, k * 0.3);
      c.fillStyle = d.col; c.beginPath(); c.ellipse(0, -k * 0.32, k * 0.34 * pu, k * 0.24 * pu, 0, Math.PI, 0); c.fill();
      circ(c, -k * 0.14, -k * 0.42, k * 0.05, '#fff'); circ(c, k * 0.1, -k * 0.46, k * 0.06, '#fff');
      circ(c, -k * 0.05, -k * 0.16, k * 0.03, '#1e1428'); circ(c, k * 0.05, -k * 0.16, k * 0.03, '#1e1428');
      break;
    }
    case 'wisp': {
      const y = -k * 0.5 + Math.sin(t * 3) * k * 0.08;
      c.fillStyle = d.col + '55'; c.beginPath(); c.arc(0, y, k * 0.4, 0, 7); c.fill();
      c.fillStyle = d.col; c.beginPath(); c.moveTo(-k * 0.2, y); c.quadraticCurveTo(0, y - k * 0.6, k * 0.2, y); c.arc(0, y, k * 0.2, 0, Math.PI); c.fill();
      circ(c, -k * 0.07, y, k * 0.04, '#fff'); circ(c, k * 0.07, y, k * 0.04, '#fff');
      break;
    }
    case 'knight': {
      c.rotate(0);
      c.fillStyle = '#8a6a5a'; c.beginPath(); c.ellipse(0, -k * 0.2, k * 0.3, k * 0.22, 0, 0, 7); c.fill();
      c.fillStyle = d.col; c.beginPath(); c.moveTo(-k * 0.35, -k * 0.05); c.quadraticCurveTo(-k * 0.2, -k * 0.75, k * 0.1, -k * 0.7); c.quadraticCurveTo(k * 0.35, -k * 0.5, k * 0.35, -k * 0.05); c.fill();
      c.strokeStyle = '#c89a6a'; c.lineWidth = k * 0.04; for (let j = 1; j < 4; j++) { c.beginPath(); c.arc(0, -k * 0.05, k * j * 0.12, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
      eyes(-k * 0.2, 0.1, 0.05);
      // 방패 (보는 쪽)
      if (!e.open) { c.save(); c.rotate(e.dir || 0); c.fillStyle = '#c8c4d4'; c.fillRect(k * 0.32, -k * 0.3, k * 0.1, k * 0.35); c.restore(); }
      break;
    }
    case 'gob': {
      const bob = Math.sin(t * 10) * k * 0.03;
      c.fillStyle = d.col; rr(c, -k * 0.22, -k * 0.55 + bob, k * 0.44, k * 0.5, k * 0.18); c.fill();
      c.strokeStyle = d.col; c.lineWidth = k * 0.07; c.beginPath(); c.moveTo(-k * 0.1, -k * 0.08); c.lineTo(-k * 0.18, 0); c.moveTo(k * 0.1, -k * 0.08); c.lineTo(k * 0.18, 0); c.stroke();
      c.fillStyle = '#5ab05a'; c.beginPath(); c.ellipse(-k * 0.08, -k * 0.62 + bob, k * 0.12, k * 0.05, -0.6, 0, 7); c.fill(); c.beginPath(); c.ellipse(k * 0.1, -k * 0.64 + bob, k * 0.12, k * 0.05, 0.6, 0, 7); c.fill();
      circ(c, -k * 0.08, -k * 0.38 + bob, k * 0.045, '#ffd27a'); circ(c, k * 0.08, -k * 0.38 + bob, k * 0.045, '#ffd27a');
      break;
    }
    case 'spiny': {
      const pu = e.cd < 0.4 ? 1.12 : 1;
      c.fillStyle = d.col; rr(c, -k * 0.22 * pu, -k * 0.7, k * 0.44 * pu, k * 0.7, k * 0.2); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = k * 0.025; for (let j = 0; j < 8; j++) { const a = j / 8 * 6.28; c.beginPath(); c.moveTo(Math.cos(a) * k * 0.2, -k * 0.35 + Math.sin(a) * k * 0.3); c.lineTo(Math.cos(a) * k * 0.3, -k * 0.35 + Math.sin(a) * k * 0.4); c.stroke(); }
      circ(c, 0, -k * 0.75, k * 0.08, '#ff7aa8');
      eyes(-k * 0.45, 0.09, 0.05);
      break;
    }
    case 'burrow': {
      if (e.under || e.st === 'rise') {
        c.fillStyle = 'rgba(120,80,30,.55)'; c.beginPath(); c.ellipse(0, -k * 0.02, k * 0.34, k * 0.14, 0, 0, 7); c.fill();
        if (e.st === 'rise') { c.strokeStyle = '#ff5a6a'; c.lineWidth = k * 0.04; c.beginPath(); c.arc(0, 0, k * (0.4 + Math.sin(t * 30) * 0.04), 0, 7); c.stroke(); }
        for (let j = 0; j < 3; j++) circ(c, Math.sin(t * 8 + j * 2) * k * 0.2, -k * 0.08, k * 0.04, '#c8a060');
        break;
      }
      c.fillStyle = d.col;
      for (let j = 3; j >= 0; j--) circ(c, Math.sin(t * 4 + j) * k * 0.06, -k * (0.12 + j * 0.16), k * (0.22 - j * 0.02), j % 2 ? d.col : '#c8904a');
      circ(c, 0, -k * 0.7, k * 0.2, d.col);
      c.fillStyle = '#3a1a1a'; c.beginPath(); c.arc(0, -k * 0.66, k * 0.1, 0, Math.PI); c.fill();
      eyes(-k * 0.76, 0.08, 0.045);
      break;
    }
    case 'boss_yeti': {
      const bob = Math.sin(t * 6) * k * 0.03, lift = e.hop ? -k * 0.5 : 0;
      c.translate(0, lift + bob);
      if (e.tele > 0 && e.st === 'leap') c.scale(1.1, 0.85);
      c.fillStyle = '#e8f0ff'; c.beginPath(); c.ellipse(0, -k * 0.7, k * 0.9, k * 0.85, 0, 0, 7); c.fill();
      for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(sd * k * 0.85, -k * 0.55, k * 0.28, k * 0.42, sd * 0.4, 0, 7); c.fill(); c.beginPath(); c.ellipse(sd * k * 0.4, -k * 0.02, k * 0.25, k * 0.15, 0, 0, 7); c.fill(); }
      c.fillStyle = '#9ab8e8'; c.beginPath(); c.ellipse(0, -k * 0.95, k * 0.45, k * 0.35, 0, 0, 7); c.fill();
      circ(c, -k * 0.17, -k * 1.0, k * 0.08, '#fff'); circ(c, k * 0.17, -k * 1.0, k * 0.08, '#fff'); circ(c, -k * 0.17, -k * 0.98, k * 0.045, '#1a2a5a'); circ(c, k * 0.17, -k * 0.98, k * 0.045, '#1a2a5a');
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-k * 0.15, -k * 0.8); c.lineTo(-k * 0.1, -k * 0.68); c.lineTo(-k * 0.05, -k * 0.8); c.moveTo(k * 0.05, -k * 0.8); c.lineTo(k * 0.1, -k * 0.68); c.lineTo(k * 0.15, -k * 0.8); c.fill();
      c.fillStyle = '#c8e8fa'; c.beginPath(); c.moveTo(-k * 0.3, -k * 1.45); c.lineTo(-k * 0.15, -k * 1.75); c.lineTo(0, -k * 1.48); c.lineTo(k * 0.15, -k * 1.75); c.lineTo(k * 0.3, -k * 1.45); c.fill();
      break;
    }
    case 'boss_worm': {
      if (e.under) {
        c.fillStyle = 'rgba(140,90,30,.6)'; c.beginPath(); c.ellipse(0, 0, k * 0.9, k * 0.35, 0, 0, 7); c.fill();
        for (let j = 0; j < 6; j++) circ(c, Math.cos(t * 6 + j) * k * 0.6, -k * 0.1 + Math.sin(t * 9 + j) * k * 0.08, k * 0.07, '#d8a860');
        break;
      }
      for (let j = 4; j >= 0; j--) { const sw = Math.sin(t * 3 + j * 0.7) * k * 0.15; circ(c, sw, -k * (0.25 + j * 0.32), k * (0.55 - j * 0.04), j % 2 ? '#d89a4a' : '#b8783a'); }
      const hy = -k * 1.75;
      circ(c, Math.sin(t * 3 + 3) * k * 0.15, hy, k * 0.6, '#d89a4a');
      c.fillStyle = '#3a1a1a'; c.beginPath(); c.ellipse(0, hy + k * 0.15, k * 0.35, k * 0.25, 0, 0, 7); c.fill();
      c.fillStyle = '#fff'; for (let j = -2; j <= 2; j++) { c.beginPath(); c.moveTo(j * k * 0.12 - k * 0.04, hy - k * 0.05); c.lineTo(j * k * 0.12, hy + k * 0.08); c.lineTo(j * k * 0.12 + k * 0.04, hy - k * 0.05); c.fill(); }
      circ(c, -k * 0.25, hy - k * 0.25, k * 0.09, '#ffd24a'); circ(c, k * 0.25, hy - k * 0.25, k * 0.09, '#ffd24a'); circ(c, -k * 0.25, hy - k * 0.25, k * 0.04, '#111'); circ(c, k * 0.25, hy - k * 0.25, k * 0.04, '#111');
      c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(-k * 0.3, hy - k * 0.5); c.lineTo(-k * 0.15, hy - k * 0.8); c.lineTo(0, hy - k * 0.55); c.lineTo(k * 0.15, hy - k * 0.8); c.lineTo(k * 0.3, hy - k * 0.5); c.fill();
      break;
    }
    case 'boss_golem': {
      const bob = Math.sin(t * 3) * k * 0.03, glow = `rgba(255,${120 + Math.sin(t * 5) * 50},40,1)`;
      if (e.tele > 0) c.scale(1.08, 0.92);
      c.fillStyle = '#4a3a40';
      rr(c, -k * 0.85, -k * 1.5 + bob, k * 1.7, k * 1.2, k * 0.3); c.fill();
      for (const sd of [-1, 1]) { rr(c, sd * k * 0.85 - k * 0.3, -k * 1.2 + bob, k * 0.6, k * 1.0, k * 0.2); c.fill(); rr(c, sd * k * 0.45 - k * 0.25, -k * 0.4, k * 0.5, k * 0.45, k * 0.12); c.fill(); }
      c.strokeStyle = glow; c.lineWidth = k * 0.07;
      c.beginPath(); c.moveTo(-k * 0.5, -k * 1.3 + bob); c.lineTo(-k * 0.2, -k * 0.9 + bob); c.lineTo(-k * 0.4, -k * 0.5 + bob); c.moveTo(k * 0.4, -k * 1.35 + bob); c.lineTo(k * 0.15, -k * 0.85 + bob); c.lineTo(k * 0.45, -k * 0.55 + bob); c.stroke();
      rr(c, -k * 0.4, -k * 2.05 + bob, k * 0.8, k * 0.6, k * 0.18); c.fillStyle = '#5a4a50'; c.fill();
      circ(c, -k * 0.17, -k * 1.78 + bob, k * 0.09, glow); circ(c, k * 0.17, -k * 1.78 + bob, k * 0.09, glow);
      break;
    }
    case 'boss_bird': {
      const f = Math.sin(t * (e.st === 'dive' ? 20 : 8)), y = -k * 1.1 + Math.sin(t * 2) * k * 0.1;
      c.fillStyle = '#e8b830';
      for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * k * 0.2, y); c.quadraticCurveTo(sd * k * 1.0, y - k * 0.6 * f - k * 0.3, sd * k * 1.5, y + k * 0.1); c.lineTo(sd * k * 1.1, y + k * 0.2); c.lineTo(sd * k * 1.25, y + k * 0.35); c.lineTo(sd * k * 0.8, y + k * 0.3); c.quadraticCurveTo(sd * k * 0.4, y + k * 0.3, sd * k * 0.2, y + k * 0.2); c.fill(); }
      c.fillStyle = '#ffd84a'; c.beginPath(); c.ellipse(0, y, k * 0.4, k * 0.5, 0, 0, 7); c.fill();
      c.fillStyle = '#fff6c8'; c.beginPath(); c.ellipse(0, y + k * 0.1, k * 0.25, k * 0.33, 0, 0, 7); c.fill();
      circ(c, 0, y - k * 0.5, k * 0.28, '#ffd84a');
      c.fillStyle = '#ff8a3a'; c.beginPath(); c.moveTo(-k * 0.08, y - k * 0.45); c.lineTo(0, y - k * 0.28); c.lineTo(k * 0.08, y - k * 0.45); c.fill();
      circ(c, -k * 0.1, y - k * 0.55, k * 0.05, '#2a2a5a'); circ(c, k * 0.1, y - k * 0.55, k * 0.05, '#2a2a5a');
      c.strokeStyle = '#6ad8ff'; c.lineWidth = k * 0.05; c.beginPath(); c.moveTo(-k * 0.1, y - k * 0.75); c.lineTo(k * 0.05, y - k * 0.95); c.lineTo(-k * 0.05, y - k * 0.95); c.lineTo(k * 0.12, y - k * 1.15); c.stroke();
      if (e.tele > 0) { c.strokeStyle = '#ff5a6a'; c.lineWidth = k * 0.04; c.beginPath(); c.arc(0, y, k * (0.75 + Math.sin(t * 30) * 0.04), 0, 7); c.stroke(); }
      break;
    }
    case 'boss_ari': {
      if (e.under) { c.globalAlpha = 0.35; }
      const y = Math.sin(t * 2.5) * k * 0.08 - k * 0.15;
      c.fillStyle = 'rgba(255,159,192,.25)'; c.beginPath(); c.arc(0, -k * 0.6 + y, k * 0.9, 0, 7); c.fill();
      for (let j = 0; j < 9; j++) { const a = t * 1.5 + j / 9 * 6.28; circ(c, Math.cos(a) * k * 0.95, -k * 0.6 + y + Math.sin(a) * k * 0.45, k * 0.09, j % 2 ? '#ff9fc0' : '#9ad8ff'); }
      c.translate(0, y);
      drawChibi(c, FRIENDS.ari.ch, 0, 0, k * 1.5, { t });
      break;
    }
    case 'boss_vine': {
      const sw = Math.sin(t * 1.5) * 0.1;
      c.strokeStyle = '#3a8a3a'; c.lineWidth = k * 0.18;
      for (let j = 0; j < 6; j++) { const a = j / 6 * 6.28 + t * 0.3; c.beginPath(); c.moveTo(0, -k * 0.3); c.quadraticCurveTo(Math.cos(a) * k * 1.2, -k * 0.3 + Math.sin(a) * k * 0.5, Math.cos(a + 0.4) * k * 1.5, Math.sin(a + 0.4) * k * 0.7); c.stroke(); }
      c.save(); c.rotate(sw);
      for (let j = 0; j < 8; j++) { const a = j / 8 * 6.28; c.fillStyle = j % 2 ? '#ff7aa8' : '#ff9fc0'; c.beginPath(); c.ellipse(Math.cos(a) * k * 0.55, -k * 0.9 + Math.sin(a) * k * 0.55, k * 0.4, k * 0.22, a, 0, 7); c.fill(); }
      circ(c, 0, -k * 0.9, k * 0.5, '#ffd27a');
      circ(c, -k * 0.17, -k * 0.95, k * 0.09, '#fff'); circ(c, k * 0.17, -k * 0.95, k * 0.09, '#fff'); circ(c, -k * 0.17, -k * 0.93, k * 0.05, '#c23a6a'); circ(c, k * 0.17, -k * 0.93, k * 0.05, '#c23a6a');
      c.strokeStyle = '#a0522d'; c.lineWidth = k * 0.05; c.beginPath(); c.arc(0, -k * 0.78, k * 0.15, 0.2, Math.PI - 0.2); c.stroke();
      c.restore();
      break;
    }
  }
  if (e.frozen > 0) { c.globalAlpha = 0.55; c.fillStyle = '#bfefff'; c.beginPath(); c.ellipse(0, -k * 0.25, k * (e.r + 0.08), k * (e.r + 0.15), 0, 0, 7); c.fill(); }
  if (e.stun > 0) { c.globalAlpha = 1; for (let j = 0; j < 3; j++) { const a = t * 5 + j * 2.1; circ(c, Math.cos(a) * k * 0.25, -k * 0.7 + Math.sin(a) * k * 0.08, k * 0.05, '#ffd27a'); } }
  c.restore();
}
export const SHOT_COL = { fire: '#ff8a3a', spore: '#e05a9a', fireorb: '#6ad8ff', ember: '#ff7a3a', bubble: '#bfe8ff', seed: '#c8a04a', ice: '#9ad8ff', needle: '#8ad86a', foxfire: '#ff9fc0', sand: '#d8a860', snow: '#ffffff', feather: '#ffd84a' };
