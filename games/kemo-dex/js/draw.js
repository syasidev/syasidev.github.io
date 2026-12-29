// 케모미미 꿈요정 도감: 그림 (칸·건물·꿈요정·사람들). 모두 코드로 그림
import { drawChibi, PALETTES, rr } from '../../../assets/kemo/char.js';
import { THEMES } from './world.js';
import { TYPES } from './data.js';

const TAU = Math.PI * 2;
function circ(c, x, y, r, f) { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function ell(c, x, y, rx, ry, f, rot = 0) { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); c.fill(); }
function hash(x, y) { let h = x * 374761393 + y * 668265263; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
export { shade };

// ───────── 칸 ─────────
export function drawTile(c, m, ch, x, y, X, Y, S, t, o = {}) {
  const th = THEMES[m.theme];
  const indoor = m.kind === 'gym' || m.kind === 'tower';
  const g = (hash(x, y) < 0.5) ? th.ground : th.ground2;
  const base = () => {
    if (indoor) {
      c.fillStyle = (x + y) % 2 ? th.ground : th.ground2; c.fillRect(X, Y, S + 0.5, S + 0.5);
      c.strokeStyle = 'rgba(255,255,255,.04)'; c.lineWidth = 1; c.strokeRect(X + 0.5, Y + 0.5, S - 1, S - 1);
    } else { c.fillStyle = g; c.fillRect(X, Y, S + 0.5, S + 0.5); }
  };
  switch (ch) {
    case ',': {
      base();
      c.fillStyle = th.grass;
      for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) {
        const bx = X + S * (0.18 + k * 0.32), by = Y + S * (0.45 + j * 0.45), sw = Math.sin(t * 2 + x + k) * S * 0.03;
        c.beginPath(); c.moveTo(bx - S * 0.12, by); c.lineTo(bx + sw, by - S * 0.36); c.lineTo(bx + S * 0.12, by); c.fill();
      }
      break;
    }
    case '=': base(); c.fillStyle = th.path; c.fillRect(X, Y, S + 0.5, S + 0.5); c.fillStyle = 'rgba(0,0,0,.05)'; if (hash(x, y) < 0.3) circ(c, X + S * hash(y, x), Y + S * hash(x + 3, y), S * 0.06, 'rgba(0,0,0,.08)'); break;
    case 'f': {
      base();
      const cols = th.flower;
      for (let k = 0; k < 3; k++) {
        const fx = X + S * (0.2 + hash(x + k, y) * 0.6), fy = Y + S * (0.2 + hash(x, y + k) * 0.6);
        const col = cols[Math.floor(hash(x * 3 + k, y) * cols.length)];
        for (let p = 0; p < 5; p++) circ(c, fx + Math.cos(p * 1.26) * S * 0.06, fy + Math.sin(p * 1.26) * S * 0.06, S * 0.05, col);
        circ(c, fx, fy, S * 0.04, '#ffe27a');
      }
      break;
    }
    case 'T': {
      if (th.rock) { c.fillStyle = th.tree; c.fillRect(X, Y, S + 0.5, S + 0.5); ell(c, X + S / 2, Y + S * 0.55, S * 0.48, S * 0.42, th.tree2); ell(c, X + S * 0.4, Y + S * 0.42, S * 0.2, S * 0.12, 'rgba(255,255,255,.08)'); break; }
      c.fillStyle = indoor ? th.tree : g; c.fillRect(X, Y, S + 0.5, S + 0.5);
      if (indoor) break;
      if (th.cactus) {
        c.fillStyle = '#5aa05a'; rr(c, X + S * 0.38, Y + S * 0.12, S * 0.24, S * 0.8, S * 0.12); c.fill();
        rr(c, X + S * 0.14, Y + S * 0.35, S * 0.16, S * 0.32, S * 0.08); c.fill(); rr(c, X + S * 0.7, Y + S * 0.28, S * 0.16, S * 0.3, S * 0.08); c.fill();
        break;
      }
      if (th.palm) {
        c.fillStyle = '#9a6a3a'; c.fillRect(X + S * 0.44, Y + S * 0.35, S * 0.12, S * 0.6);
        for (let k = 0; k < 5; k++) ell(c, X + S / 2 + Math.cos(k * 1.26) * S * 0.22, Y + S * 0.32 + Math.sin(k * 1.26) * S * 0.12, S * 0.24, S * 0.09, k % 2 ? th.tree : th.tree2, k * 1.26);
        break;
      }
      ell(c, X + S / 2, Y + S * 0.9, S * 0.34, S * 0.1, 'rgba(0,0,0,.18)');
      c.fillStyle = '#7a5232'; c.fillRect(X + S * 0.42, Y + S * 0.6, S * 0.16, S * 0.32);
      if (th.snow) {
        c.fillStyle = th.tree2; c.beginPath(); c.moveTo(X + S * 0.5, Y + S * 0.02); c.lineTo(X + S * 0.9, Y + S * 0.72); c.lineTo(X + S * 0.1, Y + S * 0.72); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.moveTo(X + S * 0.5, Y + S * 0.02); c.lineTo(X + S * 0.68, Y + S * 0.34); c.lineTo(X + S * 0.32, Y + S * 0.34); c.fill();
        break;
      }
      circ(c, X + S * 0.5, Y + S * 0.42, S * 0.4, th.tree2);
      circ(c, X + S * 0.44, Y + S * 0.36, S * 0.3, th.tree);
      circ(c, X + S * 0.36, Y + S * 0.28, S * 0.1, 'rgba(255,255,255,.18)');
      if (m.theme === 'flower' && hash(x, y) < 0.6) for (let k = 0; k < 3; k++) circ(c, X + S * (0.3 + hash(k, x) * 0.4), Y + S * (0.25 + hash(y, k) * 0.3), S * 0.05, '#fff0f6');
      break;
    }
    case '~': {
      const lava = th.lava && !indoor;
      c.fillStyle = lava ? '#e0582a' : th.water; c.fillRect(X, Y, S + 0.5, S + 0.5);
      c.strokeStyle = lava ? 'rgba(255,220,120,.6)' : 'rgba(255,255,255,.35)'; c.lineWidth = Math.max(1, S * 0.05);
      const ph = t * 1.5 + x * 0.7 + y * 0.3;
      c.beginPath(); c.moveTo(X + S * 0.15, Y + S * (0.4 + Math.sin(ph) * 0.05)); c.quadraticCurveTo(X + S * 0.35, Y + S * 0.3, X + S * 0.55, Y + S * (0.4 + Math.sin(ph) * 0.05)); c.stroke();
      break;
    }
    case 'r': base(); ell(c, X + S / 2, Y + S * 0.82, S * 0.36, S * 0.1, 'rgba(0,0,0,.18)'); ell(c, X + S / 2, Y + S * 0.55, S * 0.38, S * 0.32, indoor ? '#8a80b0' : '#9a96a8'); ell(c, X + S * 0.4, Y + S * 0.45, S * 0.14, S * 0.08, 'rgba(255,255,255,.3)'); break;
    case 's': base(); c.fillStyle = '#7a5232'; c.fillRect(X + S * 0.45, Y + S * 0.45, S * 0.1, S * 0.45); c.fillStyle = '#c99a5a'; rr(c, X + S * 0.15, Y + S * 0.15, S * 0.7, S * 0.4, S * 0.08); c.fill(); c.fillStyle = '#7a5232'; c.fillRect(X + S * 0.25, Y + S * 0.28, S * 0.5, S * 0.04); c.fillRect(X + S * 0.25, Y + S * 0.38, S * 0.35, S * 0.04); break;
    case '#': {
      c.fillStyle = th.wall; c.fillRect(X, Y, S + 0.5, S + 0.5);
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(X, Y + S * 0.48, S, S * 0.05); c.fillRect(X + ((y % 2) ? S * 0.5 : 0), Y, S * 0.05, S * 0.48); c.fillRect(X + ((y % 2) ? 0 : S * 0.5), Y + S * 0.5, S * 0.05, S * 0.5);
      c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(X, Y, S, S * 0.06);
      break;
    }
    case 'b': base(); ell(c, X + S / 2, Y + S * 0.75, S * 0.22, S * 0.08, 'rgba(0,0,0,.2)'); c.fillStyle = '#4a9a3a'; c.fillRect(X + S * 0.47, Y + S * 0.4, S * 0.06, S * 0.35); ell(c, X + S / 2, Y + S * 0.36, S * 0.16, S * 0.2, '#ff8fb8'); ell(c, X + S * 0.46, Y + S * 0.3, S * 0.05, S * 0.08, 'rgba(255,255,255,.4)'); break;
    case 'v': base(); c.strokeStyle = '#3f8a3a'; c.lineWidth = S * 0.12; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(X, Y + S * (0.2 + k * 0.3)); c.quadraticCurveTo(X + S / 2, Y + S * (0.05 + k * 0.3 + Math.sin(t + x) * 0.05), X + S, Y + S * (0.2 + k * 0.3)); c.stroke(); } circ(c, X + S * 0.5, Y + S * 0.3, S * 0.08, '#ff9fc0'); break;
    case 'U': case 'D': case 'L': case 'R': {
      const water = m.idx === 1;
      if (water) { c.fillStyle = th.water; c.fillRect(X, Y, S + 0.5, S + 0.5); } else { base(); c.fillStyle = 'rgba(159,227,208,.22)'; c.fillRect(X, Y, S, S); }
      const a = { U: -Math.PI / 2, D: Math.PI / 2, L: Math.PI, R: 0 }[ch];
      const sh = ((t * 1.6) % 1) * S * 0.3;
      c.save(); c.translate(X + S / 2, Y + S / 2); c.rotate(a); c.translate(sh - S * 0.15, 0);
      c.strokeStyle = water ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.8)'; c.lineWidth = S * 0.08; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-S * 0.15, -S * 0.15); c.lineTo(S * 0.05, 0); c.lineTo(-S * 0.15, S * 0.15); c.stroke();
      c.restore();
      break;
    }
    case 'S': base(); circ(c, X + S / 2, Y + S / 2, S * 0.34, '#3a8a7a'); circ(c, X + S / 2, Y + S / 2, S * 0.24, o.flip ? '#ffd27a' : '#9fe3d0'); c.save(); c.translate(X + S / 2, Y + S / 2); c.rotate(t * 3); c.fillStyle = '#fff'; for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); ell(c, S * 0.1, 0, S * 0.1, S * 0.04, '#fff'); } c.restore(); break;
    case '*': base(); c.strokeStyle = '#ffd27a'; c.lineWidth = S * 0.06; rr(c, X + S * 0.15, Y + S * 0.15, S * 0.7, S * 0.7, S * 0.12); c.stroke(); circ(c, X + S / 2, Y + S / 2, S * 0.1, 'rgba(255,210,122,.6)'); break;
    case 'g': c.fillStyle = '#6a4a3a'; c.fillRect(X, Y, S + 0.5, S + 0.5); c.fillStyle = '#8a6a4a'; for (let k = 0; k < 3; k++) c.fillRect(X + S * (0.08 + k * 0.32), Y, S * 0.24, S); c.fillStyle = '#ff8a4a'; circ(c, X + S / 2, Y + S / 2, S * 0.1, '#ff8a4a'); break;
    case 'o': c.fillStyle = '#120c20'; c.fillRect(X, Y, S + 0.5, S + 0.5); ell(c, X + S / 2, Y + S / 2, S * 0.42, S * 0.36, '#08060f'); c.strokeStyle = 'rgba(255,255,255,.06)'; c.strokeRect(X + 1, Y + 1, S - 2, S - 2); break;
    case 'i': { c.fillStyle = '#bfe0ff'; c.fillRect(X, Y, S + 0.5, S + 0.5); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(1, S * 0.04); c.beginPath(); c.moveTo(X + S * 0.2, Y + S * 0.3); c.lineTo(X + S * 0.45, Y + S * 0.15); c.moveTo(X + S * 0.5, Y + S * 0.75); c.lineTo(X + S * 0.8, Y + S * 0.55); c.stroke(); if (hash(x, y) < 0.3) { c.fillStyle = 'rgba(255,255,255,.9)'; star(c, X + S * 0.7, Y + S * 0.3, S * 0.07); } break; }
    case 'z': base(); c.save(); c.translate(X + S / 2, Y + S / 2); c.rotate(-t * 2); for (let k = 0; k < 3; k++) { c.rotate(TAU / 3); ell(c, S * 0.14, 0, S * 0.2, S * 0.08, 'rgba(20,10,40,.85)'); } c.restore(); circ(c, X + S / 2, Y + S / 2, S * 0.08, '#d79cff'); break;
    case 'x': base(); c.fillStyle = '#e0588a'; rr(c, X + S * 0.1, Y + S * 0.3, S * 0.8, S * 0.5, S * 0.1); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(X + S * 0.5, Y + S * 0.72); c.lineTo(X + S * 0.36, Y + S * 0.45); c.lineTo(X + S * 0.64, Y + S * 0.45); c.fill(); break;
    case 'u': base(); for (let k = 0; k < 4; k++) { c.fillStyle = shade('#6a5aa8', 0.1 * k); c.fillRect(X + S * 0.1, Y + S * (0.75 - k * 0.2), S * 0.8, S * 0.2); } c.fillStyle = '#ffd27a'; star(c, X + S / 2, Y + S * 0.12, S * 0.1); break;
    default:
      if (/[1-9]/.test(ch)) {
        base();
        const hue = (+ch * 47) % 360;
        const pul = 0.8 + Math.sin(t * 4 + +ch) * 0.1;
        circ(c, X + S / 2, Y + S / 2, S * 0.4 * pul, `hsla(${hue},80%,70%,.35)`);
        circ(c, X + S / 2, Y + S / 2, S * 0.26, `hsl(${hue},70%,65%)`);
        c.fillStyle = '#fff'; c.font = `800 ${Math.round(S * 0.32)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, X + S / 2, Y + S / 2 + 1);
        break;
      }
      base();
  }
}
function star(c, x, y, r) { c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rad = k % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); } c.closePath(); c.fill(); }
export { star };

// 밀 수 있는 수레(불)·바위(땅)
export function drawBox(c, m, X, Y, S, onPad) {
  if (m.idx === 2) {
    ell(c, X + S / 2, Y + S * 0.85, S * 0.36, S * 0.08, 'rgba(0,0,0,.3)');
    c.fillStyle = '#6a4a3a'; rr(c, X + S * 0.12, Y + S * 0.3, S * 0.76, S * 0.46, S * 0.08); c.fill();
    circ(c, X + S * 0.3, Y + S * 0.8, S * 0.1, '#3a2a2a'); circ(c, X + S * 0.7, Y + S * 0.8, S * 0.1, '#3a2a2a');
    for (let k = 0; k < 4; k++) circ(c, X + S * (0.28 + k * 0.15), Y + S * 0.3, S * 0.1, onPad ? '#ffb070' : '#2a2a2a');
    if (onPad) { c.fillStyle = 'rgba(255,140,60,.7)'; ell(c, X + S / 2, Y + S * 0.15, S * 0.18, S * 0.14, 'rgba(255,170,80,.8)'); }
  } else {
    ell(c, X + S / 2, Y + S * 0.85, S * 0.38, S * 0.1, 'rgba(0,0,0,.3)');
    ell(c, X + S / 2, Y + S * 0.52, S * 0.42, S * 0.38, '#a8906a'); ell(c, X + S * 0.38, Y + S * 0.4, S * 0.14, S * 0.08, 'rgba(255,255,255,.3)');
    c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = S * 0.04; c.beginPath(); c.moveTo(X + S * 0.5, Y + S * 0.3); c.lineTo(X + S * 0.6, Y + S * 0.55); c.stroke();
  }
}
// 메운 구덩이
export function drawFilled(c, X, Y, S) { c.fillStyle = '#6a5a4a'; c.fillRect(X, Y, S + 0.5, S + 0.5); ell(c, X + S / 2, Y + S / 2, S * 0.4, S * 0.32, '#8a7a5a'); }

// ───────── 건물 ─────────
export function drawBuilding(c, m, b, S, ox, oy, t, o = {}) {
  const th = THEMES[m.theme];
  const X = ox + b.x * S, Y = oy + b.y * S, W = b.w * S, H = b.h * S;
  const roof = { G: TYPES[o.gymType || 'st'].c, C: '#ff7a9a', M: '#5fa8e8', h: th.roof, H: '#ffb070', B: '#9a7ad8', W: '#ffd27a', V: '#2a2238' }[b.k];
  ell(c, X + W / 2, Y + H - S * 0.05, W * 0.52, S * 0.2, 'rgba(0,0,0,.2)');
  if (b.k === 'V') {
    c.fillStyle = '#5a5068'; rr(c, X, Y + S * 0.1, W, H - S * 0.1, S * 0.5); c.fill();
    c.fillStyle = '#0a0612'; c.beginPath(); c.ellipse(X + W / 2, Y + H, W * 0.34, H * 0.62, 0, Math.PI, 0); c.fill();
    if (o.open) { circ(c, X + W * 0.42, Y + H * 0.7, S * 0.06, '#d79cff'); circ(c, X + W * 0.58, Y + H * 0.7, S * 0.06, '#d79cff'); }
    return;
  }
  if (b.k === 'W') {
    // 꿈의 탑
    const tw = W * 0.7, tx = X + (W - tw) / 2;
    c.fillStyle = '#4a3f7c'; c.fillRect(tx, Y - S * 2, tw, H + S * 2);
    c.fillStyle = '#6a5aa8'; for (let k = 0; k < 6; k++) c.fillRect(tx, Y - S * 2 + k * S * 0.9, tw, S * 0.12);
    c.fillStyle = '#ffd27a'; for (let k = 0; k < 4; k++) circ(c, tx + tw * (0.3 + (k % 2) * 0.4), Y - S * 1.4 + k * S * 0.9, S * 0.12, 'rgba(255,210,122,' + (0.5 + 0.4 * Math.sin(t * 2 + k)) + ')');
    c.fillStyle = '#ffd27a'; star(c, tx + tw / 2, Y - S * 2.4, S * 0.5);
  } else {
    c.fillStyle = th.wall; c.fillRect(X + S * 0.1, Y + H * 0.38, W - S * 0.2, H * 0.62);
    c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(X + S * 0.1, Y + H * 0.38, W - S * 0.2, S * 0.12);
    c.fillStyle = roof; c.beginPath(); c.moveTo(X - S * 0.05, Y + H * 0.45); c.lineTo(X + S * 0.3, Y + S * 0.05); c.lineTo(X + W - S * 0.3, Y + S * 0.05); c.lineTo(X + W + S * 0.05, Y + H * 0.45); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(X + S * 0.3, Y + S * 0.05, W - S * 0.6, S * 0.1);
    if (THEMES[m.theme].snow) { c.fillStyle = '#fff'; c.fillRect(X + S * 0.25, Y, W - S * 0.5, S * 0.14); }
    // 창문
    if (b.w >= 3) for (const wx of [X + S * 0.5, X + W - S * 0.95]) { c.fillStyle = '#ffe9a0'; rr(c, wx, Y + H * 0.55, S * 0.45, S * 0.4, S * 0.08); c.fill(); }
  }
  // 문
  const dX = ox + b.dx * S, dY = oy + b.dy * S;
  c.fillStyle = b.k === 'W' ? '#2a2147' : '#7a5232'; rr(c, dX + S * 0.2, dY + S * 0.25, S * 0.6, S * 0.75, S * 0.12); c.fill();
  circ(c, dX + S * 0.66, dY + S * 0.65, S * 0.05, '#ffd27a');
  // 간판
  const sx = X + W / 2, sy = Y + H * 0.28;
  if (b.k === 'C') { circ(c, sx, sy, S * 0.3, '#fff'); c.fillStyle = '#ff5a7a'; c.fillRect(sx - S * 0.18, sy - S * 0.06, S * 0.36, S * 0.12); c.fillRect(sx - S * 0.06, sy - S * 0.18, S * 0.12, S * 0.36); }
  if (b.k === 'M') { circ(c, sx, sy, S * 0.3, '#fff'); c.fillStyle = '#3a7ac8'; rr(c, sx - S * 0.15, sy - S * 0.08, S * 0.3, S * 0.22, S * 0.04); c.fill(); c.strokeStyle = '#3a7ac8'; c.lineWidth = S * 0.05; c.beginPath(); c.arc(sx, sy - S * 0.08, S * 0.08, Math.PI, 0); c.stroke(); }
  if (b.k === 'G') { circ(c, sx, sy, S * 0.36, '#fff'); circ(c, sx, sy, S * 0.28, TYPES[o.gymType].c); typeIcon(c, o.gymType, sx, sy, S * 0.22); if (o.done) { c.fillStyle = '#ffd27a'; star(c, sx + S * 0.34, sy - S * 0.28, S * 0.16); } }
  if (b.k === 'B') { circ(c, sx, sy, S * 0.3, '#fff'); drawOwl(c, sx, sy + S * 0.05, S * 0.45, t); }
  if (b.k === 'H') { c.fillStyle = '#fff'; star(c, sx, sy, S * 0.22); }
}

// 속성 그림 (작은)
export function typeIcon(c, ty, x, y, r) {
  c.save(); c.translate(x, y);
  const w = '#fff';
  switch (ty) {
    case 'fl': for (let k = 0; k < 5; k++) { c.save(); c.rotate(k * TAU / 5); ell(c, 0, -r * 0.45, r * 0.25, r * 0.4, w); c.restore(); } circ(c, 0, 0, r * 0.22, '#ffd27a'); break;
    case 'wa': c.fillStyle = w; c.beginPath(); c.moveTo(0, -r * 0.8); c.quadraticCurveTo(r * 0.7, 0, r * 0.5, r * 0.4); c.arc(0, r * 0.3, r * 0.5, 0.2, Math.PI - 0.2); c.quadraticCurveTo(-r * 0.7, 0, 0, -r * 0.8); c.fill(); break;
    case 'fi': c.fillStyle = w; c.beginPath(); c.moveTo(0, -r * 0.9); c.quadraticCurveTo(r * 0.8, 0, r * 0.4, r * 0.6); c.quadraticCurveTo(0, r * 0.9, -r * 0.4, r * 0.6); c.quadraticCurveTo(-r * 0.8, 0, 0, -r * 0.9); c.fill(); break;
    case 'wi': c.strokeStyle = w; c.lineWidth = r * 0.22; c.lineCap = 'round'; for (let k = 0; k < 2; k++) { c.beginPath(); c.moveTo(-r * 0.7, -r * 0.3 + k * r * 0.6); c.quadraticCurveTo(r * 0.4, -r * 0.6 + k * r * 0.6, r * 0.5, -r * 0.1 + k * r * 0.6); c.stroke(); } break;
    case 'ea': c.fillStyle = w; c.beginPath(); c.moveTo(-r * 0.8, r * 0.6); c.lineTo(-r * 0.2, -r * 0.6); c.lineTo(r * 0.15, 0); c.lineTo(r * 0.4, -r * 0.3); c.lineTo(r * 0.85, r * 0.6); c.fill(); break;
    case 'st': c.fillStyle = w; star(c, 0, 0, r * 0.85); break;
    case 'dr': c.fillStyle = w; c.beginPath(); c.arc(0, 0, r * 0.75, 0.6, TAU - 0.6); c.arc(r * 0.35, -r * 0.1, r * 0.55, TAU - 0.9, 0.9, true); c.fill(); break;
    case 'sh': circ(c, 0, 0, r * 0.75, w); circ(c, r * 0.3, -r * 0.2, r * 0.6, '#3a2a5a'); break;
    default: circ(c, 0, 0, r * 0.5, w);
  }
  c.restore();
}

// 부엉 박사 (부엉이 꿈요정)
export function drawOwl(c, x, y, s, t = 0) {
  ell(c, x, y + s * 0.5, s * 0.4, s * 0.1, 'rgba(0,0,0,.2)');
  ell(c, x, y, s * 0.42, s * 0.48, '#a8784a');
  ell(c, x, y + s * 0.12, s * 0.28, s * 0.3, '#f0dcb8');
  c.fillStyle = '#a8784a'; c.beginPath(); c.moveTo(x - s * 0.36, y - s * 0.3); c.lineTo(x - s * 0.3, y - s * 0.62); c.lineTo(x - s * 0.12, y - s * 0.38); c.fill();
  c.beginPath(); c.moveTo(x + s * 0.36, y - s * 0.3); c.lineTo(x + s * 0.3, y - s * 0.62); c.lineTo(x + s * 0.12, y - s * 0.38); c.fill();
  const bl = Math.sin(t * 1.3) > 0.97 ? 0.15 : 1;
  for (const sd of [-1, 1]) { circ(c, x + sd * s * 0.16, y - s * 0.14, s * 0.14, '#fff'); ell(c, x + sd * s * 0.16, y - s * 0.14, s * 0.07, s * 0.07 * bl, '#2a1a10'); }
  c.strokeStyle = '#3a2a1a'; c.lineWidth = s * 0.03; for (const sd of [-1, 1]) { c.beginPath(); c.arc(x + sd * s * 0.16, y - s * 0.14, s * 0.16, 0, TAU); c.stroke(); }
  c.beginPath(); c.moveTo(x - s * 0.02, y - s * 0.14); c.lineTo(x + s * 0.02, y - s * 0.14); c.stroke();
  c.fillStyle = '#ffb040'; c.beginPath(); c.moveTo(x - s * 0.05, y - s * 0.02); c.lineTo(x + s * 0.05, y - s * 0.02); c.lineTo(x, y + s * 0.07); c.fill();
}

// ───────── 사람들 ─────────
export const FRIEND_LOOK = {
  miyu: PALETTES.cat, koko: PALETTES.fox, ru: PALETTES.wolf, bori: PALETTES.bear, toto: PALETTES.rabbit,
  kongi: PALETTES.dog, momo: PALETTES.hamster, poko: PALETTES.tanuki,
  nabi: { animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' },
  ari: { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' }
};
export const FRIEND_NAME = { miyu: '미유', koko: '코코', ru: '루', bori: '보리', toto: '토토', kongi: '콩이', momo: '모모', poko: '포코', nabi: '나비', ari: '아리' };
const VILL = [
  { animal: 'dog', hair: '#d8c8b0', hair2: '#a8987a', eye: '#3a2a1a', cloth: '#8a9ab8' },
  { animal: 'cat', hair: '#5a4a4a', hair2: '#3a2a2a', eye: '#d0a030', cloth: '#5fb3a0' },
  { animal: 'rabbit', hair: '#c8a888', hair2: '#a8886a', eye: '#5a3a3a', cloth: '#f0b04a' },
  { animal: 'bear', hair: '#c8c0b8', hair2: '#a09890', eye: '#3a2a1a', cloth: '#b86a8a' },
  { animal: 'hamster', hair: '#f0e8d8', hair2: '#d0c0a8', eye: '#3a2a2a', cloth: '#6a8ad8' },
  { animal: 'fox', hair: '#c8b08a', hair2: '#a08a6a', eye: '#4a5a2a', cloth: '#7aa85a' },
  { animal: 'wolf', hair: '#6a5a4a', hair2: '#4a3a2a', eye: '#d09a3a', cloth: '#a86a4a' },
  { animal: 'tanuki', hair: '#7a8a9a', hair2: '#5a6a7a', eye: '#2a2a2a', cloth: '#d87a6a' }
];
export function lookOf(look) {
  if (FRIEND_LOOK[look]) return FRIEND_LOOK[look];
  if (look === 'guard') return { animal: 'dog', hair: '#8a7a6a', hair2: '#6a5a4a', eye: '#2a1a10', cloth: '#4a5a9a' };
  const n = +String(look).slice(1) || 0;
  return VILL[n % VILL.length];
}
// 걷는 사람 (칸 기준 발 위치)
export function drawPerson(c, look, X, Y, S, dir, t, walking) {
  if (look === 'owl') { drawOwl(c, X + S / 2, Y + S * 0.5, S * 0.9, t); return; }
  const ch = lookOf(look);
  drawChibi(c, ch, X + S / 2, Y + S * 0.92, S * 1.15, { t, walk: walking, flip: dir === 'l' });
  if (dir === 'u') { // 뒤를 볼 때: 머리를 덮어 뒷모습처럼
    const s = S * 1.15 / 140, hx = X + S / 2, hy = Y + S * 0.92 - 100 * s;
    circ(c, hx, hy + 2 * s, 31 * s, ch.hair);
  }
}

// ───────── 꿈요정 ─────────
// look: {b, c, c2, c3, e, m, f[], sz}. (x, y) = 몸 가운데, size = 기본 지름
export function drawMon(c, look, x, y, size, o = {}) {
  const t = o.t || 0, s = size * (look.sz || 1) / 100;
  const L = look, c1 = o.silhouette ? '#2a2147' : L.c, c2 = o.silhouette ? '#2a2147' : (L.c2 || shade(L.c, -0.25)), c3 = o.silhouette ? '#2a2147' : (L.c3 || '#ffffff');
  const f = L.f || [];
  const has = (k) => f.includes(k);
  c.save();
  c.translate(x, y + (o.bob === false ? 0 : Math.sin(t * 3) * 2 * s));
  if (o.flip) c.scale(-1, 1);
  if (o.alpha != null) c.globalAlpha = o.alpha;
  if (o.shadow !== false && !o.silhouette) ell(c, 0, 44 * s, 34 * s, 8 * s, 'rgba(0,0,0,.2)');
  // 뒤 장식
  if (has('petals')) for (let k = 0; k < 8; k++) { c.save(); c.rotate(k * TAU / 8 + t * 0.2); ell(c, 0, -46 * s, 13 * s, 22 * s, k % 2 ? c2 : shade(c2, 0.3)); c.restore(); }
  if (has('bigwings') || has('wings')) {
    const big = has('bigwings'), fl = Math.sin(t * 8) * 0.2;
    for (const sd of [-1, 1]) { c.save(); c.translate(sd * 28 * s, -6 * s); c.rotate(sd * (0.4 + fl)); ell(c, sd * (big ? 22 : 14) * s, -10 * s, (big ? 26 : 16) * s, (big ? 16 : 10) * s, big ? c3 : shade(c1, 0.25), sd * -0.3); c.restore(); }
  }
  if (has('butterfly')) for (const sd of [-1, 1]) { const fl = Math.sin(t * 6) * 0.25; c.save(); c.translate(sd * 22 * s, -8 * s); c.rotate(sd * (0.2 + fl)); ell(c, sd * 24 * s, -14 * s, 26 * s, 20 * s, c2); ell(c, sd * 18 * s, 14 * s, 16 * s, 14 * s, c3); circ(c, sd * 26 * s, -16 * s, 7 * s, 'rgba(255,255,255,.6)'); c.restore(); }
  if (has('cape')) { c.fillStyle = c2; c.beginPath(); c.moveTo(-30 * s, -16 * s); c.quadraticCurveTo(-48 * s, 30 * s, -36 * s + Math.sin(t * 3) * 4 * s, 44 * s); c.lineTo(36 * s + Math.sin(t * 3 + 1) * 4 * s, 44 * s); c.quadraticCurveTo(48 * s, 30 * s, 30 * s, -16 * s); c.fill(); }
  if (has('tailfin')) { c.save(); c.translate(30 * s, 22 * s); c.rotate(Math.sin(t * 4) * 0.2); c.fillStyle = c2; c.beginPath(); c.moveTo(0, 0); c.lineTo(24 * s, -14 * s); c.lineTo(22 * s, 14 * s); c.fill(); c.restore(); }
  if (has('tree')) { c.fillStyle = '#7a5232'; c.fillRect(-4 * s, -66 * s, 8 * s, 26 * s); circ(c, 0, -74 * s, 22 * s, c1 === L.c ? '#5fb34a' : c1); circ(c, -14 * s, -66 * s, 14 * s, '#4a9a3a'); circ(c, 14 * s, -66 * s, 14 * s, '#4a9a3a'); if (has('sugar')) for (let k = 0; k < 5; k++) { c.fillStyle = ['#ff9fc0', '#ffd27a', '#9fe3d0', '#c890ff', '#fff'][k]; star(c, Math.cos(k * 1.3) * 18 * s, -72 * s + Math.sin(k * 1.3) * 12 * s, 5 * s); } }
  if (has('swirl')) { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 4 * s; c.beginPath(); c.arc(0, 0, 46 * s, t * 2, t * 2 + 2.2); c.stroke(); c.beginPath(); c.arc(0, 0, 52 * s, t * 2 + 3, t * 2 + 4.6); c.stroke(); }
  // 몸
  c.fillStyle = c1;
  bodyPath(c, L.b, s, t);
  c.fill();
  // 몸 그늘·하이라이트
  c.save(); bodyPath(c, L.b, s, t); c.clip();
  ell(c, 10 * s, 26 * s, 40 * s, 20 * s, 'rgba(0,0,0,.08)');
  if (!o.silhouette) ell(c, -14 * s, -20 * s, 12 * s, 8 * s, 'rgba(255,255,255,.35)', -0.5);
  if (has('spots') || has('freckles')) for (let k = 0; k < 6; k++) circ(c, (hash(k, 3) - 0.5) * 50 * s, (hash(3, k) - 0.2) * 30 * s, 4 * s, has('freckles') ? 'rgba(255,240,180,.7)' : c2);
  if (has('cracks')) { c.strokeStyle = c2; c.lineWidth = 4 * s; c.beginPath(); c.moveTo(-24 * s, -4 * s); c.lineTo(-10 * s, 6 * s); c.lineTo(-16 * s, 18 * s); c.moveTo(14 * s, -14 * s); c.lineTo(22 * s, 2 * s); c.lineTo(12 * s, 14 * s); c.stroke(); }
  if (has('shellback')) { ell(c, 0, -14 * s, 38 * s, 26 * s, c2); c.strokeStyle = shade(c2, -0.3); c.lineWidth = 3 * s; for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(k * 14 * s, -36 * s); c.lineTo(k * 18 * s, 6 * s); c.stroke(); } }
  if (has('clock')) { circ(c, 0, 12 * s, 16 * s, '#fff8e8'); c.strokeStyle = '#5a3a1a'; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(0, 12 * s); c.lineTo(Math.cos(t) * 11 * s, 12 * s + Math.sin(t) * 11 * s); c.moveTo(0, 12 * s); c.lineTo(0, 3 * s); c.stroke(); }
  c.restore();
  // 앞 장식
  if (has('sprout')) { c.strokeStyle = '#4a9a3a'; c.lineWidth = 4 * s; c.beginPath(); c.moveTo(0, -38 * s); c.lineTo(0, -50 * s); c.stroke(); ell(c, -9 * s, -54 * s, 10 * s, 6 * s, '#6fcf5a', -0.5); ell(c, 9 * s, -54 * s, 10 * s, 6 * s, '#6fcf5a', 0.5); }
  if (has('leaves')) for (const sd of [-1, 1]) ell(c, sd * 34 * s, 4 * s, 14 * s, 7 * s, '#5fb34a', sd * 0.6);
  if (has('bud')) { ell(c, 0, -46 * s, 12 * s, 15 * s, c2); ell(c, -6 * s, -44 * s, 6 * s, 11 * s, shade(c2, 0.2), -0.3); }
  if (has('crown')) { c.fillStyle = has('petals') ? c3 : '#ffd27a'; c.beginPath(); c.moveTo(-18 * s, -34 * s); for (let k = 0; k <= 4; k++) { c.lineTo(-18 * s + k * 9 * s, k % 2 ? -36 * s : -50 * s); } c.lineTo(18 * s, -34 * s); c.closePath(); c.fill(); for (let k = 0; k < 3; k++) circ(c, -12 * s + k * 12 * s, -40 * s, 3 * s, '#ff9fc0'); }
  if (has('flame')) { const fl = Math.sin(t * 10) * 3 * s; c.fillStyle = '#ffd27a'; c.beginPath(); c.moveTo(-12 * s, -32 * s); c.quadraticCurveTo(-14 * s, -52 * s, fl, -66 * s); c.quadraticCurveTo(14 * s, -52 * s, 12 * s, -32 * s); c.fill(); c.fillStyle = c2; c.beginPath(); c.moveTo(-7 * s, -34 * s); c.quadraticCurveTo(-6 * s, -48 * s, fl * 0.6, -56 * s); c.quadraticCurveTo(6 * s, -48 * s, 7 * s, -34 * s); c.fill(); }
  if (has('flames')) for (const sd of [-1, 1]) { const fl = Math.sin(t * 9 + sd) * 2 * s; c.fillStyle = c2; c.beginPath(); c.moveTo(sd * 30 * s, -8 * s); c.quadraticCurveTo(sd * 48 * s, -14 * s + fl, sd * 44 * s, -30 * s); c.quadraticCurveTo(sd * 40 * s, -14 * s, sd * 30 * s, -22 * s); c.fill(); }
  if (has('fins')) for (const sd of [-1, 1]) { c.fillStyle = c2; c.beginPath(); c.moveTo(sd * 30 * s, 4 * s); c.lineTo(sd * 46 * s, -6 * s + Math.sin(t * 5) * 3 * s); c.lineTo(sd * 40 * s, 16 * s); c.fill(); }
  if (has('ears')) for (const sd of [-1, 1]) { c.fillStyle = c1; c.beginPath(); c.moveTo(sd * 14 * s, -32 * s); c.lineTo(sd * 26 * s, -52 * s); c.lineTo(sd * 32 * s, -26 * s); c.fill(); c.fillStyle = c2; c.beginPath(); c.moveTo(sd * 18 * s, -32 * s); c.lineTo(sd * 25 * s, -45 * s); c.lineTo(sd * 28 * s, -30 * s); c.fill(); }
  if (has('bigears')) for (const sd of [-1, 1]) { ell(c, sd * 28 * s, -40 * s, 13 * s, 26 * s, c1, sd * 0.4); ell(c, sd * 28 * s, -40 * s, 7 * s, 18 * s, c3, sd * 0.4); }
  if (has('horns')) for (const sd of [-1, 1]) { c.fillStyle = c3; c.beginPath(); c.moveTo(sd * 10 * s, -36 * s); c.quadraticCurveTo(sd * 22 * s, -50 * s, sd * 30 * s, -58 * s); c.quadraticCurveTo(sd * 22 * s, -40 * s, sd * 22 * s, -32 * s); c.fill(); }
  if (has('antenna')) for (const sd of [-1, 1]) { c.strokeStyle = shade(c1, -0.4); c.lineWidth = 3 * s; c.beginPath(); c.moveTo(sd * 8 * s, -34 * s); c.quadraticCurveTo(sd * 12 * s, -52 * s, sd * 20 * s, -56 * s); c.stroke(); circ(c, sd * 20 * s, -56 * s, 5 * s, c2); }
  if (has('crescent')) { c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(0, -46 * s, 12 * s, 0, TAU); c.fill(); circ(c, 6 * s, -50 * s, 10 * s, c1); }
  if (has('halo')) { c.strokeStyle = '#ffe9a0'; c.lineWidth = 4 * s; c.beginPath(); c.ellipse(0, -52 * s, 20 * s, 6 * s, 0, 0, TAU); c.stroke(); }
  if (has('star')) { c.fillStyle = c3; star(c, 0, -44 * s, 10 * s); }
  if (has('rings')) for (let k = 0; k < 3; k++) { const a = t * 2 + k * TAU / 3; c.fillStyle = c3; star(c, Math.cos(a) * 42 * s, Math.sin(a) * 14 * s - 4 * s, 6 * s); }
  if (has('orbs')) for (let k = 0; k < 4; k++) { const a = t * 1.6 + k * TAU / 4; circ(c, Math.cos(a) * 46 * s, Math.sin(a) * 18 * s - 8 * s, 6 * s, k % 2 ? c3 : '#9a7aff'); }
  if (has('bubbles')) for (let k = 0; k < 4; k++) { const by = ((t * 20 + k * 25) % 80); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2 * s; c.beginPath(); c.arc((k - 1.5) * 18 * s, -20 * s - by * s, (3 + k) * s, 0, TAU); c.stroke(); }
  if (has('trail')) { c.fillStyle = 'rgba(255,220,120,.5)'; c.beginPath(); c.moveTo(20 * s, 10 * s); c.lineTo(64 * s, 30 * s); c.lineTo(28 * s, -6 * s); c.fill(); }
  if (has('tuft') || has('puff')) for (let k = 0; k < 5; k++) circ(c, (k - 2) * 8 * s, -36 * s - Math.abs(k - 2) * -3 * s, (has('puff') ? 9 : 6) * s, has('puff') ? c3 : c2);
  if (has('puff')) circ(c, 0, -40 * s, 8 * s, c2);
  if (has('nose')) { ell(c, 0, 8 * s, 10 * s, 7 * s, '#ff9fb0'); }
  if (has('claws')) for (const sd of [-1, 1]) { ell(c, sd * 30 * s, 26 * s, 10 * s, 7 * s, c3); }
  if (has('spikes')) for (let k = 0; k < 4; k++) { c.fillStyle = c3; c.beginPath(); const sx = (k - 1.5) * 16 * s; c.moveTo(sx - 7 * s, -30 * s); c.lineTo(sx, -50 * s); c.lineTo(sx + 7 * s, -30 * s); c.fill(); }
  if (has('nightcap')) { c.fillStyle = c2; c.beginPath(); c.moveTo(-24 * s, -28 * s); c.quadraticCurveTo(0, -60 * s, 34 * s, -50 * s); c.lineTo(18 * s, -26 * s); c.fill(); circ(c, 34 * s, -50 * s, 6 * s, '#fff'); }
  if (has('moonpin')) { c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(-18 * s, -30 * s, 7 * s, 0, TAU); c.fill(); circ(c, -15 * s, -32 * s, 6 * s, c2); }
  if (has('mask')) { c.fillStyle = 'rgba(20,10,40,.7)'; rr(c, -26 * s, -16 * s, 52 * s, 16 * s, 8 * s); c.fill(); }
  if (has('lilypad')) { ell(c, 0, -34 * s, 32 * s, 10 * s, c2); c.fillStyle = c1; c.beginPath(); c.moveTo(0, -34 * s); c.lineTo(20 * s, -42 * s); c.lineTo(24 * s, -36 * s); c.fill(); }
  if (has('vines')) { c.strokeStyle = '#3f8a3a'; c.lineWidth = 4 * s; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 26 * s, 10 * s); c.bezierCurveTo(sd * 46 * s, 0, sd * 44 * s, 30 * s + Math.sin(t * 3) * 4 * s, sd * 56 * s, 26 * s); c.stroke(); ell(c, sd * 56 * s, 26 * s, 6 * s, 4 * s, '#6fcf5a'); } }
  if (has('cap') || has('bigcap')) { const big = has('bigcap'); c.fillStyle = c2; c.beginPath(); c.ellipse(0, -26 * s, (big ? 50 : 40) * s, (big ? 30 : 24) * s, 0, Math.PI, 0); c.fill(); for (let k = 0; k < 4; k++) circ(c, (k - 1.5) * (big ? 22 : 16) * s, -36 * s - (k % 2) * 8 * s, (big ? 7 : 5) * s, c3); }
  if (has('pinwheel')) { c.save(); c.translate(0, -48 * s); c.rotate(t * 6); for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.fillStyle = k % 2 ? c2 : '#fff'; c.beginPath(); c.moveTo(0, 0); c.lineTo(16 * s, -4 * s); c.lineTo(10 * s, 10 * s); c.fill(); } c.restore(); }
  if (has('coral')) for (let k = -1; k <= 1; k++) { c.strokeStyle = c2; c.lineWidth = 6 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(k * 12 * s, -30 * s); c.lineTo(k * 16 * s, -46 * s); c.lineTo(k * 22 * s, -52 * s); c.stroke(); }
  if (has('snowflake')) { c.strokeStyle = '#fff'; c.lineWidth = 3 * s; for (let k = 0; k < 3; k++) { c.save(); c.translate(0, -2 * s); c.rotate(k * Math.PI / 3 + t * 0.3); c.beginPath(); c.moveTo(-20 * s, 0); c.lineTo(20 * s, 0); c.stroke(); c.restore(); } }
  if (has('bolt')) { c.fillStyle = c3; c.beginPath(); c.moveTo(-6 * s, 40 * s); c.lineTo(4 * s, 52 * s); c.lineTo(0, 54 * s); c.lineTo(10 * s, 70 * s); c.lineTo(-6 * s, 56 * s); c.lineTo(-2 * s, 54 * s); c.closePath(); c.fill(); }
  if (has('cheekpuff')) for (const sd of [-1, 1]) circ(c, sd * 26 * s, 8 * s, 8 * s, c3);
  if (has('wick')) { c.fillStyle = '#5a3a2a'; c.fillRect(-2 * s, -46 * s, 4 * s, 10 * s); const fl = Math.sin(t * 12) * 2 * s; c.fillStyle = '#ffb040'; c.beginPath(); c.moveTo(-6 * s, -46 * s); c.quadraticCurveTo(fl, -66 * s, 6 * s, -46 * s); c.fill(); }
  if (has('candles')) for (let k = -1; k <= 1; k++) { c.fillStyle = '#fff8e8'; c.fillRect(k * 20 * s - 4 * s, -52 * s + Math.abs(k) * 8 * s, 8 * s, 18 * s); c.fillStyle = c2; c.beginPath(); c.moveTo(k * 20 * s - 5 * s, -52 * s + Math.abs(k) * 8 * s); c.quadraticCurveTo(k * 20 * s + Math.sin(t * 11 + k) * 2 * s, -68 * s + Math.abs(k) * 8 * s, k * 20 * s + 5 * s, -52 * s + Math.abs(k) * 8 * s); c.fill(); }
  if (has('drip')) { ell(c, -20 * s, -24 * s, 5 * s, 9 * s, '#fff8e8'); ell(c, 16 * s, -28 * s, 4 * s, 7 * s, '#fff8e8'); }
  if (has('ribbon')) { c.fillStyle = c2; c.beginPath(); c.moveTo(0, -38 * s); c.lineTo(-16 * s, -48 * s); c.lineTo(-16 * s, -30 * s); c.closePath(); c.fill(); c.beginPath(); c.moveTo(0, -38 * s); c.lineTo(16 * s, -48 * s); c.lineTo(16 * s, -30 * s); c.closePath(); c.fill(); circ(c, 0, -38 * s, 5 * s, shade(c2, -0.2)); }
  if (has('hands')) for (const sd of [-1, 1]) { circ(c, sd * 38 * s, 10 * s + Math.sin(t * 4 + sd) * 4 * s, 9 * s, c2); }
  if (has('threads')) { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2 * s; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(-30 * s, -20 * s + k * 14 * s); c.lineTo(30 * s, -26 * s + k * 14 * s); c.stroke(); } }
  if (has('spout')) { const h = (t * 2) % 1; for (let k = 0; k < 4; k++) circ(c, (k - 1.5) * 6 * s, -44 * s - h * 20 * s - k * 4 * s, 4 * s, 'rgba(255,230,150,' + (1 - h) + ')'); }
  if (has('whiskers')) { c.strokeStyle = c2; c.lineWidth = 3 * s; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 16 * s, 8 * s); c.quadraticCurveTo(sd * 40 * s, 0, sd * 50 * s, 16 * s + Math.sin(t * 3) * 6 * s); c.stroke(); } }
  if (has('scarf')) { c.fillStyle = c3; rr(c, -26 * s, 8 * s, 52 * s, 10 * s, 5 * s); c.fill(); c.fillRect(14 * s, 12 * s, 10 * s, 22 * s); }
  if (has('rainbow')) { const cols = ['#ff7b8a', '#ffd27a', '#6fdc8c', '#8fc4f0', '#c890ff']; cols.forEach((cl, k) => { c.strokeStyle = cl; c.lineWidth = 3 * s; c.beginPath(); c.arc(0, 4 * s, (48 + k * 4) * s, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }); }
  if (has('shine')) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3 * s; c.beginPath(); c.arc(-4 * s, -4 * s, 24 * s, 3.6, 4.4); c.stroke(); }
  if (has('sugar') && !has('tree')) for (let k = 0; k < 5; k++) circ(c, Math.cos(k * 1.26) * 30 * s, Math.sin(k * 1.26) * 30 * s, 4 * s, '#fff');
  // 얼굴
  if (!o.silhouette) face(c, L, s, t, o);
  c.restore();
}
function bodyPath(c, b, s, t) {
  c.beginPath();
  switch (b) {
    case 'drop': c.moveTo(0, -46 * s); c.bezierCurveTo(22 * s, -20 * s, 36 * s, 0, 34 * s, 16 * s); c.arc(0, 14 * s, 34 * s, 0.05, Math.PI - 0.05); c.bezierCurveTo(-36 * s, 0, -22 * s, -20 * s, 0, -46 * s); break;
    case 'bean': c.ellipse(0, 4 * s, 40 * s, 32 * s, 0, 0, TAU); break;
    case 'egg': c.ellipse(0, 0, 32 * s, 40 * s, 0, 0, TAU); break;
    case 'star': for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rad = (k % 2 ? 22 : 42) * s; c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad + 4 * s); } c.closePath(); break;
    case 'cloud': c.arc(-18 * s, 8 * s, 22 * s, 0, TAU); c.moveTo(42 * s, 8 * s); c.arc(20 * s, 8 * s, 22 * s, 0, TAU); c.moveTo(28 * s, -8 * s); c.arc(0, -8 * s, 28 * s, 0, TAU); c.moveTo(36 * s, 20 * s); c.ellipse(0, 20 * s, 36 * s, 16 * s, 0, 0, TAU); break;
    case 'ghost': c.moveTo(-32 * s, 6 * s); c.arc(0, -4 * s, 32 * s, Math.PI, 0); c.lineTo(32 * s, 36 * s); for (let k = 0; k < 4; k++) c.quadraticCurveTo((24 - k * 16) * s, (30 + Math.sin(t * 4 + k) * 4) * s, (16 - k * 16) * s, 38 * s); c.closePath(); break;
    case 'bell': c.moveTo(-14 * s, -34 * s); c.quadraticCurveTo(0, -44 * s, 14 * s, -34 * s); c.quadraticCurveTo(30 * s, -10 * s, 38 * s, 30 * s); c.quadraticCurveTo(0, 40 * s, -38 * s, 30 * s); c.quadraticCurveTo(-30 * s, -10 * s, -14 * s, -34 * s); break;
    case 'flame': { const fl = Math.sin(t * 8) * 4 * s; c.moveTo(0 + fl, -50 * s); c.quadraticCurveTo(30 * s, -14 * s, 32 * s, 12 * s); c.arc(0, 12 * s, 32 * s, 0, Math.PI); c.quadraticCurveTo(-30 * s, -14 * s, 0 + fl, -50 * s); break; }
    case 'shell': c.ellipse(0, 6 * s, 40 * s, 30 * s, 0, 0, TAU); break;
    case 'blob': c.moveTo(-44 * s, 30 * s); c.quadraticCurveTo(-48 * s, -30 * s, 0, -32 * s); c.quadraticCurveTo(48 * s, -30 * s, 44 * s, 30 * s); c.quadraticCurveTo(0, 42 * s, -44 * s, 30 * s); break;
    default: c.arc(0, 0, 36 * s, 0, TAU);
  }
}
function face(c, L, s, t, o) {
  const ey = L.b === 'star' ? 2 * s : L.b === 'bell' ? 0 : -4 * s, ex = 13 * s;
  const blink = Math.sin(t * 1.7 + (L.c.length)) > 0.985;
  const e = o.faint ? 'x' : blink ? 'closed' : L.e;
  for (const sd of [-1, 1]) {
    const x = sd * ex;
    if (e === 'closed' || e === 'sleepy') { c.strokeStyle = '#2a1a30'; c.lineWidth = 3 * s; c.lineCap = 'round'; c.beginPath(); if (e === 'sleepy') { c.moveTo(x - 6 * s, ey); c.lineTo(x + 6 * s, ey); } else c.arc(x, ey - 2 * s, 6 * s, 0.3, Math.PI - 0.3); c.stroke(); continue; }
    if (e === 'x') { c.strokeStyle = '#2a1a30'; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(x - 5 * s, ey - 5 * s); c.lineTo(x + 5 * s, ey + 5 * s); c.moveTo(x + 5 * s, ey - 5 * s); c.lineTo(x - 5 * s, ey + 5 * s); c.stroke(); continue; }
    const big = e === 'big' || e === 'star';
    ell(c, x, ey, (big ? 8 : 5.5) * s, (big ? 10 : 7) * s, '#2a1a30');
    if (e === 'fierce') { c.fillStyle = L.c; c.beginPath(); c.moveTo(x - 9 * s, ey - 9 * s); c.lineTo(x + 9 * s, ey - 9 * s + sd * 5 * s); c.lineTo(x + 9 * s, ey - 12 * s); c.lineTo(x - 9 * s, ey - 12 * s); c.fill(); }
    if (e === 'star') { c.fillStyle = '#ffe27a'; star(c, x, ey, 5 * s); }
    else circ(c, x - 2 * s, ey - 3 * s, (big ? 3 : 2) * s, '#fff');
  }
  // 볼
  for (const sd of [-1, 1]) ell(c, sd * 22 * s, ey + 10 * s, 6 * s, 4 * s, 'rgba(255,120,150,.35)');
  // 입
  const my = ey + 12 * s;
  c.strokeStyle = '#2a1a30'; c.lineWidth = 2.5 * s; c.lineCap = 'round';
  if (L.m === 'o') { ell(c, 0, my, 3.5 * s, 4 * s, '#2a1a30'); }
  else if (L.m === 'w') { c.beginPath(); c.arc(-3.5 * s, my - 1 * s, 3.5 * s, 0.2, Math.PI - 0.2); c.arc(3.5 * s, my - 1 * s, 3.5 * s, 0.2, Math.PI - 0.2); c.stroke(); }
  else if (L.m === 'fang') { c.beginPath(); c.arc(0, my - 2 * s, 6 * s, 0.3, Math.PI - 0.3); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-4 * s, my + 2 * s); c.lineTo(-1 * s, my + 7 * s); c.lineTo(1 * s, my + 2 * s); c.fill(); }
  else { c.beginPath(); c.arc(0, my - 3 * s, 6 * s, 0.4, Math.PI - 0.4); c.stroke(); }
}

// 꿈구슬
export function drawBall(c, x, y, r, kind = 'ball', open = 0) {
  const col = { ball: '#e0588a', great: '#5fa8e8', ultra: '#ffd27a', dusk: '#4a3a7a', quick: '#6fdc8c', master: '#c890ff' }[kind] || '#e0588a';
  c.save(); c.translate(x, y);
  circ(c, 0, 0, r, '#fff');
  c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, Math.PI, 0); c.fill();
  c.fillStyle = '#2a1a40'; c.fillRect(-r, -r * 0.08, r * 2, r * 0.16);
  circ(c, 0, 0, r * 0.3, '#2a1a40'); circ(c, 0, 0, r * 0.18, open ? '#ffe27a' : '#fff');
  c.fillStyle = 'rgba(255,255,255,.5)'; star(c, -r * 0.4, -r * 0.5, r * 0.18);
  c.restore();
}
