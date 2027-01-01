// 내보내기·가져오기 계산 (노드에서도 돌아감, 캔버스는 main.js가 씀)
import * as M from './model.js';
import { quantize, nearest, encodeGif, decodeGif } from './gif.js';

export const MAX_OUT = 8192;   // 내보내는 그림 한 변 최대 (브라우저 캔버스 한도 안쪽)

// RGBA를 정수배로 키우기. bg: null(투명) 또는 0xRRGGBB
export function scaleRGBA(src, w, h, s, bg = null, out = null, ow = w * s, ox = 0, oy = 0) {
  const W = ow, res = out || new Uint8ClampedArray(w * s * h * s * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const j = (y * w + x) * 4;
    let r = src[j], g = src[j + 1], b = src[j + 2], a = src[j + 3];
    if (bg !== null) {
      const t = a / 255;
      r = r * t + (bg >> 16 & 255) * (1 - t); g = g * t + (bg >> 8 & 255) * (1 - t); b = b * t + (bg & 255) * (1 - t); a = 255;
    }
    for (let yy = 0; yy < s; yy++) {
      let k = ((oy + y * s + yy) * W + ox + x * s) * 4;
      for (let xx = 0; xx < s; xx++, k += 4) { res[k] = r; res[k + 1] = g; res[k + 2] = b; res[k + 3] = a; }
    }
  }
  return res;
}

// 스프라이트 시트: 프레임을 cols칸씩 줄지어. 결과 { w, h, rgba }
export function sheet(doc, s, cols, bg = null, gap = 0) {
  const F = doc.frames.length;
  cols = Math.max(1, Math.min(F, cols || F));
  const rows = Math.ceil(F / cols);
  const fw = doc.w * s, fh = doc.h * s;
  const W = cols * fw + (cols - 1) * gap, H = rows * fh + (rows - 1) * gap;
  const out = new Uint8ClampedArray(W * H * 4);
  for (let f = 0; f < F; f++) {
    const cx = (f % cols) * (fw + gap), cy = Math.floor(f / cols) * (fh + gap);
    scaleRGBA(M.composite(doc, f), doc.w, doc.h, s, bg, out, W, cx, cy);
  }
  return { w: W, h: H, rgba: out };
}

export function gif(doc, s, bg = null, frames = null) {
  const list = frames || doc.frames.map((_, i) => i);
  return encodeGif({
    w: doc.w * s, h: doc.h * s, loop: 0,
    frames: list.map((f) => ({ rgba: scaleRGBA(M.composite(doc, f), doc.w, doc.h, s, bg), delay: M.frameMs(doc, f) })),
  });
}

// 그림(RGBA)을 tw×th칸으로 줄이기. 칸마다 평균색, 절반 넘게 투명하면 투명.
// colors: 0이면 그대로, 아니면 그 수까지 줄임. fit: 'contain'(비율 유지) | 'stretch'
export function fitImage(src, sw, sh, tw, th, opt = {}) {
  const colors = opt.colors || 0;
  let dw = tw, dh = th, ox = 0, oy = 0;
  if (opt.fit !== 'stretch') {
    const r = Math.min(tw / sw, th / sh);
    dw = Math.max(1, Math.round(sw * r)); dh = Math.max(1, Math.round(sh * r));
    ox = Math.floor((tw - dw) / 2); oy = Math.floor((th - dh) / 2);
  }
  const cel = new Uint32Array(tw * th);
  const counts = new Map();
  for (let y = 0; y < dh; y++) {
    const y0 = Math.floor(y * sh / dh), y1 = Math.max(y0 + 1, Math.floor((y + 1) * sh / dh));
    for (let x = 0; x < dw; x++) {
      const x0 = Math.floor(x * sw / dw), x1 = Math.max(x0 + 1, Math.floor((x + 1) * sw / dw));
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) {
        const j = (yy * sw + xx) * 4, al = src[j + 3];
        r += src[j] * al; g += src[j + 1] * al; b += src[j + 2] * al; a += al; n++;
      }
      if (a / n < 128) continue;
      const v = (Math.round(r / a) << 16) | (Math.round(g / a) << 8) | Math.round(b / a);
      cel[(oy + y) * tw + ox + x] = M.OPAQUE | v;
      counts.set(v, (counts.get(v) || 0) + 1);
    }
  }
  if (colors && counts.size > colors) {
    const pal = quantize(counts, colors), cache = new Map();
    for (let i = 0; i < cel.length; i++) if (cel[i]) cel[i] = M.OPAQUE | pal[nearest(pal, cel[i] & 0xffffff, cache)];
  }
  return cel;
}

// GIF 파일 → 새 그림 (프레임마다 줄여 넣음, 최대 64프레임)
export function docFromGif(bytes, tw, th, opt = {}) {
  const g = decodeGif(bytes);
  const d = M.newDoc(tw, th, opt.name || '가져온 GIF');
  const frames = g.frames.slice(0, 64);
  const delays = frames.map((f) => f.delay || 100);
  const base = Math.max(20, Math.min(...delays));
  d.fps = Math.max(1, Math.min(30, Math.round(1000 / base)));
  d.cels = frames.map((fr) => [fitImage(fr.rgba, g.w, g.h, d.w, d.h, opt)]);
  d.frames = frames.map((_, i) => ({ k: Math.max(1, Math.min(8, Math.round(delays[i] / (1000 / d.fps)))) }));
  // 앞 프레임과 똑같은 그림은 같은 배열로
  for (let f = 1; f < d.cels.length; f++) {
    const a = d.cels[f - 1][0], b = d.cels[f][0];
    if (a.every((v, i) => v === b[i])) d.cels[f][0] = a;
  }
  return { doc: d, total: g.frames.length };
}

// 그림에 쓰인 색을 모아 팔레트로 (최대 64)
export function paletteFromDoc(doc, max = 64) {
  const counts = new Map();
  for (const r of doc.cels) for (const c of r) if (c) for (let i = 0; i < c.length; i++) if (c[i]) { const v = c[i] & 0xffffff; counts.set(v, (counts.get(v) || 0) + 1); }
  return quantize(counts, max).map((v) => M.OPAQUE | v);
}
