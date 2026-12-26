// 케모미미 별의 기사단: 그림 (지형, 유닛, 몬스터, 아이콘). 그림 파일 없이 코드로 그림
import { drawChibi, drawBust, rr } from '../../../assets/kemo/char.js';
import { CLASSES, FRIENDS, ITEMS } from './data.js';

export const hash = (x, y, k = 0) => { let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function circ(c, x, y, r, f) { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
function ell(c, x, y, rx, ry, f) { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); }

// 지역 색
export const REGION = {
  meadow: { grass: '#86c76a', grass2: '#76b85c', floor: '#b9a98a', wall: '#8a8296' },
  forest: { grass: '#6fb35e', grass2: '#5fa250', floor: '#b0a080', wall: '#7a7488' },
  castle: { grass: '#84c06a', grass2: '#74b05a', floor: '#a8a2b8', wall: '#6a6480' },
  fort:   { grass: '#84c06a', grass2: '#74b05a', floor: '#9a8a74', wall: '#5a4e4a' },
  town:   { grass: '#8ccb70', grass2: '#7cbb60', floor: '#c9b890', wall: '#8a8296' },
  snow:   { grass: '#e8eef6', grass2: '#d6deea', floor: '#c8d0dc', wall: '#7a8296' },
  shrine: { grass: '#8ab86a', grass2: '#7aa85a', floor: '#c98a6a', wall: '#7a3a3a' },
  desert: { grass: '#e6c88a', grass2: '#d8b874', floor: '#c4a070', wall: '#9a7a4a' },
  night:  { grass: '#3f6a5a', grass2: '#355c4e', floor: '#6a6050', wall: '#3a3a4a', dark: 1 },
  volcano:{ grass: '#6a5a5a', grass2: '#5a4a4c', floor: '#5a4a4a', wall: '#3a2e32' },
  sky:    { grass: '#9ad0f0', grass2: '#8ac4ea', floor: '#e8f0ff', wall: '#9aa4c0' },
  castle2:{ grass: '#5a6a5a', grass2: '#4a5a4c', floor: '#4a4060', wall: '#2a2238' },
  dream:  { grass: '#5a4a8a', grass2: '#4e3f7c', floor: '#6a5a9a', wall: '#2a2040' },
  beach:  { grass: '#8ccb70', grass2: '#7cbb60', floor: '#c9b890', wall: '#8a8296' }
};

// 한 칸 그리기 (정적인 부분)
export function drawTile(c, t, x, y, S, reg, at) {
  const R = REGION[reg] || REGION.meadow, px = x * S, py = y * S, h = hash(x, y);
  const base = (col) => { c.fillStyle = col; c.fillRect(px, py, S, S); };
  const grass = () => {
    base(((x + y) & 1) ? R.grass : R.grass2);
    if (h < 0.5 && !R.dark) { c.strokeStyle = 'rgba(40,90,30,.35)'; c.lineWidth = Math.max(1, S / 28); const gx = px + S * (0.2 + h), gy = py + S * (0.3 + hash(y, x) * 0.5); c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx - S * 0.04, gy - S * 0.12); c.moveTo(gx + S * 0.06, gy); c.lineTo(gx + S * 0.08, gy - S * 0.13); c.stroke(); }
  };
  switch (t) {
    case '.': grass(); break;
    case ',': { const rd = reg === 'snow' ? '#c9beb0' : reg === 'desert' ? '#c8a46a' : reg === 'night' ? '#6a6050' : '#d6bf8e'; base(rd); c.fillStyle = 'rgba(0,0,0,.08)'; for (let k = 0; k < 3; k++) circ(c, px + S * hash(x, y, k + 5), py + S * hash(y, x, k + 5), S * 0.035, c.fillStyle); break; }
    case 'r': base(((x + y) & 1) ? '#7a6a68' : '#706060'); c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 1; c.strokeRect(px + S * 0.1, py + S * 0.1, S * 0.4, S * 0.35); c.strokeRect(px + S * 0.5, py + S * 0.5, S * 0.4, S * 0.38); break;
    case 'b': grass(); for (let k = 0; k < 5; k++) { const fx = px + S * (0.15 + hash(x, y, k) * 0.7), fy = py + S * (0.15 + hash(y, x, k) * 0.7); circ(c, fx, fy, S * 0.07, ['#ff9fc0', '#ffd27a', '#fff', '#c9a0ff'][k % 4]); circ(c, fx, fy, S * 0.025, '#ffd27a'); } break;
    case 'T': {
      grass();
      const trunk = reg === 'snow' ? '#7a5a4a' : '#7a5a3a', leaf = reg === 'snow' ? '#5f8a7a' : reg === 'night' ? '#2a4a3a' : '#3f8a46', leaf2 = reg === 'snow' ? '#eef4fa' : reg === 'night' ? '#345a46' : '#56a85a';
      const spots = [[0.3, 0.42, 0.24], [0.7, 0.5, 0.22], [0.48, 0.78, 0.2]];
      for (const [ax, ay, r] of spots) { c.fillStyle = trunk; c.fillRect(px + S * ax - S * 0.03, py + S * ay, S * 0.06, S * 0.16); circ(c, px + S * ax, py + S * ay, S * r, leaf); circ(c, px + S * (ax - 0.05), py + S * (ay - 0.06), S * r * 0.55, leaf2); }
      break;
    }
    case 'M': {
      grass();
      const rock = reg === 'volcano' ? '#4a3a3e' : reg === 'desert' ? '#b0885a' : '#8a7f8e', rock2 = reg === 'volcano' ? '#3a2c30' : reg === 'desert' ? '#946e44' : '#6e6478';
      c.fillStyle = rock2; c.beginPath(); c.moveTo(px + S * 0.02, py + S * 0.95); c.lineTo(px + S * 0.36, py + S * 0.25); c.lineTo(px + S * 0.7, py + S * 0.95); c.fill();
      c.fillStyle = rock; c.beginPath(); c.moveTo(px + S * 0.3, py + S * 0.95); c.lineTo(px + S * 0.66, py + S * 0.1); c.lineTo(px + S * 0.99, py + S * 0.95); c.fill();
      c.fillStyle = reg === 'volcano' ? '#ff7a3a' : '#f4f6fa'; c.beginPath(); c.moveTo(px + S * 0.57, py + S * 0.3); c.lineTo(px + S * 0.66, py + S * 0.1); c.lineTo(px + S * 0.75, py + S * 0.3); c.fill();
      break;
    }
    case '~': base('#4a9ad8'); break;
    case 'w': base('#7ab8e0'); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(px + S * 0.2, py + S * (0.3 + h * 0.3), S * 0.3, S * 0.05); break;
    case '=': base('#4a9ad8'); c.fillStyle = '#a8784a'; c.fillRect(px, py + S * 0.12, S, S * 0.76); c.strokeStyle = '#7a5230'; c.lineWidth = Math.max(1, S / 20); for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(px + S * k / 4, py + S * 0.12); c.lineTo(px + S * k / 4, py + S * 0.88); c.stroke(); } c.fillStyle = '#6a4424'; c.fillRect(px, py + S * 0.1, S, S * 0.06); c.fillRect(px, py + S * 0.84, S, S * 0.06); break;
    case '#': {
      base(R.wall);
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = Math.max(1, S / 24);
      for (let k = 0; k < 3; k++) { const yy = py + S * k / 3; c.strokeRect(px + (k & 1 ? -S * 0.25 : 0), yy, S * 0.5, S / 3); c.strokeRect(px + S * 0.5 - (k & 1 ? S * 0.25 : 0), yy, S * 0.5, S / 3); }
      c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(px, py, S, S * 0.12);
      break;
    }
    case 'H': case 'h': {
      grass();
      const roof = ['#e0588a', '#e8964a', '#5a9ad8', '#8a5ad0', '#4aa86a'][Math.floor(h * 5)];
      const big = t === 'h';
      c.fillStyle = '#f4e6cc'; c.fillRect(px + S * 0.18, py + S * 0.45, S * 0.64, S * 0.45);
      c.fillStyle = roof; c.beginPath(); c.moveTo(px + S * 0.08, py + S * 0.5); c.lineTo(px + S * 0.5, py + S * 0.12); c.lineTo(px + S * 0.92, py + S * 0.5); c.fill();
      c.fillStyle = '#7a5230'; c.fillRect(px + S * 0.42, py + S * 0.64, S * 0.16, S * 0.26);
      c.fillStyle = '#8ad0f0'; c.fillRect(px + S * 0.24, py + S * 0.56, S * 0.12, S * 0.12); if (big) c.fillRect(px + S * 0.64, py + S * 0.56, S * 0.12, S * 0.12);
      if (at && at.visited) { c.fillStyle = 'rgba(30,20,50,.35)'; c.fillRect(px, py, S, S); }
      break;
    }
    case 'R': grass(); c.fillStyle = '#9a90a4'; c.fillRect(px + S * 0.15, py + S * 0.35, S * 0.18, S * 0.55); c.fillRect(px + S * 0.6, py + S * 0.55, S * 0.22, S * 0.35); c.fillStyle = '#b8aec4'; c.fillRect(px + S * 0.35, py + S * 0.75, S * 0.3, S * 0.14); break;
    case 'F': case 't': {
      grass();
      if (t === 't') { c.fillStyle = '#e8d8b0'; c.beginPath(); c.moveTo(px + S * 0.1, py + S * 0.9); c.lineTo(px + S * 0.5, py + S * 0.2); c.lineTo(px + S * 0.9, py + S * 0.9); c.fill(); c.fillStyle = '#7a5a3a'; c.beginPath(); c.moveTo(px + S * 0.42, py + S * 0.9); c.lineTo(px + S * 0.5, py + S * 0.55); c.lineTo(px + S * 0.58, py + S * 0.9); c.fill(); break; }
      c.fillStyle = '#9a8a7a'; c.fillRect(px + S * 0.12, py + S * 0.35, S * 0.76, S * 0.55);
      for (let k = 0; k < 4; k++) c.fillRect(px + S * (0.12 + k * 0.21), py + S * 0.25, S * 0.13, S * 0.12);
      c.fillStyle = '#5a4a3a'; c.fillRect(px + S * 0.4, py + S * 0.6, S * 0.2, S * 0.3);
      c.strokeStyle = '#5a4a3a'; c.lineWidth = Math.max(1, S / 24); c.beginPath(); c.moveTo(px + S * 0.5, py + S * 0.25); c.lineTo(px + S * 0.5, py + S * 0.04); c.stroke();
      c.fillStyle = '#e0588a'; c.beginPath(); c.moveTo(px + S * 0.5, py + S * 0.04); c.lineTo(px + S * 0.72, py + S * 0.1); c.lineTo(px + S * 0.5, py + S * 0.16); c.fill();
      break;
    }
    case 'G': base(R.floor); c.fillStyle = '#b8303a'; c.fillRect(px + S * 0.2, py, S * 0.6, S); c.fillStyle = '#ffd27a'; rr(c, px + S * 0.28, py + S * 0.12, S * 0.44, S * 0.62, S * 0.08); c.fill(); c.fillStyle = '#c8303a'; rr(c, px + S * 0.34, py + S * 0.36, S * 0.32, S * 0.3, S * 0.05); c.fill(); circ(c, px + S * 0.5, py + S * 0.2, S * 0.06, '#ff9fc0'); break;
    case 's': base(((x + y) & 1) ? '#e6c88a' : '#dcbc7c'); for (let k = 0; k < 3; k++) circ(c, px + S * hash(x, y, k), py + S * hash(y, x, k), S * 0.025, 'rgba(150,100,40,.35)'); if (h < 0.2) { c.strokeStyle = 'rgba(150,100,40,.3)'; c.lineWidth = 1; c.beginPath(); c.arc(px + S * 0.5, py + S * 0.9, S * 0.4, Math.PI * 1.2, Math.PI * 1.8); c.stroke(); } break;
    case '*': base(((x + y) & 1) ? '#eef3fa' : '#e2e9f4'); for (let k = 0; k < 2; k++) circ(c, px + S * hash(x, y, k), py + S * hash(y, x, k), S * 0.04, '#cfd8e6'); break;
    case 'L': base('#e8502a'); break;
    case 'c': base(((x + y) & 1) ? '#9ad0f0' : '#8ec8ec'); circ(c, px + S * 0.3, py + S * 0.55, S * 0.3, '#fff'); circ(c, px + S * 0.65, py + S * 0.5, S * 0.34, '#fbfdff'); circ(c, px + S * 0.5, py + S * 0.35, S * 0.28, '#fff'); c.fillStyle = '#fff'; c.fillRect(px + S * 0.05, py + S * 0.5, S * 0.9, S * 0.4); break;
    case '_': { base('#2a2458'); for (let k = 0; k < 3; k++) circ(c, px + S * hash(x, y, k), py + S * hash(y, x, k + 3), S * (0.015 + hash(x, k, y) * 0.02), '#fff'); break; }
    case 'D': base(R.wall); c.fillStyle = '#8a5a30'; c.fillRect(px + S * 0.12, py + S * 0.05, S * 0.76, S * 0.95); c.strokeStyle = '#5a3a1a'; c.lineWidth = Math.max(1, S / 18); c.strokeRect(px + S * 0.12, py + S * 0.05, S * 0.76, S * 0.95); c.beginPath(); c.moveTo(px + S * 0.5, py + S * 0.05); c.lineTo(px + S * 0.5, py + S); c.stroke(); circ(c, px + S * 0.42, py + S * 0.55, S * 0.05, '#ffd27a'); circ(c, px + S * 0.58, py + S * 0.55, S * 0.05, '#ffd27a'); break;
    case 'C': floor(c, px, py, S, R, x, y, reg); c.fillStyle = '#a8682a'; rr(c, px + S * 0.18, py + S * 0.35, S * 0.64, S * 0.48, S * 0.06); c.fill(); c.fillStyle = '#c8843a'; rr(c, px + S * 0.18, py + S * 0.3, S * 0.64, S * 0.2, S * 0.06); c.fill(); c.fillStyle = '#ffd27a'; c.fillRect(px + S * 0.18, py + S * 0.48, S * 0.64, S * 0.05); c.fillRect(px + S * 0.46, py + S * 0.44, S * 0.08, S * 0.14); break;
    case 'P': floor(c, px, py, S, R, x, y, reg); c.fillStyle = 'rgba(0,0,0,.2)'; ell(c, px + S * 0.5, py + S * 0.88, S * 0.3, S * 0.08, 'rgba(0,0,0,.25)'); c.fillStyle = '#c8c0d8'; c.fillRect(px + S * 0.3, py + S * 0.15, S * 0.4, S * 0.72); c.fillStyle = '#e8e2f2'; c.fillRect(px + S * 0.25, py + S * 0.08, S * 0.5, S * 0.1); c.fillRect(px + S * 0.25, py + S * 0.82, S * 0.5, S * 0.08); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(px + S * 0.55, py + S * 0.18, S * 0.1, S * 0.64); break;
    case 'f': floor(c, px, py, S, R, x, y, reg); break;
    case 'E': grass(); c.fillStyle = '#ffd27a'; c.beginPath(); c.moveTo(px + S * 0.25, py + S * 0.3); c.lineTo(px + S * 0.65, py + S * 0.3); c.lineTo(px + S * 0.65, py + S * 0.15); c.lineTo(px + S * 0.9, py + S * 0.5); c.lineTo(px + S * 0.65, py + S * 0.85); c.lineTo(px + S * 0.65, py + S * 0.7); c.lineTo(px + S * 0.25, py + S * 0.7); c.fill(); break;
    default: grass();
  }
}
function floor(c, px, py, S, R, x, y, reg) {
  c.fillStyle = ((x + y) & 1) ? R.floor : shade(R.floor, -10);
  c.fillRect(px, py, S, S);
  c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 1; c.strokeRect(px + 0.5, py + 0.5, S - 1, S - 1);
}
export function shade(hex, d) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, v + d));
  return '#' + ((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0');
}
// 지도 전체를 한 장으로
export function renderMap(b, S, reg) {
  const cv = document.createElement('canvas');
  cv.width = b.w * S; cv.height = b.h * S;
  const c = cv.getContext('2d');
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) drawTile(c, b.t[y * b.w + x], x, y, S, reg, { visited: b.visited[x + ',' + y] });
  // 물·낭떠러지 가장자리
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = Math.max(1, S / 16);
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
    const t = b.t[y * b.w + x];
    if (t !== '~' && t !== '_' && t !== 'L') continue;
    for (const [dx, dy, x1, y1, x2, y2] of [[0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= b.w || ny >= b.h) continue;
      const n = b.t[ny * b.w + nx];
      if (n === t || n === '=' || n === 'w') continue;
      c.strokeStyle = t === '~' ? 'rgba(220,240,255,.7)' : t === 'L' ? 'rgba(255,220,120,.7)' : 'rgba(160,150,220,.5)';
      c.beginPath(); c.moveTo((x + x1) * S, (y + y1) * S); c.lineTo((x + x2) * S, (y + y2) * S); c.stroke();
    }
  }
  return cv;
}
// 움직이는 지형 (물결, 용암)
export function drawAnim(c, b, S, t, x0, y0, x1, y1) {
  for (let y = Math.max(0, y0); y <= Math.min(b.h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(b.w - 1, x1); x++) {
    const k = b.t[y * b.w + x];
    if (k === '~') {
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = Math.max(1, S / 22);
      const o = Math.sin(t * 2 + x + y * 0.7) * S * 0.08;
      c.beginPath(); c.moveTo(x * S + S * 0.15 + o, y * S + S * 0.35); c.quadraticCurveTo(x * S + S * 0.3 + o, y * S + S * 0.25, x * S + S * 0.45 + o, y * S + S * 0.35); c.stroke();
      c.beginPath(); c.moveTo(x * S + S * 0.5 - o, y * S + S * 0.7); c.quadraticCurveTo(x * S + S * 0.65 - o, y * S + S * 0.6, x * S + S * 0.8 - o, y * S + S * 0.7); c.stroke();
    } else if (k === 'L') {
      const g = 0.5 + 0.5 * Math.sin(t * 3 + x * 1.3 + y);
      c.fillStyle = `rgba(255,${180 + g * 60 | 0},80,${0.25 + g * 0.25})`;
      c.beginPath(); c.arc(x * S + S * (0.3 + hash(x, y) * 0.4), y * S + S * (0.3 + hash(y, x) * 0.4), S * (0.12 + g * 0.08), 0, Math.PI * 2); c.fill();
    }
  }
}

// ───────── 유닛 ─────────
const SHADOW = { animal: 'wolf', hair: '#3e3458', hair2: '#2a2240', eye: '#ff4a6a', cloth: '#4a3a6a' };
const FOE_LOOK = {
  e_sword: ['dog', '#5a3a70'], e_lance: ['wolf', '#3a4a72'], e_axe: ['bear', '#6a3a48'], e_bow: ['cat', '#3a5a52'], e_mage: ['fox', '#4a2a72'],
  e_priest: ['rabbit', '#6a5a8a'], e_cav: ['wolf', '#3a3a5a'], e_knight: ['bear', '#4a4a5e'], e_thief: ['hamster', '#3a3a40'], e_rival: ['wolf', '#5a6a8a']
};
export function foePalette(cls) {
  const L = FOE_LOOK[cls] || ['wolf', '#4a3a6a'];
  if (cls === 'e_rival') return { animal: 'wolf', hair: '#d8dde8', hair2: '#aab0c0', eye: '#4a6ad0', cloth: '#5a6a8a' };
  return Object.assign({}, SHADOW, { animal: L[0], cloth: L[1] });
}
export function unitPalette(u) {
  if (u.id && FRIENDS[u.id]) return FRIENDS[u.id].ch;
  if (u.cls === 'villager') return { animal: 'rabbit', hair: '#e8d8c8', hair2: '#c8b8a8', eye: '#6a4a3a', cloth: '#a8c890' };
  return foePalette(u.cls);
}
const TEAM_COL = { p: '#6aa8ff', e: '#ff5a72', g: '#6fdc8c' };
// 유닛 하나: (cx, cy) 칸 가운데 아래쪽 기준, S 칸 크기
export function drawUnit(c, u, cx, cy, S, t, o = {}) {
  const team = o.team || u.team;
  c.save();
  if (o.alpha != null) c.globalAlpha = o.alpha;
  if (o.acted) { c.globalAlpha *= 0.8; c.filter = 'grayscale(0.85) brightness(0.8)'; }
  // 발밑 고리
  ell(c, cx, cy - S * 0.08, S * 0.36, S * 0.13, TEAM_COL[team] + (o.acted ? '55' : 'aa'));
  const cl = CLASSES[u.cls];
  const flip = o.flip != null ? o.flip : team === 'e';
  const bob = o.acted ? 0 : Math.sin(t * 3 + (u.x || 0)) * S * 0.02;
  const y = cy - S * 0.1 + bob;
  if (cl.mv === 'horse') drawHorse(c, cx, y, S, team === 'e' ? '#3a3050' : u.id === 'ru' ? '#d8dce6' : '#c9a070', t, flip);
  if (cl.mv === 'fly' && !cl.foe) drawWings(c, cx, y - S * (cl.mv === 'fly' ? 0.15 : 0), S, t, '#fff');
  const mon = MONSTER[u.cls];
  if (mon) mon(c, cx, y, S, t, o);
  else {
    const pal = unitPalette(u);
    const sz = S * (cl.mv === 'horse' ? 0.78 : 0.92);
    const yy = cl.mv === 'horse' ? y - S * 0.28 : cl.mv === 'fly' ? y - S * 0.12 : y;
    drawChibi(c, pal, cx, yy, sz, { t: o.acted ? 0 : t, flip, hurt: o.hurt, happy: o.happy, arms: o.atk ? 'front' : 'down' });
    const w = u.items && u.items.map((s) => ITEMS[s.id]).find((it) => it && it.t && cl.w.includes(it.t));
    if (w) drawWeapon(c, w.t, cx + (flip ? -1 : 1) * S * 0.24, yy - sz * 0.34, S * 0.4, flip, w);
    if (u.cls === 'e_ari') { c.globalAlpha *= 0.5; circ(c, cx, yy - sz * 0.75, S * 0.12, '#2a0a2a'); }
  }
  c.restore();
  if (u.boss && team === 'e') drawCrown(c, cx + S * 0.28, cy - S * 0.86, S * 0.2);
}
export function drawCrown(c, x, y, s) {
  c.fillStyle = '#ffd27a'; c.strokeStyle = '#7a5a1a'; c.lineWidth = Math.max(1, s / 8);
  c.beginPath(); c.moveTo(x - s * 0.5, y + s * 0.3); c.lineTo(x - s * 0.5, y - s * 0.2); c.lineTo(x - s * 0.25, y); c.lineTo(x, y - s * 0.35); c.lineTo(x + s * 0.25, y); c.lineTo(x + s * 0.5, y - s * 0.2); c.lineTo(x + s * 0.5, y + s * 0.3); c.closePath(); c.fill(); c.stroke();
}
function drawHorse(c, x, y, S, col, t, flip) {
  c.save(); c.translate(x, y); if (flip) c.scale(-1, 1);
  const st = Math.sin(t * 6) * S * 0.02;
  c.fillStyle = shade(col, -30);
  for (const lx of [-0.24, -0.12, 0.12, 0.24]) c.fillRect(lx * S - S * 0.03, -S * 0.2 + (lx > 0 ? st : -st), S * 0.06, S * 0.2);
  ell(c, 0, -S * 0.28, S * 0.32, S * 0.14, col);
  c.fillStyle = col; c.beginPath(); c.moveTo(S * 0.2, -S * 0.32); c.lineTo(S * 0.36, -S * 0.52); c.lineTo(S * 0.44, -S * 0.46); c.lineTo(S * 0.3, -S * 0.24); c.fill();
  ell(c, S * 0.42, -S * 0.5, S * 0.08, S * 0.06, col);
  c.fillStyle = shade(col, -50); c.fillRect(S * 0.24, -S * 0.56, S * 0.1, S * 0.05);
  c.strokeStyle = shade(col, -50); c.lineWidth = S * 0.05; c.lineCap = 'round'; c.beginPath(); c.moveTo(-S * 0.3, -S * 0.3); c.quadraticCurveTo(-S * 0.42, -S * 0.2, -S * 0.4, -S * 0.08); c.stroke();
  c.restore();
}
function drawWings(c, x, y, S, t, col) {
  const f = Math.sin(t * 8) * 0.3;
  for (const sd of [-1, 1]) {
    c.save(); c.translate(x + sd * S * 0.1, y - S * 0.5); c.rotate(sd * (0.5 + f));
    c.fillStyle = col; c.globalAlpha *= 0.9; c.beginPath(); c.ellipse(sd * S * 0.2, 0, S * 0.22, S * 0.1, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#cfe8ff'; c.beginPath(); c.ellipse(sd * S * 0.28, S * 0.03, S * 0.12, S * 0.05, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
}
// 무기 (손에 든 모양)
export function drawWeapon(c, type, x, y, s, flip, it) {
  c.save(); c.translate(x, y); if (flip) c.scale(-1, 1);
  c.lineCap = 'round';
  const metal = it && it.own ? '#ffd27a' : it && /^ag/.test(it.id) ? '#e8eef8' : it && /^s/.test(it.id) && it.id !== 'spark' ? '#b8c4d4' : it && /^w/.test(it.id) ? '#c8a070' : '#d0d6e0';
  switch (type) {
    case 'sword': case 'dagger': {
      const L = type === 'dagger' ? 0.5 : 0.85;
      c.rotate(-0.6);
      c.fillStyle = metal; c.beginPath(); c.moveTo(-s * 0.05, 0); c.lineTo(-s * 0.05, -s * L); c.lineTo(0, -s * (L + 0.1)); c.lineTo(s * 0.05, -s * L); c.lineTo(s * 0.05, 0); c.fill();
      c.fillStyle = '#8a5a3a'; c.fillRect(-s * 0.18, -s * 0.02, s * 0.36, s * 0.07); c.fillRect(-s * 0.04, 0, s * 0.08, s * 0.2);
      break;
    }
    case 'lance': c.rotate(-0.25); c.strokeStyle = '#8a5a3a'; c.lineWidth = s * 0.07; c.beginPath(); c.moveTo(0, s * 0.5); c.lineTo(0, -s * 0.8); c.stroke(); c.fillStyle = metal; c.beginPath(); c.moveTo(-s * 0.08, -s * 0.78); c.lineTo(0, -s * 1.1); c.lineTo(s * 0.08, -s * 0.78); c.fill(); break;
    case 'axe': c.rotate(-0.4); c.strokeStyle = '#8a5a3a'; c.lineWidth = s * 0.08; c.beginPath(); c.moveTo(0, s * 0.3); c.lineTo(0, -s * 0.7); c.stroke(); c.fillStyle = metal; c.beginPath(); c.moveTo(0, -s * 0.7); c.quadraticCurveTo(s * 0.45, -s * 0.75, s * 0.35, -s * 0.35); c.lineTo(0, -s * 0.42); c.fill(); break;
    case 'bow': c.strokeStyle = '#a8703a'; c.lineWidth = s * 0.08; c.beginPath(); c.arc(-s * 0.1, -s * 0.3, s * 0.45, -1.2, 1.2); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = s * 0.025; c.beginPath(); c.moveTo(s * 0.06, -s * 0.72); c.lineTo(s * 0.06, s * 0.12); c.stroke(); break;
    case 'magic': case 'light': c.fillStyle = type === 'light' ? '#fff4c8' : '#8a3ad0'; rr(c, -s * 0.2, -s * 0.5, s * 0.4, s * 0.5, s * 0.05); c.fill(); c.fillStyle = type === 'light' ? '#ffd27a' : '#ffb070'; circ(c, 0, -s * 0.25, s * 0.08, c.fillStyle); break;
    case 'staff': c.strokeStyle = '#c8a070'; c.lineWidth = s * 0.07; c.beginPath(); c.moveTo(0, s * 0.5); c.lineTo(0, -s * 0.7); c.stroke(); circ(c, 0, -s * 0.8, s * 0.13, '#8ae0ff'); circ(c, -s * 0.03, -s * 0.84, s * 0.05, '#fff'); break;
  }
  c.restore();
}

// ───────── 몬스터 ─────────
const MONSTER = {
  e_slime: (c, x, y, S, t, o) => {
    const sq = 1 + Math.sin(t * 4 + x) * 0.06;
    ell(c, x, y - S * 0.2 * sq, S * 0.32 / sq, S * 0.24 * sq, o.hurt ? '#ff9a9a' : '#7a5ad0');
    ell(c, x - S * 0.1, y - S * 0.3, S * 0.08, S * 0.05, 'rgba(255,255,255,.5)');
    circ(c, x - S * 0.09, y - S * 0.22, S * 0.04, '#fff'); circ(c, x + S * 0.09, y - S * 0.22, S * 0.04, '#fff');
    circ(c, x - S * 0.09, y - S * 0.21, S * 0.022, '#2a1a3a'); circ(c, x + S * 0.09, y - S * 0.21, S * 0.022, '#2a1a3a');
  },
  e_bat: (c, x, y, S, t, o) => {
    const f = Math.sin(t * 10) * 0.4, yy = y - S * 0.5 + Math.sin(t * 3) * S * 0.04;
    for (const sd of [-1, 1]) { c.save(); c.translate(x, yy); c.rotate(sd * f * 0.5); c.fillStyle = '#4a3a6a'; c.beginPath(); c.moveTo(0, 0); c.lineTo(sd * S * 0.42, -S * 0.15); c.lineTo(sd * S * 0.36, S * 0.04); c.lineTo(sd * S * 0.24, -S * 0.02); c.lineTo(sd * S * 0.16, S * 0.1); c.closePath(); c.fill(); c.restore(); }
    circ(c, x, yy, S * 0.15, o.hurt ? '#ff9a9a' : '#5a4a7a');
    c.fillStyle = '#5a4a7a'; c.beginPath(); c.moveTo(x - S * 0.12, yy - S * 0.08); c.lineTo(x - S * 0.08, yy - S * 0.24); c.lineTo(x - S * 0.02, yy - S * 0.12); c.moveTo(x + S * 0.12, yy - S * 0.08); c.lineTo(x + S * 0.08, yy - S * 0.24); c.lineTo(x + S * 0.02, yy - S * 0.12); c.fill();
    circ(c, x - S * 0.05, yy - S * 0.02, S * 0.03, '#ff4a6a'); circ(c, x + S * 0.05, yy - S * 0.02, S * 0.03, '#ff4a6a');
    ell(c, x, y - S * 0.06, S * 0.18, S * 0.05, 'rgba(0,0,0,.2)');
  },
  e_wolf: (c, x, y, S, t, o) => {
    c.save(); c.translate(x, y); c.scale(-1, 1);
    const col = o.hurt ? '#ff9a9a' : '#4a4060', st = Math.sin(t * 6) * S * 0.02;
    c.fillStyle = shade('#4a4060', -20); for (const lx of [-0.2, -0.08, 0.1, 0.22]) c.fillRect(lx * S, -S * 0.2 + st * (lx > 0 ? 1 : -1), S * 0.06, S * 0.2);
    ell(c, 0, -S * 0.28, S * 0.3, S * 0.13, col);
    ell(c, S * 0.3, -S * 0.4, S * 0.14, S * 0.11, col);
    c.fillStyle = col; c.beginPath(); c.moveTo(S * 0.24, -S * 0.48); c.lineTo(S * 0.28, -S * 0.62); c.lineTo(S * 0.34, -S * 0.48); c.moveTo(S * 0.33, -S * 0.48); c.lineTo(S * 0.38, -S * 0.6); c.lineTo(S * 0.42, -S * 0.45); c.fill();
    ell(c, S * 0.42, -S * 0.37, S * 0.07, S * 0.05, col);
    circ(c, S * 0.34, -S * 0.42, S * 0.03, '#ff4a6a');
    c.strokeStyle = col; c.lineWidth = S * 0.07; c.lineCap = 'round'; c.beginPath(); c.moveTo(-S * 0.28, -S * 0.3); c.quadraticCurveTo(-S * 0.46, -S * 0.4 + Math.sin(t * 5) * S * 0.04, -S * 0.42, -S * 0.5); c.stroke();
    c.restore();
  },
  e_golem: (c, x, y, S, t, o) => {
    const col = o.hurt ? '#ff9a9a' : '#8a8090';
    c.fillStyle = shade('#8a8090', -25); rr(c, x - S * 0.28, y - S * 0.2, S * 0.18, S * 0.2, S * 0.04); c.fill(); rr(c, x + S * 0.1, y - S * 0.2, S * 0.18, S * 0.2, S * 0.04); c.fill();
    c.fillStyle = col; rr(c, x - S * 0.3, y - S * 0.62, S * 0.6, S * 0.46, S * 0.08); c.fill();
    rr(c, x - S * 0.42, y - S * 0.58, S * 0.14, S * 0.34, S * 0.05); c.fill(); rr(c, x + S * 0.28, y - S * 0.58, S * 0.14, S * 0.34, S * 0.05); c.fill();
    rr(c, x - S * 0.18, y - S * 0.84, S * 0.36, S * 0.26, S * 0.06); c.fill();
    c.fillStyle = '#ff8a4a'; c.fillRect(x - S * 0.12, y - S * 0.74, S * 0.08, S * 0.05); c.fillRect(x + S * 0.04, y - S * 0.74, S * 0.08, S * 0.05);
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - S * 0.1, y - S * 0.5); c.lineTo(x, y - S * 0.4); c.lineTo(x + S * 0.12, y - S * 0.45); c.stroke();
  },
  e_ghost: (c, x, y, S, t, o) => {
    const yy = y - S * 0.4 + Math.sin(t * 2.5 + x) * S * 0.05;
    c.save(); c.globalAlpha *= 0.85;
    c.fillStyle = o.hurt ? '#ff9a9a' : '#e8e0ff';
    c.beginPath(); c.arc(x, yy - S * 0.1, S * 0.24, Math.PI, 0); c.lineTo(x + S * 0.24, yy + S * 0.2);
    for (let k = 0; k < 4; k++) c.quadraticCurveTo(x + S * (0.18 - k * 0.12), yy + S * (0.3 - (k & 1) * 0.08), x + S * (0.12 - k * 0.12), yy + S * 0.2);
    c.closePath(); c.fill();
    circ(c, x - S * 0.08, yy - S * 0.12, S * 0.04, '#4a2a6a'); circ(c, x + S * 0.08, yy - S * 0.12, S * 0.04, '#4a2a6a');
    ell(c, x, yy, S * 0.05, S * 0.035, '#4a2a6a');
    c.restore();
  },
  e_dragon: (c, x, y, S, t, o) => {
    const yy = y - S * 0.35 + Math.sin(t * 2) * S * 0.04, f = Math.sin(t * 6) * 0.3;
    const col = o.hurt ? '#ff9a9a' : '#5a3a7a';
    for (const sd of [-1, 1]) { c.save(); c.translate(x, yy - S * 0.1); c.rotate(sd * (0.3 + f)); c.fillStyle = '#7a4a9a'; c.beginPath(); c.moveTo(0, 0); c.lineTo(sd * S * 0.55, -S * 0.3); c.lineTo(sd * S * 0.45, 0); c.lineTo(sd * S * 0.3, -S * 0.02); c.lineTo(sd * S * 0.2, S * 0.1); c.closePath(); c.fill(); c.restore(); }
    ell(c, x, yy, S * 0.22, S * 0.17, col);
    c.save(); c.translate(x, yy); c.scale(-1, 1);
    ell(c, S * 0.22, -S * 0.2, S * 0.14, S * 0.1, col);
    c.fillStyle = '#ffd27a'; c.beginPath(); c.moveTo(S * 0.16, -S * 0.28); c.lineTo(S * 0.12, -S * 0.42); c.lineTo(S * 0.22, -S * 0.3); c.fill();
    circ(c, S * 0.26, -S * 0.22, S * 0.03, '#ffd04a');
    c.strokeStyle = col; c.lineWidth = S * 0.08; c.lineCap = 'round'; c.beginPath(); c.moveTo(-S * 0.18, S * 0.05); c.quadraticCurveTo(-S * 0.42, S * 0.12, -S * 0.4, -S * 0.08); c.stroke();
    c.restore();
    ell(c, x, y - S * 0.05, S * 0.24, S * 0.06, 'rgba(0,0,0,.2)');
  },
  e_baku: (c, x, y, S, t, o) => drawBaku(c, x, y, S * 1.2, t, o)
};
// 꿈먹는 왕 바쿠 (맥): 크고 동그란 몸, 긴 코, 별 무늬
export function drawBaku(c, x, y, S, t, o = {}) {
  const col = o.hurt ? '#ff9a9a' : o.baby ? '#b8a8e0' : '#3a2a5a', col2 = o.baby ? '#e8e0ff' : '#cfc0f0';
  const bob = Math.sin(t * 1.6) * S * 0.03;
  c.save(); c.translate(x, y + bob);
  ell(c, 0, -S * 0.02, S * 0.4, S * 0.08, 'rgba(0,0,0,.25)');
  if (!o.baby) { c.save(); c.globalAlpha *= 0.35; circ(c, 0, -S * 0.45, S * 0.55, '#8a3ad0'); c.restore(); }
  ell(c, 0, -S * 0.35, S * 0.38, S * 0.3, col);
  ell(c, 0, -S * 0.28, S * 0.38, S * 0.14, col2);
  for (const lx of [-0.24, 0.24]) { c.fillStyle = col; rr(c, lx * S - S * 0.08, -S * 0.18, S * 0.16, S * 0.18, S * 0.05); c.fill(); }
  ell(c, S * 0.3, -S * 0.55, S * 0.2, S * 0.17, col);
  c.strokeStyle = col; c.lineWidth = S * 0.09; c.lineCap = 'round';
  c.beginPath(); c.moveTo(S * 0.46, -S * 0.52); c.quadraticCurveTo(S * 0.62, -S * 0.5 + Math.sin(t * 2) * S * 0.04, S * 0.6, -S * 0.36); c.stroke();
  circ(c, S * 0.2, -S * 0.72, S * 0.06, col); circ(c, S * 0.38, -S * 0.72, S * 0.06, col);
  if (o.baby) { c.strokeStyle = '#3a2418'; c.lineWidth = S * 0.02; c.beginPath(); c.arc(S * 0.34, -S * 0.57, S * 0.04, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
  else { circ(c, S * 0.34, -S * 0.58, S * 0.045, '#ffd04a'); circ(c, S * 0.34, -S * 0.58, S * 0.02, '#2a0a2a'); }
  for (let k = 0; k < 4; k++) { const a = t * 0.8 + k * 1.57; star(c, Math.cos(a) * S * 0.2 - S * 0.05, -S * 0.38 + Math.sin(a) * S * 0.1, S * 0.04, '#ffd27a'); }
  if (!o.baby) drawCrown(c, S * 0.28, -S * 0.82, S * 0.18);
  c.restore();
}
export function star(c, x, y, r, f) {
  c.fillStyle = f; c.beginPath();
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr2 = k & 1 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
  c.closePath(); c.fill();
}
// 대화창 얼굴
export function drawFace(c, who, size, t, sp) {
  const s = size;
  if (sp && sp.baku) { drawBaku(c, s * 0.42, s * 0.95, s * 1.1, t); return; }
  const ch = sp ? sp.ch : FRIENDS[who] && FRIENDS[who].ch;
  if (ch) drawBust(c, ch, s / 2, s * 0.7, s * 0.88, { time: t });
}

// ───────── 아이콘 (창 안 목록) ─────────
export function drawIcon(c, id, x, y, s) {
  const it = ITEMS[id];
  if (!it) return;
  c.save(); c.translate(x, y);
  if (it.t && it.t !== 'beast') drawWeapon(c, it.t, it.t === 'bow' ? s * 0.05 : 0, it.t === 'magic' || it.t === 'light' ? s * 0.22 : s * 0.3, s * 0.62, false, it);
  else if (it.use === 'heal') { c.fillStyle = id === 'elixir' ? '#ffd27a' : id === 'hipotion' ? '#ff6a8a' : '#ff9fc0'; rr(c, -s * 0.18, -s * 0.15, s * 0.36, s * 0.42, s * 0.1); c.fill(); c.fillStyle = '#c8a070'; c.fillRect(-s * 0.08, -s * 0.3, s * 0.16, s * 0.15); c.fillStyle = '#fff'; c.fillRect(-s * 0.03, -s * 0.05, s * 0.06, s * 0.2); c.fillRect(-s * 0.1, s * 0.02, s * 0.2, s * 0.06); }
  else if (it.use === 'key') { c.strokeStyle = '#ffd27a'; c.lineWidth = s * 0.08; c.beginPath(); c.arc(-s * 0.12, -s * 0.12, s * 0.12, 0, Math.PI * 2); c.moveTo(-s * 0.03, -s * 0.03); c.lineTo(s * 0.22, s * 0.22); c.moveTo(s * 0.12, s * 0.12); c.lineTo(s * 0.2, s * 0.04); c.stroke(); }
  else if (it.use === 'promote') { star(c, 0, 0, s * 0.3, '#ffd27a'); star(c, 0, 0, s * 0.15, '#fff8d0'); }
  else if (it.use === 'boost') {
    const col = { hp: '#ff6a7a', str: '#e04a4a', mag: '#c86ae0', skl: '#5a9ad8', spd: '#6ad0a0', lck: '#4ab05a', def: '#a08a6a', res: '#8ad0f0', mov: '#ffd27a' }[it.st];
    circ(c, 0, s * 0.04, s * 0.24, col); circ(c, -s * 0.08, -s * 0.04, s * 0.07, 'rgba(255,255,255,.55)');
    c.fillStyle = '#4a8a3a'; c.beginPath(); c.ellipse(s * 0.06, -s * 0.22, s * 0.1, s * 0.05, -0.5, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}
