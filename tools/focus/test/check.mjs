// 노드 검사: node tools/focus/test/check.mjs (TZ를 바꿔도 날짜 계산이 맞는지 보려면 TZ=Asia/Seoul 등)
import assert from 'node:assert/strict';
import * as T from '../js/timer.js';
import * as S from '../js/stats.js';
import * as L from '../js/tasks.js';

const M = 60000;
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const set = { ...T.DEFAULT_SET };
const t0 = new Date(2027, 0, 4, 9, 0, 0).getTime(); // 2027-01-04 월요일 9시

ok('처음 상태', () => {
  const tm = T.create(set);
  assert.equal(tm.ph, 'focus'); assert.equal(tm.run, false); assert.equal(T.remaining(tm, t0), 25 * M);
});

ok('시작·멈춤·다시 시작', () => {
  const tm = T.create(set);
  T.start(tm, t0);
  assert.equal(T.remaining(tm, t0 + 10 * M), 15 * M);
  T.pause(tm, t0 + 10 * M);
  assert.equal(T.remaining(tm, t0 + 60 * M), 15 * M, '멈춘 동안은 안 줄어듦');
  T.start(tm, t0 + 60 * M);
  assert.equal(T.remaining(tm, t0 + 70 * M), 5 * M);
  assert.deepEqual(T.tick(tm, set, t0 + 70 * M), []);
  const ev = T.tick(tm, set, t0 + 75 * M);
  assert.equal(ev[0].type, 'focus'); assert.equal(ev[0].ms, 25 * M); assert.equal(ev[0].done, true); assert.equal(ev[0].at, t0 + 75 * M);
  assert.equal(ev[1].type, 'end'); assert.equal(ev[1].next, 'short');
  assert.equal(tm.ph, 'short'); assert.equal(tm.run, true, '자동 휴식'); assert.equal(tm.n, 1);
});

ok('닫아 둔 동안 지난 시간 반영 (자동 이어 하기 없음)', () => {
  const tm = T.create(set); T.start(tm, t0);
  const s = { ...set, autoBreak: false };
  const ev = T.tick(tm, s, t0 + 3 * 60 * M);
  assert.equal(ev.filter((e) => e.type === 'focus').length, 1);
  assert.equal(tm.ph, 'short'); assert.equal(tm.run, false); assert.equal(T.remaining(tm, t0 + 5 * 60 * M), 5 * M);
});

ok('모두 자동이면 끝난 시각부터 이어서 흐름 + 4번째 뒤 긴 휴식', () => {
  const s = { ...set, autoBreak: true, autoFocus: true };
  const tm = T.create(s); T.start(tm, t0);
  // 집중25 휴5 집중25 휴5 집중25 휴5 집중25 긴15 = 130분
  const ev = T.tick(tm, s, t0 + 130 * M + 1000);
  const focus = ev.filter((e) => e.type === 'focus');
  assert.equal(focus.length, 4);
  assert.deepEqual(focus.map((e) => (e.at - t0) / M), [25, 55, 85, 115]);
  const ends = ev.filter((e) => e.type === 'end').map((e) => e.next);
  assert.deepEqual(ends, ['short', 'focus', 'short', 'focus', 'short', 'focus', 'long', 'focus']);
  assert.equal(tm.ph, 'focus'); assert.equal(tm.run, true);
  assert.equal(T.remaining(tm, t0 + 130 * M + 1000), 25 * M - 1000);
});

ok('건너뛰기: 1분 넘게 한 집중은 기록, 뽀모도로로는 안 셈', () => {
  const tm = T.create(set); T.start(tm, t0);
  const ev = T.skip(tm, set, t0 + 7 * M);
  assert.equal(ev.length, 1); assert.equal(ev[0].ms, 7 * M); assert.equal(ev[0].done, false);
  assert.equal(tm.ph, 'short'); assert.equal(tm.run, false); assert.equal(tm.n, 0);
  assert.deepEqual(T.skip(tm, set, t0 + 8 * M), [], '휴식 건너뛰기는 기록 없음');
  assert.equal(tm.ph, 'focus');
  T.start(tm, t0 + 9 * M);
  assert.deepEqual(T.skip(tm, set, t0 + 9 * M + 30000), [], '1분 안쪽은 기록 안 함');
});

ok('다시(reset)·단계 고르기', () => {
  const tm = T.create(set); T.start(tm, t0);
  const ev = T.reset(tm, set, t0 + 3 * M);
  assert.equal(ev[0].ms, 3 * M); assert.equal(tm.run, false); assert.equal(tm.left, 25 * M);
  T.choose(tm, set, 'long', t0); assert.equal(tm.ph, 'long'); assert.equal(tm.left, 15 * M);
});

ok('설정 바꾸기', () => {
  const tm = T.create(set);
  const s2 = { ...set, focus: 50 };
  T.applySettings(tm, set, s2); assert.equal(tm.left, 50 * M);
  T.start(tm, t0); T.pause(tm, t0 + M);
  T.applySettings(tm, s2, { ...s2, focus: 30 }); // 49분 남았지만 새 길이 30분보다 길면 30분
  assert.equal(tm.left, 30 * M);
});

ok('저장값 고치기', () => {
  const tm = T.normalize({ ph: 'x' }, set); assert.equal(tm.ph, 'focus');
  const tm2 = T.normalize({ ph: 'short', run: true, end: t0, left: 999999999, n: 3 }, set);
  assert.equal(tm2.left, 5 * M); assert.equal(tm2.n, 3);
});

ok('시계 표시', () => {
  assert.equal(T.fmtClock(25 * M), '25:00'); assert.equal(T.fmtClock(59001), '01:00'); assert.equal(T.fmtClock(500), '00:01'); assert.equal(T.fmtClock(0), '00:00');
});

ok('통계 합계·오늘·이번 주·달력', () => {
  const st = S.normalize({});
  const day = (d, h) => new Date(2027, 0, d, h).getTime();
  S.addFocus(st, { ms: 25 * M, at: day(4, 10), done: true }, 'a');
  S.addFocus(st, { ms: 25 * M, at: day(4, 11), done: true }, 'a');
  S.addFocus(st, { ms: 10 * M, at: day(4, 12), done: false }, 'b');
  S.addFocus(st, { ms: 25 * M, at: day(5, 23), done: true }, '');
  S.addFocus(st, { ms: 25 * M, at: day(10, 9), done: true }, 'b'); // 다음 주 일요일? 1/10은 일요일
  S.addFocus(st, { ms: 25 * M, at: day(11, 9), done: true }, 'b'); // 다음 주 월요일
  assert.equal(S.day(st, '2027-01-04').ms, 60 * M); assert.equal(S.day(st, '2027-01-04').n, 2);
  const wk = S.weekKeys(day(6, 15));
  assert.deepEqual([wk[0], wk[6]], ['2027-01-04', '2027-01-10']);
  assert.deepEqual(S.weekKeys(day(10, 23))[0], '2027-01-04', '일요일은 같은 주');
  const w = S.sumDays(st, wk);
  assert.equal(w.ms, 110 * M); assert.equal(w.n, 4); assert.equal(w.active, 3);
  assert.equal(w.t.a, 50 * M); assert.equal(w.t.b, 35 * M); assert.equal(w.t._, 25 * M);
  assert.deepEqual(S.byTask(w).map((x) => x[0]), ['a', 'b', '_']);
  const all = S.total(st); assert.equal(all.ms, 135 * M); assert.equal(all.n, 5);
  const g = S.monthGrid(st, 2027, 0);
  assert.equal(g.filter((c) => c === null).length, 4, '2027-01-01은 금요일 → 월요일 시작에서 앞 칸 4개');
  assert.equal(g.filter(Boolean).length, 31);
  assert.equal(g.find((c) => c && c.d === 4).ms, 60 * M);
  assert.equal(st.log.length, 6);
});

ok('연속 집중한 날', () => {
  const st = S.normalize({});
  const day = (m, d) => new Date(2027, m, d, 12).getTime();
  for (const d of [1, 2, 3]) S.addFocus(st, { ms: 25 * M, at: day(0, d), done: true }, '');
  for (const d of [6, 7, 8, 9]) S.addFocus(st, { ms: 25 * M, at: day(0, d), done: true }, '');
  S.addFocus(st, { ms: 30000, at: day(0, 10), done: false }, ''); // 1분 안 됨 → 안 셈
  assert.deepEqual(S.streak(st, day(0, 9)), { cur: 4, best: 4, today: true });
  assert.deepEqual(S.streak(st, day(0, 10)), { cur: 4, best: 4, today: false }, '오늘 아직 안 했으면 어제까지');
  assert.deepEqual(S.streak(st, day(0, 11)), { cur: 0, best: 4, today: false });
  // 달이 바뀌어도 이어짐
  const s2 = S.normalize({});
  for (const [m, d] of [[0, 30], [0, 31], [1, 1]]) S.addFocus(s2, { ms: 25 * M, at: day(m, d), done: true }, '');
  assert.equal(S.streak(s2, day(1, 1)).cur, 3);
  assert.equal(S.addDays('2028-02-28', 1), '2028-02-29'); assert.equal(S.addDays('2027-12-31', 1), '2028-01-01');
});

ok('기록 개수 한도', () => {
  const st = S.normalize({});
  for (let i = 0; i < 400; i++) S.addFocus(st, { ms: M, at: t0 + i * M, done: false }, '');
  assert.equal(st.log.length, S.LOG_MAX); assert.equal(S.day(st, '2027-01-04').ms, 400 * M);
});

ok('할 일 목록', () => {
  const Ls = L.normalize({});
  const a = L.add(Ls, '  영어 단어  ', 3, t0), b = L.add(Ls, '수학', 2, t0 + 1), c = L.add(Ls, '일기', 1, t0 + 2);
  assert.equal(a.title, '영어 단어'); assert.equal(L.add(Ls, '   ', 1, t0), null);
  assert.deepEqual(Ls.tasks.map((t) => t.title), ['영어 단어', '수학', '일기']);
  L.move(Ls, c.id, -1); assert.deepEqual(Ls.tasks.map((t) => t.title), ['영어 단어', '일기', '수학']);
  assert.equal(L.move(Ls, a.id, -1), false);
  Ls.cur = a.id;
  L.toggleDone(Ls, a.id); assert.equal(Ls.cur, ''); assert.deepEqual(Ls.tasks.map((t) => t.title), ['일기', '수학', '영어 단어']);
  const d = L.add(Ls, '독서', 2, t0 + 3); assert.deepEqual(Ls.tasks.map((t) => t.title), ['일기', '수학', '독서', '영어 단어'], '새 일은 끝낸 일 앞');
  L.toggleDone(Ls, a.id); assert.equal(Ls.tasks[3].title, '영어 단어'); assert.equal(Ls.tasks[3].ok, false);
  L.credit(Ls, b.id, { ms: 25 * M, done: true }); L.credit(Ls, b.id, { ms: 5 * M, done: false });
  assert.equal(L.find(Ls, b.id).done, 1); assert.equal(L.find(Ls, b.id).ms, 30 * M);
  assert.deepEqual(L.left(Ls), { est: 8, done: 1, rest: 7, open: 4 });
  L.moveTo(Ls, 0, 3); assert.equal(Ls.tasks[3].title, '일기');
  L.remove(Ls, d.id); assert.equal(Ls.tasks.length, 3); assert.equal(Ls.names[d.id], '독서', '지운 일 이름은 남음');
  L.toggleDone(Ls, c.id); assert.equal(L.clearDone(Ls), 1);
  const back = L.normalize(JSON.parse(JSON.stringify(Ls))); assert.deepEqual(back.tasks, Ls.tasks);
});

ok('저장 크기 (1년 매일 8번 + 할 일 100개)', () => {
  const st = S.normalize({}); const Ls = L.normalize({});
  for (let i = 0; i < 100; i++) L.add(Ls, '할 일 이름이 꽤 긴 편인 작업 번호 ' + i, 4, t0 + i);
  for (let d = 0; d < 365; d++) for (let k = 0; k < 8; k++) S.addFocus(st, { ms: 25 * M, at: t0 + d * 86400000 + k * 30 * M, done: true }, Ls.tasks[(d * 8 + k) % 100].id);
  const size = JSON.stringify({ st, Ls }).length;
  console.log('   저장 크기', size, '자');
  assert.ok(size < 900000);
});

console.log(n, '개 검사 통과');
