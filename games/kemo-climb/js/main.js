// 토토의 구름 탑: 화면, 입력, 그리기, 저장
import { TOWER } from './tower.js';
import { TILE, COLS, FH, PW, PHT, PH, DT } from './physics.js';
import { ZONES, NF, zoneOf, FRIENDS, ARI, STORY, STAR_COUNT, EXTRA_PALS } from './data.js';
import { newRun, step, serialize, restore, heightOf, bodyFloor, TOP_M, FAKE } from './game.js';
import { drawChibi, rr, PALETTES } from '../../../assets/kemo/char.js';
import { show, hide, bind, pauseButton, canvas, paint, load, save, loop, label, isTouch, clamp, C, FONT } from '../../../assets/kemo/ui.js';
import { sfx, beep, noise } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_climb_save_v1', BEST_KEY = 'kemo_climb_best';
const $ = (id) => document.getElementById(id);
const HERO = PALETTES.rabbit; // 토토
const PAL = (id) => id === 'ari' ? EXTRA_PALS.ari : EXTRA_PALS[id] || PALETTES[(FRIENDS.find((f) => f.id === id) || {}).pal] || PALETTES.cat;
const VW = COLS * TILE, VH = FH * TILE;
const MODE_NAME = { real: '진짜 모드', easy: '쉬운 모드' };

function freshSave() {
  return { runs: {}, best: { real: { h: 0 }, easy: { h: 0 } }, clear: {}, stats: { time: 0, jumps: 0, falls: 0, fallM: 0, big: 0, clears: 0 }, shards: [], seen: 0 };
}
const S = Object.assign(freshSave(), load(SAVE_KEY, {}));
for (const k of ['best', 'stats']) S[k] = Object.assign(freshSave()[k], S[k]);
const app = { mode: 'title', G: null, camY: 0, t: 0, fx: [], talk: null, banner: null, stun: 0, lastZone: -1, saveT: 0 };
window.__kc = app; window.__kcT = TOWER;

function persist() {
  if (app.G && !app.G.done) S.runs[app.G.mode] = serialize(app.G);
  save(SAVE_KEY, S);
  save(BEST_KEY, Math.floor(S.best.real.h || 0));
}

// ───────────── 배치 ─────────────
let V = { s: 1, ox: 0, oy: 0, btns: [], ctrlTop: 0 };
let ready = false;
const cvs = canvas('cv', () => { if (ready) layout(); });
const ctx = cvs.ctx;
function layout() {
  const W = cvs.W, H = cvs.H, touch = isTouch(), portrait = H > W * 1.1;
  const top = 48;
  const ctrlH = touch && portrait ? Math.min(150, Math.max(110, H * 0.17)) : 0;
  const availH = H - top - ctrlH - 4;
  const s = Math.min(availH / VH, (W - 8) / VW);
  V = { s, ox: (W - VW * s) / 2, oy: top + Math.max(0, (availH - VH * s) / 2), btns: [], ctrlTop: H - ctrlH, portrait, touch };
  if (touch) {
    if (portrait) {
      const by = H - ctrlH / 2 - 4, R1 = Math.min(50, ctrlH * 0.38, W * 0.13), R2 = Math.min(30, R1 * 0.62);
      V.btns = [
        { k: 'jl', x: 14 + R1, y: by, r: R1 }, { k: 'jr', x: W - 14 - R1, y: by, r: R1 },
        { k: 'wl', x: W / 2 - R2 - 10, y: by, r: R2 }, { k: 'wr', x: W / 2 + R2 + 10, y: by, r: R2 }
      ];
    } else {
      const R1 = Math.min(50, H * 0.12), R2 = R1 * 0.62, by = H - R1 - 18;
      V.btns = [
        { k: 'jl', x: 18 + R1, y: by, r: R1 }, { k: 'jr', x: W - 18 - R1, y: by, r: R1 },
        { k: 'wl', x: 18 + R2, y: by - R1 - R2 - 14, r: R2 }, { k: 'wr', x: W - 18 - R2, y: by - R1 - R2 - 14, r: R2 }
      ];
    }
  }
}

// ───────────── 입력 ─────────────
// 모아 뛰기: 누르고 있는 동안 힘이 모이고, 떼는 순간 방향으로 뛴다.
//  키보드: 스페이스(↑ W K Z)를 누르고 있다 떼기, 뗄 때 ← → 를 누르고 있던 쪽 (없으면 위로). ← →만 누르면 걷기.
//  터치: 왼쪽/오른쪽 뛰기 버튼(또는 화면 왼쪽·오른쪽 절반)을 누르고 있다 떼기, 둘 다 누르면 위로. 가운데 작은 버튼은 걷기.
//  마우스: 화면 왼쪽 ⅓·가운데·오른쪽 ⅓ 을 누르고 있다 떼기.
const keys = { l: false, r: false, c: false };
const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'c', ArrowUp: 'c', KeyW: 'c', KeyK: 'c', KeyZ: 'c' };
window.addEventListener('keydown', (e) => {
  const k = KEY[e.code];
  if (k && app.mode === 'play') { e.preventDefault(); if (k === 'c' && !keys.c) keyTap = true; keys[k] = true; }
  if ((e.code === 'Escape' || e.code === 'KeyP') && app.mode === 'play') pauseScreen();
});
window.addEventListener('keyup', (e) => { const k = KEY[e.code]; if (k) keys[k] = false; });
const ptrs = new Map();
// 한 프레임 안에 눌렀다 뗀 짧은 톡도 한 번은 보이게
const fresh = new Set(), lateUp = new Set();
let keyTap = false;
function zoneAt(x, y, mouse) {
  for (const b of V.btns) if (Math.hypot(x - b.x, y - b.y) < b.r * 1.25) return b.k;
  if (V.touch && V.portrait && y > V.ctrlTop) return x < cvs.W / 2 ? 'jl' : 'jr';
  if (mouse) return x < cvs.W / 3 ? 'jl' : x > cvs.W * 2 / 3 ? 'jr' : 'ju';
  return x < cvs.W / 2 ? 'jl' : 'jr';
}
function onPtr(e) {
  if (app.mode !== 'play') return;
  if (e.pointerType === 'mouse' && e.button > 0) return;
  e.preventDefault();
  if (e.type === 'pointerup' || e.type === 'pointercancel') { if (fresh.has(e.pointerId)) lateUp.add(e.pointerId); else ptrs.delete(e.pointerId); }
  else if (e.type === 'pointerdown') { ptrs.set(e.pointerId, zoneAt(e.clientX, e.clientY, e.pointerType === 'mouse')); fresh.add(e.pointerId); }
  else if (ptrs.has(e.pointerId)) {
    // 걷기 버튼에서 밀려 나가면 걷기만 갱신 (뛰기 쪽은 누른 곳 그대로)
    const z = ptrs.get(e.pointerId);
    if (z === 'wl' || z === 'wr') { const n = zoneAt(e.clientX, e.clientY, false); if (n === 'wl' || n === 'wr') ptrs.set(e.pointerId, n); }
  }
}
['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((t) => cvs.cv.addEventListener(t, onPtr, { passive: false }));
let bothAt = -1e9, lastSide = 0, wasC = false, relDir = 0;
function input() {
  const held = new Set(ptrs.values());
  for (const id of lateUp) ptrs.delete(id);
  lateUp.clear(); fresh.clear();
  const L = held.has('jl'), R = held.has('jr'), U = held.has('ju');
  const now = performance.now();
  const c = keys.c || keyTap || L || R || U;
  keyTap = false;
  let dir;
  if (keys.c) dir = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
  else {
    if ((L && R) || U) bothAt = now;
    if (L && !R) lastSide = -1; else if (R && !L) lastSide = 1;
    dir = now - bothAt < 160 ? 0 : (L ? -1 : R ? 1 : lastSide);
  }
  if (c) relDir = dir;
  const out = { walk: c ? 0 : ((keys.r || held.has('wr') ? 1 : 0) - (keys.l || held.has('wl') ? 1 : 0)), c, dir: c ? dir : relDir };
  wasC = c;
  return out;
}
function clearInput() { keys.l = keys.r = keys.c = false; keyTap = false; ptrs.clear(); fresh.clear(); lateUp.clear(); bothAt = -1e9; relDir = 0; }

// ───────────── 창 ─────────────
const fmtT = (t) => { t = Math.floor(t); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
const m1 = (v) => Math.floor(v) + 'm';
const shardCount = () => S.shards.length;

function titleScreen() {
  app.mode = 'title'; pauseButton(false); app.G = null;
  const rr2 = S.runs.real, re = S.runs.easy, cl = S.clear.real;
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">토토의</div>
    <h1>구름 <em>탑</em></h1>
    <p class="lead">누르고 있다가 떼면 폴짝! 공중에서는 방향을 못 바꿔요.<br>토끼귀 토토와 ${NF}층 구름 탑 꼭대기의 달 당근까지.</p>
    <div class="stats"><div><b>${m1(S.best.real.h)}</b><span>최고 높이</span></div><div><b class="gold">${shardCount()}/${STAR_COUNT}</b><span>별 조각</span></div><div><b>${cl ? fmtT(cl.t) : '—'}</b><span>꼭대기 도착</span></div></div>
    <div class="btns col">
      ${rr2 ? `<button class="btn primary block" data-act="cont" data-m="real">이어 오르기 · ${MODE_NAME.real} · ${m1(heightOf(rr2.p.y))}</button>` : ''}
      ${re ? `<button class="btn ${rr2 ? '' : 'primary'} block" data-act="cont" data-m="easy">이어 오르기 · ${MODE_NAME.easy} · ${m1(heightOf(re.p.y))}</button>` : ''}
      <button class="btn ${rr2 || re ? '' : 'primary'} block" data-act="new">새로 오르기</button>
      <div class="btns two"><button class="btn" data-act="rec">기록</button><button class="btn" data-act="help">하는 방법</button></div>
    </div>
  </div>`, 'narrow');
  paint($('pv'), 240, 120, (x) => drawTitleArt(x, 240, 120));
  bind({ cont: (b) => startRun(b.dataset.m, true), new: modeScreen, rec: () => recordScreen(titleScreen), help: () => helpScreen(titleScreen) });
}

function drawTitleArt(x, w, h) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1c1538'); g.addColorStop(1, '#3a2f6a');
  x.fillStyle = g; rr(x, 0, 0, w, h, 14); x.fill();
  x.fillStyle = '#fff3c4'; x.shadowColor = '#fff3c4'; x.shadowBlur = 20; x.beginPath(); x.arc(w * 0.78, 30, 16, 0, Math.PI * 2); x.fill(); x.shadowBlur = 0;
  for (let i = 0; i < 18; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + (i % 3) * 0.2})`; x.fillRect((i * 53) % w, (i * 29) % (h * 0.6), 1.5, 1.5); }
  // 탑
  x.fillStyle = '#4a3f80'; x.fillRect(w * 0.18, 18, 34, h - 18); x.fillStyle = '#6a5aa8'; x.fillRect(w * 0.18, 18, 34, 5);
  for (let i = 0; i < 5; i++) { x.fillStyle = '#f3efff'; x.globalAlpha = 0.85; x.beginPath(); x.ellipse(w * 0.18 + 17 + (i % 2 ? 24 : -22), 30 + i * 20, 20, 6, 0, 0, Math.PI * 2); x.fill(); }
  x.globalAlpha = 1;
  drawCarrot(x, w * 0.78, 30, 0.9, 0);
  drawChibi(x, HERO, w * 0.55, h - 14, 70, { t: 0.5, arms: 'up', happy: true });
}

function helpScreen(back) {
  const t = isTouch();
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>모아 뛰기</h3>
      <p>${t ? '아래 큰 버튼(또는 화면 왼쪽·오른쪽 절반)을 누르고 있으면 힘이 모이고, 떼는 순간 그쪽으로 뛰어요. 두 버튼을 같이 누르면 위로 똑바로 뛰어요. 가운데 작은 버튼은 걷기.' : '스페이스(↑, W)를 누르고 있으면 힘이 모이고, 떼는 순간 뛰어요. 뗄 때 ← → 를 누르고 있던 쪽으로 뛰고, 아무것도 안 누르면 위로. ← → 만 누르면 걸어요. 마우스는 화면 왼쪽·가운데·오른쪽을 누르고 있다 떼기. P·Esc 는 쉬기.'}</p>
      <ul>
        <li>오래 누를수록 높이 뛰어요. 옆으로 가는 빠르기는 늘 같아요.</li>
        <li><b>공중에서는 방향을 못 바꿔요.</b> 벽에 부딪히면 튕겨 나와요.</li>
        <li>발을 헛디디면 아래층까지 한참 떨어질 수 있어요. 그게 이 탑의 무서움이에요.</li>
        <li>공중에서 누르고 있던 채로 내려앉으면, 한 번 떼었다가 다시 눌러야 힘이 모여요.</li>
      </ul>
      <h3>탑</h3>
      <ul>${ZONES.map((z) => `<li><b>${z.name}</b><br>${z.tip}</li>`).join('')}</ul>
      <h3>모드</h3>
      <ul>
        <li><b>${MODE_NAME.real}</b><br>깃발이 없어요. 떨어지면 떨어진 곳에서 다시 올라가요. 최고 높이는 순위에 올라가요.</li>
        <li><b>${MODE_NAME.easy}</b><br>층마다 깃발이 있어서, 아래층으로 떨어지면 마지막 깃발로 돌아가요. 기록은 따로.</li>
        <li>어느 모드든 그 자리에서 자동으로 저장돼요. 탑 곳곳에 별 조각 ${STAR_COUNT}개가 숨어 있어요. 바위처럼 보여도 지나갈 수 있는 곳이 있대요.</li>
      </ul>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}

function modeScreen() {
  show(`<div class="head"><h2>어떻게 오를까요?</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <ul class="list">
      <li><div class="grow"><b>${MODE_NAME.real}</b><span class="sub">깃발 없음. 떨어지면 떨어진 곳에서 다시. 최고 높이가 순위에 올라가요.</span></div><button class="btn primary small" data-act="go" data-m="real">시작</button></li>
      <li><div class="grow"><b>${MODE_NAME.easy}</b><span class="sub">층마다 깃발. 아래층으로 떨어지면 마지막 깃발로 돌아가요.</span></div><button class="btn small" data-act="go" data-m="easy">시작</button></li>
    </ul>
    <p class="muted" style="font-size:13px;margin:10px 0 0">하던 오르기가 있으면 그 모드는 처음부터 다시 시작해요.</p>`, 'narrow');
  bind({ back: titleScreen, go: (b) => {
    const m = b.dataset.m;
    if (S.runs[m] && !confirm(`${MODE_NAME[m]}로 하던 오르기(${m1(heightOf(S.runs[m].p.y))})가 지워져요. 처음부터 다시 할까요?`)) return;
    delete S.runs[m]; persist();
    introScreen(m);
  } });
}

function introScreen(m) {
  show(`<div class="title">
    <canvas id="pv"></canvas>
    ${STORY.intro.map((l) => `<p class="lead" style="margin:0 0 4px">${l}</p>`).join('')}
    <div class="btns col" style="margin-top:14px"><button class="btn primary block" data-act="go">오르기 시작!</button></div>
  </div>`, 'narrow');
  paint($('pv'), 240, 120, (x) => drawTitleArt(x, 240, 120));
  bind({ go: () => startRun(m, false) });
}

function startRun(m, cont) {
  app.G = cont && S.runs[m] ? restore(S.runs[m]) : newRun(m);
  S.runs[m] = serialize(app.G); S.last = m;
  app.fx = []; app.talk = null; app.banner = null; app.stun = 0;
  app.lastZone = zoneOf(bodyFloor(app.G.p));
  app.camY = floorTopPx(bodyFloor(app.G.p));
  if (!cont) showBanner(ZONES[0].name, ZONES[0].tip);
  else showBanner(`${bodyFloor(app.G.p) + 1}층 · ${ZONES[app.lastZone].name}`, MODE_NAME[m]);
  persist();
  clearInput();
  hide(); app.mode = 'play'; pauseButton(true, pauseScreen);
  clock.reset();
}

function pauseScreen() {
  if (app.mode !== 'play') return;
  app.mode = 'pause'; pauseButton(false); persist();
  const G = app.G, f = bodyFloor(G.p);
  show(`<div class="head"><h2>잠깐 쉬어요</h2></div>
    <p class="muted" style="margin:0 0 12px">${MODE_NAME[G.mode]} · ${f + 1}층 · ${ZONES[zoneOf(f)].name} · ${m1(heightOf(G.p.y))}</p>
    <div class="stats"><div><b>${fmtT(G.t)}</b><span>걸린 시간</span></div><div><b>${G.jumps}</b><span>점프</span></div><div><b>${G.falls}</b><span>떨어짐</span></div></div>
    <div class="btns col"><button class="btn primary block" data-act="resume">계속 오르기</button><button class="btn block" data-act="help">하는 방법</button><button class="btn block" data-act="rec">기록</button><button class="btn block" data-act="title">처음 화면 (저장됨)</button></div>`, 'narrow');
  bind({ resume, help: () => helpScreen(pauseAgain), rec: () => recordScreen(pauseAgain), title: titleScreen });
}
function pauseAgain() { app.mode = 'play'; pauseScreen(); }
function resume() { hide(); clearInput(); app.mode = 'play'; pauseButton(true, pauseScreen); clock.reset(); }

function recordScreen(back) {
  const st = S.stats;
  const row = (m) => {
    const c = S.clear[m], r = S.runs[m];
    return `<li><div class="grow"><b>${MODE_NAME[m]}</b><span class="sub">최고 높이 ${m1(S.best[m].h)}${r ? ` · 지금 ${m1(heightOf(r.p.y))}` : ''}</span>
      <span class="sub">${c ? `꼭대기 도착 ${c.n}번 · 가장 빠른 도착 ${fmtT(c.t)} · 점프 ${c.j} · 떨어짐 ${c.f}` : '아직 꼭대기에 못 갔어요'}</span></div></li>`;
  };
  const zs = ZONES.map((z, i) => {
    const mine = TOWER.stars.map((s, k) => ({ s, k })).filter((o) => zoneOf(o.s.f) === i);
    return `<li><div class="grow"><b>${z.name}</b></div><span class="gold" style="letter-spacing:2px">${mine.map((o) => S.shards.includes(o.k) ? '★' : '<span class="muted">☆</span>').join('')}</span></li>`;
  }).join('');
  show(`<div class="head"><h2>기록</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <ul class="list">${row('real')}${row('easy')}</ul>
    <h3 style="font-size:15px;margin:14px 0 8px">모두 합쳐서</h3>
    <div class="stats"><div><b>${fmtT(st.time)}</b><span>오른 시간</span></div><div><b>${st.jumps}</b><span>점프</span></div><div><b>${st.falls}</b><span>떨어짐</span></div></div>
    <div class="stats"><div><b>${m1(st.fallM)}</b><span>떨어진 거리</span></div><div><b>${m1(st.big)}</b><span>가장 크게 떨어짐</span></div><div><b>${st.clears}</b><span>꼭대기 도착</span></div></div>
    <h3 style="font-size:15px;margin:14px 0 8px">별 조각 ${shardCount()}/${STAR_COUNT}</h3>
    <ul class="list">${zs}</ul>`, 'narrow');
  bind({ back });
}

function endingScreen() {
  app.mode = 'menu'; pauseButton(false);
  const G = app.G, m = G.mode;
  const old = S.clear[m];
  const best = !old || G.t < old.t;
  S.clear[m] = best ? { t: G.t, j: G.jumps, f: G.falls, n: (old ? old.n : 0) + 1 } : Object.assign(old, { n: old.n + 1 });
  S.stats.clears++;
  S.best[m].h = Math.max(S.best[m].h, TOP_M);
  delete S.runs[m];
  persist();
  const got = G.stars.filter(Boolean).length;
  show(`<div class="title">
    <p class="gain" style="margin:0">꼭대기 도착! · ${MODE_NAME[m]}</p>
    <canvas id="pv"></canvas>
    ${STORY.ending.map((l) => `<p class="lead" style="margin:0 0 3px">${l}</p>`).join('')}
    <div class="stats" style="margin-top:12px"><div><b>${fmtT(G.t)}</b><span>${best && old ? '가장 빨라요!' : '걸린 시간'}</span></div><div><b>${G.jumps}</b><span>점프</span></div><div><b>${G.falls}</b><span>떨어짐</span></div></div>
    <div class="stats"><div><b>${m1(G.fallM)}</b><span>떨어진 거리</span></div><div><b class="gold">${got}/${STAR_COUNT}</b><span>이번 별 조각</span></div><div><b>${TOP_M}m</b><span>탑 높이</span></div></div>
    <div class="btns col">
      <button class="btn block" data-syasi-share data-record="${fmtT(G.t)}">📤 결과 공유</button>
      <div class="btns two"><button class="btn primary" data-act="again">다시 오르기</button><button class="btn" data-act="title">처음 화면</button></div>
    </div>
  </div>`, 'narrow');
  paint($('pv'), 260, 130, (x) => drawParty(x, 260, 130));
  bind({ again: () => { introScreen(m); }, title: titleScreen });
  sfx.win(); setTimeout(() => sfx.up(), 600);
}

function drawParty(x, w, h) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0c0a1e'); g.addColorStop(1, '#2a1f4a');
  x.fillStyle = g; rr(x, 0, 0, w, h, 14); x.fill();
  x.fillStyle = '#fff3c4'; x.shadowColor = '#fff3c4'; x.shadowBlur = 30; x.beginPath(); x.arc(w / 2, 34, 22, 0, Math.PI * 2); x.fill(); x.shadowBlur = 0;
  drawCarrot(x, w / 2, 38, 1.1, 0);
  const ids = ['ru', 'poko', 'momo', 'kongi', 'koko', 'miyu', 'bori', 'nabi', 'ari'];
  ids.forEach((id, i) => drawChibi(x, PAL(id), 16 + i * ((w - 32) / 8), h - 8, 40, { t: i, happy: true, arms: i % 2 ? 'up' : 'down', flip: i > 4 }));
  drawChibi(x, HERO, w / 2, h - 4, 56, { t: 1, arms: 'up', happy: true });
}

// ───────────── 소리 ─────────────
function sounds(ev) {
  for (const e of ev) {
    switch (e.type) {
      case 'jump': beep(300 + e.power * 1.1, 0.14, { type: 'triangle', to: 500 + e.power * 1.6, vol: 0.12 }); break;
      case 'land': beep(e.hard ? 110 : 160, 0.07, { type: 'square', vol: e.hard ? 0.09 : 0.05 }); break;
      case 'fall': noise(0.25, { freq: 300, vol: 0.35 }); beep(160, 0.3, { type: 'sine', to: 60, vol: 0.3 }); break;
      case 'bump': beep(200, 0.05, { type: 'square', vol: 0.07 }); break;
      case 'ceil': beep(240, 0.05, { type: 'square', vol: 0.06 }); break;
      case 'mush': case 'mushside': beep(260, 0.18, { type: 'sine', to: 820, vol: 0.18 }); break;
      case 'slide': noise(0.2, { freq: 3000, vol: 0.06 }); break;
      case 'star': sfx.up(); break;
      case 'talk': beep(880, 0.05, { type: 'triangle', vol: 0.1 }); beep(990, 0.06, { type: 'triangle', vol: 0.1, delay: 0.07 }); break;
      case 'secret': beep(660, 0.1, { type: 'sine', vol: 0.12 }); beep(990, 0.18, { type: 'sine', vol: 0.12, delay: 0.1 }); break;
      case 'cloud': beep(700, 0.06, { type: 'sine', vol: 0.06 }); break;
      case 'poof': noise(0.15, { freq: 1500, vol: 0.08 }); break;
      case 'flag': sfx.coin(); break;
      case 'warp': sfx.pop(); break;
      case 'goal': break;
    }
  }
}

// ───────────── 진행 ─────────────
function floorTopPx(f) { return (NF - 1 - f) * FH * TILE; }
function showBanner(a, b) { app.banner = { a, b, t: 3.2 }; }
function handle(ev) {
  const G = app.G, p = G.p;
  for (const e of ev) {
    if (e.type === 'jump') S.stats.jumps++;
    else if (e.type === 'fall') {
      S.stats.falls++; S.stats.fallM += e.m; S.stats.big = Math.max(S.stats.big, e.m);
      app.stun = 0.9; app.shake = Math.min(0.5, e.m / 40);
      app.fx.push({ k: 'txt', x: p.x + PW / 2, y: p.y - 10, t: 0, s: `-${Math.floor(e.m)}m` });
      const fl = Math.floor(e.m / (FH * TILE / 32));
      if (fl >= 1) showBanner(`으앗! ${Math.floor(e.m)}m 떨어졌어요`, `${bodyFloor(p) + 1}층에서 다시 힘내요`);
      persist();
    } else if (e.type === 'star') {
      if (!S.shards.includes(e.i)) S.shards.push(e.i);
      app.fx.push({ k: 'spark', x: TOWER.stars[e.i].x, y: TOWER.stars[e.i].y, t: 0 });
      showBanner(`별 조각 ${G.stars.filter(Boolean).length}/${STAR_COUNT}`, TOWER.stars[e.i].hidden ? '숨은 방을 찾았어요!' : '반짝!');
      persist();
    } else if (e.type === 'talk') {
      const fr = FRIENDS.find((f) => f.id === e.id) || (e.id === 'ari' ? ARI : null);
      if (fr) app.talk = { id: e.id, name: fr.name, lines: fr.lines, i: 0, t: 0 };
    } else if (e.type === 'secret') {
      app.fx.push({ k: 'txt', x: p.x + PW / 2, y: p.y - 10, t: 0, s: '숨은 길!' });
    } else if (e.type === 'flag') {
      app.fx.push({ k: 'txt', x: p.x + PW / 2, y: p.y - 10, t: 0, s: '깃발!' });
      persist();
    } else if (e.type === 'warp') {
      app.fx.push({ k: 'txt', x: p.x + PW / 2, y: p.y - 10, t: 0, s: '깃발로!' });
    } else if (e.type === 'land') {
      if (e.hard) app.fx.push({ k: 'dust', x: p.x + PW / 2, y: p.y + PHT, t: 0 });
    } else if (e.type === 'floor') {
      const z = zoneOf(e.f);
      if (e.up && z > app.lastZone) { app.lastZone = z; showBanner(ZONES[z].name, ZONES[z].tip); }
    } else if (e.type === 'goal') {
      app.talk = { id: 'ari', name: ARI.name, lines: ARI.lines, i: 0, t: 0 };
      app.mode = 'ending';
      setTimeout(endingScreen, 2600);
    }
  }
  if (G.maxH > S.best[G.mode].h) S.best[G.mode].h = G.maxH;
}

// ───────────── 그리기 ─────────────
function drawStar(c, x, y, r, t) {
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 2) * 0.15);
  c.shadowColor = '#ffd27a'; c.shadowBlur = r;
  c.fillStyle = '#ffd27a'; c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  c.closePath(); c.fill(); c.shadowBlur = 0;
  c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(-r * 0.2, -r * 0.2, r * 0.18, 0, Math.PI * 2); c.fill();
  c.restore();
}
function drawCarrot(c, x, y, k, t) {
  c.save(); c.translate(x, y); c.scale(k, k); c.rotate(0.5 + Math.sin(t * 2) * 0.06);
  c.shadowColor = '#ffe9a8'; c.shadowBlur = 18;
  c.fillStyle = '#ffb347'; c.beginPath(); c.moveTo(-7, -8); c.quadraticCurveTo(0, -12, 7, -8); c.lineTo(1, 16); c.quadraticCurveTo(0, 18, -1, 16); c.closePath(); c.fill();
  c.shadowBlur = 0;
  c.strokeStyle = '#e08a2a'; c.lineWidth = 1.2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-5 + i, -3 + i * 5); c.lineTo(-1 + i, -2 + i * 5); c.stroke(); }
  c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(-3, -5, 1.6, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#7ad67a'; for (const a of [-0.5, 0, 0.5]) { c.save(); c.translate(0, -9); c.rotate(a); c.beginPath(); c.ellipse(0, -6, 2.6, 7, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
  c.restore();
}

function drawBackground(z, f) {
  const W = cvs.W, H = cvs.H, Z = ZONES[z], t = app.t;
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, Z.sky[0]); g.addColorStop(1, Z.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const id = Z.id;
  if (id === 'star' || id === 'moon' || id === 'cloud' || id === 'wind') {
    for (let i = 0; i < 70; i++) {
      const sx = (i * 137.5 + f * 41) % W, sy = (i * 71.3 + f * 97) % H;
      ctx.globalAlpha = (id === 'star' || id === 'moon' ? 0.4 : 0.2) + 0.4 * Math.abs(Math.sin(t * 1.3 + i));
      ctx.fillStyle = '#fff'; ctx.fillRect(sx, sy, i % 6 ? 1.5 : 2.5, i % 6 ? 1.5 : 2.5);
    }
    ctx.globalAlpha = 1;
  }
  if (id === 'moon') {
    const big = 40 + (f - 40) * 8;
    ctx.fillStyle = '#fff3c4'; ctx.shadowColor = '#fff3c4'; ctx.shadowBlur = 40;
    ctx.beginPath(); ctx.arc(W * 0.8, H * 0.22, big, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(200,170,110,.35)'; ctx.beginPath(); ctx.arc(W * 0.8 - big * 0.3, H * 0.22 + big * 0.1, big * 0.18, 0, Math.PI * 2); ctx.arc(W * 0.8 + big * 0.35, H * 0.22 - big * 0.25, big * 0.12, 0, Math.PI * 2); ctx.fill();
  }
  if (id === 'cloud' || id === 'wind') {
    ctx.fillStyle = id === 'cloud' ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.07)';
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 211 + t * (8 + i * 3)) % (W + 300)) - 150, cy = (i * 157 + f * 60) % H;
      ctx.beginPath(); ctx.ellipse(cx, cy, 90, 22, 0, 0, Math.PI * 2); ctx.ellipse(cx + 50, cy - 12, 60, 20, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (id === 'root') {
    ctx.strokeStyle = 'rgba(138,106,74,.25)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const x = (i * 173 + f * 50) % W; ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x + 30, H * 0.3, x - 40, H * 0.6, x + 10, H); ctx.stroke(); }
  }
  if (id === 'mush') {
    for (let i = 0; i < 5; i++) {
      const x = (i * 263 + f * 70) % W, y = H * (0.5 + (i % 3) * 0.18), r = 50 + (i % 3) * 20;
      ctx.fillStyle = 'rgba(40,70,60,.5)'; ctx.fillRect(x - 8, y, 16, H - y);
      ctx.fillStyle = i % 2 ? 'rgba(224,88,138,.22)' : 'rgba(111,174,106,.22)'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.45, 0, Math.PI, 0); ctx.fill();
    }
    for (let i = 0; i < 20; i++) { ctx.fillStyle = `rgba(180,255,200,${0.2 + 0.3 * Math.abs(Math.sin(t + i))})`; ctx.beginPath(); ctx.arc((i * 97 + Math.sin(t * 0.5 + i) * 20) % W, (i * 61 + t * 6) % H, 1.6, 0, Math.PI * 2); ctx.fill(); }
  }
  if (id === 'ice') {
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    for (let i = 0; i < 60; i++) { const x = (i * 83 + Math.sin(t + i) * 12) % W, y = (i * 47 + t * (20 + i % 5 * 6)) % H; ctx.fillRect(x, y, 2, 2); }
  }
  if (id === 'star') {
    // 천문대 돔
    ctx.fillStyle = 'rgba(80,70,140,.4)'; ctx.beginPath(); ctx.arc(W * 0.15, H, W * 0.18, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,122,.25)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo((i * 311 + t * 40) % W, (i * 97) % (H * 0.5)); ctx.lineTo((i * 311 + t * 40) % W - 30, (i * 97) % (H * 0.5) + 14); ctx.stroke(); }
  }
}

function drawTile(t, c, r, z, x, y, above) {
  const Z = ZONES[z], id = Z.id;
  if (t === '#' || t === 'F') {
    ctx.fillStyle = Z.rock[1]; ctx.fillRect(x, y, TILE + 0.3, TILE + 0.3);
    ctx.fillStyle = Z.rock[2]; ctx.fillRect(x + ((c * 7 + r * 3) % 9) + 2, y + ((c * 5 + r * 11) % 8) + 4, 3, 3);
    if (above) {
      ctx.fillStyle = Z.rock[0]; ctx.fillRect(x, y, TILE + 0.3, 4);
      if (id === 'mush' || id === 'root') { ctx.beginPath(); for (let i = 0; i < 4; i++) ctx.arc(x + i * 4 + 2, y + 4, 2, 0, Math.PI); ctx.fill(); }
      if (id === 'ice') { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(x, y, TILE, 2); }
    }
  } else if (t === 'I') {
    ctx.fillStyle = '#9fd4f5'; ctx.fillRect(x, y, TILE + 0.3, TILE + 0.3);
    ctx.fillStyle = '#d8f1ff'; ctx.fillRect(x, y, TILE, 3);
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 3, y + 12); ctx.lineTo(x + 9, y + 6); ctx.stroke();
    if (!above) return;
    const sh = (Math.sin(app.t * 2 + c) + 1) / 2; ctx.fillStyle = `rgba(255,255,255,${0.2 + sh * 0.3})`; ctx.fillRect(x + 4 + sh * 6, y + 1, 3, 1);
  } else if (t === 'M') {
    ctx.fillStyle = '#f3e2cf'; ctx.fillRect(x + 5, y + 8, 6, 8);
    ctx.fillStyle = '#e0588a'; ctx.beginPath(); ctx.ellipse(x + 8, y + 8, 9.5, 8, 0, Math.PI, 0); ctx.lineTo(x + 17.5, y + 9); ctx.lineTo(x - 1.5, y + 9); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + 4, y + 4, 1.8, 0, Math.PI * 2); ctx.arc(x + 11, y + 3, 2.2, 0, Math.PI * 2); ctx.arc(x + 8, y + 7, 1.3, 0, Math.PI * 2); ctx.fill();
  } else if (t === '-') {
    if (id === 'cloud' || app.G.W.info[NF - 1 - Math.floor(r / FH)].kind === 'cloud') {
      ctx.fillStyle = 'rgba(243,239,255,.92)'; ctx.beginPath(); ctx.ellipse(x + 8, y + 4, 10, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(201,188,232,.9)'; ctx.fillRect(x - 1, y + 5, TILE + 2, 2);
    } else {
      ctx.fillStyle = '#8a5a3c'; ctx.fillRect(x, y + 1, TILE + 0.3, 5);
      ctx.fillStyle = '#b07a52'; ctx.fillRect(x, y + 1, TILE + 0.3, 1.5);
      if ((c + r) % 3 === 0) { ctx.fillStyle = '#6fae6a'; ctx.beginPath(); ctx.ellipse(x + 8, y, 4, 2, -0.4, 0, Math.PI * 2); ctx.fill(); }
    }
  } else if (t === 'C') {
    const st = app.G.W.clouds.get(r * COLS + c);
    let a = 1, dx = 0;
    if (st && st.t > 0) { a = 0.4 + 0.6 * (st.t / PH.cloudT); dx = Math.sin(app.t * 40) * 0.8; }
    if (st && st.gone > 0) { a = 0.12 + (st.gone < 0.5 ? (0.5 - st.gone) : 0); }
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffc6dc'; ctx.beginPath(); ctx.ellipse(x + 8 + dx, y + 5, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe3ee'; ctx.beginPath(); ctx.ellipse(x + 6 + dx, y + 3, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawWorld() {
  const G = app.G, W = G.W, p = G.p;
  const f = bodyFloor(p), z = zoneOf(f);
  let shx = 0, shy = 0;
  if (app.shake > 0) { shx = (Math.random() - 0.5) * app.shake * 10; shy = (Math.random() - 0.5) * app.shake * 10; }
  drawBackground(z, f);
  ctx.save();
  ctx.translate(V.ox + shx, V.oy + shy); ctx.scale(V.s, V.s);
  // 탑 안쪽
  ctx.fillStyle = 'rgba(10,6,24,.35)'; ctx.fillRect(0, 0, VW, VH);
  ctx.beginPath(); ctx.rect(-2, 0, VW + 4, VH); ctx.clip();
  ctx.translate(0, -app.camY);
  const r0 = Math.max(0, Math.floor(app.camY / TILE) - 1), r1 = Math.min(W.H - 1, Math.ceil((app.camY + VH) / TILE));
  // 안쪽 벽 무늬 (구역마다 조금씩)
  for (let r = r0; r <= r1; r++) {
    const zz = zoneOf(NF - 1 - Math.floor(r / FH));
    ctx.fillStyle = ZONES[zz].far;
    if ((r % 4) === 0) { ctx.globalAlpha = 0.5; ctx.fillRect(TILE, r * TILE, VW - 2 * TILE, 1); ctx.globalAlpha = 1; }
  }
  // 바람
  const fi = W.info[f];
  if (fi.wind) drawWind(fi.wind, floorTopPx(f));
  if (fi.g < 1) drawLowG(floorTopPx(f));
  // 칸
  for (let r = r0; r <= r1; r++) {
    const zz = zoneOf(NF - 1 - Math.floor(r / FH));
    const row = W.rows[r];
    for (let c = 0; c < COLS; c++) {
      const t = row[c];
      if (t === '.') continue;
      const x = c * TILE, y = r * TILE;
      const above = r === 0 || '#IF'.indexOf(W.rows[r - 1][c]) < 0;
      if (t === 'F') {
        const id = FAKE.get(r * COLS + c);
        const rev = G.rev.includes(id);
        const thin = !isSolidish(W.rows[r - 1] && W.rows[r - 1][c]) && !isSolidish(W.rows[r + 1] && W.rows[r + 1][c]) && zz === ZONES.length - 1;
        ctx.globalAlpha = rev ? 0.28 : thin ? 0.75 + Math.sin(app.t * 3 + c) * 0.12 : 1;
        drawTile('#', c, r, zz, x, y, above);
        if (thin && !rev) { ctx.fillStyle = `rgba(255,159,192,${0.15 + 0.1 * Math.sin(app.t * 4 + c)})`; ctx.fillRect(x, y, TILE, TILE); }
        ctx.globalAlpha = 1;
      } else drawTile(t, c, r, zz, x, y, above);
    }
  }
  // 깃발 (쉬운 모드)
  if (G.mode === 'easy') for (const F of TOWER.flags) {
    if (F.y < app.camY - 40 || F.y > app.camY + VH + 40) continue;
    drawFlag(F.x + PW / 2 + (F.x < VW / 2 ? -9 : 9), F.y + PHT, F.f <= G.flag ? C.pink : '#7a6ea0');
  }
  // 별 조각
  TOWER.stars.forEach((s, i) => {
    if (G.stars[i] || s.y < app.camY - 20 || s.y > app.camY + VH + 20) return;
    const fid = FAKE.get(Math.floor(s.y / TILE) * COLS + Math.floor(s.x / TILE));
    if (fid != null && !G.rev.includes(fid)) {
      // 숨은 방 속: 바위 틈으로 가끔 반짝
      const tw = Math.max(0, Math.sin(app.t * 1.7 + i * 2));
      ctx.globalAlpha = tw * tw * 0.7; drawStar(ctx, s.x + 3, s.y - 3, 2.5, 0); ctx.globalAlpha = 1;
      return;
    }
    drawStar(ctx, s.x, s.y + Math.sin(app.t * 3 + i) * 2, 6.5, app.t + i);
  });
  // 달 당근
  const gl = TOWER.goal;
  if (gl.y > app.camY - 40 && gl.y < app.camY + VH + 40) {
    ctx.fillStyle = 'rgba(255,233,168,.14)'; ctx.beginPath(); ctx.arc(gl.x, gl.y - 18, 26 + Math.sin(app.t * 3) * 3, 0, Math.PI * 2); ctx.fill();
    drawCarrot(ctx, gl.x, gl.y - 20 + Math.sin(app.t * 2) * 2, 0.9, app.t);
  }
  // 친구
  for (const n of TOWER.npcs) {
    if (n.y < app.camY - 10 || n.y > app.camY + VH + 30) continue;
    if (n.id === 'ari' && !(f >= NF - 2)) continue;
    drawChibi(ctx, PAL(n.id), n.x, n.y + 1, 24, { t: app.t + n.x, flip: p.x + PW / 2 < n.x, happy: !!G.talked[n.id] });
  }
  // 토토
  drawToto(p);
  // 효과
  for (const e of app.fx) {
    const k = e.t / (e.k === 'txt' ? 1.2 : 0.6);
    ctx.globalAlpha = Math.max(0, 1 - k);
    if (e.k === 'txt') label(ctx, e.s, e.x, e.y - k * 16, { size: 9, color: C.gold, lw: 2.5 });
    else if (e.k === 'spark') for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; drawStar(ctx, e.x + Math.cos(a) * k * 24, e.y + Math.sin(a) * k * 24, 3, 0); }
    else if (e.k === 'dust') { ctx.fillStyle = '#fff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(e.x + s * (4 + k * 12), e.y - 2 - k * 3, 2.5 * (1 - k) + 0.5, 0, Math.PI * 2); ctx.fill(); } }
    ctx.globalAlpha = 1;
  }
  // 친구 말풍선
  if (app.talk) {
    const n = TOWER.npcs.find((q) => q.id === app.talk.id);
    if (n) drawBubble(n.x, n.y - 30, app.talk.name, app.talk.lines[app.talk.i]);
  }
  ctx.restore();
  // 탑 테두리
  ctx.strokeStyle = 'rgba(243,239,255,.12)'; ctx.lineWidth = 1; ctx.strokeRect(V.ox - 0.5, V.oy - 0.5, VW * V.s + 1, VH * V.s + 1);
}
function isSolidish(t) { return t === '#' || t === 'I' || t === 'F'; }

function drawFlag(x, y, col) {
  ctx.fillStyle = '#e8e2f8'; ctx.fillRect(x - 1, y - 22, 2, 22);
  const w = Math.sin(app.t * 5) * 1.5;
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x + 1, y - 22); ctx.quadraticCurveTo(x + 7, y - 20 + w, x + 11, y - 17 + w); ctx.lineTo(x + 1, y - 13); ctx.fill();
}
function drawWind(w, top) {
  const n = 18, dir = Math.sign(w), sp = Math.abs(w) * 0.9;
  ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const y = top + ((i * 97) % VH), len = 14 + (i % 4) * 8;
    let x = ((i * 53 + app.t * sp * (0.7 + (i % 3) * 0.2)) % (VW + 80)) - 40;
    if (dir < 0) x = VW - x;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - dir * len / 2, y - 2, x - dir * len, y); ctx.stroke();
  }
  // 작은 깃발로 방향 보이기 (양쪽 벽)
  for (const wx of [TILE, VW - TILE]) for (let k = 0; k < 3; k++) {
    const y = top + 60 + k * 150, fl = Math.sin(app.t * 12 + k) * 1.5;
    ctx.fillStyle = '#e8e2f8'; ctx.fillRect(wx - 1, y, 2, 14);
    ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(wx, y); ctx.lineTo(wx + dir * 12, y + 3 + fl); ctx.lineTo(wx, y + 7); ctx.fill();
  }
}
function drawLowG(top) {
  for (let i = 0; i < 26; i++) {
    const x = (i * 71) % VW, y = top + VH - ((i * 113 + app.t * (10 + i % 5 * 4)) % VH);
    ctx.fillStyle = `rgba(255,210,122,${0.25 + 0.25 * Math.sin(app.t * 2 + i)})`; ctx.beginPath(); ctx.arc(x, y, 1.3, 0, Math.PI * 2); ctx.fill();
  }
}

function drawToto(p) {
  const x = p.x + PW / 2, y = p.y + PHT + 0.5;
  const charging = p.ground && p.ch >= 0;
  const pw = charging ? p.ch / PH.chMax : 0;
  ctx.save();
  ctx.translate(x, y);
  if (charging) ctx.scale(1 + pw * 0.12, 1 - pw * 0.2);
  const air = !p.ground;
  const walk = p.ground && !charging && Math.abs(p.vx) > 20;
  drawChibi(ctx, HERO, 0, 0, 27, { t: app.t, walk, flip: p.face < 0, arms: air ? (p.vy < 0 ? 'up' : 'down') : 'down', lean: air ? Math.sign(p.vx) * 0.5 : 0, hurt: app.stun > 0.5, lose: app.stun > 0 && p.ground, happy: app.G.done });
  ctx.restore();
  if (charging) {
    const bw = 22, bx = x - bw / 2, by = p.y - 22;
    ctx.fillStyle = 'rgba(20,12,40,.75)'; rr(ctx, bx - 1, by - 1, bw + 2, 6, 3); ctx.fill();
    const full = pw >= 1;
    ctx.fillStyle = full ? (Math.floor(app.t * 10) % 2 ? '#fff' : C.gold) : pw > 0.66 ? C.gold : C.pink;
    rr(ctx, bx, by, Math.max(2, bw * pw), 4, 2); ctx.fill();
  }
}

function drawBubble(x, y, name, text) {
  ctx.font = `700 8px ${FONT}`;
  if (window.KemoTr) { text = window.KemoTr(text); name = window.KemoTr(name); }
  // 띄어쓰기가 없는 글(일본어·중국어)은 글자마다 나눔
  const sp = / /.test(text) ? ' ' : '';
  const words = sp ? text.split(' ') : [...text], lines = [];
  let cur = '';
  for (const w of words) { const tt = cur ? cur + sp + w : w; if (ctx.measureText(tt).width > 150 && cur) { lines.push(cur); cur = w; } else cur = tt; }
  if (cur) lines.push(cur);
  const w = Math.min(170, Math.max(...lines.map((l) => ctx.measureText(l).width), ctx.measureText(name).width) + 14), h = 16 + lines.length * 11;
  let bx = clamp(x - w / 2, 4, VW - w - 4), by = y - h;
  if (by < app.camY + 4) by = y + 36;
  ctx.fillStyle = 'rgba(243,239,255,.96)'; rr(ctx, bx, by, w, h, 6); ctx.fill();
  ctx.fillStyle = C.accent; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(name, bx + 7, by + 4);
  ctx.fillStyle = '#2a2147';
  lines.forEach((l, i) => ctx.fillText(l, bx + 7, by + 15 + i * 11));
}

function drawHud() {
  const G = app.G, W = cvs.W, p = G.p;
  const f = bodyFloor(p), z = zoneOf(f);
  const y = 60;
  label(ctx, `${f + 1}층 · ${ZONES[z].name}`, 12, y, { size: 14, align: 'left' });
  label(ctx, `⬆ ${Math.floor(heightOf(p.y))}m`, W - 12, y, { size: 16, align: 'right', color: C.gold });
  label(ctx, `${fmtT(G.t)}  ·  🐾 ${G.jumps}  ·  ⤵ ${G.falls}`, 12, y + 20, { size: 12, align: 'left', color: C.muted, lw: 3 });
  label(ctx, `최고 ${Math.floor(S.best[G.mode].h)}m${G.mode === 'easy' ? ' · 쉬운 모드' : ''}`, W - 12, y + 20, { size: 12, align: 'right', color: C.muted, lw: 3 });
  const got = G.stars.filter(Boolean).length;
  if (got) label(ctx, `★ ${got}`, W - 12, y + 38, { size: 12, align: 'right', color: C.gold, lw: 3 });
  // 바람 알림
  const fi = G.W.info[f];
  if (fi.wind) label(ctx, fi.wind > 0 ? '바람 →' : '← 바람', W / 2, y + 38, { size: 12, color: C.sky, lw: 3 });
  if (app.banner) {
    const b = app.banner;
    ctx.globalAlpha = Math.min(1, b.t * 1.5);
    const cy = V.oy + VH * V.s * 0.3;
    label(ctx, b.a, W / 2, cy, { size: 24, color: C.gold, lw: 6 });
    if (b.b) label(ctx, b.b, W / 2, cy + 30, { size: 13, color: '#fff', lw: 4 });
    ctx.globalAlpha = 1;
  }
  drawProgress();
  // 터치 버튼
  if (V.touch) {
    if (V.portrait) { ctx.fillStyle = 'rgba(12,8,26,.55)'; ctx.fillRect(0, V.ctrlTop, W, cvs.H - V.ctrlTop); }
    const held = new Set(ptrs.values());
    for (const b of V.btns) {
      const on = held.has(b.k);
      ctx.fillStyle = on ? 'rgba(255,159,192,.5)' : 'rgba(42,33,71,.7)';
      ctx.strokeStyle = 'rgba(243,239,255,.45)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const txt = b.k === 'jl' ? '↖ 뛰기' : b.k === 'jr' ? '뛰기 ↗' : b.k === 'wl' ? '◂' : '▸';
      label(ctx, txt, b.x, b.y + 1, { size: b.k[0] === 'j' ? 15 : 18, stroke: false, color: 'rgba(243,239,255,.92)' });
    }
    if (V.portrait) label(ctx, '둘 다 누르면 ↑ · 가운데는 걷기', W / 2, V.ctrlTop + 12, { size: 11, stroke: false, color: 'rgba(179,168,212,.8)' });
  }
}

// 탑 지도: 옆 자리가 넓으면 탑 전체와 지금 높이·최고 높이, 좁으면 오른쪽 가는 막대
function drawProgress() {
  const G = app.G, side = V.ox;
  const wide = side >= 110;
  const x = wide ? V.ox + VW * V.s + Math.min(60, side / 2 - 10) : V.ox + VW * V.s - 5;
  const w = wide ? 14 : 4;
  const y0 = V.oy + (wide ? 30 : 8), y1 = V.oy + VH * V.s - (wide ? 30 : 8), hh = y1 - y0;
  let acc = 0;
  ZONES.forEach((Z, i) => {
    const a = y1 - hh * (acc + Z.floors) / NF, b = y1 - hh * acc / NF;
    ctx.fillStyle = Z.rock[wide ? 1 : 0]; ctx.globalAlpha = wide ? 0.9 : 0.45; ctx.fillRect(x, a, w, b - a - (wide ? 1 : 0));
    acc += Z.floors;
    if (wide) label(ctx, Z.name, x + w + 8, (a + b) / 2, { size: 11, align: 'left', color: C.muted, lw: 3 });
  });
  ctx.globalAlpha = 1;
  const yy = (h) => y1 - hh * Math.min(1, h / TOP_M);
  const bh = S.best[G.mode].h;
  if (bh > 0) { ctx.fillStyle = C.gold; ctx.fillRect(x - 3, yy(bh) - 1, w + 6, 2); }
  TOWER.stars.forEach((st, i) => { if (G.stars[i]) { ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(x - (wide ? 8 : 3), yy(heightOf(st.y)), wide ? 2.5 : 1.5, 0, Math.PI * 2); ctx.fill(); } });
  const py = yy(heightOf(G.p.y));
  ctx.fillStyle = C.pink; ctx.beginPath(); ctx.arc(x + w / 2, py, wide ? 6 : 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
  if (wide) { drawCarrot(ctx, x + w / 2, y0 - 16, 0.55, app.t); }
}

// ───────────── 루프 ─────────────
let acc = 0;
const clock = loop((dt) => {
  app.t += dt;
  cvs.begin();
  if (!app.G) { drawIdle(); return; }
  const G = app.G;
  if (app.mode === 'play' || app.mode === 'ending') {
    const inp = app.mode === 'play' ? input() : { walk: 0, c: false, dir: 0 };
    acc += dt;
    let n = 0;
    while (acc >= DT && n < 12) {
      acc -= DT; n++;
      const ev = step(G, inp);
      if (ev.length) { sounds(ev); handle(ev); }
    }
    if (app.mode === 'play') { S.stats.time += dt; app.saveT += dt; if (app.saveT > 4) { app.saveT = 0; persist(); } }
    for (const e of app.fx) e.t += dt;
    app.fx = app.fx.filter((e) => e.t < 1.3);
    if (app.banner && (app.banner.t -= dt) <= 0) app.banner = null;
    if (app.stun > 0) app.stun -= dt;
    if (app.shake > 0) app.shake -= dt;
    if (app.talk) { app.talk.t += dt; if (app.talk.t > 3.6) { app.talk.t = 0; app.talk.i++; if (app.talk.i >= app.talk.lines.length) app.talk = null; } }
  } else acc = 0;
  const target = floorTopPx(bodyFloor(G.p));
  app.camY += (target - app.camY) * Math.min(1, dt * 14);
  if (Math.abs(target - app.camY) < 0.5) app.camY = target;
  drawWorld();
  drawHud();
});
function drawIdle() {
  const g = ctx.createLinearGradient(0, 0, 0, cvs.H); g.addColorStop(0, '#0c0a1e'); g.addColorStop(1, '#2a1f4a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, cvs.W, cvs.H);
  for (let i = 0; i < 80; i++) { ctx.globalAlpha = 0.3 + 0.4 * Math.abs(Math.sin(app.t + i)); ctx.fillStyle = '#fff'; ctx.fillRect((i * 137.5) % cvs.W, (i * 71.3) % cvs.H, 1.5, 1.5); }
  ctx.globalAlpha = 1;
}

window.addEventListener('blur', () => pauseScreen());
document.addEventListener('visibilitychange', () => { if (document.hidden) { pauseScreen(); if (app.G) persist(); } });
window.addEventListener('pagehide', () => { if (app.G) persist(); });
window.syasiLeaveGuard = () => (app.mode === 'play' || app.mode === 'pause') ? '그 자리에서 저장돼요. 나갈까요?' : '';

ready = true; layout();
titleScreen();
