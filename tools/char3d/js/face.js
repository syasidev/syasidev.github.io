// 얼굴 그림 (눈·눈썹·입·볼). 캔버스에 그려 머리 둘레에 입힌다.
import { FACE } from './build.js';
import { lerp, clamp } from './sdf.js';

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], t)).toString(16).padStart(2, '0')).join(''); };
const alpha = (h, a) => `rgba(${rgb(h).join(',')},${a})`;

// 눈 모양: 안쪽 끝·바깥 끝 높이, 위·아래 부풀기(눈 높이 비율), 가로·세로 배율
const EYE = {
  round: { w: 1, h: 1.12, i: 0.08, o: 0.12, u: 1, d: 0.86, iw: 0.7 },
  almond: { w: 1.1, h: 0.94, i: -0.1, o: 0.24, u: 0.96, d: 0.8, iw: 0.62 },
  droop: { w: 1.05, h: 1.0, i: 0.2, o: -0.14, u: 0.95, d: 0.82, iw: 0.66 },
  sharp: { w: 1.14, h: 0.76, i: -0.16, o: 0.42, u: 0.8, d: 0.76, iw: 0.56 },
  sleepy: { w: 1.06, h: 0.9, i: 0.16, o: 0.12, u: 0.42, d: 0.86, iw: 0.66 },
  star: { w: 1.08, h: 1.2, i: 0.02, o: 0.2, u: 1, d: 0.88, iw: 0.74, star: true },
  simple: { w: 0.92, h: 0.74, i: 0, o: 0.1, u: 0.82, d: 0.66, iw: 0.56, plain: true }
};
const EXPR = {
  none: {}, happy: { eye: 'smile', mouth: 'grin', by: 0.35 }, laugh: { eye: 'squeeze', mouth: 'laugh', by: 0.5 }, wow: { open: 1.16, ir: 0.8, mouth: 'o', by: 1 },
  angry: { brow: 'angry', mouth: 'grit', by: -0.5, lid: 0.25 }, sad: { brow: 'sad', mouth: 'frown', by: 0.2, tear: true }, wink: { wink: true, mouth: 'grin' }, sleep: { eye: 'closed', mouth: 'small', by: -0.1 }
};

export function drawFace(cv, c, blink = false) {
  const S = cv.width, x = cv.getContext('2d'), f = c.face, E = EXPR[f.expr] || {};
  x.clearRect(0, 0, S, S);
  const U = S / (FACE.y1 - FACE.y0), X = (v) => S / 2 + (v / (0.44 * FACE.A * 2)) * S, Y = (v) => S - (v - FACE.y0) * U; // v = 머리 단위
  x.lineCap = x.lineJoin = 'round';
  const t = clamp((c.body.r - 2.5) / 5, 0, 1), skinD = mix(c.body.skin, '#6a2418', 0.42), ink = mix(mix(c.hair.c, '#20141c', 0.72), '#20141c', 0.2);
  const ex = 0.19 + f.ex * 0.035, ey = 0.415 + f.ey * 0.05 + 0.02 * t, ew = 0.172 * f.es * f.ew * lerp(1.06, 0.86, t), eh = 0.2 * f.es * lerp(1.08, 0.72, t);
  /* 볼 */
  if (f.blush > 0) for (const s of [1, -1]) { const cx = X(s * (ex + 0.075)), cy = Y(ey - eh * 0.5 - 0.065), r = 0.088 * U, g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, alpha(f.blushC, 0.62 * f.blush)); g.addColorStop(0.5, alpha(f.blushC, 0.4 * f.blush)); g.addColorStop(1, alpha(f.blushC, 0)); x.save(); x.translate(cx, cy); x.scale(1.15, 0.72); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.restore(); }
  if (f.frec > 0) { x.fillStyle = alpha(skinD, 0.5 * f.frec); for (const s of [1, -1]) for (const [a, b, r] of [[0.07, 0.3, 1], [0.1, 0.283, 0.8], [0.125, 0.306, 1.1], [0.155, 0.286, 0.9], [0.18, 0.304, 1], [0.095, 0.318, 0.7]]) { x.beginPath(); x.arc(X(s * (a + (s > 0 ? 0.006 : 0))), Y(b + (s > 0 ? 0.004 : 0)), r * 0.0062 * U, 0, 7); x.fill(); } }
  /* 눈 */
  const style = f.eye;
  for (const s of [1, -1]) {
    const cx = X(s * ex), cy = Y(ey), w = ew * U, h = eh * U, closed = blink && !E.eye;
    x.save(); x.translate(cx, cy); x.scale(s, 1); x.rotate(-f.et * 0.16);
    const wink = E.wink && s < 0, mode = wink ? 'smile' : E.eye || (closed ? 'closed' : style === 'smile' ? 'smile' : null);
    const lw = 0.0145 * U * lerp(0.9, 1.1, f.lash / 2);
    if (mode) {
      x.strokeStyle = ink; x.lineWidth = lw * 1.25; x.beginPath();
      if (mode === 'smile') { x.moveTo(-w * 0.5, h * 0.16); x.quadraticCurveTo(0, -h * 0.5, w * 0.5, h * 0.16); }
      else if (mode === 'squeeze') { x.moveTo(-w * 0.34, 0); x.lineTo(w * 0.42, -h * 0.26); x.moveTo(-w * 0.34, 0); x.lineTo(w * 0.42, h * 0.26); }
      else { x.moveTo(-w * 0.5, h * 0.08); x.quadraticCurveTo(0, h * 0.42, w * 0.5, h * 0.06); }
      x.stroke();
      if (f.lash > 0.8 && mode !== 'squeeze') { x.lineWidth = lw * 0.8; x.beginPath(); const dn = mode === 'closed'; for (const a of [0.34, 0.5]) { const yy = dn ? h * (0.16 - (a - 0.34) * 0.5) : h * (0.02 + (a - 0.34) * 0.8); x.moveTo(w * a, yy); x.lineTo(w * (a + 0.13), yy + (dn ? 0.1 : -0.07) * h); } x.stroke(); }
      x.restore(); continue;
    }
    if (style === 'dot') { x.fillStyle = mix(f.eyeC, '#140c10', 0.72); const k = E.open || 1; x.beginPath(); x.ellipse(0, 0, w * 0.27 * k, h * 0.33 * k, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-w * 0.07 * s, -h * 0.13, w * 0.085, 0, 7); x.fill(); x.restore(); continue; }
    const e = EYE[style], W = (w * e.w) / 2, H = (h * e.h * (E.open || 1)) / 2, u = e.u * (1 - (E.lid || 0)), iy = -e.i * H, oy = -e.o * H;
    const top = () => { x.bezierCurveTo(-W * 0.72, -H * u * 1.28, W * 0.5, -H * u * 1.36, W, oy); }, bot = () => { x.bezierCurveTo(W * 0.72, H * e.d * 1.22, -W * 0.56, H * e.d * 1.26, -W, iy); };
    const shape = () => { x.beginPath(); x.moveTo(-W, iy); top(); bot(); x.closePath(); };
    x.save(); shape(); x.clip();
    x.fillStyle = '#fff'; x.fillRect(-W * 2, -H * 2, W * 4, H * 4);
    /* 눈동자 */
    const ih = H * 0.98 * f.ir * (E.ir || 1), iw = Math.min(W * e.iw * 1.02 * f.ir * (E.ir || 1), ih), ic = f.eyeC, icy = H * 0.02, icx = -W * 0.05;
    const g = x.createLinearGradient(0, icy - ih, 0, icy + ih); g.addColorStop(0, mix(ic, '#120a14', 0.72)); g.addColorStop(0.42, mix(ic, '#1c1020', 0.22)); g.addColorStop(0.72, ic); g.addColorStop(1, mix(ic, '#ffffff', 0.5));
    x.fillStyle = mix(ic, '#120a14', 0.78); x.beginPath(); x.ellipse(icx, icy, iw, ih, 0, 0, 7); x.fill();
    x.fillStyle = g; x.beginPath(); x.ellipse(icx, icy, iw * 0.9, ih * 0.93, 0, 0, 7); x.fill();
    if (!e.plain) { x.save(); x.beginPath(); x.ellipse(icx, icy, iw * 0.9, ih * 0.93, 0, 0, 7); x.clip(); const g2 = x.createRadialGradient(icx, icy + ih * 0.72, 0, icx, icy + ih * 0.72, iw * 1.1); g2.addColorStop(0, alpha(mix(ic, '#ffffff', 0.7), 0.85)); g2.addColorStop(1, alpha(mix(ic, '#ffffff', 0.7), 0)); x.fillStyle = g2; x.fillRect(-W * 2, -H * 2, W * 4, H * 4); x.restore(); }
    x.fillStyle = mix(ic, '#0c0610', 0.88); x.beginPath(); x.ellipse(icx, icy - ih * 0.04, iw * 0.42, ih * 0.44, 0, 0, 7); x.fill();
    /* 윗그늘 */
    const g3 = x.createLinearGradient(0, -H * u, 0, -H * u * 0.1); g3.addColorStop(0, 'rgba(60,40,80,.5)'); g3.addColorStop(1, 'rgba(60,40,80,0)'); x.fillStyle = g3; x.fillRect(-W * 2, -H * 2, W * 4, H * 2.2);
    /* 반짝임 (두 눈 모두 같은 쪽) */
    x.fillStyle = '#fff'; const hx = icx - iw * 0.34 * s;
    if (e.star) { const r = iw * 0.44; x.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 - Math.PI / 2, q = i % 2 ? r * 0.3 : r; x.lineTo(hx + Math.cos(a) * q, icy - ih * 0.36 + Math.sin(a) * q * 1.15); } x.fill(); }
    else { x.beginPath(); x.ellipse(hx, icy - ih * 0.4, iw * 0.28, ih * 0.22, 0, 0, 7); x.fill(); }
    if (!e.plain) { x.globalAlpha = 0.9; x.beginPath(); x.ellipse(icx + iw * 0.4 * s, icy + ih * 0.42, iw * 0.13, ih * 0.1, 0, 0, 7); x.fill(); x.globalAlpha = 1; }
    x.restore();
    /* 속눈썹 줄: 바깥으로 갈수록 두껍게 */
    x.fillStyle = ink; x.beginPath(); x.moveTo(-W * 1.03, iy + lw * 0.25); top(); const wx = W * (1.06 + 0.07 * f.lash), wy = oy - H * 0.12 * f.lash;
    x.lineTo(wx, wy); x.bezierCurveTo(W * 0.62, -H * u * 1.36 - lw * 2.0, -W * 0.72, -H * u * 1.28 - lw * 1.5, -W * 1.03, iy + lw * 0.25); x.fill();
    if (f.lash > 1) { x.strokeStyle = ink; x.lineWidth = lw * 0.62; x.beginPath(); for (const [a, b] of [[0.84, 0.5], [0.66, 0.78]]) { x.moveTo(W * a, lerp(oy, -H * u, b) ); x.lineTo(W * (a + 0.24), lerp(oy, -H * u, b) - H * 0.24 * (f.lash - 0.5)); } x.stroke(); }
    x.strokeStyle = alpha(ink, 0.55); x.lineWidth = lw * 0.5; x.beginPath(); x.moveTo(W, oy); x.bezierCurveTo(W * 0.72, H * e.d * 1.22, W * 0.1, H * e.d * 1.1, -W * 0.25, H * e.d * 0.93); x.stroke();
    if (!e.plain) { x.strokeStyle = alpha(skinD, 0.6); x.lineWidth = lw * 0.42; x.beginPath(); x.moveTo(-W * 0.7, -H * u * 0.86 - lw * 2.6); x.bezierCurveTo(-W * 0.3, -H * u * 1.16 - lw * 2.8, W * 0.5, -H * u * 1.2 - lw * 2.8, W * 1.0, oy - lw * 3.1); x.stroke(); }
    x.restore();
    if (E.tear) { x.fillStyle = 'rgba(140,205,255,.9)'; x.beginPath(); const tx = cx + s * w * 0.3, ty = cy + h * 0.5; x.moveTo(tx, ty); x.quadraticCurveTo(tx + w * 0.14, ty + h * 0.34, tx, ty + h * 0.38); x.quadraticCurveTo(tx - w * 0.14, ty + h * 0.34, tx, ty); x.fill(); }
  }
  /* 눈썹 */
  const br = E.brow || f.brow;
  if (br !== 'none') {
    const col = f.browOwn ? f.browC : mix(c.hair.c, '#1a1016', 0.35), by = ey + eh * 0.5 + 0.062 + f.by * 0.035 + (E.by || 0) * 0.03, bw = 0.092 * lerp(1, f.es, 0.5);
    const T = { soft: [0, 0.2, 0, 1], flat: [0, 0.02, 0, 1.1], arch: [-0.1, 0.62, -0.1, 0.9], thick: [-0.05, 0.16, 0.1, 1.9], thin: [0, 0.3, 0, 0.55], angry: [-0.5, 0.1, 0.4, 1.25], sad: [0.42, 0.12, -0.34, 1] }[br];
    for (const s of [1, -1]) { const q = bw * U, th = 0.0135 * U * T[3]; x.save(); x.translate(X(s * (ex + 0.006)), Y(by)); x.scale(s, 1); x.fillStyle = col; const a = -T[0] * q * 0.62, b = -T[2] * q * 0.62, m = -T[1] * q * 0.95; x.beginPath(); x.moveTo(-q, a + th * 0.7); x.quadraticCurveTo(-q * 1.08, a - th * 0.6, -q * 0.9, a - th * 0.8); x.quadraticCurveTo(q * 0.1, m + (a + b) / 2 - th * 1.2, q, b); x.quadraticCurveTo(q * 0.1, m + (a + b) / 2 + th * 0.9, -q, a + th * 0.7); x.fill(); x.restore(); }
  }
  /* 입 */
  const m = E.mouth || f.mouth, my = Y(0.205 + f.my * 0.03), q = 0.062 * f.ms * U * lerp(1, 1.15, t), ln = 0.0115 * U, inkM = mix(skinD, '#3a1018', 0.45);
  x.save(); x.translate(S / 2, my); x.strokeStyle = inkM; x.lineWidth = ln; x.fillStyle = '#8a2f3c'; const P = new Path2D();
  const openMouth = (w, top, d, teeth = true) => { P.moveTo(-w, top); P.quadraticCurveTo(0, top + d * 0.22, w, top); P.bezierCurveTo(w * 0.92, d * 1.28, -w * 0.92, d * 1.28, -w, top); P.closePath(); x.fill(P); x.save(); x.clip(P); x.fillStyle = f.lipC; x.beginPath(); x.ellipse(0, d * 1.08, w * 0.72, d * 0.5, 0, 0, 7); x.fill(); if (teeth) { x.fillStyle = '#fff'; x.fillRect(-w, top - d, w * 2, d * 1.28); } x.restore(); x.stroke(P); };
  const line = (fn) => { x.beginPath(); fn(); x.stroke(); };
  if (m === 'smile') line(() => { x.moveTo(-q, -q * 0.12); x.quadraticCurveTo(0, q * 0.66, q, -q * 0.12); });
  else if (m === 'grin') openMouth(q * 1.15, -q * 0.28, q * 1.0);
  else if (m === 'laugh') openMouth(q * 1.45, -q * 0.4, q * 1.5);
  else if (m === 'open') openMouth(q * 0.72, -q * 0.25, q * 0.95, false);
  else if (m === 'o') { x.beginPath(); x.ellipse(0, q * 0.1, q * 0.42, q * 0.6, 0, 0, 7); x.fill(); x.stroke(); }
  else if (m === 'grit') { const r = new Path2D(); r.roundRect(-q * 0.95, -q * 0.32, q * 1.9, q * 0.72, q * 0.26); x.fillStyle = '#fff'; x.fill(r); x.stroke(r); x.lineWidth = ln * 0.6; line(() => { x.moveTo(-q * 0.95, q * 0.04); x.lineTo(q * 0.95, q * 0.04); for (const a of [-0.45, 0, 0.45]) { x.moveTo(a * q, -q * 0.3); x.lineTo(a * q, q * 0.38); } }); }
  else if (m === 'cat') line(() => { x.moveTo(-q, -q * 0.1); x.quadraticCurveTo(-q * 0.5, q * 0.62, 0, 0); x.quadraticCurveTo(q * 0.5, q * 0.62, q, -q * 0.1); });
  else if (m === 'small') line(() => { x.moveTo(-q * 0.38, 0); x.quadraticCurveTo(0, q * 0.26, q * 0.38, 0); });
  else if (m === 'flat') line(() => { x.moveTo(-q * 0.8, 0); x.lineTo(q * 0.8, 0); });
  else if (m === 'frown') line(() => { x.moveTo(-q * 0.8, q * 0.3); x.quadraticCurveTo(0, -q * 0.4, q * 0.8, q * 0.3); });
  else if (m === 'smirk') line(() => { x.moveTo(-q * 0.8, q * 0.12); x.quadraticCurveTo(q * 0.3, q * 0.42, q, -q * 0.34); });
  else if (m === 'tongue') { x.fillStyle = mix(f.lipC, '#ffffff', 0.15); x.beginPath(); x.moveTo(-q * 0.05, q * 0.16); x.lineTo(q * 0.62, q * 0.06); x.quadraticCurveTo(q * 0.72, q * 0.95, q * 0.3, q * 0.92); x.quadraticCurveTo(-q * 0.08, q * 0.9, -q * 0.05, q * 0.16); x.fill(); x.lineWidth = ln * 0.7; x.stroke(); x.lineWidth = ln; line(() => { x.moveTo(-q, -q * 0.12); x.quadraticCurveTo(0, q * 0.5, q, -q * 0.12); }); }
  else if (m === 'lips') { x.fillStyle = f.lipC; x.beginPath(); x.moveTo(-q * 0.95, 0); x.quadraticCurveTo(-q * 0.4, -q * 0.42, -q * 0.16, -q * 0.36); x.quadraticCurveTo(0, -q * 0.26, q * 0.16, -q * 0.36); x.quadraticCurveTo(q * 0.4, -q * 0.42, q * 0.95, 0); x.quadraticCurveTo(0, q * 1.02, -q * 0.95, 0); x.fill(); x.strokeStyle = mix(f.lipC, '#3a1018', 0.55); x.lineWidth = ln * 0.75; line(() => { x.moveTo(-q * 0.95, 0); x.quadraticCurveTo(-q * 0.3, q * 0.16, 0, q * 0.06); x.quadraticCurveTo(q * 0.3, q * 0.16, q * 0.95, 0); }); x.fillStyle = 'rgba(255,255,255,.4)'; x.beginPath(); x.ellipse(-q * 0.2, q * 0.36, q * 0.2, q * 0.07, 0, 0, 7); x.fill(); }
  x.restore();
  return cv;
}

/* ---------- 옷 무늬와 글자 ---------- */
export function drawPattern(cv, kind, a, b) {
  const S = cv.width, x = cv.getContext('2d'); x.fillStyle = a; x.fillRect(0, 0, S, S); x.fillStyle = b;
  const h = S / 2, tile = (f) => { for (const [cx, cy] of [[0.25, 0.25], [0.75, 0.75]]) f(cx * S, cy * S); };
  if (kind === 'stripe') { x.fillRect(0, 0, S, S * 0.2); x.fillRect(0, h, S, S * 0.2); }
  if (kind === 'vline') for (let i = 0; i < 4; i++) x.fillRect((i * S) / 4, 0, S * 0.07, S);
  if (kind === 'check') { x.globalAlpha = 0.45; x.fillRect(0, 0, S, S * 0.36); x.fillRect(0, 0, S * 0.36, S); x.globalAlpha = 0.9; x.fillRect(0, S * 0.66, S, S * 0.045); x.fillRect(S * 0.66, 0, S * 0.045, S); x.globalAlpha = 1; }
  if (kind === 'dot') tile((cx, cy) => { x.beginPath(); x.arc(cx, cy, S * 0.11, 0, 7); x.fill(); });
  if (kind === 'star') tile((cx, cy) => { x.beginPath(); for (let i = 0; i < 10; i++) { const t = (i * Math.PI) / 5 - Math.PI / 2, r = S * (i % 2 ? 0.062 : 0.145); x.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r); } x.fill(); });
  if (kind === 'heart') tile((cx, cy) => { const r = S * 0.13; x.beginPath(); x.moveTo(cx, cy + r); x.bezierCurveTo(cx - r * 1.9, cy - r * 0.2, cx - r * 0.9, cy - r * 1.4, cx, cy - r * 0.45); x.bezierCurveTo(cx + r * 0.9, cy - r * 1.4, cx + r * 1.9, cy - r * 0.2, cx, cy + r); x.fill(); });
  if (kind === 'camo') { const cols = [b, mix(a, b, 0.5), mix(b, '#000000', 0.35)]; for (let i = 0; i < 15; i++) { x.fillStyle = cols[i % 3]; const cx = (Math.abs(Math.sin(i * 91.7 + 1) * 437.5) % 1) * S, cy = ((i + 0.5) / 15) * S; for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { x.beginPath(); x.ellipse(cx + dx, cy + dy, S * (0.08 + (i % 4) * 0.018), S * (0.05 + (i % 3) * 0.014), i, 0, 7); x.ellipse(cx + dx + S * 0.07, cy + dy + S * 0.03, S * 0.06, S * 0.05, 0, 0, 7); x.fill(); } } }
  return cv;
}
export function drawText(cv, s, col) {
  const S = cv.width, x = cv.getContext('2d'); x.clearRect(0, 0, S, S); if (!s) return cv;
  let fs = S * 0.5; const font = () => (x.font = `900 ${fs}px "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`); font();
  const w = x.measureText(s).width; if (w > S * 0.86) { fs *= (S * 0.86) / w; font(); }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(s, S / 2, S / 2); return cv;
}
