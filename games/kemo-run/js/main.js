// 케모미미 별빛 달리기: 화면·입력·그리기·저장
import { HEROES, HERO, MAX_LV, heroHp, lvCost, abText, PETS, PET, PET_MAX, petCost, petText, BOOSTS, ZONES, EPISODES, LETTERS, POWER_NAME, MISSION, dailyMissions, today, CELL } from './data.js';
import { newRun, step, revive, epStars, invincible } from './game.js';
import { DT, PH } from './phys.js';
import { drawSky, drawGround, drawHaz, drawItem, drawPet, powerIcon, star5, LOOK } from './draw.js';
import { drawChibi, drawBust, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, pauseButton, canvas, paint, load, save, loop, label, isTouch, clamp, C, FONT } from '../../../assets/kemo/ui.js';
import { sfx, beep, noise, isMuted, setMuted } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_run_save_v1', BEST_KEY = 'kemo_run_best';
const $ = (id) => document.getElementById(id);
// 글은 한국어로 쓰고, 다른 언어는 game-i18n.js가 화면에 나갈 때 바꿔 준다 (i18n/tr.json)
const T = (ko) => ko;
const DEF = { coins: 0, gems: 3, hero: 'miyu', pet: null, heroes: { miyu: 1 }, pets: {}, best: 0, runs: 0, dist: 0, ep: {}, boosts: {}, day: '', ms: [], msAll: false, opt: { one: false }, ari: false, help: false };
const S = Object.assign({}, DEF, load(SAVE_KEY, {}));
S.heroes = Object.assign({ miyu: 1 }, S.heroes); S.opt = Object.assign({}, DEF.opt, S.opt);
function persist() { save(SAVE_KEY, S); save(BEST_KEY, S.best); }

const app = { mode: 'title', G: null, acc: 0, t: 0, fx: [], txt: [], banner: null, shake: 0, flash: 0, spin: 0, hurtT: 0, combo: 0, comboT: 0, last: null, demoX: 0, lastRes: null };
window.__kr = { app, S, step: () => app.G && step(app.G, { jp: false, sh: false, jh: false }) };

const cvs = canvas('cv', () => {});
const ctx = cvs.ctx;
const fmt = (n) => Math.round(n).toLocaleString('ko-KR');
const heroLv = (id) => S.heroes[id] || 0;
const heroName = (id) => T(HERO[id].name);

// ───────── 오늘의 할 일 ─────────
function refreshDay() {
  const d = today();
  if (S.day !== d) { S.day = d; S.ms = dailyMissions(d); S.msAll = false; persist(); }
}
function missionText(m) { return MISSION[m.id].d.replace('{}', fmt(m.goal)); }
const claimable = () => S.ms.filter((m) => m.done && !m.got).length + (S.ms.every((m) => m.got) && !S.msAll ? 1 : 0);
function updateMissions(G) {
  refreshDay();
  const v = {
    candy: G.candy, dist: G.dist || 0, score: G.score, zone: G.st.zoneMax, nohit: G.st.nohitMax,
    jump: G.st.jump, slide: G.st.slide, item: G.st.items, coin: G.coins, break: G.st.breaks, bonus: G.st.bonus, ep: G.mode === 'ep' && G.clear ? 1 : 0
  };
  const done = [];
  for (const m of S.ms) {
    if (m.done) continue;
    const def = MISSION[m.id];
    if (def.t === 'run') { if (G.mode !== 'endless' && m.id !== 'candy' && m.id !== 'nohit') continue; m.prog = Math.max(m.prog, v[m.id]); }
    else m.prog += v[m.id];
    if (m.prog >= m.goal) { m.done = true; m.prog = m.goal; done.push(m); }
  }
  return done;
}

// ───────── 입력 ─────────
const keys = { jump: false, slide: false };
let jumpPressed = false;
const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW', 'KeyK', 'KeyZ'], SLIDE_KEYS = ['ArrowDown', 'KeyS', 'ShiftLeft', 'ShiftRight', 'KeyJ', 'KeyX'];
window.addEventListener('keydown', (e) => {
  if (app.mode !== 'play') return;
  if (JUMP_KEYS.includes(e.code)) { e.preventDefault(); if (!keys.jump && !e.repeat) jumpPressed = true; keys.jump = true; }
  else if (SLIDE_KEYS.includes(e.code)) { e.preventDefault(); keys.slide = true; }
  else if (e.code === 'Escape' || e.code === 'KeyP') pauseScreen();
});
window.addEventListener('keyup', (e) => {
  if (JUMP_KEYS.includes(e.code)) keys.jump = false;
  if (SLIDE_KEYS.includes(e.code)) keys.slide = false;
});
const ptrs = new Map();
cvs.cv.addEventListener('pointerdown', (e) => {
  if (app.mode !== 'play') return;
  e.preventDefault();
  try { cvs.cv.setPointerCapture(e.pointerId); } catch (er) {}
  let role;
  if (S.opt.one) role = 'jump';
  else role = e.clientX < cvs.W / 2 ? 'slide' : 'jump';
  if (role === 'jump') jumpPressed = true;
  ptrs.set(e.pointerId, { role, x: e.clientX, y0: e.clientY });
}, { passive: false });
cvs.cv.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  if (S.opt.one && p.role === 'jump' && e.clientY - p.y0 > 28) p.role = 'slide';
});
const up = (e) => ptrs.delete(e.pointerId);
cvs.cv.addEventListener('pointerup', up); cvs.cv.addEventListener('pointercancel', up);
window.addEventListener('blur', () => { keys.jump = keys.slide = false; ptrs.clear(); if (app.mode === 'play') pauseScreen(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && app.mode === 'play') pauseScreen(); });
function input() {
  let sh = keys.slide, jh = keys.jump;
  for (const p of ptrs.values()) { if (p.role === 'slide') sh = true; else jh = true; }
  const r = { jp: jumpPressed, sh, jh };
  jumpPressed = false;
  return r;
}

// ───────── 소리 ─────────
let lastCandySnd = 0;
function candySound() {
  const now = performance.now();
  if (now - lastCandySnd < 45) return;
  lastCandySnd = now;
  const n = Math.min(app.combo, 24);
  beep(880 * Math.pow(2, (n % 12) / 24), 0.05, { type: 'triangle', vol: 0.08 });
}

// ───────── 게임 시작·끝 ─────────
function startRun(mode, ep) {
  const boosts = {};
  let cost = 0;
  for (const b of BOOSTS) if (S.boosts[b.id]) { cost += b.cost; boosts[b.id] = true; }
  if (cost > S.coins) { for (const k in boosts) delete boosts[k]; cost = 0; }
  S.coins -= cost;
  persist();
  app.G = newRun({ mode, ep, hero: S.hero, lv: heroLv(S.hero), pet: S.pet, petLv: S.pet ? S.pets[S.pet] : 1, boosts, seed: (Date.now() % 100000) + 1 });
  app.fx = []; app.txt = []; app.banner = null; app.acc = 0; app.shake = 0; app.flash = 0; app.combo = 0;
  app.mode = 'play';
  app.zoneShown = -1;
  hide(); pauseButton(true, pauseScreen);
  const G = app.G;
  bannerText(mode === 'ep' ? T(EPISODES[ep].name) : T(ZONES[0].name), mode === 'ep' ? T('에피소드 {}', 'Episode {}').replace('{}', ep + 1) : T('끝없이 달리기'));
  sfx.up();
}
function pauseScreen() {
  if (app.mode !== 'play') return;
  app.mode = 'pause';
  keys.jump = keys.slide = false; ptrs.clear();
  show(`<div class="head"><h2>${T('잠깐 쉬어요')}</h2></div>
    <p class="lead">${T('체력')} ${Math.ceil(app.G.hp)} / ${app.G.maxHp} · ${fmt(app.G.score)}${T('점')}</p>
    <div class="btns col"><button class="btn primary block" data-act="resume">${T('계속 달리기')}</button>
    <button class="btn block" data-act="restart">${T('처음부터 다시')}</button>
    <button class="btn block" data-act="help">${T('도움말')}</button>
    <button class="btn block" data-act="quit">${T('그만하고 나가기')}</button></div>`, 'narrow');
  bind({
    resume: resume,
    restart: () => startRun(app.G.mode, app.G.ep),
    help: () => helpScreen(pauseScreenAgain),
    quit: () => { app.G.over = true; app.mode = 'title'; titleScreen(); }
  });
}
function pauseScreenAgain() { app.mode = 'play'; pauseScreen(); }
function resume() { hide(); app.mode = 'play'; app.acc = 0; pauseButton(true, pauseScreen); }

function endRun() {
  const G = app.G;
  app.mode = 'over';
  pauseButton(false);
  // 보석 이어 달리기
  if (G.mode === 'endless' && !G.revived && S.gems >= 3) {
    show(`<div class="head"><h2>${T('체력이 다 됐어요')}</h2></div>
      <p class="lead">${T('보석 3개로 체력 50을 채우고 이어 달릴까요?')} (💎 ${S.gems})</p>
      <div class="btns col"><button class="btn gold block" data-act="rev">💎 3 <span>${T("이어 달리기")}</span></button><button class="btn block" data-act="no">${T('그만 달리기')}</button></div>`, 'narrow');
    bind({
      rev: () => { S.gems -= 3; persist(); revive(G); app.mode = 'play'; hide(); pauseButton(true, pauseScreen); sfx.up(); },
      no: () => finish(G)
    });
    return;
  }
  finish(G);
}
function finish(G) {
  S.runs++; S.dist += G.dist || 0;
  S.coins += G.coins; S.gems += G.gems;
  const doneMs = updateMissions(G);
  let html = '';
  const share = (rec) => `<button class="btn block" data-syasi-share data-record="${rec}">📤 ${T('결과 공유')}</button>`;
  const msHtml = doneMs.length ? `<p class="gain">📅 ${T('할 일 완료!')} ${doneMs.map((m) => missionText(m)).join(', ')}</p>` : '';
  if (G.mode === 'endless') {
    const best = G.score > S.best;
    if (best) S.best = Math.round(G.score);
    app.lastRes = { record: fmt(G.score) + T('점') };
    html = `<div class="head"><h2>${best ? '🏆 ' + T('새 최고 기록!') : T('달리기 끝')}</h2></div>
      <div class="big">${fmt(G.score)}<small>${T('점')}</small></div>
      <div class="stats"><div><b>${fmt(G.dist || 0)}m</b><span>${T('달린 거리')}</span></div><div><b>${fmt(G.candy)}</b><span>${T('별사탕')}</span></div><div><b>${T(ZONES[G.zone].name)}</b><span>${T('마지막 구역')}</span></div></div>
      <p class="gain">🪙 +${fmt(G.coins)} ${G.gems ? ' · 💎 +' + G.gems : ''}</p>${msHtml}
      <p class="lead" style="text-align:center">${T('최고 기록')} ${fmt(S.best)}${T('점')}</p>
      <div class="btns col"><button class="btn primary block" data-act="again">${T('다시 달리기')}</button>${share(fmt(G.score) + T('점'))}<button class="btn block" data-act="title">${T('처음 화면')}</button></div>`;
  } else {
    const ep = EPISODES[G.ep], st = epStars(G);
    const old = S.ep[G.ep] || { st: [false, false, false], s: 0 };
    let reward = 0, gem = 0;
    if (G.clear && !old.st[0]) reward += 300;
    st.forEach((v, i) => { if (v && !old.st[i]) reward += 100; });
    const nst = old.st.map((v, i) => v || st[i]);
    if (nst.every(Boolean) && !old.st.every(Boolean)) gem = 1;
    S.ep[G.ep] = { st: nst, s: Math.max(old.s || 0, G.clear ? Math.round(G.score) : 0) };
    S.coins += reward; S.gems += gem;
    let ariNew = false;
    if (G.clear && G.ep === EPISODES.length - 1 && !S.ari) { S.ari = true; ariNew = true; }
    const n = st.filter(Boolean).length;
    app.lastRes = { record: G.clear ? '★'.repeat(n) + '☆'.repeat(3 - n) : fmt(G.dist || 0) + 'm' };
    const starLine = `<div class="stars3">${st.map((v) => `<span class="${v ? 'on' : ''}">★</span>`).join('')}</div>`;
    const why = `<ul class="starwhy"><li class="${st[0] ? 'on' : ''}">${T('끝까지 달리기')}</li><li class="${st[1] ? 'on' : ''}">${T('별사탕 75% 먹기')} (${G.cCandy || 0}/${G.course.candyTotal})</li><li class="${st[2] ? 'on' : ''}">${T('숨은 달별 모두 찾기')} (${G.moons}/${G.course.moonTotal})</li></ul>`;
    html = `<div class="head"><h2>${G.clear ? '🎉 ' + T('도착!') : T('아쉬워요')}</h2></div>
      <p class="lead">${T('에피소드 {}', 'Episode {}').replace('{}', G.ep + 1)} · ${T(ep.name)}</p>
      ${starLine}${why}
      <p class="gain">🪙 +${fmt(G.coins + reward)}${gem || G.gems ? ' · 💎 +' + (gem + G.gems) : ''}</p>${msHtml}
      ${ariNew ? `<p class="gain">🦊 ${T('아리가 달리기 친구가 되었어요!')}</p>` : ''}
      <div class="btns col">${G.clear && G.ep + 1 < EPISODES.length ? `<button class="btn primary block" data-act="next">${T('다음 에피소드')}</button>` : ''}
      <button class="btn ${G.clear ? '' : 'primary'} block" data-act="again">${T('다시 하기')}</button>${share(app.lastRes.record)}<button class="btn block" data-act="eps">${T('에피소드 고르기')}</button><button class="btn block" data-act="title">${T('처음 화면')}</button></div>`;
  }
  persist();
  (G.clear || G.mode === 'endless' ? sfx.win : sfx.lose)();
  show(html, 'narrow');
  bind({
    again: () => prepScreen(G.mode, G.ep),
    next: () => prepScreen('ep', G.ep + 1),
    eps: () => episodeScreen(),
    title: () => titleScreen()
  });
}
window.syasiShareRecord = () => app.lastRes || { record: fmt(S.best) + T('점') };
window.syasiLeaveGuard = () => app.mode === 'play' || app.mode === 'pause' ? T('달리는 중이에요. 나가면 이번 판 기록이 사라져요. 나갈까요?') : '';

// ───────── 게임 진행 (매 프레임) ─────────
function handleEvents(G) {
  for (const e of G.ev) {
    switch (e.t) {
      case 'jump': beep(520, 0.09, { type: 'square', to: 780, vol: 0.07 }); break;
      case 'jump2': beep(700, 0.1, { type: 'square', to: 1100, vol: 0.07 }); app.spin = 0.32; burst(G.x + 15, G.body.y + 10, '#fff', 6, 120); break;
      case 'slide': noise(0.12, { freq: 2400, vol: 0.06, filter: 'highpass' }); break;
      case 'land': burst(G.x + 15, G.body.y, 'rgba(255,255,255,.6)', 3, 60); break;
      case 'get': onGet(G, e); break;
      case 'smash': sfx.hit(); burst(e.x, e.y, ['#ffd27a', '#ff9fc0', '#fff'][Math.floor(Math.random() * 3)], 12, 320); floatText(e.x, e.y + 20, '+40', '#ffd27a'); app.shake = Math.max(app.shake, 0.12); break;
      case 'hurt': sfx.hurt(); app.shake = 0.35; app.flash = 0.3; app.hurtT = 0.6; app.combo = 0; break;
      case 'bubble': sfx.pop(); floatText(G.x + 15, G.body.y + 70, T('퐁! 비눗방울'), '#8fc4f0'); break;
      case 'block': sfx.pop(); floatText(G.x + 15, G.body.y + 80, e.who === 'poko' ? T('둔갑 방패!') : T('포롱이 막았다!'), '#8ff0c8'); burst(G.x + 15, G.body.y + 30, '#8ff0c8', 10, 200); break;
      case 'ready': beep(1200, 0.06, { type: 'sine', vol: 0.06 }); break;
      case 'lucky': bannerSmall(T('반짝 별! 금별사탕')); sfx.up(); break;
      case 'moon': bannerSmall(T('달빛 질주!')); sfx.up(); break;
      case 'nine': bannerSmall(T('아홉 꼬리 불꽃!')); sfx.up(); break;
      case 'fire': sfx.shoot(); break;
      case 'pet': if (e.who === 'kkambak') floatText(G.x + 200, G.body.y + 80, T('깜빡이 물약을 만들었어요'), '#d9ff8a'); break;
      case 'zone': bannerText(T(ZONES[e.z].name), e.loop ? T('{}바퀴째', '{} lap').replace('{}', e.loop + 1) : T('{}번째 구역', 'Zone {}').replace('{}', e.z + 1)); sfx.up(); break;
      case 'bonus': bannerText(T('보너스 길!'), T('하늘 위 별사탕 길')); sfx.win(); break;
      case 'bonusEnd': bannerSmall(T('다시 꿈나라 길로!')); break;
      case 'life': bannerSmall(T('한 번 더!')); sfx.up(); break;
    }
  }
  G.ev.length = 0;
}
function onGet(G, e) {
  switch (e.k) {
    case 'candy': case 'gold': app.combo++; app.comboT = 1; candySound(); if (Math.random() < 0.3) burst(e.x, e.y, e.k === 'gold' ? '#ffd27a' : '#fff', 2, 80); break;
    case 'big': app.combo++; sfx.coin(); floatText(e.x, e.y, '+' + e.pts, '#ffd27a'); burst(e.x, e.y, '#ffd27a', 8, 200); break;
    case 'moon': sfx.win(); floatText(e.x, e.y, T('숨은 달별!') + ' +500', '#fff3c4'); burst(e.x, e.y, '#fff3c4', 16, 260); break;
    case 'coin': case 'coin5': beep(1320, 0.05, { type: 'square', vol: 0.05 }); break;
    case 'gem': sfx.coin(); floatText(e.x, e.y, '💎 +1', '#8ff0ff'); break;
    case 'pot': case 'bigpot': sfx.pop(); floatText(e.x, e.y, '♥ +' + Math.round(e.heal), '#ff9fc0'); break;
    case 'giant': case 'magnet': case 'dash': sfx.up(); bannerSmall(T(POWER_NAME[e.k]) + '!'); break;
    case 'letter': sfx.coin(); if (e.l) floatText(e.x, e.y, T('별빛 글자') + ' ' + (e.i + 1) + '/5', '#ffd27a'); burst(e.x, e.y, '#ff9fc0', 10, 200); break;
  }
}
function burst(x, y, col, n, spd) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = spd * (0.3 + Math.random() * 0.7);
    app.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.4, t: 0, col, r: 2 + Math.random() * 2.5 });
  }
}
function floatText(x, y, text, col) { app.txt.push({ x, y, text, col, t: 0 }); }
function bannerText(a, b) { app.banner = { a, b, t: 0, big: true }; }
function bannerSmall(a) { app.banner = { a, t: 0, big: false }; }

// ───────── 배치 ─────────
function view(G) {
  const W = cvs.W, H = cvs.H, touch = isTouch(), portrait = H > W * 1.05;
  const ctrlH = touch && portrait ? Math.min(170, Math.max(120, H * 0.2)) : 0;
  const gameH = H - ctrlH;
  const sp = G ? G.sp : 330;
  const base = portrait ? 540 : 600;
  const vw = clamp(base + (sp - 330) * 0.5, base, base + 180);
  const s = Math.min(W / vw, gameH / 440);
  const gy = gameH - 58 * s - (portrait ? 14 : 0);
  return { W, H, s, gy, gameH, ctrlH, touch, portrait, vw: W / s };
}

// ───────── 그리기 ─────────
function drawWorld(G, v) {
  const W = G.world, bonus = !!G.bonus;
  const z = bonus ? 0 : G.mode === 'ep' ? EPISODES[G.ep].zone : (G.course.pieceAt(G.x + v.vw * 0.5) || { z: G.zone }).z;
  v.cam = G.x - v.vw * 0.17;
  v.t = app.t;
  drawSky(ctx, z, v, bonus);
  drawGround(ctx, W, z, v, bonus);
  // 에피소드 도착 깃발
  if (G.mode === 'ep' && !bonus) drawFinish(G, v);
  const x0 = v.cam - 60, x1 = v.cam + v.vw + 60;
  for (const h of W.haz) { if (h.gone) continue; if (h.x0 > x1 + 400) break; if (h.x1 < x0 || h.x0 > x1) continue; drawHaz(ctx, h, v); }
  // 화면 밖에서 날아오는 것 경고
  for (const h of W.haz) {
    if (h.gone || h.k !== 'fly' || !h.act) continue;
    if (h.x0 <= x1 - 60 || h.x0 > x1 + 500) continue;
    const y = v.gy - (h.y0 + h.y1) / 2 * v.s;
    label(ctx, '!', v.W - 16, y, { size: 22, color: '#ff7b8a' });
  }
  const gold = G.goldT > 0;
  for (const it of W.items) { if (it.got) continue; if (it.x > x1) break; if (it.x < x0) continue; drawItem(ctx, it, v, gold); }
  // 여우불
  for (const f of G.fx) {
    if (f.k !== 'fire') continue;
    const k = Math.min(1, f.t / 0.28), x = f.x + (f.tx - f.x) * k, y = f.y + (f.ty - f.y) * k + Math.sin(k * Math.PI) * 30;
    const sx = (x - v.cam) * v.s, sy = v.gy - y * v.s;
    ctx.save(); ctx.shadowColor = '#ff8a3a'; ctx.shadowBlur = 16;
    ctx.fillStyle = '#ffb84a'; ctx.beginPath(); ctx.arc(sx, sy, 9 * v.s, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(sx, sy, 4 * v.s, 0, 7); ctx.fill(); ctx.restore();
  }
  drawPlayer(G, v);
  // 조각·글자
  for (const p of app.fx) {
    const sx = (p.x - v.cam) * v.s, sy = v.gy - p.y * v.s;
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(sx, sy, p.r * v.s + 0.5, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of app.txt) {
    const sx = (f.x - v.cam) * v.s, sy = v.gy - (f.y + f.t * 60) * v.s;
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.1);
    label(ctx, f.text, sx, sy, { size: Math.max(12, 15 * v.s + 4), color: f.col });
  }
  ctx.globalAlpha = 1;
}
function drawFinish(G, v) {
  const fx = (G.course.finishX - v.cam) * v.s;
  if (fx < -60 || fx > v.W + 60) return;
  const s = v.s, gy = v.gy;
  // 무지개 문
  const cols = ['#ff7b8a', '#ffd27a', '#8ff0a0', '#8fc4f0', '#c89aff'];
  cols.forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = 7 * s; ctx.beginPath(); ctx.arc(fx, gy, (120 - i * 7) * s, Math.PI, 0); ctx.stroke(); });
  label(ctx, T('도착'), fx, gy - 136 * s, { size: Math.max(13, 18 * s), color: '#fff3c4' });
}
function drawPlayer(G, v) {
  const h = HERO[G.hero], s = v.s, b = G.body;
  const big = G.giant > 0 ? (G.giant < 0.6 ? 1 + 0.75 * (G.giant / 0.6) : 1.75) : 1;
  const px = (G.x + PH.W / 2 - v.cam) * s, py = v.gy - b.y * s;
  const size = 78 * s * big;
  const dashing = G.dash > 0 || G.moonT > 0;
  // 도우미
  if (G.pet) drawPet(ctx, PET[G.pet].look, px - 38 * s, py - 92 * s * Math.max(1, big * 0.8), 26 * s, app.t);
  // 비눗방울 (구덩이에서 건짐)
  if (G.rescue > 0 && !dashing && !G.bonus) {
    ctx.save(); ctx.globalAlpha = Math.min(1, G.rescue * 2) * 0.5; ctx.strokeStyle = '#bfe6ff'; ctx.lineWidth = 2;
    ctx.fillStyle = 'rgba(191,230,255,.15)'; ctx.beginPath(); ctx.arc(px, py - 36 * s, 46 * s, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  // 자석
  if (G.magnet > 0 || G.vacuum > 0) {
    ctx.save(); ctx.globalAlpha = 0.25 + 0.15 * Math.sin(app.t * 8); ctx.strokeStyle = G.vacuum > 0 ? '#f4f2ff' : '#8fc4f0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, py - 36 * s * big, (60 + (app.t * 80) % 40) * s, 0, 7); ctx.stroke(); ctx.restore();
  }
  // 잔상
  if (dashing) {
    for (let k = 3; k >= 1; k--) {
      ctx.globalAlpha = 0.12 * (4 - k);
      drawChibi(ctx, h.ch, px - k * 16 * s, py, size, { t: app.t * 1.5, walk: true });
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = G.moonT > 0 ? 'rgba(220,230,255,.6)' : 'rgba(255,210,122,.6)'; ctx.lineWidth = 2;
    for (let k = 0; k < 6; k++) { const yy = py - (10 + ((k * 37 + app.t * 300) % 90)) * s; ctx.beginPath(); ctx.moveTo(px - 30 * s, yy); ctx.lineTo(px - (80 + k * 10) * s, yy); ctx.stroke(); }
  }
  const blink = G.inv > 0 && !dashing && Math.floor(app.t * 14) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;
  if (G.moonT > 0) { ctx.shadowColor = '#e6eeff'; ctx.shadowBlur = 20; }
  else if (G.nineT > 0) { ctx.shadowColor = '#ff8a3a'; ctx.shadowBlur = 20; }
  else if (G.giant > 0) { ctx.shadowColor = '#ff9fc0'; ctx.shadowBlur = 16; }
  const o = { t: app.t * (G.sp / 330), walk: b.gr && !b.sl, arms: b.gr ? 'down' : 'up', hurt: app.hurtT > 0, happy: !!G.bonus || G.giant > 0 };
  if (b.sl) {
    ctx.translate(px + 8 * s * big, py - 4 * s * big);
    ctx.rotate(-1.25);
    drawChibi(ctx, h.ch, 0, 0, size, Object.assign(o, { arms: 'up' }));
    // 먼지
    if (Math.random() < 0.4) burst(G.x + 30, 2, 'rgba(255,255,255,.5)', 1, 60);
  } else if (app.spin > 0) {
    const a = (1 - app.spin / 0.32) * Math.PI * 2;
    ctx.translate(px, py - size * 0.42); ctx.rotate(a); drawChibi(ctx, h.ch, 0, size * 0.42, size, o);
  } else {
    drawChibi(ctx, h.ch, px, py, size, o);
  }
  ctx.restore();
  // 능력 준비 표시
  const ab = h.ab;
  if ((ab === 'smash' || ab === 'shield') && G.abReady) {
    const yy = py - (b.sl ? 46 : 100) * s * big;
    ctx.save(); ctx.shadowColor = '#ffd27a'; ctx.shadowBlur = 10;
    label(ctx, ab === 'smash' ? '💪' : '🍃', px, yy + Math.sin(app.t * 5) * 2, { size: Math.max(12, 16 * s), stroke: false });
    ctx.restore();
  }
  if (G.pet === 'porong' && G.petReady) label(ctx, '🛡', px - 38 * s, py - 118 * s, { size: Math.max(10, 12 * s), stroke: false });
}

function drawHud(G, v) {
  const W = v.W;
  const narrow = W < 620;
  const top = narrow ? 50 : 10;
  const x0 = narrow ? 12 : 292, x1 = narrow ? W - 12 : Math.min(W - 70, x0 + 520);
  // 체력
  const hpW = x1 - x0 - 26;
  ctx.fillStyle = 'rgba(20,12,40,.7)'; rr(ctx, x0 + 20, top + 2, hpW + 4, 16, 8); ctx.fill();
  const k = clamp(G.hp / G.maxHp, 0, 1);
  const gr = ctx.createLinearGradient(x0 + 22, 0, x0 + 22 + hpW, 0);
  gr.addColorStop(0, k < 0.25 ? '#ff5a6a' : '#e0588a'); gr.addColorStop(1, k < 0.25 ? '#ff9a7a' : '#ff9fc0');
  ctx.fillStyle = gr; rr(ctx, x0 + 22, top + 4, Math.max(6, hpW * k), 12, 6); ctx.fill();
  if (k < 0.25 && Math.floor(app.t * 4) % 2) { ctx.strokeStyle = '#ff7b8a'; ctx.lineWidth = 2; rr(ctx, x0 + 20, top + 2, hpW + 4, 16, 8); ctx.stroke(); }
  label(ctx, '♥', x0 + 10, top + 10, { size: 20, color: '#ff6a9a' });
  label(ctx, String(Math.ceil(G.hp)), x0 + 22 + hpW / 2, top + 10, { size: 11, color: '#fff' });
  // 점수·코인·거리
  const y2 = top + 34;
  label(ctx, fmt(G.score), x0, y2, { size: 22, align: 'left', color: '#fff3c4' });
  label(ctx, `🪙 ${fmt(G.coins)}${G.gems ? '  💎 ' + G.gems : ''}`, x1, y2, { size: 14, align: 'right', color: '#ffd27a' });
  label(ctx, G.bonus ? T('보너스 길') + ' ' + Math.ceil(G.bonus.t) : fmt(G.dist || 0) + 'm', x1, y2 + 20, { size: 12, align: 'right', color: C.muted });
  // 별빛 글자
  const ly = y2 + 24;
  for (let i = 0; i < 5; i++) {
    const lx = x0 + 12 + i * 24, on = G.letters[i] || (G.bonus && true);
    ctx.fillStyle = on ? '#ffd27a' : 'rgba(255,255,255,.12)';
    ctx.beginPath(); ctx.arc(lx, ly, 10, 0, 7); ctx.fill();
    label(ctx, T(LETTERS[i]), lx, ly + 1, { size: 11, color: on ? '#3a2408' : 'rgba(255,255,255,.45)', stroke: false });
  }
  // 아이템 남은 시간
  let ix = x0 + 140;
  for (const [key, max] of [['giant', 5], ['magnet', 8], ['dash', 4]]) {
    if (G[key] <= 0) continue;
    ctx.fillStyle = 'rgba(20,12,40,.7)'; ctx.beginPath(); ctx.arc(ix, ly, 12, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(ix, ly, 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, G[key] / max)); ctx.stroke();
    powerIcon(ctx, key, ix, ly, 8);
    ix += 30;
  }
  // 에피소드 진행 막대
  if (G.mode === 'ep') {
    const py = ly + 20, w = x1 - x0;
    const k2 = clamp((G.bonus ? G.bonus.save.x : G.x) / G.course.finishX, 0, 1);
    ctx.fillStyle = 'rgba(255,255,255,.12)'; rr(ctx, x0, py, w, 5, 3); ctx.fill();
    ctx.fillStyle = '#8ff0c8'; rr(ctx, x0, py, Math.max(5, w * k2), 5, 3); ctx.fill();
    label(ctx, `☾ ${G.moons}/${G.course.moonTotal}`, x1, py + 16, { size: 11, align: 'right', color: '#fff3c4' });
  }
  // 알림 띠
  const bn = app.banner;
  if (bn) {
    const a = bn.t < 0.25 ? bn.t / 0.25 : bn.t > (bn.big ? 2.2 : 1.3) ? Math.max(0, 1 - (bn.t - (bn.big ? 2.2 : 1.3)) / 0.4) : 1;
    ctx.globalAlpha = a;
    const cy = Math.max(top + 100, v.gy * 0.36);
    if (bn.big) {
      ctx.fillStyle = 'rgba(20,12,40,.55)'; ctx.fillRect(0, cy - 32, W, 64);
      label(ctx, bn.a, W / 2, cy - 6, { size: 26, color: '#fff3c4' });
      if (bn.b) label(ctx, bn.b, W / 2, cy + 20, { size: 13, color: C.pink });
    } else label(ctx, bn.a, W / 2, cy, { size: 20, color: '#ffd27a' });
    ctx.globalAlpha = 1;
  }
  // 조작 안내
  if (v.ctrlH) drawControls(v);
  else if (v.touch) {
    ctx.globalAlpha = G.t < 6 ? 0.7 : 0.25;
    label(ctx, S.opt.one ? T('톡: 점프 · 아래로 쓸기: 미끄러지기') : T('⬇ 왼쪽: 미끄러지기'), S.opt.one ? W / 2 : 16, v.H - 20, { size: 13, align: S.opt.one ? 'center' : 'left', color: '#fff' });
    if (!S.opt.one) label(ctx, T('오른쪽: 점프 ⬆'), W - 16, v.H - 20, { size: 13, align: 'right', color: '#fff' });
    ctx.globalAlpha = 1;
  } else if (G.t < 7) {
    ctx.globalAlpha = Math.min(1, (7 - G.t) / 2);
    label(ctx, T('Space·↑ 점프 (두 번까지) · ↓·Shift 미끄러지기'), W / 2, v.H - 22, { size: 14, color: '#fff' });
    ctx.globalAlpha = 1;
  }
}
function drawControls(v) {
  const y = v.H - v.ctrlH, W = v.W;
  ctx.fillStyle = '#150f28'; ctx.fillRect(0, y, W, v.ctrlH);
  const press = { jump: keys.jump, slide: keys.slide };
  for (const p of ptrs.values()) press[p.role] = true;
  const pad = 12, bh = v.ctrlH - pad * 2 - 6;
  if (S.opt.one) {
    ctx.fillStyle = press.jump || press.slide ? '#3a2a60' : '#2a2147'; rr(ctx, pad, y + pad, W - pad * 2, bh, 18); ctx.fill();
    label(ctx, T('톡: 점프'), W / 2, y + pad + bh * 0.4, { size: 22, color: '#fff' });
    label(ctx, T('아래로 쓸기: 미끄러지기'), W / 2, y + pad + bh * 0.72, { size: 14, color: C.muted });
    return;
  }
  const bw = (W - pad * 3) / 2;
  const btn = (x, key, icon, text, col) => {
    ctx.fillStyle = press[key] ? col : '#2a2147'; rr(ctx, x, y + pad, bw, bh, 18); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 2; rr(ctx, x, y + pad, bw, bh, 18); ctx.stroke();
    label(ctx, icon, x + bw / 2, y + pad + bh * 0.4, { size: 30, color: '#fff', stroke: false });
    label(ctx, text, x + bw / 2, y + pad + bh * 0.76, { size: 15, color: '#fff' });
  };
  btn(pad, 'slide', '⬇', T('미끄러지기'), '#8fc4f0');
  btn(pad * 2 + bw, 'jump', '⬆', T('점프'), '#e0588a');
}

// 처음 화면 뒤에서 달리는 장면
function drawDemo(dt) {
  const v = view(null);
  app.demoX += 330 * dt;
  const z = Math.floor(app.demoX / 4000) % ZONES.length;
  v.cam = app.demoX; v.t = app.t;
  drawSky(ctx, z, v, false);
  drawGround(ctx, { gaps: [], plats: [] }, z, v, false);
  const h = HERO[S.hero];
  const px = v.vw * 0.2 * v.s, jump = Math.max(0, Math.sin(app.t * 2.2)) ** 3 * 60;
  for (let i = 0; i < 12; i++) {
    const wx = Math.ceil(app.demoX / 60) * 60 + i * 60;
    drawItem(ctx, { k: i % 6 === 5 ? 'big' : 'candy', x: wx, y: 30 + Math.max(0, Math.sin(wx * 0.01)) * 60 }, v, false);
  }
  if (S.pet) drawPet(ctx, PET[S.pet].look, px - 38 * v.s, v.gy - (92 + jump) * v.s, 26 * v.s, app.t);
  drawChibi(ctx, h.ch, px, v.gy - jump * v.s, 78 * v.s, { t: app.t, walk: jump < 2, arms: jump > 2 ? 'up' : 'down' });
}

loop((dt) => {
  app.t += dt;
  const G = app.G;
  if (app.mode === 'play' && G) {
    app.acc += dt;
    let n = 0;
    while (app.acc >= DT && n < 5) {
      step(G, input()); handleEvents(G); app.acc -= DT; n++;
      if (G.over) break;
    }
    if (app.spin > 0) app.spin = Math.max(0, app.spin - dt);
    if (app.hurtT > 0) app.hurtT -= dt;
    if (G.over) { endRun(); }
  }
  // 효과
  for (const p of app.fx) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 500 * dt; }
  app.fx = app.fx.filter((p) => p.t < p.life);
  if (app.fx.length > 300) app.fx.splice(0, app.fx.length - 300);
  for (const f of app.txt) f.t += dt;
  app.txt = app.txt.filter((f) => f.t < 1.1);
  if (app.banner) { app.banner.t += dt; if (app.banner.t > (app.banner.big ? 2.6 : 1.7)) app.banner = null; }
  app.shake = Math.max(0, app.shake - dt); app.flash = Math.max(0, app.flash - dt);
  // 그리기
  cvs.begin();
  ctx.clearRect(0, 0, cvs.W, cvs.H);
  if (G && app.mode !== 'title') {
    const v = view(G);
    ctx.save();
    if (app.shake > 0) ctx.translate((Math.random() - 0.5) * 10 * app.shake, (Math.random() - 0.5) * 10 * app.shake);
    drawWorld(G, v);
    ctx.restore();
    if (app.flash > 0) { ctx.fillStyle = `rgba(255,80,110,${app.flash})`; ctx.fillRect(0, 0, v.W, v.H); }
    drawHud(G, v);
  } else drawDemo(dt);
});

// ───────── 창 ─────────
function coinBar() { return `<div class="wallet"><span>🪙 ${fmt(S.coins)}</span><span>💎 ${fmt(S.gems)}</span></div>`; }
function titleScreen() {
  app.mode = 'title'; app.G = null;
  pauseButton(false);
  refreshDay();
  const c = claimable();
  const epDone = Object.values(S.ep).filter((e) => e.st && e.st[0]).length;
  show(`<div class="title">
    <canvas id="titleArt"></canvas>
    <div class="series">${T('케모미미')}</div>
    <h1>${T('별빛')} <em>${T('달리기')}</em></h1>
    <p class="lead">${T('꿈나라 밤하늘 길을 달리며 별사탕을 모아요. 점프와 미끄러지기로 가시·구덩이·천장을 피하고, 물약으로 체력을 채우세요!')}</p>
    ${coinBar()}
    <div class="btns col">
      <button class="btn primary block" data-act="endless">▶ ${T('끝없이 달리기')}</button>
      <button class="btn block" data-act="eps">🗺️ ${T('에피소드')} <span class="muted">${epDone}/${EPISODES.length}</span></button>
      <div class="btns two"><button class="btn" data-act="friends">🐾 ${T('친구')}</button><button class="btn" data-act="pets">🫧 ${T('도우미')}</button></div>
      <div class="btns two"><button class="btn" data-act="missions">📅 ${T('오늘의 할 일')}${c ? ` <b class="badge">${c}</b>` : ''}</button><button class="btn" data-act="help">❓ ${T('도움말')}</button></div>
      <button class="btn block" data-act="opt">⚙️ ${T('설정')}</button>
    </div>
    <p class="lead small">${T('최고 기록')} <b class="gold">${fmt(S.best)}${T('점')}</b> · ${T('달린 거리')} ${fmt(S.dist)}m</p>
  </div>`, 'narrow');
  paint($('titleArt'), 300, 110, (x, w, h) => {
    const order = ['kongi', 'miyu', 'momo', 'toto', 'nabi'];
    order.forEach((id, i) => drawChibi(x, HERO[id].ch, 40 + i * 55, 100 - (i % 2) * 8, 78, { t: i, walk: true, happy: i === 1 }));
    x.fillStyle = '#ffd27a'; star5(x, 150, 14, 9); x.fill();
  });
  bind({
    endless: () => prepScreen('endless'),
    eps: () => episodeScreen(), friends: () => friendScreen(), pets: () => petScreen(), missions: () => missionScreen(),
    help: () => helpScreen(titleScreen), opt: optScreen
  });
  if (!S.help) { S.help = true; persist(); helpScreen(titleScreen); }
}

function prepScreen(mode, ep) {
  app.mode = 'title';
  const h = HERO[S.hero];
  let cost = 0;
  for (const b of BOOSTS) if (S.boosts[b.id]) cost += b.cost;
  const over = cost > S.coins;
  const epInfo = mode === 'ep' ? `<p class="lead">${T('에피소드 {}', 'Episode {}').replace('{}', ep + 1)} · <b>${T(EPISODES[ep].name)}</b> · ${EPISODES[ep].len}m</p>` : '';
  show(`<div class="head"><h2>${mode === 'ep' ? T('에피소드 준비') : T('끝없이 달리기')}</h2><button class="x" data-act="back" aria-label="${T('닫기')}">✕</button></div>
    ${epInfo}
    <div class="prep">
      <button class="pick" data-act="friends"><canvas id="pHero"></canvas><b>${heroName(S.hero)}</b><span class="sub">Lv ${heroLv(S.hero)} · ${T(h.an)}</span></button>
      <button class="pick" data-act="pets"><canvas id="pPet"></canvas><b>${S.pet ? T(PET[S.pet].name) : T('도우미 없음')}</b><span class="sub">${S.pet ? 'Lv ' + S.pets[S.pet] : T('눌러서 고르기')}</span></button>
    </div>
    <h3 class="sec">${T('출발 전 강화')} <span class="muted">(${T('한 판에 쓰고 없어져요')})</span></h3>
    <ul class="list boosts">${BOOSTS.map((b) => `<li class="${S.boosts[b.id] ? 'on' : ''}" data-act="boost" data-id="${b.id}"><span class="ic">${b.icon}</span><div class="grow"><b>${T(b.name)}</b><span class="sub">${T(b.d)}</span></div><span class="cost">🪙 ${fmt(b.cost)}</span></li>`).join('')}</ul>
    ${coinBar()}
    <div class="btns col"><button class="btn primary block" data-act="go" ${over ? 'disabled' : ''}>${over ? T('코인이 모자라요') : '▶ ' + T('달리기 시작') + (cost ? ` (🪙 ${fmt(cost)})` : '')}</button></div>`, 'narrow');
  paint($('pHero'), 64, 64, (x) => drawBust(x, h.ch, 32, 36, 52, { time: app.t }));
  paint($('pPet'), 64, 64, (x) => { if (S.pet) drawPet(x, PET[S.pet].look, 32, 34, 34, app.t); else { x.fillStyle = 'rgba(255,255,255,.15)'; x.font = '28px ' + FONT; x.textAlign = 'center'; x.fillText('+', 32, 44); } });
  bind({
    back: mode === 'ep' ? episodeScreen : titleScreen,
    boost: (b) => { const id = b.dataset.id; S.boosts[id] = !S.boosts[id]; persist(); sfx.click(); prepScreen(mode, ep); },
    friends: () => friendScreen(() => prepScreen(mode, ep)),
    pets: () => petScreen(() => prepScreen(mode, ep)),
    go: () => startRun(mode, ep)
  });
}

function episodeScreen() {
  app.mode = 'title';
  const opened = (n) => n === 0 || (S.ep[n - 1] && S.ep[n - 1].st[0]);
  const total = Object.values(S.ep).reduce((a, e) => a + (e.st ? e.st.filter(Boolean).length : 0), 0);
  let html = `<div class="head"><h2>🗺️ ${T('에피소드')}</h2><span class="muted">★ ${total}/${EPISODES.length * 3}</span><button class="x" data-act="back" aria-label="${T('닫기')}">✕</button></div>
    <p class="lead">${T('정해진 길을 끝까지 달려요. 별사탕을 75% 넘게 먹고, 숨은 달별 3개를 모두 찾으면 별 세 개!')}</p>`;
  ZONES.forEach((z, zi) => {
    html += `<h3 class="sec zone z${zi}">${T(z.name)}</h3><div class="eps">`;
    for (const ep of EPISODES.filter((e) => e.zone === zi)) {
      const r = S.ep[ep.n], st = r ? r.st : [false, false, false], open = opened(ep.n);
      html += `<button class="ep" data-act="ep" data-n="${ep.n}" ${open ? '' : 'disabled'}><span class="no">${ep.n + 1}</span><b>${open ? T(ep.name) : '🔒'}</b><span class="st">${st.map((v) => v ? '★' : '☆').join('')}</span></button>`;
    }
    html += '</div>';
  });
  show(html, 'narrow');
  bind({ back: titleScreen, ep: (b) => prepScreen('ep', +b.dataset.n) });
}

function friendScreen(back = titleScreen) {
  app.mode = 'title';
  const list = HEROES.map((h) => {
    const lv = heroLv(h.id), own = lv > 0, locked = h.lock === 'ep' && !S.ari;
    let btn;
    if (!own) btn = locked ? `<span class="muted small">${T('에피소드 18을 깨면 열려요')}</span>` : h.cost ? `<button class="btn small gold" data-act="buy" data-id="${h.id}" ${S.coins < h.cost ? 'disabled' : ''}>🪙 ${fmt(h.cost)}</button>` : `<button class="btn small gold" data-act="buy" data-id="${h.id}">${T('데려오기')}</button>`;
    else btn = `${S.hero === h.id ? `<span class="tag">${T('달리는 중')}</span>` : `<button class="btn small primary" data-act="pick" data-id="${h.id}">${T('고르기')}</button>`}
      ${lv < MAX_LV ? `<button class="btn small" data-act="lv" data-id="${h.id}" ${S.coins < lvCost(lv) ? 'disabled' : ''}>Lv+ 🪙 ${fmt(lvCost(lv))}</button>` : `<span class="tag">MAX</span>`}`;
    return `<li class="${S.hero === h.id ? 'on' : ''} ${own ? '' : 'lock'}"><canvas data-bust="${h.id}" width="56" height="56"></canvas>
      <div class="grow"><b>${T(h.name)} ${own ? `<span class="muted">Lv ${lv}</span>` : ''}</b><span class="sub"><b class="pink">${T(h.an)}</b> ${T(h.ad)}</span>
      <span class="sub">♥ ${heroHp(Math.max(1, lv))} · ${abText(h.id, Math.max(1, lv))}</span></div><div class="act">${btn}</div></li>`;
  }).join('');
  show(`<div class="head"><h2>🐾 ${T('달리는 친구')}</h2><button class="x" data-act="back" aria-label="${T('닫기')}">✕</button></div>${coinBar()}<ul class="list heroes">${list}</ul>`, 'narrow');
  document.querySelectorAll('[data-bust]').forEach((c) => paint(c, 56, 56, (x) => { const h = HERO[c.dataset.bust]; if (!heroLv(h.id) && h.lock && !S.ari) x.globalAlpha = 0.35; drawBust(x, h.ch, 28, 32, 46, { time: 1 }); }));
  bind({
    back,
    buy: (b) => { const h = HERO[b.dataset.id]; if (S.coins < h.cost) return; S.coins -= h.cost; S.heroes[h.id] = 1; S.hero = h.id; persist(); sfx.win(); friendScreen(back); },
    pick: (b) => { S.hero = b.dataset.id; persist(); sfx.click(); friendScreen(back); },
    lv: (b) => { const id = b.dataset.id, lv = heroLv(id), c = lvCost(lv); if (S.coins < c || lv >= MAX_LV) return; S.coins -= c; S.heroes[id] = lv + 1; persist(); sfx.up(); friendScreen(back); }
  });
}

function petScreen(back = titleScreen) {
  app.mode = 'title';
  const list = PETS.map((p) => {
    const lv = S.pets[p.id] || 0, cur = p.gem ? S.gems : S.coins, unit = p.gem ? '💎' : '🪙';
    let btn;
    if (!lv) btn = `<button class="btn small gold" data-act="buy" data-id="${p.id}" ${cur < p.cost ? 'disabled' : ''}>${unit} ${fmt(p.cost)}</button>`;
    else btn = `${S.pet === p.id ? `<button class="btn small" data-act="none">${T('쉬게 하기')}</button>` : `<button class="btn small primary" data-act="pick" data-id="${p.id}">${T('데려가기')}</button>`}
      ${lv < PET_MAX ? `<button class="btn small" data-act="lv" data-id="${p.id}" ${S.coins < petCost(lv) ? 'disabled' : ''}>Lv+ 🪙 ${fmt(petCost(lv))}</button>` : `<span class="tag">MAX</span>`}`;
    return `<li class="${S.pet === p.id ? 'on' : ''}"><canvas data-pet="${p.id}" width="52" height="52"></canvas><div class="grow"><b>${T(p.name)} ${lv ? `<span class="muted">Lv ${lv}</span>` : ''}</b><span class="sub">${T(p.d)}</span><span class="sub">${petText(p.id, Math.max(1, lv))}</span></div><div class="act">${btn}</div></li>`;
  }).join('');
  show(`<div class="head"><h2>🫧 ${T('꿈요정 도우미')}</h2><button class="x" data-act="back" aria-label="${T('닫기')}">✕</button></div>
    <p class="lead">${T('한 명을 데리고 달려요. 꿈나라에 사는 작은 요정들이에요.')}</p>${coinBar()}<ul class="list heroes">${list}</ul>`, 'narrow');
  document.querySelectorAll('[data-pet]').forEach((c) => paint(c, 52, 52, (x) => drawPet(x, PET[c.dataset.pet].look, 26, 28, 32, 1)));
  bind({
    back,
    buy: (b) => { const p = PET[b.dataset.id]; if (p.gem) { if (S.gems < p.cost) return; S.gems -= p.cost; } else { if (S.coins < p.cost) return; S.coins -= p.cost; } S.pets[p.id] = 1; S.pet = p.id; persist(); sfx.win(); petScreen(back); },
    pick: (b) => { S.pet = b.dataset.id; persist(); sfx.click(); petScreen(back); },
    none: () => { S.pet = null; persist(); petScreen(back); },
    lv: (b) => { const id = b.dataset.id, lv = S.pets[id], c = petCost(lv); if (S.coins < c || lv >= PET_MAX) return; S.coins -= c; S.pets[id] = lv + 1; persist(); sfx.up(); petScreen(back); }
  });
}

function missionScreen() {
  app.mode = 'title';
  refreshDay();
  const rw = (r) => r.g ? `💎 ${r.g}` : `🪙 ${fmt(r.c)}`;
  const all = S.ms.every((m) => m.got);
  show(`<div class="head"><h2>📅 ${T('오늘의 할 일')}</h2><button class="x" data-act="back" aria-label="${T('닫기')}">✕</button></div>
    <p class="lead">${T('날마다 한국 시각 0시에 새 할 일 3개가 나와요. 셋 다 하면 보석 3개!')}</p>
    <ul class="list">${S.ms.map((m, i) => `<li class="${m.got ? 'on' : ''}"><div class="grow"><b>${T(MISSION[m.id].d).replace('{}', fmt(m.goal))}</b>
      <span class="bar"><i style="width:${Math.min(100, m.prog / m.goal * 100)}%"></i></span><span class="sub">${fmt(m.prog)} / ${fmt(m.goal)}</span></div>
      <div class="act">${m.got ? '✓' : m.done ? `<button class="btn small gold" data-act="get" data-i="${i}">${rw(m.reward)}</button>` : `<span class="muted small">${rw(m.reward)}</span>`}</div></li>`).join('')}
    <li class="${S.msAll ? 'on' : ''}"><div class="grow"><b>${T('할 일 셋 모두 끝내기')}</b></div><div class="act">${S.msAll ? '✓' : all ? `<button class="btn small gold" data-act="all">💎 3</button>` : '<span class="muted small">💎 3</span>'}</div></li></ul>
    ${coinBar()}`, 'narrow');
  bind({
    back: titleScreen,
    get: (b) => { const m = S.ms[+b.dataset.i]; if (!m.done || m.got) return; m.got = true; S.coins += m.reward.c || 0; S.gems += m.reward.g || 0; persist(); sfx.coin(); missionScreen(); },
    all: () => { if (S.msAll) return; S.msAll = true; S.gems += 3; persist(); sfx.win(); missionScreen(); }
  });
}

function helpScreen(back) {
  const touch = isTouch();
  show(`<div class="head"><h2>❓ ${T('달리는 법')}</h2><button class="x" data-act="back" aria-label="${T('닫기')}">✕</button></div>
  <div class="help">
    <h3>${T('조작')}</h3>
    <ul>${touch ? `<li>${T('화면 오른쪽(또는 아래 ⬆ 버튼)을 누르면 점프, 공중에서 한 번 더 누르면 두 번 점프.')}</li><li>${T('화면 왼쪽(또는 ⬇ 버튼)을 누르고 있으면 미끄러지기. 공중에서 누르면 빨리 내려와요.')}</li><li>${T('설정에서 한 손 모드를 켜면: 톡 = 점프, 아래로 쓸고 누르고 있기 = 미끄러지기.')}</li>`
      : `<li>${T('Space·↑·W: 점프 (공중에서 한 번 더 = 두 번 점프)')}</li><li>${T('↓·S·Shift: 누르고 있으면 미끄러지기, 공중에서 누르면 빨리 내려와요')}</li><li>${T('P·Esc: 잠깐 쉬기')}</li>`}</ul>
    <h3>${T('체력')}</h3>
    <ul><li>${T('체력은 달리는 동안 조금씩 줄어요. 하트 물약을 먹으면 채워져요.')}</li><li>${T('가시·덩이·천장·날아오는 것에 부딪히거나 구덩이에 빠지면 크게 줄어요. 구덩이에 빠지면 비눗방울이 건져 줘요.')}</li></ul>
    <h3>${T('줍는 것')}</h3>
    <ul><li>${T('별사탕 = 점수, 코인 = 친구·도우미·강화, 보석 = 이어 달리기.')}</li><li>${T('별빛 글자 다섯 개(별·빛·달·리·기)를 모으면 하늘 위 보너스 길로!')}</li><li>${T('거대화: 커져서 장애물을 부숴요. 자석: 별사탕을 끌어당겨요. 질주: 쏜살같이 달리며 무엇에도 안 다쳐요.')}</li></ul>
    <h3>${T('구역')}</h3>
    <p>${T('달빛 숲 → 구름 다리 → 사탕 마을 → 얼음 동굴 → 별 바다 → 오로라 언덕. 구역을 지날수록 빨라지고, 다 돌면 처음부터 더 빠르게!')}</p>
    <h3>${T('친구와 도우미')}</h3>
    <p>${T('친구마다 능력이 달라요. 코인으로 데려오고 레벨을 올리면 체력과 능력이 좋아져요. 꿈요정 도우미도 한 명 데리고 달릴 수 있어요.')}</p>
  </div>
  <button class="btn primary block" data-act="back">${T('알겠어요')}</button>`, 'narrow');
  bind({ back });
}

function optScreen() {
  show(`<div class="head"><h2>⚙️ ${T('설정')}</h2><button class="x" data-act="back" aria-label="${T('닫기')}">✕</button></div>
    <ul class="list">
      <li data-act="one" class="${S.opt.one ? 'on' : ''}"><div class="grow"><b>${T('한 손 모드')}</b><span class="sub">${T('톡 = 점프, 아래로 쓸고 누르고 있기 = 미끄러지기 (휴대폰)')}</span></div><span>${S.opt.one ? 'ON' : 'OFF'}</span></li>
      <li data-act="snd" class="${!isMuted() ? 'on' : ''}"><div class="grow"><b>${T('효과음')}</b><span class="sub">${T('배경 음악은 왼쪽 위 🎵 버튼')}</span></div><span>${isMuted() ? 'OFF' : 'ON'}</span></li>
    </ul>
    <p class="lead small">${T('게임 기록')}: ${T('{}판 달림', '{} runs').replace('{}', fmt(S.runs))} · ${fmt(S.dist)}m</p>
    <button class="btn block" data-act="back">${T('닫기')}</button>`, 'narrow');
  bind({
    back: titleScreen,
    one: () => { S.opt.one = !S.opt.one; persist(); optScreen(); },
    snd: () => { setMuted(!isMuted()); optScreen(); }
  });
}

titleScreen();
