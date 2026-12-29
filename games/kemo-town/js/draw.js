// 케모미미 마을 만들기: 아이소메트릭 그림 (땅·길·건물). 좌표는 확대 1배 기준 픽셀.
import { BUILD, T } from './data.js';
import { drawChibi } from '../../../assets/kemo/char.js';

export const HW = 32, HH = 16; // 칸 반폭·반높이
export const iso = (x, y, z = 0) => [(x - y) * HW, (x + y) * HH - z];

function poly(ctx, pts, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
}
function shade(hex, k) {
  // k < 0 어둡게, > 0 밝게
  let c = hex.replace('#', '');
  if (c.length === 3) c = c.split('').map((x) => x + x).join('');
  const n = parseInt(c, 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return (h & 0xffff) / 65536; };

// ───────── 땅 ─────────
// look: { season 0~3, snow(눈꽃 고원 겨울), t 시간 }
export function groundColor(t, x, y, look) {
  const v = hash(x, y);
  let c;
  switch (t) {
    case T.WATER: return v < 0.5 ? '#4f9ad8' : '#4a94d2';
    case T.SAND: c = v < 0.5 ? '#ead69e' : '#e2cd92'; break;
    case T.MOUNT: c = '#8a7f78'; break;
    case T.ROCK: c = v < 0.5 ? '#a8b08a' : '#a0a884'; break;
    case T.FOREST: c = v < 0.5 ? '#5aa25a' : '#539a54'; break;
    case T.MEADOW: c = v < 0.5 ? '#94d276' : '#8ccb6e'; break;
    default: c = v < 0.5 ? '#7cc46a' : '#75bd63';
  }
  if (look.season === 2 && (t === T.GRASS || t === T.MEADOW || t === T.FOREST)) c = v < 0.5 ? '#a8c460' : '#a0bc5a';
  if (look.season === 3 && t !== T.WATER) c = v < 0.5 ? '#eef2fa' : '#e6ecf6';
  return c;
}
export function drawGround(ctx, g, x, y, look) {
  const i = y * g.w + x, t = g.t[i];
  const [sx, sy] = iso(x, y);
  const d = [[sx, sy], [sx + HW, sy + HH], [sx, sy + HH * 2], [sx - HW, sy + HH]];
  poly(ctx, d, groundColor(t, x, y, look));
  if (t === T.WATER) {
    // 물결
    const ph = look.t * 1.5 + hash(x, y) * 6;
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    const ox = Math.sin(ph) * 6;
    ctx.moveTo(sx - 10 + ox, sy + HH + 2); ctx.lineTo(sx - 2 + ox, sy + HH + 2);
    ctx.stroke();
    // 물가 테두리
    const shore = (dx, dy) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < g.w && ny < g.h && g.t[ny * g.w + nx] !== T.WATER; };
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2;
    ctx.beginPath();
    if (shore(0, -1)) { ctx.moveTo(d[0][0], d[0][1]); ctx.lineTo(d[1][0], d[1][1]); }
    if (shore(-1, 0)) { ctx.moveTo(d[0][0], d[0][1]); ctx.lineTo(d[3][0], d[3][1]); }
    ctx.stroke();
  } else if (t === T.MEADOW && look.season !== 3) {
    const cols = ['#ff9fc0', '#ffe27a', '#ffffff', '#c9a0ff'];
    for (let k = 0; k < 3; k++) {
      const a = hash(x * 3 + k, y * 7 - k), b = hash(x + k * 11, y * 5 + k);
      ctx.fillStyle = cols[(k + x + y) % 4];
      ctx.beginPath(); ctx.arc(sx + (a - 0.5) * 34, sy + HH + (b - 0.5) * 14, 1.8, 0, 7); ctx.fill();
    }
  }
}
// 길 (땅 위에)
export function drawRoad(ctx, g, x, y, look) {
  const i = y * g.w + x, kind = g.road[i];
  const [cx, cy] = iso(x + 0.5, y + 0.5);
  const water = g.t[i] === T.WATER;
  const col = water ? '#a87a4a' : kind === 2 ? '#c8c0d8' : look.season === 3 ? '#cbb8a0' : '#d8b98a';
  const edge = water ? '#6a4a2a' : kind === 2 ? '#8a80a0' : '#b08a5a';
  const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < g.w && ny < g.h && (g.road[ny * g.w + nx] || (g.occ[ny * g.w + nx] && g.byId[g.occ[ny * g.w + nx]] && g.byId[g.occ[ny * g.w + nx]].id === 'hall')); });
  ctx.lineCap = 'round';
  for (const pass of [0, 1]) {
    ctx.strokeStyle = pass ? col : edge;
    ctx.lineWidth = pass ? 13 : 16;
    ctx.beginPath();
    ctx.moveTo(cx, cy); ctx.lineTo(cx + 0.01, cy);
    for (const [dx, dy] of nb) { const [ex, ey] = iso(x + 0.5 + dx * 0.5, y + 0.5 + dy * 0.5); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); }
    ctx.stroke();
  }
  if (water) {
    ctx.strokeStyle = 'rgba(80,50,20,.6)'; ctx.lineWidth = 1;
    for (const [dx, dy] of nb.length ? nb : [[1, 0]]) {
      for (let k = -2; k <= 2; k++) {
        const ax = dy !== 0 ? 1 : 0, ay = dx !== 0 ? 1 : 0;
        const [px, py] = iso(x + 0.5 + dx * 0.25 + ax * 0.0 + (dx ? k * 0.08 : 0), y + 0.5 + dy * 0.25 + (dy ? k * 0.08 : 0));
        ctx.beginPath(); ctx.moveTo(px - (dy ? 5 : 3), py - (dx ? -2 : 2)); ctx.lineTo(px + (dy ? 5 : 3), py + (dx ? -2 : 2)); ctx.stroke();
      }
    }
  } else if (kind === 2) {
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.beginPath(); ctx.arc(cx - 3, cy, 1.4, 0, 7); ctx.arc(cx + 3, cy + 1, 1.4, 0, 7); ctx.fill();
  }
}

// 땅 위 물건 (나무·바위·산): 건물과 같은 깊이 순서로 그림
export function drawProp(ctx, g, x, y, look) {
  const t = g.t[y * g.w + x];
  const [cx, cy] = iso(x + 0.5, y + 0.5);
  if (t === T.FOREST) {
    const n = 2 + (hash(x, y) > 0.5 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const ox = (hash(x + k, y * 3) - 0.5) * 30, oy = (hash(x * 5, y + k) - 0.5) * 10;
      tree(ctx, cx + ox, cy + oy - 2, 0.8 + hash(k, x + y) * 0.4, look, hash(x - k, y));
    }
  } else if (t === T.ROCK) {
    rock(ctx, cx - 6, cy + 2, 9, look); rock(ctx, cx + 7, cy - 1, 7, look);
  } else if (t === T.MOUNT) {
    const h = 26 + hash(x, y) * 16;
    poly(ctx, [[cx - HW + 2, cy + 2], [cx - 4, cy - h], [cx + 2, cy + HH - 2]], '#7a6f68');
    poly(ctx, [[cx + 2, cy + HH - 2], [cx - 4, cy - h], [cx + HW - 2, cy + 2]], '#958a82');
    poly(ctx, [[cx - 11, cy - h + 14], [cx - 4, cy - h], [cx + 4, cy - h + 12], [cx - 2, cy - h + 16]], look.season === 3 ? '#ffffff' : '#e8e4f0');
  }
}
export function tree(ctx, x, y, s, look, v = 0.5) {
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 9 * s, 4 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a5236'; ctx.fillRect(x - 1.5 * s, y - 8 * s, 3 * s, 9 * s);
  const cols = look.season === 2 ? (v < 0.5 ? ['#e8903a', '#f0b04a'] : ['#d8603a', '#e8903a']) : look.season === 3 ? ['#5a8a6a', '#e8f0f8'] : v < 0.3 ? ['#3f8a4a', '#5aae5a'] : ['#4a9a52', '#6cc06a'];
  ctx.fillStyle = cols[0]; ctx.beginPath(); ctx.moveTo(x - 10 * s, y - 6 * s); ctx.lineTo(x, y - 28 * s); ctx.lineTo(x + 10 * s, y - 6 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = cols[1]; ctx.beginPath(); ctx.moveTo(x - 7 * s, y - 15 * s); ctx.lineTo(x, y - 31 * s); ctx.lineTo(x + 7 * s, y - 15 * s); ctx.closePath(); ctx.fill();
  if (look.season === 0 && v > 0.7) { ctx.fillStyle = '#ffc0d8'; ctx.beginPath(); ctx.arc(x + 3 * s, y - 14 * s, 2 * s, 0, 7); ctx.arc(x - 3 * s, y - 20 * s, 1.6 * s, 0, 7); ctx.fill(); }
}
function roundTree(ctx, x, y, s, look, fruit) {
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x, y + 1, 8 * s, 3.5 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a5236'; ctx.fillRect(x - 1.5 * s, y - 8 * s, 3 * s, 9 * s);
  ctx.fillStyle = look.season === 2 ? '#d89a3a' : look.season === 3 ? '#9ab0a0' : '#5aae5a';
  ctx.beginPath(); ctx.arc(x, y - 13 * s, 8 * s, 0, 7); ctx.fill();
  ctx.fillStyle = look.season === 3 ? '#f4f8ff' : 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(x - 2 * s, y - 16 * s, 4 * s, 0, 7); ctx.fill();
  if (fruit && look.season !== 3) { ctx.fillStyle = fruit; for (const [a, b] of [[-4, -12], [3, -15], [2, -9]]) { ctx.beginPath(); ctx.arc(x + a * s, y + b * s, 1.8 * s, 0, 7); ctx.fill(); } }
}
function rock(ctx, x, y, r, look) {
  poly(ctx, [[x - r, y], [x - r * 0.6, y - r * 0.9], [x + r * 0.3, y - r], [x + r, y - r * 0.2], [x + r * 0.7, y + r * 0.3], [x - r * 0.5, y + r * 0.35]], '#9a98a8');
  poly(ctx, [[x - r * 0.6, y - r * 0.9], [x + r * 0.3, y - r], [x + r, y - r * 0.2], [x, y - r * 0.3]], look.season === 3 ? '#ffffff' : '#bcbac8');
}

// ───────── 건물 ─────────
// 상자: 바닥 네모(x0..x1, y0..y1)를 높이 h로 세운 것. 왼쪽 면·오른쪽 면·윗면
function box(ctx, x0, y0, x1, y1, z0, h, wall, top) {
  const A = iso(x0, y0, z0 + h), B = iso(x1, y0, z0 + h), C = iso(x1, y1, z0 + h), D = iso(x0, y1, z0 + h);
  const B0 = iso(x1, y0, z0), C0 = iso(x1, y1, z0), D0 = iso(x0, y1, z0);
  poly(ctx, [D0, C0, C, D], shade(wall, -0.08));
  poly(ctx, [C0, B0, B, C], shade(wall, -0.24));
  if (top) poly(ctx, [A, B, C, D], top);
  return { A, B, C, D, B0, C0, D0 };
}
// 왼쪽 면(앞)의 한 점: u 0~1 (x0→x1 방향), v 높이
const leftPt = (x0, y1, x1, u, z) => iso(x0 + (x1 - x0) * u, y1, z);
const rightPt = (x1, y1, y0, u, z) => iso(x1, y1 - (y1 - y0) * u, z);

function windowsOn(ctx, x0, y0, x1, y1, z0, h, rows, cols, night, glows, side = 'both') {
  const wcol = night ? '#ffe28a' : '#bfe3ff';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const v = z0 + h * (r + 0.55) / rows, u = (c + 0.5) / cols, ww = 0.32 / cols, wh = Math.min(7, h / rows * 0.45);
    if (side !== 'right') {
      const p = [leftPt(x0, y1, x1, u - ww, v - wh / 2), leftPt(x0, y1, x1, u + ww, v - wh / 2), leftPt(x0, y1, x1, u + ww, v + wh / 2), leftPt(x0, y1, x1, u - ww, v + wh / 2)];
      poly(ctx, p, wcol);
      if (night) glows.push(leftPt(x0, y1, x1, u, v));
    }
    if (side !== 'left') {
      const p = [rightPt(x1, y1, y0, u - ww, v - wh / 2), rightPt(x1, y1, y0, u + ww, v - wh / 2), rightPt(x1, y1, y0, u + ww, v + wh / 2), rightPt(x1, y1, y0, u - ww, v + wh / 2)];
      poly(ctx, p, night ? '#f0c860' : '#a8cfe8');
      if (night) glows.push(rightPt(x1, y1, y0, u, v));
    }
  }
}
function door(ctx, x0, y1, x1, z0, col = '#7a4a2a') {
  const p = [leftPt(x0, y1, x1, 0.4, z0), leftPt(x0, y1, x1, 0.6, z0), leftPt(x0, y1, x1, 0.6, z0 + 8), leftPt(x0, y1, x1, 0.4, z0 + 8)];
  poly(ctx, p, col);
}
function gable(ctx, x0, y0, x1, y1, z, rh, col) {
  // 용마루는 x 방향 (앞 경사면이 보임)
  const ym = (y0 + y1) / 2;
  const A = iso(x0, y0, z), B = iso(x1, y0, z), C = iso(x1, y1, z), D = iso(x0, y1, z), R1 = iso(x0, ym, z + rh), R2 = iso(x1, ym, z + rh);
  poly(ctx, [A, B, R2, R1], shade(col, -0.25));
  poly(ctx, [C, B, R2], shade(col, -0.1));
  poly(ctx, [D, C, R2, R1], col);
  ctx.strokeStyle = shade(col, -0.4); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(R1[0], R1[1]); ctx.lineTo(R2[0], R2[1]); ctx.stroke();
}
function pyramid(ctx, x0, y0, x1, y1, z, rh, col) {
  const A = iso(x0, y0, z), B = iso(x1, y0, z), C = iso(x1, y1, z), D = iso(x0, y1, z), P = iso((x0 + x1) / 2, (y0 + y1) / 2, z + rh);
  poly(ctx, [D, C, P], col); poly(ctx, [C, B, P], shade(col, -0.2)); poly(ctx, [A, D, P], shade(col, 0.1));
}
function dome(ctx, x0, y0, x1, y1, z, col) {
  const [cx, cy] = iso((x0 + x1) / 2, (y0 + y1) / 2, z);
  const r = (x1 - x0) * HW * 0.8;
  ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.5, 0, 0, Math.PI); ctx.arc(cx, cy, r, Math.PI, 0, false); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.arc(cx - r * 0.35, cy - r * 0.5, r * 0.25, 0, 7); ctx.fill();
}
function awning(ctx, x0, y1, x1, z, a, b) {
  const n = 6;
  for (let k = 0; k < n; k++) {
    const u0 = k / n, u1 = (k + 1) / n;
    const p = [leftPt(x0, y1, x1, u0, z), leftPt(x0, y1, x1, u1, z), iso(x0 + (x1 - x0) * u1, y1 + 0.18, z - 6), iso(x0 + (x1 - x0) * u0, y1 + 0.18, z - 6)];
    poly(ctx, p, k % 2 ? a : b);
  }
}
function fence(ctx, x0, y0, x1, y1, col = '#c9925a') {
  ctx.strokeStyle = col; ctx.lineWidth = 1.5;
  const seg = (ax, ay, bx, by) => { const p = iso(ax, ay, 4), q = iso(bx, by, 4); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); };
  seg(x0, y1, x1, y1); seg(x1, y1, x1, y0); seg(x0, y0, x0, y1); seg(x0, y0, x1, y0);
}
function smoke(ctx, x, y, t) {
  for (let k = 0; k < 3; k++) {
    const p = (t * 0.5 + k / 3) % 1;
    ctx.fillStyle = `rgba(240,240,250,${0.5 * (1 - p)})`;
    ctx.beginPath(); ctx.arc(x + Math.sin(p * 5 + k) * 3, y - p * 18, 2 + p * 4, 0, 7); ctx.fill();
  }
}
function glyph(ctx, s, x, y, size) {
  ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// 건물 하나. o: { t, night, glows, zoom, season, alpha, ghost }
export function drawBuilding(ctx, g, b, o) {
  const d = BUILD[b.id], s = d.sz, L = d.look || {};
  const m = 0.1, x0 = b.x + m, y0 = b.y + m, x1 = b.x + s - m, y1 = b.y + s - m;
  const t = o.t || 0, night = o.night, glows = o.glows || [];
  const look = { season: o.season || 0, t };
  const lvH = (b.lv || 1) - 1;
  // 바닥 그림자
  poly(ctx, [iso(b.x + 0.04, b.y + 0.04), iso(b.x + s - 0.04, b.y + 0.04), iso(b.x + s - 0.04, b.y + s - 0.04), iso(b.x + 0.04, b.y + s - 0.04)], 'rgba(40,30,60,.14)');
  const style = L.s || 'gable';
  switch (style) {
    case 'gable': case 'shop': case 'chimney': case 'mine': {
      let h = (L.h || 14) + lvH * 5;
      if (d.home) { h = [0, 12, 15, 20, 26, 32][b.hl || 1] * (s === 2 ? 1.5 : 1); }
      const wall = d.home ? houseWall(b) : L.w;
      const roof = d.home ? houseRoof(b) : L.r;
      box(ctx, x0, y0, x1, y1, 0, h, wall, null);
      const rows = Math.max(1, Math.round(h / 13)), cols = s === 2 ? 3 : 1;
      windowsOn(ctx, x0, y0, x1, y1, 0, h, rows, cols, night, glows, style === 'shop' ? 'right' : 'both');
      if (style === 'shop') awning(ctx, x0, y1, x1, h * 0.62, roof, '#ffffff');
      door(ctx, x0, y1, x1, 0, d.home ? '#8a5a3a' : '#6a4a3a');
      if (style === 'mine') { const p = [leftPt(x0, y1, x1, 0.25, 0), leftPt(x0, y1, x1, 0.75, 0), leftPt(x0, y1, x1, 0.65, 9), leftPt(x0, y1, x1, 0.35, 9)]; poly(ctx, p, '#2a1a1a'); }
      if (d.home && b.hl >= 4) pyramid(ctx, x0 - 0.04, y0 - 0.04, x1 + 0.04, y1 + 0.04, h, 12 + s * 4, roof);
      else gable(ctx, x0 - 0.05, y0 - 0.05, x1 + 0.05, y1 + 0.05, h, 10 + s * 4 + lvH * 2, roof);
      if (style === 'chimney') { box(ctx, x1 - 0.32, y0 + 0.1, x1 - 0.12, y0 + 0.3, h, 18, '#7a5a5a', '#5a3a3a'); const [cx, cy] = iso(x1 - 0.22, y0 + 0.2, h + 20); if (b.e > 0.05) smoke(ctx, cx, cy, t); if (night && b.e > 0.05) glows.push([cx, cy + 8]); }
      if (d.home && b.hl === 5) { const [cx, cy] = iso((x0 + x1) / 2, (y0 + y1) / 2, h + 16 + s * 4); ctx.fillStyle = '#ffd27a'; star(ctx, cx, cy, 4); }
      if (L.i && o.zoom > 0.55) { const [cx, cy] = leftPt(x0, y1, x1, 0.5, h * 0.8 + 6); glyph(ctx, L.i, cx, cy - 2, 11); }
      break;
    }
    case 'flat': {
      const h = (L.h || 20) + lvH * 8;
      box(ctx, x0, y0, x1, y1, 0, h, L.w, shade(L.r, 0.2));
      windowsOn(ctx, x0, y0, x1, y1, 0, h, Math.max(1, Math.round(h / 12)), s === 2 ? 3 : 1, night, glows);
      door(ctx, x0, y1, x1, 0);
      box(ctx, x0 + 0.2, y0 + 0.2, x0 + 0.5, y0 + 0.5, h, 5, L.r, shade(L.r, 0.3));
      if (L.i && o.zoom > 0.55) { const [cx, cy] = leftPt(x0, y1, x1, 0.5, h + 2); glyph(ctx, L.i, cx, cy - 8, 13); }
      break;
    }
    case 'dome': {
      const h = (L.h || 14) + lvH * 4;
      box(ctx, x0, y0, x1, y1, 0, h, L.w, null);
      windowsOn(ctx, x0, y0, x1, y1, 0, h, 1, 1, night, glows);
      door(ctx, x0, y1, x1, 0);
      box(ctx, x0, y0, x1, y1, h, 0.01, L.w, shade(L.w, -0.1));
      dome(ctx, x0 + 0.05, y0 + 0.05, x1 - 0.05, y1 - 0.05, h, L.r);
      if (L.i && o.zoom > 0.55) { const [cx, cy] = leftPt(x0, y1, x1, 0.5, h * 0.75); glyph(ctx, L.i, cx, cy + 2, 10); }
      break;
    }
    case 'hall': {
      const h = (L.h || 26) + lvH * 8;
      box(ctx, x0, y0, x1, y1, 0, h, L.w, null);
      windowsOn(ctx, x0, y0, x1, y1, 0, h, 2, 3, night, glows);
      door(ctx, x0, y1, x1, 0, '#5a3a2a');
      gable(ctx, x0 - 0.05, y0 - 0.05, x1 + 0.05, y1 + 0.05, h, 16, L.r);
      // 탑과 깃발
      box(ctx, x0 + 0.65, y0 + 0.65, x0 + 1.15, y0 + 1.15, h, 18 + lvH * 6, L.w, null);
      pyramid(ctx, x0 + 0.6, y0 + 0.6, x0 + 1.2, y0 + 1.2, h + 18 + lvH * 6, 14, L.r);
      const [fx, fy] = iso(x0 + 0.9, y0 + 0.9, h + 32 + lvH * 6);
      ctx.strokeStyle = '#5a4a44'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 12); ctx.stroke();
      ctx.fillStyle = '#ff9fc0'; ctx.beginPath(); ctx.moveTo(fx, fy - 12); ctx.lineTo(fx + 9 + Math.sin(t * 4) * 1.5, fy - 9); ctx.lineTo(fx, fy - 6); ctx.fill();
      if (o.zoom > 0.5) { const [cx, cy] = leftPt(x0, y1, x1, 0.5, h * 0.75); glyph(ctx, L.i || '🏛️', cx, cy, 13); }
      break;
    }
    case 'barn': {
      const h = (L.h || 20) + lvH * 5;
      box(ctx, x0, y0, x1, y1, 0, h, L.w, null);
      const p = [leftPt(x0, y1, x1, 0.32, 0), leftPt(x0, y1, x1, 0.68, 0), leftPt(x0, y1, x1, 0.68, 14), leftPt(x0, y1, x1, 0.32, 14)];
      poly(ctx, p, '#6a3a22');
      ctx.strokeStyle = '#f0e0c0'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); ctx.lineTo(p[2][0], p[2][1]); ctx.moveTo(p[1][0], p[1][1]); ctx.lineTo(p[3][0], p[3][1]); ctx.stroke();
      gable(ctx, x0 - 0.05, y0 - 0.05, x1 + 0.05, y1 + 0.05, h, 18, L.r);
      break;
    }
    case 'windmill': {
      const h = 18 + lvH * 4;
      box(ctx, x0 + 0.1, y0 + 0.1, x1 - 0.1, y1 - 0.1, 0, h, L.w, null);
      door(ctx, x0 + 0.1, y1 - 0.1, x1 - 0.1, 0);
      pyramid(ctx, x0 + 0.05, y0 + 0.05, x1 - 0.05, y1 - 0.05, h, 12, L.r);
      const [cx, cy] = leftPt(x0 + 0.1, y1 - 0.1, x1 - 0.1, 0.5, h + 2);
      blades(ctx, cx, cy, 22, t * (b.e > 0.05 ? 1.6 : 0.1), '#f6ead0');
      break;
    }
    case 'turbine': {
      const [cx, cy] = iso(b.x + 0.5, b.y + 0.5);
      ctx.strokeStyle = '#e8e4f0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 46); ctx.stroke();
      blades(ctx, cx, cy - 46, 18, t * (b.e > 0.05 ? 2.2 : 0.2), '#ffffff', 3);
      ctx.fillStyle = '#c8c0d8'; ctx.beginPath(); ctx.arc(cx, cy - 46, 3, 0, 7); ctx.fill();
      break;
    }
    case 'waterwheel': {
      box(ctx, x0 + 0.25, y0 + 0.1, x1 - 0.1, y1 - 0.3, 0, 14, '#c9925a', null);
      gable(ctx, x0 + 0.2, y0 + 0.05, x1 - 0.05, y1 - 0.25, 14, 10, '#7a5236');
      const [cx, cy] = iso(x0 + 0.3, y1 - 0.05, 12);
      ctx.save(); ctx.translate(cx, cy); ctx.scale(0.55, 1);
      wheel(ctx, 0, 0, 13, t * (b.e > 0.05 ? 1.5 : 0.1), '#8a5a32'); ctx.restore();
      break;
    }
    case 'well': {
      const [cx, cy] = iso(b.x + 0.5, b.y + 0.5);
      ctx.fillStyle = '#8a8aa0'; ctx.beginPath(); ctx.ellipse(cx, cy, 11, 6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#a8a8c0'; ctx.fillRect(cx - 11, cy - 8, 22, 8); ctx.beginPath(); ctx.ellipse(cx, cy - 8, 11, 6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#4f9ad8'; ctx.beginPath(); ctx.ellipse(cx, cy - 8, 8, 4, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#7a5236'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 9, cy - 8); ctx.lineTo(cx - 9, cy - 24); ctx.moveTo(cx + 9, cy - 8); ctx.lineTo(cx + 9, cy - 24); ctx.stroke();
      poly(ctx, [[cx - 14, cy - 22], [cx, cy - 32], [cx + 14, cy - 22], [cx, cy - 18]], '#e07a5f');
      break;
    }
    case 'watertower': {
      const [cx, cy] = iso(b.x + 0.5, b.y + 0.5);
      ctx.strokeStyle = '#8a7f78'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - 10, cy); ctx.lineTo(cx - 6, cy - 30); ctx.moveTo(cx + 10, cy); ctx.lineTo(cx + 6, cy - 30); ctx.moveTo(cx, cy + 4); ctx.lineTo(cx, cy - 30); ctx.stroke();
      ctx.fillStyle = '#7fb0e8'; ctx.fillRect(cx - 13, cy - 50, 26, 20);
      ctx.beginPath(); ctx.ellipse(cx, cy - 30, 13, 5, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#a8d0f8'; ctx.beginPath(); ctx.ellipse(cx, cy - 50, 13, 5, 0, 0, 7); ctx.fill();
      poly(ctx, [[cx - 14, cy - 50], [cx, cy - 60], [cx + 14, cy - 50]], '#4f8fd6');
      break;
    }
    case 'field': case 'orchard': case 'pasture': {
      const soil = style === 'field' ? (look.season === 3 ? '#e8e0e8' : '#a8784a') : look.season === 3 ? '#eef2fa' : '#8fcf72';
      poly(ctx, [iso(x0, y0), iso(x1, y0), iso(x1, y1), iso(x0, y1)], soil);
      if (style === 'field') {
        const col = look.season === 3 ? '#c8c0b0' : L.flower ? null : look.season === 0 ? '#9ad86a' : L.c;
        for (let r = 0; r < 6; r++) {
          const yy = y0 + (y1 - y0) * (r + 0.5) / 6;
          if (L.flower && look.season !== 3) {
            const fc = ['#ff8fb8', '#ffe27a', '#c9a0ff', '#ff6a6a', '#ffffff', '#ffb070'][r];
            for (let c = 0; c < 6; c++) { const [px, py] = iso(x0 + (x1 - x0) * (c + 0.5) / 6, yy, 3); ctx.fillStyle = '#5aae5a'; ctx.fillRect(px - 0.5, py, 1, 3); ctx.fillStyle = fc; ctx.beginPath(); ctx.arc(px, py, 2.4, 0, 7); ctx.fill(); }
          } else {
            const p = iso(x0 + 0.05, yy, 0), q = iso(x1 - 0.05, yy, 0);
            ctx.strokeStyle = col || '#9ad86a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(p[0], p[1] - 2); ctx.lineTo(q[0], q[1] - 2); ctx.stroke();
          }
        }
        fence(ctx, x0, y0, x1, y1, '#e0c090');
      } else if (style === 'orchard') {
        for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { const [px, py] = iso(x0 + 0.45 + c * 0.9, y0 + 0.45 + r * 0.9); roundTree(ctx, px, py, 0.95, look, look.season === 2 || look.season === 1 ? '#e8403a' : null); }
      } else {
        fence(ctx, x0, y0, x1, y1);
        const n = 3;
        for (let k = 0; k < n; k++) {
          const ph = t * 0.3 + k * 2.1 + b.k;
          const ax = x0 + 0.4 + (Math.sin(ph) * 0.5 + 0.5) * (x1 - x0 - 0.8), ay = y0 + 0.4 + (Math.cos(ph * 0.7 + k) * 0.5 + 0.5) * (y1 - y0 - 0.8);
          const [px, py] = iso(ax, ay);
          animal(ctx, px, py, L.a, Math.cos(ph) > 0);
        }
        box(ctx, x0, y0, x0 + 0.7, y0 + 0.7, 0, 12, '#c0503a', null);
        gable(ctx, x0 - 0.03, y0 - 0.03, x0 + 0.73, y0 + 0.73, 12, 8, '#f0e0c0');
      }
      break;
    }
    case 'market': {
      poly(ctx, [iso(x0, y0), iso(x1, y0), iso(x1, y1), iso(x0, y1)], '#d8c8b0');
      const cols = ['#e0588a', '#6aae6a', '#4f8fd6', '#f2c94c'];
      for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
        const ax = x0 + 0.2 + c * 0.95, ay = y0 + 0.2 + r * 0.95;
        box(ctx, ax, ay, ax + 0.6, ay + 0.6, 0, 6, '#c9925a', '#e8c080');
        pyramid(ctx, ax - 0.08, ay - 0.08, ax + 0.68, ay + 0.68, 14, 6, cols[r * 2 + c]);
        const [px, py] = iso(ax + 0.3, ay + 0.3, 14);
        ctx.strokeStyle = '#7a5236'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + 8); ctx.stroke();
        if (night) glows.push([px, py + 2]);
      }
      break;
    }
    case 'park': case 'bigpark': case 'flowerbed': case 'playground': case 'fountain': case 'square': case 'stage': case 'onsen': {
      const grass = look.season === 3 ? '#eef4f8' : style === 'square' ? '#d8c8e0' : '#8fd878';
      poly(ctx, [iso(x0, y0), iso(x1, y0), iso(x1, y1), iso(x0, y1)], grass);
      if (style === 'flowerbed') {
        poly(ctx, [iso(x0 + 0.15, y0 + 0.15), iso(x1 - 0.15, y0 + 0.15), iso(x1 - 0.15, y1 - 0.15), iso(x0 + 0.15, y1 - 0.15)], '#a8784a');
        if (look.season !== 3) for (let k = 0; k < 7; k++) { const [px, py] = iso(x0 + 0.25 + hash(b.k, k) * 0.6, y0 + 0.25 + hash(k, b.k) * 0.6, 3); ctx.fillStyle = ['#ff8fb8', '#ffe27a', '#ffffff', '#c9a0ff'][k % 4]; ctx.beginPath(); ctx.arc(px, py, 2.6, 0, 7); ctx.fill(); }
      } else if (style === 'park') {
        const [px, py] = iso(b.x + 0.35, b.y + 0.35); roundTree(ctx, px, py, 0.9, look);
        bench(ctx, b.x + 0.65, b.y + 0.7);
      } else if (style === 'bigpark') {
        const [cx, cy] = iso(b.x + 1.1, b.y + 1.1);
        ctx.fillStyle = '#5aaae8'; ctx.beginPath(); ctx.ellipse(cx, cy, 22, 10, 0, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.ellipse(cx - 6, cy - 2, 8, 2, 0, 0, 7); ctx.fill();
        for (const [a, c] of [[0.4, 0.4], [1.6, 0.4], [0.4, 1.6]]) { const [px, py] = iso(b.x + a, b.y + c); tree(ctx, px, py, 0.9, look, 0.4); }
        bench(ctx, b.x + 1.5, b.y + 1.6);
      } else if (style === 'playground') {
        const [px, py] = iso(b.x + 0.35, b.y + 0.5);
        ctx.strokeStyle = '#e0588a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px - 6, py); ctx.lineTo(px - 6, py - 18); ctx.lineTo(px + 6, py - 18); ctx.lineTo(px + 6, py); ctx.stroke();
        ctx.strokeStyle = '#7a5236'; ctx.lineWidth = 1; const sw = Math.sin(t * 3) * 3; ctx.beginPath(); ctx.moveTo(px, py - 18); ctx.lineTo(px + sw, py - 6); ctx.stroke(); ctx.fillStyle = '#f2c94c'; ctx.fillRect(px + sw - 3, py - 6, 6, 2);
        const [qx, qy] = iso(b.x + 0.7, b.y + 0.4);
        poly(ctx, [[qx - 3, qy - 16], [qx + 14, qy], [qx + 10, qy + 2], [qx - 6, qy - 13]], '#4f8fd6');
        ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(qx - 4, qy); ctx.lineTo(qx - 4, qy - 16); ctx.stroke();
      } else if (style === 'fountain') {
        const [cx, cy] = iso(b.x + 0.5, b.y + 0.5);
        ctx.fillStyle = '#c8c0d8'; ctx.beginPath(); ctx.ellipse(cx, cy, 15, 8, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#7fc4f0'; ctx.beginPath(); ctx.ellipse(cx, cy - 1, 12, 6, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#c8c0d8'; ctx.fillRect(cx - 2, cy - 14, 4, 13);
        for (let k = 0; k < 6; k++) { const p = (t * 1.2 + k / 6) % 1, a = k / 6 * Math.PI * 2; ctx.fillStyle = `rgba(200,235,255,${1 - p})`; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * p * 11, cy - 16 + p * p * 16 - Math.sin(p * Math.PI) * 6, 1.6, 0, 7); ctx.fill(); }
      } else if (style === 'square') {
        for (let k = 0; k < 4; k++) { const [px, py] = iso(x0 + (k % 2) * (x1 - x0), y0 + (k >> 1) * (y1 - y0)); ctx.strokeStyle = '#5a4a6a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - 22); ctx.stroke(); }
        // 깃발 줄
        const pts = [iso(x0, y0, 22), iso(x1, y0, 22), iso(x1, y1, 22), iso(x0, y1, 22)];
        for (let k = 0; k < 4; k++) {
          const p = pts[k], q = pts[(k + 1) % 4];
          for (let j = 0; j < 6; j++) {
            const u = (j + 0.5) / 6, px = p[0] + (q[0] - p[0]) * u, py = p[1] + (q[1] - p[1]) * u + Math.sin(u * Math.PI) * 4;
            ctx.fillStyle = ['#ff9fc0', '#ffd27a', '#8fc4f0', '#9ae8b0'][(j + k) % 4];
            ctx.beginPath(); ctx.moveTo(px - 3, py); ctx.lineTo(px + 3, py); ctx.lineTo(px, py + 5); ctx.fill();
            if (night || o.fest) glows.push([px, py + 2]);
          }
        }
        const [cx, cy] = iso(b.x + 1, b.y + 1);
        ctx.fillStyle = '#e0588a'; ctx.beginPath(); ctx.ellipse(cx, cy, 10, 5, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.ellipse(cx, cy - 2, 6, 3, 0, 0, 7); ctx.fill();
        if (o.fest) { for (let k = 0; k < 5; k++) { const p = (t * 0.6 + k / 5) % 1; ctx.fillStyle = ['#ff9fc0', '#ffd27a', '#8fc4f0', '#ffffff', '#c9a0ff'][k]; star(ctx, cx + Math.sin(k * 2.3) * 20 * p, cy - 30 - p * 30, 3 * (1 - p) + 1); } }
      } else if (style === 'stage') {
        box(ctx, x0 + 0.1, y0 + 0.1, x1 - 0.1, y0 + 0.9, 0, 6, '#8a5a3a', '#c9925a');
        box(ctx, x0 + 0.1, y0 + 0.1, x1 - 0.1, y0 + 0.25, 6, 26, '#e0588a', null);
        pyramid(ctx, x0, y0, x1, y0 + 1, 32, 10, '#7a5ad0');
        const [cx, cy] = iso((x0 + x1) / 2, y0 + 0.55, 6);
        if (o.zoom > 0.6) drawChibi(ctx, { animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' }, cx, cy, 20, { t, happy: true, arms: 'up' });
        for (let k = 0; k < 3; k++) { const [px, py] = iso(x0 + 0.4 + k * 0.5, y1 - 0.3); ctx.fillStyle = '#5a4a8a'; ctx.fillRect(px - 5, py - 3, 10, 3); }
        if (night) glows.push([cx, cy - 18]);
      } else if (style === 'onsen') {
        const [cx, cy] = iso(b.x + 1.1, b.y + 1.1);
        ctx.fillStyle = '#9a98a8'; ctx.beginPath(); ctx.ellipse(cx, cy, 26, 13, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#9ad8e8'; ctx.beginPath(); ctx.ellipse(cx, cy - 1, 21, 10, 0, 0, 7); ctx.fill();
        for (let k = 0; k < 4; k++) smoke(ctx, cx - 12 + k * 8, cy - 4, t * 0.6 + k * 0.3);
        box(ctx, x0, y0, x0 + 0.8, y0 + 0.8, 0, 14, '#e8d8c0', null);
        gable(ctx, x0 - 0.05, y0 - 0.05, x0 + 0.85, y0 + 0.85, 14, 10, '#8a3a3a');
      }
      break;
    }
    case 'dump': {
      poly(ctx, [iso(x0, y0), iso(x1, y0), iso(x1, y1), iso(x0, y1)], '#a89a88');
      fence(ctx, x0, y0, x1, y1, '#7a7a8a');
      for (const [a, c, col] of [[0.6, 0.6, '#8a7a6a'], [1.3, 0.8, '#6a8a6a'], [0.9, 1.4, '#9a8a5a']]) { const [px, py] = iso(b.x + a, b.y + c); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(px, py, 12, 6, 0, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.arc(px, py, 9, Math.PI, 0); ctx.fill(); }
      break;
    }
    case 'plant': {
      const h = (L.h || 28) + lvH * 6;
      box(ctx, x0, y0, x1, y1, 0, h, L.w, shade(L.r, 0.1));
      windowsOn(ctx, x0, y0, x1, y1, 0, h, 2, 3, night, glows);
      const [cx, cy] = iso((x0 + x1) / 2, (y0 + y1) / 2, h + 14);
      const gl = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18);
      gl.addColorStop(0, '#fff8c0'); gl.addColorStop(0.5, 'rgba(255,210,122,.8)'); gl.addColorStop(1, 'rgba(255,210,122,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, cy, 18, 0, 7); ctx.fill();
      star(ctx, cx, cy, 6 + Math.sin(t * 3));
      glows.push([cx, cy]);
      break;
    }
    case 'station': {
      poly(ctx, [iso(x0, y0), iso(x1, y0), iso(x1, y1), iso(x0, y1)], '#b8b0c8');
      box(ctx, x0, y0, x1, y0 + 0.9, 0, 22, L.w, null);
      windowsOn(ctx, x0, y0, x1, y0 + 0.9, 0, 22, 1, 3, night, glows);
      gable(ctx, x0 - 0.05, y0 - 0.05, x1 + 0.05, y0 + 0.95, 22, 12, L.r);
      // 선로와 기차
      const p = iso(x0, y1 - 0.4), q = iso(x1, y1 - 0.4);
      ctx.strokeStyle = '#6a5a4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
      const u = (Math.sin(t * 0.4) * 0.5 + 0.5);
      const [tx, ty] = iso(x0 + 0.3 + u * 0.8, y1 - 0.4);
      ctx.fillStyle = '#e0588a'; ctx.fillRect(tx - 10, ty - 14, 20, 12); ctx.fillStyle = '#ffd27a'; ctx.fillRect(tx - 7, ty - 12, 5, 4); ctx.fillRect(tx + 2, ty - 12, 5, 4);
      ctx.fillStyle = '#3a2a4a'; ctx.beginPath(); ctx.arc(tx - 5, ty - 1, 2.5, 0, 7); ctx.arc(tx + 5, ty - 1, 2.5, 0, 7); ctx.fill();
      break;
    }
    case 'ferris': {
      poly(ctx, [iso(x0, y0), iso(x1, y0), iso(x1, y1), iso(x0, y1)], '#c8c0d8');
      const [cx, cy] = iso(b.x + 1, b.y + 1);
      const R = 30, hy = cy - R - 8;
      ctx.strokeStyle = '#8a80a0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx - 14, cy); ctx.lineTo(cx, hy); ctx.lineTo(cx + 14, cy); ctx.stroke();
      ctx.strokeStyle = '#e8e4f0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, hy, R, 0, 7); ctx.stroke();
      const rot = t * (b.e > 0.05 || b.e == null ? 0.25 : 0.02);
      for (let k = 0; k < 8; k++) {
        const a = rot + k * Math.PI / 4, px = cx + Math.cos(a) * R, py = hy + Math.sin(a) * R;
        ctx.strokeStyle = 'rgba(232,228,240,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, hy); ctx.lineTo(px, py); ctx.stroke();
        ctx.fillStyle = ['#ff9fc0', '#ffd27a', '#8fc4f0', '#9ae8b0'][k % 4]; ctx.fillRect(px - 4, py, 8, 7);
        if (night) glows.push([px, py + 3]);
      }
      break;
    }
    case 'observatory': {
      box(ctx, x0 + 0.1, y0 + 0.1, x1 - 0.1, y1 - 0.1, 0, 26, '#e8e0f0', null);
      windowsOn(ctx, x0 + 0.1, y0 + 0.1, x1 - 0.1, y1 - 0.1, 0, 26, 2, 2, night, glows);
      door(ctx, x0 + 0.1, y1 - 0.1, x1 - 0.1, 0);
      dome(ctx, x0 + 0.2, y0 + 0.2, x1 - 0.2, y1 - 0.2, 26, '#5a4a8a');
      const [cx, cy] = iso((x0 + x1) / 2, (y0 + y1) / 2, 26);
      ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy - 26); ctx.lineTo(cx + 16, cy - 44); ctx.stroke();
      if (night) { ctx.fillStyle = 'rgba(255,240,180,.25)'; ctx.beginPath(); ctx.moveTo(cx + 16, cy - 44); ctx.lineTo(cx + 60, cy - 140); ctx.lineTo(cx + 80, cy - 130); ctx.fill(); }
      break;
    }
    case 'statue': {
      const [cx, cy] = iso(b.x + 0.5, b.y + 0.5);
      box(ctx, x0 + 0.2, y0 + 0.2, x1 - 0.2, y1 - 0.2, 0, 10, '#c8c0d8', '#e0dce8');
      drawChibi(ctx, { animal: 'bear', hair: '#b8b0c0', hair2: '#9890a0', eye: '#6a6070', cloth: '#a8a0b8' }, cx, cy - 10, 30, { t: 0 });
      break;
    }
    case 'clock': {
      const h = 52;
      box(ctx, x0 + 0.15, y0 + 0.15, x1 - 0.15, y1 - 0.15, 0, h, '#e8d8c0', null);
      pyramid(ctx, x0 + 0.08, y0 + 0.08, x1 - 0.08, y1 - 0.08, h, 18, '#4f8fd6');
      const [cx, cy] = leftPt(x0 + 0.15, y1 - 0.15, x1 - 0.15, 0.5, h - 10);
      ctx.fillStyle = '#fff8e8'; ctx.beginPath(); ctx.ellipse(cx, cy, 6, 7, 0, 0, 7); ctx.fill();
      const hr = (o.hour || 0) / 12 * Math.PI * 2;
      ctx.strokeStyle = '#3a2a4a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(hr) * 4, cy - Math.cos(hr) * 4); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 6); ctx.stroke();
      if (night) glows.push([cx, cy]);
      break;
    }
    case 'shrine': {
      poly(ctx, [iso(x0, y0), iso(x1, y0), iso(x1, y1), iso(x0, y1)], '#d8d0c0');
      box(ctx, x0 + 0.3, y0 + 0.2, x1 - 0.3, y0 + 1.1, 0, 16, '#f6ead8', null);
      gable(ctx, x0 + 0.2, y0 + 0.1, x1 - 0.2, y0 + 1.2, 16, 12, '#8a3a6a');
      // 도리이
      const p = iso(b.x + 0.6, b.y + 1.7), q = iso(b.x + 1.4, b.y + 1.7);
      ctx.strokeStyle = '#e04a3a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0], p[1] - 26); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0], q[1] - 26); ctx.moveTo(p[0] - 5, p[1] - 26); ctx.lineTo(q[0] + 5, q[1] - 26); ctx.moveTo(p[0], p[1] - 20); ctx.lineTo(q[0], q[1] - 20); ctx.stroke();
      // 여우불
      for (let k = 0; k < 3; k++) { const a = t * 1.2 + k * 2.1, [fx, fy] = iso(b.x + 1 + Math.cos(a) * 0.6, b.y + 0.9 + Math.sin(a) * 0.4, 30 + Math.sin(a * 2) * 4); ctx.fillStyle = 'rgba(200,160,255,.85)'; ctx.beginPath(); ctx.arc(fx, fy, 3, 0, 7); ctx.fill(); glows.push([fx, fy]); }
      break;
    }
    case 'dreamtree': {
      const [cx, cy] = iso(b.x + 1, b.y + 1);
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(cx, cy, 30, 14, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#8a5a3c'; poly(ctx, [[cx - 9, cy], [cx - 5, cy - 40], [cx + 5, cy - 40], [cx + 9, cy]], '#8a5a3c');
      const cols = ['#b890f0', '#ff9fc0', '#9ad0ff'];
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, r = 22; ctx.fillStyle = cols[k % 3]; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r, cy - 62 + Math.sin(a) * r * 0.6, 18, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#c8a8ff'; ctx.beginPath(); ctx.arc(cx, cy - 64, 22, 0, 7); ctx.fill();
      for (let k = 0; k < 9; k++) { const a = k * 2.4 + t * 0.3, px = cx + Math.cos(a) * 26, py = cy - 62 + Math.sin(a * 1.3) * 16; ctx.fillStyle = '#ffe28a'; star(ctx, px, py, 2.6 + Math.sin(t * 2 + k)); glows.push([px, py]); }
      break;
    }
    default: {
      box(ctx, x0, y0, x1, y1, 0, 14, '#cccccc', '#eeeeee');
    }
  }
}
function houseWall(b) { return ['#f6e2c0', '#ffe8e0', '#e8f0ff', '#f0ffe8', '#fff0d0', '#f8e8ff'][b.k % 6]; }
function houseRoof(b) { return ['#e07a5f', '#4f8fd6', '#6aae6a', '#b06ac8', '#e8a83a', '#d0506a'][(b.k * 7) % 6]; }
export function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}
function blades(ctx, cx, cy, r, a, col, w = 5) {
  ctx.fillStyle = col;
  for (let k = 0; k < (w === 3 ? 3 : 4); k++) {
    const an = a + k * Math.PI * 2 / (w === 3 ? 3 : 4);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(an);
    ctx.fillRect(-w / 2, -r, w, r);
    ctx.restore();
  }
}
function wheel(ctx, cx, cy, r, a, col) {
  ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  ctx.lineWidth = 2;
  for (let k = 0; k < 8; k++) { const an = a + k * Math.PI / 4; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r); ctx.stroke(); }
}
function bench(ctx, x, y) { const [px, py] = iso(x, y); ctx.fillStyle = '#8a5a3a'; ctx.fillRect(px - 7, py - 5, 14, 3); ctx.fillRect(px - 6, py - 2, 2, 3); ctx.fillRect(px + 4, py - 2, 2, 3); }
function animal(ctx, x, y, kind, flip) {
  ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
  if (kind === 'sheep') {
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, -5, 5, 0, 7); ctx.arc(-3, -4, 4, 0, 7); ctx.arc(3, -4, 4, 0, 7); ctx.fill();
    ctx.fillStyle = '#3a2a2a'; ctx.beginPath(); ctx.arc(5, -6, 2.4, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-6, -9, 12, 6);
    ctx.fillStyle = '#3a2a2a'; ctx.fillRect(-3, -9, 3, 3); ctx.fillRect(2, -6, 3, 3);
    ctx.fillStyle = '#f0c0c0'; ctx.fillRect(5, -9, 3, 4);
    ctx.fillStyle = '#3a2a2a'; ctx.fillRect(-5, -3, 1.5, 3); ctx.fillRect(3, -3, 1.5, 3);
  }
  ctx.restore();
}

// 고장·불·장난 표시
export function drawTrouble(ctx, b, kind, t) {
  const d = BUILD[b.id], s = d.sz;
  const [cx, cy] = iso(b.x + s / 2, b.y + s / 2, 10 + s * 6);
  if (kind === 'fire') {
    for (let k = 0; k < 4; k++) { const p = (t * 1.5 + k / 4) % 1; ctx.fillStyle = `rgba(255,${120 + k * 30},60,${1 - p})`; ctx.beginPath(); ctx.arc(cx + Math.sin(k * 2 + t * 5) * 6, cy - p * 20, 6 * (1 - p) + 2, 0, 7); ctx.fill(); }
  } else if (kind === 'storm') {
    ctx.strokeStyle = '#6a5a4a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 10, cy - 4); ctx.lineTo(cx + 8, cy + 6); ctx.moveTo(cx - 6, cy + 8); ctx.lineTo(cx + 10, cy - 6); ctx.stroke();
  } else if (kind === 'ari') {
    for (let k = 0; k < 3; k++) { const a = t * 2 + k * 2.1; ctx.fillStyle = 'rgba(190,140,255,.85)'; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 12, cy + Math.sin(a) * 6 - 6, 3.5, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#7ab04a'; ctx.beginPath(); ctx.ellipse(cx, cy - 2, 6, 3, 0.6, 0, 7); ctx.fill();
  }
}
// 문제 있는 건물 위 말풍선
export function drawBubble(ctx, b, icon, t) {
  const d = BUILD[b.id], s = d.sz;
  const [cx, cy] = iso(b.x + s / 2, b.y + s / 2, 34 + s * 10);
  const yy = cy + Math.sin(t * 3 + b.k) * 2;
  ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.arc(cx, yy, 9, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx - 3, yy + 7); ctx.lineTo(cx, yy + 12); ctx.lineTo(cx + 3, yy + 7); ctx.fill();
  glyph(ctx, icon, cx, yy + 0.5, 11);
}
// 놓을 자리 표시
export function drawFootprint(ctx, x, y, s, col) {
  poly(ctx, [iso(x, y), iso(x + s, y), iso(x + s, y + s), iso(x, y + s)], col, 'rgba(255,255,255,.8)');
}
export function drawTileOutline(ctx, x, y, col, w = 2) {
  ctx.strokeStyle = col; ctx.lineWidth = w;
  const p = [iso(x, y), iso(x + 1, y), iso(x + 1, y + 1), iso(x, y + 1)];
  ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(p[i][0], p[i][1]); ctx.closePath(); ctx.stroke();
}
// 꼬마 주민
export function drawResident(ctx, x, y, pal, t, walk, flip, size = 17) { drawChibi(ctx, pal, x, y, size, { t, walk, flip }); }
