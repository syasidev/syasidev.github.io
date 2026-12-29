// 코코의 방탈출 추리: 퍼즐에 쓰는 그림 (밀기·지도·돌리기·좌표 퍼즐). picture(id, w, h) → 캔버스
const ART = {};
export function addArt(o) { Object.assign(ART, o); }
export function picture(id, w, h = w) {
  const c = typeof OffscreenCanvas !== 'undefined' && false ? new OffscreenCanvas(w, h) : document.createElement('canvas');
  const d = Math.min(2, (typeof devicePixelRatio !== 'undefined' && devicePixelRatio) || 1);
  c.width = Math.round(w * d); c.height = Math.round(h * d);
  const x = c.getContext('2d'); x.scale(d, d);
  const f = ART[id]; if (f) f(x, w, h); else { x.fillStyle = '#888'; x.fillRect(0, 0, w, h); }
  // drawImage는 캔버스 픽셀 크기를 쓰므로 논리 크기로 맞춘 사본을 돌려준다
  if (d === 1) return c;
  const o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(c, 0, 0, w, h); return o;
}
