# 3D 캐릭터 만들기

사람 캐릭터를 고르기·슬라이더로 꾸미고(꾸미기), 도형을 몸에 붙여(조립) 완성하는 도구.

처음에는 모양을 모두 코드(거리 함수)로 만들었는데 사용자가 "전혀 요즘 풍이 아니다"라고 해서, 사람이 만든 공개 모델을 조각내어 섞는 방식으로 다시 만들었다 (2027-01-01). 코드로 만든 얼굴·머리로 돌아가지 않는다.

## 재료
pixiv VRoid Studio의 샘플 모델 9개(VRM 0.x, 파일 안 표시: CC0, 상업 이용 가능)를 `madjin/vrm-samples`에서 받아 조각으로 나눴다. 열쇠: shibu, shino, dark, vic, vita, hsf(여자), saku, hsm(남자), vivi(여자, 머리와 옷만 씀).

- `tools/build.py <모델 폴더> <나갈 폴더>` → `parts/*.bin`(정수로 줄인 점·법선·UV·뼈 무게·세모·표정)과 `parts.json`. 반팔·반바지는 평면으로 자르고(`clip`), 치마는 엉덩이 둘레 뼈 6개로 무게를 새로 준다(`packskirt`).
- `tools/tex.py`(원래 그림 꺼내기) → `tools/tex2.py <그림> <모델 폴더> <나갈 폴더>` → `parts/*.webp`. 색을 입힐 수 있게 밝기만 남긴 회색 그림, 구역 그림(`*_z`), 머리색을 칠할 곳(`skin_scalp_*`).
- 몸 그림(`skin_body`)의 몸통에는 불투명한 속옷(민소매·반바지)이 그려져 있고, 윗옷·아래옷에는 '없음'을 두지 않는다.
- 머리·옷 늘리기 (2027-01-01 사용자 요청): `build.py` 끝의 '더한 것'. 머리는 가닥을 뼈대별로 골라 옮겨 심고(`XF`: 포니테일·낮은 묶음·양갈래, `graft`: 다른 모델의 가닥으로 반묶음), 옷은 평면으로 자르거나(`CUT`) 늘리고(`longer`, `hem`), 붙는 옷(목폴라·민소매·레깅스)은 몸을 부풀려(`inflate`) 만든다. 끈 부츠는 종아리를 부풀린 목 + 신발, 그림은 `c_boots` 한 장.
- 같은 저장소의 `clothes/*.glb`, `fem_vroid`, `masc_vroid`, `AvatarSample_A/B/C`는 CC0 표시가 없어서 쓰지 않는다.
- 조각 파일을 바꾸면 `kit.js`의 `VER`를 올린다.

## 흐름
`model.js`(데이터) → `wear.js`의 `layers(c)`(어떤 조각·그림을 쓰고 몸의 어디를 가리는지) → `kit.js`(받기) → `rig.js`(`makeRig` 체형으로 뼈대, `refit` 조각을 그 뼈대에 맞춤) → `scene.js`의 `Person` → `anim.js`(자세).

- 단위는 미터, 위가 +y, 앞이 +z, 왼쪽이 +x. 쉬는 자세는 팔을 벌린 T자세, 모든 뼈의 쉬는 회전은 0. 뼈 이름은 VRM 이름(조립 부품은 짧은 이름, `ALIAS`).
- `refit`: 점마다 뼈별로 길이 비율과 굵기 비율로 옮겨 섞는다. 그래서 다른 모델의 옷·얼굴·머리도, 남녀가 달라도 맞는다. 얼굴·머리는 머리뼈에 통째로.
- 가슴 크기(`body.bu`, 여자 체형만)는 `refit` 끝의 `bust`가 몸과 옷을 같은 만큼 민다.
- 옷에 덮인 몸은 세모를 지운다(`regions`/`hideIdx`: t 몸통 0~1, a 팔 0~2, l 다리 0~2, f 발). 옷 밖으로 살이 나오면 `wear.js`의 `hide`·`grow`를 본다. 윗옷 밑의 치마는 `tuck`으로 모은다.
- 표정은 모델의 표정 움직임(morph)을 섞는다(`EXPR`, `MOUTH`). 눈은 겹친 면이라 `order` 차례로 그린다.
- 머리카락 사슬은 간단한 용수철(`sway`), 치마는 다리 각도를 따라 들린다(`pose`).
- '애니' 재질은 `scene.js`의 `cel`: 두 단계 그림자, 머리카락 윤기 그림(`h_spe`), 가장자리 빛, 뒤집은 껍데기 외곽선. 해는 카메라를 따라 돈다(`main.js`의 `aim`).
- STL(`export.js`의 `solids`): 몸·얼굴·머리카락은 구멍을 막아 덩어리로, 옷처럼 얇은 면은 두께를 준다. 조각마다 열린 모서리 0. 조각끼리는 겹쳐 있어 슬라이서가 합친다.

고친 뒤에는 `node tools/char3d/test/check.mjs`.

## 조립 부품
`{id, n, s 모양, b 붙는 뼈, p 위치, r 각도, z 크기, c 색, m 재질, mir 양쪽, hide}`. 위치·크기는 뼈 단위(`Person.unit`: 머리는 머리 높이, 나머지는 몸 길이의 0.26)라 체형을 바꿔도 비율이 맞는다.

## three.min.js 다시 만들기
```
npm i three@0.188.0 esbuild
# e.js: export * from 'three'; 그리고 three/addons의 OrbitControls, TransformControls, GLTFExporter, RoundedBoxGeometry
npx esbuild e.js --bundle --minify --format=esm --legal-comments=inline --outfile=three.min.js
```
