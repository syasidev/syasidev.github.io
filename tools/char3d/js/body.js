// 몸 치수, 뼈 자리, 뼈 무게. 노드에서도 돌아감.
import { lerp, clamp, smooth } from './sdf.js';

export const REST = (34 * Math.PI) / 180; // 쉬는 자세에서 팔이 몸에서 벌어진 각도
export const BONES = [['hips', null], ['spine', 'hips'], ['chest', 'spine'], ['neck', 'chest'], ['head', 'neck'],
  ['armL', 'chest'], ['foreL', 'armL'], ['handL', 'foreL'], ['armR', 'chest'], ['foreR', 'armR'], ['handR', 'foreR'],
  ['legL', 'hips'], ['shinL', 'legL'], ['footL', 'shinL'], ['legR', 'hips'], ['shinR', 'legR'], ['footR', 'shinR']];
export const BI = Object.fromEntries(BONES.map((b, i) => [b[0], i]));

export function dims(b) {
  const H = b.h / 100, r = b.r, t = clamp((r - 2.5) / 5, 0, 1), hh = H / r, L = H - hh, W = b.w;
  const D = { H, r, t, hh, L, W, chinY: H - hh };
  D.shY = D.chinY - (0.022 * H + 0.012 * L) * lerp(0.75, 1.5, t);
  const lf = lerp(0.5, 0.695, t) * b.leg;
  D.hipY = D.shY * lf; D.T = D.shY - D.hipY;
  const gw = lerp(1, W, 0.55);
  D.sw = L * lerp(0.148, 0.106, t) * b.sh * gw;
  D.ww = L * lerp(0.115, 0.066, t) * b.wa * W;
  D.hw = L * lerp(0.128, 0.086, t) * b.hi * lerp(1, W, 0.8);
  D.cw = lerp(D.ww, D.sw, 0.58);
  D.nr = Math.min(hh * 0.15, L * lerp(0.052, 0.0305, t) * gw);
  const lm = b.limb * W;
  D.ar1 = L * lerp(0.044, 0.027, t) * lm; D.ar2 = L * lerp(0.038, 0.0215, t) * lm; D.ar3 = L * lerp(0.03, 0.0155, t) * lerp(1, lm, 0.6);
  D.lr1 = L * lerp(0.066, 0.045, t) * lm; D.lr2 = L * lerp(0.049, 0.0265, t) * lm; D.lr3 = L * lerp(0.038, 0.0172, t) * lerp(1, lm, 0.6);
  D.armL = L * lerp(0.37, 0.385, t) * b.arm;
  D.hs = L * lerp(0.12, 0.098, t) * b.hand;
  D.fs = L * lerp(0.19, 0.152, t) * b.foot;
  const sx = D.sw * 0.8, d = [Math.sin(REST), -Math.cos(REST)];
  const sy = D.shY - 0.085 * D.T; D.S = [sx, sy, -0.005 * L];
  D.E = [sx + d[0] * D.armL * 0.52, sy + d[1] * D.armL * 0.52, -0.005 * L];
  D.Wr = [sx + d[0] * D.armL, sy + d[1] * D.armL, -0.005 * L];
  D.ad = d;
  D.lx = Math.max(D.hw * 0.52, D.lr1 * 0.98); D.ay = L * lerp(0.07, 0.05, t); D.ky = lerp(D.ay, D.hipY, 0.5);
  D.hk = Math.max(D.hw, D.lx + D.lr1 * 1.02); D.waY = D.hipY + D.T * 0.46; D.nb = D.shY + D.T * 0.14;
  const HC = [0, D.chinY, 0];
  D.HC = HC;
  const J = { hips: [0, D.hipY, 0], spine: [0, D.hipY + D.T * 0.3, 0], chest: [0, D.hipY + D.T * 0.62, 0], neck: [0, D.nb, -0.01 * L], head: [0, D.chinY + hh * 0.08, -hh * 0.05] };
  for (const [s, q] of [['L', 1], ['R', -1]]) {
    const m = (p) => [p[0] * q, p[1], p[2]];
    J['arm' + s] = m(D.S); J['fore' + s] = m(D.E); J['hand' + s] = m(D.Wr);
    J['leg' + s] = m([D.lx, D.hipY, 0]); J['shin' + s] = m([D.lx, D.ky, 0]); J['foot' + s] = m([D.lx, D.ay, 0]);
  }
  D.J = J;
  return D;
}

// 점 하나의 뼈 무게. out = Float64Array(17). slack = 옷 두께 여유
export function weigh(D, x, y, z, out, kind, slack = 0) {
  out.fill(0);
  const s = x >= 0 ? 'L' : 'R', ax = Math.abs(x);
  // 팔
  let arm = 0;
  if (kind !== 'torso' && kind !== 'skirt') {
    const dx = ax - D.S[0], dy = y - D.S[1], dz = z - D.S[2], t = dx * D.ad[0] + dy * D.ad[1];
    const r = D.ar1, dA = D.fA(ax, y, z), dT = D.fT(ax, y, z);
    // 팔과 몸통 중 어느 쪽 살에 더 가까운가로 가른다 (옆구리가 팔을 따라 들리지 않게)
    arm = smooth(-r * 0.75, r * 1.0, t) * smooth(-r * 0.55, r * 0.7, dT - dA) * (1 - smooth(slack + r * 1.2, slack + r * 2.4, dA));
    if (arm > 0) {
      const e = D.armL * 0.52, f = smooth(e - r * 1.1, e + r * 1.1, t), h = smooth(D.armL - r * 0.4, D.armL + r * 0.5, t);
      out[BI['arm' + s]] += arm * (1 - f); out[BI['fore' + s]] += arm * f * (1 - h); out[BI['hand' + s]] += arm * f * h;
    }
  }
  const rest = 1 - arm;
  if (rest <= 0) return;
  // 다리
  let leg = 0;
  if (kind !== 'torso') {
    const wide = kind === 'skirt';
    leg = wide ? smooth(D.hipY + D.T * 0.16, D.hipY - D.T * 0.5, y) * 0.95 : smooth(D.hipY + D.lr1 * 0.5, D.hipY - D.lr1 * 1.25, y);
    if (leg > 0) {
      const g = wide ? D.hw * 0.6 : D.lr1 * 0.22, l = smooth(-g, g, x), m = leg * rest;
      const k = D.lr2 * 1.1, f = smooth(D.ky + k, D.ky - k, y) * (wide ? 0.35 : 1), h = wide ? 0 : smooth(D.ay + D.lr3 * 0.8, D.ay - D.lr3 * 0.5, y);
      for (const [n, v] of [['L', l], ['R', 1 - l]]) { out[BI['leg' + n]] += m * v * (1 - f); out[BI['shin' + n]] += m * v * f * (1 - h); out[BI['foot' + n]] += m * v * f * h; }
    }
  }
  const up = rest * (1 - leg), J = D.J, T = D.T;
  const a = smooth(J.spine[1] - T * 0.14, J.spine[1] + T * 0.14, y), b = smooth(J.chest[1] - T * 0.14, J.chest[1] + T * 0.14, y);
  const nh = D.chinY - D.shY, c = smooth(D.nb - nh * 0.35, D.nb + nh * 0.2, y) * (1 - smooth(D.nr * 1.3 + slack, D.nr * 2.2 + slack, Math.hypot(x, z))), h = smooth(D.chinY - nh * 0.1, D.chinY + nh * 0.35, y) * c;
  out[BI.hips] += up * (1 - a); out[BI.spine] += up * a * (1 - b); out[BI.chest] += up * a * b * (1 - c); out[BI.neck] += up * a * b * c * (1 - h); out[BI.head] += up * a * b * h;
}
// 정점마다 센 뼈 4개
export function skin(D, pos, kind, slack) {
  const n = pos.length / 3, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), w = new Float64Array(BONES.length);
  for (let i = 0; i < n; i++) {
    weigh(D, pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], w, kind, slack);
    let sum = 0;
    for (let k = 0; k < 4; k++) { let b = 0; for (let j = 1; j < w.length; j++) if (w[j] > w[b]) b = j; si[i * 4 + k] = w[b] > 0 ? b : 0; sw[i * 4 + k] = w[b]; sum += w[b]; w[b] = 0; }
    for (let k = 0; k < 4; k++) sw[i * 4 + k] /= sum || 1;
    if (!sum) sw[i * 4] = 1;
  }
  return { si, sw };
}
