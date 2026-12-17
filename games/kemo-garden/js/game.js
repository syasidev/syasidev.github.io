// 토토의 정원: 꽃 표, 자라기(실제 시각 기준, 꺼 둔 동안에도), 수확, 교배, 강화 (노드에서도 돌아감)
// 꽃: t = 자라는 시간(초), seed = 씨앗 값(기본 꽃만), sell = 팔 값, shape = 그림 모양
export const FLOWERS = [
  { id: 'daisy', name: '데이지', t: 60, seed: 3, sell: 5, col: '#ffffff', mid: '#ffd23f', shape: 'round' },
  { id: 'tulip', name: '튤립', t: 300, seed: 8, sell: 20, col: '#ff5d7a', mid: '#ffb0c0', shape: 'cup' },
  { id: 'sunflower', name: '해바라기', t: 900, seed: 20, sell: 60, col: '#ffc928', mid: '#7a4a1a', shape: 'sun' },
  { id: 'rose', name: '장미', t: 2700, seed: 60, sell: 200, col: '#e0304a', mid: '#a01830', shape: 'rose' },
  { id: 'hydrangea', name: '수국', t: 7200, seed: 150, sell: 540, col: '#8aa8ff', mid: '#c0a0ff', shape: 'cluster' },
  { id: 'lavender', name: '라벤더', t: 14400, seed: 300, sell: 1100, col: '#a07ae0', mid: '#7a5ac0', shape: 'spike' },
  // 교배로만 얻는 꽃
  { id: 'cosmos', name: '코스모스', t: 600, sell: 40, col: '#ff9fd0', mid: '#ffd23f', shape: 'round', from: ['daisy', 'tulip'] },
  { id: 'narcissus', name: '수선화', t: 1800, sell: 140, col: '#fff3a0', mid: '#ff9a3a', shape: 'sun', from: ['tulip', 'sunflower'] },
  { id: 'cherry', name: '벚꽃', t: 3600, sell: 300, col: '#ffd0e0', mid: '#ff7aa0', shape: 'round', from: ['rose', 'daisy'] },
  { id: 'camellia', name: '동백', t: 5400, sell: 450, col: '#ff3a5a', mid: '#ffd23f', shape: 'rose', from: ['rose', 'tulip'] },
  { id: 'starflower', name: '별사탕꽃', t: 10800, sell: 1000, col: '#ffe36a', mid: '#ff9fc0', shape: 'star', from: ['cosmos', 'narcissus'] },
  { id: 'lily', name: '백합', t: 10800, sell: 1100, col: '#fff8f0', mid: '#ffb070', shape: 'cup', from: ['hydrangea', 'rose'] },
  { id: 'bellflower', name: '은방울꽃', t: 14400, sell: 1500, col: '#f0f8ff', mid: '#9ad49a', shape: 'cluster', from: ['lavender', 'daisy'] },
  { id: 'moonflower', name: '달빛꽃', t: 21600, sell: 2300, col: '#bfe6ff', mid: '#fff3a0', shape: 'star', from: ['lavender', 'sunflower'] },
  { id: 'carrot', name: '당근꽃', t: 28800, sell: 3500, col: '#ff9a3a', mid: '#5aa86a', shape: 'carrot', from: ['cherry', 'lavender'] },
  { id: 'rainbow', name: '무지개꽃', t: 43200, sell: 7000, col: 'rainbow', mid: '#ffffff', shape: 'rainbow', from: ['starflower', 'moonflower'] }
];
export const F = Object.fromEntries(FLOWERS.map((f) => [f.id, f]));
export const BASE = FLOWERS.filter((f) => !f.from);
export const START_PLOTS = 6, MAX_PLOTS = 16, WATER_CUT = 0.25;
export const UPGRADES = [
  { id: 'speed', name: '좋은 흙', desc: '꽃이 12% 빨리 자라요', max: 8, base: 300, mul: 3.2 },
  { id: 'price', name: '예쁜 포장', desc: '꽃값이 15% 올라요', max: 10, base: 400, mul: 3 },
  { id: 'luck', name: '꿀벌 친구', desc: '새 씨앗이 나올 확률이 올라요', max: 5, base: 600, mul: 3.2 },
  { id: 'plot', name: '밭 늘리기', desc: '꽃밭이 한 칸 늘어요', max: MAX_PLOTS - START_PLOTS, base: 100, mul: 1.9 }
];
export const upCost = (u, lv) => Math.round(u.base * Math.pow(u.mul, lv));
export const growTime = (f, s) => Math.round(F[f].t * Math.pow(0.88, s.up.speed || 0));
export const sellPrice = (f, s) => Math.round(F[f].sell * (1 + 0.15 * (s.up.price || 0)));
export const crossChance = (s) => 0.35 + 0.09 * (s.up.luck || 0);
export const plotCount = (s) => START_PLOTS + (s.up.plot || 0);
export const cols = (n) => n <= 9 ? 3 : 4;

export function newSave(now) {
  return { coins: 20, plots: new Array(START_PLOTS).fill(null), seeds: {}, dex: {}, up: {}, sel: 'daisy', last: now, earned: 0 };
}
// 씨앗 가게에 나오는 기본 꽃: 앞 꽃을 한 번 피우면 다음 꽃이 열림
export const seedOpen = (s, id) => { const i = BASE.findIndex((f) => f.id === id); return i === 0 || !!s.dex[BASE[i - 1].id]; };
export const progress = (p, now) => p ? Math.min(1, (now - p.t0) / (p.dur * 1000)) : 0;
export const left = (p, now) => p ? Math.max(0, p.t0 + p.dur * 1000 - now) / 1000 : 0;

export function plant(s, i, id, now) {
  if (s.plots[i]) return false;
  const f = F[id];
  if (f.from) { if (!(s.seeds[id] > 0)) return false; s.seeds[id]--; if (!s.seeds[id]) delete s.seeds[id]; }
  else { if (!seedOpen(s, id) || s.coins < f.seed) return false; s.coins -= f.seed; }
  s.plots[i] = { f: id, t0: now, dur: growTime(id, s), w: 0 };
  return true;
}
export function water(s, i, now) {
  const p = s.plots[i];
  if (!p || p.w || progress(p, now) >= 1) return false;
  p.w = 1; p.t0 -= Math.round(p.dur * 1000 * WATER_CUT);
  return true;
}
const neighbors = (s, i) => { const n = s.plots.length, c = cols(n), x = i % c, out = []; if (x > 0) out.push(i - 1); if (x < c - 1 && i + 1 < n) out.push(i + 1); if (i - c >= 0) out.push(i - c); if (i + c < n) out.push(i + c); return out; };
export function recipeFor(a, b) { return FLOWERS.find((f) => f.from && ((f.from[0] === a && f.from[1] === b) || (f.from[0] === b && f.from[1] === a))); }
// 수확: 돈, 도감, 옆에 핀 꽃과 짝이 맞으면 새 씨앗
export function harvest(s, i, now, rnd = Math.random) {
  const p = s.plots[i];
  if (!p || progress(p, now) < 1) return null;
  const gain = sellPrice(p.f, s), first = !s.dex[p.f];
  s.coins += gain; s.earned = (s.earned || 0) + gain;
  s.dex[p.f] = (s.dex[p.f] || 0) + 1;
  let seed = null;
  for (const j of neighbors(s, i)) {
    const q = s.plots[j];
    if (!q || progress(q, now) < 1) continue;
    const r = recipeFor(p.f, q.f);
    if (r && rnd() < crossChance(s)) { seed = r.id; s.seeds[r.id] = (s.seeds[r.id] || 0) + 1; break; }
  }
  s.plots[i] = null;
  return { f: p.f, gain, first, seed };
}
export function buyUp(s, id) {
  const u = UPGRADES.find((x) => x.id === id), lv = s.up[id] || 0;
  if (lv >= u.max) return false;
  const c = upCost(u, lv);
  if (s.coins < c) return false;
  s.coins -= c; s.up[id] = lv + 1;
  if (id === 'plot') s.plots.push(null);
  return true;
}
// 꺼 둔 사이 핀 꽃 수
export function bloomedSince(s, since, now) { return s.plots.filter((p) => p && p.t0 + p.dur * 1000 > since && p.t0 + p.dur * 1000 <= now).length; }
export const dexCount = (s) => Object.keys(s.dex).length;
export function fmtTime(sec) {
  sec = Math.ceil(sec);
  if (sec < 60) return sec + '초';
  if (sec < 3600) return Math.floor(sec / 60) + '분' + (sec % 60 ? ' ' + (sec % 60) + '초' : '');
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  return h + '시간' + (m ? ' ' + m + '분' : '');
}
