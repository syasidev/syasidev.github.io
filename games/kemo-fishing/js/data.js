// 케모미미 낚시 일기: 물고기, 장소, 낚싯대, 미끼 표
// rar 1~5 (희귀도), str 당기는 힘 0~1, wt 무게(끌어올리기 어려움), depth [얕음~깊음 0~1], size cm, price 냥(기본 크기 기준)
// shape: basic, round, long, flat, puffer, eel, big, boot
export const FISH = [
  // 연못
  { id: 'medaka', name: '송사리', spot: 0, rar: 1, str: 0.15, wt: 0.6, depth: [0, 0.4], size: [3, 5], price: 4, shape: 'basic', c: ['#b9c8d8', '#8aa0b8'] },
  { id: 'crucian', name: '붕어', spot: 0, rar: 1, str: 0.3, wt: 0.9, depth: [0.2, 0.8], size: [12, 25], price: 8, shape: 'round', c: ['#a8a070', '#7a7048'] },
  { id: 'loach', name: '미꾸라지', spot: 0, rar: 2, str: 0.35, wt: 0.8, depth: [0.7, 1], size: [10, 18], price: 12, shape: 'eel', c: ['#8a7a5a', '#5a4a30'] },
  { id: 'catfish', name: '메기', spot: 0, rar: 2, str: 0.5, wt: 1.3, depth: [0.6, 1], size: [30, 60], price: 20, shape: 'long', c: ['#5a5a6a', '#3a3a48'] },
  { id: 'koi', name: '비단잉어', spot: 0, rar: 3, str: 0.45, wt: 1.2, depth: [0.2, 0.7], size: [40, 70], price: 45, shape: 'big', c: ['#ff8a4a', '#fff4e8'] },
  { id: 'goldkoi', name: '황금 잉어', spot: 0, rar: 4, str: 0.6, wt: 1.5, depth: [0.4, 0.9], size: [50, 80], price: 120, shape: 'big', c: ['#ffd27a', '#ffb02a'] },
  { id: 'boot', name: '낡은 장화', spot: 0, rar: 1, str: 0.05, wt: 0.7, depth: [0.8, 1], size: [24, 28], price: 1, shape: 'boot', c: ['#6a5a4a', '#4a3a2a'] },
  // 강
  { id: 'chub', name: '피라미', spot: 1, rar: 1, str: 0.25, wt: 0.6, depth: [0, 0.5], size: [8, 14], price: 8, shape: 'basic', c: ['#c8d0e0', '#ff9fc0'] },
  { id: 'ayu', name: '은어', spot: 1, rar: 2, str: 0.4, wt: 0.8, depth: [0.1, 0.5], size: [15, 25], price: 18, shape: 'long', c: ['#d8e0e8', '#ffd27a'] },
  { id: 'trout', name: '송어', spot: 1, rar: 2, str: 0.5, wt: 1.1, depth: [0.3, 0.8], size: [30, 50], price: 26, shape: 'basic', c: ['#a8b890', '#ff8a9a'] },
  { id: 'mandarin', name: '쏘가리', spot: 1, rar: 3, str: 0.65, wt: 1.2, depth: [0.5, 1], size: [25, 45], price: 50, shape: 'basic', c: ['#c8a85a', '#5a4a2a'] },
  { id: 'masu', name: '산천어', spot: 1, rar: 3, str: 0.55, wt: 1.1, depth: [0.2, 0.7], size: [25, 40], price: 48, shape: 'basic', c: ['#9ab0c8', '#6a7ab0'] },
  { id: 'salmon', name: '연어', spot: 1, rar: 3, str: 0.7, wt: 1.6, depth: [0.4, 0.9], size: [60, 90], price: 70, shape: 'big', c: ['#c0c8d8', '#ff8a6a'] },
  { id: 'sturgeon', name: '철갑상어', spot: 1, rar: 5, str: 0.85, wt: 2.2, depth: [0.8, 1], size: [120, 200], price: 300, shape: 'long', c: ['#6a7080', '#40444f'] },
  // 바다
  { id: 'mackerel', name: '고등어', spot: 2, rar: 1, str: 0.45, wt: 0.9, depth: [0.1, 0.5], size: [25, 40], price: 16, shape: 'basic', c: ['#5a8ab0', '#c8d8e8'] },
  { id: 'horse', name: '전갱이', spot: 2, rar: 1, str: 0.35, wt: 0.8, depth: [0.1, 0.6], size: [15, 30], price: 12, shape: 'basic', c: ['#a8b8c8', '#ffd27a'] },
  { id: 'puffer', name: '복어', spot: 2, rar: 2, str: 0.3, wt: 1.0, depth: [0.3, 0.8], size: [15, 30], price: 30, shape: 'puffer', c: ['#e8d890', '#8a7a4a'] },
  { id: 'flounder', name: '광어', spot: 2, rar: 3, str: 0.55, wt: 1.4, depth: [0.8, 1], size: [40, 70], price: 60, shape: 'flat', c: ['#8a7a5a', '#c8b890'] },
  { id: 'cutlass', name: '갈치', spot: 2, rar: 3, str: 0.5, wt: 1.2, depth: [0.5, 0.9], size: [60, 120], price: 55, shape: 'eel', c: ['#e8eef8', '#b8c8d8'] },
  { id: 'snapper', name: '참돔', spot: 2, rar: 3, str: 0.65, wt: 1.4, depth: [0.4, 0.9], size: [35, 70], price: 80, shape: 'round', c: ['#ff8a9a', '#ffd0d8'] },
  { id: 'tuna', name: '참치', spot: 2, rar: 5, str: 0.95, wt: 2.6, depth: [0.6, 1], size: [150, 250], price: 400, shape: 'big', c: ['#3a4a7a', '#c8d0e0'] },
  // 밤하늘 호수 (환상)
  { id: 'starfry', name: '별빛 송사리', spot: 3, rar: 2, str: 0.3, wt: 0.7, depth: [0, 0.5], size: [5, 9], price: 30, shape: 'basic', c: ['#ffe9b0', '#ffd27a'], glow: true },
  { id: 'mooncarp', name: '달빛 잉어', spot: 3, rar: 3, str: 0.55, wt: 1.3, depth: [0.3, 0.8], size: [40, 70], price: 90, shape: 'big', c: ['#e8e8ff', '#b8b8f0'], glow: true },
  { id: 'nebula', name: '성운 메기', spot: 3, rar: 3, str: 0.65, wt: 1.5, depth: [0.7, 1], size: [50, 90], price: 110, shape: 'long', c: ['#7a5ad0', '#ff9fc0'], glow: true },
  { id: 'meteor', name: '유성 물고기', spot: 3, rar: 4, str: 0.8, wt: 1.2, depth: [0, 0.6], size: [20, 40], price: 160, shape: 'basic', c: ['#ff9a6b', '#ffd27a'], glow: true },
  { id: 'aurora', name: '오로라 장어', spot: 3, rar: 4, str: 0.75, wt: 1.6, depth: [0.5, 1], size: [80, 140], price: 180, shape: 'eel', c: ['#6fdc8c', '#8fc4f0'], glow: true },
  { id: 'starpuff', name: '별사탕 복어', spot: 3, rar: 4, str: 0.5, wt: 1.2, depth: [0.3, 0.8], size: [15, 25], price: 150, shape: 'puffer', c: ['#ff9fc0', '#ffd27a'], glow: true },
  { id: 'rainbow', name: '무지개 잉어', spot: 3, rar: 5, str: 0.95, wt: 2.2, depth: [0.6, 1], size: [80, 120], price: 600, shape: 'big', c: ['#ff7bac', '#8fc4f0'], glow: true, rainbow: true }
];

export const SPOTS = [
  { name: '숲속 연못', cost: 0, sky: ['#2a2a5a', '#4a3a7a'], water: ['#2a5a6a', '#0f2a3a'], land: '#3a5a3a' },
  { name: '시냇물 강', cost: 150, sky: ['#2a3060', '#5a4a8a'], water: ['#2a6a8a', '#0f2a4a'], land: '#4a6a4a' },
  { name: '반짝 바다', cost: 500, sky: ['#1a2a5a', '#3a4a8a'], water: ['#1a4a8a', '#081a3a'], land: '#c8b890' },
  { name: '밤하늘 호수', cost: 1500, sky: ['#0c0a1e', '#2a1a4f'], water: ['#2a1a5a', '#0a0620'], land: '#3a2a5a' }
];

// 낚싯대: reel 감는 힘, tough 줄이 버티는 힘, bite 입질 알아채는 시간(초)
export const RODS = [
  { name: '나뭇가지 낚싯대', cost: 0, reel: 0.32, tough: 1.0, bite: 0.8 },
  { name: '대나무 낚싯대', cost: 120, reel: 0.42, tough: 1.2, bite: 0.9 },
  { name: '카본 낚싯대', cost: 450, reel: 0.55, tough: 1.45, bite: 1.0 },
  { name: '별빛 낚싯대', cost: 1400, reel: 0.72, tough: 1.8, bite: 1.1 }
];
// 미끼: rare 희귀한 물고기 끌어들이는 정도, speed 입질 빠르기
export const BAITS = [
  { name: '지렁이', cost: 0, rare: 1, speed: 1 },
  { name: '새우', cost: 200, rare: 1.8, speed: 1.2 },
  { name: '반짝 루어', cost: 700, rare: 3, speed: 1.4 }
];

export const RAR_NAME = ['', '흔함', '보통', '귀함', '아주 귀함', '전설'];
export const RAR_COL = ['', '#b3a8d4', '#8fc4f0', '#6fdc8c', '#ff9fc0', '#ffd27a'];
