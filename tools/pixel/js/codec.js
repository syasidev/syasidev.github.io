// 그림 ↔ 문자열 (노드에서도 돌아감)
// "PX1:" + base64(바이트). 바이트 구조 (정수는 모두 varint):
//   이름(길이+UTF-8), w, h, fps, 색 수 N, 색 N×3바이트(RGB), 팔레트 수 P, 팔레트 P×3바이트,
//   레이어 수 L, 레이어마다 [이름, 숨김 1바이트, 불투명도 1바이트], 프레임 수 F, 프레임마다 k,
//   그림(프레임 순, 그 안에서 레이어 순)마다 태그 1바이트:
//     0 빈 그림 / 1 앞 프레임 같은 레이어와 똑같음 / 2 RLE / 3 앞 프레임과의 차이 RLE
//   RLE = (길이, 값) 쌍을 칸이 다 찰 때까지. 값 0 = 투명, 1..N = 색 번호, N+1 = 앞 프레임의 그 칸 그대로(태그 3만)

import { OPAQUE, clampSize } from './model.js';

export const LIMIT = 900000;   // 클라우드 저장 한 칸 한도
const MAGIC = 'PX1:';

class W {
  constructor() { this.b = new Uint8Array(1024); this.n = 0; }
  byte(v) { if (this.n >= this.b.length) { const nb = new Uint8Array(this.b.length * 2); nb.set(this.b); this.b = nb; } this.b[this.n++] = v; }
  uv(v) { while (v >= 128) { this.byte((v & 127) | 128); v = Math.floor(v / 128); } this.byte(v); }
  str(s) { const u = new TextEncoder().encode(s); this.uv(u.length); for (const c of u) this.byte(c); }
  rgb(v) { this.byte((v >> 16) & 255); this.byte((v >> 8) & 255); this.byte(v & 255); }
  out() { return this.b.subarray(0, this.n); }
}
class R {
  constructor(b) { this.b = b; this.i = 0; }
  byte() { if (this.i >= this.b.length) throw new Error('데이터가 중간에 끊겼어요'); return this.b[this.i++]; }
  uv() { let v = 0, m = 1, c; do { c = this.byte(); v += (c & 127) * m; m *= 128; } while (c & 128); return v; }
  str() { const n = this.uv(); const s = this.b.subarray(this.i, this.i + n); this.i += n; return new TextDecoder().decode(s); }
  rgb() { return OPAQUE | (this.byte() << 16) | (this.byte() << 8) | this.byte(); }
}

function b64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function unb64(str) {
  const s = atob(str), u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return u;
}

function rle(w, idx, n) {
  let i = 0;
  while (i < n) {
    const v = idx[i]; let j = i + 1;
    while (j < n && idx[j] === v) j++;
    w.uv(j - i); w.uv(v);
    i = j;
  }
}

export function encode(doc) {
  const w = new W();
  const n = doc.w * doc.h;
  const colors = new Map();
  for (const r of doc.cels) for (const c of r) if (c) for (let i = 0; i < n; i++) { const v = c[i]; if (v && !colors.has(v)) colors.set(v, colors.size + 1); }
  w.str(doc.name || '');
  w.uv(doc.w); w.uv(doc.h); w.uv(doc.fps);
  w.uv(colors.size); for (const v of colors.keys()) w.rgb(v);
  w.uv(doc.palette.length); for (const v of doc.palette) w.rgb(v);
  w.uv(doc.layers.length);
  for (const L of doc.layers) { w.str(L.name); w.byte(L.hidden ? 1 : 0); w.byte(L.opacity); }
  w.uv(doc.frames.length);
  for (const f of doc.frames) w.uv(f.k || 1);
  const SAME = colors.size + 1;
  const idx = new Uint32Array(n), dlt = new Uint32Array(n);
  for (let f = 0; f < doc.frames.length; f++) {
    for (let l = 0; l < doc.layers.length; l++) {
      const c = doc.cels[f][l], p = f ? doc.cels[f - 1][l] : undefined;
      let empty = true;
      if (c) for (let i = 0; i < n; i++) if (c[i]) { empty = false; break; }
      if (empty) { w.byte(0); continue; }
      let same = !!p;
      if (p && p !== c) for (let i = 0; i < n; i++) if (p[i] !== c[i]) { same = false; break; }
      if (same) { w.byte(1); continue; }
      for (let i = 0; i < n; i++) idx[i] = c[i] ? colors.get(c[i]) : 0;
      // 두 방법으로 써 보고 짧은 쪽
      const a = new W(); rle(a, idx, n);
      let best = a.out(), tag = 2;
      if (p !== undefined) {
        // 앞 프레임과 같은 칸이 길게 이어지는 곳만 SAME으로
        for (let i = 0; i < n; i++) dlt[i] = idx[i];
        const pv = (i) => (p ? p[i] : 0);
        let i = 0;
        while (i < n) {
          if (pv(i) !== c[i]) { i++; continue; }
          let j = i; while (j < n && pv(j) === c[j]) j++;
          let k = i; while (k < j && idx[k] === idx[i]) k++;
          if (j - i > k - i) for (let t = i; t < j; t++) dlt[t] = SAME;
          i = j;
        }
        const d = new W(); rle(d, dlt, n);
        if (d.n < best.length) { best = d.out(); tag = 3; }
      }
      w.byte(tag);
      for (const x of best) w.byte(x);
    }
  }
  return MAGIC + b64(w.out());
}

export function decode(str) {
  if (typeof str !== 'string' || !str.startsWith(MAGIC)) throw new Error('도트 그림판 데이터가 아니에요');
  const r = new R(unb64(str.slice(MAGIC.length).trim()));
  const doc = { name: r.str() };
  doc.w = r.uv(); doc.h = r.uv(); doc.fps = Math.max(1, Math.min(30, r.uv()));
  if (doc.w !== clampSize(doc.w) || doc.h !== clampSize(doc.h)) throw new Error('캔버스 크기가 이상해요');
  const N = r.uv(), colors = [0];
  for (let i = 0; i < N; i++) colors.push(r.rgb());
  const P = r.uv(); doc.palette = [];
  for (let i = 0; i < P; i++) doc.palette.push(r.rgb());
  const L = r.uv(); doc.layers = [];
  for (let i = 0; i < L; i++) doc.layers.push({ name: r.str(), hidden: !!r.byte(), opacity: Math.min(100, r.byte()) });
  const F = r.uv(); doc.frames = [];
  for (let i = 0; i < F; i++) doc.frames.push({ k: Math.max(1, Math.min(8, r.uv())) });
  if (!L || !F) throw new Error('레이어나 프레임이 없어요');
  const n = doc.w * doc.h, SAME = N + 1;
  doc.cels = [];
  for (let f = 0; f < F; f++) {
    const row = [];
    for (let l = 0; l < L; l++) {
      const tag = r.byte();
      if (tag === 0) { row.push(null); continue; }
      if (tag === 1) { if (!f) throw new Error('첫 프레임이 앞 프레임을 가리켜요'); row.push(doc.cels[f - 1][l]); continue; }
      if (tag !== 2 && tag !== 3) throw new Error('모르는 그림 태그');
      const c = new Uint32Array(n), p = tag === 3 ? doc.cels[f - 1][l] : null;
      if (tag === 3 && !f) throw new Error('첫 프레임이 앞 프레임을 가리켜요');
      let i = 0;
      while (i < n) {
        const len = r.uv(), v = r.uv();
        if (!len || i + len > n) throw new Error('그림 데이터가 이상해요');
        if (v === SAME && tag === 3) { if (p) c.set(p.subarray(i, i + len), i); }
        else { if (v > N) throw new Error('색 번호가 이상해요'); if (v) c.fill(colors[v], i, i + len); }
        i += len;
      }
      row.push(c);
    }
    doc.cels.push(row);
  }
  return doc;
}
