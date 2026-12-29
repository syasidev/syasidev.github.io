# 코코의 방탈출 추리 — 공용 파일에 넣을 것

이 게임 폴더 밖의 공용 파일은 건드리지 않았다. 합칠 때 아래 줄을 각 파일에 넣는다.

## 1. `assets/js/catalog.js` — `items`에 (게임 그룹)

```js
    { href: 'games/kemo-escape/', name: '코코의 방탈출 추리', desc: '꼬마 탐정 코코가 잠긴 방을 살피고 단서를 모아 아이템을 합치고, 자물쇠·거울·톱니바퀴·저울 퍼즐 36개를 풀어 탈출한 뒤 범인·방법·이유를 밝힌다. 사건 9개, 수수께끼의 거울 여우와 진짜 결말', emoji: '🔍', color: 'g-violet',
      group: 'games', keywords: '방탈출 추리 탐정 퍼즐 수수께끼 단서 자물쇠 포인트앤클릭 여우 코코 아리 케모미미 escape room mystery detective', bestKey: 'kemo_escape_best', fmt: 'stars', board: false, updated: '2026-12-29' },
```

## 2. `assets/js/catalog.js` — 끝의 `CATALOG_EN`에

```js
  "games/kemo-escape/": ["Koko's Escape Mysteries", "Little detective Koko searches locked rooms, gathers clues, combines items and solves 36 lock, mirror, gear and scale puzzles to escape, then names the culprit, the method and the motive. 9 cases, a mysterious Mirror Fox and a true ending."],
```

## 3. `assets/js/i18n.js` — `cat_ja`에

```js
      "games/kemo-escape/": [
          "ココの脱出ミステリー",
          "少女探偵ココが鍵のかかった部屋を調べ、手がかりを集めてアイテムを組み合わせ、錠・鏡・歯車・天びんのパズル36個を解いて脱出し、犯人・方法・理由を明かす。事件9つ、なぞの鏡のキツネと真のエンディング。"
      ],
```

## 4. `assets/js/i18n.js` — `cat_zh`에

```js
      "games/kemo-escape/": [
          "可可的密室推理",
          "小侦探可可搜查上锁的房间，收集线索、组合道具，解开锁、镜子、齿轮、天平等36道谜题逃出房间，再指认犯人、手法和动机。9个案件，神秘的镜子狐狸和真结局。"
      ],
```

## 5. `sitemap.xml`

```xml
  <url><loc>https://syasidev.github.io/games/kemo-escape/</loc><lastmod>2026-12-29</lastmod><priority>0.8</priority></url>
```

## 6. `CLAUDE.md` — 구조 목록에 (다른 게임 문단 뒤)

```md
- `games/kemo-escape/` — **코코의 방탈출 추리** (2026-12-29 사용자 요청 '방탈출 + 추리', 포인트앤클릭 방탈출). 꼬마 탐정 코코가 사건마다 다른 조수 친구(힌트 담당)와 잠긴 방을 살펴 단서·아이템을 모으고 퍼즐을 풀어 탈출한 뒤 범인·방법·이유를 고른다. 사건 9개(`js/cases/c1..c9.js`, 방 2~4개·화면 3~6개, 기준 시간 `par` 18~30분): 미유의 카페·보리의 곰 도서관·토토의 시계탑·포코의 골동품 가게·나비의 한밤 미술관·콩이의 기차 객실·모모의 과자 공장·루의 산장·아리의 거울 저택(마지막, 조수 아리는 거울 속에 갇힘). 사건마다 남는 '거울 여우' 카드와 숨은 🪞 거울 조각(사건마다 1개) — 8개를 모두 모으면 마지막 사건이 진짜 결말(`trueEnd`, 거울 아리 `mari`가 친구가 됨), 아니면 `normalEnd`. 사건 표는 선언형: `views`(화면, 확대 화면은 `back`), 물건 `props`의 `on`(조건 `if`가 맞는 첫 동작: 말·얻기·단서·깃발·이동·퍼즐·탈출), 아이템 `use`(무엇에 쓰면 무엇), 합치기 `combine`, 단서 `clues`, 추리 `deduce`(질문 3개), 힌트 `hints`(단계마다 3줄). 깃발은 `got:x`·`clue:x`·`solved:p`·`used:x`. `js/engine.js`(진행, 노드에서 돌아감, 별: 해결 ★ + 힌트·틀린 추리 2 이하 ★ + 기준 시간 안 ★), `js/puzzles.js`(퍼즐 31종 `init/acts/apply/done`, 풀이기 `solve`·`bfs`), `js/pview.js`(퍼즐 그림·입력), `js/draw.js`·`art.js`·`pics.js`(방·물건·그림을 코드로 그림), `js/main.js`(화면·입력·수첩·추리·결과). 사건이나 퍼즐을 고치면 `node games/kemo-escape/tools/check.mjs`로 모든 상태에서 막다른 길이 없는지, 퍼즐 답이 단서와 맞는지, 처음부터 끝까지 풀리는지 확인한다. 조작: 휴대폰은 톡 + 아래 ‹ › 로 둘러보기, 아이템은 눌러 고르거나 끌어 놓기, 컴퓨터는 마우스 + ←→ Esc 1~9 H N Space. 저장 키 `kemo_escape_save_v1`(`{done:{사건:{st,t,n}}, cur:하던 사건 상태, shards:{사건:1}, seen}`), 최고 기록 `kemo_escape_best`(별 합계, `fmt:'stars'`, 순위 없음).
```

그리고 같은 파일의 친구 목록 문단(`friends/`)의 "게임 속 조연도 친구들로 맞춤" 끝에 한 마디:

```md
방탈출 추리 = 탐정 코코와 사건마다 조수(미유·보리·토토·포코·나비·콩이·모모·루·아리), 거울 아리는 이야기 속 인물(`FRIENDS`에 넣지 않음)
```

## 확인한 것

- `games/kemo-escape/index.html`에 seo·pwa 블록, theme-color, 파비콘, common.js, game-i18n.js, home-button.js, `#pauseBtn`, BGM 한 줄이 있다.
- 번역은 `i18n/tr.json` → `python3 assets/i18n/build.py`로 `i18n/{en,ja,zh}.js`를 만들었다. build.py를 돌려도 다른 게임 파일은 바뀌지 않았다.
