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

## 옷 종류: 기본과 특수(직업 의상) (2027-01-01 사용자 요청)

- `wear.set` = `basic`(예전 옷 전부, 드레스 셋 포함) / `job`. 서로의 고른 값은 그대로 남는다. 예전 저장은 `basic`.
- 직업 15개 `OPT.job`: 의사·간호사·경찰관·소방관·회사원·카페 직원·기사·마법사 + 선생님·승무원·해군·아이돌·해적·닌자·성직자(사용자가 30개 후보에서 고름). 처음 색과 색 이름은 `model.js`의 `JOBS`, 저장은 `wear.job`·`jb`(바지/치마)·`jhat`(모자·소품)·`jhold`(지팡이)·색 `jC`/`jC2`/`jC3`/`jnC`(셔츠)/`jtC`(목 장식)/`jbC`(아래옷)/`jsC`(신발).
- 조각 목록은 `wear.js`의 `JOB`·`jobLayers`: 윗도리 `j_<직업>_top_<f|m>`, 아랫자락 `_low`/앞치마 `_ap`, 망토 `_cape`, 셔츠 앞판 `j_inner_top`, 통 좁은 치마 `j_pencil_tight`, 모자 `j_hat_<직업>`. 바지·신발·넥타이·리본은 기본 조각을 다시 쓴다. 그림의 둘째 그림 `_z`는 R 둘째 색, G 셋째 색, B 넷째 색(금속·띠).
- 얼굴 소품(안경 `j_glass_*`, 마이크 `j_mic_*`, 복면 `j_mask_*`)은 얼굴 8개마다 따로 맞춘 조각이고 `onface`라 얼굴 모양 숫자를 같이 따른다. 안경·마이크·복면처럼 머리를 누르지 않는 소품은 `JOBS[].light`: 머리 장식과 같이 쓴다. 머리띠는 `PRESS`의 `band` 너비만 누른다.
- 지팡이 `j_staff`는 오른손에 붙고, 드는 동안 `boneQuats(…, hold)`가 오른팔 자세를 정해 어느 자세·움직임에서도 똑바로 선다.
- 치마: 앉으면 들뜨지 않게 `scene.js`의 `sitMorph`가 허벅지 둘레(`slice`)에 붙는 모양을 만들고 다리를 든 만큼 섞는다. 직업 의상 치마 안에는 몸에서 떼어 낸 속바지(`under`, `keep`)를 입힌다.
- 만드는 법: 바깥 재료 없이 몸 조각에서 재단한다. `tools/jobs.py`(몸을 따라 띄우기 `top`, 깃 `collar`, 얹은 조각 `patch`, 아랫자락 `low`, 주름·박음선 그림), `jobs2.py`(직업마다의 본), `hats.py`(모자·치마), `jobs3.py`(선생님부터 성직자까지 7벌의 본), `acc.py`(그 7벌의 모자와 소품, `jobs3.py … acc`). 작업 폴더에서 `python3 jobs2.py <모델 폴더> oj_<직업> <직업>`, 모자는 `hat`, 셔츠 앞판은 `inner`, 끝으로 `python3 merge.py`. 바꾸면 `kit.js`의 `VER`를 올린다.
- 아랫자락과 좁은 치마는 허벅지 뼈를 따라가서 앉아도 다리가 뚫고 나오지 않는다. 긴 로브만 치마 뼈.
- 모자를 쓰면 머리카락을 모자 안쪽으로 누르고(`wear.js`의 `PRESS`, `rig.js`의 `hairWarp`) 머리 장식은 숨긴다.
