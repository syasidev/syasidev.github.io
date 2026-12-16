/*
 * 클라우드 저장: 구글 로그인하면 이 사이트의 localStorage(게임 세이브, 최고 기록, 즐겨찾기, 설정)를
 * Firestore users/{uid}/data/{키} = { v: 값 문자열(지워졌으면 null), at: 서버 시각 } 에 키마다 하나씩 맞춰 둔다.
 * 게임 코드는 건드리지 않는다. common.js가 페이지 맨 앞에서 저장 상태를 적어 두고 이 파일을 불러온다.
 *  - 페이지를 열면: 다른 기기에서 바뀐 키를 받아 오고, 받은 게 있으면 한 번 새로고침한다
 *  - 저장이 바뀌면: 몇 초 뒤, 그리고 페이지를 떠날 때 올린다
 *  - 양쪽이 다 바뀌었으면 나중에 바뀐 쪽을 쓴다. 이 기기에서 처음 로그인할 때만 게임별로 고르게 한다 (account.js)
 * 브라우저 저장: syasidev:cloud = { uid, h: {키: 마지막으로 맞춘 값의 해시}, dirty: {키: 바뀐 시각}, pull: 마지막으로 받은 서버 시각, at: 마지막 성공 }
 */
(function () {
  if (window.KemoCloud || !window.KemoAuth || !window.__kemoCloud) return;
  var A = window.KemoAuth, ST = window.__kemoCloud, hash = ST.hash;
  var META = 'syasidev:cloud';
  var SKIP = { 'syasidev:lb-auth': 1, 'syasidev:lb-sent': 1, 'syasidev:cloud': 1, 'syasidev:visit-day': 1 };
  var OK = /^[A-Za-z0-9_:.\-]{1,100}$/, MAX = 900000;

  function tracked(k) { return k != null && !SKIP[k] && OK.test(k); }
  function lget(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  var P = Storage.prototype;
  var muted = false;
  function quiet(fn) { var d = ST.dirty, s = {}; for (var k in d) s[k] = d[k]; muted = true; try { fn(); } finally { muted = false; } ST.dirty = s; } // 우리가 쓰는 건 '바뀜'으로 치지 않음
  function lset(k, v) { quiet(function () { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }); }
  function localKeys() { var a = []; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (tracked(k)) a.push(k); } } catch (e) {} return a; }
  function meta() { try { return JSON.parse(localStorage.getItem(META)) || {}; } catch (e) { return {}; } }
  function saveMeta(m) { quiet(function () { try { localStorage.setItem(META, JSON.stringify(m)); } catch (e) {} }); }
  function docName(uid, k) { return A.DOC + '/users/' + uid + '/data/' + k; }

  // 클라우드에서 받기 (since 이후에 바뀐 것만)
  function fetchRemote(a, since) {
    var q = { from: [{ collectionId: 'data' }] };
    if (since) q.where = { fieldFilter: { field: { fieldPath: 'at' }, op: 'GREATER_THAN', value: { timestampValue: since } } };
    return A.post(A.DB + '/users/' + a.uid + ':runQuery', { structuredQuery: q }, a.token).then(function (rows) {
      return rows.filter(function (r) { return r.document; }).map(function (r) {
        var f = r.document.fields || {};
        return { key: r.document.name.split('/').pop(), v: f.v && f.v.stringValue != null ? f.v.stringValue : null, at: f.at && f.at.timestampValue };
      });
    });
  }
  function maxAt(list, cur) { list.forEach(function (d) { if (d.at && (!cur || d.at > cur)) cur = d.at; }); return cur; }

  // 올릴 키 (마지막으로 맞춘 뒤 바뀐 것)
  function changed(m) {
    var seen = {}, out = [];
    localKeys().concat(Object.keys(m.h || {})).forEach(function (k) {
      if (seen[k] || !tracked(k)) return; seen[k] = 1;
      var v = lget(k);
      if (v != null && v.length > MAX) return;
      if (hash(v) !== (m.h || {})[k]) out.push([k, v]);
    });
    return out;
  }
  function body(uid, list) {
    return { writes: list.map(function (x) {
      return { update: { name: docName(uid, x[0]), fields: { v: x[1] == null ? { nullValue: null } : { stringValue: x[1] } } },
        updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] };
    }) };
  }

  var busy = null, timer = 0;
  function push() {
    if (busy) return busy.then(push);
    var m = meta(); if (!m.uid) return Promise.resolve(0);
    busy = A.token(false).then(function (a) {
      if (a.uid !== m.uid) return 0;
      var list = changed(m);
      if (!list.length) return 0;
      var chunks = [];
      for (var i = 0; i < list.length; i += 400) chunks.push(list.slice(i, i + 400));
      return chunks.reduce(function (p, c) {
        return p.then(function () { return A.post(A.DB + ':commit', body(a.uid, c), a.token); }).then(function () {
          var mm = meta(); mm.h = mm.h || {}; mm.dirty = mm.dirty || {};
          c.forEach(function (x) { mm.h[x[0]] = hash(x[1]); delete mm.dirty[x[0]]; delete ST.dirty[x[0]]; });
          mm.at = Date.now(); saveMeta(mm);
        });
      }, Promise.resolve()).then(function () { return list.length; });
    }).then(function (n) { busy = null; return n; }, function (e) { busy = null; throw e; });
    return busy;
  }
  // 페이지를 떠날 때: 기다릴 수 없으니 keepalive로 한 번에
  function flush() {
    var m = meta(), a = A.current();
    if (!m.uid || !a || a.uid !== m.uid || a.exp < Date.now() + 5000) return;
    var list = changed(m); if (!list.length) return;
    var b = JSON.stringify(body(a.uid, list));
    try {
      fetch(A.DB + ':commit', { method: 'POST', keepalive: b.length < 60000, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + a.token }, body: b })
        .then(function (r) { if (r.ok) { var mm = meta(); list.forEach(function (x) { mm.h[x[0]] = hash(x[1]); delete (mm.dirty || {})[x[0]]; }); mm.at = Date.now(); saveMeta(mm); } }, function () {});
    } catch (e) {}
  }

  // 페이지를 열 때 받기
  function pull() {
    var m = meta(); if (!m.uid) return Promise.resolve(0);
    return A.token(false).then(function (a) {
      if (a.uid !== m.uid) return 0;
      return fetchRemote(a, m.pull).then(function (list) {
        var mm = meta(), n = 0; mm.h = mm.h || {}; mm.dirty = mm.dirty || {};
        list.forEach(function (d) {
          if (!tracked(d.key)) return;
          var rh = hash(d.v);
          if (rh === mm.h[d.key]) return;
          if (hash(lget(d.key)) === rh) { mm.h[d.key] = rh; return; }
          var startH = ST.start[d.key] || '-';
          var localOld = startH !== (mm.h[d.key] || '-'); // 이 페이지를 열기 전부터 올리지 못한 변경이 있었음
          if (localOld && (mm.dirty[d.key] || 0) > Date.parse(d.at || 0)) return; // 이 기기 것이 더 나중 → 나중에 올림
          lset(d.key, d.v); mm.h[d.key] = rh; delete mm.dirty[d.key]; n++;
        });
        mm.pull = maxAt(list, mm.pull); mm.at = Date.now(); saveMeta(mm);
        return n;
      });
    });
  }

  // 이 페이지를 열기 전에 바뀐 키는 바뀐 시각을 모르니 지금으로 적어 둔다
  function noteDirty() {
    var m = meta(); if (!m.uid) return;
    m.h = m.h || {}; m.dirty = m.dirty || {};
    var t = Date.now(), ch = false;
    for (var k in ST.start) if (tracked(k) && ST.start[k] !== (m.h[k] || '-') && !m.dirty[k]) { m.dirty[k] = t; ch = true; }
    for (k in ST.dirty) if (tracked(k) && !m.dirty[k]) { m.dirty[k] = ST.dirty[k]; ch = true; }
    if (ch) saveMeta(m);
  }

  var cloud = {
    ready: false,
    status: function () { var m = meta(); return { on: !!m.uid, at: m.at || 0, waiting: m.uid ? changed(m).length : 0 }; },
    touch: function (k) {
      if (muted || !tracked(k) || !cloud.ready) return;
      var m = meta(); if (m.uid && m.dirty && !m.dirty[k]) { m.dirty[k] = Date.now(); saveMeta(m); }
      clearTimeout(timer); timer = setTimeout(function () { push().catch(function () {}); }, 4000);
    },
    push: push,
    pull: pull,
    // 지금 맞추기 (받은 게 있으면 새로고침)
    sync: function () { return pull().then(function (n) { if (n) return reload(n); return push(); }); },
    // 이 기기에서 처음: 모두 받아서 비교. 둘 다 있고 다르면 choose(keys)가 고른다 → Promise<{키: 'local'|'cloud'}>
    first: function (choose) {
      return A.token(false).then(function (a) {
        return fetchRemote(a, null).then(function (list) {
          var remote = {}; list.forEach(function (d) { if (tracked(d.key)) remote[d.key] = d; });
          var h = {}, take = [], conflict = [];
          Object.keys(remote).forEach(function (k) {
            var lv = lget(k), rv = remote[k].v;
            if (rv == null) { h[k] = '-'; return; }           // 클라우드에서 지워진 키: 이 기기 것을 올림
            if (lv == null) { take.push(k); h[k] = hash(rv); return; }
            if (lv === rv) { h[k] = hash(rv); return; }
            h[k] = hash(rv); conflict.push(k);                // 고른 뒤: 클라우드 → 받기, 이 기기 → 올리기
          });
          return Promise.resolve(conflict.length ? choose(conflict, remote) : {}).then(function (pick) {
            take.forEach(function (k) { lset(k, remote[k].v); });
            conflict.forEach(function (k) { if ((pick || {})[k] !== 'local') lset(k, remote[k].v); });
            saveMeta({ uid: a.uid, h: h, dirty: {}, pull: maxAt(list, null), at: Date.now() });
            ST.start = {}; localKeys().forEach(function (k) { ST.start[k] = hash(lget(k)); });
            cloud.ready = true;
            return push().then(function () { return take.length + conflict.length; });
          });
        });
      });
    },
    // 로그아웃: 이 기기의 저장은 그대로 두고 맞추기만 멈춤
    stop: function () { cloud.ready = false; clearTimeout(timer); quiet(function () { try { localStorage.removeItem(META); } catch (e) {} }); }
  };
  window.KemoCloud = cloud;

  function reload(n) {
    try {
      var last = +sessionStorage.getItem('kemo-cloud-reload') || 0;
      if (Date.now() - last < 15000) return n;
      sessionStorage.setItem('kemo-cloud-reload', String(Date.now()));
      sessionStorage.setItem('kemo-cloud-note', '1');
    } catch (e) { return n; }
    ST.block = true;
    location.reload();
    return n;
  }

  // 시작
  try {
    if (sessionStorage.getItem('kemo-cloud-note')) {
      sessionStorage.removeItem('kemo-cloud-note');
      var say = function () { if (window.Syasi) Syasi.toast(Syasi.t('다른 기기의 저장을 불러왔어요 ☁️', 'Loaded your save from another device ☁️')); };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(say, 300); }); else setTimeout(say, 300);
    }
  } catch (e) {}
  if (meta().uid && A.isGoogle() && meta().uid === (A.current() || {}).uid) {
    noteDirty();
    cloud.ready = true;
    pull().then(function (n) { if (n) return reload(n); return push(); }).catch(function () {});
    setInterval(function () { if (cloud.status().waiting) push().catch(function () {}); }, 30000);
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && cloud.ready) flush(); });
  window.addEventListener('pagehide', function () { if (cloud.ready) flush(); });
})();
