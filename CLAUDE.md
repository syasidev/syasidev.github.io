# 샤시데브웹페이지

이 저장소(`syasidev/syasidev.github.io`)는 **샤시데브웹페이지**라고 부른다.
예전에 장난용으로 만든 개인 GitHub Pages 사이트로, 간단한 미니 도구들을 모아 둔 곳이다.

## 구조

- `index.html` — 메인 화면. 색깔 타일을 누르면 `/function/<이름>.html`을 팝업 창으로 연다 (`popupOpen(이름, 너비, 높이)`).
- `css/style.css` — 공용 스타일 (타일 `.item`, `.size-mini`/`.size-big`, 팝업의 닫기 버튼 `.closeBtn`).
- `function/` — 팝업으로 뜨는 도구 페이지들. 각 파일은 인라인 `<script>`를 가진 단일 HTML.

| 타일 | 파일 | 설명 |
| --- | --- | --- |
| 픽업계산기 | `function/pickup.html` | 픽업 확률 × 시도 횟수로 성공 확률 계산 |
| 로또생성기 | `function/lotte.html` | 1~45 중 중복 없는 번호 6개 생성 |
| 반응속도 테스트 | `function/reflexive.html` | 클릭 반응 시간 측정 |
| QR코드 생성기 | `function/qrcode.html` | 외부 API `api.qrserver.com`으로 QR 이미지 생성 |
| N-back 트레이닝(x) | `function/n-back.html` | N-back 기억력 게임 (미완성 표시) |
| URI 변환기 | `function/uri-trans.html` | `encodeURI` / `decodeURI` 변환 |
| 암복호화 | `function/crypto.html` | **파일 없음** — 타일만 있음 |
| 실황방송 싱크맞추기 | `function/sync.html` | **파일 없음** — 타일만 있음 |

## 작업 규칙

- 빌드 도구, 프레임워크, 의존성 없음. 순수 HTML/CSS/JS로 유지한다.
- 새 도구를 추가할 때는 `function/<이름>.html`을 만들고 `index.html`에 타일을 추가한다.
- 배포는 GitHub Pages가 기본 브랜치를 그대로 서비스한다.
