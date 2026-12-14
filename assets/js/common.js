/* 샤시데브 공용 스크립트: 테마, 저장소, 토스트, 랜덤 */
(function () {
  var THEME_KEY = 'syasidev-theme';
  var root = document.documentElement;

  var saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
  root.dataset.theme = saved || (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

  function paintToggles() {
    document.querySelectorAll('.theme-toggle').forEach(function (b) {
      b.textContent = root.dataset.theme === 'dark' ? '☀️' : '🌙';
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    paintToggles();
    var bar = document.querySelector('.topbar');
    if (bar) {
      var onScroll = function () { bar.classList.toggle('scrolled', window.scrollY > 4); };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
    document.querySelectorAll('.theme-toggle').forEach(function (b) {
      b.addEventListener('click', function () {
        root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem(THEME_KEY, root.dataset.theme); } catch (e) {}
        paintToggles();
      });
    });
  });

  // 게임/도구 페이지를 열면 '최근 본 것'에 기록 (최대 12개)
  var visited = location.pathname.match(/(games|tools)\/[^\/]+\.html$/);
  if (visited) {
    try {
      var list = JSON.parse(localStorage.getItem('syasidev:recent') || '[]').filter(function (h) { return h !== visited[0]; });
      list.unshift(visited[0]);
      localStorage.setItem('syasidev:recent', JSON.stringify(list.slice(0, 12)));
    } catch (e) {}
  }

  var toastEl, toastTimer;

  window.Syasi = {
    get: function (key, fallback) {
      try {
        var v = localStorage.getItem('syasidev:' + key);
        return v === null ? fallback : JSON.parse(v);
      } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try { localStorage.setItem('syasidev:' + key, JSON.stringify(value)); } catch (e) {}
    },
    toast: function (msg) {
      if (!toastEl) {
        toastEl = document.createElement('div');
        toastEl.className = 'toast';
        toastEl.setAttribute('role', 'status');
        document.body.appendChild(toastEl);
      }
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1800);
    },
    copy: function (text) {
      var done = function () { Syasi.toast('복사했어요 📋'); };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
      } else { fallbackCopy(text); done(); }
    },
    /* 0 이상 n 미만의 정수 */
    randInt: function (n) {
      if (window.crypto && crypto.getRandomValues) {
        var limit = Math.floor(0x100000000 / n) * n, buf = new Uint32Array(1);
        do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
        return buf[0] % n;
      }
      return Math.floor(Math.random() * n);
    },
    shuffle: function (arr) {
      var a = arr.slice();
      for (var i = a.length - 1; i > 0; i--) {
        var j = Syasi.randInt(i + 1), t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    },
    /* 다시 재생되도록 애니메이션 클래스를 붙였다 뗀다 */
    flash: function (el, cls) {
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
    }
  };

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    ta.remove();
  }
})();
