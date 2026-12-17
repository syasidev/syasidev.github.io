// 토토의 다른 그림 찾기: 코드로 그리는 장면과 물건 (논리 크기 400×300)
import { PW, PH } from './game.js';
import { drawChibi, PALETTES, rr } from '../../../assets/kemo/char.js';

function circ(x, cx, cy, r, f) { x.fillStyle = f; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); }
function ell(x, cx, cy, rx, ry, f, rot = 0) { x.fillStyle = f; x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); x.fill(); }
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return '#' + ((1 << 24) + (f(n >> 16) << 16) + (f((n >> 8) & 255) << 8) + f(n & 255)).toString(16).slice(1);
}

export function drawBackground(x, th, t) {
  const gy = th.ground * PH;
  let g = x.createLinearGradient(0, 0, 0, gy);
  g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
  x.fillStyle = g; x.fillRect(0, 0, PW, gy);
  if (th.sea) {
    const sy = gy - 70;
    g = x.createLinearGradient(0, sy, 0, gy); g.addColorStop(0, '#3aa0d8'); g.addColorStop(1, '#7ad0f0');
    x.fillStyle = g; x.fillRect(0, sy, PW, 72);
    x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) { x.beginPath(); for (let k = 0; k <= 20; k++) { const px = k * 20, py = sy + 12 + i * 15 + Math.sin(k + i) * 2; k ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
  }
  g = x.createLinearGradient(0, gy, 0, PH);
  g.addColorStop(0, th.land[0]); g.addColorStop(1, th.land[1]);
  x.fillStyle = g;
  x.beginPath(); x.moveTo(0, gy + 6);
  for (let k = 0; k <= 8; k++) x.quadraticCurveTo(k * 50 - 25, gy - 6 + (k % 2) * 10, k * 50, gy + 4);
  x.lineTo(PW, PH); x.lineTo(0, PH); x.fill();
  if (th.id === 'party') { // 벽지와 바닥
    x.fillStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 10; k++) x.fillRect(k * 44 + 8, 0, 14, gy);
    x.fillStyle = 'rgba(0,0,0,.08)'; for (let k = 0; k < 8; k++) x.fillRect(0, gy + 18 + k * 18, PW, 2);
  }
}

// 물건 하나 (o.x, o.y = 가운데)
export function drawObj(x, o, t = 0) {
  if (o.gone) return;
  x.save(); x.translate(o.x, o.y); x.scale(o.s * o.f, o.s);
  const c = o.c;
  switch (o.k) {
    case 'sun': circ(x, 0, 0, 30, 'rgba(255,210,122,.35)'); circ(x, 0, 0, 20, c); break;
    case 'moon': circ(x, 0, 0, 20, c); circ(x, 8, -5, 17, '#2a2050'); break;
    case 'tree':
      x.fillStyle = '#7a5232'; x.fillRect(-5, 4, 10, 30);
      circ(x, -14, -2, 16, shade(c, 0.85)); circ(x, 14, -2, 16, shade(c, 0.85)); circ(x, 0, -14, 20, c); circ(x, -6, -20, 7, shade(c, 1.2)); break;
    case 'pine':
      x.fillStyle = '#6a4a2e'; x.fillRect(-4, 18, 8, 14);
      for (let k = 0; k < 3; k++) { x.fillStyle = shade(c, 1 - k * 0.08); x.beginPath(); x.moveTo(0, -32 + k * 14); x.lineTo(-20 + k * -2, -6 + k * 12); x.lineTo(20 + k * 2, -6 + k * 12); x.fill(); }
      x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.moveTo(0, -32); x.lineTo(-7, -22); x.lineTo(7, -22); x.fill(); break;
    case 'flower':
      x.strokeStyle = '#3f8a4a'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, 2); x.lineTo(0, 14); x.stroke();
      for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5; circ(x, Math.cos(a) * 6, -4 + Math.sin(a) * 6, 5, c); }
      circ(x, 0, -4, 4, '#ffe680'); break;
    case 'mushroom':
      x.fillStyle = '#f6ecd8'; rr(x, -5, -2, 10, 14, 3); x.fill();
      x.fillStyle = c; x.beginPath(); x.arc(0, -1, 14, Math.PI, 0); x.fill();
      circ(x, -6, -7, 2.5, '#fff'); circ(x, 4, -9, 3, '#fff'); circ(x, 8, -3, 2, '#fff'); break;
    case 'carrot':
      x.fillStyle = '#4fae6a'; x.beginPath(); x.ellipse(-3, -12, 3, 8, -0.3, 0, Math.PI * 2); x.ellipse(3, -12, 3, 8, 0.4, 0, Math.PI * 2); x.fill();
      x.fillStyle = c; x.beginPath(); x.moveTo(-8, -5); x.quadraticCurveTo(0, -9, 8, -5); x.lineTo(2, 16); x.lineTo(-1, 16); x.fill();
      x.strokeStyle = shade(c, 0.75); x.lineWidth = 1.2; x.beginPath(); x.moveTo(-5, 2); x.lineTo(-1, 2); x.moveTo(2, 7); x.lineTo(5, 7); x.stroke(); break;
    case 'cloud': circ(x, -14, 4, 12, c); circ(x, 0, -4, 16, c); circ(x, 16, 4, 12, c); x.fillStyle = c; x.fillRect(-14, 4, 30, 12); break;
    case 'bird':
      ell(x, 0, 0, 11, 8, c); circ(x, 8, -5, 6, c); circ(x, 10, -6, 1.6, '#2a2140');
      x.fillStyle = '#ffb04a'; x.beginPath(); x.moveTo(13, -5); x.lineTo(19, -3); x.lineTo(13, -2); x.fill();
      x.fillStyle = shade(c, 0.8); x.beginPath(); x.moveTo(-4, -2); x.lineTo(-10, -12 + Math.sin(t * 8 + o.seed) * 3); x.lineTo(2, -3); x.fill(); break;
    case 'butterfly': {
      const w = 0.7 + 0.3 * Math.abs(Math.sin(t * 6 + o.seed));
      x.save(); x.scale(w, 1); ell(x, -7, -4, 7, 6, c); ell(x, 7, -4, 7, 6, c); ell(x, -5, 5, 5, 4, shade(c, 0.85)); ell(x, 5, 5, 5, 4, shade(c, 0.85)); x.restore();
      x.fillStyle = '#3a2d63'; rr(x, -1.5, -7, 3, 15, 1.5); x.fill(); break;
    }
    case 'house':
      x.fillStyle = '#f6ecd8'; x.fillRect(-24, -6, 48, 36);
      x.fillStyle = c; x.beginPath(); x.moveTo(-30, -4); x.lineTo(0, -30); x.lineTo(30, -4); x.fill();
      x.fillStyle = '#8a5a3a'; x.fillRect(-18, 10, 11, 20);
      x.fillStyle = '#9fd8ff'; x.fillRect(4, 4, 13, 11); x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.strokeRect(4, 4, 13, 11);
      x.fillStyle = shade(c, 0.7); x.fillRect(12, -24, 7, 12); break;
    case 'rock': ell(x, 0, 2, 15, 11, c); ell(x, -4, -2, 6, 3, shade(c, 1.2)); break;
    case 'apple': circ(x, 0, 1, 9, c); x.fillStyle = '#6b4a2e'; x.fillRect(-1, -11, 2, 5); ell(x, 4, -8, 4, 2, '#4fae6a', -0.4); circ(x, -3, -2, 2.5, 'rgba(255,255,255,.5)'); break;
    case 'balloon':
      x.strokeStyle = '#8a7aa8'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 14); x.quadraticCurveTo(4, 22, 0, 30); x.stroke();
      ell(x, 0, 0, 12, 15, c); circ(x, -4, -6, 3, 'rgba(255,255,255,.55)');
      x.fillStyle = c; x.beginPath(); x.moveTo(-3, 16); x.lineTo(3, 16); x.lineTo(0, 13); x.fill(); break;
    case 'fish':
      ell(x, 0, 0, 13, 8, c); x.fillStyle = c; x.beginPath(); x.moveTo(-10, 0); x.lineTo(-20, -8); x.lineTo(-20, 8); x.fill();
      circ(x, 6, -2, 2, '#2a2140'); x.strokeStyle = shade(c, 0.75); x.lineWidth = 1.2; x.beginPath(); x.arc(-2, 0, 5, -1, 1); x.stroke(); break;
    case 'shell':
      x.fillStyle = c; x.beginPath(); x.moveTo(0, 8); x.arc(0, 0, 11, Math.PI * 1.05, Math.PI * 1.95); x.closePath(); x.fill();
      x.strokeStyle = shade(c, 0.75); x.lineWidth = 1.2; for (let k = -2; k <= 2; k++) { x.beginPath(); x.moveTo(0, 8); x.lineTo(k * 4.5, -8); x.stroke(); } break;
    case 'starfish':
      x.fillStyle = c; x.beginPath();
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr2 = k % 2 ? 5 : 13; x.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
      x.fill(); circ(x, 0, -4, 1.5, 'rgba(255,255,255,.6)'); break;
    case 'boat':
      x.fillStyle = c; x.beginPath(); x.moveTo(-26, 4); x.lineTo(26, 4); x.lineTo(18, 16); x.lineTo(-18, 16); x.fill();
      x.fillStyle = '#7a5232'; x.fillRect(-1.5, -26, 3, 30);
      x.fillStyle = '#fff'; x.beginPath(); x.moveTo(2, -24); x.lineTo(20, 0); x.lineTo(2, 0); x.fill(); break;
    case 'umbrella':
      x.fillStyle = '#7a5232'; x.fillRect(-1.5, -10, 3, 36);
      x.fillStyle = c; x.beginPath(); x.arc(0, -8, 26, Math.PI, 0); x.fill();
      x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.moveTo(0, -8); x.arc(0, -8, 26, Math.PI * 1.4, Math.PI * 1.6); x.fill(); break;
    case 'star':
      x.fillStyle = c; x.beginPath();
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr2 = k % 2 ? 4 : 10; x.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
      x.fill(); break;
    case 'lamp':
      x.fillStyle = '#4a4a6a'; x.fillRect(-2, -8, 4, 32); x.fillRect(-7, 22, 14, 4);
      circ(x, 0, -14, 14, c + '55'); x.fillStyle = c; rr(x, -6, -20, 12, 12, 3); x.fill(); break;
    case 'snowman':
      circ(x, 0, 12, 15, '#fff'); circ(x, 0, -10, 11, '#fff');
      circ(x, -4, -12, 1.6, '#2a2140'); circ(x, 4, -12, 1.6, '#2a2140');
      x.fillStyle = '#ff8a3a'; x.beginPath(); x.moveTo(0, -9); x.lineTo(9, -7); x.lineTo(0, -6); x.fill();
      x.fillStyle = c; x.fillRect(-11, -2, 22, 5); x.fillRect(5, -2, 5, 12);
      circ(x, 0, 8, 1.8, '#2a2140'); circ(x, 0, 15, 1.8, '#2a2140'); break;
    case 'gift':
      x.fillStyle = c; x.fillRect(-12, -8, 24, 20); x.fillStyle = shade(c, 0.8); x.fillRect(-13, -11, 26, 6);
      x.fillStyle = '#fff4c0'; x.fillRect(-2, -11, 4, 23); ell(x, -5, -13, 5, 3, '#fff4c0', -0.4); ell(x, 5, -13, 5, 3, '#fff4c0', 0.4); break;
    case 'cake':
      x.fillStyle = '#f6e0c0'; rr(x, -16, -6, 32, 20, 4); x.fill();
      x.fillStyle = c; rr(x, -17, -10, 34, 8, 4); x.fill();
      for (let k = -1; k <= 1; k++) { x.fillStyle = '#7ac8ff'; x.fillRect(k * 8 - 1.5, -20, 3, 10); circ(x, k * 8, -22, 2.5, '#ffd27a'); }
      circ(x, -8, 4, 2.5, '#e8484f'); circ(x, 6, 2, 2.5, '#e8484f'); break;
    case 'cup':
      x.fillStyle = c; x.beginPath(); x.moveTo(-8, -8); x.lineTo(8, -8); x.lineTo(6, 10); x.lineTo(-6, 10); x.fill();
      x.strokeStyle = c; x.lineWidth = 2.5; x.beginPath(); x.arc(9, 0, 4, -1.4, 1.4); x.stroke();
      x.fillStyle = '#8a5a3a'; x.fillRect(-7, -8, 14, 3); break;
    case 'friend': {
      x.scale(o.f, 1); // 꼬마 그림은 flip 옵션으로 뒤집는다
      drawChibi(x, PALETTES[c], 0, 26, 58, { t: t + o.seed, happy: true, flip: o.f < 0, arms: o.seed % 3 === 0 ? 'up' : 'down' });
      break;
    }
  }
  x.restore();
}

export function drawScene(x, th, objs, t) {
  drawBackground(x, th, t);
  for (const o of objs) drawObj(x, o, t);
}
