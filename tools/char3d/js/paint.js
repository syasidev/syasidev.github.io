// 그림 섞기: 회색 음영 그림에 색·무늬·글자를 입혀 캔버스로
import { pixels } from './kit.js';
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// 무늬 한 칸: 흰 곳이 둘째 색
const tiles = {};
function tile(kind) {
  if (tiles[kind]) return tiles[kind]; const S = 256, cv = canvas(S), x = cv.getContext('2d'), h = S / 2; x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.fillStyle = '#fff';
  const two = (f) => { for (const [cx, cy] of [[0.25, 0.25], [0.75, 0.75]]) f(cx * S, cy * S); };
  if (kind === 'stripe') { x.fillRect(0, 0, S, S * 0.2); x.fillRect(0, h, S, S * 0.2); }
  if (kind === 'vline') for (let i = 0; i < 4; i++) x.fillRect((i * S) / 4, 0, S * 0.07, S);
  if (kind === 'check') { x.globalAlpha = 0.45; x.fillRect(0, 0, S, S * 0.36); x.fillRect(0, 0, S * 0.36, S); x.globalAlpha = 0.9; x.fillRect(0, S * 0.66, S, S * 0.045); x.fillRect(S * 0.66, 0, S * 0.045, S); x.globalAlpha = 1; }
  if (kind === 'dot') two((cx, cy) => { x.beginPath(); x.arc(cx, cy, S * 0.11, 0, 7); x.fill(); });
  if (kind === 'star') two((cx, cy) => { x.beginPath(); for (let i = 0; i < 10; i++) { const t = (i * Math.PI) / 5 - Math.PI / 2, r = S * (i % 2 ? 0.062 : 0.145); x.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r); } x.fill(); });
  if (kind === 'heart') two((cx, cy) => { const r = S * 0.13; x.beginPath(); x.moveTo(cx, cy + r); x.bezierCurveTo(cx - r * 1.9, cy - r * 0.2, cx - r * 0.9, cy - r * 1.4, cx, cy - r * 0.45); x.bezierCurveTo(cx + r * 0.9, cy - r * 1.4, cx + r * 1.9, cy - r * 0.2, cx, cy + r); x.fill(); });
  if (kind === 'camo') for (let i = 0; i < 15; i++) { x.fillStyle = ['#fff', '#888', '#555'][i % 3]; const cx = (Math.abs(Math.sin(i * 91.7 + 1) * 437.5) % 1) * S, cy = ((i + 0.5) / 15) * S; for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { x.beginPath(); x.ellipse(cx + dx, cy + dy, S * (0.08 + (i % 4) * 0.018), S * (0.05 + (i % 3) * 0.014), i, 0, 7); x.ellipse(cx + dx + S * 0.07, cy + dy + S * 0.03, S * 0.06, S * 0.05, 0, 0, 7); x.fill(); } }
  return (tiles[kind] = x.getImageData(0, 0, S, S).data);
}
const hueRot = (d, deg) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), m = [0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283, 0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072]; for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; d[i] = m[0] * r + m[1] * g + m[2] * b; d[i + 1] = m[3] * r + m[4] * g + m[5] * b; d[i + 2] = m[6] * r + m[7] * g + m[8] * b; } };

// 옷감: o = {tex, zone, cols:[첫째, 둘째, 셋째], pat, tile:[가로 칸, 세로 칸], text, at:[u, v, 너비], hue, cut:[[u0,v0,u1,v1]...]}
export function cloth(cv, src, zone, o) {
  const W = src.width, H = src.height; cv.width = W; cv.height = H; const x = cv.getContext('2d', { willReadFrequently: true }), im = new ImageData(new Uint8ClampedArray(src.data), W, H), d = im.data;
  if (o.cols) {
    const [a, b, c, c4] = o.cols.map(rgb), T = o.pat && o.pat !== 'plain' ? tile(o.pat) : null, tx = T ? (256 * o.tile[0]) / W : 0, ty = T ? (256 * o.tile[1]) / H : 0, z = zone && zone.data, zw = zone && zone.width, kx = zone ? zone.width / W : 0, ky = zone ? zone.height / H : 0;
    let tc = null; if (o.text) { const q = canvas(W, H), y = q.getContext('2d', { willReadFrequently: true }); text(y, o.text, o.at[0] * W, o.at[1] * H, o.at[2] * W, o.at[3]); tc = y.getImageData(0, 0, W, H).data; }
    for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i += 4) {
      let g = d[i] / 255; if (o.soft) g += (0.93 - g) * o.soft; let r = a[0], e = a[1], f = a[2], m = 0;
      if (T) m = T[(((j * ty) & 255) * 256 + ((k * tx) & 255)) * 4] / 255; if (tc && tc[i + 3]) m = Math.max(m, tc[i + 3] / 255);
      if (m) { r += (b[0] - r) * m; e += (b[1] - e) * m; f += (b[2] - f) * m; }
      if (z) { const q = (((j * ky) | 0) * zw + ((k * kx) | 0)) * 4, p = z[q] / 255, s = z[q + 1] / 255; if (p) { r += (b[0] - r) * p; e += (b[1] - e) * p; f += (b[2] - f) * p; } if (s) { r += (c[0] - r) * s; e += (c[1] - e) * s; f += (c[2] - f) * s; } const w = c4 ? z[q + 2] / 255 : 0; if (w) { r += (c4[0] - r) * w; e += (c4[1] - e) * w; f += (c4[2] - f) * w; } }
      // 어두운 음영은 조금 진한 색으로
      const u = g * (0.82 + 0.18 * g) * 1.03; d[i] = r * u; d[i + 1] = e * u; d[i + 2] = f * (u * 0.97 + 0.03 * g);
    }
  }
  if (o.hue) hueRot(d, o.hue);
  x.putImageData(im, 0, 0); for (const [a, b, c, e] of o.cut || []) x.clearRect(a * W, b * H, (c - a) * W, (e - b) * H);
  return cv;
}
function text(x, s, cx, cy, w, rot) { let fs = w * 0.62; const font = () => (x.font = `900 ${fs}px "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`); font(); const m = x.measureText(s).width; if (m * 1.45 > w) { fs *= w / m / 1.45; font(); } x.save(); x.translate(cx, cy); if (rot) x.rotate(rot); x.scale(1.45, 1); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(s, 0, 0); x.restore(); }

// 몸: 살갗 + 민무늬 나시·반바지 + 양말. sock = 다리에서 양말이 시작하는 세로 자리(1이면 없음)
const SOCK = { none: 9, ankle: 0.965, mid: 0.9, knee: 0.765, thigh: 0.655, tights: 0 };
export function bodyTex(cv, src, zone, c) {
  if (c.wear.set === 'job' && c.wear.job === 'swim') c = { ...c, wear: { ...c.wear, sock: 'none' } }; // 슬리퍼에는 양말을 신지 않는다
  const W = src.width, H = src.height; cv.width = W; cv.height = H; const x = cv.getContext('2d'), im = x.createImageData(W, H), d = im.data, s = src.data, z = zone.data, zw = zone.width, k = zw / W, sk = rgb(c.body.skin).map((v) => v / 0.9), un = rgb(c.wear.set === 'job' ? c.wear.jnC : /^(blouse|dress|poly|tank)/.test(c.wear.top) ? c.wear.topC : { rose: '#f4dcc4', folk: '#fbf3dc' }[c.wear.top] || '#3a3648').map((v) => v / 0.9), so = rgb(c.wear.sockC).map((v) => v / 0.9), s2 = rgb(c.wear.sockC2).map((v) => v / 0.9), y0 = SOCK[c.wear.sock], T = c.wear.sockP !== 'plain' && c.wear.sock !== 'none' ? tile(c.wear.sockP) : null, tights = c.wear.sock === 'tights', hr = c.hair.b === 'none' ? null : rgb(mix(c.hair.c, '#2a1838', 0.28));
  for (let j = 0, i = 0; j < H; j++) for (let q = 0; q < W; q++, i += 4) {
    const u = q / W, v = j / H; if (hr && v > 0.785 && u > 0.375 && u < 0.625) { d[i] = hr[0]; d[i + 1] = hr[1]; d[i + 2] = hr[2]; d[i + 3] = 255; continue; } const zi = (((j * k) | 0) * zw + ((q * k) | 0)) * 4, leg = v > 0.528 && (u < 0.2373 || u > 0.7625); let f = (z[zi + 1] / 255) * (y0 < 9 ? 1 : 0), b = z[zi] / 255; if (leg && v >= y0 - 0.0005) f = 1; if (tights && b > 0 && v > 0.3) f = Math.max(f, b);
    for (let e = 0; e < 3; e++) { let t = s[i + e] / 255, m = sk[e] + (un[e] - sk[e]) * b; if (f) { let g = so[e]; if (T) g += (s2[e] - g) * (T[((((v * 256 * 9) | 0) & 255) * 256 + (((u * 256 * 9) | 0) & 255)) * 4] / 255); if (!tights && leg && v < y0 + 0.012) g *= 0.88; m += (g - m) * f; t += (0.9 * (0.75 + 0.25 * t) - t) * f * 0.5; } d[i + e] = t * m; } d[i + 3] = 255;
  }
  x.putImageData(im, 0, 0); return cv;
}
// 얼굴 살갗: 볼 터치·주근깨
export function faceTex(cv, img, c, male, scalp) {
  const S = cv.width, x = cv.getContext('2d'), sk = rgb(c.body.skin); x.globalCompositeOperation = 'source-over'; x.drawImage(img, 0, 0, S, S); const im = x.getImageData(0, 0, S, S), d = im.data; for (let i = 0; i < d.length; i += 4) for (let e = 0; e < 3; e++) d[i + e] = (d[i + e] / 255 / 0.9) * sk[e]; x.putImageData(im, 0, 0);
  const f = c.face; if (f.blush > 0.01) for (const q of [0.285, 0.715]) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); const [r, a, b] = rgb(f.blushC); g.addColorStop(0, `rgba(${r},${a},${b},${0.62 * f.blush})`); g.addColorStop(0.45, `rgba(${r},${a},${b},${0.4 * f.blush})`); g.addColorStop(1, `rgba(${r},${a},${b},0)`); x.save(); x.translate(q * S, (male ? 0.655 : 0.665) * S); x.scale(S * 0.105, S * 0.07); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); }
  if (f.frec > 0.01) { x.fillStyle = mix(c.body.skin, '#7a3a1a', 0.55); x.globalAlpha = 0.6 * f.frec; for (let i = 0; i < 26; i++) { const a = Math.abs(Math.sin(i * 12.9) * 437.5) % 1, b = Math.abs(Math.sin(i * 78.2 + 2) * 437.5) % 1, u = (i % 2 ? 0.3 : 0.7) + (a - 0.5) * 0.16; x.beginPath(); x.arc(u * S, (0.64 + (b - 0.5) * 0.05) * S, S * (0.0022 + a * 0.0016), 0, 7); x.fill(); } x.globalAlpha = 1; }
  if (scalp) { const h = mix(c.hair.c, '#2a1838', 0.28), q = canvas(512), y = q.getContext('2d', { willReadFrequently: true }); y.drawImage(scalp, 0, 0, 512, 512); const m = y.getImageData(0, 0, 512, 512), e = m.data, k = rgb(h); for (let i = 0; i < e.length; i += 4) { e[i + 3] = e[i]; e[i] = k[0]; e[i + 1] = k[1]; e[i + 2] = k[2]; } y.putImageData(m, 0, 0); x.drawImage(q, 0, 0, S, S); }
  return cv;
}
// 눈동자: 밝기 → 진한 색·고른 색·밝은 색
export function irisTex(cv, src, left, right) {
  const W = src.width, H = src.height; cv.width = W; cv.height = H; const x = cv.getContext('2d'), im = new ImageData(new Uint8ClampedArray(src.data), W, H), d = im.data, ramp = (h) => [rgb(mix(h, '#150a28', 0.82)), rgb(mix(h, '#180c30', 0.3)), rgb(h), rgb(mix(h, '#ffffff', 0.62))], L = ramp(left), R = ramp(right);
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i += 4) { if (!d[i + 3]) continue; const r = k < W / 2 ? R : L, t = (d[i] / 255) * 3, a = Math.min(2, t | 0), f = t - a; for (let e = 0; e < 3; e++) d[i + e] = r[a][e] + (r[a + 1][e] - r[a][e]) * f; }
  x.putImageData(im, 0, 0); return cv;
}
export { pixels };
