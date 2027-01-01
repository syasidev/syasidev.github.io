# 토토의 구름 탑 — 공용 파일에 합칠 것 (지휘 세션용)

폴더 `games/kemo-climb/`. 게임 폴더 밖은 아무것도 고치지 않았다.
최고 기록 `kemo_climb_best` = 진짜 모드에서 가장 높이 간 높이(미터, 정수). 기존 형식 `fmt: 'meter'`(종이비행기와 같음), **순위 있음**(`board` 안 씀).
꼭대기 도착 시간은 저장 `kemo_climb_save_v1`의 `clear.real.t`에 따로 있다.

## 1. `assets/js/catalog.js` items (게임 칸, 맨 위 새 게임들 쪽)

```js
    { href: 'games/kemo-climb/', name: '토토의 구름 탑', desc: '누르고 있다가 떼면 폴짝! 공중에서는 방향을 못 바꾸는 모아 뛰기로 46층 구름 탑을 오르는 어려운 플랫포머. 뿌리 동굴·버섯 숲·바람 절벽·얼음 궁전·구름 다리·별 천문대·달 꼭대기, 한 번 헛디디면 몇 층이고 떨어진다. 숨은 별 조각 10개, 층마다 깃발이 있는 쉬운 모드도', emoji: '🥕', color: 'g-sky',
      group: 'games', keywords: '점프 모아뛰기 차지점프 오르기 등반 탑 플랫포머 어려운 게임 떨어지기 토끼 토토 케모미미 jump climb tower platformer charge jump hard', bestKey: 'kemo_climb_best', fmt: 'meter', updated: '2027-01-01' },
```

## 2. `CATALOG_EN` (catalog.js 끝)

```js
  "games/kemo-climb/": ["Toto's Cloud Tower", "Hold, then release to hop — and you can't steer in the air! A tough charge-jump platformer up a 46-floor cloud tower: Root Cave, Mushroom Forest, Windy Cliffs, Ice Palace, Cloud Bridges, Star Observatory and Moon Summit. One misstep can drop you several floors. 10 hidden star pieces, plus an easy mode with a flag on every floor."]
```

## 3. `assets/js/i18n.js` — `cat_ja`

```js
      "games/kemo-climb/": [
          "トトの雲の塔",
          "押して離すとピョン!空中では向きを変えられない、ためジャンプで46階の雲の塔を登るむずかしいアクション。根っこの洞窟・きのこの森・風の崖・氷の宮殿・雲の橋・星の天文台・月のてっぺん。一歩まちがえると何階も落ちることも。隠れた星のかけら10個、階ごとに旗があるかんたんモードも。"
      ]
```

## 4. `assets/js/i18n.js` — `cat_zh`

```js
      "games/kemo-climb/": [
          "兔兔的云之塔",
          "按住再松开就蹦!在空中不能转向的蓄力跳,攀登46层云之塔的高难度平台游戏。树根洞窟、蘑菇森林、大风悬崖、冰之宫殿、云桥、星星天文台、月之顶,一脚踩空就可能掉下好几层。藏着10个星星碎片,还有每层都有旗子的简单模式。"
      ]
```

## 5. `CLAUDE.md` 구조 목록 (기존 게임 문단들 사이, 예: 콩이의 점프 모험 문단 뒤)

```markdown
- `games/kemo-climb/` — **토토의 구름 탑** (2027-01-01 지휘 세션 요청 '점프킹 같은 느낌으로 올라가는 게임', 장르만 참고하고 전부 새로 만듦. 모아 뛰기 오르기 플랫포머). 땅에서 누르고 있으면 힘이 모이고(0.6초에 가득) 떼는 순간 왼쪽/위/오른쪽으로 뛴다, **공중에서는 방향을 못 바꿈**, 벽에 부딪히면 튕김, 걷기는 땅에서만, 헛디디면 아래층까지 떨어짐. 탑 46층(층 하나 = 20×28칸 화면 한 장, 칸 둘 = 1m, 꼭대기 약 640m), 구역 7곳: 뿌리 동굴(벽 튕기기)·버섯 숲(`M` 버섯: 튀어 오름, 누르고 내려앉으면 멈춤)·바람 절벽(층마다 `info.wind`, 공중에서만 밂)·얼음 궁전(`I` 미끄러짐)·구름 다리(`-` 아래에서 통과, `C` 분홍 구름은 밟고 0.95초 뒤 꺼짐)·별 천문대(중력 `info.g` 0.58)·달 꼭대기(섞음 + 아리의 가짜 발판 `F`). 숨은 방(바위처럼 보이는 `F` 덩어리)과 별 조각 10개. 친구: 루·포코·모모·콩이·코코·미유·보리·나비가 탑 곳곳에서 한마디, 꼭대기에 아리, 엔딩은 달 당근 파티. `js/physics.js`(몸 움직임 `PH`·`tick`, 1/120초 걸음 — 게임·생성기·검사기가 같이 씀), `js/tower.js`(**`tools/gen.mjs`가 만든다**: 진짜 물리로 뛰어 본 궤적 위에 다음 발판, 힘 ±1/60초·선 자리 ±6px에서도 같은 발판에 멈춰야 받아들임, 지나간 칸은 비워 둬서 장식이 길을 못 막음), `js/data.js`(구역·친구 대사·이야기), `js/game.js`(진행 `step`, 노드에서 돌아감: 떨어짐(6칸 넘게 아래로)·떨어진 거리, 분홍 구름 시계, 가짜 벽 들키기, 쉬운 모드 깃발로 돌아가기), `js/main.js`(화면·입력: 휴대폰은 아래 큰 뛰기 버튼 둘(둘 다 = 위)·가운데 걷기 버튼 또는 화면 절반, 컴퓨터는 ← → + 스페이스 누르고 있기, 마우스는 화면 ⅓씩). 탑이나 `PH`를 고치면 `node games/kemo-climb/tools/check.mjs`(약 1분 반: 닿는 곳 너비 우선 탐색으로 꼭대기·별 조각 10개, 층마다 최소 움직임 3번 넘게, 찾은 길을 game.js에 실제 입력으로 넣어 꼭대기까지). 모드: 진짜(깃발 없음, 순위) / 쉬운(층마다 깃발, 기록 따로), 모드마다 그 자리에서 자동 저장. 저장 키 `kemo_climb_save_v1`(`{runs:{real, easy}, best:{real:{h}, easy:{h}}, clear:{모드:{t, j, f, n}}, stats:{time, jumps, falls, fallM, big, clears}, shards}`), 최고 기록 `kemo_climb_best`(진짜 모드 최고 높이 m, catalog `fmt:'meter'`, 순위 있음), 꼭대기 도착 시간은 `clear.real.t`. 설계는 `DESIGN.md`.
```

## 6. `sitemap.xml`

```xml
  <url><loc>https://syasidev.github.io/games/kemo-climb/</loc><lastmod>2027-01-01</lastmod><priority>0.8</priority></url>
```

## 참고

- `sw.js` 캐시 숫자: 새 폴더가 생겼으니 합칠 때 다른 게임과 함께 올리면 된다.
- 소개 페이지(`friends/`)의 친구별 출연 게임 목록에 넣을 거면: 토토(주인공), 나머지 8명은 탑에서 만나는 친구, 아리는 꼭대기.
