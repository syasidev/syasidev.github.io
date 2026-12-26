// 이십면체 주사위: 꼭짓점 12개·면 20개를 직접 돌려 그린다
const P = (1 + Math.sqrt(5)) / 2, V = [];
for (const a of [-1, 1]) for (const b of [-P, P]) V.push([0, a, b], [a, b, 0], [b, 0, a]);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
for (let i = 0; i < 12; i++) V[i] = unit(V[i]);
const F = [];
for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) {
  const d = (a, b) => Math.hypot(...sub(V[a], V[b]));
  if (d(i, j) < 1.1 && d(j, k) < 1.1 && d(i, k) < 1.1) {
    const c = [0, 1, 2].map((x) => (V[i][x] + V[j][x] + V[k][x]) / 3), n = unit(c);
    const f = dot(cross(sub(V[j], V[i]), sub(V[k], V[i])), n) > 0 ? [i, j, k] : [i, k, j];
    const up = unit(sub(V[f[0]], c));
    F.push({ f, c, n, up, right: cross(up, n) });
  }
}
// 면마다 숫자: 마주 보는 면의 합이 21
const NUM = new Array(20).fill(0);
{ let n = 1; for (let i = 0; i < 20; i++) if (!NUM[i]) { const o = F.findIndex((g) => dot(g.n, F[i].n) < -0.99), a = n % 2 ? n : 21 - n; NUM[i] = a; NUM[o] = 21 - a; n++; } }

function spin(axis, a) { // 회전 행렬
  const [x, y, z] = axis, c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]];
}
const mul = (m, v) => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];

// n: 나온 수, p: 0~1 굴러가는 정도(1이면 멈춤), seed: 도는 방향, tone: '' | 'crit' | 'fumble'
export function drawDie(ctx, x, y, r, n, p, seed = 0, tone = '') {
  const A = F[NUM.indexOf(n)], base = [A.right, A.up, A.n], q = 1 - Math.min(1, p);
  const R = spin(unit([Math.sin(seed * 7.3) + 0.3, Math.cos(seed * 5.1), 0.35]), q * q * 16);
  const tf = (v) => mul(R, mul(base, v));
  const pal = tone === 'crit' ? [44, 92, 62] : tone === 'fumble' ? [350, 45, 38] : [330, 62, 55];
  ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
  for (let i = 0; i < 20; i++) {
    const g = F[i], nn = tf(g.n);
    if (nn[2] <= 0.02) continue;
    const pts = g.f.map((v) => tf(V[v]));
    const light = Math.max(0, nn[0] * -0.35 + nn[1] * 0.55 + nn[2] * 0.75);
    ctx.fillStyle = `hsl(${pal[0]} ${pal[1]}% ${pal[2] * (0.42 + 0.68 * light)}%)`;
    ctx.beginPath(); pts.forEach((v, k) => ctx[k ? 'lineTo' : 'moveTo'](v[0] * r, -v[1] * r)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,250,.55)'; ctx.lineWidth = Math.max(1, r * 0.025); ctx.stroke();
    if (nn[2] > 0.25) {
      const c = tf(g.c), u = tf(g.up), w = tf(g.right);
      ctx.save(); ctx.transform(w[0], -w[1], -u[0], u[1], c[0] * r, -c[1] * r);
      ctx.fillStyle = i === F.indexOf(A) && p >= 1 ? '#fff' : 'rgba(255,255,255,.8)';
      ctx.font = `900 ${r * 0.4}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(NUM[i] + (NUM[i] === 6 || NUM[i] === 9 ? '.' : ''), 0, r * 0.03); ctx.restore();
    }
  }
  ctx.restore();
}
