// 케모미미 별빛 달리기: 그림 (구역 배경, 땅, 장애물, 줍는 것, 도우미). 모두 코드로 그림.
import { rr } from '../../../assets/kemo/char.js';

export const LOOK = [
  { sky: ['#0f1433', '#2a2a62'], far: '#1d2550', mid: '#1a2145', top: '#5f9a78', fill: '#2a2347', edge: '#3f6a55', plat: '#8a6a4a', platTop: '#6fae84', pit: '#0b0a1c', acc: '#ffd27a' },
  { sky: ['#1b2458', '#4f4f96'], far: '#6a6ab0', mid: '#8585c8', top: '#f1efff', fill: '#bdb8ec', edge: '#9a94d8', plat: '#d8d4ff', platTop: '#ffffff', pit: '#12163a', acc: '#ff9fc0' },
  { sky: ['#24143e', '#5c2d6c'], far: '#3c2156', mid: '#52306a', top: '#ff9fc0', fill: '#9a4f80', edge: '#c86a9a', plat: '#f7d2e4', platTop: '#ff9fc0', pit: '#150a22', acc: '#ffd27a' },
  { sky: ['#0b1730', '#1c3a60'], far: '#16304f', mid: '#1f4068', top: '#bfe6ff', fill: '#4a70a2', edge: '#86b8e6', plat: '#9fd0f5', platTop: '#e6f6ff', pit: '#06101e', acc: '#8fc4f0' },
  { sky: ['#0a0d2c', '#1c2a6a'], far: '#1a2a64', mid: '#243a80', top: '#f0dca8', fill: '#8a7658', edge: '#c8b07a', plat: '#a8e4ff', platTop: '#e8faff', pit: '#1a3a8a', acc: '#ffd27a' },
  { sky: ['#100e28', '#2c1c4e'], far: '#2a2452', mid: '#3a2e66', top: '#b8a8f0', fill: '#3e3070', edge: '#8a7ad0', plat: '#c8b8ff', platTop: '#f0e8ff', pit: '#0a0818', acc: '#8ff0c8' }
];
export const BONUS_LOOK = { sky: ['#2b1f5e', '#c86a9a'], top: '#fff3c4', fill: '#ffd27a', edge: '#ffb84a', acc: '#fff' };

const hash = (i) => { let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
function circle(ctx, x, y, r, f) { ctx.fillStyle = f; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
export function star5(ctx, x, y, r, rot = 0, inner = 0.5) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * inner : r;
    ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2);
  }
  ctx.closePath();
}

// ───────── 배경 ─────────
// v: { W, H, gy(땅 화면 y), s(배율), cam(월드 x), t }
export function drawSky(ctx, z, v, bonus) {
  const L = bonus ? BONUS_LOOK : LOOK[z];
  const g = ctx.createLinearGradient(0, 0, 0, v.gy);
  g.addColorStop(0, L.sky[0]); g.addColorStop(1, L.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, v.W, v.H);
  // 별
  const n = 60;
  for (let i = 0; i < n; i++) {
    const sx = ((hash(i) * 1.7 * v.W - v.cam * v.s * 0.02) % (v.W + 20) + v.W + 20) % (v.W + 20) - 10;
    const sy = hash(i + 99) * v.gy * 0.8;
    const tw = 0.5 + 0.5 * Math.sin(v.t * 2 + i);
    ctx.globalAlpha = 0.35 + tw * 0.55;
    circle(ctx, sx, sy, (hash(i + 7) < 0.15 ? 1.8 : 1.1) * Math.max(0.7, v.s), '#fff8e6');
  }
  ctx.globalAlpha = 1;
  if (bonus) { drawBonusBack(ctx, v); return; }
  const s = v.s;
  switch (z) {
    case 0: { // 달빛 숲: 큰 달, 먼 나무, 반딧불
      moon(ctx, v.W * 0.78, v.gy - 300 * s, 44 * s, '#fff3c4');
      trees(ctx, v, 0.15, L.far, 120, 0.9);
      trees(ctx, v, 0.35, L.mid, 80, 1.25);
      for (let i = 0; i < 14; i++) {
        const fx = ((hash(i + 300) * v.W * 2 - v.cam * s * 0.5) % (v.W + 40) + v.W + 40) % (v.W + 40) - 20;
        const fy = v.gy - (40 + hash(i + 301) * 200 + Math.sin(v.t * 1.3 + i) * 12) * s;
        ctx.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(v.t * 2.2 + i * 1.7));
        circle(ctx, fx, fy, 2.2 * s + 1, '#d9ff8a');
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 1: { // 구름 다리: 무지개, 구름 겹
      ctx.save(); ctx.globalAlpha = 0.28;
      const cols = ['#ff7b8a', '#ffd27a', '#8ff0a0', '#8fc4f0', '#c89aff'];
      cols.forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = 9 * s; ctx.beginPath(); ctx.arc(v.W * 0.6 - v.cam * s * 0.01 % 40, v.gy + 60 * s, (330 - i * 9) * s, Math.PI, 0); ctx.stroke(); });
      ctx.restore();
      clouds(ctx, v, 0.12, 'rgba(160,160,220,.5)', 260, v.gy - 230 * s, 1.2);
      clouds(ctx, v, 0.3, 'rgba(200,200,245,.55)', 200, v.gy - 110 * s, 1);
      break;
    }
    case 2: { // 사탕 마을: 사탕 집, 막대사탕
      moon(ctx, v.W * 0.2, v.gy - 310 * s, 30 * s, '#ffe6f2');
      houses(ctx, v, 0.2, L.far, 0);
      houses(ctx, v, 0.4, L.mid, 1);
      break;
    }
    case 3: { // 얼음 동굴: 위에서 고드름, 수정
      ctx.fillStyle = L.far;
      const sp = 70 * s, off = (v.cam * s * 0.25) % sp;
      for (let x = -off - sp; x < v.W + sp; x += sp) {
        const i = Math.round((x + off) / sp + v.cam * s * 0.25 / sp);
        const h = (60 + hash(i) * 120) * s;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + sp * 0.5, h); ctx.lineTo(x + sp, 0); ctx.fill();
      }
      crystals(ctx, v, 0.35, L.mid);
      break;
    }
    case 4: { // 별 바다: 수평선, 달 그림자, 물결
      moon(ctx, v.W * 0.7, v.gy - 260 * s, 38 * s, '#fff3c4');
      const hy = v.gy - 90 * s;
      ctx.fillStyle = '#16245e'; ctx.fillRect(0, hy, v.W, v.gy - hy + 2);
      ctx.fillStyle = 'rgba(255,243,196,.5)';
      for (let i = 0; i < 8; i++) { const w = (60 - i * 6) * s; ctx.fillRect(v.W * 0.7 - w / 2 + Math.sin(v.t * 2 + i) * 6, hy + 6 + i * 9 * s, w, 2.5 * s); }
      ctx.strokeStyle = 'rgba(180,200,255,.25)'; ctx.lineWidth = 1.5;
      for (let j = 0; j < 4; j++) {
        ctx.beginPath();
        const yy = hy + (12 + j * 18) * s, off = (v.cam * s * (0.1 + j * 0.08)) % 40;
        for (let x = -off; x < v.W + 40; x += 40) { ctx.moveTo(x, yy); ctx.quadraticCurveTo(x + 10, yy - 4, x + 20, yy); }
        ctx.stroke();
      }
      break;
    }
    case 5: { // 오로라 언덕: 세로로 흔들리는 빛의 커튼
      const cols = ['143,240,200', '255,159,192', '143,196,240'];
      for (let k = 0; k < 3; k++) {
        const hh = (110 - k * 18) * s;
        const gr = ctx.createLinearGradient(0, 0, 0, hh);
        gr.addColorStop(0, `rgba(${cols[k]},0)`); gr.addColorStop(0.35, `rgba(${cols[k]},.28)`); gr.addColorStop(1, `rgba(${cols[k]},0)`);
        ctx.fillStyle = gr;
        const base = v.gy - (330 - k * 55) * s, step = 5;
        for (let x = 0; x <= v.W; x += step) {
          const wx = x + v.cam * s * 0.05;
          const y = base + Math.sin(wx * 0.008 + v.t * (0.4 + k * 0.15) + k * 2) * 34 * s + Math.sin(wx * 0.021 + k) * 14 * s;
          const a = 0.55 + 0.45 * Math.sin(wx * 0.05 + v.t * 1.5 + k);
          ctx.globalAlpha = a;
          ctx.save(); ctx.translate(x, y); ctx.fillRect(0, 0, step + 0.5, hh); ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
      hills(ctx, v, 0.15, L.far, 140);
      hills(ctx, v, 0.35, L.mid, 90);
      break;
    }
  }
}
function moon(ctx, x, y, r, c) {
  ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = r * 0.8;
  circle(ctx, x, y, r, c); ctx.restore();
  circle(ctx, x - r * 0.3, y - r * 0.2, r * 0.18, 'rgba(0,0,0,.06)');
  circle(ctx, x + r * 0.25, y + r * 0.3, r * 0.12, 'rgba(0,0,0,.06)');
}
function layerLoop(v, f, sp, fn) {
  const off = v.cam * v.s * f, w = sp * v.s;
  const i0 = Math.floor(off / w) - 1;
  for (let i = i0; i * w - off < v.W + w; i++) fn(i * w - off, i);
}
function trees(ctx, v, f, col, sp, sc) {
  ctx.fillStyle = col;
  layerLoop(v, f, sp, (x, i) => {
    const h = (90 + hash(i * 3 + Math.round(f * 100)) * 90) * v.s * sc, w = (36 + hash(i + 5) * 24) * v.s * sc;
    const by = v.gy + 4;
    if (hash(i * 7) < 0.5) { ctx.beginPath(); ctx.moveTo(x - w, by); ctx.lineTo(x, by - h); ctx.lineTo(x + w, by); ctx.fill(); }
    else { ctx.fillRect(x - 4 * v.s, by - h * 0.5, 8 * v.s, h * 0.5); circle(ctx, x, by - h * 0.62, w * 0.9, col); circle(ctx, x - w * 0.5, by - h * 0.45, w * 0.6, col); circle(ctx, x + w * 0.5, by - h * 0.48, w * 0.6, col); }
  });
}
function clouds(ctx, v, f, col, sp, y, sc) {
  ctx.fillStyle = col;
  layerLoop(v, f, sp, (x, i) => {
    const yy = y + (hash(i + 40) - 0.5) * 60 * v.s, r = (22 + hash(i + 3) * 18) * v.s * sc;
    circle(ctx, x, yy, r, col); circle(ctx, x + r, yy + r * 0.2, r * 0.8, col); circle(ctx, x - r, yy + r * 0.25, r * 0.7, col);
  });
}
function houses(ctx, v, f, col, k) {
  layerLoop(v, f, k ? 150 : 110, (x, i) => {
    const s = v.s * (k ? 1.2 : 0.9), by = v.gy + 4, w = (50 + hash(i + k * 50) * 30) * s, h = (50 + hash(i + 9 + k) * 50) * s;
    ctx.fillStyle = col;
    if (hash(i * 5 + k) < 0.3) { // 막대사탕
      ctx.fillRect(x - 2 * s, by - h * 1.4, 4 * s, h * 1.4);
      circle(ctx, x, by - h * 1.45, 18 * s, col);
      ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(x, by - h * 1.45, 10 * s, 0, 5); ctx.stroke();
      return;
    }
    ctx.fillRect(x - w / 2, by - h, w, h);
    ctx.beginPath(); ctx.moveTo(x - w / 2 - 6 * s, by - h); ctx.quadraticCurveTo(x, by - h - 40 * s, x + w / 2 + 6 * s, by - h); ctx.fill();
    ctx.fillStyle = 'rgba(255,210,122,' + (0.25 + 0.2 * Math.sin(v.t + i)) + ')';
    rr(ctx, x - w * 0.2, by - h * 0.7, w * 0.16, h * 0.22, 3 * s); ctx.fill();
    rr(ctx, x + w * 0.06, by - h * 0.7, w * 0.16, h * 0.22, 3 * s); ctx.fill();
  });
}
function crystals(ctx, v, f, col) {
  layerLoop(v, f, 90, (x, i) => {
    const s = v.s, by = v.gy + 4, h = (40 + hash(i + 77) * 80) * s;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(x - 14 * s, by); ctx.lineTo(x - 8 * s, by - h); ctx.lineTo(x, by - h - 14 * s); ctx.lineTo(x + 8 * s, by - h); ctx.lineTo(x + 14 * s, by); ctx.fill();
    ctx.fillStyle = 'rgba(191,230,255,.12)';
    ctx.beginPath(); ctx.moveTo(x - 8 * s, by - h); ctx.lineTo(x, by - h - 14 * s); ctx.lineTo(x, by); ctx.lineTo(x - 14 * s, by); ctx.fill();
  });
}
function hills(ctx, v, f, col, h) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, v.gy + 4);
  const off = v.cam * v.s * f;
  for (let x = 0; x <= v.W + 20; x += 20) {
    const wx = (x + off) / v.s;
    ctx.lineTo(x, v.gy - (h * 0.5 + Math.sin(wx * 0.006) * h * 0.35 + Math.sin(wx * 0.017) * h * 0.15) * v.s);
  }
  ctx.lineTo(v.W, v.gy + 4); ctx.fill();
}
function drawBonusBack(ctx, v) {
  const s = v.s;
  // 해 같은 큰 별
  ctx.save(); ctx.translate(v.W * 0.75, v.gy - 280 * s); ctx.rotate(v.t * 0.3);
  ctx.fillStyle = 'rgba(255,243,196,.35)'; star5(ctx, 0, 0, 90 * s, 0, 0.45); ctx.fill();
  ctx.fillStyle = '#fff3c4'; star5(ctx, 0, 0, 50 * s, 0, 0.5); ctx.fill(); ctx.restore();
  clouds(ctx, v, 0.2, 'rgba(255,220,240,.45)', 220, v.gy - 160 * s, 1.1);
  clouds(ctx, v, 0.45, 'rgba(255,255,255,.5)', 180, v.gy - 40 * s, 1);
}

// ───────── 땅과 발판 ─────────
// W: 길, wx(x) → 화면 x
export function drawGround(ctx, W, z, v, bonus) {
  const L = bonus ? BONUS_LOOK : LOOK[z];
  const s = v.s, gy = v.gy;
  const x0 = v.cam, x1 = v.cam + v.W / s;
  // 구덩이 사이 땅 조각
  const segs = [];
  let cur = x0 - 100;
  for (const g of W.gaps) {
    if (g[1] < x0 - 100) continue;
    if (g[0] > x1 + 100) break;
    if (g[0] > cur) segs.push([cur, g[0]]);
    cur = Math.max(cur, g[1]);
  }
  segs.push([cur, x1 + 100]);
  // 구덩이 바닥 (물·어둠)
  for (const g of W.gaps) {
    if (g[1] < x0 - 100 || g[0] > x1 + 100) continue;
    const sx = (g[0] - v.cam) * s, ex = (g[1] - v.cam) * s;
    ctx.fillStyle = L.pit; ctx.fillRect(sx, gy, ex - sx, v.H - gy);
    if (z === 4 && !bonus) { // 반짝이는 물
      ctx.fillStyle = 'rgba(143,196,240,.35)';
      for (let x = sx; x < ex; x += 14 * s) ctx.fillRect(x, gy + 14 * s + Math.sin(v.t * 3 + x * 0.1) * 3 * s, 7 * s, 2 * s);
    } else if (z === 1 && !bonus) {
      ctx.fillStyle = 'rgba(255,255,255,.08)';
      for (let x = sx; x < ex; x += 30 * s) circle(ctx, x + 10 * s, gy + 40 * s + Math.sin(v.t + x) * 4, 10 * s, 'rgba(255,255,255,.06)');
    }
  }
  for (const [a, b] of segs) {
    const sx = (a - v.cam) * s, ex = (b - v.cam) * s, w = ex - sx;
    ctx.fillStyle = L.fill; ctx.fillRect(sx, gy, w, v.H - gy);
    ctx.fillStyle = L.top;
    if (z === 1 && !bonus) { // 구름 땅: 뭉게뭉게 윗면
      ctx.fillRect(sx, gy, w, 10 * s);
      for (let x = Math.ceil(a / 30) * 30; x < b; x += 30) circle(ctx, (x - v.cam) * s, gy + 2 * s, 14 * s, L.top);
    } else {
      rr(ctx, sx, gy - 2 * s, w, 14 * s, 6 * s); ctx.fill();
    }
    // 무늬
    ctx.fillStyle = L.edge;
    const patt = bonus ? 5 : z;
    for (let x = Math.ceil(a / 40) * 40; x < b; x += 40) {
      const px = (x - v.cam) * s;
      if (patt === 0) { ctx.fillRect(px + 6 * s, gy + 26 * s, 4 * s, 4 * s); ctx.fillRect(px + 24 * s, gy + 44 * s, 3 * s, 3 * s); }
      else if (patt === 2) { ctx.save(); ctx.globalAlpha = 0.5; ctx.fillRect(px, gy + 12 * s, 14 * s, 60 * s); ctx.restore(); }
      else if (patt === 3) { ctx.fillRect(px, gy + 12 * s, 1.5 * s, 60 * s); ctx.fillRect(px, gy + 40 * s, 40 * s, 1.5 * s); }
      else if (patt === 4) { circle(ctx, px + 12 * s, gy + 28 * s, 2 * s, L.edge); circle(ctx, px + 30 * s, gy + 46 * s, 1.6 * s, '#fff3c4'); }
      else if (patt === 5) { ctx.save(); ctx.globalAlpha = 0.35; star5(ctx, px + 20 * s, gy + 34 * s, 6 * s); ctx.fill(); ctx.restore(); }
    }
  }
  // 발판
  for (const p of W.plats) {
    if (p.x1 < x0 - 50) continue;
    if (p.x0 > x1 + 50) break;
    const sx = (p.x0 - v.cam) * s, w = (p.x1 - p.x0) * s, sy = gy - p.top * s;
    if (z === 4 && !bonus) { // 거품 발판
      for (let x = p.x0 + 10; x < p.x1; x += 20) circle(ctx, (x - v.cam) * s, sy + 6 * s + Math.sin(v.t * 3 + x) * 1.5 * s, 11 * s, 'rgba(168,228,255,.55)');
      ctx.fillStyle = 'rgba(232,250,255,.9)'; rr(ctx, sx, sy - 2 * s, w, 6 * s, 3 * s); ctx.fill();
      continue;
    }
    ctx.fillStyle = L.plat; rr(ctx, sx, sy, w, 14 * s, 5 * s); ctx.fill();
    ctx.fillStyle = L.platTop; rr(ctx, sx, sy - 2 * s, w, 6 * s, 3 * s); ctx.fill();
  }
}

// ───────── 장애물 ─────────
export function drawHaz(ctx, h, v) {
  const s = v.s, z = h.z == null ? 0 : h.z;
  const x0 = (h.x0 - v.cam) * s, x1 = (h.x1 - v.cam) * s, w = x1 - x0;
  const yb = v.gy - h.y0 * s, yt = v.gy - Math.min(h.y1, 900) * s;
  const burn = h.burning;
  ctx.save();
  if (burn) { ctx.shadowColor = '#ff8a3a'; ctx.shadowBlur = 14; }
  switch (h.k) {
    case 'spike': {
      const cols = [['#3c5a48', '#c89aff'], ['#6a6a9a', '#ffe07a'], ['#ffffff', '#ff6a9a'], ['#bfe6ff', '#ffffff'], ['#7a4ab0', '#ffb0e0'], ['#a890ff', '#f0e8ff']][z];
      const n = 3, top = yb - 30 * s;
      ctx.fillStyle = cols[0];
      ctx.beginPath(); ctx.moveTo(x0 - 4 * s, yb);
      for (let i = 0; i < n; i++) { const a = x0 - 4 * s + (w + 8 * s) * i / n, b = x0 - 4 * s + (w + 8 * s) * (i + 1) / n; ctx.lineTo((a + b) / 2, top + (i === 1 ? -4 * s : 4 * s)); ctx.lineTo(b, yb); }
      ctx.fill();
      ctx.fillStyle = cols[1];
      for (let i = 0; i < n; i++) { const a = x0 - 4 * s + (w + 8 * s) * (i + 0.5) / n; ctx.beginPath(); ctx.moveTo(a - 3 * s, yb - 10 * s); ctx.lineTo(a, top + (i === 1 ? -4 * s : 4 * s) + 2 * s); ctx.lineTo(a + 3 * s, yb - 10 * s); ctx.fill(); }
      if (z === 2) { ctx.strokeStyle = '#ff6a9a'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(x0, yb - 8 * s); ctx.lineTo(x1, yb - 16 * s); ctx.stroke(); }
      break;
    }
    case 'block': {
      const y = yt, hgt = yb - yt;
      const cols = [['#7a5236', '#a8784c'], ['#4a4a7a', '#6a6aa0'], ['#ff9fc0', '#fff0f6'], ['#9fd0f5', '#e6f6ff'], ['#c86a7a', '#ffb0a0'], ['#8a6ad0', '#d0c0ff']][z];
      ctx.fillStyle = cols[0]; rr(ctx, x0 - 2 * s, y - 2 * s, w + 4 * s, hgt + 4 * s, 7 * s); ctx.fill();
      ctx.fillStyle = cols[1];
      if (z === 0) { ctx.beginPath(); ctx.ellipse(x0 + w / 2, y + 6 * s, w / 2 - 2 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#5a3a24'; ctx.lineWidth = 1.2 * s; ctx.beginPath(); ctx.ellipse(x0 + w / 2, y + 6 * s, w / 4, 2.5 * s, 0, 0, Math.PI * 2); ctx.stroke(); }
      else if (z === 2) { ctx.save(); rr(ctx, x0 - 2 * s, y - 2 * s, w + 4 * s, hgt + 4 * s, 7 * s); ctx.clip(); for (let k = -2; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x0 + k * 14 * s, y + hgt + 4 * s); ctx.lineTo(x0 + k * 14 * s + 8 * s, y + hgt + 4 * s); ctx.lineTo(x0 + k * 14 * s + 8 * s + hgt, y - 4 * s); ctx.lineTo(x0 + k * 14 * s + hgt, y - 4 * s); ctx.fill(); } ctx.restore(); }
      else if (z === 3) { ctx.globalAlpha = 0.7; ctx.fillRect(x0 + 4 * s, y + 4 * s, 6 * s, hgt - 10 * s); ctx.globalAlpha = 1; }
      else if (z === 1) { ctx.fillStyle = '#ffe07a'; ctx.beginPath(); ctx.moveTo(x0 + w * 0.55, y + 6 * s); ctx.lineTo(x0 + w * 0.35, y + hgt * 0.55); ctx.lineTo(x0 + w * 0.55, y + hgt * 0.5); ctx.lineTo(x0 + w * 0.4, y + hgt - 4 * s); ctx.lineTo(x0 + w * 0.7, y + hgt * 0.42); ctx.lineTo(x0 + w * 0.52, y + hgt * 0.45); ctx.closePath(); ctx.fill(); }
      else { ctx.fillRect(x0 + 5 * s, y + 5 * s, w * 0.3, 4 * s); }
      // 눈 (살짝 무서운 얼굴)
      if (hgt > 30 * s) { circle(ctx, x0 + w * 0.34, y + hgt - 16 * s, 2.2 * s, 'rgba(30,14,40,.8)'); circle(ctx, x0 + w * 0.66, y + hgt - 16 * s, 2.2 * s, 'rgba(30,14,40,.8)'); }
      break;
    }
    case 'ceil': {
      const top = Math.min(0, yb - 800 * s);
      const cols = [['#2f4a3c', '#5f9a78'], ['#3a3a66', '#5a5a90'], ['#c86a9a', '#ffe0ee'], ['#86b8e6', '#e6f6ff'], ['#4a3a8a', '#c89aff'], ['#5a4a9a', '#d0c0ff']][z];
      ctx.fillStyle = cols[0];
      ctx.fillRect(x0 - 2 * s, top, w + 4 * s, yb - top - 12 * s);
      // 아래 끝
      ctx.beginPath(); ctx.moveTo(x0 - 2 * s, yb - 14 * s);
      for (let k = 0; k < 3; k++) { const a = x0 - 2 * s + (w + 4 * s) * k / 3, b = x0 - 2 * s + (w + 4 * s) * (k + 1) / 3; ctx.lineTo((a + b) / 2, yb + 2 * s); ctx.lineTo(b, yb - 14 * s); }
      ctx.fill();
      ctx.fillStyle = cols[1];
      for (let yy = yb - 30 * s; yy > Math.max(0, top); yy -= 26 * s) { circle(ctx, x0 + w * 0.3, yy, 4 * s, cols[1]); circle(ctx, x0 + w * 0.7, yy - 12 * s, 3 * s, cols[1]); }
      circle(ctx, x0 + w * 0.35, yb - 20 * s, 2.2 * s, 'rgba(255,255,255,.8)'); circle(ctx, x0 + w * 0.65, yb - 20 * s, 2.2 * s, 'rgba(255,255,255,.8)');
      break;
    }
    case 'fly': {
      const cx = (x0 + x1) / 2, cy = (yb + yt) / 2, r = 14 * s;
      const cols = [['#5a3a8a', '#c89aff'], ['#ffe07a', '#8a7ad0'], ['#ff6a9a', '#ffd2e4'], ['#e6f6ff', '#86b8e6'], ['#8fc4f0', '#ffd27a'], ['#8ff0c8', '#c8b8ff']][z];
      const flap = Math.sin(v.t * 18 + h.x0 * 0.01);
      ctx.fillStyle = cols[1];
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 6 * s, cy - (10 + flap * 10) * s); ctx.lineTo(cx + 22 * s, cy - (4 + flap * 8) * s); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - 2 * s, cy - (12 + flap * 10) * s); ctx.lineTo(cx - 18 * s, cy - (6 + flap * 8) * s); ctx.closePath(); ctx.fill();
      circle(ctx, cx, cy, r, cols[0]);
      circle(ctx, cx - 5 * s, cy - 2 * s, 3.2 * s, '#fff'); circle(ctx, cx - 6 * s, cy - 2 * s, 1.6 * s, '#1a1430');
      circle(ctx, cx + 3 * s, cy - 2 * s, 3.2 * s, '#fff'); circle(ctx, cx + 2 * s, cy - 2 * s, 1.6 * s, '#1a1430');
      if (h.fast) { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2 * s; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(cx + r + 4 * s, cy - 6 * s + k * 6 * s); ctx.lineTo(cx + r + 16 * s, cy - 6 * s + k * 6 * s); ctx.stroke(); } }
      break;
    }
  }
  ctx.restore();
}

// ───────── 줍는 것 ─────────
const CANDY_COLS = ['#ff9fc0', '#ffd27a', '#8fc4f0', '#b8f08a', '#c89aff'];
export function drawItem(ctx, it, v, gold) {
  const s = v.s, x = (it.x - v.cam) * s, y = v.gy - it.y * s;
  const bob = Math.sin(v.t * 4 + it.x * 0.05) * 2 * s;
  switch (it.k) {
    case 'candy': case 'gold': {
      const g = gold || it.k === 'gold';
      const c = g ? '#ffd27a' : CANDY_COLS[Math.floor(it.x / 40) % 5 + (Math.floor(it.x / 40) % 5 < 0 ? 5 : 0)];
      ctx.fillStyle = c; star5(ctx, x, y + bob, 8.5 * s, Math.sin(v.t * 2 + it.x) * 0.3); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; circle(ctx, x - 2 * s, y - 2 * s + bob, 1.8 * s, 'rgba(255,255,255,.75)');
      if (g) { ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 1.2 * s; star5(ctx, x, y + bob, 8.5 * s, Math.sin(v.t * 2 + it.x) * 0.3); ctx.stroke(); }
      break;
    }
    case 'big': {
      ctx.save(); ctx.shadowColor = '#ffd27a'; ctx.shadowBlur = 10 * s;
      const gr = ctx.createLinearGradient(x - 14 * s, y - 14 * s, x + 14 * s, y + 14 * s);
      gr.addColorStop(0, '#ff9fc0'); gr.addColorStop(0.5, '#ffd27a'); gr.addColorStop(1, '#8fc4f0');
      ctx.fillStyle = gr; star5(ctx, x, y + bob, 15 * s, v.t * 1.5); ctx.fill(); ctx.restore();
      circle(ctx, x - 3 * s, y - 4 * s + bob, 3 * s, 'rgba(255,255,255,.8)');
      break;
    }
    case 'moon': {
      ctx.save(); ctx.shadowColor = '#fff3c4'; ctx.shadowBlur = 16 * s;
      circle(ctx, x, y + bob, 15 * s, '#ffe9a8');
      ctx.globalCompositeOperation = 'destination-out'; circle(ctx, x + 7 * s, y - 4 * s + bob, 12 * s, '#000'); ctx.restore();
      ctx.save(); ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#fff'; star5(ctx, x + 9 * s, y - 9 * s + bob, 5 * s * (0.8 + 0.3 * Math.sin(v.t * 6))); ctx.fill(); ctx.restore();
      break;
    }
    case 'coin': case 'coin5': {
      const n = it.k === 'coin5' ? 3 : 1;
      for (let k = 0; k < n; k++) {
        const yy = y + bob - k * 4 * s, sq = Math.abs(Math.cos(v.t * 3 + it.x * 0.02));
        ctx.fillStyle = '#d99a2a'; ctx.beginPath(); ctx.ellipse(x, yy, 8 * s * (0.35 + 0.65 * sq), 8 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.ellipse(x, yy, 6 * s * (0.35 + 0.65 * sq), 6 * s, 0, 0, Math.PI * 2); ctx.fill();
        if (sq > 0.5) { ctx.fillStyle = '#d99a2a'; ctx.beginPath(); ctx.arc(x, yy, 3 * s, 0.5, 5.4); ctx.fill(); }
      }
      break;
    }
    case 'gem': {
      ctx.save(); ctx.shadowColor = '#8ff0ff'; ctx.shadowBlur = 10 * s;
      ctx.fillStyle = '#6ad8ff'; ctx.beginPath(); ctx.moveTo(x, y - 11 * s + bob); ctx.lineTo(x + 9 * s, y - 3 * s + bob); ctx.lineTo(x, y + 11 * s + bob); ctx.lineTo(x - 9 * s, y - 3 * s + bob); ctx.closePath(); ctx.fill(); ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.moveTo(x, y - 11 * s + bob); ctx.lineTo(x + 3 * s, y - 3 * s + bob); ctx.lineTo(x - 5 * s, y - 3 * s + bob); ctx.closePath(); ctx.fill();
      break;
    }
    case 'pot': case 'bigpot': {
      const k = it.k === 'bigpot' ? 1.45 : 1;
      ctx.save(); ctx.translate(x, y + bob); ctx.scale(s * k, s * k);
      ctx.fillStyle = 'rgba(255,255,255,.85)'; rr(ctx, -4, -14, 8, 6, 2); ctx.fill();
      ctx.fillStyle = '#c8a070'; rr(ctx, -4.5, -17, 9, 4, 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff5a8a'; ctx.beginPath(); ctx.arc(0, 1, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, 5); ctx.bezierCurveTo(-7, -1, -3, -6, 0, -2); ctx.bezierCurveTo(3, -6, 7, -1, 0, 5); ctx.fill();
      ctx.restore();
      break;
    }
    case 'giant': case 'magnet': case 'dash': {
      const col = { giant: '#ff9fc0', magnet: '#8fc4f0', dash: '#ffd27a' }[it.k];
      ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 12 * s;
      circle(ctx, x, y + bob, 15 * s, 'rgba(255,255,255,.25)'); ctx.restore();
      ctx.strokeStyle = col; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.arc(x, y + bob, 15 * s, 0, Math.PI * 2); ctx.stroke();
      powerIcon(ctx, it.k, x, y + bob, 10 * s);
      break;
    }
    case 'letter': {
      ctx.save(); ctx.shadowColor = '#ffd27a'; ctx.shadowBlur = 14 * s;
      circle(ctx, x, y + bob, 15 * s, '#fff3c4'); ctx.restore();
      ctx.strokeStyle = '#ff9fc0'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.arc(x, y + bob, 15 * s, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#e0588a'; star5(ctx, x, y + bob, 9 * s, v.t); ctx.fill();
      break;
    }
  }
}
// 아이템 그림 (HUD에도 씀)
export function powerIcon(ctx, k, x, y, r) {
  ctx.save(); ctx.translate(x, y);
  if (k === 'giant') { // 커지는 버섯 대신 '쑥쑥 별' : 위 화살표 달린 별
    ctx.fillStyle = '#ff6a9a'; star5(ctx, 0, r * 0.15, r * 0.85); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -r * 0.55); ctx.lineTo(r * 0.35, -r * 0.1); ctx.lineTo(-r * 0.35, -r * 0.1); ctx.fill();
  } else if (k === 'magnet') {
    ctx.strokeStyle = '#e0588a'; ctx.lineWidth = r * 0.45; ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 0.55, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#e0588a'; ctx.fillRect(-r * 0.78, -r * 0.1, r * 0.46, r * 0.5); ctx.fillRect(r * 0.32, -r * 0.1, r * 0.46, r * 0.5);
    ctx.fillStyle = '#f3efff'; ctx.fillRect(-r * 0.78, r * 0.3, r * 0.46, r * 0.3); ctx.fillRect(r * 0.32, r * 0.3, r * 0.46, r * 0.3);
  } else if (k === 'dash') {
    ctx.fillStyle = '#e0a020'; ctx.beginPath(); ctx.moveTo(r * 0.2, -r); ctx.lineTo(-r * 0.5, r * 0.1); ctx.lineTo(0, r * 0.1); ctx.lineTo(-r * 0.2, r); ctx.lineTo(r * 0.55, -r * 0.15); ctx.lineTo(r * 0.05, -r * 0.15); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// ───────── 도우미 그림 ─────────
export function drawPet(ctx, look, x, y, sz, t) {
  const s = sz / 30;
  ctx.save(); ctx.translate(x, y + Math.sin(t * 3) * 3 * s); ctx.scale(s, s);
  const eyes = (ex, ey, d = 4) => { circle(ctx, ex - d, ey, 1.8, '#1a1430'); circle(ctx, ex + d, ey, 1.8, '#1a1430'); circle(ctx, ex - d + 0.6, ey - 0.6, 0.6, '#fff'); };
  const cheek = (ex, ey) => { circle(ctx, ex - 7, ey + 3, 2, 'rgba(255,130,150,.5)'); circle(ctx, ex + 7, ey + 3, 2, 'rgba(255,130,150,.5)'); };
  switch (look) {
    case 'sheep': // 구름 양
      for (const [a, b, r] of [[-9, -2, 8], [0, -6, 9], [9, -2, 8], [-5, 5, 8], [6, 5, 8]]) circle(ctx, a, b, r, '#f4f2ff');
      circle(ctx, 0, 1, 7, '#e6d2c2'); eyes(0, 0, 3); circle(ctx, -8, -3, 3, '#e6d2c2'); circle(ctx, 8, -3, 3, '#e6d2c2');
      break;
    case 'firefly':
      ctx.save(); ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 5); circle(ctx, 0, 7, 9, '#d9ff8a'); ctx.restore();
      ctx.fillStyle = 'rgba(220,235,255,.7)'; ctx.beginPath(); ctx.ellipse(-7, -8, 7, 4, -0.5 + Math.sin(t * 20) * 0.3, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(7, -8, 7, 4, 0.5 - Math.sin(t * 20) * 0.3, 0, 7); ctx.fill();
      circle(ctx, 0, 6, 7, '#f7ff9a'); circle(ctx, 0, -3, 7, '#5a4a8a'); eyes(0, -3, 3);
      break;
    case 'moth':
      ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.ellipse(-8, 0, 9, 11, -0.3 + Math.sin(t * 12) * 0.2, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(8, 0, 9, 11, 0.3 - Math.sin(t * 12) * 0.2, 0, 7); ctx.fill();
      circle(ctx, -8, 0, 3, '#e0a020'); circle(ctx, 8, 0, 3, '#e0a020');
      circle(ctx, 0, 0, 6, '#fff3c4'); eyes(0, -1, 2.5);
      break;
    case 'ghost':
      ctx.fillStyle = 'rgba(240,236,255,.92)'; ctx.beginPath(); ctx.arc(0, -3, 11, Math.PI, 0); ctx.lineTo(11, 9);
      for (let k = 0; k < 4; k++) ctx.quadraticCurveTo(11 - k * 5.5 - 2.75, 13 + (k % 2 ? -3 : 3), 11 - (k + 1) * 5.5, 9);
      ctx.closePath(); ctx.fill(); eyes(0, -3, 4); cheek(0, -3);
      break;
    case 'whale':
      circle(ctx, 0, 0, 11, '#8fc4f0'); ctx.fillStyle = '#8fc4f0'; ctx.beginPath(); ctx.moveTo(9, -2); ctx.lineTo(18, -9 + Math.sin(t * 4) * 2); ctx.lineTo(17, 4); ctx.fill();
      ctx.fillStyle = '#e6f6ff'; ctx.beginPath(); ctx.ellipse(-2, 5, 8, 4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd27a'; star5(ctx, -2, -14 - Math.abs(Math.sin(t * 3)) * 3, 4); ctx.fill();
      eyes(-4, -1, 3); cheek(-4, -1);
      break;
    case 'acorn':
      circle(ctx, 0, 3, 10, '#c98a4a'); ctx.fillStyle = '#7a4a2a'; ctx.beginPath(); ctx.ellipse(0, -5, 12, 6, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(-1.5, -14, 3, 5);
      ctx.fillStyle = '#8ff0a0'; ctx.beginPath(); ctx.ellipse(4, -14, 5, 2.5, -0.5, 0, 7); ctx.fill();
      eyes(0, 3, 3.5); cheek(0, 3);
      break;
  }
  ctx.restore();
}
