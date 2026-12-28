// 소개 페이지: 케모미미 프렌즈 친구들
import { PALETTES, drawBust, drawChibi } from '../../assets/kemo/char.js';
import { sfx } from '../../assets/kemo/sound.js';

const G = {
  shooter: ['kemo-shooter', '별똥별 탄막'],
  card: ['kemo-card', '카드 모험'],
  cafe: ['kemo-cafe', '카페 냥냥'],
  match: ['kemo-match', '매치 배틀'],
  kart: ['kemo-kart', '카트 그랑프리'],
  farm: ['kemo-farm', '농장 일기'],
  box: ['kemo-box', '상자 밀기'],
  fishing: ['kemo-fishing', '낚시 일기'],
  jump: ['kemo-jump', '점프 모험'],
  nyam: ['nyam-catch', '냠냠 캐치'],
  star: ['starguard', '별빛 수호자'],
  dodge: ['dodge-5x5', '여우불 수련'],
  def: ['kemo-defense', '디펜스'],
  rhythm: ['kemo-rhythm', '리듬 파티'],
  nemo: ['kemo-nemo', '네모 그림'],
  train: ['kemo-train', '기찻길'],
  dunggap: ['kemo-dunggap', '둔갑 퍼즐'],
  dosirak: ['kemo-dosirak', '도시락 채우기'],
  garden: ['kemo-garden', '정원'],
  hide: ['kemo-hide', '숨바꼭질'],
  plane: ['kemo-plane', '종이비행기'],
  golf: ['kemo-golf', '미니골프'],
  tower: ['kemo-tower', '탑 쌓기'],
  spot: ['kemo-spot', '다른 그림 찾기'],
  maze: ['kemo-maze', '오늘의 미로'],
  pinball: ['kemo-pinball', '핀볼 축제'],
  island: ['kemo-island', '꿈섬 개척기'],
  trpg: ['kemo-trpg', '주사위 왕국'],
  fighter: ['kemo-fighter', '달빛 격투대회'],
  tactics: ['kemo-tactics', '별의 기사단'],
  escape: ['kemo-escape', '방 탈출']
};

// games: [게임, 역할, 주인공?]
export const FRIENDS = [
  { id: 'miyu', name: '미유', animal: '고양이', ch: PALETTES.cat, color: '#f2c46b',
    tag: '씩씩한 리더', desc: '뭐든 먼저 해 보고 보는 밝은 고양이. 낮에는 카페를 꾸리고, 쉬는 날엔 카트를 몰거나 모험을 떠나요.',
    likes: '갓 구운 쿠키', motto: '일단 해 보자냥!',
    games: [['plane', '주인공', 1], ['shooter', '주인공', 1], ['card', '주인공', 1], ['cafe', '카페 사장', 1], ['match', '권투선수'], ['kart', '선수'], ['farm', '마을 친구'], ['def', '궁수'], ['rhythm', '가수'], ['box', '과자점 주인'], ['train', '승객'], ['island', '주인공', 1], ['trpg', '주인공', 1], ['fighter', '선수', 1], ['tactics', '단장', 1], ['escape', '방 주인']] },
  { id: 'koko', name: '코코', animal: '여우', ch: PALETTES.fox, color: '#f08a4b',
    tag: '장난꾸러기', desc: '꾀가 많고 장난을 좋아하는 여우. 지는 건 싫어해서 경주든 대결이든 반칙 직전까지 머리를 굴려요.',
    likes: '유부초밥', motto: '들켰다? 그럼 다음 장난!',
    games: [['nemo', '주인공', 1], ['dodge', '주인공', 1], ['shooter', '주인공', 1], ['match', '방해꾼'], ['kart', '선수'], ['farm', '마을 친구'], ['def', '불꽃술사'], ['rhythm', '가수'], ['cafe', '손님'], ['box', '우체국장'], ['train', '승객'], ['pinball', '부탁하는 친구'], ['island', '주인공', 1], ['trpg', '주인공', 1], ['fighter', '선수', 1], ['tactics', '여우 마법사'], ['escape', '방 주인']] },
  { id: 'ru', name: '루', animal: '늑대', ch: PALETTES.wolf, color: '#8d96a8',
    tag: '달밤의 검사', desc: '말수가 적고 무뚝뚝해 보이지만 친구 일이라면 제일 먼저 달려오는 늑대. 보름달이 뜨면 힘이 넘쳐요.',
    likes: '달 보며 산책', motto: '…괜찮아. 내가 갈게.',
    games: [['star', '주인공', 1], ['shooter', '주인공', 1], ['card', '주인공', 1], ['match', '검사'], ['kart', '선수'], ['farm', '마을 친구'], ['def', '저격수'], ['rhythm', '가수'], ['cafe', '손님'], ['box', '도서관 사서'], ['train', '승객'], ['pinball', '부탁하는 친구'], ['island', '주인공', 1], ['trpg', '주인공', 1], ['fighter', '선수', 1], ['tactics', '늑대 기병'], ['escape', '방 주인']] },
  { id: 'bori', name: '보리', animal: '곰', ch: PALETTES.bear, color: '#8a5a3c',
    tag: '느긋한 힘쟁이', desc: '서두르는 법이 없는 곰. 무거운 상자도 번쩍 드는 힘으로 친구들을 지켜 줘요. 낮잠이 취미.',
    likes: '꿀 바른 빵', motto: '천천히 해도 괜찮아~',
    games: [['tower', '주인공', 1], ['box', '주인공', 1], ['match', '수호대'], ['kart', '선수'], ['farm', '마을 친구'], ['def', '망치 수비대'], ['cafe', '손님'], ['shooter', '홀린 보스'], ['train', '승객'], ['pinball', '부탁하는 친구'], ['island', '주인공', 1], ['trpg', '주인공', 1], ['fighter', '선수', 1], ['tactics', '도끼 전사'], ['escape', '방 주인']] },
  { id: 'toto', name: '토토', animal: '토끼', ch: PALETTES.rabbit, color: '#f4ede6',
    tag: '다정한 간호사', desc: '다친 친구를 그냥 지나치지 못하는 토끼. 쉬는 날엔 강가에 앉아 느긋하게 낚싯대를 드리워요.',
    likes: '당근 수프', motto: '아프면 바로 말해 줘!',
    games: [['garden', '주인공', 1], ['spot', '주인공', 1], ['fishing', '주인공', 1], ['card', '주인공', 1], ['match', '간호사'], ['kart', '선수'], ['farm', '마을 친구'], ['def', '얼음술사'], ['rhythm', '가수'], ['cafe', '손님'], ['box', '당근 밭 주인'], ['shooter', '홀린 보스'], ['train', '승객'], ['pinball', '부탁하는 친구'], ['island', '주인공', 1], ['trpg', '주인공', 1], ['fighter', '선수', 1], ['tactics', '치유사'], ['escape', '방 주인']] },
  { id: 'kongi', name: '콩이', animal: '강아지', ch: PALETTES.dog, color: '#c9925a',
    tag: '뛰어노는 막내', desc: '하루 종일 뛰어다녀도 지치지 않는 강아지. 높은 곳만 보면 일단 뛰어올라 봐요.',
    likes: '공놀이', motto: '멍! 저기까지 경주야!',
    games: [['golf', '주인공', 1], ['train', '주인공', 1], ['jump', '주인공', 1], ['kart', '선수'], ['farm', '마을 친구'], ['cafe', '손님'], ['box', '창고 주인'], ['shooter', '홀린 보스'], ['pinball', '부탁하는 친구'], ['island', '주인공', 1], ['trpg', '주인공', 1], ['fighter', '선수', 1], ['tactics', '궁수'], ['escape', '주인공', 1]] },
  { id: 'momo', name: '모모', animal: '햄스터', ch: PALETTES.hamster, color: '#e8b07a',
    tag: '먹보', desc: '볼 주머니에 간식을 가득 넣고 다니는 햄스터. 하늘에서 음식이 떨어지면 누구보다 빨라요.',
    likes: '해바라기씨, 그리고 전부', motto: '배고파… 아까 먹었는데도!',
    games: [['dosirak', '주인공', 1], ['nyam', '주인공', 1], ['farm', '마을 친구'], ['rhythm', '가수'], ['cafe', '손님'], ['train', '승객'], ['shooter', '홀린 보스'], ['pinball', '부탁하는 친구'], ['island', '주인공', 1], ['trpg', '주인공', 1], ['fighter', '선수', 1], ['tactics', '도적'], ['escape', '방 주인']] },
  { id: 'poko', name: '포코', animal: '너구리', ch: PALETTES.tanuki, color: '#9a7a5c',
    tag: '둔갑 견습생', desc: '나뭇잎 한 장으로 둔갑을 연습하는 너구리. 지금은 할머니께 물려받은 농장을 가꾸고 있어요.',
    likes: '밭에서 막 딴 옥수수', motto: '이번엔 진짜 성공이야!',
    games: [['dunggap', '주인공', 1], ['farm', '주인공', 1], ['match', '마법 견습생'], ['card', '수상한 상인'], ['rhythm', '가수'], ['cafe', '손님'], ['box', '다락방 주인'], ['shooter', '홀린 보스'], ['train', '승객'], ['pinball', '부탁하는 친구'], ['island', '주인공', 1], ['trpg', '주인공', 1], ['fighter', '선수', 1], ['tactics', '춤꾼'], ['escape', '방 주인']] },
  { id: 'nabi', name: '나비', animal: '고양이', ch: { animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' }, color: '#e8964a',
    tag: '귀 밝은 술래', desc: '조용하고 귀가 아주 밝은 고양이. 불 꺼진 방에서도 작은 웃음소리 하나 놓치지 않고 숨은 친구를 찾아내요.',
    likes: '통조림, 조용한 밤', motto: '쉿… 어디서 킥킥 소리가 나.',
    games: [['hide', '주인공', 1], ['cafe', '손님'], ['shooter', '홀린 보스'], ['island', '주인공', 1], ['trpg', '주인공', 1], ['fighter', '선수', 1], ['tactics', '날개 기사'], ['escape', '방 주인']] },
  { id: 'ari', name: '아리', animal: '구미호', ch: { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' }, color: '#c23a6a',
    tag: '천 년 묵은 라이벌', desc: '꼬리가 아홉 개인 구미호. 여우 구슬로 친구들을 홀리는 장난꾸러기. 늘 앞을 가로막지만, 사실은 같이 놀고 싶은 것 같아요.',
    likes: '여우불 구경', motto: '후훗, 아직 멀었단다.',
    games: [['maze', '주인공', 1], ['match', '최종 보스'], ['dodge', '수련 선생님'], ['shooter', '최종 보스'], ['pinball', '구멍 지킴이'], ['island', '꿈섬의 주인'], ['trpg', '이야기꾼'], ['fighter', '마지막 상대', 1], ['tactics', '라이벌'], ['escape', '저택 주인']] }
];

// ───────── 다른 언어 (언어 메뉴에서 고르면) ─────────
const EN = {
  miyu: { name: 'Miyu', animal: 'cat', tag: 'Brave leader', desc: 'A cheerful cat who always tries things first. She runs a cafe by day and races karts or goes adventuring on her days off.', likes: 'Fresh-baked cookies', motto: "Let's just try it, meow!" },
  koko: { name: 'Koko', animal: 'fox', tag: 'Little trickster', desc: 'A clever fox who loves pranks. She hates losing, so in races and duels she schemes right up to the edge of cheating.', likes: 'Inari sushi', motto: 'Busted? Then on to the next prank!' },
  ru: { name: 'Ru', animal: 'wolf', tag: 'Moonlit swordsman', desc: 'A quiet wolf who looks gruff but is always first to run to a friend in need. Full of energy under a full moon.', likes: 'Moonlit walks', motto: "…It's fine. I'll go." },
  bori: { name: 'Bori', animal: 'bear', tag: 'Easygoing strongbear', desc: 'A bear who never hurries. Strong enough to lift heavy boxes, she protects her friends. Her hobby is napping.', likes: 'Bread with honey', motto: "It's okay to take it slow~" },
  toto: { name: 'Toto', animal: 'rabbit', tag: 'Kind nurse', desc: "A rabbit who can't walk past a hurt friend. On days off she sits by the river with her fishing rod.", likes: 'Carrot soup', motto: 'Tell me right away if it hurts!' },
  kongi: { name: 'Kongi', animal: 'dog', tag: 'Bouncy little one', desc: 'A puppy who runs around all day without getting tired. If he sees somewhere high, he jumps for it.', likes: 'Playing ball', motto: 'Woof! Race you over there!' },
  momo: { name: 'Momo', animal: 'hamster', tag: 'Big eater', desc: 'A hamster who stuffs her cheeks with snacks. When food falls from the sky, nobody is faster.', likes: 'Sunflower seeds, and everything else', motto: "I'm hungry… even though I just ate!" },
  poko: { name: 'Poko', animal: 'tanuki', tag: 'Shape-shifter in training', desc: "A tanuki practicing transformations with a single leaf. For now he looks after the farm his grandma left him.", likes: 'Corn fresh from the field', motto: 'This time it really worked!' },
  nabi: { name: 'Nabi', animal: 'cat', tag: 'Sharp-eared seeker', desc: "A quiet cat with very keen ears. Even in a dark room she never misses a tiny giggle, and always finds who's hiding.", likes: 'Canned food, quiet nights', motto: "Shh… someone's giggling over there." },
  ari: { name: 'Ari', animal: 'gumiho', tag: 'Thousand-year rival', desc: "A nine-tailed fox who charms friends with her fox orb. She's always in the way, but she seems to just want to play.", likes: 'Watching foxfire', motto: 'Hehe, you still have a long way to go.' }
};
const ROLE = {"방 주인": {"en": "room keeper", "ja": "部屋の主", "zh": "房间主人"}, "저택 주인": {"en": "master of the manor", "ja": "屋敷の主", "zh": "宅邸主人"}, "단장": {"en": "commander", "ja": "団長", "zh": "团长"}, "여우 마법사": {"en": "fox mage", "ja": "狐の魔法使い", "zh": "狐狸法师"}, "늑대 기병": {"en": "wolf cavalier", "ja": "狼騎兵", "zh": "狼骑兵"}, "도끼 전사": {"en": "axe fighter", "ja": "斧戦士", "zh": "斧战士"}, "치유사": {"en": "healer", "ja": "癒し手", "zh": "治疗师"}, "도적": {"en": "thief", "ja": "盗賊", "zh": "盗贼"}, "춤꾼": {"en": "dancer", "ja": "踊り子", "zh": "舞者"}, "날개 기사": {"en": "wing knight", "ja": "翼の騎士", "zh": "羽翼骑士"}, "라이벌": {"en": "rival", "ja": "ライバル", "zh": "劲敌"}, "마지막 상대": {"en": "final opponent", "ja": "最後の相手", "zh": "最终对手"}, "이야기꾼": {"en": "storyteller", "ja": "語り手", "zh": "说书人"}, "꿈섬의 주인": {"en": "owner of the dream island", "ja": "夢島の主", "zh": "梦之岛的主人"}, "부탁하는 친구": {"en": "friend with a request", "ja": "お願いする友だち", "zh": "提出请求的朋友"}, "구멍 지킴이": {"en": "hole keeper", "ja": "穴の番人", "zh": "洞口守护者"}, "가수": {"en": "singer", "ja": "歌手", "zh": "歌手"}, "간호사": {"en": "nurse", "ja": "看護師", "zh": "护士"}, "검사": {"en": "swordsman", "ja": "剣士", "zh": "剑士"}, "과자점 주인": {"en": "sweet shop owner", "ja": "お菓子屋さん", "zh": "点心店老板"}, "궁수": {"en": "archer", "ja": "弓使い", "zh": "弓箭手"}, "권투선수": {"en": "boxer", "ja": "ボクサー", "zh": "拳击手"}, "다락방 주인": {"en": "attic owner", "ja": "屋根裏部屋の主", "zh": "阁楼主人"}, "당근 밭 주인": {"en": "carrot farmer", "ja": "にんじん畑の主", "zh": "胡萝卜田主人"}, "도서관 사서": {"en": "librarian", "ja": "図書館司書", "zh": "图书管理员"}, "마법 견습생": {"en": "apprentice mage", "ja": "魔法見習い", "zh": "魔法学徒"}, "마을 친구": {"en": "villager", "ja": "村の友だち", "zh": "村里的朋友"}, "망치 수비대": {"en": "hammer guard", "ja": "ハンマー守備隊", "zh": "铁锤守卫"}, "방해꾼": {"en": "troublemaker", "ja": "おじゃま虫", "zh": "捣乱鬼"}, "별빛 수호자": {"en": "guardian", "ja": "星明かりの守護者", "zh": "星光守护者"}, "불꽃술사": {"en": "fire mage", "ja": "炎術師", "zh": "火焰术士"}, "선수": {"en": "racer", "ja": "選手", "zh": "选手"}, "손님": {"en": "customer", "ja": "お客さん", "zh": "客人"}, "수련 선생님": {"en": "teacher", "ja": "修行の先生", "zh": "修炼老师"}, "수상한 상인": {"en": "shady merchant", "ja": "あやしい商人", "zh": "可疑商人"}, "수호대": {"en": "guardian", "ja": "守護隊", "zh": "守护队"}, "승객": {"en": "passenger", "ja": "乗客", "zh": "乘客"}, "얼음술사": {"en": "ice mage", "ja": "氷術師", "zh": "冰术士"}, "우체국장": {"en": "postmaster", "ja": "郵便局長", "zh": "邮局局长"}, "저격수": {"en": "sniper", "ja": "狙撃手", "zh": "狙击手"}, "주인공": {"en": "hero", "ja": "主人公", "zh": "主角"}, "창고 주인": {"en": "warehouse owner", "ja": "倉庫の主", "zh": "仓库主人"}, "최종 보스": {"en": "final boss", "ja": "ラスボス", "zh": "最终首领"}, "카페 사장": {"en": "cafe owner", "ja": "カフェの店長", "zh": "咖啡店老板"}, "홀린 보스": {"en": "charmed boss", "ja": "操られたボス", "zh": "被迷惑的首领"}};
const G_L = {"escape": {"en": "Escape Rooms", "ja": "脱出ゲーム", "zh": "密室逃脱"}, "tactics": {"en": "Star Knights", "ja": "星の騎士団", "zh": "星之骑士团"}, "fighter": {"en": "Moonlight Tournament", "ja": "月光格闘大会", "zh": "月光格斗大会"}, "trpg": {"en": "Dice Kingdom", "ja": "サイコロ王国", "zh": "骰子王国"}, "island": {"en": "Dream Island", "ja": "夢島開拓記", "zh": "梦之岛开拓记"}, "pinball": {"en": "Pinball Festival", "ja": "ピンボール祭り", "zh": "弹珠台祭典"}, "shooter": {"en": "Shooting Star", "ja": "流れ星弾幕", "zh": "流星弹幕"}, "card": {"en": "Card Adventure", "ja": "カード冒険", "zh": "卡牌冒险"}, "cafe": {"en": "Meow Cafe", "ja": "ニャンニャンカフェ", "zh": "喵喵咖啡馆"}, "match": {"en": "Match Battle", "ja": "マッチバトル", "zh": "消除对战"}, "kart": {"en": "Kart Grand Prix", "ja": "カートグランプリ", "zh": "卡丁车大奖赛"}, "farm": {"en": "Farm Diary", "ja": "農場日記", "zh": "农场日记"}, "box": {"en": "Box Pushing", "ja": "箱押し", "zh": "推箱子"}, "fishing": {"en": "Fishing Diary", "ja": "釣り日記", "zh": "钓鱼日记"}, "jump": {"en": "Jump Adventure", "ja": "ジャンプ冒険", "zh": "跳跃冒险"}, "nyam": {"en": "Yum Catch", "ja": "もぐもぐキャッチ", "zh": "美食接接乐"}, "star": {"en": "Starlight Guardian", "ja": "星明かりの守護者", "zh": "星光守护者"}, "dodge": {"en": "Foxfire Training", "ja": "狐火修行", "zh": "狐火修炼"}, "def": {"en": "Defense", "ja": "ディフェンス", "zh": "塔防"}, "rhythm": {"en": "Rhythm Party", "ja": "リズムパーティー", "zh": "节奏派对"}, "nemo": {"en": "Picture Logic", "ja": "お絵かきロジック", "zh": "数织拼图"}, "train": {"en": "Railway", "ja": "線路パズル", "zh": "铁轨拼图"}, "dunggap": {"en": "Shape-Shift Puzzle", "ja": "化け術パズル", "zh": "变身拼图"}, "dosirak": {"en": "Lunchbox", "ja": "お弁当づめ", "zh": "便当填装"}, "maze": {"en": "Daily Maze", "ja": "今日の迷路", "zh": "今日迷宫"}, "garden": {"en": "Garden", "ja": "お庭", "zh": "花园"}, "hide": {"en": "Hide and Seek", "ja": "かくれんぼ", "zh": "捉迷藏"}, "plane": {"en": "Paper Plane", "ja": "紙飛行機", "zh": "纸飞机"}, "golf": {"en": "Mini Golf", "ja": "ミニゴルフ", "zh": "迷你高尔夫"}, "tower": {"en": "Tower Stack", "ja": "タワー積み", "zh": "叠高塔"}, "spot": {"en": "Spot the Difference", "ja": "まちがい探し", "zh": "找不同"}};
// 일본어·중국어 친구 소개 (2026-12-17)
const FR = {
  en: EN,
  ja: {
    miyu: {"name": "ミユ", "animal": "ネコ", "tag": "元気なリーダー", "desc": "なんでもまず試してみる明るいネコ。昼はカフェを切り盛りし、休みの日はカートに乗ったり冒険に出かけたりします。", "likes": "焼きたてクッキー", "motto": "とりあえずやってみるにゃ！"},
    koko: {"name": "ココ", "animal": "キツネ", "tag": "いたずらっ子", "desc": "知恵がまわっていたずら好きのキツネ。負けず嫌いで、レースでも勝負でも反則ギリギリまで頭をひねります。", "likes": "いなり寿司", "motto": "バレた？じゃあ次のいたずら！"},
    ru: {"name": "ルー", "animal": "オオカミ", "tag": "月夜の剣士", "desc": "口数が少なくぶっきらぼうに見えるけど、友だちのことなら一番に駆けつけるオオカミ。満月の夜は力があふれます。", "likes": "月を見ながらの散歩", "motto": "…大丈夫。オレが行く。"},
    bori: {"name": "ボリ", "animal": "クマ", "tag": "のんびり力持ち", "desc": "急ぐことのないクマ。重い箱もひょいと持ち上げる力で友だちを守ります。趣味は昼寝。", "likes": "はちみつパン", "motto": "ゆっくりでいいよ〜"},
    toto: {"name": "トト", "animal": "ウサギ", "tag": "やさしい看護師", "desc": "ケガをした友だちを放っておけないウサギ。休みの日は川辺でのんびり釣り糸を垂らします。", "likes": "にんじんスープ", "motto": "痛かったらすぐ言ってね！"},
    kongi: {"name": "コンイ", "animal": "イヌ", "tag": "元気な末っ子", "desc": "一日中走り回っても疲れない子イヌ。高い所を見つけると、とりあえず跳んでみます。", "likes": "ボール遊び", "motto": "ワン！あそこまで競争だ！"},
    momo: {"name": "モモ", "animal": "ハムスター", "tag": "食いしんぼう", "desc": "ほっぺ袋におやつをいっぱい詰めたハムスター。空から食べ物が降ってきたら誰より速いです。", "likes": "ひまわりの種、それと全部", "motto": "おなかすいた…さっき食べたのに！"},
    poko: {"name": "ポコ", "animal": "タヌキ", "tag": "化け術見習い", "desc": "葉っぱ一枚で化け術を練習中のタヌキ。今はおばあちゃんから受け継いだ農場を育てています。", "likes": "畑でとれたてのトウモロコシ", "motto": "今度こそ本当に成功だ！"},
    nabi: {"name": "ナビ", "animal": "ネコ", "tag": "耳のいい鬼", "desc": "静かでとても耳のいいネコ。真っ暗な部屋でも小さな笑い声ひとつ聞き逃さず、隠れた友だちを見つけ出します。", "likes": "缶詰、静かな夜", "motto": "しっ…どこかでクスクス聞こえる。"},
    ari: {"name": "アリ", "animal": "九尾の狐", "tag": "千年来のライバル", "desc": "しっぽが九本ある九尾の狐。狐の玉で友だちを化かすいたずらっ子。いつも行く手をふさぐけど、本当は一緒に遊びたいみたい。", "likes": "狐火見物", "motto": "ふふっ、まだまだね。"}
  },
  zh: {
    miyu: {"name": "美柚", "animal": "猫", "tag": "勇敢的队长", "desc": "什么都抢先尝试的开朗小猫。白天经营咖啡店，休息日就去开卡丁车或出门冒险。", "likes": "刚烤好的饼干", "motto": "先试试看喵！"},
    koko: {"name": "可可", "animal": "狐狸", "tag": "捣蛋鬼", "desc": "鬼点子多、爱恶作剧的狐狸。不服输，比赛和对决里总是绞尽脑汁，差一点就算犯规。", "likes": "豆皮寿司", "motto": "被发现了？那就下一个恶作剧！"},
    ru: {"name": "露", "animal": "狼", "tag": "月夜剑士", "desc": "话少、看起来冷冰冰，但朋友有事总是第一个赶到的狼。满月时力气满满。", "likes": "赏月散步", "motto": "……没事。我去。"},
    bori: {"name": "波莉", "animal": "熊", "tag": "慢悠悠的大力士", "desc": "从不着急的熊。能轻松举起重箱子，用力气保护朋友。爱好是午睡。", "likes": "抹蜂蜜的面包", "motto": "慢慢来也没关系~"},
    toto: {"name": "托托", "animal": "兔子", "tag": "温柔的护士", "desc": "看到受伤的朋友就没法不管的兔子。休息日会坐在河边悠闲地钓鱼。", "likes": "胡萝卜汤", "motto": "哪里痛要马上告诉我！"},
    kongi: {"name": "小豆", "animal": "小狗", "tag": "活泼的老幺", "desc": "跑一整天也不累的小狗。看到高的地方就先跳上去试试。", "likes": "玩球", "motto": "汪！比赛跑到那边！"},
    momo: {"name": "桃桃", "animal": "仓鼠", "tag": "小吃货", "desc": "颊囊里塞满零食的仓鼠。天上掉吃的时谁都没她快。", "likes": "葵花籽，还有所有东西", "motto": "好饿……明明刚吃过！"},
    poko: {"name": "波可", "animal": "狸猫", "tag": "变身见习生", "desc": "用一片叶子练习变身的狸猫。现在正打理奶奶留下的农场。", "likes": "刚从田里摘的玉米", "motto": "这次真的成功了！"},
    nabi: {"name": "纳比", "animal": "猫", "tag": "耳朵灵的鬼", "desc": "安静、耳朵特别灵的猫。在漆黑的房间里也不会漏掉一点笑声，总能找到躲起来的朋友。", "likes": "罐头、安静的夜晚", "motto": "嘘……那边有人在偷笑。"},
    ari: {"name": "阿丽", "animal": "九尾狐", "tag": "千年宿敌", "desc": "有九条尾巴的九尾狐。用狐珠迷惑朋友们的捣蛋鬼。总是挡在前面，其实好像只是想一起玩。", "likes": "看狐火", "motto": "呵呵，你还差得远呢。"}
  }
};
const PAGE = {
  en: { title: 'Friends', h1: 'Meet the <b>friends</b>', sub: 'The 10 friends who pop up all over Kemomimi Friends games', intro: "They all live in the Kemomimi universe. Their jobs change from game to game, but they're the same friends: cafe owner Miyu also races karts, and fishing-loving Toto sets off on card adventures. Tap a picture to say hi.", chips: ['All', 'Has own game', 'Appears often'], note: "★ marks a game where that friend is the hero.<br>Party members in 'Kemomimi Dungeon Party' get random names, so even if a name matches, it's a different character." },
  ja: { title: '紹介', h1: '<b>なかま</b>紹介', sub: 'ケモミミフレンズのゲームのあちこちに登場する10人の友だち', intro: 'みんなケモミミ・ユニバースに住む友だちです。ゲームごとに役割は違っても同じ友だち。カフェの店長ミユがカートレースにも出て、釣り好きのトトがカード冒険にも出かけます。絵を押すとあいさつします。', chips: ['すべて', '主人公のゲームがある友だち', 'よく出る友だち'], note: '★は、その友だちが主人公のゲームです。<br>「ケモミミ ダンジョン探検隊」の仲間の名前はランダムなので、ここの友だちと同じ名前でも別の子です。' },
  zh: { title: '介绍', h1: '认识<b>朋友们</b>', sub: '在兽耳朋友的游戏里到处登场的10位朋友', intro: '大家都住在兽耳宇宙里。每个游戏里的工作不同，但都是同一群朋友：咖啡店老板美柚也会参加卡丁车比赛，爱钓鱼的托托也会去卡牌冒险。点一下图片就会打招呼。', chips: ['全部', '有主角游戏的朋友', '经常登场的朋友'], note: '★表示该朋友担任主角的游戏。<br>《兽耳地下城探险队》的伙伴名字是随机的，即使和这里的朋友同名也是不同的角色。' }
};
const T = (ko, en, ja, zh) => (window.Syasi ? Syasi.t(ko, en, ja, zh) : ko);
const LANG = window.Syasi ? Syasi.lang : 'ko';
if (LANG !== 'ko') {
  for (const f of FRIENDS) { Object.assign(f, FR[LANG][f.id]); f.games = f.games.map(([k, r, m]) => [k, (ROLE[r] && ROLE[r][LANG]) || r, m]); }
  for (const k in G_L) if (G[k]) G[k][1] = G_L[k][LANG];
  const P = PAGE[LANG], site = T('케모미미 프렌즈', 'Kemomimi Friends');
  document.title = P.title + ' · ' + site;
  const q = (sel) => document.querySelector(sel);
  q('.brand-name').textContent = site; q('.crumb').textContent = P.title;
  q('.hero-text h1').innerHTML = P.h1;
  q('.hero-text p').textContent = P.sub;
  q('.intro').textContent = P.intro;
  const chips = document.querySelectorAll('#filters .chip');
  P.chips.forEach((t, i) => { if (chips[i]) chips[i].textContent = t; });
  q('.note').innerHTML = P.note;
}

const $ = (id) => document.getElementById(id);
const DPR = Math.min(2, window.devicePixelRatio || 1);
const hop = {}; // id → 누른 시각

// ───────── 카드 ─────────
function cardHtml(f) {
  const games = f.games.map(([k, role, main]) =>
    `<a class="gl${main ? ' main' : ''}" href="../games/${G[k][0]}/">${G[k][1]} <em>${role}</em></a>`).join('');
  return `<article class="friend" style="--c:${f.color}" data-id="${f.id}">
    <div class="pic" title="${T(f.name + '에게 인사하기', 'Say hi to ' + f.name, f.name + 'にあいさつ', '和' + f.name + '打招呼')}"><canvas width="${112 * DPR}" height="${112 * DPR}"></canvas></div>
    <h2>${f.name} <small>${f.animal}</small></h2>
    <div class="tag">${f.tag}</div>
    <p class="desc">${f.desc}</p>
    <div class="facts"><span>${T('좋아하는 것', 'Likes', '好きなもの', '喜欢')} <b>${f.likes}</b></span><span>${T('말버릇', 'Catchphrase', '口ぐせ', '口头禅')} <b>“${f.motto}”</b></span></div>
    <div class="games">${games}</div>
  </article>`;
}
$('grid').innerHTML = FRIENDS.map(cardHtml).join('');

const cards = [...document.querySelectorAll('.friend')].map((el) => ({
  el, f: FRIENDS.find((x) => x.id === el.dataset.id), cv: el.querySelector('canvas')
}));
for (const c of cards) {
  c.el.querySelector('.pic').addEventListener('click', () => { hop[c.f.id] = performance.now(); try { sfx.pop(); } catch (e) {} });
}

// 거르기
$('filters').addEventListener('click', (e) => {
  const b = e.target.closest('.chip'); if (!b) return;
  for (const x of $('filters').children) x.setAttribute('aria-pressed', String(x === b));
  const f = b.dataset.f;
  for (const c of cards) {
    const show = f === 'all' || (f === 'main' && c.f.games.some((g) => g[2])) || (f === 'many' && c.f.games.length >= 6);
    c.el.hidden = !show;
  }
});

// ───────── 위쪽 무대 ─────────
const stage = $('stage');
const sx = stage.getContext('2d');
let SW = 0, SH = 0;
const stars = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random() * 0.75, r: Math.random() * 1.4 + 0.4, p: Math.random() * 6 }));
function resize() {
  SW = stage.clientWidth; SH = SW < 560 ? 360 : 270;
  stage.style.height = SH + 'px';
  stage.width = SW * DPR; stage.height = SH * DPR;
}
window.addEventListener('resize', resize);
resize();

function nineTails(ctx, ch, x, y, size, t) {
  const s = size / 140;
  for (let k = 0; k < 9; k++) {
    const a = -1.4 + k * (2.8 / 8) + Math.sin(t * 2 + k) * 0.1;
    ctx.save(); ctx.translate(x, y - 34 * s); ctx.rotate(a);
    ctx.fillStyle = ch.hair; ctx.beginPath(); ctx.ellipse(0, -26 * s, 8 * s, 20 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2c6de'; ctx.beginPath(); ctx.ellipse(0, -42 * s, 5 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawStage(t) {
  const x = sx;
  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  x.clearRect(0, 0, SW, SH);
  const light = document.documentElement.dataset.theme === 'light';
  for (const s of stars) {
    x.globalAlpha = (0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + s.p))) * (light ? 0.5 : 1);
    x.fillStyle = light ? '#c8a8f0' : '#fff';
    x.beginPath(); x.arc(s.x * SW, s.y * SH, s.r, 0, Math.PI * 2); x.fill();
  }
  x.globalAlpha = 1;
  // 언덕
  x.fillStyle = light ? 'rgba(200,170,240,.45)' : 'rgba(255,159,192,.10)';
  x.beginPath(); x.moveTo(0, SH);
  for (let i = 0; i <= 20; i++) x.lineTo(SW * i / 20, SH - 34 + Math.sin(i * 0.9) * 6);
  x.lineTo(SW, SH); x.fill();

  const two = SW < 560;
  const rows = two ? [FRIENDS.slice(0, 5), FRIENDS.slice(5)] : [FRIENDS];
  const size = two ? Math.min(118, SW / 4.2) : Math.min(140, SW / 8.2);
  rows.forEach((row, ri) => {
    const baseY = two ? (ri === 0 ? SH - 150 : SH - 22) : SH - 22;
    const gap = SW / (row.length + (two ? 0 : 0.3));
    row.forEach((f, i) => {
      const cx = gap * (i + 0.5) + (two ? 0 : gap * 0.15) + (two && ri === 1 ? 0 : 0);
      const ph = t + i * 0.7 + ri;
      const hp = hop[f.id] ? Math.max(0, 1 - (performance.now() - hop[f.id]) / 600) : 0;
      const y = baseY - Math.abs(Math.sin(ph * 2.2)) * 4 - Math.sin(hp * Math.PI) * 26;
      const flip = cx > SW / 2;
      if (f.ch.animal === 'gumiho') nineTails(x, f.ch, cx, y, size, t);
      const ch = f.ch.animal === 'gumiho' ? { ...f.ch, animal: 'fox' } : f.ch;
      drawChibi(x, ch, cx, y, size, { t: ph, flip, arms: hp > 0 ? 'up' : (Math.sin(ph * 0.8) > 0.85 ? 'up' : 'down'), happy: true });
      x.font = `700 ${two ? 12 : 13}px Pretendard, sans-serif`;
      x.textAlign = 'center';
      x.fillStyle = light ? '#2a2140' : '#f3efff';
      x.fillText(f.name, cx, baseY + 16);
    });
  });
}

stage.addEventListener('click', (e) => {
  // 무대의 아무 친구나 누르면 그 친구가 뛰어요
  const r = stage.getBoundingClientRect();
  const px = e.clientX - r.left, py = e.clientY - r.top;
  const two = SW < 560;
  const row = two ? (py < SH - 135 ? 0 : 1) : 0;
  const list = two ? FRIENDS.slice(row * 5, row * 5 + 5) : FRIENDS;
  const i = Math.max(0, Math.min(list.length - 1, Math.floor(px / (SW / list.length))));
  hop[list[i].id] = performance.now();
  try { sfx.pop(); } catch (err) {}
});

// ───────── 카드 그림 ─────────
function drawCards(t) {
  for (const c of cards) {
    if (c.el.hidden) continue;
    const x = c.cv.getContext('2d');
    x.setTransform(DPR, 0, 0, DPR, 0, 0);
    x.clearRect(0, 0, 112, 112);
    const hp = hop[c.f.id] ? Math.max(0, 1 - (performance.now() - hop[c.f.id]) / 600) : 0;
    x.save();
    x.translate(0, -Math.sin(hp * Math.PI) * 10);
    drawBust(x, c.f.ch, 56, 62, 96, { time: t + c.f.id.length, win: hp > 0 });
    x.restore();
  }
}

let last = 0;
function frame(now) {
  const t = now / 1000;
  if (now - last > 30) { // 30fps면 충분
    last = now;
    drawStage(t);
    drawCards(t);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__friends = { FRIENDS };
