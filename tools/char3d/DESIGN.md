# 3D 캐릭터 만들기

사람 캐릭터를 고르기·슬라이더로 꾸미고(꾸미기), 도형을 몸에 붙여(조립) 완성하는 도구.

## 흐름
`model.js`의 데이터 → `build.js`가 거리 함수(SDF)로 조각마다 메시 → `scene.js`가 뼈대에 붙임 → `anim.js`가 움직임.

- 단위는 미터, 위가 +y, 앞이 +z, 캐릭터의 왼쪽이 +x. 머리·머리카락·모자·안경은 머리 높이 = 1, 턱 끝이 원점인 단위로 만든 뒤 키운다.
- 쉬는 자세는 팔이 몸에서 34도 벌어진 A자세(`REST`). 자세 숫자는 `팔 옆으로/앞으로/비틀기/팔꿈치`처럼 사람이 읽는 값이다.
- 옷은 몸과 같은 치수로 더 두껍게 만든 덩어리라 체형을 바꾸면 따라 바뀐다. `layer`가 높은 옷에 묻힌 세모는 화면에서 지운다(`cull`). STL에는 지우기 전 메시(`full`)를 쓴다.
- 팔과 몸통의 뼈 무게는 "팔 살과 몸통 살 중 어느 쪽에 더 가까운가"로 나눈다.
- 무늬 좌표는 팔·다리·몸을 따로 펴고 경계에서 세모를 잘라 이음새를 곧게 한다.
- 얇은 벽은 칸 크기(`cell`)의 2배보다 두꺼워야 한다.

## 조립 부품
`{id, n, s 모양, b 붙는 뼈, p 위치, r 각도, z 크기, c 색, m 재질, mir 양쪽, hide}`. 위치·크기는 뼈 단위(`Person.unit`: 머리는 머리 높이, 나머지는 몸 길이의 0.26)라 체형을 바꿔도 비율이 맞는다.

## three.min.js 다시 만들기
```
npm i three@0.188.0 esbuild
# e.js: export * from 'three'; 그리고 three/addons의 OrbitControls, TransformControls, GLTFExporter, RoundedBoxGeometry
npx esbuild e.js --bundle --minify --format=esm --legal-comments=inline --outfile=three.min.js
```
