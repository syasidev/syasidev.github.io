// 케모미미 방 탈출: 방 그리기 도구. 화면은 360×420 논리 크기, 벽은 y 0~310, 그 아래는 바닥
import { PALETTES, drawChibi, rr } from '../../../assets/kemo/char.js';
export const VW = 360, VH = 420, FLOOR = 310;
export const PAL = {
  miyu: PALETTES.cat, koko: PALETTES.fox, ru: PALETTES.wolf, bori: PALETTES.bear, toto: PALETTES.rabbit, kongi: PALETTES.dog, momo: PALETTES.hamster, poko: PALETTES.tanuki,
  nabi: { animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' },
  ari: { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' }
};
export const NAMES = { miyu: '미유', koko: '코코', ru: '루', bori: '보리', toto: '토토', kongi: '콩이', momo: '모모', poko: '포코', nabi: '나비', ari: '아리' };

export function kit(x) {
  const p = {
    x,
    box(a, b, w, h, c, r = 6) { rr(x, a, b, w, h, Math.min(r, w / 2, h / 2)); x.fillStyle = c; x.fill(); return p; },
    line(c, w, ...q) { x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) x.lineTo(q[i], q[i + 1]); x.stroke(); return p; },
    poly(c, ...q) { x.fillStyle = c; x.beginPath(); x.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) x.lineTo(q[i], q[i + 1]); x.closePath(); x.fill(); return p; },
    dot(a, b, r, c, ry) { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, r, ry || r, 0, 0, 7); x.fill(); return p; },
    ring(a, b, r, c, w = 3) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(a, b, r, 0, 7); x.stroke(); return p; },
    glow(a, b, r, c, k = .5) { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = k; x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); x.globalAlpha = 1; return p; },
    em(e, a, b, s = 24, rot = 0) { x.save(); x.translate(a, b); x.rotate(rot); x.font = `${s}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(e, 0, 0); x.restore(); return p; },
    txt(t, a, b, s = 14, c = '#fff', w = 700) { x.font = `${w} ${s}px "Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Malgun Gothic",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = c; x.fillText(t, a, b); return p; },
    // 벽과 바닥. pat: stripe·dot·brick·panel·star·tile
    room(wall, wall2, floor, floor2, pat = 'stripe') {
      const g = x.createLinearGradient(0, 0, 0, FLOOR); g.addColorStop(0, wall2); g.addColorStop(.45, wall); g.addColorStop(1, wall); x.fillStyle = g; x.fillRect(0, 0, VW, FLOOR);
      x.fillStyle = 'rgba(255,255,255,.05)';
      if (pat === 'stripe') for (let i = 0; i < 360; i += 36) x.fillRect(i, 0, 18, FLOOR);
      if (pat === 'dot') for (let i = 0; i < 12; i++) for (let j = 0; j < 10; j++) p.dot(i * 32 + (j % 2) * 16, j * 32 + 14, 3.5, 'rgba(255,255,255,.08)');
      if (pat === 'star') for (let i = 0; i < 34; i++) p.dot((i * 97) % 360, (i * 53) % 300, 1 + (i % 3) * .5, 'rgba(255,240,200,.35)');
      if (pat === 'tile') { x.strokeStyle = 'rgba(255,255,255,.09)'; x.lineWidth = 1.5; for (let i = 0; i <= 360; i += 30) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, FLOOR); x.stroke(); } for (let i = 10; i <= 310; i += 30) { x.beginPath(); x.moveTo(0, i); x.lineTo(360, i); x.stroke(); } }
      if (pat === 'brick') for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(${(i * 3 + j) % 4 ? '255,255,255,.045' : '0,0,0,.08'})`; x.fillRect(i * 44 - (j % 2) * 22, j * 20, 41, 17); }
      if (pat === 'panel') { x.fillStyle = 'rgba(0,0,0,.13)'; x.fillRect(0, 200, 360, 110); for (let i = 8; i < 360; i += 58) p.box(i, 212, 46, 82, 'rgba(255,255,255,.05)', 4); }
      p.box(0, FLOOR - 8, 360, 9, 'rgba(0,0,0,.25)', 0);
      const f = x.createLinearGradient(0, FLOOR, 0, VH); f.addColorStop(0, floor2); f.addColorStop(1, floor); x.fillStyle = f; x.fillRect(0, FLOOR, VW, VH - FLOOR);
      x.strokeStyle = 'rgba(0,0,0,.14)'; x.lineWidth = 2; for (let i = -6; i <= 6; i++) { x.beginPath(); x.moveTo(180 + i * 40, FLOOR); x.lineTo(180 + i * 78, VH); x.stroke(); }
      for (const j of [332, 366]) { x.beginPath(); x.moveTo(0, j); x.lineTo(360, j); x.stroke(); }
      return p;
    },
    shadow(a, b, r) { return p.dot(a, b, r, 'rgba(0,0,0,.25)', r * .16); },
    // 서랍장: rows×cols 칸, op = 열린 칸 번호들
    cab(a, b, w, h, c, rows = 1, cols = 1, op = []) {
      p.shadow(a + w / 2, b + h, w * .54); p.box(a, b, w, h, c, 5); p.box(a - 4, b - 6, w + 8, 9, 'rgba(255,255,255,.18)', 3); p.box(a - 4, b - 6, w + 8, 9, 'rgba(0,0,0,.12)', 3);
      const cw = (w - 8) / cols, ch = (h - 8) / rows;
      for (let i = 0; i < rows * cols; i++) {
        const u = a + 4 + (i % cols) * cw + 2, v = b + 4 + ((i / cols) | 0) * ch + 2, o = op.includes(i);
        p.box(u, v, cw - 4, ch - 4, o ? '#1b1226' : 'rgba(255,255,255,.13)', 4);
        if (o) p.box(u - 5, v + 3, 9, ch - 10, 'rgba(255,255,255,.22)', 2); else p.dot(rows >= cols ? u + cw / 2 - 2 : u + cw - 12, v + ch / 2 - 2, 3, '#ffd27a');
      }
      return p;
    },
    table(a, b, w, h, c) { p.shadow(a + w / 2, b + h, w * .52); p.box(a + 8, b + 8, 9, h - 8, c, 2).box(a + w - 17, b + 8, 9, h - 8, c, 2); p.box(a + 8, b + 8, 9, h - 8, 'rgba(0,0,0,.2)', 2).box(a + w - 17, b + 8, 9, h - 8, 'rgba(0,0,0,.2)', 2); return p.box(a, b, w, 12, c, 4).box(a, b, w, 4, 'rgba(255,255,255,.25)', 3); },
    shelf(a, b, w, c = '#7a5236') { p.box(a, b, w, 8, c, 2).box(a, b, w, 3, 'rgba(255,255,255,.2)', 2); p.poly('rgba(0,0,0,.3)', a + 12, b + 8, a + 20, b + 8, a + 12, b + 18).poly('rgba(0,0,0,.3)', a + w - 12, b + 8, a + w - 20, b + 8, a + w - 12, b + 18); return p; },
    door(a, b, w, h, c, open, inside = '#fff3c8') {
      p.box(a - 9, b - 9, w + 18, h + 9, 'rgba(0,0,0,.28)', 6).box(a - 6, b - 6, w + 12, h + 6, '#d9b98a', 5);
      if (open) { const g = x.createLinearGradient(a, b, a, b + h); g.addColorStop(0, inside); g.addColorStop(1, '#ffb3cf'); p.box(a, b, w, h, g, 2); p.poly(c, a, b, a + w * .22, b + 10, a + w * .22, b + h + 9, a, b + h); return p.glow(a + w / 2, b + h / 2, w, inside, .5); }
      p.box(a, b, w, h, c, 3);
      for (const [q, r] of [[.1, .06], [.54, .06], [.1, .54], [.54, .54]]) p.box(a + w * q, b + h * r, w * .36, h * .38, 'rgba(255,255,255,.12)', 4);
      return p.dot(a + w - 13, b + h * .5, 5, '#ffd27a').dot(a + w - 13, b + h * .5 + 1, 2, '#6a4a1a');
    },
    frame(a, b, w, h, c = '#d9a94a', f) { p.box(a + 3, b + 4, w, h, 'rgba(0,0,0,.25)', 4).box(a, b, w, h, c, 4).box(a + 6, b + 6, w - 12, h - 12, '#2b2147', 2); if (f) { x.save(); rr(x, a + 6, b + 6, w - 12, h - 12, 2); x.clip(); x.translate(a + 6, b + 6); f(w - 12, h - 12); x.restore(); } return p; },
    win(a, b, w, h, sky = '#1b2a5a', c = '#e9dcc4', t = 0) {
      p.box(a - 6, b - 6, w + 12, h + 12, c, 6); const g = x.createLinearGradient(0, b, 0, b + h); g.addColorStop(0, sky); g.addColorStop(1, '#5a4a8f'); p.box(a, b, w, h, g, 3);
      for (let i = 0; i < 9; i++) { x.globalAlpha = .5 + .5 * Math.sin(t * 2 + i); p.dot(a + 6 + (i * 37) % (w - 12), b + 6 + (i * 23) % (h * .7), 1.4, '#fff'); } x.globalAlpha = 1;
      return p.box(a + w / 2 - 2, b, 4, h, c, 0).box(a, b + h / 2 - 2, w, 4, c, 0).box(a - 10, b + h + 4, w + 20, 8, c, 3);
    },
    lamp(a, b, on, c = '#ffd27a') { p.box(a - 2, b - 40, 4, 40, '#8a7a60', 1).box(a - 13, b - 4, 26, 6, '#8a7a60', 3).poly(c, a - 20, b - 38, a + 20, b - 38, a + 11, b - 64, a - 11, b - 64); if (on) p.glow(a, b - 40, 80, '#ffe9a8', .5); return p; },
    plant(a, b, s = 1, pot = '#c9704a') { for (let i = -2; i <= 2; i++) { x.save(); x.translate(a, b - 24 * s); x.rotate(i * .42); p.dot(0, -20 * s, 7 * s, i % 2 ? '#4fae6e' : '#6fce88', 22 * s); x.restore(); } return p.poly(pot, a - 16 * s, b - 26 * s, a + 16 * s, b - 26 * s, a + 11 * s, b, a - 11 * s, b).box(a - 18 * s, b - 30 * s, 36 * s, 8 * s, pot, 3).box(a - 18 * s, b - 30 * s, 36 * s, 8 * s, 'rgba(255,255,255,.18)', 3); },
    rug(a, b, w, h, c, c2) { return p.dot(a, b, w / 2, c, h / 2).dot(a, b, w / 2 - 9, c2, h / 2 - 5).dot(a, b, w / 2 - 15, c, h / 2 - 8); },
    pad(a, b, s = 1, on) { return p.box(a - 13 * s, b - 16 * s, 26 * s, 32 * s, '#3a3358', 5).box(a - 9 * s, b - 12 * s, 18 * s, 8 * s, on ? '#6fdc8c' : '#ff7b8a', 2).dot(a - 5 * s, b + 2 * s, 2.4, '#d9cff5').dot(a + 5 * s, b + 2 * s, 2.4, '#d9cff5').dot(a - 5 * s, b + 9 * s, 2.4, '#d9cff5').dot(a + 5 * s, b + 9 * s, 2.4, '#d9cff5'); },
    note(a, b, r = 0, c = '#fff6df') { x.save(); x.translate(a, b); x.rotate(r); p.box(-11, -14, 22, 28, c, 2); x.fillStyle = 'rgba(90,60,90,.45)'; for (let i = 0; i < 4; i++) x.fillRect(-7, -9 + i * 5, i === 3 ? 8 : 14, 1.8); x.restore(); return p; },
    book(a, b, w, h, c) { return p.box(a, b, w, h, c, 2).box(a, b + h * .16, w, 3, 'rgba(255,255,255,.4)', 0).box(a, b + h * .78, w, 3, 'rgba(255,255,255,.4)', 0); },
    orb(a, b, t, r = 9) { p.glow(a, b, r * 3.4, '#ff9fd8', .55 + .25 * Math.sin(t * 3)); const g = x.createRadialGradient(a - r * .3, b - r * .4, 1, a, b, r); g.addColorStop(0, '#fff'); g.addColorStop(.45, '#ffb3dc'); g.addColorStop(1, '#b04a9a'); return p.dot(a, b, r, g); },
    pal(id, a, b, s, t, o = {}) { drawChibi(x, PAL[id], a, b, s, { t, ...o }); return p; },
    dark(lights, k = .86) { // 어둠. 빛 자리 [x, y, r]만 밝다
      if (!p._c) { p._c = document.createElement('canvas'); p._c.width = VW; p._c.height = VH; }
      const q = p._c.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, VW, VH); q.fillStyle = `rgba(8,5,20,${k})`; q.fillRect(0, 0, VW, VH); q.globalCompositeOperation = 'destination-out';
      for (const [a, b, r] of lights) { const g = q.createRadialGradient(a, b, r * .3, a, b, r); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(a - r, b - r, r * 2, r * 2); }
      x.drawImage(p._c, 0, 0); return p;
    }
  };
  return p;
}
