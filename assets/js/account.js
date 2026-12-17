/*
 * 로그인 버튼과 창 (홈, 순위, 소개 페이지의 상단 .account-btn)
 *  - 구글 로그인 창은 Firebase 공식 코드(assets/vendor/firebase, Apache-2.0)로 띄우고, 받은 토큰만 auth.js에 넘긴다
 *  - 로그인하면: 익명 계정으로 올린 순위 기록을 지우고(새 계정으로 다시 올라감) 클라우드 저장을 처음으로 맞춘다
 *    이 기기와 클라우드에 서로 다른 저장이 있으면 게임마다 어느 쪽을 쓸지 고른다
 * 필요한 것: common.js, auth.js (순위 기록 옮기기는 leaderboard.js가 있을 때만), 게임 이름은 catalog.js가 있으면 씀
 */
(function () {
  var A = window.KemoAuth;
  if (!A) return;
  var T = function (ko, en) { return window.Syasi ? Syasi.t(ko, en) : ko; };
  var BASE = (document.currentScript.src || '').replace(/js\/account\.js(\?.*)?$/, '');
  var CONFIG = { apiKey: A.KEY, authDomain: A.PROJECT + '.firebaseapp.com', projectId: A.PROJECT };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var css = document.createElement('style');
  css.textContent =
    '.account-btn{height:32px;min-width:32px;padding:0 10px;border-radius:9px;border:1px solid var(--line);background:var(--surface-2);color:var(--text);font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px;flex:none}' +
    '.account-btn:hover{border-color:var(--accent)}' +
    '.account-btn img,.account-btn .av{width:22px;height:22px;border-radius:50%;display:block}' +
    '.account-btn.in{padding:0 4px}' +
    '.av{background:#e0588a;color:#fff;display:grid!important;place-items:center;font-size:12px;font-weight:800}' +
    '.acct-dlg{width:min(420px,calc(100vw - 24px));max-height:calc(100vh - 40px);padding:0;border:1px solid var(--line);border-radius:14px;background:var(--surface);color:var(--text);box-shadow:0 20px 60px rgba(0,0,0,.5)}' +
    '.acct-dlg::backdrop{background:rgba(10,6,24,.6)}' +
    '.acct-in{padding:18px;display:flex;flex-direction:column;gap:12px;font-size:14px;line-height:1.6}' +
    '.acct-head{display:flex;align-items:center;gap:10px}.acct-head h2{margin:0;font-size:17px;flex:1}' +
    '.acct-x{width:32px;height:32px;border-radius:9px;border:1px solid var(--line);background:var(--surface-2);color:var(--text);cursor:pointer;font-size:15px}' +
    '.acct-in p{margin:0;color:var(--muted)}' +
    '.acct-g{height:44px;border-radius:10px;border:1px solid var(--line);background:#fff;color:#1f1f1f;font:inherit;font-weight:700;font-size:15px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px}' +
    '.acct-g:disabled{opacity:.6;cursor:wait}' +
    '.acct-btn{height:38px;padding:0 14px;border-radius:9px;border:1px solid var(--line);background:var(--surface-2);color:var(--text);font:inherit;font-weight:700;cursor:pointer}' +
    '.acct-btn.main{background:#e0588a;border-color:#e0588a;color:#fff}' +
    '.acct-row{display:flex;gap:8px;flex-wrap:wrap}.acct-row .acct-btn{flex:1}' +
    '.acct-me{display:flex;align-items:center;gap:12px;padding:12px;border-radius:12px;background:var(--surface-2)}' +
    '.acct-me img,.acct-me .av{width:44px;height:44px;border-radius:50%;font-size:18px}' +
    '.acct-me b{display:block}.acct-me small{color:var(--muted);font-size:12.5px;word-break:break-all}' +
    '.acct-st{font-size:13px;color:var(--muted)}.acct-st b{color:var(--text)}' +
    '.acct-err{color:#ff8fa8;font-size:13px}' +
    '.acct-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;max-height:46vh;overflow-y:auto}' +
    '.acct-list li{padding:10px;border-radius:10px;background:var(--surface-2);display:flex;flex-direction:column;gap:8px}' +
    '.acct-list .nm{font-weight:700}' +
    '.acct-seg{display:flex;gap:6px}.acct-seg button{flex:1;min-height:40px;padding:4px 8px;border-radius:9px;border:1px solid var(--line);background:var(--surface);color:var(--text);font:inherit;font-size:12.5px;cursor:pointer;line-height:1.3}' +
    '.acct-seg button small{display:block;color:var(--muted);font-size:11.5px}' +
    '.acct-seg button[aria-pressed=true]{border-color:#e0588a;background:color-mix(in srgb,#e0588a 18%,var(--surface));font-weight:700}';
  document.head.appendChild(css);

  var G_ICON = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

  function avatar(a) {
    var n = (a.nick || a.email || '?').trim().charAt(0).toUpperCase().replace(/[^\w\u3131-\uD7A3]/g, '?');
    return a.photo ? '<img src="' + esc(a.photo) + '" alt="" referrerpolicy="no-referrer" onerror="this.outerHTML=\'<span class=&quot;av&quot;>' + esc(n) + '</span>\'">' : '<span class="av">' + esc(n) + '</span>';
  }
  function paint() {
    var a = A.current(), g = a && a.google;
    document.querySelectorAll('.account-btn').forEach(function (b) {
      b.classList.toggle('in', !!g);
      b.innerHTML = g ? avatar(a) : T('로그인', 'Log in');
      b.title = g ? T('내 계정', 'My account') : T('구글로 로그인', 'Log in with Google');
      b.setAttribute('aria-label', b.title);
    });
  }

  /* ---------- 구글 로그인 창 (Firebase 공식 코드) ---------- */
  var sdk = null;
  function loadSdk() {
    if (!sdk) sdk = Promise.all([import(BASE + 'vendor/firebase/firebase-app.js'), import(BASE + 'vendor/firebase/firebase-auth.js')]).then(function (m) {
      var app = m[0].getApps().length ? m[0].getApp() : m[0].initializeApp(CONFIG);
      var fa = m[1];
      return { fa: fa, auth: fa.initializeAuth(app, { persistence: fa.inMemoryPersistence, popupRedirectResolver: fa.browserPopupRedirectResolver }) };
    });
    sdk.catch(function () { sdk = null; });
    return sdk;
  }
  var ready = null; // 팝업은 누르자마자 열어야 막히지 않으므로 미리 불러 둔다
  function login() {
    var p = new ready.fa.GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    return ready.fa.signInWithPopup(ready.auth, p).then(function (res) {
      var u = res.user;
      return u.getIdTokenResult().then(function (tr) {
        return { uid: u.uid, token: tr.token, refresh: u.refreshToken, exp: Date.parse(tr.expirationTime) || Date.now() + 3e6,
          google: true, email: u.email || '', nick: u.displayName || '', photo: u.photoURL || '' };
      });
    });
  }

  // 로그인한 뒤: 순위 기록 옮기기 → 클라우드 저장 맞추기
  function afterLogin(na) {
    var old = A.current();
    var move = old && !old.google && window.KemoBoard
      ? A.token().then(function (oa) { return KemoBoard.removeAll(oa); }).catch(function () {})
      : Promise.resolve();
    return move.then(function () {
      try { localStorage.removeItem('syasidev:lb-sent'); } catch (e) {}
      A.use(na);
      return startCloud();
    }).then(function () {
      return window.KemoCloud.first(chooser);
    });
  }
  function startCloud() {
    if (window.KemoCloud) return Promise.resolve();
    window.__kemoBootCloud();
    return new Promise(function (ok, no) {
      var n = 0, t = setInterval(function () {
        if (window.KemoCloud) { clearInterval(t); ok(); } else if (++n > 100) { clearInterval(t); no(new Error('cloud.js')); }
      }, 50);
    });
  }

  /* ---------- 처음 맞출 때: 게임마다 어느 쪽을 쓸지 ---------- */
  function norm(s) { return String(s).toLowerCase().replace(/^syasidev:/, '').replace(/[^a-z0-9]/g, ''); }
  function groupOf(key) {
    var C = window.CATALOG, best = null, bl = 0;
    if (C) C.items.forEach(function (it) {
      var f = norm(it.href.split('/')[1].replace(/\.html$/, ''));
      if (f.length > bl && norm(key).indexOf(f) === 0) { best = it; bl = f.length; }
    });
    return best;
  }
  function bestFrom(it, getv) {
    try {
      var v;
      if (it.best) v = JSON.parse(getv('syasidev:' + it.best));
      else { v = getv(it.bestKey); if (it.bestField) { v = JSON.parse(v); v = v && v[it.bestField]; } }
      v = parseFloat(v); return isNaN(v) || v <= 0 ? null : v;
    } catch (e) { return null; }
  }
  function show(it, v) { return v == null ? '' : window.KemoBoard ? KemoBoard.show(it.fmt, v) : String(v); }
  function chooser(keys, remote) {
    var EN = window.CATALOG_EN || {}, groups = {}, order = [];
    keys.forEach(function (k) {
      var it = groupOf(k), id = it ? it.href : '_site';
      if (!groups[id]) { groups[id] = { it: it, keys: [] }; order.push(id); }
      groups[id].keys.push(k);
    });
    order.forEach(function (id) {
      var g = groups[id];
      g.pick = 'cloud';
      if (g.it && (g.it.best || g.it.bestKey)) {
        g.lb = bestFrom(g.it, function (k) { return localStorage.getItem(k); });
        g.cb = bestFrom(g.it, function (k) { return remote[k] ? remote[k].v : localStorage.getItem(k); });
        if (g.lb != null && (g.cb == null || (window.KemoBoard && KemoBoard.better(g.it.fmt, g.lb, g.cb)))) g.pick = 'local';
      }
    });
    return new Promise(function (done) {
      var d = dialog();
      function draw() {
        d.innerHTML = '<div class="acct-in"><div class="acct-head"><span style="font-size:22px">☁️</span><h2>' + T('어느 저장을 쓸까요?', 'Which save to keep?') + '</h2></div>' +
          '<p>' + T('이 기기와 클라우드에 서로 다른 저장이 있어요. 게임마다 남길 쪽을 골라 주세요. 고르지 않은 쪽은 덮어써져요.', 'This device and the cloud have different saves. Pick one for each game; the other will be replaced.') + '</p><ul class="acct-list">' +
          order.map(function (id) {
            var g = groups[id], it = g.it;
            var name = it ? ((Syasi.catText(it.href) || [it.name])[0]) : T('사이트 설정 (즐겨찾기, 이름 등)', 'Site settings (favorites, name, …)');
            return '<li data-id="' + esc(id) + '"><span class="nm">' + (it ? it.emoji + ' ' : '⚙️ ') + esc(name) + '</span><div class="acct-seg">' +
              '<button type="button" data-p="local" aria-pressed="' + (g.pick === 'local') + '">' + T('이 기기', 'This device') + (g.lb != null ? '<small>' + esc(show(it, g.lb)) + '</small>' : '') + '</button>' +
              '<button type="button" data-p="cloud" aria-pressed="' + (g.pick === 'cloud') + '">' + T('클라우드', 'Cloud') + (g.cb != null ? '<small>' + esc(show(it, g.cb)) + '</small>' : '') + '</button></div></li>';
          }).join('') + '</ul><button type="button" class="acct-btn main" data-go>' + T('이대로 맞추기', 'Keep these') + '</button></div>';
      }
      draw();
      d.onclick = function (e) {
        var b = e.target.closest('[data-p]');
        if (b) { groups[b.closest('li').dataset.id].pick = b.dataset.p; draw(); return; }
        if (e.target.closest('[data-go]')) {
          var out = {}; order.forEach(function (id) { groups[id].keys.forEach(function (k) { out[k] = groups[id].pick; }); });
          d.onclick = null; d.oncancel = null; d.close(); done(out);
        }
      };
      d.oncancel = function (e) { e.preventDefault(); }; // 꼭 골라야 함
      if (!d.open) d.showModal();
    });
  }

  /* ---------- 창 ---------- */
  var dlg = null;
  function dialog() {
    if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'acct-dlg'; document.body.appendChild(dlg); }
    return dlg;
  }
  function ago(t) {
    if (!t) return T('아직 없음', 'not yet');
    var s = Math.round((Date.now() - t) / 1000);
    if (s < 60) return T('방금', 'just now');
    if (s < 3600) return T(Math.floor(s / 60) + '분 전', Math.floor(s / 60) + ' min ago');
    if (s < 86400) return T(Math.floor(s / 3600) + '시간 전', Math.floor(s / 3600) + ' h ago');
    return new Date(t).toLocaleDateString();
  }
  function open() {
    var d = dialog(), a = A.current();
    d.oncancel = null;
    var head = '<div class="acct-head"><h2>' + (a && a.google ? T('내 계정', 'My account') : T('로그인', 'Log in')) + '</h2><button type="button" class="acct-x" aria-label="' + T('닫기', 'Close') + '">✕</button></div>';
    if (a && a.google) {
      var st = window.KemoCloud ? KemoCloud.status() : { on: false };
      d.innerHTML = '<div class="acct-in">' + head +
        '<div class="acct-me">' + avatar(a) + '<div><b>' + esc(a.nick || T('이름 없음', 'No name')) + '</b><small>' + esc(a.email) + '</small></div></div>' +
        '<div class="acct-st">☁️ ' + T('클라우드 저장 ', 'Cloud save ') + '<b>' + (st.on ? T('켜짐', 'on') : T('맞추는 중', 'setting up')) + '</b> · ' + T('마지막으로 맞춘 때 ', 'last synced ') + '<b>' + ago(st.at) + '</b>' +
        (st.waiting ? ' · ' + T('올릴 것 ' + st.waiting + '개', st.waiting + ' waiting') : '') + '</div>' +
        '<p>' + T('게임 저장, 최고 기록, 즐겨찾기, 순위 이름이 이 계정에 저장돼요. 다른 기기에서 같은 계정으로 로그인하면 이어서 할 수 있어요.', 'Game saves, best records, favorites and your leaderboard name are kept in this account. Log in on another device to pick up where you left off.') + '</p>' +
        '<p class="acct-err" hidden></p>' +
        '<div class="acct-row"><button type="button" class="acct-btn main" data-sync>' + T('지금 맞추기', 'Sync now') + '</button><button type="button" class="acct-btn" data-out>' + T('로그아웃', 'Log out') + '</button></div>' +
        '<p style="font-size:12.5px">' + T('로그아웃해도 이 기기의 저장은 지워지지 않아요.', 'Logging out keeps the saves on this device.') + ' <a href="' + BASE + '../privacy/" style="color:inherit">' + T('개인정보 처리방침', 'Privacy Policy', 'プライバシーポリシー', '隐私政策') + '</a>' + '</p></div>';
    } else {
      d.innerHTML = '<div class="acct-in">' + head +
        '<p>' + T('구글 계정으로 로그인하면 휴대폰과 컴퓨터에서 같은 게임 저장과 순위 기록을 이어서 쓸 수 있어요.', 'Log in with Google to keep the same game saves and leaderboard records on your phone and computer.') + '</p>' +
        '<p>' + T('로그인하지 않아도 지금처럼 이 브라우저에 저장돼요.', 'Without logging in, everything stays in this browser as before.') + '</p>' +
        '<button type="button" class="acct-g" data-in disabled>' + G_ICON + '<span>' + T('Google로 로그인', 'Continue with Google') + '</span></button>' +
        '<p class="acct-err" hidden></p>' +
        '<p style="font-size:12.5px">' + T('이름, 이메일, 프로필 사진만 받아요. 순위에는 따로 정한 이름만 보여요.', 'We only get your name, email and profile picture. Leaderboards show only the name you pick.') + ' <a href="' + BASE + '../privacy/" style="color:inherit">' + T('개인정보 처리방침', 'Privacy Policy', 'プライバシーポリシー', '隐私政策') + '</a>' + '</p></div>';
      var gb = d.querySelector('[data-in]');
      if (ready) gb.disabled = false;
      else loadSdk().then(function (r) { ready = r; gb.disabled = false; }, function () { err(T('로그인 기능을 불러오지 못했어요. 잠시 뒤에 다시 해 주세요.', 'Could not load sign-in. Please try again later.')); });
    }
    if (!d.open) d.showModal();
  }
  function err(msg) { var e = dlg && dlg.querySelector('.acct-err'); if (e) { e.textContent = msg; e.hidden = !msg; } }
  function busy(b, on, label) { if (!b) return; b.disabled = on; if (label) b.lastChild.textContent = label; }

  document.addEventListener('click', function (e) {
    if (e.target.closest('.account-btn')) { e.preventDefault(); open(); return; }
    if (!dlg || !dlg.contains(e.target) && e.target !== dlg) return;
    if (e.target === dlg && !dlg.oncancel || e.target.closest('.acct-x')) { dlg.close(); return; }
    var b;
    if ((b = e.target.closest('[data-in]')) && ready) {
      err('');
      var lp = login(); // 팝업은 바로 연다
      busy(b, true, T('로그인하는 중…', 'Logging in…'));
      lp.then(function (na) {
        busy(b, true, T('저장을 맞추는 중…', 'Syncing your saves…'));
        return afterLogin(na);
      }).then(function () {
        Syasi.toast(T('로그인했어요. 클라우드 저장이 켜졌어요 ☁️', 'Logged in. Cloud save is on ☁️'));
        setTimeout(function () { location.reload(); }, 700);
      }, function (x) {
        var c = (x && x.code) || '';
        busy(b, false, T('Google로 로그인', 'Continue with Google'));
        if (/popup-closed|cancelled-popup/.test(c)) return;
        if (!dlg.open) dlg.showModal();
        open();
        err(/popup-blocked/.test(c) ? T('팝업이 막혔어요. 팝업을 허용하거나 다시 눌러 주세요.', 'The popup was blocked. Allow popups and try again.')
          : /unauthorized-domain/.test(c) ? T('이 주소는 로그인이 허용되지 않았어요 (Firebase 승인된 도메인 확인).', 'This domain is not allowed to sign in.')
          : /operation-not-supported|web-storage/.test(c) ? T('이 브라우저에서는 로그인할 수 없어요. 크롬이나 사파리에서 열어 주세요.', 'This browser cannot sign in. Please open the site in Chrome or Safari.')
          : A.isGoogle() ? T('로그인은 됐지만 저장을 맞추지 못했어요. 잠시 뒤에 \'지금 맞추기\'를 눌러 주세요.', 'Logged in, but syncing failed. Try "Sync now" in a moment.')
          : T('로그인하지 못했어요. 잠시 뒤에 다시 해 주세요.', 'Could not log in. Please try again later.') + (c ? ' (' + c + ')' : ''));
      });
      return;
    }
    if ((b = e.target.closest('[data-sync]'))) {
      b.disabled = true; err('');
      var go = window.KemoCloud && KemoCloud.status().on ? KemoCloud.sync() : startCloud().then(function () { return KemoCloud.first(chooser); }).then(function () { location.reload(); });
      go.then(function () { if (dlg.open) open(); Syasi.toast(T('맞췄어요 ☁️', 'Synced ☁️')); },
        function () { b.disabled = false; err(T('맞추지 못했어요. 인터넷 연결을 확인해 주세요.', 'Sync failed. Check your connection.')); });
      return;
    }
    if (e.target.closest('[data-out]')) {
      var finish = function () {
        if (window.KemoCloud) KemoCloud.stop();
        try { localStorage.removeItem('syasidev:lb-sent'); localStorage.removeItem('syasidev:lb-name'); } catch (x) {}
        A.logout(); dlg.close();
        Syasi.toast(T('로그아웃했어요', 'Logged out'));
        setTimeout(function () { location.reload(); }, 600);
      };
      // 남은 변경을 먼저 올리고 나간다
      (window.KemoCloud && KemoCloud.status().on ? KemoCloud.push().catch(function () {}) : Promise.resolve()).then(finish);
    }
  });

  window.addEventListener('kemoauth:change', paint);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint); else paint();
  // 로그인 안 한 사람이 창을 열 때 기다리지 않게, 버튼에 손을 대면 미리 불러 둔다
  document.addEventListener('pointerover', function pre(e) {
    if (e.target.closest && e.target.closest('.account-btn') && !A.isGoogle()) { loadSdk().then(function (r) { ready = r; }, function () {}); document.removeEventListener('pointerover', pre); }
  });
  window.KemoAccount = { open: open, paint: paint, _afterLogin: afterLogin };
})();
