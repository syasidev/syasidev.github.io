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
  nabi: ['nabi-survival', '좀비 생존기'],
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
  maze: ['kemo-maze', '오늘의 미로']
};

// games: [게임, 역할, 주인공?]
export const FRIENDS = [
  { id: 'miyu', name: '미유', animal: '고양이', ch: PALETTES.cat, color: '#f2c46b',
    tag: '씩씩한 리더', desc: '뭐든 먼저 해 보고 보는 밝은 고양이. 낮에는 카페를 꾸리고, 쉬는 날엔 카트를 몰거나 모험을 떠나요.',
    likes: '갓 구운 쿠키', motto: '일단 해 보자냥!',
    games: [['plane', '주인공', 1], ['shooter', '주인공', 1], ['card', '주인공', 1], ['cafe', '카페 사장', 1], ['match', '권투선수'], ['kart', '선수'], ['farm', '마을 친구'], ['def', '궁수'], ['rhythm', '가수'], ['box', '과자점 주인'], ['train', '승객']] },
  { id: 'koko', name: '코코', animal: '여우', ch: PALETTES.fox, color: '#f08a4b',
    tag: '장난꾸러기', desc: '꾀가 많고 장난을 좋아하는 여우. 지는 건 싫어해서 경주든 대결이든 반칙 직전까지 머리를 굴려요.',
    likes: '유부초밥', motto: '들켰다? 그럼 다음 장난!',
    games: [['nemo', '주인공', 1], ['dodge', '주인공', 1], ['shooter', '주인공', 1], ['match', '방해꾼'], ['kart', '선수'], ['farm', '마을 친구'], ['def', '불꽃술사'], ['rhythm', '가수'], ['cafe', '손님'], ['box', '우체국장'], ['train', '승객']] },
  { id: 'ru', name: '루', animal: '늑대', ch: PALETTES.wolf, color: '#8d96a8',
    tag: '달밤의 검사', desc: '말수가 적고 무뚝뚝해 보이지만 친구 일이라면 제일 먼저 달려오는 늑대. 보름달이 뜨면 힘이 넘쳐요.',
    likes: '달 보며 산책', motto: '…괜찮아. 내가 갈게.',
    games: [['star', '주인공', 1], ['shooter', '주인공', 1], ['card', '주인공', 1], ['match', '검사'], ['kart', '선수'], ['farm', '마을 친구'], ['def', '저격수'], ['rhythm', '가수'], ['cafe', '손님'], ['box', '도서관 사서'], ['train', '승객']] },
  { id: 'bori', name: '보리', animal: '곰', ch: PALETTES.bear, color: '#8a5a3c',
    tag: '느긋한 힘쟁이', desc: '서두르는 법이 없는 곰. 무거운 상자도 번쩍 드는 힘으로 친구들을 지켜 줘요. 낮잠이 취미.',
    likes: '꿀 바른 빵', motto: '천천히 해도 괜찮아~',
    games: [['tower', '주인공', 1], ['box', '주인공', 1], ['match', '수호대'], ['kart', '선수'], ['farm', '마을 친구'], ['def', '망치 수비대'], ['cafe', '손님'], ['shooter', '홀린 보스'], ['train', '승객']] },
  { id: 'toto', name: '토토', animal: '토끼', ch: PALETTES.rabbit, color: '#f4ede6',
    tag: '다정한 간호사', desc: '다친 친구를 그냥 지나치지 못하는 토끼. 쉬는 날엔 강가에 앉아 느긋하게 낚싯대를 드리워요.',
    likes: '당근 수프', motto: '아프면 바로 말해 줘!',
    games: [['garden', '주인공', 1], ['spot', '주인공', 1], ['fishing', '주인공', 1], ['card', '주인공', 1], ['match', '간호사'], ['kart', '선수'], ['farm', '마을 친구'], ['def', '얼음술사'], ['rhythm', '가수'], ['cafe', '손님'], ['box', '당근 밭 주인'], ['shooter', '홀린 보스'], ['train', '승객']] },
  { id: 'kongi', name: '콩이', animal: '강아지', ch: PALETTES.dog, color: '#c9925a',
    tag: '뛰어노는 막내', desc: '하루 종일 뛰어다녀도 지치지 않는 강아지. 높은 곳만 보면 일단 뛰어올라 봐요.',
    likes: '공놀이', motto: '멍! 저기까지 경주야!',
    games: [['golf', '주인공', 1], ['train', '주인공', 1], ['jump', '주인공', 1], ['kart', '선수'], ['farm', '마을 친구'], ['cafe', '손님'], ['box', '창고 주인'], ['shooter', '홀린 보스']] },
  { id: 'momo', name: '모모', animal: '햄스터', ch: PALETTES.hamster, color: '#e8b07a',
    tag: '먹보', desc: '볼 주머니에 간식을 가득 넣고 다니는 햄스터. 하늘에서 음식이 떨어지면 누구보다 빨라요.',
    likes: '해바라기씨, 그리고 전부', motto: '배고파… 아까 먹었는데도!',
    games: [['dosirak', '주인공', 1], ['nyam', '주인공', 1], ['farm', '마을 친구'], ['rhythm', '가수'], ['cafe', '손님'], ['train', '승객']] },
  { id: 'poko', name: '포코', animal: '너구리', ch: PALETTES.tanuki, color: '#9a7a5c',
    tag: '둔갑 견습생', desc: '나뭇잎 한 장으로 둔갑을 연습하는 너구리. 지금은 할머니께 물려받은 농장을 가꾸고 있어요.',
    likes: '밭에서 막 딴 옥수수', motto: '이번엔 진짜 성공이야!',
    games: [['dunggap', '주인공', 1], ['farm', '주인공', 1], ['match', '마법 견습생'], ['card', '수상한 상인'], ['rhythm', '가수'], ['cafe', '손님'], ['box', '다락방 주인'], ['shooter', '홀린 보스'], ['train', '승객']] },
  { id: 'nabi', name: '나비', animal: '고양이', ch: { animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' }, color: '#e8964a',
    tag: '홀로 걷는 생존자', desc: '좀비로 가득한 도시를 혼자 떠도는 고양이. 귀가 밝아서 보이지 않는 곳의 소리도 놓치지 않아요.',
    likes: '통조림', motto: '조용히… 귀를 기울여.',
    games: [['hide', '주인공', 1], ['nabi', '주인공', 1], ['cafe', '손님']] },
  { id: 'ari', name: '아리', animal: '구미호', ch: { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' }, color: '#c23a6a',
    tag: '천 년 묵은 라이벌', desc: '꼬리가 아홉 개인 구미호. 여우 구슬로 친구들을 홀리는 장난꾸러기. 늘 앞을 가로막지만, 사실은 같이 놀고 싶은 것 같아요.',
    likes: '여우불 구경', motto: '후훗, 아직 멀었단다.',
    games: [['maze', '주인공', 1], ['match', '최종 보스'], ['dodge', '수련 선생님'], ['shooter', '최종 보스']] }
];

// ───────── 영어 (홈에서 EN을 고르면) ─────────
const EN = {
  miyu: { name: 'Miyu', animal: 'cat', tag: 'Brave leader', desc: 'A cheerful cat who always tries things first. She runs a cafe by day and races karts or goes adventuring on her days off.', likes: 'Fresh-baked cookies', motto: "Let's just try it, meow!" },
  koko: { name: 'Koko', animal: 'fox', tag: 'Little trickster', desc: 'A clever fox who loves pranks. She hates losing, so in races and duels she schemes right up to the edge of cheating.', likes: 'Inari sushi', motto: 'Busted? Then on to the next prank!' },
  ru: { name: 'Ru', animal: 'wolf', tag: 'Moonlit swordsman', desc: 'A quiet wolf who looks gruff but is always first to run to a friend in need. Full of energy under a full moon.', likes: 'Moonlit walks', motto: "…It's fine. I'll go." },
  bori: { name: 'Bori', animal: 'bear', tag: 'Easygoing strongbear', desc: 'A bear who never hurries. Strong enough to lift heavy boxes, she protects her friends. Her hobby is napping.', likes: 'Bread with honey', motto: "It's okay to take it slow~" },
  toto: { name: 'Toto', animal: 'rabbit', tag: 'Kind nurse', desc: "A rabbit who can't walk past a hurt friend. On days off she sits by the river with her fishing rod.", likes: 'Carrot soup', motto: 'Tell me right away if it hurts!' },
  kongi: { name: 'Kongi', animal: 'dog', tag: 'Bouncy little one', desc: 'A puppy who runs around all day without getting tired. If he sees somewhere high, he jumps for it.', likes: 'Playing ball', motto: 'Woof! Race you over there!' },
  momo: { name: 'Momo', animal: 'hamster', tag: 'Big eater', desc: 'A hamster who stuffs her cheeks with snacks. When food falls from the sky, nobody is faster.', likes: 'Sunflower seeds, and everything else', motto: "I'm hungry… even though I just ate!" },
  poko: { name: 'Poko', animal: 'tanuki', tag: 'Shape-shifter in training', desc: "A tanuki practicing transformations with a single leaf. For now he looks after the farm his grandma left him.", likes: 'Corn fresh from the field', motto: 'This time it really worked!' },
  nabi: { name: 'Nabi', animal: 'cat', tag: 'Lone survivor', desc: "A cat wandering alone through a zombie-filled city. Her sharp ears catch sounds from places she can't see.", likes: 'Canned food', motto: 'Quiet… listen closely.' },
  ari: { name: 'Ari', animal: 'gumiho', tag: 'Thousand-year rival', desc: "A nine-tailed fox who charms friends with her fox orb. She's always in the way, but she seems to just want to play.", likes: 'Watching foxfire', motto: 'Hehe, you still have a long way to go.' }
};
const ROLE_EN = { '가수': 'singer', '간호사': 'nurse', '검사': 'swordsman', '과자점 주인': 'sweet shop owner', '궁수': 'archer', '권투선수': 'boxer', '다락방 주인': 'attic owner', '당근 밭 주인': 'carrot farmer', '도서관 사서': 'librarian', '마법 견습생': 'apprentice mage', '마을 친구': 'villager', '망치 수비대': 'hammer guard', '방해꾼': 'troublemaker', '별빛 수호자': 'guardian', '불꽃술사': 'fire mage', '선수': 'racer', '손님': 'customer', '수련 선생님': 'teacher', '수상한 상인': 'shady merchant', '수호대': 'guardian', '승객': 'passenger', '얼음술사': 'ice mage', '우체국장': 'postmaster', '저격수': 'sniper', '주인공': 'hero', '창고 주인': 'warehouse owner', '최종 보스': 'final boss', '카페 사장': 'cafe owner', '홀린 보스': 'charmed boss' };
const G_EN = { shooter: 'Shooting Star', card: 'Card Adventure', cafe: 'Meow Cafe', match: 'Match Battle', kart: 'Kart Grand Prix', farm: 'Farm Diary', box: 'Box Pushing', fishing: 'Fishing Diary', jump: 'Jump Adventure', nyam: 'Yum Catch', nabi: 'Zombie Survival', star: 'Starlight Guardian', dodge: 'Foxfire Training', def: 'Defense', rhythm: 'Rhythm Party', nemo: 'Picture Logic', train: 'Railway', dunggap: 'Shape-Shift Puzzle', dosirak: 'Lunchbox', maze: 'Daily Maze' };
const T = (ko, en) => (window.Syasi ? Syasi.t(ko, en) : ko);
if (window.Syasi && Syasi.lang === 'en') {
  for (const f of FRIENDS) { Object.assign(f, EN[f.id]); f.games = f.games.map(([k, r, m]) => [k, ROLE_EN[r] || r, m]); }
  for (const k in G_EN) if (G[k]) G[k][1] = G_EN[k];
  document.title = 'Friends · Kemomimi Friends';
  const q = (sel) => document.querySelector(sel);
  q('.brand-name').textContent = 'Kemomimi Friends'; q('.crumb').textContent = 'Friends';
  q('.hero-text h1').innerHTML = 'Meet the <b>friends</b>';
  q('.hero-text p').textContent = 'The 10 friends who pop up all over Kemomimi Friends games';
  q('.intro').textContent = "They all live in the Kemomimi universe. Their jobs change from game to game, but they're the same friends: cafe owner Miyu also races karts, and fishing-loving Toto sets off on card adventures. Tap a picture to say hi.";
  const chips = document.querySelectorAll('#filters .chip');
  ['All', 'Has own game', 'Appears often'].forEach((t, i) => { if (chips[i]) chips[i].textContent = t; });
  q('.note').innerHTML = "★ marks a game where that friend is the hero.<br>Party members in 'Kemomimi Dungeon Party' get random names, so even if a name matches, it's a different character.";
}

const $ = (id) => document.getElementById(id);
const DPR = Math.min(2, window.devicePixelRatio || 1);
const hop = {}; // id → 누른 시각

// ───────── 카드 ─────────
function cardHtml(f) {
  const games = f.games.map(([k, role, main]) =>
    `<a class="gl${main ? ' main' : ''}" href="../games/${G[k][0]}/">${G[k][1]} <em>${role}</em></a>`).join('');
  return `<article class="friend" style="--c:${f.color}" data-id="${f.id}">
    <div class="pic" title="${T(f.name + '에게 인사하기', 'Say hi to ' + f.name)}"><canvas width="${112 * DPR}" height="${112 * DPR}"></canvas></div>
    <h2>${f.name} <small>${f.animal}</small></h2>
    <div class="tag">${f.tag}</div>
    <p class="desc">${f.desc}</p>
    <div class="facts"><span>${T('좋아하는 것', 'Likes')} <b>${f.likes}</b></span><span>${T('말버릇', 'Catchphrase')} <b>“${f.motto}”</b></span></div>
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
