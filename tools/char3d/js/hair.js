// 머리카락: 정수리에서 내려오는 가닥(굵기가 변하는 둥근 막대)을 뭉쳐 만든다. 머리 단위(머리 높이 1, 턱 끝이 원점).
import { Vol, rope, cone, ball, ellipsoid, fn, lerp, clamp, smooth, smax, boxOf } from './sdf.js';

export const HEAD = { C: [0, 0.565, -0.02], R: [0.425, 0.42, 0.45] };
const RAD = Math.PI / 180;

export function hairVols(h, o) {
  if (h.b === 'none' && h.x === 'none') return [];
  const { C, R } = HEAD, w = o.wid, vol = h.vol, out = [], prims = [], tie = [], K = 0.016;
  const th = (h.b === 'buzz' ? 0.022 : 0.05) * (h.b === 'buzz' ? 1 : lerp(1, vol, 0.6));
  // 머리 표면의 점. phi = 둘레(0 앞, 90 왼쪽), a = 정수리에서 내려온 각도
  const at = (phi, a, off) => { const s = Math.sin(a * RAD), c = Math.cos(a * RAD); return [C[0] + (R[0] + off) * w * s * Math.sin(phi * RAD), C[1] + (R[1] + off) * c, C[2] + (R[2] + off) * s * Math.cos(phi * RAD)]; };
  const chain = (pts, rad, fz = 1, k = K, list = prims) => list.push([rope(pts, rad, fz), k]);
  // 한 가닥: 정수리 → 표면을 따라 a1까지 → (hang이 있으면) 아래로 늘어짐
  const lock = (phi0, phi1, a0, a1, r, { hang = null, flare = 0, tip = 0.14, off = 0.03, lift = 0, wave = 0, n = 7 } = {}) => {
    const P = [];
    for (let i = 0; i <= n; i++) { const t = i / n, e = t * t * (3 - 2 * t); P.push(at(lerp(phi0, phi1, lerp(t, e, 0.5)), lerp(a0, a1, t), off + lift * t * t)); }
    if (hang !== null) { const e = P[P.length - 1], m = Math.max(3, Math.ceil(Math.abs(e[1] - hang) / 0.13)), dx = Math.sin(phi1 * RAD), dz = Math.cos(phi1 * RAD); for (let i = 1; i <= m; i++) { const t = i / m, s = Math.sin(t * Math.PI * 2.4 + phi1 * 0.05) * wave; P.push([e[0] + dx * (flare * t * t + s), lerp(e[1], hang, t), e[2] + dz * (flare * t * t + s)]); } }
    const q = hang !== null ? 0.72 : 0.5;
    chain(P, (t) => r * vol * (t < q ? lerp(0.62, 1, Math.sin((t / q) * Math.PI / 2)) : lerp(1, tip, Math.pow((t - q) / (1 - q), 1.5))));
  };
  const jit = (i, a = 1) => (Math.sin(i * 12.9898) * 43758.5453 % 1) * a;

  const slick = ['pony', 'twin', 'braid', 'bun', 'buns'].includes(h.b), b = h.b;
  /* 두피를 덮는 모자 부분 */
  if (b !== 'none') {
    const cap = ellipsoid(C, [(R[0] + th) * w, R[1] + th, R[2] + th]);
    const nape = slick || b === 'short' || b === 'spiky' || b === 'buzz' ? 0.2 : 0.16;
    const hl = b === 'buzz' ? 0.045 : 0;
    const face = ellipsoid([0, 0.27, 0.43], [0.4 * w, 0.5 + (h.f === 'back' ? 0.02 : 0) - hl, 0.42]);
    const ear = ellipsoid([0, 0.28, 0.06], [0.9, 0.2, 0.11]);
    prims.push([{ bb: cap.bb, f: (x, y, z) => smax(smax(smax(cap.f(x, y, z), -face.f(x, y, z), 0.03), nape + Math.max(0, z + 0.1) * 0.5 - y, 0.03), slick || b === 'short' || b === 'buzz' || b === 'spiky' ? -ear.f(x, y, z) : -9, 0.03) }, 0]);
  }
  /* 뒷머리 */
  const len = h.len, sho = (o.D.chinY - o.D.shY) / o.D.hh; // 턱에서 어깨까지 (머리 단위)
  const back = (from, to, n, f) => { for (let i = 0; i < n; i++) f(lerp(from, to, n === 1 ? 0.5 : i / (n - 1)), i, n); };
  const out0 = o.bag ? 0.16 : 0, torsoBack = ((o.D.cw * 0.72) / o.D.hh) + 0.05;
  if (b === 'short') { back(78, 282, 15, (p, i) => { const s = Math.abs(p - 180) / 102; lock(p, p + jit(i, 8), 8, lerp(122, 92, s * s) * lerp(0.94, 1.06, (i % 2)) * lerp(0.93, 1, len), 0.088, { tip: 0.1, lift: 0.012 }); }); back(95, 265, 9, (p, i) => lock(p, p + 6, 6, lerp(84, 70, Math.abs(p - 180) / 85), 0.085, { tip: 0.12, lift: 0.028 })); }
  if (b === 'bob') back(72, 288, 17, (p, i) => { const s = Math.abs(p - 180) / 108; lock(p, p, 8, 92, 0.092, { hang: lerp(0.06, 0.0, s) - (len - 1) * 0.28 + jit(i, 0.02), flare: -0.05, tip: 0.34, lift: 0.02 }); });
  if (b === 'medium') back(70, 290, 17, (p, i) => { const s = Math.abs(p - 180) / 110; lock(p, p, 8, 90, 0.092, { hang: -sho * 0.9 - 0.06 * len + (1 - len) * 0.3 + (i % 2) * 0.05 + s * 0.06, flare: 0.07 + 0.05 * s, tip: 0.12, lift: 0.02 }); });
  if (b === 'long' || b === 'wave') {
    const low = -lerp(0.62, 1.5, o.t) * len;
    back(104, 256, 15, (p, i) => { const s = Math.abs(p - 180) / 76; lock(p, p, 8, 90, 0.1, { hang: low + s * s * 0.14 + (i % 2) * 0.05, flare: lerp(Math.max(0.02, torsoBack - 0.36) + out0, 0.05, s), tip: 0.14, lift: 0.02, wave: b === 'wave' ? 0.045 : 0 }); });
    for (const s of [1, -1]) { lock(84 * s, 84 * s, 8, 90, 0.085, { hang: low * 0.5, flare: 0.05, tip: 0.1, lift: 0.015, wave: b === 'wave' ? 0.035 : 0 }); lock(97 * s, 99 * s, 8, 90, 0.09, { hang: low * 0.72, flare: 0.06, tip: 0.1, lift: 0.015, wave: b === 'wave' ? 0.04 : 0 }); }
  }
  if (b === 'spiky') { const S = [[180, 30, 0.34], [150, 45, 0.3], [210, 45, 0.3], [120, 55, 0.3], [240, 55, 0.3], [95, 62, 0.24], [265, 62, 0.24], [180, 66, 0.36], [150, 78, 0.34], [210, 78, 0.34], [120, 84, 0.28], [240, 84, 0.28], [180, 100, 0.28], [158, 108, 0.24], [202, 108, 0.24], [60, 30, 0.2], [300, 30, 0.2], [0, 12, 0.24]]; S.forEach(([p, a, l], i) => { const s = at(p, a - 14, 0.0), e = at(p, a + 16, l * len * vol), m = at(p, a - 2, l * 0.5 * len); chain([s, m, e], (t) => 0.15 * vol * lerp(1, 0.07, Math.pow(t, 1.1)), 1, 0.02); }); }
  if (b === 'curl' || b === 'afro') { const big = b === 'afro', N = big ? 90 : 110, rr = big ? 0.15 : 0.085, off = big ? 0.15 * vol + 0.02 : 0.05; for (let i = 0; i < N; i++) { const y = 1 - (i + 0.5) / N * 1.62, r = Math.sqrt(Math.max(0, 1 - y * y)), g = i * 2.39996, x = Math.cos(g) * r, z = Math.sin(g) * r; if (z > 0.28 && y < (big ? 0.42 : 0.5)) continue; if (!big && Math.abs(x) > 0.8 && y < 0 && z > -0.15) continue; prims.push([ball([C[0] + x * (R[0] + off) * w, C[1] + y * (R[1] + off), C[2] + z * (R[2] + off)], rr * lerp(1, vol, 0.5) * (1 + jit(i, 0.12))), 0.02]); } if (big) { const e = ellipsoid([0, C[1] + 0.05, C[2] - 0.05], [(R[0] + 0.13 * vol) * w, R[1] + 0.13 * vol, R[2] + 0.1 * vol]); const face = ellipsoid([0, 0.22, 0.45], [0.42 * w, 0.56, 0.4]); prims.push([{ bb: e.bb, f: (x, y, z) => smax(e.f(x, y, z), -face.f(x, y, z), 0.04) }, 0.03]); } }
  if (slick) back(60, 300, 17, (p, i) => lock(p, lerp(p, 180, b === 'pony' || b === 'bun' ? 0.35 : 0.0), 10, lerp(112, 84, Math.abs(p - 180) / 120), 0.055, { tip: 0.5, off: 0.022 }));
  const tail = (s, e, n, r, spread, k = 0.02) => { for (let i = 0; i < n; i++) { const g = (i / n) * Math.PI * 2, P = []; for (let j = 0; j <= 9; j++) { const t = j / 9, q = s.map((v, x) => v + (e(t)[x] - 0)); const m = Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5) * spread * (1 - 0.35 * t); P.push([q[0] + Math.cos(g) * m, q[1] + (i % 2) * 0.05 * t, q[2] + Math.sin(g) * m]); } chain(P, (t) => r * vol * (t < 0.45 ? lerp(0.5, 1, t / 0.45) : lerp(1, 0.1, Math.pow((t - 0.45) / 0.55, 1.5))), 1, k); } };
  if (b === 'pony') { const s = at(180, 62, 0.1), l = lerp(0.8, 1.25, o.t) * len; tie.push(ball(at(180, 62, 0.085), 0.085)); tail(s, (t) => [0, 0.1 * Math.sin(t * Math.PI * 0.9) - l * t * t, -0.34 * Math.sin(t * Math.PI * 0.62)], 6, 0.105, 0.1); }
  if (b === 'twin') for (const q of [1, -1]) { const s = at(112 * q, 66, 0.1), l = lerp(0.78, 1.2, o.t) * len; tie.push(ball(at(112 * q, 66, 0.08), 0.08)); tail(s, (t) => [q * 0.3 * Math.sin(t * Math.PI * 0.62), 0.08 * Math.sin(t * Math.PI) - l * t * t, -0.05 * t], 5, 0.09, 0.075); }
  if (b === 'braid') for (const q of [1, -1]) { const s = [0.37 * w * q, 0.16, 0.02], l = lerp(0.62, 0.95, o.t) * len, n = Math.round(6 * len) + 2; for (let i = 0; i < n; i++) { const t = i / n, y = s[1] - l * t, r = 0.085 * vol * lerp(1, 0.72, t); for (const d of [1, -1]) prims.push([ellipsoid([s[0] + q * 0.05 * t + d * r * 0.42, y - (d > 0 ? 0 : l / n / 2), s[2] + 0.26 * Math.min(1, t * 1.6)], [r * 0.82, r * 0.8, r * 0.85]), 0.008]); } const e = [s[0] + q * 0.05, s[1] - l, s[2] + 0.26]; tie.push(ellipsoid([e[0], e[1] + 0.005, e[2]], [0.06, 0.035, 0.06])); chain([[e[0], e[1] - 0.02, e[2]], [e[0], e[1] - 0.09, e[2]], [e[0], e[1] - 0.18, e[2]]], (t) => lerp(0.05, 0.015, t) * vol); }
  if (b === 'bun' || b === 'buns') for (const [p, a, r] of b === 'bun' ? [[180, 30, 0.2]] : [[72, 34, 0.16], [-72, 34, 0.16]]) { const c = at(p, a, 0.04 + r * 0.72); prims.push([ball(c, r * vol), 0.02]); for (let i = 0; i < 3; i++) { const g = i * 1.05, d = [Math.cos(g), 0.35, Math.sin(g)]; const Q = []; for (let j = 0; j <= 10; j++) { const u = (j / 10) * Math.PI * 1.1 - 0.05; Q.push([c[0] + Math.cos(u) * d[0] * r * vol * 0.93, c[1] + Math.sin(u) * r * vol * 0.93, c[2] + Math.cos(u) * d[2] * r * vol * 0.93]); } chain(Q, () => r * 0.24, 1, 0.006); } const a0 = at(p, a, 0.05); tie.push(ellipsoid(a0, [r * 0.72, r * 0.5, r * 0.72])); }

  /* 앞머리 */
  const f = h.f, B = b === 'none' ? 0 : 1;
  if (B) {
    if (f === 'soft') [[-62, -72, 104], [-46, -56, 96], [-30, -41, 93], [-15, -23, 86], [-2, -6, 92], [13, 12, 87], [28, 31, 94], [44, 49, 91], [60, 70, 105]].forEach(([p, q, a], i) => lock(p * 0.5, q, 14, a, 0.082, { tip: 0.06, lift: 0.045 }));
    if (f === 'bang') back(-60, 60, 11, (p, i) => lock(p * 0.6, p, 14, 91 + Math.abs(p) * 0.06 + (i % 2) * 1.5, 0.074, { tip: 0.5, lift: 0.04 }));
    if (f === 'side') [[62, 104], [50, 99], [37, 95], [22, 92], [6, 87], [-10, 82]].forEach(([q, a], i) => lock(-34, q, 12 + i * 5, a, 0.085, { tip: 0.08, lift: 0.05 })), [[-50, 88], [-60, 97], [-70, 106]].forEach(([q, a]) => lock(-36, q, 14, a, 0.08, { tip: 0.08, lift: 0.04 }));
    if (f === 'mid') for (const s of [1, -1]) [[24, 74], [36, 88], [49, 98], [62, 108], [73, 116]].forEach(([q, a], i) => lock(3 * s, q * s, 14, a, 0.078, { tip: 0.08, lift: 0.05 }));
    if (f === 'spike') [[-66, 104], [-44, 95], [-22, 99], [0, 90], [21, 100], [43, 93], [66, 104]].forEach(([q, a], i) => lock(q * 0.45, q + (i % 2 ? 7 : -3), 10, a, 0.1, { tip: 0.03, lift: 0.075 }));
    if (f === 'veil') [[66, 120], [55, 119], [43, 116], [30, 113], [17, 106], [3, 96]].forEach(([q, a], i) => lock(-30, q, 12 + i * 4, a, 0.088, { tip: 0.09, lift: 0.045 })), [[-52, 92], [-66, 104]].forEach(([q, a]) => lock(-34, q, 14, a, 0.08, { tip: 0.08, lift: 0.04 }));
    if (f === 'curtain') { for (const s of [1, -1]) { [[20, 80], [33, 91], [46, 99]].forEach(([q, a]) => lock(4 * s, q * s, 14, a, 0.076, { tip: 0.1, lift: 0.045 })); lock(12 * s, 62 * s, 14, 92, 0.075, { hang: -0.02 * len, flare: 0.03, tip: 0.1, lift: 0.03 }); } }
    if (f === 'back') back(-62, 62, 11, (p, i) => { const P = []; for (let j = 0; j <= 7; j++) P.push(at(p * lerp(1, 0.55, j / 7), lerp(lerp(56, 64, Math.abs(p) / 62), 4, j / 7), lerp(0.012, 0.035, Math.sin((j / 7) * Math.PI)))); if (b !== 'buzz') chain(P, (t) => 0.06 * vol * lerp(0.7, 1, t)); });
    if (f !== 'back' && ['short', 'pony', 'bun', 'buns', 'twin', 'braid', 'spiky'].includes(b)) for (const s of [1, -1]) lock(66 * s, 76 * s, 12, 92, 0.062, { hang: b === 'short' || b === 'spiky' ? 0.33 : 0.12, flare: 0.015, tip: 0.1, lift: 0.01 });
  }
  if (h.x !== 'none') for (const s of h.x === 'ahoge2' ? [1, -1] : [1]) { const c = at(0, 0, 0.03), P = []; for (let i = 0; i <= 8; i++) { const t = i / 8; P.push([c[0] + s * (0.2 * Math.sin(t * 2.2)) , c[1] + 0.2 * Math.sin(t * Math.PI * 0.72), c[2] + 0.03 + 0.14 * t * t]); } chain(P, (t) => lerp(0.03, 0.008, t * t)); }

  const mk = (list, hat) => {
    const v = new Vol(boxOf(list.map((p) => p[0])), o.cell);
    for (const [p, k] of list) v.add(p, k);
    // 머리가 짧아도 길어도 몸을 뚫지 않게 (늘어진 가닥만)
    if (hat) { const e = ellipsoid(C, [(R[0] + 0.1) * w, R[1] + 0.1, R[2] + 0.1]); v.and(fn((x, y, z) => Math.min(y - 0.69, e.f(x, y, z))), 0.01); }
    return v;
  };
  if (prims.length) out.push([mk(prims, o.hat), 0]);
  if (tie.length) out.push([mk(tie.map((p) => [p, 0.005])), 1]);
  return out;
}
