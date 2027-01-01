# 케모미미 타자 연습 — 공용 파일에 합칠 것 (지휘 세션용)

폴더 `tools/typing/`. 한국어 화면만 (game-i18n.js 안 넣음). 위쪽 바가 홈 링크라 홈 버튼 없음(나니키루와 같음).

## 1. `assets/js/catalog.js` items (나니키루 줄 뒤)

최고 기록은 `Syasi.set('typing-best', 숫자)` = localStorage `syasidev:typing-best` (한글 짧은 글·긴 글의 최고 타수). 그래서 `bestKey`가 아니라 `best: 'typing-best'`. 순위에 올라감(`board` 안 씀). 새 형식 `fmt: 'cpm'` (아래 2번).

```js
    { href: 'tools/typing/', name: '케모미미 타자 연습', desc: '한글 두벌식과 영어 자판 타자 연습. 자리 연습 단계, 낱말, 속담·짧은 글, 케모미미 친구 이야기 긴 글로 타수와 정확도를 기르고, 틀린 자모 순위와 약한 키 연습, 날짜별 기록 그래프까지', emoji: '⌨️', color: 'g-sky',
      group: 'tools', keywords: '타자 타자연습 한글 영어 두벌식 자판 키보드 타수 분당타수 정확도 자리연습 낱말 속담 긴글 typing keyboard wpm cpm practice korean', best: 'typing-best', fmt: 'cpm', updated: '2027-01-01' },
```

## 2. `assets/js/formats.js` FORMATS에 새 형식 `cpm` (분당 타수, 클수록 좋음 — `LOWER`에 넣지 않음)

```js
    cpm: function (v) { return T(v + '타', v + ' CPM', v + '打/分', '每分钟' + v + '键'); },
```

(기존 `strokes`는 골프용이라 영어가 'strokes'로 나와서 따로 만듦.)

## 3. `CATALOG_EN` (catalog.js 끝)

```js
  "tools/typing/": ["Kemomimi Typing Practice", "Korean (2-set) and English keyboard typing practice: key drills by stage, words, proverbs and short sentences, and long stories about the Kemomimi Friends. Shows typing speed and accuracy, your most-missed keys with targeted drills, and a daily progress chart. (Korean only)"]
```

## 4. `assets/js/i18n.js` — `cat_ja`

```js
      "tools/typing/": [
          "ケモミミタイピング練習",
          "ハングル（2ボル式）と英語キーボードのタイピング練習。段階別のキー位置練習、単語、ことわざ・短文、ケモミミの友だちのお話の長文で速さと正確さをきたえ、よく間違えるキーの順位と苦手キー練習、日付ごとの記録グラフも（韓国語のみ）。"
      ]
```

## 5. `assets/js/i18n.js` — `cat_zh`

```js
      "tools/typing/": [
          "兽耳打字练习",
          "韩文（两套式）和英文键盘打字练习。分阶段的指法练习、单词、谚语和短句、兽耳朋友们的小故事长文，锻炼速度和准确率，还有常错按键排行、弱项按键练习和按日期的记录图表（仅韩语）。"
      ]
```

## 6. `CLAUDE.md` 구조 목록 (나니키루 문단 뒤)

```markdown
- `tools/typing/` — **케모미미 타자 연습** (2027-01-01 지휘 세션 요청, 한글 두벌식 + 영어 QWERTY 타자 연습. 도구 칸, 한국어 화면만). 모드: 자리 연습(단계 11개씩 `STAGES`: 앞 줄 낱자 묶음, 뒤 줄 배운 키로만 된 낱말, 정확도 90%면 ✓)·낱말·짧은 글(속담·문장)·긴 글(친구 10명 이야기, 한글·영어 10편씩)·약한 키 연습. **타수는 키 하나 = 1타, 한글은 자모 단위**(겹모음·겹받침 2타, 쌍자음·ㅒㅖ는 Shift와 1타), 타수 = 맞게 친 키 ÷ 분(쉰 시간은 한 번에 5초까지), 영어는 WPM = 타수÷5도. **판정은 입력창 값을 키 목록으로 풀어 목표 키 목록과 자리마다 비교**해서, IME 조합 중인 글자('하나'를 칠 때 '한')는 조합 단계가 맞으면 틀리지 않음, composition 이벤트가 없는 휴대폰 키보드도 같음(바뀐 값의 같은 앞부분 뒤만 새로 친 키로 셈). 한/영을 안 바꾸고 친 영문은 두벌식으로 바꿔 줌. `js/hangul.js`(분해 `keys`, 조합기 `compose`, 두벌식 `DUBEOL`, 자판·손가락 `ROWS`/`FINGER_OF`, 노드에서 돌아감), `js/engine.js`(`Session`: 줄 진행·판정·통계·결과, `weakKeys`, 노드에서 돌아감), `js/texts.js`(글감: 직접 쓴 글과 전래 속담만, 자판에 없는 글자 `…` 금지), `js/drill.js`(단계, 연습 판 만들기), `js/keyboard.js`(화면 키보드: 다음 키·Shift 빛내기, 약한 키 지도), `js/chart.js`(날짜별 선 그래프), `js/main.js`(화면, 응원 친구 `drawChibi`). 글감·판정을 고치면 `node tools/typing/test/check.mjs`(분해·조합·IME 단계·타수 계산·모든 글감 칠 수 있는지). 저장 `syasidev:typing`(`{lang, mode, kb, strict, friend, hist:[최근 500], best:{'ko:short':{c,a,t}}, stage, story, keys:{ko|en:{키:{n,e}}}}`), 최고 기록 `syasidev:typing-best`(한글 짧은 글·긴 글 최고 타수, 맞게 친 자모 60개 넘게 + 정확도 85% 넘게일 때만, catalog `best: 'typing-best'`, 새 형식 `fmt: 'cpm'` 'N타', 순위 있음). 설계는 `DESIGN.md`.
```

## 7. `sitemap.xml` (나니키루 줄 뒤)

```xml
  <url><loc>https://syasidev.github.io/tools/typing/</loc><lastmod>2027-01-01</lastmod><priority>0.6</priority></url>
```
