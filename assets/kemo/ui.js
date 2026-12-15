// 케모미미 프렌즈 공용: 게임 화면 틀 (창 띄우기, 캔버스 크기, 저장, 입력 보조)
export const FONT = '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
export const C = { bg: '#1a1430', panel: '#221a3b', panel2: '#2a2147', line: '#3f3466', text: '#f3efff', muted: '#b3a8d4', pink: '#ff9fc0', accent: '#e0588a', gold: '#ffd27a', good: '#6fdc8c', bad: '#ff7b8a', sky: '#8fc4f0' };

const $ = (id) => document.getElementById(id);

// 창 (index.html에 #screen > #screenBox, #pauseBtn 이 있어야 함)
export function show(html, cls = '') {
  $('screen').hidden = false;
  const box = $('screenBox');
  box.className = 'box ' + cls;
  box.innerHTML = html;
  box.scrollTop = 0;
  const pb = $('pauseBtn'); if (pb) pb.hidden = true;
}
export function hide() { $('screen').hidden = true; }
export function bind(map) {
  $('screenBox').onclick = (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const f = map[b.dataset.act];
    if (f) f(b, e);
  };
}
export function pauseButton(show, onClick) {
  const pb = $('pauseBtn');
  if (!pb) return;
  pb.hidden = !show;
  if (onClick) pb.onclick = onClick;
}

// 캔버스: 화면 크기에 맞추고 DPR 처리. onResize(W, H) 호출
export function canvas(id = 'cv', onResize) {
  const cv = $(id), ctx = cv.getContext('2d');
  const st = { cv, ctx, W: 0, H: 0, DPR: 1 };
  function fit() {
    st.DPR = Math.min(2, window.devicePixelRatio || 1);
    st.W = window.innerWidth; st.H = window.innerHeight;
    cv.width = Math.round(st.W * st.DPR); cv.height = Math.round(st.H * st.DPR);
    if (onResize) onResize(st.W, st.H);
  }
  window.addEventListener('resize', fit);
  fit();
  st.begin = () => ctx.setTransform(st.DPR, 0, 0, st.DPR, 0, 0);
  return st;
}

// 작은 캔버스(미리보기 등)에 그리기
export function paint(el, w, h, fn) {
  if (!el) return;
  const d = Math.min(2, window.devicePixelRatio || 1);
  el.width = w * d; el.height = h * d; el.style.width = w + 'px'; el.style.height = h + 'px';
  const x = el.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
  fn(x, w, h);
}

// 저장 (JSON)
export function load(key, def) {
  try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? def : v; } catch (e) { return def; }
}
export function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }

export function toast(msg) { if (window.Syasi) Syasi.toast(msg); }

// 매 프레임 루프. fn(dt, now). dt는 최대 0.05초
export function loop(fn) {
  let last = null;
  function f(now) {
    const dt = last == null ? 0 : Math.min(0.05, (now - last) / 1000);
    last = now;
    fn(dt, now / 1000);
    requestAnimationFrame(f);
  }
  requestAnimationFrame(f);
  return { reset() { last = null; } };
}

// 터치 기기인지
export const isTouch = () => matchMedia('(pointer: coarse)').matches;

export function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
export function rand(a, b) { return a + Math.random() * (b - a); }
export function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

// 캔버스 글자 (테두리 있는)
export function label(ctx, text, x, y, o = {}) {
  ctx.font = `${o.weight || 800} ${o.size || 18}px ${FONT}`;
  ctx.textAlign = o.align || 'center';
  ctx.textBaseline = o.base || 'middle';
  if (o.stroke !== false) { ctx.lineJoin = 'round'; ctx.lineWidth = o.lw || 4; ctx.strokeStyle = o.stroke || 'rgba(20,12,40,.9)'; ctx.strokeText(text, x, y); }
  ctx.fillStyle = o.color || '#fff';
  ctx.fillText(text, x, y);
}
