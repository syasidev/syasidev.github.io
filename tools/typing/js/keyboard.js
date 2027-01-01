// 화면 키보드: 다음에 누를 키를 빛내고, 손가락마다 색. 기록 화면에서는 약한 키 지도.
import { ROWS, FINGER_OF, DUBEOL, physKey, shiftSide, FINGER_NAMES } from './hangul.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function buildKeyboard(el, lang) {
  const row = (r, i) => {
    let h = '';
    if (i === 0) h += '';
    if (i === 3) h += `<span class="k wide f0 shift" data-k="ShiftL">Shift</span>`;
    if (i === 2) h += `<span class="k mid f0 cap" data-k="Caps">Caps</span>`;
    if (i === 1) h += `<span class="k mid f0 tab" data-k="Tab">Tab</span>`;
    for (const [k, s] of r) {
      const f = FINGER_OF[k];
      let main, sub = '';
      if (lang === 'ko' && DUBEOL[k]) {
        main = DUBEOL[k];
        const sj = DUBEOL[s];
        sub = `<i class="sh">${sj && sj !== DUBEOL[k] ? sj : ''}</i><i class="la">${k.toUpperCase()}</i>`;
      } else if (/[a-z]/.test(k)) main = k.toUpperCase();
      else { main = k; sub = `<i class="sh">${esc(s)}</i>`; }
      const home = lang && (k === 'f' || k === 'j') ? ' home' : '';
      h += `<span class="k f${f}${home}" data-k="${esc(k)}"><b>${esc(main)}</b>${sub}</span>`;
    }
    if (i === 0) h += `<span class="k mid f7 bs" data-k="BS">⌫</span>`;
    if (i === 2) h += `<span class="k wide f7 enter" data-k="ENTER">Enter</span>`;
    if (i === 3) h += `<span class="k wide f7 shift" data-k="ShiftR">Shift</span>`;
    return `<div class="krow r${i}">${h}</div>`;
  };
  el.innerHTML = ROWS.map(row).join('') + `<div class="krow r4"><span class="k space f8" data-k=" ">${lang === 'ko' ? '띄어쓰기' : 'Space'}</span></div>`;
  el.dataset.lang = lang;
}

/** 다음 키 빛내기. k = 목표 키(자모·글자), 'BS', 'ENTER'. 돌려줌: 안내 글 */
export function highlight(el, k) {
  el.querySelectorAll('.k.hot').forEach((n) => n.classList.remove('hot'));
  if (k == null) return '';
  const lit = (d) => { const n = el.querySelector(`[data-k="${CSS.escape(d)}"]`); if (n) n.classList.add('hot'); };
  if (k === 'BS') { lit('BS'); return '틀린 곳을 지워요 (⌫)'; }
  if (k === 'ENTER') { lit('ENTER'); return '줄 끝! Enter나 띄어쓰기로 다음 줄'; }
  const p = physKey(k);
  if (!p) return '';
  lit(p.key);
  const label = k === ' ' ? '띄어쓰기' : k;
  if (p.shift) {
    const side = shiftSide(p.key);
    lit(side === 'L' ? 'ShiftL' : 'ShiftR');
    return `${label} · ${side === 'L' ? '왼손 새끼로 Shift' : '오른손 새끼로 Shift'} + ${FINGER_NAMES[FINGER_OF[p.key]]}`;
  }
  return `${label} · ${FINGER_NAMES[FINGER_OF[p.key]]}`;
}

/** 약한 키 지도: stat = { 키: {n, e} } → 키마다 틀린 비율로 색 */
export function heat(el, stat) {
  const byPhys = {};
  for (const [k, s] of Object.entries(stat || {})) {
    const p = physKey(k);
    if (!p || k === ' ') continue;
    const t = byPhys[p.key] || (byPhys[p.key] = { n: 0, e: 0 });
    t.n += s.n; t.e += s.e;
  }
  el.classList.add('heat');
  el.querySelectorAll('.k').forEach((n) => {
    const s = byPhys[n.dataset.k];
    n.style.removeProperty('--heat');
    n.removeAttribute('title');
    if (!s || s.n < 3) return;
    const r = s.e / s.n;
    n.style.setProperty('--heat', Math.min(1, r * 6).toFixed(2));
    n.title = `${Math.round(r * 1000) / 10}% 틀림 (${s.e}/${s.n})`;
  });
}
