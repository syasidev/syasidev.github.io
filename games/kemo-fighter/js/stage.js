// 케모미미 달빛 격투대회: 무대 배경 (멀리·가까이 두 겹을 미리 그려 두고, 카메라를 따라 다른 빠르기로 움직임)
import { rr } from '../../../assets/kemo/char.js';

const LW = 1500, LH = 460, Q = 1.5; // 한 겹의 크기(논리)와 선명도
const SKY = {
  plaza: ['#0f0a24', '#2c1f5a', '#6a3f7a'], cafe: ['#100b26', '#26205a', '#57407e'], forest: ['#081020', '#123040', '#24564c'],
  pier: ['#0a0c28', '#1a2a66', '#3f5a9c'], snow: ['#0e1230', '#2a3a78', '#7a8cc4'], shrine: ['#16061e', '#4a1448', '#a03a62']
};
const FLOOR = {
  plaza: ['#5a4682', '#3b2d60'], cafe: ['#544a7c', '#352c58'], forest: ['#2f5a48', '#1e3a34'],
  pier: ['#6a5270', '#41324e'], snow: ['#c3cdf0', '#7a88bc'], shrine: ['#5c2a58', '#34163a']
};
const cache = {};
function rng(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function layer(fn) { const cv = document.createElement('canvas'); cv.width = LW * Q; cv.height = LH * Q; const x = cv.getContext('2d'); x.scale(Q, Q); x.translate(LW / 2, LH); fn(x); return cv; }
const box = (x, a, b, w, h, col, r = 0) => { x.fillStyle = col; if (r) { rr(x, a, b, w, h, r); x.fill(); } else x.fillRect(a, b, w, h); };
const circ = (x, a, b, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
const poly = (x, pts, col) => { x.fillStyle = col; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); };
function hills(x, col, base, amp, seed, step = 90) { const r = rng(seed); x.fillStyle = col; x.beginPath(); x.moveTo(-LW / 2, 0); let px = -LW / 2; x.lineTo(px, -base); while (px < LW / 2) { const nx = px + step; x.quadraticCurveTo(px + step / 2, -base - amp * (0.4 + r()), nx, -base - amp * 0.3 * r()); px = nx; } x.lineTo(LW / 2, 0); x.fill(); }
function pine(x, a, s, col, snow) { for (let i = 0; i < 3; i++) { poly(x, [[a - s * (0.5 - i * 0.1), -s * (0.15 + i * 0.4)], [a, -s * (0.85 + i * 0.4)], [a + s * (0.5 - i * 0.1), -s * (0.15 + i * 0.4)]], col); if (snow) poly(x, [[a - s * 0.14, -s * (0.66 + i * 0.4)], [a, -s * (0.85 + i * 0.4)], [a + s * 0.14, -s * (0.66 + i * 0.4)]], '#e8eeff'); } box(x, a - s * 0.05, -s * 0.16, s * 0.1, s * 0.16, '#241a30'); }
function lantern(x, a, b, col = '#ff8a5c', s = 1) { x.save(); x.translate(a, b); x.scale(s, s); circ(x, 0, 0, 24, 'rgba(255,190,110,.13)'); x.fillStyle = col; x.beginPath(); x.ellipse(0, 0, 10, 12.5, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,240,190,.6)'; x.beginPath(); x.ellipse(0, 1, 5, 8, 0, 0, 7); x.fill(); box(x, -5, -14, 10, 3, '#3a2040'); box(x, -5, 11, 10, 3, '#3a2040'); x.restore(); }
function garland(x, x0, x1, y, dip, n, f) { x.strokeStyle = 'rgba(20,12,40,.8)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(x0, y); x.quadraticCurveTo((x0 + x1) / 2, y + dip * 2, x1, y); x.stroke(); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; f(x0 + (x1 - x0) * t, y + 4 * dip * t * (1 - t), i); } }
// 구경하는 친구들 그림자 (이름 없는 관객)
function crowd(x, y, seed, col, n = 26) { const r = rng(seed); for (let i = 0; i < n; i++) { const a = -LW / 2 + (i + 0.5) * LW / n + (r() - 0.5) * 30, s = 13 + r() * 5, k = Math.floor(r() * 4); x.fillStyle = col; circ(x, a, y - s, s, col); x.beginPath(); x.ellipse(a, y + 6, s * 1.15, s * 1.2, 0, 0, 7); x.fill(); for (const d of [-1, 1]) { if (k === 0) poly(x, [[a + d * 3, y - s * 1.7], [a + d * 10, y - s * 2.5], [a + d * 12, y - s * 1.2]], col); else if (k === 1) { x.beginPath(); x.ellipse(a + d * 5, y - s * 2.4, 3.4, 11, d * 0.15, 0, 7); x.fill(); } else circ(x, a + d * 10, y - s * 1.8, 5, col); } } }

const FAR = {
  plaza(x) { hills(x, '#2a1e50', 70, 60, 5, 150); hills(x, '#33255f', 40, 40, 9, 110); const r = rng(4); for (let i = 0; i < 22; i++) { const a = -730 + i * 68, w = 40 + r() * 20, h = 50 + r() * 40; box(x, a, -h, w, h, '#3d2c6a'); poly(x, [[a - 7, -h], [a + w / 2, -h - 22], [a + w + 7, -h]], '#4d3478'); if (r() < 0.7) box(x, a + w / 2 - 6, -h + 14, 12, 14, '#ffcf7a', 2); } },
  cafe(x) { const r = rng(12); for (let i = 0; i < 16; i++) { const a = -750 + i * 96, h = 110 + r() * 110; box(x, a, -h, 88, h, i % 2 ? '#2b2254' : '#332862'); for (let yy = -h + 18; yy < -20; yy += 30) for (let k = 0; k < 3; k++) if (r() < 0.45) box(x, a + 13 + k * 24, yy, 13, 16, r() < 0.5 ? '#ffd98a' : '#c9a0e8', 2); } },
  forest(x) { hills(x, '#122c34', 90, 70, 21, 140); const r = rng(33); for (let i = 0; i < 34; i++) pine(x, -745 + i * 45 + r() * 20, 80 + r() * 60, '#16383a'); },
  pier(x) { box(x, -LW / 2, -76, LW, 76, '#20336e'); x.fillStyle = 'rgba(200,220,255,.18)'; const r = rng(8); for (let i = 0; i < 90; i++) x.fillRect(-750 + r() * 1500, -74 + r() * 70, 12 + r() * 30, 1.6); hills(x, 'rgba(24,32,84,.0)', 1, 1, 1); poly(x, [[-560, -76], [-500, -112], [-430, -124], [-350, -100], [-300, -76]], '#1b2558'); box(x, 330, -196, 26, 120, '#d8d0f0'); box(x, 330, -160, 26, 18, '#e0588a'); box(x, 330, -122, 26, 18, '#e0588a'); box(x, 324, -212, 38, 18, '#2a2147', 4); circ(x, 343, -203, 9, '#fff2b8'); circ(x, 343, -203, 30, 'rgba(255,240,180,.18)'); poly(x, [[300, -76], [390, -76], [376, -92], [314, -92]], '#1b2558'); for (const a of [-120, 60]) { poly(x, [[a, -66], [a + 60, -66], [a + 48, -52], [a + 12, -52]], '#3a2a5a'); poly(x, [[a + 30, -118], [a + 30, -70], [a + 58, -70]], '#c9c0ea'); } },
  snow(x) { poly(x, [[-750, 0], [-750, -90], [-560, -230], [-390, -100], [-220, -280], [0, -110], [170, -240], [340, -120], [520, -260], [750, -90], [750, 0]], '#4a5a9a'); for (const [a, b, w] of [[-560, -230, 46], [-220, -280, 54], [170, -240, 44], [520, -260, 50]]) poly(x, [[a, b], [a - w, b + 46], [a - w * 0.3, b + 36], [a, b + 52], [a + w * 0.4, b + 34], [a + w, b + 44]], '#eef2ff'); hills(x, '#8090c8', 50, 40, 6, 130); },
  shrine(x) { hills(x, '#3a1040', 90, 80, 41, 170); for (const a of [-520, -260, 0, 260, 520]) { const s = a === 0 ? 1.25 : 0.8, w = 92 * s, h = 190 * s; box(x, a - w, -h, 13 * s, h, '#8a2a48'); box(x, a + w - 13 * s, -h, 13 * s, h, '#8a2a48'); box(x, a - w - 16 * s, -h - 6 * s, w * 2 + 32 * s, 14 * s, '#a8344e', 4); box(x, a - w - 6 * s, -h + 26 * s, w * 2 + 12 * s, 9 * s, '#8a2a48'); } }
};
const NEAR = {
  plaza(x) {
    for (const [a, col, name] of [[-560, '#e0588a', 0], [-330, '#5aa0d8', 1], [330, '#5ab88a', 2], [560, '#e0a04a', 3]]) { box(x, a - 62, -76, 124, 76, '#4a3470'); box(x, a - 62, -128, 6, 60, '#2c1f4a'); box(x, a + 56, -128, 6, 60, '#2c1f4a'); for (let i = 0; i < 8; i++) { const c0 = i % 2 ? '#fff4e6' : col; poly(x, [[a - 72 + i * 18, -148], [a - 54 + i * 18, -148], [a - 54 + i * 18, -116], [a - 72 + i * 18, -116]], c0); circ(x, a - 63 + i * 18, -116, 9, c0); } x.font = '26px sans-serif'; x.textAlign = 'center'; x.fillText(['🍡', '🎏', '🍎', '🎯'][name], a, -84); }
    garland(x, -760, -240, -196, 26, 8, (a, b) => lantern(x, a, b + 12)); garland(x, -240, 240, -196, 26, 7, (a, b, i) => lantern(x, a, b + 12, i % 2 ? '#ff9fc0' : '#ff8a5c')); garland(x, 240, 760, -196, 26, 8, (a, b) => lantern(x, a, b + 12));
    crowd(x, -26, 77, '#2a1d4c');
  },
  cafe(x) {
    box(x, -230, -190, 460, 190, '#6a4a78'); box(x, -246, -204, 492, 20, '#7d5688', 6); for (let i = 0; i < 13; i++) { const c0 = i % 2 ? '#fff4e6' : '#e0588a'; box(x, -221 + i * 34, -132, 34, 26, c0); circ(x, -204 + i * 34, -106, 17, c0); }
    box(x, -200, -84, 120, 62, '#ffe2a0', 4); box(x, 80, -84, 120, 62, '#ffe2a0', 4); box(x, -143, -84, 5, 62, '#6a4a78'); box(x, 137, -84, 5, 62, '#6a4a78'); box(x, -36, -92, 72, 92, '#4a3058', 5); box(x, -28, -84, 56, 50, '#ffe9b8', 4); circ(x, 0, -166, 23, '#fff4e6'); x.font = '26px sans-serif'; x.textAlign = 'center'; x.fillText('☕', 0, -157);
    for (const a of [-420, 420, -690, 690]) { box(x, a - 3, -190, 6, 190, '#241a40'); circ(x, a, -196, 44, 'rgba(255,220,140,.13)'); circ(x, a, -196, 13, '#ffe6a8'); }
    for (const a of [-330, 320, 560, -560]) { box(x, a - 34, -42, 68, 6, '#8a6a98', 3); box(x, a - 3, -38, 6, 38, '#5a4470'); circ(x, a - 48, -28, 11, '#7a5688'); circ(x, a + 48, -28, 11, '#7a5688'); }
  },
  forest(x) {
    const r = rng(90); for (let i = 0; i < 13; i++) { const a = -740 + i * 122 + r() * 30, w = 22 + r() * 16; if (Math.abs(a) < 120) continue; box(x, a - w / 2, -LH, w, LH, '#1c2c30'); poly(x, [[a - w, 0], [a - w / 2, -40], [a + w / 2, -40], [a + w, 0]], '#1c2c30'); }
    for (const [a, s, col] of [[-420, 1, '#e8637a'], [-370, 0.6, '#e8a04a'], [380, 1.1, '#b07ae0'], [450, 0.6, '#e8637a'], [90, 0.55, '#e8a04a']]) { box(x, a - 8 * s, -34 * s, 16 * s, 34 * s, '#f3e6d8', 5); x.fillStyle = col; x.beginPath(); x.ellipse(a, -34 * s, 34 * s, 26 * s, 0, Math.PI, 0); x.fill(); circ(x, a - 12 * s, -44 * s, 5 * s, '#fff'); circ(x, a + 10 * s, -48 * s, 4 * s, '#fff'); }
    for (let i = 0; i < 70; i++) { const a = -745 + r() * 1490; poly(x, [[a, 0], [a + 4, -14 - r() * 16], [a + 9, 0]], '#3a6a50'); }
    crowd(x, -14, 31, '#132428', 14);
  },
  pier(x) { for (let i = 0; i < 12; i++) { const a = -720 + i * 130; box(x, a, -58, 11, 58, '#4e3a5a'); box(x, a - 3, -63, 17, 8, '#6a5078', 3); } box(x, -LW / 2, -48, LW, 7, '#5c4668'); box(x, -LW / 2, -24, LW, 6, '#5c4668'); for (const a of [-590, -200, 190, 580]) { box(x, a - 3, -170, 6, 170, '#2c2244'); lantern(x, a, -178, '#ffd27a', 1.3); } garland(x, -590, -200, -168, 22, 12, (a, b, i) => circ(x, a, b + 4, 4, ['#ff9fc0', '#ffd27a', '#8fc4f0', '#6fdc8c'][i % 4])); garland(x, 190, 580, -168, 22, 12, (a, b, i) => circ(x, a, b + 4, 4, ['#ff9fc0', '#ffd27a', '#8fc4f0', '#6fdc8c'][i % 4])); for (const a of [-420, 400]) { box(x, a, -38, 48, 38, '#7a5a5c', 3); box(x, a + 8, -68, 40, 32, '#8a6a68', 3); } },
  snow(x) { const r = rng(55); for (let i = 0; i < 15; i++) { const a = -740 + i * 108 + r() * 30; if (Math.abs(a) < 90) continue; pine(x, a, 92 + r() * 50, '#33457a', true); } for (const a of [-300, 330]) { circ(x, a, -24, 28, '#f2f5ff'); circ(x, a, -64, 20, '#f2f5ff'); poly(x, [[a, -64], [a + 20, -60], [a, -57]], '#ff8a3c'); circ(x, a - 6, -70, 2.4, '#2a2147'); circ(x, a + 7, -70, 2.4, '#2a2147'); box(x, a - 19, -50, 38, 7, '#e0588a', 3); poly(x, [[a - 15, -79], [a - 11, -96], [a - 3, -83]], '#f2f5ff'); poly(x, [[a + 15, -79], [a + 11, -96], [a + 3, -83]], '#f2f5ff'); } hills(x, '#aab6e2', 10, 16, 71, 100); },
  shrine(x) { box(x, -190, -30, 380, 30, '#4a1f48'); box(x, -160, -48, 320, 20, '#5a2856'); box(x, -120, -150, 14, 104, '#a8344e'); box(x, 106, -150, 14, 104, '#a8344e'); box(x, -100, -140, 200, 92, '#2c0f30'); poly(x, [[-190, -150], [-110, -206], [110, -206], [190, -150], [150, -158], [-150, -158]], '#6a2848'); circ(x, 0, -96, 26, 'rgba(255,120,180,.25)'); circ(x, 0, -96, 15, '#ff8fc0'); circ(x, -5, -101, 4, '#fff'); for (const a of [-300, -430, -560, -690, 300, 430, 560, 690]) { box(x, a - 5, -62, 10, 62, '#6a5a78'); box(x, a - 16, -88, 32, 26, '#7a6a8a', 3); box(x, a - 8, -82, 16, 14, '#ff9fd0', 2); poly(x, [[a - 23, -88], [a, -106], [a + 23, -88]], '#8a7a9a'); circ(x, a, -75, 34, 'rgba(255,130,190,.12)'); } }
};
function get(id) { return cache[id] || (cache[id] = { far: layer(FAR[id]), near: layer(NEAR[id]) }); }
export function preload(id) { get(id); }

// x: 화면 좌표 문맥. cam: 카메라 가운데(논리), K: 배율, gy: 바닥의 화면 y
export function drawStage(x, id, W, H, cam, K, gy, t, cut) {
  const L = get(id), s = SKY[id], g = x.createLinearGradient(0, 0, 0, gy);
  g.addColorStop(0, s[0]); g.addColorStop(0.55, s[1]); g.addColorStop(1, s[2]);
  x.fillStyle = g; x.fillRect(0, 0, W, gy + 2);
  // 별과 보름달
  const r = rng(id.length * 99 + 7);
  for (let i = 0; i < 70; i++) { const a = r() * W, b = r() * gy * 0.75, z = r(); x.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * (0.4 + z) + i)); x.fillStyle = z < 0.15 ? '#ffd27a' : '#f3efff'; x.fillRect(a, b, z < 0.2 ? 2.4 : 1.5, z < 0.2 ? 2.4 : 1.5); }
  x.globalAlpha = 1;
  const mr = 50 * K, mx = W * 0.5 + 150 * K - cam * K * 0.06, my = Math.max(mr + 60, gy - 330 * K);
  circ(x, mx, my, mr * 2.1, 'rgba(255,236,190,.05)'); circ(x, mx, my, mr * 1.45, 'rgba(255,236,190,.09)'); circ(x, mx, my, mr, id === 'shrine' ? '#ffc6da' : '#fff0c8'); circ(x, mx - mr * 0.3, my - mr * 0.2, mr * 0.16, 'rgba(190,150,110,.25)'); circ(x, mx + mr * 0.25, my + mr * 0.3, mr * 0.22, 'rgba(190,150,110,.2)'); circ(x, mx + mr * 0.35, my - mr * 0.35, mr * 0.1, 'rgba(190,150,110,.25)');
  const put = (cv, par, k2) => { const w = LW * K * k2, h = LH * K * k2; x.drawImage(cv, W / 2 - w / 2 - cam * K * par, gy - h + 1, w, h); };
  put(L.far, 0.3, 1); put(L.near, 0.72, 1);
  // 바닥
  const f = FLOOR[id], fg = x.createLinearGradient(0, gy, 0, gy + 90 * K); fg.addColorStop(0, f[0]); fg.addColorStop(1, f[1]);
  x.fillStyle = fg; x.fillRect(0, gy, W, cut - gy);
  x.strokeStyle = 'rgba(255,255,255,.13)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, gy + 1); x.lineTo(W, gy + 1); x.stroke();
  x.strokeStyle = 'rgba(0,0,0,.14)'; x.lineWidth = 2;
  for (let i = -14; i <= 14; i++) { const a = W / 2 + (i * 70 - cam) * K, d = (i * 70 - cam) * K * 0.5; x.beginPath(); x.moveTo(a, gy); x.lineTo(a + d, cut); x.stroke(); }
  // 떠다니는 것 (눈, 반딧불, 꽃잎, 여우불)
  const kind = { snow: '#fff', forest: '#d8ff9a', shrine: '#ff9fd0', plaza: '#ffc0d8', pier: '#cfe4ff', cafe: '#ffe2a0' }[id], n = id === 'snow' ? 60 : 20;
  for (let i = 0; i < n; i++) { const a = r(), b = r(), z = 0.5 + r(), up = id === 'forest' || id === 'shrine' || id === 'cafe'; const yy = ((b + t * (up ? -0.02 : 0.045) * z) % 1 + 1) % 1, xx = ((a + Math.sin(t * 0.5 + i) * 0.02 - cam * 0.0004 * z) % 1 + 1) % 1; x.globalAlpha = up ? 0.35 + 0.5 * Math.abs(Math.sin(t * 2 + i)) : 0.7; circ(x, xx * W, yy * gy, (id === 'snow' ? 2.2 : 1.8) * z, kind); }
  x.globalAlpha = 1;
}
