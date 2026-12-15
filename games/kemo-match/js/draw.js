// 블록과 캐릭터 그림 (모두 코드로 그림)
import { COLORS } from './data.js';

// ───────────── 블록 ─────────────

function path(ctx, color, x, y, r) {
  ctx.beginPath();
  switch (color) {
    case 0: { // 하트
      const s = r * 1.05;
      ctx.moveTo(x, y + s * 0.85);
      ctx.bezierCurveTo(x - s * 1.25, y + s * 0.05, x - s * 0.85, y - s * 0.95, x, y - s * 0.4);
      ctx.bezierCurveTo(x + s * 0.85, y - s * 0.95, x + s * 1.25, y + s * 0.05, x, y + s * 0.85);
      break;
    }
    case 1: { // 별
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.5 : r * 1.05;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr + r * 0.06);
      }
      ctx.closePath();
      break;
    }
    case 2: // 동그라미 (잎사귀 무늬)
      ctx.arc(x, y, r * 0.88, 0, Math.PI * 2);
      break;
    case 3: // 물방울
      ctx.moveTo(x, y - r);
      ctx.bezierCurveTo(x + r * 0.35, y - r * 0.45, x + r * 0.9, y - r * 0.05, x + r * 0.85, y + r * 0.35);
      ctx.arc(x, y + r * 0.3, r * 0.85, 0.05, Math.PI - 0.05);
      ctx.bezierCurveTo(x - r * 0.9, y - r * 0.05, x - r * 0.35, y - r * 0.45, x, y - r);
      break;
    case 4: // 다이아
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r * 0.85, y - r * 0.15);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r * 0.85, y - r * 0.15);
      ctx.closePath();
      break;
  }
}

export function drawGem(ctx, g, x, y, s, time) {
  const r = s * 0.4;
  let sc = 1;
  if (g.clearT > 0) sc = 1 + (0.2 - g.clearT) * 2.5;
  if (g.pop > 0) sc = 1 + Math.sin(g.pop / 0.35 * Math.PI) * 0.25;
  const alpha = g.clearT > 0 ? Math.max(0, g.clearT / 0.2) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  if (g.kind === 'junk') {
    ctx.fillStyle = '#6b6f78';
    rr(ctx, -r, -r, r * 2, r * 2, r * 0.35); ctx.fill();
    ctx.fillStyle = '#80848e';
    rr(ctx, -r, -r, r * 2, r * 1.2, r * 0.35); ctx.fill();
    ctx.strokeStyle = '#4a4d55'; ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.beginPath(); ctx.moveTo(-r * 0.4, -r * 0.9); ctx.lineTo(-r * 0.1, -r * 0.3); ctx.lineTo(-r * 0.4, r * 0.2); ctx.stroke();
    ctx.fillStyle = '#3a3d44';
    ctx.fillRect(-r * 0.45, r * 0.15, r * 0.18, r * 0.18); ctx.fillRect(r * 0.27, r * 0.15, r * 0.18, r * 0.18);
    ctx.restore();
    return;
  }
  const C = COLORS[g.color];
  // 그림자
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  path(ctx, g.color, 0, r * 0.12, r);
  ctx.fill();
  ctx.fillStyle = C.fill;
  path(ctx, g.color, 0, 0, r);
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, s * 0.045);
  ctx.strokeStyle = C.dark;
  ctx.stroke();
  // 반짝
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 0.32, r * 0.2, r * 0.12, -0.6, 0, Math.PI * 2); ctx.fill();
  if (g.color === 2) {
    ctx.strokeStyle = C.dark; ctx.lineWidth = Math.max(1, s * 0.035);
    ctx.beginPath(); ctx.moveTo(-r * 0.35, r * 0.35); ctx.quadraticCurveTo(0, -r * 0.1, r * 0.4, -r * 0.35); ctx.stroke();
  }
  // 특수 블록
  if (g.kind === 'line') {
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(2, s * 0.07);
    for (const o of [-0.28, 0.28]) {
      ctx.beginPath();
      if (g.dir === 'h') { ctx.moveTo(-r * 0.9, o * r); ctx.lineTo(r * 0.9, o * r); }
      else { ctx.moveTo(o * r, -r * 0.9); ctx.lineTo(o * r, r * 0.9); }
      ctx.stroke();
    }
  } else if (g.kind === 'bomb') {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, s * 0.06);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2); ctx.fill();
  } else if (g.kind === 'star') {
    const t = time * 3;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, s * 0.05);
    ctx.beginPath(); ctx.arc(0, 0, r * 1.05, t, t + Math.PI * 1.2); ctx.stroke();
    ctx.fillStyle = '#fff';
    for (let k = 0; k < 4; k++) {
      const a = t + k * Math.PI / 2;
      ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.12, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ───────────── 캐릭터 (상반신) ─────────────

export function drawChar(ctx, ch, x, y, size, o = {}) {
  const s = size / 100;
  const t = o.time || 0;
  const hurt = o.hurt;
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2.2) * 1.2 * s);
  if (o.flip) ctx.scale(-1, 1);
  if (hurt) ctx.translate((Math.random() - 0.5) * 6 * s, 0);
  const hair = hurt ? '#ff9a9a' : ch.hair;

  // 꼬리 (뒤)
  if (ch.animal === 'fox' || ch.animal === 'gumiho') {
    const n = ch.animal === 'gumiho' ? 9 : 1;
    for (let k = 0; k < n; k++) {
      const a = n === 1 ? -0.5 : -1.5 + k * (3 / (n - 1));
      const sw = Math.sin(t * 2 + k) * 0.12;
      ctx.save();
      ctx.translate(0, 30 * s);
      ctx.rotate(a * 0.55 + sw);
      ctx.fillStyle = hair;
      ctx.beginPath(); ctx.ellipse(0, -42 * s, 12 * s, 26 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff8f0';
      ctx.beginPath(); ctx.ellipse(0, -62 * s, 7 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  // 몸
  ctx.fillStyle = ch.cloth;
  ctx.beginPath(); ctx.ellipse(0, 46 * s, 30 * s, 22 * s, 0, Math.PI, 0); ctx.fill();
  ctx.fillRect(-30 * s, 46 * s, 60 * s, 6 * s);
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath(); ctx.moveTo(-8 * s, 28 * s); ctx.lineTo(0, 38 * s); ctx.lineTo(8 * s, 28 * s); ctx.fill();

  // 귀
  ears(ctx, ch, s, hair, t);

  // 머리
  ctx.fillStyle = hair;
  ctx.beginPath(); ctx.arc(0, -4 * s, 30 * s, 0, Math.PI * 2); ctx.fill();
  // 얼굴
  ctx.fillStyle = hurt ? '#ffd0c8' : '#ffe6d2';
  ctx.beginPath(); ctx.ellipse(0, 4 * s, 24 * s, 21 * s, 0, 0, Math.PI * 2); ctx.fill();
  if (ch.animal === 'tanuki') {
    ctx.fillStyle = 'rgba(90,60,40,.35)';
    ctx.beginPath(); ctx.ellipse(-11 * s, 5 * s, 9 * s, 6 * s, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(11 * s, 5 * s, 9 * s, 6 * s, -0.2, 0, Math.PI * 2); ctx.fill();
  }
  // 앞머리
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.moveTo(-28 * s, -4 * s);
  ctx.quadraticCurveTo(-18 * s, -8 * s, -14 * s, 0);
  ctx.quadraticCurveTo(-8 * s, -10 * s, -2 * s, -3 * s);
  ctx.quadraticCurveTo(5 * s, -11 * s, 10 * s, -2 * s);
  ctx.quadraticCurveTo(18 * s, -9 * s, 28 * s, -3 * s);
  ctx.lineTo(28 * s, -16 * s); ctx.lineTo(-28 * s, -16 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = ch.hair2;
  ctx.fillRect(-2 * s, -14 * s, 3 * s, 8 * s);

  // 눈
  const blink = (t % 3.3) > 3.18;
  const ey = 6 * s;
  if (o.win) {
    ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 2.5 * s; ctx.lineCap = 'round';
    for (const ex of [-10, 10]) { ctx.beginPath(); ctx.arc(ex * s, ey + 2 * s, 5 * s, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  } else if (hurt || o.lose) {
    ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 2.5 * s; ctx.lineCap = 'round';
    for (const ex of [-10, 10]) {
      ctx.beginPath(); ctx.moveTo(ex * s - 4 * s, ey - 3 * s); ctx.lineTo(ex * s + 4 * s, ey + 3 * s);
      ctx.moveTo(ex * s + 4 * s, ey - 3 * s); ctx.lineTo(ex * s - 4 * s, ey + 3 * s); ctx.stroke();
    }
  } else if (blink) {
    ctx.fillStyle = '#3a2418';
    ctx.fillRect(-14 * s, ey, 8 * s, 2 * s); ctx.fillRect(6 * s, ey, 8 * s, 2 * s);
  } else {
    for (const ex of [-10, 10]) {
      ctx.fillStyle = ch.eye;
      ctx.beginPath(); ctx.ellipse(ex * s, ey, 4.6 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e1410';
      ctx.beginPath(); ctx.ellipse(ex * s, ey + 1 * s, 2.4 * s, 3.4 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(ex * s - 1.6 * s, ey - 2.4 * s, 1.6 * s, 0, Math.PI * 2); ctx.fill();
    }
  }
  // 볼, 입
  ctx.fillStyle = 'rgba(255,130,140,.4)';
  ctx.beginPath(); ctx.ellipse(-17 * s, 14 * s, 4 * s, 2.4 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(17 * s, 14 * s, 4 * s, 2.4 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a3a2a'; ctx.lineWidth = 1.6 * s; ctx.lineCap = 'round';
  ctx.beginPath();
  if (hurt || o.lose) { ctx.arc(0, 19 * s, 3 * s, Math.PI * 1.15, Math.PI * 1.85); }
  else { ctx.moveTo(-3.5 * s, 15 * s); ctx.quadraticCurveTo(-1.7 * s, 17.5 * s, 0, 15.5 * s); ctx.quadraticCurveTo(1.7 * s, 17.5 * s, 3.5 * s, 15 * s); }
  ctx.stroke();
  ctx.restore();
}

function ears(ctx, ch, s, hair, t) {
  const inner = '#ffc0cc';
  const wig = Math.sin(t * 1.7) * 0.05;
  const tri = (side, w, h, base, innerCol) => {
    ctx.save();
    ctx.translate(side * 16 * s, -26 * s);
    ctx.rotate(side * (0.32 + wig));
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.moveTo(-w * s, base * s); ctx.lineTo(0, -h * s); ctx.lineTo(w * s, base * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = innerCol;
    ctx.beginPath(); ctx.moveTo(-w * 0.55 * s, base * s); ctx.lineTo(0, -h * 0.7 * s); ctx.lineTo(w * 0.55 * s, base * s); ctx.closePath(); ctx.fill();
    ctx.restore();
  };
  for (const side of [-1, 1]) {
    switch (ch.animal) {
      case 'cat': tri(side, 11, 20, 8, inner); break;
      case 'fox': case 'gumiho': tri(side, 12, 28, 8, ch.animal === 'gumiho' ? '#f2c6de' : '#fff3e6'); break;
      case 'wolf': tri(side, 10, 30, 8, '#d9dde6'); break;
      case 'bear': case 'tanuki': {
        const r = ch.animal === 'bear' ? 11 : 9;
        ctx.fillStyle = hair;
        ctx.beginPath(); ctx.arc(side * 22 * s, -26 * s, r * s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = ch.animal === 'bear' ? '#c9967a' : '#4a3426';
        ctx.beginPath(); ctx.arc(side * 22 * s, -26 * s, r * 0.55 * s, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'rabbit': {
        ctx.save();
        ctx.translate(side * 12 * s, -30 * s);
        ctx.rotate(side * (0.18 + wig * 2));
        ctx.fillStyle = hair;
        ctx.beginPath(); ctx.ellipse(0, -22 * s, 8 * s, 26 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = inner;
        ctx.beginPath(); ctx.ellipse(0, -20 * s, 4 * s, 19 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        break;
      }
    }
  }
}
