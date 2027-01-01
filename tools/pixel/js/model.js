// 그림 문서 모델 (노드에서도 돌아감)
// 칸 값: 0 = 투명, 그 밖은 0x1000000 | RGB (불투명한 색만)
// 그림(cel)은 한 번 기록에 들어가면 절대 고치지 않는다 (고칠 땐 복사본을 만들어 바꿔 끼움).
//   그래서 되돌리기 기록과 프레임 복제가 같은 배열을 나눠 가져도 된다. null = 빈 그림.

export const MIN = 8, MAX = 128;
export const OPAQUE = 0x1000000;
export const rgb = (v) => v & 0xffffff;
export const col = (hex) => OPAQUE | parseInt(hex.replace('#', ''), 16);
export const hex = (v) => '#' + (v & 0xffffff).toString(16).padStart(6, '0');

export const DEFAULT_PALETTE = [
  '#000000', '#1a1430', '#3f3466', '#6f6590', '#b3a8d4', '#f3efff', '#ffffff',
  '#5a2a3a', '#c23a6a', '#e0588a', '#ff9fc0', '#ffd9e6',
  '#8a3a1a', '#d0652b', '#f08a4b', '#ffb070', '#ffe6d2',
  '#8a5a00', '#d9a441', '#ffd27a', '#fff2b0',
  '#1f5a3a', '#2f9e5b', '#6fdc8c', '#c8f5d0',
  '#1a3a7a', '#3a6ad0', '#6aa8ff', '#b0e0ff',
  '#4a2a8a', '#7a5ad0', '#c0a0ff',
  '#6b4129', '#8a5a3c', '#c9925a', '#e8b07a',
].map(col);

export const clampSize = (n) => Math.max(MIN, Math.min(MAX, Math.round(+n) || MIN));

let idSeq = 0;
export function newId() {
  idSeq = (idSeq + 1) % 1296;
  return Date.now().toString(36) + idSeq.toString(36).padStart(2, '0');
}

export function newDoc(w = 32, h = 32, name = '새 그림') {
  w = clampSize(w); h = clampSize(h);
  return {
    name, w, h, fps: 8,
    palette: DEFAULT_PALETTE.slice(),
    layers: [{ name: '레이어 1', hidden: false, opacity: 100 }],
    frames: [{ k: 1 }],          // k = 이 프레임을 몇 박자 보여 줄지 (1~8)
    cels: [[null]],              // cels[프레임][레이어]
  };
}

export const blank = (doc) => new Uint32Array(doc.w * doc.h);
export const getCel = (doc, f, l) => doc.cels[f][l];
export const px = (cel, i) => (cel ? cel[i] : 0);

// 되돌리기용 구조 사진 (그림 배열은 참조만 복사)
export function snapshot(doc) {
  return {
    w: doc.w, h: doc.h, fps: doc.fps,
    layers: doc.layers.map((l) => ({ ...l })),
    frames: doc.frames.map((f) => ({ ...f })),
    cels: doc.cels.map((r) => r.slice()),
  };
}
export function restore(doc, s) {
  doc.w = s.w; doc.h = s.h; doc.fps = s.fps;
  doc.layers = s.layers.map((l) => ({ ...l }));
  doc.frames = s.frames.map((f) => ({ ...f }));
  doc.cels = s.cels.map((r) => r.slice());
}

export function cloneDoc(doc) {
  const d = { ...snapshot(doc), name: doc.name, palette: doc.palette.slice() };
  return d;
}

// ── 레이어·프레임 ──
export function addLayer(doc, at, name) {
  doc.layers.splice(at, 0, { name: name || '레이어 ' + (doc.layers.length + 1), hidden: false, opacity: 100 });
  for (const r of doc.cels) r.splice(at, 0, null);
  return at;
}
export function removeLayer(doc, i) {
  if (doc.layers.length < 2) return false;
  doc.layers.splice(i, 1);
  for (const r of doc.cels) r.splice(i, 1);
  return true;
}
export function moveLayer(doc, i, j) {
  if (j < 0 || j >= doc.layers.length || i === j) return false;
  const [l] = doc.layers.splice(i, 1); doc.layers.splice(j, 0, l);
  for (const r of doc.cels) { const [c] = r.splice(i, 1); r.splice(j, 0, c); }
  return true;
}
export function duplicateLayer(doc, i) {
  const L = doc.layers[i];
  doc.layers.splice(i + 1, 0, { ...L, name: L.name + ' 복사' });
  for (const r of doc.cels) r.splice(i + 1, 0, r[i]);
  return i + 1;
}
// 레이어 i를 바로 아래 레이어(i-1)에 합침 (불투명도 반영)
export function mergeDown(doc, i) {
  if (i < 1) return false;
  const top = doc.layers[i];
  for (const r of doc.cels) {
    const a = r[i - 1], b = r[i];
    if (!top.hidden && top.opacity > 0 && b) {
      const out = new Uint32Array(doc.w * doc.h);
      const ta = top.opacity / 100;
      for (let k = 0; k < out.length; k++) {
        const vb = b[k], va = a ? a[k] : 0;
        if (!vb) { out[k] = va; continue; }
        // 칸은 불투명한 색만 있으므로, 반투명 레이어는 아래 색과 섞고 아래가 비면 그대로 둔다
        out[k] = va && ta < 1 ? mix(va, vb, ta) : vb;
      }
      r[i - 1] = out;
    }
    r.splice(i, 1);
  }
  doc.layers.splice(i, 1);
  return true;
}
function mix(a, b, t) {
  const r = ((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t;
  const g = ((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t;
  const bl = (a & 255) * (1 - t) + (b & 255) * t;
  return OPAQUE | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
}

export function addFrame(doc, at, copyFrom = -1) {
  const row = copyFrom >= 0 ? doc.cels[copyFrom].slice() : doc.layers.map(() => null);
  doc.cels.splice(at, 0, row);
  doc.frames.splice(at, 0, copyFrom >= 0 ? { ...doc.frames[copyFrom] } : { k: 1 });
  return at;
}
export function removeFrame(doc, i) {
  if (doc.frames.length < 2) return false;
  doc.frames.splice(i, 1); doc.cels.splice(i, 1);
  return true;
}
export function moveFrame(doc, i, j) {
  if (j < 0 || j >= doc.frames.length || i === j) return false;
  const [f] = doc.frames.splice(i, 1); doc.frames.splice(j, 0, f);
  const [c] = doc.cels.splice(i, 1); doc.cels.splice(j, 0, c);
  return true;
}

// 캔버스 크기 바꾸기. ax, ay: 0 왼쪽/위, 0.5 가운데, 1 오른쪽/아래 고정
export function resizeCanvas(doc, w, h, ax = 0.5, ay = 0.5) {
  w = clampSize(w); h = clampSize(h);
  const dx = Math.round((w - doc.w) * ax), dy = Math.round((h - doc.h) * ay);
  const ow = doc.w, oh = doc.h;
  const map = new Map();
  doc.cels = doc.cels.map((r) => r.map((c) => {
    if (!c) return null;
    if (map.has(c)) return map.get(c);
    const out = new Uint32Array(w * h);
    let any = false;
    for (let y = 0; y < oh; y++) {
      const ny = y + dy; if (ny < 0 || ny >= h) continue;
      for (let x = 0; x < ow; x++) {
        const nx = x + dx; if (nx < 0 || nx >= w) continue;
        const v = c[y * ow + x]; if (v) { out[ny * w + nx] = v; any = true; }
      }
    }
    const res = any ? out : null;
    map.set(c, res);
    return res;
  }));
  doc.w = w; doc.h = h;
}

// 그림 전체를 늘이기/줄이기 (가까운 칸)
export function scaleImage(doc, w, h) {
  w = clampSize(w); h = clampSize(h);
  const ow = doc.w, oh = doc.h, map = new Map();
  doc.cels = doc.cels.map((r) => r.map((c) => {
    if (!c) return null;
    if (map.has(c)) return map.get(c);
    const out = new Uint32Array(w * h);
    for (let y = 0; y < h; y++) {
      const sy = Math.min(oh - 1, Math.floor((y + 0.5) * oh / h));
      for (let x = 0; x < w; x++) out[y * w + x] = c[sy * ow + Math.min(ow - 1, Math.floor((x + 0.5) * ow / w))];
    }
    map.set(c, out);
    return out;
  }));
  doc.w = w; doc.h = h;
}

// 프레임 하나를 RGBA 바이트로 합성 (레이어 불투명도 반영). 결과: Uint8ClampedArray(w*h*4)
export function composite(doc, f, opt = {}) {
  const n = doc.w * doc.h, out = opt.out || new Uint8ClampedArray(n * 4);
  out.fill(0);
  const L = doc.layers, row = doc.cels[f];
  for (let l = 0; l < L.length; l++) {
    const lay = L[l];
    if (lay.hidden && !opt.all) continue;
    let c = row[l];
    if (opt.override && opt.override.l === l) c = opt.override.cel;
    if (!c) continue;
    const a = lay.opacity / 100;
    if (a <= 0) continue;
    for (let i = 0, j = 0; i < n; i++, j += 4) {
      const v = c[i]; if (!v) continue;
      const r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255;
      if (a >= 1) { out[j] = r; out[j + 1] = g; out[j + 2] = b; out[j + 3] = 255; continue; }
      const da = out[j + 3] / 255, oa = a + da * (1 - a);
      out[j] = (r * a + out[j] * da * (1 - a)) / oa;
      out[j + 1] = (g * a + out[j + 1] * da * (1 - a)) / oa;
      out[j + 2] = (b * a + out[j + 2] * da * (1 - a)) / oa;
      out[j + 3] = oa * 255;
    }
  }
  return out;
}

// 프레임 보이는 시간(ms)
export const frameMs = (doc, f) => Math.round(1000 / doc.fps) * (doc.frames[f].k || 1);

// 쓰인 색 모으기
export function usedColors(doc) {
  const s = new Set();
  for (const r of doc.cels) for (const c of r) if (c) for (let i = 0; i < c.length; i++) if (c[i]) s.add(c[i]);
  return [...s];
}
