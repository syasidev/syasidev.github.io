// 토토의 정원: 꽃 그림 (코드로 그림)
import { F } from './game.js';
const RAINBOW = ['#ff5d7a', '#ff9a3a', '#ffd23f', '#6fdc8c', '#5ab0ff', '#a07ae0'];

function petals(ctx, n, r, len, wid, col, rot = 0) {
  for (let k = 0; k < n; k++) {
    const a = rot + k * Math.PI * 2 / n;
    ctx.fillStyle = Array.isArray(col) ? col[k % col.length] : col;
    ctx.beginPath(); ctx.ellipse(Math.cos(a) * r, Math.sin(a) * r, len, wid, a, 0, 7); ctx.fill();
  }
}
// 핀 꽃 머리만 (가운데 0,0, 크기 s)
export function drawHead(ctx, id, s, t = 0) {
  const f = F[id], col = f.col === 'rainbow' ? RAINBOW : f.col;
  ctx.save();
  switch (f.shape) {
    case 'round': case 'carrot': case 'rainbow':
      petals(ctx, f.shape === 'carrot' ? 6 : 8, s * 0.27, s * 0.22, s * 0.12, col, t * 0.1);
      ctx.fillStyle = f.mid; ctx.beginPath(); ctx.arc(0, 0, s * 0.15, 0, 7); ctx.fill();
      if (f.shape === 'carrot') { ctx.fillStyle = '#5aa86a'; for (const a of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.ellipse(Math.sin(a) * s * 0.12, -s * 0.12, s * 0.05, s * 0.12, a, 0, 7); ctx.fill(); } }
      break;
    case 'cup':
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(-s * 0.14, -s * 0.02, s * 0.15, s * 0.28, -0.35, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(s * 0.14, -s * 0.02, s * 0.15, s * 0.28, 0.35, 0, 7); ctx.fill();
      ctx.fillStyle = f.mid; ctx.beginPath(); ctx.ellipse(0, -s * 0.04, s * 0.13, s * 0.3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = col; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(0, s * 0.05, s * 0.2, s * 0.2, 0, 0, Math.PI); ctx.fill(); ctx.globalAlpha = 1; break;
    case 'sun':
      petals(ctx, 14, s * 0.28, s * 0.17, s * 0.07, col, t * 0.05);
      ctx.fillStyle = f.mid; ctx.beginPath(); ctx.arc(0, 0, s * 0.2, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.18)'; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(Math.cos(k) * s * 0.09, Math.sin(k * 1.7) * s * 0.09, s * 0.025, 0, 7); ctx.fill(); } break;
    case 'rose':
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, s * 0.3, 0, 7); ctx.fill();
      ctx.strokeStyle = f.mid; ctx.lineWidth = Math.max(1.2, s * 0.04);
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(0, 0, s * (0.08 + k * 0.07), k, k + 4.2); ctx.stroke(); } break;
    case 'cluster':
      for (let k = 0; k < 9; k++) { const a = k * 2.4, r = k ? s * (0.12 + 0.1 * (k % 2)) : 0; ctx.fillStyle = k % 3 ? col : f.mid; ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, s * 0.12, 0, 7); ctx.fill(); } break;
    case 'spike':
      for (let k = 0; k < 7; k++) { ctx.fillStyle = k % 2 ? col : f.mid; ctx.beginPath(); ctx.ellipse((k % 2 ? -1 : 1) * s * 0.05, s * 0.3 - k * s * 0.1, s * 0.08, s * 0.06, 0, 0, 7); ctx.fill(); } break;
    case 'star': {
      ctx.fillStyle = col; ctx.beginPath();
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5 + t * 0.1, r = k % 2 ? s * 0.15 : s * 0.36; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = f.mid; ctx.beginPath(); ctx.arc(0, 0, s * 0.1, 0, 7); ctx.fill(); break; }
  }
  ctx.restore();
}
// 밭 한 칸의 식물: x,y = 흙 위 가운데, s = 크기, p = 자란 정도 0~1
export function drawPlant(ctx, id, x, y, s, p, t) {
  const f = F[id], green = '#5aa86a', dark = '#3f8a52';
  ctx.save(); ctx.translate(x, y);
  ctx.lineCap = 'round';
  if (p < 0.25) { // 새싹
    const k = 0.5 + p * 2;
    ctx.strokeStyle = green; ctx.lineWidth = s * 0.04; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.12 * k); ctx.stroke();
    ctx.fillStyle = green; ctx.beginPath(); ctx.ellipse(-s * 0.06 * k, -s * 0.13 * k, s * 0.07 * k, s * 0.035 * k, -0.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s * 0.06 * k, -s * 0.13 * k, s * 0.07 * k, s * 0.035 * k, 0.5, 0, 7); ctx.fill();
  } else {
    const h = s * (0.25 + Math.min(1, p) * 0.3), sway = p >= 1 ? Math.sin(t * 1.6 + x * 0.05) * s * 0.03 : 0;
    ctx.strokeStyle = green; ctx.lineWidth = s * 0.045; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(sway * 0.5, -h * 0.5, sway, -h); ctx.stroke();
    ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(-s * 0.08, -h * 0.35, s * 0.09, s * 0.04, -0.6, 0, 7); ctx.fill();
    ctx.fillStyle = green; ctx.beginPath(); ctx.ellipse(s * 0.08, -h * 0.55, s * 0.09, s * 0.04, 0.6, 0, 7); ctx.fill();
    if (p >= 1) { ctx.translate(sway, -h); drawHead(ctx, id, s * 0.62, t); }
    else if (p >= 0.6) { // 꽃봉오리
      ctx.fillStyle = green; ctx.beginPath(); ctx.ellipse(sway, -h, s * 0.07, s * 0.1, 0, 0, 7); ctx.fill();
      ctx.fillStyle = f.col === 'rainbow' ? '#ff9fc0' : f.col; ctx.beginPath(); ctx.ellipse(sway, -h - s * 0.04, s * 0.045, s * 0.07, 0, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}
