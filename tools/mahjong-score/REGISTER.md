# 지휘 세션이 공용 파일에 합칠 것

## catalog.js items (도구 칸, 나니키루 다음 줄)
```js
    { href: 'tools/mahjong-score/', name: '마작 점수 계산기', desc: '리치마작 화료 손패의 역·판수·부수·점수를 계산하는 학습 도구. 손패 나누기를 모두 해 보고 가장 높은 점수를 고르고, 부수 내역·점수표·점수 맞히기 연습까지', emoji: '🀄', color: 'g-orange',
      group: 'tools', keywords: '마작 리치마작 점수 계산 점수계산기 부수 판수 역 역만 만관 점수표 부계산 mahjong riichi score calculator fu han yaku' },
```
(기록 없음: best/fmt 안 씀)

## CATALOG_EN
```js
  "tools/mahjong-score/": ["Mahjong Score Calculator", "Calculate yaku, han, fu and points of a winning riichi mahjong hand, trying every way to split the hand. With a fu breakdown, score table and scoring practice. (Korean only)"]
```

## i18n.js cat_ja
```js
      "tools/mahjong-score/": [
          "麻雀点数計算機",
          "リーチ麻雀の和了形の役・翻数・符・点数を計算する学習ツール。手牌の分け方をすべて試していちばん高い点数を選び、符の内訳・点数表・点数当て練習も（韓国語のみ）。"
      ]
```

## i18n.js cat_zh
```js
      "tools/mahjong-score/": [
          "麻将点数计算器",
          "计算立直麻将和牌的役、番数、符数和点数的学习工具。尝试所有拆牌方式并选出最高点数，还有符数明细、点数表和算分练习（仅韩语）。"
      ]
```

## CLAUDE.md 구조 목록 (나니키루 문단 다음)
```md
- `tools/mahjong-score/` — **마작 점수 계산기** (2027-01-01 지휘 세션 요청, 리치마작 화료 손패의 역·판·부·점수 학습 도구, 나니키루 연습과 짝. 도구 칸, 한국어만, 친구 캐릭터 없음). 나니키루의 `mahjong.js`(패 번호·표기·`counts`·`rng`)와 `tiles.js`(`tileSVG`)를 불러 쓰기만 한다. `js/score.js`(노드에서 돌아감: `score(inp, settings)` — 입력은 닫힌 패 `hand`(화료패 빼고)·`win`·부로 `melds`(`chi`는 가장 작은 패, `pon`/`minkan`/`ankan`)·쯔모·장풍/자풍(자풍 0 = 친)·리치/더블/일발/해저·하저 `last`/영상개화/창깡/천화·지화 `heaven`·도라·뒷도라 표시패·적도라·본장·공탁. 손패 나누기 `decompose`를 모두 하고 화료패가 들어간 몸통마다(대기·론 샤보는 명각) + 치또이츠 + 국사를 `evaluate`해서 점수가 가장 높은 것. 역만은 겹쳐 더함, 설정 `DEFAULTS`: 더블 역만 `dbl`·키리아게 `kiriage`·헤아림 역만 `kazoe`·쿠이탕 `kuitan`·연풍 머리 `renpu` 4/2부. `basePoints`·`payments`(본장 300·공탁 1000)·`waits`(기다리는 패마다 점수)·`tableCell`), `js/notation.js`(표기 `'123m456p55m789s23s+4s 치234m 퐁555z 깡1111s 안깡9999p'`, `+` 뒤 = 화료패, 없으면 마지막 패, `0` = 적도라), `js/practice.js`(무작위 화료 손패 `makePractice`, 점수 보기 `pointChoices`), `js/main.js`(점수 계산 탭: 넣을 곳 고르기 + 패 고르기·표기, 상황, 규칙 설정, 결과 = 역·부수 표·기본점·손패 나누기·다른 나누기, 화료패를 비우면 기다리는 패별 점수 / 점수표 탭 / 연습 탭: 판·부 맞히기·점수 고르기 × 멘젠만·부로 섞어서). 계산을 고치면 `node tools/mahjong-score/test/check.mjs`(알려진 점수 60여 개 + 연습 문제). 저장 `syasidev:mahjong-score`(`{tab, target, s, c, tb, pr, st, cur}`). 위쪽 바가 홈 링크라 홈 버튼은 넣지 않음. 설계는 `DESIGN.md`.
```

## sitemap.xml
```xml
  <url><loc>https://syasidev.github.io/tools/mahjong-score/</loc><lastmod>2027-01-01</lastmod><priority>0.6</priority></url>
```
