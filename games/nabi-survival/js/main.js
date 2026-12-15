// 나비의 좀비 생존기: 시작점. 화면 전환과 입력을 이어 붙인다.
import { createInput } from './input.js';
import { createScene, update, interact, startReload, throwItem } from './game.js';
import * as G from './game.js';
import { draw, TS } from './render.js';
import * as UI from './ui.js';
import { newRun } from './inv.js';
import { ITEMS } from './data.js';
import { newSeed } from './rng.js';
import { loadSave, writeSave, updateBest, clearSave } from './save.js';
import * as Inv from './inv.js';

const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const I = createInput(cv);
const app = { mode: 'title', run: null, S: null, demo: null, I };
window.__nabi = app; // 테스트용
window.__cat = (id) => ITEMS[id].cat;
app.G = G; app.UI = UI;

let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
}
resize();
addEventListener('resize', resize);

// ───────────── 흐름 ─────────────

const flow = {
  newGame() {
    clearSave();
    const run = newRun();
    run.explored = 1;
    run.place = { type: 'village', seed: newSeed(), danger: 1, luck: false };
    writeSave(run);
    start(run);
    UI.toast('1일째. 살아남자!');
  },
  cont() {
    const run = loadSave();
    if (!run) return flow.newGame();
    start(run);
  },
  toTitle() {
    app.S = null; app.run = null;
    app.mode = 'title';
    UI.showTitle(app, flow);
  }
};

app.flow = flow;

function start(run) {
  app.run = run;
  app.S = createScene(run);
  app.mode = 'play';
  UI.closePanel(app);
  app.mode = 'play';
}

app.travel = (o) => travel(o);
function travel(opt) {
  const run = app.run;
  const st = Inv.stats(run);
  run.day++;
  run.explored++;
  run.hunger -= Math.round(opt.cost * (1 - st.travel));
  if (run.hunger < 0) { run.hp = Math.max(1, run.hp + run.hunger * 0.5); run.hunger = 0; }
  run.place = { type: opt.type, seed: opt.seed, danger: opt.danger, luck: st.luck > 0 };
  writeSave(run);
  updateBest(run);
  start(run);
  UI.toast(run.day + '일째. 도착했어요 (자동 저장)', 'good');
}

// 나가기 버튼 확인
window.syasiLeaveGuard = () => (app.S && (app.mode === 'play' || app.mode === 'panel'))
  ? '지금 나가면 이 장소에 도착한 뒤의 진행은 저장되지 않아요. 나갈까요?' : '';

// ───────────── 터치 버튼 ─────────────

const tAtk = document.getElementById('tAtk');
const tRun = document.getElementById('tRun');
const tUse = document.getElementById('tUse');
const hold = (el, on, off) => {
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); I.setTouch(true); on(); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, off);
};
hold(tAtk, () => { I.tAttack = true; tAtk.classList.add('on'); }, () => { I.tAttack = false; tAtk.classList.remove('on'); });
tRun.addEventListener('pointerdown', (e) => { e.preventDefault(); I.tRun = !I.tRun; tRun.classList.toggle('on', I.tRun); });
tUse.addEventListener('pointerdown', (e) => { e.preventDefault(); if (app.mode === 'play') interact(app.S); });
document.getElementById('hBag').addEventListener('click', () => { if (app.mode === 'play') UI.showBag(app); });
document.getElementById('hMenu').addEventListener('click', () => { if (app.mode === 'play') UI.showPause(app, flow); });

// ───────────── 입력 → 게임 ─────────────

function firstThrowable(run) {
  return run.inv.findIndex((it) => it && ITEMS[it.id].cat === 'throw');
}

function autoAim(S) {
  const p = S.player;
  let best = null, bd = 7;
  for (const z of S.zombies) {
    if (!S.vis[Math.floor(z.y) * S.m.W + Math.floor(z.x)]) continue;
    const d = Math.hypot(z.x - p.x, z.y - p.y);
    if (d < bd && G.los(S.m, p.x, p.y, z.x, z.y)) { bd = d; best = z; }
  }
  return best ? Math.atan2(best.y - p.y, best.x - p.x) : null;
}

function handleInput() {
  const keys = I.take();
  if (app.mode === 'panel') {
    if (keys.some((k) => k === 'Escape' || k === 'Tab' || k === 'KeyI') && UI.isClosable()) UI.closePanel(app);
    return;
  }
  if (app.mode !== 'play') return;
  const S = app.S;
  for (const k of keys) {
    if (k === 'KeyE' || k === 'KeyF' || k === 'Enter') interact(S);
    else if (k === 'KeyR') startReload(S);
    else if (k === 'Tab' || k === 'KeyI' || k === 'KeyB') { UI.showBag(app); return; }
    else if (k === 'Escape' || k === 'KeyP') { UI.showPause(app, flow); return; }
    else if (k === 'KeyG') {
      const i = firstThrowable(app.run);
      if (i >= 0) throwItem(S, i); else UI.toast('던질 물건이 없어요');
    }
  }
  const [mx, my] = I.move();
  const inp = S.input;
  inp.mx = mx; inp.my = my;
  inp.run = I.keys.has('ShiftLeft') || I.keys.has('ShiftRight') || I.tRun;
  inp.attack = I.mouse.down || I.keys.has('Space') || I.tAttack;
  inp.aimDist = 0;
  if (I.touch) {
    inp.aim = inp.attack ? autoAim(S) : null;
    if (inp.aim === null && !(mx || my)) inp.aim = S.player.ang;
  } else if (I.mouse.seen && S.cam) {
    const wx = (S.cam.x + I.mouse.x / S.cam.zoom) / TS;
    const wy = (S.cam.y + I.mouse.y / S.cam.zoom) / TS;
    inp.aim = Math.atan2(wy - (S.player.y - 0.4), wx - S.player.x);
    inp.aimDist = Math.hypot(wx - S.player.x, wy - S.player.y);
  } else inp.aim = null;
}

function processEvents() {
  const S = app.S;
  const evs = S.events;
  S.events = [];
  for (const ev of evs) {
    if (ev.type === 'toast') UI.toast(ev.text);
    else if (ev.type === 'bitten') UI.toast('물렸어요! 감염 +' + Math.round(ev.inf), 'bad');
    else if (ev.type === 'loot') { UI.showLoot(app, ev.c); }
    else if (ev.type === 'exit') { UI.showTravel(app, travel); }
    else if (ev.type === 'dead') {
      app.mode = 'dead';
      updateBest(app.run);
      UI.showDeath(app, ev.cause, flow);
      return;
    }
  }
}

// ───────────── 조이스틱 표시 ─────────────

const joyBase = document.getElementById('joyBase');
const joyKnob = document.getElementById('joyKnob');
function drawJoy() {
  const j = I.joy;
  const on = j.id !== null && app.mode === 'play';
  joyBase.hidden = !on;
  if (!on) return;
  joyBase.style.left = j.ox + 'px';
  joyBase.style.top = j.oy + 'px';
  let dx = j.x - j.ox, dy = j.y - j.oy;
  const d = Math.hypot(dx, dy), max = 40;
  if (d > max) { dx = dx / d * max; dy = dy / d * max; }
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
}

// ───────────── 첫 화면 배경 ─────────────

function demoScene() {
  const run = newRun();
  run.place = { type: 'village', seed: 20261215, danger: 1, luck: false };
  const S = createScene(run);
  S.m.seen.fill(1);
  S.vis.fill(1);
  S.light.fill(0.45);
  S.visChanged = true;
  S.player.ang = 0.3;
  return S;
}

// ───────────── 루프 ─────────────

let lastT = performance.now();
function frame(t) {
  const dt = Math.min(0.05, (t - lastT) / 1000);
  lastT = t;
  handleInput();
  if (app.mode === 'play' && app.S) {
    update(app.S, dt);
    processEvents();
  }
  if (app.S) draw(ctx, app.S, W, H, DPR);
  else {
    if (!app.demo) app.demo = demoScene();
    app.demo.time += dt;
    app.demo.player.x = app.demo.m.start.x + 6 + Math.sin(t / 4000) * 2;
    draw(ctx, app.demo, W, H, DPR);
  }
  UI.hud(app);
  drawJoy();
  requestAnimationFrame(frame);
}

UI.init(app);
UI.showTitle(app, flow);
requestAnimationFrame(frame);
