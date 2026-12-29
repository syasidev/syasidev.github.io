/*
 * 케모미미 프렌즈 목록. 새 게임이나 도구를 만들면 여기에 한 줄 추가하면 된다.
 *  - group: 'games' 또는 'tools'
 *  - color: base.css의 아이콘 그라디언트 (g-yellow, g-pink, g-violet, g-mint, g-blue, g-orange, g-green, g-sky, g-rose)
 *  - keywords: 검색용 추가 단어 (영어, 다른 이름 등)
 *  - best / fmt: 게임 최고 기록 localStorage 키와 표시 형식 (ms, moves, sec, level, pts)
 *  - bestKey (선택): 게임이 자체 키로 숫자를 저장할 때 그 localStorage 키 그대로 (best 대신)
 *  - bestField (선택): bestKey 값이 JSON 객체일 때 기록 숫자가 든 필드 이름
 *  - fmt 목록은 index.html의 FORMATS (pics, maze, tower, strokes, meter, flower, found 등)
 *  - board: false — 판·스테이지를 깨는 게임: 내 기록만 보이고 모두의 순위(🏆, 순위 페이지, 기록 올리기)에서 뺀다 (2026-12-17 사용자 요청)
 *  - fmt에 'mmss'(초 → 분:초), 'days'(N일 생존), 'stage'(N스테이지 클리어)도 쓸 수 있다
 *  - status (선택): 'wip' = 개발 중. 목록에 꼬리표로 보인다 (베타 꼬리표는 쓰지 않는다, 2026-12-15 사용자 결정)
 *  - updated (선택): 최근 업데이트 날짜 문자열 (예: '2026-12-14')
 *  - color: 목록의 색 점과 아이콘에 쓰인다
 */
window.CATALOG = {
  groups: [
    { id: 'games', name: '게임', emoji: '🎮' },
    { id: 'tools', name: '도구', emoji: '🧰' }
  ],

  items: [
    // 게임
    { href: 'games/kemo-trpg/', name: '케모미미 주사위 왕국', desc: '아리가 이야기꾼이 되어 들려주는 주사위 모험(TRPG). 새벽 종을 되찾는 여행, 서리성의 추리, 유령 선장의 항해까지 이야기 세 편. 선택지를 고르고, 이십면체 주사위로 판정하고, 싸우거나 말로 풀어 결말 18개를 찾는다', emoji: '🎲', color: 'g-violet',
      group: 'games', keywords: 'TRPG 티알피지 주사위 이야기 선택지 롤플레잉 RPG 모험 판타지 보드게임 케모미미 dice story adventure tabletop roleplay', bestKey: 'kemo_trpg_best', fmt: 'endings', board: false, updated: '2026-12-26' },
    { href: 'games/kemo-fighter/', name: '케모미미 달빛 격투대회', desc: '버튼 네 개로 하는 1대1 격투 게임. 케모미미 친구 열 명이 저마다 다른 기술로 겨룬다. 달맞이 대회에서 우승하고, 연승 도전으로 순위에 올라 보자', emoji: '🥊', color: 'g-rose',
      group: 'games', keywords: '격투 대전 액션 싸움 필살기 콤보 1대1 결투 케모미미 fighting fighter versus arcade combo', bestKey: 'kemo_fighter_best', fmt: 'wins', updated: '2026-12-25' },
    { href: 'games/kemo-town/', name: '케모미미 마을 만들기', desc: '빈 들판에 길을 내고 집·농장·공방·가게를 지어 친구들이 사는 꿈의 도시까지 키우는 마을 만들기. 밀→밀가루→빵 같은 생산 고리, 물과 전기, 행복도와 세금, 계절과 태풍, 축제와 아리의 장난, 9단계 마을 성장과 시나리오 4개·자유 모드', emoji: '🏘️', color: 'g-mint',
      group: 'games', keywords: '마을 만들기 도시 건설 경영 시뮬레이션 심시티 집 농장 생산 케모미미 city builder town simulation', bestKey: 'kemo_town_best', fmt: 'people', updated: '2026-12-29' },
    { href: 'games/kemo-escape/', name: '코코의 방탈출 추리', desc: '꼬마 탐정 코코가 잠긴 방을 살피고 단서를 모아 아이템을 합치고, 자물쇠·거울·톱니바퀴·저울 퍼즐 36개를 풀어 탈출한 뒤 범인·방법·이유를 밝힌다. 사건 9개, 수수께끼의 거울 여우와 진짜 결말', emoji: '🔍', color: 'g-violet',
      group: 'games', keywords: '방탈출 추리 탐정 퍼즐 수수께끼 단서 자물쇠 포인트앤클릭 여우 코코 아리 케모미미 escape room mystery detective', bestKey: 'kemo_escape_best', fmt: 'stars', board: false, updated: '2026-12-29' },
    { href: 'games/kemo-tactics/', name: '케모미미 별의 기사단', desc: '검은 달이 골짜기의 꿈을 먹어 치운 밤, 견습 기사 친구들이 일어선다. 칸을 움직여 싸우는 전략 시뮬레이션 RPG. 무기 상성·지원 대화·전직·마을과 보물 상자, 16장 본편과 외전 4장, 쓰러지면 떠나는 고전 모드와 턴 되돌리기까지', emoji: '⚔️', color: 'g-violet',
      group: 'games', keywords: 'SRPG 전략 시뮬레이션 RPG 턴제 택틱스 기사 전투 지원 전직 이야기 케모미미 tactics strategy turn-based knight story', bestKey: 'kemo_tactics_best', fmt: 'chapter', board: false, updated: '2026-12-26' },
    { href: 'games/kemo-island/', name: '케모미미 꿈섬 개척기', desc: '아리의 꿈속 섬에 떨어진 친구들의 샌드박스 개척 어드벤처. 나무를 베고 돌을 캐 도구와 가구를 만들고, 벽과 바닥을 마음대로 지어 마을을 꾸민다. 들판·숲·눈산·사막·화산 다섯 지역과 던전 일곱 곳의 퍼즐과 보스를 넘어 갇힌 친구 여덟 명을 구하고, 꿈의 성에서 아리와 마지막 승부를 겨룬다', emoji: '🏝️', color: 'g-green',
      group: 'games', keywords: '섬 개척 샌드박스 건축 제작 크래프트 생존 어드벤처 던전 마을 집짓기 케모미미 island sandbox craft build adventure dungeon', bestKey: 'kemo_island_best', fmt: 'friends', board: false, updated: '2026-12-25' },
    { href: 'games/kemo-pinball/', name: '케모미미 핀볼 축제', desc: '플리퍼로 공을 받아 치고 범퍼·고무줄·표적·궤도를 노리는 핀볼. 별빛 축제·달빛 숲·꿀벌 꽃밭 세 판, 달빛 레일·그루터기 구멍·꿀단지 자석·꿀벌·별빛 기둥 같은 장치, 아리의 구멍 멀티볼과 친구들의 부탁', emoji: '🎰', color: 'g-pink',
      group: 'games', keywords: '핀볼 플리퍼 범퍼 멀티볼 잭팟 아케이드 공 케모미미 pinball flipper arcade', bestKey: 'kemo_pinball_best', fmt: 'pts', updated: '2026-12-22' },
    { href: 'games/kemo-garden/', name: '토토의 정원', desc: '씨앗을 심어 두면 게임을 꺼 둔 동안에도 꽃이 자라는 방치형 정원. 물 주기로 빨리 키우고, 옆 칸에 핀 두 꽃으로 새 씨앗을 얻어 16종 꽃 도감을 채운다', emoji: '🌷', color: 'g-green',
      group: 'games', keywords: '정원 꽃 방치형 키우기 수집 도감 교배 토끼 토토 케모미미 idle garden', bestKey: 'kemo_garden_best', fmt: 'flower', updated: '2026-12-17' },
    { href: 'games/kemo-hide/', name: '나비의 숨바꼭질', desc: '불 꺼진 집에서 손전등 하나로 친구들을 찾는다. 킥킥 웃음소리가 들리는 쪽(왼쪽·오른쪽 소리와 물결)을 따라가 옷장·침대·상자 속을 뒤지는 숨바꼭질 15집', emoji: '🔦', color: 'g-violet',
      group: 'games', keywords: '숨바꼭질 숨은친구 소리 어둠 손전등 탐색 고양이 나비 케모미미 hide and seek', bestKey: 'kemo_hide_best', fmt: 'found', board: false, updated: '2026-12-17' },
    { href: 'games/kemo-plane/', name: '미유의 종이비행기', desc: '언덕 위에서 종이비행기를 던져 바람 고리와 뭉게구름을 타고 멀리 날린다. 누르면 머리를 들고 떼면 미끄러지듯 활공. 모은 동전으로 날개·종이·던지기·바람 병을 강화', emoji: '✈️', color: 'g-sky',
      group: 'games', keywords: '종이비행기 비행 활공 멀리 날리기 강화 업그레이드 고양이 미유 케모미미 paper plane flight', bestKey: 'kemo_plane_best', fmt: 'meter', updated: '2026-12-17' },
    { href: 'games/kemo-golf/', name: '콩이의 미니골프', desc: '공을 당겨서 톡! 벽에 튕기고 모래·연못·비탈·버섯·풍차를 넘어 컵에 넣는 위에서 보는 미니골프. 코스 3곳 18홀', emoji: '⛳', color: 'g-green',
      group: 'games', keywords: '골프 미니골프 퍼팅 홀인원 물리 강아지 콩이 케모미미 golf minigolf putt', bestKey: 'kemo_golf_best', fmt: 'stars', board: false, updated: '2026-12-17' },
    { href: 'games/kemo-tower/', name: '보리의 탑 쌓기', desc: '크레인에 매달려 흔들리는 상자를 딱 맞춰 떨어뜨려 하늘까지 쌓는다. 한쪽으로 쏠리면 와르르 무너지니 균형을 잡을 것. 5층마다 친구가 이사 온다', emoji: '🏗️', color: 'g-yellow',
      group: 'games', keywords: '탑쌓기 쌓기 타워 블록 상자 크레인 균형 물리 곰 보리 케모미미 tower stack', bestKey: 'kemo_tower_best', fmt: 'tower', updated: '2026-12-17' },
    { href: 'games/kemo-spot/', name: '토토의 다른 그림 찾기', desc: '토토가 코드로 그린 그림 두 장에서 색이 바뀌고, 없어지고, 커지고, 뒤집힌 곳을 시간 안에 찾는다. 당근 밭부터 별빛 마을까지 6곳 30판', emoji: '🔍', color: 'g-sky',
      group: 'games', keywords: '다른그림찾기 틀린그림찾기 숨은그림 관찰력 퍼즐 토끼 토토 케모미미 spot the difference', bestKey: 'kemo_spot_best', fmt: 'found', board: false, updated: '2026-12-17' },
    { href: 'games/kemo-maze/', name: '아리의 오늘의 미로', desc: '날마다 한국 시각 자정에 새 미로가 하나 열리고, 모두 같은 미로를 풀어 오늘의 순위를 겨룬다. 여우 구슬을 주우면 3초 단축, 지난 7일 미로와 연습 미로도', emoji: '🌀', color: 'g-violet',
      group: 'games', keywords: '미로 메이즈 데일리 오늘의 순위 타임어택 구미호 아리 케모미미 maze daily', bestKey: 'kemo_maze_best', fmt: 'maze', updated: '2026-12-17' },
    { href: 'games/kemo-dosirak/', name: '모모의 도시락 채우기', desc: '주먹밥, 계란말이, 문어 소시지… 반찬 조각을 돌리고 끼워 도시락 통을 빈틈없이 채우는 퍼즐. 40판, 빨리 채울수록 별이 많다', emoji: '🍱', color: 'g-rose',
      group: 'games', keywords: '도시락 반찬 퍼즐 블록 테트리스 조각 채우기 햄스터 모모 케모미미 bento puzzle', bestKey: 'kemo_dosirak_best', fmt: 'stars', board: false, updated: '2026-12-15' },
    { href: 'games/kemo-dunggap/', name: '포코의 둔갑 퍼즐', desc: '나뭇잎을 머리에 얹고 펑! 너구리 포코가 돌·새·물고기로 둔갑하며 깃발까지 가는 퍼즐. 금 간 바닥, 물속 굴, 단추와 문이 있는 12판', emoji: '🦝', color: 'g-green',
      group: 'games', keywords: '둔갑 변신 퍼즐 너구리 포코 두뇌 케모미미 puzzle transform', bestKey: 'kemo_dunggap_best', fmt: 'stars', board: false, updated: '2026-12-15' },
    { href: 'games/kemo-train/', name: '콩이의 기찻길', desc: '선로 조각을 돌려 터널부터 역까지 길을 잇는 퍼즐. 길이 이어지면 콩이가 기차를 몰고 친구를 태우러 간다. 30판', emoji: '🚂', color: 'g-orange',
      group: 'games', keywords: '기차 선로 철도 회전 퍼즐 파이프 길잇기 강아지 콩이 케모미미 train puzzle', bestKey: 'kemo_train_best', fmt: 'stars', board: false, updated: '2026-12-15' },
    { href: 'games/kemo-nemo/', name: '코코의 네모 그림', desc: '가로세로 숫자 힌트를 보고 칸을 칠해 숨은 그림을 찾는 네모네모 로직. 5×5부터 15×15까지 그림 24장', emoji: '🖼️', color: 'g-pink',
      group: 'games', keywords: '네모네모 로직 노노그램 피크로스 그림 퍼즐 여우 코코 케모미미 nonogram picross', bestKey: 'kemo_nemo_best', fmt: 'pics', board: false, updated: '2026-12-15' },
    { href: 'games/kemo-farm/', name: '포코의 농장 일기', desc: '씨앗을 심고 물을 주고 거두는 느긋한 농장 경영. 사계절 작물 13종, 닭·소·양, 잼과 치즈 공방, 마을 친구들의 주문으로 농장을 키운다', emoji: '🌾', color: 'g-green',
      group: 'games', keywords: '농장 경영 농사 시뮬레이션 힐링 동물 작물 계절 케모미미 farm 포코', bestKey: 'kemo_farm_best', fmt: 'farm', updated: '2026-12-15' },
    { href: 'games/kemo-card/', name: '케모미미 카드 모험', desc: '카드로 싸우며 지도를 따라 3막 24층을 오르는 덱 빌딩 로그라이크. 주인공 3명, 카드 50장, 부적 19개, 보스 3마리', emoji: '🃏', color: 'g-violet',
      group: 'games', keywords: '카드 덱빌딩 로그라이크 전략 턴제 RPG 모험 케모미미 card roguelike deckbuilder', bestKey: 'kemo_card_best', bestField: 'f', fmt: 'floor', updated: '2026-12-15' },
    { href: 'games/kemo-kart/', name: '케모미미 카트 그랑프리', desc: '케모미미 6명이 겨루는 위에서 보는 카트 경주. 드리프트 부스트와 아이템으로 역전하고, 컵 2개 6트랙에서 트로피를 모은다', emoji: '🏎️', color: 'g-orange',
      group: 'games', keywords: '카트 레이싱 경주 자동차 드리프트 아이템 그랑프리 케모미미 kart racing', bestKey: 'kemo_kart_best', fmt: 'trophy', board: false, updated: '2026-12-15' },
    { href: 'games/kemo-jump/', name: '콩이의 점프 모험', desc: '달리고 뛰어서 깃발까지 가는 횡스크롤 플랫포머. 3개 월드 15판, 판마다 숨은 별 3개를 모으고 슬라임은 밟고 고슴도치는 피한다', emoji: '🐶', color: 'g-green',
      group: 'games', keywords: '점프 플랫포머 횡스크롤 액션 별 모험 케모미미 platformer jump 콩이', bestKey: 'kemo_jump_best', fmt: 'stars', board: false, updated: '2026-12-15' },
    { href: 'games/kemo-fishing/', name: '토토의 낚시 일기', desc: '꾹 눌러 던지고, 찌가 들어가면 낚아채고, 줄이 끊어지지 않게 감아 올리는 낚시. 4곳의 낚시터에서 물고기 28종 도감을 채운다', emoji: '🎣', color: 'g-sky',
      group: 'games', keywords: '낚시 물고기 도감 수집 힐링 케모미미 fishing 토토', bestKey: 'kemo_fishing_best', fmt: 'fish', updated: '2026-12-15' },
    { href: 'games/kemo-cafe/', name: '미유의 카페 냥냥', desc: '손님 주문을 보고 커피와 과자를 쟁반에 담아 내주는 카페 경영. 번 돈으로 기계를 늘리고 가게를 꾸며 매일 목표를 넘긴다', emoji: '☕', color: 'g-orange',
      group: 'games', keywords: '카페 타이쿤 경영 요리 주문 커피 손님 케모미미 cafe tycoon 미유', bestKey: 'kemo_cafe_best', fmt: 'day', updated: '2026-12-15' },
    { href: 'games/kemo-rhythm/', name: '케모미미 리듬 파티', desc: '내려오는 노트를 박자에 맞춰 누르는 4줄 리듬 게임. 음악은 모두 코드로 만들어 연주한다. 6곡 × 3난이도', emoji: '🎵', color: 'g-pink',
      group: 'games', keywords: '리듬 리듬게임 음악 노트 박자 건반 케모미미 rhythm music', bestKey: 'kemo_rhythm_best', fmt: 'pts', updated: '2026-12-15' },
    { href: 'games/kemo-box/', name: '보리의 상자 밀기', desc: '곰돌이 보리가 상자를 발바닥 자국 위로 밀어 넣는 퍼즐. 6개 장소 60판, 최소 밀기로 풀면 별 3개', emoji: '📦', color: 'g-yellow',
      group: 'games', keywords: '상자 밀기 소코반 퍼즐 창고 두뇌 케모미미 sokoban puzzle box 보리', bestKey: 'kemo_box_best', fmt: 'stars', board: false, updated: '2026-12-15' },
    { href: 'games/kemo-shooter/', name: '케모미미 별똥별 탄막', desc: '쏟아지는 별탄 사이를 아슬아슬하게 피하며 보스를 쓰러뜨리는 세로 탄막 슈팅. 샷이 다른 주인공 셋, 7스테이지와 보스런', emoji: '🌠', color: 'g-violet',
      group: 'games', keywords: '탄막 슈팅 슈팅게임 비행 슈팅 보스 피하기 케모미미 shooter shmup bullet hell', bestKey: 'kemo_shooter_best', bestField: 's', fmt: 'pts', updated: '2026-12-17' },
    { href: 'games/kemo-defense/', name: '케모미미 디펜스', desc: '길목에 케모미미 수비대를 세워 몰려오는 몬스터를 막는 타워 디펜스. 5종 수비대를 강화하며 6개 맵, 15웨이브를 버틴다', emoji: '🏰', color: 'g-green',
      group: 'games', keywords: '타워디펜스 디펜스 수비 전략 웨이브 케모미미 tower defense td', bestKey: 'kemo_defense_best', fmt: 'stars', board: false, updated: '2026-12-15' },
    { href: 'games/nyam-catch/', name: '모모의 냠냠 캐치', desc: '하늘에서 떨어지는 음식을 받아먹고 음식이 아닌 건 피하는 끝없는 캐치 게임. 연속으로 먹으면 콤보, 코인으로 모모를 꾸민다', emoji: '🍙', color: 'g-orange',
      group: 'games', keywords: '캐치 받아먹기 음식 떨어지는 피하기 콤보 케모미미 햄스터 모모 꾸미기 catch food', bestKey: 'nyam_catch_best', bestField: 's', fmt: 'pts', updated: '2026-12-15' },
    { href: 'games/kemo-match/', name: '케모미미 매치 배틀', desc: '같은 블록 3개를 이어 터뜨려 상대를 공격하는 실시간 대전 퍼즐. 특기와 타입이 다른 케모미미를 골라 10스테이지를 깬다', emoji: '🧩', color: 'g-pink',
      group: 'games', keywords: '매치3 3매치 퍼즐 대전 케모미미 블록 연쇄 match3 puzzle battle 애니팡 뿌요뿌요', bestKey: 'kemo_match_best', fmt: 'stage', board: false, updated: '2026-12-15' },
    { href: 'games/starguard/', name: '루의 별빛 수호자', desc: '달밤의 검사 루가 친구들의 꿈을 노리는 악몽 무리를 막아 내며 10분 동안 버티는 액션. 공격은 저절로 나가고, 레벨업마다 강화를 골라 성장한다', emoji: '🌟', color: 'g-violet',
      group: 'games', keywords: '별빛 수호자 루 늑대 케모미미 서바이벌 생존 로그라이트 액션 웨이브 보스 starguard', bestKey: 'starguard_best', bestField: 't', fmt: 'mmss', updated: '2026-12-15' },
    { href: 'games/dodge-5x5/', name: '코코의 여우불 수련', desc: '아리 선생님의 여우불 수련! 5×5 칸 위에서 굴러오는 여우 구슬, 여우불 줄기, 떨어지는 불덩이를 피해 오래 버티기. 갈수록 빨라진다', emoji: '🦊', color: 'g-sky',
      group: 'games', keywords: '5×5 회피 피하기 닷지 dodge 5x5 수련 액션 여우불 코코 아리 여우 케모미미', bestKey: 'dodge5x5_best', fmt: 'pts', updated: '2026-12-15' },
    { href: 'games/kemomimi-dungeon/', name: '케모미미 던전 탐험대', desc: '케모미미 동료를 모집하고 키워서 던전을 탐험하는 파티 RPG. 대장은 직접 싸우지 않고 전투에 난입해 지시를 내린다', emoji: '🐾', color: 'g-pink',
      group: 'games', keywords: '케모미미 던전 rpg 파티 육성 동료 모집 탐험 kemomimi dungeon', updated: '2026-12-15' },
    { href: 'games/reaction.html', name: '반응속도 테스트', desc: '초록색으로 바뀌는 순간 누르기', emoji: '⚡', color: 'g-yellow',
      group: 'games', keywords: '반사신경 클릭 속도 reaction', best: 'reaction-best', fmt: 'ms' },
    { href: 'games/number-touch.html', name: '숫자 순서 터치', desc: '1부터 25까지 순서대로 빠르게', emoji: '🔢', color: 'g-blue',
      group: 'games', keywords: '숫자 1to25 터치 집중력 number', best: 'touch-best', fmt: 'sec' },
    { href: 'games/memory.html', name: '카드 짝 맞추기', desc: '과일 카드 8쌍을 적게 뒤집어 맞히기', emoji: '🃏', color: 'g-pink',
      group: 'games', keywords: '메모리 기억력 카드 뒤집기 memory', best: 'memory-best', fmt: 'moves' },
    { href: 'games/color-eye.html', name: '다른 색 찾기', desc: '30초 동안 미묘하게 다른 칸 찾기', emoji: '🎨', color: 'g-rose',
      group: 'games', keywords: '색깔 색상 눈썰미 color', best: 'eye-best', fmt: 'level' },

    // 도구
    { href: 'tools/picker.html', name: '랜덤 뽑기', desc: '점심 메뉴, 당번, 순서 정하기', emoji: '🎲', color: 'g-orange',
      group: 'tools', keywords: '랜덤 추첨 제비뽑기 룰렛 메뉴 random' },
    { href: 'tools/lotto.html', name: '로또 번호 생성기', desc: '1~45 중 겹치지 않는 번호 6개', emoji: '🍀', color: 'g-green',
      group: 'tools', keywords: '로또 복권 행운 lotto' },
    { href: 'tools/pickup.html', name: '뽑기 확률 계산기', desc: 'n번 뽑으면 나올 확률과 필요한 횟수', emoji: '🎯', color: 'g-violet',
      group: 'tools', keywords: '가챠 픽업 확률 gacha' },
    { href: 'tools/qrcode.html', name: 'QR코드 생성기', desc: '링크나 글자를 QR코드 이미지로', emoji: '🔳', color: 'g-sky',
      group: 'tools', keywords: 'qr 큐알 qrcode' },
    { href: 'tools/encoder.html', name: '인코더 / 디코더', desc: 'URL 인코딩과 Base64 변환', emoji: '🔐', color: 'g-mint',
      group: 'tools', keywords: 'url uri base64 인코딩 디코딩 encode decode' }
  ]
};

// 영어 이름과 설명 (홈 화면을 영어로 볼 때). 새 항목을 넣으면 여기에도 한 줄
window.CATALOG_EN = {
  groups: { games: 'Games', tools: 'Tools' },
  "games/kemo-trpg/": ["Kemomimi Dice Kingdom", "A tabletop-style dice adventure told by Ari. Three stories: a quest for the Dawn Bell, a mystery at Frost Castle and a voyage with a ghost captain. Make choices, roll a twenty-sided die, and fight or talk your way to 18 endings."],
  "games/kemo-fighter/": ["Kemomimi Moonlight Tournament", "A one-on-one fighting game with just four buttons. Ten kemomimi friends, each with their own skills and super move. Win the Moon Tournament and climb the rankings in the win-streak challenge."],
  "games/kemo-town/": ["Kemomimi Town Builder", "Lay roads on an empty field and build homes, farms, workshops and shops until your friends live in a Dream City. Production chains like wheat → flour → bread, water and power, happiness and taxes, seasons and typhoons, festivals and Ari's pranks, 9 town stages, 4 scenarios and a free mode."],
  "games/kemo-escape/": ["Koko's Escape Mysteries", "Little detective Koko searches locked rooms, gathers clues, combines items and solves 36 lock, mirror, gear and scale puzzles to escape, then names the culprit, the method and the motive. 9 cases, a mysterious Mirror Fox and a true ending."],
  "games/kemo-tactics/": ["Kemomimi Star Knights", "The night the black moon ate the valley's dreams, a band of apprentice knights rises. A grid-based tactical RPG with a weapon triangle, support talks, promotions, villages and treasure chests — 16 main chapters plus 4 side stories, a classic mode where fallen friends are gone for good, and turn rewind."],
  "games/kemo-island/": ["Kemomimi Dream Island", "A sandbox adventure on the island inside Ari's dream. Chop trees and mine rocks to craft tools and furniture, freely build walls and floors to grow a village, and cross five regions — meadow, forest, snow mountain, desert and volcano — and seven dungeons of puzzles and bosses to rescue eight friends, then face Ari in the Dream Castle."],
  "games/kemo-pinball/": ["Kemomimi Pinball Festival", "Catch the ball with the flippers and aim for bumpers, slingshots, targets and orbits. Three tables — Starlight Festival, Moonlit Forest and Honeybee Garden — with a moonlight rail, a stump warp hole, a honey-pot magnet, flying bees and the starlight post, plus multiball and your friends\' requests."],
  "games/kemo-maze/": ["Ari's Daily Maze", "A new maze opens every day at midnight (KST), and everyone races the same one for today's ranking. Fox orbs take 3 seconds off. Past 7 days and practice mazes too."],
  "games/kemo-spot/": ["Toto's Spot the Difference", "Two pictures drawn by Toto: find what changed color, vanished, grew, shrank or flipped before time runs out. 6 places, 30 pictures."],
  "games/kemo-tower/": ["Bori's Tower Stack", "Drop the swinging crate from the crane right on top and stack it to the sky. Lean too far one way and it all comes crashing down. A friend moves in every 5 floors."],
  "games/kemo-golf/": ["Kongi's Mini Golf", "Pull back and tap! Bank off walls and get past sand, ponds, slopes, bouncy mushrooms and windmills into the cup. 3 courses, 18 holes."],
  "games/kemo-plane/": ["Miyu's Paper Plane", "Throw a paper plane from the hilltop and ride wind rings and puffy clouds as far as you can. Hold to pull up, let go to glide. Spend coins on wings, paper, throwing power and wind bottles."],
  "games/kemo-hide/": ["Nabi's Hide and Seek", "Lights out! Follow the giggles with your flashlight and find the friends hiding in wardrobes, beds and boxes. 15 houses."],
  "games/kemo-garden/": ["Toto's Garden", "An idle garden where flowers keep growing even while the game is closed. Water them, cross-breed neighbors for new seeds and fill a 16-flower collection."],
  "games/kemo-dosirak/": ["Momo's Lunchbox", "Rice balls, rolled omelette, octopus sausages… Rotate and fit food pieces to fill the lunchbox with no gaps. 40 boxes, faster means more stars."],
  "games/kemo-dunggap/": ["Poko's Shape-Shift Puzzle", "A leaf on the head and poof! Poko the tanuki turns into a rock, a bird or a fish to reach the flag. Cracked floors, underwater tunnels, buttons and doors across 12 levels."],
  "games/kemo-train/": ["Kongi's Railway", "Rotate track pieces to link the tunnel to the station. When the line connects, Kongi drives the train to pick up a friend. 30 levels."],
  "games/kemo-nemo/": ["Koko's Picture Logic", "Fill in cells from the row and column clues to reveal a hidden picture. Nonograms from 5×5 to 15×15, 24 pictures."],
  "games/kemo-farm/": ["Poko's Farm Diary", "Plant, water and harvest in a relaxed farming sim. 13 seasonal crops, chickens, cows and sheep, jam and cheese workshops, and orders from village friends."],
  "games/kemo-card/": ["Kemomimi Card Adventure", "A deck-building roguelike: fight with cards and climb 24 floors over 3 acts. 3 heroes, 50 cards, 19 charms and 3 bosses."],
  "games/kemo-kart/": ["Kemomimi Kart Grand Prix", "Top-down kart racing with 6 kemomimi racers. Come back with drift boosts and items, and win trophies across 2 cups and 6 tracks."],
  "games/kemo-jump/": ["Kongi's Jump Adventure", "A side-scrolling platformer: run and jump to the flag. 15 levels in 3 worlds, 3 hidden stars per level. Stomp slimes, avoid hedgehogs."],
  "games/kemo-fishing/": ["Toto's Fishing Diary", "Hold to cast, strike when the float dips, reel in without snapping the line. Fill a 28-fish guide at 4 fishing spots."],
  "games/kemo-cafe/": ["Miyu's Meow Cafe", "Read each order and serve coffee and treats on a tray. Spend your earnings on machines and decor, and beat the daily goal."],
  "games/kemo-rhythm/": ["Kemomimi Rhythm Party", "A 4-lane rhythm game: hit falling notes on the beat. All music is composed and played by code. 6 songs × 3 difficulties."],
  "games/kemo-box/": ["Bori's Box Pushing", "Bori the bear pushes boxes onto paw prints. 60 puzzles in 6 places; solve with the fewest pushes for 3 stars."],
  "games/kemo-shooter/": ["Kemomimi Shooting Star", "A vertical bullet-hell shooter: weave through star bullets and defeat the bosses. 3 heroes with different shots, 7 stages and a boss rush."],
  "games/kemo-defense/": ["Kemomimi Defense", "Tower defense with kemomimi guards. Place archers, hammers, ice and fire mages and snipers to stop the monsters."],
  "games/nyam-catch/": ["Momo's Yum Catch", "Catch falling food and dodge things that aren't food. Chain catches for combos, get chubby, and dress Momo up with coins."],
  "games/kemo-match/": ["Kemomimi Match Battle", "Real-time match-3 versus puzzle. Clear blocks to attack, charge your special move and beat 10 rivals."],
  "games/starguard/": ["Ru's Starlight Guardian", "Survive 10 minutes as Ru the wolf against waves of nightmares, picking up star gems to grow stronger."],
  "games/dodge-5x5/": ["Koko's Foxfire Training", "Koko's foxfire training with teacher Ari: dodge fox orbs, foxfire beams and falling fireballs on a 5×5 grid."],
  "games/kemomimi-dungeon/": ["Kemomimi Dungeon Party", "A party RPG: gather kemomimi companions and dive into the dungeon."],
  "games/reaction.html": ["Reaction Test", "Tap the moment it turns green. How fast are you?"],
  "games/number-touch.html": ["Number Touch", "Tap 1 to 25 in order as fast as you can."],
  "games/memory.html": ["Memory Match", "Match 8 pairs of fruit cards in as few flips as you can."],
  "games/color-eye.html": ["Odd Color Out", "Find the one tile with a slightly different color."],
  "tools/picker.html": ["Random Picker", "Pick a random winner or order from a list."],
  "tools/lotto.html": ["Lotto Numbers", "Generate random lottery numbers."],
  "tools/pickup.html": ["Gacha Odds Calculator", "Work out the chance of getting what you want within N pulls."],
  "tools/qrcode.html": ["QR Code Maker", "Turn a link or text into a QR code."],
  "tools/encoder.html": ["Encoder / Decoder", "Encode and decode URL and Base64 text."]
};
