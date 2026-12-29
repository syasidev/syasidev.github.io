// 루의 달그림자 성: 화면·입력·창
import { show, hide, bind, pauseButton, canvas, load, save, loop, isTouch, label, C, FONT, clamp } from '../../../assets/kemo/ui.js';
import { sfx, beep, noise, isMuted, setMuted } from '../../../assets/kemo/sound.js';
import { drawChibi, drawBust } from '../../../assets/kemo/char.js';
import * as G from './game.js';
import { FRIENDS, HERO, ORDER, ABIL, WEAPONS, WEAPON_ORDER, CHARMS, CHARM_ORDER, SHOP, FORGE, MANA_UP, HEAL_UP, MAP_PRICE, SIGNS, STORY, AREAS, HINTS, BOSSES, COOKIE_MAX, HEART_SHARDS, MANA_SHARDS, chestInfo } from './data.js';
import { drawBack, drawTiles, drawEnts, drawFoe, drawBoss, drawShots, drawZones, drawHero, drawDrops, drawMap, heart, gem, coin, glow } from './draw.js';

const $ = (id) => document.getElementById(id);
const SLOT = (n) => 'kemo_castle_slot' + n;
const META = 'kemo_castle_save_v1', BEST = 'kemo_castle_best';
const meta = load(META, { last: 1 });
let cv = null;
cv = canvas('cv', () => { if (cv) layout(); });
const ctx = cv.ctx;
let g = null, slot = 1, state = 'title', t = 0, acc = 0, cam = { x: 0, y: 0 }, shake = 0, fx = [], texts = [], banner = null, areaShown = '', toastQ = [];
let L = {}; // 화면 배치
window.__kcMusic = () => state === 'play' || state === 'talk' || state === 'panel';
const name = (id) => id === 'ru' ? HERO.n : (FRIENDS[id] || {}).n || '';
const ch = (id) => id === 'ru' ? HERO.ch : FRIENDS[id].ch;
const fmtT = (s) => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}시간 ${m}분` : `${m}분`; };
const pct = (n, d) => Math.round(100 * n / d);

// ───────── 배치 ─────────
function layout() {
  const W = cv.W, H = cv.H, touch = isTouch(), port = H > W;
  const padH = touch && port ? Math.round(Math.min(H * 0.34, 300)) : 0;
  const vh = H - padH;
  let TS = port ? Math.min(W / 15, vh / 12.5) : Math.min(W / 26, vh / 13.5);
  TS = Math.max(14, TS);
  L = { W, H, touch, port, padH, vh, TS };
  // 터치 버튼 (화면 좌표)
  const bs = clamp(Math.min(W, H) * 0.15, 54, 78);
  const by = port ? H - padH / 2 + 8 : H - bs * 1.25, bx = W - bs * 0.95;
  L.btn = {
    jump: { x: bx, y: by + bs * 0.35, r: bs * 0.56, t: '점프' },
    atk: { x: bx - bs * 1.25, y: by + bs * 0.62, r: bs * 0.5, t: '공격' },
    dash: { x: bx - bs * 0.12, y: by - bs * 0.95, r: bs * 0.42, t: '대시' },
    skill: { x: bx - bs * 1.42, y: by - bs * 0.55, r: bs * 0.42, t: '능력' },
    heal: { x: bx - bs * 2.45, y: by + bs * 0.85, r: bs * 0.36, t: '회복' },
    talk: { x: bx - bs * 2.5, y: by - bs * 0.45, r: bs * 0.36, t: '▲' }
  };
  L.stick = { x: port ? W * 0.22 : W * 0.14, y: port ? H - padH / 2 + 6 : H - bs * 1.4, r: bs * 0.85 };
  L.mapBtn = { x: W - 60 - 52, y: 8, w: 46, h: 32 };
}
layout();
// ───────── 입력 ─────────
const keys = new Set(), pressed = new Set();
const KEYMAP = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r', ArrowUp: 'u', w: 'u', W: 'u', ArrowDown: 'dn', s: 'dn', S: 'dn',
  k: 'jump', K: 'jump', ' ': 'jump', z: 'jump', Z: 'jump', j: 'atk', J: 'atk', x: 'atk', X: 'atk', l: 'dash', L: 'dash', Shift: 'dash', c: 'dash', C: 'dash',
  i: 'skill', I: 'skill', v: 'skill', V: 'skill', h: 'heal', H: 'heal', f: 'heal', F: 'heal', e: 'talk', E: 'talk' };
addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT')) return;
  const k = KEYMAP[e.key];
  if (state === 'talk' && (e.key === ' ' || e.key === 'Enter' || k === 'jump' || k === 'atk')) { e.preventDefault(); if (!e.repeat) talkNext(); return; }
  if (state === 'play') {
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { e.preventDefault(); openPause(); return; }
    if (e.key === 'm' || e.key === 'M' || e.key === 'Tab') { e.preventDefault(); openMap(); return; }
    if (/^[1-3]$/.test(e.key)) return;
  } else if ((state === 'pause' || state === 'panel' || state === 'map') && (e.key === 'Escape' || ((e.key === 'm' || e.key === 'M' || e.key === 'Tab') && state === 'map'))) { e.preventDefault(); resume(); return; }
  if (k) { e.preventDefault(); if (!keys.has(k)) pressed.add(k); keys.add(k); }
});
addEventListener('keyup', (e) => { const k = KEYMAP[e.key]; if (k) keys.delete(k); });
addEventListener('blur', () => { keys.clear(); touches.clear(); });
// 터치
const touches = new Map(); // id → { kind: 'stick'|버튼, x0, y0, x, y }
let stickV = { x: 0, y: 0 }, stickUpEdge = false;
cv.cv.addEventListener('pointerdown', (e) => {
  if (state === 'talk') { talkNext(); return; }
  if (state !== 'play') return;
  const x = e.clientX, y = e.clientY;
  if (inRect(x, y, L.mapBtn)) { openMap(); return; }
  if (!L.touch && e.pointerType === 'mouse') { // 마우스: 왼쪽 = 공격
    if (e.button === 0) { pressed.add('atk'); keys.add('atk'); setTimeout(() => keys.delete('atk'), 120); }
    return;
  }
  e.preventDefault();
  let hit = null;
  for (const [k, b] of Object.entries(L.btn)) { if (k === 'talk' && !(g && g.p.near)) continue; if (Math.hypot(x - b.x, y - b.y) < b.r * 1.25) { hit = k; break; } }
  if (hit) { touches.set(e.pointerId, { kind: hit }); if (!keys.has(hit)) pressed.add(hit); keys.add(hit); return; }
  if (x < cv.W * 0.55) touches.set(e.pointerId, { kind: 'stick', x0: x, y0: y, x, y });
  cv.cv.setPointerCapture && cv.cv.setPointerCapture(e.pointerId);
});
cv.cv.addEventListener('pointermove', (e) => {
  const tt = touches.get(e.pointerId); if (!tt) return;
  if (tt.kind === 'stick') { tt.x = e.clientX; tt.y = e.clientY; }
  else { // 버튼에서 미끄러져 다른 버튼으로
    for (const [k, b] of Object.entries(L.btn)) if (k !== tt.kind && k !== 'talk' && Math.hypot(e.clientX - b.x, e.clientY - b.y) < b.r * 0.9) { keys.delete(tt.kind); tt.kind = k; pressed.add(k); keys.add(k); break; }
  }
});
const endTouch = (e) => { const tt = touches.get(e.pointerId); if (!tt) return; if (tt.kind !== 'stick') keys.delete(tt.kind); touches.delete(e.pointerId); };
cv.cv.addEventListener('pointerup', endTouch); cv.cv.addEventListener('pointercancel', endTouch);
cv.cv.addEventListener('contextmenu', (e) => e.preventDefault());
const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
function readInput() {
  let x = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), y = (keys.has('dn') ? 1 : 0) - (keys.has('u') ? 1 : 0);
  stickV = { x: 0, y: 0 };
  for (const tt of touches.values()) if (tt.kind === 'stick') {
    const dx = tt.x - tt.x0, dy = tt.y - tt.y0, R = L.stick.r * 0.45;
    stickV = { x: clamp(dx / L.stick.r, -1, 1), y: clamp(dy / L.stick.r, -1, 1) };
    if (Math.abs(dx) > R * 0.5) x = Math.sign(dx);
    if (dy > R) y = 1; else if (dy < -R * 1.1) y = -1;
  }
  const upNow = y < 0;
  const up = (upNow && !stickUpEdge) || pressed.has('u') || pressed.has('talk');
  stickUpEdge = upNow;
  const inp = { x, y, jump: pressed.has('jump'), held: keys.has('jump'), dash: pressed.has('dash'), attack: pressed.has('atk') || keys.has('atk'), skill: pressed.has('skill'), heal: keys.has('heal'), up };
  pressed.clear();
  return inp;
}
// ───────── 저장 ─────────
function slotInfo(n) { const s = load(SLOT(n), null); return s && s.v ? s : null; }
function persist() {
  if (!g) return;
  save(SLOT(slot), G.toSave(g));
  meta.last = slot; save(META, meta);
  const n = ORDER.filter((id) => g.sv.friends.includes(id)).length;
  const b = +(localStorage.getItem(BEST) || 0);
  if (n > b) save(BEST, n);
}
addEventListener('visibilitychange', () => { if (document.hidden && g && state !== 'title') persist(); });
addEventListener('pagehide', () => { if (g && state !== 'title') persist(); });
window.syasiLeaveGuard = () => (g && state !== 'title') ? (persist(), null) : null;

// ───────── 처음 화면 ─────────
function title() {
  state = 'title'; g = null; pauseButton(false);
  const rows = [1, 2, 3].map((n) => {
    const s = slotInfo(n);
    if (!s) return `<li><div class="grow"><b>칸 ${n}</b><span class="sub">비어 있음</span></div><button class="btn small primary" data-act="new" data-n="${n}">새로 시작</button></li>`;
    const fr = ORDER.filter((id) => s.friends.includes(id)).length;
    return `<li class="${n === meta.last ? 'on' : ''}"><div class="grow"><b>칸 ${n} · 친구 ${fr}/8${s.ending >= 2 ? ' ★' : s.ending ? ' ☆' : ''}</b><span class="sub">${fmtT(s.playT)} · 지도 ${pct(s.visited.length, 65)}%</span></div><button class="btn small primary" data-act="cont" data-n="${n}">이어 하기</button><button class="btn small danger" data-act="del" data-n="${n}" aria-label="지우기">✕</button></li>`;
  }).join('');
  show(`<div class="title"><canvas id="pv"></canvas><div class="series">루의</div><h1>달그림자 <em>성</em></h1>
    <p class="lead">보름달 밤, 친구들이 사라진 성. 루가 혼자 성문을 넘는다.<br>친구를 구할 때마다 새 능력을 배워 닫혀 있던 길을 연다.</p></div>
    <ul class="list">${rows}</ul>
    <div class="btns two" style="margin-top:12px"><button class="btn" data-act="help">조작 방법</button><button class="btn" data-act="snd">${isMuted() ? '🔇 효과음 꺼짐' : '🔊 효과음 켜짐'}</button></div>`, 'narrow');
  const pv = $('pv');
  if (pv) { const d = Math.min(2, devicePixelRatio || 1); pv.width = 300 * d; pv.height = 140 * d; pv.style.width = '300px'; pv.style.height = '140px'; const x = pv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); titleArt(x); }
  bind({
    new: (b) => startSlot(+b.dataset.n, true),
    cont: (b) => startSlot(+b.dataset.n, false),
    del: (b) => { if (confirm(`칸 ${b.dataset.n}의 저장을 지울까요?`)) { localStorage.removeItem(SLOT(+b.dataset.n)); title(); } },
    help: () => help(title),
    snd: () => { setMuted(!isMuted()); title(); }
  });
}
function titleArt(x) {
  const gr = x.createLinearGradient(0, 0, 0, 140); gr.addColorStop(0, '#1b1838'); gr.addColorStop(1, '#3a2a66'); x.fillStyle = gr; x.fillRect(0, 0, 300, 140);
  x.fillStyle = '#fff4d6'; x.beginPath(); x.arc(230, 38, 24, 0, 7); x.fill();
  x.fillStyle = 'rgba(60,20,90,.4)'; x.beginPath(); x.arc(236, 42, 20, 0, 7); x.fill();
  x.fillStyle = '#2a2147';
  x.fillRect(40, 50, 26, 90); x.fillRect(110, 30, 34, 110); x.fillRect(180, 70, 70, 70); x.fillRect(66, 80, 44, 60);
  for (const [a, b, w] of [[40, 50, 26], [110, 30, 34]]) { x.beginPath(); x.moveTo(a - 4, b); x.lineTo(a + w / 2, b - 24); x.lineTo(a + w + 4, b); x.fill(); }
  x.fillStyle = '#ffd27a'; for (const [a, b] of [[50, 70], [122, 50], [122, 80], [200, 90], [80, 100]]) x.fillRect(a, b, 6, 9);
  drawChibi(x, HERO.ch, 150, 136, 70, { t: 1, flip: false });
}
function help(back) {
  show(`<div class="head"><h2>조작 방법</h2><button class="x" data-act="back">✕</button></div><div class="help">
    <h3>휴대폰</h3><ul><li>왼쪽 아래를 끌면 움직여요. 위로 밀면 말 걸기·등불에서 쉬기, 아래로 밀면 앉아서 아래를 봐요.</li><li>점프·공격·대시·능력·회복 버튼. 점프를 길게 누르면 더 높이 뛰어요.</li><li>오른쪽 위 🗺 = 지도, ≡ = 메뉴</li></ul>
    <h3>키보드</h3><ul><li>←→ 또는 A D 움직이기, ↑ 또는 W 말 걸기, ↓ 또는 S 아래</li><li>K·Space·Z 점프 / J·X 공격 / L·Shift·C 대시 / I·V 능력 / H·F 누르고 있기 = 회복</li><li>M·Tab 지도, Esc·P 메뉴. 마우스 왼쪽 = 공격</li></ul>
    <h3>알아 두기</h3><ul><li>공격 중 위·아래를 누르면 그쪽으로 휘둘러요. 공중에서 아래로 치면 튀어 올라요.</li><li>몬스터를 때리면 마력이 차요. 회복은 마력으로 하트를 채워요.</li><li>등불에서 쉬면 하트가 차고 저장돼요. 쓰러지면 마지막 등불에서 다시 시작하고 동전 10%를 잃어요.</li><li>지도는 들어가 본 방만 그려져요. 콩이에게 구역 지도를 살 수 있어요.</li></ul></div>
    <button class="btn block primary" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}
function startSlot(n, fresh) {
  slot = n; meta.last = n; save(META, meta);
  const sv = fresh ? {} : slotInfo(n);
  g = G.makeGame(sv || {});
  fx = []; texts = []; areaShown = g.room.area; snapCam();
  if (fresh || !g.sv.intro) { g.sv.intro = 1; persist(); talk(STORY.intro, () => play()); }
  else { play(); toastMsg(`${AREAS[g.room.area].n}`); }
}
// ───────── 놀이 ─────────
function play() { state = 'play'; hide(); hideTalk(); pauseButton(true, openPause); }
function resume() { play(); }
function snapCam() { const c = camTarget(); cam.x = c.x; cam.y = c.y; }
function camTarget() {
  const R = g.room, p = g.p, VW = L.W / L.TS, VH = L.vh / L.TS;
  let x = p.x + p.w / 2 - VW / 2 + p.face * 1.2, y = p.y + p.h / 2 - VH * 0.52;
  x = R.w <= VW ? R.x0 + R.w / 2 - VW / 2 : clamp(x, R.x0, R.x0 + R.w - VW);
  y = R.h <= VH ? R.y0 + R.h / 2 - VH / 2 : clamp(y, R.y0, R.y0 + R.h - VH);
  return { x, y };
}
let lastRoom = null;
function frame(dt) {
  t += dt;
  if (state === 'play' && g) {
    acc += dt; let n = 0;
    while (acc >= G.DT && n < 4) {
      const inp = readInput();
      const ev = G.update(g, inp);
      handle(ev);
      acc -= G.DT; n++;
      if (state !== 'play') break;
    }
    if (n >= 4) acc = 0;
  }
  if (g) {
    if (g.room !== lastRoom) { lastRoom = g.room; snapCam(); }
    const c = camTarget(); cam.x += (c.x - cam.x) * Math.min(1, dt * 10); cam.y += (c.y - cam.y) * Math.min(1, dt * 8);
    for (const f of fx) { f.life -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += (f.g || 0) * dt; }
    fx = fx.filter((f) => f.life > 0);
    for (const q of texts) { q.life -= dt; q.y -= dt * 1.2; }
    texts = texts.filter((q) => q.life > 0);
    if (shake > 0) shake = Math.max(0, shake - dt * 2);
    if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }
    render();
  } else { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = C.bg; ctx.fillRect(0, 0, cv.cv.width, cv.cv.height); }
}
loop(frame);
// ───────── 일어난 일 ─────────
function burst(x, y, col, n = 8, sp = 4, life = 0.5, r = 0.08) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = sp * (0.4 + Math.random() * 0.6); fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: life * (0.6 + Math.random() * 0.6), max: life, col, r }); } }
function handle(ev) {
  for (const e of ev) {
    switch (e.t) {
      case 'jump': beep(520, 0.06, { type: 'square', to: 780, vol: 0.05 }); break;
      case 'double': beep(700, 0.07, { type: 'square', to: 1100, vol: 0.05 }); burst(g.p.x + 0.35, g.p.y + 1.4, '#fff', 6, 3, 0.3); break;
      case 'walljump': beep(600, 0.06, { type: 'square', to: 900, vol: 0.05 }); break;
      case 'dash': noise(0.12, { freq: 1600, vol: 0.12 }); break;
      case 'land': break;
      case 'swing': beep(e.fin ? 300 : 420, 0.05, { type: 'triangle', to: 200, vol: 0.06 }); break;
      case 'hit': sfx.hit(); burst(e.x, e.y, '#fff', 6, 5, 0.25); texts.push({ x: e.x, y: e.y - 0.5, s: String(e.dmg), life: 0.6, col: e.boss ? '#ffd27a' : '#fff' }); if (e.boss) shake = Math.max(shake, 0.08); break;
      case 'kill': beep(300, 0.12, { type: 'square', to: 80, vol: 0.08 }); burst(e.x, e.y, e.col, 14, 6, 0.6, 0.12); break;
      case 'coin': if (Math.random() < 0.6) beep(1320, 0.04, { type: 'square', vol: 0.04 }); break;
      case 'hurt': sfx.hurt(); shake = 0.3; break;
      case 'bump': beep(200, 0.08, { vol: 0.1 }); break;
      case 'warp': break;
      case 'die': sfx.lose(); toastMsg(e.lost ? `쓰러졌어요… 동전 ${e.lost}개를 잃었어요` : '쓰러졌어요…'); break;
      case 'respawn': snapCam(); break;
      case 'heal': sfx.pop(); burst(g.p.x + 0.35, g.p.y + 0.7, '#6fdc8c', 10, 3, 0.6); break;
      case 'nomp': break;
      case 'fire': beep(660, 0.08, { type: 'sawtooth', to: 330, vol: 0.05 }); break;
      case 'slam': beep(300, 0.1, { type: 'square', to: 600, vol: 0.06 }); break;
      case 'quake': sfx.boom(); shake = 0.35; for (const d of [-1, 1]) for (let i = 0; i < 6; i++) fx.push({ x: e.x, y: e.y - 0.1, vx: d * (2 + i * 1.3), vy: -1 - Math.random() * 2, g: 8, life: 0.5, max: 0.5, col: '#e8e0ff', r: 0.12 }); break;
      case 'break': noise(0.25, { freq: e.kind === 'ice' ? 3000 : 500, vol: 0.25 }); for (const [x, y] of e.list.slice(0, 20)) burst(x + 0.5, y + 0.5, e.kind === 'ice' ? '#cfefff' : '#8a80b8', 4, 5, 0.6, 0.14); if (e.kind === 'wall') toastMsg('비밀 통로!'); if (e.kind === 'ice') toastMsg('얼음이 녹았어요'); break;
      case 'lever': beep(400, 0.1, { type: 'square', vol: 0.1 }); beep(600, 0.15, { type: 'square', vol: 0.1, delay: 0.1 }); toastMsg('철창이 열렸어요'); shake = 0.2; break;
      case 'door': sfx.up(); toastMsg('열쇠로 문을 열었어요'); break;
      case 'key': sfx.up(); toastMsg(`열쇠를 얻었어요: ${keyName(e.key)}`); burst(e.x, e.y, '#ffd27a', 14, 4, 0.7); persist(); break;
      case 'shard': {
        sfx.up(); burst(e.x, e.y, e.kind === 'heart' ? '#ff9fc0' : '#8fc4f0', 16, 4, 0.8);
        const N = e.kind === 'heart' ? HEART_SHARDS : MANA_SHARDS, k = e.n % N;
        if (e.kind === 'heart') toastMsg(k === 0 ? '하트 조각을 모아 하트가 하나 늘었어요!' : `하트 조각 ${k}/${N}`);
        else toastMsg(k === 0 ? '마력 조각을 모아 마력 그릇이 커졌어요!' : `마력 조각 ${k}/${N}`);
        persist(); break;
      }
      case 'chest': chestMsg(e); burst(e.x, e.y, '#ffd27a', 12, 4, 0.6); persist(); break;
      case 'lit': sfx.coin(); g.sv.lantern = e.e.id; toastMsg('등불을 밝혔어요. 위로 밀면 쉬어요'); persist(); break;
      case 'newroom': if (e.room.area !== areaShown) { areaShown = e.room.area; banner = { s: AREAS[e.room.area].n, sub: e.room.name, t: 2.4 }; } persist(); break;
      case 'room': if (e.room.area !== areaShown) { areaShown = e.room.area; banner = { s: AREAS[e.room.area].n, sub: e.room.name, t: 2 }; } break;
      case 'rescue': rescue(e.id); return;
      case 'interact': interact(e.near); return;
      case 'boss': bossStart(e.id); if (state !== 'play') return; break;
      case 'bossdown': sfx.win(); shake = 0.6; banner = { s: BOSSES[e.id].die, sub: '', t: 2, say: true }; break;
      case 'bossend': bossEnd(); return;
      case 'rage': shake = 0.4; beep(110, 0.4, { type: 'sawtooth', to: 70, vol: 0.12 }); break;
      case 'warn': beep(880, 0.05, { type: 'square', vol: 0.04 }); break;
      case 'shake': shake = Math.max(shake, e.a || 0.3); noise(0.2, { freq: 300, vol: 0.2 }); break;
      case 'splash': noise(0.2, { freq: 1200, vol: 0.12 }); burst(e.x, e.y, '#9fd8f0', e.big ? 18 : 8, 6, 0.6, 0.12); break;
      case 'mist': burst(e.x, e.y, e.col || '#8a6ac0', 14, 3, 0.6, 0.18); break;
      case 'shatter': noise(0.15, { freq: 3000, vol: 0.12 }); burst(e.x, e.y, '#cfefff', 8, 4, 0.4); break;
    }
  }
}
const keyName = (k) => ({ lib: '도서관 열쇠', clock: '태엽 열쇠', ice: '얼음 열쇠', gate: '수문 열쇠' }[k] || k);
function chestMsg(e) {
  const it = e.info; if (!it) return;
  sfx.coin();
  if (it.t === 'coin') toastMsg(`동전 ${it.v}개!`);
  else if (it.t === 'ore') toastMsg('달빛 광석을 얻었어요 (보리의 대장간에서 써요)');
  else if (it.t === 'charm') { state = 'panel'; panelBox(`<div class="get"><b>부적: ${CHARMS[it.id].n}</b><p>${CHARMS[it.id].d}</p><p class="muted">부적 칸 ${CHARMS[it.id].cost}개. 메뉴의 장비에서 달아요.</p></div>`); }
  else if (it.t === 'weapon') { state = 'panel'; panelBox(`<div class="get"><b>무기: ${WEAPONS[it.id].n}</b><p>${WEAPONS[it.id].d}</p></div>`, [['equip:' + it.id, '바로 들기'], ['close', '나중에']]); }
}
// 작은 창 (게임 화면 위)
function panelBox(html, btns = [['close', '좋아요']], onAct) {
  const el = $('panel');
  el.innerHTML = html + `<div class="btns">${btns.map(([a, s]) => `<button class="btn ${a === btns[0][0] ? 'primary' : ''}" data-a="${a}">${s}</button>`).join('')}</div>`;
  el.hidden = false; keys.clear(); touches.clear();
  el.onclick = (ev) => {
    const b = ev.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a.startsWith('equip:')) { g.sv.weapon = a.slice(6); sfx.click(); }
    if (onAct && onAct(a) === false) return;
    el.hidden = true; play();
  };
}
function closePanel() { $('panel').hidden = true; }
// ───────── 대화 ─────────
let talkQ = [], talkDone = null;
function talk(lines, done) {
  talkQ = lines.slice(); talkDone = done; state = 'talk'; keys.clear(); touches.clear(); closePanel(); hide(); pauseButton(true, openPause);
  talkNext(true);
}
function talkNext(first) {
  if (!first) sfx.click();
  const ln = talkQ.shift();
  if (!ln) { hideTalk(); const d = talkDone; talkDone = null; if (d) d(); else play(); return; }
  const [who, text] = ln, el = $('talk');
  el.hidden = false; el.className = who === 'sys' ? 'sys' : who === 'foe' ? 'foe' : '';
  $('talkWho').textContent = who === 'sys' ? '' : who === 'foe' ? (ln[2] || '') : name(who);
  $('talkText').textContent = text;
  const fc = $('talkFace');
  if (who !== 'sys' && who !== 'foe') { const d = Math.min(2, devicePixelRatio || 1); fc.width = 64 * d; fc.height = 64 * d; fc.style.width = '64px'; fc.style.height = '64px'; const x = fc.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, 64, 64); drawBust(x, ch(who), 32, 34, 60, { t: 1, happy: true }); }
}
function hideTalk() { $('talk').hidden = true; }
$('talk').addEventListener('click', () => { if (state === 'talk') talkNext(); });
// ───────── 친구 구출 ─────────
function rescue(id) {
  const f = FRIENDS[id], a = f.ability && ABIL[f.ability];
  sfx.win(); burst(g.p.x, g.p.y, '#c890ff', 30, 6, 1);
  persist();
  const lines = f.save.map((s) => [id, s]);
  talk(lines, () => {
    const how = a ? (L.touch ? touchHow(f.ability) : keyHow(f.ability)) : '';
    state = 'panel';
    panelBox(`<div class="get">${a ? `<span class="tag">새 능력</span><b>${a.n}</b><p>${a.d}</p><p class="muted">${how}</p>` : `<b>${f.n}의 해바라기씨 빵</b><p>하트가 하나 늘었어요!</p>`}<p class="muted">${f.n}${josa(f.n, '은', '는')} 성문 앞 야영지로 갔어요.</p></div>`);
    if (id === 'momo') { g.sv.momo = 1; g.p.hp = G.maxHp(g); persist(); }
  });
}
function josa(w, a, b) { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c % 28 ? a : b; }
const touchHow = (k) => ({ dash: '대시 버튼', double: '공중에서 점프 버튼 한 번 더', wall: '벽 쪽으로 밀면서 점프', slam: '공중에서 아래로 밀고 능력 버튼', swim: '물속에서 점프 버튼', fire: '능력 버튼 (공중에서 아래로 밀면 아래 찍기)', high: '그냥 점프하면 돼요' }[k]);
const keyHow = (k) => ({ dash: 'L · Shift · C', double: '공중에서 점프 한 번 더', wall: '벽 쪽 방향키 + 점프', slam: '공중에서 ↓ + I(V)', swim: '물속에서 점프', fire: 'I · V (공중에서 ↓ + I는 아래 찍기)', high: '그냥 점프하면 돼요' }[k]);
// ───────── 보스 ─────────
function bossStart(id) {
  const d = BOSSES[id];
  banner = { s: d.n, sub: '', t: 2.2, boss: true };
  beep(110, 0.5, { type: 'sawtooth', to: 220, vol: 0.12 });
  if (id === 'ari') { talk([...STORY.trueA, ['ari', d.say]], () => play()); return; }
  if (id === 'shadow' && !g.sv.seen.includes('shadowHint')) { g.sv.seen.push('shadowHint'); talk([['foe', d.say, d.n], ['sys', STORY.shadowHint]], () => play()); return; }
  talk([['foe', d.say, d.n]], () => play());
}
function bossEnd() {
  const id = g.boss.id, r = G.bossEnd(g);
  persist();
  if (r === 'boss') { toastMsg(`${BOSSES[id].n}${josa(BOSSES[id].n, '을', '를')} 물리쳤어요! 달빛 광석 +${id === 'gate' ? 1 : 2}`); return; }
  if (r === 'normal') { talk(STORY.normal, () => ending(false)); return; }
  if (r === 'ari') { talk([['sys', '…달그림자가 흩어진 자리에, 아직 그림자 하나가 남아 있다.']], () => play()); return; }
  if (r === 'true') talk(STORY.trueB, () => ending(true));
}
function ending(tr) {
  state = 'end'; pauseButton(false); persist();
  const s = g.sv, fr = ORDER.filter((id) => s.friends.includes(id)).length;
  show(`<div class="title"><canvas id="pv"></canvas><div class="series">${tr ? '진짜 결말' : '보통 결말'}</div><h1>${tr ? '보름밤이 끝나고' : '아침이 온 성'}</h1>
    <p class="lead">${tr ? '아리까지 모두 함께, 달그림자 성은 친구들의 놀이터가 되었어요.' : '성은 깨어났지만, 달거울 속 울음소리는 아직 그대로예요.'}</p></div>
    <div class="stats"><div><b>${fr}/8</b><span>구한 친구</span></div><div><b>${G.mapPct(g)}%</b><span>지도</span></div><div><b>${fmtT(s.playT)}</b><span>시간</span></div></div>
    <div class="stats"><div><b>${s.hs}</b><span>하트 조각</span></div><div><b>${s.ms}</b><span>마력 조각</span></div><div><b>${s.deaths}</b><span>쓰러짐</span></div></div>
    <button class="btn block" data-syasi-share data-record="친구 ${fr}명">📤 결과 공유</button>
    <div class="btns two" style="margin-top:8px"><button class="btn primary" data-act="cont">성 더 둘러보기</button><button class="btn" data-act="title">처음 화면</button></div>`, 'narrow');
  const pv = $('pv');
  if (pv) { const d = Math.min(2, devicePixelRatio || 1); pv.width = 320 * d; pv.height = 120 * d; pv.style.width = '320px'; pv.style.height = '120px'; const x = pv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0);
    const gr = x.createLinearGradient(0, 0, 0, 120); gr.addColorStop(0, tr ? '#3a2a66' : '#2e2756'); gr.addColorStop(1, tr ? '#ff9fc0' : '#8a6ac0'); x.fillStyle = gr; x.fillRect(0, 0, 320, 120);
    const ids = ['ru', ...ORDER.filter((id) => s.friends.includes(id)), ...(tr ? ['ari'] : [])];
    ids.forEach((id, i) => drawChibi(x, ch(id), 20 + i * (280 / Math.max(1, ids.length - 1)), 112, 46, { t: i, happy: true, arms: i % 2 ? 'up' : 'down' })); }
  bind({ cont: () => { g.boss = null; G.rest(g); play(); }, title: () => title() });
}
// ───────── 말 걸기 ─────────
function interact(n) {
  if (n.t === 'sign') { talk([['sys', SIGNS[n.e.sign] || '']], () => play()); return; }
  if (n.t === 'lantern') { restAt(); return; }
  if (n.t === 'npc') camp(n.id);
}
function restAt() {
  G.rest(g); persist(); sfx.up(); burst(g.p.x + 0.35, g.p.y + 0.5, '#ffd27a', 16, 3, 0.8);
  const s = g.sv, canTravel = s.friends.includes('kongi');
  const lit = g.world.ents.filter((e) => e.t === 'lantern' && s.lit.includes(e.id) && e.id !== s.lantern);
  state = 'panel';
  const list = canTravel && lit.length ? `<p class="muted">콩이의 달빛 길: 다른 등불로 가기</p><div class="grid">${lit.map((e) => `<button class="tile" data-a="go:${e.id}"><b>${g.world.rooms[e.room].name}</b><span class="sub">${AREAS[g.world.rooms[e.room].area].n}</span></button>`).join('')}</div>` : (canTravel ? '' : '<p class="muted">친구를 구하면 등불끼리 오갈 수 있을지도 몰라요.</p>');
  panelBox(`<div class="get"><b>등불에서 쉬었어요</b><p>하트가 다 찼고, 저장했어요.</p>${list}</div>`, [['close', '계속하기']], (a) => {
    if (a.startsWith('go:')) { G.warpTo(g, a.slice(3)); persist(); snapCam(); sfx.up(); }
  });
}
function camp(id) {
  const f = FRIENDS[id], s = g.sv;
  sfx.click();
  const say = f.talk.length ? f.talk[Math.floor(Math.random() * f.talk.length)] : '';
  const head = `<div class="who"><canvas class="face" data-f="${id}" width="56" height="56"></canvas><div><b>${f.n}</b><p>${say}</p></div></div>`;
  const re = () => camp(id);
  state = 'panel';
  if (f.job === 'travel') {
    const areas = Object.keys(AREAS).filter((a) => !s.maps.includes(a) && g.world.rooms.some((r) => r.area === a && s.visited.includes(r.id)));
    panelBox(head + `<p class="muted">구역 지도: 안 가 본 방까지 지도에 그려져요 (${MAP_PRICE}닢)</p><div class="grid">${areas.map((a) => `<button class="tile" data-a="map:${a}" ${s.coins < MAP_PRICE ? 'disabled' : ''}><b>${AREAS[a].n}</b><span class="sub">🪙 ${MAP_PRICE}</span></button>`).join('') || '<span class="muted">지금 살 수 있는 지도가 없어요</span>'}</div>`, [['close', '고마워']], (a) => { if (a.startsWith('map:') && G.buy(g, a, MAP_PRICE)) { sfx.coin(); persist(); re(); return false; } });
  } else if (f.job === 'compass') {
    const rows = Object.keys(AREAS).filter((a) => g.world.rooms.some((r) => r.area === a && s.visited.includes(r.id))).map((a) => {
      const it = g.world.ents.filter((e) => ['heart', 'mana', 'chest'].includes(e.t) && g.world.rooms[e.room].area === a);
      const left = it.filter((e) => !s.got.includes(e.id)).length;
      return `<li><div class="grow"><b>${AREAS[a].n}</b><span class="sub">${left ? `아직 보물 ${left}개` : '보물을 다 찾았어요!'}</span></div></li>`;
    }).join('');
    panelBox(head + `<p class="muted">들어가 본 방의 보물은 지도에 반짝이로 보여요.</p><ul class="list">${rows}</ul>`, [['close', '고마워']]);
  } else if (f.job === 'shop') {
    const items = SHOP.map((it) => {
      const cid = it.id.startsWith('charm:') ? it.id.slice(6) : null;
      const owned = cid && s.charms.includes(cid), maxed = (it.id === 'cookie' && s.cookies >= COOKIE_MAX) || (it.id === 'slot' && s.slots >= 3 + it.max);
      const n = cid ? CHARMS[cid].n : it.n, d = cid ? CHARMS[cid].d : it.d;
      return `<li><div class="grow"><b>${n}${it.id === 'cookie' ? ` (${s.cookies}/${COOKIE_MAX})` : ''}</b><span class="sub">${d}</span></div><button class="btn small ${owned || maxed ? '' : 'gold'}" data-a="buy:${it.id}" ${owned || maxed || s.coins < it.price ? 'disabled' : ''}>${owned ? '있음' : maxed ? '가득' : '🪙 ' + it.price}</button></li>`;
    }).join('');
    panelBox(head + `<p class="muted">가진 동전 🪙 ${s.coins}</p><ul class="list">${items}</ul>`, [['close', '잘 먹을게']], (a) => { if (a.startsWith('buy:')) { const it = SHOP.find((q) => q.id === a.slice(4)); if (G.buy(g, it.id, it.price)) { sfx.coin(); persist(); } re(); return false; } });
  } else if (f.job === 'forge') {
    const rows = WEAPON_ORDER.filter((w) => w in s.weapons).map((w) => {
      const lv = s.weapons[w], c = FORGE[lv];
      return `<li class="${s.weapon === w ? 'on' : ''}"><div class="grow"><b>${WEAPONS[w].n}${lv ? ' +' + lv : ''}</b><span class="sub">${WEAPONS[w].d}</span></div>${s.weapon === w ? '' : `<button class="btn small" data-a="eq:${w}">들기</button>`}${c ? `<button class="btn small gold" data-a="up:${w}" ${s.ore < c.ore || s.coins < c.coin ? 'disabled' : ''}>강화 💎${c.ore} 🪙${c.coin}</button>` : '<span class="muted">최고</span>'}</li>`;
    }).join('');
    panelBox(head + `<p class="muted">달빛 광석 💎 ${s.ore} · 동전 🪙 ${s.coins} · 강화 한 번에 피해 +25%</p><ul class="list">${rows}</ul>`, [['close', '고마워']], (a) => {
      if (a.startsWith('eq:')) { s.weapon = a.slice(3); sfx.click(); persist(); re(); return false; }
      if (a.startsWith('up:')) { if (G.forge(g, a.slice(3))) { sfx.up(); persist(); } re(); return false; }
    });
  } else if (f.job === 'hint') {
    panelBox(head.replace(`<p>${say}</p>`, `<p>${HINTS[G.stageNow(g)]}</p>`), [['close', '고마워']]);
  } else if (f.job === 'mana' || f.job === 'heal') {
    const T = f.job === 'mana' ? MANA_UP : HEAL_UP, lv = f.job === 'mana' ? s.manaUp : s.healUp, c = T[lv];
    const what = f.job === 'mana' ? '마력 수련: 마력 그릇 +10' : '회복술: 회복이 빨라지고 마력을 덜 써요 (2단계는 한 번에 하트 2칸)';
    panelBox(head + `<p class="muted">${what} · 지금 ${lv}/${T.length}단계</p>`, c ? [['train', `배우기 🪙 ${c.coin}`], ['close', '다음에']] : [['close', '고마워']], (a) => {
      if (a === 'train') { if (s.coins >= c.coin) { s.coins -= c.coin; if (f.job === 'mana') s.manaUp++; else s.healUp++; sfx.up(); persist(); } else sfx.hurt(); re(); return false; }
    });
  } else {
    panelBox(head, [['close', '응']]);
  }
  for (const fc of document.querySelectorAll('#panel canvas.face')) { const d = Math.min(2, devicePixelRatio || 1); fc.width = 56 * d; fc.height = 56 * d; fc.style.width = '56px'; fc.style.height = '56px'; const x = fc.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); drawBust(x, ch(fc.dataset.f), 28, 30, 52, { t: 1, happy: true }); }
}
// ───────── 메뉴 ─────────
function openPause() {
  if (state !== 'play' && state !== 'talk' && state !== 'panel') return;
  hideTalk(); closePanel();
  state = 'pause'; const s = g.sv;
  show(`<div class="head"><h2>멈춤</h2><button class="x" data-act="resume">✕</button></div>
    <div class="stats"><div><b>${ORDER.filter((id) => s.friends.includes(id)).length}/8</b><span>친구</span></div><div><b>${G.mapPct(g)}%</b><span>지도</span></div><div><b>🪙 ${s.coins}</b><span>💎 ${s.ore}</span></div></div>
    <div class="btns col"><button class="btn block primary" data-act="resume">계속하기</button>
    <button class="btn block" data-act="gear">장비 (무기·부적)</button>
    <button class="btn block" data-act="map">지도</button>
    <button class="btn block" data-act="cookie" ${s.cookies ? '' : 'disabled'}>달빛 쿠키 먹기 (${s.cookies}개)</button>
    <button class="btn block" data-act="friends">친구와 능력</button>
    <button class="btn block" data-act="back">마지막 등불로 돌아가기</button>
    <div class="btns two"><button class="btn" data-act="help">조작</button><button class="btn" data-act="snd">${isMuted() ? '🔇 효과음' : '🔊 효과음'}</button></div>
    <button class="btn block" data-act="quit">저장하고 처음 화면으로</button></div>`, 'narrow');
  bind({
    resume, gear: openGear, map: openMap, friends: openFriends, help: () => help(openPause),
    cookie: () => { if (G.eatCookie(g)) { sfx.pop(); persist(); } openPause(); },
    back: () => { if (confirm('마지막으로 쉰 등불로 돌아갈까요?')) { G.backToLantern(g); snapCam(); play(); } },
    snd: () => { setMuted(!isMuted()); openPause(); },
    quit: () => { persist(); title(); }
  });
}
function openGear() {
  const s = g.sv, used = G.slotsUsed(g), w = G.weaponStats(g);
  const ws = WEAPON_ORDER.filter((x) => x in s.weapons).map((x) => `<li class="${s.weapon === x ? 'on' : ''}"><div class="grow"><b>${WEAPONS[x].n}${s.weapons[x] ? ' +' + s.weapons[x] : ''}</b><span class="sub">${WEAPONS[x].d}</span></div>${s.weapon === x ? '<span class="muted">드는 중</span>' : `<button class="btn small" data-act="w" data-id="${x}">들기</button>`}</li>`).join('');
  const cs = CHARM_ORDER.filter((x) => s.charms.includes(x)).map((x) => { const on = s.eq.includes(x); return `<li class="${on ? 'on' : ''}"><div class="grow"><b>${CHARMS[x].n} <span class="muted">◆${CHARMS[x].cost}</span></b><span class="sub">${CHARMS[x].d}</span></div><button class="btn small ${on ? '' : 'primary'}" data-act="c" data-id="${x}" ${!on && used + CHARMS[x].cost > s.slots ? 'disabled' : ''}>${on ? '빼기' : '달기'}</button></li>`; }).join('');
  show(`<div class="head"><h2>장비</h2><button class="x" data-act="back">✕</button></div>
    <p class="muted">공격 ${Math.round(w.dmg)} · 길이 ${w.reach.toFixed(1)}칸 · 하트 ${G.maxHp(g)} · 마력 ${G.maxMp(g)}</p>
    <h3 class="sec">무기</h3><ul class="list">${ws}</ul>
    <h3 class="sec">부적 <span class="muted">칸 ${used}/${s.slots}</span></h3><ul class="list">${cs || '<li class="muted">아직 부적이 없어요. 상자나 미유의 카페에서 찾아요.</li>'}</ul>`, 'narrow');
  bind({ back: openPause, w: (b) => { s.weapon = b.dataset.id; sfx.click(); persist(); openGear(); }, c: (b) => { if (G.toggleCharm(g, b.dataset.id)) sfx.click(); persist(); openGear(); } });
}
function openFriends() {
  const s = g.sv;
  const rows = ORDER.map((id) => { const f = FRIENDS[id], got = s.friends.includes(id), a = f.ability && ABIL[f.ability];
    return `<li class="${got ? 'on' : ''}"><canvas class="face" data-f="${id}" data-got="${got ? 1 : 0}"></canvas><div class="grow"><b>${got ? f.n : '???'}</b><span class="sub">${got ? (a ? `${a.n}: ${a.d}` : '하트 +1') : '어딘가에 갇혀 있어요'}</span></div></li>`; }).join('');
  show(`<div class="head"><h2>친구와 능력</h2><button class="x" data-act="back">✕</button></div><ul class="list">${rows}</ul>`, 'narrow');
  for (const fc of document.querySelectorAll('#screenBox canvas.face')) { const d = Math.min(2, devicePixelRatio || 1); fc.width = 44 * d; fc.height = 44 * d; fc.style.width = '44px'; fc.style.height = '44px'; const x = fc.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); if (fc.dataset.got === '1') drawBust(x, ch(fc.dataset.f), 22, 24, 40, { t: 1, happy: true }); else { x.fillStyle = '#3f3466'; x.beginPath(); x.arc(22, 22, 16, 0, 7); x.fill(); x.fillStyle = '#b3a8d4'; x.font = `800 18px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 22, 23); } }
  bind({ back: openPause });
}
function openMap() {
  if (!g) return;
  const from = state; hideTalk(); closePanel();
  state = 'map'; const s = g.sv;
  show(`<div class="head"><h2>성 지도 · ${G.mapPct(g)}%</h2><button class="x" data-act="back">✕</button></div><canvas id="mapc"></canvas>
    <p class="muted legend"><i style="background:#ffd27a"></i>등불 <i style="background:#c890ff"></i>갇힌 친구 <i style="background:#ff7b8a"></i>보스 ${s.friends.includes('nabi') || s.eq.includes('compass') ? '<i style="background:#ff9fc0"></i>보물' : ''} · 지금 <b>${AREAS[g.room.area].n} · ${g.room.name}</b></p>`, 'wide');
  const mc = $('mapc'), box = $('screenBox');
  const w = Math.min(box.clientWidth - 36, 820), cs = Math.floor(w / g.world.MX), h = cs * g.world.MY;
  const d = Math.min(2, devicePixelRatio || 1); mc.width = cs * g.world.MX * d; mc.height = h * d; mc.style.width = cs * g.world.MX + 'px'; mc.style.height = h + 'px';
  const x = mc.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.fillStyle = '#140f26'; x.fillRect(0, 0, cs * g.world.MX, h);
  drawMap(x, g, 0, 0, cs, { items: s.friends.includes('nabi'), compass: s.eq.includes('compass') });
  bind({ back: () => (from === 'pause' ? openPause() : play()) });
}
// ───────── 그리기 ─────────
let toastT = 0, toastS = '';
function toastMsg(s) { toastS = s; toastT = 2.6; }
function render() {
  const { W, H, TS, vh } = L, D = cv.DPR;
  ctx.setTransform(D, 0, 0, D, 0, 0);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, vh); ctx.clip();
  const sx = shake > 0 ? (Math.random() - 0.5) * shake * TS * 0.6 : 0, sy = shake > 0 ? (Math.random() - 0.5) * shake * TS * 0.6 : 0;
  drawBack(ctx, g, cam, TS, W, vh, t);
  const ox = Math.round(-cam.x * TS + sx), oy = Math.round(-cam.y * TS + sy);
  ctx.setTransform(D * TS, 0, 0, D * TS, ox * D, oy * D);
  const x0 = Math.floor(cam.x) - 1, y0 = Math.floor(cam.y) - 1, x1 = Math.ceil(cam.x + W / TS) + 1, y1 = Math.ceil(cam.y + vh / TS) + 1;
  drawZones(ctx, g, t);
  drawEnts(ctx, g, t);
  for (const f of g.foes) drawFoe(ctx, f, t);
  if (g.boss) drawBoss(ctx, g.boss, t, g);
  drawDrops(ctx, g, t);
  drawHero(ctx, g, t, g.p.atk > 0 ? G.atkBox(g) : null, WEAPONS[g.sv.weapon].col);
  drawTiles(ctx, g, x0, y0, x1, y1, t);
  drawShots(ctx, g, t);
  for (const f of fx) { ctx.globalAlpha = Math.max(0, f.life / f.max); ctx.fillStyle = f.col; ctx.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); }
  ctx.globalAlpha = 1;
  // 어두운 곳 (지하) 은 루 둘레만 밝게
  ctx.setTransform(D, 0, 0, D, 0, 0);
  if (g.room.area === 'D' || g.room.area === 'E' || g.room.area === 'G') {
    const px = (g.p.x + 0.35 - cam.x) * TS, py = (g.p.y + 0.7 - cam.y) * TS;
    const gr = ctx.createRadialGradient(px, py, TS * 3, px, py, TS * 12);
    gr.addColorStop(0, 'rgba(10,6,20,0)'); gr.addColorStop(1, 'rgba(10,6,20,.55)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, vh);
  }
  for (const q of texts) label(ctx, q.s, (q.x - cam.x) * TS, (q.y - cam.y) * TS, { size: Math.max(12, TS * 0.55), color: q.col, lw: 3 });
  // 상호작용 표시
  const n = g.p.near;
  if (n && state === 'play') { const s = n.t === 'lantern' ? '쉬기' : n.t === 'sign' ? '읽기' : '말 걸기'; label(ctx, (L.touch ? '▲ ' : '↑ ') + s, (g.p.x + 0.35 - cam.x) * TS, (g.p.y - 0.6 - cam.y) * TS, { size: 14, color: C.gold }); }
  ctx.restore();
  hud();
  if (L.touch && (state === 'play' || state === 'talk' || state === 'panel')) pad();
}
function hud() {
  const s = g.sv, p = g.p, top = 52;
  // 하트
  const mh = G.maxHp(g), hs = 11;
  for (let i = 0; i < mh; i++) { const x = 18 + i * (hs * 2.1), y = top; heart(ctx, x, y, hs * 0.75, i < p.hp ? '#ff9fc0' : 'rgba(255,255,255,.18)'); }
  const hk = s.hs % HEART_SHARDS; if (hk) label(ctx, `+${hk}/${HEART_SHARDS}`, 18 + mh * hs * 2.1 + 8, top, { size: 11, color: C.pink, align: 'left', lw: 3 });
  // 마력
  const mm = G.maxMp(g), bw = Math.min(160, mm * 2.6);
  ctx.fillStyle = 'rgba(20,12,40,.7)'; ctx.fillRect(10, top + 14, bw + 4, 10);
  ctx.fillStyle = '#8fc4f0'; ctx.fillRect(12, top + 16, bw * Math.min(1, p.mp / mm), 6);
  if (p.healT > 0) { ctx.fillStyle = '#6fdc8c'; ctx.fillRect(12, top + 16, bw * Math.min(1, p.mp / mm) * (1 - p.healT), 6); }
  label(ctx, `🪙 ${s.coins}`, 12, top + 38, { size: 13, color: C.gold, align: 'left', lw: 3 });
  // 미니맵 (오른쪽 위)
  const ms = L.W < 500 ? 10 : 13, mw = ms * 7, mhh = ms * 5, mx = L.W - mw - 10, my = 46;
  ctx.save(); ctx.fillStyle = 'rgba(20,12,40,.75)'; ctx.fillRect(mx - 2, my - 2, mw + 4, mhh + 4); ctx.beginPath(); ctx.rect(mx, my, mw, mhh); ctx.clip();
  const pcx = (p.x / 20), pcy = (p.y / 12);
  drawMap(ctx, g, mx + mw / 2 - pcx * ms, my + mhh / 2 - pcy * ms, ms, { items: s.friends.includes('nabi'), compass: s.eq.includes('compass') });
  ctx.restore();
  ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(mx - 2, my - 2, mw + 4, mhh + 4);
  // 지도 버튼
  const mb = L.mapBtn; mb.x = L.W - 60 - 50; ctx.fillStyle = 'rgba(34,26,59,.9)'; ctx.strokeStyle = C.line; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(mb.x, mb.y, mb.w, mb.h, 10) : ctx.rect(mb.x, mb.y, mb.w, mb.h); ctx.fill(); ctx.stroke();
  label(ctx, '🗺', mb.x + mb.w / 2, mb.y + mb.h / 2 + 1, { size: 16, stroke: false });
  // 보스 체력
  const b = g.boss;
  if (b && !b.dying) { const w = Math.min(L.W - 40, 420), x = (L.W - w) / 2, y = L.vh - 26; ctx.fillStyle = 'rgba(20,12,40,.8)'; ctx.fillRect(x - 3, y - 3, w + 6, 14); ctx.fillStyle = b.rage ? '#ff7b8a' : '#e0588a'; ctx.fillRect(x, y, w * Math.max(0, b.hp / b.max), 8); label(ctx, b.n, L.W / 2, y - 12, { size: 13, color: '#fff' }); }
  // 큰 글씨
  if (banner) { const a = Math.min(1, banner.t * 2); ctx.globalAlpha = a; label(ctx, banner.s, L.W / 2, L.vh * (banner.say ? 0.3 : 0.24), { size: banner.say ? 16 : 26, color: banner.boss ? '#ff9fc0' : '#fff', lw: 5 }); if (banner.sub) label(ctx, banner.sub, L.W / 2, L.vh * 0.24 + 28, { size: 14, color: C.muted }); ctx.globalAlpha = 1; }
  if (toastT > 0) { toastT -= 1 / 60; ctx.globalAlpha = Math.min(1, toastT * 2); const y = L.vh - (b ? 60 : 34); ctx.font = `700 14px ${FONT}`; const w = ctx.measureText(toastS).width + 28; ctx.fillStyle = 'rgba(20,12,40,.85)'; ctx.fillRect(L.W / 2 - w / 2, y - 15, w, 30); label(ctx, toastS, L.W / 2, y, { size: 14, color: '#fff', stroke: false }); ctx.globalAlpha = 1; }
  if (p.dead > 0) { ctx.fillStyle = `rgba(10,6,20,${0.6 * (1 - p.dead / 1.6)})`; ctx.fillRect(0, 0, L.W, L.vh); }
}
function pad() {
  if (L.port) { ctx.fillStyle = '#140f26'; ctx.fillRect(0, L.vh, L.W, L.padH); ctx.fillStyle = C.line; ctx.fillRect(0, L.vh, L.W, 1); }
  const st = L.stick;
  let sx = st.x, sy = st.y;
  for (const tt of touches.values()) if (tt.kind === 'stick') { sx = tt.x0; sy = tt.y0; }
  ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.beginPath(); ctx.arc(sx, sy, st.r, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.arc(sx + stickV.x * st.r * 0.6, sy + stickV.y * st.r * 0.6, st.r * 0.42, 0, 7); ctx.fill();
  const A = G.ab(g);
  for (const [k, b] of Object.entries(L.btn)) {
    if (k === 'talk' && !g.p.near) continue;
    if (k === 'dash' && !A.dash) continue;
    if (k === 'skill' && !A.slam && !A.fire) continue;
    const on = keys.has(k);
    ctx.fillStyle = on ? 'rgba(255,159,192,.45)' : k === 'jump' ? 'rgba(224,88,138,.32)' : 'rgba(255,255,255,.1)';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; ctx.stroke();
    label(ctx, k === 'skill' && A.slam && !A.fire ? '찍기' : k === 'skill' && A.fire ? '여우불' : b.t, b.x, b.y, { size: Math.round(b.r * 0.42), color: '#fff', lw: 3 });
  }
}
// ───────── 시험용 ─────────
window.__kc = { get g() { return g; }, G, start: startSlot, title, get state() { return state; }, openMap, openPause, camp, restAt };
title();
