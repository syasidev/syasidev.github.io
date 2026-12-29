// 코코의 방탈출 추리: 퍼즐 화면 (그리기 + 누를 곳). 폭 320 논리 크기
// V[type] = { h(p) 높이, ctl(s, p) → [{a, x, y, w, h}], draw(x, s, p, t), btns: [[행동, 글]], keys: {키: 행동} }
import { rr } from '../../../assets/kemo/char.js';
import { beam, pipeOpen, pipeFlow, gearSpin, pieceCells, TRACKS, P } from './puzzles.js';
import { text, emoji, shade } from './draw.js';

export const PW = 320;
const box = (x, X, Y, W, H, c, r = 8) => { x.fillStyle = c; rr(x, X, Y, W, H, r); x.fill(); };
const strokeBox = (x, X, Y, W, H, c, r = 8, w = 2) => { x.strokeStyle = c; x.lineWidth = w; rr(x, X, Y, W, H, r); x.stroke(); };
const circ = (x, X, Y, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(X, Y, r, 0, Math.PI * 2); x.fill(); };
const line = (x, a, b, c, d, col, w = 2) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };
const PANEL = '#2a2147', PANEL2 = '#352a58', LINE = '#5a4c8a', TXT = '#f3efff', MUTED = '#b3a8d4', GOLD = '#ffd27a', PINK = '#ff9fc0';
const isColor = (v) => typeof v === 'string' && v[0] === '#';
function sym(x, v, X, Y, s) { // 기호 하나 그리기: 색, 그림 글자, 글자
  if (isColor(v)) { circ(x, X, Y, s * 0.42, v); x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineWidth = 1.5; x.beginPath(); x.arc(X, Y, s * 0.42, 0, 7); x.stroke(); }
  else if (/\p{Extended_Pictographic}/u.test(v)) emoji(x, v, X, Y + 1, s * 0.7);
  else text(x, v, X, Y + 1, { s: s * 0.62, c: TXT, w: 800 });
}
const grid = (n, w, top, gap = 4) => { const c = (PW - 20 - gap * (n - 1)) / n; return { c, at: (i) => 10 + i * (c + gap), top }; };
const V = {};
export default V;

// 다이얼
V.dial = {
  h: () => 200,
  ctl(s, p) { const n = p.w.length, w = Math.min(64, (PW - 20) / n - 8), x0 = (PW - n * (w + 8) + 8) / 2; return p.w.flatMap((_, i) => [{ a: 'u' + i, x: x0 + i * (w + 8), y: 10, w, h: 50 }, { a: 'd' + i, x: x0 + i * (w + 8), y: 140, w, h: 50 }]); },
  draw(x, s, p) {
    const n = p.w.length, w = Math.min(64, (PW - 20) / n - 8), x0 = (PW - n * (w + 8) + 8) / 2;
    box(x, x0 - 10, 52, n * (w + 8) + 12, 96, '#5a5470', 14);
    for (let i = 0; i < n; i++) {
      const X = x0 + i * (w + 8), L = p.w[i].length;
      text(x, '▲', X + w / 2, 35, { s: 20, c: MUTED }); text(x, '▼', X + w / 2, 165, { s: 20, c: MUTED });
      box(x, X, 60, w, 80, '#eae6f4', 8);
      const g = x.createLinearGradient(0, 60, 0, 140); g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(0.3, 'rgba(0,0,0,0)'); g.addColorStop(0.7, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)');
      const prev = p.w[i][(s.v[i] + L - 1) % L], next = p.w[i][(s.v[i] + 1) % L];
      x.globalAlpha = 0.35; symDark(x, prev, X + w / 2, 72, 22); symDark(x, next, X + w / 2, 128, 22); x.globalAlpha = 1;
      symDark(x, p.w[i][s.v[i]], X + w / 2, 100, 40);
      x.fillStyle = g; rr(x, X, 60, w, 80, 8); x.fill();
    }
  },
  btns: [['ok', '🔓 열어 보기']]
};
function symDark(x, v, X, Y, s) { if (isColor(v) || /\p{Extended_Pictographic}/u.test(v)) sym(x, v, X, Y, s); else text(x, v, X, Y + 1, { s: s * 0.7, c: '#2a2040', w: 800 }); }

// 순서대로 누르기
V.seq = {
  h: (p) => (p.keys.length > 6 ? 230 : 200),
  ctl(s, p) {
    const n = p.keys.length;
    if (p.kind === 'piano') { const w = (PW - 20) / n; return p.keys.map((k, i) => ({ a: 'k' + k.id, x: 10 + i * w, y: 70, w: w - 2, h: 150 })); }
    const per = n > 4 ? Math.ceil(n / 2) : n, w = Math.min(80, (PW - 20) / per - 10);
    return p.keys.map((k, i) => { const r = Math.floor(i / per), c = i % per, rowN = Math.min(per, n - r * per), x0 = (PW - rowN * (w + 10) + 10) / 2; return { a: 'k' + k.id, x: x0 + c * (w + 10), y: 70 + r * (w + 14), w, h: w }; });
  },
  draw(x, s, p, t, ui) {
    const n = p.a.length;
    for (let i = 0; i < n; i++) circ(x, PW / 2 + (i - (n - 1) / 2) * 22, 30, 7, i < s.in.length ? GOLD : '#4a3f6e');
    for (const c of V.seq.ctl(s, p)) {
      const k = p.keys.find((q) => 'k' + q.id === c.a), lit = ui.flash && ui.flash.a === c.a && t - ui.flash.t < 0.25;
      if (p.kind === 'piano') { box(x, c.x, c.y, c.w, c.h, lit ? '#ffe7a8' : '#fbf8ff', 6); text(x, k.l, c.x + c.w / 2, c.y + c.h - 18, { s: 14, c: '#5a4c8a' }); continue; }
      if (p.kind === 'bell') { x.save(); x.translate(c.x + c.w / 2, c.y + 8); x.rotate(lit ? Math.sin(t * 40) * 0.2 : 0); x.fillStyle = lit ? '#fff0b0' : k.c || GOLD; x.beginPath(); x.moveTo(-c.w * 0.3, 0); x.quadraticCurveTo(-c.w * 0.3, c.h * 0.7, -c.w * 0.45, c.h * 0.78); x.lineTo(c.w * 0.45, c.h * 0.78); x.quadraticCurveTo(c.w * 0.3, c.h * 0.7, c.w * 0.3, 0); x.fill(); circ(x, 0, c.h * 0.85, 6, '#8a6a3a'); x.restore(); if (k.l) text(x, k.l, c.x + c.w / 2, c.y + c.h * 0.45, { s: 14, c: '#5a4030' }); continue; }
      if (p.kind === 'knock') { box(x, c.x, c.y, c.w, c.h, lit ? '#c9a27a' : '#9a7050', 12); text(x, k.l, c.x + c.w / 2, c.y + c.h / 2, { s: 26, c: '#fff' }); continue; }
      box(x, c.x, c.y, c.w, c.h, lit ? '#fff' : k.c || PANEL2, c.w / 2); strokeBox(x, c.x, c.y, c.w, c.h, 'rgba(0,0,0,.3)', c.w / 2, 3);
      if (k.l) text(x, k.l, c.x + c.w / 2, c.y + c.h / 2, { s: 18, c: '#2a2040' });
    }
  },
  btns: []
};

// 밀기 퍼즐
V.slide = {
  h: () => 320,
  ctl(s, p) { const g = grid(p.n, 0, 10, 3); return s.t.map((_, i) => ({ a: 't' + i, x: g.at(i % p.n), y: 10 + ((i / p.n) | 0) * (g.c + 3), w: g.c, h: g.c })); },
  draw(x, s, p, t, ui) {
    const g = grid(p.n, 0, 10, 3), pic = ui.pic(p.pic, PW - 20);
    box(x, 6, 6, PW - 12, PW - 12, '#1a1430', 8);
    s.t.forEach((v, i) => {
      if (v === p.n * p.n - 1 && !P.slide.done(s, p)) return;
      const X = g.at(i % p.n), Y = 10 + ((i / p.n) | 0) * (g.c + 3), sz = (PW - 20) / p.n;
      x.save(); rr(x, X, Y, g.c, g.c, 6); x.clip();
      x.drawImage(pic, (v % p.n) * sz, ((v / p.n) | 0) * sz, sz, sz, X, Y, g.c, g.c); x.restore();
      strokeBox(x, X, Y, g.c, g.c, 'rgba(255,255,255,.25)', 6);
    });
  }
};

// 거울
const mCell = (p) => Math.min(44, (PW - 20) / p.w), mX = (p) => (PW - p.w * mCell(p)) / 2;
V.mirror = {
  h: (p) => p.h * mCell(p) + 20,
  ctl(s, p) { const c = mCell(p), x0 = mX(p); return p.m.map(([a, b], i) => ({ a: 'm' + i, x: x0 + a * c, y: 10 + b * c, w: c, h: c })); },
  draw(x, s, p, t) {
    const c = mCell(p), x0 = mX(p), y0 = 10, C = (a, b) => [x0 + a * c + c / 2, y0 + b * c + c / 2];
    box(x, x0 - 4, y0 - 4, p.w * c + 8, p.h * c + 8, '#141026', 6);
    for (let a = 0; a < p.w; a++) for (let b = 0; b < p.h; b++) strokeBox(x, x0 + a * c + 1, y0 + b * c + 1, c - 2, c - 2, '#2e2650', 4, 1);
    for (const [a, b] of p.wall || []) box(x, x0 + a * c + 2, y0 + b * c + 2, c - 4, c - 4, '#5a4c6a', 4);
    const r = beam(p, s.r);
    x.strokeStyle = r.hit ? '#fff4a0' : '#ff7b8a'; x.lineWidth = 4; x.shadowColor = x.strokeStyle; x.shadowBlur = 10; x.beginPath();
    r.path.forEach(([a, b], i) => { const [X, Y] = C(a, b); i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); x.shadowBlur = 0;
    const [sx, sy] = C(p.src[0], p.src[1]); circ(x, sx, sy, c * 0.32, '#ffd27a'); emoji(x, p.srcE || '🔦', sx, sy, c * 0.5);
    const [gx, gy] = C(p.goal[0], p.goal[1]); circ(x, gx, gy, c * 0.4, r.hit ? '#fff4a0' : '#6a5a9a'); emoji(x, p.goalE || '💎', gx, gy, c * 0.5);
    const drawM = ([a, b], k, fixed) => { const [X, Y] = C(a, b), d = c * 0.36; x.lineCap = 'round'; line(x, X - d, k ? Y - d : Y + d, X + d, k ? Y + d : Y - d, fixed ? '#8a96b8' : '#cfe8ff', 6); line(x, X - d, k ? Y - d : Y + d, X + d, k ? Y + d : Y - d, fixed ? '#5a6688' : '#7aa8e8', 2); };
    p.m.forEach((m, i) => { box(x, x0 + m[0] * c + 3, y0 + m[1] * c + 3, c - 6, c - 6, 'rgba(143,196,240,.12)', 6); drawM(m, s.r[i], false); });
    for (const m of p.fix || []) drawM(m, m[2], true);
  }
};

// 저울
V.scale = {
  h: () => 250,
  ctl(s, p) { const n = p.w.length, w = 62, x0 = (PW - n * (w + 10) + 10) / 2; return p.w.map((_, i) => ({ a: 't' + i, x: x0 + i * (w + 10), y: 180, w, h: 60 })); },
  draw(x, s, p, t, ui) {
    const d = ui.weighed ? P.scale.diff(s, p) : 0, tilt = Math.max(-0.3, Math.min(0.3, d * 0.05)), cx = PW / 2;
    box(x, cx - 6, 40, 12, 110, '#c9a24a', 3); box(x, cx - 50, 146, 100, 12, '#a8823a', 5);
    x.save(); x.translate(cx, 44); x.rotate(-tilt);
    line(x, -130, 0, 130, 0, '#c9a24a', 7);
    const pan = (sd) => { line(x, sd * 110, 0, sd * 110 - 30, 60, '#8a7a5a', 1.5); line(x, sd * 110, 0, sd * 110 + 30, 60, '#8a7a5a', 1.5); box(x, sd * 110 - 42, 60, 84, 9, '#e0c070', 4); };
    pan(-1); pan(1);
    x.restore();
    const panY = (sd) => 44 + 60 + Math.sin(-tilt) * sd * 110;
    emoji(x, p.objE || '📦', cx - 110 - (s.pos.filter((v) => v === 1).length ? 18 : 0), panY(-1) - 14, 30);
    let L = 0, R = 0;
    p.w.forEach((w, i) => { if (s.pos[i] === 1) { weight(x, cx - 110 + 12 + L * 22, panY(-1) - 12, w); L++; } if (s.pos[i] === 2) { weight(x, cx + 110 - 30 + R * 22, panY(1) - 12, w); R++; } });
    circ(x, cx, 44, 7, GOLD);
    if (ui.weighed) text(x, d === 0 ? '⚖️ 딱 맞다!' : d > 0 ? '왼쪽이 무겁다' : '오른쪽이 무겁다', cx, 168, { s: 13, c: d === 0 ? '#8ff0a8' : '#ffb0b8' });
    for (const c of V.scale.ctl(s, p)) { const i = +c.a.slice(1); box(x, c.x, c.y, c.w, c.h, s.pos[i] ? '#3a3060' : PANEL2, 10); weight(x, c.x + c.w / 2 - 10, c.y + 12, p.w[i]); text(x, ['받침', '왼쪽', '오른쪽'][s.pos[i]], c.x + c.w / 2, c.y + c.h - 10, { s: 11, c: MUTED }); }
  },
  btns: [['ok', '⚖️ 달아 보기']]
};
function weight(x, X, Y, w) { box(x, X, Y + 4, 20, 18, '#6a7080', 4); box(x, X + 6, Y, 8, 6, '#6a7080', 2); text(x, String(w), X + 10, Y + 14, { s: 11, c: '#fff' }); }

// 시계
V.clock = {
  h: () => 290,
  ctl: () => [{ a: 'h-', x: 14, y: 236, w: 66, h: 44 }, { a: 'h+', x: 86, y: 236, w: 66, h: 44 }, { a: 'm-', x: 168, y: 236, w: 66, h: 44 }, { a: 'm+', x: 240, y: 236, w: 66, h: 44 }],
  draw(x, s, p) {
    const cx = PW / 2, cy = 112, r = 100;
    circ(x, cx, cy, r + 8, p.c || '#8a5a3c'); circ(x, cx, cy, r, '#fffaf0');
    for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; text(x, p.roman ? ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][i - 1] : String(i), cx + Math.sin(a) * r * 0.8, cy - Math.cos(a) * r * 0.8, { s: 16, c: '#5a4030' }); }
    const ma = s.m / 60 * Math.PI * 2, ha = ((s.h % 12) + s.m / 60) / 12 * Math.PI * 2;
    line(x, cx, cy, cx + Math.sin(ha) * r * 0.5, cy - Math.cos(ha) * r * 0.5, '#3a2418', 7);
    line(x, cx, cy, cx + Math.sin(ma) * r * 0.75, cy - Math.cos(ma) * r * 0.75, '#e0588a', 4);
    circ(x, cx, cy, 6, '#3a2418');
    [['시 −', '#3a2418'], ['시 +', '#3a2418'], ['분 −', '#e0588a'], ['분 +', '#e0588a']].forEach(([l, c], i) => { const k = V.clock.ctl()[i]; box(x, k.x, k.y, k.w, k.h, PANEL2, 10); circ(x, k.x + 12, k.y + k.h / 2, 4, c === '#3a2418' ? '#c9a27a' : PINK); text(x, l, k.x + k.w / 2 + 6, k.y + k.h / 2, { s: 14, c: TXT }); });
  },
  btns: [['ok', '🕰️ 맞추기']]
};

// 관 잇기
const pCell = (p) => Math.min(56, (PW - 20) / p.w);
V.pipe = {
  h: (p) => p.h * pCell(p) + 20,
  ctl(s, p) { const c = pCell(p), x0 = (PW - p.w * c) / 2; return p.t.map((_, i) => ({ a: 'r' + i, x: x0 + (i % p.w) * c, y: 10 + ((i / p.w) | 0) * c, w: c, h: c })); },
  draw(x, s, p) {
    const c = pCell(p), x0 = (PW - p.w * c) / 2, on = pipeFlow(p, s.r), col = p.col || '#ff9fc0';
    box(x, x0 - 4, 6, p.w * c + 8, p.h * c + 8, '#141026', 8);
    p.t.forEach(([sh], i) => {
      const X = x0 + (i % p.w) * c, Y = 10 + ((i / p.w) | 0) * c, cx = X + c / 2, cy = Y + c / 2;
      box(x, X + 2, Y + 2, c - 4, c - 4, p.t[i][2] ? '#3a2a40' : '#2a2147', 6);
      if (sh === '.') return;
      const o = pipeOpen(sh, s.r[i]), lit = on.has(i);
      for (let d = 0; d < 4; d++) if (o[d]) { const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][d]; line(x, cx, cy, cx + dx * c / 2, cy + dy * c / 2, lit ? col : '#6a5c8a', c * 0.26); }
      circ(x, cx, cy, c * 0.15, lit ? col : '#6a5c8a');
    });
    const ed = (X, Y, d) => [X + [0, 1, 0, -1][d] * c * 0.5, Y + [-1, 0, 1, 0][d] * c * 0.5];
    const [sx, sy] = ed(x0 + p.src[0] * c + c / 2, 10 + p.src[1] * c + c / 2, p.src[2]); emoji(x, p.srcE || '⚡', sx + [0, 10, 0, -10][p.src[2]], sy + [-10, 0, 10, 0][p.src[2]], 18);
    for (const [a, b, d] of p.sinks) { const [X, Y] = ed(x0 + a * c + c / 2, 10 + b * c + c / 2, d); emoji(x, p.sinkE || '💡', X + [0, 10, 0, -10][d], Y + [-10, 0, 10, 0][d], 18); }
  }
};

// 불 켜기
V.lights = {
  h: () => 300,
  ctl(s, p) { const g = grid(p.n, 0, 10, 8); return s.on.map((_, i) => ({ a: 'p' + i, x: g.at(i % p.n), y: 10 + ((i / p.n) | 0) * (g.c + 8) * 0.92, w: g.c, h: g.c * 0.85 })); },
  draw(x, s, p, t) {
    for (const c of V.lights.ctl(s, p)) {
      const on = s.on[+c.a.slice(1)];
      if (on) { const g = x.createRadialGradient(c.x + c.w / 2, c.y + c.h / 2, 4, c.x + c.w / 2, c.y + c.h / 2, c.w * 0.7); g.addColorStop(0, 'rgba(255,230,150,.6)'); g.addColorStop(1, 'rgba(255,230,150,0)'); x.fillStyle = g; x.fillRect(c.x - 10, c.y - 10, c.w + 20, c.h + 20); }
      box(x, c.x + 6, c.y + 6, c.w - 12, c.h - 12, on ? '#ffe7a8' : '#3a3058', 12);
      emoji(x, p.e || '🕯️', c.x + c.w / 2, c.y + c.h / 2, c.w * 0.4);
      if (!on) { x.fillStyle = 'rgba(20,14,40,.55)'; rr(x, c.x + 6, c.y + 6, c.w - 12, c.h - 12, 12); x.fill(); }
    }
  },
  btns: [['x', '↺ 처음부터']]
};

// 고리
V.rings = {
  h: () => 300,
  ctl(s, p) { const n = p.rings.length; return p.rings.flatMap((_, i) => { const r = 128 - i * (100 / n), y = 150 - r + 4; return [{ a: 'l' + i, x: 6, y: 236 - i * 40 + 0, w: 60, h: 34 }, { a: 'r' + i, x: PW - 66, y: 236 - i * 40, w: 60, h: 34 }]; }); },
  draw(x, s, p, t) {
    const cx = PW / 2, cy = 140, n = p.rings.length;
    for (let i = 0; i < n; i++) {
      const R = 128 - i * (100 / n), r2 = R - 100 / n + 4, L = p.rings[i].length;
      circ(x, cx, cy, R, ['#6a4a2a', '#8a6a3a', '#aa8a4a', '#c9a86a'][i % 4]); circ(x, cx, cy, r2, '#2a2040');
      for (let k = 0; k < L; k++) { const a = (k - s.o[i]) / L * Math.PI * 2, rr2 = (R + r2) / 2; sym(x, p.rings[i][k], cx + Math.sin(a) * rr2, cy - Math.cos(a) * rr2, Math.min(28, 100 / n)); }
    }
    circ(x, cx, cy, 18, GOLD); x.fillStyle = PINK; x.beginPath(); x.moveTo(cx - 9, 4); x.lineTo(cx + 9, 4); x.lineTo(cx, 16); x.fill();
    for (const c of V.rings.ctl(s, p)) { box(x, c.x, c.y, c.w, c.h, PANEL2, 10); text(x, (c.a[0] === 'l' ? '⟲ ' : '⟳ ') + (+c.a.slice(1) + 1), c.x + c.w / 2, c.y + c.h / 2, { s: 14, c: TXT }); }
  },
  btns: [['ok', '✓ 맞춰 보기']]
};

// 순서 맞추기
V.order = {
  h: (p) => (p.items.length > 5 ? 230 : 170),
  ctl(s, p) { const n = p.items.length, per = n > 5 ? Math.ceil(n / 2) : n, w = (PW - 20) / per; return s.o.map((_, i) => ({ a: 's' + i, x: 10 + (i % per) * w, y: 10 + Math.floor(i / per) * 110, w: w - 6, h: 100 })); },
  draw(x, s, p, t, ui) {
    for (const c of V.order.ctl(s, p)) {
      const i = +c.a.slice(1), id = s.o[i], it = p.look[id];
      box(x, c.x, c.y, c.w, c.h, s.sel === i ? '#5a3a6a' : it.c || PANEL2, 8); if (s.sel === i) strokeBox(x, c.x, c.y, c.w, c.h, PINK, 8, 3);
      if (it.e) emoji(x, it.e, c.x + c.w / 2, c.y + 36, Math.min(34, c.w * 0.6));
      if (it.l) text(x, it.l, c.x + c.w / 2, c.y + c.h - 20, { s: Math.min(15, c.w * 0.3), c: it.tc || '#fff', stroke: 'rgba(0,0,0,.35)', lw: 2 });
      text(x, String(i + 1), c.x + 10, c.y + 10, { s: 10, c: MUTED });
    }
  }
};

// 지도 조각
V.map = {
  h: () => 320,
  ctl(s, p) { const g = grid(p.n, 0, 10, 4); return s.p.map((_, i) => ({ a: 's' + i, x: g.at(i % p.n), y: 10 + ((i / p.n) | 0) * (g.c + 4), w: g.c, h: g.c })); },
  draw(x, s, p, t, ui) {
    const g = grid(p.n, 0, 10, 4), pic = ui.pic(p.pic, PW - 20), sz = (PW - 20) / p.n;
    s.p.forEach((v, i) => {
      const X = g.at(i % p.n), Y = 10 + ((i / p.n) | 0) * (g.c + 4);
      x.save(); rr(x, X, Y, g.c, g.c, 4); x.clip(); x.translate(X + g.c / 2, Y + g.c / 2); x.rotate(s.r[v] * Math.PI / 2);
      x.drawImage(pic, (v % p.n) * sz, ((v / p.n) | 0) * sz, sz, sz, -g.c / 2, -g.c / 2, g.c, g.c); x.restore();
      strokeBox(x, X, Y, g.c, g.c, s.sel === i ? PINK : 'rgba(0,0,0,.25)', 4, s.sel === i ? 4 : 2);
    });
  }
};

// 그림자
V.shadow = {
  h: () => 300,
  ctl(s, p) { const n = p.pieces.length, w = (PW - 20) / n; return p.pieces.flatMap((_, i) => [{ a: 'r' + i, x: 10 + i * w, y: 230, w: w / 2 - 4, h: 50 }, { a: 'f' + i, x: 10 + i * w + w / 2, y: 230, w: w / 2 - 4, h: 50 }]); },
  draw(x, s, p, t) {
    const n = p.pieces.length, w = (PW - 20) / n, cs = Math.min(14, w / 6.5);
    box(x, 10, 8, PW - 20, 104, '#f4e6c8', 8); text(x, '그림자 막', PW / 2, 18, { s: 10, c: '#8a6a4a' });
    p.pieces.forEach((id, i) => {
      const draw = (g, X, Y, col) => g.forEach((row, yy) => row.forEach((v, xx) => { if (v) { x.fillStyle = col; x.fillRect(X + xx * cs, Y + yy * cs, cs + 0.5, cs + 0.5); } }));
      const X = 10 + i * w + (w - cs * 5) / 2;
      draw(pieceCells(id, p.a[i]), X, 30, '#3a2a28');
      draw(pieceCells(id, s.v[i]), X, 132, ['#ff9fc0', '#8fc4f0', '#ffd27a', '#6fdc8c'][i % 4]);
    });
    text(x, '▲ 막의 그림자처럼 오린 그림을 돌리고 뒤집자', PW / 2, 212, { s: 11, c: MUTED });
    for (const c of V.shadow.ctl(s, p)) { box(x, c.x, c.y, c.w, c.h, PANEL2, 10); text(x, c.a[0] === 'r' ? '⟳' : '⇋', c.x + c.w / 2, c.y + c.h / 2, { s: 22, c: TXT }); }
  }
};

// 톱니바퀴
V.gears = {
  h: (p) => p.H || 280,
  ctl(s, p) { return p.pegs.map((q, i) => (p.fixed[i] != null ? null : { a: 'g' + i, x: q.x - 30, y: q.y - 30, w: 60, h: 60 })).filter(Boolean); },
  draw(x, s, p, t) {
    const r = gearSpin(p, s.g), ok = P.gears.done(s, p);
    box(x, 6, 6, PW - 12, (p.H || 280) - 12, '#3a3050', 10);
    p.pegs.forEach((q, i) => {
      const R = r.rad(i), sp = ok || r.spin[i] ? r.spin[i] : 0, jam = r.jam.some((j) => j.includes(i));
      circ(x, q.x, q.y, 5, '#8a7aa8');
      if (!R) { x.setLineDash([4, 4]); x.strokeStyle = '#6a5c8a'; x.lineWidth = 2; x.beginPath(); x.arc(q.x, q.y, 22, 0, 7); x.stroke(); x.setLineDash([]); return; }
      const ang = (ok || (r.spin[p.pegs.length - 1] && !r.jam.length) ? t : t * 0.5) * sp * (60 / R) * (jam ? 0 : 1) * (r.spin[i] ? 1 : 0);
      gear(x, q.x, q.y, R, ang, i === 0 ? '#e0588a' : i === p.pegs.length - 1 ? '#ffd27a' : jam ? '#ff7b8a' : '#b8c0d8');
    });
    const o = p.pegs[p.pegs.length - 1]; text(x, p.dir > 0 ? '⟳ 시계 방향으로' : '⟲ 시계 반대로', o.x, o.y + (p.fixed[p.pegs.length - 1] || 20) + 16, { s: 11, c: GOLD });
    text(x, '모터', p.pegs[0].x, p.pegs[0].y + p.fixed[0] + 14, { s: 11, c: PINK });
  },
  btns: []
};
function gear(x, X, Y, R, a, c) {
  const n = Math.max(6, Math.round(R / 4)); x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = c; x.beginPath();
  for (let k = 0; k < n * 2; k++) { const ang = k / (n * 2) * Math.PI * 2, rr2 = k % 2 ? R - 4 : R + 2; x.lineTo(Math.cos(ang) * rr2, Math.sin(ang) * rr2); }
  x.fill(); circ(x, 0, 0, R * 0.35, shade(c, -0.25)); circ(x, 0, 0, 4, '#2a2040'); x.restore();
}

// 주전자
V.jug = {
  h: () => 240,
  ctl(s, p) { const n = p.cap.length, w = (PW - 20) / n; return p.cap.map((_, i) => ({ a: 'j' + i, x: 10 + i * w, y: 10, w: w - 8, h: 220 })); },
  draw(x, s, p, t, ui) {
    const n = p.cap.length, mx = Math.max(...p.cap);
    p.cap.forEach((cap, i) => {
      const c = V.jug.ctl(s, p)[i], h = 150 * cap / mx, X = c.x + 12, W = c.w - 24, Y = 190 - h;
      if (ui.sel === i) box(x, c.x, c.y, c.w, c.h, '#3a2a58', 12);
      box(x, X, Y, W, h, 'rgba(255,255,255,.12)', 10); strokeBox(x, X, Y, W, h, '#cfc6e8', 10, 3);
      const f = h * s.v[i] / cap; if (f > 0) { x.save(); rr(x, X, Y, W, h, 10); x.clip(); x.fillStyle = p.liquid || '#fdfaf0'; x.fillRect(X, Y + h - f, W, f); x.restore(); }
      for (let k = 1; k < cap; k++) line(x, X + W - 10, Y + h - h * k / cap, X + W, Y + h - h * k / cap, '#8a7aa8', 1.5);
      text(x, s.v[i] + ' / ' + cap, c.x + c.w / 2, 208, { s: 15, c: TXT }); text(x, cap + '컵', c.x + c.w / 2, Y - 12, { s: 12, c: MUTED });
    });
    text(x, ui.sel >= 0 ? '어디에 부을까?' : '부을 그릇을 먼저 고르자', PW / 2, 232, { s: 12, c: GOLD });
  },
  btns: [['x', '↺ 처음부터']]
};

// 별자리
V.stars = {
  h: () => 300,
  ctl(s, p) { return p.pts.map(([a, b], i) => ({ a: 'p' + i, x: a - 20, y: b - 20, w: 40, h: 40 })); },
  draw(x, s, p, t) {
    box(x, 6, 6, PW - 12, 288, '#0e0a26', 14);
    for (let k = 0; k < 50; k++) circ(x, 10 + (k * 67) % (PW - 20), 10 + (k * 41) % 280, 0.8, 'rgba(255,255,255,.4)');
    for (const e of s.e) { const [i, j] = e.split('-').map(Number); line(x, p.pts[i][0], p.pts[i][1], p.pts[j][0], p.pts[j][1], '#8fc4f0', 3); }
    p.pts.forEach(([a, b], i) => { circ(x, a, b, s.sel === i ? 11 : 7, s.sel === i ? PINK : '#fff8d0'); circ(x, a, b, 3, '#fff'); });
  },
  btns: [['clear', '↺ 선 지우기']]
};

// 징검다리
const gCell = (p) => Math.min(52, (PW - 20) / p.g[0].length);
V.path = {
  h: (p) => p.g.length * gCell(p) + 20,
  ctl(s, p) { const c = gCell(p), x0 = (PW - p.g[0].length * c) / 2, r = []; for (const [a, dx, dy] of [['U', 0, -1], ['R', 1, 0], ['D', 0, 1], ['L', -1, 0]]) r.push({ a, x: x0 + (s.x + dx) * c, y: 10 + (s.y + dy) * c, w: c, h: c }); return r; },
  draw(x, s, p, t, ui) {
    const c = gCell(p), x0 = (PW - p.g[0].length * c) / 2;
    box(x, x0 - 4, 6, p.g[0].length * c + 8, p.g.length * c + 8, p.bg || '#2a4a6a', 8);
    p.g.forEach((row, y) => [...row].forEach((ch, xx) => {
      const X = x0 + xx * c, Y = 10 + y * c, goal = xx === p.goal[0] && y === p.goal[1], start = xx === p.start[0] && y === p.start[1];
      box(x, X + 3, Y + 3, c - 6, c - 6, goal ? '#6fdc8c' : start ? '#8a7aa8' : '#d8cfe8', 8);
      if (!goal && !start) sym(x, p.show ? p.show[ch] : ch, X + c / 2, Y + c / 2, c * 0.8);
      if (goal) emoji(x, p.goalE || '🚪', X + c / 2, Y + c / 2, c * 0.55);
    }));
    if (ui.fell && t - ui.fell.t < 0.6) { const [a, b] = ui.fell.at; box(x, x0 + a * c + 3, 10 + b * c + 3, c - 6, c - 6, 'rgba(255,90,110,.7)', 8); }
    emoji(x, '🦊', x0 + s.x * c + c / 2, 10 + s.y * c + c / 2, c * 0.6);
  },
  keys: { ArrowUp: 'U', ArrowRight: 'R', ArrowDown: 'D', ArrowLeft: 'L', w: 'U', d: 'R', s: 'D', a: 'L' }
};

// 4×4 채우기
V.latin = {
  h: () => 320,
  ctl(s, p) { const g = grid(p.n, 0, 10, 6); return s.v.map((_, i) => ({ a: 'c' + i, x: g.at(i % p.n), y: 10 + ((i / p.n) | 0) * (g.c + 6), w: g.c, h: g.c })); },
  draw(x, s, p) {
    box(x, 4, 4, PW - 8, PW - 8, '#8a5a3c', 12);
    for (const c of V.latin.ctl(s, p)) { const i = +c.a.slice(1), v = s.v[i], fixed = p.given[i] != null; box(x, c.x, c.y, c.w, c.h, fixed ? '#f4e6c8' : '#fff8ee', 10); if (v >= 0) emoji(x, p.sym[v], c.x + c.w / 2, c.y + c.h / 2, c.w * 0.55); if (fixed) strokeBox(x, c.x + 3, c.y + 3, c.w - 6, c.h - 6, '#c9a27a', 8, 2); }
  }
};

// 물감 섞기
const MIXC = [[230, 60, 70], [255, 214, 60], [60, 110, 230]];
export function mixColor(c) {
  const n = c[0] + c[1] + c[2]; if (!n) return '#ffffff';
  // 빛이 아니라 물감처럼: 파랑+노랑 = 초록, 빨강+파랑 = 보라
  const [r, y, b] = c.map((v) => v / n);
  const R = 255 * (r + y * 0.95) * (1 - b * 0.85), G = 255 * (y * 0.85 + b * 0.35) * (1 - r * 0.6) + 20, B = 255 * (b * 0.9 + r * 0.1) * (1 - y * 0.75);
  const k = Math.min(1, 0.55 + n * 0.1), hx = (v) => Math.round(255 - (255 - Math.max(0, Math.min(255, v))) * k).toString(16).padStart(2, '0');
  return '#' + hx(R) + hx(G) + hx(B);
}
V.mix = {
  h: () => 250,
  ctl: () => [0, 1, 2].map((i) => ({ a: 'c' + i, x: 22 + i * 98, y: 168, w: 80, h: 72 })),
  draw(x, s, p) {
    text(x, '목표', 70, 20, { s: 12, c: MUTED }); text(x, '내 물감', 230, 20, { s: 12, c: MUTED });
    circ(x, 70, 84, 52, '#3a3058'); if (p.hide) { circ(x, 70, 84, 46, '#4a4070'); text(x, '?', 70, 86, { s: 40, c: GOLD }); } else circ(x, 70, 84, 46, mixColor(p.a));
    circ(x, 230, 84, 52, '#3a3058'); circ(x, 230, 84, 46, mixColor(s.c));
    V.mix.ctl().forEach((c, i) => { box(x, c.x, c.y, c.w, c.h, PANEL2, 12); const [r, g, b] = MIXC[i]; circ(x, c.x + c.w / 2, c.y + 28, 16, `rgb(${r},${g},${b})`); text(x, '× ' + s.c[i], c.x + c.w / 2, c.y + c.h - 13, { s: 13, c: TXT }); });
  },
  btns: [['x', '↺ 비우기'], ['ok', '🎨 칠하기']]
};

// 레버
V.switches = {
  h: () => 200,
  ctl(s, p) { const w = (PW - 20) / p.n; return s.b.map((_, i) => ({ a: 't' + i, x: 10 + i * w + 4, y: 20, w: w - 8, h: 170 })); },
  draw(x, s, p) {
    for (const c of V.switches.ctl(s, p)) {
      const i = +c.a.slice(1), up = s.b[i], cx = c.x + c.w / 2;
      box(x, cx - 14, c.y + 30, 28, 110, '#3a3058', 10); box(x, cx - 4, c.y + 40, 8, 90, '#1a1430', 4);
      const ky = up ? c.y + 48 : c.y + 122; line(x, cx, c.y + 85, cx, ky, '#c9ccd6', 7); circ(x, cx, ky, 14, up ? '#6fdc8c' : '#ff7b8a');
      if (p.marks) sym(x, p.marks[i], cx, c.y + 10, 22);
    }
  },
  btns: [['ok', '⚙️ 당기기']]
};

// 구멍 카드
V.overlay = {
  h: (p) => p.g.length * 34 + 20,
  ctl: () => [],
  draw(x, s, p, t) {
    const c = 34, W = p.g[0].length, x0 = (PW - W * c) / 2, y0 = 10;
    box(x, x0 - 6, y0 - 4, W * c + 12, p.g.length * c + 8, '#fffaf0', 6);
    p.g.forEach((row, y) => [...row].forEach((ch, xx) => { if (ch === '*') emoji(x, '⭐', x0 + xx * c + c / 2, y0 + y * c + c / 2, 18); else text(x, ch, x0 + xx * c + c / 2, y0 + y * c + c / 2, { s: 17, c: '#5a4030', w: 700 }); }));
    // 카드
    const X = x0 + s.x * c, Y = y0 + s.y * c;
    x.save(); x.fillStyle = 'rgba(80,60,140,.9)'; x.beginPath(); x.rect(X, Y, p.cw * c, p.ch * c);
    for (const [hx, hy] of [...p.holes, p.star]) { x.moveTo(X + hx * c + c * 0.85, Y + hy * c + c / 2); x.arc(X + hx * c + c / 2, Y + hy * c + c / 2, c * 0.38, 0, Math.PI * 2, true); }
    x.fill('evenodd'); x.restore();
    const [sx, sy] = p.star; strokeBox(x, X + sx * c + 4, Y + sy * c + 4, c - 8, c - 8, GOLD, 12, 2);
    strokeBox(x, X, Y, p.cw * c, p.ch * c, '#c9b8ff', 4, 2);
  },
  keys: { ArrowUp: 'U', ArrowRight: 'R', ArrowDown: 'D', ArrowLeft: 'L', w: 'U', d: 'R', s: 'D', a: 'L' },
  pad: true
};

// 좌표
V.coord = {
  h: (p) => p.h * Math.min(40, (PW - 40) / p.w) + 40,
  ctl(s, p) { const c = Math.min(40, (PW - 40) / p.w), x0 = (PW - p.w * c) / 2 + 10, r = []; for (let i = 0; i < p.w * p.h; i++) r.push({ a: 'c' + i, x: x0 + (i % p.w) * c, y: 26 + ((i / p.w) | 0) * c, w: c, h: c }); return r; },
  draw(x, s, p, t, ui) {
    const c = Math.min(40, (PW - 40) / p.w), x0 = (PW - p.w * c) / 2 + 10;
    if (ui.pic) { const img = ui.pic(p.pic, p.w * c, p.h * c); x.drawImage(img, x0, 26, p.w * c, p.h * c); }
    for (let i = 0; i <= p.w; i++) line(x, x0 + i * c, 26, x0 + i * c, 26 + p.h * c, 'rgba(90,64,48,.35)', 1);
    for (let j = 0; j <= p.h; j++) line(x, x0, 26 + j * c, x0 + p.w * c, 26 + j * c, 'rgba(90,64,48,.35)', 1);
    for (let i = 0; i < p.w; i++) text(x, p.cols ? p.cols[i] : String.fromCharCode(65 + i), x0 + i * c + c / 2, 14, { s: 12, c: MUTED });
    for (let j = 0; j < p.h; j++) text(x, String(j + 1), x0 - 12, 26 + j * c + c / 2, { s: 12, c: MUTED });
    if (s.sel >= 0) strokeBox(x, x0 + (s.sel % p.w) * c + 2, 26 + ((s.sel / p.w) | 0) * c + 2, c - 4, c - 4, s.open ? '#6fdc8c' : '#ff7b8a', 6, 3);
  }
};

// 조각 돌리기
V.rotate = {
  h: () => 320,
  ctl(s, p) { const g = grid(p.n, 0, 10, 3); return s.r.map((_, i) => ({ a: 'r' + i, x: g.at(i % p.n), y: 10 + ((i / p.n) | 0) * (g.c + 3), w: g.c, h: g.c })); },
  draw(x, s, p, t, ui) {
    const g = grid(p.n, 0, 10, 3), pic = ui.pic(p.pic, PW - 20), sz = (PW - 20) / p.n;
    box(x, 6, 6, PW - 12, PW - 12, '#2a2030', 8);
    s.r.forEach((r, i) => {
      const X = g.at(i % p.n), Y = 10 + ((i / p.n) | 0) * (g.c + 3);
      x.save(); x.beginPath(); x.rect(X, Y, g.c, g.c); x.clip(); x.translate(X + g.c / 2, Y + g.c / 2); x.rotate(r * Math.PI / 2);
      x.drawImage(pic, (i % p.n) * sz, ((i / p.n) | 0) * sz, sz, sz, -g.c / 2, -g.c / 2, g.c, g.c); x.restore();
    });
    if (P.rotate.done(s, p)) { x.fillStyle = 'rgba(255,240,180,.2)'; x.fillRect(10, 10, PW - 20, PW - 20); }
  }
};

// 금고
V.safe = {
  h: () => 290,
  ctl: () => [{ a: 'L', x: 14, y: 236, w: 90, h: 46 }, { a: 'R', x: PW - 104, y: 236, w: 90, h: 46 }],
  draw(x, s, p, t) {
    const cx = PW / 2, cy = 116, R = 100;
    circ(x, cx, cy, R + 10, '#4a5268'); circ(x, cx, cy, R, '#c9ccd6');
    for (let i = 0; i < p.n; i++) { const a = (i - s.pos) / p.n * Math.PI * 2; line(x, cx + Math.sin(a) * R * 0.86, cy - Math.cos(a) * R * 0.86, cx + Math.sin(a) * R * 0.98, cy - Math.cos(a) * R * 0.98, '#3a4058', i % 5 ? 2 : 4); if (i % 5 === 0 || p.n <= 12) text(x, String(i), cx + Math.sin(a) * R * 0.7, cy - Math.cos(a) * R * 0.7, { s: 14, c: '#3a4058' }); }
    circ(x, cx, cy, 28, '#8a90a8'); circ(x, cx, cy, 12, '#5a6078');
    x.fillStyle = '#e0588a'; x.beginPath(); x.moveTo(cx - 8, cy - R - 16); x.lineTo(cx + 8, cy - R - 16); x.lineTo(cx, cy - R - 4); x.fill();
    text(x, String(s.pos), cx, cy, { s: 16, c: '#fff' });
    const e = [...s.e.map((q) => q[0])]; text(x, e.length ? '들어간 숫자: ' + e.join(' - ') : '', cx, 226, { s: 12, c: MUTED });
    box(x, 14, 236, 90, 46, PANEL2, 12); text(x, '⟲ 왼쪽', 59, 259, { s: 15, c: TXT });
    box(x, PW - 104, 236, 90, 46, PANEL2, 12); text(x, '오른쪽 ⟳', PW - 59, 259, { s: 15, c: TXT });
  },
  btns: [['x', '↺ 처음부터'], ['ok', '🔓 손잡이 당기기']],
  keys: { ArrowLeft: 'L', ArrowRight: 'R', a: 'L', d: 'R' }
};

// 강 건너기
V.river = {
  h: () => 290,
  ctl(s, p) { const n = p.who.length; return [...p.who.map((_, i) => ({ a: 'c' + i, x: s.at[i] ? PW - 82 : 12, y: 20 + i * 62, w: 70, h: 56 })), { a: 'c', x: PW / 2 - 50, y: 226, w: 100, h: 48 }]; },
  draw(x, s, p, t) {
    box(x, 0, 0, 96, 286, '#e8f0fa', 10); box(x, PW - 96, 0, 96, 286, '#e8f0fa', 10);
    const g = x.createLinearGradient(96, 0, PW - 96, 0); g.addColorStop(0, '#5a8ac8'); g.addColorStop(1, '#3a6aa8'); x.fillStyle = g; x.fillRect(96, 0, PW - 192, 286);
    for (let k = 0; k < 8; k++) line(x, 110 + (k * 23) % 100, 30 + k * 30, 130 + (k * 23) % 100, 30 + k * 30, 'rgba(255,255,255,.4)', 2);
    p.who.forEach((w, i) => { const c = V.river.ctl(s, p)[i]; box(x, c.x, c.y, c.w, c.h, 'rgba(255,255,255,.6)', 10); emoji(x, w.e, c.x + c.w / 2, c.y + c.h / 2, 30); });
    const bx = s.me ? PW - 150 : 100; box(x, bx, 120, 50, 26, '#a8763a', 8); emoji(x, '🦊', bx + 25, 112, 26);
    const c = V.river.ctl(s, p).at(-1); box(x, c.x, c.y, c.w, c.h, PANEL2, 12); text(x, '혼자 건너기', c.x + c.w / 2, c.y + c.h / 2, { s: 13, c: TXT });
    text(x, '태울 것을 누르면 함께 건너요', PW / 2, 210, { s: 11, c: '#fff' });
  }
};

// 하노이
V.hanoi = {
  h: () => 240,
  ctl: () => [0, 1, 2].map((i) => ({ a: 'p' + i, x: 10 + i * 102, y: 10, w: 96, h: 220 })),
  draw(x, s, p) {
    const cols = ['#ff9fc0', '#ffd27a', '#8fc4f0', '#6fdc8c', '#c9a0ff', '#ffb07a'];
    V.hanoi.ctl().forEach((c, i) => {
      if (s.sel === i) box(x, c.x, c.y, c.w, c.h, '#3a2a58', 12);
      box(x, c.x + 6, 206, c.w - 12, 12, '#c9a27a', 6); box(x, c.x + c.w / 2 - 3, 60, 6, 150, '#e8d8c0', 3);
      if (i === 2) emoji(x, '🍽️', c.x + c.w / 2, 226, 14);
      s.t[i].forEach((d, k) => { const w = 24 + d * 14, y = 192 - k * 24 - (s.sel === i && k === s.t[i].length - 1 ? 30 : 0); box(x, c.x + c.w / 2 - w / 2, y, w, 20, cols[d - 1], 8); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(c.x + c.w / 2 - w / 2 + 6, y + 3, w - 12, 3); });
    });
  },
  btns: [['x', '↺ 처음부터']]
};

// 거울 그림
V.symmetry = {
  h: (p) => p.h * Math.min(38, (PW - 30) / p.w) + 20,
  ctl(s, p) { const c = Math.min(38, (PW - 30) / p.w), x0 = (PW - p.w * c) / 2, hw = p.w / 2; return s.on.map((_, i) => ({ a: 't' + i, x: x0 + (hw + (i % hw)) * c, y: 10 + ((i / hw) | 0) * c, w: c, h: c })); },
  draw(x, s, p) {
    const c = Math.min(38, (PW - 30) / p.w), x0 = (PW - p.w * c) / 2, hw = p.w / 2;
    box(x, x0 - 4, 6, p.w * c + 8, p.h * c + 8, '#1a1430', 8);
    p.left.forEach((row, y) => [...row].forEach((ch, xx) => box(x, x0 + xx * c + 2, 10 + y * c + 2, c - 4, c - 4, ch === '1' ? (p.col || '#ff9fc0') : '#2e2650', 5)));
    s.on.forEach((v, i) => box(x, x0 + (hw + (i % hw)) * c + 2, 10 + ((i / hw) | 0) * c + 2, c - 4, c - 4, v ? '#8fc4f0' : '#3a3460', 5));
    line(x, x0 + hw * c, 4, x0 + hw * c, 16 + p.h * c, '#eef4ff', 3);
  },
  btns: [['x', '↺ 지우기']]
};

// 선로
V.track = {
  h: () => 300,
  ctl: (s, p) => [{ a: 't0', x: 130, y: 210, w: 60, h: 50 }, { a: 't1', x: 60, y: 140, w: 60, h: 50 }, { a: 't2', x: 200, y: 140, w: 60, h: 50 }, { a: 't3', x: 130, y: 70, w: 60, h: 50 }],
  draw(x, s, p, t) {
    const N = { 0: [160, 235], 1: [90, 165], 2: [230, 165], 3: [160, 95], P1: [40, 60], P2: [110, 22], P3: [210, 22], P4: [280, 60], S: [160, 290] };
    const R = TRACKS[p.map];
    const rail = (a, b, on) => { line(x, a[0], a[1], b[0], b[1], on ? '#ffd27a' : '#6a5c8a', on ? 7 : 5); };
    // 지금 길
    let at = 0; const route = new Set(['S-0']); for (let k = 0; k < 6; k++) { const n = R.next[at][s.b[at]]; route.add(at + '-' + n); if (typeof n === 'string') break; at = n; }
    rail(N.S, N[0], true);
    R.next.forEach((nx, i) => nx.forEach((n) => rail(N[i], N[n], route.has(i + '-' + n))));
    for (const k of ['P1', 'P2', 'P3', 'P4']) { const [a, b] = N[k]; box(x, a - 24, b - 14, 48, 28, '#3a3058', 8); text(x, k.slice(1) + '번', a, b, { s: 13, c: TXT }); }
    for (const c of V.track.ctl(s, p)) { const i = +c.a.slice(1), [a, b] = N[i]; circ(x, a, b, 18, s.b[i] ? '#e0588a' : '#5a8ac8'); text(x, s.b[i] ? '▶' : '◀', a, b, { s: 14, c: '#fff' }); }
    emoji(x, '🚂', N.S[0], N.S[1] - 6, 22);
  },
  btns: [['go', '🚂 출발!']]
};

// 거울 쌍둥이
V.twin = {
  h: (p) => p.L.length * Math.min(30, (PW - 30) / (p.L[0].length * 2)) + 20,
  ctl: () => [],
  draw(x, s, p, t) {
    const W = p.L[0].length, c = Math.min(30, (PW - 30) / (W * 2)), x0 = (PW - W * 2 * c - 10) / 2;
    const side = (g, X, who, col) => g.forEach((row, y) => [...row].forEach((ch, xx) => { box(x, X + xx * c + 1, 10 + y * c + 1, c - 2, c - 2, ch === '#' ? '#5a4c7a' : ch === 'G' ? '#6fdc8c' : col, 4); }));
    side(p.L, x0, 'k', '#e8e0f8'); side(p.R, x0 + W * c + 10, 'm', '#d8e8fa');
    line(x, x0 + W * c + 5, 6, x0 + W * c + 5, 14 + p.L.length * c, '#cfe0f4', 4);
    emoji(x, '🦊', x0 + s.a[0] * c + c / 2, 10 + s.a[1] * c + c / 2, c * 0.75);
    x.save(); x.globalAlpha = 0.8; x.translate(x0 + W * c + 10 + s.b[0] * c + c / 2, 10 + s.b[1] * c + c / 2); x.scale(-1, 1); emoji(x, '🦊', 0, 0, c * 0.75); x.restore();
  },
  keys: { ArrowUp: 'U', ArrowRight: 'R', ArrowDown: 'D', ArrowLeft: 'L', w: 'U', d: 'R', s: 'D', a: 'L' },
  pad: true
};
