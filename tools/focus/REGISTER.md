# 공용 파일에 합칠 것 (케모미미 집중 타이머)

기록(best)은 없음: 도구라 순위·카드 기록을 두지 않음 (나니키루와 같음). 새 fmt 없음.

## catalog.js `items` (tools 그룹, 나니키루 다음 줄)
```js
    { href: 'tools/focus/', name: '케모미미 집중 타이머', desc: '친구와 같이 공부하는 뽀모도로 타이머. 할 일 목록, 날마다 집중한 시간 달력과 연속 기록, 빗소리·모닥불·카페 배경 소리, 큰 시계 집중 모드', emoji: '🍅', color: 'g-rose',
      group: 'tools', keywords: '집중 타이머 뽀모도로 공부 할일 투두 스톱워치 백색소음 빗소리 공부시간 기록 pomodoro focus timer study todo' },
```

## catalog.js `CATALOG_EN`
```js
  "tools/focus/": ["Kemomimi Focus Timer", "A pomodoro timer with a friend who studies beside you: to-do list, daily focus calendar and streaks, rain/campfire/cafe ambience and a big-clock focus mode. (Korean only)"],
```

## i18n.js `cat_ja`
```js
      "tools/focus/": [
          "ケモミミ集中タイマー",
          "友だちと一緒に勉強するポモドーロタイマー。やることリスト、毎日の集中時間カレンダーと連続記録、雨音・たき火・カフェの環境音、大きな時計の集中モード（韓国語のみ）。"
      ],
```

## i18n.js `cat_zh`
```js
      "tools/focus/": [
          "兽耳专注计时器",
          "和朋友一起学习的番茄钟。待办清单、每日专注时间日历与连续天数、雨声·篝火·咖啡馆环境音、大时钟专注模式（仅韩语）。"
      ],
```

## CLAUDE.md 구조 목록 (나니키루 문단 다음)
```md
- `tools/focus/` — **케모미미 집중 타이머** (2027-01-01 지휘 세션 요청, 뽀모도로 + 할 일 도구. 도구 칸, 한국어만, 위쪽 바가 홈 링크라 홈 버튼 없음). `js/timer.js`(상태 기계, 노드에서 돌아감: `tm = {ph, run, end, left, n}` — 도는 동안은 끝나는 시각 `end`(Date.now)만 적어 두어 탭을 닫거나 백그라운드여도 다시 열면 `tick`이 그사이 끝난 단계를 모두 처리, 자동 이어 하기면 끝난 시각부터 다음 단계가 흐름. 끝까지 한 집중만 뽀모도로, 중간에 그만둔 집중은 1분 넘으면 시간만 기록, `every`번마다 긴 휴식), `js/stats.js`(날마다 `days['YYYY-MM-DD'] = {ms, n, t:{할 일: ms}}`(이 기기 날짜), 최근 `log` 300개, 이번 주(월요일 시작)·달력·연속 집중한 날·할 일별 시간, 2년 넘은 날은 할 일별 나눔을 지움), `js/tasks.js`(할 일: 예상 뽀모도로 수 `est`, 지금 하는 일 `cur`, 지운 일 이름 `names`), `js/data.js`(친구 10명 한마디, 배경 소리 목록), `js/audio.js`(알림 소리와 배경 소리: 빗소리·모닥불·카페·파도·숲·잔잔한 잡음은 WebAudio 잡음을 걸러 만들고, '잔잔한 곡'은 `bgm.js`로 `js/song.js`), `js/buddy.js`(창문·책상·친구 장면, 책 읽기·쓰기·졸기·응원·기지개), `js/main.js`(화면, 탭 제목에 남은 시간, 알림(Notification, 허락받아서), Wake Lock, 집중 모드, 단축키, 여러 탭이면 localStorage를 다시 읽어 같은 집중을 두 번 안 셈). 저장 `syasidev:focus`(`{set, tm, L, st, pref}`, 1년 매일 8번에 약 11만 자), 파일 내보내기/가져오기. 규칙·통계를 고치면 `node tools/focus/test/check.mjs`(시간대를 바꿔 `TZ=America/New_York`로도)로 다시 확인. 설계는 폴더의 `DESIGN.md`.
```

## sitemap.xml
```xml
  <url><loc>https://syasidev.github.io/tools/focus/</loc><lastmod>2027-01-01</lastmod><priority>0.6</priority></url>
```
