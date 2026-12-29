// 코코의 방탈출 추리: 방 그리기 (논리 크기 360×440, 바닥선 300)
import { drawChibi, rr } from '../../../assets/kemo/char.js';
import { FRIENDS } from './data.js';

export const SW = 360, SH = 440, FLOOR = 300;
const FONT = '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

function shade(hex, k) {
  const n = parseInt((hex || '#8a6a4a').slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return '#' + ((1 << 24) | (f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1);
}
export { shade };
function box(x, X, Y, W, H, c, r = 6) { x.fillStyle = c; rr(x, X, Y, W, H, r); x.fill(); }
function line(x, a, b, c, d, col, w = 2) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
function circ(x, X, Y, r, c) { x.fillStyle = c; x.beginPath(); x.arc(X, Y, r, 0, Math.PI * 2); x.fill(); }
export function text(x, t, X, Y, o = {}) {
  x.font = `${o.w || 700} ${o.s || 12}px ${FONT}`; x.textAlign = o.a || 'center'; x.textBaseline = 'middle';
  if (o.stroke) { x.lineJoin = 'round'; x.lineWidth = o.lw || 3; x.strokeStyle = o.stroke; x.strokeText(t, X, Y); }
  x.fillStyle = o.c || '#3a2a20'; x.fillText(t, X, Y);
}
export function emoji(x, e, X, Y, s) { x.font = `${s}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#000'; x.fillText(e, X, Y); }
// 글자가 칸보다 넓으면 줄인다
function fitText(x, t, X, Y, maxW, o = {}) {
  let s = o.s || 12; x.font = `${o.w || 700} ${s}px ${FONT}`;
  const w = x.measureText(t).width; if (w > maxW) s = Math.max(7, s * maxW / w);
  text(x, t, X, Y, { ...o, s });
}

// ───── 배경 ─────
export function drawBg(x, bg, t) {
  if (bg.zoom) { // 확대 화면
    x.fillStyle = bg.zoom; x.fillRect(0, 0, SW, SH);
    const g = x.createRadialGradient(SW / 2, SH / 2, 60, SW / 2, SH / 2, 300); g.addColorStop(0, 'rgba(255,255,255,.08)'); g.addColorStop(1, 'rgba(0,0,0,.35)');
    x.fillStyle = g; x.fillRect(0, 0, SW, SH); return;
  }
  const fy = bg.fy || FLOOR;
  x.fillStyle = bg.wall; x.fillRect(0, 0, SW, fy);
  const c2 = bg.wall2 || shade(bg.wall, -0.08);
  x.fillStyle = c2; x.strokeStyle = c2;
  if (bg.pat === 'stripe') for (let i = 0; i < SW; i += 30) x.fillRect(i, 0, 12, fy);
  else if (bg.pat === 'tile') { x.lineWidth = 1.5; for (let i = 0; i <= SW; i += 30) line(x, i, 0, i, fy, c2, 1.5); for (let j = 0; j <= fy; j += 30) line(x, 0, j, SW, j, c2, 1.5); }
  else if (bg.pat === 'brick') for (let j = 0, r = 0; j < fy; j += 22, r++) { line(x, 0, j, SW, j, c2, 2); for (let i = (r % 2) * 24; i < SW; i += 48) line(x, i, j, i, j + 22, c2, 2); }
  else if (bg.pat === 'dots') for (let j = 12, r = 0; j < fy; j += 26, r++) for (let i = (r % 2) * 13 + 8; i < SW; i += 26) circ(x, i, j, 2.5, c2);
  else if (bg.pat === 'wood') for (let i = 0; i < SW; i += 26) { line(x, i, 0, i, fy, c2, 2); }
  else if (bg.pat === 'stone') for (let j = 0, r = 0; j < fy; j += 34, r++) for (let i = (r % 2) * 30 - 10; i < SW; i += 60) { x.strokeStyle = c2; x.lineWidth = 2; rr(x, i + 2, j + 2, 56, 30, 8); x.stroke(); }
  else if (bg.pat === 'paper') { for (let i = 18; i < SW; i += 44) for (let j = 18; j < fy; j += 44) { x.save(); x.translate(i, j); x.rotate(0.78); x.fillRect(-4, -4, 8, 8); x.restore(); } }
  else if (bg.pat === 'stars') { for (let k = 0; k < 40; k++) { const a = (k * 97) % SW, b = (k * 53) % fy; circ(x, a, b, 1 + (k % 3) * 0.6, `rgba(255,255,230,${0.35 + 0.35 * Math.sin(t * 2 + k)})`); } }
  // 걸레받이
  x.fillStyle = bg.trim || shade(bg.wall, -0.3); x.fillRect(0, fy - 8, SW, 8);
  x.fillStyle = bg.floor; x.fillRect(0, fy, SW, SH - fy);
  const f2 = bg.floor2 || shade(bg.floor, -0.1);
  if (bg.fpat === 'wood') for (let j = fy + 14, r = 0; j < SH; j += 18 + r * 3, r++) { line(x, 0, j, SW, j, f2, 2); for (let i = (r * 37) % 90; i < SW; i += 90) line(x, i, j, i, j - 14 - r * 2, f2, 2); }
  else if (bg.fpat === 'check') for (let j = fy, r = 0; j < SH; j += 28, r++) for (let i = (r % 2) * 28; i < SW; i += 56) { x.fillStyle = f2; x.fillRect(i, j, 28, 28); }
  else if (bg.fpat === 'carpet') { x.fillStyle = f2; rr(x, 24, fy + 18, SW - 48, SH - fy - 30, 14); x.fill(); x.strokeStyle = shade(bg.floor, 0.25); x.lineWidth = 3; rr(x, 34, fy + 26, SW - 68, SH - fy - 46, 10); x.stroke(); }
  else if (bg.fpat === 'stone') for (let j = fy, r = 0; j < SH; j += 26, r++) for (let i = (r % 2) * 30; i < SW; i += 60) { x.strokeStyle = f2; x.lineWidth = 2; rr(x, i + 2, j + 2, 56, 22, 6); x.stroke(); }
  else if (bg.fpat === 'snow') { for (let k = 0; k < 30; k++) circ(x, (k * 71) % SW, fy + 6 + (k * 37) % (SH - fy), 2, f2); }
  // 바닥 그늘
  const g = x.createLinearGradient(0, fy, 0, fy + 30); g.addColorStop(0, 'rgba(0,0,0,.18)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, fy, SW, 30);
  if (bg.dark) { x.fillStyle = `rgba(10,6,30,${bg.dark})`; x.fillRect(0, 0, SW, SH); }
}

// ───── 물건 ─────
// 모든 그리기 함수: (x, p, A) — A = { t: 시간, f: 깃발, has(조건) }
const PROPS = {
  rect(x, p) { box(x, p.x, p.y, p.w, p.h, p.c, p.r ?? 6); if (p.t) fitText(x, p.t, p.x + p.w / 2, p.y + p.h / 2, p.w - 6, { s: p.ts || 12, c: p.tc || '#fff' }); },
  em(x, p) { emoji(x, p.e, p.x, p.y, p.s); },
  label(x, p) { text(x, p.t, p.x, p.y, { s: p.s || 12, c: p.c || '#fff', stroke: p.stroke, a: p.a }); },
  spot() {},
  counter(x, p) {
    box(x, p.x, p.y, p.w, p.h, p.c, 4);
    box(x, p.x - 6, p.y - 8, p.w + 12, 14, p.top || shade(p.c, 0.3), 5);
    x.fillStyle = shade(p.c, -0.15); for (let i = p.x + 14; i < p.x + p.w - 10; i += 46) { rr(x, i, p.y + 18, 36, p.h - 32, 5); x.fill(); }
  },
  table(x, p) {
    box(x, p.x, p.y, p.w, p.h, p.c, 5);
    x.fillStyle = shade(p.c, -0.25); x.fillRect(p.x + 10, p.y + p.h, 8, 40); x.fillRect(p.x + p.w - 18, p.y + p.h, 8, 40);
  },
  chair(x, p) {
    box(x, p.x, p.y, p.w, 8, p.c, 3); x.fillStyle = shade(p.c, -0.2);
    x.fillRect(p.x + 3, p.y + 8, 5, p.h - 8); x.fillRect(p.x + p.w - 8, p.y + 8, 5, p.h - 8);
    box(x, p.x + 2, p.y - 30, p.w - 4, 26, shade(p.c, 0.1), 6);
  },
  door(x, p, A) {
    const open = p.open && A.has(p.open);
    box(x, p.x - 5, p.y - 5, p.w + 10, p.h + 5, shade(p.c, -0.35), 6);
    if (open) { box(x, p.x, p.y, p.w, p.h, '#1a1226', 4); box(x, p.x, p.y, p.w * 0.25, p.h, p.c, 4); return; }
    box(x, p.x, p.y, p.w, p.h, p.c, 4);
    x.strokeStyle = shade(p.c, -0.2); x.lineWidth = 3;
    if (p.glass) { box(x, p.x + 12, p.y + 14, p.w - 24, p.h * 0.42, '#bfe3f2', 4); line(x, p.x + p.w / 2, p.y + 14, p.x + p.w / 2, p.y + 14 + p.h * 0.42, '#ffffff', 2); }
    else { rr(x, p.x + 10, p.y + 12, p.w - 20, p.h * 0.38, 4); x.stroke(); }
    rr(x, p.x + 10, p.y + p.h * 0.56, p.w - 20, p.h * 0.38, 4); x.stroke();
    circ(x, p.x + p.w - 14, p.y + p.h * 0.55, 5, '#ffd27a');
    if (p.sign) { box(x, p.x + p.w / 2 - 28, p.y + 4, 56, 18, '#fff4dc', 4); fitText(x, p.sign, p.x + p.w / 2, p.y + 13, 52, { s: 11, c: '#5a3a2a' }); }
    if (p.lock && !A.has(p.lock)) emoji(x, '🔒', p.x + p.w - 14, p.y + p.h * 0.55 + 16, 14);
  },
  window(x, p, A) {
    box(x, p.x - 6, p.y - 6, p.w + 12, p.h + 12, p.frame || '#fdf6ee', 6);
    const night = p.sky === 'night', g = x.createLinearGradient(0, p.y, 0, p.y + p.h);
    if (night) { g.addColorStop(0, '#1c1848'); g.addColorStop(1, '#3a3070'); } else if (p.sky === 'snow') { g.addColorStop(0, '#9fb4d8'); g.addColorStop(1, '#e8eef8'); } else { g.addColorStop(0, '#8fd0ff'); g.addColorStop(1, '#dff4ff'); }
    x.fillStyle = g; x.fillRect(p.x, p.y, p.w, p.h);
    if (night) { circ(x, p.x + p.w * 0.72, p.y + p.h * 0.3, 10, '#fff4c0'); for (let k = 0; k < 7; k++) circ(x, p.x + (k * 37) % p.w, p.y + (k * 23) % (p.h * 0.7), 1.2, '#fff'); }
    else if (p.sky === 'snow') { for (let k = 0; k < 14; k++) circ(x, p.x + (k * 41 + A.t * 9) % p.w, p.y + (k * 29 + A.t * 22) % p.h, 2, '#fff'); }
    else { circ(x, p.x + p.w * 0.3, p.y + p.h * 0.75, 18, '#fff'); circ(x, p.x + p.w * 0.42, p.y + p.h * 0.72, 22, '#fff'); }
    line(x, p.x + p.w / 2, p.y, p.x + p.w / 2, p.y + p.h, p.frame || '#fdf6ee', 5); line(x, p.x, p.y + p.h / 2, p.x + p.w, p.y + p.h / 2, p.frame || '#fdf6ee', 5);
    if (p.curtain) {
      const tied = p.id === 'curtain' && A.has('got:string');
      x.fillStyle = p.curtain;
      for (const s of [-1, 1]) {
        const cx = s < 0 ? p.x - 10 : p.x + p.w + 10;
        x.beginPath(); x.moveTo(cx, p.y - 10); x.lineTo(cx + s * -(tied ? p.w * 0.45 : 26), p.y - 10);
        x.quadraticCurveTo(cx + s * -(tied ? p.w * 0.3 : 16), p.y + p.h * 0.6, cx + s * -(tied ? p.w * 0.42 : 26), p.y + p.h + 10); x.lineTo(cx, p.y + p.h + 10); x.fill();
        if (!tied) { x.fillStyle = '#f2e6a0'; x.fillRect(cx + s * -24, p.y + p.h * 0.55, s * 14, 6); x.fillStyle = p.curtain; }
      }
      box(x, p.x - 16, p.y - 16, p.w + 32, 10, shade(p.curtain, -0.25), 4);
    }
  },
  board(x, p) {
    box(x, p.x - 5, p.y - 5, p.w + 10, p.h + 10, p.frame || '#a8764a', 6); box(x, p.x, p.y, p.w, p.h, p.c, 3);
    let y = p.y + 14;
    if (p.title) { fitText(x, p.title, p.x + p.w / 2, y, p.w - 10, { s: 12, c: '#ffe7a8' }); y += 18; }
    const lh = (p.h - (y - p.y) - 6) / p.lines.length;
    p.lines.forEach((l, i) => fitText(x, l, p.x + (p.align === 'left' ? 8 : p.w / 2), y + lh * i + lh / 2, p.w - 14, { s: Math.min(12, lh * 0.8), c: p.tc || '#f4f0e0', w: 600, a: p.align || 'center' }));
  },
  note(x, p) {
    x.save(); x.translate(p.x + p.w / 2, p.y + p.h / 2); x.rotate(p.rot || -0.04);
    box(x, -p.w / 2, -p.h / 2, p.w, p.h, p.c || '#fffbe8', 3);
    x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(-p.w / 2, p.h / 2 - 3, p.w, 3);
    if (p.t) fitText(x, p.t, 0, 1, p.w - 8, { s: p.ts || 11, c: '#5a4030' });
    x.restore();
  },
  frame(x, p, A) {
    box(x, p.x - 7, p.y - 7, p.w + 14, p.h + 14, p.fc || '#c9a24a', 4); box(x, p.x, p.y, p.w, p.h, p.c || '#2a2440', 2);
    x.save(); x.beginPath(); x.rect(p.x, p.y, p.w, p.h); x.clip();
    if (p.pic && PICS[p.pic]) PICS[p.pic](x, { ...p, x: p.x, y: p.y }, A); else if (p.e) emoji(x, p.e, p.x + p.w / 2, p.y + p.h / 2, Math.min(p.w, p.h) * 0.6);
    x.restore();
  },
  shelf(x, p) {
    box(x, p.x, p.y, p.w, p.h, shade(p.c, -0.3), 4);
    const rh = p.h / p.rows;
    for (let r = 0; r < p.rows; r++) {
      x.fillStyle = p.c; x.fillRect(p.x, p.y + rh * (r + 1) - 7, p.w, 7);
      const it = (p.items || [])[r] || [];
      it.forEach((e, i) => e && emoji(x, e, p.x + p.w * (i + 0.5) / it.length, p.y + rh * (r + 1) - 7 - rh * 0.36, Math.min(rh * 0.6, 26)));
    }
    x.fillStyle = p.c; x.fillRect(p.x, p.y, 6, p.h); x.fillRect(p.x + p.w - 6, p.y, 6, p.h);
  },
  books(x, p) { // 책꽂이 한 줄: cols 색, labels 책등 글자
    const n = p.cols.length, w = p.w / n;
    p.cols.forEach((c, i) => {
      const h = p.h * (p.hs ? p.hs[i] : 0.86 + ((i * 7) % 3) * 0.07);
      box(x, p.x + i * w + 1, p.y + p.h - h, w - 2, h, c, 2);
      x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(p.x + i * w + 3, p.y + p.h - h + 6, w - 6, 3);
      if (p.labels && p.labels[i]) fitText(x, p.labels[i], p.x + i * w + w / 2, p.y + p.h - h / 2, w - 2, { s: 11, c: '#fff', stroke: 'rgba(0,0,0,.35)', lw: 2 });
    });
  },
  plant(x, p) {
    const s = p.s;
    x.fillStyle = '#4f9a5a'; for (let k = -2; k <= 2; k++) { x.save(); x.translate(p.x, p.y - s * 0.45); x.rotate(k * 0.35); x.beginPath(); x.ellipse(0, -s * 0.35, s * 0.13, s * 0.36, 0, 0, 7); x.fill(); x.restore(); }
    x.fillStyle = '#c96a4a'; x.beginPath(); x.moveTo(p.x - s * 0.3, p.y - s * 0.45); x.lineTo(p.x + s * 0.3, p.y - s * 0.45); x.lineTo(p.x + s * 0.22, p.y); x.lineTo(p.x - s * 0.22, p.y); x.fill();
  },
  clock(x, p, A) {
    const h = p.hf ? (A.has(p.hf) ? p.h2 : p.h) : p.h, m = p.hf ? (A.has(p.hf) ? p.m2 : p.m) : p.m;
    circ(x, p.x, p.y, p.r + 5, p.c || '#8a5a3c'); circ(x, p.x, p.y, p.r, '#fffaf0');
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; line(x, p.x + Math.sin(a) * p.r * 0.82, p.y - Math.cos(a) * p.r * 0.82, p.x + Math.sin(a) * p.r * 0.95, p.y - Math.cos(a) * p.r * 0.95, '#5a4030', i % 3 ? 1.5 : 3); }
    if (p.nums) for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; text(x, String(i), p.x + Math.sin(a) * p.r * 0.66, p.y - Math.cos(a) * p.r * 0.66, { s: p.r * 0.22, c: '#5a4030' }); }
    const ma = m / 60 * Math.PI * 2, ha = ((h % 12) + m / 60) / 12 * Math.PI * 2;
    line(x, p.x, p.y, p.x + Math.sin(ha) * p.r * 0.5, p.y - Math.cos(ha) * p.r * 0.5, '#3a2418', 4);
    line(x, p.x, p.y, p.x + Math.sin(ma) * p.r * 0.78, p.y - Math.cos(ma) * p.r * 0.78, '#3a2418', 2.5);
    circ(x, p.x, p.y, 3, '#e0588a');
  },
  rug(x, p) { x.fillStyle = p.c; x.beginPath(); x.ellipse(p.x + p.w / 2, p.y + p.h / 2, p.w / 2, p.h / 2, 0, 0, 7); x.fill(); x.strokeStyle = shade(p.c, 0.3); x.lineWidth = 3; x.beginPath(); x.ellipse(p.x + p.w / 2, p.y + p.h / 2, p.w / 2 - 8, p.h / 2 - 6, 0, 0, 7); x.stroke(); },
  lamp(x, p, A) {
    const on = p.on2 ? A.has(p.on2) : p.lit !== false;
    if (on) { const g = x.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.s * 1.6); g.addColorStop(0, 'rgba(255,230,150,.55)'); g.addColorStop(1, 'rgba(255,230,150,0)'); x.fillStyle = g; x.fillRect(p.x - p.s * 2, p.y - p.s * 2, p.s * 4, p.s * 4); }
    line(x, p.x, p.y - p.s * 2.2, p.x, p.y - p.s * 0.6, '#5a4a3a', 2);
    x.fillStyle = p.c || '#ffd27a'; x.beginPath(); x.moveTo(p.x - p.s * 0.7, p.y); x.lineTo(p.x + p.s * 0.7, p.y); x.lineTo(p.x + p.s * 0.4, p.y - p.s * 0.6); x.lineTo(p.x - p.s * 0.4, p.y - p.s * 0.6); x.fill();
    circ(x, p.x, p.y + 3, p.s * 0.22, on ? '#fff6c0' : '#8a8070');
  },
  safe(x, p, A) {
    const open = p.open && A.has(p.open);
    box(x, p.x, p.y, p.w, p.h, p.c || '#5a6478', 6); box(x, p.x + 6, p.y + 6, p.w - 12, p.h - 12, shade(p.c || '#5a6478', 0.12), 4);
    if (open) { box(x, p.x + 6, p.y + 6, p.w - 12, p.h - 12, '#1a1426', 4); return; }
    circ(x, p.x + p.w / 2, p.y + p.h / 2, Math.min(p.w, p.h) * 0.24, '#c9ccd6'); circ(x, p.x + p.w / 2, p.y + p.h / 2, Math.min(p.w, p.h) * 0.08, '#5a6478');
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = Math.min(p.w, p.h) * 0.24; line(x, p.x + p.w / 2 + Math.sin(a) * r * 0.75, p.y + p.h / 2 - Math.cos(a) * r * 0.75, p.x + p.w / 2 + Math.sin(a) * r, p.y + p.h / 2 - Math.cos(a) * r, '#5a6478', 1.5); }
  },
  chest(x, p, A) {
    const open = p.open && A.has(p.open);
    box(x, p.x, p.y + p.h * 0.35, p.w, p.h * 0.65, p.c, 5);
    if (open) { box(x, p.x + 4, p.y + p.h * 0.35, p.w - 8, 10, '#1a1226', 3); box(x, p.x, p.y - p.h * 0.1, p.w, p.h * 0.3, shade(p.c, 0.15), 6); }
    else box(x, p.x, p.y, p.w, p.h * 0.4, shade(p.c, 0.15), 8);
    x.fillStyle = '#ffd27a'; x.fillRect(p.x + p.w * 0.15, p.y + p.h * 0.3, 6, p.h * 0.7); x.fillRect(p.x + p.w * 0.85 - 6, p.y + p.h * 0.3, 6, p.h * 0.7);
    if (!open) box(x, p.x + p.w / 2 - 7, p.y + p.h * 0.32, 14, 16, '#ffd27a', 3);
  },
  cabinet(x, p) {
    box(x, p.x, p.y, p.w, p.h, p.c, 5);
    const r = p.rows || 2, cl = p.cols || 1, w = (p.w - 8) / cl, h = (p.h - 8) / r;
    for (let i = 0; i < cl; i++) for (let j = 0; j < r; j++) { box(x, p.x + 4 + i * w + 2, p.y + 4 + j * h + 2, w - 4, h - 4, shade(p.c, 0.12), 4); box(x, p.x + 4 + i * w + w / 2 - 9, p.y + 4 + j * h + h / 2 - 2, 18, 5, '#ffd27a', 2); }
  },
  chibi(x, p, A) { const F = FRIENDS[p.who]; if (F) drawChibi(x, F.ch, p.x, p.y, p.s, { t: A.t + p.x, flip: p.flip, happy: p.happy, arms: p.arms }); },
  pic(x, p, A) { if (PICS[p.pic]) PICS[p.pic](x, p, A); },
  stairs(x, p) { const n = p.n || 5; for (let i = 0; i < n; i++) box(x, p.x + (p.flip ? (n - 1 - i) : i) * p.w / n, p.y + p.h * i / n, p.w / n * (n - i) + 1, p.h / n + 1, shade(p.c, i * 0.04), 2); },
  crate(x, p) { box(x, p.x, p.y, p.w, p.h, p.c || '#b9884e', 3); x.strokeStyle = shade(p.c || '#b9884e', -0.25); x.lineWidth = 3; x.strokeRect(p.x + 4, p.y + 4, p.w - 8, p.h - 8); line(x, p.x + 4, p.y + 4, p.x + p.w - 4, p.y + p.h - 4, shade(p.c || '#b9884e', -0.25), 3); if (p.t) fitText(x, p.t, p.x + p.w / 2, p.y + p.h / 2, p.w - 10, { s: 11, c: '#fff', stroke: 'rgba(0,0,0,.4)' }); },
  mirror(x, p, A) {
    box(x, p.x - 6, p.y - 6, p.w + 12, p.h + 12, p.fc || '#c9a24a', p.w / 2);
    const g = x.createLinearGradient(p.x, p.y, p.x + p.w, p.y + p.h); g.addColorStop(0, '#cfe0f4'); g.addColorStop(0.5, '#eef4ff'); g.addColorStop(1, '#a8bcd8');
    x.fillStyle = g; rr(x, p.x, p.y, p.w, p.h, p.w / 2 - 4); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 3; line(x, p.x + p.w * 0.25, p.y + p.h * 0.3, p.x + p.w * 0.45, p.y + p.h * 0.18, 'rgba(255,255,255,.8)', 3);
    if (p.crack) { x.strokeStyle = '#6a7a9a'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(p.x + p.w * 0.5, p.y + p.h * 0.5); x.lineTo(p.x + p.w * 0.3, p.y + p.h * 0.8); x.moveTo(p.x + p.w * 0.5, p.y + p.h * 0.5); x.lineTo(p.x + p.w * 0.8, p.y + p.h * 0.4); x.moveTo(p.x + p.w * 0.5, p.y + p.h * 0.5); x.lineTo(p.x + p.w * 0.55, p.y + p.h * 0.1); x.stroke(); }
    if (p.who && FRIENDS[p.who] && (!p.whoIf || A.has(p.whoIf))) { x.save(); rr(x, p.x, p.y, p.w, p.h, p.w / 2 - 4); x.clip(); x.globalAlpha = 0.85; drawChibi(x, FRIENDS[p.who].ch, p.x + p.w / 2, p.y + p.h * 0.98, p.h * 0.85, { t: A.t, flip: 1 }); x.restore(); }
  },
  barrel(x, p) { box(x, p.x, p.y, p.w, p.h, p.c || '#9a6a3a', p.w * 0.3); line(x, p.x + 2, p.y + p.h * 0.25, p.x + p.w - 2, p.y + p.h * 0.25, '#5a4a3a', 3); line(x, p.x + 2, p.y + p.h * 0.75, p.x + p.w - 2, p.y + p.h * 0.75, '#5a4a3a', 3); },
  bed(x, p) { box(x, p.x, p.y, p.w, p.h, p.c, 8); box(x, p.x + 6, p.y - 10, p.w * 0.3, 20, '#fff8f0', 8); box(x, p.x, p.y + p.h - 10, p.w, 14, shade(p.c, -0.3), 4); },
  fireplace(x, p, A) {
    box(x, p.x, p.y, p.w, p.h, p.c || '#9a6a5a', 4); box(x, p.x - 8, p.y - 10, p.w + 16, 14, shade(p.c || '#9a6a5a', -0.2), 4);
    box(x, p.x + p.w * 0.18, p.y + p.h * 0.3, p.w * 0.64, p.h * 0.7, '#2a1a18', 30);
    if (!p.out || !A.has(p.out)) for (let k = 0; k < 3; k++) { const fx = p.x + p.w * (0.35 + k * 0.15), fh = p.h * (0.3 + 0.08 * Math.sin(A.t * 7 + k * 2)); x.fillStyle = k === 1 ? '#ffd27a' : '#ff8a4a'; x.beginPath(); x.moveTo(fx - 10, p.y + p.h - 6); x.quadraticCurveTo(fx, p.y + p.h - 6 - fh * 1.6, fx + 10, p.y + p.h - 6); x.fill(); }
  }
};

// 사건마다 쓰는 그림 (cases에서 pic: 'id')
export const PICS = {
  recipebox(x, p, A) { box(x, p.x, p.y, p.w, p.h, '#e8a0b8', 4); box(x, p.x - 2, p.y - 6, p.w + 4, 9, '#f5bccd', 3); emoji(x, '🐾', p.x + p.w + 14, p.y + p.h - 4, 12); emoji(x, '🐾', p.x + p.w + 32, p.y + p.h + 4, 11); },
  fridge(x, p, A) {
    box(x, p.x, p.y, p.w, p.h, '#f4f8fb', 10); line(x, p.x + 4, p.y + p.h * 0.36, p.x + p.w - 4, p.y + p.h * 0.36, '#c9d4dc', 3);
    box(x, p.x + p.w - 16, p.y + 30, 6, 40, '#c9d4dc', 3); box(x, p.x + p.w - 16, p.y + p.h * 0.45, 6, 50, '#c9d4dc', 3);
    if (!A.has('got:magnet')) emoji(x, '🐟', p.x + 34, p.y + 40, 22);
    box(x, p.x + 16, p.y + p.h * 0.5, 38, 30, '#fff7b0', 2); text(x, '♡', p.x + 35, p.y + p.h * 0.5 + 15, { s: 14, c: '#e0588a' });
  },
  calendar(x, p) {
    box(x, p.x, p.y, p.w, p.h, '#fff', 4); box(x, p.x, p.y, p.w, 16, '#e0588a', 4); text(x, '12', p.x + p.w / 2, p.y + 9, { s: 11, c: '#fff' });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) box(x, p.x + 5 + i * 15.5, p.y + 21 + j * 12, 12, 9, i === 2 && j === 2 ? '#ffd0dc' : '#eee', 2);
    emoji(x, '🎂', p.x + 5 + 2 * 15.5 + 6, p.y + 21 + 2 * 12 + 4, 10);
  },
  oven(x, p, A) {
    box(x, p.x, p.y, p.w, p.h, '#8a95a8', 8); box(x, p.x + 12, p.y + 40, p.w - 24, p.h - 56, '#2a2a36', 6);
    const g = x.createLinearGradient(0, p.y + 40, 0, p.y + p.h - 16); g.addColorStop(0, 'rgba(255,140,60,.15)'); g.addColorStop(1, 'rgba(255,140,60,.45)'); x.fillStyle = g; rr(x, p.x + 12, p.y + 40, p.w - 24, p.h - 56, 6); x.fill();
    for (let i = 0; i < 3; i++) circ(x, p.x + 26 + i * 34, p.y + 20, 7, '#3a3a48');
    for (let k = 0; k < 3; k++) { const yy = p.y - 6 - ((A.t * 14 + k * 9) % 26); x.globalAlpha = 0.5 - ((A.t * 14 + k * 9) % 26) / 60; text(x, '~', p.x + 30 + k * 30, yy, { s: 16, c: '#fff' }); x.globalAlpha = 1; }
  },
  glint(x, p, A) { const a = 0.5 + 0.5 * Math.sin(A.t * 5); x.globalAlpha = a; emoji(x, '✨', p.x + p.w / 2, p.y + p.h / 2, 16); x.globalAlpha = 1; },
  pudposter(x, p) {
    box(x, p.x, p.y, p.w, p.h, '#fffaf2', 4); text(x, '별빛 푸딩', p.x + p.w / 2, p.y + 14, { s: 12, c: '#7a4a6a' });
    const L = ['#6aa8ff', '#fff6ea', '#ffd34d', '#9a5a2a'], cx = p.x + p.w / 2, top = p.y + 34, lh = 20;
    L.forEach((c, i) => { const w = 44 + i * 8; box(x, cx - w / 2, top + i * lh, w, lh, c, 3); x.strokeStyle = 'rgba(0,0,0,.15)'; x.lineWidth = 1; rr(x, cx - w / 2, top + i * lh, w, lh, 3); x.stroke(); });
    emoji(x, '⭐', cx, top - 4, 14); text(x, '↑', p.x + p.w - 12, top + 40, { s: 16, c: '#7a4a6a' });
  },
  colordrawer(x, p, A) {
    box(x, p.x, p.y, p.w, p.h, '#c9a27a', 5); box(x, p.x + 6, p.y + 6, p.w - 12, p.h - 12, '#dcb88e', 4);
    ['#fff6ea', '#ffd34d', '#6aa8ff', '#9a5a2a'].forEach((c, i) => { circ(x, p.x + 24 + i * 24, p.y + p.h / 2, 8, c); x.strokeStyle = '#5a4030'; x.lineWidth = 1; x.beginPath(); x.arc(p.x + 24 + i * 24, p.y + p.h / 2, 8, 0, 7); x.stroke(); });
    if (A.has('solved:p2')) text(x, '✓', p.x + p.w - 12, p.y + 14, { s: 14, c: '#2a8a4a' });
  },
  sink(x, p) { box(x, p.x, p.y, p.w, p.h, '#a9b8c6', 4); box(x, p.x + 12, p.y + 10, p.w - 24, 26, '#dfe8f0', 8); line(x, p.x + p.w / 2, p.y - 20, p.x + p.w / 2, p.y + 6, '#8a95a8', 5); line(x, p.x + p.w / 2, p.y - 20, p.x + p.w / 2 + 14, p.y - 20, '#8a95a8', 5); },
  sack(x, p) { x.fillStyle = '#efe2c8'; x.beginPath(); x.moveTo(p.x + 10, p.y + 14); x.quadraticCurveTo(p.x - 4, p.y + p.h, p.x + p.w / 2, p.y + p.h); x.quadraticCurveTo(p.x + p.w + 4, p.y + p.h, p.x + p.w - 10, p.y + 14); x.fill(); box(x, p.x + 14, p.y, p.w - 28, 16, '#d8c8a8', 4); text(x, '밀가루', p.x + p.w / 2, p.y + p.h * 0.62, { s: 11, c: '#8a6a4a' }); },
  scale(x, p, A) {
    const done = A.has('solved:p3'), tilt = done ? 0 : 0.18, cx = p.x + p.w / 2, top = p.y + 20;
    box(x, cx - 6, top, 12, p.h - 30, '#c9a24a', 3); box(x, cx - 34, p.y + p.h - 14, 68, 12, '#a8823a', 4);
    x.save(); x.translate(cx, top); x.rotate(-tilt);
    line(x, -p.w * 0.42, 0, p.w * 0.42, 0, '#c9a24a', 6);
    for (const s of [-1, 1]) { line(x, s * p.w * 0.38, 0, s * p.w * 0.38, 40, '#8a7a5a', 1.5); box(x, s * p.w * 0.38 - 26, 40, 52, 8, '#c9a24a', 4); }
    emoji(x, '🥫', -p.w * 0.38, 28, 22);
    if (A.has('w4on')) emoji(x, '⚖️', p.w * 0.38, 30, 16);
    x.restore(); circ(x, cx, top, 6, '#ffd27a');
  },
  pot(x, p) { x.fillStyle = '#c96a4a'; x.beginPath(); x.moveTo(p.x, p.y + 10); x.lineTo(p.x + p.w, p.y + 10); x.lineTo(p.x + p.w - 6, p.y + p.h); x.lineTo(p.x + 6, p.y + p.h); x.fill(); emoji(x, '🌷', p.x + p.w / 2, p.y + 2, 20); },
  bell(x, p) { circ(x, p.x + p.w / 2, p.y + p.h / 2, p.w / 2, '#ffd27a'); line(x, p.x + 3, p.y + p.h / 2 + 2, p.x + p.w - 3, p.y + p.h / 2 + 2, '#a8823a', 1.5); circ(x, p.x + p.w / 2, p.y + p.h * 0.75, 2, '#5a4030'); }
};
export function addPics(o) { Object.assign(PICS, o); }
export function addProps(o) { Object.assign(PROPS, o); }

export function drawProp(x, p, A) { const f = PROPS[p.k]; if (f) f(x, p, A); }
export function hitRect(p) { return p.hit || (p.k === 'em' ? [p.x - p.s / 2, p.y - p.s / 2, p.s, p.s] : p.k === 'clock' ? [p.x - p.r - 4, p.y - p.r - 4, p.r * 2 + 8, p.r * 2 + 8] : p.k === 'plant' ? [p.x - p.s * 0.4, p.y - p.s, p.s * 0.8, p.s] : p.k === 'lamp' ? [p.x - p.s, p.y - p.s * 2.2, p.s * 2, p.s * 2.5] : [p.x, p.y, p.w, p.h]); }
