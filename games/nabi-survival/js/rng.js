// 시드가 있는 난수. 같은 시드면 같은 장소가 다시 만들어진다 (세이브 불러오기에 필요).
export function rng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.range = (lo, hi) => lo + f() * (hi - lo);
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.chance = (p) => f() < p;
  // {키: 가중치} 에서 하나 고르기
  f.weighted = (obj) => {
    let total = 0;
    for (const k in obj) total += Math.max(0, obj[k]);
    if (total <= 0) return null;
    let r = f() * total;
    for (const k in obj) { r -= Math.max(0, obj[k]); if (r < 0) return k; }
    return Object.keys(obj)[0];
  };
  f.shuffle = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    return arr;
  };
  return f;
}

export function newSeed() {
  return (Math.random() * 4294967296) >>> 0;
}
