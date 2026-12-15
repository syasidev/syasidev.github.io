// 케모미미 프렌즈 공용: 코드로 그리는 케모미미 캐릭터
// drawBust: 얼굴+어깨 (대화창, 선택 화면)
// drawChibi: 전신 꼬마 (게임 화면)

export const ANIMALS = ['cat', 'fox', 'wolf', 'bear', 'tanuki', 'rabbit', 'hamster', 'dog'];

// 자주 쓰는 캐릭터 색 묶음
export const PALETTES = {
  cat:     { animal: 'cat',     hair: '#f2c46b', hair2: '#d9a441', eye: '#5aa86a', cloth: '#f58fb0' },
  fox:     { animal: 'fox',     hair: '#f08a4b', hair2: '#d0652b', eye: '#7a4ad0', cloth: '#7a5ad0' },
  wolf:    { animal: 'wolf',    hair: '#8d96a8', hair2: '#646d80', eye: '#d9a23a', cloth: '#5a4a8a' },
  bear:    { animal: 'bear',    hair: '#8a5a3c', hair2: '#6b4129', eye: '#3a2316', cloth: '#4f8fd6' },
  tanuki:  { animal: 'tanuki',  hair: '#9a7a5c', hair2: '#6a523c', eye: '#5a3a2a', cloth: '#6aae6a' },
  rabbit:  { animal: 'rabbit',  hair: '#f4ede6', hair2: '#d9cbbd', eye: '#c2455a', cloth: '#6cc58a' },
  hamster: { animal: 'hamster', hair: '#e8b07a', hair2: '#c98a55', eye: '#7a4a2a', cloth: '#f2c94c' },
  dog:     { animal: 'dog',     hair: '#c9925a', hair2: '#8a5a32', eye: '#4a3020', cloth: '#ff8a6b' }
};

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


// 얼굴+어깨 그림. ch: { animal, hair, hair2, eye, cloth }
export function drawBust(ctx, ch, x, y, size, o = {}) {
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
  bustEars(ctx, ch, s, hair, t);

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

function bustEars(ctx, ch, s, hair, t) {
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
      case 'hamster':
        ctx.fillStyle = hair;
        ctx.beginPath(); ctx.arc(side * 22 * s, -24 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = inner;
        ctx.beginPath(); ctx.arc(side * 22 * s, -24 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
        break;
      case 'dog': {
        ctx.save();
        ctx.translate(side * 26 * s, -16 * s);
        ctx.rotate(side * (0.25 + wig));
        ctx.fillStyle = ch.hair2 || hair;
        ctx.beginPath(); ctx.ellipse(0, 8 * s, 9 * s, 18 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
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

// ───────────── 전신 꼬마 ─────────────
// x, y: 발 위치. size: 키(픽셀, 대략 머리 끝~발). ch: 팔레트. o: { t, walk, lean, look(-1~1), happy, hurt, lose, arms:'down'|'up'|'front', flip }
const SKIN = '#ffe6d2';
function c(ctx, x, y, r, f) { ctx.fillStyle = f; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
function e(ctx, x, y, rx, ry, rot, f) { ctx.fillStyle = f; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill(); }

export function drawChibi(ctx, ch, x, y, size, o = {}) {
  const t = o.t || 0;
  const s = size / 140;
  const hair = o.hurt ? '#ff9a9a' : ch.hair, hair2 = ch.hair2 || ch.hair;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (o.flip ? -1 : 1), s);
  if (o.hurt) ctx.translate((Math.random() - 0.5) * 5, 0);
  ctx.rotate((o.lean || 0) * 0.15);
  e(ctx, 0, 0, 26, 6, 0, 'rgba(0,0,0,.2)');
  // 다리
  const st = o.walk ? Math.sin(t * 14) * 4 : 0;
  ctx.fillStyle = SKIN;
  rr(ctx, -13, -22 + st, 10, 20, 4); ctx.fill();
  rr(ctx, 3, -22 - st, 10, 20, 4); ctx.fill();
  ctx.fillStyle = '#5a3f33';
  rr(ctx, -15, -6 + st, 14, 7, 3); ctx.fill();
  rr(ctx, 1, -6 - st, 14, 7, 3); ctx.fill();
  // 꼬리
  ctx.save();
  ctx.translate(16, -34);
  const sw = Math.sin(t * 3) * 0.15;
  switch (ch.animal) {
    case 'fox': case 'wolf':
      ctx.rotate(0.9 + sw); e(ctx, 0, -14, 9, 20, 0, hair); e(ctx, 0, -28, 5, 7, 0, ch.animal === 'fox' ? '#fff8f0' : '#d9dde6'); break;
    case 'cat':
      ctx.strokeStyle = hair; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 4); ctx.quadraticCurveTo(20, -4, 16, -26 + Math.sin(t * 3) * 4); ctx.stroke(); break;
    case 'tanuki':
      ctx.rotate(0.7 + sw); e(ctx, 0, -10, 9, 15, 0, hair); e(ctx, 0, -16, 9, 3, 0, hair2); break;
    case 'dog':
      ctx.rotate(0.6 + Math.sin(t * 9) * 0.3); e(ctx, 0, -10, 5, 12, 0, hair); break;
    case 'gumiho': // 꼬리 아홉 개를 등 뒤에 부채꼴로
      ctx.translate(-16, 0);
      for (let k = 0; k < 9; k++) {
        ctx.save(); ctx.rotate(-1.4 + k * 0.35 + Math.sin(t * 2 + k) * 0.1);
        e(ctx, 0, -26, 8, 20, 0, hair); e(ctx, 0, -42, 5, 6, 0, '#f2c6de');
        ctx.restore();
      }
      break;
    default:
      c(ctx, 0, 0, ch.animal === 'rabbit' ? 8 : 6, ch.animal === 'rabbit' ? '#fffaf4' : hair);
  }
  ctx.restore();
  // 몸
  ctx.fillStyle = ch.cloth;
  ctx.beginPath();
  ctx.moveTo(-13, -68); ctx.quadraticCurveTo(-26, -42, -24, -18); ctx.lineTo(24, -18); ctx.quadraticCurveTo(26, -42, 13, -68);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath(); ctx.moveTo(-7, -66); ctx.lineTo(0, -56); ctx.lineTo(7, -66); ctx.fill();
  // 팔
  ctx.strokeStyle = SKIN; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const arms = o.arms || 'down';
  for (const sd of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(sd * 14, -60);
    if (arms === 'up') ctx.lineTo(sd * 28, -80);
    else if (arms === 'front') ctx.lineTo(sd * 10 + 14, -46);
    else ctx.lineTo(sd * 22, -36 + (o.walk ? Math.sin(t * 14 + (sd > 0 ? 3 : 0)) * 3 : 0));
    ctx.stroke();
  }
  // 머리
  const hy = -100;
  chibiEars(ctx, ch, hair, hy, t);
  c(ctx, 0, hy, 32, hair);
  ctx.fillStyle = o.hurt ? '#ffd0c8' : SKIN;
  ctx.beginPath(); ctx.ellipse(0, hy + 7, 25, 22, 0, 0, Math.PI * 2); ctx.fill();
  if (ch.animal === 'tanuki') { e(ctx, -11, hy + 9, 8, 6, 0.2, 'rgba(90,60,40,.3)'); e(ctx, 11, hy + 9, 8, 6, -0.2, 'rgba(90,60,40,.3)'); }
  // 앞머리
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.moveTo(-30, hy - 2);
  ctx.quadraticCurveTo(-19, hy - 6, -15, hy + 3);
  ctx.quadraticCurveTo(-8, hy - 9, -2, hy - 1);
  ctx.quadraticCurveTo(6, hy - 10, 11, hy);
  ctx.quadraticCurveTo(20, hy - 7, 30, hy - 1);
  ctx.lineTo(30, hy - 18); ctx.lineTo(-30, hy - 18); ctx.closePath(); ctx.fill();
  // 눈
  const ey = hy + 9, look = (o.look || 0) * 1.4;
  ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  if (o.hurt || o.lose) {
    for (const ex of [-10, 10]) { ctx.beginPath(); ctx.moveTo(ex - 4, ey - 3); ctx.lineTo(ex + 4, ey + 3); ctx.moveTo(ex + 4, ey - 3); ctx.lineTo(ex - 4, ey + 3); ctx.stroke(); }
  } else if (o.happy) {
    for (const ex of [-10, 10]) { ctx.beginPath(); ctx.arc(ex, ey + 2, 5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  } else if ((t % 3.4) > 3.27) {
    ctx.fillStyle = '#3a2418'; ctx.fillRect(-14, ey, 8, 2); ctx.fillRect(6, ey, 8, 2);
  } else {
    for (const ex of [-10, 10]) {
      e(ctx, ex, ey, 4.6, 6, 0, ch.eye || '#5a3a2a');
      e(ctx, ex + look, ey + 1, 2.4, 3.4, 0, '#1e1410');
      c(ctx, ex - 1.5 + look, ey - 2.3, 1.6, '#fff');
    }
  }
  e(ctx, -17, hy + 17, 4.5, 2.6, 0, 'rgba(255,130,140,.45)');
  e(ctx, 17, hy + 17, 4.5, 2.6, 0, 'rgba(255,130,140,.45)');
  ctx.strokeStyle = '#7a3a2a'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  if (o.hurt || o.lose) ctx.arc(0, hy + 23, 3, Math.PI * 1.15, Math.PI * 1.85);
  else if (o.happy) { ctx.arc(0, hy + 17, 4, 0.1, Math.PI - 0.1); }
  else { ctx.moveTo(-3.5, hy + 17); ctx.quadraticCurveTo(-1.7, hy + 19.5, 0, hy + 17.5); ctx.quadraticCurveTo(1.7, hy + 19.5, 3.5, hy + 17); }
  ctx.stroke();
  if (o.hat) o.hat(ctx, hy);
  ctx.restore();
}

function chibiEars(ctx, ch, hair, hy, t) {
  const inner = '#ffc0cc', wig = Math.sin(t * 1.7) * 0.05;
  for (const sd of [-1, 1]) {
    ctx.save();
    switch (ch.animal) {
      case 'hamster': c(ctx, sd * 23, hy - 25, 11, hair); c(ctx, sd * 23, hy - 25, 6.5, inner); break;
      case 'bear': case 'tanuki':
        c(ctx, sd * 24, hy - 25, 11, hair); c(ctx, sd * 24, hy - 25, 6, ch.animal === 'bear' ? '#c9967a' : '#4a3426'); break;
      case 'dog':
        ctx.translate(sd * 28, hy - 14); ctx.rotate(sd * (0.25 + wig)); e(ctx, 0, 8, 9, 17, 0, ch.hair2 || hair); break;
      case 'rabbit':
        ctx.translate(sd * 12, hy - 28); ctx.rotate(sd * (0.16 + wig * 2)); e(ctx, 0, -22, 8, 26, 0, hair); e(ctx, 0, -20, 4, 18, 0, inner); break;
      default: { // cat, fox, wolf
        const h = ch.animal === 'cat' ? 22 : ch.animal === 'fox' ? 30 : 31, w = ch.animal === 'wolf' ? 10 : 12;
        ctx.translate(sd * 17, hy - 25); ctx.rotate(sd * (0.32 + wig));
        ctx.fillStyle = hair; ctx.beginPath(); ctx.moveTo(-w, 9); ctx.lineTo(0, -h); ctx.lineTo(w, 9); ctx.closePath(); ctx.fill();
        ctx.fillStyle = ch.animal === 'fox' ? '#fff3e6' : ch.animal === 'wolf' ? '#d9dde6' : inner;
        ctx.beginPath(); ctx.moveTo(-w * 0.55, 9); ctx.lineTo(0, -h * 0.7); ctx.lineTo(w * 0.55, 9); ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
  }
}
