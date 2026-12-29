# 등록할 것 (공용 파일은 지휘 세션이 고침)

## 1. `assets/js/catalog.js` items (게임 목록, 큰 게임들 근처)
```js
    { href: 'games/kemo-town/', name: '케모미미 마을 만들기', desc: '빈 들판에 길을 내고 집·농장·공방·가게를 지어 친구들이 사는 꿈의 도시까지 키우는 마을 만들기. 밀→밀가루→빵 같은 생산 고리, 물과 전기, 행복도와 세금, 계절과 태풍, 축제와 아리의 장난, 9단계 마을 성장과 시나리오 4개·자유 모드', emoji: '🏘️', color: 'g-mint',
      group: 'games', keywords: '마을 만들기 도시 건설 경영 시뮬레이션 심시티 집 농장 생산 케모미미 city builder town simulation', bestKey: 'kemo_town_best', fmt: 'people', updated: '2026-12-29' },
```
순위 있음 (`board: false` 없음). 최고 기록 = 지금까지 가장 많았던 주민 수(정수). 큰 수가 좋은 기록.

## 2. 새 기록 형식 `people` (`assets/js/formats.js`의 `FORMATS`)
```js
    people: function (v) { return T(v + '명', v + ' residents', '住民' + v + '人', '居民' + v + '人'); },
```
(숫자에 천 단위 쉼표를 넣는 다른 형식이 있으면 그것과 맞춰도 됨)

## 3. `CATALOG_EN` (catalog.js 끝)
```js
  "games/kemo-town/": ["Kemomimi Town Builder", "Lay roads on an empty field and build homes, farms, workshops and shops until your friends live in a Dream City. Production chains like wheat → flour → bread, water and power, happiness and taxes, seasons and typhoons, festivals and Ari's pranks, 9 town stages, 4 scenarios and a free mode."],
```

## 4. `assets/js/i18n.js`
`cat_ja`:
```js
      "games/kemo-town/": [
          "ケモミミ村づくり",
          "何もない野原に道をつくり、家・農場・工房・お店を建てて、友だちが住む夢の都市まで育てる村づくり。小麦→小麦粉→パンのような生産のつながり、水と電気、幸福度と税金、季節と台風、お祭りとアリのいたずら、9段階の村の成長、シナリオ4つとフリーモード。"
      ],
```
`cat_zh`:
```js
      "games/kemo-town/": [
          "兽耳村庄建造",
          "在空旷的原野上修路，建造房子、农场、工坊和商店，把村庄发展成朋友们居住的梦之城。小麦→面粉→面包等生产链，水和电，幸福度与税金，季节与台风，节日与阿丽的恶作剧，9个村庄阶段，4个剧本和自由模式。"
      ],
```

## 5. `CLAUDE.md` 구조 목록 (kemo-tactics 다음)
- `games/kemo-town/` — **케모미미 마을 만들기** (2026-12-29 지휘 세션 요청 '마을 만들기 시뮬레이션'). 빈 들판에서 길·집·농장·공방·가게를 지어 9단계(빈 들판 → 작은 마을 → 마을 → 큰 마을 → 읍 → 작은 도시 → 도시 → 큰 도시 → 꿈의 도시)로 키움. 친구: 촌장 보리(회관)·농장 토토·잡화점 포코·빵집 모모·카페 미유·우체부 콩이·학교 코코·경비 루·밤 축제 나비, 아리는 장난꾼(경비소 범위면 막힘)이었다가 7단계에서 친구(신사, 장난 대신 선물). `data.js`(친구, 자원 `RES` 23종, 건물 `B` 66종: 열리는 단계 `st`·주변 지형 `near`·전기 `pw`·범위 `cover`·즐길 곳 `fun`·시끄러움 `noise`, 집 단계 `HOUSE_LV`(필요한 것·세금), 마을 단계 `STAGES`(할 일), 계절·날씨·세금, 시나리오 `SCENARIOS` 4개, 업적 32개), `world.js`(시드 지형), `game.js`(노드에서 돌아감: 1틱 = 1시간, 길 이음 BFS·범위 지도 `rebuild`, 생산·소비·세금·유지비 `tick`, 집 단계·행복·사건·부탁 `daily`, 일꾼은 음식·물·전기 일터 먼저, 파는 값은 많이 팔수록 내려감 `g.sold`, 꺼 둔 동안 최대 48시간 `catchUp`), `draw.js`(아이소메트릭 지형·건물 그림), `story.js`, `main.js`(카메라·끌어서 길/부수기/집 여러 채·손가락 확대, 휴대폰은 놓을 곳 미리 보기 + ✓). 숫자를 고치면 `dev/bot.mjs`(사람처럼 짓는 봇)로 시드 몇 개와 시나리오 넷을 돌려 파산·멈춤·돈 폭주(지금 최고 2만 안쪽)를 확인한다. 저장 칸 3개 `kemo_town_slot1..3`, 메타 `kemo_town_save_v1`(`{last, scen, ach}`), 최고 기록 `kemo_town_best`(최대 주민 수, catalog `fmt:'people'`, 순위 있음). `window.__kt`는 시험용 연결. 설계는 `DESIGN.md`.

## 6. `sitemap.xml`
```xml
  <url><loc>https://syasidev.github.io/games/kemo-town/</loc><lastmod>2026-12-29</lastmod><priority>0.8</priority></url>
```
