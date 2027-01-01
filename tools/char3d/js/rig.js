// 뼈대 치수와 옮겨 입히기: 서로 다른 모델에서 온 조각을 한 몸에 맞춘다 (three 없이 돌아감)
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// 부품이 쓰는 짧은 이름 → 뼈
export const ALIAS = { hips: 'hips', spine: 'spine', chest: 'upperChest', neck: 'neck', head: 'head', armL: 'leftUpperArm', foreL: 'leftLowerArm', handL: 'leftHand', armR: 'rightUpperArm', foreR: 'rightLowerArm', handR: 'rightHand', legL: 'leftUpperLeg', shinL: 'leftLowerLeg', footL: 'leftFoot', legR: 'rightUpperLeg', shinR: 'rightLowerLeg', footR: 'rightFoot' };
export const UNALIAS = Object.fromEntries(Object.entries(ALIAS).map(([a, b]) => [b, a]));
export const SEX = { vic: 'f', shibu: 'f', shino: 'f', dark: 'f', vita: 'f', hsf: 'f', vivi: 'f', saku: 'm', hsm: 'm' };
const bare = (n) => n.replace(/^(left|right)/, '');
// 몸 굵기 (반지름, 미터): [옆, 앞뒤]
const G = {
  f: { hips: [0.094, 0.082], spine: [0.078, 0.072], chest: [0.08, 0.075], upperChest: [0.087, 0.085], Shoulder: [0.087, 0.085], neck: [0.033, 0.04], UpperArm: [0.03, 0.03], LowerArm: [0.022, 0.022], UpperLeg: [0.055, 0.06], LowerLeg: [0.036, 0.042] },
  m: { hips: [0.101, 0.09], spine: [0.094, 0.08], chest: [0.102, 0.083], upperChest: [0.117, 0.088], Shoulder: [0.117, 0.088], neck: [0.045, 0.05], UpperArm: [0.037, 0.037], LowerArm: [0.026, 0.026], UpperLeg: [0.062, 0.07], LowerLeg: [0.04, 0.046] }
};
const NEXT = { hips: 'spine', spine: 'chest', chest: 'upperChest', upperChest: 'neck', neck: 'head', UpperArm: 'LowerArm', LowerArm: 'Hand', UpperLeg: 'LowerLeg', LowerLeg: 'Foot' };
const sideOf = (n) => (n.startsWith('left') ? 'left' : n.startsWith('right') ? 'right' : '');
export const isFinger = (n) => /Thumb|Index|Middle|Ring|Little/.test(n);

/* ---------- 체형 → 뼈대 ---------- */
export function makeRig(rigs, b) {
  const src = rigs[b.base === 'm' ? 'hsm' : 'vic'], J = {}, par = {}, g = {}; const sex = b.base === 'm' ? 'm' : 'f';
  const at = (n) => src[n].slice(1);
  const order = []; const visit = (n) => { if (order.includes(n)) return; if (src[n][0]) visit(src[n][0]); order.push(n); }; Object.keys(src).forEach(visit);
  for (const n of order) {
    const p = src[n][0]; par[n] = p; if (!p) { J[n] = at(n); continue; } const a = at(n), q = at(p), d = [a[0] - q[0], a[1] - q[1], a[2] - q[2]], k = bare(n), pk = bare(p); let s = [1, 1, 1];
    if (k === 'LowerLeg' || (k === 'Foot' && pk === 'LowerLeg')) s = [b.hi, b.leg, 1]; else if (k === 'UpperLeg') s = [b.hi * b.w ** 0.5, 1, 1]; else if (k === 'LowerArm' || k === 'Hand') s = [b.arm, 1, 1]; else if (k === 'UpperArm' || k === 'Shoulder') s = [b.sh, 1, 1]; else if (k === 'Toes') s = [b.foot, b.foot, b.foot]; else if (isFinger(k)) s = [b.hand, b.hand, b.hand]; else if (['spine', 'chest', 'upperChest', 'neck'].includes(k)) s = [1, b.torso, 1]; else if (k === 'head') s = [1, b.nk, 1];
    J[n] = [J[p][0] + d[0] * s[0], J[p][1] + d[1] * s[1], J[p][2] + d[2] * s[2]];
  }
  const w = b.w, li = b.limb * w ** 0.6, set = (k, x, z = x) => { g[k] = [G[sex][k][0] * x, G[sex][k][1] * z]; };
  set('hips', b.hi * w ** 0.8, w * b.hi ** 0.5); set('spine', b.wa * w, w * b.wa ** 0.6); set('chest', (b.wa * b.sh) ** 0.5 * w ** 0.7, w ** 0.9); set('upperChest', b.sh * w ** 0.3, w ** 0.6); set('Shoulder', b.sh, w ** 0.5); set('neck', w ** 0.5); set('UpperArm', li); set('LowerArm', li ** 0.9); set('UpperLeg', li * b.hi ** 0.4); set('LowerLeg', li);
  // 키 맞추기: 정수리에서 발바닥까지 h(미터). fh = 발목에서 바닥까지
  const ay = (b.fh || 0.13) * b.foot, k = (b.h / 100) / (J.head[1] + 0.222 * b.head - (J.leftFoot[1] - ay));
  for (const n in J) J[n] = J[n].map((v) => v * k); for (const n in g) g[n] = g[n].map((v) => v * k);
  const dy = J.leftFoot[1] - ay * k; for (const n in J) J[n][1] -= dy;
  return { sex, bu: sex === 'f' ? b.bu || 1 : 1, J, par, g, order, head: b.head * k, foot: b.foot * k, ay: ay * k, k };
}

/* ---------- 한 뼈의 옮김: p → T + s(p − S) + t·(남는 어긋남) ---------- */
function bmap(n, src, D, grow) {
  const k = bare(n), S = src.J[n], T = D.J[n], sd = sideOf(n);
  if (n === 'head') return { S, T, s: [D.head, D.head, D.head], ax: -1 };
  if (k === 'Hand' || isFinger(k)) { const u = src.hl ? (D.hl / src.hl) : 1; return { S, T, s: [u, u, u], ax: -1 }; }
  if (k === 'Foot' || k === 'Toes') return { S, T, s: [D.foot, D.foot, D.foot], ax: -1 };
  const gs = G[src.sex][k], gt = D.g[k]; if (!gs) return { S, T, s: [1, 1, 1], ax: -1 };
  const rx = (gt[0] / gs[0]) * grow, rz = (gt[1] / gs[1]) * grow, arm = /Arm/.test(k), ax = arm ? 0 : 1; let c = NEXT[k]; if (c && sd) c = sd + c; if (c && !src.J[c]) c = NEXT[bare(c)];
  if (k === 'Shoulder') return { S, T, s: [rx, 1, rz], ax: -1 };
  if (!c || !src.J[c]) return { S, T, s: [rx, 1, rz], ax: -1 };
  const Sc = src.J[c], Tc = D.J[c] || T, len = Sc[ax] - S[ax], r = (Tc[ax] - T[ax]) / len, s = arm ? [r, rx, rz] : [rx, r, rz], e = [0, 1, 2].map((i) => Tc[i] - T[i] - s[i] * (Sc[i] - S[i])); e[ax] = 0; return { S, T, s, ax, len, e };
}
const srcCache = new Map();
export function srcRig(rigs, key) { if (srcCache.has(key)) return srcCache.get(key); const J = {}; for (const n in rigs[key]) J[n] = rigs[key][n].slice(1); const r = { J, sex: SEX[key], hl: J.leftMiddleProximal ? Math.hypot(...J.leftMiddleProximal.map((v, i) => v - J.leftHand[i])) : 0 }; srcCache.set(key, r); return r; }
function apply(m, p, o, f) { let x = m.T[0] + m.s[0] * (p[0] - m.S[0]), y = m.T[1] + m.s[1] * (p[1] - m.S[1]), z = m.T[2] + m.s[2] * (p[2] - m.S[2]); if (m.ax >= 0) { const t = clamp((p[m.ax] - m.S[m.ax]) / m.len, 0, 1); x += m.e[0] * t; y += m.e[1] * t; z += m.e[2] * t; } o[0] += x * f; o[1] += y * f; o[2] += z * f; }

// 가슴 크기 (여자 체형): 몸과 옷을 같은 만큼 앞뒤로 밀어 서로 뚫지 않게 한다. 법선은 기울기의 절반만 돌린다 (애니 그림자가 얼룩지지 않게)
function bust(pos, nor, D) {
  const U = D.J.upperChest, L = D.J.neck[1] - U[1], R = D.g.upperChest[0], cx = R * 0.7, sx = R * 0.62, cy = U[1] - L * 0.24, sy = L * 0.52, A = (D.bu - 1) * 0.056 * D.k, o = Float32Array.from(nor);
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i] - U[0], dy = pos[i + 1] - cy, f = smooth(U[2], U[2] + 0.07 * D.k, pos[i + 2]); if (!f || Math.abs(dy) > sy * 3.5) continue;
    const a = Math.exp(-(((x - cx) / sx) ** 2)), b = Math.exp(-(((x + cx) / sx) ** 2)), v = Math.exp(-((dy / sy) ** 2)) * f * A; pos[i + 2] += (a + b) * v;
    const gx = ((a * (x - cx) + b * (x + cx)) * -2 * v) / (sx * sx), gy = (-2 * dy * (a + b) * v) / (sy * sy), z = nor[i + 2], p = nor[i] - gx * z * 0.5, q = nor[i + 1] - gy * z * 0.5, l = Math.hypot(p, q, z) || 1; o[i] = p / l; o[i + 1] = q / l; o[i + 2] = z / l;
  }
  return o;
}

// 조각 p를 뼈대 D에 맞춘 새 좌표. opt: grow 넉넉함, skirt 치마(세로는 다리 길이를 따름), warp(머리 기준 좌표를 바꾸는 함수)
export function refit(p, rigs, D, opt = {}) {
  const src = srcRig(rigs, p.rig); if (!D.hl) D.hl = Math.hypot(...D.J.leftMiddleProximal.map((v, i) => v - D.J.leftHand[i]));
  const grow = opt.grow || 1, maps = p.bones.map((n) => bmap(src.J[n] ? n : 'head', src, D, grow)), nb = p.bones.length, own = [];
  const leg = (D.J.leftUpperLeg[1] - D.J.leftFoot[1]) / (src.J.leftUpperLeg[1] - src.J.leftFoot[1]);
  // 머리카락·치마·소매의 덤 뼈는 가장 가까운 사람 뼈를 따른다
  const human = (q) => { while (typeof q === 'number' && q >= nb) q = p.extra[q - nb][1]; q = typeof q === 'number' ? p.bones[q] : q; return src.J[q] ? q : 'head'; };
  const ex = p.extra.map((e) => { const h = human(e[1]); let m = bmap(h, src, D, grow); if (opt.skirt && h === 'hips') m = { S: m.S, T: m.T, s: [m.s[0], leg, m.s[2]], ax: -1 }; return m; });
  if (opt.skirt) { const i = p.bones.indexOf('hips'); if (i >= 0) { const m = maps[i]; maps[i] = { S: m.S, T: m.T, s: [m.s[0], leg, m.s[2]], ax: -1 }; } }
  const all = [...maps, ...ex], n = p.n, out = new Float32Array(n * 3), v = [0, 0, 0], o = [0, 0, 0], warp = opt.warp, S0 = src.J.head;
  for (let i = 0; i < n; i++) {
    v[0] = p.pos[i * 3]; v[1] = p.pos[i * 3 + 1]; v[2] = p.pos[i * 3 + 2]; if (warp) { v[0] -= S0[0]; v[1] -= S0[1]; v[2] -= S0[2]; warp(v, i); v[0] += S0[0]; v[1] += S0[1]; v[2] += S0[2]; }
    o[0] = o[1] = o[2] = 0; for (let k = 0; k < 4; k++) { const w = p.w[i * 4 + k]; if (w) apply(all[p.j[i * 4 + k]], v, o, w / 255); } out[i * 3] = o[0]; out[i * 3 + 1] = o[1]; out[i * 3 + 2] = o[2];
  }
  p.extra.forEach((e, i) => { const q = [e[2], e[3], e[4]], r = [0, 0, 0]; if (warp) { for (let k = 0; k < 3; k++) q[k] -= S0[k]; warp(q, -1); for (let k = 0; k < 3; k++) q[k] += S0[k]; } apply(ex[i], q, r, 1); own.push(r); });
  const nor = D.bu !== 1 && !warp ? bust(out, p.nor, D) : p.nor;
  return { pos: out, nor, ex: own, s: maps.length ? maps[0].s[0] : 1 };
}

/* ---------- 몸에서 옷에 가려지는 세모 지우기 ---------- */
// 세모마다 [부위, 값]: 부위 t 몸통(0 골반 ~ 1 목), a 팔(0 어깨 ~ 1 팔꿈치 ~ 2 손목 ~ 손), l 다리(0 골반 ~ 1 무릎 ~ 2 발목), f 발
export function regions(p, rigs) {
  const J = srcRig(rigs, p.rig).J, n = p.n, kind = new Uint8Array(n), val = new Float32Array(n);
  for (let i = 0; i < n; i++) { let b = 0; for (let k = 1; k < 4; k++) if (p.w[i * 4 + k] > p.w[i * 4 + b]) b = k; const q = p.j[i * 4 + b]; const nm = q < p.bones.length ? p.bones[q] : 'upperChest', k = bare(nm), x = Math.abs(p.pos[i * 3]), y = p.pos[i * 3 + 1];
    if (/UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little/.test(k)) { const a = J.leftUpperArm[0], e = J.leftLowerArm[0], h = J.leftHand[0]; kind[i] = 2; val[i] = x < e ? (x - a) / (e - a) : 1 + (x - e) / (h - e); }
    else if (/Leg/.test(k)) { const a = J.leftUpperLeg[1], e = J.leftLowerLeg[1], h = J.leftFoot[1]; kind[i] = 3; val[i] = y > e ? (a - y) / (a - e) : 1 + (e - y) / (e - h); } else if (/Foot|Toes/.test(k)) { kind[i] = 4; val[i] = 1; } else { kind[i] = 1; val[i] = (y - J.hips[1]) / (J.neck[1] - J.hips[1]); if (k === 'head') val[i] = 2; }
  }
  return { kind, val };
}
export function hideIdx(p, reg, hide, keep = false) { // keep: 거꾸로 그 부분만 남긴다
  const K = ['', 't', 'a', 'l', 'f'], on = (i) => { const r = hide[K[reg.kind[i]]]; if (!r) return false; return r.some(([a, b]) => reg.val[i] >= a && reg.val[i] <= b); };
  const o = []; for (let i = 0; i < p.idx.length; i += 3) { const a = p.idx[i], b = p.idx[i + 1], c = p.idx[i + 2]; if ((on(a) && on(b) && on(c)) === keep) o.push(a, b, c); } return Uint16Array.from(o);
}

/* ---------- 얼굴 모양: 머리뼈 기준 좌표를 부드럽게 민다 ---------- */
export function faceInfo(p, rigs) {
  const H = srcRig(rigs, p.rig).J.head, c = { l: [0, 0, 0, 0], r: [0, 0, 0, 0] }, rg = (s) => p.g.filter((g) => g[0] === s);
  for (const [, a, n] of rg('iris')) for (let i = a; i < a + n; i++) { const q = p.idx[i], x = p.pos[q * 3] - H[0], k = x > 0 ? c.l : c.r; k[0] += x; k[1] += p.pos[q * 3 + 1] - H[1]; k[2] += p.pos[q * 3 + 2] - H[2]; k[3]++; }
  for (const k in c) c[k] = c[k].slice(0, 3).map((v) => v / c[k][3]);
  const eye = new Uint8Array(p.n); for (const s of ['iris', 'shine']) for (const [, a, n] of rg(s)) for (let i = a; i < a + n; i++) eye[p.idx[i]] = 1; for (const [, a, n] of rg('brow')) for (let i = a; i < a + n; i++) eye[p.idx[i]] = 2;
  // 입: 입이 벌어질 때 가장 많이 움직이는 곳
  const m = p.mor.MTH_A, q = [0, 0, 0, 0]; for (let i = 0; i < p.n; i++) { const d = Math.abs(m[i * 3 + 1]); if (d > 0.002) { q[1] += (p.pos[i * 3 + 1] - H[1]) * d; q[2] += (p.pos[i * 3 + 2] - H[2]) * d; q[3] += d; } }
  return { eyes: c, eye, mouth: [0, q[1] / q[3], q[2] / q[3]] };
}
export function faceWarp(f, I) {
  const { l, r } = I.eyes, M = I.mouth, ca = Math.cos, sa = Math.sin;
  return (v, i) => {
    const front = smooth(-0.01, 0.05, v[2]), tag = i >= 0 ? I.eye[i] : 0, x0 = v[0], y0 = v[1];
    for (const [c, q] of [[l, 1], [r, -1]]) {
      const dx = x0 - c[0], dy = y0 - c[1], d = Math.hypot(dx / 1.25, dy), w = Math.exp(-((d / 0.03) ** 4)) * front; if (w < 0.001 || tag === 2) continue;
      let nx = dx * (f.es * f.ew), ny = dy * f.es; if (tag === 1) { nx = dx * f.es * f.ir; ny = dy * f.es * f.ir; }
      const a = -q * f.et * 0.22, tx = nx * ca(a) + ny * sa(a), ty = -nx * sa(a) + ny * ca(a); v[0] += (tx - dx + q * f.ex * 0.008) * w; v[1] += (ty - dy + f.ey * 0.011) * w;
    }
    if (tag === 2) v[1] += (f.by * 0.011 + f.ey * 0.006 + (f.es - 1) * 0.02); if (tag === 2) v[0] += Math.sign(x0) * f.ex * 0.006;
    { const dx = x0 - M[0], dy = y0 - M[1], w = Math.exp(-(((dx / 0.026) ** 2 + (dy / 0.014) ** 2) ** 2)) * front; v[0] += dx * (f.ms - 1) * w; v[1] += (dy * (f.ms - 1) * 0.6 + f.my * 0.008) * w; }
    const low = smooth(M[1] + 0.035, M[1] - 0.02, y0) * smooth(-0.03, 0.05, v[2]); v[0] *= 1 + (f.jaw - 1) * 0.34 * low; v[1] += -(f.chin - 1) * 0.045 * smooth(M[1] + 0.01, M[1] - 0.025, y0) * smooth(0.005, 0.055, v[2]);
    { const ax = Math.abs(x0), w = Math.exp(-(((ax - 0.045) / 0.022) ** 2) - ((y0 - M[1] - 0.018) / 0.02) ** 2) * front; v[0] += Math.sign(x0) * (f.cheek - 1) * 0.007 * w; }
    { const w = Math.exp(-((x0 / 0.009) ** 2) - ((y0 - (M[1] + 0.026)) / 0.013) ** 2) * front; v[2] += (f.nose - 1) * 0.008 * w; }
    v[0] *= 1 + (f.wid - 1) * 0.6 * smooth(-0.02, 0.04, y0);
  };
}
// 뒷머리 길이·숱
// hat: 모자에 눌리는 머리 { y 모자 테 높이, r 안쪽 반지름, h 안쪽 높이, side 옆·뒤까지 덮음, band 머리띠처럼 이 너비만 누름 } (머리뼈 기준 미터)
export function hairWarp(h, back, hat) {
  return (v) => {
    const k = 1 + (h.vol - 1) * 0.5, cy = 0.11; v[0] *= k; v[1] = cy + (v[1] - cy) * (v[1] > cy ? k : 1); v[2] = (v[2] - 0.0) * (v[2] > 0 ? 1 + (k - 1) * 0.5 : k); const y = back ? 0.05 : 0.06;
    if (v[1] < y) { const d = y - v[1], L = back ? h.len : h.flen; v[1] = y - d * L; if (back && L > 1) v[2] -= d * (L - 1) * 0.03; }
    if (!hat) return;
    if (hat.band) { const d = Math.abs(v[1] - hat.y + 0.012 * (1 - clamp(v[2] / 0.1, -1, 1))), q = Math.hypot(v[0] / hat.r, (v[2] + 0.014) / (hat.r * 1.08)), f = 1 - smooth(hat.band, hat.band + 0.03, d); if (q > 1 && f) { const s = 1 + (1 / q - 1) * f; v[0] *= s; v[2] = (v[2] + 0.014) * s - 0.014; } return; }
    const cz = -0.014, up = v[1] - hat.y; if (up > 0) v[1] = hat.y + hat.h * 0.94 * Math.tanh(up / hat.h);
    const t = clamp((v[1] - hat.y) / hat.h, 0, 1), a = Math.abs(Math.atan2(v[0], v[2] - cz)), lim = Math.sqrt(1 - t * t), rx = hat.r * lim, rz = hat.r * 1.08 * lim, q = Math.hypot(v[0] / (rx || 1e-6), (v[2] - cz) / (rz || 1e-6));
    let f = smooth(hat.y - 0.035, hat.y - 0.004, v[1]); if (hat.side) f = Math.max(f, smooth(0.8, 1.05, a) * smooth(-0.045, -0.01, v[1])); if (q > 1 && f) { const s = 1 + (1 / q - 1) * f; v[0] *= s; v[2] = cz + (v[2] - cz) * s; }
  };
}
