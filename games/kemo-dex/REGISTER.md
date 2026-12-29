# 공용 파일에 넣을 것 (케모미미 꿈요정 도감)

이 게임은 `games/kemo-dex/` 안만 만들었다. 아래는 지휘 세션이 공용 파일에 넣어 줄 줄들.

## 1. `assets/js/catalog.js` — items

순위는 **둔다** (잡은 종 수는 판·스테이지를 깨는 기록이 아니라 모으는 기록이라서). 그래서 `board: false`를 붙이지 않는다.

```js
    { href: 'games/kemo-dex/', name: '케모미미 꿈요정 도감', desc: '풀숲의 꿈요정을 만나 잡고, 키우고, 진화시키는 모험 RPG. 73종 꿈요정과 8가지 속성 상성, 여덟 관문의 퍼즐과 관문지기, 라이벌 아리와 꿈의 탑 챔피언전, 엔딩 뒤 숨은 전설까지', emoji: '📖', color: 'g-pink',
      group: 'games', keywords: '꿈요정 도감 수집 육성 진화 RPG 모험 배틀 관문 몬스터 케모미미 collect raise evolve creature monster RPG adventure', bestKey: 'kemo_dex_best', fmt: 'dex', updated: '2026-12-29' },
```

## 2. `assets/js/formats.js` — 새 기록 형식 `dex`

```js
    dex: function (v) { return T(v + '종', v + ' species', v + '種', v + '种'); },
```

(큰 값이 좋은 기록. `LOWER`에는 넣지 않는다.)

## 3. 목록 번역

`assets/js/catalog.js` 끝 `CATALOG_EN`:
```js
  "games/kemo-dex/": ["Kemomimi Fairy Dex", "An adventure RPG where you meet dream fairies in the tall grass, catch them, raise them and evolve them. 73 fairies and 8 types, eight puzzle gates and their keepers, rival Ari and the Dream Tower Champion, and hidden legends after the ending."],
```

`assets/js/i18n.js` `cat_ja`:
```js
      "games/kemo-dex/": [
          "ケモミミ 夢妖精図鑑",
          "草むらの夢妖精と出会い、つかまえて、育てて、進化させる冒険RPG。73種の夢妖精と8つのタイプ相性、八つのゲートのパズルと番人、ライバルのアリと夢の塔チャンピオン戦、エンディング後の隠れた伝説まで。"
      ],
```

`assets/js/i18n.js` `cat_zh`:
```js
      "games/kemo-dex/": [
          "兽耳 梦精灵图鉴",
          "在草丛中遇见梦精灵，捕捉、培养并让它们进化的冒险RPG。73种梦精灵与8种属性相克，八道关卡的谜题与守关人，劲敌阿丽与梦之塔冠军战，以及结局后隐藏的传说。"
      ],
```

## 4. `sitemap.xml`

```xml
  <url><loc>https://syasidev.github.io/games/kemo-dex/</loc><lastmod>2026-12-29</lastmod><priority>0.8</priority></url>
```

## 5. `CLAUDE.md` 구조 문단

```
- `games/kemo-dex/` — **케모미미 꿈요정 도감** (2026-12-29 사용자 요청, 꿈요정을 잡고 키우는 모험 RPG). 위에서 보는 마을 9·길 9를 걸으며 풀숲(`,`)에서 야생 꿈요정을 만나 한 마리씩 차례제로 싸우고 꿈구슬로 잡는다(체력·상태·구슬 배율, 4번 흔들림). 주인공은 아리를 뺀 9명 중 고름, 첫 친구는 부엉 박사(이야기 속 인물)에게 몽글잎·퐁당이·불씨콩 중 하나. 관문지기 = 토토 꽃·미유 물·코코 불·콩이 바람·보리 땅·루 별·나비 그림자·포코 꿈(주인공과 겹치면 모모), 라이벌·챔피언 아리. 배지 8개 → 꿈의 탑(4층 관문지기 연전, 층마다 회복 → 꼭대기 아리) → 엔딩, 그 뒤 그림자 동굴과 전설 셋(새벽요정·한밤요정·몽환은 도감 60종 이상). `data.js`(속성 9와 상성표 `CHART`, 기술 115, 꿈요정 73종 `S(...)`: 기초 능력·잡기 쉬움 `cr`·진화(레벨/돌/친밀도 `fr`≥220)·생김새 `look`·배우는 기술, 개성 20, 아이템 33, 상점 `SHOP_TIERS`), `battle.js`(배틀 규칙, 사건 목록을 돌려줌, AI 0~3, 노드에서 돌아감), `world.js`(지도: 마을 틀, `genRoute` 시드 길, 관문 퍼즐 `GYM_MAPS`, `REGIONS[].enc` 야생 표, `GYMS`, `TOWER`, `ariTeam`), `game.js`(걷기 `step`, 퍼즐 상태 `G.puz`, 만남·트레이너 시야, 저장), `story.js`(대사), `draw.js`(칸·건물·꿈요정 `drawMon`), `main.js`(화면·입력·배틀 연출·창). 관문 지도를 고치면 `node test/puz.mjs`(관문지기에 닿는지)·`node test/chk.mjs`, 레벨을 고치면 `node test/sim.mjs 20 1`(`HEAL=1`)로 다시 확인. 메뉴의 '관문 퍼즐 처음부터'로 막힘 방지. 저장 키 `kemo_dex_save_v1`(여행 전체), 설정 `kemo_dex_opt`, 최고 기록 `kemo_dex_best`(잡은 종 수, catalog `fmt:'dex'` 새 형식 'N종', 순위 있음).
```

## 6. 확인할 것

- `index.html`은 seo·pwa 블록, theme-color, 파비콘, common.js, game-i18n.js, home-button.js, `#pauseBtn`, 끝의 BGM 줄을 다 넣었다.
- 홈 버튼에 나가기 확인 `window.syasiLeaveGuard`가 있다 (여행은 늘 저장돼 있다는 문구).
- 엔딩 화면에 `data-syasi-share data-record="N종"` 결과 공유 버튼이 있다. 게임 이름 앞에 친구 이름이 없어서 공유 카드의 주인공은 기본값.
