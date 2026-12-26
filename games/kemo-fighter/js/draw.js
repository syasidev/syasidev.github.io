// 케모미미 달빛 격투대회: 선수 그림(관절이 움직이는 꼬마), 날아가는 것, 불꽃
// 그림체는 공용 char.js의 drawChibi와 같은 비율(발 0, 머리 -100, 머리 반지름 32)로 맞추고, 팔다리만 자세표로 움직인다.
import { rr } from '../../../assets/kemo/char.js';

const SKIN = '#ffe6d2', TAU = Math.PI * 2;
const c = (x, px, py, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(px, py, Math.max(0, r), 0, TAU); x.fill(); };
const el = (x, px, py, rx, ry, rot, f) => { x.fillStyle = f; x.beginPath(); x.ellipse(px, py, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); x.fill(); };
const ln = (x, pts, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); };

// ───────────── 자세 ─────────────
// r 기울기, bx/by 몸 이동, hx/hy 머리 이동, f/b 앞손·뒷손, lf/lb 앞발·뒷발, sq 눌림, wa 무기 각도
const BASE = { r: 0, bx: 0, by: 0, hx: 3, hy: 0, f: [27, -52], b: [13, -46], lf: [12, 0], lb: [-13, 0], sq: 1, wa: -0.9, fl: 1 };
const P = (o) => ({ ...BASE, ...o });
const AIR = P({ r: -0.05, f: [26, -66], b: [-20, -62], lf: [12, -12], lb: [-12, -6] });
const CR = P({ r: 0.1, by: 15, sq: 0.84, hy: 13, hx: 5, f: [28, -44], b: [16, -38], lf: [18, 0], lb: [-20, 0], wa: -0.5 });
const C2 = (o) => ({ ...CR, ...o });
// 공격 자세: [힘 모으기, 때리기, (때린 뒤)]
const A = {
  jab: [P({ r: -0.08, f: [10, -54], b: [16, -48] }), P({ r: 0.12, bx: 5, f: [62, -58], b: [8, -48], lf: [20, 0], wa: 0.05 })],
  cross: [P({ r: -0.12, b: [-14, -54] }), P({ r: 0.2, bx: 9, f: [12, -50], b: [66, -56], lf: [20, 0], lb: [-20, 0], wa: 0.3 })],
  kick: [P({ r: -0.12, lf: [4, -14], f: [18, -54] }), P({ r: -0.28, bx: 4, lf: [66, -46], f: [2, -62], b: [-18, -56], lb: [-6, 0], wa: -1.6 })],
  strong: [P({ r: -0.32, bx: -6, f: [-20, -74], b: [-24, -56], lb: [-20, 0], wa: -2.6 }), P({ r: 0.34, bx: 14, by: 3, f: [70, -48], b: [52, -40], lf: [30, 0], lb: [-24, 0], wa: 0.7 })],
  airkick: [P({ ...AIR, lf: [10, -20] }), P({ ...AIR, r: -0.1, lf: [54, -18], lb: [-6, -22], f: [16, -64], wa: 0.4 })],
  dive: [P({ ...AIR, r: -0.3, f: [-8, -104], b: [-12, -92], wa: -2.4 }), P({ ...AIR, r: 0.55, f: [56, -22], b: [44, -28], lf: [0, -24], lb: [-16, -26], wa: 0.9 })],
  grab: [P({ f: [18, -66], b: [16, -44] }), P({ r: 0.18, bx: 8, f: [54, -66], b: [50, -42], lf: [22, 0] })],
  toss: [P({ r: -0.1, f: [34, -62], b: [32, -44] }), P({ r: -0.42, f: [-44, -76], b: [-40, -58], lf: [20, 0], lb: [-16, 0] })],
  flurry: [P({ r: -0.05, bx: -2 }), P({ r: 0.16, bx: 9, lf: [22, 0], lb: [-20, 0] })],
  upper: [P({ r: 0.12, by: 12, sq: 0.92, f: [14, -26], b: [6, -44] }), P({ r: -0.2, f: [34, -124], b: [-8, -44], lf: [14, -22], lb: [-8, -2], hy: -3 })],
  rush: [P({ r: -0.15, by: 6, f: [-14, -50], b: [-18, -44] }), P({ r: 0.42, bx: 8, f: [62, -50], b: [-22, -46], lf: [26, -4], lb: [-30, -6] })],
  cast: [P({ r: -0.2, f: [-4, -60], b: [-12, -52] }), P({ r: 0.14, bx: 5, f: [58, -58], b: [48, -48], lf: [20, 0] })],
  castup: [P({ by: 6, sq: 0.95, f: [16, -40], b: [6, -40] }), P({ r: -0.08, hy: -2, f: [32, -112], b: [-28, -112], lf: [16, 0], lb: [-16, 0] })],
  throw: [P({ r: -0.28, f: [-24, -92], b: [24, -56] }), P({ r: 0.24, bx: 6, f: [58, -66], b: [-10, -44], lf: [22, 0] })],
  spit: [P({ r: -0.2, hy: 2, f: [22, -78], b: [16, -76] }), P({ r: 0.18, hx: 10, f: [10, -46], b: [-12, -46], lf: [18, 0] })],
  slash: [P({ r: -0.3, f: [-20, -92], b: [-12, -80], wa: -2.7 }), P({ r: 0.26, bx: 10, f: [60, -44], b: [36, -44], lf: [28, 0], lb: [-22, 0], wa: 0.7 })],
  dashslash: [P({ r: 0.22, by: 10, sq: 0.94, f: [-14, -44], b: [-4, -40], lf: [22, 0], lb: [-26, 0], wa: 2.7 }), P({ r: 0.4, bx: 8, by: 6, f: [58, -62], b: [-22, -50], lf: [32, 0], lb: [-34, -4], wa: -0.2 })],
  issen: [P({ r: 0.16, by: 12, sq: 0.93, f: [-16, -40], b: [-6, -38], lf: [24, 0], lb: [-26, 0], wa: 2.8 }), P({ r: 0.3, bx: 6, by: 8, f: [60, -58], b: [-24, -48], lf: [32, 0], lb: [-32, 0], wa: -0.1 })],
  pound: [P({ r: -0.24, hy: -2, f: [-2, -128], b: [-16, -124] }), P({ r: 0.4, bx: 8, by: 8, f: [46, -10], b: [34, -8], lf: [22, 0], lb: [-22, 0] })],
  hug: [P({ r: -0.1, f: [36, -84], b: [22, -28] }), P({ r: 0.24, bx: 8, f: [54, -76], b: [50, -36], lf: [24, 0] })],
  hughold: [P({ r: -0.1, f: [36, -54], b: [32, -44], lf: [16, 0], lb: [-18, 0] }), P({ r: -0.18, f: [34, -56], b: [32, -46], lf: [18, 0], lb: [-18, 0] })],
  bodyslam: [P({ ...AIR, r: -0.2, f: [30, -100], b: [-30, -100] }), P({ r: 0.5, sq: 0.86, by: 10, f: [46, -20], b: [-44, -20], lf: [24, -6], lb: [-28, -6] })],
  airkick2: [P({ r: -0.1, by: 8, sq: 0.94 }), P({ ...AIR, r: -0.5, lf: [58, -34], lb: [36, -14], f: [-10, -70], b: [-26, -56] })],
  syringe: [P({ r: -0.2, f: [-6, -54], b: [-18, -50], lb: [-20, 0] }), P({ r: 0.26, bx: 10, f: [50, -50], b: [24, -48], lf: [28, 0], lb: [-24, 0] })],
  headbutt: [P({ r: -0.1, by: 8, f: [-12, -44], b: [-18, -40] }), P({ r: 0.78, bx: 6, hx: 12, hy: 4, f: [-20, -44], b: [-26, -38], lf: [16, -2], lb: [-28, -8] })],
  dogrun: [P({ r: 0.2, by: 10, sq: 0.94 }), P({ r: 0.95, by: 4, hx: 14, hy: 8, f: [36, -14], b: [24, -12], lf: [4, -4], lb: [-26, -8] })],
  wheel: [P({ by: 6, sq: 0.94 }), P({ r: 0, sq: 0.95, lf: [14, -6], lb: [-14, -2] })],
  stone: [P({ ...AIR, f: [22, -90], b: [-22, -90] }), P({})],
  bell: [P({ f: [14, -56], b: [6, -56] }), P({})],
  stance: [P({ r: -0.06, by: 4, f: [30, -70], b: [-22, -40], lf: [18, 0], lb: [-20, 0] }), P({ r: -0.06, by: 4, f: [32, -74], b: [-24, -40], lf: [18, 0], lb: [-20, 0] })],
  slide: [P({ by: 14, sq: 0.9 }), P({ r: -1.1, by: 16, lf: [50, -14], lb: [30, -6], f: [-6, -60], b: [-22, -40] })],
  night: [P({ r: 0.3, by: 6 }), P({ r: 0.35, bx: 8, f: [58, -64], b: [44, -40], lf: [26, 0], lb: [-26, -4] })],
  tails: [P({ by: 8, sq: 0.94, f: [14, -40], b: [8, -40] }), P({ r: 0.1, f: [40, -80], b: [-36, -80], lf: [18, 0], lb: [-18, 0] })],
  cjab: [CR, C2({ r: 0.2, bx: 5, f: [60, -34], wa: 0.2 })],
  ckick: [CR, C2({ r: -0.16, lf: [62, -8], f: [10, -44], b: [-16, -34], wa: 0.3 })],
  csweep: [C2({ r: 0.24, f: [6, -30], lf: [4, 0], wa: -2.2 }), C2({ r: -0.34, bx: 2, lf: [78, -3], lb: [-14, 0], f: [-6, -40], b: [-30, -20], wa: 0.35 })],
  cspin: [C2({ r: 0.2 }), C2({ r: -0.2, lf: [70, -4], lb: [-16, 0], f: [16, -50], b: [-30, -46] })],
  cplace: [CR, C2({ r: 0.34, bx: 6, f: [48, -12], b: [34, -14] })],
  cscratch: [C2({ f: [-10, -50] }), C2({ r: 0.4, bx: 10, f: [62, -18], b: [44, -30], lf: [28, 0], lb: [-28, 0] })],
  upslash: [C2({ r: 0.3, f: [-8, -22], b: [-2, -26], wa: 2.5 }), P({ r: -0.2, bx: 4, f: [36, -112], b: [22, -84], lf: [20, 0], lb: [-18, 0], wa: -1.1 })],
  belly: [P({ r: 0.14, by: 8, sq: 0.92, f: [-6, -40], b: [-16, -40] }), P({ r: -0.36, bx: 20, f: [-16, -78], b: [-28, -70], lf: [18, 0], lb: [-14, 0] })],
  dig: [C2({ r: 0.5, f: [40, -10], b: [30, -8] }), P({ ...AIR, r: -0.15, f: [28, -112], b: [-24, -108] })],
  pot: [C2({}), CR],
  vanish: [P({ by: 8, sq: 0.94, f: [16, -70], b: [10, -66] }), P({ r: -0.25, lf: [62, -48], f: [0, -62], b: [-20, -56] })]
};

function targetPose(f, tick) {
  const t = tick;
  switch (f.pose) {
    case 'win': { const j = Math.abs(Math.sin(t * 0.13)) * 12; return P({ by: -j, f: [30, -116], b: [-28, -112], lf: [11, -j], lb: [-11, -j], hx: 0 }); }
    case 'lose': return P({ r: 0.1, by: 14, sq: 0.9, hy: 6, f: [20, -24], b: [-14, -24], lf: [16, 0], lb: [-18, 0] });
  }
  switch (f.st) {
    case 'walk': { const s = Math.sin(t * 0.3) * 13; return P({ ...(f.bk ? { f: [30, -76], b: [24, -58], hx: -1 } : {}), r: f.bk ? -0.07 : 0.04, by: -Math.abs(Math.cos(t * 0.3)) * 2, lf: [s + 2, -Math.max(0, Math.cos(t * 0.3)) * 7], lb: [-s - 2, -Math.max(0, -Math.cos(t * 0.3)) * 7] }); }
    case 'dash': return P({ r: f.dash === f.face ? 0.32 : -0.22, by: 4, f: [22, -48], b: [-18, -46], lf: [24, -4], lb: [-28, -2] });
    case 'crouch': return f.bk ? C2({ r: 0, f: [32, -62], b: [26, -46] }) : CR;
    case 'guard': case 'blocked': if (f.st === 'blocked' && f.cr) return C2({ r: -0.12, f: [32, -62], b: [26, -46] }); return P({ r: f.st === 'blocked' ? -0.2 : -0.06, by: 8, sq: 0.94, hx: -2, hy: 3, f: [30, -76], b: [24, -58], lf: [14, 0], lb: [-18, 0], wa: -1.5 });
    case 'air': return f.vy < 0 ? AIR : P({ ...AIR, f: [24, -84], b: [-24, -84], lf: [10, -4], lb: [-10, -10] });
    case 'land': return P({ by: 12, sq: 0.88 });
    case 'hurt': case 'held': return P({ r: -0.34, bx: -5, hx: -6, f: [22, -36], b: [-22, -70], lf: [14, 0], lb: [-14, 0] });
    case 'stagger': return P({ r: Math.sin(t * 0.2) * 0.16 - 0.1, hy: 3, f: [24, -30], b: [-20, -30] });
    case 'fly': return P({ r: Math.max(-1.7, -0.7 - Math.max(0, f.vy) * 0.09), f: [18, -88], b: [-26, -80], lf: [22, -10], lb: [2, -2] });
    case 'down': case 'ko': return P({ r: -1.55, by: 8, fl: 0, f: [18, -92], b: [-14, -88], lf: [10, 2], lb: [-7, 2], hx: 0 });
    case 'up': return P({ by: 16, sq: 0.86, r: 0.2 });
    case 'move': {
      const m = f.mv, [w, s] = A[m.pose] || [BASE, BASE];
      const H = m.hits, E = m.ev || [], h0 = H.length ? H[0].a : E.length ? E[0].f : 3, h1 = H.length ? H[H.length - 1].b : E.length ? E[E.length - 1].f + 6 : m.dur - 10;
      if (m.pose === 'flurry' || m.pose === 'night') {
        const end = m.hits[m.hits.length - 1].a;
        if (f.f >= end - 7 && f.f < end) return A.strong[0]; if (f.f >= end) return f.f < end + 12 ? A[m.pose === 'night' ? 'strong' : 'upper'][1] : BASE;
        if (f.f < 5) return w; const k = Math.floor(f.f / 3) % 2; return P({ ...s, f: k ? [66, -62] : [14, -52], b: k ? [8, -48] : [62, -48] });
      }
      if (m.pose === 'cspin' && f.f >= h0 - 2 && f.f <= h1 + 3) return Math.floor((f.f - h0 + 2) / 6) % 2 ? C2({ r: 0.2, lf: [16, 0], lb: [-72, -4], f: [34, -46], b: [-14, -50] }) : s;
      if (f.f < h0 - 2) return w;
      if (f.f <= h1 + 5) return s;
      return f.y < 0 ? AIR : m.crouch ? CR : BASE;
    }
  }
  const br = Math.sin(t * 0.075) * 1.6;
  return P({ by: br * 0.6, hy: br * 0.5, f: [27, -52 + br], b: [13, -46 + br] });
}
const FAST = new Set(['move', 'hurt', 'held', 'blocked', 'guard', 'fly']);
// 보이는 자세는 목표 자세를 부드럽게 따라간다
export function updatePose(v, f, tick) {
  const t = targetPose(f, tick), k = FAST.has(f.st) ? 0.5 : 0.28;
  if (!v.p) v.p = structuredClone(t);
  const p = v.p;
  for (const key in t) { if (Array.isArray(t[key])) { p[key][0] += (t[key][0] - p[key][0]) * k; p[key][1] += (t[key][1] - p[key][1]) * k; } else p[key] += (t[key] - p[key]) * k; }
  return p;
}

// ───────────── 선수 ─────────────
// o: { t, alt(같은 친구끼리 싸울 때 옷 색), expr: 'norm'|'mad'|'hurt'|'happy'|'ko'|'calm', flash, form, spin, ghost }
export function drawFighter(x, H, p, px, py, scale, face, o = {}) {
  const ch = H.ch, t = o.t || 0, hair = ch.hair, hair2 = ch.hair2, cloth = o.alt ? H.alt : ch.cloth;
  x.save();
  x.translate(px, py); x.scale(scale * face * H.sz, scale * H.sz);
  if (o.form === 'stone') { stone(x, t); x.restore(); return; }
  if (o.form === 'bell') { bellShape(x); x.restore(); return; }
  if (o.form === 'pot') { potShape(x, t); x.restore(); return; }
  if (o.form === 'mound') { mound(x, t); x.restore(); return; }
  if (o.form === 'wheel') wheelBack(x, t);
  x.translate(p.bx, p.by);
  if (o.spin) { x.translate(0, -52); x.rotate(o.spin); x.translate(0, 52); }
  // 눕거나 기울 때는 엉덩이쯤을 가운데로 돌린다
  x.translate(0, -22); x.rotate(p.r); x.translate(0, 22);
  x.scale(1 / Math.sqrt(p.sq), p.sq);
  tail(x, ch, hair, hair2, t, o);
  if (H.gear === 'sword') cape(x, cloth, t);
  const glove = H.gear === 'boxer' ? (o.alt ? '#5a8ad8' : '#e8435a') : H.gear === 'sword' ? '#3a3560' : hair, pad = H.gear === 'boxer' ? '#fff' : '#ffc0cc';
  const shoe = H.gear === 'boxer' ? glove : '#5a3f33';
  // 뒷팔, 뒷다리
  arm(x, -10, -58, p.b, cloth, glove, pad, 0.9);
  leg(x, -8, p.lb, p, shoe); leg(x, 8, p.lf, p, shoe);
  // 몸
  x.fillStyle = cloth; x.beginPath(); x.moveTo(-13, -68); x.quadraticCurveTo(-24, -44, -21, -18); x.lineTo(21, -18); x.quadraticCurveTo(24, -44, 13, -68); x.closePath(); x.fill();
  x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(-5, -67); x.lineTo(3, -56); x.lineTo(10, -67); x.fill();
  gearBody(x, H, cloth, t);
  // 머리
  head(x, H, ch, hair, hair2, p.hx, -100 + p.hy, t, o.expr || 'norm', o);
  if (H.gear === 'sword' && !o.noWeapon) sword(x, p.f, p.wa);
  if (o.syringe) syringe(x, p.f);
  arm(x, 11, -58, p.f, cloth, glove, pad, 1);
  if (H.gear === 'orb') { c(x, p.f[0] + 3, p.f[1] - 17 + Math.sin(t * 3) * 2, 11, 'rgba(255,120,180,.28)'); c(x, p.f[0] + 3, p.f[1] - 17 + Math.sin(t * 3) * 2, 6.5, '#ff8fc0'); c(x, p.f[0] + 1, p.f[1] - 19 + Math.sin(t * 3) * 2, 2.2, '#fff'); }
  x.restore();
  if (o.form === 'wheel') { x.save(); x.translate(px, py); x.scale(scale * face * H.sz, scale * H.sz); wheelFront(x, t); x.restore(); }
}
function arm(x, sx, sy, h, cloth, glove, pad, k) {
  const mx = (sx + h[0]) / 2 + (h[1] < sy ? 4 : -2), my = (sy + h[1]) / 2 + 5;
  x.strokeStyle = SKIN; x.lineWidth = 9 * k; x.lineCap = 'round'; x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(mx, my, h[0], h[1]); x.stroke();
  x.strokeStyle = cloth; x.lineWidth = 11 * k; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + (mx - sx) * 0.6, sy + (my - sy) * 0.6); x.stroke();
  // 말랑 장갑: 큼직한 앞발
  const a = Math.atan2(h[1] - my, h[0] - mx);
  x.save(); x.translate(h[0], h[1]); x.rotate(a);
  c(x, 2, 0, 11.5 * k, glove);
  c(x, 9, -5.5, 4 * k, glove); c(x, 11.5, 0, 4 * k, glove); c(x, 9, 5.5, 4 * k, glove);
  el(x, 3, 0, 4 * k, 5 * k, 0, pad);
  x.fillStyle = 'rgba(0,0,0,.14)'; x.beginPath(); x.ellipse(-7, 0, 2.4, 7 * k, 0, 0, TAU); x.fill();
  x.restore();
}
function leg(x, hx, ft, p, shoe) {
  const fx = ft[0], fy = ft[1] - Math.max(-6, Math.min(p.by, 20)) * 0.8 * p.fl;
  x.strokeStyle = SKIN; x.lineWidth = 11.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(hx, -22); x.quadraticCurveTo((hx + fx) / 2 + 3, (-22 + fy) / 2 - 2, fx, fy - 7); x.stroke();
  const a = Math.abs(fx - hx) > 30 ? Math.atan2(fy + 15, fx - hx) - 0.9 : 0;
  x.save(); x.translate(fx, fy - 4); x.rotate(a); x.fillStyle = shoe; rr(x, -8, -6, 21, 11, 5.5); x.fill(); x.restore();
}
function tail(x, ch, hair, hair2, t, o) {
  x.save(); x.translate(-15, -32); const sw = Math.sin(t * 3) * 0.15;
  switch (ch.animal) {
    case 'fox': case 'wolf': x.rotate(-1.05 + sw); el(x, 0, -16, 10, 23, 0, hair); el(x, 0, -33, 5.5, 7.5, 0, ch.animal === 'fox' ? '#fff8f0' : '#d9dde6'); break;
    case 'cat': x.strokeStyle = hair; x.lineWidth = 6.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 4); x.quadraticCurveTo(-24, -2, -20, -28 + Math.sin(t * 3) * 4); x.stroke(); break;
    case 'tanuki': x.rotate(-0.95 + sw); el(x, 0, -14, 10.5, 18, 0, hair); el(x, 0, -13, 10, 3, 0, hair2); el(x, 0, -23, 9, 3, 0, hair2); break;
    case 'dog': x.rotate(-0.7 + Math.sin(t * 9) * 0.3); el(x, 0, -11, 5.5, 13, 0, hair); break;
    case 'gumiho': { x.translate(12, 0); const k0 = o.tails || 0; for (let k = 0; k < 9; k++) { x.save(); x.rotate(-1.9 + k * (0.29 + k0 * 0.17) + Math.sin(t * 2 + k) * 0.1); const L = 1 + k0 * 1.0; el(x, 0, -28 * L, 8.5, 22 * L, 0, k % 2 ? hair2 : hair); el(x, 0, -45 * L, 5.5, 7 * L, 0, '#f2a6ce'); x.restore(); } break; }
    default: c(x, -1, 2, ch.animal === 'rabbit' ? 9 : 6, ch.animal === 'rabbit' ? '#fffaf4' : hair);
  }
  x.restore();
}
function gearBody(x, H, cloth, t) {
  switch (H.gear) {
    case 'boxer': x.fillStyle = '#fff'; x.fillRect(-21, -30, 42, 5); x.fillStyle = '#ffd27a'; rr(x, -4, -33, 10, 10, 3); x.fill(); break;
    case 'scarf': x.fillStyle = '#ffd27a'; rr(x, -16, -71, 34, 8, 4); x.fill(); el(x, -22, -58 + Math.sin(t * 5) * 3, 5, 15, 0.7, '#ffd27a'); break;
    case 'belt': x.fillStyle = '#2a2147'; x.fillRect(-22, -33, 44, 6); x.fillStyle = '#ffd27a'; rr(x, -3, -35, 11, 10, 2); x.fill(); el(x, 3, -48, 11, 9, 0, 'rgba(255,255,255,.28)'); break;
    case 'nurse': x.fillStyle = '#fff'; rr(x, -9, -54, 24, 34, 6); x.fill(); x.fillStyle = '#ff6b84'; x.fillRect(1, -48, 4, 12); x.fillRect(-3, -44, 12, 4); break;
    case 'bandana': x.fillStyle = '#5ab0e8'; x.beginPath(); x.moveTo(-15, -70); x.lineTo(19, -70); x.lineTo(4, -50); x.closePath(); x.fill(); c(x, 3, -63, 2, '#fff'); break;
    case 'bell': x.fillStyle = '#c8484f'; rr(x, -14, -71, 30, 5, 2.5); x.fill(); c(x, 4, -63, 5, '#ffd27a'); x.fillStyle = '#8a5a1c'; x.fillRect(1, -63, 6, 1.6); break;
    case 'orb': x.fillStyle = '#ffd27a'; x.fillRect(-21, -36, 43, 4); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(-9, -68); x.lineTo(5, -50); x.lineTo(13, -66); x.stroke(); break;
    case 'none': el(x, 3, -40, 12, 13, 0, 'rgba(255,255,255,.4)'); break;
  }
}
function cape(x, col, t) { x.fillStyle = '#2c2550'; x.beginPath(); x.moveTo(8, -70); x.lineTo(-14, -70); x.quadraticCurveTo(-34, -40, -38 + Math.sin(t * 4) * 5, -12 + Math.sin(t * 5) * 3); x.lineTo(-10, -16); x.closePath(); x.fill(); }
function sword(x, h, a) {
  x.save(); x.translate(h[0], h[1]); x.rotate(a);
  const g = x.createLinearGradient(8, 0, 70, 0); g.addColorStop(0, '#cfd6e8'); g.addColorStop(1, '#ffffff');
  x.fillStyle = g; x.beginPath(); x.moveTo(8, -3.4); x.lineTo(60, -3); x.quadraticCurveTo(70, -1, 74, 3); x.lineTo(8, 3.4); x.closePath(); x.fill();
  x.fillStyle = '#ffd27a'; rr(x, 6, -8, 5, 16, 2); x.fill(); x.fillStyle = '#5a4a8a'; x.fillRect(-10, -2.5, 16, 5);
  x.restore();
}
function syringe(x, h) {
  x.save(); x.translate(h[0] + 4, h[1]);
  x.fillStyle = 'rgba(200,235,255,.9)'; rr(x, 0, -13, 58, 26, 7); x.fill(); x.fillStyle = '#ff8fb4'; rr(x, 22, -10, 33, 20, 5); x.fill();
  x.strokeStyle = '#8fc4f0'; x.lineWidth = 2; rr(x, 0, -13, 58, 26, 7); x.stroke();
  ln(x, [[58, 0], [88, 0]], 3.5, '#dfe8f4'); ln(x, [[0, 0], [-16, 0]], 5, '#b3a8d4'); ln(x, [[-16, -11], [-16, 11]], 5, '#b3a8d4');
  x.restore();
}
function head(x, H, ch, hair, hair2, hx, hy, t, expr, o) {
  x.save(); x.translate(hx, hy);
  ears(x, ch, hair, t, expr);
  c(x, 0, 0, 32, hair);
  const fx = 5; // 얼굴을 앞쪽으로 살짝
  el(x, fx, 7, 24.5, 22, 0, expr === 'hurt' ? '#ffd0c8' : SKIN);
  if (ch.animal === 'tanuki') { el(x, fx - 9, 9, 8, 6, 0.2, 'rgba(90,60,40,.3)'); el(x, fx + 11, 9, 8, 6, -0.2, 'rgba(90,60,40,.3)'); }
  x.fillStyle = hair; x.beginPath(); x.moveTo(-30, -1); x.quadraticCurveTo(-18, -3, -13, 6); x.quadraticCurveTo(-6, -8, 2, 0); x.quadraticCurveTo(10, -9, 16, 0); x.quadraticCurveTo(24, -6, 31, -2); x.lineTo(30, -16); x.lineTo(-30, -18); x.closePath(); x.fill();
  // 눈
  const ey = 9, L = fx - 8, R = fx + 12;
  x.strokeStyle = '#3a2418'; x.lineWidth = 2.6; x.lineCap = 'round';
  if (expr === 'ko') for (const ex of [L, R]) { x.beginPath(); for (let a = 0; a < 11; a += 0.4) x.lineTo(ex + Math.cos(a + t * 5) * a * 0.55, ey + Math.sin(a + t * 5) * a * 0.55); x.lineWidth = 1.7; x.stroke(); }
  else if (expr === 'hurt') { ln(x, [[L - 4, ey - 4], [L + 4, ey], [L - 4, ey + 4]], 2.6, '#3a2418'); ln(x, [[R + 4, ey - 4], [R - 4, ey], [R + 4, ey + 4]], 2.6, '#3a2418'); }
  else if (expr === 'happy') for (const ex of [L, R]) { x.beginPath(); x.arc(ex, ey + 2, 5, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
  else if (expr === 'calm' || (t % 3.4) > 3.27) for (const ex of [L, R]) { x.beginPath(); x.arc(ex, ey - 1, 5, Math.PI * 0.12, Math.PI * 0.88); x.stroke(); }
  else for (const ex of [L, R]) { el(x, ex, ey, 4.6, 6.2, 0, ch.eye); el(x, ex + 1.4, ey + 1, 2.5, 3.5, 0, '#1e1410'); c(x, ex - 0.4, ey - 2.4, 1.7, '#fff'); }
  if (expr === 'mad') { ln(x, [[L - 5, ey - 11], [L + 5, ey - 7.5]], 2.6, hair2); ln(x, [[R + 5, ey - 11], [R - 5, ey - 7.5]], 2.6, hair2); }
  // 볼과 입
  const fat = H.id === 'momo' ? 1.5 : 1;
  el(x, fx - 15, 17, 4.6 * fat, 2.8 * fat, 0, 'rgba(255,130,140,.45)'); el(x, fx + 18, 17, 4.4 * fat, 2.8 * fat, 0, 'rgba(255,130,140,.45)');
  const mx = fx + 2; x.strokeStyle = '#7a3a2a'; x.lineWidth = 1.8; x.beginPath();
  if (expr === 'hurt' || expr === 'ko') el(x, mx, 21, 3.4, 4, 0, '#8a3a34');
  else if (expr === 'mad') { x.fillStyle = '#8a3a34'; x.beginPath(); x.moveTo(mx - 6, 17); x.quadraticCurveTo(mx, 16, mx + 6, 17); x.quadraticCurveTo(mx, 27, mx - 6, 17); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(mx + 2, 16.6); x.lineTo(mx + 5, 16.8); x.lineTo(mx + 3.6, 20); x.fill(); }
  else if (expr === 'happy') { x.fillStyle = '#8a3a34'; x.beginPath(); x.arc(mx, 16.5, 5, 0, Math.PI); x.fill(); }
  else { x.moveTo(mx - 4, 17); x.quadraticCurveTo(mx - 2, 19.8, mx, 17.5); x.quadraticCurveTo(mx + 2, 19.8, mx + 4, 17); x.stroke(); }
  // 머리 장식
  if (H.gear === 'boxer') { x.fillStyle = o.alt ? '#5a8ad8' : '#e8435a'; x.beginPath(); x.moveTo(-31, -9); x.quadraticCurveTo(0, -17, 31, -9); x.lineTo(31, -15); x.quadraticCurveTo(0, -24, -31, -16); x.closePath(); x.fill(); el(x, -36, -7 + Math.sin(t * 6) * 2, 9, 3, 0.5, o.alt ? '#5a8ad8' : '#e8435a'); }
  if (H.gear === 'nurse') { x.fillStyle = '#fff'; rr(x, -14, -38, 28, 14, 4); x.fill(); x.fillStyle = '#ff6b84'; x.fillRect(-2, -36, 4, 10); x.fillRect(-5, -33, 10, 4); }
  if (H.gear === 'leaf') leafShape(x, 2, -38, 13, 0.3 + Math.sin(t * 2) * 0.08);
  if (H.gear === 'orb') { x.fillStyle = '#c23a6a'; x.beginPath(); x.moveTo(5, -16); x.lineTo(8, -10); x.lineTo(5, -4); x.lineTo(2, -10); x.closePath(); x.fill(); }
  x.restore();
}
function ears(x, ch, hair, t, expr) {
  const inner = '#ffc0cc', wig = Math.sin(t * 1.7) * 0.05 + (expr === 'hurt' || expr === 'ko' ? 0.4 : expr === 'mad' ? -0.08 : 0);
  for (const sd of [-1, 1]) {
    x.save();
    switch (ch.animal) {
      case 'hamster': c(x, sd * 23, -25, 11, hair); c(x, sd * 23, -25, 6.5, inner); break;
      case 'bear': case 'tanuki': c(x, sd * 24, -25, 11, hair); c(x, sd * 24, -25, 6, ch.animal === 'bear' ? '#c9967a' : '#4a3426'); break;
      case 'dog': x.translate(sd * 28, -14); x.rotate(sd * (0.25 + wig)); el(x, 0, 8, 9, 17, 0, ch.hair2); break;
      case 'rabbit': x.translate(sd * 12, -28); x.rotate(sd * (0.16 + wig * 2)); el(x, 0, -22, 8, 26, 0, hair); el(x, 0, -20, 4, 18, 0, inner); break;
      default: { const h = ch.animal === 'cat' ? 22 : 31, w = ch.animal === 'wolf' ? 10 : 12; x.translate(sd * 17, -25); x.rotate(sd * (0.32 + wig)); x.fillStyle = hair; x.beginPath(); x.moveTo(-w, 9); x.lineTo(0, -h); x.lineTo(w, 9); x.closePath(); x.fill(); x.fillStyle = ch.animal === 'fox' ? '#fff3e6' : ch.animal === 'wolf' ? '#d9dde6' : ch.animal === 'gumiho' ? '#f2a6ce' : inner; x.beginPath(); x.moveTo(-w * 0.55, 9); x.lineTo(0, -h * 0.7); x.lineTo(w * 0.55, 9); x.closePath(); x.fill(); }
    }
    x.restore();
  }
}
function leafShape(x, px, py, r, a) { x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = '#6fc46a'; x.beginPath(); x.moveTo(-r, 0); x.quadraticCurveTo(0, -r * 1.05, r, 0); x.quadraticCurveTo(0, r * 1.05, -r, 0); x.fill(); ln(x, [[-r * 1.25, 0], [r * 0.7, 0]], 1.8, '#3f8a44'); x.restore(); }
function stone(x, t) {
  // 돌부처가 된 포코
  x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.ellipse(0, 0, 34, 6, 0, 0, TAU); x.fill();
  x.fillStyle = '#8a8798'; rr(x, -32, -16, 64, 16, 5); x.fill(); x.fillStyle = '#a5a2b2'; x.beginPath(); x.moveTo(-24, -14); x.quadraticCurveTo(-30, -62, 0, -66); x.quadraticCurveTo(30, -62, 24, -14); x.closePath(); x.fill();
  c(x, 0, -80, 27, '#b4b1c2'); c(x, -20, -102, 9, '#b4b1c2'); c(x, 20, -102, 9, '#b4b1c2');
  x.strokeStyle = '#5f5c70'; x.lineWidth = 2.6; x.lineCap = 'round'; for (const ex of [-7, 13]) { x.beginPath(); x.arc(ex, -80, 5, 0.3, Math.PI - 0.3); x.stroke(); } x.beginPath(); x.arc(3, -72, 4, 0.2, Math.PI - 0.2); x.stroke();
  x.fillStyle = '#e8435a'; x.beginPath(); x.moveTo(-20, -60); x.quadraticCurveTo(0, -48, 20, -60); x.lineTo(12, -38); x.quadraticCurveTo(0, -32, -12, -38); x.closePath(); x.fill();
}
function potShape(x, t) {
  // 찻주전자가 된 포코 (꼬리와 귀는 못 숨김)
  el(x, -44, -20, 20, 10, 0.5, '#b08a68'); el(x, -57, -27, 6, 8, 0.5, '#6a523c');
  x.strokeStyle = '#3f3a4e'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.arc(0, -62, 30, Math.PI * 1.08, Math.PI * 1.92); x.stroke();
  ln(x, [[30, -30], [46, -40], [52, -56]], 13, '#5c566e');
  for (const q of [-20, 20]) el(x, q, -5, 7, 6, 0, '#8a6a4e');
  el(x, 0, -34, 40, 30, 0, '#5c566e'); el(x, -12, -46, 14, 7, -0.4, 'rgba(255,255,255,.2)'); el(x, 0, -61, 21, 6, 0, '#7a7490'); c(x, 0, -69, 5, '#ffd27a');
  for (const q of [-15, 15]) { c(x, q, -68, 8, '#b08a68'); c(x, q, -68, 4, '#4a3426'); }
  for (const q of [2, 20]) { x.strokeStyle = '#fff'; x.lineWidth = 2.6; x.beginPath(); x.arc(q, -36, 5, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
  leafShape(x, -2, -80 + Math.sin(t * 20) * 2, 11, 0.3);
}
function mound(x, t) { for (const [q, r] of [[-16, 12], [14, 13], [0, 18]]) { x.fillStyle = q ? '#7a5638' : '#93683f'; x.beginPath(); x.arc(q, 2, r + Math.sin(t * 40 + q) * 1.5, Math.PI, 0); x.fill(); } }
function bellShape(x) {
  const g = x.createLinearGradient(-60, 0, 60, 0); g.addColorStop(0, '#7a5a2a'); g.addColorStop(0.35, '#f0c868'); g.addColorStop(0.6, '#c8963e'); g.addColorStop(1, '#6a4a22');
  x.fillStyle = g; x.beginPath(); x.moveTo(-60, 0); x.quadraticCurveTo(-52, -30, -48, -80); x.quadraticCurveTo(-42, -126, 0, -128); x.quadraticCurveTo(42, -126, 48, -80); x.quadraticCurveTo(52, -30, 60, 0); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(60,34,10,.5)'; x.lineWidth = 4; for (const y of [-14, -84]) { x.beginPath(); x.moveTo(-52, y); x.quadraticCurveTo(0, y + 8, 52, y); x.stroke(); }
  x.strokeStyle = '#8a6a30'; x.lineWidth = 7; x.beginPath(); x.arc(0, -134, 11, Math.PI, 0); x.stroke();
  x.save(); x.translate(0, -48); c(x, 0, 0, 14, 'rgba(60,34,10,.35)'); for (let i = 0; i < 3; i++) c(x, -9 + i * 9, -15 + Math.abs(i - 1) * 4, 4.5, 'rgba(60,34,10,.35)'); x.restore();
  // 삐져나온 너구리 꼬리
  el(x, -64, -10, 16, 9, 0.4, '#9a7a5c'); el(x, -74, -14, 5, 7, 0.4, '#6a523c');
}
function wheelBack(x, t) { x.save(); x.translate(0, -64); x.strokeStyle = 'rgba(255,210,122,.45)'; x.lineWidth = 3; x.rotate(t * 14); for (let i = 0; i < 6; i++) { x.rotate(TAU / 6); x.beginPath(); x.moveTo(0, 0); x.lineTo(68, 0); x.stroke(); } x.restore(); }
function wheelFront(x, t) { x.save(); x.translate(0, -64); x.strokeStyle = '#ffd27a'; x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 70, 0, TAU); x.stroke(); x.strokeStyle = '#e0588a'; x.lineWidth = 6; x.rotate(t * 14); x.setLineDash([12, 25]); x.beginPath(); x.arc(0, 0, 70, 0, TAU); x.stroke(); x.restore(); }

// 기술 중에 모습이 바뀌는 것
export function formOf(f) {
  if (f.st !== 'move') return null;
  const p = f.mv.pose;
  if (p === 'stone') return f.f >= 14 && f.f < 48 ? 'stone' : null;
  if (p === 'bell') return f.f >= 22 && f.f < 80 ? 'bell' : null;
  if (p === 'pot') return f.f >= 6 && f.f < 46 ? 'pot' : null;
  if (p === 'dig') return f.f >= 7 && f.f < 27 ? 'mound' : null;
  if (p === 'wheel') return f.f >= 5 && f.f < 38 ? 'wheel' : null;
  return null;
}
export function exprOf(f) {
  if (f.pose === 'win') return 'happy'; if (f.pose === 'lose') return 'hurt';
  switch (f.st) { case 'hurt': case 'held': case 'fly': return 'hurt'; case 'down': case 'ko': case 'stagger': return 'ko'; case 'guard': case 'blocked': return 'norm'; case 'move': return f.mv.pose === 'stance' ? 'calm' : 'mad'; }
  return 'norm';
}

// ───────────── 날아가는 것 ─────────────
const FOODS = ['🍙', '🍩', '🍓', '🍪', '🍡', '🍎', '🧀', '🥐', '🍗', '🍉'];
export function drawShot(x, s, t) {
  x.save(); x.translate(s.x, s.y);
  if (s.delay > 0) { // 곧 솟아오를 자리
    x.globalAlpha = 0.35 + 0.35 * Math.sin(t * 40); el(x, 0, 0, s.r * 1.1, 7, 0, '#ff8fc0'); x.restore(); return;
  }
  const fade = Math.min(1, s.life / 8, (s.age + 2) / 4); x.globalAlpha = Math.max(0, fade);
  switch (s.k) {
    case 'fire': flame(x, s.r, t + s.id, s.side ? ['#8f6bff', '#c9b0ff', '#fff'] : ['#ff7a3c', '#ffc65c', '#fff6d8'], Math.atan2(s.vy, s.vx)); break;
    case 'orb': c(x, 0, 0, s.r * 1.7, 'rgba(255,110,180,.22)'); c(x, 0, 0, s.r, '#e0588a'); c(x, -2, -3, s.r * 0.66, '#ff9fd0'); c(x, -5, -6, s.r * 0.25, '#fff'); for (let i = 0; i < 3; i++) { const a = t * 5 + i * TAU / 3; c(x, Math.cos(a) * s.r * 1.5, Math.sin(a) * s.r * 1.5, 3, '#ffd0ea'); } break;
    case 'moon': x.scale(s.face, 1); x.fillStyle = 'rgba(190,220,255,.35)'; crescent(x, 34); x.fillStyle = '#e8f2ff'; crescent(x, 27); break;
    case 'quake': for (let i = -1; i <= 1; i++) { const h = 26 + Math.sin(t * 30 + i * 2) * 9 - Math.abs(i) * 8; x.fillStyle = i ? '#a5764a' : '#d8a060'; x.beginPath(); x.moveTo(i * 13 - 10, 0); x.lineTo(i * 13, -h); x.lineTo(i * 13 + 10, 0); x.closePath(); x.fill(); } el(x, 0, 0, 26, 5, 0, 'rgba(255,230,190,.5)'); break;
    case 'carrot': x.rotate(Math.atan2(s.vy, s.vx)); x.fillStyle = '#ff8a3c'; x.beginPath(); x.moveTo(19, 0); x.quadraticCurveTo(0, -11, -10, -7); x.lineTo(-10, 7); x.quadraticCurveTo(0, 11, 19, 0); x.fill(); for (const a of [-5, 0, 5]) ln(x, [[-10, a * 0.5], [-20, a * 1.6]], 4, '#5ab86a'); ln(x, [[0, -6], [2, -2]], 1.6, '#c85f1c'); ln(x, [[6, 4], [7, 1]], 1.6, '#c85f1c'); break;
    case 'ball': x.rotate(s.ang * 1.6); c(x, 0, 0, s.r, '#ff6b84'); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(-s.r, 0, s.r, -0.95, 0.95); x.stroke(); x.beginPath(); x.arc(s.r, 0, s.r, Math.PI - 0.95, Math.PI + 0.95); x.stroke(); break;
    case 'seed': x.rotate(Math.atan2(s.vy, s.vx)); el(x, 0, 0, 10, 5.5, 0, '#2c2430'); ln(x, [[-7, -1.5], [6, -1.5]], 1.5, '#f3efff'); ln(x, [[-6, 1.8], [5, 1.8]], 1.5, '#f3efff'); break;
    case 'leaf': leafShape(x, 0, 0, s.r * 1.25, t * 22); break;
    case 'food': x.rotate(Math.sin(t * 6 + s.id) * 0.5); x.font = '30px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(FOODS[s.s.v % FOODS.length], 0, 0); break;
    case 'ember': x.translate(0, -s.r * 0.7); flame(x, s.r * (0.85 + Math.sin(t * 9 + s.id) * 0.08), t + s.id, s.side ? ['#8f6bff', '#c9b0ff', '#fff'] : ['#ff7a3c', '#ffc65c', '#fff6d8'], Math.PI / 2); break;
    case 'acorn': x.translate(0, -s.r); x.rotate(s.ang * 1.4); el(x, 0, 3, s.r * 0.86, s.r, 0, '#c98a4a'); el(x, -4, 4, 3, 7, 0.2, 'rgba(255,255,255,.35)'); x.fillStyle = '#7a5230'; x.beginPath(); x.ellipse(0, -3, s.r, s.r * 0.72, 0, Math.PI, 0); x.closePath(); x.fill(); ln(x, [[0, -s.r * 0.9], [2, -s.r * 1.3]], 4, '#5a3a22'); break;
    case 'sprout': { const h = Math.min(1, (s.age - s.s.delay) / 4) * 96; x.fillStyle = '#ff8a3c'; x.beginPath(); x.moveTo(-21, 0); x.quadraticCurveTo(-22, -h * 0.55, 0, -h); x.quadraticCurveTo(22, -h * 0.55, 21, 0); x.closePath(); x.fill(); for (const [q, w] of [[0.25, 13], [0.48, 10], [0.68, 6]]) ln(x, [[-w, -h * q], [-w + 10, -h * q - 2]], 2.4, '#c85f1c'); for (const a of [-1, 0, 1]) ln(x, [[a * 12, 0], [a * 24, -11 + Math.abs(a) * 4]], 5, '#5ab86a'); break; }
    case 'pillar': { const h = 150 * Math.min(1, (s.age - 14) / 5); for (const [w, col] of [[34, 'rgba(224,88,138,.55)'], [24, '#ff8fc0'], [12, '#fff0f8']]) { x.fillStyle = col; x.beginPath(); x.moveTo(-w, 0); for (let i = 0; i <= 6; i++) x.lineTo(-w * (1 - i / 7) + Math.sin(t * 24 + i * 1.7) * 4, -h * i / 6 * (w > 30 ? 1.06 : 1)); for (let i = 6; i >= 0; i--) x.lineTo(w * (1 - i / 7) + Math.sin(t * 24 + i * 1.7 + 1) * 4, -h * i / 6 * (w > 30 ? 1.06 : 1)); x.closePath(); x.fill(); } break; }
  }
  x.restore();
}
function crescent(x, r) { x.beginPath(); x.arc(0, 0, r, -1.35, 1.35); x.quadraticCurveTo(r * 0.55, 0, Math.cos(-1.35) * r, Math.sin(-1.35) * r); x.fill(); }
function flame(x, r, t, cols, a) {
  x.rotate(a);
  cols.forEach((col, i) => { const k = r * (1.35 - i * 0.42), w = Math.sin(t * 22 + i) * 3; x.fillStyle = col; x.beginPath(); x.arc(0, 0, k, -Math.PI / 2, Math.PI / 2); x.quadraticCurveTo(-k * 1.2, k * 0.7, -k * 2.5, w); x.quadraticCurveTo(-k * 1.2, -k * 0.7, 0, -k); x.fill(); });
}

// 손발·칼이 지나간 자리 (공격이 나가는 동안)
export function drawSwing(x, f, t) {
  if (f.st !== 'move' || !f.mv.hits.length) return;
  const m = f.mv, h = m.hits.find((q) => !q.sure && !q.grab && f.f >= q.a - 1 && f.f <= q.b + 3); if (!h) return;
  const z = f.hero.sz, k = Math.max(0, Math.min(1, (f.f - h.a + 1) / (h.b - h.a + 4)));
  x.save(); x.translate(f.x, f.y); x.scale(f.face * z, z); x.globalAlpha = (1 - k) * 0.8;
  const blade = f.hero.gear === 'sword', col = blade ? '#dcebff' : m.rank >= 5 ? f.hero.col : '#fff';
  const arc = (cx, cy, r, a0, a1, w) => { const g = 0.75 * k; x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, a0 + (a1 - a0) * g, a1); x.arc(cx, cy, r - w, a1, a0 + (a1 - a0) * g, true); x.closePath(); x.fill(); };
  switch (m.pose) {
    case 'strong': case 'slash': arc(6, -50, blade ? 98 : 72, -1.9, 0.75, blade ? 26 : 18); break;
    case 'kick': arc(0, -30, 74, -0.9, 0.35, 14); break;
    case 'upper': arc(10, -70, 62, 0.7, -1.7 + TAU * 0, 16); break;
    case 'csweep': case 'ckick': case 'cscratch': arc(0, -6, 80, -0.55, 0.12, 12); break;
    case 'cspin': x.scale(1, 0.24); arc(0, -40, 74, 0, TAU * 0.999, 22); break;
    case 'upslash': { const e = 0.9 - 1.9 * k; x.fillStyle = col; x.beginPath(); x.arc(4, -56, 98, -1.7, e); x.arc(4, -56, 72, e, -1.7, true); x.closePath(); x.fill(); break; }
    case 'belly': x.fillStyle = col; for (const a of [-0.5, 0, 0.5]) { x.save(); x.translate(34, -46); x.rotate(a); x.fillRect(14 + k * 26, -2.5, 20 * (1 - k), 5); x.restore(); } break;
    case 'dive': arc(0, -40, 66, -1.5, 1, 16); break;
    case 'airkick': case 'airkick2': arc(0, -34, 60, -0.5, 0.8, 12); break;
    case 'tails': arc(0, -48, 98, 0, TAU * 0.999, 22); break;
    case 'vanish': arc(0, -36, 74, -0.9, 0.4, 14); break;
    case 'jab': case 'cross': if (blade) arc(8, -50, 92, -0.7, 0.5, 14); break;
    case 'dashslash': case 'issen': case 'rush': case 'headbutt': case 'dogrun': case 'slide': x.fillStyle = col; for (const yy of [-78, -54, -28]) { x.beginPath(); x.moveTo(20, yy - 3); x.lineTo(-110 * (1 - k) - 20, yy); x.lineTo(20, yy + 3); x.closePath(); x.fill(); } break;
  }
  x.restore();
}
