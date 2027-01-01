// 캐릭터 데이터 → 메시 조각들. three를 쓰지 않아 노드에서도 돌아감.
// 조각 = { key, geo: {pos, nor, idx, uv?, si?, sw?}, bone?(통째로 붙는 뼈), mat: {c, kind, …} }
import { Vol, fuse, rope, cone, tube, loft, ellipsoid, ball, box, ring, fn, lerp, clamp, smooth, smax, smin } from './sdf.js';
import { dims, skin, REST } from './body.js';
import { hairVols, HEAD } from './hair.js';

const mx = (p) => [-p[0], p[1], p[2]];
const both = (f) => [...f(1), ...f(-1)];
const sx = (p, s) => [p[0] * s, p[1], p[2]];
const along = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* ---------- 몸통 ---------- */
export function torso(D, o, from = -0.2, to = 1.3, k = 0.012) {
  const { hipY: y, T, hw, ww, cw, sw, nr } = D, d = lerp(0.8, 0.72, D.t);
  const P = [
    [-0.2, hw * 0.62, hw * 0.56, -0.02], [-0.04, hw * 0.97, hw * d, -0.03], [0.14, hw * 0.98, hw * d * 0.98, -0.02], [0.46, ww, ww * 0.8, 0.0],
    [0.76, cw * 0.99, cw * 0.72, 0.005], [0.94, sw * 0.86, cw * 0.62, 0], [1.03, sw * 0.62, cw * 0.5, -0.005], [1.1, nr * 1.5, nr * 1.3, -0.01], [1.3, nr, nr, -0.012]
  ].map(([h, w, dd, zc]) => [y + h * T, w, dd, zc * D.L * 0.5]);
  const l = loft(P, k, null, o), a = y + from * T, b = y + to * T;
  if (from <= -0.2 && to >= 1.3) return l;
  const g = l.f;
  return { bb: [l.bb[0], a, l.bb[2], l.bb[3], b, l.bb[5]], f: (x, Y, z) => smax(g(x, Y, z), Math.max(a - Y, Y - b), k) };
}
const arm = (D, s, o, o2 = o) => [cone(sx(D.S, s), sx(D.E, s), D.ar1 + o, D.ar2 + o), cone(sx(D.E, s), sx(D.Wr, s), D.ar2 + o, D.ar3 + o2)];
// 목에서 어깨로 내려오는 선
const traps = (D, o) => both((s) => [cone([D.nr * 0.75 * s, D.nb - D.T * 0.035, -0.012 * D.L], [D.S[0] * 0.96 * s, D.S[1] + D.ar1 * 0.12, -0.006 * D.L], D.nr * 0.42 + o, D.ar1 * 0.88 + o)]);
// 소매: 어깨에서 t(0~1)까지
function sleeve(D, s, t, o1, o2, k) {
  const S = sx(D.S, s), E = sx(D.E, s), W = sx(D.Wr, s), R = (u) => (u < 0.52 ? lerp(D.ar1, D.ar2, u / 0.52) : lerp(D.ar2, D.ar3, (u - 0.52) / 0.48));
  if (t <= 0.52) return [tube(S, along(S, E, t / 0.52), D.ar1 + o1, R(t) + o2, k)];
  return [cone(S, E, D.ar1 + o1, D.ar2 + lerp(o1, o2, 0.5)), tube(E, along(E, W, (t - 0.52) / 0.48), D.ar2 + lerp(o1, o2, 0.5), R(t) + o2, k)];
}
function band(D, s, t0, t1, o, k) { // 소매 끝단
  const S = sx(D.S, s), W = sx(D.Wr, s), R = (u) => (u < 0.52 ? lerp(D.ar1, D.ar2, u / 0.52) : lerp(D.ar2, D.ar3, (u - 0.52) / 0.48));
  return tube(along(S, W, t0), along(S, W, t1), R(t0) + o, R(t1) + o, k, false);
}
function legTube(D, s, y1, o1, o2, k) { // 바짓가랑이: y1까지
  const A = [D.lx * s, D.hipY - D.T * 0.04, 0], K = [D.lx * s, D.ky, 0], r1 = D.lr1, mid = lerp(o1, o2, 0.5);
  if (y1 >= D.ky) return [tube(A, [D.lx * s, y1, 0], r1 + o1, lerp(D.lr2, r1, (y1 - D.ky) / (D.hipY - D.ky)) + o2, k)];
  return [cone(A, K, r1 + o1, D.lr2 + mid), tube(K, [D.lx * s, y1, 0], D.lr2 + mid, lerp(D.lr3, D.lr2, (y1 - D.ay) / (D.ky - D.ay)) + o2, k)];
}
function legBand(D, s, y0, y1, o, k) {
  const R = (y) => (y > D.ky ? lerp(D.lr2, D.lr1, (y - D.ky) / (D.hipY - D.ky)) : lerp(D.lr3, D.lr2, (y - D.ay) / (D.ky - D.ay)));
  return tube([D.lx * s, y1, 0], [D.lx * s, y0, 0], R(y1) + o, R(y0) + o, k, false);
}

function bodyVol(D, cell) {
  const L = D.L, k = 0.03 * L;
  const list = [torso(D, 0), ...traps(D, 0), cone([0, D.nb, -0.012 * L], [0, D.chinY + D.hh * 0.14, -D.hh * 0.05], D.nr, D.nr * 0.94)].map((p) => [p, k * 0.6]);
  for (const s of [1, -1]) {
    for (const p of arm(D, s, 0)) list.push([p, k]);
    list.push([cone([D.lx * s, D.hipY - D.T * 0.02, 0], [D.lx * s, D.ky, 0.004 * L], D.lr1, D.lr2), k * 0.5]);
    list.push([cone([D.lx * s, D.ky, 0.004 * L], [D.lx * s, D.ay, -0.006 * L], D.lr2, D.lr3), k * 0.4]);
    list.push([cone([D.lx * s, lerp(D.ky, D.ay, 0.28), -0.01 * L], [D.lx * s, lerp(D.ky, D.ay, 0.5), -0.008 * L], D.lr2 * 0.86, D.lr2 * 0.7), k * 0.5]); // 종아리
    const fr = D.fs * 0.19, z0 = -D.fs * 0.2, z1 = D.fs * 0.56, x = D.lx * s;
    list.push([cone([x, fr, z0], [x + s * D.fs * 0.03, fr * 0.72, z1], fr, fr * 0.92), k * 0.7]);
    list.push([ball([x, D.ay * 0.9, 0], D.lr3 * 1.02), k * 0.6]);
  }
  const v = fuse(list, cell); v.and(fn((x, y) => 0.002 - y), 0.006);
  return v;
}

/* ---------- 손 ---------- */
// 손 좌표: u = 손가락 쪽, n = 손바닥 쪽(몸 쪽), z = 엄지 쪽(앞)
function handVol(D, s, pose, cell) {
  const h = D.hs, u = [D.ad[0] * s, D.ad[1], 0], n = [D.ad[1] * s, -D.ad[0], 0], W = sx(D.Wr, s);
  const at = (a, b, c) => [W[0] + (u[0] * a + n[0] * b) * h, W[1] + (u[1] * a + n[1] * b) * h, W[2] + c * h];
  const list = [[cone(at(-0.3, 0, 0), at(0.05, 0, 0), D.ar3 * 1.01, D.ar3 * 1.0), h * 0.08],
    [cone(at(0.16, 0, 0.1), at(0.42, 0.01, 0.13), h * 0.13, h * 0.13), h * 0.16], [cone(at(0.16, 0, -0.08), at(0.4, 0.01, -0.12), h * 0.125, h * 0.12), h * 0.16]];
  // 손가락마다 굽힘 (검지부터)
  const C = { relax: [0.5, 0.6, 0.7, 0.8], open: [0.06, 0.04, 0.04, 0.08], fist: [1.7, 1.7, 1.7, 1.7], v: [0.02, 0.02, 1.7, 1.7], point: [0.02, 1.7, 1.7, 1.7], grip: [1.45, 1.45, 1.45, 1.45] }[pose];
  const fl = [0.46, 0.5, 0.46, 0.37], fz = [0.2, 0.068, -0.064, -0.19], spread = pose === 'open' ? 0.24 : pose === 'v' ? 0.5 : 0.06;
  for (let i = 0; i < 4; i++) {
    let a = 0.46, b = 0, c = fz[i], ang = 0; const sp = (pose === 'v' ? [0.5, -0.5, 0, 0][i] : (1.5 - i) * 0.66) * spread, r0 = 0.072 - (i === 3 ? 0.008 : 0);
    for (let j = 0; j < 3; j++) {
      ang += C[i] * (j === 0 ? 0.75 : 1); const len = fl[i] * [0.42, 0.32, 0.26][j];
      const na = a + Math.cos(ang) * len * Math.cos(sp), nb = b + Math.sin(ang) * len, nc = c + Math.sin(sp) * len * Math.cos(Math.min(ang, 1.5));
      list.push([cone(at(a, b, c), at(na, nb, nc), h * (r0 - j * 0.004), h * (r0 - 0.004 - j * 0.005)), h * (j === 0 ? 0.05 : 0.02)]);
      a = na; b = nb; c = nc;
    }
  }
  const th = pose === 'open' ? [[0.14, 0.02, 0.16], [0.3, 0.06, 0.36], [0.44, 0.06, 0.48]] : pose === 'relax' ? [[0.12, 0.04, 0.15], [0.32, 0.12, 0.28], [0.52, 0.16, 0.3]] : [[0.12, 0.06, 0.15], [0.36, 0.24, 0.24], [0.5, 0.33, 0.08]];
  list.push([cone(at(...th[0]), at(...th[1]), h * 0.098, h * 0.084), h * 0.07], [cone(at(...th[1]), at(...th[2]), h * 0.082, h * 0.066), h * 0.02]);
  return fuse(list, cell);
}

/* ---------- 머리 ---------- */
// 머리 단위(머리 높이 = 1, 턱 끝이 원점)로 만들고 키운다
export function headVol(f, t, cell, beard) {
  const w = f.wid, C = HEAD.C, R = HEAD.R, jw = f.jaw, ch = f.chin;
  const list = [[ellipsoid(C, [R[0] * w, R[1], R[2]]), 0],
    [ellipsoid([0, 0.3, 0.06], [0.335 * w * lerp(1, jw, 0.6), 0.25, 0.345]), 0.16],
    [ellipsoid([0, 0.135 - (ch - 1) * 0.07, 0.17], [0.175 * w * jw, 0.11 + (ch - 1) * 0.04, 0.2]), 0.15]];
  for (const s of [1, -1]) list.push([ball([0.19 * s * w, 0.25, 0.24], 0.085 + 0.045 * f.cheek), 0.13]);
  if (f.nose > 0.02) { const n = f.nose; list.push([cone([0, 0.36 + 0.03 * n, 0.4], [0, 0.315, 0.418 + 0.022 * n], 0.012 + 0.006 * n, 0.018 + 0.011 * n), 0.03 + 0.008 * n]); }
  for (const s of [1, -1]) {
    const e = f.ears, x = R[0] * w * s * 0.985;
    if (f.ear === 'elf') list.push([cone([x * 0.97, 0.38, -0.02], [x * (1 + 0.5 * e), 0.5 + 0.12 * e, -0.16 - 0.06 * e], 0.07 * lerp(1, e, 0.4), 0.012, 0.55), 0.03]);
    else list.push([ellipsoid([x * 1.03, 0.4, -0.015], [0.045, 0.098 * e, 0.062 * e]), 0.025], [ellipsoid([x * 1.0, 0.33, 0.0], [0.035, 0.04 * e, 0.032 * e]), 0.02]);
  }
  const v = fuse(list, cell);
  for (const s of [1, -1]) if (f.ear !== 'elf') v.sub(ellipsoid([R[0] * w * s * 1.13, 0.405, 0.008], [0.035, 0.06 * f.ears, 0.034 * f.ears]), 0.018);
  return v;
}
const sphereDir = (a) => [Math.sin(a), 0, Math.cos(a)];
export const FACE = { A: 1.15, y0: 0.0, y1: 0.96 }; // 얼굴 그림이 덮는 각도(±)와 높이
// 얼굴 그림판: 머리 둘레를 따라 감긴 얇은 판
export function facePatch(v, n = 72, off = 0.0035) {
  return patch(n, n, (u, w) => { const d = sphereDir(lerp(-FACE.A, FACE.A, u)), y = lerp(FACE.y0, FACE.y1, w); return [[d[0] * 0.62, y, d[2] * 0.62], [-d[0], 0, -d[2]], 0.6]; }, v, off);
}
export function patch(nu, nv, ray, v, off) {
  const pos = [], nor = [], uv = [], idx = [], id = new Int32Array((nu + 1) * (nv + 1)).fill(-1);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const [p, d, len] = ray(i / nu, j / nv), t = v.ray(p, d, len);
    if (t < 0) continue;
    const q = [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t], g = v.grad(...q);
    id[j * (nu + 1) + i] = pos.length / 3;
    pos.push(q[0] + g[0] * off, q[1] + g[1] * off, q[2] + g[2] * off); nor.push(...g); uv.push(i / nu, j / nv);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = id[j * (nu + 1) + i], b = id[j * (nu + 1) + i + 1], c = id[(j + 1) * (nu + 1) + i], d = id[(j + 1) * (nu + 1) + i + 1];
    if (a < 0 || b < 0 || c < 0 || d < 0) continue;
    idx.push(a, b, d, a, d, c);
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), idx: new Uint32Array(idx) };
}

/* ---------- 머리에 쓰는 것 (머리 단위) ---------- */
const dome = (D, o, by = -9) => { const R = HEAD.R, C = HEAD.C, e = ellipsoid(C, [(R[0] + o) * D.wid, R[1] + o, R[2] + o]); return { bb: [e.bb[0], Math.max(by, e.bb[1]), e.bb[2], ...e.bb.slice(3)], f: (x, y, z) => smax(e.f(x, y, z), by - y, 0.02) }; };
function hatVols(id, D, cell) {
  const C = HEAD.C, R = HEAD.R, w = D.wid, out = [], o = 0.125, B = 0.66;
  const add = (v, c, m = 'cloth') => out.push([v, c, m]);
  if (id === 'cap') {
    const v = fuse([dome(D, o, B), [ball([0, C[1] + R[1] + o, C[2]], 0.035), 0.01]], cell); add(v, 1);
    const br = fuse([ellipsoid([0, B + 0.03, 0.5], [0.42 * w, 0.05, 0.42])], cell); br.sub(ellipsoid([0, B - 0.03, 0.46], [0.42 * w, 0.05, 0.45]), 0.01); add(br, 2);
  } else if (id === 'beanie') {
    add(fuse([dome(D, o, B - 0.04), [ellipsoid([0, C[1] + R[1] + o * 0.8, C[2] - 0.03], [0.3, 0.1, 0.3]), 0.1]], cell), 1);
    const b = loft([[B - 0.07, (R[0] + o + 0.035) * w, R[2] + o + 0.035, C[2]], [B + 0.08, (R[0] + o + 0.025) * w, R[2] + o + 0.025, C[2]]], 0.03, (a) => 1 + 0.012 * Math.cos(a * 34));
    add(fuse([b], cell), 2); add(fuse([ball([0, C[1] + R[1] + o + 0.14, C[2] - 0.03], 0.13)], cell), 2);
  } else if (id === 'straw') {
    const br = ellipsoid([0, B + 0.02, C[2]], [0.98 * w, 0.045, 0.98]);
    add(fuse([dome(D, o, B), [br, 0.05]], cell), 1);
    add(fuse([loft([[B + 0.05, (R[0] + o + 0.02) * w, R[2] + o + 0.02, C[2]], [B + 0.16, (R[0] + o + 0.005) * w, R[2] + o + 0.005, C[2]]], 0.02)], cell), 2);
  } else if (id === 'witch') {
    const br = { bb: [-1, B - 0.14, -1.1, 1, B + 0.1, 1.05], f: (x, y, z) => { const r = Math.hypot(x / w, z - C[2]), yy = y - (B + 0.01 - 0.1 * r * r + 0.03 * Math.sin(Math.atan2(x, z) * 3) * r); return smax(Math.abs(yy) - 0.022, r - 0.95, 0.02) * 0.9; } };
    add(fuse([dome(D, o, B), [br, 0.05], [cone([0, 0.95, C[2]], [0.02, 1.28, -0.08], 0.4, 0.2), 0.12], [cone([0.02, 1.28, -0.08], [0.1, 1.56, -0.26], 0.2, 0.09), 0.06], [cone([0.1, 1.56, -0.26], [0.22, 1.6, -0.46], 0.09, 0.025), 0.05]], cell), 1);
    add(fuse([loft([[B + 0.05, (R[0] + o + 0.02) * w, R[2] + o + 0.02, C[2]], [B + 0.17, (R[0] + o + 0.01) * w, R[2] + o + 0.01, C[2]]], 0.02)], cell), 2);
  } else if (id === 'crown') {
    const y = 0.925, z = C[2] + 0.02, r0 = 0.27, r1 = 0.33;
    const v = fuse([loft([[y, r0, r0, z], [y + 0.28, r1, r1, z]], 0.012)], cell);
    v.sub({ bb: null, f: (x, yy, zz) => r0 - 0.035 + (yy - y) * 0.2 >= 0 ? Math.hypot(x, zz - z) - (r0 - 0.035 + (yy - y) * 0.21) : 1 }, 0.01);
    v.and(fn((x, yy, zz) => { const a = (Math.atan2(x, zz - z) / (Math.PI * 2)) * 6, k = Math.abs(a - Math.round(a)) * 2; return (yy - (y + 0.28 - k * 0.15)) * 0.7; }), 0.01);
    add(v, 1, 'metal');
    const j = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; j.push(ball([Math.sin(a) * r1, y + 0.276, z + Math.cos(a) * r1], 0.034), ball([Math.sin(a) * (r0 + 0.015), y + 0.075, z + Math.cos(a) * (r0 + 0.015)], 0.03)); }
    add(fuse(j, cell), 2, 'gloss');
  } else if (id === 'band' || id === 'cat' || id === 'bunny' || id === 'phones') {
    const q = 0.115, hoop = ring([0, C[1], C[2] + 0.04], [(R[0] + q) * w, R[1] + q], id === 'phones' ? 0.035 : 0.026, 'z'), half = { bb: [hoop.bb[0], 0.42, hoop.bb[2], ...hoop.bb.slice(3)], f: (x, y, z) => smax(hoop.f(x, y, z), 0.42 - y, 0.02) };
    const top = C[1] + R[1] + q, z = C[2] + 0.04, l = [half], m = [];
    if (id === 'band') for (const s of [1, -1]) { m.push([ellipsoid([0.3 * w + s * 0.14, top - 0.07 - s * 0.05, z + 0.03], [0.14, 0.085, 0.055]), 0.02]); }
    if (id === 'band') { m.push([ball([0.3 * w, top - 0.07, z + 0.05], 0.05), 0.01]); }
    if (id === 'cat') for (const s of [1, -1]) { l.push([cone([0.29 * s * w, 0.9, z], [0.4 * s * w, 1.24, z], 0.15, 0.02, 0.55), 0.03]); m.push(cone([0.3 * s * w, 0.94, z + 0.062], [0.385 * s * w, 1.14, z + 0.028], 0.085, 0.015, 0.4)); }
    if (id === 'bunny') for (const s of [1, -1]) { l.push([cone([0.16 * s, 1.0, z], [0.24 * s, 1.5, z - 0.05], 0.085, 0.07, 0.5), 0.03]); m.push(cone([0.168 * s, 1.1, z + 0.02], [0.236 * s, 1.46, z - 0.016], 0.05, 0.04, 0.5)); }
    if (id === 'phones') for (const s of [1, -1]) { const x = (R[0] + 0.1) * w * s; m.push(ellipsoid([x, 0.42, z - 0.03], [0.075, 0.15, 0.14])); l.push([ellipsoid([x * 1.12, 0.42, z - 0.03], [0.045, 0.11, 0.1]), 0.01]); }
    add(fuse(l, cell), 1); if (m.length) add(fuse(m, cell), 2);
  }
  return out;
}
const HAT_CUT = { cap: 1, beanie: 1, straw: 1, witch: 1 };

function glassVols(id, f, cell, hv) {
  const ex = (0.19 + f.ex * 0.035) * f.wid, ey = 0.415 + f.ey * 0.05, out = [], zf = (x) => 0.62 - Math.max(0, hv.ray([x, ey, 0.62], [0, 0, -1], 0.6));
  const ze = Math.max(zf(0), zf(ex)) + 0.03, r = id === 'round' ? [0.15, 0.15] : [0.155, 0.118], list = [];
  const rim = (s) => {
    const c = [ex * s, ey, ze - 0.012], tilt = 0.1 * s;
    const sq = { bb: [c[0] - r[0] - 0.03, c[1] - r[1] - 0.03, c[2] - 0.05, c[0] + r[0] + 0.03, c[1] + r[1] + 0.03, c[2] + 0.05],
      f: (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2] - Math.abs(0) - x * tilt; const k = id === 'round' ? r[0] : 0.06; const a = Math.abs(x) - r[0] + k, b = Math.abs(y) - r[1] + k; const d = Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - k; return [d, z]; } };
    return sq;
  };
  if (id === 'patch') {
    const c = [ex, ey, zf(ex) - 0.004];
    list.push(ellipsoid(c, [0.14, 0.13, 0.03]));
    const R = HEAD.R, C = HEAD.C, rr = ring([0, 0, 0], [(R[0] + 0.012) * f.wid, R[2] + 0.012], 0.014, 'y');
    list.push({ bb: [-0.6, 0.2, -0.6, 0.6, 0.95, 0.6], f: (x, y, z) => rr.f(x * 0.98, y - (ey + 0.13 - x * 0.32 * (z > 0 ? 1 : 0.9)), z - C[2]) });
    out.push([fuse(list, cell), 1, 'cloth']); return out;
  }
  const L = [];
  for (const s of [1, -1]) {
    const q = rim(s); list.push({ bb: q.bb, f: (x, y, z) => { const [d, zz] = q.f(x, y, z); return Math.hypot(d, zz) - 0.0155; } });
    L.push({ bb: q.bb, f: (x, y, z) => { const [d, zz] = q.f(x, y, z); return smax(d, Math.abs(zz) - 0.009, 0.005); } });
    list.push(cone([(ex + r[0]) * s, ey + 0.03, ze - 0.03], [HEAD.R[0] * f.wid * 1.05 * s, ey + 0.03, 0.02], 0.014, 0.014));
  }
  list.push(cone([-(ex - r[0]), ey + 0.02, ze], [ex - r[0], ey + 0.02, ze], 0.014, 0.014));
  out.push([fuse(list, cell * 0.8), 1, 'gloss'], [fuse(L, cell * 0.7), 1, id === 'sun' ? 'sunlens' : 'lens']);
  return out;
}

/* ---------- 옷 ---------- */
const PAT_UV = 0.17;
function patUV(D, g, mode) { // 무늬 좌표. 팔은 팔 방향, 몸은 세로 방향. 경계 정점은 둘로 나눈다
  const n = g.pos.length / 3, s = PAT_UV * D.L;
  const put = (i, c, arr, j, x, y, z) => {
    const ax = Math.abs(x);
    if (c === 1) { const dx = ax - D.S[0], dy = y - D.S[1]; arr[j * 2] = (Math.abs(-dx * D.ad[1] + dy * D.ad[0]) + z) / s; arr[j * 2 + 1] = -(dx * D.ad[0] + dy * D.ad[1]) / s; }
    else if (c === 2) { arr[j * 2] = (Math.abs(ax - D.lx) - z) / s; arr[j * 2 + 1] = y / s; }
    else if (mode === 'skirt') { const r = Math.hypot(x, z) || 1; arr[j * 2] = Math.round((2 * Math.PI * D.hw * 1.1) / s) * Math.abs(Math.atan2(x, z) / (2 * Math.PI)) * 1; arr[j * 2 + 1] = y / s; }
    else { arr[j * 2] = (ax - z) / s; arr[j * 2 + 1] = y / s; }
  };
  // 팔(1)·다리(2)와 몸(0)의 경계: 값이 0인 선을 따라 세모를 잘라 이음새를 곧게
  const alt = mode === 'pants' ? 2 : 1, side = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const ax = Math.abs(g.pos[i * 3]), y = g.pos[i * 3 + 1], dx = ax - D.S[0], dy = y - D.S[1], t = dx * D.ad[0] + dy * D.ad[1], q = Math.abs(-dx * D.ad[1] + dy * D.ad[0]);
    side[i] = mode === 'top' || mode === 'out' ? Math.min(t - D.ar1 * 0.2, D.fT(ax, y, g.pos[i * 3 + 2]) - D.fA(ax, y, g.pos[i * 3 + 2])) : mode === 'pants' ? D.hipY - D.lr1 * 0.9 - y : -1;
    if (side[i] === 0) side[i] = 1e-9;
  }
  const pos = [], nor = [], uv = [], idx = [], made = new Map();
  const vert = (a, b, c) => { // 꼭짓점 a(또는 a-b 사이 경계점)를 c 쪽 좌표로
    const key = b < 0 ? `${a}:${c}` : `${Math.min(a, b)}-${Math.max(a, b)}:${c}`; let j = made.get(key); if (j !== undefined) return j;
    const t = b < 0 ? 0 : side[a] / (side[a] - side[b]), mixv = (arr, k) => (b < 0 ? arr[a * 3 + k] : lerp(arr[a * 3 + k], arr[b * 3 + k], t));
    j = pos.length / 3; made.set(key, j); for (let k = 0; k < 3; k++) { pos.push(mixv(g.pos, k)); nor.push(mixv(g.nor, k)); }
    const o = [0, 0]; put(0, c, o, 0, pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]); uv.push(o[0], o[1]); return j;
  };
  for (let t = 0; t < g.idx.length; t += 3) {
    const v = [g.idx[t], g.idx[t + 1], g.idx[t + 2]], p = v.map((i) => side[i] > 0);
    if (p[0] === p[1] && p[1] === p[2]) { const c = p[0] ? alt : 0; idx.push(vert(v[0], -1, c), vert(v[1], -1, c), vert(v[2], -1, c)); continue; }
    const o = p[0] !== p[1] && p[0] !== p[2] ? 0 : p[1] !== p[0] && p[1] !== p[2] ? 1 : 2, a = v[o], b = v[(o + 1) % 3], c = v[(o + 2) % 3], ca = p[o] ? alt : 0, cb = p[o] ? 0 : alt;
    idx.push(vert(a, -1, ca), vert(a, b, ca), vert(a, c, ca)); const q1 = vert(a, b, cb), q2 = vert(a, c, cb), B = vert(b, -1, cb), E = vert(c, -1, cb); idx.push(q1, B, E, q1, E, q2);
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx), uv: new Float32Array(uv) };
}
// 치마: 위에서 아래로 퍼지는 통 + 안쪽 비우기
function skirt(D, yTop, yHem, flare, pleat, o, cell, waveN = 18) {
  const h = yTop - yHem, rw = D.ww + o, rh = D.hk + o * 1.1, hipT = clamp((yTop - D.hipY) / h, 0.05, 0.7);
  const e = rh * flare + h * 0.12;
  const pr = (q) => [[yHem, e + q, e * 0.94 + q, 0], [lerp(yHem, yTop, 0.45 * (1 - hipT)), lerp(e, rh, 0.42) + q, lerp(e * 0.94, rh * 0.82, 0.42) + q, -0.005 * D.L], [yTop - h * hipT, rh * 1.04 + q, rh * 0.86 + q, -0.01 * D.L], [yTop, rw + q, rw * 0.84 + q, 0]];
  const wob = pleat ? (a, t) => 1 + pleat * (1 - smooth(0.35, 1, t)) * Math.cos(a * waveN) : null;
  const v = fuse([loft(pr(0), 0.008 * D.L, wob)], cell);
  // 안쪽은 바깥 모양을 두께만큼 줄여 아래에서부터 비운다
  const low = pr(0); low[0] = [yHem - 0.1 * D.L, ...low[0].slice(1)]; const inn = loft(low, 0.001, pleat ? (a, t) => 1 + pleat * (1 - smooth(0.35, 1, t)) * Math.cos(a * waveN) : null), th = 0.032 * D.L, yi = yHem + h * Math.min(0.62, 1 - hipT);
  v.sub({ bb: inn.bb, f: (x, y, z) => smax(inn.f(x, y, z) + th, y - yi, 0.02 * D.L) }, 0.005 * D.L);
  return v;
}

const thick = (D) => D.L * lerp(1.04, 0.72, D.t); // 키 큰 어른은 옷을 얇게
function clothes(w, D, q) {
  const L = thick(D), k = 0.008 * L, out = [], cell = q * D.L, ky = D.ky;
  const add = (v, layer, col, o = {}) => out.push({ v, layer, col, ...o });
  const dress = w.top === 'dress' || w.top === 'gown', gownLong = w.top === 'gown';
  const SO = 0.013 * L; // 윗옷 두께
  const skirty = !dress && (w.bot === 'skirt' || w.bot === 'lskirt'), tuck = !dress && (skirty || w.bot === 'overall' || w.outer === 'blazer'), hem = (v) => (tuck ? 0.4 : v);
  const bootY = w.shoe === 'boots' ? lerp(D.ay, D.ky, 0.42) : w.shoe === 'long' ? lerp(D.ay, D.ky, 0.86) : 0;
  /* 양말 */
  if (w.sock !== 'none') {
    const y1 = { ankle: D.ay + L * 0.05, mid: lerp(D.ay, ky, 0.55), knee: ky + L * 0.035, tights: D.hipY + D.T * 0.3 }[w.sock], o = 0.008 * L, l = [];
    for (const s of [1, -1]) {
      l.push(...legTube(D, s, D.ay * 0.9, o, o, 0.002));
      l.push([cone([D.lx * s, lerp(ky, D.ay, 0.28), -0.01 * L], [D.lx * s, lerp(ky, D.ay, 0.5), -0.008 * L], D.lr2 * 0.86 + o, D.lr2 * 0.7 + o), 0.015 * L]);
      const fr = D.fs * 0.19 + o, x = D.lx * s; l.push([cone([x, fr, -D.fs * 0.2], [x + s * D.fs * 0.03, fr * 0.74, D.fs * 0.56], fr, fr * 0.93), 0.02 * L], [ball([x, D.ay * 0.9, 0], D.lr3 * 1.02 + o), 0.018 * L]);
    }
    if (w.sock === 'tights') l.push([torso(D, o, -0.2, 0.32), 0.015 * L]);
    const v = fuse(l, cell); v.and(fn((x, y) => y - y1), k * 0.15); v.and(fn((x, y) => 0.002 - y), k * 0.5);
    add(v, 1, 'sockC', { key: 'sock' });
  }
  /* 아래옷 */
  const pants = (y1, o1, o2, top = 0.5) => { const l = [[torso(D, 0.008 * L, -0.2, top, k), 0]]; for (const s of [1, -1]) for (const p of legTube(D, s, y1, o1, o2, k)) l.push([p, 0.014 * L]); return fuse(l, cell); };
  const legBands = (y0, y1, o) => fuse(both((s) => [legBand(D, s, y0, y1, o, k)]), cell);
  const belt = (t0, t1, o) => fuse([torso(D, o, t0, t1, k)], cell);
  const hemF = bootY ? bootY - 0.02 * L : D.ay + L * 0.004, oh = (v) => (bootY ? 0.011 * L : v * L), Belt = (o) => { if (tuck) add(belt(0.37, 0.5, o * L), 2.9, 'botC2'); };
  if (!gownLong || true) {
    const b = dress ? 'short' : w.bot;
    if (b === 'pants') { add(pants(hemF, 0.01 * L, oh(0.015)), 2, 'botC', { pat: 'bot', mode: 'pants' }); Belt(0.018); }
    if (b === 'wide') { add(pants(D.ay - L * 0.006, 0.012 * L, 0.03 * L), 2, 'botC', { pat: 'bot', mode: 'pants', slack: 0.03 * L }); Belt(0.018); }
    if (b === 'jogger') { add(pants(bootY ? hemF : D.ay + L * 0.035, 0.015 * L, oh(0.024)), 2, 'botC', { pat: 'bot', mode: 'pants' }); if (!bootY) add(legBands(D.ay + L * 0.006, D.ay + L * 0.045, 0.014 * L), 2, 'botC2'); Belt(0.018); }
    if (b === 'short') { const y = lerp(ky, D.hipY, dress ? 0.62 : 0.3); add(pants(y, (dress ? 0.005 : 0.013) * L, (dress ? 0.005 : 0.024) * L, dress ? 0.3 : 0.5), 2, dress ? 'topC' : 'botC', dress ? {} : { pat: 'bot', mode: 'pants' }); if (!dress) { add(legBands(y - L * 0.006, y + L * 0.016, 0.031 * L), 2, 'botC2'); Belt(0.018); } }
    if (b === 'overall') {
      const bib = torso(D, SO + 0.008 * L, 0.3, 0.86, k), bw = D.cw * 0.62, l = [[torso(D, 0.008 * L, -0.2, 0.5, k), 0], [torso(D, SO + 0.005 * L, 0.1, 0.52, k), 0.006 * L]];
      for (const s of [1, -1]) for (const p of legTube(D, s, hemF, 0.013 * L, oh(0.02), k)) l.push([p, 0.014 * L]);
      l.push([{ bb: [-bw, bib.bb[1], 0, bw, bib.bb[4], bib.bb[5]], f: (x, y, z) => smax(bib.f(x, y, z), Math.max(Math.abs(x) - bw, D.cw * 0.2 - z), k) }, 0.004 * L]);
      const st = torso(D, SO + 0.0095 * L, 0.3, 1.14, k), sx0 = bw * 0.78, sr = 0.02 * L;
      l.push([{ bb: [-sx0 - sr, D.hipY + 0.3 * D.T, st.bb[2], sx0 + sr, D.hipY + 1.16 * D.T, st.bb[5]], f: (x, y, z) => smax(st.f(x, y, z), Math.abs(Math.abs(x) - sx0) - sr, k) }, 0.003 * L]);
      const v = fuse(l, cell);
      add(v, 3.2, 'botC', { pat: 'bot', mode: 'pants' });
      add(fuse(both((s) => [surfDot(st, sx0 * s, D.hipY + 0.8 * D.T, 0.017 * L)]), cell * 0.8), 3.3, 'botC2', { m: 'metal' });
      if (!bootY) add(legBands(hemF - L * 0.002, hemF + L * 0.028, 0.027 * L), 2, 'botC2');
    }
    if (b === 'skirt' || b === 'lskirt') {
      add(pants(lerp(ky, D.hipY, 0.66), 0.008 * L, 0.006 * L), 1.5, 'botC2');
      const long = b === 'lskirt', y = long ? lerp(D.ay, ky, 0.45) : lerp(ky, D.hipY, 0.28);
      add(skirt(D, D.hipY + 0.48 * D.T, y, long ? 1.28 : 1.22, long ? 0.02 : 0.035, 0.014 * L, cell, long ? 14 : 20), 2, 'botC', { pat: 'bot', mode: 'skirt', kind: 'skirt' });
      add(belt(0.38, 0.51, 0.021 * L), 2.9, 'botC2');
    }
  }
  /* 윗옷 */
  const t = w.top, N = (from, to, o, sl) => { const l = [[torso(D, o, from, to, k), 0.012 * L]]; if (sl.length) for (const p of traps(D, o)) l.push([p, 0.025 * D.L]); for (const p of sl) l.push([p, 0.03 * D.L]); return fuse(l, cell); };
  const neckCut = (v, y, r, dz = 0.3) => v.sub(ellipsoid([0, D.hipY + y * D.T, D.nr * dz], [r, r * 0.8, r * 1.05]), k);
  const neckBand = (r, h0, h1, o) => fuse([loft([[D.hipY + h0 * D.T, D.nr + r + o * 1.3, D.nr + r + o, -0.008 * L], [D.hipY + h1 * D.T, D.nr + r * 0.5, D.nr + r * 0.5, -0.012 * L]], 0.012 * L)], cell);
  const neckRing = () => collarRing(1.13, D.nr * 1.16 + 0.01 * L, 0.0125 * L, 0.2);
  const collarRing = (y, r, th, tilt = 0.25) => ({ bb: [-r - th, D.hipY + y * D.T - r * tilt - th, -r - th - 0.02 * L, r + th, D.hipY + y * D.T + r * tilt + th, r + th], f: (() => { const g = ring([0, 0, 0], [r, r], th); return (x, yy, z) => g.f(x, yy - (D.hipY + y * D.T) + z * tilt, z + 0.006 * L); })() });
  const topO = { pat: 'top', mode: 'top', slack: 0.01 * L };
  if (t === 'tee') {
    add(N(hem(0.02), 1.09, SO, both((s) => sleeve(D, s, 0.34, SO, 0.022 * L, k))), 3, 'topC', topO);
    add(fuse([neckRing(), ...both((s) => [band(D, s, 0.305, 0.345, 0.0255 * L, k)])], cell), 3.1, 'topC2');
  } else if (t === 'tank') {
    const v = N(hem(0.02), 1.06, SO, []); for (const s of [1, -1]) v.sub(ball([D.S[0] * 1.12 * s, D.S[1] + 0.01 * L, 0], D.ar1 * 1.5), k);
    add(v, 3, 'topC', topO); if (!tuck) add(fuse([torso(D, SO + 0.006 * L, 0.0, 0.08, k)], cell), 3.1, 'topC2');
    add(fuse([collarRing(1.055, D.nr * 1.7 + 0.008 * L, 0.01 * L, 0.3)], cell), 3.1, 'topC2');
  } else if (t === 'long' || t === 'sweater') {
    const o = t === 'long' ? SO : 0.019 * L;
    add(N(hem(0.0), 1.09, o, both((s) => sleeve(D, s, 0.95, o, o + 0.004 * L, k))), 3, 'topC', topO);
    add(fuse([...both((s) => [band(D, s, 0.9, 0.98, o + 0.0085 * L, k)]), ...(tuck ? [] : [torso(D, o + 0.006 * L, -0.03, 0.07, k)])], cell), 3.1, 'topC2');
    if (t === 'long') add(fuse([neckRing()], cell), 3.1, 'topC2'); else add(neckBand(0.014 * L, 1.03, 1.03 + (D.chinY + 0.012 * L - D.hipY) / D.T - 1.03, 0.012 * L), 3.1, 'topC2');
  } else if (t === 'shirt') {
    add(N(hem(-0.02), 1.09, SO, both((s) => sleeve(D, s, 0.95, SO + 0.003 * L, 0.018 * L, k))), 3, 'topC', topO);
    add(fuse(both((s) => [band(D, s, 0.88, 0.97, 0.022 * L, k)]), cell), 3.1, 'topC2');
    const c = fuse([loft([[D.hipY + 1.05 * D.T, D.nr * 1.62 + 0.012 * L, D.nr * 1.6 + 0.014 * L, 0], [D.hipY + 1.19 * D.T, D.nr + 0.016 * L, D.nr + 0.016 * L, -0.01 * L]], 0.01 * L)], cell);
    c.sub({ bb: [-0.1, 0, 0, 0.1, 3, 1], f: (x, y, z) => smax(Math.abs(x) - (y - (D.hipY + 1.04 * D.T)) * 0.5 - 0.002, -z, 0.004) }, k * 0.6);
    add(c, 3.1, 'topC2');
    const ts = torso(D, SO, 0, 1.1, k), bt = [0.16, 0.36, 0.56, 0.76, 0.93].map((h) => surfDot(ts, 0, D.hipY + h * D.T, 0.0095 * L)); add(fuse(bt, cell * 0.7), 3.15, 'btn', { m: 'gloss' });
  } else if (t === 'hoodie') {
    const o = 0.024 * L;
    add(N(tuck ? 0.2 : -0.06, 1.09, o, both((s) => sleeve(D, s, 0.93, o, o + 0.004 * L, k))), 3, 'topC', { ...topO, slack: 0.018 * L });
    const tt = torso(D, o + 0.01 * L, 0.12, 0.44, 0.014 * L), pw = D.ww * 0.72;
    const hd = [], r = D.nr * 1.5 + 0.03 * L, y0 = D.hipY + 1.06 * D.T;
    for (let i = 0; i <= 12; i++) { const a = -2.75 + (5.5 * i) / 12, b = Math.cos(a), back = smooth(0.9, -1, b); hd.push([Math.sin(a) * r * (1 + 0.1 * back), y0 - b * 0.02 * L - back * 0.012 * L, -0.008 * L + (b > 0 ? b * r * 0.95 : b * r * 1.25), 0.026 * L + back * 0.03 * L]); }
    const hl = []; for (let i = 0; i < 12; i++) hl.push([cone(hd[i].slice(0, 3), hd[i + 1].slice(0, 3), hd[i][3], hd[i + 1][3]), 0.012 * L]);
    // 시작 각도는 뒤쪽: 앞에서 벌어지도록 뒤집는다
    add(fuse(hl, cell), 3.1, 'topC', { kind: 'torso' });
    add(fuse([{ bb: [-pw, tt.bb[1], 0, pw, tt.bb[4], tt.bb[5]], f: (x, y, z) => smax(tt.f(x, y, z), Math.max(Math.abs(x) - pw + Math.max(0, y - (D.hipY + 0.27 * D.T)) * 0.6, -z + 0.02 * L), 0.01 * L) }], cell), 3.1, 'topC');
    add(fuse([...both((s) => [band(D, s, 0.89, 0.975, o + 0.009 * L, k)]), ...(tuck ? [] : [torso(D, o + 0.006 * L, -0.1, 0.0, k)])], cell), 3.1, 'topC2');
    const ft = torso(D, o + 0.006 * L, 0.5, 1.09, k), zs = (x, y) => surfZ(ft, x, y), sg = []; for (const s of [1, -1]) { const x = s * 0.034 * L; const ya = D.hipY + 0.98 * D.T, yb = D.hipY + 0.72 * D.T; sg.push(cone([x, ya, zs(x, ya)], [x * 1.1, yb, zs(x, yb)], 0.0065 * L, 0.0065 * L), ball([x * 1.1, yb, zs(x, yb)], 0.011 * L)); }
    add(fuse(sg, cell * 0.8), 3.2, 'topC2');
  } else if (dress) {
    const puff = both((s) => (gownLong ? [ball(along(sx(D.S, s), sx(D.E, s), 0.2), D.ar1 + 0.035 * L)] : sleeve(D, s, 0.3, SO + 0.006 * L, 0.03 * L, k)));
    add(N(0.3, 1.08, SO, puff), 3, 'topC', topO);
    const y = gownLong ? L * 0.035 : lerp(ky, D.hipY, 0.1);
    add(skirt(D, D.hipY + 0.44 * D.T, y, gownLong ? 1.75 : 1.4, gownLong ? 0.03 : 0.035, SO, cell, gownLong ? 11 : 12), 3, 'topC', { pat: 'top', mode: 'skirt', kind: 'skirt', key: 'dsk' });
    add(fuse([torso(D, SO + 0.008 * L, 0.38, 0.5, k)], cell), 3.2, 'topC2');
    add(fuse([neckRing(), ...both((s) => (gownLong ? [band(D, s, 0.2, 0.25, 0.022 * L, k)] : [band(D, s, 0.27, 0.31, 0.034 * L, k)]))], cell), 3.1, 'topC2');
    const by = D.hipY + 0.44 * D.T, bt = torso(D, SO + 0.014 * L, 0.3, 0.6, k), zb = -bt.bb[2] * 0 + backZ(bt, by);
    add(fuse([...both((s) => [[ellipsoid([s * 0.05 * L, by + 0.008 * L, zb], [0.048 * L, 0.032 * L, 0.018 * L]), 0.008 * L], [cone([s * 0.012 * L, by, zb - 0.004 * L], [s * 0.04 * L, by - 0.1 * L, zb - 0.022 * L], 0.012 * L, 0.018 * L, 0.6), 0.006 * L]]), ball([0, by, zb - 0.006 * L], 0.018 * L)], cell), 3.3, 'topC2');
  }
  /* 겉옷 */
  const oo = w.outer;
  if (oo !== 'none') {
    const o = (t === 'hoodie' ? 0.037 : t === 'sweater' ? 0.032 : 0.028) * L, vest = oo === 'vest', coat = oo === 'coat', lo = coat ? 0.1 : skirty ? 0.22 : oo === 'jacket' ? 0.06 : -0.02;
    const sl = vest ? [] : both((s) => sleeve(D, s, oo === 'jacket' ? 0.9 : 0.93, o, o + 0.004 * L, k));
    const v = N(coat ? 0.34 : lo, 1.07, o, sl), tail = coat ? skirt(D, D.hipY + 0.5 * D.T, lerp(ky, D.hipY, 0.05), 1.36, 0, o, cell) : null;
    if (vest) for (const s of [1, -1]) v.sub(ball([D.S[0] * 1.16 * s, D.S[1] + 0.004 * L, 0], D.ar1 * 1.75), k);
    // 앞섶: 위는 벌어지고 아래는 좁게
    const yb = D.hipY + (oo === 'blazer' ? 0.34 : 0.05) * D.T, yt = D.hipY + 1.08 * D.T, g0 = (oo === 'blazer' ? 0.002 : 0.03) * L, g1 = D.nr * 1.35 + 0.012 * L;
    const open = (y) => (y > yb ? lerp(g0, g1, Math.pow(clamp((y - yb) / (yt - yb), 0, 1), oo === 'blazer' ? 1 : 1.6)) : lerp(g0, g0 + 0.05 * L, clamp((yb - y) / (0.8 * D.T), 0, 1)));
    const cut = { bb: null, f: (x, y, z) => smax(Math.abs(x) - open(y), 0.004 * L - z, k * 0.5) };
    v.sub(cut, k * 0.7); if (tail) { tail.sub(cut, k * 0.7); add(tail, 4, 'outC', { pat: 'out', mode: 'skirt', kind: 'skirt', key: 'tail' }); } v.sub(ellipsoid([0, D.hipY + 1.1 * D.T, 0.0], [D.nr + 0.02 * L, 0.05 * L, D.nr + 0.02 * L]), k);
    add(v, 4, 'outC', { pat: 'out', mode: 'out', slack: 0.022 * L });
    // 깃
    const ot = torso(D, o + 0.008 * L, oo === 'blazer' ? 0.36 : 0.5, 1.07, k), lw = (oo === 'blazer' || coat ? 0.036 : 0.024) * L;
    const lap = fuse([{ bb: ot.bb, f: (x, y, z) => { const e = open(y), tt = clamp((y - yb) / (yt - yb), 0, 1), ww = oo === 'blazer' || coat ? lw * smooth(0, 0.55, tt) * (1 - 0.25 * smooth(0.75, 1, tt)) : lw * 0.6; return smax(ot.f(x, y, z), Math.max(Math.abs(x) - e - ww, e - Math.abs(x), 0.004 * L - z), k); } },
      { bb: [-0.2 * L, D.hipY + 1.0 * D.T, -0.2 * L, 0.2 * L, D.hipY + 1.25 * D.T, 0.1 * L], f: (() => { const c = loft([[D.hipY + 1.02 * D.T, D.nr * 1.55 + 0.026 * L, D.nr * 1.5 + 0.03 * L, 0], [D.hipY + 1.17 * D.T, D.nr + 0.03 * L, D.nr + 0.03 * L, -0.012 * L]], k), i = loft([[D.hipY + 0.9 * D.T, D.nr * 1.5 + 0.012 * L, D.nr * 1.4 + 0.016 * L, 0], [D.hipY + 1.3 * D.T, D.nr + 0.014 * L, D.nr + 0.014 * L, -0.012 * L]], k); return (x, y, z) => smax(smax(c.f(x, y, z), -i.f(x, y, z), k * 0.5), z - 0.03 * L, k); })() }], cell);
    add(lap, 4.1, 'outC2');
    if (oo === 'jacket') add(fuse([...both((s) => [band(D, s, 0.86, 0.94, o + 0.009 * L, k)]), { bb: torso(D, o + 0.006 * L, lo - 0.02, lo + 0.08, k).bb, f: (() => { const b = torso(D, o + 0.006 * L, lo - 0.02, lo + 0.08, k); return (x, y, z) => smax(b.f(x, y, z), -cut.f(x, y, z), k); })() }], cell), 4.1, 'outC2');
    if (oo === 'blazer') { const ts = torso(D, o, 0, 1.1, k); add(fuse([0.16, 0.29].map((h) => surfDot(ts, 0.022 * L, D.hipY + h * D.T, 0.012 * L)), cell * 0.7), 4.2, 'btn2', { m: 'metal' }); }
  }
  /* 신발 */
  if (w.shoe !== 'none') {
    const f = D.fs, o = 0.01 * L, fr = f * 0.19 + o, l = [], so = [], tr = [], sole = (w.shoe === 'flat' ? 0.012 : 0.02) * L;
    const top = { sneaker: D.ay + 0.012 * L, flat: D.ay * 0.82, boots: lerp(D.ay, ky, 0.42), long: lerp(D.ay, ky, 0.86) }[w.shoe], oB = 0.018 * L;
    for (const s of [1, -1]) {
      const x = D.lx * s, hx = x + s * f * 0.03;
      l.push([cone([x, fr, -f * 0.2], [hx, fr * 0.86, f * 0.56], fr, fr * 1.04), 0.02 * L], [cone([x, D.ay * 0.8, f * 0.02], [hx, fr * 0.9, f * 0.45], D.lr3 * 0.95 + o, fr * 0.8), 0.02 * L]);
      if (w.shoe === 'boots' || w.shoe === 'long') l.push([legBand(D, s, D.ay * 0.7, top, oB, k), 0.022 * L]); else l.push([tube([x, D.ay * 0.5, -0.004 * L], [x, top, -0.006 * L], D.lr3 + o * 1.3, D.lr3 + o * 1.25, k, false), 0.02 * L]);
      const R = fr * 1.1; so.push({ bb: [x - R * 1.3, 0, -f * 0.2 - R, x + R * 1.3, sole, f * 0.56 + R], f: (X, y, z) => { const tt = clamp((z + f * 0.2) / (f * 0.76), 0, 1); return smax(Math.hypot(X - lerp(x, hx, tt), z - lerp(-f * 0.2, f * 0.56, tt)) - R * lerp(0.98, 1.06, tt), Math.max(-y, y - sole), k * 0.7); } });
      if (w.shoe === 'boots' || w.shoe === 'long') tr.push(legBand(D, s, top - 0.022 * L, top + 0.006 * L, oB + 0.006 * L, k));
      if (w.shoe === 'sneaker') { for (let i = 0; i < 3; i++) { const u = 0.34 + i * 0.2, z = lerp(f * 0.02, f * 0.45, u), yy = lerp(D.ay * 0.8 + D.lr3 * 0.95 + o, fr * 0.9 + fr * 0.8, u), rr = f * 0.075; tr.push(cone([lerp(x, hx, u) - rr, yy, z], [lerp(x, hx, u) + rr, yy, z], 0.0062 * L, 0.0062 * L)); } tr.push([tube([x, top - 0.012 * L, -0.006 * L], [x, top + 0.006 * L, -0.006 * L], D.lr3 + o * 1.7, D.lr3 + o * 1.7, k, false), 0]); }
      if (w.shoe === 'flat') tr.push(ball([lerp(x, hx, 0.5), fr * 1.72, f * 0.34], 0.012 * L));
    }
    const v = fuse(l, cell); v.and(fn((x, y) => sole * 0.6 - y), k * 0.5); add(v, 1.8, 'shoeC'); add(fuse(so, cell * 0.85), 1.9, 'shoeC2', { key: 'sole' }); add(fuse(tr, cell * 0.8), 1.9, 'shoeC2', { key: 'lace' });
  }
  return out;
}
function surfZ(p, x, y) { let a = 0, b = p.bb[5] + 0.1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (p.f(x, y, m) > 0) b = m; else a = m; } return a; }
function backZ(p, y) { let a = 0, b = p.bb[2] - 0.1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (p.f(0, y, m) > 0) b = m; else a = m; } return a; }
function surfDot(p, x, y, r) { return ellipsoid([x, y, surfZ(p, x, y)], [r, r, r * 0.55]); }

function neckBack(a, w, D, q) {
  const L = thick(D), k = 0.008 * L, out = [], cell = q * D.L, o = { none: 0.016, jacket: 0.03, vest: 0.03, coat: 0.03, blazer: 0.03 }[w.outer] * L + (w.top === 'hoodie' ? 0.012 * L : 0);
  const add = (v, col, e = {}) => out.push({ v, layer: 5, col, ...e }), Y = (h) => D.hipY + h * D.T, ny = Y(1.12);
  const front = torso(D, w.top === 'hoodie' ? 0.024 * L : 0.013 * L, 0, 1.3, k);
  if (a.neck === 'scarf') {
    const r = D.nr + 0.032 * L, l = [], b = torso(D, o + 0.016 * L, 0, 1.3, k);
    for (let i = 0; i < 14; i++) { const p = (j) => { const g = (j / 14) * Math.PI * 2; return [Math.sin(g) * r * 1.12, ny + 0.018 * L - Math.cos(g) * 0.016 * L + Math.sin(g * 3) * 0.004 * L, Math.cos(g) * r - 0.004 * L]; }; l.push([cone(p(i), p(i + 1), 0.033 * L, 0.033 * L), 0.01 * L]); }
    const x = 0.05 * L, z = (y) => surfZ(b, x, y); l.push([cone([x, Y(1.04), z(Y(0.98)) + 0.01 * L], [x * 1.1, Y(0.74), z(Y(0.74))], 0.03 * L, 0.034 * L, 0.5), 0.01 * L], [tube([x * 1.1, Y(0.74), z(Y(0.74))], [x * 1.25, Y(0.46), z(Y(0.5))], 0.033 * L, 0.036 * L, k), 0.004 * L]);
    add(fuse(l, cell), 'neckC', { kind: 'torso' });
  } else if (a.neck === 'tie' || a.neck === 'bow') {
    const y = Y(1.05), z = surfZ(front, 0, Y(1.02)) + 0.008 * L, l = [];
    if (a.neck === 'bow') for (const s of [1, -1]) l.push([cone([0.008 * L * s, y, z], [0.05 * L * s, y, z - 0.006 * L], 0.011 * L, 0.028 * L, 0.6), 0.006 * L]), l.push(0);
    else { const zz = (h) => surfZ(front, 0, Y(h)) + 0.006 * L, W = [[1.0, 0.012], [0.8, 0.018], [0.55, 0.025], [0.38, 0.029], [0.29, 0.006]]; for (let i = 0; i < 4; i++) l.push([cone([0, Y(W[i][0]), zz(W[i][0])], [0, Y(W[i + 1][0]), zz(W[i + 1][0])], W[i][1] * L, W[i + 1][1] * L, 0.38), 0.004 * L]); }
    l.push([ellipsoid([0, y, z], [0.017 * L, 0.018 * L, 0.014 * L]), 0.003 * L]);
    add(fuse(l.filter(Boolean), cell * 0.8), 'neckC', { kind: 'torso', layer: 3.6 });
  } else if (a.neck === 'choker') {
    const b = torso(D, 0.016 * L + (w.top === 'hoodie' ? 0.012 * L : 0), 0, 1.3, k), tr = traps(D, 0.016 * L), pts = [], f = (x, y, z) => Math.min(b.f(x, y, z), tr[0].f(x, y, z), tr[1].f(x, y, z));
    for (let i = 0; i <= 28; i++) { const g = (i / 28) * Math.PI * 2 - Math.PI, y = Y(1.17) - Math.pow((Math.cos(g) + 1) / 2, 1.5) * 0.34 * D.T, x = Math.sin(g), z = Math.cos(g); let r0 = D.sw; while (r0 > 0.01 && f(x * r0, y, z * r0) > 0) r0 -= 0.002; pts.push([x * r0, y, z * r0]); }
    const m = pts[14], l = [rope(pts, () => 0.0075 * L), ellipsoid([m[0], m[1] - 0.014 * L, m[2] + 0.003 * L], [0.021 * L, 0.021 * L, 0.01 * L])]; add(fuse(l, cell * 0.8), 'neckC', { kind: 'torso', m: 'metal' });
  }
  const B = torso(D, o, -0.2, 1.3, k), zb = backZ(B, Y(0.72));
  if (a.back === 'bag') {
    const w0 = D.cw * 0.72, h = D.T * 0.44, d = D.cw * 0.42, c = [0, Y(0.56), zb - d * 0.86];
    add(fuse([[box(c, [w0, h, d], 0.05 * L), 0], [box([0, c[1] - h * 0.35, c[2] - d * 0.9], [w0 * 0.72, h * 0.42, d * 0.45], 0.03 * L), 0.006 * L]], cell), 'backC', { kind: 'torso' });
    const l = [], r = 0.018 * L, x = D.cw * 0.6, g = torso(D, o + 0.012 * L, -0.2, 1.3, k); for (const s of [1, -1]) { const P = [[x, Y(0.92), zb - 0.01 * L], [x * 0.95, Y(1.06), -0.01 * L], [x * 0.98, Y(0.9), 0], [x * 1.02, Y(0.66), 0], [D.ww * 0.98 + o, Y(0.42), 0], [x, Y(0.28), zb - 0.01 * L]]; P[1][1] = (() => { let p = Y(1.3); while (p > Y(0.8) && g.f(x * 0.95, p, -0.01 * L) > 0) p -= 0.003; return p; })(); P[2][2] = surfZ(g, P[2][0], P[2][1]); P[3][2] = surfZ(g, P[3][0], P[3][1]); P[4][2] = 0.02 * L; for (let i = 0; i < 5; i++) { const a0 = sx(P[i], s), b0 = sx(P[i + 1], s); l.push([cone(a0, b0, r, r), 0.006 * L]); } }
    l.push([box([0, c[1] + h * 0.34, c[2] - d * 1.0], [w0 * 0.96, 0.008 * L, d * 0.2], 0.006 * L), 0], ring([0, c[1] + h * 1.02, c[2] + d * 0.3], [0.03 * L, 0.03 * L], 0.008 * L, 'z')); add(fuse(l, cell), 'backC2', { kind: 'torso' });
  } else if (a.back === 'cape') {
    const y0 = lerp(D.ay, D.ky, 0.35), top = Y(1.1), h = top - y0, wv = (g, t) => 1 + 0.045 * (1 - t) * Math.cos(g * 9), p = (e) => [[y0, D.sw * 1.45 + e, D.sw * 1.15 + e, -0.03 * L], [y0 + h * 0.5, D.sw * 1.3 + e, D.sw * 0.95 + e, -0.02 * L], [y0 + h * 0.84, D.sw * 1.16 + o + e, D.cw * 0.84 + o + e, -0.006 * L], [y0 + h * 0.95, D.sw * 0.9 + o + e, D.cw * 0.7 + o + e, 0], [top + 0.012 * L, D.nr * 1.3 + 0.03 * L + e, D.nr * 1.3 + 0.03 * L + e, 0]];
    const v = fuse([loft(p(0), k, wv)], cell), n = p(-0.022 * L); n[0][0] -= 0.05 * L; n[4][0] += 0.05 * L; v.sub(loft(n, k, wv), k * 0.6);
    v.and(fn((x, y, z) => z - lerp(-0.02 * L, D.cw * 0.35, smooth(y0 + h * 0.72, top, y))), k); add(v, 'backC', { kind: 'torso2', m: 'cloth' });
    const z = surfZ(torso(D, o + 0.02 * L, 0, 1.3, k), 0, Y(1.0)); add(fuse([...both((s) => [cone([s * D.cw * 0.5, Y(1.0), surfZ(torso(D, o + 0.016 * L, 0, 1.3, k), D.cw * 0.5, Y(1.0))], [0, Y(0.98), z], 0.01 * L, 0.01 * L)]), ellipsoid([0, Y(0.98), z + 0.004 * L], [0.024 * L, 0.024 * L, 0.012 * L])], cell * 0.8), 'backC2', { kind: 'torso', m: 'metal' });
  } else if (a.back === 'wings') {
    const l = []; for (const s of [1, -1]) for (let i = 0; i < 7; i++) { const g = 0.95 - i * 0.27, len = D.T * (1.45 - i * 0.13), r0 = [0.045 * L * s, Y(0.78 - i * 0.022), zb - 0.012 * L], m = [r0[0] + Math.cos(g) * len * 0.55 * s, r0[1] + Math.sin(g) * len * 0.55, r0[2] - 0.05 * L - i * 0.003 * L], e = [r0[0] + Math.cos(g - 0.22) * len * s, r0[1] + Math.sin(g - 0.22) * len, r0[2] - 0.085 * L - i * 0.005 * L]; l.push([cone(r0, m, 0.022 * L, 0.05 * L, 0.34), 0.008 * L], [cone(m, e, 0.05 * L, 0.034 * L, 0.34), 0.008 * L]); }
    add(fuse(l, cell), 'backC', { kind: 'chest' });
  } else if (a.back === 'tail') {
    const P = [], z = backZ(torso(D, 0.01 * L, -0.2, 1.3, k), Y(0.08)); for (let i = 0; i <= 12; i++) { const t = i / 12; P.push([Math.sin(t * 3.2) * 0.08 * L, Y(0.08) - 0.02 * L + t * t * 0.4 * L - Math.sin(t * Math.PI) * 0.07 * L, z + 0.02 * L - Math.sin(t * 2.0) * 0.4 * L]); }
    const R = (t) => (0.02 + 0.05 * Math.pow(Math.sin(Math.min(1, t * 0.9 + 0.08) * Math.PI), 1.2)) * L, l = [], l2 = []; for (let i = 0; i < 12; i++) { const c = cone(P[i], P[i + 1], R(i / 12), R((i + 1) / 12)); (i > 9 ? l2 : l).push([c, 0.01 * L]); }
    add(fuse(l, cell), 'backC', { kind: 'hips' }); add(fuse(l2, cell), 'backC2', { kind: 'hips' });
  }
  return out;
}

/* ---------- 한데 모으기 ---------- */
const scaleGeo = (g, s, y) => { const p = new Float32Array(g.pos.length); for (let i = 0; i < p.length; i += 3) { p[i] = g.pos[i] * s; p[i + 1] = g.pos[i + 1] * s + y; p[i + 2] = g.pos[i + 2] * s; } return { ...g, pos: p }; };
// 안쪽 겹에 묻힌 세모 지우기 (움직일 때 삐져나오지 않게)
function cull(g, vols, deep) {
  const n = g.pos.length / 3, hid = new Uint8Array(n);
  for (const v of vols) for (let i = 0; i < n; i++) if (!hid[i] && v.at(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]) < -deep) hid[i] = 1;
  const a = []; for (let i = 0; i < g.idx.length; i += 3) if (!(hid[g.idx[i]] && hid[g.idx[i + 1]] && hid[g.idx[i + 2]])) a.push(g.idx[i], g.idx[i + 1], g.idx[i + 2]);
  return new Uint32Array(a);
}

export class Builder {
  constructor() { this.c = new Map(); }
  memo(name, key, f) { name += '@' + this.fine; const h = this.c.get(name); if (h && h.k === key) return h.v; const v = f(); this.c.set(name, { k: key, v }); return v; }
  // fine = 1 곱게, 1.8쯤이면 끌면서 미리 보기용
  build(c, fine = 1) {
    this.fine = fine;
    const D = this.memo('D', JSON.stringify(c.body), () => dims(c.body)), q = 0.0105 * fine, qh = (0.0215 * fine) / 1, parts = [];
    if (!D.fT) { D.fT = torso(D, 0).f; const A = arm(D, 1, 0); D.fA = (x, y, z) => Math.min(A[0].f(x, y, z), A[1].f(x, y, z)); }
    D.wid = c.face.wid; D.hc = [0, D.chinY + D.hh * 0.5, 0];
    const { skin: _s, ...bk } = c.body, B = JSON.stringify(bk) + fine, f = c.face, hh = D.hh, y0 = D.chinY, L = D.L;
    const body = this.memo('body', B, () => { const v = bodyVol(D, q * L), g = v.mesh(); return { v, g: { ...g, ...skin(D, g.pos, 'body', 0) } }; });
    const wk = JSON.stringify([c.wear.top, c.wear.bot, c.wear.outer, c.wear.shoe, c.wear.sock]);
    const finish = (x, i, pre) => { let g = x.v.mesh(); if (x.pat) g = patUV(D, g, x.mode); const kind = x.kind || 'body'; if (kind === 'chest' || kind === 'hips') x.bone = kind; else Object.assign(g, skinOf(D, g.pos, kind, x.slack || 0)); return { ...x, g, key: pre + i }; };
    const cl = this.memo('wear', B + wk, () => clothes(c.wear, D, q).map((x, i) => finish(x, i, 'w')));
    const nb = this.memo('nb', B + wk + c.acc.neck + c.acc.back, () => neckBack(c.acc, c.wear, D, q).map((x, i) => finish(x, i, 'n')));
    const all = [...cl, ...nb];
    const ck = B + wk + c.acc.neck;
    const cut = this.memo('cull', ck, () => { const solid = cl, deep = 0.006 * L; return { body: cull(body.g, solid.map((x) => x.v), deep), w: cl.map((x) => cull(x.g, solid.filter((z) => z.layer > x.layer + 0.3).map((z) => z.v), deep)) }; });
    parts.push({ key: 'body', geo: { ...body.g, idx: cut.body, full: body.g.idx }, mat: { c: 'body.skin', kind: 'skin' } });
    cl.forEach((x, i) => parts.push({ key: x.key, geo: { ...x.g, idx: cut.w[i], full: x.g.idx }, bone: x.bone, mat: { c: x.col === 'btn' ? '#ffffff' : x.col === 'btn2' ? '#e8c76a' : 'wear.' + x.col, kind: x.m || 'cloth', pat: x.pat } }));
    nb.forEach((x) => parts.push({ key: x.key, geo: x.g, bone: x.bone, mat: { c: 'acc.' + x.col, kind: x.m || 'cloth' } }));
    for (const s of ['L', 'R']) { const p = c.pose['h' + s.toLowerCase()], h = this.memo('hand' + s, B + p, () => handVol(D, s === 'L' ? 1 : -1, p, D.hs * 0.034 * fine).mesh()); parts.push({ key: 'hand' + s, geo: h, bone: 'hand' + s, mat: { c: 'body.skin', kind: 'skin' } }); }
    /* 머리 */
    const fk = JSON.stringify([f.wid, f.jaw, f.chin, f.cheek, f.nose, f.ears, f.ear]) + fine;
    const head = this.memo('head', fk, () => { const v = headVol(f, D.t, qh * 0.72); return { v, g: v.mesh(), p: facePatch(v) }; });
    const S = (name, g) => this.memo('s' + name, fk + B + name + (g.tag || (g.tag = ++tag)), () => scaleGeo(g, hh, y0));
    parts.push({ key: 'head', geo: S('head', head.g), bone: 'head', mat: { c: 'body.skin', kind: 'skin' } });
    parts.push({ key: 'face', geo: S('face', head.p), bone: 'head', mat: { kind: 'face' } });
    const hat = c.acc.hat, hk = JSON.stringify([c.hair.f, c.hair.b, c.hair.x, c.hair.len, c.hair.vol, HAT_CUT[hat] ? 1 : 0, f.ear === 'elf', f.wid, c.hair.b === 'long' || c.hair.b === 'wave' || c.hair.b === 'medium' ? [D.t, c.body.sh, c.body.w, c.acc.back === 'bag'] : 0]) + fine;
    const hair = this.memo('hair', hk, () => hairVols(c.hair, { wid: f.wid, t: D.t, D, hat: HAT_CUT[hat], cell: qh, bag: c.acc.back === 'bag' }).map(([v, col]) => [v.mesh(), col]));
    hair.forEach(([g, col], i) => parts.push({ key: 'hair' + i, geo: S('hair' + i, g), bone: 'head', mat: { c: 'hair.c', kind: 'hair', tie: col } }));
    if (f.beard !== 'none') { const b = this.memo('beard', fk + f.beard, () => beardVol(f, head.v, qh * 0.8).mesh()); parts.push({ key: 'beard', geo: S('beard', b), bone: 'head', mat: { c: f.browOwn ? 'face.browC' : 'hair.c', kind: 'hair', flat: true } }); }
    if (hat !== 'none') this.memo('hat', hat + f.wid + fine, () => hatVols(hat, D, qh).map(([v, a, m]) => [v.mesh(), a, m])).forEach(([g, a, m], i) => parts.push({ key: 'hat' + i, geo: S('hat' + i, g), bone: 'head', mat: { c: a === 1 ? 'acc.hatC' : 'acc.hatC2', kind: m } }));
    const gl = c.acc.glass;
    if (gl !== 'none') this.memo('glass', gl + fk + f.ex + f.ey, () => glassVols(gl, f, qh * 0.72, head.v).map(([v, a, m]) => [v.mesh(), a, m])).forEach(([g, a, m], i) => parts.push({ key: 'glass' + i, geo: S('glass' + i, g), bone: 'head', mat: { c: 'acc.glassC', kind: m } }));
    /* 가슴 글자 */
    if (c.wear.txt && c.wear.top !== 'gown') {
      const o = cl.find((x) => x.layer === 3), g = this.memo('txt', B + wk, () => { const r = D.cw * 0.66, y = D.hipY + 0.72 * D.T; const p = patch(28, 28, (u, v) => [[lerp(-r, r, u), y + lerp(-r, r, v), D.cw * 1.6], [0, 0, -1], D.cw * 1.6], o.v, 0.0022 * L); return { ...p, ...skin(D, p.pos, 'body', 0) }; });
      parts.push({ key: 'txt', geo: g, mat: { kind: 'text' } });
    }
    return { D, parts, headVol: head.v };
  }
}
let tag = 0;
function skinOf(D, pos, kind, slack) {
  if (kind === 'torso2') { const r = skin(D, pos, 'torso', slack); return r; }
  return skin(D, pos, kind, slack);
}
function beardVol(f, hv, cell) {
  const id = f.beard, v = new Vol([-0.42, -0.2, -0.05, 0.42, 0.45, 0.6], cell), my = 0.215 + f.my * 0.03;
  const zf = (x, y) => 0.7 - Math.max(0, hv.ray([x, y, 0.7], [0, 0, -1], 0.7));
  if (id === 'mus' || id === 'full') for (const s of [1, -1]) { const p = [[0.012, my + 0.062], [0.075, my + 0.058], [0.15, my + 0.02], [0.185, my + 0.03]].map(([x, y]) => [x * s, y, zf(x * s, y)]); v.add(cone(p[0], p[1], 0.022, 0.03), 0.01); v.add(cone(p[1], p[2], 0.03, 0.018), 0.01); v.add(cone(p[2], p[3], 0.018, 0.005), 0.01); }
  if (id === 'goatee') { v.add(ellipsoid([0, 0.045, zf(0, 0.09) - 0.02], [0.085, 0.1, 0.055]), 0.02); v.add(cone([0, 0.02, zf(0, 0.09) - 0.02], [0, -0.09, zf(0, 0.09)], 0.05, 0.012), 0.03); }
  if (id === 'full') {
    const u = new Vol([-0.42, -0.2, -0.05, 0.42, 0.45, 0.6], cell);
    u.each(null, 0, (_, x, y, z) => smax(smin(hv.at(x, y, z) - 0.034, Math.hypot(x / 1.5, y + 0.0, (z - 0.24) / 1.2) - 0.13, 0.08), Math.max(y - (0.15 + 0.55 * Math.pow(Math.abs(x), 1.15)), Math.max(0.07 - z, Math.abs(x) - 0.4)), 0.02));
    u.sub(ellipsoid([0, my, 0.45], [0.085, 0.045, 0.2]), 0.015); u.sub(fn((x, y, z) => hv.at(x, y, z) + 0.02), 0);
    v.each(null, 0, (a, x, y, z) => smin(a, u.at(x, y, z), 0.01));
  }
  return v;
}
