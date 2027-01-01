// 내보내기: GLB(뼈대·움직임 포함), STL(3D 프린터), PNG
import { T } from './scene.js';
import { boneQuats, animPose, ANIM } from './anim.js';
import { ANIMS } from './model.js';

export const fileName = (s) => (s || 'character').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40);
export function save(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }

function clips(P) {
  const out = [], hands = { L: P.c.pose.hl, R: P.c.pose.hr }, names = Object.keys(boneQuats(P.c.pose.v, hands)).filter((n) => P.bones[n]), sk = P.skirt.map((q) => q[0]);
  for (const [id] of ANIMS) {
    if (!ANIM[id]) continue; const dur = ANIM[id][0], n = Math.max(12, Math.round(dur * 24)), ts = new Float32Array(n + 1), all = [...names.map((b) => P.bones[b]), ...sk], Q = all.map(() => new Float32Array((n + 1) * 4)), Y = new Float32Array((n + 1) * 3);
    for (let i = 0; i <= n; i++) { const t = i / n, v = animPose(id, t * dur, P.c.pose.v); ts[i] = t * dur; P.pose(v, v.y || 0); all.forEach((b, k) => b.quaternion.toArray(Q[k], i * 4)); P.bones.hips.position.toArray(Y, i * 3); }
    for (const q of Q) for (let i = 4; i < q.length; i += 4) if (q[i] * q[i - 4] + q[i + 1] * q[i - 3] + q[i + 2] * q[i - 2] + q[i + 3] * q[i - 1] < 0) for (let k = 0; k < 4; k++) q[i + k] *= -1;
    out.push(new T.AnimationClip(id, dur, [new T.VectorKeyframeTrack('hips.position', ts, Y), ...all.map((b, k) => new T.QuaternionKeyframeTrack(b.name + '.quaternion', ts, Q[k]))]));
  }
  return out;
}
// 뼈대 뿌리 표시는 조각마다 달라서 지운다 (없어도 되는 항목)
function tidy(buf) {
  const d = new DataView(buf), n = d.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))); for (const s of j.skins || []) delete s.skeleton;
  const t = new TextEncoder().encode(JSON.stringify(j)); const m = Math.ceil(t.length / 4) * 4, rest = new Uint8Array(buf, 20 + n), o = new Uint8Array(20 + m + rest.length), h = new DataView(o.buffer); o.set(new Uint8Array(buf, 0, 20)); o.fill(32, 20, 20 + m); o.set(t, 20); o.set(rest, 20 + m); h.setUint32(8, o.length, true); h.setUint32(12, m, true); return o;
}
export async function glb(P, still) {
  const anims = clips(P); P.pose(still, 0); P.face(0); P.sway(0, false);
  const undo = [], c = P.c, g = P.group;
  g.traverse((o) => { const u = o.userData; undo.push(() => { o.userData = u; }); o.userData = {}; if (u.outline) { const p = o.parent; undo.push(() => p.add(o)); o.__rm = true; } });
  const rm = []; g.traverse((o) => { if (o.__rm) { rm.push(o); delete o.__rm; } }); rm.forEach((o) => o.removeFromParent());
  // 만화 재질은 표준 재질로
  if (c.view.style === 'toon') g.traverse((o) => { if (o.material && o.material.isMeshToonMaterial) { const m = o.material, n = new T.MeshStandardMaterial({ color: m.color, map: m.map, transparent: m.transparent, alphaTest: m.alphaTest, side: m.side, vertexColors: m.vertexColors, roughness: 0.8 }); o.material = n; undo.push(() => { o.material = m; n.dispose(); }); } });
  const gp = g.position.clone(); g.position.set(0, 0, 0); g.updateMatrixWorld(true);
  try { const buf = await new T.GLTFExporter().parseAsync(g, { binary: true, animations: anims, onlyVisible: true }); return new Blob([tidy(buf)], { type: 'model/gltf-binary' }); }
  finally { undo.reverse().forEach((f) => f()); g.position.copy(gp); }
}

/* ---------- STL: 옷·머리카락처럼 얇은 면에 두께를 주고, 몸과 얼굴은 구멍을 막아 속이 찬 덩어리로 ---------- */
const alphaOf = (tex) => { const im = tex.image, w = Math.min(1024, im.width), h = Math.round((im.height * w) / im.width), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, r = (v, n) => Math.min(n - 1, Math.max(0, Math.floor((v - Math.floor(v)) * n))); return (u, v) => d[(r(v, h) * w + r(u, w)) * 4 + 3]; };
// 같은 자리 점 합치기
function weld(pos, idx) {
  const id = new Map(), map = new Int32Array(pos.length / 3), P = [], I = [];
  for (let i = 0; i < map.length; i++) { const k = `${Math.round(pos[i * 3] * 2e4)},${Math.round(pos[i * 3 + 1] * 2e4)},${Math.round(pos[i * 3 + 2] * 2e4)}`; let n = id.get(k); if (n === undefined) { n = P.length / 3; id.set(k, n); P.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); } map[i] = n; }
  for (let i = 0; i < idx.length; i += 3) { const a = map[idx[i]], b = map[idx[i + 1]], c = map[idx[i + 2]]; if (a !== b && b !== c && a !== c) I.push(a, b, c); }
  return [P, I];
}
function rim(I) { const e = new Map(); for (let i = 0; i < I.length; i += 3) for (const [a, b] of [[I[i], I[i + 1]], [I[i + 1], I[i + 2]], [I[i + 2], I[i]]]) { const r = b + '_' + a; if (e.get(r)) e.set(r, e.get(r) - 1); else e.set(a + '_' + b, (e.get(a + '_' + b) || 0) + 1); } const o = []; for (const [k, n] of e) for (let i = 0; i < n; i++) o.push(k.split('_').map(Number)); return o; }
function fill([P, I]) {
  const E = rim(I), up = new Map(), f = (a) => { while (up.has(a) && up.get(a) !== a) a = up.get(a); return a; }; for (const [a, b] of E) { if (!up.has(a)) up.set(a, a); if (!up.has(b)) up.set(b, b); up.set(f(a), f(b)); }
  const g = new Map(); for (const [a, b] of E) { const k = f(a); if (!g.has(k)) g.set(k, [0, 0, 0, 0]); const q = g.get(k); for (const v of [a, b]) { q[0] += P[v * 3]; q[1] += P[v * 3 + 1]; q[2] += P[v * 3 + 2]; q[3]++; } }
  for (const q of g.values()) { q[4] = P.length / 3; P.push(q[0] / q[3], q[1] / q[3], q[2] / q[3]); } for (const [a, b] of E) I.push(b, a, g.get(f(a))[4]); return [P, I];
}
function shell([P, I], out, inn) {
  const N = new Float32Array(P.length), n = P.length / 3; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map((k) => P[b + k] - P[a + k]), v = [0, 1, 2].map((k) => P[c + k] - P[a + k]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) N[q + k] += m[k]; }
  const O = new Array(P.length * 2); for (let i = 0; i < n; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) { O[i * 3 + k] = P[i * 3 + k] + (N[i * 3 + k] / l) * out; O[(n + i) * 3 + k] = P[i * 3 + k] - (N[i * 3 + k] / l) * inn; } }
  const J = [...I]; for (let i = 0; i < I.length; i += 3) J.push(I[i] + n, I[i + 2] + n, I[i + 1] + n); for (const [a, b] of rim(I)) J.push(b, a, a + n, b, a + n, b + n); return [O, J];
}
export function solids(P) {
  P.group.updateMatrixWorld(true); const out = [], v = new T.Vector3(), k = P.D.H;
  for (const m of P.meshes) {
    const s = m.userData.slot, ly = m.userData.layer; if (!m.visible || ['mouth', 'shine'].includes(s)) continue; const g = m.geometry, n = g.attributes.position.count, pos = new Float32Array(n * 3), uv = g.attributes.uv; m.skeleton.update(); for (let i = 0; i < n; i++) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); v.toArray(pos, i * 3); }
    let ix = ly === 'body' ? P.P[P.lay.get('body').part].idx : g.index.array; const thin = m.userData.cut || m.userData.kind === 'eye';
    if (thin && m.material.map) { const al = alphaOf(m.material.map), o = []; for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]]; if (al((uv.getX(a) + uv.getX(b) + uv.getX(c)) / 3, (uv.getY(a) + uv.getY(b) + uv.getY(c)) / 3) > 128) o.push(a, b, c); } ix = o; } if (!ix.length) continue;
    const w = weld(pos, ix); out.push([ly + '_' + s, ...(m.userData.kind === 'eye' ? shell(w, s === 'white' ? 0 : 0.0035 * k, 0.006 * k) : m.userData.cut ? shell(w, 0.0015 * k, 0.006 * k) : fill(w))]);
  }
  for (const m of P.parts.values()) { if (!m.visible) continue; const a = m.geometry.attributes.position, ix = m.geometry.index ? m.geometry.index.array : Uint32Array.from({ length: a.count }, (_, i) => i), pos = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); v.toArray(pos, i * 3); } const fl = m.matrixWorld.determinant() < 0, q = [...ix]; if (fl) for (let i = 0; i < q.length; i += 3) [q[i], q[i + 1]] = [q[i + 1], q[i]]; out.push(['part', ...fill(weld(pos, q))]); }
  return out;
}
export const openEdges = (I) => rim(I).length;
export function stl(P, still, mm = 100, stand = true) {
  P.pose(still, 0); P.face(0); P.sway(0, false); const tris = solids(P).map((q) => [q[1], q[2]]), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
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
