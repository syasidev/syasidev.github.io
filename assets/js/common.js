/* 케모미미 프렌즈 공용 스크립트: 테마, 저장소, 토스트, 랜덤 */
(function () {
  var THEME_KEY = 'syasidev-theme';
  var root = document.documentElement;

  // 클라우드 저장 (구글 로그인했을 때만, cloud.js). 게임이 저장을 읽기 전에 지금 저장 상태를 적어 두고
  // localStorage에 쓸 때마다 표시해 둔다. 실제 주고받기는 cloud.js가 한다
  var BASE = ((document.currentScript && document.currentScript.src) || '').replace(/js\/common\.js(\?.*)?$/, '');
  function cloudHash(s) {
    if (s == null) return '-';
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0, c; i < s.length; i++) { c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36) + '.' + s.length;
  }
  function bootCloud() {
    if (window.__kemoCloud) return;
    var st = { hash: cloudHash, start: {}, dirty: {}, base: BASE };
    window.__kemoCloud = st;
    try {
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); st.start[k] = cloudHash(localStorage.getItem(k)); }
      var P = Storage.prototype, set = P.setItem, rem = P.removeItem;
      var mark = function (store, k) {
        if (store !== window.localStorage) return;
        if (!st.dirty[k]) st.dirty[k] = Date.now();
        if (window.KemoCloud) window.KemoCloud.touch(k);
      };
      // block: 클라우드에서 받은 저장으로 새로고침하기 직전, 게임이 옛 저장을 다시 쓰지 못하게 막는다
      P.setItem = function (k, v) { if (st.block && this === window.localStorage) return; set.call(this, k, v); mark(this, String(k)); };
      P.removeItem = function (k) { if (st.block && this === window.localStorage) return; rem.call(this, k); mark(this, String(k)); };
    } catch (e) {}
    ['js/auth.js', 'js/cloud.js'].forEach(function (f) {
      var s = document.createElement('script'); s.src = BASE + f; s.async = false;
      document.head.appendChild(s);
    });
  }
  window.__kemoBootCloud = bootCloud;
  try { if ((JSON.parse(localStorage.getItem('syasidev:lb-auth')) || {}).google) bootCloud(); } catch (e) {}

  var saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
  // 기본은 밤하늘(dark). 밝은 화면은 버튼으로 고른다
  root.dataset.theme = saved || 'dark';

  var SUN = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 12a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm0-1.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm5.657-8.157a.75.75 0 0 1 0 1.061l-1.061 1.06a.749.749 0 1 1-1.06-1.06l1.06-1.06a.75.75 0 0 1 1.061 0Zm-9.193 9.193a.75.75 0 0 1 0 1.06l-1.06 1.061a.75.75 0 1 1-1.061-1.06l1.06-1.061a.75.75 0 0 1 1.061 0ZM8 0a.75.75 0 0 1 .75.75v1.5a.75.75 0 0 1-1.5 0V.75A.75.75 0 0 1 8 0ZM3 8a.75.75 0 0 1-.75.75H.75a.75.75 0 0 1 0-1.5h1.5A.75.75 0 0 1 3 8Zm13 0a.75.75 0 0 1-.75.75h-1.5a.75.75 0 0 1 0-1.5h1.5A.75.75 0 0 1 16 8Zm-8 5a.75.75 0 0 1 .75.75v1.5a.75.75 0 0 1-1.5 0v-1.5A.75.75 0 0 1 8 13Zm3.536-1.464a.75.75 0 0 1 1.06 0l1.061 1.06a.75.75 0 0 1-1.06 1.061l-1.061-1.06a.75.75 0 0 1 0-1.061ZM2.343 2.343a.75.75 0 0 1 1.061 0l1.06 1.061a.751.751 0 0 1-1.06 1.06l-1.06-1.06a.75.75 0 0 1 0-1.06Z"/></svg>';
  var MOON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.598 1.591a.749.749 0 0 1 .785-.175 7.001 7.001 0 1 1-8.967 8.967.75.75 0 0 1 .961-.96 5.5 5.5 0 0 0 7.046-7.046.75.75 0 0 1 .175-.786Zm1.616 1.945a7 7 0 0 1-7.678 7.678 5.499 5.499 0 1 0 7.678-7.678Z"/></svg>';

  function paintToggles() {
    document.querySelectorAll('.theme-toggle').forEach(function (b) {
      b.innerHTML = root.dataset.theme === 'dark' ? SUN : MOON;
    });
  }

  // 언어: 한국어·영어·일본어·중국어. 고른 적이 없으면 브라우저 언어를 따른다 (그 밖은 영어). 홈·소개·순위·홈 버튼만 번역이 있다
  var LANG_KEY = 'syasidev:lang', lang = null;
  try { lang = JSON.parse(localStorage.getItem(LANG_KEY)); } catch (e) {}
  var LANGS = { ko: '한국어', en: 'English', ja: '日本語', zh: '中文' }, SHORT = { ko: '한', en: 'EN', ja: '日', zh: '中' };
  if (!LANGS[lang]) {
    var nl = (navigator.language || 'ko').toLowerCase();
    lang = /^ko/.test(nl) ? 'ko' : /^ja/.test(nl) ? 'ja' : /^zh/.test(nl) ? 'zh' : 'en';
  }
  root.lang = lang === 'zh' ? 'zh-Hans' : lang;

  document.addEventListener('DOMContentLoaded', function () {
    paintToggles();
    // 언어 고르기: 누르면 네 언어 메뉴가 뜬다 (2026-12-17 일본어·중국어 추가)
    document.querySelectorAll('.lang-toggle').forEach(function (b) {
      b.textContent = SHORT[lang];
      b.setAttribute('aria-label', 'Language · 언어 · 言語 · 语言');
      b.setAttribute('aria-haspopup', 'menu');
      b.title = b.getAttribute('aria-label');
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var old = document.querySelector('.lang-menu');
        if (old) { old.remove(); return; }
        var m = document.createElement('div');
        m.className = 'lang-menu'; m.setAttribute('role', 'menu');
        Object.keys(LANGS).forEach(function (k) {
          var it = document.createElement('button');
          it.type = 'button'; it.setAttribute('role', 'menuitemradio'); it.setAttribute('aria-checked', String(k === lang));
          it.lang = k; it.textContent = LANGS[k];
          it.addEventListener('click', function () {
            try { localStorage.setItem(LANG_KEY, JSON.stringify(k)); } catch (err) {}
            location.reload();
          });
          m.appendChild(it);
        });
        var r = b.getBoundingClientRect();
        m.style.top = (r.bottom + 6) + 'px';
        m.style.right = Math.max(8, window.innerWidth - r.right) + 'px';
        document.body.appendChild(m);
        setTimeout(function () { document.addEventListener('click', function close() { m.remove(); document.removeEventListener('click', close); }); });
      });
    });
    document.querySelectorAll('.theme-toggle').forEach(function (b) {
      b.addEventListener('click', function () {
        root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem(THEME_KEY, root.dataset.theme); } catch (e) {}
        paintToggles();
      });
    });
  });

  // 게임/도구 페이지를 열면 '최근 본 것'에 기록 (최대 12개)
  // 작은 페이지는 'games/이름.html', 폴더형 프로젝트는 'games/이름/' 으로 기록한다
  var m = location.pathname.match(/((?:games|tools)\/[^\/]+?)(\.html|\/(?:index\.html)?)$/);
  if (m) {
    var visited = m[1] + (m[2] === '.html' ? '.html' : '/');
    try {
      var list = JSON.parse(localStorage.getItem('syasidev:recent') || '[]').filter(function (h) { return h !== visited; });
      list.unshift(visited);
      localStorage.setItem('syasidev:recent', JSON.stringify(list.slice(0, 12)));
    } catch (e) {}
  }

  // 방문자 수와 플레이 횟수 (Firestore, 로그인 없이 +1만 허용하는 보안 규칙)
  //  - 방문: 브라우저마다 하루(한국 시각) 한 번 → stats/site, stats/day-날짜
  //  - 플레이: 게임/도구 페이지를 탭에서 처음 열 때 한 번 → plays/games-이름
  var STATS_DB = 'https://firestore.googleapis.com/v1/projects/kemomimi-25016/databases/(default)/documents';
  var STATS_DOC = 'projects/kemomimi-25016/databases/(default)/documents';
  function kstDay() { return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); }
  function playId(href) { return String(href).replace(/(\.html|\/)$/, '').replace('/', '-'); }
  function bump(paths) {
    return fetch(STATS_DB + ':commit', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
      body: JSON.stringify({ writes: paths.map(function (p) {
        return { update: { name: STATS_DOC + '/' + p, fields: {} }, updateMask: { fieldPaths: [] },
          updateTransforms: [{ fieldPath: 'n', increment: { integerValue: '1' } }] };
      }) })
    }).then(function (r) { return r.ok; }, function () { return false; });
  }
  var statsLive = /(^|\.)syasidev\.github\.io$/.test(location.hostname);
  try { if (sessionStorage.getItem('kemo-stats-test')) statsLive = true; } catch (e) {}
  if (statsLive) {
    try {
      var today = kstDay(), VK = 'syasidev:visit-day';
      if (localStorage.getItem(VK) !== today) {
        localStorage.setItem(VK, today);
        bump(['stats/site', 'stats/day-' + today]).then(function (ok) { if (!ok) try { localStorage.removeItem(VK); } catch (e) {} });
      }
      if (m) {
        var pid = playId(visited), PK = 'kemo-played:' + pid;
        if (!sessionStorage.getItem(PK)) { sessionStorage.setItem(PK, '1'); bump(['plays/' + pid]); }
      }
    } catch (e) {}
  }
  function intOf(doc) { return doc && doc.fields && doc.fields.n ? +doc.fields.n.integerValue || 0 : 0; }
  var statsP = null;
  function readStats() {
    if (statsP) return statsP;
    var day = 'stats/day-' + kstDay();
    var visits = fetch(STATS_DB + ':batchGet', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ documents: [STATS_DOC + '/stats/site', STATS_DOC + '/' + day] }) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (list) {
        var o = { total: 0, today: 0 };
        list.forEach(function (x) { if (!x.found) return; if (/\/stats\/site$/.test(x.found.name)) o.total = intOf(x.found); else o.today = intOf(x.found); });
        return o;
      });
    var plays = fetch(STATS_DB + '/plays?pageSize=300')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        var o = {};
        (d.documents || []).forEach(function (doc) { o[doc.name.split('/').pop()] = intOf(doc); });
        return o;
      });
    statsP = Promise.all([visits.catch(function () { return null; }), plays.catch(function () { return null; })])
      .then(function (r) { statsP = null; return { visits: r[0], plays: r[1] }; });
    return statsP;
  }

  var toastEl, toastTimer;

  window.Syasi = {
    lang: lang,
    stats: readStats,
    playId: playId,
    langs: LANGS,
    /* Syasi.t('한국어', 'English', '日本語', '中文'). 일본어·중국어를 안 주면 i18n.js의 사전(한국어 문구가 열쇠)을 찾고, 없으면 영어 */
    t: function (ko, en, ja, zh) {
      if (lang === 'ko' || en == null) return ko;
      if (lang === 'en') return en;
      var own = lang === 'ja' ? ja : zh;
      if (own != null) return own;
      var d = window.KEMO_I18N && KEMO_I18N[lang];
      return d && d[ko] != null ? d[ko] : en;
    },
    /* 목록 항목의 [이름, 설명]을 지금 언어로 (한국어면 null) */
    catText: function (href) {
      if (lang === 'ko') return null;
      var L = lang === 'en' ? null : window.KEMO_I18N && KEMO_I18N['cat_' + lang];
      return (L && L[href]) || (window.CATALOG_EN && CATALOG_EN[href]) || null;
    },
    groupName: function (id, ko) {
      if (lang === 'ko') return ko;
      var L = lang === 'en' ? null : window.KEMO_I18N && KEMO_I18N['cat_' + lang];
      return (L && L.groups && L.groups[id]) || (window.CATALOG_EN && CATALOG_EN.groups && CATALOG_EN.groups[id]) || ko;
    },
    /* 공유: 휴대폰은 공유 창, 안 되면 주소 복사 */
    share: function (title, text, url) {
      url = url || location.href.split('#')[0];
      if (navigator.share) {
        navigator.share({ title: title, text: text, url: url }).catch(function () {});
      } else Syasi.copy(url);
    },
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
      var done = function () { Syasi.toast(Syasi.t('주소를 복사했어요 📋', 'Link copied 📋', 'リンクをコピーしました 📋', '已复制链接 📋')); };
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

  // 앱 설치와 오프라인 (2026-12-17): 서비스 워커는 사이트 맨 위 sw.js
  var installEvt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); installEvt = e;
    document.dispatchEvent(new Event('kemo-installable'));
  });
  window.addEventListener('appinstalled', function () { installEvt = null; document.dispatchEvent(new Event('kemo-installable')); });
  Syasi.installed = function () {
    return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  };
  Syasi.ios = function () { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); };
  // 설치 창을 띄운다. 브라우저가 창을 못 띄우면 false (그때는 방법을 안내)
  Syasi.install = function () {
    if (!installEvt) return Promise.resolve(false);
    var ev = installEvt; installEvt = null;
    ev.prompt();
    return (ev.userChoice || Promise.resolve({})).then(function () { return true; });
  };
  Syasi.canInstall = function () { return !!installEvt; };
  if ('serviceWorker' in navigator && BASE && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(BASE.replace(/assets\/$/, '') + 'sw.js').catch(function () {});
    });
  }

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
