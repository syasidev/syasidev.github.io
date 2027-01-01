// 케모미미 집중 타이머: 옆에서 같이 공부하는 친구 그림 (캔버스)
// 창문(진짜 시각에 따라 낮·노을·밤, 비 소리면 비, 모닥불이면 따뜻한 빛) + 책상 + 친구(drawChibi) + 소품.
// 움직임(mode): idle 기다림·손 흔들기 / read 책 읽기 / write 공책에 쓰기 / doze 꾸벅꾸벅 / cheer 응원 / rest 기지개·쉬기 / wait 멈춤(바라봄)
import { drawChibi, rr } from '../../../assets/kemo/char.js';

const SKIN = '#ffe6d2';
const TAU = Math.PI * 2;

function skyAt(h) { // 시각(0~24) → 하늘 색 두 개와 별 밝기
  if (h < 5 || h >= 20) return ['#141a3e', '#2a2660', 1];
  if (h < 7) return ['#5a5a9a', '#f0a68a', 0.3];
  if (h < 17) return ['#7cc2f0', '#cfe9ff', 0];
  if (h < 19) return ['#f08a6a', '#ffd27a', 0];
  return ['#3a3070', '#c0709a', 0.6];
}

export class Scene {
  constructor(canvas) {
    this.cv = canvas; this.g = canvas.getContext('2d');
    this.mode = 'idle'; this.since = 0; this.doze = 0; this.next = 0; this.flip = 0;
  }
  // 지금 상태에 맞는 움직임 고르기 (가끔 졸기·쓰기로 바뀜)
  pose(st, t) {
    let want;
    if (st.phase === 'focus' && st.run) {
      if (st.left < 60000) want = 'cheer';
      else {
        if (t > this.next) {
          const r = Math.random();
          this.act = r < 0.12 ? 'doze' : r < 0.5 ? 'write' : 'read';
          this.next = t + (this.act === 'doze' ? 7 : 12 + Math.random() * 18);
        }
        want = this.act || 'read';
      }
    } else if (st.phase !== 'focus' && st.run) want = 'rest';
    else if (st.paused) want = 'wait';
    else want = 'idle';
    if (want !== this.mode) { this.mode = want; this.since = t; }
    return this.mode;
  }
  draw(st, t) {
    const cv = this.cv, g = this.g;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const dark = document.documentElement.getAttribute('data-theme') !== 'light';
    const mode = this.pose(st, t);
    const f = st.friend;
    // 벽
    g.fillStyle = dark ? '#2a2147' : '#efe8ff'; g.fillRect(0, 0, W, H);
    g.fillStyle = dark ? 'rgba(255,255,255,.025)' : 'rgba(120,90,200,.05)';
    for (let x = 0; x < W; x += 22) g.fillRect(x, 0, 11, H);
    const deskY = H - 36;
    // 창문
    const wx = 14, wy = 14, ww = Math.min(120, W * 0.3), wh = deskY - 34;
    const now = new Date(), hr = now.getHours() + now.getMinutes() / 60;
    const [s1, s2, star] = skyAt(hr);
    g.save(); rr(g, wx, wy, ww, wh, 8); g.clip();
    const sg = g.createLinearGradient(0, wy, 0, wy + wh); sg.addColorStop(0, s1); sg.addColorStop(1, s2);
    g.fillStyle = sg; g.fillRect(wx, wy, ww, wh);
    if (star > 0) {
      for (let i = 0; i < 14; i++) { const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.8 + i * 1.7)); g.fillStyle = `rgba(255,250,220,${a * star})`; g.fillRect(wx + ((i * 37) % ww), wy + ((i * 23) % (wh * 0.7)), 1.6, 1.6); }
      g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(wx + ww * 0.72, wy + wh * 0.28, 9, 0, TAU); g.fill();
      g.fillStyle = s1; g.beginPath(); g.arc(wx + ww * 0.72 + 4, wy + wh * 0.28 - 3, 8, 0, TAU); g.fill();
    } else if (hr >= 7 && hr < 19) {
      g.fillStyle = hr < 17 ? '#fff6b0' : '#ffeaa0'; g.beginPath(); g.arc(wx + ww * 0.7, wy + wh * (hr < 17 ? 0.3 : 0.62), 10, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.85)';
      const cx = wx + ((t * 4) % (ww + 60)) - 30;
      g.beginPath(); g.arc(cx, wy + wh * 0.5, 8, 0, TAU); g.arc(cx + 10, wy + wh * 0.5 - 4, 10, 0, TAU); g.arc(cx + 21, wy + wh * 0.5, 7, 0, TAU); g.fill();
    }
    // 먼 언덕
    g.fillStyle = star > 0 ? '#1d2247' : '#8fcf8a';
    g.beginPath(); g.moveTo(wx, wy + wh); g.quadraticCurveTo(wx + ww * 0.3, wy + wh * 0.72, wx + ww * 0.6, wy + wh * 0.86); g.quadraticCurveTo(wx + ww * 0.85, wy + wh * 0.75, wx + ww, wy + wh * 0.82); g.lineTo(wx + ww, wy + wh); g.fill();
    if (st.amb === 'rain') {
      g.strokeStyle = 'rgba(200,220,255,.6)'; g.lineWidth = 1;
      for (let i = 0; i < 26; i++) { const x = wx + ((i * 29 + t * 30) % ww), y = wy + ((i * 53 + t * 260) % wh); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y + 7); g.stroke(); }
    }
    if (st.amb === 'forest') { g.fillStyle = star > 0 ? '#183a2a' : '#4f9a5a'; for (let i = 0; i < 3; i++) { const x = wx + 14 + i * ww / 3; g.beginPath(); g.moveTo(x, wy + wh * 0.5); g.lineTo(x + 14, wy + wh); g.lineTo(x - 14, wy + wh); g.fill(); } }
    if (st.amb === 'wave') { g.fillStyle = star > 0 ? '#1e3a70' : '#5fb0e0'; g.fillRect(wx, wy + wh * 0.8, ww, wh * 0.2); g.strokeStyle = 'rgba(255,255,255,.6)'; g.beginPath(); for (let x = 0; x <= ww; x += 4) g.lineTo(wx + x, wy + wh * 0.8 + Math.sin(x * 0.12 + t * 2) * 2); g.stroke(); }
    g.restore();
    g.strokeStyle = dark ? '#5a4a8a' : '#c9b8ee'; g.lineWidth = 4; rr(g, wx, wy, ww, wh, 8); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh / 2); g.lineTo(wx + ww, wy + wh / 2); g.stroke();
    // 모닥불 소리면 따뜻한 빛, 카페면 전구 줄
    if (st.amb === 'fire') { const a = 0.12 + 0.05 * Math.sin(t * 7) + 0.03 * Math.sin(t * 13); const rg = g.createRadialGradient(W, H, 10, W, H, W * 0.8); rg.addColorStop(0, `rgba(255,150,60,${a + 0.1})`); rg.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H); }
    if (st.amb === 'cafe') { g.strokeStyle = dark ? '#6a5a9a' : '#b8a6e0'; g.lineWidth = 1; g.beginPath(); g.moveTo(wx + ww + 10, 8); g.quadraticCurveTo(W * 0.7, 30, W - 6, 8); g.stroke(); for (let i = 0; i < 7; i++) { const u = i / 6, x = wx + ww + 10 + (W - 16 - wx - ww) * u, y = 8 + 22 * 4 * u * (1 - u) * 0.9; g.fillStyle = ['#ffd27a', '#ff9fc0', '#9fd8ff'][i % 3]; g.beginPath(); g.arc(x, y + 4, 3, 0, TAU); g.fill(); } }

    // 친구
    const cx = Math.min(wx + ww + 48, W * 0.42), size = Math.min(116, H * 0.8);
    const feet = deskY + 24;
    let o = { t, arms: 'front', look: 0 }, lean = 0, bob = 0;
    const el = t - this.since;
    if (mode === 'read') { lean = Math.sin(t * 0.6) * 0.1; o.look = 0.6; }
    if (mode === 'write') { o.look = 0.8; lean = 0.25; }
    if (mode === 'doze') { lean = 0.5 + Math.sin(t * 1.3) * 0.35; }
    if (mode === 'cheer') { o.arms = Math.sin(t * 5) > 0 ? 'up' : 'front'; o.happy = true; bob = Math.abs(Math.sin(t * 5)) * 4; }
    if (mode === 'rest') { const k = (el % 6); o.arms = k < 2.2 ? 'up' : 'down'; o.happy = k < 2.2; lean = k < 2.2 ? Math.sin(t * 2) * 0.3 : 0; }
    if (mode === 'wait') { o.arms = 'down'; o.look = -0.3; }
    if (mode === 'idle') { o.arms = (el % 5) < 1.4 ? 'up' : 'down'; o.happy = (el % 5) < 1.4; o.look = -0.4; }
    o.lean = lean;
    drawChibi(g, f.ch, cx, feet - bob, size, o);
    const s = size / 140;
    const local = (fn) => { g.save(); g.translate(cx, feet - bob); g.scale(s, s); g.rotate(lean * 0.15); fn(); g.restore(); };
    if (mode === 'doze') local(() => { // 감은 눈
      for (const ex of [-10, 10]) { g.fillStyle = SKIN; g.beginPath(); g.ellipse(ex, -91, 6.5, 7.5, 0, 0, TAU); g.fill(); g.strokeStyle = '#3a2418'; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); g.arc(ex, -93, 4.5, 0.2, Math.PI - 0.2); g.stroke(); }
    });
    if (mode === 'read') local(() => { // 펼친 책 (가끔 책장 넘김)
      g.save(); g.translate(14, -50);
      g.fillStyle = '#c0567a'; rr(g, -26, -17, 52, 30, 4); g.fill();
      g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(-12, -17, -23, -13); g.lineTo(-23, 10); g.quadraticCurveTo(-12, 6, 0, 10); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(12, -17, 23, -13); g.lineTo(23, 10); g.quadraticCurveTo(12, 6, 0, 10); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(90,70,120,.35)'; g.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-19, -6 + i * 4.5); g.lineTo(-4, -6 + i * 4.5); g.moveTo(4, -6 + i * 4.5); g.lineTo(19, -6 + i * 4.5); g.stroke(); }
      const ph = (t % 9) / 9; // 9초마다 한 장
      if (ph > 0.9) { const u = (ph - 0.9) / 0.1; g.fillStyle = '#f3ecdd'; g.beginPath(); g.moveTo(0, -12); g.lineTo(23 * Math.cos(u * Math.PI), -14); g.lineTo(23 * Math.cos(u * Math.PI), 9); g.lineTo(0, 10); g.fill(); }
      g.restore();
    });
    // 책상 (다리를 가림)
    g.fillStyle = dark ? '#6b4a3a' : '#c9925a'; rr(g, 0, deskY, W, H - deskY, 0); g.fill();
    g.fillStyle = dark ? '#8a5a3c' : '#e0ae72'; g.fillRect(0, deskY, W, 7);
    // 책상 위 소품: 스탠드, 컵(김), 작은 화분, 공책
    const lx = W - 46;
    g.fillStyle = dark ? '#ffd27a' : '#f2b84c'; g.fillRect(lx, deskY - 34, 3, 34); g.beginPath(); g.moveTo(lx - 12, deskY - 30); g.lineTo(lx + 16, deskY - 30); g.lineTo(lx + 8, deskY - 44); g.lineTo(lx - 4, deskY - 44); g.fill();
    if (dark) { const lg = g.createRadialGradient(lx + 2, deskY - 28, 2, lx + 2, deskY, 60); lg.addColorStop(0, 'rgba(255,220,140,.35)'); lg.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = lg; g.fillRect(lx - 60, deskY - 40, 120, 60); }
    const mx = cx - size * 0.62;
    g.fillStyle = '#fff'; rr(g, mx - 9, deskY - 16, 18, 16, 4); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(mx + 10, deskY - 8, 4.5, -1.3, 1.3); g.stroke();
    g.fillStyle = '#ff9fc0'; g.fillRect(mx - 9, deskY - 12, 18, 3);
    if (st.phase !== 'focus' || mode === 'rest') { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.5; for (let i = 0; i < 2; i++) { g.beginPath(); const y0 = deskY - 20; for (let y = 0; y < 14; y += 2) g.lineTo(mx - 3 + i * 6 + Math.sin(y * 0.5 + t * 3 + i) * 2, y0 - y); g.stroke(); } }
    if (mode === 'write' || mode === 'cheer') { // 공책과 연필
      g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(cx - 4, deskY + 3); g.lineTo(cx + 40, deskY + 3); g.lineTo(cx + 44, deskY + 12); g.lineTo(cx - 8, deskY + 12); g.fill();
      if (mode === 'write') { const px = cx + 12 + Math.sin(t * 6) * 10; g.strokeStyle = '#f2c94c'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(px, deskY + 6); g.lineTo(px + 8, deskY - 8); g.stroke(); }
    }
    // 뽀모도로 토마토 (이번 판 남은 양만큼 줄어드는 시계)
    const tx = 18, ty = deskY + 18;
    g.fillStyle = '#ff6b6b'; g.beginPath(); g.arc(tx + 6, ty, 9, 0, TAU); g.fill();
    g.fillStyle = '#5fcf70'; g.beginPath(); g.moveTo(tx + 1, ty - 9); g.lineTo(tx + 6, ty - 6); g.lineTo(tx + 11, ty - 9); g.lineTo(tx + 6, ty - 12); g.fill();
    // 졸 때 Zzz, 응원 때 반짝이, 쉴 때 음표
    g.font = '700 13px Pretendard, sans-serif'; g.textAlign = 'left';
    const hx = cx + size * 0.2, hy = feet - size * 0.95;
    if (mode === 'doze') for (let i = 0; i < 3; i++) { const u = ((t * 0.5 + i / 3) % 1); g.fillStyle = `rgba(179,168,212,${1 - u})`; g.font = `700 ${10 + u * 8}px Pretendard, sans-serif`; g.fillText('z', hx + u * 26, hy - u * 30); }
    if (mode === 'cheer') for (let i = 0; i < 5; i++) { const a = t * 2 + i * 1.26, r = size * 0.55; g.fillStyle = i % 2 ? '#ffd27a' : '#ff9fc0'; g.fillText('✦', cx + Math.cos(a) * r, feet - size * 0.6 + Math.sin(a) * r * 0.5); }
    if (mode === 'rest') { const u = (t * 0.4) % 1; g.fillStyle = `rgba(255,159,192,${1 - u})`; g.fillText('♪', hx + 8 + u * 10, hy - u * 24); }
    this.headX = hx; this.headY = hy;
  }
}

// 작은 얼굴 (친구 고르기 단추)
export function face(canvas, ch, drawBust) {
  const g = canvas.getContext('2d'), d = 2;
  canvas.width = 44 * d; canvas.height = 44 * d;
  g.scale(d, d); g.clearRect(0, 0, 44, 44);
  drawBust(g, ch, 22, 24, 40, { time: 1, happy: true });
}
