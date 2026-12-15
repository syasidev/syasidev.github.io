/*
 * 케모미미 프렌즈 계정 (Firebase Authentication, 라이브러리 없이 REST로)
 *  - 로그인 안 함: 리더보드용 익명 계정이 자동으로 생긴다 (브라우저마다 따로)
 *  - 구글 로그인: account.js가 로그인 창을 띄우고 받은 토큰을 KemoAuth.use()로 넘긴다.
 *    그 뒤로는 이 파일이 토큰을 새로 받으며 같은 계정을 쓴다 (기기를 바꿔도 같은 사람)
 * 브라우저 저장: syasidev:lb-auth = { uid, token, refresh, exp, google?, email?, nick?, photo? }
 */
(function () {
  if (window.KemoAuth) return;
  var KEY = 'AIzaSyAqpbrwH-NpzEg8G6kjjzxxvRAwFFWefeg', PROJECT = 'kemomimi-25016';
  var LS = 'syasidev:lb-auth';

  function read() { try { return JSON.parse(localStorage.getItem(LS)); } catch (e) { return null; } }
  function write(a) { try { if (a) localStorage.setItem(LS, JSON.stringify(a)); else localStorage.removeItem(LS); } catch (e) {} }
  function post(url, body, token) {
    var h = { 'Content-Type': 'application/json' };
    if (token) h.Authorization = 'Bearer ' + token;
    return fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) }).then(function (r) {
      return r.json().then(function (d) { if (!r.ok) throw new Error((d.error && d.error.message) || r.status); return d; });
    });
  }

  var pending = null;
  function refresh(a) {
    return fetch('https://securetoken.googleapis.com/v1/token?key=' + KEY, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(a.refresh) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d.id_token) { var e = new Error('refresh'); e.dead = /TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN/.test((d.error && d.error.message) || ''); throw e; }
        var n = {}; for (var k in a) n[k] = a[k];
        n.uid = d.user_id; n.token = d.id_token; n.refresh = d.refresh_token; n.exp = Date.now() + d.expires_in * 1000;
        return n;
      });
  }

  var auth = {
    KEY: KEY, PROJECT: PROJECT,
    DB: 'https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents',
    DOC: 'projects/' + PROJECT + '/databases/(default)/documents',
    post: post,
    // 지금 계정 (없으면 null)
    current: function () { return read(); },
    isGoogle: function () { var a = read(); return !!(a && a.google); },
    // 쓸 수 있는 토큰. 구글 계정이 아니면 익명 계정을 만든다 (anon=false면 만들지 않음)
    token: function (anon) {
      var a = read();
      if (a && a.exp > Date.now() + 60000) return Promise.resolve(a);
      if (pending) return pending;
      var p = a && a.refresh ? refresh(a) : Promise.reject(new Error('none'));
      pending = p.catch(function (e) {
        if (a && a.google) {
          if (e.dead) { write(null); window.dispatchEvent(new Event('kemoauth:change')); }
          throw e; // 구글 계정은 익명으로 바꾸지 않는다
        }
        if (anon === false) throw e;
        return post('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + KEY, { returnSecureToken: true })
          .then(function (d) { return { uid: d.localId, token: d.idToken, refresh: d.refreshToken, exp: Date.now() + d.expiresIn * 1000 }; });
      }).then(function (n) {
        pending = null;
        var cur = read();
        if (cur && cur.google && !n.google) return cur; // 기다리는 사이에 구글로 로그인했으면 그쪽을 쓴다
        write(n); return n;
      }, function (e) { pending = null; throw e; });
      return pending;
    },
    // 구글 로그인 결과 저장
    use: function (a) { pending = null; write(a); window.dispatchEvent(new Event('kemoauth:change')); },
    logout: function () { write(null); window.dispatchEvent(new Event('kemoauth:change')); }
  };
  window.KemoAuth = auth;
})();
