// 케모미미 꿈섬 개척기: 화면·입력·그리기·저장
import { show, hide, bind, pauseButton, canvas, paint, load, save, loop, label, C, FONT, isTouch, clamp } from '../../../assets/kemo/ui.js';
import { drawBust, drawChibi, rr } from '../../../assets/kemo/char.js';
import { sfx, beep, noise, isMuted, setMuted } from '../../../assets/kemo/sound.js';
import * as G from './game.js';
import { T, ITEMS, OBJ_LIST, FRIENDS, HEROES, RECIPES, STATION_NAME, BLUEPRINTS, INTRO, ENDING, STORIES, TIER_N, DUNGEONS, FOES } from './data.js';
import { renderChunk, drawObj, drawPlate, drawIcon, drawTool, drawFoe, tileColor, clearSprites, SHOT_COL } from './draw.js';
import { hash } from './world.js';

const SLOT_KEY = (n) => 'kemo_island_slot' + n;
const BEST_KEY = 'kemo_island_best';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 받침에 맞춰 조사 고르기: "나무[을/를]" → "나무를"
function josa(s) {
  return String(s).replace(/(.)\[([^\]/]+)\/([^\]]+)\]/g, (m, ch, a, b) => {
    const c = ch.charCodeAt(0);
    if (c < 0xac00 || c > 0xd7a3) return ch + b;
    const jong = (c - 0xac00) % 28;
    if (a === '으로' || a === '로') return ch + (jong && jong !== 8 ? '으로' : '로');
    return ch + (jong ? a : b);
  });
}

// ───────── 상태 ─────────
let g = null, slot = 1, mode = 'title'; // title | play | menu | talk
let S = 40; // 칸 크기(px)
const chunkCache = new Map();
const st = canvas('cv', layout);
const { ctx } = st;
let camX = 0, camY = 0, shake = 0, flash = 0;
const fx = [], msgs = [];
let banner = null, fade = 0, fadeText = '';
let boltFx = [];
let lastSave = 0;

function layout(W, H) {
  const portrait = H > W;
  const ns = clamp(Math.round(Math.min(W, H) / (portrait ? 10.5 : 12.5)), 30, 64);
  if (ns !== S) { S = ns; chunkCache.clear(); clearSprites(); }
  document.body.classList.toggle('portrait', portrait);
  document.body.classList.toggle('touch', isTouch());
}

// ───────── 입력 ─────────
const keys = new Set();
const inp = { mx: 0, my: 0, useHeld: false, aim: null, mouse: null };
let stick = null; // { id, ox, oy, x, y }
addEventListener('keydown', (e) => {
  if (mode !== 'play') { if (mode === 'talk' && (e.key === ' ' || e.key === 'Enter' || e.key === 'e')) { e.preventDefault(); talkNext(); } else if (mode === 'menu' && e.key === 'Escape') closeMenu(); return; }
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === ' ' || k === 'j') { e.preventDefault(); inp.useHeld = true; doUse(); }
  else if (k === 'e' || k === 'k' || k === 'f') doAct();
  else if (k === 'q' || k === 'l') doSkill();
  else if (k === 'r') { G.cycleSkill(g); drawPad(); }
  else if (k >= '1' && k <= '8') { g.p.sel = +k - 1; drawHotbar(); }
  else if (k === 'tab' || k === 'i' || k === 'b') { e.preventDefault(); openBag('bag'); }
  else if (k === 'c') openBag('craft');
  else if (k === 'm') openMap();
  else if (k === 'escape' || k === 'p') openPause();
});
addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); keys.delete(k); if (k === ' ' || k === 'j') inp.useHeld = false; });
addEventListener('blur', () => { keys.clear(); inp.useHeld = false; stick = null; });
const cv = st.cv;
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => {
  if (mode === 'talk') { talkNext(); return; }
  if (mode !== 'play') return;
  if (e.pointerType === 'mouse') {
    inp.mouse = [e.clientX, e.clientY];
    const t = screenTile(e.clientX, e.clientY);
    if (e.button === 2) { G.interact(g, t); }
    else { inp.aimHeld = true; inp.useHeld = true; G.use(g, t); }
    return;
  }
  // 터치: 왼쪽은 조이스틱 (짧게 누르면 그 칸 누르기)
  const left = e.clientX < st.W * 0.5;
  if (left && !stick) { stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY, t0: performance.now(), moved: false }; cv.setPointerCapture(e.pointerId); return; }
  tapWorld(e.clientX, e.clientY);
});
cv.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') { inp.mouse = [e.clientX, e.clientY]; return; }
  if (stick && e.pointerId === stick.id) { stick.x = e.clientX; stick.y = e.clientY; if (Math.hypot(stick.x - stick.ox, stick.y - stick.oy) > 12) stick.moved = true; }
});
const endPtr = (e) => {
  if (e.pointerType === 'mouse') { inp.useHeld = false; inp.aimHeld = false; return; }
  if (stick && e.pointerId === stick.id) {
    if (!stick.moved && performance.now() - stick.t0 < 250) tapWorld(stick.ox, stick.oy);
    stick = null;
  }
};
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('wheel', (e) => { if (mode !== 'play') return; g.p.sel = (g.p.sel + (e.deltaY > 0 ? 1 : 7)) % 8; drawHotbar(); }, { passive: true });
function screenTile(x, y) { return [Math.floor((x - st.W / 2) / S + camX), Math.floor((y - st.H / 2) / S + camY)]; }
function tapWorld(x, y) {
  const t = screenTile(x, y);
  const A = G.curArea(g), def = OBJ_LIST[A.o(t[0], t[1])];
  const npcNear = g.map === 'world' && G.npcs(g).some((n) => Math.hypot(n.x - t[0] - 0.5, n.y - t[1] - 0.5) < 1 && Math.hypot(n.x - g.p.x, n.y - g.p.y) < 2.2);
  const s = G.held(g), it = s && ITEMS[s[0]];
  const placing = it && (it.place || it.floor != null || it.plant);
  if (npcNear || (def && (def.use || def.station) && !(placing && it.place === 'torch' && def.id === 'brazier'))) G.interact(g, t);
  else G.use(g, t);
}
function doUse() { if (mode === 'play') G.use(g, aimNow()); }
function doAct() { if (mode === 'play') G.interact(g, aimNow()); }
function doSkill() { if (mode === 'play') G.skill(g); }
function aimNow() { if (inp.mouse && !isTouch()) return screenTile(inp.mouse[0], inp.mouse[1]); return null; }
// 버튼
function holdBtn(el, down, up) {
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); el.classList.add('on'); down(); });
  const u = () => { el.classList.remove('on'); if (up) up(); };
  el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u); el.addEventListener('pointerleave', u);
}
holdBtn($('bUse'), () => { inp.useHeld = true; doUse(); }, () => { inp.useHeld = false; });
holdBtn($('bAct'), doAct);
holdBtn($('bSkill'), doSkill);
holdBtn($('bSwap'), () => { if (mode === 'play') { G.cycleSkill(g); drawPad(); } });
holdBtn($('bBag'), () => { if (mode === 'play') openBag('bag'); });
holdBtn($('bMap'), () => { if (mode === 'play') openMap(); });
$('talk').addEventListener('pointerdown', (e) => { e.preventDefault(); talkNext(); });

// ───────── 소리 ─────────
const SND = {
  swing: () => noise(0.06, { freq: 2400, vol: 0.06, filter: 'highpass' }),
  chop: () => { beep(180, 0.06, { type: 'square', to: 120, vol: 0.12 }); noise(0.05, { freq: 800, vol: 0.12 }); },
  clink: () => beep(1400, 0.05, { type: 'triangle', to: 900, vol: 0.1 }),
  pick: () => beep(880, 0.05, { type: 'triangle', to: 1320, vol: 0.08 }),
  place: () => { beep(240, 0.05, { type: 'square', vol: 0.08 }); noise(0.05, { freq: 600, vol: 0.08 }); },
  craft: () => { beep(660, 0.06, { type: 'triangle', vol: 0.12 }); beep(990, 0.1, { type: 'triangle', vol: 0.12, delay: 0.06 }); },
  door: () => beep(300, 0.08, { type: 'triangle', to: 200, vol: 0.12 }),
  dig: () => noise(0.12, { freq: 500, vol: 0.18 })
};

// ───────── 저장 ─────────
function saveNow() {
  if (!g) return;
  save(SLOT_KEY(slot), G.toSave(g));
  const best = Math.max(load(BEST_KEY, 0) || 0, G.rescuedCount(g));
  if (best > 0) save(BEST_KEY, best);
  lastSave = performance.now();
}
addEventListener('pagehide', () => { if (mode !== 'title') saveNow(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && g && mode !== 'title') saveNow(); });

// ───────── 처음 화면 ─────────
function slotInfo(n) { const s = load(SLOT_KEY(n), null); return s && s.hero ? s : null; }
function title() {
  mode = 'title'; g = null; pauseButton(false); setHud(false);
  const rows = [1, 2, 3].map((n) => {
    const s = slotInfo(n);
    if (!s) return `<li><canvas class="face" data-face=""></canvas><div class="grow"><b>저장 칸 ${n}</b><span class="sub">비어 있어요</span></div><button class="btn small primary" data-act="new" data-n="${n}">새로 시작</button></li>`;
    const fr = Object.values(s.friends || {}).filter((f) => f.rescued).length;
    return `<li><canvas class="face" data-face="${s.hero}"></canvas><div class="grow"><b>저장 칸 ${n} · ${FRIENDS[s.hero].n}</b><span class="sub">${s.day}일째 · 구한 친구 ${fr}명 · 하트 ${s.hearts} · ${Math.round((s.playT || 0) / 60)}분</span></div><button class="btn small primary" data-act="cont" data-n="${n}">이어하기</button><button class="btn small danger" data-act="del" data-n="${n}" aria-label="지우기">✕</button></li>`;
  }).join('');
  show(`<div class="title"><canvas id="tcv"></canvas><div class="series">케모미미</div><h1>꿈섬 <em>개척기</em></h1>
    <p class="lead">아리의 꿈속 섬에 떨어졌다! 나무를 베고, 집을 짓고, 던전에 갇힌 친구들을 구해 꿈에서 벗어나자.</p></div>
    <ul class="list">${rows}</ul>
    <div class="btns two" style="margin-top:12px"><button class="btn" data-act="help">조작법</button></div>`, 'narrow');
  paint($('tcv'), 300, 120, (c, w, h) => {
    const t = performance.now() / 1000;
    c.fillStyle = '#55a6d8'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f2dca2'; c.beginPath(); c.ellipse(w / 2, h + 30, 190, 90, 0, 0, 7); c.fill();
    c.fillStyle = '#7fc66c'; c.beginPath(); c.ellipse(w / 2, h + 50, 160, 85, 0, 0, 7); c.fill();
    const hs = ['bori', 'miyu', 'koko', 'toto', 'kongi'];
    hs.forEach((id, k) => drawChibi(c, FRIENDS[id].ch, 40 + k * 55, 112 - (k === 2 ? 6 : 0), 64, { t: t + k, happy: k === 2 }));
  });
  document.querySelectorAll('canvas.face').forEach((el) => paint(el, 40, 40, (c) => { if (el.dataset.face) drawBust(c, FRIENDS[el.dataset.face].ch, 20, 26, 36); else { c.fillStyle = '#3f3466'; c.beginPath(); c.arc(20, 20, 16, 0, 7); c.fill(); } }));
  bind({
    new: (b) => pickHero(+b.dataset.n),
    cont: (b) => start(+b.dataset.n, slotInfo(+b.dataset.n)),
    del: (b) => { if (confirm(`저장 칸 ${b.dataset.n}을 지울까요? 되돌릴 수 없어요.`)) { localStorage.removeItem(SLOT_KEY(+b.dataset.n)); title(); } },
    help: () => helpScreen(title)
  });
}
function helpScreen(back) {
  show(`<div class="head"><h2>조작법</h2><button class="x" data-act="back">✕</button></div><div class="help">
    <h3>휴대폰</h3><ul><li>화면 왼쪽을 끌면 걷기, 아무 칸이나 톡 누르면 그 칸을 쓰거나 살펴봐요</li><li>⚔ 손에 든 것 쓰기(베기·캐기·놓기·먹기) · ✋ 살펴보기·말 걸기 · ✨ 특기 · ⇄ 특기 바꾸기</li><li>아래 줄에서 손에 들 것을 골라요. 🎒 가방에서 만들기</li></ul>
    <h3>컴퓨터</h3><ul><li>WASD/화살표 걷기 · 마우스 왼쪽 쓰기 · 오른쪽 살펴보기</li><li>Space 쓰기 · E 살펴보기 · Q 특기 · R 특기 바꾸기 · 1~8 손에 들기 · Tab 가방 · C 만들기 · M 지도 · Esc 멈춤</li></ul>
    <h3>섬에서 살기</h3><ul><li>나무·바위를 부수면 며칠 뒤 다시 자라요. 땅에 떨어진 것은 가까이 가면 주워져요</li><li>밤(저녁 8시~새벽 5시)엔 악몽 몬스터가 많아요. 불빛 근처와 마을(제단 둘레)엔 나오지 않아요</li><li>침대에서 자면 아침이 되고 저장돼요. 쓰러지면 코인을 조금 잃고 침대에서 깨어나요</li><li>집: 벽과 문으로 방을 둘러싸고 침대·불빛(횃불·등불)·문패를 넣으면 친구가 이사 와요</li><li>지은 것과 바닥은 망치로 두드리면 되돌려져요</li></ul>
    <h3>던전</h3><ul><li>블록은 밀고 들어가면 움직여요. 누름판·화로대·레버로 철창을 열어요</li><li>블록이 막히면 멈춤 → 방 되돌리기</li></ul></div>
    <button class="btn block primary" data-act="back">알겠어요</button>`);
  bind({ back });
}
function pickHero(n) {
  const tiles = HEROES.map((id) => `<button class="tile hero" data-act="hero" data-id="${id}"><canvas data-face="${id}"></canvas><b>${FRIENDS[id].n}</b><span class="sub">${FRIENDS[id].skill.n}</span></button>`).join('');
  show(`<div class="head"><h2>누구로 시작할까요?</h2><button class="x" data-act="back">✕</button></div>
    <p class="lead">고른 친구가 주인공이에요. 다른 친구들은 섬의 던전에 갇혀 있어요. 구할 때마다 그 친구의 특기를 쓸 수 있어요.</p>
    <div class="grid heroes">${tiles}</div>`, 'wide');
  document.querySelectorAll('.hero canvas').forEach((el) => paint(el, 80, 80, (c) => drawBust(c, FRIENDS[el.dataset.face].ch, 40, 54, 70)));
  bind({
    back: title,
    hero: (b) => {
      const id = b.dataset.id, f = FRIENDS[id];
      show(`<div class="title"><canvas id="hcv"></canvas><h1>${f.n}</h1><p class="lead">「${f.motto}」</p></div>
        <div class="help"><h3>특기: ${f.skill.n}</h3><p>${f.skill.d}</p></div>
        <div class="btns two" style="margin-top:14px"><button class="btn" data-act="back">다시 고르기</button><button class="btn primary" data-act="go">이 친구로 시작</button></div>`, 'narrow');
      paint($('hcv'), 140, 140, (c) => drawChibi(c, f.ch, 70, 132, 120, { t: 1, happy: true }));
      bind({ back: () => pickHero(n), go: () => start(n, null, id) });
    }
  });
}
function start(n, data, hero) {
  slot = n;
  try { g = data ? G.fromSave(data, n) : G.newGame(hero, n); }
  catch (e) { console.error(e); alert('저장을 불러오지 못했어요.'); title(); return; }
  chunkCache.clear();
  camX = g.p.x; camY = g.p.y;
  window.__island = g;
  hide(); setHud(true); mode = 'play'; pauseButton(true, openPause);
  drawHotbar(); drawPad();
  handleEvents();
  if (data) { banner = { text: `${g.day}일째`, sub: FRIENDS[g.hero].n + '의 꿈섬', t: 2.4 }; }
  saveNow();
}
function setHud(on) { $('hud').hidden = !on; }

// ───────── 손에 든 줄과 버튼 ─────────
function drawHotbar() {
  if (!g) return;
  const hb = $('hotbar');
  if (hb.children.length !== 8) { hb.innerHTML = ''; for (let k = 0; k < 8; k++) { const b = document.createElement('button'); b.className = 'slot'; b.innerHTML = '<canvas></canvas><span class="n"></span><span class="k">' + (k + 1) + '</span>'; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (mode !== 'play') return; g.p.sel = k; drawHotbar(); }); hb.appendChild(b); } }
  [...hb.children].forEach((b, k) => {
    const s = g.p.inv[k];
    b.classList.toggle('on', k === g.p.sel);
    const sz = b.clientWidth || 40;
    paint(b.querySelector('canvas'), sz - 6, sz - 6, (c, w, h) => { if (s) drawIcon(c, s[0], w / 2, h / 2, w * 0.86); });
    b.querySelector('.n').textContent = s && s[1] > 1 ? s[1] : '';
    b.title = s ? ITEMS[s[0]].n : '';
  });
  const s = G.held(g);
  $('heldName').textContent = s ? ITEMS[s[0]].n : '';
}
let padSkill = null;
function drawPad() {
  if (!g) return;
  padSkill = g.p.skill;
  paint($('bSkill').querySelector('canvas'), 40, 40, (c) => drawBust(c, FRIENDS[g.p.skill].ch, 20, 27, 34));
  $('bSwap').hidden = G.skills(g).length < 2;
  $('bSkill').title = FRIENDS[g.p.skill].skill.n;
}
let invSig = '';
function hudTick() {
  const sig = JSON.stringify(g.p.inv) + g.p.sel;
  if (sig !== invSig) { invSig = sig; drawHotbar(); }
  const cd = g.p.skillCd[g.p.skill] || 0, max = FRIENDS[g.p.skill].skill.cd;
  $('bSkill').style.setProperty('--cd', cd > 0 ? (cd / max) : 0);
  $('bSkill').classList.toggle('ready', cd <= 0);
  if (padSkill !== g.p.skill) drawPad();
}

// ───────── 이벤트 처리 ─────────
function handleEvents() {
  const evs = g.ev.splice(0);
  for (const e of evs) {
    switch (e.type) {
      case 'say': msg(josa(e.text)); break;
      case 'story': story(e.key); break;
      case 'talk': openTalk(e.id); break;
      case 'craftMenu': openBag('craft', e.at); break;
      case 'chest': openChest(e.i); break;
      case 'sign': talk([['sys', e.text]]); break;
      case 'nameplate': openNameplate(e.i); break;
      case 'got': break;
      case 'pick': SND.pick(); floatText(g.p.x, g.p.y - 1.2, `+${e.n} ${ITEMS[e.id].n}`, '#fff'); break;
      case 'coin': if (e.n > 0) { sfx.coin(); floatText(g.p.x, g.p.y - 1.4, `+${e.n} 코인`, C.gold); } break;
      case 'hit': burst(e.x, e.y - 0.3, '#fff', 5, 3); floatText(e.x, e.y - 0.8, String(e.dmg), '#ffe0a0'); sfx.hit(); shake = Math.max(shake, 2); break;
      case 'chop': burst(e.x, e.y - 0.3, e.obj === 'rock' || e.obj === 'copper_rock' || e.obj === 'boulder' ? '#b4b0c0' : '#6ccc62', 4, 2.5); SND.chop(); shake = Math.max(shake, 1.5); break;
      case 'break': burst(e.x, e.y - 0.3, ['rock', 'copper_rock', 'boulder', 'pebble'].includes(e.obj) ? '#a8a4b8' : e.obj === 'flower' ? '#ff9fc0' : '#7fc66c', 10, 4); SND.chop(); if (['tree', 'pine', 'palm', 'boulder'].includes(e.obj)) shake = 4; break;
      case 'clink': SND.clink(); burst(e.x, e.y - 0.3, '#ffd27a', 3, 2); break;
      case 'swing': SND.swing(); break;
      case 'nope': if (performance.now() - (nopeT || 0) > 600) { nopeT = performance.now(); beep(200, 0.08, { type: 'square', vol: 0.06 }); msg('여기엔 놓을 수 없어요'); } break;
      case 'place': SND.place(); burst(e.x, e.y, '#d8c8a8', 5, 2); break;
      case 'unbuild': SND.place(); burst(e.x, e.y, '#d8c8a8', 6, 3); break;
      case 'craft': SND.craft(); break;
      case 'eat': sfx.pop(); floatText(g.p.x, g.p.y - 1.4, '♥', '#ff7b8a'); break;
      case 'door': SND.door(); break;
      case 'dig': SND.dig(); burst(e.x, e.y, '#a07a52', 6, 2.5); break;
      case 'treasure': sfx.win(); burst(e.x, e.y, C.gold, 16, 5); break;
      case 'open': sfx.up(); burst(e.x, e.y - 0.3, C.gold, 12, 4); break;
      case 'piece': case 'heart': sfx.win(); break;
      case 'bp': case 'key': sfx.up(); break;
      case 'die': burst(e.x, e.y - 0.3, '#e8e0ff', e.boss ? 40 : 12, e.boss ? 7 : 4); noise(0.2, { freq: 1200, vol: 0.15 }); if (e.boss) shake = 10; break;
      case 'hurt': sfx.hurt(); flash = 0.35; shake = 5; break;
      case 'faint': sfx.lose(); talk([['sys', `쓰러졌어요… ${g.map === 'world' ? '잠자리에서' : '던전 입구에서'} 깨어났어요.${e.lose ? ` (코인 ${e.lose}개를 잃었어요)` : ''}`]]); fade = 1; break;
      case 'sleep': fade = 1.4; fadeText = `${e.day}일째 아침`; sfx.win(); saveNow(); break;
      case 'newday': if (!fade) banner = { text: `${e.day}일째 아침`, t: 2.2 }; break;
      case 'save': if (performance.now() - lastSave > 3000) saveNow(); break;
      case 'mapChange': chunkCache.clear(); fade = 0.8; camX = g.p.x; camY = g.p.y; break;
      case 'banner': banner = { text: e.text, t: 2.6 }; break;
      case 'boss': banner = { text: FOES[e.foe].n, sub: '보스', t: 2.6, red: 1 }; shake = 6; sfx.boom(); break;
      case 'bossDown': sfx.win(); if (!e.ari) msg('보스를 물리쳤어요! 가운데의 새장을 살펴봐요'); break;
      case 'rescue': rescueStory(e.id, e.map, e.how); break;
      case 'env': flash = 0.25; sfx.hurt(); msg(e.kind === 'cold' ? '🥶 너무 추워요! 불 곁으로 가거나 털 외투를 만들어요' : e.kind === 'heat' ? '🥵 너무 더워요! 그늘(밤)을 기다리거나 밀짚모자를 만들어요' : '🔥 화산의 열기! 얼음 망토가 있어야 해요'); break;
      case 'melt': burst(e.x, e.y - 0.4, '#bfefff', 22, 4); beep(900, 0.25, { type: 'sine', to: 300, vol: 0.1 }); break;
      case 'cs': beep(e.cs ? 660 : 440, 0.12, { type: 'triangle', vol: 0.1 }); beep(e.cs ? 990 : 330, 0.12, { type: 'triangle', vol: 0.06 }); flash = 0; break;
      case 'spring': beep(300, 0.18, { type: 'sine', to: 900, vol: 0.1 }); burst(e.x, e.y, '#fff', 8, 2); break;
      case 'lavaFall': sfx.hurt(); flash = 0.4; burst(g.p.x, g.p.y, '#ff8a3a', 14, 3); break;
      case 'bolt': noise(0.2, { freq: 3000, vol: 0.15 }); shake = Math.max(shake, 4); boltFx.push({ x: e.x, y: e.y, t: 0.25 }); break;
      case 'ariPhase': sfx.boom(); shake = 8; burst(g.bossFight ? g.bossFight.e.x : g.p.x, g.bossFight ? g.bossFight.e.y : g.p.y, '#ff9fc0', 30, 6); break;
      case 'movein': sfx.win(); talk([[e.id, '와아, 내 집이다! 고마워! 앞으로 잘 부탁해!'], ['sys', `${FRIENDS[e.id].n}[이/가] 이사 왔어요! 말을 걸면 가게와 부탁을 볼 수 있어요`]]); break;
      case 'quest': sfx.up(); msg('✔ 할 일 완료! 다음: ' + josa(G.questText(g))); break;
      case 'skill': beep(520, 0.1, { type: 'triangle', to: 1040, vol: 0.12 }); if (e.id === 'bori') shake = 6; break;
      case 'skillSel': msg(`특기: ${FRIENDS[e.id].skill.n}`); break;
      case 'quake': burst(e.x, e.y, '#c8b8a0', 24, 6); break;
      case 'frost': burst(e.x, e.y, '#bfefff', 24, 5); beep(1600, 0.2, { type: 'sine', to: 800, vol: 0.1 }); break;
      case 'burn': burst(e.x, e.y - 0.3, '#ff8a3a', 14, 4); noise(0.2, { freq: 2000, vol: 0.12 }); break;
      case 'ignite': burst(e.x, e.y - 0.5, '#ffb43a', 10, 3); beep(300, 0.2, { type: 'sawtooth', to: 600, vol: 0.08 }); break;
      case 'gate': beep(200, 0.3, { type: 'square', to: 400, vol: 0.12 }); sfx.up(); break;
      case 'lever': SND.door(); break;
      case 'unlock': sfx.up(); break;
      case 'push': beep(110, 0.12, { type: 'square', vol: 0.12 }); break;
      case 'fill': noise(0.3, { freq: 300, vol: 0.2 }); burst(e.x, e.y, '#8a86a0', 10, 3); break;
      case 'appear': sfx.up(); burst(e.x, e.y, C.gold, 14, 4); break;
      case 'fall': sfx.hurt(); flash = 0.3; break;
      case 'splash': sfx.hurt(); burst(g.p.x, g.p.y, '#9ad8ff', 12, 3); break;
      case 'snip': beep(900, 0.05, { type: 'square', vol: 0.06 }); break;
      case 'thud': noise(0.25, { freq: 250, vol: 0.3 }); shake = e.big ? 8 : 4; break;
      case 'root': noise(0.15, { freq: 600, vol: 0.15 }); burst(e.x, e.y, '#5ab05a', 8, 3); break;
      case 'puff': beep(400, 0.05, { type: 'sine', to: 250, vol: 0.06 }); break;
      case 'summon': burst(e.x, e.y, '#8a6a3a', 14, 4); break;
      case 'punch': noise(0.04, { freq: 1500, vol: 0.08 }); break;
      case 'poof': burst(e.x, e.y, '#ff8a3a', 5, 2); break;
      case 'reset': msg('방의 블록이 처음 자리로 돌아갔어요'); break;
      case 'starPlaced': sfx.win(); burst(g.world.info.altar[0] + 0.5, g.world.info.altar[1], C.gold, 30, 5); break;
      case 'nothing': break;
    }
  }
}
let nopeT = 0;
function msg(t) { msgs.push({ t: josa(t), life: 3.2 }); if (msgs.length > 3) msgs.shift(); }
function floatText(x, y, t, col) { fx.push({ x, y, vx: 0, vy: -1.2, life: 1, max: 1, text: t, col }); }
function burst(x, y, col, n, sp) { for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, v = Math.random() * sp; fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: 0.4 + Math.random() * 0.4, max: 0.8, col, size: 0.05 + Math.random() * 0.07, grav: 6 }); } }

// ───────── 대화 ─────────
let talkQ = [], talkAfter = null;
function talk(lines, after) { talkQ = lines.slice(); talkAfter = after || null; mode = 'talk'; setHud(false); talkNext(true); }
function talkNext(first) {
  if (!first) { if (!talkQ.length) return; talkQ.shift(); }
  if (!talkQ.length) { $('talk').hidden = true; mode = 'play'; setHud(true); const f = talkAfter; talkAfter = null; if (f) f(); return; }
  const [who0, text] = talkQ[0];
  const who = who0 === 'hero' ? g.hero : who0;
  $('talk').hidden = false;
  const F = FRIENDS[who];
  $('talkWho').textContent = who === 'sys' ? '' : F.n;
  $('talkText').textContent = josa(text.replace('{hero}', FRIENDS[g.hero].n));
  $('talk').classList.toggle('sys', who === 'sys');
  paint($('talkFace'), 72, 72, (c) => { if (F) drawBust(c, F.ch, 36, 50, 64, { time: performance.now() / 1000 }); });
  beep(who === 'ari' ? 520 : 760, 0.04, { type: 'triangle', vol: 0.06 });
}
function story(key) {
  if (key === 'intro') talk(INTRO, () => msg('할 일: ' + G.questText(g)));
  else if (key === 'altar') talk([['sys', '꿈의 제단이에요. 둘레에 별 모양 홈이 여덟 개 파여 있어요.'], ['ari', '별조각 여덟 개를 다 모으면 내 꿈이 풀려. …그럴 수 있다면 말이지.'], ['hero', '던전에 갇힌 친구들이 별조각을 하나씩 갖고 있는 것 같아. 동쪽 바위 언덕에 동굴이 있었지?'], ['sys', '제단 둘레(마을)에는 몬스터가 나오지 않아요. 여기에 집을 지으면 좋아요!']]);
  else if (key === 'ending') talk(ENDING, () => { sfx.win(); banner = { text: '1장 끝', sub: '고마워요! 섬은 계속 꾸밀 수 있어요', t: 4 }; saveNow(); });
  else if (key === 'true_end') { const lines = STORIES.true_end; talk(lines, () => { sfx.win(); G.leaveDungeon(g); handleEvents(); drawPad(); banner = { text: '꿈섬 개척기 완결!', sub: '아리도 이제 친구예요', t: 5 }; saveNow(); }); }
  else if (STORIES[key]) {
    const after = { open_snow: ['2장 · 눈산', '숲 북쪽의 안개가 걷혔어요'], open_desert: ['3장 · 사막', '바닷가 서쪽의 안개가 걷혔어요'], open_volcano: ['4장 · 화산', '바닷가 동쪽의 안개가 걷혔어요'], rainbow: ['5장 · 구름 정원', '제단 곁에 무지개 계단이 생겼어요'], castle: ['마지막 장 · 꿈의 성', '제단 곁에 꿈의 문이 열렸어요'] }[key];
    talk(STORIES[key], () => { if (after) { sfx.win(); banner = { text: after[0], sub: after[1], t: 4 }; chunkCache.clear(); } saveNow(); });
  }
}
function rescueStory(id, where, how) {
  const f = FRIENDS[id];
  sfx.win();
  const world = where === 'world';
  talk([
    [id, world ? (how === 'ice' ? '…추, 추워! 앗, {hero}? 얼음을 녹여 준 거야?' : '푸핫! 모래가 입에 들어갔어… {hero}, 파내 줘서 고마워!') : `…여기 어디야? 아, {hero}!`],
    [id, world ? (how === 'ice' ? '아리가 나를 얼음 속에 가둬 버렸어. 꽁꽁 언 채로 꿈만 꾸고 있었지 뭐야.' : '아리가 나를 모래 속에 묻어 버렸어. 오벨리스크가 표시해 줘서 다행이야!') : '구해 줘서 고마워! 아리가 나를 이 새장에 가둬 버렸어.'],
    [id, f.motto],
    ['sys', `${f.n}[을/를] 구했어요! 별조각을 얻었어요. 이제 특기 「${f.skill.n}」[을/를] 쓸 수 있어요 (⇄ 또는 R로 바꾸기)`],
    [id, '내가 살 집이 있으면 좋겠어… 마을(꿈의 제단 둘레)에서 기다릴게!']
  ], () => { if (!world) G.leaveDungeon(g); handleEvents(); drawPad(); saveNow(); });
}

// ───────── 창: 가방 / 만들기 / 할 일 ─────────
let bagTab = 'bag', bagSel = -1, craftAt = null;
function closeMenu() { hide(); mode = 'play'; setHud(true); pauseButton(true, openPause); drawHotbar(); }
function openMenu() { mode = 'menu'; setHud(false); }
function openBag(tab = 'bag', at = null) {
  bagTab = tab; craftAt = at; openMenu(); renderBag();
}
function renderBag() {
  const tabs = `<div class="tabs"><button class="tab" data-act="tab" data-t="bag" aria-pressed="${bagTab === 'bag'}">가방</button><button class="tab" data-act="tab" data-t="craft" aria-pressed="${bagTab === 'craft'}">만들기</button><button class="tab" data-act="tab" data-t="info" aria-pressed="${bagTab === 'info'}">할 일</button></div>`;
  let body = '';
  if (bagTab === 'bag') {
    body = `<div class="inv">${g.p.inv.map((s, k) => `<button class="islot ${k < 8 ? 'hot' : ''} ${k === bagSel ? 'on' : ''}" data-act="slot" data-k="${k}"><canvas data-k="${k}"></canvas>${s && s[1] > 1 ? `<span class="n">${s[1]}</span>` : ''}</button>`).join('')}</div>`;
    const s = g.p.inv[bagSel];
    if (s) {
      const it = ITEMS[s[0]];
      const what = it.tool ? (it.tool === 'sword' ? `검 · 공격력 ${it.dmg}` : `도구 · ${TIER_N[it.tier] || ''} 등급`) : it.wear ? '가방에 있으면 입은 거예요' : it.heal ? `먹으면 하트 ${it.heal / 2}칸 회복` : it.place ? '들고 땅을 누르면 놓여요' : it.floor != null ? (it.floor === T.BRIDGE ? '들고 물을 누르면 다리가 깔려요' : '들고 땅을 누르면 바닥이 깔려요') : it.plant ? '풀밭에 심으면 이틀 뒤 나무가 돼요' : it.keep ? '꿈의 제단에 바쳐요' : '재료';
      body += `<div class="detail"><b>${it.n}</b> <span class="muted">${what}</span><div class="btns">
        ${bagSel >= 8 ? `<button class="btn small primary" data-act="hold">손에 들기</button>` : ''}
        ${it.heal ? `<button class="btn small primary" data-act="eat">먹기</button>` : ''}
        ${it.keep ? '' : `<button class="btn small" data-act="drop1">1개 버리기</button><button class="btn small" data-act="dropAll">모두 버리기</button>`}
      </div><p class="muted tiny">다른 칸을 누르면 자리를 바꿔요. 위 여덟 칸이 손에 드는 줄이에요.</p></div>`;
    } else body += `<p class="muted tiny" style="margin:10px 2px 0">칸을 눌러 고르고, 다른 칸을 누르면 자리를 바꿔요. 위 여덟 칸(테두리)이 손에 드는 줄이에요.</p>`;
  } else if (bagTab === 'craft') {
    const stn = G.stationsNear(g);
    const order = ['hand', 'bench', 'fire', 'furnace'];
    const groups = order.map((at) => {
      const list = G.recipes(g).filter((r) => r.at === at);
      if (!list.length) return '';
      const near = stn.has(at);
      return `<h3 class="cg">${STATION_NAME[at]} ${at === 'hand' ? '' : near ? '<span class="good">· 가까이 있음</span>' : '<span class="muted">· 가까이 가야 해요</span>'}</h3><ul class="list recipes">` + list.map((r) => {
        const i = RECIPES.indexOf(r), ok = G.canCraft(g, r) && near;
        const need = Object.entries(r.need).map(([id, n]) => { const have = G.count(g, id); return `<span class="${have >= n ? '' : 'bad'}"><i>${ITEMS[id].i || ''}</i>${ITEMS[id].n}<i> ${have}/${n}</i></span>`; }).join(' ');
        const five = ok && G.canCraft(g, r, 5) && ITEMS[r.out].stack > 1;
        return `<li class="${ok ? '' : 'dim'}"><canvas data-icon="${r.out}"></canvas><div class="grow"><b>${ITEMS[r.out].n}${r.n ? ' ×' + r.n : ''}</b><span class="sub">${need}</span></div>${five ? `<button class="btn small" data-act="craft" data-i="${i}" data-x="5">×5</button>` : ''}<button class="btn small ${ok ? 'primary' : ''}" data-act="craft" data-i="${i}" data-x="1" ${ok ? '' : 'disabled'}>만들기</button></li>`;
      }).join('') + '</ul>';
    }).join('');
    body = `<p class="muted tiny">작업대·모닥불·화로는 들고 땅에 놓은 뒤, 그 가까이에서 만들어요.</p>${groups}`;
  } else {
    const q = G.QUESTS[g.quest];
    const sk = G.skills(g).map((id) => `<li><canvas data-face="${id}"></canvas><div class="grow"><b>${FRIENDS[id].n} · ${FRIENDS[id].skill.n}</b><span class="sub">${FRIENDS[id].skill.d}</span></div></li>`).join('');
    const pieces = '◆'.repeat(g.p.pieces) + '◇'.repeat(4 - g.p.pieces);
    body = `<div class="quest"><span class="muted tiny">지금 할 일</span><b>${esc(josa(G.questText(g)))}</b><span class="sub">${esc(josa(q.sub(g)))}</span><p class="muted tiny">💡 ${esc(josa(q.hint))}</p></div>
      <div class="stats"><div><b>${g.day}</b><span>날</span></div><div><b>${g.p.hearts} <small>${pieces}</small></b><span>하트 · 조각</span></div><div><b>${G.rescuedCount(g)}/${Object.keys(g.friends).length}</b><span>구한 친구</span></div></div>
      <h3 class="cg">특기</h3><ul class="list">${sk}</ul>
      <div class="stats" style="margin-top:12px"><div><b>${g.stats.kills}</b><span>물리친 몬스터</span></div><div><b>${g.stats.built}</b><span>지은 것</span></div><div><b>${g.flags.stars || 0}/8</b><span>별조각</span></div></div>`;
  }
  show(`<div class="head"><h2>🎒 가방 <span class="coins">🪙 ${g.p.coins}</span></h2><button class="x" data-act="close">✕</button></div>${tabs}<div class="bagbody">${body}</div>`, 'wide');
  document.querySelectorAll('.islot canvas').forEach((el) => { const s = g.p.inv[+el.dataset.k]; paint(el, 40, 40, (c) => { if (s) drawIcon(c, s[0], 20, 20, 34); }); });
  document.querySelectorAll('canvas[data-icon]').forEach((el) => paint(el, 36, 36, (c) => drawIcon(c, el.dataset.icon, 18, 18, 30)));
  document.querySelectorAll('.bagbody canvas[data-face]').forEach((el) => paint(el, 40, 40, (c) => drawBust(c, FRIENDS[el.dataset.face].ch, 20, 27, 34)));
  bind({
    close: closeMenu,
    tab: (b) => { bagTab = b.dataset.t; bagSel = -1; renderBag(); },
    slot: (b) => { const k = +b.dataset.k; if (bagSel >= 0 && bagSel !== k) { G.swapSlots(g, bagSel, k); bagSel = -1; } else bagSel = bagSel === k ? -1 : k; renderBag(); },
    hold: () => { G.swapSlots(g, bagSel, g.p.sel); bagSel = g.p.sel; renderBag(); },
    eat: () => { G.eat(g, bagSel); handleEvents(); renderBag(); },
    drop1: () => { G.dropSlot(g, bagSel, false); renderBag(); },
    dropAll: () => { G.dropSlot(g, bagSel, true); bagSel = -1; renderBag(); },
    craft: (b) => { const r = RECIPES[+b.dataset.i]; if (G.craft(g, r, +b.dataset.x)) { handleEvents(); } renderBag(); }
  });
}

// ───────── 상자 ─────────
function openChest(i) {
  openMenu();
  const inv = g.chests.get(i);
  const render = () => {
    const cell = (s, side, k) => `<button class="islot" data-act="mv" data-side="${side}" data-k="${k}"><canvas data-s="${side}${k}"></canvas>${s && s[1] > 1 ? `<span class="n">${s[1]}</span>` : ''}</button>`;
    show(`<div class="head"><h2>📦 상자</h2><button class="x" data-act="close">✕</button></div>
      <div class="inv chest">${inv.map((s, k) => cell(s, 'c', k)).join('')}</div>
      <h3 class="cg">가방 <span class="muted tiny">누르면 옮겨져요</span></h3>
      <div class="inv">${g.p.inv.map((s, k) => cell(s, 'b', k)).join('')}</div>
      <div class="btns two" style="margin-top:10px"><button class="btn" data-act="allIn">재료 모두 넣기</button><button class="btn" data-act="allOut">모두 꺼내기</button></div>`, 'wide');
    document.querySelectorAll('.islot canvas').forEach((el) => { const side = el.dataset.s[0], k = +el.dataset.s.slice(1); const s = side === 'c' ? inv[k] : g.p.inv[k]; paint(el, 40, 40, (c) => { if (s) drawIcon(c, s[0], 20, 20, 34); }); });
  };
  const moveTo = (from, k, to) => {
    const s = from[k]; if (!s) return;
    const max = ITEMS[s[0]].stack;
    for (let j = 0; j < to.length && s[1] > 0; j++) if (to[j] && to[j][0] === s[0] && to[j][1] < max) { const a = Math.min(s[1], max - to[j][1]); to[j][1] += a; s[1] -= a; }
    for (let j = 0; j < to.length && s[1] > 0; j++) if (!to[j]) { to[j] = [s[0], s[1]]; s[1] = 0; }
    if (!s[1]) from[k] = null;
  };
  render();
  bind({
    close: closeMenu,
    mv: (b) => { const k = +b.dataset.k; if (b.dataset.side === 'c') moveTo(inv, k, g.p.inv); else moveTo(g.p.inv, k, inv); render(); },
    allIn: () => { for (let k = 8; k < G.INV_N; k++) { const s = g.p.inv[k]; if (s && !ITEMS[s[0]].tool && !ITEMS[s[0]].keep) moveTo(g.p.inv, k, inv); } render(); },
    allOut: () => { for (let k = 0; k < inv.length; k++) moveTo(inv, k, g.p.inv); render(); }
  });
}

// ───────── 친구와 이야기 ─────────
const CHAT = {
  miyu: ['오늘은 뭘 지어 볼까냥? 난 카페 같은 집이 좋아!', '밤에 등불을 켜 두면 악몽들이 못 다가와.'],
  koko: ['장난칠 거리 없나~ 아, 아리한테 장난치면 되겠다!', '여우불이면 가시덤불도 금방이야. 숲에 덤불로 막힌 보물 상자가 있다던데?'],
  ru: ['…밤에는 내가 지켜 줄게.', '구리 검은 악몽 조각이 있어야 만들 수 있어. 밤에 나오는 녀석들이 떨어뜨려.'],
  bori: ['으음… 낮잠 자기 딱 좋은 섬이야.', '큰 바위는 나한테 맡겨. 쿵! 하면 끝이야.'],
  toto: ['꽃을 심으면 마을이 훨씬 예뻐질 거야.', '도토리를 심으면 이틀 뒤에 나무가 돼. 나무가 모자라면 심어 봐!'],
  kongi: ['킁킁! 이 섬엔 묻힌 보물이 잔뜩 있어!', '삽으로 땅을 파면 진흙이 나와. 화로 만들 때 필요해!'],
  momo: ['배고파… 구운 버섯 하나만…', '모닥불에서 요리하면 훨씬 배부른 음식이 돼!'],
  poko: ['펑! …어라, 이번엔 안 변했네.', '다리는 물 위에 깔 수 있어. 얕은 바닷물에도!'],
  nabi: ['쉿, 지금 숨어 있는 중이야.', '어두운 동굴도 나한텐 잘 보여.', '피아노 설계도 있어? 밤에 조용히 치면 기분이 좋아져.'],
  ari: ['…뭐, 뭘 봐. 집은 마음에 들어. 고마워.', '꿈은 이제 안 가둘 거야. 대신 내일도 같이 놀아 줄 거지?', '여우 구슬 아홉 개! 내 특기 멋있지?', '별빛 검 설계도는 나만 팔아. 특별히 싸게 해 줄게.']
};
function openTalk(id) {
  const f = g.friends[id], F = FRIENDS[id];
  const req = G.friendRequest(g, id);
  openMenu();
  const render = (line) => {
    const reqTxt = req.done ? '오늘 부탁은 다 들어줬어요. 내일 또!' : `${ITEMS[req.item].n} ${req.n}개 (가진 것 ${G.count(g, req.item)})`;
    show(`<div class="talkhead"><canvas id="tf"></canvas><div><b>${F.n}</b><p>${esc(josa(line))}</p><span class="muted tiny">친한 정도 ${'♥'.repeat(Math.min(10, f.fr))}${'♡'.repeat(Math.max(0, 5 - f.fr))}</span></div></div>
      <div class="quest"><span class="muted tiny">오늘의 부탁</span><b>${esc(reqTxt)}</b>${!req.done ? `<button class="btn small primary" data-act="give" ${G.count(g, req.item) >= req.n ? '' : 'disabled'}>건네기</button>` : ''}</div>
      <div class="btns two" style="margin-top:10px"><button class="btn" data-act="shop">🛒 가게</button><button class="btn" data-act="chat">💬 이야기</button></div>
      <button class="btn block" data-act="close" style="margin-top:8px">닫기</button>`, 'narrow');
    paint($('tf'), 64, 64, (c) => drawBust(c, F.ch, 32, 44, 56, { time: 1 }));
  };
  render(f.home == null ? '집은 아직이야? 문패를 놓고 살펴보면 이사 갈게!' : CHAT[id][Math.floor(Math.random() * CHAT[id].length)]);
  bind({
    close: closeMenu,
    give: () => { const pay = G.fulfill(g, id); if (pay) { handleEvents(); render(`고마워! 이건 답례야. (코인 ${pay}개)${f.gift && f.fr === 3 ? ' 그리고… 이거, 하트 조각이야!' : ''}`); } },
    chat: () => render(CHAT[id][Math.floor(Math.random() * CHAT[id].length)]),
    shop: () => openShop(id)
  });
}
function openShop(id) {
  const F = FRIENDS[id];
  const render = () => {
    const list = G.shopList(g, id).map((e, k) => {
      const [what, price] = e, bp = what.startsWith('bp:');
      const name = bp ? BLUEPRINTS[what.slice(3)] : ITEMS[what].n, owned = bp && g.bps.includes(what.slice(3));
      return `<li><canvas data-icon="${bp ? '' : what}"></canvas><div class="grow"><b>${name}</b><span class="sub">${owned ? '이미 가지고 있어요' : '🪙 ' + price}</span></div><button class="btn small primary" data-act="buy" data-k="${k}" ${owned || g.p.coins < price ? 'disabled' : ''}>사기</button></li>`;
    }).join('');
    const sells = g.p.inv.map((s, k) => s && !ITEMS[s[0]].keep && !ITEMS[s[0]].tool ? `<li><canvas data-icon="${s[0]}"></canvas><div class="grow"><b>${ITEMS[s[0]].n} ×${s[1]}</b><span class="sub">하나에 🪙 ${ITEMS[s[0]].sell}</span></div><button class="btn small" data-act="sell" data-k="${k}">1개</button><button class="btn small" data-act="sellAll" data-k="${k}">모두</button></li>` : '').join('');
    show(`<div class="head"><h2>🛒 ${F.n}의 가게 <span class="coins">🪙 ${g.p.coins}</span></h2><button class="x" data-act="back">✕</button></div>
      <h3 class="cg">사기</h3><ul class="list">${list}</ul><h3 class="cg">팔기</h3><ul class="list">${sells || '<li class="muted">팔 것이 없어요</li>'}</ul>`, 'wide');
    document.querySelectorAll('canvas[data-icon]').forEach((el) => paint(el, 36, 36, (c) => { if (el.dataset.icon) drawIcon(c, el.dataset.icon, 18, 18, 30); else { c.font = `26px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('📜', 18, 19); } }));
  };
  render();
  bind({
    back: () => openTalk(id),
    buy: (b) => { if (G.buy(g, G.shopList(g, id)[+b.dataset.k])) { sfx.coin(); handleEvents(); } render(); },
    sell: (b) => { G.sell(g, +b.dataset.k, false); handleEvents(); render(); },
    sellAll: (b) => { G.sell(g, +b.dataset.k, true); handleEvents(); render(); }
  });
}
function openNameplate(i) {
  openMenu();
  const A = g.world.area, who = A.od.get(i);
  const r = G.checkRoom(g, i);
  const row = (ok, t) => `<li class="${ok ? '' : 'dim'}"><span>${ok ? '✅' : '❌'}</span><div class="grow">${t}</div></li>`;
  const checks = `<ul class="list">${row(!r.open, '벽과 문으로 둘러싸인 방')}${row(r.door, '문이 있어요')}${row(r.bed, '침대가 있어요')}${row(r.light, '불빛(횃불·등불)이 있어요')}${row(!r.open && r.size >= 6, `넓이 6칸 이상 ${r.open ? '' : `(지금 ${r.size}칸)`}`)}${r.shared ? row(false, '다른 친구의 방과 겹쳐요') : ''}</ul>`;
  const homeless = Object.entries(g.friends).filter(([id, f]) => f.rescued && f.home == null);
  const occ = who && g.friends[who] && g.friends[who].home === i ? who : null;
  show(`<div class="head"><h2>🪧 문패</h2><button class="x" data-act="close">✕</button></div>
    ${occ ? `<p class="lead"><b>${FRIENDS[occ].n}</b>의 집이에요.</p>` : homeless.length ? `<p class="lead">누가 여기 살까요?</p>` : `<p class="lead">아직 이사 올 친구가 없어요. 던전에서 친구를 구해 와요.</p>`}
    ${checks}
    ${!occ ? `<div class="btns" style="margin-top:10px">${homeless.map(([id]) => `<button class="btn primary" data-act="assign" data-id="${id}" ${r.ok ? '' : 'disabled'}>${FRIENDS[id].n} 살게 하기</button>`).join('')}</div>` : ''}
    <button class="btn block" data-act="close" style="margin-top:10px">닫기</button>`, 'narrow');
  bind({ close: closeMenu, assign: (b) => { const res = G.assignHome(g, b.dataset.id, i); closeMenu(); handleEvents(); if (!res.ok) msg('방이 조건에 맞지 않아요'); } });
}

// ───────── 지도·멈춤 ─────────
function openMap() {
  openMenu();
  const inDun = g.map !== 'world';
  show(`<div class="head"><h2>🗺️ ${inDun ? DUNGEONS[g.map].n : '꿈섬 지도'}</h2><button class="x" data-act="close">✕</button></div><canvas id="mapcv"></canvas>
    <p class="muted tiny">${inDun ? `작은 열쇠 ${g.dstate[g.map].keys}개 · 큰 열쇠 ${g.dstate[g.map].bosskey ? '있음' : '없음'}` : '⭐ 제단 · 🌀 던전 · 🏠 친구 집 · 🌈 무지개 · 🌙 꿈의 문 · ♨️ 온천 · 가 본 곳만 보여요'}</p>`, 'wide');
  const box = $('screenBox'), w = Math.min(560, box.clientWidth - 36);
  const A = G.curArea(g);
  const sc = w / A.w, h = A.h * sc;
  paint($('mapcv'), w, h, (c) => {
    c.fillStyle = '#120e24'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) {
      const i = A.i(x, y);
      if (!inDun && !g.explored[i]) continue;
      if (inDun && g.dun.room[i] >= 0 && !seenRooms.has(g.dun.room[i])) continue;
      let col = tileColor(A.tile[i], inDun ? g.dun.def.theme : null);
      const o = OBJ_LIST[A.obj[i]];
      if (o && (o.id === 'tree' || o.id === 'pine' || o.id === 'palm')) col = '#3a8a48';
      else if (o && o.k === 'built') col = '#e8c08a';
      c.fillStyle = col; c.fillRect(x * sc, y * sc, sc + 0.5, sc + 0.5);
    }
    const mark = (x, y, t) => { c.font = `${Math.max(12, sc * 4)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x * sc, y * sc); };
    if (!inDun) {
      const inf = g.world.info;
      if (g.explored[inf.altar[1] * 160 + inf.altar[0]]) mark(inf.altar[0] + 0.5, inf.altar[1], '⭐');
      for (const p of [inf.cave, inf.temple, inf.icecave, inf.pyramid, inf.forge]) if (p && g.explored[p[1] * 160 + p[0]]) mark(p[0] + 0.5, p[1], '🌀');
      for (const k of ['rainbowAt', 'gateAt']) { const i = g.flags[k]; if (i != null) mark(i % 160 + 0.5, Math.floor(i / 160), k === 'rainbowAt' ? '🌈' : '🌙'); }
      if (inf.onsen && g.explored[inf.onsen[1] * 160 + inf.onsen[0]]) mark(inf.onsen[0] + 0.5, inf.onsen[1], '♨️');
      for (const f of Object.values(g.friends)) if (f.home != null) mark(f.home % 160 + 0.5, Math.floor(f.home / 160), '🏠');
    }
    c.fillStyle = '#ff9fc0'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(g.p.x * sc, g.p.y * sc, Math.max(4, sc * 1.6), 0, 7); c.fill(); c.stroke();
  });
  bind({ close: closeMenu });
}
const seenRooms = new Set();
function openPause() {
  if (mode !== 'play') return;
  openMenu();
  const inDun = g.map !== 'world';
  show(`<div class="head"><h2>멈춤</h2><button class="x" data-act="close">✕</button></div>
    <p class="muted">${g.day}일째 ${clock()} · ${esc(josa(G.questText(g)))}</p>
    <div class="btns col">
      <button class="btn block primary" data-act="close">계속하기</button>
      <button class="btn block" data-act="map">🗺️ 지도</button>
      ${inDun ? `<button class="btn block" data-act="reset">↺ 이 방 블록 되돌리기</button>` : ''}
      <button class="btn block" data-act="help">조작법</button>
      <button class="btn block" data-act="mute">${isMuted() ? '🔇 효과음 켜기' : '🔊 효과음 끄기'}</button>
      <button class="btn block" data-act="quit">저장하고 처음 화면으로</button>
    </div>`, 'narrow');
  bind({
    close: closeMenu, map: openMap,
    reset: () => { G.resetRoom(g); handleEvents(); closeMenu(); },
    help: () => helpScreen(() => { mode = 'play'; openPause(); }),
    mute: () => { setMuted(!isMuted()); mode = 'play'; openPause(); },
    quit: () => { saveNow(); title(); }
  });
}
function clock() { const h = G.hours(g), hh = Math.floor(h), mm = Math.floor((h - hh) * 6) * 10; return `${hh < 12 ? '오전' : '오후'} ${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')}`; }

// ───────── 그리기 ─────────
function chunkCv(A, cx, cy) {
  const key = g.map + ':' + ((cy << 8) | cx);
  let e = chunkCache.get(key);
  if (!e) {
    const cvs = document.createElement('canvas');
    renderChunk(cvs, A, cx, cy, S * st.DPR, g.dun ? g.dun.def.theme : null);
    e = { cv: cvs }; chunkCache.set(key, e);
    if (chunkCache.size > 80) chunkCache.delete(chunkCache.keys().next().value);
  } else { chunkCache.delete(key); chunkCache.set(key, e); }
  return e.cv;
}
function render(t) {
  const { W, H } = st, A = G.curArea(g), p = g.p;
  st.begin();
  // 다시 그릴 조각
  for (const k of A.dirty) chunkCache.delete(g.map + ':' + k);
  A.dirty.clear();
  // 카메라
  const viewW = W / S, viewH = H / S;
  camX += (p.x - camX) * Math.min(1, 10 / 60 * 2); camY += (p.y - camY) * Math.min(1, 10 / 60 * 2);
  let cxw = clamp(camX, viewW / 2, A.w - viewW / 2), cyw = clamp(camY, viewH / 2, A.h - viewH / 2);
  if (A.w < viewW) cxw = A.w / 2; if (A.h < viewH) cyw = A.h / 2;
  let sx = 0, sy = 0;
  if (shake > 0) { sx = (Math.random() - 0.5) * shake; sy = (Math.random() - 0.5) * shake; }
  const ox = Math.round(W / 2 - cxw * S + sx), oy = Math.round(H / 2 - cyw * S + sy);
  const WX = (x) => ox + x * S, WY = (y) => oy + y * S;
  ctx.fillStyle = A.kind === 'world' ? '#2f5f9e' : '#08060f'; ctx.fillRect(0, 0, W, H);
  const x0 = Math.floor(-ox / S) - 1, y0 = Math.floor(-oy / S) - 1, x1 = Math.ceil((W - ox) / S) + 1, y1 = Math.ceil((H - oy) / S) + 1;
  // 땅
  for (let cy = Math.max(0, y0 >> 3); cy <= Math.min((A.h - 1) >> 3, y1 >> 3); cy++) for (let cx = Math.max(0, x0 >> 3); cx <= Math.min((A.w - 1) >> 3, x1 >> 3); cx++) ctx.drawImage(chunkCv(A, cx, cy), WX(cx * 8), WY(cy * 8), 8 * S, 8 * S);
  // 물결·얼음·누름판
  for (let y = Math.max(0, y0); y <= Math.min(A.h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(A.w - 1, x1); x++) {
    const tt = A.tile[A.i(x, y)];
    if ((tt === T.WATER || tt === T.DEEP || tt === T.DWATER) && hash(x, y, 5) > 0.55) {
      const ph = t * 1.4 + hash(x, y, 6) * 6.28, a = (Math.sin(ph) + 1) / 2;
      ctx.strokeStyle = `rgba(255,255,255,${0.1 + a * 0.18})`; ctx.lineWidth = Math.max(1, S * 0.04);
      ctx.beginPath(); const bx = WX(x) + S * (0.2 + hash(x, y, 7) * 0.4) + Math.sin(ph) * S * 0.05, by = WY(y) + S * (0.3 + hash(x, y, 8) * 0.4);
      ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + S * 0.12, by - S * 0.06, bx + S * 0.24, by); ctx.stroke();
    }
    if ((tt === T.LAVA || tt === T.DLAVA) && hash(x, y, 5) > 0.5) { const a = (Math.sin(t * 2 + hash(x, y, 6) * 6.28) + 1) / 2; ctx.fillStyle = `rgba(255,220,90,${0.1 + a * 0.3})`; ctx.beginPath(); ctx.ellipse(WX(x) + S * (0.3 + hash(x, y, 7) * 0.4), WY(y) + S * 0.5, S * 0.18 * (0.6 + a * 0.5), S * 0.08, 0, 0, 7); ctx.fill(); }
    if (tt === T.FOG && hash(x, y, 9) > 0.7) { const a = (Math.sin(t * 0.8 + hash(x, y, 10) * 6.28) + 1) / 2; ctx.fillStyle = `rgba(255,255,255,${0.12 + a * 0.2})`; ctx.beginPath(); ctx.arc(WX(x) + S * 0.5 + Math.sin(t * 0.3 + x) * S * 0.3, WY(y) + S * 0.5, S * (0.6 + a * 0.3), 0, 7); ctx.fill(); }
  }
  for (const [i, left] of g.ice) { const x = i % A.w, y = (i / A.w) | 0; ctx.fillStyle = left < 3 && Math.floor(t * 6) % 2 ? 'rgba(200,240,255,.55)' : 'rgba(210,245,255,.92)'; ctx.fillRect(WX(x), WY(y), S + 0.5, S + 0.5); ctx.strokeStyle = 'rgba(140,200,240,.8)'; ctx.lineWidth = 1; ctx.strokeRect(WX(x) + 2, WY(y) + 2, S - 4, S - 4); }
  if (g.dun) for (const [k] of Object.entries(g.dun.plates)) { const i = +k, x = i % A.w, y = (i / A.w) | 0; if (x >= x0 && x <= x1 && y >= y0 && y <= y1) drawPlate(ctx, WX(x), WY(y), S, A.obj[i] === G.OBJ.block.i); }
  // 묻힌 보물 반짝
  if (g.map === 'world') {
    const rev = g.reveal > 0;
    for (const k of Object.keys(g.world.info.buried)) {
      const i = +k; if (g.flags['dug' + i]) continue;
      const x = i % A.w, y = (i / A.w) | 0;
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      const d = Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y);
      if (!rev && d > 2.6) continue;
      const a = (Math.sin(t * 6 + x) + 1) / 2;
      ctx.fillStyle = `rgba(255,230,140,${(rev ? 0.5 : 0.3) + a * 0.4})`;
      star(WX(x) + S / 2, WY(y) + S / 2, S * (0.12 + a * 0.08));
    }
  }
  // 칸 고르기 표시
  if (mode === 'play' && !g.over) {
    const aim = aimNow();
    const [tx, ty] = G.targetTile(g, aim);
    const s = G.held(g), it = s && ITEMS[s[0]];
    const placing = it && (it.place || it.floor != null || it.plant);
    if (placing) {
      const ok = G.canPlace(g, it, tx, ty);
      ctx.globalAlpha = 0.55;
      if (ok && it.place) drawObj(ctx, it.place, WX(tx), WY(ty), S, { dpr: st.DPR, t, nocache: 1 });
      else if (ok) { ctx.fillStyle = tileColor(it.floor); ctx.fillRect(WX(tx), WY(ty), S, S); }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = ok ? 'rgba(140,255,170,.9)' : 'rgba(255,120,130,.9)';
    } else ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.lineWidth = 2; ctx.setLineDash([S * 0.15, S * 0.1]); ctx.strokeRect(WX(tx) + 2, WY(ty) + 2, S - 4, S - 4); ctx.setLineDash([]);
  }
  // 물건 + 캐릭터 (아래쪽이 앞)
  const lights = [];
  const ents = [];
  for (const e of g.ents) ents.push({ y: e.y, f: () => drawFoeAt(e, WX, WY, t) });
  for (const d of g.drops) ents.push({ y: d.y - 0.01, f: () => drawDrop(d, WX, WY, t) });
  if (g.map === 'world') for (const n of G.npcs(g)) ents.push({ y: n.y, f: () => drawChibi(ctx, FRIENDS[n.id].ch, WX(n.x), WY(n.y) + S * 0.1, S * 1.35, { t: t + n.id.length, walk: n.walk, flip: n.fx < 0, happy: true }) });
  ents.push({ y: p.y, f: () => drawPlayer(WX, WY, t) });
  ents.sort((a, b) => a.y - b.y);
  let ei = 0;
  const spikesUp = (g.t % 2.4) < 1.2;
  for (let y = Math.max(0, y0); y <= Math.min(A.h - 1, y1 + 2); y++) {
    for (let x = Math.max(0, x0); x <= Math.min(A.w - 1, x1); x++) {
      const i = A.i(x, y), o = OBJ_LIST[A.obj[i]];
      if (!o) continue;
      const opt = { dpr: st.DPR, t, v: Math.floor(hash(x, y, 3) * 5) };
      if (o.id === 'door') opt.open = !!A.od.get(i);
      if (o.id === 'wchest') opt.open = !!A.od.get(i);
      if (o.id === 'dchest') opt.open = g.dstate[g.map].chests.includes(i);
      if (o.id === 'brazier') opt.lit = !!A.od.get(i);
      if (o.id === 'lever') opt.on = !!A.od.get(i);
      if (o.id === 'spike') opt.up = spikesUp;
      if (o.id === 'altar') opt.stars = g.flags.stars || 0;
      if (o.id === 'cage') opt.friend = G.slotFriend(g, DUNGEONS[g.map].friendSlot);
      if (o.id === 'frozen') opt.friend = G.slotFriend(g, 2);
      if (o.id === 'crystal') opt.cs = g.dstate[g.map] ? g.dstate[g.map].cs : 0;
      if (o.id === 'jet') { opt.on = G.jetOn(g, i, A.w); opt.warn = !opt.on && G.jetOn({ t: g.t + 0.5 }, i, A.w); if (opt.on) lights.push([x + 0.5, y + 0.5, 2.2]); }
      if (o.id === 'spring' && g.dun) opt.dir = g.dun.springs[i];
      if (o.id === 'turret' && g.dun) opt.dir = g.dun.turrets[i];
      const hp = g.objHp.get(i);
      if (hp) { ctx.save(); ctx.translate(WX(x) + S / 2, WY(y) + S); ctx.rotate(Math.sin(t * 40) * 0.03 * hp.t); ctx.translate(-WX(x) - S / 2, -WY(y) - S); }
      drawObj(ctx, o.id, WX(x), WY(y), S, opt);
      if (hp) ctx.restore();
      if (o.light && (o.id !== 'brazier' || opt.lit)) lights.push([x + 0.5, y + 0.4, o.light]);
    }
    while (ei < ents.length && ents[ei].y < y + 1) { ents[ei].f(); ei++; }
  }
  while (ei < ents.length) { ents[ei].f(); ei++; }
  // 탄과 위험 구역
  for (const z of g.zones) {
    if (z.ring) { ctx.strokeStyle = 'rgba(255,120,120,.85)'; ctx.lineWidth = S * 0.25; ctx.beginPath(); ctx.arc(WX(z.x), WY(z.y), z.r * S, 0, 7); ctx.stroke(); }
    else if (z.rect) { const k = Math.min(1, z.t / z.delay); const [a, b, c2, d2] = z.rect; ctx.fillStyle = z.hit ? 'rgba(255,250,160,.9)' : `rgba(255,230,90,${0.12 + k * 0.3})`; ctx.fillRect(WX(a), WY(b), (c2 - a) * S, (d2 - b) * S); }
    else if (z.kind && z.kind !== 'root') { const k = Math.min(1, z.t / z.delay); const col = { icicle: '160,220,255', meteor: '255,120,40', sand: '220,170,90', shadow: '40,30,70', foxrain: '255,159,192' }[z.kind] || '255,90,90'; ctx.fillStyle = z.hit ? `rgba(${col},.85)` : `rgba(${col},${0.18 + k * 0.32})`; ctx.beginPath(); ctx.arc(WX(z.x), WY(z.y), z.r * S * (z.hit ? 1 : k), 0, 7); ctx.fill(); if (!z.hit && z.kind !== 'shadow') { ctx.strokeStyle = `rgba(${col},.9)`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(WX(z.x), WY(z.y), z.r * S, 0, 7); ctx.stroke(); const fy = (1 - k) * S * 4; if (z.kind === 'icicle' || z.kind === 'meteor' || z.kind === 'foxrain') { ctx.fillStyle = `rgb(${col})`; ctx.beginPath(); ctx.arc(WX(z.x), WY(z.y) - fy, S * 0.25, 0, 7); ctx.fill(); } } }
    else { const k = Math.min(1, z.t / z.delay); ctx.fillStyle = z.hit ? 'rgba(90,176,90,.8)' : `rgba(255,90,90,${0.15 + k * 0.3})`; ctx.beginPath(); ctx.arc(WX(z.x), WY(z.y), z.r * S * (z.hit ? 1 : k), 0, 7); ctx.fill(); if (z.hit) { ctx.fillStyle = '#3a8a3a'; for (let j = 0; j < 5; j++) { const a = j / 5 * 6.28; ctx.beginPath(); ctx.moveTo(WX(z.x) + Math.cos(a) * S * 0.4, WY(z.y) + Math.sin(a) * S * 0.2); ctx.lineTo(WX(z.x) + Math.cos(a) * S * 0.2, WY(z.y) - S * 0.9); ctx.lineTo(WX(z.x) + Math.cos(a + 0.4) * S * 0.3, WY(z.y)); ctx.fill(); } } }
  }
  for (const s of g.shots) {
    ctx.fillStyle = SHOT_COL[s.kind] || '#fff';
    ctx.beginPath(); ctx.arc(WX(s.x), WY(s.y) - S * 0.3, s.r * S, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(WX(s.x) - s.r * S * 0.3, WY(s.y) - S * 0.3 - s.r * S * 0.3, s.r * S * 0.35, 0, 7); ctx.fill();
    if (s.kind === 'fire' || s.kind === 'fireorb' || s.kind === 'ember' || s.kind === 'foxfire') lights.push([s.x, s.y, 2]);
  }
  for (const b of boltFx) { ctx.strokeStyle = `rgba(255,255,200,${b.t * 4})`; ctx.lineWidth = S * 0.12; ctx.beginPath(); let yy = WY(b.y) - S * 6; ctx.moveTo(WX(b.x), yy); while (yy < WY(b.y)) { yy += S * 0.8; ctx.lineTo(WX(b.x) + (Math.random() - 0.5) * S * 0.8, yy); } ctx.stroke(); b.t -= 1 / 60; }
  boltFx = boltFx.filter((b) => b.t > 0);
  // 지역 분위기: 눈·불티
  if (g.map === 'world') {
    const rg = g.world.region[A.i(Math.floor(p.x), Math.floor(p.y))];
    if (rg === 5 || rg === 7) for (let k = 0; k < 40; k++) {
      const hx = hash(k, 1, 31), hy = hash(k, 2, 32), sp = 0.3 + hash(k, 3, 33) * 0.4;
      const yy = ((hy + t * sp * (rg === 5 ? 0.12 : -0.08)) % 1 + 1) % 1, xx = ((hx + Math.sin(t * 0.7 + k) * 0.01 + (rg === 5 ? t * 0.01 : 0)) % 1 + 1) % 1;
      ctx.fillStyle = rg === 5 ? 'rgba(255,255,255,.8)' : `rgba(255,${120 + k * 3},40,.75)`;
      ctx.beginPath(); ctx.arc(xx * W, yy * H, rg === 5 ? 2 + hash(k, 4, 34) * 2 : 1.5, 0, 7); ctx.fill();
    }
    if (g.climate === 'heat') { ctx.fillStyle = 'rgba(255,170,60,.08)'; ctx.fillRect(0, 0, W, H); }
    if (g.climate === 'cold') { ctx.fillStyle = 'rgba(160,200,255,.1)'; ctx.fillRect(0, 0, W, H); }
    if (g.climate === 'lava') { ctx.fillStyle = 'rgba(255,80,40,.08)'; ctx.fillRect(0, 0, W, H); }
  }
  // 반짝이·글자
  for (const f of fx) {
    const a = Math.max(0, f.life / f.max);
    if (f.text) label(ctx, f.text, WX(f.x), WY(f.y), { size: Math.round(S * 0.36), color: f.col, lw: 3 });
    else { ctx.globalAlpha = a; ctx.fillStyle = f.col; ctx.fillRect(WX(f.x) - f.size * S / 2, WY(f.y) - f.size * S / 2, f.size * S, f.size * S); ctx.globalAlpha = 1; }
  }
  // 밤·어둠
  let dark = 0;
  if (g.map === 'world') dark = G.darkness(g);
  else dark = g.dun.rooms.map((r) => { const sp = r.spec; return [r.x0, r.y0, r.x1 + 1, r.y1 + 1, sp.boss ? 0.3 : (g.dun.def.dark && !sp.lit) || sp.dark ? 0.94 : 0.18]; });
  if (dark && (dark.length || dark > 0.01)) {
    const s = G.held(g), torch = s && s[0] === 'torch';
    const pr = (g.map === 'world' ? 2.4 : 1.7) + (torch ? 3.4 : 0) + (g.p.sneak > 0 || g.hero === 'nabi' ? 1.5 : 0);
    lights.push([p.x, p.y - 0.3, pr]);
    drawDark(dark, lights, WX, WY, t, g.map === 'world' ? [12, 10, 44] : [4, 2, 10]);
  }
  if (flash > 0) { ctx.fillStyle = `rgba(255,60,80,${flash * 0.5})`; ctx.fillRect(0, 0, W, H); }
  if (g.map === 'world' && G.darkness(g) === 0) { const h = G.hours(g); if (h >= 16 && h < 18) { ctx.fillStyle = `rgba(255,150,80,${(h - 16) / 2 * 0.12})`; ctx.fillRect(0, 0, W, H); } }
  drawHud(t);
  if (fade > 0) { ctx.fillStyle = `rgba(10,6,20,${Math.min(1, fade)})`; ctx.fillRect(0, 0, W, H); if (fadeText) label(ctx, fadeText, W / 2, H / 2, { size: 28, color: C.gold }); }
}
function star(x, y, r) { ctx.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rr2 = k % 2 ? r * 0.35 : r; ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } ctx.closePath(); ctx.fill(); }
let darkCv = null;
function drawDark(a, lights, WX, WY, t, col) {
  const { W, H } = st, q = 0.5;
  if (!darkCv) darkCv = document.createElement('canvas');
  const w = Math.ceil(W * q), h = Math.ceil(H * q);
  if (darkCv.width !== w || darkCv.height !== h) { darkCv.width = w; darkCv.height = h; }
  const c = darkCv.getContext('2d');
  c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h);
  if (typeof a === 'number') { c.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${a})`; c.fillRect(0, 0, w, h); }
  else { // 던전: 방마다 어둠이 다름
    c.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},.55)`; c.fillRect(0, 0, w, h);
    for (const [rx0, ry0, rx1, ry1, ra] of a) { c.clearRect(WX(rx0) * q, WY(ry0) * q, (rx1 - rx0) * S * q, (ry1 - ry0) * S * q); c.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${ra})`; c.fillRect(WX(rx0) * q, WY(ry0) * q, (rx1 - rx0) * S * q, (ry1 - ry0) * S * q); }
    a = 0.6;
  }
  c.globalCompositeOperation = 'destination-out';
  for (const [x, y, r] of lights) {
    const fl = 1 + Math.sin(t * 9 + x * 3) * 0.03;
    const X = WX(x) * q, Y = WY(y) * q, R = r * S * q * fl * 0.62;
    if (X < -R || Y < -R || X > w + R || Y > h + R) continue;
    const gr = c.createRadialGradient(X, Y, 0, X, Y, R);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.beginPath(); c.arc(X, Y, R, 0, 7); c.fill();
  }
  ctx.drawImage(darkCv, 0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, r] of lights) { if (r < 2.5) continue; const X = WX(x), Y = WY(y), R = r * S * 0.6; const gr = ctx.createRadialGradient(X, Y, 0, X, Y, R); gr.addColorStop(0, `rgba(255,160,60,${0.12 * a})`); gr.addColorStop(1, 'rgba(255,160,60,0)'); ctx.fillStyle = gr; ctx.fillRect(X - R, Y - R, R * 2, R * 2); }
  ctx.globalCompositeOperation = 'source-over';
}
function drawPlayer(WX, WY, t) {
  const p = g.p, X = WX(p.x), Y = WY(p.y) + S * 0.1;
  if (p.iframe > 0 && Math.floor(t * 20) % 2 && p.stone <= 0) ctx.globalAlpha = 0.45;
  if (p.stone > 0) {
    ctx.fillStyle = '#8f8a9e'; ctx.beginPath(); ctx.ellipse(X, Y - S * 0.35, S * 0.42, S * 0.38, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#aaa6b8'; ctx.beginPath(); ctx.ellipse(X - S * 0.08, Y - S * 0.45, S * 0.28, S * 0.2, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#9a7a5c'; ctx.beginPath(); ctx.moveTo(X + S * 0.25, Y - S * 0.6); ctx.lineTo(X + S * 0.32, Y - S * 0.85); ctx.lineTo(X + S * 0.4, Y - S * 0.6); ctx.fill();
    ctx.globalAlpha = 1; return;
  }
  if (p.sneak > 0) ctx.globalAlpha = 0.55;
  const flip = p.fx < -0.1;
  const s = G.held(g), it = s && ITEMS[s[0]];
  const back = p.fy < -0.5;
  const drawHeld = () => {
    if (!it) return;
    const sw = p.swing > 0 ? 1 - p.swing / 0.3 : -1;
    const dir = flip ? -1 : 1;
    const rot = sw >= 0 ? dir * (-1.6 + sw * 2.6) : dir * 0.5;
    const hx = X + dir * S * 0.28, hy = Y - S * 0.55;
    if (it.tool) drawTool(ctx, it.tool, it.tier, hx + Math.sin(rot) * S * 0.2, hy - Math.cos(rot) * S * 0.1, S * 0.62, rot);
    else drawIcon(ctx, s[0], hx, hy, S * 0.38);
    if (p.swing > 0 && it.tool) { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = S * 0.08; ctx.beginPath(); const a0 = Math.atan2(p.fy, p.fx); ctx.arc(X, Y - S * 0.4, S * 0.8, a0 - 0.9 + sw * 0.4, a0 - 0.9 + sw * 1.8); ctx.stroke(); }
  };
  if (back) drawHeld();
  drawChibi(ctx, FRIENDS[g.hero].ch, X, Y, S * 1.4, { t, walk: p.walk, flip, hurt: p.iframe > 0.6, arms: p.swing > 0 ? 'front' : 'down', look: p.fx });
  if (!back) drawHeld();
  if (p.dash > 0) { ctx.fillStyle = 'rgba(200,220,255,.5)'; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.arc(X - p.fx * S * k * 0.4, Y - S * 0.5 - p.fy * S * k * 0.4, S * 0.3 / k, 0, 7); ctx.fill(); } }
  if (p.orbs > 0) for (let k = 0; k < 9; k++) { const a = t * 4 + k / 9 * 6.28; ctx.fillStyle = k % 2 ? '#ff9fc0' : '#9ad8ff'; ctx.beginPath(); ctx.arc(X + Math.cos(a) * S * 1.6, Y - S * 0.4 + Math.sin(a) * S * 1.2, S * 0.14, 0, 7); ctx.fill(); }
  if (p.jump) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(X, Y, S * 0.4, S * 0.12, 0, 0, 7); ctx.fill(); }
  if (p.punch > 0) { ctx.fillStyle = '#ffe6d2'; ctx.beginPath(); ctx.arc(X + p.fx * S * 0.8, Y - S * 0.5 + p.fy * S * 0.6, S * 0.16, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
}
function drawFoeAt(e, WX, WY, t) {
  drawFoe(ctx, e, WX(e.x), WY(e.y), S, t);
  if (e.hp < e.max && !e.def.boss) {
    const w = S * 0.7, X = WX(e.x) - w / 2, Y = WY(e.y) - S * (e.r * 2 + 0.55);
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(X, Y, w, 4); ctx.fillStyle = '#ff7b8a'; ctx.fillRect(X, Y, w * Math.max(0, e.hp / e.max), 4);
  }
}
function drawDrop(d, WX, WY, t) {
  const X = WX(d.x), Y = WY(d.y) - d.z * S * 0.5 - S * 0.15 + Math.sin(t * 4 + d.x) * S * 0.04;
  ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(WX(d.x), WY(d.y), S * 0.16, S * 0.06, 0, 0, 7); ctx.fill();
  if (d.coin) { ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(X, Y, S * 0.13, 0, 7); ctx.fill(); ctx.fillStyle = '#c8902a'; ctx.fillRect(X - S * 0.02, Y - S * 0.07, S * 0.04, S * 0.14); }
  else if (d.heart) { ctx.fillStyle = '#ff5a7a'; heart(X, Y, S * 0.3); }
  else drawIcon(ctx, d.id, X, Y, S * 0.42);
}
function heart(x, y, s) { ctx.beginPath(); ctx.moveTo(x, y + s * 0.35); ctx.bezierCurveTo(x - s * 0.6, y - s * 0.05, x - s * 0.3, y - s * 0.55, x, y - s * 0.2); ctx.bezierCurveTo(x + s * 0.3, y - s * 0.55, x + s * 0.6, y - s * 0.05, x, y + s * 0.35); ctx.fill(); }
function drawHud(t) {
  const { W, H } = st, p = g.p;
  const top = 52;
  // 하트
  for (let k = 0; k < p.hearts; k++) {
    const x = 18 + k * 22, y = top + 8;
    ctx.fillStyle = 'rgba(20,12,40,.7)'; heart(x, y, 22);
    const v = clamp(p.hp - k * 2, 0, 2);
    ctx.fillStyle = '#5a4a7a'; heart(x, y, 17);
    if (v > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x - 10, y - 12, v === 2 ? 20 : 10, 24); ctx.clip(); ctx.fillStyle = '#ff5a7a'; heart(x, y, 17); ctx.restore(); }
  }
  if (g.climate && g.climate !== 'warm') { const ic = { cold: '🥶', heat: '🥵', lava: '🔥' }[g.climate]; label(ctx, ic, 18 + p.hearts * 22 + (p.pieces ? 50 : 8), top + 8, { size: 16, align: 'left', lw: 0, stroke: false }); }
  else if (g.climate === 'warm' || p.warm > 0) label(ctx, '♨️', 18 + p.hearts * 22 + (p.pieces ? 50 : 8), top + 8, { size: 14, align: 'left', lw: 0, stroke: false });
  if (p.pieces) label(ctx, '◆'.repeat(p.pieces), 18 + p.hearts * 22 + 4, top + 8, { size: 11, color: '#ff9fc0', align: 'left', lw: 3 });
  // 할 일
  const q = josa(G.questText(g));
  ctx.font = `700 13px ${FONT}`;
  const qw = Math.min(W * 0.62, ctx.measureText(q).width + 34);
  ctx.fillStyle = 'rgba(20,12,40,.55)'; rr(ctx, 8, top + 22, qw, 24, 8); ctx.fill();
  label(ctx, '★', 15, top + 34, { size: 13, color: C.gold, align: 'left', lw: 0, stroke: false });
  label(ctx, q, 31, top + 34, { size: 13, color: '#ffe7f0', align: 'left', lw: 0, stroke: false });
  // 시계·코인
  const right = W - 10;
  const info = g.map === 'world' ? `${g.day}일째 · ${clock()}` : DUNGEONS[g.map].n;
  label(ctx, info, right, top + 8, { size: 13, color: G.isNight(g) && g.map === 'world' ? '#b8c4ff' : '#fff', align: 'right', lw: 3 });
  label(ctx, `🪙 ${p.coins}`, right, top + 28, { size: 14, color: C.gold, align: 'right', lw: 3 });
  if (g.map !== 'world') { const d = g.dstate[g.map]; label(ctx, `🗝️ ${d.keys}${d.bosskey ? '  🔑' : ''}`, right, top + 48, { size: 14, color: '#fff', align: 'right', lw: 3 }); }
  // 보스 체력
  if (g.bossFight) {
    const e = g.bossFight.e, w = Math.min(420, W - 40), x = (W - w) / 2, y = H - (document.body.classList.contains('touch') ? (document.body.classList.contains('portrait') ? 250 : 120) : 110);
    label(ctx, e.def.n, W / 2, y - 12, { size: 14, color: '#ffb0c0' });
    ctx.fillStyle = 'rgba(0,0,0,.6)'; rr(ctx, x, y, w, 12, 6); ctx.fill();
    ctx.fillStyle = '#ff5a7a'; rr(ctx, x, y, w * Math.max(0, e.hp / e.max), 12, 6); ctx.fill();
  }
  // 알림
  const by = H - (document.body.classList.contains('touch') ? (document.body.classList.contains('portrait') ? 268 : 140) : 96);
  msgs.forEach((m, k) => {
    const y = by - (msgs.length - 1 - k) * 28, a = Math.min(1, m.life);
    ctx.globalAlpha = a; ctx.font = `700 14px ${FONT}`;
    const w = Math.min(W - 20, ctx.measureText(m.t).width + 24);
    ctx.fillStyle = 'rgba(20,12,40,.8)'; rr(ctx, W / 2 - w / 2, y - 12, w, 24, 10); ctx.fill();
    label(ctx, m.t, W / 2, y, { size: 14, color: '#fff', stroke: false });
    ctx.globalAlpha = 1;
  });
  if (banner) {
    const a = Math.min(1, banner.t, 2.6 - banner.t + 0.3);
    ctx.globalAlpha = clamp(a, 0, 1);
    label(ctx, banner.text, W / 2, H * 0.3, { size: 30, color: banner.red ? '#ff8aa0' : C.gold, lw: 6 });
    if (banner.sub) label(ctx, banner.sub, W / 2, H * 0.3 + 32, { size: 15, color: '#fff' });
    ctx.globalAlpha = 1;
  }
  // 조이스틱
  if (stick) {
    const dx = stick.x - stick.ox, dy = stick.y - stick.oy, l = Math.min(48, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(stick.ox, stick.oy, 52, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(stick.ox + Math.cos(a) * l, stick.oy + Math.sin(a) * l, 24, 0, 7); ctx.fill();
  }
}

// ───────── 루프 ─────────
loop((dt, t) => {
  if (mode === 'title' || !g) return;
  if (mode === 'play') {
    let mx = 0, my = 0;
    if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
    if (keys.has('d') || keys.has('arrowright')) mx += 1;
    if (keys.has('w') || keys.has('arrowup')) my -= 1;
    if (keys.has('s') || keys.has('arrowdown')) my += 1;
    if (stick) { const dx = stick.x - stick.ox, dy = stick.y - stick.oy, l = Math.hypot(dx, dy); if (l > 8) { mx = dx / Math.max(l, 40); my = dy / Math.max(l, 40); } }
    if (inp.useHeld) { const aim = inp.aimHeld ? aimNow() : null; G.use(g, aim); }
    G.update(g, dt, { mx, my });
    if (g.dun && g.curRoom != null) seenRooms.add(g.curRoom);
    if (g.map === 'world') seenRooms.clear();
    handleEvents();
    hudTick();
  }
  for (const f of fx) { f.x += f.vx * dt; f.y += f.vy * dt; if (f.grav) f.vy += f.grav * dt; f.life -= dt; }
  for (let k = fx.length - 1; k >= 0; k--) if (fx[k].life <= 0) fx.splice(k, 1);
  for (const m of msgs) m.life -= dt;
  while (msgs.length && msgs[0].life <= 0) msgs.shift();
  if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }
  if (fade > 0) { fade -= dt; if (fade <= 0) { fade = 0; fadeText = ''; } }
  shake = Math.max(0, shake - dt * 20); flash = Math.max(0, flash - dt);
  render(t);
});

title();
