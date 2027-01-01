// 날짜별 기록 선 그래프 (SVG). 한 그래프에 값 하나 (축 하나), 마우스·손가락을 대면 그날 값
const NS = 'http://www.w3.org/2000/svg';

/**
 * el: 그릴 곳, pts: [{ x: 'MM-DD' 글, y: 숫자, tip: 말풍선 글 }], fmt: 축 숫자 글
 */
export function lineChart(el, pts, { fmt = (v) => String(v), min = null, max = null, unit = '' } = {}) {
  const W = Math.round(Math.max(300, Math.min(700, el.clientWidth || 600))), H = W < 480 ? 180 : 200, L = 40, R = 12, T = 14, B = 26;
  if (!pts.length) { el.innerHTML = '<div class="empty">아직 기록이 없어요</div>'; return; }
  let lo = min != null ? min : Math.min(...pts.map((p) => p.y));
  let hi = max != null ? max : Math.max(...pts.map((p) => p.y));
  if (min == null) lo = Math.max(0, lo - (hi - lo) * 0.15 - 1);
  if (max == null) hi = hi + (hi - lo) * 0.15 + 1;
  const step = niceStep((hi - lo) / 4);
  lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
  const X = (i) => L + (pts.length === 1 ? (W - L - R) / 2 : i * (W - L - R) / (pts.length - 1));
  const Y = (v) => T + (1 - (v - lo) / (hi - lo || 1)) * (H - T - B);
  let g = '';
  for (let v = lo; v <= hi + 1e-9; v += step) {
    g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="ax" x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
  }
  const every = Math.max(1, Math.ceil(pts.length / 7));
  pts.forEach((p, i) => { if (i % every === 0 || i === pts.length - 1) g += `<text class="ax" x="${X(i)}" y="${H - 6}" text-anchor="middle">${p.x}</text>`; });
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
  const dots = pts.map((p, i) => `<circle class="dot" cx="${X(i)}" cy="${Y(p.y)}" r="4"/>`).join('');
  el.innerHTML = `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${unit} 그래프">${g}<path class="ln" d="${d}"/>${dots}<line class="cross" y1="${T}" y2="${H - B}" x1="-10" x2="-10"/><circle class="hov" r="6" cx="-10" cy="-10"/></svg><div class="tip" hidden></div></div>`;
  const svg = el.querySelector('svg'), tip = el.querySelector('.tip'), cross = svg.querySelector('.cross'), hov = svg.querySelector('.hov');
  const show = (ev) => {
    const r = svg.getBoundingClientRect();
    const x = (ev.clientX - r.left) / r.width * W;
    let best = 0;
    pts.forEach((p, i) => { if (Math.abs(X(i) - x) < Math.abs(X(best) - x)) best = i; });
    const p = pts[best];
    cross.setAttribute('x1', X(best)); cross.setAttribute('x2', X(best));
    hov.setAttribute('cx', X(best)); hov.setAttribute('cy', Y(p.y));
    tip.hidden = false;
    tip.innerHTML = p.tip;
    const px = X(best) / W * r.width;
    tip.style.left = Math.min(Math.max(px, 60), r.width - 60) + 'px';
    tip.style.top = Math.max(0, Y(p.y) / H * r.height - 8) + 'px';
  };
  svg.addEventListener('pointermove', show);
  svg.addEventListener('pointerdown', show);
  svg.addEventListener('pointerleave', () => { tip.hidden = true; cross.setAttribute('x1', -10); cross.setAttribute('x2', -10); hov.setAttribute('cx', -10); });
}

function niceStep(s) {
  const p = 10 ** Math.floor(Math.log10(s || 1));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= s) return m * p;
  return 10 * p;
}
