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

  function T(ko, en) { return window.Syasi && Syasi.t ? Syasi.t(ko, en) : ko; }
  // 기록 표시 형식 (catalog의 fmt). 홈과 순위 페이지가 같이 쓴다
  var FORMATS = {
    ms: function (v) { return v + 'ms'; },
    moves: function (v) { return T(v + '번', v + ' flips'); },
    sec: function (v) { return v.toFixed(2) + T('초', 's'); },
    level: function (v) { return T(v + '단계', 'Level ' + v); },
    pts: function (v) { return T(v.toLocaleString('ko-KR') + '점', v.toLocaleString('en-US') + ' pts'); },
    mmss: function (v) { v = Math.floor(v); return Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0') + T(' 생존', ' survived'); },
    days: function (v) { return T(v + '일 생존', v + ' days survived'); },
    stage: function (v) { return T(v + '스테이지 클리어', v + ' stages cleared'); },
    stars: function (v) { return T('별 ' + v + '개', v + ' stars'); },
    day: function (v) { return T(v + '일째 영업', 'Day ' + v); },
    fish: function (v) { return T(v + '종 발견', v + ' species found'); },
    trophy: function (v) { return T('트로피 ' + v + '개', v + ' trophies'); },
    floor: function (v) { return T(v + '층 도달', 'Floor ' + v); },
    farm: function (v) { return T('농장 Lv ', 'Farm Lv ') + v; },
    pics: function (v) { return T(v + '장 완성', v + ' pictures'); },
    maze: function (v) { return T(v + '일 완주', v + ' days cleared'); },
    tower: function (v) { return T(v + '층', v + ' floors'); },
    strokes: function (v) { return T(v + '타', v + ' strokes'); },
    meter: function (v) { return v.toLocaleString() + 'm'; },
    flower: function (v) { return T(v + '종 수집', v + ' flowers'); },
    found: function (v) { return T(v + '판 성공', v + ' cleared'); }
  };

  // localStorage의 숫자 기록 읽기 (JSON이면 field)
  function raw(key, field) {
    try {
      var v = localStorage.getItem(key);
      if (field) { var o = JSON.parse(v); v = o && o[field]; }
      v = parseFloat(v);
      return isNaN(v) || v <= 0 ? null : v;
    } catch (e) { return null; }
  }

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
    FORMATS: FORMATS,
    raw: raw,
    show: function (fmt, v) { return (FORMATS[fmt] || String)(v); },
    // 이 브라우저의 내 최고 기록 (catalog 항목)
    mine: function (it) { return it.best ? get(it.best, null) : raw(it.bestKey, it.bestField); },
    // 기록이 있는 catalog 항목 전부 올리기
    syncAll: function (items) {
      return board.sync(items.filter(function (it) { return it.best || it.bestKey; }).map(function (it) {
        var v = board.mine(it); return { game: board.id(it), score: typeof v === 'number' && v > 0 ? v : null, fmt: it.fmt };
      }));
    },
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
