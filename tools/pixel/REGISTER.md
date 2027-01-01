# 공용 파일에 합칠 것 (도트 그림판)

기록(best)이 없는 도구라 새 fmt는 필요 없어요.

## `assets/js/catalog.js` — items (나니키루 줄 다음)

```js
    { href: 'tools/pixel/', name: '케모미미 도트 그림판', desc: '한 칸씩 찍는 도트(픽셀 아트) 그림판. 레이어·애니메이션 프레임·양파 껍질·대칭 그리기·선택 돌리기, PNG·스프라이트 시트·GIF로 내보내기. 친구들 얼굴 예시 그림도', emoji: '🎨', color: 'g-pink',
      group: 'tools', keywords: '도트 픽셀 픽셀아트 그림판 그림 그리기 애니메이션 스프라이트 gif png 레이어 pixel art editor sprite animation drawing' },
```

## `assets/js/catalog.js` — `CATALOG_EN`

```js
  "tools/pixel/": ["Kemomimi Pixel Art Editor", "Pixel art editor with layers, animation frames, onion skin, symmetry, selection transforms, and PNG / sprite sheet / GIF export. Includes friend face samples. (Korean only)"]
```

## `assets/js/i18n.js` — `cat_ja`

```js
      "tools/pixel/": [
          "ケモミミ ドット絵エディター",
          "1マスずつ打つドット絵（ピクセルアート）エディター。レイヤー・アニメーションフレーム・オニオンスキン・対称描き・選択範囲の回転、PNG・スプライトシート・GIF書き出し。フレンズの顔のサンプルつき（韓国語のみ）。"
      ]
```

## `assets/js/i18n.js` — `cat_zh`

```js
      "tools/pixel/": [
          "兽耳像素画板",
          "一格一格点出来的像素画编辑器。图层、动画帧、洋葱皮、对称绘制、选区旋转翻转，可导出 PNG、精灵图和 GIF。附带伙伴们的头像示例（仅韩语）。"
      ]
```

## `CLAUDE.md` — 구조 목록 (나니키루 문단 다음)

```markdown
- `tools/pixel/` — **케모미미 도트 그림판** (2027-01-01 지휘 세션 요청, 픽셀 아트 에디터. 도구 칸, 한국어만, 위쪽 바가 홈 링크라 홈 버튼 없음). 캔버스 8~128칸(직사각 가능), 도구 펜(1~4칸)·지우개·채우기(이어진 칸/대각선까지/같은 색 전부)·선·네모·원(테두리/채움)·스포이드·선택(옮기기·복사·뒤집기·돌리기)·손, 좌우·상하 대칭, 되돌리기 400번, 팔레트(그림마다)·최근 색·투명, 레이어(숨기기·불투명도·순서·복제·아래로 합치기), 프레임(복제·길이 ×k·fps·양파 껍질·재생). `js/model.js`(문서, 합성, 크기 바꾸기, 되돌리기 사진 — **그림 배열은 기록에 들어간 뒤 고치지 않고 복사본을 바꿔 끼움**, 그래서 프레임 복제·기록이 배열을 나눠 가짐), `ops.js`(붓·선·네모·원·채우기·대칭·선택 조각), `editor.js`(`Editor`: 도구 동작·기록·떠 있는 조각, 노드에서 돌아감), `codec.js`(저장 문자열 `PX1:` + base64: 색 표 + 그림마다 빈/앞 프레임과 같음/RLE/앞 프레임과의 차이 RLE, 90만 자 `LIMIT` 넘으면 저장 안 하고 경고), `gif.js`(GIF89a 인코더·디코더 직접 구현: LZW, 255색 넘으면 median cut, 투명, 무한 반복), `io.js`(정수배 키우기·스프라이트 시트·그림 줄이기 `fitImage`·GIF 가져오기), `store.js`, `samples.js`(친구 10명 얼굴 16×16 손도트, 코코는 깜박임 2프레임), `main.js`(그림판·입력·판·창). 내보내기 PNG(1~32배)·시트·GIF·프로젝트 파일(`.pxl.txt`), 가져오기 그림 파일(칸 수로 줄이기, 색 수 줄이기, 움직이는 GIF는 프레임째)·프로젝트 파일/글자. 코덱·GIF·채우기를 고치면 `node tools/pixel/test/check.mjs`(저장 왕복 300가지, GIF를 PIL로도 다시 읽음, 편집기 기록)로 확인. 설계는 `DESIGN.md`. 저장 `syasidev:pixel`(`{list:[{id,name,w,h,fr,ly,at,len}], cur, opt}`)과 그림마다 `syasidev:pixel-<id>`(그림 문자열).
```

## `sitemap.xml`

```xml
  <url><loc>https://syasidev.github.io/tools/pixel/</loc><lastmod>2027-01-01</lastmod><priority>0.6</priority></url>
```
