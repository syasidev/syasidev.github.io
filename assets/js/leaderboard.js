/*
 * 모두의 리더보드 (Firebase 익명 로그인 + Firestore, 라이브러리 없이 REST로)
 * 저장 위치: boards/{게임 폴더 이름}/scores/{사용자 uid} = { name, score, at }
 * 보안 규칙은 Firebase 콘솔에 있다 (자기 칸만, 이름 1~12자, 점수 숫자, at=서버 시각).
 * 기록은 홈 화면에 올 때 올린다: 게임들이 이미 localStorage에 최고 기록을 남기므로 게임 코드는 손대지 않는다.
 * 브라우저 저장: syasidev:lb-name(닉네임), syasidev:lb-auth(로그인 토큰), syasidev:lb-sent(올린 기록)
 */
(function () {
  var KEY = 'AIzaSyAqpbrwH-NpzEg8G6kjjzxxvRAwFFWefeg', PROJECT = 'kemomimi-25016';
  var DB = 'https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents';
  var LOWER = { ms: 1, sec: 1, moves: 1 }; // 작을수록 좋은 기록 형식

  function get(k, d) { return window.Syasi ? Syasi.get(k, d) : d; }
  function set(k, v) { if (window.Syasi) Syasi.set(k, v); }
  function json(url, opt) {
    return fetch(url, opt).then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error((d.error && d.error.message) || r.status); return d; }); });
  }
  function post(url, body, token) {
    var h = { 'Content-Type': 'application/json' };
    if (token) h.Authorization = 'Bearer ' + token;
    return json(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
  }

  // 익명 로그인 (토큰은 1시간마다 새로 받음)
  var pending = null;
  function token() {
    var a = get('lb-auth', null);
    if (a && a.exp > Date.now() + 60000) return Promise.resolve(a);
    if (pending) return pending;
    pending = (a && a.refresh
      ? fetch('https://securetoken.googleapis.com/v1/token?key=' + KEY, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(a.refresh) })
          .then(function (r) { return r.json(); })
          .then(function (d) { if (!d.id_token) throw new Error('refresh'); return { uid: d.user_id, token: d.id_token, refresh: d.refresh_token, exp: Date.now() + d.expires_in * 1000 }; })
      : Promise.reject(new Error('none'))
    ).catch(function () {
      return post('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + KEY, { returnSecureToken: true })
        .then(function (d) { return { uid: d.localId, token: d.idToken, refresh: d.refreshToken, exp: Date.now() + d.expiresIn * 1000 }; });
    }).then(function (a) { set('lb-auth', a); pending = null; return a; }, function (e) { pending = null; throw e; });
    return pending;
  }

  var board = {
    LOWER: LOWER,
    id: function (it) { return it.href.split('/')[1]; },
    name: function () { return get('lb-name', ''); },
    setName: function (n) {
      n = String(n || '').replace(/\s+/g, ' ').trim().slice(0, 12);
      if (!n) return false;
      set('lb-name', n); set('lb-sent', {}); // 이름이 바뀌면 기록을 다시 올림
      return true;
    },
    better: function (fmt, a, b) { return b == null || (LOWER[fmt] ? a < b : a > b); },
    // 기록 하나 올리기
    submit: function (game, score) {
      var name = board.name(); if (!name) return Promise.resolve(false);
      return token().then(function (a) {
        var field = Number.isInteger(score) ? { integerValue: String(score) } : { doubleValue: score };
        return post(DB + ':commit', { writes: [{
          update: { name: 'projects/' + PROJECT + '/databases/(default)/documents/boards/' + game + '/scores/' + a.uid, fields: { name: { stringValue: name }, score: field } },
          updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }]
        }] }, a.token);
      }).then(function () { var s = get('lb-sent', {}); s[game] = score; set('lb-sent', s); return true; });
    },
    // 홈에 올 때: 좋아진 기록만 올리기. list = [{game, score, fmt}]
    sync: function (list) {
      if (!board.name()) return Promise.resolve(0);
      var sent = get('lb-sent', {}), n = 0;
      var todo = list.filter(function (x) { return x.score != null && x.score !== sent[x.game] && board.better(x.fmt, x.score, sent[x.game]); });
      return todo.reduce(function (p, x) { return p.then(function () { return board.submit(x.game, x.score).then(function () { n++; }); }); }, Promise.resolve())
        .then(function () { return n; }, function () { return n; });
    },
    // 순위 읽기
    top: function (game, fmt, limit) {
      return post(DB + '/boards/' + game + ':runQuery', { structuredQuery: {
        from: [{ collectionId: 'scores' }],
        orderBy: [{ field: { fieldPath: 'score' }, direction: LOWER[fmt] ? 'ASCENDING' : 'DESCENDING' }],
        limit: limit || 20
      } }).then(function (rows) {
        var me = (get('lb-auth', null) || {}).uid;
        return rows.filter(function (r) { return r.document; }).map(function (r) {
          var f = r.document.fields, s = f.score;
          return { name: f.name.stringValue, score: Number(s.integerValue != null ? s.integerValue : s.doubleValue), me: r.document.name.split('/').pop() === me };
        });
      });
    }
  };
  window.KemoBoard = board;
})();
