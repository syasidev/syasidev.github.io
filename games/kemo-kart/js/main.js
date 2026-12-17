// 케모미미 카트: 화면, 입력, 그리기, 저장
import { RACERS, TRACKS, THEMES, CUPS, CLASSES, LAPS, POINTS, ITEMS } from './data.js';
import { newRace, step, results, ranks, setSeed, K } from './game.js';
import { nearest } from './track.js';
import { drawChibi, PALETTES, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, pauseButton, canvas, paint, load, save, loop, label, isTouch, clamp, C } from '../../../assets/kemo/ui.js';
import { sfx, beep, noise } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_kart_save_v1', BEST_KEY = 'kemo_kart_best';
const $ = (id) => document.getElementById(id);
const app = { mode: 'title', G: null, t: 0, cam: { x: 0, y: 0, a: 0 }, save: Object.assign({ hero: 0, cls: 1, trophy: {}, best: {} }, load(SAVE_KEY, {})) };
window.__kk = app;
let V = { z: 1, btns: [], touch: false };
let ready = false;
const cvs = canvas('cv', () => { if (ready) layout(); });
const ctx = cvs.ctx;

const TROPHY = ['', '🥇', '🥈', '🥉'];
function trophyCount() { return Object.values(app.save.trophy).filter((v) => v >= 1 && v <= 3).length; }
function persist() { save(SAVE_KEY, app.save); save(BEST_KEY, trophyCount()); }
function cupOpen(ci) { return ci === 0 || Object.keys(app.save.trophy).some((k) => k.startsWith('0:')); }
const fmtT = (t) => { if (t == null) return '-'; const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(2).padStart(5, '0')}`; };

// ───────────── 배치와 입력 ─────────────
function layout() {
  const W = cvs.W, H = cvs.H;
  V.touch = isTouch();
  V.z = clamp(Math.min(W, H) / 560, 0.55, 1.3);
  V.btns = [];
  if (V.touch) {
    const r = clamp(Math.min(W, H) * 0.11, 34, 50), by = H - r - 20;
    V.btns = [
      { k: 'left', x: r + 16, y: by, r, label: '◀' },
      { k: 'right', x: r * 3 + 30, y: by, r, label: '▶' },
      { k: 'drift', x: W - r - 16, y: by, r: r * 1.1, label: '드리프트' },
      { k: 'item', x: W - r * 1.1 - 16, y: by - r * 2.6, r: r * 0.9, label: '아이템' },
      { k: 'brake', x: W - r * 3.4 - 22, y: by - r * 2.6, r: r * 0.75, label: '브레이크' }
    ];
  }
}
const keys = {};
let itemPressed = false;
const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'brake', KeyS: 'brake', ShiftLeft: 'drift', ShiftRight: 'drift', KeyX: 'drift', KeyC: 'drift', Space: 'item', KeyZ: 'item' };
window.addEventListener('keydown', (e) => {
  const k = KEYMAP[e.code];
  if (k) { e.preventDefault(); if (k === 'item' && !e.repeat) itemPressed = true; keys[k] = true; }
  if ((e.code === 'Escape' || e.code === 'KeyP') && app.mode === 'play') pauseScreen();
});
window.addEventListener('keyup', (e) => { const k = KEYMAP[e.code]; if (k) keys[k] = false; });
const touches = new Map();
function touchState() {
  const st = {};
  for (const p of touches.values()) {
    let best = null, bd = 1e9;
    for (const b of V.btns) { const d = Math.hypot(p.x - b.x, p.y - b.y); if (d < b.r * 1.4 && d < bd) { bd = d; best = b; } }
    if (best) st[best.k] = true;
  }
  return st;
}
function onPtr(e) {
  if (e.pointerType === 'mouse') return;
  e.preventDefault();
  const was = touchState().item;
  if (e.type === 'pointerup' || e.type === 'pointercancel') touches.delete(e.pointerId);
  else touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (touchState().item && !was) itemPressed = true;
}
['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((t) => cvs.cv.addEventListener(t, onPtr, { passive: false }));
function input() {
  const ts = touchState();
  const l = keys.left || ts.left, r = keys.right || ts.right;
  const c = { steer: (r ? 1 : 0) - (l ? 1 : 0), gas: true, brake: !!(keys.brake || ts.brake), drift: !!(keys.drift || ts.drift), item: itemPressed };
  itemPressed = false;
  return c;
}

// ───────────── 창 ─────────────
function titleScreen() {
  app.mode = 'title'; pauseButton(false); app.G = null;
  const sv = app.save;
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">케모미미</div>
    <h1>카트 <em>그랑프리</em></h1>
    <p class="lead">케모미미 친구들과 카트 경주! 드리프트로 코너를 돌아 부스트를 얻고, 아이템 상자로 역전하세요.</p>
    <div class="stats"><div><b>${trophyCount()}</b><span>트로피</span></div><div><b>${RACERS[sv.hero].name}</b><span>내 선수</span></div><div><b>${CLASSES[sv.cls].name}</b><span>속도</span></div></div>
    <div class="btns col"><button class="btn primary block" data-act="gp">그랑프리</button><button class="btn block" data-act="free">자유 주행 (기록 도전)</button><button class="btn block" data-act="help">하는 방법</button></div>
  </div>`, 'narrow');
  paint($('pv'), 240, 110, (x) => { drawKartIcon(x, 70, 70, RACERS[sv.hero], 1.6, -0.3); drawKartIcon(x, 170, 60, RACERS[(sv.hero + 2) % 6], 1.3, -0.2); });
  bind({ gp: () => racerScreen('gp'), free: () => racerScreen('free'), help: () => helpScreen(titleScreen) });
}

function helpScreen(back) {
  const t = isTouch();
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>운전</h3>
      <p>카트는 저절로 달려요. ${t ? '왼쪽 아래 ◀ ▶로 꺾고, 오른쪽 아래 버튼으로 드리프트·브레이크·아이템을 써요.' : '← →(A D)로 꺾고, ↓(S)는 브레이크, Shift(X)는 드리프트, 스페이스(Z)는 아이템. P는 일시정지.'}</p>
      <h3>드리프트 부스트</h3>
      <p>꺾으면서 드리프트를 누르고 있으면 바퀴에서 불꽃이 튀어요. <b style="color:#8fc4f0">파란 불꽃</b>에서 떼면 짧은 부스트, <b style="color:#ff9fc0">분홍 불꽃</b>까지 버티면 긴 부스트!</p>
      <h3>아이템</h3>
      <ul>${Object.values(ITEMS).map((it) => `<li>${it.emoji} <b>${it.name}</b> — ${it.desc}</li>`).join('')}</ul>
      <h3>그랑프리</h3>
      <p>컵마다 3번 달려서 점수(${POINTS.join('·')})를 모아요. 1~3등이면 트로피! 풀잎 컵에서 트로피를 받으면 별빛 컵이 열려요.</p>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}

function racerScreen(mode) {
  app.mode = 'menu'; app.menuMode = mode;
  const sv = app.save;
  const bar = (v) => `<span style="display:inline-block;vertical-align:middle;width:56px;height:5px;border-radius:3px;background:var(--line)"><span style="display:block;width:${Math.round(clamp((v - 0.88) / 0.24, 0.1, 1) * 100)}%;height:100%;border-radius:3px;background:var(--pink)"></span></span>`;
  show(`<div class="head"><h2>선수 고르기</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(120px,1fr))">${RACERS.map((R, i) => `<button class="tile ${sv.hero === i ? 'on' : ''}" data-act="pick" data-i="${i}"><canvas class="rc" data-i="${i}"></canvas><b>${R.name}</b><div class="muted" style="font-size:11px;line-height:1.5">${R.desc}</div><div style="font-size:10px;text-align:left;line-height:1.4" class="muted">속도 ${bar(R.spd)}<br>가속 ${bar(R.acc)}<br>코너 ${bar(R.hnd)}</div></button>`).join('')}</div>
    <p class="muted" style="margin:14px 0 6px;font-size:13px">속도</p>
    <div class="tabs">${CLASSES.map((c, i) => `<button class="tab" data-act="cls" data-i="${i}" aria-pressed="${sv.cls === i}">${c.name}</button>`).join('')}</div>
    <button class="btn primary block" data-act="next">다음</button>`, 'narrow');
  document.querySelectorAll('canvas.rc').forEach((c) => paint(c, 90, 60, (x) => drawKartIcon(x, 45, 34, RACERS[+c.dataset.i], 1.3, -0.25)));
  bind({
    back: titleScreen,
    pick: (b) => { sv.hero = +b.dataset.i; persist(); racerScreen(mode); },
    cls: (b) => { sv.cls = +b.dataset.i; persist(); racerScreen(mode); },
    next: () => mode === 'gp' ? cupScreen() : trackScreen()
  });
}

function cupScreen() {
  const sv = app.save;
  show(`<div class="head"><h2>컵 고르기 <span class="muted" style="font-size:14px">${CLASSES[sv.cls].name}</span></h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <ul class="list">${CUPS.map((cu, ci) => {
      const op = cupOpen(ci), tr = CLASSES.map((c, k) => TROPHY[sv.trophy[ci + ':' + k]] || '·').join(' ');
      return `<li><div style="font-size:28px">${op ? cu.emoji : '🔒'}</div><div class="grow"><b>${cu.name}</b><span class="sub">${cu.tracks.map((t) => TRACKS[t].name).join(' · ')}</span><span class="sub">느긋·보통·쌩쌩 ${tr}</span></div><button class="btn small primary" data-act="go" data-i="${ci}" ${op ? '' : 'disabled'}>출발</button></li>`;
    }).join('')}</ul>
    ${cupOpen(1) ? '' : '<p class="muted" style="font-size:13px;margin:10px 0 0">풀잎 컵에서 트로피를 받으면 별빛 컵이 열려요.</p>'}`, 'narrow');
  bind({ back: () => racerScreen('gp'), go: (b) => { app.gp = { cup: +b.dataset.i, race: 0, pts: {} }; startRace(CUPS[app.gp.cup].tracks[0]); } });
}

function trackScreen() {
  const sv = app.save;
  show(`<div class="head"><h2>트랙 고르기 <span class="muted" style="font-size:14px">${CLASSES[sv.cls].name}</span></h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <ul class="list">${TRACKS.map((T, i) => {
      const b = sv.best[T.id + ':' + sv.cls], op = cupOpen(Math.floor(i / 3));
      return `<li><canvas class="tm" data-i="${i}"></canvas><div class="grow"><b>${T.name}</b><span class="sub">최고 기록 ${b ? fmtT(b.race) : '-'} · 한 바퀴 ${b ? fmtT(b.lap) : '-'}</span></div><button class="btn small primary" data-act="go" data-i="${i}" ${op ? '' : 'disabled'}>${op ? '달리기' : '🔒'}</button></li>`;
    }).join('')}</ul>`, 'narrow');
  document.querySelectorAll('canvas.tm').forEach((c) => paint(c, 60, 44, (x) => drawMini(x, +c.dataset.i, 60, 44)));
  bind({ back: () => racerScreen('free'), go: (b) => { app.gp = null; startRace(+b.dataset.i); } });
}

import { buildTrack } from './track.js';
const trCache = {};
function trackOf(i) { return trCache[i] || (trCache[i] = buildTrack(TRACKS[i])); }
function drawMini(x, ti, w, h, G) {
  const TR = trackOf(ti), b = TR.box, s = Math.min((w - 8) / (b.maxX - b.minX), (h - 8) / (b.maxY - b.minY));
  const ox = (w - (b.maxX - b.minX) * s) / 2 - b.minX * s, oy = (h - (b.maxY - b.minY) * s) / 2 - b.minY * s;
  x.strokeStyle = THEMES[TRACKS[ti].theme].edge2; x.lineWidth = 3; x.lineJoin = 'round';
  x.beginPath(); TR.pts.forEach((p, i) => i ? x.lineTo(p.x * s + ox, p.y * s + oy) : x.moveTo(p.x * s + ox, p.y * s + oy)); x.closePath(); x.stroke();
  if (G) for (const k of G.karts) { x.fillStyle = k.me ? '#fff' : k.R.kart; x.beginPath(); x.arc(k.x * s + ox, k.y * s + oy, k.me ? 4 : 3, 0, Math.PI * 2); x.fill(); if (k.me) { x.strokeStyle = '#1a1430'; x.lineWidth = 1.5; x.stroke(); } }
}

function startRace(ti) {
  const sv = app.save;
  setSeed((Date.now() & 0xffff) + ti);
  app.G = newRace(ti, sv.cls, sv.hero);
  const me = app.G.karts.find((k) => k.me);
  app.cam = { x: me.x, y: me.y, a: me.a };
  app.decor = makeDecor(app.G);
  app.fx = []; app.msg = null; app.roll = 0;
  for (const k in keys) keys[k] = false; touches.clear();
  hide(); app.mode = 'play'; pauseButton(true, pauseScreen); clock.reset();
}

function pauseScreen() {
  if (app.mode !== 'play') return;
  app.mode = 'pause'; pauseButton(false);
  show(`<div class="head"><h2>잠깐 쉬어요</h2></div>
    <p class="muted" style="margin:0 0 12px">${app.G.T.name}${app.gp ? ` · ${CUPS[app.gp.cup].name} ${app.gp.race + 1}/3` : ''}</p>
    <div class="btns col"><button class="btn primary block" data-act="resume">계속하기</button>${app.gp ? '' : '<button class="btn block" data-act="retry">처음부터</button>'}<button class="btn block" data-act="help">하는 방법</button><button class="btn block danger" data-act="quit">그만두기</button></div>`, 'narrow');
  bind({ resume, retry: () => startRace(app.G.ti), help: () => helpScreen(() => { app.mode = 'play'; pauseScreen(); }), quit: titleScreen });
}
function resume() { hide(); app.mode = 'play'; pauseButton(true, pauseScreen); clock.reset(); }

function resultScreen() {
  app.mode = 'menu'; pauseButton(false);
  const G = app.G, R = results(G), sv = app.save;
  const mine = R.find((r) => r.k.me);
  let extra = '', btns = '';
  if (app.gp) {
    const gp = app.gp;
    R.forEach((r) => { gp.pts[r.k.ri] = (gp.pts[r.k.ri] || 0) + POINTS[r.rank]; });
    gp.race++;
    const table = RACERS.map((Rc, i) => ({ i, p: gp.pts[i] || 0 })).sort((a, b) => b.p - a.p);
    extra = `<p class="muted" style="margin:12px 0 6px;font-size:13px">${CUPS[gp.cup].name} 점수 (${gp.race}/3)</p><ul class="list">${table.map((t, j) => `<li class="${t.i === sv.hero ? 'on' : ''}" style="padding:5px 10px"><b style="width:24px">${j + 1}</b><div class="grow"><b>${RACERS[t.i].name}</b></div><b class="gold">${t.p}점</b></li>`).join('')}</ul>`;
    if (gp.race >= 3) {
      const place = table.findIndex((t) => t.i === sv.hero) + 1;
      const key = gp.cup + ':' + sv.cls, old = sv.trophy[key];
      if (place <= 3 && (!old || place < old)) sv.trophy[key] = place;
      persist();
      btns = `<button class="btn primary block" data-act="cupEnd" data-p="${place}">결과 보기</button>`;
    } else btns = `<button class="btn primary block" data-act="next">다음 경주: ${TRACKS[CUPS[gp.cup].tracks[gp.race]].name}</button>`;
  } else {
    const key = G.T.id + ':' + sv.cls, old = sv.best[key] || {};
    const lap = mine.best, race = mine.k.fin;
    let nb = '';
    if (race != null && (!old.race || race < old.race)) { old.race = race; nb += ' 최고 기록!'; }
    if (lap != null && (!old.lap || lap < old.lap)) { old.lap = lap; }
    sv.best[key] = old; persist();
    extra = `<div class="stats" style="margin-top:12px"><div><b>${fmtT(race)}</b><span>기록${nb}</span></div><div><b>${fmtT(lap)}</b><span>가장 빠른 바퀴</span></div><div><b>${fmtT(old.race)}</b><span>최고 기록</span></div></div>`;
    btns = `<div class="btns two"><button class="btn primary" data-act="retry">다시 달리기</button><button class="btn" data-act="tracks">트랙 고르기</button></div>`;
  }
  show(`<div class="head"><h2>${G.T.name} 결과</h2></div>
    <p class="big" style="text-align:center;margin:0 0 8px">${mine.rank + 1}<small>등</small></p>
    <ul class="list">${R.map((r) => `<li class="${r.k.me ? 'on' : ''}" style="padding:5px 10px"><b style="width:24px">${r.rank + 1}</b><canvas class="rk" data-i="${r.k.ri}"></canvas><div class="grow"><b>${r.k.R.name}</b></div><span class="muted" style="font-size:13px">${r.k.fin != null ? fmtT(r.t) : '달리는 중'}</span>${app.gp ? `<b class="gold" style="width:40px;text-align:right">+${POINTS[r.rank]}</b>` : ''}</li>`).join('')}</ul>
    ${extra}<div style="margin-top:14px">${btns}</div>`, 'narrow');
  document.querySelectorAll('canvas.rk').forEach((c) => paint(c, 36, 26, (x) => drawKartIcon(x, 18, 14, RACERS[+c.dataset.i], 0.6, -0.2)));
  bind({
    next: () => startRace(CUPS[app.gp.cup].tracks[app.gp.race]),
    cupEnd: (b) => cupEndScreen(+b.dataset.p),
    retry: () => startRace(G.ti), tracks: trackScreen
  });
  mine.rank < 3 ? sfx.win() : sfx.lose();
}

function cupEndScreen(place) {
  const gp = app.gp, sv = app.save;
  show(`<div class="title">
    <div style="font-size:72px;line-height:1.1">${place <= 3 ? TROPHY[place] : '🏁'}</div>
    <h1>${CUPS[gp.cup].name} ${place}위</h1>
    <p class="lead">${place === 1 ? '우승! 최고의 드라이버예요!' : place <= 3 ? '트로피 획득! 다음엔 1등을 노려봐요.' : '아쉬워요. 드리프트 부스트를 노려 보세요!'}${place <= 3 && gp.cup === 0 && sv.cls >= 0 ? '<br>별빛 컵이 열렸어요!' : ''}</p>
    <canvas id="pv"></canvas>
    <div class="btns col" style="margin-top:12px"><button class="btn primary block" data-act="again">다시 도전</button><button class="btn block" data-act="cups">컵 고르기</button></div>
  </div>`, 'narrow');
  paint($('pv'), 140, 100, (x) => drawChibi(x, PALETTES[RACERS[sv.hero].pal], 70, 96, 86, { t: 1, arms: place <= 3 ? 'up' : 'down', happy: place <= 3, lose: place > 3 }));
  bind({ again: () => { app.gp = { cup: gp.cup, race: 0, pts: {} }; startRace(CUPS[gp.cup].tracks[0]); }, cups: cupScreen });
  if (place <= 3) setTimeout(() => sfx.up(), 300);
}

// ───────────── 소리와 효과 ─────────────
function events(ev) {
  const G = app.G;
  for (const e of ev) {
    const mine = e.k && e.k.me;
    if (e.type === 'count') beep(520, 0.15, { type: 'square', vol: 0.08 });
    else if (e.type === 'go') { beep(1040, 0.35, { type: 'square', vol: 0.1 }); msg('출발!', C.gold); }
    else if (e.type === 'box') { beep(880, 0.08, { type: 'triangle', vol: 0.08 }); app.roll = 0.9; }
    else if (e.type === 'boost' && mine) noise(0.35, { freq: 900, vol: 0.1 });
    else if (e.type === 'spin') { if (mine) sfx.hurt(); else if (near(e.k)) beep(300, 0.2, { type: 'sine', to: 120, vol: 0.06 }); }
    else if (e.type === 'lap') { sfx.coin(); msg(`${e.k.lap + 1}바퀴째`, C.text); }
    else if (e.type === 'final') { sfx.up(); msg('마지막 바퀴!', C.pink); }
    else if (e.type === 'finish' && mine) { sfx.win(); msg(`골인! ${e.k.rank + 1}등`, C.gold); }
    else if ((e.type === 'drop' || e.type === 'throw') && mine) beep(600, 0.1, { type: 'sine', to: 900, vol: 0.08 });
    else if (e.type === 'star' && mine) sfx.up();
    else if (e.type === 'pop') app.fx.push({ x: e.x, y: e.y, t: 0 });
    else if (e.type === 'bump') { if (!app.bumpT || app.t - app.bumpT > 0.3) { app.bumpT = app.t; noise(0.08, { freq: 300, vol: 0.06 }); } }
  }
}
function near(k) { const me = app.G.karts.find((q) => q.me); return Math.hypot(k.x - me.x, k.y - me.y) < 500; }
function msg(text, col) { app.msg = { text, col, t: 0 }; }

// ───────────── 장식 ─────────────
function makeDecor(G) {
  const TR = G.TR, b = TR.box, out = [];
  let s = G.ti * 977 + 13; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let n = 0; n < 1400 && out.length < 140; n++) {
    const x = b.minX - 300 + r() * (b.maxX - b.minX + 600), y = b.minY - 300 + r() * (b.maxY - b.minY + 600);
    const nr = nearest(TR, x, y);
    if (nr.d > G.T.w / 2 + 50) out.push({ x, y, s: 0.7 + r() * 0.6, v: r() });
  }
  return out;
}
function drawDecor(d, th, t) {
  const x = d.x, y = d.y, s = d.s;
  if (th.deco === 'tree' || th.deco === 'pine') {
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x + 6, y + 6, 26 * s, 20 * s, 0, 0, Math.PI * 2); ctx.fill();
    if (th.deco === 'tree') { ctx.fillStyle = '#2f6a3a'; ctx.beginPath(); ctx.arc(x, y, 24 * s, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#4a9a55'; ctx.beginPath(); ctx.arc(x - 6 * s, y - 6 * s, 14 * s, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.fillStyle = '#3a6a5a'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x, y, (24 - i * 7) * s, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = i ? '#f3f6ff' : '#4a8a70'; } }
  } else if (th.deco === 'candy') {
    ctx.fillStyle = ['#ffd27a', '#8fc4f0', '#fff6d8', '#b99cff'][Math.floor(d.v * 4)];
    ctx.beginPath(); ctx.arc(x, y, 16 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e0588a'; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.arc(x, y, 9 * s, 0, Math.PI * 1.5); ctx.stroke();
  } else if (th.deco === 'palm') {
    if (d.v < 0.5) { ctx.fillStyle = th.water; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.ellipse(x, y, 60 * s, 34 * s, d.v * 6, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
    else { ctx.fillStyle = '#3a8a4a'; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + d.v; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 14 * s, y + Math.sin(a) * 14 * s, 16 * s, 6 * s, a, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = '#8a6448'; ctx.beginPath(); ctx.arc(x, y, 5 * s, 0, Math.PI * 2); ctx.fill(); }
  } else if (th.deco === 'lamp') {
    const on = 0.6 + 0.4 * Math.sin(t * 2 + d.v * 9);
    ctx.fillStyle = `rgba(255,210,122,${0.12 * on})`; ctx.beginPath(); ctx.arc(x, y, 40 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.v < 0.5 ? '#3a3360' : '#4a3a70'; rr(ctx, x - 22 * s, y - 16 * s, 44 * s, 32 * s, 4); ctx.fill();
    ctx.fillStyle = '#ffd27a'; for (let i = 0; i < 4; i++) if ((i + Math.floor(d.v * 7)) % 3) ctx.fillRect(x - 16 * s + i * 9 * s, y - 8 * s, 5 * s, 5 * s);
  } else if (th.deco === 'star') {
    ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.5 * Math.abs(Math.sin(t * 1.5 + d.v * 20))})`;
    ctx.beginPath(); ctx.arc(x, y, 2.5 * s, 0, Math.PI * 2); ctx.fill();
  }
}

// ───────────── 카트 그림 ─────────────
function drawKartBody(c, R, sc, o = {}) {
  const pal = PALETTES[R.pal];
  c.save(); c.scale(sc, sc);
  // 그림자
  c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, -17, -10, 38, 24, 8); c.fill();
  // 바퀴
  c.fillStyle = '#1a1430';
  for (const [wx, wy] of [[-14, -14], [8, -14], [-14, 9], [8, 9]]) { rr(c, wx, wy, 10, 5, 2); c.fill(); }
  // 몸체
  c.fillStyle = o.star ? `hsl(${(app.t * 600) % 360},90%,65%)` : R.kart;
  rr(c, -18, -10, 36, 20, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,.3)'; rr(c, 6, -7, 10, 14, 4); c.fill();
  c.fillStyle = 'rgba(0,0,0,.18)'; rr(c, -18, -10, 6, 20, 3); c.fill();
  // 머리 (위에서 본 모습)
  c.fillStyle = pal.hair; c.beginPath(); c.arc(-3, 0, 8.5, 0, Math.PI * 2); c.fill();
  c.fillStyle = pal.hair2;
  const ears = pal.animal === 'rabbit' ? [[-10, -5, -18, -7], [-10, 5, -18, 7]] : [[-1, -7, -6, -12], [-1, 7, -6, 12]];
  for (const [ax, ay, bx, by] of ears) { c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo(ax - 5, ay * 0.6); c.closePath(); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(0, -3, 2.5, 0, Math.PI * 2); c.fill();
  c.restore();
}
function drawKartIcon(c, x, y, R, sc, a) { c.save(); c.translate(x, y); c.rotate(a); drawKartBody(c, R, sc); c.restore(); }

function drawKart(k) {
  ctx.save(); ctx.translate(k.x, k.y);
  const a = k.a + k.spinA + (k.drift > 0 ? k.driftDir * 0.35 : 0);
  ctx.rotate(a);
  // 부스트 불꽃
  if (k.boost > 0) {
    for (let i = 0; i < 3; i++) { ctx.fillStyle = ['#ffd27a', '#ff9f5a', '#ff6b8a'][i]; ctx.beginPath(); ctx.ellipse(-24 - i * 6 - Math.random() * 6, 0, 10 - i * 2, 6 - i * 1.5, 0, 0, Math.PI * 2); ctx.fill(); }
  }
  if (k.star > 0) { ctx.fillStyle = `hsla(${(app.t * 600) % 360},90%,70%,.35)`; ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill(); }
  // 드리프트 불꽃
  if (k.drift > 0.2) {
    const col = k.drift >= 1.6 ? '#ff9fc0' : k.drift >= 0.7 ? '#8fc4f0' : '#f3efff';
    ctx.fillStyle = col;
    for (const wy of [-13, 12]) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-20 - Math.random() * 10, wy + (Math.random() - 0.5) * 6, 1.5 + Math.random() * 2.5, 0, Math.PI * 2); ctx.fill(); }
  }
  if (k.inv > 0 && k.spin <= 0 && Math.floor(app.t * 12) % 2) ctx.globalAlpha = 0.5;
  drawKartBody(ctx, k.R, 1, { star: k.star > 0 });
  ctx.restore();
}

function drawBox(b) {
  if (b.t > 0) return;
  ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(app.t * 1.5);
  const g = ctx.createLinearGradient(-12, -12, 12, 12);
  g.addColorStop(0, `hsl(${(app.t * 120) % 360},80%,70%)`); g.addColorStop(1, `hsl(${(app.t * 120 + 120) % 360},80%,70%)`);
  ctx.fillStyle = g; ctx.globalAlpha = 0.9; rr(ctx, -12, -12, 24, 24, 5); ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  ctx.rotate(-app.t * 1.5 + app.cam.a + Math.PI / 2);
  label(ctx, '?', 0, 1, { size: 16, color: '#fff', lw: 3 });
  ctx.restore();
}

function drawTrack(G) {
  const TR = G.TR, th = THEMES[G.T.theme], w = G.T.w;
  const path = () => { ctx.beginPath(); TR.pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); };
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  path(); ctx.strokeStyle = th.edge; ctx.lineWidth = w + 16; ctx.stroke();
  ctx.setLineDash([22, 22]); ctx.strokeStyle = th.edge2; ctx.stroke(); ctx.setLineDash([]);
  path(); ctx.strokeStyle = th.road; ctx.lineWidth = w; ctx.stroke();
  if (G.T.theme === 'star') { ctx.strokeStyle = 'rgba(255,159,192,.12)'; ctx.lineWidth = w * 0.6; ctx.stroke(); ctx.strokeStyle = 'rgba(143,196,240,.12)'; ctx.lineWidth = w * 0.25; ctx.stroke(); }
  ctx.setLineDash([18, 26]); ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 3; path(); ctx.stroke(); ctx.setLineDash([]);
  // 출발선
  const p = TR.pts[0];
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
  const cells = 8, cw = w / cells;
  for (let i = 0; i < cells; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? '#1a1430' : '#fff'; ctx.fillRect(j * 8 - 8, -w / 2 + i * cw, 8, cw); }
  ctx.restore();
}

function toScreen(x, y) {
  const cam = app.cam, dx = x - cam.x, dy = y - cam.y, r = -cam.a - Math.PI / 2;
  const cx = Math.cos(r) * dx - Math.sin(r) * dy, cy = Math.sin(r) * dx + Math.cos(r) * dy;
  return [cvs.W / 2 + cx * V.z, cvs.H * 0.62 + cy * V.z];
}

function drawScene() {
  const G = app.G, th = THEMES[G.T.theme], W = cvs.W, H = cvs.H, cam = app.cam;
  ctx.fillStyle = th.ground; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H * 0.62); ctx.scale(V.z, V.z); ctx.rotate(-cam.a - Math.PI / 2); ctx.translate(-cam.x, -cam.y);
  // 땅 무늬
  const R = Math.hypot(W, H) / V.z * 0.75, g = 120;
  ctx.fillStyle = th.ground2;
  for (let gx = Math.floor((cam.x - R) / g); gx <= (cam.x + R) / g; gx++) for (let gy = Math.floor((cam.y - R) / g); gy <= (cam.y + R) / g; gy++) if ((gx + gy) % 2 === 0) ctx.fillRect(gx * g, gy * g, g, g);
  for (const d of app.decor) if (Math.abs(d.x - cam.x) < R && Math.abs(d.y - cam.y) < R && (th.deco === 'palm' && d.v < 0.5)) drawDecor(d, th, app.t);
  drawTrack(G);
  for (const b of G.boxes) drawBox(b);
  for (const o of G.objs) {
    if (o.k === 'bubble') { ctx.fillStyle = 'rgba(143,196,240,.45)'; ctx.beginPath(); ctx.arc(o.x, o.y, 13 + Math.sin(app.t * 5) * 1.5, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(o.x - 4, o.y - 4, 3, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.fillStyle = '#ff7bac'; ctx.beginPath(); ctx.arc(o.x, o.y, 10, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#c0407a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(o.x, o.y, 6, app.t * 9, app.t * 9 + 2.5); ctx.moveTo(o.x - 9, o.y); ctx.lineTo(o.x + 9, o.y); ctx.stroke(); }
  }
  for (const f of app.fx) { const k = f.t / 0.5; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, 10 + k * 30, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
  const ks = G.karts.slice().sort((a, b) => (a.me ? 1 : 0) - (b.me ? 1 : 0));
  for (const k of ks) drawKart(k);
  for (const d of app.decor) if (Math.abs(d.x - cam.x) < R && Math.abs(d.y - cam.y) < R && !(th.deco === 'palm' && d.v < 0.5)) drawDecor(d, th, app.t);
  ctx.restore();
  // 이름표
  for (const k of G.karts) if (!k.me) {
    const [sx, sy] = toScreen(k.x, k.y);
    if (sx > -20 && sx < W + 20 && sy > -20 && sy < H + 20) label(ctx, k.R.name, sx, sy - 26 * V.z, { size: 11, color: k.R.kart, lw: 3 });
  }
}

function drawHud() {
  const G = app.G, W = cvs.W, H = cvs.H, me = G.karts.find((k) => k.me);
  const top = 58;
  if (me.rank == null) ranks(G); // 출발 전 첫 그림에도 등수가 있게
  // 등수
  label(ctx, `${me.rank + 1}`, 18, top + 16, { size: 44, align: 'left', color: me.rank === 0 ? C.gold : '#fff', lw: 6 });
  label(ctx, '등', 18 + (me.rank + 1 >= 10 ? 52 : 28), top + 24, { size: 16, align: 'left' });
  label(ctx, `바퀴 ${Math.max(1, Math.min(LAPS, me.lap + 1))}/${LAPS}`, 18, top + 54, { size: 14, align: 'left', color: C.muted });
  label(ctx, fmtT(G.t), 18, top + 74, { size: 14, align: 'left', color: C.muted });
  // 아이템 칸
  const ix = W - 46, iy = top + 10;
  ctx.fillStyle = 'rgba(34,26,59,.85)'; ctx.strokeStyle = C.line; ctx.lineWidth = 2; rr(ctx, ix - 28, iy - 28, 56, 56, 12); ctx.fill(); ctx.stroke();
  if (me.item) {
    const ids = Object.keys(ITEMS);
    const show = me.roll > 0 ? ids[Math.floor(app.t * 14) % ids.length] : me.item;
    ctx.font = `30px ${'sans-serif'}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ITEMS[show].emoji, ix, iy + 2);
  }
  // 미니맵
  const mw = Math.min(130, W * 0.3), mh = mw * 0.72;
  ctx.save(); ctx.translate(W - mw - 10, iy + 40); ctx.globalAlpha = 0.9;
  ctx.fillStyle = 'rgba(26,20,48,.6)'; rr(ctx, 0, 0, mw, mh, 10); ctx.fill();
  drawMini(ctx, G.ti, mw, mh, G); ctx.restore();
  // 카운트다운, 메시지
  if (G.phase === 'count') label(ctx, G.count > 0.2 ? String(Math.ceil(G.count)) : '', W / 2, H * 0.32, { size: 72, color: C.gold, lw: 8 });
  if (app.msg) { const a = clamp(1.6 - app.msg.t, 0, 1); ctx.globalAlpha = a; label(ctx, app.msg.text, W / 2, H * 0.32, { size: 34, color: app.msg.col, lw: 6 }); ctx.globalAlpha = 1; }
  // 드리프트 표시
  if (me.drift > 0.2) { const lv = me.drift >= 1.6 ? 2 : me.drift >= 0.7 ? 1 : 0; label(ctx, ['', '부스트 준비!', '슈퍼 부스트!'][lv], W / 2, H * 0.62 + 56 * V.z, { size: 14, color: lv === 2 ? C.pink : C.sky }); }
  // 터치 버튼
  if (V.touch) {
    const st = touchState();
    for (const b of V.btns) {
      ctx.fillStyle = st[b.k] ? 'rgba(255,159,192,.45)' : 'rgba(42,33,71,.55)';
      ctx.strokeStyle = 'rgba(243,239,255,.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (b.k === 'item' && me.item && me.roll <= 0) { ctx.font = `${b.r}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ITEMS[me.item].emoji, b.x, b.y + 2); }
      else label(ctx, b.label, b.x, b.y + 1, { size: b.label.length > 1 ? 13 : 22, stroke: false, color: 'rgba(243,239,255,.9)' });
    }
  }
}

// ───────────── 루프 ─────────────
const clock = loop((dt) => {
  app.t += dt;
  cvs.begin();
  if (!app.G) {
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, cvs.W, cvs.H);
    return;
  }
  const G = app.G;
  if (app.mode === 'play') {
    const c = input();
    const n = Math.max(1, Math.ceil(dt / (1 / 90))), h = dt / n;
    for (let i = 0; i < n; i++) {
      events(step(G, h, i === 0 ? c : { ...c, item: false }));
      if (G.phase === 'done') { app.mode = 'ending'; setTimeout(resultScreen, 400); break; }
    }
    if (app.msg) { app.msg.t += dt; if (app.msg.t > 1.8) app.msg = null; }
    for (const f of app.fx) f.t += dt;
    app.fx = app.fx.filter((f) => f.t < 0.5);
  } else ranks(G);
  // 카메라
  const me = G.karts.find((k) => k.me);
  const ahead = 60;
  const tx = me.x + Math.cos(me.a) * ahead, ty = me.y + Math.sin(me.a) * ahead;
  const f = Math.min(1, dt * 8);
  app.cam.x += (tx - app.cam.x) * f; app.cam.y += (ty - app.cam.y) * f;
  let da = me.a - app.cam.a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
  app.cam.a += da * Math.min(1, dt * 5);
  drawScene();
  drawHud();
});

window.addEventListener('blur', () => pauseScreen());
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseScreen(); });
window.syasiLeaveGuard = () => (app.mode === 'play' || app.mode === 'pause' || (app.gp && app.gp.race > 0 && app.gp.race < 3)) ? '경주 중이에요. 나갈까요?' : '';

ready = true; layout();
titleScreen();
