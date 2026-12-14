# 샤시데브웹페이지

이 저장소(`syasidev/syasidev.github.io`)는 **샤시데브웹페이지**라고 부른다.
개인 GitHub Pages 사이트 "샤시데브": 게임과 도구 모음.
예전 장난용 사이트는 지우고 새로 만들었다. 옛 코드는 git 커밋 `00d4dd0`에 남아 있다.

## 구조

- `index.html` — 메인 화면. 검색창, 분류 필터, 게임/도구 카드 목록, 게임 최고 기록 표시. 카드의 `data-keywords`는 검색용 추가 단어.
- `assets/css/base.css` — 공용 디자인 (색 토큰, 라이트/다크, 버튼·입력·카드·통계, 아이콘 그라디언트 `.g-*`).
- `assets/js/common.js` — 테마 전환, `Syasi` 헬퍼 (`get`/`set` localStorage, `toast`, `copy`, `randInt`, `shuffle`, `flash`).
- `assets/vendor/qrcode.js` — QR 라이브러리 (qrcode-generator 2.0.4, MIT).
- `games/` — reaction(반응속도), memory(카드 짝 맞추기), number-touch(숫자 순서 터치), color-eye(다른 색 찾기).
- `tools/` — picker(랜덤 뽑기), lotto(로또), pickup(뽑기 확률), qrcode(QR코드), encoder(URL/Base64).

## 새 페이지 추가하기

1. 기존 페이지 하나를 복사해서 `games/` 또는 `tools/`에 만든다 (상단 바, `page-head`, base.css/common.js 링크 유지).
2. `index.html`의 해당 섹션에 `.tile` 카드를 추가한다. 게임 최고 기록은 `Syasi.set('<이름>-best', 값)`으로 저장하고, 카드에 `data-best`/`data-format`을 단다.

## 작업 규칙

- 빌드 도구·프레임워크 없이 순수 HTML/CSS/JS로 유지한다. 외부 의존은 Pretendard 폰트 CDN뿐 (없어도 시스템 폰트로 동작).
- 모든 문구는 한국어, 모바일 우선. 라이트/다크 둘 다 확인한다.
- 배포는 GitHub Pages가 기본 브랜치를 그대로 서비스한다.
