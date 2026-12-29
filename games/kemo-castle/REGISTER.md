# 공용 파일에 넣을 것 (루의 달그림자 성)

이 폴더 밖은 건드리지 않았다. 지휘 세션이 아래를 넣어 주면 된다.

## assets/js/catalog.js — `items`

```js
    { href: 'games/kemo-castle/', name: '루의 달그림자 성', desc: '보름달 밤 그림자에 삼켜진 성에서 갇힌 친구 여덟 명을 구하는 탐험 액션. 친구를 구할 때마다 대시·이단 점프·벽 타기·아래 찍기·헤엄·여우불·높이 뛰기를 배워 닫힌 길을 열고, 방 65개·구역 7곳·보스 8명, 숨은 하트 조각과 진짜 결말', emoji: '🏰', color: 'g-purple',
      group: 'games', keywords: '메트로배니아 탐험 액션 플랫포머 성 루 늑대 능력 보스 metroidvania castle platformer action', bestKey: 'kemo_castle_best', fmt: 'friends', board: false, updated: '2026-12-29' },
```

(`color`는 목록에 있는 색 점 이름 중 하나로 맞춰 주세요.)

## assets/js/catalog.js — `CATALOG_EN`

```js
  "games/kemo-castle/": ["Ru's Moon Shadow Castle", "An exploration action game in a castle swallowed by shadow on a full-moon night. Rescue eight trapped friends to learn dash, double jump, wall climb, down slam, swimming, foxfire and high jump and open sealed paths — 65 rooms, 7 areas, 8 bosses, hidden heart pieces and a true ending."],
```

## assets/js/i18n.js — `cat_ja` / `cat_zh`

```js
// cat_ja
      "games/kemo-castle/": ["ルーの月影の城", "満月の夜、影にのみこまれた城で閉じこめられた友だち8人を助ける探検アクション。助けるたびにダッシュ・二段ジャンプ・壁のぼり・下突き・泳ぎ・狐火・ハイジャンプを覚えて閉ざされた道を開く。65部屋・7エリア・ボス8体、かくれたハートのかけらと本当のエンディング"],
// cat_zh
      "games/kemo-castle/": ["露的月影城", "在满月之夜被影子吞没的城堡里救出八位被困朋友的探索动作游戏。每救一位就学会冲刺、二段跳、爬墙、下劈、游泳、狐火、高跳，打开封闭的道路。65个房间、7个区域、8个首领，隐藏的心之碎片与真结局"],
```

## CLAUDE.md — 구조 (kemo-fighter 다음 즈음)

- `games/kemo-castle/` — **루의 달그림자 성** (2026-12-29 사용자 요청 '메트로배니아', 옆에서 보는 탐험 액션). 보름달 밤 달거울에서 흘러나온 그림자가 성을 삼킴 → 루(늑대)가 갇힌 친구 8명을 구한다. 친구마다 능력: 콩이 대시(그림자 장막 `|` 통과)·나비 이단 점프·미유 벽 타기·보리 아래 찍기(금 간 바닥 `%`)·포코 헤엄·코코 여우불(얼음 `I`)·토토 높이 뛰기(미끄러운 벽 `Z` 턱)·모모 하트 +1, 야영지(a1)에서 일도 해 줌(콩이 등불 이동·구역 지도, 나비 보물 표시, 미유 가게, 보리 대장간, 포코 힌트, 코코 마력 수련, 토토 회복술). 성 전체가 타일 좌표계 하나, 방 65개 = 20×12 타일 칸 묶음, 구역 7개(성문 마당·도서관 탑·시계탑·얼음 지하실·지하 수로·달빛 지붕·달의 왕좌), 보스 8명(문지기·부엉 박사·태엽 기사·서리 거미·늪 메기 왕·큰 가재·달박쥐 공작·달그림자) + 진짜 결말(친구 8명 + 지도 90% 넘게)이면 달그림자 뒤에 아리가 나오고 이기면 친구. `js/world.js`(지도 읽기, 타일 `TL`), `js/rooms.js`(**`tools/genrooms.py`가 만든다 — 고칠 곳은 genrooms.py**), `js/physics.js`(몸 움직임 `PH`, 게임과 검사기가 같이 씀), `data.js`(친구·능력·무기 6·부적 14·몬스터 21·보스), `game.js`(진행, 노드에서 돌아감), `boss.js`(보스 기술, 몸에 닿는 기술 `TOUCHY`), `draw.js`, `main.js`. 방을 고치면 `node --max-old-space-size=12000 games/kemo-castle/tools/check.mjs`(약 12분: 진짜 물리로 능력 차례대로 모든 방·물건·보스에 닿는지, 능력 없이 다음 구역에 들어가는 지름길이 없는지)로 확인, 보스를 고치면 `tools/bossbot.mjs`. 설계는 폴더의 `DESIGN.md`. 조작: 휴대폰은 왼쪽 끌기 스틱(위 = 말 걸기·쉬기) + 점프·공격·대시·능력·회복 버튼(세로 화면은 아래 판), 컴퓨터는 ←→/AD, K·Space 점프, J 공격, L·Shift 대시, I 능력, H 회복(누르고 있기), M 지도, Esc 메뉴. 저장 칸 3개 `kemo_castle_slot1..3`, 마지막 칸 `kemo_castle_save_v1`, 최고 기록 `kemo_castle_best`(구한 친구 수 0~8, catalog `fmt:'friends'`, 순위 없음).

같은 문단 끝의 '게임 속 조연도 친구들로 맞춤' 목록에 한 줄: `달그림자 성 = 주인공 루, 갇힌 친구 8명(콩이·나비·미유·보리·포코·코코·토토·모모), 숨은 마지막 보스 아리`.

## sitemap.xml

```xml
  <url><loc>https://syasidev.github.io/games/kemo-castle/</loc><lastmod>2026-12-29</lastmod><priority>0.8</priority></url>
```

