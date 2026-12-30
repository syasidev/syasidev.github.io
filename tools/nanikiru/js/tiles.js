// 마작 패 그림 (SVG 글자열). 크기는 CSS로 정함.
const KAN = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
const WIND = ['東', '南', '西', '北'];
const PIPS = {
  1: [[15, 20]],
  2: [[15, 11], [15, 29]],
  3: [[8, 9], [15, 20], [22, 31]],
  4: [[9, 11], [21, 11], [9, 29], [21, 29]],
  5: [[8, 9], [22, 9], [15, 20], [8, 31], [22, 31]],
  6: [[9, 8], [21, 8], [9, 21], [21, 21], [9, 32], [21, 32]],
  7: [[7, 6], [15, 9], [23, 12], [9, 23], [21, 23], [9, 33], [21, 33]],
  8: [[9, 6], [21, 6], [9, 15], [21, 15], [9, 25], [21, 25], [9, 34], [21, 34]],
  9: [[7, 8], [15, 8], [23, 8], [7, 20], [15, 20], [23, 20], [7, 32], [15, 32], [23, 32]],
};
const RED = '#d8344a', BLUE = '#2a5cc4', GREEN = '#1f8f4e', INK = '#1d1a2b';

function pin(n) {
  if (n === 1) return `<circle cx="15" cy="20" r="9.5" fill="none" stroke="${BLUE}" stroke-width="2.2"/><circle cx="15" cy="20" r="5.5" fill="${RED}"/><circle cx="15" cy="20" r="2" fill="#fff"/>`;
  const r = n <= 4 ? 5 : n <= 6 ? 4.4 : 3.8;
  return PIPS[n].map(([x, y], i) => {
    const c = (n === 5 && i === 2) || (n === 9 && i % 3 === 1) || (n >= 7 && n <= 8 && i < (n === 7 ? 3 : 0)) ? RED : (n === 3 && i === 1) ? RED : i % 2 ? GREEN : BLUE;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * 0.38}" fill="#fff"/>`;
  }).join('');
}
// 삭수: 굵은 대나무 막대 (자리·길이는 장수마다 따로)
const SOU = {
  2: { h: 15, p: [[15, 11], [15, 29]] },
  3: { h: 15, p: [[15, 11], [8.5, 29], [21.5, 29]] },
  4: { h: 15, p: [[8.5, 11], [21.5, 11], [8.5, 29], [21.5, 29]] },
  5: { h: 15, p: [[6.5, 11], [23.5, 11], [15, 20], [6.5, 29], [23.5, 29]] },
  6: { h: 15, p: [[6.5, 11], [15, 11], [23.5, 11], [6.5, 29], [15, 29], [23.5, 29]] },
  7: { h: 10.5, p: [[15, 7.5], [6.5, 20.5], [15, 20.5], [23.5, 20.5], [6.5, 32.5], [15, 32.5], [23.5, 32.5]] },
  8: { h: 15, w: 4.6, p: [[5, 11], [11.7, 11], [18.3, 11], [25, 11], [5, 29], [11.7, 29], [18.3, 29], [25, 29]] },
  9: { h: 10.5, p: [[6.5, 8], [15, 8], [23.5, 8], [6.5, 20], [15, 20], [23.5, 20], [6.5, 32], [15, 32], [23.5, 32]] },
};
function stick(x, y, w, h, c) {
  const dark = c === RED ? '#8e1426' : '#0d4a26';
  return `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${w / 2.2}" fill="${c}" stroke="${dark}" stroke-width=".7"/>`
    + `<line x1="${x - w / 2 + .4}" y1="${y}" x2="${x + w / 2 - .4}" y2="${y}" stroke="${dark}" stroke-width="1"/>`
    + `<line x1="${x}" y1="${y - h / 2 + 1.6}" x2="${x}" y2="${y - 1.4}" stroke="#fff" stroke-width=".9" opacity=".55"/>`
    + `<line x1="${x}" y1="${y + 1.4}" x2="${x}" y2="${y + h / 2 - 1.6}" stroke="#fff" stroke-width=".9" opacity=".55"/>`;
}
function sou(n) {
  if (n === 1) {
    // 작은 새
    return `<ellipse cx="15" cy="22" rx="7.5" ry="8.5" fill="${GREEN}" stroke="#0d4a26" stroke-width=".7"/><circle cx="15" cy="11.5" r="5" fill="${GREEN}" stroke="#0d4a26" stroke-width=".7"/><path d="M19.5 10.5 l5.5 1.6 -5.5 1.6z" fill="${RED}"/><circle cx="16.6" cy="10.6" r="1.3" fill="#fff"/><path d="M10 28 l-4 7 M20 28 l4 7 M15 29 v7" stroke="${RED}" stroke-width="2.2" stroke-linecap="round"/>`;
  }
  const L = SOU[n], w = L.w || 5.6;
  return L.p.map(([x, y], i) => {
    const red = (n === 5 && i === 2) || (n === 7 && i === 0) || (n === 9 && i % 3 === 1);
    return stick(x, y, w, L.h, red ? RED : GREEN);
  }).join('');
}
function face(t) {
  const n = t % 9 + 1;
  if (t < 9) return `<text x="15" y="16" text-anchor="middle" font-size="13" font-weight="800" fill="${INK}">${KAN[n - 1]}</text><text x="15" y="34" text-anchor="middle" font-size="14" font-weight="800" fill="${RED}">萬</text>`;
  if (t < 18) return pin(n);
  if (t < 27) return sou(n);
  const h = t - 27;
  if (h < 4) return `<text x="15" y="27" text-anchor="middle" font-size="19" font-weight="800" fill="${INK}">${WIND[h]}</text>`;
  if (h === 4) return `<rect x="7" y="8" width="16" height="24" rx="2" fill="none" stroke="${BLUE}" stroke-width="2"/>`;
  if (h === 5) return `<text x="15" y="27" text-anchor="middle" font-size="19" font-weight="800" fill="${GREEN}">發</text>`;
  return `<text x="15" y="27" text-anchor="middle" font-size="19" font-weight="800" fill="${RED}">中</text>`;
}

export function tileSVG(t) {
  return `<svg viewBox="0 0 30 40" aria-hidden="true"><rect x=".6" y=".6" width="28.8" height="38.8" rx="4" fill="#fbf8f0" stroke="#c9c0a8"/>${face(t)}</svg>`;
}
