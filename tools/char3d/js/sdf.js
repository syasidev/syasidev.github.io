// 부드러운 덩어리(거리 함수)를 칸에 찍고 표면을 뽑는다. 노드에서도 돌아감.
// prim = { bb: [x0,y0,z0,x1,y1,z1], f(x,y,z) → 거리 (안쪽이 음수) }
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function smin(a, b, k) {
  if (k <= 0) return a < b ? a : b;
  const h = k - Math.abs(a - b);
  return (a < b ? a : b) - (h > 0 ? (h * h) / (4 * k) : 0);
}
export const smax = (a, b, k) => -smin(-a, -b, k);

/* ---------- 모양 ---------- */
export function ellipsoid(c, r) {
  const [cx, cy, cz] = c, [rx, ry, rz] = r;
  return {
    bb: [cx - rx, cy - ry, cz - rz, cx + rx, cy + ry, cz + rz],
    f(x, y, z) {
      x -= cx; y -= cy; z -= cz;
      const a = x / rx, b = y / ry, d = z / rz;
      const k0 = Math.sqrt(a * a + b * b + d * d);
      if (k0 < 0.05) return -Math.min(rx, ry, rz);
      const e = a / rx, g = b / ry, h = d / rz;
      return (k0 * (k0 - 1)) / Math.sqrt(e * e + g * g + h * h);
    }
  };
}
export const ball = (c, r) => ellipsoid(c, [r, r, r]);

// 굵기가 변하는 둥근 막대. fz = z 방향 납작함
export function cone(a, b, r1, r2, fz = 1) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = (b[2] - a[2]) / fz, L2 = bx * bx + by * by + bz * bz || 1e-9;
  const m = Math.max(r1, r2), mz = m * Math.max(1, fz), s = Math.min(1, fz);
  return {
    bb: [Math.min(a[0], b[0]) - m, Math.min(a[1], b[1]) - m, Math.min(a[2], b[2]) - mz, Math.max(a[0], b[0]) + m, Math.max(a[1], b[1]) + m, Math.max(a[2], b[2]) + mz],
    f(x, y, z) {
      x -= a[0]; y -= a[1]; z = (z - a[2]) / fz;
      const t = clamp((x * bx + y * by + z * bz) / L2, 0, 1);
      const dx = x - bx * t, dy = y - by * t, dz = z - bz * t;
      return (Math.sqrt(dx * dx + dy * dy + dz * dz) - lerp(r1, r2, t)) * s;
    }
  };
}
// 점들을 이은 휜 막대 하나. 마디에서 부풀지 않는다
export function rope(pts, rad, fz = 1) {
  const c = []; for (let i = 0; i < pts.length - 1; i++) c.push(cone(pts[i], pts[i + 1], rad(i / (pts.length - 1)), rad((i + 1) / (pts.length - 1)), fz));
  return { bb: boxOf(c), f(x, y, z) { let m = 1e9; for (const p of c) { const d = p.f(x, y, z); if (d < m) m = d; } return m; } };
}
// 끝이 평평한 통 (소매, 바짓단). e0/e1 = 시작·끝을 둥글게 둘지
export function tube(a, b, r1, r2, k = 0.008, roundStart = true) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], L = Math.hypot(bx, by, bz) || 1e-9;
  const ux = bx / L, uy = by / L, uz = bz / L, m = Math.max(r1, r2);
  return {
    bb: [Math.min(a[0], b[0]) - m, Math.min(a[1], b[1]) - m, Math.min(a[2], b[2]) - m, Math.max(a[0], b[0]) + m, Math.max(a[1], b[1]) + m, Math.max(a[2], b[2]) + m],
    f(x, y, z) {
      x -= a[0]; y -= a[1]; z -= a[2];
      const s = x * ux + y * uy + z * uz, t = clamp(s, roundStart ? 0 : -1, L + 1);
      const dx = x - ux * t, dy = y - uy * t, dz = z - uz * t;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) - lerp(r1, r2, clamp(s / L, 0, 1));
      return smax(d, roundStart ? s - L : Math.max(s - L, -s), k);
    }
  };
}
// 높이마다 타원 굵기가 다른 통. prof = [[y, w, d, zc], …] (y 오름차순), wob(각도, 높이비율) → 굵기 배율
export function loft(prof, k = 0.01, wob = null, off = 0) {
  const n = prof.length, y0 = prof[0][0], y1 = prof[n - 1][0];
  let mw = 0, zmin = 1e9, zmax = -1e9;
  for (const p of prof) { mw = Math.max(mw, p[1] + off); zmin = Math.min(zmin, p[3] - p[2] - off); zmax = Math.max(zmax, p[3] + p[2] + off); }
  const ex = wob ? 1.15 : 1, zc = (zmin + zmax) / 2, zh = ((zmax - zmin) / 2) * ex;
  // 높이 → 굵기 표 (부드러운 곡선)
  const N = 96, tab = new Float32Array((N + 1) * 3);
  for (let i = 0; i <= N; i++) {
    const y = lerp(y0, y1, i / N);
    let j = 0; while (j < n - 2 && y > prof[j + 1][0]) j++;
    const p0 = prof[Math.max(0, j - 1)], p1 = prof[j], p2 = prof[j + 1], p3 = prof[Math.min(n - 1, j + 2)];
    const h = p2[0] - p1[0], t = clamp((y - p1[0]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
    for (let c = 0; c < 3; c++) {
      const q = c + 1, m1 = p2[0] === p0[0] ? 0 : ((p2[q] - p0[q]) / (p2[0] - p0[0])) * h, m2 = p3[0] === p1[0] ? 0 : ((p3[q] - p1[q]) / (p3[0] - p1[0])) * h;
      tab[i * 3 + c] = (2 * t3 - 3 * t2 + 1) * p1[q] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[q] + (t3 - t2) * m2 + (c < 2 ? off : 0);
    }
  }
  return {
    bb: [-mw * ex, y0, zc - zh, mw * ex, y1, zc + zh],
    f(x, y, z) {
      const t = clamp((y - y0) / (y1 - y0), 0, 1), fi = t * N, i = Math.min(N - 1, fi | 0), g = fi - i;
      let w = lerp(tab[i * 3], tab[i * 3 + 3], g), d = lerp(tab[i * 3 + 1], tab[i * 3 + 4], g);
      z -= lerp(tab[i * 3 + 2], tab[i * 3 + 5], g);
      if (wob) { const m = wob(Math.atan2(x, z), t); w *= m; d *= m; }
      const a = x / w, b = z / d, k0 = Math.sqrt(a * a + b * b);
      let r;
      if (k0 < 0.05) r = -Math.min(w, d);
      else { const e = a / w, h = b / d; r = (k0 * (k0 - 1)) / Math.sqrt(e * e + h * h); }
      return smax(r, Math.max(y0 - y, y - y1), k);
    }
  };
}
// 둥근 상자. rot = z축 회전(라디안)
export function box(c, h, r = 0.01, rot = 0) {
  const C = Math.cos(rot), S = Math.sin(rot), ex = Math.abs(h[0] * C) + Math.abs(h[1] * S), ey = Math.abs(h[0] * S) + Math.abs(h[1] * C);
  return {
    bb: [c[0] - ex, c[1] - ey, c[2] - h[2], c[0] + ex, c[1] + ey, c[2] + h[2]],
    f(x, y, z) {
      x -= c[0]; y -= c[1]; z -= c[2];
      const X = Math.abs(x * C + y * S) - h[0] + r, Y = Math.abs(-x * S + y * C) - h[1] + r, Z = Math.abs(z) - h[2] + r;
      return Math.hypot(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0) - r;
    }
  };
}
// 고리. ax = 고리 축('x'|'y'|'z'), e = 타원 반지름 [a, b]
export function ring(c, e, r, ax = 'y') {
  const R = [e[0], e[1]], ext = ax === 'y' ? [R[0] + r, r, R[1] + r] : ax === 'z' ? [R[0] + r, R[1] + r, r] : [r, R[0] + r, R[1] + r];
  return {
    bb: [c[0] - ext[0], c[1] - ext[1], c[2] - ext[2], c[0] + ext[0], c[1] + ext[1], c[2] + ext[2]],
    f(x, y, z) {
      x -= c[0]; y -= c[1]; z -= c[2];
      const u = ax === 'x' ? y : x, v = ax === 'z' ? y : z, w = ax === 'y' ? y : ax === 'z' ? z : x;
      const a = u / R[0], b = v / R[1], k0 = Math.hypot(a, b), k1 = Math.hypot(a / R[0], b / R[1]);
      const d = k0 < 0.05 ? -Math.min(R[0], R[1]) : (k0 * (k0 - 1)) / k1;
      return Math.hypot(d, w) - r;
    }
  };
}
export const fn = (f, bb = null) => ({ bb, f });

/* ---------- 칸 ---------- */
export class Vol {
  constructor(bb, cell) {
    const m = cell * 3;
    this.cell = cell;
    this.o = [bb[0] - m, bb[1] - m, bb[2] - m];
    this.n = [0, 1, 2].map((i) => Math.ceil((bb[i + 3] - bb[i] + 2 * m) / cell) + 1);
    this.f = new Float32Array(this.n[0] * this.n[1] * this.n[2]).fill(0.5);
  }
  each(bb, pad, op) {
    const { o, n, cell } = this, lo = [0, 0, 0], hi = n.map((v) => v - 1);
    if (bb) for (let i = 0; i < 3; i++) { lo[i] = Math.max(0, Math.floor((bb[i] - pad - o[i]) / cell)); hi[i] = Math.min(n[i] - 1, Math.ceil((bb[i + 3] + pad - o[i]) / cell)); }
    const f = this.f;
    for (let k = lo[2]; k <= hi[2]; k++) { const z = o[2] + k * cell;
      for (let j = lo[1]; j <= hi[1]; j++) { const y = o[1] + j * cell; let id = (k * n[1] + j) * n[0] + lo[0];
        for (let i = lo[0]; i <= hi[0]; i++, id++) f[id] = op(f[id], o[0] + i * cell, y, z); } }
    return this;
  }
  add(p, k = 0) { return this.each(p.bb, k + this.cell * 3, (v, x, y, z) => smin(v, p.f(x, y, z), k)); }
  sub(p, k = 0) { return this.each(p.bb, k + this.cell * 3, (v, x, y, z) => smax(v, -p.f(x, y, z), k)); }
  and(p, k = 0) { return this.each(null, 0, (v, x, y, z) => smax(v, p.f(x, y, z), k)); }
  // 아무 곳의 거리 (칸 사이는 이어서)
  at(x, y, z) {
    const { o, n, cell, f } = this;
    const gx = (x - o[0]) / cell, gy = (y - o[1]) / cell, gz = (z - o[2]) / cell;
    if (!(gx >= 0 && gy >= 0 && gz >= 0 && gx < n[0] - 1 && gy < n[1] - 1 && gz < n[2] - 1)) return 0.5;
    const i = gx | 0, j = gy | 0, k = gz | 0, a = gx - i, b = gy - j, c = gz - k, X = n[0], XY = n[0] * n[1], q = k * XY + j * X + i;
    const l = (p) => { const u = f[p] + (f[p + 1] - f[p]) * a, v = f[p + X] + (f[p + X + 1] - f[p + X]) * a; return u + (v - u) * b; };
    const s = l(q); return s + (l(q + XY) - s) * c;
  }
  grad(x, y, z, h = this.cell * 0.9) {
    const a = this.at(x + h, y, z) - this.at(x - h, y, z), b = this.at(x, y + h, z) - this.at(x, y - h, z), c = this.at(x, y, z + h) - this.at(x, y, z - h);
    const l = Math.hypot(a, b, c) || 1;
    return [a / l, b / l, c / l];
  }
  // 바깥 점에서 dir 방향으로 쏘아 처음 닿는 거리 (없으면 -1)
  ray(p, d, len) {
    const st = this.cell * 0.6; let prev = this.at(p[0], p[1], p[2]);
    for (let t = st; t <= len; t += st) {
      const v = this.at(p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t);
      if (v <= 0 && prev > 0) { let a = t - st, b = t; for (let i = 0; i < 10; i++) { const m = (a + b) / 2; if (this.at(p[0] + d[0] * m, p[1] + d[1] * m, p[2] + d[2] * m) > 0) a = m; else b = m; } return (a + b) / 2; }
      prev = v;
    }
    return -1;
  }
  // 표면 뽑기 (surface nets)
  mesh() {
    const { o, n, cell, f } = this, [X, Y, Z] = n, XY = X * Y;
    const map = new Int32Array(f.length).fill(-1), pos = [], idx = [];
    const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
    const co = [0, 1, X, X + 1, XY, XY + 1, XY + X, XY + X + 1], v = new Float64Array(8);
    for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
      const q = k * XY + j * X + i; let m = 0;
      for (let c = 0; c < 8; c++) { v[c] = f[q + co[c]]; if (v[c] < 0) m |= 1 << c; }
      if (m === 0 || m === 255) continue;
      let sx = 0, sy = 0, sz = 0, cnt = 0;
      for (const [a, b] of E) {
        if ((v[a] < 0) === (v[b] < 0)) continue;
        const t = v[a] / (v[a] - v[b]);
        sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; cnt++;
      }
      map[q] = pos.length / 3;
      pos.push(o[0] + (i + sx / cnt) * cell, o[1] + (j + sy / cnt) * cell, o[2] + (k + sz / cnt) * cell);
    }
    const quad = (a, b, c, d, flip) => { if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
    for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) {
      const q = k * XY + j * X + i, s = f[q] < 0;
      if (s !== f[q + 1] < 0) quad(map[q - X - XY], map[q - XY], map[q], map[q - X], !s);
      if (s !== f[q + X] < 0) quad(map[q - 1 - XY], map[q - 1], map[q], map[q - XY], !s);
      if (s !== f[q + XY] < 0) quad(map[q - 1 - X], map[q - X], map[q], map[q - 1], !s);
    }
    const P = new Float32Array(pos), N = new Float32Array(P.length);
    for (let i = 0; i < P.length; i += 3) { const g = this.grad(P[i], P[i + 1], P[i + 2]); N[i] = g[0]; N[i + 1] = g[1]; N[i + 2] = g[2]; }
    return { pos: P, nor: N, idx: new Uint32Array(idx) };
  }
}
export const boxOf = (prims) => prims.reduce((a, p) => (p.bb ? [0, 1, 2].map((i) => Math.min(a[i], p.bb[i])).concat([3, 4, 5].map((i) => Math.max(a[i], p.bb[i]))) : a), [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
// 여러 모양을 한 번에 뭉친다. list = [prim | [prim, k]]
export function fuse(list, cell, k = 0) {
  const ps = list.map((p) => (Array.isArray(p) ? p : [p, k]));
  const v = new Vol(boxOf(ps.map((p) => p[0])), cell);
  for (const [p, kk] of ps) v.add(p, kk);
  return v;
}
