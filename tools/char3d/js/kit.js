// 조각 파일(parts/*.bin)과 그림(parts/*.webp) 읽기
export const BASE = new URL('../parts/', import.meta.url).href;
let man = null; const got = new Map(), img = new Map(), px = new Map();
export const VER = '5';
const get = async (f, t = 'arrayBuffer') => { const r = await fetch(BASE + f + '?v=' + VER); if (!r.ok) throw new Error('파일을 읽지 못했어요 (' + f + ')'); return r[t](); };
export async function manifest() { return man || (man = await get('parts.json', 'json')); }
export const rigs = () => man.rig;
// 이진 조각 → 배열들 (좌표는 미터, 앞이 +z, 왼쪽이 +x)
export function decode(e, buf) {
  const n = e.n, o = e.o, q = new Int16Array(buf, o.p, n * 3), b = new Int8Array(buf, o.n, n * 4), t = new Uint16Array(buf, o.u, n * 2), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  for (let i = 0; i < n * 3; i++) pos[i] = q[i] * e.sc + e.mid[i % 3];
  for (let i = 0; i < n; i++) { const l = Math.hypot(b[i * 4], b[i * 4 + 1], b[i * 4 + 2]) || 1; for (let k = 0; k < 3; k++) nor[i * 3 + k] = b[i * 4 + k] / l; uv[i * 2] = (t[i * 2] / 65535) * e.u[2] + e.u[0]; uv[i * 2 + 1] = (t[i * 2 + 1] / 65535) * e.u[3] + e.u[1]; }
  const mor = {}; for (const k in e.m || {}) { const [c, s, a, d] = e.m[k], ix = new Uint16Array(buf, a, c), dl = new Int16Array(buf, d, c * 3), f = new Float32Array(n * 3); for (let i = 0; i < c; i++) for (let j = 0; j < 3; j++) f[ix[i] * 3 + j] = dl[i * 3 + j] * s; mor[k] = f; }
  // 눈 뼈는 머리 뼈로 합친다. 한 점에 같은 뼈가 두 번 나오지 않게, 안 쓰는 칸은 0으로
  const J = new Uint8Array(buf, o.j, n * 4).slice(), W = new Uint8Array(buf, o.w, n * 4).slice(), hd = e.bones.indexOf('head'), bones = e.bones.filter((b) => !/Eye$/.test(b)), to = Array.from({ length: e.bones.length + e.extra.length }, (_, k) => (k >= e.bones.length ? k - e.bones.length + bones.length : /Eye$/.test(e.bones[k]) ? hd : bones.indexOf(e.bones[k])));
  for (let i = 0; i < n * 4; i += 4) for (let k = 0; k < 4; k++) { if (!W[i + k]) { J[i + k] = 0; continue; } J[i + k] = to[J[i + k]]; for (let q = 0; q < k; q++) if (W[i + q] && J[i + q] === J[i + k]) { W[i + q] += W[i + k]; W[i + k] = J[i + k] = 0; break; } }
  return { rig: e.rig, n, pos, nor, uv, j: J, w: W, idx: new Uint16Array(buf, o.i, e.i), g: e.g, bones, extra: e.extra.map((x) => (typeof x[1] === 'number' ? [x[0], to[x[1]], ...x.slice(2)] : x)), mor };
}
export function part(name) { if (!got.has(name)) got.set(name, manifest().then((m) => { if (!m.part[name]) throw new Error('없는 조각: ' + name); return get(name + '.bin').then((b) => decode(m.part[name], b)); }).catch((e) => { got.delete(name); throw e; })); return got.get(name); }
export function image(name) { if (!img.has(name)) img.set(name, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { img.delete(name); no(new Error('그림을 읽지 못했어요 (' + name + ')')); }; i.src = BASE + name + '.webp?v=' + VER; })); return img.get(name); }
// 그림의 점 값 (크기를 주면 그 크기로)
export async function pixels(name, w, h) { const k = `${name}@${w}x${h}`; if (px.has(k)) return px.get(k); const i = await image(name), c = document.createElement('canvas'); c.width = w || i.naturalWidth; c.height = h || i.naturalHeight; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height); px.set(k, d); return d; }
