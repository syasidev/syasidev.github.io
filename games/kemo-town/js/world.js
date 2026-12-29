// 케모미미 마을 만들기: 땅 만들기 (시드로 정해짐). 노드에서도 돌아간다.
import { T } from './data.js';

export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 값 노이즈 (부드러운 무작위 높낮이)
function noiseField(w, h, R, scale, oct = 3) {
  const out = new Float32Array(w * h);
  let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const s = scale / Math.pow(2, o);
    const gw = Math.ceil(w / s) + 2, gh = Math.ceil(h / s) + 2;
    const grid = new Float32Array(gw * gh);
    for (let i = 0; i < grid.length; i++) grid[i] = R();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy);
      const tx = fx - ix, ty = fy - iy;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = grid[iy * gw + ix], b = grid[iy * gw + ix + 1], c = grid[(iy + 1) * gw + ix], d = grid[(iy + 1) * gw + ix + 1];
      out[y * w + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy);
    }
    tot += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}

// gen: free | river | snow | isles | forest
export function makeWorld(size, seed, gen = 'free') {
  const w = size, h = size, R = rng(seed * 7919 + 13);
  const t = new Uint8Array(w * h);
  const elev = noiseField(w, h, R, 14, 3), wet = noiseField(w, h, R, 9, 3), rough = noiseField(w, h, R, 6, 2);
  const cx = w / 2, cy = h / 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    const dc = Math.hypot(x - cx, y - cy) / (w / 2);
    let e = elev[i];
    if (gen === 'isles') e = e * 0.7 + (1 - dc) * 0.5 - 0.12 + (rough[i] - 0.5) * 0.3;
    else e = e + (dc > 0.86 ? (dc - 0.86) * 1.2 : 0);
    let v = T.GRASS;
    const forestK = gen === 'forest' ? 0.47 : gen === 'snow' ? 0.6 : 0.58;
    if (gen === 'isles') {
      if (e < 0.47) v = T.WATER;
      else if (e < 0.5) v = T.SAND;
      else if (wet[i] > 0.62) v = T.FOREST;
      else if (rough[i] > 0.74) v = T.ROCK;
    } else {
      if (e < 0.27) v = T.WATER;
      else if (e < 0.3) v = T.SAND;
      else if (e > 0.74) v = T.MOUNT;
      else if (e > 0.68) v = T.ROCK;
      else if (wet[i] > forestK) v = T.FOREST;
      else if (rough[i] > 0.73 && R() < 0.5) v = T.ROCK;
      else if (wet[i] < 0.3 && rough[i] > 0.5) v = T.MEADOW;
    }
    if (gen === 'snow' && e > 0.62 && v === T.GRASS) v = R() < 0.5 ? T.ROCK : T.GRASS;
    t[i] = v;
  }
  // 강
  if (gen === 'river' || gen === 'free' || gen === 'forest' || gen === 'snow') {
    const ph = R() * 6.28, amp = w * (0.12 + R() * 0.08), vert = R() < 0.5;
    const off = gen === 'river' ? 0.28 : 0.15 + R() * 0.15;
    const width = gen === 'river' ? 1.7 : 1.2;
    for (let s = 0; s < (vert ? h : w); s++) {
      const c = (vert ? w : h) * (R() < 0.5 && gen !== 'river' ? off : off) + Math.sin(s / (w * 0.16) + ph) * amp * 0.6 + amp * 0.3;
      for (let d = -3; d <= 3; d++) {
        const p = Math.round(c + d);
        if (p < 0 || p >= (vert ? w : h)) continue;
        const i = vert ? s * w + p : p * w + s;
        if (Math.abs(d) <= width) t[i] = T.WATER;
        else if (Math.abs(d) <= width + 1.2 && t[i] !== T.WATER && t[i] !== T.MOUNT) t[i] = T.SAND;
      }
    }
  }
  // 가운데는 마을회관 자리: 빈 풀밭
  const hx = Math.floor(cx) - 1, hy = Math.floor(cy) - 1;
  let best = null;
  for (let r = 0; r < w / 2 && !best; r++) {
    for (let dy = -r; dy <= r && !best; dy++) for (let dx = -r; dx <= r && !best; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = hx + dx, y = hy + dy;
      if (x < 4 || y < 4 || x > w - 7 || y > h - 7) continue;
      let ok = true;
      for (let yy = -1; yy < 3 && ok; yy++) for (let xx = -1; xx < 3; xx++) if (t[(y + yy) * w + x + xx] === T.WATER) { ok = false; break; }
      if (ok) best = [x, y];
    }
  }
  const [px, py] = best || [hx, hy];
  for (let y = py - 4; y < py + 6; y++) for (let x = px - 4; x < px + 6; x++) {
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const i = y * w + x, d = Math.max(Math.abs(x - px - 0.5), Math.abs(y - py - 0.5));
    if (d < 3.6 || (t[i] !== T.WATER && d < 4.6)) t[i] = T.GRASS;
  }
  // 회관 근처에 숲·물·바위가 하나쯤은 있게 (처음 할 일)
  ensureNear(t, w, h, px, py, T.FOREST, 9, 6, R);
  ensureNear(t, w, h, px, py, T.ROCK, 10, 4, R);
  if (gen !== 'isles') ensureNear(t, w, h, px, py, T.WATER, 11, 6, R);
  return { w, h, t, hall: [px, py] };
}

function ensureNear(t, w, h, px, py, kind, r, n, R) {
  let c = 0;
  for (let y = py - r; y <= py + r; y++) for (let x = px - r; x <= px + r; x++) if (x >= 0 && y >= 0 && x < w && y < h && t[y * w + x] === kind) c++;
  if (c >= n) return;
  // 회관에서 6~r칸 떨어진 곳에 덩어리 만들기
  const a = R() * Math.PI * 2, d = r - 2;
  const qx = Math.round(px + Math.cos(a) * d), qy = Math.round(py + Math.sin(a) * d);
  for (let y = qy - 2; y <= qy + 2; y++) for (let x = qx - 2; x <= qx + 2; x++) {
    if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue;
    if (Math.hypot(x - qx, y - qy) <= 2.2 && Math.max(Math.abs(x - px - 0.5), Math.abs(y - py - 0.5)) > 3.6) t[y * w + x] = kind;
  }
}

// 저장용: 땅 배열 ↔ 글자
export function packT(t) { let s = ''; for (let i = 0; i < t.length; i++) s += String.fromCharCode(48 + t[i]); return s; }
export function unpackT(s) { const t = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) t[i] = s.charCodeAt(i) - 48; return t; }
