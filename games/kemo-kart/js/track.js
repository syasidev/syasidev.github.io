// 케모미미 카트: 트랙 곡선 만들기 (centripetal Catmull-Rom), 가까운 지점 찾기
export const STEP = 12; // 샘플 간격(px)

export function buildTrack(T) {
  const P = T.pts, n = P.length, raw = [];
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    const t01 = Math.pow(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), 0.5) || 1e-3;
    const t12 = Math.pow(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), 0.5) || 1e-3;
    const t23 = Math.pow(Math.hypot(p3[0] - p2[0], p3[1] - p2[1]), 0.5) || 1e-3;
    for (let k = 0; k < 40; k++) {
      const u = k / 40;
      const pt = [0, 1].map((d) => {
        const m1 = (p2[d] - p1[d] + t12 * ((p1[d] - p0[d]) / t01 - (p2[d] - p0[d]) / (t01 + t12)));
        const m2 = (p2[d] - p1[d] + t12 * ((p3[d] - p2[d]) / t23 - (p3[d] - p1[d]) / (t12 + t23)));
        const a = 2 * p1[d] - 2 * p2[d] + m1 + m2, b = -3 * p1[d] + 3 * p2[d] - 2 * m1 - m2;
        return a * u * u * u + b * u * u + m1 * u + p1[d];
      });
      raw.push(pt);
    }
  }
  // 같은 간격으로 다시 뽑기
  const S = [];
  let acc = 0; S.push(raw[0]);
  for (let i = 1; i <= raw.length; i++) {
    const a = raw[i - 1], b = raw[i % raw.length];
    let seg = Math.hypot(b[0] - a[0], b[1] - a[1]), from = 0;
    while (acc + seg - from >= STEP) {
      const need = STEP - acc; from += need; acc = 0;
      const u = from / seg; S.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
    }
    acc += seg - from;
  }
  if (Math.hypot(S[S.length - 1][0] - S[0][0], S[S.length - 1][1] - S[0][1]) < STEP * 0.5) S.pop();
  const N = S.length;
  const pts = S.map((p, i) => {
    const a = S[(i - 1 + N) % N], b = S[(i + 1) % N];
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return { x: p[0], y: p[1], a: ang, nx: -Math.sin(ang), ny: Math.cos(ang) };
  });
  // 곡률: 앞 8칸 동안 꺾이는 각도
  for (let i = 0; i < N; i++) {
    let d = pts[(i + 8) % N].a - pts[i].a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    pts[i].bend = d;
  }
  // 출발선은 가장 곧은 곳 (앞뒤 30칸이 가장 덜 꺾이는 곳)
  let bestI = 0, bestV = 1e9;
  for (let i = 0; i < N; i++) { let v = 0; for (let j = -30; j <= 12; j += 3) v += Math.abs(pts[(i + j + N) % N].bend); if (v < bestV) { bestV = v; bestI = i; } }
  const rot = pts.slice(bestI).concat(pts.slice(0, bestI));
  pts.length = 0; pts.push(...rot);
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (const p of pts) { minX = Math.min(minX, p.x); minY = Math.min(minY, p.y); maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y); }
  return { pts, N, len: N * STEP, w: T.w, box: { minX, minY, maxX, maxY } };
}

// 이전 위치 근처에서 가장 가까운 샘플. 처음엔 전체 검색
export function nearest(TR, x, y, hint) {
  const { pts, N } = TR;
  let best = -1, bd = 1e18;
  if (hint == null) { for (let i = 0; i < N; i++) { const d = (pts[i].x - x) ** 2 + (pts[i].y - y) ** 2; if (d < bd) { bd = d; best = i; } } }
  else for (let k = -20; k <= 40; k++) { const i = ((hint + k) % N + N) % N, d = (pts[i].x - x) ** 2 + (pts[i].y - y) ** 2; if (d < bd) { bd = d; best = i; } }
  const p = pts[best];
  const side = (x - p.x) * p.nx + (y - p.y) * p.ny; // 가운데에서 옆으로 떨어진 거리(+: 왼쪽 법선 방향)
  return { i: best, d: Math.sqrt(bd), side };
}

// 트랙이 스스로 너무 가까이 지나가는지 (검사용)
export function selfGap(TR) {
  const { pts, N } = TR; let min = 1e9, at = null;
  for (let i = 0; i < N; i += 2) for (let j = i + 2; j < N; j += 2) {
    const along = Math.min(j - i, N - (j - i)) * STEP;
    if (along < TR.w * 2.5) continue;
    const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
    if (d < min) { min = d; at = [i, j]; }
  }
  return { min, at };
}
