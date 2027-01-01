# 케모미미 별빛 달리기 — 공용 파일에 합칠 것

지휘 세션이 아래 블록을 공용 파일에 붙인다. 이 게임 폴더 밖은 고치지 않았다.

## 1. `assets/js/catalog.js` — `items`에 한 줄 (게임 그룹, 순위 있음)

```js
    { href: 'games/kemo-run/', name: '케모미미 별빛 달리기', desc: '꿈나라 밤하늘 길을 저절로 달리며 점프와 미끄러지기로 가시·구덩이·천장·날아오는 것을 피하고 별사탕을 모으는 러닝 게임. 친구 10명의 능력, 꿈요정 도우미, 구역 6곳, 에피소드 18개, 보너스 길과 오늘의 할 일', emoji: '🏃', color: 'g-violet',
      group: 'games', keywords: '러닝 달리기 런 점프 미끄러지기 끝없이 무한 별사탕 액션 케모미미 runner running endless jump slide', bestKey: 'kemo_run_best', fmt: 'pts', updated: '2027-01-01' },
```

## 2. `assets/js/catalog.js` — `CATALOG_EN`에 한 줄

```js
  "games/kemo-run/": ["Kemomimi Starlight Run", "An auto-running action game along the night-sky roads of Dreamland. Jump and slide past thorns, pits, low ceilings and flying things while collecting star candies. Ten friends with their own abilities, dream fairy helpers, six zones, 18 episodes, a bonus road in the sky and daily tasks."],
```

## 3. `assets/js/i18n.js` — `cat_ja`에 한 줄

```js
      "games/kemo-run/": [
          "ケモミミ 星あかりラン",
          "夢の国の夜空の道を自動で走り、ジャンプとスライディングでトゲ・穴・低い天井・飛んでくるものをよけながら星キャンディを集めるランゲーム。能力の違う仲間10人、夢の妖精、6つのエリア、エピソード18、空の上のボーナスの道と今日のミッション。"
      ],
```

## 4. `assets/js/i18n.js` — `cat_zh`에 한 줄

```js
      "games/kemo-run/": [
          "兽耳 星光奔跑",
          "在梦乡的夜空之路上自动奔跑，用跳跃和滑铲躲开尖刺、坑、低矮天花板和飞来的东西，收集星星糖的跑酷游戏。10位能力各异的伙伴、梦精灵小帮手、6个区域、18个关卡、天空中的奖励之路和每日任务。"
      ],
```

## 5. `CLAUDE.md` — 구조 목록에 넣을 문단 (게임 문단들 사이, 예: 마을 만들기 뒤)

```md
- `games/kemo-run/` — **케모미미 별빛 달리기** (2027-01-01 지휘 세션 요청 '쿠키런 같은 달리는 게임' — 장르만 참고하고 이름·캐릭터·아이템·맵은 새로 만듦. 옆으로 저절로 달리는 러닝 액션). 꿈나라 밤하늘 길에서 점프(두 번까지)·미끄러지기로 가시·덩이·천장·날아오는 것·구덩이를 피하고 별사탕(점수)·코인·보석을 모은다. 체력은 시간에 따라 줄고 하트 물약으로 채움, 부딪히면 크게 줄고 구덩이에 빠지면 비눗방울이 건져 줌. 친구 10명 모두 달리기 친구(능력: 미유 보너스 별·콩이 빠른 발·모모 자석·토토 높이 뛰기·코코 여우불·보리 와장창 돌진·포코 둔갑 방패·나비 세 번 점프·루 달빛 질주·아리 아홉 꼬리 불꽃, 아리는 에피소드 18을 깨면 열림), 코인으로 열고 레벨 1~10. 꿈요정 도우미 6(몽실·깜빡·짤랑·포롱·둥실·도토, 이 게임의 조연), 출발 전 강화 5, 아이템 거대화·자석·질주, 별빛 글자 다섯 개(별·빛·달·리·기) → 하늘 위 보너스 길. 구역 6곳(달빛 숲·구름 다리·사탕 마을·얼음 동굴·별 바다·오로라 언덕)이 거리에 따라 바뀌고 빨라짐, 다 돌면 처음부터 더 빠르게. 모드: 끝없이 달리기(순위) + 에피소드 18개(별: 도착·별사탕 75%·숨은 달별 3개) + 오늘의 할 일 3개(한국 날짜). `js/data.js`(친구·도우미·강화·구역 `ZONES`(빠르기·길이·체력 감소)·에피소드·할 일), `js/chunks.js`(길 조각 글자 그림, 한 글자 = 40px = 1m — 기호는 파일 맨 위), `js/course.js`(조각 읽기, 끝없는 길 `EndlessGen`, 에피소드 길), `js/phys.js`(몸 움직임, 게임·검사기·봇이 같이 씀), `js/game.js`(한 판 진행, 노드에서 돌아감), `js/plan.js`(길 찾기), `js/draw.js`(구역 배경·장애물·줍는 것·도우미 그림), `js/main.js`(화면·입력·창). 조각을 고치면 `node games/kemo-run/tools/check.mjs`(약 3분: 모든 조각이 빠르기 320~640에서 기본 몸으로 장애물 상자를 3px 키워도 넘을 수 있는지, 처음·끝 두 칸 빈 땅, 구역마다 달별 조각 3개 이상), 체력·피해 숫자를 고치면 `--bot N 솜씨`(사람 흉내 봇)로 판 길이 확인(Lv1 솜씨 0.9 봇 1.5~6분). 조작: 휴대폰은 왼쪽 절반(또는 아래 ⬇ 버튼) = 미끄러지기, 오른쪽 = 점프, 한 손 모드(톡 = 점프, 아래로 쓸기 = 미끄러지기), 컴퓨터는 Space·↑·W 점프, ↓·S·Shift 미끄러지기, P·Esc 쉬기. 저장 키 `kemo_run_save_v1`(`{coins, gems, hero, pet, heroes:{id:레벨}, pets:{id:레벨}, best, runs, dist, ep:{번호:{st:[별3], s}}, boosts, day, ms, msAll, opt, ari}`), 최고 기록 `kemo_run_best`(끝없이 달리기 최고 점수, catalog `fmt:'pts'`, 순위 있음). 설계는 `DESIGN.md`.
```

## 6. `sitemap.xml` — 한 줄

```xml
  <url><loc>https://syasidev.github.io/games/kemo-run/</loc><lastmod>2027-01-01</lastmod><priority>0.8</priority></url>
```

## 참고
- `friends/js/main.js`의 친구 소개에 이 게임을 넣고 싶으면 '게임' 목록(`G_L` 등)에 `kemo-run`을 더한다 (이번에는 건드리지 않음).
- `sw.js`는 파일 구조가 크게 바뀌지 않았으므로 그대로 둬도 된다 (새 폴더는 네트워크 먼저 + 캐시로 자동 처리).
