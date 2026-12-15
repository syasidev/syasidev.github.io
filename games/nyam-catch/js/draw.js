// 코드로 그리는 그림: 음식, 위험물, 특별 아이템, 주인공 모모
import { shopItem } from './data.js';

const TAU = Math.PI * 2;

export function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
function ell(ctx, x, y, rx, ry, rot, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fill(); }
function shine(ctx, x, y, r) { ell(ctx, x, y, r, r * 0.6, -0.6, 'rgba(255,255,255,.55)'); }
function outline(ctx, w = 2) { ctx.lineWidth = w; ctx.strokeStyle = 'rgba(60,30,30,.35)'; ctx.stroke(); }

function heartPath(ctx, s) {
  ctx.beginPath();
  ctx.moveTo(0, s * 0.9);
  ctx.bezierCurveTo(-s * 1.3, s * 0.1, -s * 0.9, -s * 1.0, 0, -s * 0.35);
  ctx.bezierCurveTo(s * 0.9, -s * 1.0, s * 1.3, s * 0.1, 0, s * 0.9);
  ctx.closePath();
}

const DRAW = {
  apple(ctx, r, t, gold) {
    const body = gold ? '#ffcc33' : '#ff5a5a', dark = gold ? '#e0a400' : '#d93b3b';
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.6);
    ctx.bezierCurveTo(r * 1.1, -r * 1.05, r * 1.25, r * 0.6, r * 0.35, r * 0.95);
    ctx.quadraticCurveTo(0, r * 0.8, -r * 0.35, r * 0.95);
    ctx.bezierCurveTo(-r * 1.25, r * 0.6, -r * 1.1, -r * 1.05, 0, -r * 0.6);
    ctx.fill(); outline(ctx);
    ell(ctx, r * 0.45, r * 0.3, r * 0.25, r * 0.4, 0.3, dark + '55');
    ctx.strokeStyle = '#6b4226'; ctx.lineWidth = r * 0.12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -r * 0.55); ctx.lineTo(r * 0.08, -r * 0.95); ctx.stroke();
    ell(ctx, r * 0.35, -r * 0.85, r * 0.3, r * 0.15, -0.5, gold ? '#fff2a8' : '#5cc75c');
    shine(ctx, -r * 0.45, -r * 0.2, r * 0.22);
  },
  straw(ctx, r) {
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, -r * 0.45);
    ctx.quadraticCurveTo(0, -r * 0.75, r * 0.85, -r * 0.45);
    ctx.quadraticCurveTo(r * 0.75, r * 0.6, 0, r * 1.0);
    ctx.quadraticCurveTo(-r * 0.75, r * 0.6, -r * 0.85, -r * 0.45);
    ctx.fill(); outline(ctx);
    ctx.fillStyle = '#ffe38a';
    for (const [x, y] of [[-0.4, -0.15], [0.1, -0.25], [0.45, -0.05], [-0.2, 0.25], [0.25, 0.3], [0, 0.6]]) {
      ctx.beginPath(); ctx.ellipse(x * r, y * r, r * 0.06, r * 0.09, 0, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#4fbf5a';
    for (let k = -2; k <= 2; k++) ell(ctx, k * r * 0.22, -r * 0.62, r * 0.18, r * 0.1, k * 0.4, '#4fbf5a');
  },
  banana(ctx, r) {
    ctx.fillStyle = '#ffd84a';
    ctx.beginPath();
    ctx.moveTo(-r * 0.95, -r * 0.45);
    ctx.quadraticCurveTo(-r * 0.5, r * 0.95, r * 0.95, r * 0.2);
    ctx.quadraticCurveTo(-r * 0.15, r * 0.45, -r * 0.7, -r * 0.6);
    ctx.closePath(); ctx.fill(); outline(ctx);
    circle(ctx, -r * 0.85, -r * 0.55, r * 0.1, '#6b4a26');
    circle(ctx, r * 0.95, r * 0.2, r * 0.07, '#6b4a26');
  },
  onigiri(ctx, r) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.95);
    ctx.quadraticCurveTo(r * 0.25, -r * 0.95, r * 0.95, r * 0.55);
    ctx.quadraticCurveTo(r * 1.0, r * 0.85, r * 0.6, r * 0.85);
    ctx.lineTo(-r * 0.6, r * 0.85);
    ctx.quadraticCurveTo(-r * 1.0, r * 0.85, -r * 0.95, r * 0.55);
    ctx.quadraticCurveTo(-r * 0.25, -r * 0.95, 0, -r * 0.95);
    ctx.fill(); outline(ctx);
    ctx.fillStyle = '#26323a';
    ctx.fillRect(-r * 0.4, r * 0.25, r * 0.8, r * 0.6);
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(-r * 0.4, r * 0.25, r * 0.8, r * 0.1);
  },
  fish(ctx, r) {
    ctx.fillStyle = '#e39b52';
    ctx.beginPath(); ctx.ellipse(-r * 0.1, 0, r * 0.85, r * 0.48, 0, 0, TAU); ctx.fill(); outline(ctx);
    ctx.beginPath(); ctx.moveTo(r * 0.65, 0); ctx.lineTo(r * 1.05, -r * 0.42); ctx.lineTo(r * 1.05, r * 0.42); ctx.closePath(); ctx.fill(); outline(ctx);
    ctx.strokeStyle = '#a85a22'; ctx.lineWidth = r * 0.08;
    for (const x of [-0.2, 0.1, 0.4]) { ctx.beginPath(); ctx.moveTo(x * r, -r * 0.3); ctx.lineTo(x * r - r * 0.12, r * 0.3); ctx.stroke(); }
    circle(ctx, -r * 0.6, -r * 0.08, r * 0.1, '#fff');
    circle(ctx, -r * 0.6, -r * 0.08, r * 0.05, '#222');
  },
  donut(ctx, r) {
    circle(ctx, 0, 0, r * 0.9, '#e3a65c');
    ctx.fillStyle = '#ff9ec7';
    ctx.beginPath();
    for (let k = 0; k <= 16; k++) {
      const a = (k / 16) * TAU, rr2 = r * (0.78 + (k % 2) * 0.06);
      const x = Math.cos(a) * rr2, y = Math.sin(a) * rr2;
      k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.fill();
    circle(ctx, 0, 0, r * 0.3, '#3b2a50');
    const cols = ['#fff', '#7ad7ff', '#ffe066', '#8be38b'];
    for (let k = 0; k < 9; k++) {
      const a = k * 0.7 + 0.3, d = r * (0.48 + (k % 3) * 0.08);
      ctx.save(); ctx.translate(Math.cos(a) * d, Math.sin(a) * d); ctx.rotate(a * 2);
      ctx.fillStyle = cols[k % 4]; ctx.fillRect(-r * 0.09, -r * 0.03, r * 0.18, r * 0.06); ctx.restore();
    }
    ctx.beginPath(); ctx.arc(0, 0, r * 0.9, 0, TAU); outline(ctx);
  },
  burger(ctx, r) {
    ctx.fillStyle = '#e5a04b';
    ctx.beginPath(); ctx.ellipse(0, -r * 0.2, r * 0.95, r * 0.6, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#5cc75c'; rr(ctx, -r * 0.98, -r * 0.22, r * 1.96, r * 0.2, r * 0.1); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(-r * 0.9, -r * 0.02); ctx.lineTo(r * 0.9, -r * 0.02); ctx.lineTo(r * 0.5, r * 0.2); ctx.lineTo(-r * 0.2, r * 0.08); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a4527'; rr(ctx, -r * 0.92, r * 0.02, r * 1.84, r * 0.3, r * 0.15); ctx.fill();
    ctx.fillStyle = '#e5a04b'; rr(ctx, -r * 0.9, r * 0.32, r * 1.8, r * 0.36, r * 0.18); ctx.fill();
    ctx.fillStyle = '#fff6d8';
    for (const [x, y] of [[-0.4, -0.5], [0, -0.62], [0.35, -0.45], [-0.1, -0.35]]) ell(ctx, x * r, y * r, r * 0.06, r * 0.035, 0.4, '#fff6d8');
  },
  cake(ctx, r) {
    ctx.fillStyle = '#f7d9a6'; rr(ctx, -r * 0.85, -r * 0.2, r * 1.7, r * 0.95, r * 0.15); ctx.fill(); outline(ctx);
    ctx.fillStyle = '#ff9ec7'; rr(ctx, -r * 0.85, r * 0.18, r * 1.7, r * 0.14, 2); ctx.fill();
    ctx.fillStyle = '#fffaf2';
    ctx.beginPath(); ctx.moveTo(-r * 0.9, -r * 0.1);
    for (let k = 0; k <= 6; k++) ctx.quadraticCurveTo(-r * 0.9 + (k - 0.5) * r * 0.3, r * 0.08, -r * 0.9 + k * r * 0.3, -r * 0.1);
    ctx.lineTo(r * 0.9, -r * 0.35); ctx.lineTo(-r * 0.9, -r * 0.35); ctx.closePath(); ctx.fill();
    rr(ctx, -r * 0.9, -r * 0.45, r * 1.8, r * 0.2, r * 0.1); ctx.fill();
    ctx.save(); ctx.translate(0, -r * 0.7); ctx.scale(0.45, 0.45); DRAW.straw(ctx, r); ctx.restore();
  },
  salad(ctx, r) {
    for (const [x, y, c] of [[-0.45, -0.25, '#5cc75c'], [0.4, -0.3, '#7fdc6a'], [0, -0.5, '#4fae4f'], [-0.15, -0.2, '#ff6b6b'], [0.25, -0.15, '#ffd23f']]) circle(ctx, x * r, y * r, r * 0.32, c);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(-r * 0.98, -r * 0.1); ctx.lineTo(r * 0.98, -r * 0.1); ctx.quadraticCurveTo(r * 0.9, r * 0.85, 0, r * 0.85); ctx.quadraticCurveTo(-r * 0.9, r * 0.85, -r * 0.98, -r * 0.1); ctx.fill(); outline(ctx);
    ctx.fillStyle = '#7ad7c0'; ctx.fillRect(-r * 0.92, r * 0.05, r * 1.84, r * 0.1);
  },

  // 위험물: 딱 봐도 음식이 아닌 것
  rock(ctx, r) {
    ctx.fillStyle = '#8a8f99';
    ctx.beginPath();
    const pts = [[-0.9, 0.2], [-0.6, -0.6], [0, -0.85], [0.7, -0.55], [0.95, 0.15], [0.55, 0.8], [-0.4, 0.85]];
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * r, y * r) : ctx.moveTo(x * r, y * r)));
    ctx.closePath(); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#4e535c'; ctx.stroke();
    circle(ctx, -r * 0.3, -r * 0.2, r * 0.14, '#6b707a');
    circle(ctx, r * 0.35, r * 0.3, r * 0.18, '#6b707a');
    ell(ctx, -r * 0.35, -r * 0.5, r * 0.22, r * 0.1, -0.4, 'rgba(255,255,255,.3)');
  },
  boot(ctx, r) {
    ctx.fillStyle = '#6b4a2f';
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.95); ctx.lineTo(r * 0.15, -r * 0.95); ctx.lineTo(r * 0.2, r * 0.2);
    ctx.quadraticCurveTo(r * 1.0, r * 0.2, r * 1.0, r * 0.65); ctx.lineTo(r * 1.0, r * 0.85); ctx.lineTo(-r * 0.6, r * 0.85);
    ctx.closePath(); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#3d2a1a'; ctx.stroke();
    ctx.fillStyle = '#3d2a1a'; ctx.fillRect(-r * 0.62, r * 0.65, r * 1.64, r * 0.22);
    ctx.fillStyle = '#8a6440'; ctx.fillRect(-r * 0.58, -r * 0.95, r * 0.75, r * 0.2);
    // 구멍과 기운 자국
    circle(ctx, -r * 0.15, -r * 0.2, r * 0.1, '#2a1c10');
    ctx.strokeStyle = '#c9b28a'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-r * 0.4, r * 0.2); ctx.lineTo(-r * 0.1, r * 0.35); ctx.moveTo(-r * 0.35, r * 0.35); ctx.lineTo(-r * 0.15, r * 0.18); ctx.stroke();
    // 파리
    circle(ctx, r * 0.6, -r * 0.6, r * 0.07, '#333');
  },
  tack(ctx, r) {
    // 뾰족한 압정 (아래를 향함)
    ctx.fillStyle = '#c9ced8';
    ctx.beginPath(); ctx.moveTo(-r * 0.12, r * 0.05); ctx.lineTo(r * 0.12, r * 0.05); ctx.lineTo(0, r * 1.05); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = '#7a808c'; ctx.stroke();
    ctx.fillStyle = '#e03b3b';
    ctx.beginPath(); ctx.ellipse(0, -r * 0.1, r * 0.8, r * 0.28, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#b52a2a'; ctx.fillRect(-r * 0.3, -r * 0.6, r * 0.6, r * 0.45);
    ctx.beginPath(); ctx.ellipse(0, -r * 0.6, r * 0.5, r * 0.18, 0, 0, TAU); ctx.fillStyle = '#ff5a5a'; ctx.fill();
  },
  bomb(ctx, r, t) {
    circle(ctx, 0, r * 0.12, r * 0.82, '#2b2b36');
    ctx.lineWidth = 2; ctx.strokeStyle = '#111'; ctx.stroke();
    ctx.fillStyle = '#555a6a'; ctx.fillRect(-r * 0.25, -r * 0.85, r * 0.5, r * 0.28);
    ctx.strokeStyle = '#c9a66b'; ctx.lineWidth = r * 0.09;
    ctx.beginPath(); ctx.moveTo(0, -r * 0.85); ctx.quadraticCurveTo(r * 0.3, -r * 1.2, r * 0.55, -r * 1.05); ctx.stroke();
    const f = 0.7 + 0.3 * Math.sin((t || 0) * 30);
    circle(ctx, r * 0.58, -r * 1.07, r * 0.2 * f, '#ffcc33');
    circle(ctx, r * 0.58, -r * 1.07, r * 0.1 * f, '#fff');
    ell(ctx, -r * 0.35, -r * 0.2, r * 0.22, r * 0.12, -0.6, 'rgba(255,255,255,.35)');
    // 해골 표시
    circle(ctx, 0, r * 0.2, r * 0.28, '#e9e9f0');
    circle(ctx, -r * 0.1, r * 0.17, r * 0.07, '#2b2b36');
    circle(ctx, r * 0.1, r * 0.17, r * 0.07, '#2b2b36');
  },

  // 특별한 것
  gold(ctx, r, t) {
    ctx.save();
    ctx.shadowColor = '#ffe27a'; ctx.shadowBlur = 16;
    DRAW.apple(ctx, r, 0, true);
    ctx.restore();
    const a = (t || 0) * 4;
    ctx.fillStyle = '#fff';
    for (let k = 0; k < 2; k++) {
      const x = Math.cos(a + k * 3) * r * 1.1, y = Math.sin(a + k * 3) * r * 0.9, s = r * 0.18;
      ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.3, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.3, y); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x, y + s * 0.3); ctx.lineTo(x + s, y); ctx.lineTo(x, y - s * 0.3); ctx.closePath(); ctx.fill();
    }
  },
  heart(ctx, r) {
    ctx.save(); ctx.shadowColor = '#ff8fb5'; ctx.shadowBlur = 12;
    ctx.fillStyle = '#ff5c93'; heartPath(ctx, r); ctx.fill(); ctx.restore();
    ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; heartPath(ctx, r); ctx.stroke();
    shine(ctx, -r * 0.4, -r * 0.3, r * 0.2);
  },
  magnet(ctx, r) {
    // 말굽 자석: 위가 둥글고 다리가 아래로
    ctx.lineCap = 'butt';
    ctx.strokeStyle = '#e8434b'; ctx.lineWidth = r * 0.4;
    ctx.beginPath(); ctx.arc(0, -r * 0.15, r * 0.5, Math.PI, 0, false); ctx.stroke();
    ctx.fillStyle = '#e8434b';
    ctx.fillRect(-r * 0.7, -r * 0.16, r * 0.4, r * 0.62);
    ctx.fillRect(r * 0.3, -r * 0.16, r * 0.4, r * 0.62);
    ctx.fillStyle = '#e6e9ef';
    ctx.fillRect(-r * 0.7, r * 0.46, r * 0.4, r * 0.34);
    ctx.fillRect(r * 0.3, r * 0.46, r * 0.4, r * 0.34);
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    ctx.fillRect(-r * 0.62, -r * 0.1, r * 0.1, r * 0.5);
  },
  clock(ctx, r) {
    ctx.fillStyle = '#b07a3c';
    rr(ctx, -r * 0.75, -r * 0.95, r * 1.5, r * 0.2, 3); ctx.fill();
    rr(ctx, -r * 0.75, r * 0.75, r * 1.5, r * 0.2, 3); ctx.fill();
    ctx.fillStyle = 'rgba(200,235,255,.9)';
    ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.75); ctx.lineTo(r * 0.6, -r * 0.75); ctx.lineTo(r * 0.08, 0); ctx.lineTo(r * 0.6, r * 0.75); ctx.lineTo(-r * 0.6, r * 0.75); ctx.lineTo(-r * 0.08, 0); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#6aaef0'; ctx.stroke();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath(); ctx.moveTo(-r * 0.32, -r * 0.4); ctx.lineTo(r * 0.32, -r * 0.4); ctx.lineTo(0, -r * 0.05); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-r * 0.5, r * 0.75); ctx.lineTo(r * 0.5, r * 0.75); ctx.lineTo(0, r * 0.35); ctx.closePath(); ctx.fill();
  }
};

export function drawItem(ctx, id, x, y, r, rot, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot || 0);
  ctx.lineJoin = 'round';
  (DRAW[id] || DRAW.apple)(ctx, r, t);
  ctx.restore();
}

// 위험 표시 (작은 빨간 테두리 — 색을 못 구분해도 모양으로 알 수 있게 그림 자체가 음식이 아님)
export function drawDanger(ctx, x, y, r, t) {
  ctx.save();
  ctx.strokeStyle = `rgba(255,80,80,${0.25 + 0.15 * Math.sin(t * 8)})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.arc(x, y, r * 1.25, 0, TAU); ctx.stroke();
  ctx.restore();
}

// ───────────── 모모 ─────────────

const HAIR = '#e8b07a', HAIR2 = '#c98a55', SKIN = '#ffe6d2', EYE = '#7a4a2a';

// x, y: 발 위치. s: 크기 배율 (1 = 판 기준). o: { ear, hat, cloth, weight(0~1+), eat, hurt, lose, face, t, lean }
export function drawMomo(ctx, x, y, s, o = {}) {
  const t = o.t || 0;
  const cl = shopItem('cloth', o.cloth || 'pink');
  const fat = 1 + (o.fat || 0); // 1, 1.2, 1.4
  const hurt = o.hurt;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (hurt) ctx.translate((Math.random() - 0.5) * 5, 0);
  ctx.rotate((o.lean || 0) * 0.12);

  // 그림자
  ell(ctx, 0, 0, 34 * fat, 7, 0, 'rgba(0,0,0,.18)');

  // 다리
  const step = o.walk ? Math.sin(t * 14) * 3 : 0;
  ctx.fillStyle = '#ffe6d2';
  rr(ctx, -12 * fat - 3, -20 + step, 10, 18, 4); ctx.fill();
  rr(ctx, 12 * fat - 7, -20 - step, 10, 18, 4); ctx.fill();
  ctx.fillStyle = '#6b4a3a';
  rr(ctx, -12 * fat - 5, -6 + step, 14, 7, 3); ctx.fill();
  rr(ctx, 12 * fat - 9, -6 - step, 14, 7, 3); ctx.fill();

  // 꼬리 (햄스터는 작고 동그랗게, 여우는 크게)
  if (o.ear === 'fox') {
    ctx.save(); ctx.translate(18 * fat, -30); ctx.rotate(0.9 + Math.sin(t * 3) * 0.15);
    ell(ctx, 0, -14, 9, 20, 0, HAIR); ell(ctx, 0, -28, 5, 7, 0, '#fff8f0'); ctx.restore();
  } else if (o.ear === 'cat') {
    ctx.save(); ctx.strokeStyle = HAIR; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(18 * fat, -28); ctx.quadraticCurveTo(38 * fat, -36, 34 * fat, -58 + Math.sin(t * 3) * 4); ctx.stroke(); ctx.restore();
  } else {
    circle(ctx, 22 * fat, -30, o.ear === 'rabbit' ? 8 : 6, o.ear === 'rabbit' ? '#fffaf4' : HAIR);
  }

  // 몸 (원피스)
  ctx.fillStyle = cl.c;
  ctx.beginPath();
  ctx.moveTo(-14 * fat, -66);
  ctx.quadraticCurveTo(-30 * fat, -40, -28 * fat, -18);
  ctx.lineTo(28 * fat, -18);
  ctx.quadraticCurveTo(30 * fat, -40, 14 * fat, -66);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = cl.c2;
  ctx.beginPath(); ctx.ellipse(0, -36, 13 * fat, 14, 0, 0, TAU); ctx.fill(); // 앞치마
  ctx.fillStyle = cl.c; circle(ctx, 0, -38, 3, cl.c);
  // 팔 (위로 벌려 받는 자세)
  ctx.strokeStyle = SKIN; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const up = o.eat ? -8 : 0;
  ctx.beginPath(); ctx.moveTo(-16 * fat, -58); ctx.lineTo(-30 * fat, -72 + up); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16 * fat, -58); ctx.lineTo(30 * fat, -72 + up); ctx.stroke();
  ctx.strokeStyle = cl.c; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(-14 * fat, -62); ctx.lineTo(-20 * fat, -64); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14 * fat, -62); ctx.lineTo(20 * fat, -64); ctx.stroke();

  // 머리
  const hy = -100;
  ears(ctx, o.ear || 'hamster', hy, t);
  circle(ctx, 0, hy, 34, HAIR);
  // 얼굴 (통통하면 볼이 빵빵)
  const cheek = 1 + (fat - 1) * 0.6;
  ctx.fillStyle = hurt ? '#ffd0c8' : SKIN;
  ctx.beginPath(); ctx.ellipse(0, hy + 7, 27 * cheek, 23, 0, 0, TAU); ctx.fill();
  // 앞머리
  ctx.fillStyle = HAIR;
  ctx.beginPath();
  ctx.moveTo(-32, hy - 2);
  ctx.quadraticCurveTo(-20, hy - 6, -16, hy + 3);
  ctx.quadraticCurveTo(-9, hy - 9, -2, hy - 1);
  ctx.quadraticCurveTo(6, hy - 10, 12, hy);
  ctx.quadraticCurveTo(21, hy - 7, 32, hy - 1);
  ctx.lineTo(32, hy - 18); ctx.lineTo(-32, hy - 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = HAIR2; ctx.fillRect(-2, hy - 16, 3, 9);

  // 눈
  const ey = hy + 9;
  const blink = (t % 3.4) > 3.27;
  if (hurt || o.lose) {
    ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (const ex of [-11, 11]) {
      ctx.beginPath(); ctx.moveTo(ex - 4, ey - 3); ctx.lineTo(ex + 4, ey + 3); ctx.moveTo(ex + 4, ey - 3); ctx.lineTo(ex - 4, ey + 3); ctx.stroke();
    }
  } else if (o.eat) {
    ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (const ex of [-11, 11]) { ctx.beginPath(); ctx.arc(ex, ey + 2, 5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  } else if (blink) {
    ctx.fillStyle = '#3a2418'; ctx.fillRect(-15, ey, 8, 2); ctx.fillRect(7, ey, 8, 2);
  } else {
    const look = (o.face || 0) * 1.2;
    for (const ex of [-11, 11]) {
      ell(ctx, ex, ey, 4.8, 6.2, 0, EYE);
      ell(ctx, ex + look, ey + 1, 2.6, 3.6, 0, '#1e1410');
      circle(ctx, ex - 1.6 + look, ey - 2.4, 1.7, '#fff');
    }
  }
  // 볼
  ell(ctx, -19 * cheek, hy + 17, 5, 3, 0, 'rgba(255,130,140,.45)');
  ell(ctx, 19 * cheek, hy + 17, 5, 3, 0, 'rgba(255,130,140,.45)');
  // 입
  if (o.eat) {
    ell(ctx, 0, hy + 20, 6, 6.5, 0, '#8a3a3a');
    ell(ctx, 0, hy + 23, 3.5, 2.5, 0, '#ff8a8a');
  } else if (hurt || o.lose) {
    ctx.strokeStyle = '#7a3a2a'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, hy + 24, 3.5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  } else {
    // 햄스터 앞니
    ctx.strokeStyle = '#7a3a2a'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, hy + 18); ctx.quadraticCurveTo(-2, hy + 21, 0, hy + 18.5); ctx.quadraticCurveTo(2, hy + 21, 4, hy + 18); ctx.stroke();
    if ((o.ear || 'hamster') === 'hamster') { ctx.fillStyle = '#fff'; ctx.fillRect(-2, hy + 19, 4, 3); }
  }

  hat(ctx, o.hat || 'none', hy, t);
  ctx.restore();
}

function ears(ctx, ear, hy, t) {
  const inner = '#ffc0cc';
  const wig = Math.sin(t * 1.7) * 0.05;
  for (const side of [-1, 1]) {
    ctx.save();
    switch (ear) {
      case 'hamster':
        circle(ctx, side * 24, hy - 26, 12, HAIR);
        circle(ctx, side * 24, hy - 26, 7, inner);
        break;
      case 'bear':
        circle(ctx, side * 25, hy - 26, 12, HAIR2);
        circle(ctx, side * 25, hy - 26, 6.5, '#e8c2a0');
        break;
      case 'cat':
      case 'fox': {
        const h = ear === 'fox' ? 32 : 24, w = ear === 'fox' ? 13 : 12;
        ctx.translate(side * 18, hy - 26);
        ctx.rotate(side * (0.32 + wig));
        ctx.fillStyle = HAIR;
        ctx.beginPath(); ctx.moveTo(-w, 9); ctx.lineTo(0, -h); ctx.lineTo(w, 9); ctx.closePath(); ctx.fill();
        ctx.fillStyle = ear === 'fox' ? '#fff3e6' : inner;
        ctx.beginPath(); ctx.moveTo(-w * 0.55, 9); ctx.lineTo(0, -h * 0.7); ctx.lineTo(w * 0.55, 9); ctx.closePath(); ctx.fill();
        break;
      }
      case 'rabbit':
        ctx.translate(side * 13, hy - 30);
        ctx.rotate(side * (0.16 + wig * 2));
        ell(ctx, 0, -24, 9, 28, 0, '#fffaf4');
        ell(ctx, 0, -22, 4.5, 20, 0, inner);
        break;
    }
    ctx.restore();
  }
}

function hat(ctx, id, hy, t) {
  switch (id) {
    case 'ribbon':
      ctx.save(); ctx.translate(20, hy - 24); ctx.rotate(0.3);
      ctx.fillStyle = '#ff5c93';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-14, -9); ctx.lineTo(-14, 9); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(14, -9); ctx.lineTo(14, 9); ctx.closePath(); ctx.fill();
      circle(ctx, 0, 0, 4.5, '#ff8fb5');
      ctx.restore();
      break;
    case 'flower':
      ctx.save(); ctx.translate(-20, hy - 22);
      for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.3; circle(ctx, Math.cos(a) * 6, Math.sin(a) * 6, 5, '#fff3a8'); }
      circle(ctx, 0, 0, 4, '#ff9f43');
      ctx.restore();
      break;
    case 'chef':
      ctx.fillStyle = '#ffffff';
      rr(ctx, -20, hy - 44, 40, 14, 3); ctx.fill();
      circle(ctx, -12, hy - 52, 11, '#fff'); circle(ctx, 0, hy - 58, 13, '#fff'); circle(ctx, 12, hy - 52, 11, '#fff');
      ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 1.5; rr(ctx, -20, hy - 44, 40, 14, 3); ctx.stroke();
      break;
    case 'phones':
      ctx.strokeStyle = '#3b3f52'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, hy - 4, 37, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#3b3f52'; rr(ctx, side * 36 - 6, hy - 8, 12, 22, 5); ctx.fill();
        ctx.fillStyle = '#7ad7ff'; rr(ctx, side * 36 - 3, hy - 4, 6, 14, 3); ctx.fill();
      }
      break;
    case 'crown': {
      ctx.save(); ctx.translate(0, hy - 36);
      ctx.shadowColor = '#ffe27a'; ctx.shadowBlur = 8;
      ctx.fillStyle = '#ffcc33';
      ctx.beginPath(); ctx.moveTo(-16, 6); ctx.lineTo(-18, -10); ctx.lineTo(-8, -2); ctx.lineTo(0, -14); ctx.lineTo(8, -2); ctx.lineTo(18, -10); ctx.lineTo(16, 6); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
      circle(ctx, 0, -1, 3, '#ff5c93'); circle(ctx, -10, 2, 2.2, '#7ad7ff'); circle(ctx, 10, 2, 2.2, '#7ad7ff');
      ctx.restore();
      break;
    }
  }
}
