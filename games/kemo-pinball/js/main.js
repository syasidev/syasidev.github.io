// 케모미미 핀볼 축제: 화면, 입력, 그리기, 저장
import * as P from './game.js';
import { drawChibi, drawBust, PALETTES, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, canvas, paint, load, save, loop, label, C, FONT } from '../../../assets/kemo/ui.js';
import { sfx, beep, noise } from '../../../assets/kemo/sound.js';

const { TW, TH, BR } = P;
const SAVE_KEY = 'kemo_pinball_save_v1', BEST_KEY = 'kemo_pinball_best';
const ARI = { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' };
const $ = (id) => document.getElementById(id);
const NABI = { animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' };
const app = { mode: 'title', g: null, pops: [], parts: [], msg: null, shake: 0, save: load(SAVE_KEY, { best: 0, games: 0, missions: 0, jackpots: 0 }) };
if (!app.save.tb) app.save.tb = { festival: app.save.best || 0 };
if (!app.save.pick) app.save.pick = 'festival';
window.__pinball = app;
let K = 1, OX = 0, OY = 0, WIDE = false, bg = null;
const cvs = canvas('cv', layout), ctx = cvs.ctx;

function layout(W, H) {
  WIDE = W >= H * 0.95 && W >= 600;
  if (WIDE) {
    K = Math.min((H - 12) / TH, (W - 360) / TW);
    OX = (W - TW * K) / 2; OY = (H - TH * K) / 2;
  } else {
    const top = 92;
    K = Math.min((W - 6) / TW, (H - top - 6) / TH);
    OX = (W - TW * K) / 2; OY = top + Math.max(0, (H - top - 6 - TH * K) / 2);
  }
  bg = null;
}

// ───────────── 창 ─────────────
function titleScreen() {
  app.mode = 'title'; setPlayUI(false);
  const s = app.save;
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">케모미미</div>
    <h1>핀볼 <em>축제</em></h1>
    <p class="lead">별빛 축제의 핀볼 기계에 친구들이 모였어요.<br>플리퍼로 공을 받아 치고, 친구들의 부탁을 들어주며 높은 점수를 노려요.</p>
    <div class="stats"><div><b>${s.best.toLocaleString()}</b><span>최고 점수</span></div><div><b>${s.missions}</b><span>들어준 부탁</span></div><div><b>${s.games}</b><span>한 판</span></div></div>
    <div class="tables">${P.TABLES.map((T, i) => `<button class="tcard${s.pick === T.id ? ' on' : ''}" data-act="t${i}">
      <canvas class="tface" data-who="${T.host}" width="56" height="56"></canvas>
      <span class="tt"><b>${T.name}</b><small>${T.desc}</small><em>최고 ${(s.tb[T.id] || 0).toLocaleString()}점</em></span></button>`).join('')}</div>
    <div class="btns col">
      <button class="btn primary block" data-act="play">게임 시작</button>
      <button class="btn block" data-act="help">하는 방법</button>
    </div></div>`, 'narrow');
  paint($('pv'), 240, 110, (x) => {
    drawChibi(x, PALETTES.dog, 62, 104, 84, { t: 1, arms: 'up', happy: true });
    drawChibi(x, ARI, 178, 104, 84, { t: 2, arms: 'front', flip: true });
    ball(x, 120, 46, 12);
  });
  document.querySelectorAll('.tface').forEach((c) => paint(c, 48, 48, (x) => drawBust(x, PAL(c.dataset.who), 24, 22, 44, {})));
  const pick = (i) => { s.pick = P.TABLES[i].id; save(SAVE_KEY, s); document.querySelectorAll('.tcard').forEach((el, j) => el.classList.toggle('on', i === j)); app.g = P.newGame(null, s.pick); bg = null; };
  bind({ play: start, help: () => helpScreen(titleScreen), t0: () => pick(0), t1: () => pick(1), t2: () => pick(2) });
}
function keysHelp() {
  return `<p>왼쪽 플리퍼 <kbd>Z</kbd> <kbd>←</kbd> <kbd>Shift</kbd> · 오른쪽 플리퍼 <kbd>/</kbd> <kbd>→</kbd> · 발사 <kbd>스페이스</kbd> <kbd>↓</kbd>를 누르고 있다가 떼기</p>`;
}
function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>조작</h3>
      <p>화면 <b>왼쪽 절반</b>을 누르면 왼쪽 플리퍼, <b>오른쪽 절반</b>을 누르면 오른쪽 플리퍼가 올라가요. 공이 발사대에 있을 때 오른쪽을 꾹 누르고 있다가 떼면 발사!</p>
      ${keysHelp()}
      <h3>스킬 샷</h3>
      <p>발사할 때 반짝이는 위쪽 레인에 공을 떨어뜨리면 5,000점. 힘을 조금만 모아야 레인에 떨어져요. 발사 전에 플리퍼로 반짝이는 레인을 옮길 수 있어요.</p>
      <h3>보너스 배수</h3>
      <p>위쪽 레인 셋을 모두 켜면 보너스 배수가 올라가요 (최대 ×6). 플리퍼를 누르면 켜진 불이 옆으로 옮겨 가요.</p>
      <h3>아리의 구멍과 멀티볼</h3>
      <p>오른쪽 아리의 구멍에 공을 세 번 넣으면 <b>멀티볼</b>! 공 세 개가 한꺼번에 나와요. 멀티볼 중에 구멍에 넣으면 <b>잭팟</b>.</p>
      <h3>친구들의 부탁</h3>
      <p>가운데에 친구의 부탁이 나와요. 들어주면 큰 점수, 3번째와 7번째 부탁을 들어주면 공이 하나 더 생겨요.</p>
      <h3>판마다 다른 장치</h3>
      <p><b>별빛 축제</b><br>표적 넷을 다 쓰러뜨리면 플리퍼 사이에 별빛 기둥이 올라와 20초 동안 가운데로 빠지지 않아요. 양쪽 인레인 별을 켜면 20초 동안 점수 2배.</p>
      <p><b>달빛 숲</b><br>왼쪽 입구로 힘차게 올려 치면 달빛 레일을 타고 오른쪽 플리퍼로 내려와요. 이어서 탈수록 점수가 커지고, 세 번마다 별빛 기둥. 그루터기 구멍은 공을 왼쪽 위로 보내 주고, 세 번 넣으면 멀티볼. 움직이는 보름달도 맞혀 봐요.</p>
      <p><b>꿀벌 꽃밭</b><br>꿀단지가 근처의 공을 끌어당겨 붙잡았다가 튕겨 내요. 날아다니는 꿀벌을 여섯 번 맞힐 때마다 별빛 기둥. 오른쪽의 작은 플리퍼도 오른쪽 버튼으로 움직여요.</p>
      <h3>공 지키기</h3>
      <p>발사하고 ${P.SAVE_TIME}초 안에 공이 빠지면 한 번 다시 줘요. 공은 모두 ${P.BALLS}개예요.</p>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}
function pauseScreen() {
  if (app.mode !== 'play') return;
  app.mode = 'pause'; releaseAll();
  show(`<div class="title"><h1>${app.g.score.toLocaleString()}<small style="font-size:16px;color:var(--muted)">점</small></h1><p class="lead">공 ${app.g.ball}/${P.BALLS}</p>
    <div class="btns col"><button class="btn primary block" data-act="resume">계속하기</button>
    <button class="btn block" data-act="restart">처음부터</button>
    <button class="btn block" data-act="help">하는 방법</button>
    <button class="btn block" data-act="quit">그만두기</button></div></div>`, 'narrow');
  bind({ resume, restart: start, help: () => helpScreen(pauseScreen), quit: () => { app.g = P.newGame(null, app.save.pick); bg = null; titleScreen(); } });
}
function resume() { hide(); app.mode = 'play'; setPlayUI(true); }
function resultScreen() {
  app.mode = 'result'; setPlayUI(false);
  const g = app.g, s = app.save, id = g.T.id, rec = g.score > (s.tb[id] || 0);
  s.games++; s.missions += g.missions; s.jackpots += g.stat.jack || 0;
  if (rec) s.tb[id] = g.score;
  s.best = Math.max(s.best, g.score);
  save(SAVE_KEY, s); save(BEST_KEY, s.best);
  show(`<div class="title"><canvas id="pv"></canvas>
    <h1>${rec ? '<em>최고 기록!</em>' : '게임 끝'}</h1>
    <p class="big">${g.score.toLocaleString()}<small>점</small></p>
    <p class="lead">${g.T.name} · 들어준 부탁 ${g.missions} · 범퍼 ${g.stat.bump}${rec ? '' : `<br>최고 점수 ${(s.tb[id] || 0).toLocaleString()}`}</p>
    <div class="btns col"><button class="btn primary block" data-act="again">다시 하기</button><button class="btn block" data-syasi-share data-record="${g.score.toLocaleString()}점">📤 결과 공유</button><button class="btn block" data-act="title">처음 화면</button></div></div>`, 'narrow');
  paint($('pv'), 220, 100, (x) => drawChibi(x, PALETTES.dog, 110, 96, 88, { t: 2, arms: rec ? 'up' : 'down', happy: rec, lose: !rec }));
  bind({ again: start, title: () => { app.g = P.newGame(null, s.pick); bg = null; titleScreen(); } });
}

// ───────────── 진행 ─────────────
function start() {
  app.g = P.newGame(null, app.save.pick); app.pops = []; app.parts = []; app.msg = null; bg = null;
  hide(); app.mode = 'play'; setPlayUI(true);
  say('발사대를 꾹 눌렀다 떼요!', app.g.T.host, 2.5);
}
function setPlayUI(on) { $('pauseBtn').hidden = !on; }
function say(text, who, t = 2) { app.msg = { text, who, t, T: t }; }

const PAL = (who) => who === 'gumiho' ? ARI : who === 'cat2' ? NABI : PALETTES[who];
function handle(ev) {
  const g = app.g;
  for (const e of ev) switch (e.t) {
    case 'flip': noise(0.03, { freq: 2400, vol: 0.08 }); break;
    case 'bump': beep(420 + e.id * 110, 0.07, { type: 'square', vol: 0.09 }); burst(g.T.bumpers[e.id].x, g.T.bumpers[e.id].y, '#ffd27a', 6); break;
    case 'sling': beep(300, 0.05, { type: 'triangle', vol: 0.14 }); break;
    case 'drop': beep(700, 0.06, { type: 'square', to: 300, vol: 0.08 }); break;
    case 'bank': sfx.up(); say('표적 완성!', 'bear', 1.4); break;
    case 'lane': beep(880 + e.id * 120, 0.08, { type: 'triangle', vol: 0.14 }); break;
    case 'lanes': sfx.coin(); say(`보너스 ×${e.x}!`, 'rabbit', 1.6); break;
    case 'skill': sfx.win(); say('스킬 샷! 5,000점', 'dog', 2); app.shake = 0.2; break;
    case 'spin': if (Math.random() < 0.5) beep(1200, 0.02, { type: 'square', vol: 0.05 }); break;
    case 'orbit': [660, 880].forEach((f, i) => beep(f * (1 + e.combo * 0.1), 0.08, { type: 'triangle', vol: 0.15, delay: i * 0.06 })); if (e.combo > 1) say(`궤도 콤보 ×${e.combo}!`, 'wolf', 1.4); break;
    case 'lock': beep(520, 0.12, { type: 'sine', to: 1040, vol: 0.2 }); say(`아리의 구슬 ${e.n}/3`, 'gumiho', 1.6); break;
    case 'multi': sfx.win(); say('별빛 멀티볼!', 'gumiho', 2.5); app.shake = 0.35; break;
    case 'jackpot': sfx.win(); say(`잭팟! ${e.n.toLocaleString()}점`, 'gumiho', 2); app.shake = 0.3; g.stat.jack = (g.stat.jack || 0) + 1; burst(e.x, e.y, '#ff9fc0', 18); break;
    case 'kick': noise(0.08, { freq: 500, vol: 0.2 }); break;
    case 'mission': sfx.up(); say(`${e.name}: 고마워! +${e.pts.toLocaleString()}`, e.who, 2.4); break;
    case 'extra': setTimeout(() => { sfx.coin(); say('공이 하나 더 생겼어요!', 'cat', 2); }, 900); break;
    case 'saved': say('공 지키기! 한 번 더', 'bear', 1.8); beep(660, 0.1, { type: 'triangle', vol: 0.15 }); break;
    case 'out': if (g.balls.length + g.feed > 0) beep(200, 0.15, { type: 'sawtooth', to: 120, vol: 0.12 }); break;
    case 'multiEnd': say('멀티볼 끝', 'gumiho', 1.4); break;
    case 'drain': sfx.lose(); app.drainShow = { ...e.bonus, t: 2.2 }; break;
    case 'again': say('한 번 더!', 'cat', 1.6); break;
    case 'over': setTimeout(resultScreen, 1600); break;
    case 'nudge': noise(0.1, { freq: 300, vol: 0.2 }); break;
    case 'post': sfx.up(); say(e.again ? '별빛 기둥 시간 연장!' : '별빛 기둥! 가운데를 막아 줘요', 'bear', 1.8); break;
    case 'postDown': beep(500, 0.15, { type: 'sine', to: 250, vol: 0.12 }); break;
    case 'inlane': beep(990 + e.side * 200, 0.08, { type: 'triangle', vol: 0.14 }); break;
    case 'double': sfx.win(); say('별빛 타임! 20초 동안 점수 2배', 'cat', 2); app.shake = 0.15; break;
    case 'doubleEnd': say('별빛 타임 끝', 'cat', 1.2); break;
    case 'ramp': [520, 660, 780].forEach((f, i) => beep(f, 0.07, { type: 'triangle', vol: 0.13, delay: i * 0.05 })); break;
    case 'rampDone': sfx.coin(); if (g.rampRun > 1) say(`달빛 레일 ×${g.rampRun}!`, 'wolf', 1.4); break;
    case 'warpIn': beep(300, 0.25, { type: 'sine', to: 900, vol: 0.16 }); break;
    case 'warpOut': beep(900, 0.18, { type: 'sine', to: 400, vol: 0.14 }); burst(g.T.warp.b.x, g.T.warp.b.y, '#8fc4f0', 10); break;
    case 'mover': beep(e.kind === 'bee' ? 1300 : 760, 0.09, { type: e.kind === 'bee' ? 'sawtooth' : 'sine', vol: 0.1 }); { const [mx, my] = P.moverPos(g, e.id); burst(mx, my, e.kind === 'bee' ? '#ffd27a' : '#e6f2ff', 8); } break;
    case 'magnet': beep(200, 0.3, { type: 'sine', to: 120, vol: 0.18 }); say('꿀단지가 공을 붙잡았어요!', 'bear', 1.2); break;
    case 'magnetOut': noise(0.1, { freq: 700, vol: 0.2 }); burst(g.T.magnet.x, g.T.magnet.y, '#ffd27a', 12); break;
    case 'launch': noise(0.12, { freq: 800, vol: 0.18 }); break;
    case 'thud': if (e.v > 500) noise(0.04, { freq: 1200, vol: Math.min(0.12, e.v / 8000) }); break;
    case 'pts': if (e.label || e.n >= 250) app.pops.push({ x: e.x, y: e.y, text: e.label || `+${e.n}`, t: 0.9, big: !!e.label }); break;
  }
}
function burst(x, y, col, n) {
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 120; app.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0.5, col }); }
}

// ───────────── 입력 ─────────────
const ptr = new Map(); const keys = { L: new Set(), R: new Set(), P: new Set() };
function sync() {
  const g = app.g; if (!g || app.mode !== 'play') return;
  let L = keys.L.size > 0, R = keys.R.size > 0, Pl = keys.P.size > 0;
  for (const side of ptr.values()) { if (side === 0) L = true; else { R = true; Pl = true; } }
  P.setFlipper(g, 0, L); P.setFlipper(g, 1, R); P.setPlunger(g, Pl);
}
function releaseAll() { ptr.clear(); keys.L.clear(); keys.R.clear(); keys.P.clear(); const g = app.g; if (g) { P.setFlipper(g, 0, false); P.setFlipper(g, 1, false); g.charging = false; g.charge = 0; } }
cvs.cv.addEventListener('pointerdown', (e) => {
  if (app.mode !== 'play') return;
  e.preventDefault();
  try { cvs.cv.setPointerCapture(e.pointerId); } catch (_) {}
  ptr.set(e.pointerId, e.clientX < window.innerWidth / 2 ? 0 : 1); sync();
});
const up = (e) => { if (ptr.delete(e.pointerId)) sync(); };
cvs.cv.addEventListener('pointerup', up); cvs.cv.addEventListener('pointercancel', up);
const KEYMAP = { KeyZ: 'L', ArrowLeft: 'L', ShiftLeft: 'L', Slash: 'R', ArrowRight: 'R', ShiftRight: 'R', Space: 'P', ArrowDown: 'P', Enter: 'P' };
addEventListener('keydown', (e) => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if (app.mode === 'play') pauseScreen(); else if (app.mode === 'pause') resume(); return; }
  const k = KEYMAP[e.code]; if (!k || app.mode !== 'play') return;
  e.preventDefault(); if (e.repeat) return;
  keys[k].add(e.code); sync();
});
addEventListener('keyup', (e) => { const k = KEYMAP[e.code]; if (!k) return; keys[k].delete(e.code); sync(); });
addEventListener('blur', () => { if (app.mode === 'play') pauseScreen(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && app.mode === 'play') pauseScreen(); });
$('pauseBtn').onclick = pauseScreen;

// ───────────── 그리기 ─────────────
function ball(x, bx, by, r) {
  const gr = x.createRadialGradient(bx - r * 0.35, by - r * 0.4, r * 0.1, bx, by, r);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#dcd6ee'); gr.addColorStop(1, '#7d7398');
  x.fillStyle = gr; x.beginPath(); x.arc(bx, by, r, 0, Math.PI * 2); x.fill();
}
function star(x, cx, cy, r, col) {
  x.fillStyle = col; x.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2); }
  x.closePath(); x.fill();
}

// 움직이지 않는 판 그림 (화면 크기나 판이 바뀔 때만 다시 그림)
function outline(x) { x.beginPath(); x.moveTo(12, 660); x.lineTo(12, 180); x.arc(P.ARC.x, P.ARC.y, P.ARC.r, Math.PI, 0); x.lineTo(350, 660); }
function buildBg() {
  const T = app.g.T, L = T.look;
  const c = document.createElement('canvas'), d = cvs.DPR;
  c.width = Math.ceil(TW * K * d); c.height = Math.ceil(TH * K * d);
  const x = c.getContext('2d'); x.setTransform(K * d, 0, 0, K * d, 0, 0);
  // 판 바탕
  x.save();
  outline(x); x.closePath();
  const gr = x.createLinearGradient(0, 0, 0, TH);
  gr.addColorStop(0, L.bg[0]); gr.addColorStop(0.55, L.bg[1]); gr.addColorStop(1, L.bg[2]);
  x.fillStyle = gr; x.fill(); x.clip();
  let s = 7;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  if (L.deco === 'festival') {
    for (let i = 0; i < 90; i++) { x.globalAlpha = 0.25 + r() * 0.5; x.fillStyle = r() < 0.2 ? '#ffd27a' : '#e6dcff'; x.fillRect(r() * TW, r() * TH, 1.4, 1.4); }
    x.globalAlpha = 1;
    x.fillStyle = 'rgba(255,210,122,.07)'; x.beginPath(); x.arc(170, 470, 64, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(255,210,122,.08)'; x.beginPath(); x.arc(170, 470, 44, 0, Math.PI * 2); x.fill();
    x.strokeStyle = 'rgba(255,159,192,.25)'; x.lineWidth = 1;
    x.beginPath(); x.moveTo(60, 120); x.quadraticCurveTo(170, 150, 280, 120); x.stroke();
    const FC = ['#ff9fc0', '#ffd27a', '#8fc4f0', '#6fdc8c', '#b99cff'];
    for (let i = 0; i < 9; i++) {
      const t = (i + 0.5) / 9, fx = 60 + 220 * t, fy = 120 + 60 * t * (1 - t);
      x.fillStyle = FC[i % 5]; x.globalAlpha = 0.45;
      x.beginPath(); x.moveTo(fx - 6, fy); x.lineTo(fx + 6, fy); x.lineTo(fx, fy + 11); x.closePath(); x.fill();
    }
  } else if (L.deco === 'forest') {
    for (let i = 0; i < 70; i++) { x.globalAlpha = 0.2 + r() * 0.5; x.fillStyle = '#dbe9ff'; x.fillRect(r() * TW, r() * 260, 1.3, 1.3); }
    // 큰 달
    x.globalAlpha = 1; x.fillStyle = 'rgba(230,242,255,.06)'; x.beginPath(); x.arc(170, 470, 70, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(230,242,255,.07)'; x.beginPath(); x.arc(170, 470, 46, 0, Math.PI * 2); x.fill();
    // 나무 그림자
    x.fillStyle = 'rgba(8,18,32,.55)';
    for (let i = 0; i < 9; i++) {
      const tx = 20 + i * 40 + r() * 16, th = 60 + r() * 60, ty = 640 - r() * 30;
      x.beginPath(); x.moveTo(tx, ty - th); x.lineTo(tx + 22, ty); x.lineTo(tx - 22, ty); x.closePath(); x.fill();
    }
    // 반딧불
    for (let i = 0; i < 26; i++) { x.globalAlpha = 0.25 + r() * 0.35; x.fillStyle = '#c9ff8a'; x.beginPath(); x.arc(30 + r() * 290, 150 + r() * 420, 1.6, 0, Math.PI * 2); x.fill(); }
    x.globalAlpha = 1;
  } else {
    // 벌집 무늬와 꽃
    x.strokeStyle = 'rgba(255,210,122,.07)'; x.lineWidth = 1;
    for (let row = 0; row < 26; row++) for (let col = 0; col < 14; col++) {
      const hx = col * 28 + (row % 2) * 14, hy = row * 25;
      x.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; x.lineTo(hx + Math.cos(a) * 14, hy + Math.sin(a) * 14); } x.closePath(); x.stroke();
    }
    const FC = ['#ff9fc0', '#ffd27a', '#ffffff', '#b99cff'];
    for (let i = 0; i < 22; i++) {
      const fx = 24 + r() * 300, fy = 140 + r() * 460, col = FC[i % 4];
      x.globalAlpha = 0.25; x.fillStyle = col;
      for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5; x.beginPath(); x.arc(fx + Math.cos(a) * 4, fy + Math.sin(a) * 4, 3, 0, Math.PI * 2); x.fill(); }
      x.fillStyle = '#ffd27a'; x.beginPath(); x.arc(fx, fy, 2, 0, Math.PI * 2); x.fill();
    }
    x.globalAlpha = 1;
    x.fillStyle = 'rgba(255,210,122,.07)'; x.beginPath(); x.arc(170, 470, 64, 0, Math.PI * 2); x.fill();
  }
  // 발사대 줄 바닥
  x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(328, 170, 22, 490);
  if (T.orbit) { x.fillStyle = 'rgba(143,196,240,.07)'; x.fillRect(12, 190, 32, 140); arrow(x, 28, 360, -Math.PI / 2, '#8fc4f0'); }
  if (T.saucer) arrow(x, T.saucer.x - 14, T.saucer.y + 40, -Math.PI / 2 - 0.4, '#ff9fc0');
  if (T.ramp) arrow(x, T.ramp.mouth.x, T.ramp.mouth.y + 56, -Math.PI / 2, '#a9cdf0');
  if (T.warp) arrow(x, T.warp.a.x - 10, T.warp.a.y + 40, -Math.PI / 2 - 0.3, '#c9ff8a');
  arrow(x, 170, T.drops ? T.drops.y + 26 : 330, -Math.PI / 2, '#ffd27a');
  // 인레인 바닥
  for (const side of [0, 1]) {
    const m = (v) => side ? 340 - v : v;
    x.fillStyle = 'rgba(255,255,255,.04)';
    x.beginPath(); x.moveTo(m(P.GUIDE[0][0]), P.GUIDE[0][1]); x.lineTo(m(P.ISLE[0][0]), P.ISLE[0][1]); x.lineTo(m(P.ISLE[3][0]), P.ISLE[3][1]); x.lineTo(m(P.GUIDE[1][0]), P.GUIDE[1][1]); x.closePath(); x.fill();
  }
  x.restore();
  // 벽
  x.lineCap = 'round'; x.lineJoin = 'round';
  for (const sg of T.geo.segs) {
    if (sg.kind === 'drop' || sg.kind === 'sling') continue;
    const w = Math.max(3, sg.r * 2);
    x.strokeStyle = sg.oneway ? 'rgba(255,210,122,.7)' : L.wall; x.lineWidth = sg.oneway ? 2 : w;
    x.beginPath(); x.moveTo(sg.ax, sg.ay); x.lineTo(sg.bx, sg.by); x.stroke();
  }
  // 바깥 테두리 빛
  x.strokeStyle = L.glow; x.lineWidth = 6; outline(x); x.stroke();
  x.strokeStyle = L.rim; x.lineWidth = 2; x.stroke();
  // 섬 채우기
  for (const side of [1, -1]) {
    const pts = P.ISLE.map(([a, b]) => [side > 0 ? a : 340 - a, b]);
    x.fillStyle = L.isle; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill();
    x.strokeStyle = L.wall; x.lineWidth = 3; x.stroke();
  }
  // 구멍 둘레
  if (T.saucer) { x.fillStyle = '#120c24'; x.beginPath(); x.arc(T.saucer.x, T.saucer.y, T.saucer.r + 1, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#ff9fc0'; x.lineWidth = 2; x.stroke(); }
  if (T.warp) {
    // 그루터기
    for (const [hx, hy, lit] of [[T.warp.a.x, T.warp.a.y, 1], [T.warp.b.x, T.warp.b.y, 0]]) {
      x.fillStyle = '#6a4a2c'; x.beginPath(); x.ellipse(hx, hy + 2, 17, 13, 0, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#9a7048'; x.lineWidth = 2; x.stroke();
      x.fillStyle = lit ? '#0a0a14' : '#3e2a18'; x.beginPath(); x.ellipse(hx, hy, 11, 8.5, 0, 0, Math.PI * 2); x.fill();
      if (!lit) { x.strokeStyle = '#8a6a48'; x.lineWidth = 1; for (const rr2 of [3, 6]) { x.beginPath(); x.ellipse(hx, hy, rr2 * 1.3, rr2, 0, 0, Math.PI * 2); x.stroke(); } }
    }
  }
  if (T.magnet) {
    const M = T.magnet;
    x.strokeStyle = 'rgba(255,210,122,.16)'; x.lineWidth = 1; x.setLineDash([3, 5]);
    x.beginPath(); x.arc(M.x, M.y, M.r, 0, Math.PI * 2); x.stroke(); x.setLineDash([]);
  }
  bg = c;
}
function arrow(x, ax, ay, a, col) {
  x.save(); x.translate(ax, ay); x.rotate(a + Math.PI / 2);
  x.fillStyle = col; x.globalAlpha = 0.35;
  x.beginPath(); x.moveTo(0, -9); x.lineTo(7, 4); x.lineTo(0, 1); x.lineTo(-7, 4); x.closePath(); x.fill();
  x.restore();
}

const BC = { ears: ['#ff8fb4', '#8fc4f0', '#ffd27a'], mushroom: ['#ff6f8a', '#b99cff', '#ff9f5a'], flower: ['#ff9fc0', '#b99cff', '#ffffff'] };
function drawBumper(x, T, bp, i, flash) {
  const look = T.bumperLook, col = BC[look][i % 3], R = P.BUMPER_R + (flash ? 2 : 0);
  x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.arc(bp.x + 2, bp.y + 3, R, 0, Math.PI * 2); x.fill();
  if (look === 'ears') {
    x.fillStyle = flash ? '#fff' : col; x.beginPath(); x.arc(bp.x, bp.y, R, 0, Math.PI * 2); x.fill();
    x.fillStyle = flash ? col : '#fff7'; x.beginPath(); x.arc(bp.x, bp.y, R * 0.62, 0, Math.PI * 2); x.fill();
    x.fillStyle = flash ? '#fff' : col;
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(bp.x + s * 6, bp.y - R + 3); x.lineTo(bp.x + s * 14, bp.y - R - 7); x.lineTo(bp.x + s * 15, bp.y - R + 8); x.closePath(); x.fill(); }
    star(x, bp.x, bp.y, 6, flash ? '#fff' : '#ffffffcc');
  } else if (look === 'mushroom') {
    x.fillStyle = '#f3efe0'; rr(x, bp.x - 6, bp.y - 2, 12, R, 4); x.fill();
    x.fillStyle = flash ? '#fff' : col; x.beginPath(); x.arc(bp.x, bp.y, R, 0, Math.PI * 2); x.fill();
    x.fillStyle = flash ? col : '#fff';
    for (const [dx, dy, rr2] of [[-7, -6, 3.5], [6, -8, 3], [2, 3, 4], [-8, 5, 2.5], [9, 4, 2.5]]) { x.beginPath(); x.arc(bp.x + dx, bp.y + dy, rr2, 0, Math.PI * 2); x.fill(); }
  } else {
    x.fillStyle = flash ? '#fff' : col;
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; x.beginPath(); x.arc(bp.x + Math.cos(a) * R * 0.55, bp.y + Math.sin(a) * R * 0.55, R * 0.5, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = flash ? col : '#ffd27a'; x.beginPath(); x.arc(bp.x, bp.y, R * 0.45, 0, Math.PI * 2); x.fill();
  }
}
function drawBee(x, mx, my, t, flash) {
  const wing = Math.sin(t * 40) * 0.5 + 0.5;
  x.fillStyle = 'rgba(255,255,255,.6)';
  x.beginPath(); x.ellipse(mx - 4, my - 9, 5, 3 + wing * 3, -0.5, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.ellipse(mx + 4, my - 9, 5, 3 + wing * 3, 0.5, 0, Math.PI * 2); x.fill();
  x.fillStyle = flash ? '#fff' : '#ffd27a'; x.beginPath(); x.ellipse(mx, my, 11, 9, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#3a2a12'; x.fillRect(mx - 4, my - 8, 3, 16); x.fillRect(mx + 2, my - 8, 3, 16);
  x.fillStyle = '#fff'; x.beginPath(); x.arc(mx + 7, my - 2, 2.2, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#1a1430'; x.beginPath(); x.arc(mx + 7.5, my - 2, 1.1, 0, Math.PI * 2); x.fill();
}
function drawMoon(x, mx, my, r, flash) {
  x.fillStyle = 'rgba(230,242,255,.18)'; x.beginPath(); x.arc(mx, my, r + 6, 0, Math.PI * 2); x.fill();
  x.fillStyle = flash ? '#ffffff' : '#f4f0d8'; x.beginPath(); x.arc(mx, my, r, 0, Math.PI * 2); x.fill();
  x.fillStyle = 'rgba(160,150,120,.35)';
  for (const [dx, dy, rr2] of [[-4, -3, 3], [4, 2, 2.4], [-1, 5, 1.8]]) { x.beginPath(); x.arc(mx + dx, my + dy, rr2, 0, Math.PI * 2); x.fill(); }
}

function drawTable(t) {
  const g = app.g, x = ctx, T = g.T;
  if (!bg) buildBg();
  x.drawImage(bg, 0, 0, TW, TH);
  x.lineCap = 'round';
  // 위쪽 레인 불
  for (let i = 0; i < 3; i++) {
    const lx = P.LANES[i], ly = P.LANE_Y1 - 4, on = g.lanes[i], lit = g.skill && g.balls.some((b) => b.plunger || b.launched) && g.laneLit === i;
    x.fillStyle = on ? '#ffd27a' : 'rgba(255,210,122,.18)';
    if (lit && Math.floor(t * 6) % 2) x.fillStyle = '#ff9fc0';
    star(x, lx, ly, 7, x.fillStyle);
    if (g.laneFlash[i] > 0) { x.globalAlpha = g.laneFlash[i] * 2; star(x, lx, ly, 12, '#fff'); x.globalAlpha = 1; }
  }
  // 꿀단지 (자석)
  if (T.magnet) {
    const M = T.magnet, pulse = 0.5 + 0.5 * Math.sin(t * 4);
    x.strokeStyle = `rgba(255,210,122,${0.12 + pulse * 0.12})`; x.lineWidth = 2;
    for (let k = 0; k < 3; k++) { const rr2 = M.r * ((t * 0.6 + k / 3) % 1); x.beginPath(); x.arc(M.x, M.y, rr2, 0, Math.PI * 2); x.stroke(); }
    x.fillStyle = '#c98a2a'; rr(x, M.x - 15, M.y - 10, 30, 24, 9); x.fill();
    x.fillStyle = '#ffd27a'; rr(x, M.x - 15, M.y - 14, 30, 8, 4); x.fill();
    x.fillStyle = '#f0b040'; x.beginPath(); x.ellipse(M.x, M.y - 10, 12, 4, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#7a4a10'; x.font = `800 8px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('HONEY', M.x, M.y + 3);
  }
  // 범퍼
  T.bumpers.forEach((bp, i) => drawBumper(x, T, bp, i, g.bumpFlash[i] > 0));
  // 고무줄
  for (const side of [0, 1]) {
    const m = side ? (v) => 340 - v : (v) => v, hit = g.sling[side] > 0;
    const [a, b] = [P.ISLE[1], P.ISLE[2]];
    x.strokeStyle = hit ? '#fff' : T.look.sling; x.lineWidth = 6;
    const sg = T.geo.segs.find((s) => s.kind === 'sling' && s.id === side), bow = hit ? 4 : 0;
    x.beginPath(); x.moveTo(m(a[0]), a[1]); x.quadraticCurveTo((m(a[0]) + m(b[0])) / 2 + sg.fx * bow, (a[1] + b[1]) / 2 + sg.fy * bow, m(b[0]), b[1]); x.stroke();
  }
  // 인레인 별
  if (T.inlaneStars) for (const side of [0, 1]) {
    const sx = side ? 340 - 84 : 84, on = g.inl[side];
    star(x, sx, 492, 6, on ? '#ffd27a' : 'rgba(255,210,122,.2)');
  }
  // 쓰러지는 표적
  if (T.drops) T.drops.xs.forEach((dx, i) => {
    const down = g.drops[i], Y = T.drops.y;
    x.fillStyle = down ? 'rgba(255,210,122,.15)' : (g.dropFlash[i] > 0 ? '#fff' : '#ffd27a');
    rr(x, dx - 10, Y - (down ? 2 : 5), 20, down ? 4 : 10, 3); x.fill();
    if (!down) { x.fillStyle = '#8a5a1c'; x.beginPath(); x.arc(dx, Y, 2, 0, Math.PI * 2); x.fill(); }
  });
  // 바람개비
  if (T.orbit) {
    const sp = Math.cos(g.spinA);
    x.fillStyle = '#8fc4f0'; rr(x, P.SPINNER.x - 13, P.SPINNER.y - 3 * Math.abs(sp) - 1, 26, 6 * Math.abs(sp) + 2, 2); x.fill();
    x.fillStyle = '#e6f2ff'; x.fillRect(P.SPINNER.x - 15, P.SPINNER.y - 1, 2, 2); x.fillRect(P.SPINNER.x + 13, P.SPINNER.y - 1, 2, 2);
  }
  // 아리의 구멍 / 그루터기: 구슬 불 3개
  const lockAt = T.saucer || (T.warp && T.warp.lock ? T.warp.a : null);
  if (lockAt) {
    for (let i = 0; i < 3; i++) {
      const on = g.multi || i < g.locks;
      x.fillStyle = on ? (g.multi && Math.floor(t * 5) % 2 ? '#fff' : '#ff9fc0') : 'rgba(255,159,192,.2)';
      x.beginPath(); x.arc(lockAt.x - 14 + i * 14, lockAt.y + 24, 4, 0, Math.PI * 2); x.fill();
    }
  }
  if (T.saucer) { x.save(); x.globalAlpha = 0.9; drawBust(x, ARI, T.saucer.x, T.saucer.y - 34, 22, { time: t }); x.restore(); }
  if (T.warp) { x.save(); x.globalAlpha = 0.85; drawBust(x, PALETTES.rabbit, T.warp.a.x + 22, T.warp.a.y - 30, 20, { time: t }); x.restore(); }
  // 움직이는 표적
  if (T.movers) T.movers.forEach((mv, i) => {
    const [mx, my] = P.moverPos(g, i), f = g.moverFlash[i] > 0;
    x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 2; x.beginPath(); x.moveTo(mv.x0, my); x.lineTo(mv.x1, my); x.stroke();
    if (mv.kind === 'bee') drawBee(x, mx, my, t + i, f); else drawMoon(x, mx, my, mv.r, f);
  });
  // 별빛 기둥 / 2배 시간 표시
  if (g.postT > 0) {
    const blink = g.postT > 3 || Math.floor(t * 8) % 2;
    x.fillStyle = 'rgba(255,210,122,.25)'; x.beginPath(); x.arc(P.POST.x, P.POST.y, P.POST.r + 6, 0, Math.PI * 2); x.fill();
    x.fillStyle = blink ? '#ffd27a' : '#fff'; x.beginPath(); x.arc(P.POST.x, P.POST.y, P.POST.r, 0, Math.PI * 2); x.fill();
    star(x, P.POST.x, P.POST.y, 4, '#fff');
  }
  if (g.dblT > 0) label(x, `×2  ${Math.ceil(g.dblT)}`, 170, 404, { size: 12, color: '#ffd27a', lw: 3 });
  // 공 지키기 불
  if (g.saveT > 0 || g.balls.some((b) => b.plunger) && !g.saved) {
    x.fillStyle = g.saveT > 0 && (g.saveT > 3 || Math.floor(t * 6) % 2) ? '#6fdc8c' : 'rgba(111,220,140,.18)';
    x.font = `800 9px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.beginPath(); x.arc(170, 616, 5, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(111,220,140,.7)'; x.fillText('SAVE', 170, 630);
  }
  // 친구 부탁 (가운데 달 위)
  const m = P.mission(g);
  x.save(); x.globalAlpha = 0.85;
  drawBust(x, PAL(m.who), 170, 440, 30, { time: t });
  x.restore();
  x.font = `800 10px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(243,239,255,.85)';
  x.fillText(m.text.replace('{n}', m.goal), 170, 482);
  x.fillStyle = 'rgba(255,255,255,.12)'; rr(x, 135, 492, 70, 5, 2.5); x.fill();
  x.fillStyle = '#ffd27a'; rr(x, 135, 492, 70 * Math.min(1, m.count / m.goal), 5, 2.5); x.fill();
  // 발사대
  const pb = g.balls.find((b) => b.plunger), ch = g.charging ? g.charge : 0;
  const py = P.PLUNGE_Y + ch * 14;
  x.strokeStyle = '#b3a8d4'; x.lineWidth = 1.5; x.beginPath();
  for (let i = 0; i <= 8; i++) x.lineTo(P.LANE_X + (i % 2 ? 6 : -6), py + 4 + i * ((TH - py - 6) / 8));
  x.stroke();
  x.fillStyle = '#e0588a'; rr(x, P.LANE_X - 9, py, 18, 6, 2); x.fill();
  if (pb) {
    x.fillStyle = 'rgba(255,255,255,.12)'; rr(x, 331, 300, 4, 200, 2); x.fill();
    const lo = 0.15, hi = 0.4; // 레인에 떨어지는 힘 (대략)
    x.fillStyle = 'rgba(255,159,192,.35)'; x.fillRect(331, 500 - 200 * hi, 4, 200 * (hi - lo));
    x.fillStyle = '#ffd27a'; rr(x, 331, 500 - 200 * ch, 4, 200 * ch, 2); x.fill();
  }
  // 플리퍼
  for (const f of g.flip) {
    const [tx, ty] = P.flipperTip(f), a = f.a, r0 = f.small ? 6 : P.FL.r0, r1 = f.small ? 4 : P.FL.r1;
    const nx = -Math.sin(a), ny = Math.cos(a);
    x.fillStyle = f.on ? '#ffffff' : (f.small ? '#ffe6a8' : '#ffd6e6');
    x.beginPath();
    x.arc(f.px, f.py, r0, a + Math.PI / 2, a - Math.PI / 2);
    x.lineTo(tx - nx * r1, ty - ny * r1);
    x.arc(tx, ty, r1, a - Math.PI / 2, a + Math.PI / 2);
    x.closePath(); x.fill();
    x.fillStyle = '#e0588a'; x.beginPath(); x.arc(f.px, f.py, 3, 0, Math.PI * 2); x.fill();
  }
  // 공 (레일 위의 공은 레일과 함께 나중에)
  for (const b of g.balls) {
    if (b.ramp || b.hidden) continue;
    x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.arc(b.x + 2, b.y + 3, BR, 0, Math.PI * 2); x.fill();
    ball(x, b.x, b.y, BR);
  }
  // 달빛 레일 (공보다 위에 떠 있음)
  if (T.ramp) {
    const pth = T.ramp.path, on = g.balls.some((b) => b.ramp);
    x.lineJoin = 'round';
    x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 16; x.beginPath(); pth.forEach(([a, b], i) => i ? x.lineTo(a + 3, b + 4) : x.moveTo(a + 3, b + 4)); x.stroke();
    x.strokeStyle = on ? 'rgba(169,205,240,.45)' : 'rgba(169,205,240,.22)'; x.lineWidth = 16; x.beginPath(); pth.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke();
    x.strokeStyle = on ? '#e6f2ff' : '#a9cdf0'; x.lineWidth = 2;
    for (const off of [-7, 7]) {
      x.beginPath();
      for (let i = 0; i < pth.length; i++) {
        const p0 = pth[Math.max(0, i - 1)], p1 = pth[Math.min(pth.length - 1, i + 1)], dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy) || 1;
        const px = pth[i][0] - dy / L * off, py2 = pth[i][1] + dx / L * off;
        i ? x.lineTo(px, py2) : x.moveTo(px, py2);
      }
      x.stroke();
    }
    for (const b of g.balls) if (b.ramp) { ball(x, b.x, b.y, BR + 1.5); }
  }
  // 파편, 점수
  for (const p of app.parts) { x.globalAlpha = Math.min(1, p.t * 3); x.fillStyle = p.col; x.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }
  x.globalAlpha = 1;
  for (const p of app.pops) {
    x.globalAlpha = Math.min(1, p.t * 2.5);
    label(x, p.text, p.x, p.y - (0.9 - p.t) * 24, { size: p.big ? 14 : 10, color: p.big ? '#ffd27a' : '#fff', lw: 3 });
  }
  x.globalAlpha = 1;
}

function drawHud(t) {
  const g = app.g, x = ctx, W = cvs.W, H = cvs.H;
  const lines = [`공 ${'●'.repeat(Math.max(0, g.ballsLeft))}${g.extra ? ' +' + g.extra : ''}`, `보너스 ×${g.bonusX}`];
  if (WIDE) {
    const rx = OX + TW * K + 24, cy = H / 2;
    x.textAlign = 'left';
    label(x, '점수', rx, cy - 60, { size: 13, color: C.muted, align: 'left', stroke: false, weight: 700 });
    label(x, g.score.toLocaleString(), rx, cy - 32, { size: 30, align: 'left' });
    label(x, lines[0], rx, cy + 4, { size: 15, align: 'left', color: C.pink });
    label(x, lines[1], rx, cy + 28, { size: 15, align: 'left', color: C.gold });
    if (g.multi) label(x, '멀티볼!', rx, cy + 56, { size: 15, align: 'left', color: '#fff' });
    if (app.msg) drawMsg(OX - 24, cy, 'right');
  } else {
    const y = 66;
    label(x, g.score.toLocaleString(), W / 2, y - 6, { size: 24 });
    label(x, lines[0], W / 2 - 8, y + 16, { size: 11, color: C.pink, lw: 3, align: 'right' });
    label(x, g.multi ? '멀티볼!' : lines[1], W / 2 + 8, y + 16, { size: 11, color: C.gold, lw: 3, align: 'left' });
    if (app.msg) drawMsg(W / 2, OY + 150 * K, 'center');
  }
  if (app.drainShow) {
    const d = app.drainShow, cx = OX + TW * K / 2, cy = OY + 300 * K;
    x.globalAlpha = Math.min(1, d.t * 2);
    x.fillStyle = 'rgba(20,12,40,.85)'; rr(x, cx - 110, cy - 34, 220, 68, 14); x.fill();
    label(x, `보너스 ${d.bonus.toLocaleString()} × ${d.x}`, cx, cy - 12, { size: 14, color: C.muted, stroke: false });
    label(x, `+${d.total.toLocaleString()}`, cx, cy + 14, { size: 22, color: C.gold, stroke: false });
    x.globalAlpha = 1;
  }
}
function drawMsg(mx, my, align) {
  const m = app.msg, x = ctx;
  const a = Math.min(1, m.t * 3, (m.T - m.t) * 8 + 0.2);
  x.globalAlpha = Math.max(0, a);
  x.font = `800 14px ${FONT}`;
  const w = x.measureText(m.text).width + 64, h = 44;
  const bx = align === 'right' ? mx - w : align === 'center' ? mx - w / 2 : mx;
  x.fillStyle = 'rgba(34,26,59,.92)'; rr(x, bx, my - h / 2, w, h, 14); x.fill();
  x.strokeStyle = '#ff9fc0'; x.lineWidth = 1.5; x.stroke();
  x.save(); x.beginPath(); x.rect(bx, my - h / 2, 52, h); x.clip();
  drawBust(x, PAL(m.who) || PALETTES.dog, bx + 26, my - h / 2 + 4, 38, {});
  x.restore();
  label(x, m.text, bx + 52, my, { size: 14, align: 'left', stroke: false });
  x.globalAlpha = 1;
}

function frame(dt, now) {
  const g = app.g;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cvs.cv.width, cvs.cv.height);
  cvs.begin();
  if (!g) return;
  if (app.mode === 'play') {
    P.step(g, dt);
    handle(g.ev); g.ev.length = 0;
    if (app.msg) { app.msg.t -= dt; if (app.msg.t <= 0) app.msg = null; }
    if (app.drainShow) { app.drainShow.t -= dt; if (app.drainShow.t <= 0) app.drainShow = null; }
    for (const p of app.pops) p.t -= dt;
    app.pops = app.pops.filter((p) => p.t > 0);
    for (const p of app.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt; }
    app.parts = app.parts.filter((p) => p.t > 0);
    if (app.shake > 0) app.shake -= dt;
  }
  ctx.save();
  const sh = app.shake > 0 ? app.shake * 10 : 0;
  ctx.translate(OX + (Math.random() - 0.5) * sh, OY + (Math.random() - 0.5) * sh);
  ctx.scale(K, K);
  drawTable(now);
  ctx.restore();
  drawHud(now);
}

loop(frame);
// 처음 화면 뒤에 보일 판
app.g = P.newGame(null, app.save.pick);
titleScreen();
