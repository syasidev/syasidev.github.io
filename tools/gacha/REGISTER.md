# 지휘 세션이 공용 파일에 합칠 것

## catalog.js `items` (도구 칸, 나니키루 다음)
기록(best)은 없음.

```js
    { href: 'tools/gacha/', name: '가챠 시뮬레이터 · 천장 계산기', desc: '천장·소프트 천장·픽업 50/50·반천장·10연 보장·천장 교환까지 규칙을 만들어, 원하는 캐릭터 N장까지 필요한 뽑기 수의 평균·중앙값·운 나쁜 10%를 정확히 계산하고 누적 확률 그래프와 기대 비용을 보는 도구. 카드를 직접 뽑아 보는 시뮬레이터도', emoji: '🎰', color: 'g-yellow',
      group: 'tools', keywords: '가챠 뽑기 천장 소프트천장 픽업 반천장 확률 기댓값 돌파 명함 10연 계산기 시뮬레이터 gacha pity soft pity banner rate simulator calculator' }
```

## catalog.js `CATALOG_EN`

```js
  "tools/gacha/": ["Gacha Simulator & Pity Calculator", "Build banner rules with hard pity, soft pity, 50/50 with guarantee, 10-pull guarantees and sparks, then get exact pull-count odds for N copies, a cumulative chart and expected cost, plus a card-pulling simulator. (Korean only)"]
```

## i18n.js `cat_ja`

```js
      "tools/gacha/": [
          "ガチャシミュレーター・天井計算機",
          "天井・ソフト天井・ピックアップ50/50・すり抜け後確定・10連保証・天井交換までルールを作り、欲しいキャラN枚までに必要な回数の平均・中央値・運が悪い10%を正確に計算して、累積確率グラフと期待費用を見るツール。カードを実際に引くシミュレーターも（韓国語のみ）。"
      ]
```

## i18n.js `cat_zh`

```js
      "tools/gacha/": [
          "抽卡模拟器·保底计算器",
          "设置硬保底、软保底、UP 50/50 与大保底、十连保底、井（兑换）等规则，精确计算获得想要角色 N 张所需抽数的平均值、中位数与最倒霉的 10%，并显示累计概率图和期望花费。还有亲手抽卡的模拟器（仅韩语）。"
      ]
```

## CLAUDE.md 구조 목록 (나니키루 문단 다음)

```markdown
- `tools/gacha/` — **가챠 시뮬레이터 · 천장 계산기** (2027-01-01 지휘 세션 요청. 도구 칸, 한국어만. 기존 `tools/pickup.html`은 그대로). 규칙 = 등급 목록(위부터, 마지막은 나머지 확률)과 등급마다 기본 확률 `p`·천장 `hard`·소프트 천장 `soft`+`step`(n번째 확률 = p + step×(n−soft+1))·위 등급이 나와도 초기화 `resetUp`·픽업 `pick {rate, count, guar(놓치면 확정까지 놓친 수, 1 = 반천장)}`, 10연 보장 `multi.g`(10번째 칸까지 g 등급 이상이 없으면 그 칸은 g, 위 등급 확률은 그대로), 천장 교환 `spark`. 한 번 뽑을 때 위 등급부터 차례로 확률을 가져감. 예시 규칙 `PRESETS` 6개(게임 이름 없이 '천장 90·소프트 천장형', '천장 200 교환형' 등). `js/gacha.js`(노드에서 돌아감: `normRule`·`checkRule`, `rateAt`, 시뮬레이션 `pullOnce`/`pullMulti`, 정확한 계산 `exact`: 상태 = 목표 등급까지의 카운터 + 픽업 놓친 수 + 이번 10연에 보장 등급이 나왔나 + 얻은 장수인 마르코프 연쇄를 한 번씩 진행해 장수마다 필요한 뽑기 수 분포를 냄, `stats`/`quantile`/`expectedExtra`, 최악의 경우 `worstCase`), `js/worker.js`(계산을 웹 워커에서), `js/chart.js`(SVG 누적 확률·분포 그래프), `js/main.js`(계산 탭: 목표 등급·픽업/아무거나·N장·한 번씩/10연, 지금 상태(카운터·놓친 수·교환 포인트), 가진 재화·뽑기권·가격·충전 환율 → 평균·중앙값·운 나쁜 10%/1%·최악·가진 것으로 얻을 확률·기대 비용, 'X%로 얻으려면' / 뽑아 보기 탭: 1회·10연 카드 뒤집기(최고 등급은 친구 `drawBust`), 천장 카운터, 나올 때까지 뽑기, 교환, 규칙마다 기록 / 규칙 탭: 예시는 복사해서 고침, 내 규칙 30개까지). 계산을 고치면 `node tools/gacha/tools/check.mjs`(기하분포 1/p, 천장 90 소프트 천장 평균 62.30, 몬테카를로 100만 번과 1% 안쪽, 확률 합 1)로 확인. 설계는 `DESIGN.md`. 저장 `syasidev:gacha`(`{rules, cur, tab, calc, sim:{규칙id:{st, n, tiers, want, sparks, top, log}}, friend, fast}`). 위쪽 바가 홈 링크라 홈 버튼은 넣지 않음(다른 도구와 같음).
```

## sitemap.xml (도구 줄들 사이)

```xml
  <url><loc>https://syasidev.github.io/tools/gacha/</loc><lastmod>2027-01-01</lastmod><priority>0.6</priority></url>
```
