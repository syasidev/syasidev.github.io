// 코코의 방탈출 추리: 사건 2~9 방 물건 그림 (draw.js의 PICS에 더함)
// 모든 그림은 (x, p, A): p는 물건 칸 {x, y, w, h, ...}, A.has(조건) / A.t(초)
import { rr } from '../../../assets/kemo/char.js';
import { addPics, text, emoji, shade } from './draw.js';
import { CASE } from './data.js';

function box(x, X, Y, W, H, c, r = 6) { x.fillStyle = c; rr(x, X, Y, W, H, r); x.fill(); }
function line(x, a, b, c, d, col, w = 2) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
function circ(x, X, Y, r, c) { x.fillStyle = c; x.beginPath(); x.arc(X, Y, r, 0, Math.PI * 2); x.fill(); }
function ring(x, X, Y, r, c, w = 2) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(X, Y, r, 0, Math.PI * 2); x.stroke(); }
const glint = (x, X, Y, A, s = 14) => { x.globalAlpha = 0.5 + 0.5 * Math.sin(A.t * 5 + X); emoji(x, '✨', X, Y, s); x.globalAlpha = 1; };
function ladder(x, p, c = '#a8784a') {
  line(x, p.x + 6, p.y, p.x + 6, p.y + p.h, c, 5); line(x, p.x + p.w - 6, p.y, p.x + p.w - 6, p.y + p.h, c, 5);
  for (let y = p.y + 14; y < p.y + p.h; y += 24) line(x, p.x + 6, y, p.x + p.w - 6, y, shade(c, 0.15), 4);
}
function photo(x, p, inner) {
  box(x, p.x, p.y, p.w, p.h, '#e8dcc0', 3); box(x, p.x + 5, p.y + 5, p.w - 10, p.h - 14, '#8a7a6a', 2);
  x.save(); x.beginPath(); x.rect(p.x + 5, p.y + 5, p.w - 10, p.h - 14); x.clip(); inner(p.x + 5, p.y + 5, p.w - 10, p.h - 14); x.restore();
}

addPics({
  // ───── 사건 2: 곰 도서관 ─────
  poemshelf(x, p) {
    box(x, p.x, p.y, p.w, p.h, '#6a4a30', 4);
    ['☀️', '☁️', '🌈', '🌙', '⭐'].forEach((e, i) => { const bw = p.w / 5; box(x, p.x + i * bw + 6, p.y + 6, bw - 12, p.h - 12, ['#e8b04a', '#9ab8d8', '#c88ad8', '#5a6ab8', '#e8d870'][i], 3); emoji(x, e, p.x + i * bw + bw / 2, p.y + p.h / 2, 20); });
  },
  passage(x, p) { box(x, p.x, p.y, p.w, p.h, '#2a2030', 6); box(x, p.x + 10, p.y + 10, p.w - 20, p.h - 20, '#5a5a6a', 4); for (let i = 0; i < 4; i++) box(x, p.x + 24 + i * 24, p.y + p.h / 2 - 12, 18, 24, '#d8d0b0', 3); },
  lamps9(x, p, A) {
    const on = A.has('solved:p2');
    for (let i = 0; i < 9; i++) { const X = p.x + 10 + i * (p.w - 20) / 8; line(x, X, p.y + p.h, X, p.y + 16, '#3a3a3a', 3); x.fillStyle = on ? '#ffd27a' : '#6a6a5a'; x.beginPath(); x.moveTo(X - 9, p.y + 18); x.lineTo(X + 9, p.y + 18); x.lineTo(X + 5, p.y + 4); x.lineTo(X - 5, p.y + 4); x.fill(); if (on) { x.globalAlpha = 0.25; circ(x, X, p.y + 22, 12, '#ffe7a8'); x.globalAlpha = 1; } }
  },
  wallmap(x, p, A) {
    box(x, p.x, p.y, p.w, p.h - 14, '#e8dcb0', 3); x.fillStyle = '#8ab87a';
    for (const [a, b, r] of [[0.25, 0.35, 16], [0.6, 0.3, 20], [0.75, 0.6, 12], [0.35, 0.65, 10]]) { x.beginPath(); x.ellipse(p.x + p.w * a, p.y + (p.h - 14) * b, r, r * 0.7, 0.4, 0, 7); x.fill(); }
    if (!A.has('got:stick')) line(x, p.x + 10, p.y + p.h - 6, p.x + p.w - 10, p.y + p.h - 6, '#8a5a3a', 4);
  },
  coatstand(x, p, A) {
    line(x, p.x + p.w / 2, p.y + 10, p.x + p.w / 2, p.y + p.h, '#5a4030', 5); line(x, p.x + 8, p.y + p.h, p.x + p.w - 8, p.y + p.h, '#5a4030', 5);
    box(x, p.x + p.w / 2 - 16, p.y + 30, 12, 60, '#c84a4a', 4);
    if (!A.has('got:hanger')) { x.strokeStyle = '#a8a8b8'; x.lineWidth = 2; x.beginPath(); x.moveTo(p.x + 6, p.y + 40); x.lineTo(p.x + p.w / 2, p.y + 24); x.lineTo(p.x + p.w - 6, p.y + 40); x.closePath(); x.stroke(); }
  },
  bigbook(x, p) { box(x, p.x, p.y, p.w / 2, p.h, '#fff8e8', 2); box(x, p.x + p.w / 2, p.y, p.w / 2, p.h, '#f8f0dc', 2); for (let i = 0; i < 4; i++) { line(x, p.x + 5, p.y + 7 + i * 7, p.x + p.w / 2 - 5, p.y + 7 + i * 7, '#b8a890', 1); line(x, p.x + p.w / 2 + 5, p.y + 7 + i * 7, p.x + p.w - 5, p.y + 7 + i * 7, '#b8a890', 1); } text(x, '★', p.x + p.w / 2 + 12, p.y + p.h / 2, { s: 9, c: '#e0588a' }); },
  globe(x, p, A) { line(x, p.x + p.w / 2, p.y + p.h - 12, p.x + p.w / 2, p.y + p.h, '#8a6a3a', 4); box(x, p.x + 8, p.y + p.h - 5, p.w - 16, 5, '#8a6a3a', 2); circ(x, p.x + p.w / 2, p.y + 20, 19, '#5a9ad8'); x.fillStyle = '#7ac87a'; x.beginPath(); x.ellipse(p.x + p.w / 2 - 4, p.y + 16, 8, 5, 0.5, 0, 7); x.fill(); ring(x, p.x + p.w / 2, p.y + 20, 21, '#c9a24a', 2); if (!A.has('shard')) glint(x, p.x + p.w - 6, p.y + p.h - 10, A, 11); },
  skylight(x, p) { x.fillStyle = '#1a2050'; x.beginPath(); x.ellipse(p.x + p.w / 2, p.y + p.h / 2, p.w / 2, p.h / 2, 0, 0, 7); x.fill(); for (let k = 0; k < 8; k++) circ(x, p.x + 20 + (k * 37) % (p.w - 40), p.y + 12 + (k * 23) % (p.h - 24), 1.5, '#fff'); x.strokeStyle = '#8a6a4a'; x.lineWidth = 5; x.beginPath(); x.ellipse(p.x + p.w / 2, p.y + p.h / 2, p.w / 2, p.h / 2, 0, 0, 7); x.stroke(); line(x, p.x + p.w / 2, p.y, p.x + p.w / 2, p.y + p.h, '#8a6a4a', 3); },
  ladder(x, p) { if (p.h < 90) { box(x, p.x, p.y, p.w, p.h, '#a8784a', 12); for (let i = 0; i < 4; i++) line(x, p.x + 4, p.y + 10 + i * 12, p.x + p.w - 4, p.y + 10 + i * 12, '#7a5030', 2); } else ladder(x, p); },
  ladderlong(x, p) { ladder(x, p); },
  pedestal(x, p, A) {
    box(x, p.x + 10, p.y + 20, p.w - 20, p.h - 20, '#c8c0d8', 4); box(x, p.x, p.y + 10, p.w, 14, '#e0d8f0', 4); box(x, p.x + 4, p.y + p.h - 10, p.w - 8, 10, '#a8a0b8', 3);
    if (A.has('pendantSet')) { emoji(x, '🌙', p.x + p.w / 2, p.y + 2, 24); x.globalAlpha = 0.3 + 0.2 * Math.sin(A.t * 3); circ(x, p.x + p.w / 2, p.y + 2, 22, '#fff4c0'); x.globalAlpha = 1; }
  },
  // ───── 사건 3: 시계탑 ─────
  plazawin(x, p) {
    box(x, p.x, p.y, p.w, p.h, '#8a6a4a', 6); box(x, p.x + 6, p.y + 6, p.w - 12, p.h - 12, '#a8d8f0', 4);
    box(x, p.x + 14, p.y + p.h - 44, p.w - 28, 30, '#5a9ad8', 14);
    const cx = p.x + p.w / 2, cy = p.y + p.h - 30; circ(x, cx, cy, 11, '#f4f0e0');
    line(x, cx, cy, cx + 6, cy + 1, '#3a3a3a', 2); line(x, cx, cy, cx + 9, cy, '#3a3a3a', 1.4); // 거꾸로 비친 3시 15분
    box(x, cx - 8, p.y + 14, 16, 40, '#c8a870', 2); circ(x, cx, p.y + 22, 6, '#fff');
  },
  sheet(x, p) {
    box(x, p.x, p.y, p.w, p.h, '#fffbea', 3);
    for (let i = 0; i < 5; i++) line(x, p.x + 8, p.y + 22 + i * 8, p.x + p.w - 8, p.y + 22 + i * 8, '#a8a0b8', 1);
    const notes = [4, 2, 1, 0, 2, 4], L = ['솔', '미', '레', '도', '미', '솔'];
    notes.forEach((n, i) => { const X = p.x + 18 + i * (p.w - 30) / 5, Y = p.y + 54 - n * 4; circ(x, X, Y, 4, '#3a3050'); line(x, X + 4, Y, X + 4, Y - 16, '#3a3050', 1.5); text(x, L[i], X, p.y + p.h - 14, { s: 11, c: '#5a4c8a' }); });
  },
  highshelf(x, p, A) { box(x, p.x, p.y + p.h - 10, p.w, 10, '#8a6a4a', 3); if (!A.has('got:oil')) { box(x, p.x + p.w / 2 - 12, p.y + 4, 24, p.h - 14, '#c8a040', 4); box(x, p.x + p.w / 2 + 8, p.y, 10, 6, '#8a6a2a', 2); } },
  stoolpic(x, p) { box(x, p.x, p.y, p.w, 10, '#a8784a', 4); line(x, p.x + 6, p.y + 10, p.x + 4, p.y + p.h, '#7a5030', 4); line(x, p.x + p.w - 6, p.y + 10, p.x + p.w - 4, p.y + p.h, '#7a5030', 4); },
  woodstool(x, p) { box(x, p.x, p.y, p.w, 10, '#a8784a', 4); line(x, p.x + 6, p.y + 10, p.x + 4, p.y + p.h, '#7a5030', 4); line(x, p.x + p.w - 6, p.y + 10, p.x + p.w - 4, p.y + p.h, '#7a5030', 4); },
  cuckoo(x, p, A) {
    x.fillStyle = '#7a5030'; x.beginPath(); x.moveTo(p.x - 6, p.y + 24); x.lineTo(p.x + p.w / 2, p.y); x.lineTo(p.x + p.w + 6, p.y + 24); x.fill();
    box(x, p.x, p.y + 22, p.w, p.h - 40, '#a8784a', 4); circ(x, p.x + p.w / 2, p.y + 52, 16, '#fff8e8'); line(x, p.x + p.w / 2, p.y + 52, p.x + p.w / 2, p.y + 42, '#3a3a3a', 2); line(x, p.x + p.w / 2, p.y + 52, p.x + p.w / 2 + 8, p.y + 52, '#3a3a3a', 2);
    box(x, p.x + p.w / 2 - 7, p.y + 26, 14, 10, '#4a3020', 2);
    line(x, p.x + 22, p.y + p.h - 18, p.x + 22, p.y + p.h, '#c9a24a', 1); line(x, p.x + p.w - 22, p.y + p.h - 18, p.x + p.w - 22, p.y + p.h, '#c9a24a', 1);
    circ(x, p.x + 22, p.y + p.h - 2, 4, '#c9a24a'); circ(x, p.x + p.w - 22, p.y + p.h - 2, 4, '#c9a24a');
    if (!A.has('shard')) glint(x, p.x + p.w / 2, p.y + 31, A, 10);
  },
  tiles(x, p) {
    const g = CASE.c3.puzzles.p2.p, sh = g.show, cw = p.w / g.g[0].length, ch = p.h / g.g.length;
    g.g.forEach((row, y) => [...row].forEach((c, xx) => { box(x, p.x + xx * cw + 2, p.y + y * ch + 2, cw - 4, ch - 4, '#8a7a6a', 4); if (sh[c]) { x.globalAlpha = 0.65; emoji(x, sh[c], p.x + xx * cw + cw / 2, p.y + y * ch + ch / 2, Math.min(cw, ch) * 0.5); x.globalAlpha = 1; } }));
  },
  biggears(x, p, A) {
    const G = [[0.35, 0.35, 0.3], [0.72, 0.62, 0.24], [0.3, 0.78, 0.18]];
    G.forEach(([a, b, r], i) => { const X = p.x + p.w * a, Y = p.y + p.h * b, R = p.w * r, rot = A.has('solved:p4') ? A.t * (i % 2 ? -1 : 1) : 0.2 * i;
      x.save(); x.translate(X, Y); x.rotate(rot); x.fillStyle = '#b8945a'; for (let k = 0; k < 12; k++) { x.rotate(Math.PI / 6); x.fillRect(-5, -R - 7, 10, 10); } x.restore();
      circ(x, X, Y, R, '#c8a46a'); circ(x, X, Y, R * 0.3, '#8a6a3a'); });
    if (!A.has('solved:p4')) { x.save(); x.translate(p.x + p.w * 0.55, p.y + p.h * 0.5); x.rotate(-0.7); box(x, -50, -4, 100, 8, '#d8b888', 3); box(x, 34, -8, 16, 16, '#8a5a3a', 3); text(x, '☾', 42, 0, { s: 10, c: '#ffd27a' }); x.restore(); }
  },
  lift(x, p, A) {
    box(x, p.x, p.y, p.w, p.h, '#4a4058', 6); box(x, p.x + 10, p.y + 30, p.w - 20, p.h - 60, '#2a2438', 4);
    for (let i = 0; i < 3; i++) line(x, p.x + 14, p.y + 40 + i * 40, p.x + p.w - 14, p.y + 40 + i * 40, '#6a6078', 2);
    box(x, p.x + p.w - 28, p.y + p.h - 26, 18, 18, A.has('solved:p3') ? '#6fdc8c' : '#8a7a6a', 4);
    line(x, p.x + 14, p.y + p.h - 18, p.x + 30, p.y + p.h - 34, A.has('oiled') ? '#c8c8d8' : '#a8603a', 4);
  },
  bigbell(x, p, A) {
    x.fillStyle = '#d8a840'; x.beginPath(); x.moveTo(p.x + p.w * 0.3, p.y + 10); x.quadraticCurveTo(p.x + p.w * 0.28, p.y + p.h * 0.75, p.x + 4, p.y + p.h - 14); x.lineTo(p.x + p.w - 4, p.y + p.h - 14); x.quadraticCurveTo(p.x + p.w * 0.72, p.y + p.h * 0.75, p.x + p.w * 0.7, p.y + 10); x.fill();
    box(x, p.x + 2, p.y + p.h - 18, p.w - 4, 8, '#b88a30', 4);
    x.fillStyle = '#c8a060'; x.beginPath(); x.ellipse(p.x + p.w / 2, p.y + p.h - 18, 34, 10, 0, 0, 7); x.fill();
    for (let i = 0; i < 3; i++) { x.fillStyle = '#f4f0e8'; x.beginPath(); x.ellipse(p.x + p.w / 2 - 14 + i * 14, p.y + p.h - 24, 6, 8, 0, 0, 7); x.fill(); }
  },
  chimes(x, p, A) {
    line(x, p.x, p.y + 8, p.x + p.w, p.y + 8, '#8a6a4a', 4);
    ['도', '레', '미', '파', '솔'].forEach((l, i) => { const X = p.x + 20 + i * (p.w - 40) / 4, h = 40 - i * 4; line(x, X, p.y + 8, X, p.y + 16, '#6a5a4a', 2); x.fillStyle = '#ffd27a'; x.beginPath(); x.moveTo(X - 9, p.y + 16 + h); x.lineTo(X + 9, p.y + 16 + h); x.lineTo(X + 6, p.y + 16); x.lineTo(X - 6, p.y + 16); x.fill(); text(x, l, X, p.y + 28 + h, { s: 11, c: '#f3efff' }); });
  },
  hatch(x, p, A) { box(x, p.x, p.y, p.w, p.h, '#6a4a30', 4); for (let i = 1; i < 3; i++) line(x, p.x + 4, p.y + i * p.h / 3, p.x + p.w - 4, p.y + i * p.h / 3, '#4a3020', 2); circ(x, p.x + p.w - 12, p.y + p.h / 2, 4, '#c9a24a'); },
  // ───── 사건 4: 골동품 가게 ─────
  antique(x, p) {
    emoji(x, p.a, p.x + p.w / 2, p.y + p.h / 2 - 2, Math.min(p.w, p.h) * 0.7);
    x.save(); x.translate(p.x + p.w - 6, p.y + p.h - 4); x.rotate(0.2); box(x, -12, -8, 24, 16, '#fff8e0', 3); text(x, p.tag, 0, 0, { s: 10, c: '#5a4030' }); x.restore();
  },
  moonjar(x, p) { x.fillStyle = '#f4f0e6'; x.beginPath(); x.ellipse(p.x + p.w / 2, p.y + p.h * 0.55, p.w / 2, p.h * 0.45, 0, 0, 7); x.fill(); box(x, p.x + p.w * 0.3, p.y + 2, p.w * 0.4, 8, '#e8e4d8', 3); x.globalAlpha = 0.3; circ(x, p.x + p.w * 0.36, p.y + p.h * 0.45, 8, '#fff'); x.globalAlpha = 1; },
  dustring(x, p) { x.fillStyle = 'rgba(200,190,170,.4)'; x.fillRect(p.x, p.y, p.w, p.h); x.strokeStyle = 'rgba(90,70,50,.6)'; x.lineWidth = 2; x.beginPath(); x.ellipse(p.x + p.w * 0.6, p.y + p.h / 2, 22, 7, 0, 0, 7); x.stroke(); },
  theater(x, p, A) {
    box(x, p.x, p.y, p.w, p.h, '#8a2a3a', 6); box(x, p.x + 14, p.y + 20, p.w - 28, p.h - 60, '#fff8e8', 2);
    x.globalAlpha = 0.25; ['🦊', '🐰', '🐦'].forEach((e, i) => emoji(x, e, p.x + 40 + i * 50, p.y + 60, 34)); x.globalAlpha = 1;
    box(x, p.x + 6, p.y + p.h - 38, p.w - 12, 30, '#5a2030', 4);
    if (A.has('solved:p1')) { x.globalAlpha = 0.7; ['🦊', '🐰', '🐦'].forEach((e, i) => emoji(x, e, p.x + 40 + i * 50, p.y + 60, 34)); x.globalAlpha = 1; }
  },
  atticladder(x, p) { ladder(x, p, '#8a6a4a'); },
  musicbox(x, p, A) { box(x, p.x, p.y + 8, p.w, p.h - 8, '#a85a6a', 5); box(x, p.x - 2, p.y, p.w + 4, 12, A.has('solved:p2') ? '#d88a9a' : '#c87080', 4); ['■', '▲', '★', '●'].forEach((s, i) => text(x, '◦', p.x + 12 + i * 15, p.y + 24, { s: 12, c: '#ffd27a' })); if (A.has('solved:p2')) emoji(x, '🎵', p.x + p.w + 6, p.y - 8, 14); },
  umbrella(x, p, A) { box(x, p.x, p.y + 30, p.w, p.h - 30, '#5a6a8a', 6); line(x, p.x + 12, p.y + 34, p.x + 8, p.y, '#c84a4a', 4); line(x, p.x + p.w - 12, p.y + 34, p.x + p.w - 6, p.y + 4, '#4ac87a', 4); if (!A.has('shard')) glint(x, p.x + p.w / 2, p.y + p.h - 12, A, 11); },
  atticroof(x, p) { x.fillStyle = '#4a3428'; x.beginPath(); x.moveTo(p.x, p.y + p.h); x.lineTo(p.x + p.w / 2, p.y); x.lineTo(p.x + p.w, p.y + p.h); x.fill(); for (let i = 1; i < 6; i++) line(x, p.x + i * p.w / 6, p.y + p.h, p.x + p.w / 2, p.y, '#3a2820', 2); },
  oldphoto(x, p) {
    photo(x, p, (X, Y, W, H) => {
      x.fillStyle = '#3a4a6a'; x.fillRect(X, Y, W, H); circ(x, X + W * 0.78, Y + H * 0.28, Math.min(W, H) * 0.16, '#f4ecd0');
      if (p.w > 80) { emoji(x, '🍁', X + W * 0.3, Y + H * 0.3, 14); emoji(x, '🏺', X + W * 0.4, Y + H * 0.7, 18); emoji(x, '🦝', X + W * 0.25, Y + H * 0.62, 22); }
      else { emoji(x, '🪞', X + W * 0.35, Y + H * 0.55, 20); x.globalAlpha = 0.5; emoji(x, '🦊', X + W * 0.62, Y + H * 0.6, 16); x.globalAlpha = 1; }
    });
  },
  compass(x, p, A) { const cx = p.x + p.w / 2, cy = p.y + p.h / 2, r = Math.min(p.w, p.h) / 2 - 2; circ(x, cx, cy, r, '#c9a24a'); circ(x, cx, cy, r * 0.82, '#f4ecd0'); ring(x, cx, cy, r * 0.6, '#a8843a', 1.5); ring(x, cx, cy, r * 0.36, '#a8843a', 1.5); line(x, cx, cy - r * 0.8, cx, cy - r, '#c84a4a', 3); },
  // ───── 사건 5: 한밤 미술관 ─────
  emptycanvas(x, p) { x.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 4; i++) x.fillRect(p.x + 4 + i * 3, p.y + 4 + i * 3, p.w - 8 - i * 6, p.h - 8 - i * 6); text(x, '?', p.x + p.w / 2, p.y + p.h / 2, { s: 34, c: 'rgba(90,70,50,.3)' }); },
  glasswin(x, p, A) {
    box(x, p.x, p.y, p.w, p.h, '#3a3058', 6); const ok = A.has('solved:p4'), cw = (p.w - 8) / 3, ch = (p.h - 8) / 3, C = ['#ff9fc0', '#ffd27a', '#8fc4f0', '#c9a0ff', '#6fdc8c', '#ffb07a', '#8fc4f0', '#ff9fc0', '#ffd27a'];
    for (let i = 0; i < 9; i++) { const X = p.x + 4 + (i % 3) * cw, Y = p.y + 4 + ((i / 3) | 0) * ch; box(x, X + 1, Y + 1, cw - 2, ch - 2, C[ok ? i : (i * 4) % 9], 2); }
    if (ok) { emoji(x, '🐱', p.x + p.w / 2, p.y + p.h / 2, 26); }
  },
  lightpatch(x, p, A) { const g = x.createLinearGradient(p.x, p.y, p.x, p.y + p.h); g.addColorStop(0, 'rgba(255,220,240,.0)'); g.addColorStop(1, 'rgba(255,220,240,.35)'); x.fillStyle = g; x.beginPath(); x.moveTo(p.x + p.w * 0.3, p.y); x.lineTo(p.x + p.w * 0.7, p.y); x.lineTo(p.x + p.w, p.y + p.h); x.lineTo(p.x, p.y + p.h); x.fill(); },
  footprints(x, p, A) { x.globalAlpha = 0.6 + 0.3 * Math.sin(A.t * 3); for (let i = 0; i < 6; i++) { x.save(); x.translate(p.x + 20 + i * 44, p.y + p.h / 2 + (i % 2 ? 14 : -14)); x.rotate(0.3); x.fillStyle = '#c9a0ff'; x.beginPath(); x.ellipse(0, 0, 7, 11, 0, 0, 7); x.fill(); x.restore(); } x.globalAlpha = 1; },
  slidethumb(x, p) { x.fillStyle = '#f8d850'; x.fillRect(p.x, p.y, p.w, p.h); emoji(x, '🌻', p.x + p.w * 0.35, p.y + p.h * 0.4, 40); emoji(x, '🐱', p.x + p.w * 0.65, p.y + p.h * 0.65, 34); for (let i = 1; i < 3; i++) { line(x, p.x + i * p.w / 3, p.y, p.x + i * p.w / 3, p.y + p.h, 'rgba(0,0,0,.25)', 1); line(x, p.x, p.y + i * p.h / 3, p.x + p.w, p.y + i * p.h / 3, 'rgba(0,0,0,.25)', 1); } },
  lasercase(x, p, A) {
    box(x, p.x, p.y + p.h - 50, p.w, 50, '#5a4a7a', 4); x.fillStyle = 'rgba(200,230,255,.25)'; x.fillRect(p.x + 6, p.y, p.w - 12, p.h - 50); x.strokeStyle = 'rgba(220,240,255,.7)'; x.lineWidth = 2; x.strokeRect(p.x + 6, A.has('solved:p2') ? p.y - 30 : p.y, p.w - 12, p.h - 50);
    if (!A.has('got:uv')) emoji(x, '🔦', p.x + p.w / 2, p.y + p.h - 70, 26); circ(x, p.x + p.w / 2, p.y + p.h - 25, 6, A.has('solved:p2') ? '#6fdc8c' : '#ff6a8a');
  },
  bench(x, p, A) { box(x, p.x, p.y, p.w, 14, '#8a5a3a', 4); line(x, p.x + 10, p.y + 14, p.x + 10, p.y + p.h, '#5a3a20', 5); line(x, p.x + p.w - 10, p.y + 14, p.x + p.w - 10, p.y + p.h, '#5a3a20', 5); if (!A.has('shard')) glint(x, p.x + p.w / 2, p.y + p.h - 8, A, 12); },
  paintcab(x, p, A) {
    box(x, p.x, p.y, p.w, p.h, '#8a6a4a', 6); const open = A.has('solved:p3');
    box(x, p.x + 8, p.y + 8, p.w / 2 - 12, p.h - 16, open ? '#4a3a2a' : '#a8845a', 4); box(x, p.x + p.w / 2 + 4, p.y + 8, p.w / 2 - 12, p.h - 16, '#a8845a', 4);
    ['#e84a4a', '#f4d03a', '#4a7ae8'].forEach((c, i) => circ(x, p.x + p.w / 2 + 22 + i * 18, p.y + p.h / 2, 6, c));
    if (open && !A.has('got:crank')) emoji(x, '🔧', p.x + p.w / 4, p.y + p.h / 2, 24);
  },
  keyboard(x, p) { box(x, p.x, p.y, p.w, p.h, '#6a5a4a', 4); for (let i = 0; i < 4; i++) { const X = p.x + 12 + i * 22; circ(x, X, p.y + 14, 3, '#c9a24a'); if (i !== 2) emoji(x, '🔑', X, p.y + 30, 14); box(x, X - 9, p.y + p.h - 20, 18, 12, '#fff8e0', 2); } },
  // ───── 사건 6: 밤기차 ─────
  trainwin(x, p) {
    box(x, p.x, p.y, p.w, p.h, '#5a3a2a', 10); box(x, p.x + 8, p.y + 8, p.w - 16, p.h - 16, '#1a2050', 8);
    for (let k = 0; k < 12; k++) circ(x, p.x + 20 + (k * 53) % (p.w - 40), p.y + 14 + (k * 19) % 40, 1.4, '#fff');
    box(x, p.x + 8, p.y + p.h - 36, p.w - 16, 28, '#6a6a7a', 2); text(x, '1', p.x + 40, p.y + p.h - 22, { s: 14, c: '#fff' });
    circ(x, p.x + p.w - 50, p.y + 36, 13, '#f4f0e0'); line(x, p.x + p.w - 50, p.y + 36, p.x + p.w - 57, p.y + 35, '#333', 2.5); line(x, p.x + p.w - 50, p.y + 36, p.x + p.w - 58, p.y + 31, '#333', 1.5);
  },
  rack(x, p) { box(x, p.x, p.y + p.h - 8, p.w, 8, '#8a8a9a', 3); for (let i = 0; i < 14; i++) line(x, p.x + 6 + i * (p.w - 12) / 13, p.y, p.x + 6 + i * (p.w - 12) / 13, p.y + p.h - 8, '#6a6a7a', 1); emoji(x, '🌰', p.x + p.w * 0.3, p.y + p.h - 14, 12); emoji(x, '🌰', p.x + p.w * 0.36, p.y + p.h - 12, 10); },
  seat(x, p) { box(x, p.x, p.y, p.w, p.h * 0.65, '#a8384a', 12); box(x, p.x, p.y + p.h * 0.6, p.w, p.h * 0.3, '#c8485a', 8); box(x, p.x + 10, p.y + p.h * 0.9, 10, p.h * 0.1, '#3a2a2a', 2); box(x, p.x + p.w - 20, p.y + p.h * 0.9, 10, p.h * 0.1, '#3a2a2a', 2); box(x, p.x + p.w / 2 - 24, p.y + 16, 48, 30, '#8a2838', 6); },
  bin(x, p, A) { box(x, p.x + 3, p.y + 6, p.w - 6, p.h - 6, '#6a7a8a', 4); box(x, p.x, p.y, p.w, 8, '#8a9aaa', 3); if (!A.has('solved:p2')) { box(x, p.x + 8, p.y - 6, 12, 10, '#f4ecd0', 1); box(x, p.x + 18, p.y - 4, 12, 9, '#e8e0c0', 1); } },
  hook(x, p, A) { box(x, p.x + p.w / 2 - 14, p.y, 28, 10, '#c9a24a', 3); x.strokeStyle = '#ffd27a'; x.lineWidth = 4; x.beginPath(); x.arc(p.x + p.w / 2, p.y + 22, 10, -Math.PI / 2, Math.PI * 0.9); x.stroke(); if (A.has('whistleBack')) emoji(x, '📯', p.x + p.w / 2, p.y + 48, 28); else emoji(x, '🌰', p.x + p.w / 2 + 14, p.y + p.h - 6, 10); },
  panel(x, p, A) {
    box(x, p.x, p.y, p.w, p.h, '#2a3040', 8); const on = A.has('whistleBack'), done = A.has('solved:p4');
    x.globalAlpha = on ? 1 : 0.4; line(x, p.x + p.w / 2, p.y + p.h - 14, p.x + p.w / 2, p.y + p.h * 0.6, '#ffd27a', 3); line(x, p.x + p.w / 2, p.y + p.h * 0.6, p.x + 30, p.y + 30, '#8a8aa8', 3); line(x, p.x + p.w / 2, p.y + p.h * 0.6, p.x + p.w - 30, p.y + 30, done ? '#ffd27a' : '#8a8aa8', 3);
    for (let i = 0; i < 4; i++) circ(x, p.x + 30 + i * (p.w - 60) / 3, p.y + 22, 6, i === 2 && done ? '#6fdc8c' : '#5a6a8a'); x.globalAlpha = 1;
    circ(x, p.x + p.w - 14, p.y + p.h - 14, 5, on ? '#6fdc8c' : '#ff6a8a');
  },
  cubbies(x, p, A) {
    box(x, p.x, p.y, p.w, p.h, '#5a4030', 4); const cw = p.w / 5, ch = p.h / 4, L = [['🧳', '📦', '🎁', '🧳', '📦'], ['📦', '🧳', '📦', '🎒', '🎁'], ['🎒', '📦', '🧳', '📦', '🧳'], ['🧳', '🧺', '📦', '🎁', '🧺']];
    for (let y = 0; y < 4; y++) for (let xx = 0; xx < 5; xx++) { box(x, p.x + xx * cw + 4, p.y + y * ch + 4, cw - 8, ch - 8, '#3a2a20', 3); emoji(x, L[y][xx], p.x + xx * cw + cw / 2, p.y + y * ch + ch / 2, Math.min(cw, ch) * 0.5); }
    for (let i = 0; i < 5; i++) text(x, 'ABCDE'[i], p.x + i * cw + cw / 2, p.y - 8, { s: 11, c: '#f3efff' });
    for (let i = 0; i < 4; i++) text(x, String(i + 1), p.x - 10, p.y + i * ch + ch / 2, { s: 11, c: '#f3efff' });
    if (!A.has('solved:p3')) emoji(x, '🌰', p.x + cw * 1.5 + 14, p.y + ch * 3 - 6, 10);
  },
  // ───── 사건 7: 과자 공장 ─────
  candymachine(x, p, A) {
    const sweet = A.has('solved:p4');
    x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.arc(p.x + p.w / 2, p.y + 60, 58, 0, 7); x.fill(); ring(x, p.x + p.w / 2, p.y + 60, 58, '#e0588a', 4);
    const C = sweet ? ['#ff9fc0', '#ffd27a', '#8fc4f0', '#6fdc8c', '#c9a0ff'] : ['#f4f4f4', '#e8e8ec', '#dcdce4'];
    for (let i = 0; i < 18; i++) circ(x, p.x + p.w / 2 - 40 + (i * 29) % 80, p.y + 70 + ((i * 13) % 40) - (i % 3) * 8, 9, C[i % C.length]);
    box(x, p.x + 20, p.y + 116, p.w - 40, p.h - 116, '#e0588a', 10); box(x, p.x + p.w / 2 - 24, p.y + 150, 48, 40, '#a83a6a', 8);
    const k = (A.t * 1.2) % 1; circ(x, p.x + p.w / 2, p.y + 154 + k * 40, 7, C[Math.floor(A.t * 1.2) % C.length]);
    box(x, p.x + 30, p.y + p.h - 30, p.w - 60, 20, '#c84a7a', 6);
  },
  leverpanel(x, p, A) {
    const on = A.has('sugarOn'), ok = A.has('solved:p4');
    box(x, p.x, p.y, p.w, p.h, '#5a4a6a', 6);
    for (let i = 0; i < 5; i++) { const X = p.x + 14 + i * (p.w - 28) / 4, up = ok ? [0, 1, 1, 0, 1][i] : [1, 0, 1, 1, 0][i];
      circ(x, X, p.y + 14, 6, on ? (ok && up ? '#ffd27a' : '#8a7aa8') : '#3a3048'); box(x, X - 3, p.y + 28, 6, p.h - 40, '#2a2038', 3); circ(x, X, up ? p.y + 32 : p.y + p.h - 16, 7, on ? '#e0588a' : '#7a6a8a'); }
  },
  factoryphoto(x, p) {
    x.fillStyle = '#f8e0ec'; x.fillRect(p.x, p.y, p.w, p.h);
    box(x, p.x + 10, p.y + 10, p.w - 20, p.h - 20, '#5a4a6a', 4);
    [0, 1, 1, 0, 1].forEach((v, i) => { const X = p.x + 22 + i * (p.w - 44) / 4; circ(x, X, p.y + 24, 6, v ? '#ffd27a' : '#3a3048'); if (v) { x.globalAlpha = 0.3; circ(x, X, p.y + 24, 11, '#ffe7a8'); x.globalAlpha = 1; } line(x, X, p.y + 36, X, p.y + p.h - 18, '#2a2038', 4); });
  },
  tanks(x, p, A) {
    const t = (X, lab, c) => { box(x, X, p.y + 10, 70, 100, c, 14); box(x, X + 10, p.y + 30, 50, 22, '#fff', 4); text(x, lab, X + 35, p.y + 41, { s: 13, c: '#5a4a6a' }); line(x, X + 35, p.y + 110, X + 35, p.y + p.h - 10, '#a8a0b8', 8); };
    t(p.x + 10, A.has('solved:p3') ? '설탕' : '소금', '#f4f0f8'); t(p.x + 100, A.has('solved:p3') ? '소금' : '설탕', '#e8eef8');
    [p.x + 45, p.x + 135].forEach((X) => { circ(x, X, p.y + 128, 10, A.has('valveFree') ? '#6fdc8c' : '#e0588a'); line(x, X - 10, p.y + 128, X + 10, p.y + 128, '#fff', 3); });
  },
  pipesdeco(x, p, A) { const c = A.has('solved:p3') ? '#ff9fc0' : '#a8a0b8'; line(x, p.x, p.y + 130, p.x + p.w - 20, p.y + 130, c, 10); line(x, p.x + p.w - 20, p.y + 130, p.x + p.w - 20, p.y + 10, c, 10); line(x, p.x + 30, p.y + 60, p.x + p.w - 20, p.y + 60, '#a8a0b8', 8); for (let i = 0; i < 3; i++) circ(x, p.x + 30 + i * 40, p.y + 130, 8, '#8a80a0'); },
  cakeplates(x, p, A) {
    const done = A.has('solved:p1'), cols = ['#ff9fc0', '#ffd27a', '#8fc4f0', '#6fdc8c'];
    for (let i = 0; i < 3; i++) { const X = p.x + 20 + i * (p.w - 40) / 2; x.fillStyle = '#f4f4f8'; x.beginPath(); x.ellipse(X, p.y + p.h - 8, 40, 8, 0, 0, 7); x.fill(); }
    const X = done ? p.x + p.w - 20 : p.x + 20;
    for (let k = 0; k < 4; k++) { const w = 70 - k * 14; box(x, X - w / 2, p.y + p.h - 26 - k * 18, w, 18, cols[3 - k], 6); }
    emoji(x, '🍓', X, p.y + p.h - 26 - 4 * 18 + 4, 14);
    if (done && !A.has('got:wrench')) emoji(x, '🔧', p.x + 20, p.y + p.h - 18, 18);
  },
  trashcan(x, p, A) { box(x, p.x + 3, p.y + 8, p.w - 6, p.h - 8, '#8a9aaa', 6); box(x, p.x, p.y + 2, p.w, 8, '#aab8c8', 3); emoji(x, '🍬', p.x + p.w / 2 + 6, p.y, 12); },
  candybox(x, p, A) {
    box(x, p.x, p.y, p.w, p.h, '#f8c8d8', 6); const Z = CASE.c7.puzzles.p2.p, cw = (p.w - 12) / 4, ch = (p.h - 12) / 4, ok = A.has('solved:p2');
    for (let i = 0; i < 16; i++) { const X = p.x + 6 + (i % 4) * cw, Y = p.y + 6 + ((i / 4) | 0) * ch; box(x, X + 1, Y + 1, cw - 2, ch - 2, '#fff4f8', 3); const v = ok ? Z.sol[i] : Z.given[i]; if (v !== undefined) emoji(x, Z.sym[v], X + cw / 2, Y + ch / 2, ch * 0.7); }
  },
  // ───── 사건 8: 눈 덮인 산장 ─────
  pendantbox(x, p) { box(x, p.x, p.y, p.w, p.h, '#5a2a3a', 5); box(x, p.x + 6, p.y + 5, p.w - 12, p.h - 10, '#8a3a4a', 4); x.fillStyle = 'rgba(230,245,255,.85)'; x.beginPath(); x.arc(p.x + p.w / 2, p.y + p.h / 2, 9, 0.6, Math.PI * 2 - 0.6); x.fill(); for (let i = 0; i < 6; i++) circ(x, p.x + p.w + 8 + i * 10, p.y - 4 - i * 9, 2.4 - i * 0.2, 'rgba(230,245,255,.75)'); },
  piano(x, p, A) {
    box(x, p.x, p.y, p.w, p.h, '#3a2a28', 6); box(x, p.x + 6, p.y + 6, p.w - 12, p.h * 0.4, '#4a3634', 4);
    box(x, p.x + 6, p.y + p.h * 0.48, p.w - 12, 20, '#fbf8ff', 2); for (let i = 1; i < 14; i++) line(x, p.x + 6 + i * (p.w - 12) / 14, p.y + p.h * 0.48, p.x + 6 + i * (p.w - 12) / 14, p.y + p.h * 0.48 + 20, '#c8c0d0', 1);
    for (let i = 0; i < 13; i++) if (i % 7 !== 2 && i % 7 !== 6) box(x, p.x + 6 + (i + 0.65) * (p.w - 12) / 14, p.y + p.h * 0.48, 6, 12, '#1a1418', 1);
    box(x, p.x + 20, p.y + p.h - 28, p.w - 40, 18, A.has('solved:p3') ? '#2a1a18' : '#4a3634', 3);
  },
  lullaby(x, p) {
    x.fillStyle = '#fffbea'; x.fillRect(p.x, p.y, p.w, p.h);
    for (let i = 0; i < 5; i++) line(x, p.x + 6, p.y + 14 + i * 6, p.x + p.w - 6, p.y + 14 + i * 6, '#b8b0c0', 1);
    [4, 2, 2, 3, 1, 1].forEach((n, i) => { const X = p.x + 14 + i * (p.w - 24) / 5, Y = p.y + 44 - n * 3; circ(x, X, Y, 3, '#3a3050'); line(x, X + 3, Y, X + 3, Y - 12, '#3a3050', 1.2); });
    text(x, '솔 미 미 · 파 레 레', p.x + p.w / 2, p.y + p.h - 12, { s: 10, c: '#5a4c8a' });
  },
  wolfchart(x, p) {
    box(x, p.x, p.y, p.w, p.h, '#141a3a', 10); const Z = CASE.c8.puzzles.p2.p, sx = p.w / 320, sy = p.h / 300;
    const P0 = (i) => [p.x + Z.pts[i][0] * sx, p.y + Z.pts[i][1] * sy];
    for (const [i, j] of Z.a) { const [a, b] = P0(i), [c, d] = P0(j); line(x, a, b, c, d, '#ffd27a', 2.5); }
    Z.pts.forEach((_, i) => { const [a, b] = P0(i), on = Z.a.some((e) => e.includes(i)); circ(x, a, b, on ? 6 : 4, on ? '#fff8d0' : 'rgba(255,255,255,.35)'); });
    x.globalAlpha = 0.18; emoji(x, '🐺', p.x + p.w * 0.47, p.y + p.h * 0.5, 120); x.globalAlpha = 1;
  },
  creek(x, p, A) { const g = x.createLinearGradient(0, p.y, 0, p.y + p.h); g.addColorStop(0, '#b8d8f0'); g.addColorStop(1, '#8ab8e0'); x.fillStyle = g; x.fillRect(p.x, p.y + 10, p.w, p.h - 20); for (let i = 0; i < 6; i++) line(x, p.x + 20 + i * 60, p.y + 20 + (i % 2) * 14, p.x + 50 + i * 60, p.y + 24 + (i % 2) * 14, 'rgba(255,255,255,.7)', 2); emoji(x, '🛖', p.x + p.w - 40, p.y - 6, 28); if (!A.has('solved:p1')) { emoji(x, '🦉', p.x + 40, p.y + 4, 18); emoji(x, '🐭', p.x + 62, p.y + 8, 14); emoji(x, '🌰', p.x + 80, p.y + 8, 12); } },
  sled(x, p, A) { box(x, p.x + 6, p.y + 6, p.w - 12, 14, '#a8603a', 4); line(x, p.x, p.y + p.h - 6, p.x + p.w, p.y + p.h - 6, '#6a4030', 4); line(x, p.x + 20, p.y + 20, p.x + 20, p.y + p.h - 6, '#6a4030', 3); line(x, p.x + p.w - 20, p.y + 20, p.x + p.w - 20, p.y + p.h - 6, '#6a4030', 3); if (A.has('sledReady')) { x.strokeStyle = '#d8b878'; x.lineWidth = 3; x.beginPath(); x.moveTo(p.x + p.w - 6, p.y + 12); x.quadraticCurveTo(p.x + p.w + 20, p.y, p.x + p.w + 30, p.y + 20); x.stroke(); } else line(x, p.x + p.w - 6, p.y + 12, p.x + p.w + 6, p.y + 18, '#d8b878', 3); },
  snowtracks(x, p) {
    const row = (y, e, a) => { x.globalAlpha = a; for (let i = 0; i < 7; i++) { x.fillStyle = '#7a8aa8'; x.beginPath(); x.ellipse(p.x + 30 + i * 24, y + (i % 2) * 6, 4, 6, 0, 0, 7); x.fill(); } x.globalAlpha = 1; emoji(x, e, p.x + 12, y + 3, 12); };
    row(p.y + 8, '🐰', 0.15); row(p.y + 28, '🦌', 0.4); row(p.y + 48, '🦊', 0.95);
  },
  // ───── 사건 9: 거울 저택 ─────
  halfportrait(x, p, A) {
    const Z = CASE.c9.puzzles.p1.p, c = Math.min(p.w / Z.w, p.h / Z.h), x0 = p.x + (p.w - Z.w * c) / 2, y0 = p.y + (p.h - Z.h * c) / 2, hw = Z.w / 2, done = A.has('solved:p1');
    x.fillStyle = '#f4ead0'; x.fillRect(p.x, p.y, p.w, p.h);
    Z.left.forEach((row, y) => [...row].forEach((ch, xx) => { if (ch === '1') box(x, x0 + xx * c + 1, y0 + y * c + 1, c - 2, c - 2, Z.col, 2); if (done && ch === '1') box(x, x0 + (Z.w - 1 - xx) * c + 1, y0 + y * c + 1, c - 2, c - 2, '#8fc4f0', 2); }));
    if (!done) for (const i of Z.given || []) box(x, x0 + (hw + (i % hw)) * c + 1, y0 + ((i / hw) | 0) * c + 1, c - 2, c - 2, '#8fc4f0', 2);
    line(x, x0 + hw * c, p.y + 4, x0 + hw * c, p.y + p.h - 4, 'rgba(90,70,50,.3)', 1);
  },
  stainedglass(x, p) {
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2, r = Math.min(p.w, p.h) / 2 - 4; circ(x, cx, cy, r + 4, '#2a2048');
    ['#e84a4a', '#f49a3a', '#4ac86a', '#4a7ae8'].forEach((c, i) => { const W = (2 * r) / 4; x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); x.fillStyle = c; x.fillRect(cx - r + i * W + 1, cy - r, W - 2, 2 * r); x.restore(); });
    ring(x, cx, cy, r, '#c9a0ff', 4);
  },
  mirrorfloor(x, p, A) {
    box(x, p.x, p.y, p.w / 2 - 4, p.h, '#c8c4e8', 6); const g = x.createLinearGradient(p.x + p.w / 2, p.y, p.x + p.w, p.y + p.h); g.addColorStop(0, '#d8ecfa'); g.addColorStop(1, '#a8c8e8'); x.fillStyle = g; rr(x, p.x + p.w / 2 + 4, p.y, p.w / 2 - 4, p.h, 6); x.fill();
    for (let i = 1; i < 6; i++) { line(x, p.x + i * (p.w / 2 - 4) / 6, p.y, p.x + i * (p.w / 2 - 4) / 6, p.y + p.h, 'rgba(90,80,140,.2)', 1); line(x, p.x + p.w / 2 + 4 + i * (p.w / 2 - 4) / 6, p.y, p.x + p.w / 2 + 4 + i * (p.w / 2 - 4) / 6, p.y + p.h, 'rgba(90,80,140,.2)', 1); }
    box(x, p.x + p.w / 2 - 14, p.y - 30, 28, A.has('solved:p2') ? 12 : 40, '#e0d8f0', 4);
    if (!A.has('got:pendant') && !A.has('pendantSet')) emoji(x, '🌙', p.x + p.w / 2, p.y - 36, 20);
  },
  desk(x, p) { box(x, p.x, p.y + 20, p.w, 14, '#7a5a8a', 4); line(x, p.x + 10, p.y + 34, p.x + 10, p.y + p.h, '#5a3a6a', 5); line(x, p.x + p.w - 10, p.y + 34, p.x + p.w - 10, p.y + p.h, '#5a3a6a', 5); box(x, p.x + 24, p.y + 4, 56, 18, '#f4eedc', 2); line(x, p.x + 52, p.y + 4, p.x + 52, p.y + 22, '#c8b8a0', 1); emoji(x, '🪶', p.x + 90, p.y + 10, 14); }
});

// 퍼즐 그림 (밀기·돌리기·지도·좌표)
import { addArt } from './art.js';
addArt({
  sunflowercat(x, w, h) {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8fc4f0'); g.addColorStop(1, '#f8e0a0'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#6aa85a'; x.fillRect(0, h * 0.75, w, h * 0.25);
    line(x, w * 0.3, h * 0.35, w * 0.3, h * 0.8, '#4a8a3a', 6);
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; x.fillStyle = '#ffd23a'; x.beginPath(); x.ellipse(w * 0.3 + Math.cos(a) * w * 0.11, h * 0.3 + Math.sin(a) * w * 0.11, w * 0.07, w * 0.035, a, 0, 7); x.fill(); }
    circ(x, w * 0.3, h * 0.3, w * 0.08, '#7a4a2a');
    circ(x, w * 0.68, h * 0.62, w * 0.17, '#f4a050'); x.fillStyle = '#f4a050'; x.beginPath(); x.moveTo(w * 0.54, h * 0.52); x.lineTo(w * 0.57, h * 0.36); x.lineTo(w * 0.63, h * 0.47); x.fill(); x.beginPath(); x.moveTo(w * 0.82, h * 0.52); x.lineTo(w * 0.79, h * 0.36); x.lineTo(w * 0.73, h * 0.47); x.fill();
    circ(x, w * 0.62, h * 0.6, w * 0.02, '#3a2a2a'); circ(x, w * 0.74, h * 0.6, w * 0.02, '#3a2a2a'); circ(x, w * 0.68, h * 0.66, w * 0.015, '#e0588a');
    circ(x, w * 0.86, h * 0.12, w * 0.06, '#fff4b0');
    text(x, '1', w * 0.1, h * 0.1, { s: w * 0.06, c: 'rgba(0,0,0,.35)' });
  },
  glasscat(x, w, h) {
    x.fillStyle = '#2a2050'; x.fillRect(0, 0, w, h);
    const C = ['#ff9fc0', '#ffd27a', '#8fc4f0', '#c9a0ff', '#6fdc8c', '#ffb07a'];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { x.fillStyle = C[(i * 2 + j * 3) % 6]; x.globalAlpha = 0.45; x.fillRect(i * w / 6 + 2, j * h / 6 + 2, w / 6 - 4, h / 6 - 4); }
    x.globalAlpha = 1;
    circ(x, w * 0.5, h * 0.58, w * 0.24, '#3a3060'); x.fillStyle = '#3a3060'; x.beginPath(); x.moveTo(w * 0.3, h * 0.45); x.lineTo(w * 0.32, h * 0.2); x.lineTo(w * 0.45, h * 0.37); x.fill(); x.beginPath(); x.moveTo(w * 0.7, h * 0.45); x.lineTo(w * 0.68, h * 0.2); x.lineTo(w * 0.55, h * 0.37); x.fill();
    circ(x, w * 0.41, h * 0.55, w * 0.045, '#ffd27a'); circ(x, w * 0.59, h * 0.55, w * 0.045, '#ffd27a');
    x.fillStyle = '#ffe7a8'; x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? w * 0.035 : w * 0.08; x.lineTo(w * 0.5 + Math.cos(a) * r, h * 0.14 + Math.sin(a) * r); } x.fill();
    line(x, w * 0.5, h * 0.82, w * 0.5, h * 0.95, '#c9a0ff', 4);
  },
  stationmap(x, w, h) {
    x.fillStyle = '#f4ecd0'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { const y = h * (0.18 + i * 0.2); line(x, w * 0.1, y, w * 0.9, y, '#8a7a6a', 4); box(x, w * 0.12, y - 12, 28, 18, '#5a8ac8', 4); text(x, String(i + 1), w * 0.12 + 14, y - 3, { s: 12, c: '#fff' }); }
    emoji(x, '🚂', w * 0.4, h * 0.18 - 10, 22);
    emoji(x, '🪑', w * 0.82, h * 0.58 - 12, 22); emoji(x, '🌰', w * 0.88, h * 0.58 - 22, 14);
    line(x, w * 0.5, h * 0.05, w * 0.5, h * 0.95, 'rgba(90,70,50,.35)', 2);
    text(x, '↑', w * 0.5, h * 0.96, { s: 12, c: '#8a7a6a' });
  },
  luggage(x, w, h) {
    const L = [['🧳', '📦', '🎁', '🧳', '📦'], ['📦', '🧳', '📦', '🎒', '🎁'], ['🎒', '📦', '🧳', '📦', '🧳'], ['🧳', '🧺', '📦', '🎁', '🧺']], cw = w / 5, ch = h / 4;
    x.fillStyle = '#5a4030'; x.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let xx = 0; xx < 5; xx++) { box(x, xx * cw + 3, y * ch + 3, cw - 6, ch - 6, '#3a2a20', 4); emoji(x, L[y][xx], xx * cw + cw / 2, y * ch + ch / 2, Math.min(cw, ch) * 0.55); }
  }
});
