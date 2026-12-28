// 케모미미 방 탈출: 장치 화면. 상태를 받아 HTML을 만든다. 누를 수 있는 곳은 data-m에 누른 것(JSON)을 적어 둔다
import { flow, beam, clues, spin, GEAR_R, L } from './logic.js';
const m = (v) => `data-m='${JSON.stringify(v)}'`;
const svg = (w, h, s, c = '') => `<svg class="w ${c}" viewBox="0 0 ${w} ${h}">${s}</svg>`;
const bt = (v, t, c = '', st = '') => `<button type="button" class="${c}" ${m(v)}${st ? ` style="${st}"` : ''}>${t}</button>`;
const sq = 'fill="#2a2147" stroke="#3f3466"';

export const W = {
  dial: (s, p) => `<div class="dials">${s.v.map((v, i) => `${p.gap === i ? '<i class="gap"></i>' : ''}<div class="dial">${p.head ? `<b class="hd">${p.head[i]}</b>` : ''}${bt([i, 1], '▲', 'ar')}<output>${p.set[v]}</output>${bt([i, -1], '▼', 'ar')}</div>`).join('')}</div>`,
  seq: (s, p) => `<div class="cnt">${p.a.map((_, i) => `<i class="${i < s.in.length ? 'on' : ''}"></i>`).join('')}</div><div class="${p.piano ? 'piano' : 'keys'}">${p.b.map((b, i) => bt(i, b.t, 'k', `background:${b.c}`)).join('')}</div>`,
  simon: (s, p) => `<div class="cnt">${p.a.map((_, i) => `<i class="${i < s.in.length ? 'on' : ''}"></i>`).join('')}</div><div class="keys two">${p.b.map((b, i) => bt(i, b.t, 'k', `background:${b.c}`)).join('')}</div><button type="button" class="btn small" data-show>▶︎ 다시 보기</button>`,
  pick: (s, p) => `<div class="picks">${p.o.map((o, i) => bt(i, o.t, 'pk', `border-color:${o.c}`)).join('')}</div>`,
  toggle: (s, p) => (p.near ? `<div class="lights" style="grid-template-columns:repeat(${p.w},1fr)">${s.v.map((v, i) => bt(i, p.fire ? '🔥' : '', 'lt' + (v ? ' on' : ''))).join('')}</div>` : `<div class="sws">${s.v.map((v, i) => bt(i, '<i></i>', 'sw' + (v ? ' on' : ''))).join('')}</div>`),
  slide: (s, p) => `<div class="slide">${s.v.map((v, i) => (v === 8 ? '<span></span>' : bt(i, `<svg viewBox="${(v % 3) * 40} ${((v / 3) | 0) * 40} 40 40">${p.pic}</svg>`, 'st'))).join('')}</div>`,
  pipe(s, p) {
    const w = p.g[0].length, h = p.g.length, f = flow(s, p), c = 60, on = p.elec ? '#ffe08a' : '#7fd4f5';
    let o = `<path d="M0 ${p.src * c + 30}h20" stroke="${on}" stroke-width="12"/><path d="M${w * c + 20} ${p.dst * c + 30}h20" stroke="${f.end ? on : '#6a6088'}" stroke-width="12"/>`;
    [...p.g.join('')].forEach((q, i) => { const a = (i % w) * c + 20, b = ((i / w) | 0) * c, z = spin(parseInt(q, 16), s.r[i]), col = f.on.has(i) ? on : '#6a6088'; o += `<g ${m(i)} transform="translate(${a} ${b})"><rect x="2" y="2" width="56" height="56" rx="8" ${sq}/>${[[1, 'V0'], [2, 'H60'], [4, 'V60'], [8, 'H0']].map(([k, d]) => (z & k ? `<path d="M30 30${d}" stroke="${col}" stroke-width="12"/>` : '')).join('')}<circle cx="30" cy="30" r="8" fill="${col}"/></g>`; });
    return svg(w * c + 40, h * c, o);
  },
  jugs(s, p) {
    const jug = (a, n, v, k) => `<g><rect x="${a}" y="${150 - n * 24}" width="70" height="${n * 24}" rx="8" fill="#2a2147" stroke="#b3a8d4" stroke-width="3"/><rect x="${a + 3}" y="${148 - v * 24}" width="64" height="${v * 24}" rx="4" fill="#7fd4f5"/>${Array.from({ length: n - 1 }, (_, i) => `<path d="M${a} ${150 - (i + 1) * 24}h14" stroke="#b3a8d4" stroke-width="2"/>`).join('')}<text x="${a + 35}" y="172" text-anchor="middle" font-size="16" fill="#f3efff">${v} / ${n}</text></g>`;
    return svg(260, 180, jug(35, p.cap[0], s.a) + jug(155, p.cap[1], s.b)) + `<div class="six">${[['fa', '채우기'], ['ab', '옮기기 ▶︎'], ['fb', '채우기'], ['ea', '비우기'], ['ba', '◀︎ 옮기기'], ['eb', '비우기']].map(([k, t]) => bt(k, t, 'btn small')).join('')}</div>`;
  },
  hanoi: (s, p) => svg(330, 170, s.p.map((g, k) => `<g ${m(k)}><rect x="${k * 110}" width="110" height="170" fill="${s.s === k ? 'rgba(255,159,192,.14)' : 'transparent'}" rx="10"/><ellipse cx="${k * 110 + 55}" cy="156" rx="50" ry="8" fill="${k === 2 ? '#ffd27a' : '#e8e0f4'}"/>${g.map((d, i) => { const up = s.s === k && i === g.length - 1 ? 16 : 0; return `<rect x="${k * 110 + 55 - 14 - d * 8}" y="${126 - i * 26 - up}" width="${28 + d * 16}" height="26" rx="6" fill="${['', '#a5e0b0', '#fff0c8', '#ff9fc0', '#a8704a'][d]}"/><rect x="${k * 110 + 55 - 14 - d * 8}" y="${126 - i * 26 - up}" width="${28 + d * 16}" height="7" rx="4" fill="#fff8"/>`; }).join('')}</g>`).join('')),
  clock(s) {
    const h = (s.h + s.m / 60) * 30, a = s.m * 6;
    return svg(200, 200, `<circle cx="100" cy="100" r="92" fill="#fff6df" stroke="#d9a94a" stroke-width="8"/>${Array.from({ length: 12 }, (_, i) => { const r = (i + 1) * Math.PI / 6; return `<text x="${100 + Math.sin(r) * 72}" y="${106 - Math.cos(r) * 72}" text-anchor="middle" font-size="17" font-weight="800" fill="#4a2f5a">${i + 1}</text>`; }).join('')}<path d="M100 100V56" stroke="#4a2f5a" stroke-width="8" stroke-linecap="round" transform="rotate(${h} 100 100)"/><path d="M100 100V36" stroke="#c23a6a" stroke-width="5" stroke-linecap="round" transform="rotate(${a} 100 100)"/><circle cx="100" cy="100" r="7" fill="#4a2f5a"/>`, 'sm') + `<div class="clk"><span>시</span>${bt(['h', -1], '−', 'ar')}${bt(['h', 1], '+', 'ar')}<span>분</span>${bt(['m', -5], '−', 'ar')}${bt(['m', 5], '+', 'ar')}</div>`;
  },
  weigh(s, p) {
    const d = L.weigh.sum(s, p) - p.a, r = Math.max(-14, Math.min(14, -d * 1.6)), q = r * Math.PI / 180, y = Math.sin(q) * 90;
    return svg(280, 170, `<path d="M140 40V150M100 156h80" stroke="#d9a94a" stroke-width="8" stroke-linecap="round"/><path d="M50 40H230" stroke="#ffd27a" stroke-width="7" stroke-linecap="round" transform="rotate(${r} 140 40)"/>${[-1, 1].map((k) => `<g transform="translate(${140 + k * 90} ${40 + k * y})"><path d="M0 0L-34 62H34Z" fill="none" stroke="#ffd27a" stroke-width="2"/><ellipse cy="64" rx="42" ry="7" fill="#d9a94a"/>${k > 0 ? `<text y="58" font-size="34" text-anchor="middle">${p.e}</text>` : p.w.filter((_, i) => s.v[i]).map((w, i) => `<circle cx="${-26 + (i % 3) * 26}" cy="${50 - ((i / 3) | 0) * 22}" r="11" fill="#ff9fc0"/><text x="${-26 + (i % 3) * 26}" y="${55 - ((i / 3) | 0) * 22}" font-size="13" font-weight="800" text-anchor="middle" fill="#4a1f3a">${w}</text>`).join('')}</g>`).join('')}`) + `<div class="keys">${p.w.map((w, i) => bt(i, w, 'k wt' + (s.v[i] ? ' on' : ''))).join('')}</div>`;
  },
  mirror(s, p) {
    const w = p.g[0].length, h = p.g.length, c = 56, b = beam(s, p);
    let o = '';
    s.g.forEach((q, i) => { const a = (i % w) * c + 24, y = ((i / w) | 0) * c; o += `<g ${q === '/' || q === '\\' ? m(i) : ''} transform="translate(${a} ${y})"><rect x="2" y="2" width="52" height="52" rx="7" ${q === '#' ? 'fill="#5a4a7a"' : sq}/>${q === '*' ? `<text x="28" y="39" font-size="30" text-anchor="middle">${b.hit ? '🌟' : '⭐'}</text>` : ''}</g>`; });
    o += `<polyline points="0,${p.src * c + 28} ${b.pts.map(([a, y]) => `${Math.max(12, Math.min(w * c + 36, a * c + 52))},${Math.max(0, Math.min(h * c, y * c + 28))}`).join(' ')}" fill="none" stroke="#fff3a8" stroke-width="5" stroke-linejoin="round" pointer-events="none" opacity=".9"/>`;
    s.g.forEach((q, i) => { if (q === '/' || q === '\\') { const a = (i % w) * c + 24, y = ((i / w) | 0) * c; o += `<path transform="translate(${a} ${y})" d="${q === '/' ? 'M12 44L44 12' : 'M12 12L44 44'}" stroke="#9fd8ff" stroke-width="7" stroke-linecap="round" pointer-events="none"/>`; } });
    return svg(w * c + 48, h * c, o);
  },
  nono(s, p) {
    const n = p.a.length, c = clues(p.a.map((r) => [...r].map((q) => +(q === '#')))), k = 40, a = 52;
    return svg(a + n * k + 4, a + n * k + 4, c.c.map((l, i) => l.map((v, j) => `<text x="${a + i * k + 20}" y="${a - 8 - (l.length - 1 - j) * 18}" text-anchor="middle" font-size="16" font-weight="700" fill="#ffd27a">${v}</text>`).join('')).join('') + c.r.map((l, i) => `<text x="${a - 8}" y="${a + i * k + 26}" text-anchor="end" font-size="16" font-weight="700" fill="#ffd27a">${l.join(' ')}</text>`).join('') + s.v.map((v, i) => `<g ${m(i)} transform="translate(${a + (i % n) * k} ${a + ((i / n) | 0) * k})"><rect x="1.5" y="1.5" width="37" height="37" rx="5" fill="${v === 1 ? '#ff7ba8' : '#2a2147'}" stroke="#5a4a88"/>${v === 2 ? '<path d="M13 13l14 14M27 13L13 27" stroke="#8a7ab0" stroke-width="3"/>' : ''}</g>`).join(''));
  },
  order: (s, p) => `<div class="order">${s.o.map((v, i) => bt(i, p.art[v], 'od' + (s.s === i ? ' on' : ''))).join('')}</div>`,
  dots: (s, p) => svg(244, 170, `<rect width="244" height="170" rx="10" fill="#141c48"/>${s.e.map((k) => { const [a, b] = k.split('-'); return `<path d="M${p.st[a].join(' ')}L${p.st[b].join(' ')}" stroke="#ff9fc0" stroke-width="3"/>`; }).join('')}${p.st.map(([a, b], i) => `<g ${m(i)}><circle cx="${a}" cy="${b}" r="15" fill="transparent"/><circle cx="${a}" cy="${b}" r="${s.s === i ? 8 : 5}" fill="${s.s === i ? '#ff9fc0' : '#ffe9a8'}"/></g>`).join('')}`) + `<div class="row">${bt('r', '모두 지우기', 'btn small')}</div>`,
  gear(s, p) {
    const g = (r, c, n) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n, q = i % 2 ? r + 4 : r - 3, w = Math.PI / n * .42; d += `${i ? 'L' : 'M'}${Math.cos(a - w) * q} ${Math.sin(a - w) * q}L${Math.cos(a + w) * q} ${Math.sin(a + w) * q}`; } return `<path d="${d}Z" fill="${c}"/><circle r="${r * .5}" fill="#0003"/><circle r="4" fill="#1a1430"/>`; };
    return svg(256, 128, `<rect width="256" height="128" rx="10" fill="#352a2a"/>${p.pos.map(([a, b], i) => `<g ${m(i)} transform="translate(${a} ${b})">${g(GEAR_R[s.v[i]], ['#d9a94a', '#b9c8d8', '#c9704a'][i % 3], [8, 12, 16][s.v[i]])}<circle r="18" fill="transparent"/></g>`).join('')}${p.pos.slice(1).map((_, i) => { const A = p.pos[i], B = p.pos[i + 1]; return `<circle cx="${(A[0] + B[0]) / 2}" cy="121" r="4" fill="${L.gear.fit(s, p, i) ? '#6fdc8c' : '#5a4a4a'}"/>`; }).join('')}`);
  },
  stroke(s, p) {
    const w = p.g[0].length, h = p.g.length, c = 54, xy = (i) => [(i % w) * c + 27, ((i / w) | 0) * c + 27];
    return svg(w * c, h * c, [...p.g.join('')].map((q, i) => { const [a, b] = xy(i), k = s.v.indexOf(i); return q === '#' ? `<text x="${a}" y="${b + 11}" font-size="32" text-anchor="middle">🌻</text>` : `<g ${m(i)}><rect x="${a - 24}" y="${b - 24}" width="48" height="48" rx="14" fill="${k >= 0 ? '#7a9a5a' : '#8a8078'}"/></g>`; }).join('') + `<polyline points="${s.v.map((i) => xy(i).join(',')).join(' ')}" fill="none" stroke="#ffe9a8" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/><text x="${xy(s.v[s.v.length - 1])[0]}" y="${xy(s.v[s.v.length - 1])[1] + 10}" font-size="28" text-anchor="middle" pointer-events="none">🐰</text>`) + `<div class="row">${bt('r', '처음부터', 'btn small')}</div>`;
  }
};
