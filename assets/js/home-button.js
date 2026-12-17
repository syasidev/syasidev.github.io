/*
 * 폴더형 게임/도구에 "← 케모미미 프렌즈" 버튼을 띄운다 (왼쪽 위, 작고 반투명. 모든 게임 같은 자리, 2026-12-15 사용자 요청).
 * 사용: <script src="../../assets/js/home-button.js"></script>
 *  - data-home: 돌아갈 주소 (기본 ../../)
 *  - data-pos="bottom": 왼쪽 아래 (상단 바가 있는 소개·순위 페이지)
 * 나가기 전에 확인이 필요하면 페이지에서 window.syasiLeaveGuard 함수를 정의한다.
 * 함수가 문자열을 돌려주면 그 문구로 확인 창을 띄우고, 빈 값이면 바로 나간다.
 */
(function () {
  var script = document.currentScript;
  var href = (script && script.getAttribute('data-home')) || '../../';
  var bottom = script && script.getAttribute('data-pos') === 'bottom';

  var CSS = '.syasi-home{position:fixed;z-index:2147483000;left:max(12px,env(safe-area-inset-left));' +
    (bottom ? 'bottom:max(12px,env(safe-area-inset-bottom));' : 'top:max(8px,env(safe-area-inset-top));') +
    'display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border-radius:10px;' +
    'background:rgba(28,21,48,.82);color:#f3efff;border:1px solid rgba(255,159,192,.35);' +
    'font:600 13px/1 "Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;' +
    'text-decoration:none;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);' +
    'opacity:.72;transition:opacity .15s;-webkit-user-select:none;user-select:none}' +
    '.syasi-home:hover,.syasi-home:focus-visible{opacity:1;text-decoration:none;color:#fff}' +
    '.syasi-home:focus-visible{outline:2px solid #ff9fc0;outline-offset:2px}';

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
    document.body.appendChild(a);
  }

  if (document.body) add();
  else document.addEventListener('DOMContentLoaded', add);
})();
