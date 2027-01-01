// 토토의 구름 탑: 구역, 친구, 이야기 (노드에서도 돌아감)

// 구역 7곳. floors = 층 수 (아래부터 차례로). 색: sky 하늘 두 색, rock 바위 세 색(윗면·몸·무늬)
export const ZONES = [
  { id: 'root', name: '뿌리 동굴', floors: 6, tip: '벽에 부딪히면 튕겨 나와요. 튕김을 이용해 보세요.',
    sky: ['#2a1d3a', '#3b2a44'], rock: ['#8a6a4a', '#5a4030', '#463022'], far: '#24182f' },
  { id: 'mush', name: '버섯 숲', floors: 7, tip: '버섯에 닿으면 높이 튀어 올라요. 버섯 위에서 누르고 있으면 멈춰요.',
    sky: ['#1f2a3f', '#2d3f4a'], rock: ['#6fae6a', '#3f6a4a', '#2f523a'], far: '#1a2a33' },
  { id: 'wind', name: '바람 절벽', floors: 7, tip: '공중에 있는 동안 바람이 토토를 밀어요. 깃발을 보고 바람 방향을 읽으세요.',
    sky: ['#2b2f5a', '#5a6a9a'], rock: ['#b0a6c8', '#6f6890', '#5a5478'], far: '#3a3f6a' },
  { id: 'ice', name: '얼음 궁전', floors: 6, tip: '얼음 위에 내리면 주르륵 미끄러져요. 벽이나 끝을 조심하세요.',
    sky: ['#1d2f4f', '#3a5a86'], rock: ['#cfeaff', '#7fb0d8', '#5f8fb8'], far: '#223a5a' },
  { id: 'cloud', name: '구름 다리', floors: 7, tip: '하얀 구름은 아래에서 뚫고 올라갈 수 있어요. 분홍 구름은 밟고 잠시 뒤 사라져요.',
    sky: ['#3a3a78', '#8a7ac0'], rock: ['#f3efff', '#c9bce8', '#a898d0'], far: '#5a4f96' },
  { id: 'star', name: '별 천문대', floors: 7, tip: '별빛 속에서는 몸이 가벼워져 더 높이, 더 멀리 날아요.',
    sky: ['#120e2a', '#2a2050'], rock: ['#9a8ad8', '#4a3f80', '#3a3068'], far: '#1a1440' },
  { id: 'moon', name: '달 꼭대기', floors: 6, tip: '아리의 장난 조심! 흐릿하게 어른거리는 발판은 가짜예요.',
    sky: ['#0c0a1e', '#2a1f4a'], rock: ['#ffe9a8', '#c9a860', '#a8884a'], far: '#1c1538' }
];
export const NF = ZONES.reduce((a, z) => a + z.floors, 0); // 46층
export function zoneOf(f) { let n = 0; for (let i = 0; i < ZONES.length; i++) { n += ZONES[i].floors; if (f < n) return i; } return ZONES.length - 1; }
export function zoneStart(z) { let n = 0; for (let i = 0; i < z; i++) n += ZONES[i].floors; return n; }

// 높이: 칸 둘 = 1m
export const M_PER_PX = 1 / 32;

// 탑에서 만나는 친구 (구역마다). 토토가 가까이 가면 한마디
export const FRIENDS = [
  { id: 'ru', zone: 0, name: '루', pal: 'wolf',
    lines: ['토토, 정말 꼭대기까지 갈 거야?', '누르고 있으면 힘이 모이고, 떼면 뛰어! 공중에서는 방향을 못 바꾸니까 잘 보고 뛰어.'] },
  { id: 'poko', zone: 0, name: '포코', pal: 'tanuki',
    lines: ['뿌리 사이에 반짝이는 게 숨어 있대.', '바위처럼 보여도 지나갈 수 있는 곳이 있을지도 몰라~'] },
  { id: 'momo', zone: 1, name: '모모', pal: 'hamster',
    lines: ['이 버섯 말랑말랑해! 먹으면 안 되는 버섯이야…', '튀어 오르기 싫으면 내려앉을 때 꾹 누르고 있어!'] },
  { id: 'kongi', zone: 2, name: '콩이', pal: 'dog',
    lines: ['으아, 귀가 날아갈 것 같아!', '작은 깃발이 휘날리는 쪽으로 바람이 불어. 바람을 타 봐!'] },
  { id: 'koko', zone: 3, name: '코코', pal: 'fox',
    lines: ['여우불로 손을 녹이는 중이야.', '얼음 위에 내리면 한참 미끄러지니까, 벽 쪽으로 뛰면 멈추기 쉬워.'] },
  { id: 'miyu', zone: 4, name: '미유', pal: 'cat',
    lines: ['구름 위에서 낮잠 자기 딱 좋아… 냥.', '분홍 구름은 금방 꺼져. 내리자마자 뛰어!'] },
  { id: 'bori', zone: 5, name: '보리', pal: 'bear',
    lines: ['천문대 망원경으로 달이 아주 가깝게 보여.', '여기는 몸이 가벼워. 살짝만 눌러도 높이 뜬다구.'] },
  { id: 'nabi', zone: 6, name: '나비', pal: 'nabi',
    lines: ['쉿… 누가 발판에 여우 장난을 쳐 놨어.', '어른거리는 발판은 밟으면 쑥 빠져. 진짜 바위만 믿어.'] }
];
// char.js PALETTES에 없는 친구 색
export const EXTRA_PALS = {
  nabi: { animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' },
  ari: { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' }
};
// 꼭대기 아리
export const ARI = { id: 'ari', name: '아리',
  lines: ['후후, 가짜 발판에 안 속았구나?', '달 당근은 혼자 먹으면 맛없어. …같이 먹을래?'] };

export const STORY = {
  intro: [
    '일 년에 한 번, 보름달이 가장 큰 밤에',
    '구름 탑 꼭대기에서 달 당근이 빛난대요.',
    '토끼귀 토토는 그 당근을 친구들과 나눠 먹고 싶어서',
    '가장 높은 곳까지 뛰어오르기로 했어요.'
  ],
  ending: [
    '드디어 탑 꼭대기! 달 당근이 환하게 빛나요.',
    '장난을 치던 아리도 사실은 같이 먹고 싶었대요.',
    '탑 곳곳에서 만난 친구들이 하나둘 올라와',
    '모두 함께 달 당근 파티를 열었답니다.'
  ]
};

// 별 조각 개수 (탑에 숨은 것)
export const STAR_COUNT = 10;
