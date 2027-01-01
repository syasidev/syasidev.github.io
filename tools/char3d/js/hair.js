// 머리카락: 정수리에서 내려오는 가닥(굵기가 변하는 둥근 막대)을 뭉쳐 만든다. 머리 단위(머리 높이 1, 턱 끝이 원점).
import { Vol, cone, ball, ellipsoid, fn, lerp, clamp, smooth, smax, boxOf } from './sdf.js';

export const HEAD = { C: [0, 0.585, -0.03], R: [0.398, 0.402, 0.43] };
const RAD = Math.PI / 180;

// 휜 가닥 하나: 단면이 납작한 잎 모양이고 끝이 뾰족한 닫힌 메시. N(p) = 바깥 방향, W·H = 너비·두께
const ROUND = 14;
function sweep(out, pts, N, W, H, flat, ribs) {
  const n = pts.length, cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const M = Math.max(10, Math.min(30, n * 3)), at = (u) => { const q = u * (n - 1), i = Math.min(n - 2, q | 0), t = q - i, p = (j) => pts[clamp(j, 0, n - 1)]; return [0, 1, 2].map((k) => cat(p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k], t)); };
  const base = out.pos.length / 3, P = [], V = []; let last = [0, 0, 1];
  for (let i = 0; i <= M; i++) P.push(at(i / M));
  for (let i = 0; i <= M; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(M, i + 1)], T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], tl = Math.hypot(...T) || 1; for (let k = 0; k < 3; k++) T[k] /= tl;
    let m = N(P[i], i / M); let d = m[0] * T[0] + m[1] * T[1] + m[2] * T[2]; m = m.map((v, k) => v - d * T[k]); let l = Math.hypot(...m); if (l < 0.25) { d = last[0] * T[0] + last[1] * T[1] + last[2] * T[2]; m = last.map((v, k) => v - d * T[k]); l = Math.hypot(...m) || 1; } m = m.map((v) => v / l); last = m;
    const B = [T[1] * m[2] - T[2] * m[1], T[2] * m[0] - T[0] * m[2], T[0] * m[1] - T[1] * m[0]], w = Math.max(0.0012, W(i / M)), h = Math.max(0.001, H(i / M));
    for (let j = 0; j < ROUND; j++) { const g = (j / ROUND) * Math.PI * 2, c = Math.cos(g), s = Math.sin(g), y = s > 0 ? Math.pow(s, 0.8) * (1 + ribs * Math.cos(c * 7.5)) * h : s * h * flat; V.push(P[i][0] + B[0] * c * w + m[0] * y, P[i][1] + B[1] * c * w + m[1] * y, P[i][2] + B[2] * c * w + m[2] * y); }
  }
  const e0 = (M + 1) * ROUND, I = []; V.push(...P[0], ...P[M]);
  for (let i = 0; i < M; i++) for (let j = 0; j < ROUND; j++) { const a = i * ROUND + j, b = i * ROUND + ((j + 1) % ROUND); I.push(a, b, b + ROUND, a, b + ROUND, a + ROUND); }
  for (let j = 0; j < ROUND; j++) { const k = (j + 1) % ROUND; I.push(e0, k, j, e0 + 1, M * ROUND + j, M * ROUND + k); }
  let vol = 0; const Nn = new Float64Array(V.length);
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; vol += (V[a] - P[0][0]) * x + (V[a + 1] - P[0][1]) * y + (V[a + 2] - P[0][2]) * z; for (const q of [a, b, c]) { Nn[q] += x; Nn[q + 1] += y; Nn[q + 2] += z; } }
  const f = vol < 0 ? -1 : 1; if (f < 0) for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
  for (let i = 0; i < V.length; i += 3) { const l = (Math.hypot(Nn[i], Nn[i + 1], Nn[i + 2]) || 1) * f; out.pos.push(V[i], V[i + 1], V[i + 2]); out.nor.push(Nn[i] / l, Nn[i + 1] / l, Nn[i + 2] / l); }
  for (const i of I) out.idx.push(base + i);
}
const geo = () => ({ pos: [], nor: [], idx: [] });
function join(g, m) { const b = g.pos.length / 3; for (const v of m.pos) g.pos.push(v); for (const v of m.nor) g.nor.push(v); for (const i of m.idx) g.idx.push(b + i); }

// 결과 = [[메시, 끈인지], …]
export function hairVols(h, o) {
  if (h.b === 'none' && h.x === 'none') return [];
  const { C, R } = HEAD, w = o.wid, vol = h.vol, out = [], prims = [], tie = [], G = geo();
  const th = (h.b === 'buzz' ? 0.022 : 0.036) * (h.b === 'buzz' ? 1 : lerp(1, vol, 0.6));
  // 머리 표면의 점. phi = 둘레(0 앞, 90 왼쪽), a = 정수리에서 내려온 각도
  const at = (phi, a, off) => { const s = Math.sin(a * RAD), c = Math.cos(a * RAD); return [C[0] + (R[0] + off) * w * s * Math.sin(phi * RAD), C[1] + (R[1] + off) * c, C[2] + (R[2] + off) * s * Math.cos(phi * RAD)]; };
  // 바깥 방향: 머리 위에서는 머리 표면, 아래로 늘어진 곳에서는 옆으로
  const outN = (p) => { const a = [(p[0] - C[0]) / (R[0] * R[0]), Math.max(0, p[1] - C[1]) / (R[1] * R[1]), (p[2] - C[2]) / (R[2] * R[2])], l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  const press = (p) => { if (!o.hat || p[1] < 0.64) return p; const d = [(p[0] - C[0]) / ((R[0] + 0.075) * w), (p[1] - C[1]) / (R[1] + 0.075), (p[2] - C[2]) / (R[2] + 0.075)], l = Math.hypot(...d); return l <= 1 ? p : p.map((v, k) => C[k] + (v - C[k]) / l); };
  const ribbon = (pts, W, H, { N = outN, flat = 0.45, ribs = 0.1 } = {}) => sweep(G, pts.map(press), N, W, H, flat, ribs);
  const chain = (pts, rad, N = outN) => ribbon(pts, rad, rad, { N, flat: 1, ribs: 0 });
  // 한 가닥: 정수리 → 표면을 따라 a1까지 → (hang이 있으면) 아래로 늘어짐
  const lock = (phi0, phi1, a0, a1, r, { hang = null, flare = 0, tip = 0.14, off = 0.036, lift = 0, wave = 0, n = 7 } = {}) => {
    const P = [];
    for (let i = 0; i <= n; i++) { const t = i / n, e = t * t * (3 - 2 * t); P.push(at(lerp(phi0, phi1, lerp(t, e, 0.5)), lerp(a0, a1, t), off + lift * t * t)); }
    if (hang !== null) { const e = P[P.length - 1], m = Math.max(3, Math.ceil(Math.abs(e[1] - hang) / 0.13)), dx = Math.sin(phi1 * RAD), dz = Math.cos(phi1 * RAD); for (let i = 1; i <= m; i++) { const t = i / m, s = Math.sin(t * Math.PI * 2.4 + phi1 * 0.05) * wave; P.push([e[0] + dx * (flare * t * t + s), lerp(e[1], hang, t), e[2] + dz * (flare * t * t + s)]); } }
    const q = hang !== null ? 0.6 : 0.5, sharp = tip < 0.3;
    const wd = (t) => r * 1.22 * vol * (t < q ? lerp(0.5, 1, Math.sin((t / q) * Math.PI / 2)) : sharp ? Math.pow(1 - (t - q) / (1 - q), 0.72) * lerp(1, 0.96, t) : lerp(1, tip, Math.pow((t - q) / (1 - q), 3)));
    ribbon(P, wd, (t) => 0.42 * Math.min(r * vol, wd(t) * 1.1));
  };
  const jit = (i, a = 1) => (Math.sin(i * 12.9898) * 43758.5453 % 1) * a;

  const slick = ['pony', 'twin', 'braid', 'bun', 'buns'].includes(h.b), b = h.b;
  /* 두피를 덮는 모자 부분 */
  if (b !== 'none') {
    const cap = ellipsoid(C, [(R[0] + th) * w, R[1] + th, R[2] + th]);
    const nape = slick || b === 'short' || b === 'spiky' || b === 'buzz' ? 0.15 : 0.13;
    const hl = b === 'buzz' ? 0.045 : 0;
    const face = ellipsoid([0, 0.27, 0.43], [0.4 * w, 0.5 + (h.f === 'back' ? 0.02 : 0) - hl, 0.42]);
    const ear = ellipsoid([0, 0.28, 0.06], [0.9, 0.2, 0.11]);
    prims.push([{ bb: cap.bb, f: (x, y, z) => smax(smax(smax(cap.f(x, y, z), -face.f(x, y, z), 0.03), nape + Math.max(0, z + 0.1) * 0.5 - y, 0.03), slick || b === 'short' || b === 'buzz' || b === 'spiky' ? -ear.f(x, y, z) : -9, 0.03) }, 0]);
  }
  /* 뒷머리 */
  const len = h.len, sho = (o.D.chinY - o.D.shY) / o.D.hh; // 턱에서 어깨까지 (머리 단위)
  const back = (from, to, n, f) => { for (let i = 0; i < n; i++) f(lerp(from, to, n === 1 ? 0.5 : i / (n - 1)), i, n); };
  const out0 = o.bag ? 0.16 : 0, torsoBack = ((o.D.cw * 0.72) / o.D.hh) + 0.05;
  if (b === 'short') { back(78, 282, 15, (p, i) => { const s = Math.abs(p - 180) / 102; lock(p, p + jit(i, 8), 8, lerp(122, 92, s * s) * lerp(0.94, 1.06, (i % 2)) * lerp(0.93, 1, len), 0.088, { tip: 0.06, lift: 0.045 }); }); back(95, 265, 9, (p, i) => lock(p, p + 6, 6, lerp(84, 70, Math.abs(p - 180) / 85), 0.085, { tip: 0.06, lift: 0.075 })); }
  if (b === 'bob') back(72, 288, 17, (p, i) => { const s = Math.abs(p - 180) / 108; lock(p, p, 8, 92, 0.092, { hang: lerp(0.06, 0.0, s) - (len - 1) * 0.28 + jit(i, 0.02), flare: -0.05, tip: 0.34, lift: 0.02 }); });
  if (b === 'medium') back(70, 290, 17, (p, i) => { const s = Math.abs(p - 180) / 110; lock(p, p, 8, 90, 0.092, { hang: -sho * 0.9 - 0.06 * len + (1 - len) * 0.3 + (i % 2) * 0.05 + s * 0.06, flare: 0.07 + 0.05 * s, tip: 0.12, lift: 0.02 }); });
  if (b === 'long' || b === 'wave') {
    const low = -lerp(0.62, 1.5, o.t) * len;
    back(104, 256, 15, (p, i) => { const s = Math.abs(p - 180) / 76; lock(p, p, 8, 90, 0.1, { hang: low + s * s * 0.14 + (i % 2) * 0.05, flare: lerp(Math.max(0.02, torsoBack - 0.36) + out0, 0.05, s), tip: 0.14, lift: 0.02, wave: b === 'wave' ? 0.045 : 0 }); });
    for (const s of [1, -1]) { lock(84 * s, 84 * s, 8, 90, 0.085, { hang: low * 0.5, flare: 0.05, tip: 0.1, lift: 0.015, wave: b === 'wave' ? 0.035 : 0 }); lock(97 * s, 99 * s, 8, 90, 0.09, { hang: low * 0.72, flare: 0.06, tip: 0.1, lift: 0.015, wave: b === 'wave' ? 0.04 : 0 }); }
  }
  if (b === 'spiky') { const S = [[180, 30, 0.34], [150, 45, 0.3], [210, 45, 0.3], [120, 55, 0.3], [240, 55, 0.3], [95, 62, 0.24], [265, 62, 0.24], [180, 66, 0.36], [150, 78, 0.34], [210, 78, 0.34], [120, 84, 0.28], [240, 84, 0.28], [180, 100, 0.28], [158, 108, 0.24], [202, 108, 0.24], [60, 30, 0.2], [300, 30, 0.2], [0, 12, 0.24]]; S.forEach(([p, a, l], i) => { const s = at(p, a - 14, 0.0), e = at(p, a + 16, l * len * vol), m = at(p, a - 2, l * 0.5 * len); ribbon([s, m, e], (t) => 0.15 * vol * Math.pow(1 - t, 0.8), (t) => 0.085 * vol * Math.pow(1 - t, 0.8), { flat: 0.9 }); }); }
  if (b === 'curl' || b === 'afro') { const big = b === 'afro', N = big ? 90 : 110, rr = big ? 0.15 : 0.085, off = big ? 0.15 * vol + 0.02 : 0.05; for (let i = 0; i < N; i++) { const y = 1 - (i + 0.5) / N * 1.62, r = Math.sqrt(Math.max(0, 1 - y * y)), g = i * 2.39996, x = Math.cos(g) * r, z = Math.sin(g) * r; if (z > 0.28 && y < (big ? 0.42 : 0.5)) continue; if (!big && Math.abs(x) > 0.8 && y < 0 && z > -0.15) continue; prims.push([ball([C[0] + x * (R[0] + off) * w, C[1] + y * (R[1] + off), C[2] + z * (R[2] + off)], rr * lerp(1, vol, 0.5) * (1 + jit(i, 0.12))), 0.02]); } if (big) { const e = ellipsoid([0, C[1] + 0.05, C[2] - 0.05], [(R[0] + 0.13 * vol) * w, R[1] + 0.13 * vol, R[2] + 0.1 * vol]); const face = ellipsoid([0, 0.22, 0.45], [0.42 * w, 0.56, 0.4]); prims.push([{ bb: e.bb, f: (x, y, z) => smax(e.f(x, y, z), -face.f(x, y, z), 0.04) }, 0.03]); } }
  if (slick) back(60, 300, 17, (p, i) => lock(p, lerp(p, 180, b === 'pony' || b === 'bun' ? 0.35 : 0.0), 10, lerp(112, 84, Math.abs(p - 180) / 120), 0.055, { tip: 0.5, off: 0.022 }));
  const tail = (s, e, n, r, spread) => { for (let i = 0; i < n; i++) { const g = (i / n) * Math.PI * 2, P = []; for (let j = 0; j <= 9; j++) { const t = j / 9, q = s.map((v, x) => v + (e(t)[x] - 0)); const m = Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5) * spread * (1 - 0.35 * t); P.push([q[0] + Math.cos(g) * m, q[1] + (i % 2) * 0.05 * t, q[2] + Math.sin(g) * m]); } const wd = (t) => r * 1.25 * vol * (t < 0.4 ? lerp(0.4, 1, t / 0.4) : Math.pow(1 - (t - 0.4) / 0.6, 0.75)); ribbon(P, wd, (t) => wd(t) * 0.62, { N: () => [Math.cos(g), 0.05, Math.sin(g)], flat: 0.8 }); } };
  if (b === 'pony') { const s = at(180, 62, 0.1), l = lerp(0.8, 1.25, o.t) * len; tie.push(ball(at(180, 62, 0.085), 0.085)); tail(s, (t) => [0, 0.1 * Math.sin(t * Math.PI * 0.9) - l * t * t, -0.34 * Math.sin(t * Math.PI * 0.62)], 6, 0.105, 0.1); }
  if (b === 'twin') for (const q of [1, -1]) { const s = at(112 * q, 66, 0.1), l = lerp(0.78, 1.2, o.t) * len; tie.push(ball(at(112 * q, 66, 0.08), 0.08)); tail(s, (t) => [q * 0.3 * Math.sin(t * Math.PI * 0.62), 0.08 * Math.sin(t * Math.PI) - l * t * t, -0.05 * t], 5, 0.09, 0.075); }
  if (b === 'braid') for (const q of [1, -1]) { const s = [0.37 * w * q, 0.16, 0.02], l = lerp(0.62, 0.95, o.t) * len, n = Math.round(6 * len) + 2; for (let i = 0; i < n; i++) { const t = i / n, y = s[1] - l * t, r = 0.085 * vol * lerp(1, 0.72, t); for (const d of [1, -1]) prims.push([ellipsoid([s[0] + q * 0.05 * t + d * r * 0.42, y - (d > 0 ? 0 : l / n / 2), s[2] + 0.26 * Math.min(1, t * 1.6)], [r * 0.82, r * 0.8, r * 0.85]), 0.008]); } const e = [s[0] + q * 0.05, s[1] - l, s[2] + 0.26]; tie.push(ellipsoid([e[0], e[1] + 0.005, e[2]], [0.06, 0.035, 0.06])); chain([[e[0], e[1] - 0.02, e[2]], [e[0], e[1] - 0.09, e[2]], [e[0], e[1] - 0.18, e[2]]], (t) => lerp(0.05, 0.015, t) * vol); }
  if (b === 'bun' || b === 'buns') for (const [p, a, r] of b === 'bun' ? [[180, 30, 0.2]] : [[72, 34, 0.16], [-72, 34, 0.16]]) { const c = at(p, a, 0.04 + r * 0.72); prims.push([ball(c, r * vol), 0.02]); for (let i = 0; i < 3; i++) { const g = i * 1.05, d = [Math.cos(g), 0.35, Math.sin(g)]; const Q = []; for (let j = 0; j <= 10; j++) { const u = (j / 10) * Math.PI * 1.1 - 0.05; Q.push([c[0] + Math.cos(u) * d[0] * r * vol * 0.93, c[1] + Math.sin(u) * r * vol * 0.93, c[2] + Math.cos(u) * d[2] * r * vol * 0.93]); } chain(Q, () => r * 0.24, (p) => [p[0] - c[0], p[1] - c[1], p[2] - c[2]].map((v) => v / r)); } const a0 = at(p, a, 0.05); tie.push(ellipsoid(a0, [r * 0.72, r * 0.5, r * 0.72])); }

  /* 앞머리 */
  const f = h.f, B = b === 'none' ? 0 : 1;
  if (B) {
    const L = (p, q, a0, a, r, e = {}) => lock(p, q, a0, a, r, { tip: 0.06, lift: 0.045, off: 0.05, ...e });
    if (f === 'soft') { [[-60, -70, 116], [-44, -50, 107], [-28, -34, 103], [-15, -14, 106], [1, 5, 97], [15, 22, 104], [30, 38, 101], [45, 53, 108], [60, 71, 117]].forEach(([p, q, a], i) => L(p * 0.45, q, 12, a, 0.088 + (i % 2) * 0.014)); [[-36, -24, 92], [-6, -3, 88], [30, 27, 93]].forEach(([p, q, a]) => L(p * 0.4, q, 10, a, 0.07, { off: 0.075 })); }
    if (f === 'bang') back(-62, 62, 11, (p, i) => L(p * 0.6, p, 12, 100 + Math.abs(p) * 0.08 + (i % 2) * 2, 0.08, { tip: 0.62 }));
    if (f === 'side') { [[66, 118], [53, 110], [39, 106], [25, 103], [10, 98], [-6, 92]].forEach(([q, a], i) => L(-32, q, 12 + i * 4, a, 0.092, { lift: 0.06 })); [[-46, 98], [-58, 108], [-70, 117]].forEach(([q, a]) => L(-36, q, 12, a, 0.084)); }
    if (f === 'mid') for (const s of [1, -1]) [[22, 86], [35, 99], [48, 109], [61, 118], [72, 126]].forEach(([q, a]) => L(3 * s, q * s, 12, a, 0.088, { lift: 0.06 }));
    if (f === 'spike') [[-68, 116], [-48, 106], [-28, 109], [-9, 99], [10, 108], [29, 101], [49, 109], [68, 116]].forEach(([q, a], i) => L(q * 0.4, q + (i % 2 ? 8 : -3), 10, a, 0.1, { tip: 0.03, lift: 0.085 }));
    if (f === 'veil') { [[68, 128], [57, 128], [45, 126], [33, 122], [20, 114], [6, 104]].forEach(([q, a], i) => L(-30, q, 12 + i * 4, a, 0.094, { lift: 0.06 })); [[-50, 104], [-66, 116]].forEach(([q, a]) => L(-34, q, 12, a, 0.088)); }
    if (f === 'curtain') for (const s of [1, -1]) { [[18, 92], [31, 102], [44, 110]].forEach(([q, a]) => L(4 * s, q * s, 12, a, 0.086, { lift: 0.06 })); L(12 * s, 62 * s, 12, 96, 0.085, { hang: -0.06 * len, flare: 0.05, lift: 0.04 }); }
    if (f === 'back') back(-62, 62, 11, (p, i) => { const P = []; for (let j = 0; j <= 7; j++) P.push(at(p * lerp(1, 0.55, j / 7), lerp(lerp(56, 64, Math.abs(p) / 62), 4, j / 7), lerp(0.012, 0.035, Math.sin((j / 7) * Math.PI)))); if (b !== 'buzz') ribbon(P, (t) => 0.075 * vol * lerp(0.75, 1, t), () => 0.03 * vol); });
    if (f !== 'back' && ['short', 'pony', 'bun', 'buns', 'twin', 'braid', 'spiky'].includes(b)) for (const s of [1, -1]) { lock(62 * s, 74 * s, 12, 94, 0.07, { hang: b === 'short' || b === 'spiky' ? 0.24 : 0.02, flare: 0.02, tip: 0.1, lift: 0.03 }); }
  }
  if (h.x !== 'none') for (const s of h.x === 'ahoge2' ? [1, -1] : [1]) { const c = at(0, 0, 0.03), P = []; for (let i = 0; i <= 8; i++) { const t = i / 8; P.push([c[0] + s * (0.2 * Math.sin(t * 2.2)) , c[1] + 0.2 * Math.sin(t * Math.PI * 0.72), c[2] + 0.03 + 0.14 * t * t]); } chain(P, (t) => lerp(0.03, 0.008, t * t)); }

  const mk = (list, hat) => {
    const v = new Vol(boxOf(list.map((p) => p[0])), o.cell);
    for (const [p, k] of list) v.add(p, k);
    if (hat) { const e = ellipsoid(C, [(R[0] + 0.09) * w, R[1] + 0.09, R[2] + 0.09]); v.and(fn((x, y, z) => Math.min(y - 0.69, e.f(x, y, z))), 0.01); }
    return v.mesh();
  };
  if (prims.length) join(G, mk(prims, o.hat));
  if (G.idx.length) out.push([{ pos: new Float32Array(G.pos), nor: new Float32Array(G.nor), idx: new Uint32Array(G.idx) }, 0]);
  if (tie.length) out.push([mk(tie.map((p) => [p, 0.005])), 1]);
  return out;
}
