/*
 * 기록 표시 형식 (catalog의 fmt)과 localStorage 기록 읽기.
 * 홈·순위 페이지(leaderboard.js)와 게임 공유 카드(share.mjs)가 같이 쓴다. leaderboard.js보다 먼저 불러온다.
 */
(function () {
  var LOWER = { ms: 1, sec: 1, moves: 1 }; // 작을수록 좋은 기록 형식
  function T(ko, en, ja, zh) { return window.Syasi && Syasi.t ? Syasi.t(ko, en, ja, zh) : ko; }
  // 기록 표시 형식 (catalog의 fmt). 홈과 순위 페이지가 같이 쓴다
  var FORMATS = {
    ms: function (v) { return v + 'ms'; },
    moves: function (v) { return T(v + '번', v + ' flips', v + '回', v + '次'); },
    sec: function (v) { return v.toFixed(2) + T('초', 's', '秒', '秒'); },
    level: function (v) { return T(v + '단계', 'Level ' + v, 'レベル' + v, '第' + v + '级'); },
    pts: function (v) { return T(v.toLocaleString('ko-KR') + '점', v.toLocaleString('en-US') + ' pts', v.toLocaleString('ja-JP') + '点', v.toLocaleString('zh-CN') + '分'); },
    mmss: function (v) { v = Math.floor(v); return Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0') + T(' 생존', ' survived', ' 生存', ' 存活'); },
    days: function (v) { return T(v + '일 생존', v + ' days survived', v + '日生存', '存活' + v + '天'); },
    stage: function (v) { return T(v + '스테이지 클리어', v + ' stages cleared', v + 'ステージクリア', '通关' + v + '关'); },
    stars: function (v) { return T('별 ' + v + '개', v + ' stars', '星' + v + '個', v + '颗星'); },
    day: function (v) { return T(v + '일째 영업', 'Day ' + v, v + '日目', '第' + v + '天'); },
    fish: function (v) { return T(v + '종 발견', v + ' species found', v + '種発見', '发现' + v + '种'); },
    trophy: function (v) { return T('트로피 ' + v + '개', v + ' trophies', 'トロフィー' + v + '個', v + '座奖杯'); },
    floor: function (v) { return T(v + '층 도달', 'Floor ' + v, v + '階到達', '到达第' + v + '层'); },
    farm: function (v) { return T('농장 Lv ', 'Farm Lv ', '農場 Lv ', '农场 Lv ') + v; },
    pics: function (v) { return T(v + '장 완성', v + ' pictures', v + '枚完成', '完成' + v + '幅'); },
    maze: function (v) { return T(v + '일 완주', v + ' days cleared', v + '日クリア', '完成' + v + '天'); },
    people: function (v) { return T(v + '명', v + ' residents', '住民' + v + '人', '居民' + v + '人'); },
    dex: function (v) { return T(v + '종', v + ' species', v + '種', v + '种'); },
    cpm: function (v) { return T(v + '타', v + ' CPM', v + '打/分', '每分钟' + v + '键'); },
    tower: function (v) { return T(v + '층', v + ' floors', v + '階', v + '层'); },
    strokes: function (v) { return T(v + '타', v + ' strokes', v + '打', v + '杆'); },
    meter: function (v) { return v.toLocaleString() + 'm'; },
    flower: function (v) { return T(v + '종 수집', v + ' flowers', v + '種コレクト', '收集' + v + '种'); },
    wins: function (v) { return T(v + '연승', v + '-win streak', v + '連勝', v + '连胜'); },
    endings: function (v) { return T('결말 ' + v + '개', v + ' endings', '結末' + v + '個', v + '个结局'); },
    chapter: function (v) { return T(v + '장 클리어', 'Chapter ' + v + ' cleared', v + '章クリア', '通关第' + v + '章'); },
    friends: function (v) { return T(v + '명 구출', v + ' rescued', v + '人救出', '救出' + v + '人'); },
    found: function (v) { return T(v + '판 성공', v + ' cleared', v + 'ステージ成功', '成功' + v + '关'); }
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

  window.KemoFormats = { FORMATS: FORMATS, raw: raw, LOWER: LOWER };
})();
