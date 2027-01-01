// 내보내기: GLB(뼈대·움직임 포함), STL(3D 프린터), PNG
import { T } from './scene.js';
import { boneQuats, animPose, ANIM } from './anim.js';
import { ANIMS } from './model.js';
import { BONES } from './body.js';
import { FACE } from './build.js';
import { material } from './scene.js';

export const fileName = (s) => (s || 'character').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40);
export function save(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }

function clips(P) {
  const out = [];
  for (const [id, label] of ANIMS) {
    if (!ANIM[id]) continue; const dur = ANIM[id][0], n = Math.max(12, Math.round(dur * 24)), ts = new Float32Array(n + 1), Q = Object.fromEntries(BONES.map((b) => [b[0], new Float32Array((n + 1) * 4)])), Y = new Float32Array((n + 1) * 3);
    for (let i = 0; i <= n; i++) { const t = i / n, v = ANIM[id][1](t % 1, P.c.pose.v), q = boneQuats(v); ts[i] = t * dur; for (const b in q) Q[b].set(q[b], i * 4); P.pose(v, v.y || 0); P.bones.hips.position.toArray(Y, i * 3); }
    out.push(new T.AnimationClip(id, dur, [new T.VectorKeyframeTrack('hips.position', ts, Y), ...BONES.map(([b]) => new T.QuaternionKeyframeTrack(b + '.quaternion', ts, Q[b]))]));
  }
  return out;
}
export async function glb(P, still) {
  const anims = clips(P); P.pose(still, 0);
  const undo = [], c = P.c, g = P.group;
  g.traverse((o) => { const u = o.userData; undo.push(() => { o.userData = u; }); o.userData = {}; if (u.outline) { const p = o.parent; undo.push(() => p.add(o)); o.__rm = true; } });
  const rm = []; g.traverse((o) => { if (o.__rm) { rm.push(o); delete o.__rm; } }); rm.forEach((o) => o.removeFromParent());
  // 만화 재질은 표준 재질로
  if (c.view.style === 'toon') g.traverse((o) => { if (o.material && o.material.isMeshToonMaterial) { const m = o.material, n = new T.MeshStandardMaterial({ color: m.color, map: m.map, transparent: m.transparent, vertexColors: m.vertexColors, roughness: 0.8 }); o.material = n; undo.push(() => { o.material = m; n.dispose(); }); } });
  const gp = g.position.clone(); g.position.set(0, 0, 0); g.updateMatrixWorld(true);
  try { const buf = await new T.GLTFExporter().parseAsync(g, { binary: true, animations: anims, onlyVisible: true }); return new Blob([buf], { type: 'model/gltf-binary' }); }
  finally { undo.reverse().forEach((f) => f()); g.position.copy(gp); }
}

// 세모 모음 (지금 자세, 세계 좌표)
function bake(P, relief) {
  const tris = [], v = new T.Vector3();
  P.group.updateMatrixWorld(true);
  const put = (pos, idx, f) => { const n = pos.length / 3, w = new Float32Array(pos.length); for (let i = 0; i < n; i++) { v.fromArray(pos, i * 3); f(v, i); v.toArray(w, i * 3); } tris.push([w, idx]); };
  for (const m of P.mesh.values()) {
    const k = m.userData.mat.kind; if (k === 'face' || k === 'text' || k === 'lens') continue; const src = m.userData.src;
    put(src.pos, src.full || src.idx, m.isSkinnedMesh ? (q, i) => { m.applyBoneTransform(i, q); q.applyMatrix4(m.matrixWorld); } : (q) => q.applyMatrix4(m.matrixWorld));
  }
  for (const m of P.parts.values()) { if (!m.visible) continue; const g = m.geometry, a = g.attributes.position, ix = g.index ? g.index.array : Uint32Array.from({ length: a.count }, (_, i) => i); put(a.array, ix, (q) => q.applyMatrix4(m.matrixWorld)); }
  if (relief) { const r = faceRelief(P); if (r) { const o = P.off.head; put(r.pos, r.idx, (q) => q.applyMatrix4(o.matrixWorld)); } }
  return tris;
}
// 얼굴 그림의 진한 곳(눈매·눈동자·입)을 살짝 도드라진 조각으로
function faceRelief(P) {
  const S = 1024, N = 220, im = P.cv.face.getContext('2d').getImageData(0, 0, S, S).data, hv = P.headVol, hh = P.D.hh, y0 = P.D.chinY, pos = [], idx = [], id = new Map();
  const on = (i, j) => { const x = Math.floor(((i + 0.5) / N) * S), y = Math.floor((1 - (j + 0.5) / N) * S), q = (y * S + x) * 4; return im[q + 3] > 150 && im[q] * 0.3 + im[q + 1] * 0.59 + im[q + 2] * 0.11 < 135; };
  const grid = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) grid[j * N + i] = on(i, j) ? 1 : 0;
  const pt = (i, j, top) => { const k = (j * (N + 1) + i) * 2 + top; if (id.has(k)) return id.get(k); const a = -FACE.A + (2 * FACE.A * i) / N, y = FACE.y0 + ((FACE.y1 - FACE.y0) * j) / N, d = [Math.sin(a), 0, Math.cos(a)], t = hv.ray([d[0] * 0.62, y, d[2] * 0.62], [-d[0], 0, -d[2]], 0.6), r = 0.62 - (t < 0 ? 0.2 : t) + (top ? 0.011 : -0.02); const n = pos.length / 3; pos.push(d[0] * r * hh, y * hh + y0, d[2] * r * hh); id.set(k, n); return n; };
  const G = (i, j) => i >= 0 && j >= 0 && i < N && j < N && grid[j * N + i];
  const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if (!G(i, j)) continue; const A = (t) => [pt(i, j, t), pt(i + 1, j, t), pt(i + 1, j + 1, t), pt(i, j + 1, t)], u = A(1), l = A(0); quad(...u); quad(l[3], l[2], l[1], l[0]); if (!G(i, j - 1)) quad(l[0], l[1], u[1], u[0]); if (!G(i + 1, j)) quad(l[1], l[2], u[2], u[1]); if (!G(i, j + 1)) quad(l[2], l[3], u[3], u[2]); if (!G(i - 1, j)) quad(l[3], l[0], u[0], u[3]); }
  return idx.length ? { pos: new Float32Array(pos), idx: new Uint32Array(idx) } : null;
}
export function stl(P, still, mm = 100, stand = true) {
  P.pose(still, 0); const tris = bake(P, P.c.face), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const [w] of tris) for (let i = 0; i < w.length; i++) { const a = i % 3; if (w[i] < lo[a]) lo[a] = w[i]; if (w[i] > hi[a]) hi[a] = w[i]; }
  const k = mm / (hi[1] - lo[1]), cx = (lo[0] + hi[0]) / 2, cz = (lo[2] + hi[2]) / 2;
  if (stand) { let fx = 0.05; const y = lo[1]; for (const [w] of tris) for (let i = 0; i < w.length; i += 3) if (w[i + 1] < y + 0.03) fx = Math.max(fx, Math.hypot(w[i] - cx, w[i + 2] - cz)); const r = fx + 0.03, h = 3 / k, g = new T.CylinderGeometry(r, r * 1.03, h, 72).translate(cx, y - h / 2 + 0.6 / k, cz); tris.push([g.attributes.position.array, g.index.array]); lo[1] = y - h + 0.6 / k; }
  let n = 0; for (const t of tris) n += t[1].length / 3;
  const buf = new ArrayBuffer(84 + n * 50), d = new DataView(buf); d.setUint32(80, n, true); let o = 84;
  for (const [w, ix] of tris) for (let i = 0; i < ix.length; i += 3) {
    const p = [0, 1, 2].map((j) => { const q = ix[i + j] * 3; return [(w[q] - cx) * k, -(w[q + 2] - cz) * k, (w[q + 1] - lo[1]) * k].map((v) => Math.round(v * 1e4) / 1e4 + 0); }); // 이음새의 아주 작은 차이를 없앰
    const a = p[1].map((v, j) => v - p[0][j]), b = p[2].map((v, j) => v - p[0][j]), m = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...m) || 1;
    for (const v of m) { d.setFloat32(o, v / l, true); o += 4; } for (const q of p) for (const v of q) { d.setFloat32(o, v, true); o += 4; } o += 2;
  }
  return new Blob([buf], { type: 'model/stl' });
}
export { animPose, material };
