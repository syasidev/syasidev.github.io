/*
 * 모두의 리더보드 (Firebase 익명 로그인 + Firestore, 라이브러리 없이 REST로)
 * 저장 위치: boards/{게임 폴더 이름}/scores/{사용자 uid} = { name, score, at }
 * 보안 규칙은 Firebase 콘솔에 있다 (자기 칸만, 이름 1~12자, 점수 숫자, at=서버 시각).
 * 기록은 홈 화면에 올 때 올린다: 게임들이 이미 localStorage에 최고 기록을 남기므로 게임 코드는 손대지 않는다.
 * 브라우저 저장: syasidev:lb-name(닉네임), syasidev:lb-auth(로그인 토큰, auth.js), syasidev:lb-sent(올린 기록)
 */
(function () {
  var A = window.KemoAuth, PROJECT = A.PROJECT, DB = A.DB;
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

  function token() { return A.token(); }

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
      return todo.reduce(function (p, x) { return p.then(function () {
        // 구글 계정은 다른 기기에서 더 좋은 기록을 올렸을 수 있으니 먼저 확인
        var check = A.isGoogle() && !(x.game in sent) ? board.mineOnline(x.game).then(function (v) {
          if (v != null && !board.better(x.fmt, x.score, v)) { sent[x.game] = v; set('lb-sent', sent); return false; }
          return true;
        }) : Promise.resolve(true);
        return check.then(function (go) { if (go) return board.submit(x.game, x.score).then(function () { n++; }); });
      }); }, Promise.resolve())
        .then(function () { return n; }, function () { return n; });
    },
    // 서버에 있는 내 기록 (없으면 null)
    mineOnline: function (game) {
      return token().then(function (a) {
        return fetch(DB + '/boards/' + game + '/scores/' + a.uid, { headers: { Authorization: 'Bearer ' + a.token } });
      }).then(function (r) {
        if (r.status === 404) return null;
        return r.json().then(function (d) { var s = d.fields && d.fields.score; return s ? Number(s.integerValue != null ? s.integerValue : s.doubleValue) : null; });
      });
    },
    // 익명 계정에서 구글 계정으로 옮길 때: 익명 계정이 올린 기록 지우기
    removeAll: function (a) {
      var sent = get('lb-sent', {});
      return Promise.all(Object.keys(sent).map(function (g) {
        return fetch(DB + '/boards/' + g + '/scores/' + a.uid, { method: 'DELETE', headers: { Authorization: 'Bearer ' + a.token } }).catch(function () {});
      }));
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
