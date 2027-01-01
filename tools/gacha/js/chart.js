// 선 그래프 (SVG를 직접 그림). 누르거나 마우스를 올리면 그 자리의 값을 보여 줌
// lineChart(el, { series: [{ color, label, ys }], dx (x 한 칸의 크기), xMax, yMax, yFmt, xFmt, xLabel, budget: { x, label }, step (계단 모양) })
const NS = 'http://www.w3.org/2000/svg';

function niceStep(max, n) {
  const raw = max / n, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
}

export function lineChart(el, o) {
  const W = Math.max(280, el.clientWidth || 600), H = W < 520 ? 220 : 270;
  const L = 44, R = 12, T = 12, B = 30, pw = W - L - R, ph = H - T - B;
  const dx = o.dx || 1, xMax = Math.max(dx, o.xMax), yMax = o.yMax || 1;
  const X = (x) => L + (x / xMax) * pw, Y = (y) => T + ph - (Math.min(y, yMax) / yMax) * ph;
  const yFmt = o.yFmt || ((v) => Math.round(v * 100) + '%');
  const xFmt = o.xFmt || ((v) => String(Math.round(v)));
  let h = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${o.aria || '그래프'}">`;
  // 눈금
  const ys = niceStep(yMax, 4);
  for (let v = 0; v <= yMax + 1e-12; v += ys) h += `<line class="${v ? 'grid' : 'ax'}" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="tk" x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${yFmt(v)}</text>`;
  const xs = Math.max(dx, niceStep(xMax, W < 520 ? 4 : 7));
  for (let v = 0; v <= xMax + 1e-9; v += xs) h += `<line class="${v ? 'grid' : 'ax'}" x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${T + ph}"/><text class="tk" x="${X(v)}" y="${H - 10}" text-anchor="middle">${xFmt(v)}</text>`;
  if (o.xLabel) h += `<text class="tk" x="${W - R - 2}" y="${T + ph - 6}" text-anchor="end" opacity=".8">${o.xLabel}</text>`;
  // 가진 재화 선
  if (o.budget && o.budget.x > 0 && o.budget.x <= xMax) {
    const bx = X(o.budget.x);
    h += `<line class="budget" x1="${bx}" x2="${bx}" y1="${T}" y2="${T + ph}"/><text class="budget-t" x="${bx + 4}" y="${T + 11}">${o.budget.label}</text>`;
  }
  // 선
  const n = Math.floor(xMax / dx);
  const every = Math.max(1, Math.ceil(n / (pw * 1.5)));
  for (const s of o.series) {
    let d = '', prev = null;
    for (let i = 0; i <= n && i < s.ys.length; i += every) {
      const x = X(i * dx), y = Y(s.ys[i]);
      if (!d) d = `M${x.toFixed(1)},${y.toFixed(1)}`;
      else if (o.step && every === 1) d += `H${x.toFixed(1)}V${y.toFixed(1)}`;
      else d += `L${x.toFixed(1)},${y.toFixed(1)}`;
      prev = y;
    }
    if (o.fill && o.series.length === 1 && d) h += `<path d="${d}V${T + ph}H${L}Z" fill="${s.color}" opacity=".15"/>`;
    h += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.2" stroke-linejoin="round"/>`;
  }
  h += `<line class="cross" x1="0" x2="0" y1="${T}" y2="${T + ph}" visibility="hidden"/>`;
  h += `<rect x="${L}" y="${T}" width="${pw}" height="${ph}" fill="transparent"/></svg><div class="tip" hidden></div>`;
  el.innerHTML = h;
  const svg = el.querySelector('svg'), cross = svg.querySelector('.cross'), tip = el.querySelector('.tip');
  const show = (e) => {
    const r = svg.getBoundingClientRect();
    const px = (e.clientX - r.left) * (W / r.width);
    if (px < L - 4 || px > W - R + 4) return hide();
    const i = Math.max(0, Math.min(n, Math.round(((px - L) / pw) * xMax / dx)));
    const cx = X(i * dx);
    cross.setAttribute('x1', cx); cross.setAttribute('x2', cx); cross.setAttribute('visibility', 'visible');
    tip.innerHTML = `<b>${(o.tipX || xFmt)(i * dx)}</b>` + o.series.map((s) => `<div><i style="background:${s.color}"></i>${s.label ? s.label + ' ' : ''}${(o.tipY || yFmt)(s.ys[Math.min(i, s.ys.length - 1)] || 0)}</div>`).join('');
    tip.hidden = false;
    const left = (cx / W) * r.width;
    tip.style.left = left > r.width / 2 ? '' : left + 10 + 'px';
    tip.style.right = left > r.width / 2 ? r.width - left + 10 + 'px' : '';
  };
  const hide = () => { cross.setAttribute('visibility', 'hidden'); tip.hidden = true; };
  svg.addEventListener('pointermove', show);
  svg.addEventListener('pointerdown', show);
  svg.addEventListener('pointerleave', hide);
}
