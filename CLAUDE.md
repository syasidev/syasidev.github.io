# 샤시데브웹페이지

이 저장소(`syasidev/syasidev.github.io`)는 **샤시데브웹페이지**라고 부른다.
개인 GitHub Pages 사이트 **"케모미미 프렌즈"** (2026-12-15 사용자 결정으로 "샤시데브"에서 바뀜. 화면에 보이는 사이트 이름은 모두 이것. 저장소 별명 '샤시데브웹페이지'와 코드 안의 `Syasi`, `syasiLeaveGuard`, `syasidev:` 저장 키 같은 내부 이름은 그대로): 게임과 도구 모음.
예전 장난용 사이트는 지우고 새로 만들었다. 옛 코드는 git 커밋 `00d4dd0`에 남아 있다.

**목표: 미니게임 모음이 아니라 대형 게임과 대형 도구를 담는 곳.**
지금 있는 미니게임 4개와 도구 5개는 그대로 둔다 (사용자 결정). 지우거나 바꾸지 않는다.

## 구조

- `index.html` — 메인 화면. 왼쪽 사이드바(검색, 전체/즐겨찾기/최근 본 것, 게임/도구. 세부 분류는 두지 않는다)와 오른쪽 목록. 모바일에서는 사이드바가 위쪽 가로 칩으로 바뀐다. 목록은 `catalog.js`를 읽어 그린다.
- `assets/js/catalog.js` — 게임/도구 목록과 그룹(게임, 도구) 정의. **새 항목은 여기에 추가한다.**
- `assets/css/base.css` — 공용 디자인. **사이트 전체 분위기는 '밤하늘 보라'로 통일한다** (2026-12-15 사용자 결정: 사이트를 게임 분위기에 맞춤, 직접 만든 게임까지 전부). 색: 바탕 `#1a1430`, 판 `#221a3b`/`#2a2147`, 선 `#3f3466`, 글자 `#f3efff`/`#b3a8d4`, 포인트 분홍 `#ff9fc0`, 기본 버튼 `#e0588a`, 금색 `#ffd27a`. 모서리 10~14px, 글꼴 Pretendard. 기본 테마는 밤(dark), 낮(라벤더)은 버튼으로. `.g-*`는 목록의 색 점 색상. 새 게임도 이 색을 쓴다 (게임 속 캐릭터·블록 그림은 알록달록해도 됨).
- `assets/favicon.svg` — 케모미미 얼굴 로고. 모든 페이지 파비콘, 상단 로고, 홈 버튼에 쓴다. 모든 페이지에 `<meta name="theme-color" content="#1a1430">`.
- `assets/js/common.js` — 테마 전환, 게임/도구 페이지 방문 시 '최근 본 것' 기록, `Syasi` 헬퍼 (`get`/`set` localStorage, `toast`, `copy`, `randInt`, `shuffle`, `flash`).
- `assets/js/home-button.js` — 폴더형 게임/도구에 넣는 "← 케모미미 프렌즈" 버튼(**모든 게임에서 왼쪽 위로 통일**, 2026-12-15 사용자 요청. 게임 화면은 왼쪽 위 약 44px을 비워 둔다. 상단 바가 있는 소개·순위 페이지만 `data-pos="bottom"`으로 왼쪽 아래). 나가기 전 확인이 필요하면 페이지에 `window.syasiLeaveGuard`(문구를 돌려주는 함수)를 정의한다. **폴더형 프로젝트를 추가할 때는 항상 이 버튼을 넣는다.**
- `assets/js/leaderboard.js` — **모두의 리더보드** (2026-12-15 사용자 요청). Firebase 프로젝트 `kemomimi-25016`(사용자 계정)의 익명 로그인 + Firestore(서울)를 라이브러리 없이 REST로 쓴다. 저장 위치 `boards/{게임 폴더 이름}/scores/{uid}` = `{name(1~12자), score, at(서버 시각)}`, 한 사람당 게임마다 기록 하나. 보안 규칙은 Firebase 콘솔에 있다 (자기 칸만 쓰기, 정해진 칸만, 지우기 금지). 기록은 **홈 화면에 올 때** 각 게임이 남긴 최고 기록(catalog의 `best`/`bestKey`)을 읽어 좋아진 것만 올린다 — 게임 코드는 건드리지 않는다. 홈 목록의 🏆 버튼이 순위 창. 기록 표시 형식 `FORMATS`, 내 기록 읽기 `mine`, 전체 올리기 `syncAll`도 여기 있다 (홈과 순위 페이지가 같이 씀). `fmt`가 ms·sec·moves면 작을수록 좋은 기록(`KemoBoard.LOWER`). 이름은 `syasidev:lb-name`. 시험용 칸 `zz-test`.
- **구글 로그인과 클라우드 저장** (2026-12-15 사용자 요청). `assets/js/auth.js`(`KemoAuth`: 토큰, 익명 계정, 구글 계정 저장 `syasidev:lb-auth`), `account.js`(상단 `.account-btn` 로그인 버튼과 창, 홈·순위·소개 페이지에만), `cloud.js`(`KemoCloud`), Firebase 공식 로그인 코드 `assets/vendor/firebase/`(13.5.1, Apache-2.0, 팝업 띄울 때만 씀, `firebase-auth.js`의 gstatic 주소를 `./firebase-app.js`로 바꿈). 로그인하면 **이 사이트 localStorage 전체**(게임 세이브·최고 기록·즐겨찾기·이름, `lb-auth`/`lb-sent`/`cloud` 빼고)를 Firestore `users/{uid}/data/{키}` = `{v: 문자열|null, at}`에 키마다 맞춘다. 게임 코드는 건드리지 않는다: `common.js`가 페이지 맨 앞에서 저장 상태를 적고 `localStorage.setItem`을 감싸 바뀐 키를 표시한 뒤 `auth.js`+`cloud.js`를 불러온다. 페이지를 열면 받아오고(받은 게 있으면 한 번 새로고침, 그 직전 쓰기는 막음), 바뀌면 4초 뒤·떠날 때 올린다. 양쪽이 바뀌면 나중 것. 기기에서 처음 로그인할 때만 다른 저장을 게임마다 고르는 창(최고 기록을 보여 줌). 로그인하면 익명으로 올린 순위 기록은 지우고 새 계정으로 다시 올린다. 보안 규칙(Firebase 콘솔): 순위 칸은 자기 것만 지우기 허용, `users/{uid}/data`는 본인만 읽고 쓰기(값 90만 자 이하). **localStorage 키 이름은 영문·숫자·`_:.-`만** 써야 클라우드에 올라간다.
- **방문자 수·플레이 횟수** (2026-12-16 사용자 요청). `common.js`가 센다: 방문은 브라우저마다 하루(한국 시각) 한 번 `stats/site`·`stats/day-YYYY-MM-DD`에 +1 (`syasidev:visit-day`, 클라우드에 안 올림), 플레이는 게임/도구 페이지를 탭에서 처음 열 때 `plays/{games|tools}-{이름}`에 +1 (`Syasi.playId(href)`, sessionStorage로 새로고침은 안 셈). 모두 `{n}` 하나, 로그인 없이 Firestore `increment`로. `syasidev.github.io`에서만 센다 (시험은 sessionStorage `kemo-stats-test`). 홈 카드에 '▶ N회 플레이'(도구는 '회 사용'), 목록 아래에 오늘·전체 방문과 전체 플레이 (`Syasi.stats()`). 보안 규칙: 읽기 허용, 쓰기는 정해진 문서 이름에 `n`을 1로 만들기 또는 1 늘리기만.
- `assets/vendor/qrcode.js` — QR 라이브러리 (qrcode-generator 2.0.4, MIT).
- 게임 이름: 여러 케모미미가 나오는 게임은 **"케모미미 ○○"**, 주인공이 한 명인 게임은 **"주인공의 ○○"**(예: 포코의 농장 일기) (2026-12-15 사용자 결정). 제목 화면 위의 작은 글씨(`.series`)도 "케모미미" 또는 "포코의"처럼 맞춘다. 미니게임 4개와 도구 이름은 그대로. 폴더 이름과 저장 키는 바꾸지 않는다.
- `games/kemomimi-dungeon/` — **케모미미 던전 탐험대** (대형, 사용자가 만든 파티 RPG). 단일 `index.html`. 원래 밝은 크림 디자인이라 `<style>` 끝에 밤하늘 덮어쓰기 블록을 붙여 통일했다. 세이브 키 `kemomimi_dungeon_save_v1`(localStorage) — 키를 바꾸면 사용자 진행이 사라지니 바꾸지 않는다. 사이트 연동은 `<head>`의 파비콘, `common.js`, `home-button.js`, 나가기 확인(`syasiLeaveGuard`)뿐.
- `games/nabi-survival/` — **나비의 좀비 생존기** (대형, 사용자가 구상한 탑다운 좀비 생존, 개발 중). 네이티브 ES 모듈(`js/`): `data.js`(아이템·장소·상자·제작법 표, 새 아이템은 여기 한 줄), `mapgen.js`(시드 기반 장소 생성), `game.js`(이동·시야·좀비·전투), `render.js`(코드로 그린 그림), `ui.js`(창·HUD), `inv.js`(가방·장비), `save.js`, `input.js`, `main.js`. 세이브 키 `nabi_survival_save_v1`, 최고 기록 `nabi_survival_best`(JSON `{d,k,e}`, catalog `fmt:'days'`). 정해진 규칙: 낮밤 없음, 장소를 옮길 때 하루가 지나고 그때만 자동 저장, 죽으면 마지막 도착 시점부터, 동료 없음, 체력·배고픔·감염, 제작 최소, 일반 좀비만, 키보드+마우스와 터치.
- `games/kemo-match/` — **케모미미 매치 배틀** (대형, 사용자가 구상한 실시간 매치3 대전 퍼즐). 네이티브 ES 모듈: `data.js`(캐릭터·스테이지), `board.js`(실시간 보드: 떨어지는 중에도 멈춘 칸은 바꿀 수 있음, 특수 블록), `battle.js`(피해 계산 `DMG` 배율, 필살기, 컴퓨터 AI), `draw.js`(블록·캐릭터 그림), `main.js`(화면·입력·그리기). 저장 키 `kemo_match_save_v1`(`{unlocked, cleared, pick}`), 최고 기록 `kemo_match_best`(깬 스테이지 수, catalog `fmt:'stage'`). 설계는 폴더의 `DESIGN.md`. 밸런스는 나중에 사용자와 맞추기로 함.
- `games/nyam-catch/` — **모모의 냠냠 캐치** (사용자가 구상한 끝없는 캐치 게임). 네이티브 ES 모듈: `data.js`(음식·위험물·특별 아이템·꾸미기 표, 난이도 함수), `game.js`(진행, 노드에서 돌아감), `draw.js`(코드로 그린 음식과 햄스터귀 모모), `main.js`(화면·입력·그리기·저장). 정해진 규칙: 주인공은 케모미미 하나, 끝없이 버티기, 음식이 아닌 걸 먹으면 체력 감소(음식을 놓치면 콤보만 끊김), 통통해지면 넓어지고 느려짐(샐러드로 감량), 코인으로 귀·머리 장식·옷 꾸미기. 저장 키 `nyam_catch_save_v1`(`{coins, own, eq}`), 최고 기록 `nyam_catch_best`(JSON `{s,c}`, catalog `bestField:'s'`, `fmt:'pts'`).
- `games/kemo-defense/` — **케모미미 디펜스** (타워 디펜스, 새 대형 게임 시리즈 1호). 공용 틀 `assets/kemo/`(game.css, ui.js, char.js 케모미미 그림, sound.js 효과음)를 쓴다. `data.js`(수비대·몬스터·맵·웨이브 표), `game.js`(진행), `main.js`(화면·입력·그리기, 세로 화면에서는 맵을 돌려 그림). 저장 키 `kemo_defense_save_v1`(`{stars:{맵번호:별}}`), 최고 기록 `kemo_defense_best`(별 합계, catalog `fmt:'stars'`). 난이도는 맵별 `off`(웨이브 오프셋)와 `hpScale`로 조절.
- `games/kemo-shooter/` — **케모미미 별똥별 탄막** (세로 탄막 슈팅). `data.js`(주인공 3·적·스테이지 5·보스 표), `game.js`(진행, 보스 패턴 `PATTERNS`, 노드에서 돌아감), `main.js`. 2026-12-16 사용자 요청: 스테이지 고르기 없음(이야기 모드는 늘 1스테이지부터), **보스런** 모드(`newGame(hero, 'rush')`: 잡몹 없이 보스 5명 연달아, 파워 최대로 시작), 스테이지마다 다른 잡몹 편대(`STAGES[].forms`, 잡몹 색 `fc`, 편대는 `spawnForm`), 목숨마다 폭탄 2개(`BOMBS`). 저장 키 `kemo_shooter_save_v1`(`{reach, hero, rush:{n,s,t}}`), 최고 기록 `kemo_shooter_best`(이야기 모드 점수, JSON `{s,st,hero}`, catalog `bestField:'s'`). 보스 체력은 `setPhase`의 `ph.hp * 3.5`, 스테이지 난이도는 `STAGES[].d`.
- `games/kemo-box/` — **보리의 상자 밀기** (소코반식 퍼즐). `levels.js`(60판, 생성기로 만든 뒤 정방향 풀이로 최소 밀기 `push` 확인 — 손으로 판을 고치면 반드시 풀리는지 다시 확인), `data.js`(장소 6곳), `game.js`(판 읽기·이동·되돌리기·길찾기), `main.js`. 저장 키 `kemo_box_save_v1`(`{lv:{번호:{s,p}}}`), 최고 기록 `kemo_box_best`(별 합계, `fmt:'stars'`). 앞 세 판 중 하나를 깨면 다음 판이 열림.
- `games/kemo-rhythm/` — **케모미미 리듬 파티** (4줄 리듬 게임). 음악 파일 없음: `song.js`가 곡 표(`data.js`의 bpm·조·화음 진행·seed)로 음 이벤트와 채보를 함께 만들고, `audio.js`가 WebAudio로 미리 예약 연주(일시정지는 AudioContext suspend). 판정은 `JUDGE`(완벽 50ms·좋아 95ms·괜찮아 140ms). 저장 키 `kemo_rhythm_save_v1`(`{best:{'곡id:난이도':{s,r,fc}}, speed, offset, vol, tick}`), 최고 기록 `kemo_rhythm_best`(곡별 최고 점수 합).
- `games/kemo-cafe/` — **미유의 카페 냥냥** (카페 경영). `data.js`(메뉴·기계·업그레이드, 목표 `target(day)`, 손님 간격 `spawnEvery`, 인내심 `patience`), `game.js`(하루 영업, 노드에서 돌아감), `main.js`(가로/세로 배치가 따로). 저장 키 `kemo_cafe_save_v1`(`{day, coins, up, stars}`), 최고 기록 `kemo_cafe_best`(도달한 날, catalog `fmt:'day'`).
- `games/kemo-fishing/` — **토토의 낚시 일기** (낚시와 도감). `data.js`(물고기 28종·낚시터 4·낚싯대·미끼), `game.js`(던지기·입질·씨름, 노드에서 돌아감), `main.js`(물고기 그림 `drawFish`). 저장 키 `kemo_fishing_save_v1`(`{coins, rod, bait, spot, rods, baits, spots, dex:{id:{n,max}}, total}`), 최고 기록 `kemo_fishing_best`(발견한 종 수, catalog `fmt:'fish'`).
- `games/kemo-jump/` — **콩이의 점프 모험** (횡스크롤 플랫포머). `data.js`(판 조각 `CHUNKS` 16개·월드 3·`levelPlan`: 판마다 seed로 조각을 이어 붙임), `game.js`(판 만들기, 물리 `PH`, 적·아이템, 노드에서 돌아감), `main.js`. 조각을 고치면 모든 판의 골과 별 3개에 닿을 수 있는지 물리로 다시 확인한다. 저장 키 `kemo_jump_save_v1`(`{lv:{번호:{st:[별3], c, t}}}`), 최고 기록 `kemo_jump_best`(별 합계, `fmt:'stars'`). 앞 판을 깨면 다음 판이 열림.
- `games/kemo-kart/` — **케모미미 카트 그랑프리** (위에서 보는 카트 레이싱, 카메라가 카트 방향으로 돎). `data.js`(선수 6·트랙 6·컵 2·속도 등급·아이템), `track.js`(점들을 곡선으로 이어 같은 간격 샘플, 출발선은 가장 곧은 곳), `game.js`(카트 물리·드리프트 부스트·AI·아이템, 노드에서 돌아감), `main.js`. 트랙을 고치면 스스로 겹치지 않는지(`selfGap`) 확인. 저장 키 `kemo_kart_save_v1`(`{hero, cls, trophy:{'컵:등급':등수}, best:{'트랙id:등급':{race,lap}}}`), 최고 기록 `kemo_kart_best`(트로피 수, catalog `fmt:'trophy'`).
- `games/kemo-card/` — **케모미미 카드 모험** (덱 빌딩 로그라이크, 화면은 캔버스 대신 DOM). `data.js`(주인공 3·카드 `CARDS`(효과 `fx` 명령 목록)·적 `ENEMIES`(행동 `moves`)·막 `ACTS`·부적 `RELICS`·이벤트), `game.js`(지도 생성, 전투 규칙, 보상, 노드에서 돌아감), `draw.js`(코드로 그린 몬스터), `main.js`. 모험 중 저장 `kemo_card_run_v1`(칸에 들어갈 때 저장, 전투 중 나가면 그 전투부터), 기록 `kemo_card_save_v1`(`{best, wins, runs, heroWins}`), 최고 기록 `kemo_card_best`(JSON `{f,w}`, catalog `bestField:'f'`, `fmt:'floor'`). 보스 체력으로 난이도 조절.
- `games/kemo-farm/` — **포코의 농장 일기** (농장 경영, 하루 단위·기력제). `data.js`(계절, 작물 `CROPS`, 동물, 집, 가공 기계, 도구, 마을 친구, 레벨 `LEVELS`=누적 수입), `game.js`(밭 누르기 `tapPlot`, 사고팔기, 동물, 기계, 주문, 하룻밤 `sleep`, 노드에서 돌아감), `main.js`(캔버스 밭 + DOM 막대·창). 저장 키 `kemo_farm_save_v1`(농장 전체, 행동마다 저장), 최고 기록 `kemo_farm_best`(농장 레벨, catalog `fmt:'farm'`).
- `games/kemo-nemo/` — **코코의 네모 그림** (네모네모 로직). `data.js`(책 3권 5/10/15칸, 그림 24장 `{name, book, col, who, rows}`), `game.js`(줄 힌트, 줄 풀이기 `lineSolvable`, 판 진행), `main.js`. 그림을 고치면 줄 풀이만으로 풀리는지(`lineSolvable`) 다시 확인. 틀린 칸을 칠하면 실수로 세고 X로 표시. 저장 키 `kemo_nemo_save_v1`(`{done:{번호:별}}`), 최고 기록 `kemo_nemo_best`(완성한 그림 수, `fmt:'pics'`).
- `games/kemo-train/` — **콩이의 기찻길** (선로 돌리기 퍼즐). `game.js`(시드로 판 30개 생성: 터널→역 길 + 쓸모없는 조각, `min`=필요한 최소 회전), `main.js`(기차 애니메이션, 역의 승객 친구가 판마다 바뀜). 저장 키 `kemo_train_save_v1`(`{lv:{번호:별}}`), 최고 기록 `kemo_train_best`(별 합계, `fmt:'stars'`).
- `games/kemo-dunggap/` — **포코의 둔갑 퍼즐** (옆에서 보는 칸 퍼즐). `game.js`(규칙 `step`, 너비 우선 풀이기 `solve`), `data.js`(판 표: `#` 땅 `.` 빈칸 `~` 물 `%` 금 간 바닥 `G` 깃발 `P` 시작 `B`/`b` 단추(물속) `D`/`d` 문(물속) `L` 나뭇잎), `main.js`. 둔갑(돌·새·물고기)마다 나뭇잎 1장, 포코로는 공짜. 최소 이동 수는 열 때 `solve`로 계산 — 판을 고치면 풀리는지 꼭 확인. 저장 키 `kemo_dunggap_save_v1`(`{lv:{번호:별}}`), 최고 기록 `kemo_dunggap_best`(별 합계).
- `games/kemo-dosirak/` — **모모의 도시락 채우기** (조각 채우기 퍼즐). `game.js`(시드로 판 40개: 도시락 칸을 무작위로 잘라 반찬 조각을 만들고 돌려 섞음, 칸막이 `holes`, 반찬 표 `FOODS`, 별 기준 시간 `par`), `main.js`(끌어 놓기, 톡 눌러 돌리기, 힌트는 15초 추가). 저장 키 `kemo_dosirak_save_v1`(`{lv:{번호:별}}`), 최고 기록 `kemo_dosirak_best`(별 합계, `fmt:'stars'`).
- `friends/` — **소개** 페이지: 케모미미 프렌즈 친구들 소개 (홈 '전체' 화면 배너와 사이드바 '소개' 링크에서 들어감). 캐릭터 표는 `friends/js/main.js`의 `FRIENDS`. 정해진 친구 10명 (2026-12-15, 겹치던 캐릭터를 합침): 미유(고양이, 예전 미야·모카), 코코(여우), 루(늑대, 예전 루가), 보리(곰), 토토(토끼, 예전 루루), 콩이(강아지), 모모(햄스터), 포코(너구리, 예전 다미), 나비(고양이, 좀비 생존기), 아리(구미호, 라이벌). 색은 `assets/kemo/char.js`의 `PALETTES`. **새 게임에 캐릭터를 넣을 때는 이 친구들을 쓰고, 새 친구를 만들면 `FRIENDS`에 추가한다.** 게임 속 조연도 친구들로 맞춤 (2026-12-15 점검): 디펜스 수비대 = 궁수 미유·망치 보리·얼음술사 토토·불꽃 코코·저격수 루, 카페 손님 = 미유를 뺀 친구들(나비 포함), 상자 밀기 장소 주인 = 콩이·코코·토토·루·미유·포코, 리듬 파티 곡마다 노래하는 친구(`by`), 카드 모험 상인 = 포코. 별똥별 탄막 보스 = 아리에게 홀린 포코·토토·콩이·보리, 마지막 아리. `char.js`의 `drawChibi`는 `animal: 'gumiho'`(꼬리 아홉 개)도 그린다. 매치 배틀의 캐릭터 id(`miya`, `ruga`, `dami`)는 저장 때문에 그대로 두고 이름만 바꿨다. 던전 탐험대의 무작위 동료 이름은 상관없다.
- `ranks/` — **순위** 페이지: 모든 게임의 리더보드를 한곳에 (사이드바 '순위' 링크, 홈 순위 창의 '모든 게임 순위 보기'). 게임마다 상위 20명(처음엔 5명, 내 칸은 늘 보임), 내 이름 정하기, 보기(모든 게임/내가 한 게임/내가 순위 안인 게임). catalog의 `best`/`bestKey`가 있는 항목이 자동으로 나온다.
- `assets/kemo/` — 새 케모미미 게임 공용 틀. 새 게임은 이걸 쓴다.
- `games/starguard/` — **루의 별빛 수호자** (사용자가 만든 10분 생존 액션). 2026-12-15 사용자 요청으로 프렌즈에 맞춰 겉모습만 바꿈: 주인공 루(늑대, `char.js`를 `<script type="module">`로 불러 `window.KEMO`에 둠), 적은 악몽 슬라임·꿈박쥐·돌골렘·장난 유령·악몽 대왕(`drawFoe`). 2026-12-16 사용자 요청으로 강화 상향(`UPG`): 능력치 카드 전부 올림, 성운 파동 반경·피해 크게, 수호 칼날은 넉백을 줄이고 **적 탄환을 막는** 무기로 바꿈. 최고 기록 키 `starguard_best`(JSON `{t,k}`, catalog의 `bestKey`+`bestField`).
- `games/dodge-5x5/` — **코코의 여우불 수련** (사용자가 만든 캔버스 액션, 2026-12-16 사용자 요청으로 '코코의 5×5 회피'에서 이름만 바꿈. 폴더·저장 키는 그대로). 2026-12-15 사용자 요청으로 겉모습만 바꿈: 주인공 코코(여우), 아리 선생님의 여우불 수련 — 돌→여우 구슬, 레이저→여우불 줄기, 투석기→떨어지는 불덩이. 규칙·수치는 그대로. 최고 기록 키 `dodge5x5_best`(catalog의 `bestKey`로 목록에 표시). 난이도는 `D_RATE`(난이도 시계 속도, 지금 0.55)로 조절한다 (2026-12-15 사용자 요청으로 완화). 사이트 연동은 `<head>`의 몇 줄뿐 (위와 같음).
- `games/` — reaction(반응속도), memory(카드 짝 맞추기), number-touch(숫자 순서 터치), color-eye(다른 색 찾기).
- `tools/` — picker(랜덤 뽑기), lotto(로또), pickup(뽑기 확률), qrcode(QR코드), encoder(URL/Base64).

## 대형 프로젝트 추가하기

- 프로젝트마다 폴더 하나: `games/<이름>/` 또는 `tools/<이름>/` 안에 `index.html`, `js/`, `css/`, `assets/`.
- 코드는 빌드 없이 네이티브 ES 모듈(`<script type="module">`)로 나눈다. 빌드가 꼭 필요해지면 그 프로젝트만 GitHub Actions 빌드를 붙이는 방향으로 사용자와 상의한다.
- 공용 테마·헬퍼(`base.css`, `common.js`)는 써도 되고, 프로젝트 고유 디자인이 필요하면 프로젝트 폴더 안에서 따로 만든다.
- 저장은 브라우저 안(localStorage). 로그인하면 `cloud.js`가 알아서 클라우드에 맞추므로 게임은 localStorage만 쓰면 된다 (IndexedDB는 클라우드에 안 올라감). 전체 랭킹은 Firebase(`leaderboard.js`)로 한다. 그 밖에 서버가 필요한 기능(멀티플레이, 계정)은 사용자와 먼저 상의한다.
- GitHub Pages 한도: 사이트 1GB, 파일당 100MB.
- `catalog.js`에 등록한다 (`href`는 `games/<이름>/`).

## 작은 페이지 추가하기 (기존 방식)

1. 기존 페이지 하나를 복사해서 `games/` 또는 `tools/`에 만든다 (상단 바, `page-head`, base.css/common.js 링크 유지).
2. `assets/js/catalog.js`의 `items`에 한 줄 추가한다 (group, color, keywords). 게임 최고 기록은 페이지에서 `Syasi.set('<이름>-best', 값)`으로 저장하고, 항목에 `best`/`fmt`를 단다.

## 작업 규칙

- 빌드 도구·프레임워크 없이 순수 HTML/CSS/JS로 유지한다. 외부 의존은 Pretendard 폰트 CDN뿐 (없어도 시스템 폰트로 동작).
- 문구는 한국어가 기본, 모바일 우선. 라이트/다크 둘 다 확인한다.
- **영어 (2026-12-15 사용자 요청)**: 홈·소개·홈 버튼만 영어가 있다 (게임 안은 한국어). 상단 `.lang-toggle`(EN/한)로 바꾸고, 고른 적이 없으면 브라우저 언어를 따른다. 저장 키 `syasidev:lang`, `Syasi.lang`, 문구는 `Syasi.t('한국어', 'English')`. 목록의 영어 이름·설명은 `catalog.js` 끝의 `CATALOG_EN` — **새 항목을 넣으면 여기에도 한 줄**. 소개 페이지 영어는 `friends/js/main.js`의 `EN`·`ROLE_EN`·`G_EN` (새 역할·게임을 넣으면 같이).
- 배포는 GitHub Pages가 기본 브랜치를 그대로 서비스한다. 푸시 후 Actions에 pages 실행이 안 생기면 다음 커밋을 푸시하면 다시 돈다.
