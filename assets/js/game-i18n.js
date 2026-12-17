/*
 * 게임 안 번역 (2026-12-17 사용자 요청). 게임 코드는 거의 건드리지 않는다.
 * 사용: 게임 index.html의 common.js 바로 다음에 <script src="../../assets/js/game-i18n.js"></script>
 *  - 언어가 한국어가 아니면 그 게임 폴더의 i18n/<언어>.js (window.KEMO_TR = { '한국어 틀': '번역' })를 불러온다.
 *  - 화면에 나오는 글을 바꿔치기한다: 캔버스 fillText/strokeText/measureText, innerHTML/textContent,
 *    새로 생긴 글자 노드와 title·aria-label·placeholder, alert/confirm/prompt, document.title.
 *  - 틀의 {}는 '아무 글자'. '{}층' → '{} floors'. 번역문에서 {0}{1}로 순서를 바꿀 수 있다. 잡힌 조각도 다시 번역한다.
 * 사전은 scratchpad의 도구가 아니라 각 게임의 i18n/*.js에 그대로 있다. 못 찾은 글은 window.__trMiss에 모인다 (시험용).
 */
(function () {
  var L = (window.Syasi && Syasi.lang) || 'ko';
  if (L === 'ko') return;
  var me = document.currentScript;
  var dir = (me && me.getAttribute('data-dict')) || 'i18n/';
  document.write('<script src="' + dir + L + '.js"><\/script>');

  var HAN = /[\uAC00-\uD7A3]/;
  var cache = new Map(), tpls = null, dict = null, miss = window.__trMiss = new Set();
  function esc(s) { return s.replace(/[.*+?^$()|[\]\\]/g, '\\$&'); }
  function prep() {
    dict = window.KEMO_TR || {};
    var shared = window.KEMO_TR_SHARED || {};
    for (var k in shared) if (!(k in dict)) dict[k] = shared[k];
    tpls = [];
    Object.keys(dict).forEach(function (k) {
      if (k.indexOf('{}') < 0) return;
      var lit = k.replace(/\{\}/g, '');
      if (!lit.trim()) return;
      var parts = k.split('{}').map(esc);
      tpls.push({ re: new RegExp('^' + parts.join('([\\s\\S]*?)') + '$'), out: dict[k], w: lit.length });
    });
    tpls.sort(function (a, b) { return b.w - a.w; });
  }
  function fill(out, caps) {
    var i = 0;
    return out.replace(/\{(\d*)\}/g, function (m, n) { var v = caps[n === '' ? i++ : +n]; return v == null ? '' : tr(v); });
  }
  // minW: 이보다 짧은 틀('{}냥', '{}·{}' 같은)은 건너뛴다 — 먼저 ' · ' 등으로 나눠 본 뒤에 쓴다
  function core(s, minW) {
    if (s in dict) return dict[s];
    for (var i = 0; i < tpls.length; i++) {
      if (minW && tpls[i].w < minW) break;
      var m = tpls[i].re.exec(s);
      if (m) return fill(tpls[i].out, m.slice(1));
    }
    return null;
  }
  // 번역 찾기 (못 찾으면 null). 긴 틀 → 조각으로 나누기 → 짧은 틀 → 앞의 그림 글자 떼기
  var SEPS = [' · ', ' / ', ', ', '. ', ' '];
  function tx(body) {
    var r = core(body, 3);
    if (r != null) return r;
    for (var j = 0; j < SEPS.length; j++) {
      if (body.indexOf(SEPS[j]) < 0) continue;
      var bits = body.split(SEPS[j]), ok = true;
      var outb = bits.map(function (b) { var bt = b.trim(); if (!HAN.test(bt)) return b; var t = tx(bt); if (t == null) ok = false; return t; });
      if (ok) return outb.join(SEPS[j]);
    }
    r = core(body);
    if (r != null) return r;
    var pm = body.match(/^([^\uAC00-\uD7A3\w]+)([\uAC00-\uD7A3][\s\S]*)$/);
    if (pm) { var r2 = tx(pm[2]); if (r2 != null) return pm[1] + r2; }
    return null;
  }
  function tr(s) {
    if (typeof s !== 'string' || !HAN.test(s)) return s;
    if (!dict) { if (!window.KEMO_TR) return s; prep(); }
    var c = cache.get(s);
    if (c !== undefined) return c;
    var lead = s.match(/^\s*/)[0], tail = s.match(/\s*$/)[0];
    var body = s.trim().replace(/\s+/g, ' '), r = tx(body);
    if (r == null && s.indexOf('\n') >= 0) {
      // 줄마다 따로 (게임이 줄을 나눠 그리는 글)
      r = s.trim().split('\n').map(function (l) { l = l.trim().replace(/\s+/g, ' '); if (!HAN.test(l)) return l; var t = tx(l); if (t == null) { miss.add(l); return l; } return t; }).join('\n');
    } else if (r == null) { miss.add(body); r = body; }
    r = lead + r + tail;
    if (cache.size > 4000) cache.clear();
    cache.set(s, r);
    return r;
  }
  window.KemoTr = tr;

  // ── 캔버스 ──
  var P = CanvasRenderingContext2D.prototype;
  ['fillText', 'strokeText', 'measureText'].forEach(function (fn) {
    var orig = P[fn];
    P[fn] = function (t) { var a = arguments; a[0] = tr(typeof t === 'number' ? t : String(t)); return orig.apply(this, a); };
  });
  if (window.OffscreenCanvasRenderingContext2D) ['fillText', 'strokeText', 'measureText'].forEach(function (fn) {
    var Q = OffscreenCanvasRenderingContext2D.prototype, orig = Q[fn];
    Q[fn] = function (t) { var a = arguments; a[0] = tr(String(t)); return orig.apply(this, a); };
  });

  // ── 글자 노드 ──
  var ATTR = ['title', 'aria-label', 'placeholder', 'alt'];
  var busy = false;
  function code(n) { var p = n.parentNode; return p && p.nodeType === 1 && /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(p.tagName); }
  function walk(n) {
    if (n.nodeType === 3) { if (HAN.test(n.data) && !code(n)) { var t = tr(n.data); if (t !== n.data) n.data = t; } return; }
    if (n.nodeType !== 1 && n.nodeType !== 11) return;
    if (n.nodeType === 1) {
      var tag = n.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'NOSCRIPT') return;
      for (var i = 0; i < ATTR.length; i++) {
        var v = n.getAttribute(ATTR[i]);
        if (v && HAN.test(v)) { var tv = tr(v); if (tv !== v) n.setAttribute(ATTR[i], tv); }
      }
      if ((tag === 'INPUT' || tag === 'BUTTON') && n.value && HAN.test(n.value) && n.type !== 'text') { var nv = tr(n.value); if (nv !== n.value) n.value = nv; }
    }
    for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
  }
  function run(fn) { if (busy) return fn(); busy = true; try { return fn(); } finally { busy = false; } }
  // innerHTML/textContent를 넣는 순간 바로 바꾼다 (게임이 곧바로 크기를 재도 번역된 글로)
  var EP = Element.prototype, ih = Object.getOwnPropertyDescriptor(EP, 'innerHTML');
  if (ih && ih.set) Object.defineProperty(EP, 'innerHTML', { configurable: true, enumerable: ih.enumerable, get: ih.get,
    set: function (v) { ih.set.call(this, v); if (HAN.test(v)) { var el = this; run(function () { walk(el); }); } } });
  var NP = Node.prototype, tc = Object.getOwnPropertyDescriptor(NP, 'textContent');
  if (tc && tc.set) Object.defineProperty(NP, 'textContent', { configurable: true, enumerable: tc.enumerable, get: tc.get,
    set: function (v) { tc.set.call(this, (this.nodeType === 1 && this.tagName !== 'SCRIPT' && this.tagName !== 'STYLE') ? tr(v == null ? '' : String(v)) : v); } });
  var HP = HTMLElement.prototype, it = Object.getOwnPropertyDescriptor(HP, 'innerText');
  if (it && it.set) Object.defineProperty(HP, 'innerText', { configurable: true, enumerable: it.enumerable, get: it.get,
    set: function (v) { it.set.call(this, tr(v == null ? '' : String(v))); } });
  // 그 밖에 붙는 노드는 지켜보다가
  var mo = new MutationObserver(function (list) {
    if (busy) return;
    run(function () {
      list.forEach(function (m) {
        if (m.type === 'characterData') { if (HAN.test(m.target.data) && !code(m.target)) { var t = tr(m.target.data); if (t !== m.target.data) m.target.data = t; } }
        else if (m.type === 'attributes') { var v = m.target.getAttribute(m.attributeName); if (v && HAN.test(v)) { var tv = tr(v); if (tv !== v) m.target.setAttribute(m.attributeName, tv); } }
        else m.addedNodes.forEach(walk);
      });
    });
  });
  mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });

  // ── 창 ──
  ['alert', 'confirm', 'prompt'].forEach(function (fn) {
    var orig = window[fn];
    window[fn] = function (m) { var a = arguments; a[0] = tr(m == null ? '' : String(m)); if (fn === 'prompt' && a[1]) a[1] = tr(String(a[1])); return orig.apply(window, a); };
  });
  var td = Object.getOwnPropertyDescriptor(Document.prototype, 'title');
  if (td && td.set) Object.defineProperty(document, 'title', { configurable: true, get: function () { return td.get.call(document); }, set: function (v) { td.set.call(document, tr(String(v))); } });
  // 나가기 확인 문구
  var lg;
  try {
    Object.defineProperty(window, 'syasiLeaveGuard', { configurable: true, get: function () { return lg && function () { return tr(lg.apply(this, arguments)); }; }, set: function (f) { lg = f; } });
  } catch (e) {}
  document.addEventListener('DOMContentLoaded', function () {
    run(function () { walk(document.body); });
    if (HAN.test(document.title)) td.set.call(document, tr(document.title));
  });
})();
