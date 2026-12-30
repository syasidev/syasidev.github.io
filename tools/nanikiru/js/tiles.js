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
function sou(n) {
  if (n === 1) {
    // 작은 새
    return `<ellipse cx="15" cy="22" rx="7" ry="8" fill="${GREEN}"/><circle cx="15" cy="12" r="4.5" fill="${GREEN}"/><path d="M19 11 l5 1.5 -5 1.5z" fill="${RED}"/><circle cx="16.5" cy="11" r="1.1" fill="#fff"/><path d="M10 28 l-4 7 M20 28 l4 7 M15 29 v7" stroke="${RED}" stroke-width="2" stroke-linecap="round"/>`;
  }
  const h = n <= 4 ? 13 : n <= 6 ? 10 : 8;
  return PIPS[n].map(([x, y], i) => {
    const c = (n === 5 && i === 2) || (n === 9 && i % 3 === 1) || (n === 7 && i === 0) ? RED : GREEN;
    return `<rect x="${x - 1.9}" y="${y - h / 2}" width="3.8" height="${h}" rx="1.9" fill="${c}"/><rect x="${x - 2.4}" y="${y - 0.7}" width="4.8" height="1.4" fill="#fff" opacity=".7"/>`;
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
