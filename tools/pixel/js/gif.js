// GIF89a 만들기·읽기 (외부 라이브러리 없음, 노드에서도 돌아감)
// encodeGif({ w, h, frames: [{ rgba: Uint8ClampedArray(w*h*4), delay: ms }], loop: 0 }) → Uint8Array
//   알파 128 미만 = 투명. 모든 프레임 색이 255개 이하면 전체 색표 하나, 아니면 프레임마다 색표(넘치면 줄임).
// decodeGif(bytes) → { w, h, frames: [{ rgba, delay }], loop }  (덮어 그린 결과 전체 화면)

// ── 색 줄이기 (median cut) ──
export function quantize(counts, max) {
  // counts: Map(rgb → 개수). 돌려주는 값: rgb 배열 (max개 이하)
  const all = [...counts.entries()].map(([c, n]) => ({ r: c >> 16 & 255, g: c >> 8 & 255, b: c & 255, n }));
  if (all.length <= max) return all.map((p) => (p.r << 16) | (p.g << 8) | p.b);
  let boxes = [all];
  while (boxes.length < max) {
    let bi = -1, bs = -1, ch = 'r';
    boxes.forEach((bx, i) => {
      if (bx.length < 2) return;
      for (const k of ['r', 'g', 'b']) {
        let lo = 255, hi = 0; for (const p of bx) { if (p[k] < lo) lo = p[k]; if (p[k] > hi) hi = p[k]; }
        const s = (hi - lo) * Math.sqrt(bx.reduce((a, p) => a + p.n, 0));
        if (s > bs) { bs = s; bi = i; ch = k; }
      }
    });
    if (bi < 0 || bs <= 0) break;
    const bx = boxes[bi].sort((a, b) => a[ch] - b[ch]);
    const tot = bx.reduce((a, p) => a + p.n, 0);
    let acc = 0, cut = 1;
    for (let i = 0; i < bx.length - 1; i++) { acc += bx[i].n; if (acc >= tot / 2) { cut = i + 1; break; } cut = i + 1; }
    boxes.splice(bi, 1, bx.slice(0, cut), bx.slice(cut));
  }
  return boxes.map((bx) => {
    let r = 0, g = 0, b = 0, n = 0;
    for (const p of bx) { r += p.r * p.n; g += p.g * p.n; b += p.b * p.n; n += p.n; }
    return (Math.round(r / n) << 16) | (Math.round(g / n) << 8) | Math.round(b / n);
  });
}
export function nearest(pal, c, cache) {
  let v = cache && cache.get(c);
  if (v !== undefined) return v;
  const r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255;
  let best = 0, bd = Infinity;
  for (let i = 0; i < pal.length; i++) {
    const p = pal[i], dr = (p >> 16 & 255) - r, dg = (p >> 8 & 255) - g, db = (p & 255) - b;
    const d = dr * dr * 3 + dg * dg * 4 + db * db * 2;
    if (d < bd) { bd = d; best = i; if (!d) break; }
  }
  if (cache) cache.set(c, best);
  return best;
}

// ── LZW ──
export function lzwEncode(idx, minSize) {
  const out = [];
  let cur = 0, curBits = 0;
  const emit = (code, size) => {
    cur |= code << curBits; curBits += size;
    while (curBits >= 8) { out.push(cur & 255); cur >>>= 8; curBits -= 8; }
  };
  const CLEAR = 1 << minSize, EOI = CLEAR + 1;
  let size = minSize + 1, next = EOI + 1;
  let dict = new Map();
  emit(CLEAR, size);
  if (!idx.length) { emit(EOI, size); if (curBits) out.push(cur & 255); return out; }
  let prefix = idx[0];
  for (let i = 1; i < idx.length; i++) {
    const k = idx[i], key = prefix * 4096 + k;
    const hit = dict.get(key);
    if (hit !== undefined) { prefix = hit; continue; }
    emit(prefix, size);
    if (next < 4096) {
      dict.set(key, next++);
      if (next > (1 << size) && size < 12) size++;
    } else {
      emit(CLEAR, size);
      dict = new Map(); size = minSize + 1; next = EOI + 1;
    }
    prefix = k;
  }
  emit(prefix, size);
  emit(EOI, size);
  if (curBits) out.push(cur & 255);
  return out;
}

export function lzwDecode(data, minSize, n) {
  const out = new Uint8Array(n);
  const CLEAR = 1 << minSize, EOI = CLEAR + 1;
  let size = minSize + 1, next = EOI + 1;
  const pre = new Int32Array(4096), suf = new Uint8Array(4096), len = new Int32Array(4096);
  for (let i = 0; i < CLEAR; i++) { pre[i] = -1; suf[i] = i; len[i] = 1; }
  let bit = 0, prev = -1, o = 0;
  const read = () => {
    let v = 0;
    for (let i = 0; i < size; i++) {
      const byte = data[(bit >> 3)];
      if (byte === undefined) return EOI;
      v |= ((byte >> (bit & 7)) & 1) << i; bit++;
    }
    return v;
  };
  const first = (c) => { while (pre[c] >= 0) c = pre[c]; return suf[c]; };
  const put = (c) => {
    const L = len[c]; let p = o + L - 1;
    for (let k = c; k >= 0 && p >= o; k = pre[k]) { if (p < n) out[p] = suf[k]; p--; }
    o += L;
  };
  for (;;) {
    const c = read();
    if (c === CLEAR) { size = minSize + 1; next = EOI + 1; prev = -1; continue; }
    if (c === EOI) break;
    if (prev < 0) { if (c >= next) break; put(c); prev = c; continue; }
    let fc;
    if (c < next) fc = first(c); else if (c === next) fc = first(prev); else break;
    if (next < 4096) { pre[next] = prev; suf[next] = fc; len[next] = len[prev] + 1; next++; if (next >= (1 << size) && size < 12) size++; }
    put(c);
    prev = c;
    if (o >= n) break;
  }
  return out;
}

// ── 만들기 ──
export function encodeGif({ w, h, frames, loop = 0 }) {
  const bytes = [];
  const b = (v) => bytes.push(v & 255);
  const u16 = (v) => { b(v); b(v >> 8); };
  const str = (s) => { for (const c of s) b(c.charCodeAt(0)); };
  const n = w * h;

  // 색 모으기
  const global = new Map();
  const per = frames.map((fr) => {
    const m = new Map();
    const a = fr.rgba;
    for (let i = 0, j = 0; i < n; i++, j += 4) {
      if (a[j + 3] < 128) continue;
      const c = (a[j] << 16) | (a[j + 1] << 8) | a[j + 2];
      m.set(c, (m.get(c) || 0) + 1);
      global.set(c, (global.get(c) || 0) + 1);
    }
    return m;
  });
  const useGlobal = global.size <= 255;
  const tableFor = (m) => quantize(m, 255);
  const gPal = useGlobal ? [...global.keys()] : null;
  const bits = (cnt) => { let s = 1; while ((1 << s) < cnt) s++; return s; };

  str('GIF89a');
  u16(w); u16(h);
  if (useGlobal) {
    const s = bits(gPal.length + 1);
    b(0x80 | ((s - 1) << 4) | (s - 1)); b(0); b(0);
    writeTable(gPal, s);
  } else { b(0); b(0); b(0); }
  // 되풀이 (NETSCAPE2.0)
  if (frames.length > 1) { b(0x21); b(0xff); b(11); str('NETSCAPE2.0'); b(3); b(1); u16(loop); b(0); }

  function writeTable(pal, s) {
    // 0번 = 투명 자리, 1.. = 색
    const size = 1 << s;
    for (let i = 0; i < size; i++) {
      const c = i === 0 ? 0 : (pal[i - 1] || 0);
      b(c >> 16); b(c >> 8); b(c);
    }
  }

  frames.forEach((fr, f) => {
    const pal = useGlobal ? gPal : tableFor(per[f]);
    const s = bits(pal.length + 1);
    const lookup = new Map(pal.map((c, i) => [c, i + 1]));
    const cache = new Map();
    const idx = new Uint8Array(n);
    const a = fr.rgba;
    let trans = false;
    for (let i = 0, j = 0; i < n; i++, j += 4) {
      if (a[j + 3] < 128) { idx[i] = 0; trans = true; continue; }
      const c = (a[j] << 16) | (a[j + 1] << 8) | a[j + 2];
      let k = lookup.get(c);
      if (k === undefined) k = nearest(pal, c, cache) + 1;
      idx[i] = k;
    }
    // 그래픽 제어: 투명이 있으면 다음 프레임 전에 지움(2), 없으면 그대로(1)
    b(0x21); b(0xf9); b(4);
    b(((trans || frames.length > 1 ? 2 : 1) << 2) | 1);
    u16(Math.max(2, Math.round((fr.delay || 100) / 10)));
    b(0); b(0);
    // 그림 설명
    b(0x2c); u16(0); u16(0); u16(w); u16(h);
    if (useGlobal) b(0); else { b(0x80 | (s - 1)); writeTable(pal, s); }
    const min = Math.max(2, s);
    b(min);
    const data = lzwEncode(idx, min);
    for (let i = 0; i < data.length; i += 255) {
      const chunk = data.slice(i, i + 255);
      b(chunk.length); for (const x of chunk) b(x);
    }
    b(0);
  });
  b(0x3b);
  return Uint8Array.from(bytes);
}

// ── 읽기 ──
export function decodeGif(buf) {
  const d = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let p = 0;
  const u8 = () => d[p++], u16 = () => { const v = d[p] | (d[p + 1] << 8); p += 2; return v; };
  const sig = String.fromCharCode(...d.subarray(0, 6));
  if (sig !== 'GIF89a' && sig !== 'GIF87a') throw new Error('GIF 파일이 아니에요');
  p = 6;
  const w = u16(), h = u16(), flags = u8(); u8(); u8();
  const readTable = (cnt) => { const t = []; for (let i = 0; i < cnt; i++) { t.push([d[p], d[p + 1], d[p + 2]]); p += 3; } return t; };
  const gct = flags & 0x80 ? readTable(1 << ((flags & 7) + 1)) : null;
  const canvas = new Uint8ClampedArray(w * h * 4);
  const frames = [];
  let gce = { disp: 0, delay: 0, ti: -1 }, loop = null;
  const subBlocks = () => { const out = []; for (;;) { const n = u8(); if (!n) break; for (let i = 0; i < n; i++) out.push(d[p++]); } return out; };
  while (p < d.length) {
    const t = u8();
    if (t === 0x3b) break;
    if (t === 0x21) {
      const label = u8();
      if (label === 0xf9) {
        u8(); const fl = u8(); const delay = u16(); const ti = u8(); u8();
        gce = { disp: (fl >> 2) & 7, delay: delay * 10, ti: fl & 1 ? ti : -1 };
      } else if (label === 0xff) {
        const blk = subBlocks();
        const id = String.fromCharCode(...blk.slice(0, 11));
        if (id === 'NETSCAPE2.0' && blk[11] === 1) loop = blk[12] | (blk[13] << 8);
      } else subBlocks();
      continue;
    }
    if (t !== 0x2c) throw new Error('GIF 구조가 이상해요 (' + t + ')');
    const ix = u16(), iy = u16(), iw = u16(), ih = u16(), f2 = u8();
    const lct = f2 & 0x80 ? readTable(1 << ((f2 & 7) + 1)) : null;
    const inter = !!(f2 & 0x40);
    const table = lct || gct;
    if (!table) throw new Error('색표가 없어요');
    const min = u8();
    const idx = lzwDecode(subBlocks(), min, iw * ih);
    const before = gce.disp === 3 ? canvas.slice() : null;
    // 줄 순서 (인터레이스)
    const rows = [];
    if (inter) { for (const [s, st] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let y = s; y < ih; y += st) rows.push(y); }
    else for (let y = 0; y < ih; y++) rows.push(y);
    rows.forEach((y, ri) => {
      const cy = iy + y; if (cy >= h) return;
      for (let x = 0; x < iw; x++) {
        const cx = ix + x; if (cx >= w) continue;
        const k = idx[ri * iw + x];
        if (k === gce.ti) continue;
        const c = table[k] || [0, 0, 0], j = (cy * w + cx) * 4;
        canvas[j] = c[0]; canvas[j + 1] = c[1]; canvas[j + 2] = c[2]; canvas[j + 3] = 255;
      }
    });
    frames.push({ rgba: canvas.slice(), delay: gce.delay });
    if (gce.disp === 2) {
      for (let y = iy; y < Math.min(h, iy + ih); y++) canvas.fill(0, (y * w + ix) * 4, (y * w + Math.min(w, ix + iw)) * 4);
    } else if (gce.disp === 3 && before) canvas.set(before);
    gce = { disp: 0, delay: 0, ti: -1 };
  }
  return { w, h, frames, loop };
}
