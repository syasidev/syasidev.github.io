/*
 * 폴더형 게임/도구에 "← 케모미미 프렌즈" 버튼을 띄운다 (왼쪽 위, 작고 반투명. 모든 게임 같은 자리, 2026-12-15 사용자 요청).
 * 사용: <script src="../../assets/js/home-button.js"></script>
 *  - data-home: 돌아갈 주소 (기본 ../../)
 *  - data-pos="bottom": 왼쪽 아래 (상단 바가 있는 소개·순위 페이지)
 * 나가기 전에 확인이 필요하면 페이지에서 window.syasiLeaveGuard 함수를 정의한다.
 * 함수가 문자열을 돌려주면 그 문구로 확인 창을 띄우고, 빈 값이면 바로 나간다.
 * 게임 화면(왼쪽 위)에는 옆에 📤 공유 버튼도 붙는다: assets/js/share.mjs의 기록 카드 (2026-12-17).
 * 결과 화면에는 <button data-syasi-share data-record="32층">을 두면 이번 판 기록으로 공유한다.
 * 게임은 window.syasiShareRecord = () => ({ record: '32층' }) 처럼 이번 판 기록을 알려 줄 수 있다 (없으면 내 최고 기록).
 */
(function () {
  var script = document.currentScript;
  var href = (script && script.getAttribute('data-home')) || '../../';
  var bottom = script && script.getAttribute('data-pos') === 'bottom';

  var CSS = '.syasi-homebar{position:fixed;z-index:2147483000;left:max(12px,env(safe-area-inset-left));display:flex;gap:6px;' +
    (bottom ? 'bottom:max(12px,env(safe-area-inset-bottom));' : 'top:max(8px,env(safe-area-inset-top));') + '}' +
    '.syasi-home{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border-radius:10px;' +
    'background:rgba(28,21,48,.82);color:#f3efff;border:1px solid rgba(255,159,192,.35);' +
    'font:600 13px/1 "Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;' +
    'text-decoration:none;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);' +
    'opacity:.72;transition:opacity .15s;-webkit-user-select:none;user-select:none}' +
    '.syasi-home:hover,.syasi-home:focus-visible{opacity:1;text-decoration:none;color:#fff}' +
    '.syasi-home:focus-visible{outline:2px solid #ff9fc0;outline-offset:2px}' +
    'button.syasi-home{width:32px;padding:0;justify-content:center;cursor:pointer}';

  function add() {
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    var a = document.createElement('a');
    a.className = 'syasi-home';
    a.href = href;
    var lang = (window.Syasi && Syasi.lang) || 'ko';
    var NAME = { ko: '케모미미 프렌즈', en: 'Kemomimi Friends', ja: 'ケモミミフレンズ', zh: '兽耳朋友' }[lang] || '케모미미 프렌즈';
    var BACK = { ko: '케모미미 프렌즈 메인으로 돌아가기', en: 'Back to Kemomimi Friends', ja: 'ケモミミフレンズのトップへ戻る', zh: '返回兽耳朋友首页' }[lang];
    a.setAttribute('aria-label', BACK);
    a.innerHTML = '<span aria-hidden="true">←</span><img src="' + href + 'assets/favicon.svg" alt="" width="16" height="16" style="border-radius:4px">' + NAME;
    // 게임의 터치/마우스 조작으로 이벤트가 새어 나가지 않게
    ['pointerdown', 'mousedown', 'touchstart'].forEach(function (t) {
      a.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true });
    });
    a.addEventListener('click', function (e) {
      if (typeof window.syasiLeaveGuard !== 'function') return;
      var msg = '';
      try { msg = window.syasiLeaveGuard(); } catch (err) {}
      if (msg && !window.confirm(msg)) e.preventDefault();
    });
    var bar = document.createElement('div');
    bar.className = 'syasi-homebar';
    bar.appendChild(a);
    if (!bottom) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'syasi-home';
      b.setAttribute('aria-label', { ko: '기록 공유', en: 'Share my record', ja: '記録をシェア', zh: '分享记录' }[lang] || '기록 공유');
      b.title = b.getAttribute('aria-label');
      b.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 8 5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>';
      ['pointerdown', 'mousedown', 'touchstart'].forEach(function (t) {
        b.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true });
      });
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        b.blur();
        var o = {};
        try { if (typeof window.syasiShareRecord === 'function') o = window.syasiShareRecord() || {}; } catch (err) {}
        share(o);
      });
      bar.appendChild(b);
    }
    document.body.appendChild(bar);
  }

  function share(o) {
    import(new URL(href + 'assets/js/share.mjs', location.href).href).then(function (m) { return m.shareResult(o); })
      .catch(function () { if (window.Syasi && Syasi.share) Syasi.share(document.title, '', location.href); });
  }
  // 결과 화면의 공유 버튼: <button data-syasi-share data-record="32층">📤 결과 공유</button>
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-syasi-share]');
    if (!b) return;
    e.stopPropagation();
    share({ record: b.getAttribute('data-record') || '', label: b.getAttribute('data-label') || '' });
  }, true);

  if (document.body) add();
  else document.addEventListener('DOMContentLoaded', add);
})();
