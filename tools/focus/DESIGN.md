# 케모미미 집중 타이머 설계 메모

뽀모도로 타이머 + 할 일 목록 + 통계 + 같이 공부하는 친구. 도구 칸 (한국어만, game-i18n.js 없음). 본보기는 `tools/nanikiru/` (위쪽 바가 홈 링크, 홈 버튼 없음).

## 파일
- `js/timer.js` — 상태 기계 (노드에서 돌아감). `tm = {ph, run, end, left, n}`. 도는 동안은 끝나는 시각 `end`(Date.now 기준 ms)만 저장하므로 탭을 닫거나 백그라운드여도 다시 열면 `tick(tm, set, now)`가 그사이 끝난 단계를 차례로 처리한다. 자동 이어 하기면 다음 단계는 **끝난 시각부터** 흐른 것으로 친다. 함수는 일어난 일 목록을 돌려줌: `{type:'focus', ms, at, done}`(집중 기록), `{type:'end', ph, next, at, auto}`(알림·소리).
  - 끝까지 한 집중 = 뽀모도로 1개(`done`), `n` +1, `n % every === 0`이면 긴 휴식.
  - 건너뛰기·처음으로·단계 바꾸기로 중간에 그만둔 집중은 1분(`MIN_CREDIT`) 넘게 했으면 시간만 기록(뽀모도로 아님). 건너뛰기는 집중 → 짧은 휴식, 휴식 → 집중, 멈춘 채.
  - 설정을 바꾸면 아직 시작 안 한 단계만 새 길이 (`applySettings`).
- `js/stats.js` — 날마다 합계 `days['YYYY-MM-DD'(이 기기 날짜)] = {ms, n, t:{할 일 id: ms}}`, 최근 기록 `log`(300개). 이번 주(월요일 시작), 달력(`monthGrid`, 월요일 시작), 연속 집중한 날(`streak`: 1분 이상 한 날, 오늘 아직 안 했으면 어제까지 이어진 것도 셈), 할 일별 시간. 집중이 자정을 넘으면 끝난 날에 넣음. 2년 넘은 날은 할 일별 나눔을 지움(`compact`, 저장 크기).
- `js/tasks.js` — 할 일 `{id, title, est, done, ms, ok, at}`, 지운 일 이름 `names`(통계용), 지금 하는 일 `cur`. 끝낸 일은 아래로, 새 일은 끝낸 일 앞.
- `js/data.js` — 친구 10명과 한마디(`start`·`mid`·`rest`·`done`), 배경 소리·알림 소리 목록.
- `js/audio.js` — 알림 소리(종·실로폰·새, 집중 끝은 올라가는 소리, 휴식 끝은 내려가는 소리), 배경 소리(흰·분홍·갈색 잡음 버퍼를 걸러 빗소리·모닥불·카페·파도·숲·잔잔한 잡음, 가끔 나는 빗방울·탁탁·잔 소리·새소리), '잔잔한 곡'은 `assets/kemo/bgm.js`로 `js/song.js`(calm). AudioContext는 `assets/kemo/sound.js`의 것을 같이 씀. 곡을 고르면 사이트 배경 음악 끄기(`syasidev:bgm`)가 켜짐으로 바뀐다.
- `js/buddy.js` — 장면 캔버스: 창문(실제 시각으로 낮·노을·밤, 고른 배경 소리에 맞춰 비·숲·바다·모닥불 빛·카페 전구), 책상, 친구(`drawChibi`)와 움직임(책 읽기·쓰기·가끔 졸기·마지막 1분 응원·휴식 기지개·멈춤·기다림).
- `js/main.js` — 화면. 0.25초마다 `tick`, 끝나는 시각에 `setTimeout` 한 번 더. 탭 제목에 남은 시간, 알림(허락받아서, 창을 안 보고 있을 때만, 서비스 워커 `showNotification` 먼저), 화면 켜 두기(Wake Lock), 집중 모드(전체 화면 큰 시계), 단축키 Space/K·S·R·F·N·Esc.
  - 여러 탭: 행동 전과 단계가 끝날 때 localStorage 원문을 다시 읽어 다른 탭이 먼저 처리했으면 그걸 씀(같은 집중을 두 번 기록하지 않게), `storage` 이벤트로도 맞춤.
  - 다시 열었을 때 그사이 끝난 집중이 있으면 '자리를 비운 동안 집중 N번' 알림. 90초 안에 끝난 것만 소리·알림.

## 저장
`syasidev:focus` 하나 = `{v, set:{focus, short, long, every, autoBreak, autoFocus}, tm, L:{tasks, names, cur}, st:{days, log}, pref:{buddy, amb, vol, ambFocus, alarm, alarmVol, notify, wake, title, goal, tab, by, est}}`. 1년 매일 8번 + 할 일 100개에 약 11만 자(한도 90만 자). 설정의 파일 내보내기/가져오기(`app: 'kemo-focus'`), 기록 모두 지우기.

## 확인
`node tools/focus/test/check.mjs` (시간대를 바꿔서도: `TZ=America/New_York`, `TZ=Asia/Seoul`) — 시작·멈춤·닫았다 연 뒤 지난 시간 반영·모두 자동일 때 긴 휴식까지·건너뛰기·설정 변경·통계 합계·주/달력·연속 날·할 일 순서·저장 크기.
