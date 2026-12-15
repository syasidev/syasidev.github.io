// 케모미미 카드 모험: 코드로 그린 몬스터
import { rr } from '../../../assets/kemo/char.js';

function eyes(c, x, y, gap, r, col = '#1a1430', angry) {
  for (const s of [-1, 1]) {
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x + s * gap, y, r, 0, Math.PI * 2); c.fill();
    c.fillStyle = col; c.beginPath(); c.arc(x + s * gap, y + r * 0.15, r * 0.55, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x + s * gap - r * 0.2, y - r * 0.2, r * 0.2, 0, Math.PI * 2); c.fill();
    if (angry) { c.strokeStyle = '#1a1430'; c.lineWidth = r * 0.35; c.beginPath(); c.moveTo(x + s * gap - s * r * 1.1, y - r * 1.3); c.lineTo(x + s * gap + s * r * 0.6, y - r * 0.8); c.stroke(); }
  }
}
function mouth(c, x, y, w, open) {
  c.strokeStyle = '#1a1430'; c.lineWidth = Math.max(1.5, w * 0.18); c.lineCap = 'round';
  c.beginPath();
  if (open) { c.fillStyle = '#5a1f3a'; c.ellipse(x, y, w * 0.5, w * 0.35, 0, 0, Math.PI * 2); c.fill(); }
  else { c.arc(x, y - w * 0.2, w * 0.4, 0.2, Math.PI - 0.2); c.stroke(); }
}
function cheeks(c, x, y, gap, r) { c.fillStyle = 'rgba(255,120,160,.45)'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * gap, y, r, r * 0.6, 0, 0, Math.PI * 2); c.fill(); } }

// cx, by: 가운데 아래(발 위치), s: 크기(약 100이 기본)
export function drawMonster(c, E, cx, by, s, t = 0) {
  const [c1, c2] = E.c, k = s / 100, bob = Math.sin(t * 2.5) * 2 * k;
  c.save(); c.translate(cx, by); c.scale(k, k);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, 0, 40, 8, 0, 0, Math.PI * 2); c.fill();
  c.translate(0, bob);
  const angry = !!(E.elite || E.boss);
  switch (E.look) {
    case 'jelly': {
      const sq = 1 + Math.sin(t * 4) * 0.04;
      c.fillStyle = c1; c.beginPath(); c.moveTo(-42, 0); c.bezierCurveTo(-46, -70 * sq, 46, -70 * sq, 42, 0); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-16, -44, 9, 5, -0.5, 0, Math.PI * 2); c.fill();
      if (E.boss) { c.fillStyle = '#ffd27a'; c.beginPath(); c.moveTo(-18, -50); c.lineTo(-14, -66); c.lineTo(-6, -56); c.lineTo(0, -70); c.lineTo(6, -56); c.lineTo(14, -66); c.lineTo(18, -50); c.closePath(); c.fill(); }
      eyes(c, 0, -26, 13, 7, '#1a1430', angry); cheeks(c, 0, -16, 24, 6); mouth(c, 0, -10, 10);
      break;
    }
    case 'mush': {
      c.fillStyle = c2; rr(c, -16, -36, 32, 36, 10); c.fill();
      c.fillStyle = c1; c.beginPath(); c.ellipse(0, -40, 42, 28, 0, Math.PI, 0); c.lineTo(42, -36); c.quadraticCurveTo(0, -28, -42, -36); c.fill();
      c.fillStyle = '#fff6d8'; for (const [x, y, r] of [[-20, -52, 6], [8, -60, 7], [24, -46, 5]]) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
      eyes(c, 0, -20, 8, 4.5); mouth(c, 0, -9, 7);
      break;
    }
    case 'bat': {
      const f = Math.sin(t * 14) * 0.5; c.translate(0, -40);
      c.fillStyle = c2; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 10, -4); c.quadraticCurveTo(sd * 36, -26 - f * 16, sd * 50, -6 - f * 10); c.quadraticCurveTo(sd * 38, 0, sd * 42, 8); c.quadraticCurveTo(sd * 26, 4, sd * 10, 10); c.fill(); }
      c.fillStyle = c1; c.beginPath(); c.arc(0, 0, 18, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(-14, -8); c.lineTo(-10, -26); c.lineTo(-3, -14); c.moveTo(14, -8); c.lineTo(10, -26); c.lineTo(3, -14); c.fill();
      eyes(c, 0, -2, 7, 4.5, '#ff7b8a'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-4, 8); c.lineTo(-2, 13); c.lineTo(0, 8); c.moveTo(1, 8); c.lineTo(3, 13); c.lineTo(5, 8); c.fill();
      break;
    }
    case 'bush': {
      c.fillStyle = c2; for (const [x, y, r] of [[-26, -24, 22], [26, -24, 22], [0, -44, 26], [0, -20, 28]]) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = c1; for (const [x, y, r] of [[-20, -30, 16], [20, -30, 16], [0, -48, 18]]) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#e8e2f8'; for (let i = 0; i < 10; i++) { const a = -Math.PI + i * Math.PI / 9; c.beginPath(); c.moveTo(Math.cos(a) * 40, -30 + Math.sin(a) * 34); c.lineTo(Math.cos(a) * 50, -30 + Math.sin(a) * 44); c.lineTo(Math.cos(a + 0.1) * 40, -30 + Math.sin(a + 0.1) * 34); c.fill(); }
      eyes(c, 0, -28, 11, 6, '#1a1430', true); mouth(c, 0, -14, 9, true);
      break;
    }
    case 'ghost': {
      c.translate(0, -8 + Math.sin(t * 2) * 4); c.globalAlpha = 0.92;
      c.fillStyle = c1; c.beginPath(); c.moveTo(-32, 0); c.lineTo(-32, -40); c.arc(0, -40, 32, Math.PI, 0); c.lineTo(32, 0);
      for (let i = 0; i < 4; i++) c.quadraticCurveTo(24 - i * 16, 10, 16 - i * 16, 0);
      c.closePath(); c.fill(); c.globalAlpha = 1;
      c.fillStyle = c2; c.beginPath(); c.arc(-12, -44, 6, 0, Math.PI * 2); c.arc(12, -44, 6, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1a1430'; c.beginPath(); c.arc(-12, -44, 3.5, 0, Math.PI * 2); c.arc(12, -44, 3.5, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse(0, -28, 5, 7, 0, 0, Math.PI * 2); c.fill();
      cheeks(c, 0, -34, 20, 5);
      break;
    }
    case 'golem': {
      c.fillStyle = c2; rr(c, -46, -66, 18, 44, 8); c.fill(); rr(c, 28, -66, 18, 44, 8); c.fill();
      c.fillStyle = c1; rr(c, -32, -80, 64, 74, 14); c.fill();
      c.fillStyle = c2; rr(c, -26, -6, 20, 10, 4); c.fill(); rr(c, 6, -6, 20, 10, 4); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-20, -30); c.lineTo(-8, -40); c.lineTo(4, -34); c.stroke();
      c.fillStyle = E.c[1] === '#8fc4f0' ? '#fff' : '#ffd27a'; c.shadowColor = c.fillStyle; c.shadowBlur = 10;
      c.fillRect(-18, -62, 10, 6); c.fillRect(8, -62, 10, 6); c.shadowBlur = 0;
      if (E.c[1] === '#8fc4f0') { c.fillStyle = 'rgba(255,255,255,.5)'; for (const [x, y] of [[-30, -84], [0, -92], [26, -84]]) { c.beginPath(); c.moveTo(x - 6, y + 8); c.lineTo(x, y - 8); c.lineTo(x + 6, y + 8); c.fill(); } }
      break;
    }
    case 'witch': {
      c.fillStyle = c1; c.beginPath(); c.moveTo(-30, 0); c.quadraticCurveTo(-30, -44, 0, -46); c.quadraticCurveTo(30, -44, 30, 0); c.fill();
      c.fillStyle = '#ffe6d2'; c.beginPath(); c.arc(0, -52, 18, 0, Math.PI * 2); c.fill();
      c.fillStyle = c1; c.beginPath(); c.ellipse(0, -64, 32, 6, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(-18, -66); c.quadraticCurveTo(-2, -100, 20, -104); c.quadraticCurveTo(6, -88, 18, -66); c.fill();
      c.fillStyle = c2; c.fillRect(-18, -70, 36, 5);
      eyes(c, 0, -52, 7, 4.5, '#7a4ad0', true); mouth(c, 0, -43, 6);
      c.strokeStyle = '#8a6448'; c.lineWidth = 3; c.beginPath(); c.moveTo(28, -10); c.lineTo(40, -60); c.stroke();
      c.fillStyle = c2; c.beginPath(); c.arc(40, -62, 5 + Math.sin(t * 5), 0, Math.PI * 2); c.fill();
      break;
    }
    case 'skel': {
      c.fillStyle = c1;
      rr(c, -14, -48, 28, 34, 8); c.fill();
      c.strokeStyle = c2; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-10, -40 + i * 9); c.lineTo(10, -40 + i * 9); c.stroke(); }
      c.fillStyle = c1; rr(c, -12, -14, 8, 14, 3); c.fill(); rr(c, 4, -14, 8, 14, 3); c.fill();
      c.beginPath(); c.arc(0, -64, 20, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1a1430'; c.beginPath(); c.arc(-8, -66, 5.5, 0, Math.PI * 2); c.arc(8, -66, 5.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ff7b8a'; c.beginPath(); c.arc(-8, -66, 2, 0, Math.PI * 2); c.arc(8, -66, 2, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#9aa0c0'; c.fillRect(20, -70, 4, 46); c.fillRect(14, -30, 16, 4);
      c.fillStyle = '#6a6f90'; rr(c, -40, -50, 22, 30, 8); c.fill();
      break;
    }
    case 'spider': {
      c.strokeStyle = c1; c.lineWidth = 4; c.lineCap = 'round';
      for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { const ph = Math.sin(t * 8 + i) * 3; c.beginPath(); c.moveTo(sd * 12, -22); c.quadraticCurveTo(sd * (30 + i * 4), -46 + i * 8 + ph, sd * (40 + i * 2), -2); c.stroke(); }
      c.fillStyle = c1; c.beginPath(); c.ellipse(0, -28, 26, 22, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.15)'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(-14 + (i % 4) * 9, -40 + Math.floor(i / 4) * 8, 2, 0, Math.PI * 2); c.fill(); }
      eyes(c, -6, -26, 6, 4, c2); eyes(c, 6, -26, 6, 4, c2);
      break;
    }
    case 'flame': {
      const fl = Math.sin(t * 10) * 3;
      c.fillStyle = '#ff6b5a'; c.beginPath(); c.moveTo(-30, -6); c.quadraticCurveTo(-40, -50, -10, -70 + fl); c.quadraticCurveTo(-6, -50, 4, -86 - fl); c.quadraticCurveTo(20, -60, 18, -56); c.quadraticCurveTo(40, -50, 30, -6); c.closePath(); c.fill();
      c.fillStyle = c1; c.beginPath(); c.moveTo(-22, -6); c.quadraticCurveTo(-28, -40, -4, -56 + fl); c.quadraticCurveTo(10, -40, 16, -44); c.quadraticCurveTo(28, -30, 22, -6); c.closePath(); c.fill();
      c.fillStyle = c2; c.beginPath(); c.ellipse(0, -18, 14, 12, 0, 0, Math.PI * 2); c.fill();
      eyes(c, 0, -26, 8, 4.5); mouth(c, 0, -15, 6);
      break;
    }
    case 'fairy': {
      c.translate(0, -16 + Math.sin(t * 3) * 4);
      c.fillStyle = 'rgba(200,230,255,.6)'; for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(sd * 22, -46, 18, 26, sd * 0.4 + Math.sin(t * 12) * 0.1 * sd, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = c1; c.beginPath(); c.moveTo(-16, 0); c.lineTo(0, -34); c.lineTo(16, 0); c.closePath(); c.fill();
      c.fillStyle = '#ffe6d2'; c.beginPath(); c.arc(0, -44, 15, 0, Math.PI * 2); c.fill();
      c.fillStyle = c2; c.beginPath(); c.arc(0, -50, 15, Math.PI, 0); c.fill();
      for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-14 + i * 7, -54); c.lineTo(-11 + i * 7, -68); c.lineTo(-8 + i * 7, -54); c.fill(); }
      eyes(c, 0, -42, 6, 3.5, '#4f8fd6'); cheeks(c, 0, -36, 10, 3);
      break;
    }
    case 'knight': {
      c.fillStyle = c1; rr(c, -26, -56, 52, 50, 10); c.fill();
      c.fillStyle = '#6a6f90'; rr(c, -18, -8, 14, 8, 3); c.fill(); rr(c, 4, -8, 14, 8, 3); c.fill();
      c.fillStyle = c1; c.beginPath(); c.arc(0, -74, 22, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1a1430'; c.fillRect(-16, -78, 32, 6);
      c.fillStyle = '#ffd27a'; c.fillRect(-10, -77, 5, 4); c.fillRect(5, -77, 5, 4);
      c.fillStyle = c2; c.beginPath(); c.moveTo(0, -96); c.quadraticCurveTo(18, -110, 26, -92); c.quadraticCurveTo(12, -100, 0, -92); c.fill();
      c.fillStyle = '#8a8aa8'; rr(c, -48, -58, 28, 40, 10); c.fill(); c.fillStyle = c2; c.beginPath(); c.arc(-34, -38, 6, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#d8dcf0'; c.fillRect(30, -96, 5, 70);
      break;
    }
    case 'wolf': {
      c.fillStyle = c1;
      c.beginPath(); c.ellipse(0, -30, 46, 28, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse(-30, -56, 26, 22, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(-46, -66); c.lineTo(-40, -96); c.lineTo(-28, -72); c.moveTo(-24, -72); c.lineTo(-14, -96); c.lineTo(-8, -64); c.fill();
      c.beginPath(); c.moveTo(-52, -52); c.lineTo(-70, -46); c.lineTo(-52, -40); c.fill();
      c.beginPath(); c.moveTo(40, -36); c.quadraticCurveTo(70, -60 + Math.sin(t * 3) * 6, 62, -80); c.quadraticCurveTo(56, -50, 34, -24); c.fill();
      for (const x of [-30, -12, 14, 30]) { rr(c, x - 6, -12, 12, 14, 4); c.fill(); }
      c.fillStyle = c2; c.shadowColor = c2; c.shadowBlur = 12; c.beginPath(); c.ellipse(-40, -58, 5, 3, -0.3, 0, Math.PI * 2); c.ellipse(-22, -60, 5, 3, 0.3, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-58, -44); c.lineTo(-55, -38); c.lineTo(-52, -44); c.fill();
      break;
    }
    case 'star': {
      c.translate(0, -44 + Math.sin(t * 2) * 5); c.rotate(Math.sin(t) * 0.15);
      c.fillStyle = c1; c.shadowColor = c1; c.shadowBlur = 20; c.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 18 : 40; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath(); c.fill(); c.shadowBlur = 0;
      eyes(c, 0, -2, 9, 5, '#7a4ad0', true); mouth(c, 0, 9, 7);
      break;
    }
    case 'doll': {
      c.fillStyle = c1; rr(c, -24, -50, 48, 46, 12); c.fill();
      c.fillStyle = c2; c.fillRect(-24, -30, 48, 5);
      c.fillStyle = '#ffe6d2'; c.beginPath(); c.arc(0, -66, 20, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#c0406a'; c.beginPath(); c.arc(0, -72, 20, Math.PI, 0); c.fill();
      c.fillStyle = '#1a1430'; c.beginPath(); c.arc(-7, -64, 3.5, 0, Math.PI * 2); c.arc(7, -64, 3.5, 0, Math.PI * 2); c.fill();
      cheeks(c, 0, -57, 12, 4);
      c.save(); c.translate(30, -36); c.rotate(t * 3); c.fillStyle = '#ffd27a'; c.fillRect(-2, -12, 4, 24); c.fillRect(-12, -2, 24, 4); c.restore();
      c.fillStyle = '#8a5a32'; rr(c, -18, -6, 12, 8, 3); c.fill(); rr(c, 6, -6, 12, 8, 3); c.fill();
      break;
    }
    case 'cloud': {
      c.translate(0, -30 + Math.sin(t * 1.5) * 4);
      c.fillStyle = c1; for (const [x, y, r] of [[-34, 0, 24], [0, -14, 32], [34, 0, 24], [-14, 8, 22], [16, 8, 22]]) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(-8, -24, 14, 0, Math.PI * 2); c.fill();
      eyes(c, 0, -6, 13, 6, '#ffd27a', true); mouth(c, 0, 10, 10, true);
      if (Math.sin(t * 3) > 0.6) { c.strokeStyle = '#ffd27a'; c.lineWidth = 3; c.beginPath(); c.moveTo(-10, 30); c.lineTo(-2, 44); c.lineTo(-8, 46); c.lineTo(2, 62); c.stroke(); }
      break;
    }
    case 'tapir': {
      c.fillStyle = c1; c.beginPath(); c.ellipse(10, -40, 52, 34, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#f3efff'; c.beginPath(); c.ellipse(28, -40, 28, 32, 0, -Math.PI / 2, Math.PI / 2); c.fill();
      c.fillStyle = c1; c.beginPath(); c.ellipse(-38, -58, 26, 22, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(-60, -58); c.quadraticCurveTo(-84, -50, -78, -30 + Math.sin(t * 2) * 4); c.quadraticCurveTo(-72, -46, -56, -48); c.fill();
      c.beginPath(); c.ellipse(-34, -80, 7, 11, 0.3, 0, Math.PI * 2); c.fill();
      for (const x of [-26, -6, 28, 46]) { rr(c, x - 7, -14, 14, 16, 5); c.fill(); }
      c.fillStyle = c2; c.shadowColor = c2; c.shadowBlur = 10; c.beginPath(); c.ellipse(-42, -62, 4, 4, 0, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
      c.fillStyle = 'rgba(255,210,122,.8)'; for (let i = 0; i < 3; i++) { const a = t * 1.5 + i * 2.1; c.beginPath(); c.arc(10 + Math.cos(a) * 60, -50 + Math.sin(a) * 30, 3, 0, Math.PI * 2); c.fill(); }
      break;
    }
  }
  c.restore();
}
