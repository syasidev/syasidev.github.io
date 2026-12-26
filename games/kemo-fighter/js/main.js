// 케모미미 달빛 격투대회: 화면, 입력, 그리기, 저장
import { HEROES, HERO, STAT_NAMES, STAGES, HOME, DIFFS, LADDER, ladder, ladderLv, streakFoe, STREAK_HEAL } from './data.js';
import * as G from './game.js';
import { newAI, think } from './ai.js';
import { drawFighter, updatePose, drawShot, drawSwing, formOf, exprOf } from './draw.js';
import { drawStage, preload } from './stage.js';
import { drawBust, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, canvas, paint, load, save, loop, label, C, FONT, isTouch, clamp, pick } from '../../../assets/kemo/ui.js';
import { sfx, beep, noise } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_fighter_save_v1', BEST_KEY = 'kemo_fighter_best'; // 최고 기록 = 최고 연승
const DS = 0.8; // 그림 140 → 논리 112
const $ = (id) => document.getElementById(id);
const sv = { hero: 'miyu', foe: 'koko', diff: 0, clear: {}, ari: false, streak: 0, wins: 0, fights: 0, run: null, ...load(SAVE_KEY, {}) };
const store = () => save(SAVE_KEY, sv);
const app = { on: false, mode: null, g: null, ai: null, views: [{}, {}], fx: [], pops: [], shake: 0, tick: 0, cam: 0, K: 1, cut: null, over: 0, banner: null, touch: isTouch(), run: null, dummy: 0 };
window.__fighter = app;
let L = {};
const cvs = canvas('cv', layout), x = cvs.ctx;

function layout(W, H) {
  const tall = H > W * 1.05, t = app.touch;
  L = { W, H, tall, cut: t && tall ? H - 228 : H };
  L.gy = t && tall ? L.cut - 46 : (t ? H * 0.8 : Math.min(H * 0.79, H - 110));
  L.stick = { x: tall ? 92 : 100, y: H - (tall ? 112 : 96), r: 58 };
  L.btn = { a: [W - 122, H - 64, 37], b: [W - 48, H - 98, 35], s: [W - 122, H - 146, 32], u: [W - 48, H - 178, 30], g: [W - 192, H - 98, 27] };
}

// ───────────── 창 ─────────────
const open = (h) => !HERO[h].locked || sv.ari;
function stop() { app.on = false; $('pauseBtn').hidden = true; releaseAll(); }

function titleScreen() {
  stop(); app.g = null; app.run = null;
  const best = load(BEST_KEY, 0) || 0, n = Object.keys(sv.clear).length;
  show(`<div class="title"><canvas id="pv"></canvas>
    <div class="series">케모미미</div><h1>달빛 <em>격투대회</em></h1>
    <p class="lead">보름달이 뜬 달맞이 축제, 말랑 장갑을 낀 친구들의 1대1 대결!<br>버튼 네 개로 누구나 멋진 기술을 쓸 수 있어요.</p>
    <div class="stats"><div><b>${best}</b><span>최고 연승</span></div><div><b>${n}/${HEROES.length}</b><span>우승한 친구</span></div><div><b>${sv.wins}</b><span>이긴 대결</span></div></div>
    <div class="btns col">
      ${sv.run ? `<button class="btn gold block" data-act="cont">대회 이어 하기 (${sv.run.i + 1}/${LADDER})</button>` : ''}
      <button class="btn primary block" data-act="cup">달맞이 대회</button>
      <button class="btn block" data-act="streak">연승 도전</button>
      <div class="btns two"><button class="btn" data-act="free">한판 대결</button><button class="btn" data-act="train">연습</button></div>
      <button class="btn block" data-act="help">하는 방법</button>
    </div></div>`, 'narrow');
  paint($('pv'), 300, 132, (c) => {
    c.fillStyle = '#fff0c8'; c.beginPath(); c.arc(150, 58, 46, 0, 7); c.fill(); c.fillStyle = 'rgba(190,150,110,.22)'; c.beginPath(); c.arc(134, 44, 9, 0, 7); c.arc(166, 76, 12, 0, 7); c.fill();
    const a = pose('strong'), b = pose('kick');
    drawFighter(c, HERO.miyu, a, 88, 126, 0.78, 1, { t: 1, expr: 'mad' }); drawFighter(c, HERO.ru, b, 214, 126, 0.78, -1, { t: 1.4, expr: 'mad' });
  });
  bind({ cup: () => selectScreen('cup'), streak: () => selectScreen('streak'), free: () => selectScreen('free'), train: () => selectScreen('train'), help: () => helpScreen(titleScreen), cont: () => { app.run = { ...sv.run }; app.mode = 'cup'; vsScreen(); } });
}
// 창에 그릴 멈춘 자세
function pose(name, st = 'move') {
  const v = {}, mv = { pose: name, hits: [{ a: 0, b: 60 }], dur: 99 };
  return updatePose(v, { st, mv, f: 5, face: 1, vx: 0, y: 0, vy: 0, pose: st === 'win' ? 'win' : null }, 12);
}

const MODE = {
  cup: ['달맞이 대회', `친구 여섯을 이기고 마지막에 아리와 겨뤄요. 두 라운드를 먼저 이기면 승리!`],
  streak: ['연승 도전', '한 라운드씩 끝없이 이어지는 대결. 체력은 이길 때마다 조금만 돌아와요. 순위에 올라가요.'],
  free: ['한판 대결', '원하는 상대와 무대를 골라 겨뤄요.'],
  train: ['연습', '체력도 필살기도 끝없이! 마음껏 기술을 써 봐요.']
};
function selectScreen(mode, step = 0) {
  stop(); app.mode = mode;
  let id = step ? sv.foe : sv.hero; if (!open(id)) id = 'miyu';
  const two = mode === 'free' || mode === 'train';
  show(`<div class="head"><h2>${step ? '상대 고르기' : MODE[mode][0]}</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    ${step ? '' : `<p class="lead">${MODE[mode][1]}</p>`}
    <div class="heroes">${HEROES.map((h) => `<button class="hero" data-act="pick" data-id="${h.id}" ${open(h.id) ? '' : 'disabled'}><canvas data-h="${h.id}"></canvas><b>${open(h.id) ? h.name : '???'}</b>${sv.clear[h.id] && !step ? `<i>${'★'.repeat(sv.clear[h.id])}</i>` : ''}</button>`).join('')}</div>
    ${open('ari') ? '' : '<p class="tip">달맞이 대회에서 우승하면 아리를 고를 수 있어요.</p>'}
    <div class="info" id="info"></div>
    ${mode === 'cup' || (mode === 'free' && step) ? `<div class="tabs">${DIFFS.map((d, i) => `<button class="tab" data-act="diff" data-i="${i}" aria-pressed="${sv.diff === i}">${d.name}</button>`).join('')}</div>` : ''}
    ${two && step ? `<div class="stages">${[['', '아무 데나'], ...STAGES.map((s) => [s.id, s.name])].map(([k, n]) => `<button class="tab" data-act="stage" data-id="${k}" aria-pressed="${(app.stagePick || '') === k}">${n}</button>`).join('')}</div>` : ''}
    <button class="btn primary block" data-act="go">${two && !step ? '이 친구로! 상대 고르기' : '이 친구로!'}</button>`, 'wide');
  if (step) document.querySelector('[data-act="go"]').textContent = '대결 시작!';
  document.querySelectorAll('canvas[data-h]').forEach((c) => paint(c, 58, 54, (q) => { if (!open(c.dataset.h)) { q.globalAlpha = 0.9; q.filter = 'brightness(0.15)'; } drawBust(q, HERO[c.dataset.h].ch, 29, 32, 44, { time: 1 }); q.filter = 'none'; }));
  const info = () => {
    const h = HERO[id];
    document.querySelectorAll('.hero').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
    $('info').innerHTML = `<div class="pic"><canvas id="big"></canvas></div><div class="txt"><h3>${h.name} <small>${h.type}</small></h3>
      <div class="bars">${STAT_NAMES.map((n, i) => `<span>${n}</span><em><u style="width:${h.stat[i] * 20}%"></u></em>`).join('')}</div></div>
      <ul class="moves">${[['기술', 's1'], ['앞 + 기술', 's2'], ['앉기 + 기술', 's3'], ['필살기', 'u']].map(([k, m]) => `<li><kbd>${k}</kbd><span><b>${h.moves[m].n}</b><small>${h.moves[m].d}</small></span></li>`).join('')}</ul>`;
    const p = pose(step ? 'jab' : h.moves.s1.pose);
    paint($('big'), 130, 118, (q) => drawFighter(q, h, p, 56, 112, 0.78 / Math.max(1, h.sz), 1, { t: 1, expr: 'mad', alt: step && id === sv.hero }));
  };
  info();
  bind({
    back: () => step ? selectScreen(mode) : titleScreen(), pick: (b) => { id = b.dataset.id; sfx.click(); info(); },
    diff: (b) => { sv.diff = +b.dataset.i; document.querySelectorAll('[data-act="diff"]').forEach((q) => q.setAttribute('aria-pressed', String(q === b))); },
    stage: (b) => { app.stagePick = b.dataset.id; document.querySelectorAll('[data-act="stage"]').forEach((q) => q.setAttribute('aria-pressed', String(q === b))); },
    go: () => {
      if (step) sv.foe = id; else sv.hero = id;
      store();
      if (two && !step) return selectScreen(mode, 1);
      if (mode === 'cup') { app.run = { hero: id, diff: sv.diff, order: ladder(id), i: 0 }; saveRun(); vsScreen(); }
      else if (mode === 'streak') { app.run = { hero: id, n: 0, hp: 1, gauge: 0, order: ladder(id) }; nextStreak(); }
      else fight({ a: sv.hero, b: sv.foe, lv: mode === 'free' ? [0.1, 0.45, 0.9][sv.diff] : 0.4, dmg: mode === 'free' ? DIFFS[sv.diff].dmg : 0.5, stage: app.stagePick || pick(STAGES).id });
    }
  });
}
function saveRun() { sv.run = app.run ? { ...app.run } : null; store(); }
function nextStreak() {
  const r = app.run;
  if (r.n && r.n % LADDER === 0) r.order = ladder(r.hero, Math.random);
  r.foe = r.order[r.n % LADDER]; vsScreen();
}
function vsScreen() {
  stop();
  const r = app.run, cup = app.mode === 'cup', foe = cup ? r.order[r.i] : r.foe, me = HERO[r.hero], op = HERO[foe], fin = cup && r.i === LADDER - 1;
  show(`<div class="title vs"><h2>${cup ? (fin ? '마지막 대결' : `${r.i + 1}번째 대결`) : r.n ? `${r.n}연승 중!` : '첫 번째 대결'}</h2>
    ${cup ? `<div class="road">${r.order.map((_, i) => `<i class="${i < r.i ? 'done' : i === r.i ? 'now' : ''}"></i>`).join('')}</div>` : `<p class="lead">남은 체력 ${Math.round(r.hp * 100)}%</p>`}
    <div class="pair"><div><canvas id="va"></canvas><b>${me.name}</b></div><strong>VS</strong><div><canvas id="vb"></canvas><b>${op.name}</b></div></div>
    <p class="say">“${op.hi}”</p>
    <div class="btns col"><button class="btn primary block" data-act="go">대결 시작!</button><button class="btn block" data-act="quit">${cup ? '나중에 이어 하기' : '그만두기'}</button></div></div>`, 'narrow');
  const stage = HOME[foe]; preload(stage);
  paint($('va'), 120, 122, (q) => drawFighter(q, me, pose('stance'), 58, 116, 0.8 / Math.max(1, me.sz), 1, { t: 1, expr: 'norm' }));
  paint($('vb'), 120, 122, (q) => drawFighter(q, op, pose('stance'), 62, 116, 0.8 / Math.max(1, op.sz), -1, { t: 1.3, expr: 'mad', alt: r.hero === foe }));
  bind({
    go: () => { const s = cup ? { lv: ladderLv(r.diff, r.i), dmg: DIFFS[r.diff].dmg } : streakFoe(r.n); fight({ a: r.hero, b: foe, ...s, stage, rounds: cup ? 2 : 1, hp: cup ? [1, 1] : [r.hp, 1], gauge: cup ? [0, 0] : [r.gauge, 0] }); },
    quit: () => cup ? titleScreen() : streakEnd()
  });
}
function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <p>상대의 체력을 0으로 만들면 라운드 승리! 어려운 커맨드는 없어요.</p>
      <h3>움직이기</h3>
      <ul><li>스틱(또는 화살표·WASD): 좌우로 걷고, 위로 뛰고, 아래로 앉아요</li><li><b>뒤로 걷는 동안에는 막아요.</b> 앉아서 뒤를 눌러도 막아요</li><li>같은 방향을 톡톡 두 번: 빠르게 달리기 / 뒤로 물러나기</li></ul>
      <h3>버튼 네 개</h3>
      <ul><li><b>약</b> <kbd>J</kbd> <kbd>Z</kbd>: 빠른 공격. 연달아 누르면 세 번 이어져요</li>
      <li><b>강</b> <kbd>K</kbd> <kbd>X</kbd>: 느리지만 상대를 띄워요. <b>막고 있는 상대에게 가까이서</b> 쓰면 던지기!</li>
      <li><b>기술</b> <kbd>L</kbd> <kbd>C</kbd>: 친구마다 다른 기술. <b>앞으로 가면서</b> 누르면 다른 기술이 나가요</li>
      <li><b>앉아서 약·강·기술</b>: 낮은 찌르기, 다리 걸기, 그리고 친구마다 하나 더 있는 앉기 기술</li>
      <li><b>필살기</b> <kbd>I</kbd> <kbd>V</kbd>: 노란 게이지가 가득 차면 쓸 수 있어요</li></ul>
      <h3>이어 치기</h3>
      <p>맞으면 더 센 버튼으로 이어져요. 약 → 약 → 강 → 기술 → 필살기!</p>
      <h3>가위바위보</h3>
      <p>공격은 막기에 막히고, 막기는 던지기에 잡히고, 느린 강 공격은 빠른 약 공격에 져요.</p>
      <h3>딱 막기</h3>
      <p>맞기 바로 직전에 막으면 상대가 휘청거려요. 그때 반격!</p>
    </div><button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}
const DUMMY = ['가만히 있기', '계속 막기', '계속 뛰기', '덤비기', '계속 앉기'];
function pauseScreen() {
  if (!app.on) return;
  app.on = false; $('pauseBtn').hidden = true; releaseAll();
  const h = HERO[app.g.o.a], tr = app.mode === 'train';
  show(`<div class="title"><h1>잠깐 쉬어요</h1></div>
    <ul class="moves">${[['기술', 's1'], ['앞 + 기술', 's2'], ['앉기 + 기술', 's3'], ['필살기', 'u']].map(([k, m]) => `<li><kbd>${k}</kbd><span><b>${h.moves[m].n}</b><small>${h.moves[m].d}</small></span></li>`).join('')}</ul>
    ${tr ? `<div class="stages">${DUMMY.map((n, i) => `<button class="tab" data-act="dummy" data-i="${i}" aria-pressed="${app.dummy === i}">${n}</button>`).join('')}</div>` : ''}
    <div class="btns col"><button class="btn primary block" data-act="resume">계속하기</button>
    ${tr || app.mode === 'free' ? '<button class="btn block" data-act="again">처음부터</button>' : ''}
    <button class="btn block" data-act="help">하는 방법</button><button class="btn block" data-act="quit">그만두기</button></div>`, 'narrow');
  bind({ resume, again: () => fight(app.last), help: () => helpScreen(() => { app.on = true; pauseScreen(); }), dummy: (b) => { app.dummy = +b.dataset.i; document.querySelectorAll('[data-act="dummy"]').forEach((q) => q.setAttribute('aria-pressed', String(q === b))); }, quit: () => app.mode === 'streak' ? streakEnd() : titleScreen() });
}
function resume() { hide(); app.on = true; $('pauseBtn').hidden = false; }

// ───────────── 대결 ─────────────
function fight(o) {
  app.last = o;
  const tr = app.mode === 'train';
  app.g = G.newMatch({ a: o.a, b: o.b, stage: o.stage, rounds: o.rounds || (tr ? 99 : 2), time: tr ? 0 : 60, hp: o.hp || [1, 1], gauge: o.gauge || [0, 0], dmg: [1, o.dmg ?? 1], training: tr, seed: (Math.random() * 1e9) | 0 });
  app.ai = newAI(o.lv, (Math.random() * 1e9) | 0);
  app.stage = o.stage; preload(o.stage); app.views = [{ trail: [] }, { trail: [] }]; app.fx = []; app.pops = []; app.shake = 0; app.cut = null; app.over = 0; app.banner = null; app.cam = 0; app.vw = 0; app.combo = [null, null];
  resume();
}
function finish() {
  const g = app.g, w = g.winner === 0, me = HERO[g.o.a], op = HERO[g.o.b], st = g.p[0].stats, r = app.run;
  stop(); sv.fights++; if (w) sv.wins++;
  const stats = `<div class="stats"><div><b>${st.max}</b><span>최대 연타</span></div><div><b>${st.just}</b><span>딱 막기</span></div><div><b>${Math.round(g.p[0].hp / g.p[0].max * 100)}%</b><span>남은 체력</span></div></div>`;
  const face = (h, ok, alt) => paint($('pv'), 160, 134, (q) => drawFighter(q, h, pose('', ok ? 'win' : 'lose'), 80, 122, 0.8, 1, { t: 1, expr: ok ? 'happy' : 'hurt', alt }));
  if (app.mode === 'streak' && w) {
    r.n++; r.hp = Math.min(1, g.p[0].hp / g.p[0].max + STREAK_HEAL); r.gauge = g.p[0].gauge;
    if (r.n > (load(BEST_KEY, 0) || 0)) { save(BEST_KEY, r.n); app.newBest = true; }
    sv.streak = Math.max(sv.streak, r.n); store(); nextStreak(); return;
  }
  if (app.mode === 'streak') { store(); return streakEnd(op); }
  if (app.mode === 'cup' && w && r.i === LADDER - 1) return ending();
  if (app.mode === 'cup' && w) { r.i++; saveRun(); } else store();
  const say = w ? me : op;
  show(`<div class="title"><canvas id="pv"></canvas><h1>${w ? '<em>이겼어요!</em>' : '졌어요…'}</h1><p class="say">${say.name}: “${say.win}”</p>${stats}
    <div class="btns col"><button class="btn primary block" data-act="next">${app.mode === 'cup' ? (w ? '다음 대결' : '다시 도전') : '한 판 더'}</button>
    ${app.mode === 'free' ? '<button class="btn block" data-act="sel">친구 바꾸기</button>' : ''}<button class="btn block" data-act="quit">처음 화면</button></div></div>`, 'narrow');
  face(say, true, !w && g.o.a === g.o.b);
  bind({ next: () => app.mode === 'cup' ? vsScreen() : fight(app.last), sel: () => selectScreen('free'), quit: titleScreen });
}
function streakEnd(op) {
  stop(); const r = app.run, best = load(BEST_KEY, 0) || 0, rec = app.newBest && r.n >= best; app.newBest = false; store();
  show(`<div class="title"><canvas id="pv"></canvas><h1>${rec ? '<em>최고 기록!</em>' : '도전 끝'}</h1><p class="big">${r.n}<small>연승</small></p>
    ${op ? `<p class="say">${op.name}: “${op.win}”</p>` : ''}<p class="lead">최고 연승 ${best}</p>
    <div class="btns col"><button class="btn primary block" data-act="again">다시 도전</button><button class="btn block" data-syasi-share data-record="${r.n}연승">📤 결과 공유</button><button class="btn block" data-act="quit">처음 화면</button></div></div>`, 'narrow');
  paint($('pv'), 160, 124, (q) => drawFighter(q, HERO[r.hero], pose('', rec ? 'win' : 'lose'), 80, 116, 0.8, 1, { t: 1, expr: rec ? 'happy' : 'hurt' }));
  rec ? sfx.win() : 0;
  bind({ again: () => selectScreen('streak'), quit: titleScreen });
}
function ending() {
  const r = app.run, first = !sv.ari; sv.clear[r.hero] = Math.max(sv.clear[r.hero] || 0, r.diff + 1); sv.ari = true; app.run = null; saveRun(); sfx.win();
  show(`<div class="title"><canvas id="pv"></canvas><h1><em>우승!</em></h1>
    <p class="lead">달맞이 대회의 우승자는 ${HERO[r.hero].name}! 보름달 떡을 다 같이 나눠 먹었어요.</p>
    <p class="say">아리: “후훗… 졌구나. 다음 달맞이 때도 또 불러 줄 거지?”</p>
    ${first ? '<p class="gain">새 선수가 왔어요: 아리!</p>' : ''}
    <p class="lead">난이도 ${DIFFS[r.diff].name} ${'★'.repeat(r.diff + 1)}</p>
    <div class="btns col"><button class="btn primary block" data-act="quit">처음 화면</button><button class="btn block" data-syasi-share data-record="달맞이 대회 우승!">📤 결과 공유</button></div></div>`, 'narrow');
  paint($('pv'), 320, 150, (q) => {
    q.fillStyle = '#fff0c8'; q.beginPath(); q.arc(160, 60, 54, 0, 7); q.fill();
    const o = HEROES.filter((h) => h.id !== r.hero && h.id !== 'ari');
    o.forEach((h, i) => drawFighter(q, h, pose('', 'win'), 22 + i * (276 / (o.length - 1)), i % 2 ? 112 : 120, 0.42, i < o.length / 2 ? 1 : -1, { t: i, expr: 'happy', noWeapon: true }));
    if (r.hero !== 'ari') drawFighter(q, HERO.ari, pose('stance'), 226, 144, 0.6, -1, { t: 1, expr: 'norm' });
    drawFighter(q, HERO[r.hero], pose('', 'win'), 150, 144, 0.72, 1, { t: 1, expr: 'happy' });
  });
  bind({ quit: titleScreen });
}
window.syasiLeaveGuard = () => app.on && (app.mode === 'cup' || app.mode === 'streak') ? '게임 중이에요. 지금 나가면 이번 판은 기록되지 않아요. 나갈까요?' : null;

// ───────────── 입력 ─────────────
const KEYS = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', Space: 'U', ArrowDown: 'D', KeyS: 'D', KeyJ: 'a', KeyZ: 'a', KeyK: 'b', KeyX: 'b', KeyL: 's', KeyC: 's', KeyI: 'u', KeyV: 'u', KeyU: 'u' };
const held = new Set(), ptr = new Map(), press = { a: 0, b: 0, s: 0, u: 0 }; let upT = 0, lastDir = 0;
function releaseAll() { held.clear(); ptr.clear(); upT = 0; for (const k in press) press[k] = 0; }
addEventListener('keydown', (e) => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if (app.on) pauseScreen(); else if (document.querySelector('[data-act="resume"]')) resume(); return; }
  if (!app.on) { if (e.code === 'Enter' && (!document.activeElement || document.activeElement === document.body)) document.querySelector('#screenBox .btn.primary')?.click(); return; }
  const k = KEYS[e.code]; if (!k || e.ctrlKey || e.metaKey) return;
  e.preventDefault(); if (e.repeat) return;
  if (app.touch) { app.touch = false; layout(cvs.W, cvs.H); }
  held.add(e.code);
  if (k === 'U') upT = 8; else if (k in press) press[k] = 1; else if (k === 'L' || k === 'R') lastDir = k === 'L' ? -1 : 1;
});
addEventListener('keyup', (e) => held.delete(e.code));
const cv = cvs.cv;
cv.addEventListener('pointerdown', (e) => {
  if (!app.on) return;
  if (e.pointerType === 'mouse' && !app.touch) return;
  e.preventDefault(); if (!app.touch) { app.touch = true; layout(cvs.W, cvs.H); }
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  const px = e.clientX, py = e.clientY;
  let best = null, bd = 1.45;
  for (const k in L.btn) { const [bx, by, r] = L.btn[k], d = Math.hypot(px - bx, py - by) / r; if (d < bd) { bd = d; best = k; } }
  if (best) { ptr.set(e.pointerId, { k: best }); if (best !== 'g') press[best] = 1; }
  else if (px < L.W * 0.55) ptr.set(e.pointerId, { k: 'stick', ox: Math.hypot(px - L.stick.x, py - L.stick.y) < 80 ? L.stick.x : clamp(px, 50, L.W * 0.5), oy: Math.hypot(px - L.stick.x, py - L.stick.y) < 80 ? L.stick.y : clamp(py, 60, L.H - 50), x: px, y: py, up: false, dir: 0 });
}, { passive: false });
cv.addEventListener('pointermove', (e) => { const p = ptr.get(e.pointerId); if (p && p.k === 'stick') { p.x = e.clientX; p.y = e.clientY; const u = stickDir(p).up; if (u && !p.up) upT = 8; p.up = u; } });
const drop = (e) => ptr.delete(e.pointerId);
cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
function stickDir(p) {
  const dx = p.x - p.ox, dy = p.y - p.oy, d = Math.hypot(dx, dy); if (d < 14) return { x: 0 };
  const a = Math.atan2(dy, dx) * 180 / Math.PI; // 0 오른쪽, 90 아래
  return { x: Math.abs(dx) > d * 0.38 ? Math.sign(dx) : 0, up: a < -32 && a > -148, down: a > 42 && a < 138 };
}
function input() {
  let l = false, r = false, down = false, g = false, sx = 0;
  for (const c of held) { const k = KEYS[c]; if (k === 'L') l = true; if (k === 'R') r = true; if (k === 'D') down = true; }
  for (const p of ptr.values()) { if (p.k === 'g') g = true; if (p.k === 'stick') { const s = stickDir(p); if (s.x) sx = s.x; if (s.down) down = true; } }
  const inp = { x: sx || (l && r ? lastDir : l ? -1 : r ? 1 : 0), up: upT > 0, down, g, a: !!press.a, b: !!press.b, s: !!press.s, u: !!press.u };
  if (upT > 0) upT--; press.a = press.b = press.s = press.u = 0;
  return inp;
}
addEventListener('blur', () => { if (app.on) pauseScreen(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && app.on) pauseScreen(); });
$('pauseBtn').onclick = pauseScreen;
document.addEventListener('contextmenu', (e) => { if (e.target === cv) e.preventDefault(); });

function foeInput(g) {
  if (app.mode !== 'train') return think(app.ai, g, g.p[1]);
  const n = { ...G.NONE }; if (app.dummy === 1) n.g = true; else if (app.dummy === 4) n.down = true; else if (app.dummy === 2) n.up = true; else if (app.dummy === 3) return think(app.ai, g, g.p[1]);
  return n;
}

// ───────────── 소리와 불꽃 ─────────────
function pop(text, px, py, col, size = 20, T = 0.8) { app.pops.push({ text, x: px, y: py, col, size, t: T, T }); }
function sparks(px, py, col, n, v = 5, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, k = v * (0.4 + Math.random()); app.fx.push({ k: 'dot', x: px, y: py, vx: Math.cos(a) * k + (o.dx || 0), vy: Math.sin(a) * k - (o.up || 0), t: 14 + Math.random() * 12, T: 26, r: 2 + Math.random() * 3, col, g: 0.25 }); } }
function dust(px, n = 6) { for (let i = 0; i < n; i++) app.fx.push({ k: 'puff', x: px + (Math.random() - 0.5) * 36, y: -4, vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 1.3, t: 18, T: 18, r: 5 + Math.random() * 6, col: 'rgba(230,220,250,.5)' }); }
const say = (text, sub, t = 70) => { app.banner = { text, sub, t, T: t }; };
function handle(g) {
  for (const e of g.ev) switch (e.t) {
    case 'round': say(app.mode === 'streak' ? `${app.run.n + 1}번째 상대` : app.mode === 'train' ? '연습' : g.p[0].wins + g.p[1].wins === g.o.rounds * 2 - 2 && g.o.rounds > 1 ? '마지막 라운드' : `${g.round}라운드`, null, 96); app.combo = [null, null]; app.views.forEach((v) => { v.p = null; v.trail = []; }); beep(440, 0.12, { type: 'triangle', vol: 0.2 }); break;
    case 'fight': say('시작!', null, 40); [660, 990].forEach((f, i) => beep(f, 0.16, { type: 'square', vol: 0.13, delay: i * 0.07 })); break;
    case 'move': if (e.key[0] === 'l' || e.key[0] === 'a' || e.key[0] === 'c' || e.key === 'h' || e.key === 'th') noise(e.key === 'h' || e.key === 'ah' ? 0.12 : 0.07, { freq: e.key === 'h' || e.key === 'ah' ? 700 : 1600, vol: 0.1, filter: 'bandpass' }); else if (e.key[0] === 's') beep(330, 0.14, { type: 'triangle', to: 760, vol: 0.13 }); break;
    case 'jump': beep(300, 0.1, { type: 'sine', to: 560, vol: 0.12 }); dust(g.p[e.side].x, 4); break;
    case 'dash': noise(0.08, { freq: 900, vol: 0.09 }); dust(g.p[e.side].x, 4); break;
    case 'land': dust(e.x, 3); break;
    case 'fall': dust(e.x, 9); noise(0.14, { freq: 300, vol: 0.28 }); app.shake = Math.max(app.shake, 4); break;
    case 'wall': sparks(e.x, e.y - 40, '#fff', 8); noise(0.12, { freq: 500, vol: 0.25 }); app.shake = Math.max(app.shake, 6); break;
    case 'hit': {
      const v = e.big ? 1 : e.heavy ? 0.7 : 0.4;
      app.fx.push({ k: 'star', x: e.x, y: e.y, t: 9 + v * 6, T: 9 + v * 6, r: 22 + v * 30, col: e.armor ? '#8fc4f0' : e.big ? '#ffd27a' : '#fff', a: Math.random() * 3 });
      sparks(e.x, e.y, e.big ? '#ffd27a' : pick(['#fff', '#ffc0d8', '#ffe6a8']), 5 + v * 12, 3 + v * 5, { dx: e.dir * 2 });
      noise(0.06 + v * 0.12, { freq: 1300 - v * 800, vol: 0.2 + v * 0.18 }); beep(190 - v * 70, 0.08 + v * 0.1, { type: 'square', to: 70, vol: 0.12 + v * 0.1 });
      app.shake = Math.max(app.shake, v * 9); app.views[e.side].flash = 5;
      if (e.n > 1) app.combo[1 - e.side] = { n: e.n, d: g.p[e.side].comboD, t: 70, k: 8 };
      if (e.grab) { // 던지기는 눈에 잘 띄게 큰 글자로
        const A = g.p[1 - e.side], V = g.p[e.side];
        pop('던지기!', (A.x + V.x) / 2, -132 * Math.max(A.hero.sz, V.hero.sz), '#ff9fc0', 34, 1.2);
        app.fx.push({ k: 'ring', x: e.x, y: e.y, t: 18, T: 18, r: 58, col: '#ff9fc0' });
      } else if (e.ch && e.n === 1) pop('빈틈!', e.x, e.y - 40, '#ffb06a', 18);
      if (g.dark > 0.3) app.fx.push({ k: 'claw', x: e.x, y: e.y, t: 14, T: 14, a: Math.random() * 3 });
      break;
    }
    case 'block': app.fx.push({ k: 'ring', x: e.x, y: e.y, t: 9, T: 9, r: 26, col: '#8fc4f0' }); beep(520, 0.05, { type: 'square', to: 380, vol: 0.08 }); break;
    case 'just': app.fx.push({ k: 'ring', x: e.x, y: e.y, t: 16, T: 16, r: 54, col: '#ffd27a' }); sparks(e.x, e.y, '#ffd27a', 12, 6); pop('딱 막기!', g.p[e.side].x, g.p[e.side].y - 124, '#ffd27a'); beep(1180, 0.16, { type: 'triangle', vol: 0.22 }); beep(1760, 0.2, { type: 'triangle', vol: 0.14, delay: 0.05 }); break;
    case 'counter': pop('받아치기!', g.p[e.side].x, g.p[e.side].y - 124, '#9ff0dc'); app.fx.push({ k: 'ring', x: e.x, y: e.y, t: 16, T: 16, r: 60, col: '#9ff0dc' }); beep(980, 0.18, { type: 'triangle', to: 1500, vol: 0.2 }); break;
    case 'super': app.cut = { side: e.side, n: e.n, t: 0 }; [392, 523, 784, 1047].forEach((f, i) => beep(f, 0.18, { type: 'sawtooth', vol: 0.1, delay: i * 0.05 })); noise(0.5, { freq: 2400, vol: 0.12, filter: 'highpass' }); break;
    case 'shot': beep({ carrot: 420, ball: 380, seed: 900, leaf: 1100, quake: 90, moon: 1200 }[e.k] || 620, 0.12, { type: e.k === 'quake' ? 'sine' : 'triangle', to: e.k === 'quake' ? 50 : 300, vol: 0.12 }); break;
    case 'erupt': noise(0.2, { freq: 700, vol: 0.18 }); app.shake = Math.max(app.shake, 4); break;
    case 'bounce': beep(260, 0.05, { type: 'sine', to: 420, vol: 0.09 }); break;
    case 'splat': dust(e.x, 3); break;
    case 'clash': app.fx.push({ k: 'star', x: e.x, y: e.y, t: 14, T: 14, r: 36, col: '#fff', a: 0 }); sparks(e.x, e.y, '#c9b0ff', 12, 5); noise(0.12, { freq: 1500, vol: 0.2 }); break;
    case 'heal': pop(`+${Math.round(e.n)}`, e.x, e.y - 118, '#6fdc8c', 22); for (let i = 0; i < 8; i++) app.fx.push({ k: 'dot', x: e.x + (Math.random() - 0.5) * 50, y: e.y - Math.random() * 60, vx: 0, vy: -1.2, t: 34, T: 34, r: 3, col: '#6fdc8c', g: 0 }); sfx.up(); break;
    case 'shake': app.shake = Math.max(app.shake, e.n); dust(e.x, 12); noise(0.3, { freq: 260, vol: 0.4 }); if (g.p.some((p) => p.mv && p.mv.pose === 'bell')) beep(196, 1.4, { type: 'triangle', to: 190, vol: 0.4 }); break;
    case 'fx': if (e.k === 'dig') { dust(e.x, 10); sparks(e.x, -6, '#93683f', 10, 5, { up: 3 }); noise(0.16, { freq: 420, vol: 0.2 }); } else if (e.k === 'steam') { for (const q of [-1, 1]) for (let i = 0; i < 5; i++) app.fx.push({ k: 'puff', x: e.x + q * 26, y: e.y - 30 - Math.random() * 24, vx: q * (2.5 + Math.random() * 3), vy: -Math.random() * 1.2, t: 18, T: 18, r: 9 + Math.random() * 8, col: 'rgba(255,255,255,.7)' }); noise(0.18, { freq: 4200, vol: 0.14, filter: 'highpass' }); } else if (e.k === 'smoke') { for (let i = 0; i < 12; i++) app.fx.push({ k: 'puff', x: e.x + (Math.random() - 0.5) * 40, y: e.y - Math.random() * 90, vx: (Math.random() - 0.5) * 3, vy: -Math.random(), t: 22, T: 22, r: 10 + Math.random() * 10, col: 'rgba(240,230,255,.75)' }); beep(700, 0.12, { type: 'sine', to: 1300, vol: 0.12 }); } else if (e.k === 'moonline') { app.fx.push({ k: 'line', x: e.x, y: -52, face: e.face, t: 40, T: 40 }); noise(0.3, { freq: 5000, vol: 0.2, filter: 'highpass' }); } break;
    case 'ko': app.koT = 0; if (e.why === 'time') say('시간 끝!', e.w == null ? '비겼어요' : null, 90); else { say('K.O.!', e.perfect ? '완벽해요!' : e.w == null ? '비겼어요' : null, 110); sfx.boom(); app.shake = 14; } break;
    case 'over': app.over = 100; (e.w === 0 ? sfx.win : sfx.lose)(); say(e.w === 0 ? '이겼어요!' : '졌어요…', null, 110); break;
  }
  g.ev.length = 0;
}

// ───────────── 그리기 ─────────────
function drawWorld(g, now) {
  const { W } = L, [a, b] = g.p;
  // 카메라: 둘 다 보이게
  const dist = Math.abs(a.x - b.x), min = L.tall ? 380 : 620, want = clamp(dist + (L.tall ? 150 : 260), min, 880);
  app.vw = app.vw ? app.vw + (want - app.vw) * 0.06 : want;
  let K = Math.min(W / app.vw, L.gy / 268), vw = W / K; const lim = Math.max(0, G.HALF + 50 - vw / 2);
  const tc = clamp((a.x + b.x) / 2, -lim, lim); app.cam += (tc - app.cam) * 0.12;
  const sh = app.shake > 0.3 ? app.shake : 0, sx = (Math.random() - 0.5) * sh, sy = (Math.random() - 0.5) * sh;
  const cut = app.cut ? Math.min(1, app.cut.t / 6) * (g.freeze > 0 ? 1 : 0) : 0;
  x.save(); x.beginPath(); x.rect(0, 0, W, L.cut); x.clip();
  x.translate(sx, sy);
  drawStage(x, app.stage, W, L.H, app.cam, K, L.gy, now, L.cut + 20);
  if (cut || g.dark > 0.01) { x.fillStyle = `rgba(8,4,20,${Math.max(cut * 0.72, g.dark * 0.88)})`; x.fillRect(-20, -20, W + 40, L.cut + 40); }
  x.translate(W / 2 - app.cam * K, L.gy + 14 * K); x.scale(K, K);
  // 그림자
  for (const f of g.p) { const h = clamp(1 + f.y / 260, 0.35, 1); x.fillStyle = `rgba(10,4,24,${0.32 * h})`; x.beginPath(); x.ellipse(f.x, 0, 30 * h * f.hero.sz, 6 * h, 0, 0, 7); x.fill(); }
  // 때리는 쪽을 앞에
  const order = a.st === 'move' && b.st !== 'move' ? [b, a] : [a, b];
  for (const f of order) drawOne(g, f, now);
  for (const s of g.shots) drawShot(x, s, now);
  for (const p of app.fx) drawFx(p);
  for (const p of app.pops) { x.globalAlpha = Math.min(1, p.t * 3); const age = p.T - p.t, s = p.size * (1 + Math.max(0, 0.12 - age) * 4), py = p.y - age * 26, m = vw / 2 - p.text.length * p.size * 0.5 - (L.gy + (14 + py) * K < 130 ? 80 / K : 6); /* 위쪽 이름과 겹치지 않게 */ label(x, p.text, clamp(p.x, app.cam - m, app.cam + m), py, { size: s, color: p.col, lw: p.size > 24 ? 7 : 5 }); }
  x.globalAlpha = 1;
  // 내 머리 위 표시
  if (g.phase !== 'over' && a.st !== 'ko' && !app.pops.some((p) => p.size > 30)) { const y = a.y - 116 * a.hero.sz - 8 + Math.sin(now * 5) * 2; x.fillStyle = '#ff9fc0'; x.beginPath(); x.moveTo(a.x - 7, y - 9); x.lineTo(a.x + 7, y - 9); x.lineTo(a.x, y); x.closePath(); x.fill(); }
  x.restore();
}
function drawOne(g, f, now) {
  const v = app.views[f.side], alt = f.side === 1 && g.o.a === g.o.b, m = f.st === 'move' ? f.mv : null, p = v.p; if (!p) return;
  const o = { t: now + f.side * 0.7, alt, expr: exprOf(f), form: formOf(f) };
  if (m && m.pose === 'vanish' && f.f >= 3 && f.f < 14) return; // 연기 속
  if (m && m.pose === 'bodyslam' && f.f > 20 && f.f < 44) o.spin = (f.f - 20) * 0.26;
  if (m && m.pose === 'bell' && f.f < 22) x.globalAlpha = f.f < 8 ? 1 : 0;
  if (o.form === 'wheel') o.spin = f.f * 0.42;
  if (m && m.pose === 'syringe') o.syringe = true;
  if (m && m.pose === 'tails') o.tails = f.f > 8 && f.f < 30 ? 1 : 0;
  if (m && m.pose === 'night') { const op = g.p[1 - f.side], k = Math.floor(f.f / 8); if (f.f > 6 && f.f < 60) { x.globalAlpha = 0.75; drawFighter(x, f.hero, p, op.x + (k % 2 ? 60 : -60), op.y - (k % 3) * 22, DS, k % 2 ? -1 : 1, o); x.globalAlpha = 1; return; } }
  if ((f.inv > 0 && f.inv < 900 && f.st !== 'dash') && Math.floor(now * 24) % 2) x.globalAlpha *= 0.55;
  // 잔상
  if (v.trail.length && Math.abs(f.vx) > 7 && (m || f.st === 'dash')) v.trail.forEach((q, i) => { x.save(); x.globalAlpha = 0.09 + i * 0.05; drawFighter(x, f.hero, p, q[0], q[1], DS, f.face, o); x.restore(); });
  const jx = f.st === 'held' || (g.stop > 0 && f.st === 'hurt') ? (Math.random() - 0.5) * 5 : 0;
  // 필살기가 가득 차면 은은한 빛, 버티는 중엔 파란 빛, 받아치기 자세엔 초록 빛
  const glow = m && m.armor && f.f >= m.armor[0] && f.f <= m.armor[1] ? '143,196,240' : m && m.counter && f.f <= m.counter[1] ? '159,240,220' : f.gauge >= 100 && f.st !== 'ko' ? '255,210,122' : null;
  if (glow) { const q = x.createRadialGradient(f.x, f.y - 48, 8, f.x, f.y - 48, 74); q.addColorStop(0, `rgba(${glow},${0.26 + Math.sin(now * 8) * 0.07})`); q.addColorStop(1, `rgba(${glow},0)`); x.fillStyle = q; x.fillRect(f.x - 80, f.y - 130, 160, 160); }
  drawFighter(x, f.hero, p, f.x + jx, f.y, DS, f.face, o);
  if (v.flash > 0) { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = v.flash * 0.08; drawFighter(x, f.hero, p, f.x + jx, f.y, DS, f.face, o); x.restore(); }
  x.globalAlpha = 1;
  drawSwing(x, f, now);
  if (f.st === 'stagger') for (let i = 0; i < 3; i++) { const q = now * 6 + i * 2.1; x.font = '14px sans-serif'; x.textAlign = 'center'; x.fillStyle = '#ffd27a'; x.fillText('★', f.x + Math.cos(q) * 24, f.y - 106 * f.hero.sz + Math.sin(q) * 6); }
}
function drawFx(p) {
  const k = p.t / p.T; x.save(); x.translate(p.x, p.y);
  if (p.k === 'dot') { x.globalAlpha = Math.min(1, k * 2); x.fillStyle = p.col; x.beginPath(); x.arc(0, 0, p.r * (0.4 + k * 0.6), 0, 7); x.fill(); }
  else if (p.k === 'puff') { x.globalAlpha = k; x.fillStyle = p.col; x.beginPath(); x.arc(0, 0, p.r * (1.6 - k * 0.6), 0, 7); x.fill(); }
  else if (p.k === 'ring') { x.globalAlpha = k; x.strokeStyle = p.col; x.lineWidth = 5 * k + 1; x.beginPath(); x.arc(0, 0, p.r * (1.2 - k), 0, 7); x.stroke(); }
  else if (p.k === 'star') { x.globalAlpha = Math.min(1, k * 1.6); x.rotate(p.a); x.fillStyle = p.col; const r = p.r * (0.6 + (1 - k) * 0.6); x.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? r * 0.34 * k : r * (i % 4 ? 0.72 : 1); x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.closePath(); x.fill(); }
  else if (p.k === 'claw') { x.rotate(p.a); x.globalAlpha = k; x.fillStyle = '#d8fff4'; for (const d of [-14, 0, 14]) { x.beginPath(); x.moveTo(-70, d); x.quadraticCurveTo(0, d - 9, 70, d); x.quadraticCurveTo(0, d + 4, -70, d); x.fill(); } }
  else if (p.k === 'line') { x.globalAlpha = Math.min(1, k * 1.5); x.fillStyle = '#eaf3ff'; const h = 9 * k; x.beginPath(); x.moveTo(-p.face * 90, 0); x.lineTo(p.face * 200, -h); x.lineTo(p.face * 520, 0); x.lineTo(p.face * 200, h); x.closePath(); x.fill(); }
  x.restore();
}
function drawHud(g, now) {
  const { W } = L, y = 50, big = W > 760, bw = Math.min(430, W / 2 - (big ? 46 : 30)), h = big ? 18 : 13, gap = big ? 34 : 24;
  g.p.forEach((f, i) => {
    const s = i ? 1 : -1, x0 = i ? W / 2 + gap : W / 2 - gap - bw; // 가운데에서 바깥으로
    const bar = (v, col, yy, hh) => { const w = bw * clamp(v, 0, 1); if (w < 1) return; x.fillStyle = col; rr(x, i ? x0 : x0 + bw - w, yy, w, hh, Math.min(hh / 2, w / 2, 6)); x.fill(); };
    x.fillStyle = 'rgba(20,12,40,.78)'; rr(x, x0 - 3, y - 3, bw + 6, h + 15, 8); x.fill();
    bar(f.red / f.max, '#ffe6a8', y, h);
    const r = f.hp / f.max; bar(r, r > 0.5 ? '#6fdc8c' : r > 0.25 ? '#ffc65c' : Math.floor(now * 6) % 2 ? '#ff7b8a' : '#e0588a', y, h);
    x.fillStyle = 'rgba(255,255,255,.25)'; rr(x, x0 + 2, y + 2, bw - 4, h * 0.3, 3); x.fill();
    const full = f.gauge >= 100; bar(1, 'rgba(255,255,255,.1)', y + h + 4, 5); bar(f.gauge / 100, full && Math.floor(now * 8) % 2 ? '#fff' : '#ffd27a', y + h + 4, 5);
    // 얼굴, 이름, 이긴 라운드
    const ex = i ? x0 + bw : x0, fs = big ? 40 : 30;
    x.save(); x.beginPath(); x.arc(ex - s * -1 * 0 + (i ? -fs * 0.55 : fs * 0.55), y + h + 14 + fs * 0.6, fs * 0.58, 0, 7); x.fillStyle = 'rgba(42,33,71,.95)'; x.fill(); x.strokeStyle = i ? '#8fc4f0' : '#ff9fc0'; x.lineWidth = 2; x.stroke(); x.clip();
    const e = exprOf(f); drawBust(x, f.hero.ch, ex + (i ? -fs * 0.55 : fs * 0.55), y + h + 14 + fs * 0.64, fs * 0.92, { time: now, lose: e === 'hurt' || e === 'ko', win: e === 'happy', flip: !!i }); x.restore();
    const nx = i ? ex - fs * 1.25 : ex + fs * 1.25;
    label(x, f.hero.name, nx, y + h + 24, { size: big ? 16 : 13, align: i ? 'right' : 'left', lw: 4 });
    if (full && f.st !== 'ko') label(x, '필살기!', nx, y + h + (big ? 43 : 39), { size: big ? 13 : 11, align: i ? 'right' : 'left', color: '#ffd27a', lw: 4 });
    if (g.o.rounds > 1 && g.o.rounds < 9) for (let k = 0; k < g.o.rounds; k++) { const cx = W / 2 + s * (gap + 8 + k * 17), cy = y + h + 23; x.fillStyle = k < f.wins ? '#ffd27a' : 'rgba(20,12,40,.7)'; x.strokeStyle = '#ffd27a'; x.lineWidth = 1.5; x.beginPath(); x.arc(cx, cy, 5.5, 0, 7); x.fill(); x.stroke(); }
  });
  label(x, g.o.time ? String(Math.max(0, Math.ceil(g.time / 60))) : '∞', W / 2, y + h / 2 + 3, { size: big ? 30 : 22, color: g.o.time && g.time < 600 ? '#ff7b8a' : '#fff', lw: 5 });
  // 연타 수
  app.combo.forEach((cb, i) => { if (!cb) return; const cx = i ? W - 18 : 18, cy = L.tall ? 160 : Math.max(148, L.gy * 0.42), s = 1 + cb.k * 0.05; x.save(); x.globalAlpha = Math.min(1, cb.t / 15); x.translate(cx, cy); x.scale(s, s); label(x, `${cb.n}연타!`, 0, 0, { size: big ? 32 : 24, align: i ? 'right' : 'left', color: cb.n >= 8 ? '#ff9fc0' : '#ffd27a', lw: 6 }); label(x, `피해 ${Math.round(cb.d)}`, 0, big ? 28 : 22, { size: 13, align: i ? 'right' : 'left', lw: 4 }); x.restore(); });
  // 가운데 큰 글씨
  if (app.banner) { const b = app.banner, k = Math.min(1, (b.T - b.t) / 7), s = 1.7 - 0.7 * k, cy = L.tall ? Math.min(L.gy * 0.5, 300) : L.gy * 0.44; x.save(); x.globalAlpha = Math.min(1, b.t / 10) * k; x.translate(W / 2, cy); x.scale(s, s); const z = Math.min(big ? 64 : 46, W * 0.13); label(x, b.text, 0, 0, { size: z, color: '#fff', lw: 10, stroke: '#c23a6a', weight: 900 }); if (b.sub) label(x, b.sub, 0, z * 0.85, { size: z * 0.42, color: '#ffd27a', lw: 6 }); x.restore(); }
  // 필살기 이름
  if (app.cut) {
    const ct = app.cut, f = g.p[ct.side], k = Math.min(1, ct.t / 7), out = clamp((ct.t - 40) / 10, 0, 1), d = ct.side ? 1 : -1, ch = Math.min(120, L.gy * 0.28), cy = L.tall ? Math.min(L.gy * 0.48, 290) : L.gy * 0.4;
    x.save(); x.translate(d * W * (1 - k) + d * W * -out * 1.2, 0); x.globalAlpha = 1 - out;
    x.fillStyle = f.hero.col; x.beginPath(); x.moveTo(0, cy - ch / 2 + 8); x.lineTo(W, cy - ch / 2 - 8); x.lineTo(W, cy + ch / 2 - 8); x.lineTo(0, cy + ch / 2 + 8); x.closePath(); x.fill(); x.fillStyle = 'rgba(26,20,48,.82)'; x.beginPath(); x.moveTo(0, cy - ch / 2 + 14); x.lineTo(W, cy - ch / 2 - 2); x.lineTo(W, cy + ch / 2 - 14); x.lineTo(0, cy + ch / 2 + 2); x.closePath(); x.fill(); x.clip();
    drawBust(x, f.hero.ch, ct.side ? W - ch * 0.75 : ch * 0.75, cy + ch * 0.1, ch * 1.15, { time: 1, flip: !!ct.side });
    x.restore();
    x.save(); x.globalAlpha = k * (1 - out); const tx = ct.side ? W - ch * 1.45 : ch * 1.45; let z = Math.min(38, ch * 0.34); x.font = `800 ${z}px ${FONT}`; const tw = x.measureText(ct.n).width, mw = W - ch * 1.45 - 20; if (tw > mw) z *= mw / tw; label(x, ct.n, tx, cy, { size: z, align: ct.side ? 'right' : 'left', color: '#fff', lw: 6 }); x.restore();
  }
}
function pad(g, now) {
  const f = g.p[0], op = g.p[1], t = app.touch, W = L.W, H = L.H;
  if (t && L.tall) { x.fillStyle = '#1a1430'; x.fillRect(0, L.cut, W, H - L.cut); x.fillStyle = '#3f3466'; x.fillRect(0, L.cut, W, 2); }
  let dir = 0, dn = false, st = null; for (const p of ptr.values()) if (p.k === 'stick') { st = p; const q = stickDir(p); dir = q.x; dn = !!q.down; } for (const c of held) { if (KEYS[c] === 'L') dir = -1; if (KEYS[c] === 'R') dir = 1; if (KEYS[c] === 'D') dn = true; }
  const fwd = dir && dir === (op.x >= f.x ? 1 : -1), sk = dn ? 's3' : fwd ? 's2' : 's1', sn = dn ? '앉기 기술' : fwd ? '앞 기술' : '기술', cd = f.cd[sk], mc = f.hero.moves[sk].cd;
  const B = t ? L.btn : { a: [W / 2 - 108, H - 46, 27], b: [W / 2 - 36, H - 46, 27], s: [W / 2 + 36, H - 46, 27], u: [W / 2 + 108, H - 46, 27] };
  if (t) {
    const s = L.stick, ox = st ? st.ox : s.x, oy = st ? st.oy : s.y; x.globalAlpha = 0.75;
    x.fillStyle = 'rgba(42,33,71,.6)'; x.strokeStyle = '#8c7bd0'; x.lineWidth = 2; x.beginPath(); x.arc(ox, oy, s.r, 0, 7); x.fill(); x.stroke();
    for (const [ax, ay, tx] of [[-1, 0, '◀'], [1, 0, '▶']]) { x.font = '13px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#b3a8d4'; x.fillText(tx, ox + ax * 44, oy + ay * 44); }
    label(x, '점프', ox, oy - 43, { size: 11, color: '#b3a8d4', stroke: false }); label(x, '앉기', ox, oy + 43, { size: 11, color: '#b3a8d4', stroke: false });
    let kx = 0, ky = 0; if (st) { const dx = st.x - st.ox, dy = st.y - st.oy, d = Math.hypot(dx, dy) || 1, q = Math.min(d, 38) / d; kx = dx * q; ky = dy * q; }
    x.fillStyle = '#ff9fc0'; x.beginPath(); x.arc(ox + kx, oy + ky, 22, 0, 7); x.fill(); x.globalAlpha = 1;
  }
  const COL = { a: '#8fc4f0', b: '#ff9a6a', s: '#b99cff', u: '#ffd27a', g: '#6fdc8c' }, NAME = { a: '약', b: '강', s: '기술', u: '필살기', g: '막기' }, KEY = { a: 'J', b: 'K', s: 'L', u: 'I' };
  for (const k in B) {
    const [bx, by, r] = B[k]; let on = false; for (const p of ptr.values()) if (p.k === k) on = true; for (const c of held) if (KEYS[c] === k) on = true;
    const ready = k === 'u' ? f.gauge >= 100 : k === 's' ? cd <= 0 : true;
    x.globalAlpha = t ? 0.88 : 0.82; x.fillStyle = on ? COL[k] : 'rgba(34,26,59,.86)'; x.beginPath(); x.arc(bx, by, r, 0, 7); x.fill();
    x.strokeStyle = ready ? COL[k] : '#5a4d86'; x.lineWidth = 3; x.beginPath(); x.arc(bx, by, r, 0, 7); x.stroke();
    if (!ready) { const v = k === 'u' ? f.gauge / 100 : 1 - cd / mc; x.strokeStyle = COL[k]; x.lineWidth = 4; x.beginPath(); x.arc(bx, by, r, -Math.PI / 2, -Math.PI / 2 + 6.283 * v); x.stroke(); }
    if (k === 'u' && ready) { x.globalAlpha = 0.35 + 0.3 * Math.sin(now * 9); x.strokeStyle = '#ffd27a'; x.lineWidth = 6; x.beginPath(); x.arc(bx, by, r + 5, 0, 7); x.stroke(); x.globalAlpha = 1; }
    label(x, k === 's' ? sn : NAME[k], bx, by - (t ? 0 : 1), { size: fit(NAME[k], k === 's' ? sn : NAME[k], r), color: on ? '#1a1430' : ready ? '#fff' : '#9a8cc4', stroke: false });
    if (!t) label(x, KEY[k], bx + r * 0.78, by - r * 0.78, { size: 12, color: COL[k], lw: 4 });
    x.globalAlpha = 1;
  }
}
const fits = new Map();
function fit(_, text, r) { const key = text + r; if (fits.has(key)) return fits.get(key); let s = Math.min(18, r * 0.56); x.font = `800 ${s}px ${FONT}`; const w = x.measureText(text).width; if (w > r * 1.7) s *= r * 1.7 / w; fits.set(key, s); return s; }

// ───────────── 매 프레임 ─────────────
let acc = 0;
function tick() {
  const g = app.g; app.tick++;
  const frozen = g.freeze > 0, stopped = g.stop > 0;
  G.step(g, input(), g.phase === 'fight' ? foeInput(g) : G.NONE); handle(g);
  if (app.cut && ++app.cut.t > 52) app.cut = null;
  if (!frozen) for (const f of g.p) {
    const v = app.views[f.side]; if (!stopped || !v.p) updatePose(v, f, app.tick);
    if (v.flash > 0) v.flash--; if (app.tick % 3 === 0) { v.trail.push([f.x, f.y]); if (v.trail.length > 3) v.trail.shift(); }
  }
  for (const p of app.fx) { p.t--; if (p.vx != null) { p.x += p.vx; p.y += p.vy; p.vx *= 0.95; if (p.g) p.vy += p.g; } } app.fx = app.fx.filter((p) => p.t > 0);
  app.shake *= 0.86;
  app.combo.forEach((c, i) => { if (!c) return; if (c.k > 0) c.k--; if (g.p[1 - i].combo === 0 && --c.t <= 0) app.combo[i] = null; });
  if (app.banner && --app.banner.t <= 0) app.banner = null;
  if (app.over > 0 && --app.over === 0) { finish(); return false; }
  return true;
}
loop((dt, now) => {
  cvs.begin(); x.clearRect(0, 0, cvs.W, cvs.H);
  const g = app.g;
  if (!g) { drawStage(x, 'plaza', cvs.W, cvs.H, Math.sin(now * 0.12) * 90, Math.max(cvs.W / 900, 0.8), cvs.H * 0.82, now, cvs.H); return; }
  if (app.on) { acc += dt; let n = 0; while (acc >= 1 / 60 && n++ < 4) { acc -= 1 / 60; if (!tick()) break; } if (n > 4) acc = 0; for (const p of app.pops) p.t -= dt; app.pops = app.pops.filter((p) => p.t > 0); }
  drawWorld(g, now); drawHud(g, now); pad(g, now);
});
titleScreen();
