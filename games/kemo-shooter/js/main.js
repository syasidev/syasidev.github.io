// 케모미미 별똥별 탄막: 화면, 입력, 그리기, 저장
import { PW, PH, HEROES, STAGES, BOSSES, ENEMIES, BCOL, POWER_MAX, P_PER_LEVEL, COLLECT_Y, GRAZE_R } from './data.js';
import { newGame, step } from './game.js';
import { drawChibi, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, canvas, paint, load, save, loop, label, C, FONT, isTouch } from '../../../assets/kemo/ui.js';
import { sfx, beep } from '../../../assets/kemo/sound.js';
import { bgm, bgmOn, bgmToggle, onBgmChange } from '../../../assets/kemo/bgm.js';
import { SONG } from './song.js';

const SAVE_KEY = 'kemo_shooter_save_v1', BEST_KEY = 'kemo_shooter_best';
const $ = (id) => document.getElementById(id);
const app = { mode: 'title', G: null, time: 0, L: null, banner: null, save: load(SAVE_KEY, { reach: 0, hero: 0 }), best: load(BEST_KEY, null) };
// app.save.rush: 보스런 최고 { n: 쓰러뜨린 보스 수, s: 점수, t: 다 깬 시간(초) }
window.__sh = app;

// 배경 음악: 게임 중에만, 일시정지·게임 오버 때 멈춤. 🎵 버튼으로 끄고 켜기 (효과음과 따로)
const music = bgm(SONG); app.music = music;
function bgmIcon() { const b = $('bgmBtn'); if (b) { b.textContent = bgmOn() ? '🎵' : '🔇'; b.classList.toggle('off', !bgmOn()); } }
$('bgmBtn').onclick = (e) => { e.currentTarget.blur(); bgmToggle(); };
onBgmChange(bgmIcon); bgmIcon();

const cvs = canvas('cv', layout);
const ctx = cvs.ctx;

// ───────────── 배치 ─────────────
function layout(W, H) {
  const top = 46, padB = isTouch() ? 78 : 8;
  const s = Math.min((W - 8) / PW, (H - top - padB) / PH);
  const fw = PW * s, fh = PH * s;
  const ox = Math.round((W - fw) / 2), oy = Math.round(top + Math.max(0, (H - top - padB - fh) / 2));
  app.L = { s, ox, oy, fw, fh };
  const tb = $('touchBar');
  if (tb) tb.style.top = Math.min(H - 70, oy + fh + 6) + 'px';
}

// ───────────── 저장 ─────────────
function persist() { save(SAVE_KEY, app.save); }
function recordRush(G) {
  const r = app.save.rush, n = G.beaten, t = Math.round(G.t);
  const better = !r || n > r.n || (n === r.n && (n === BOSSES.length ? t < r.t : G.score > r.s));
  if (better) { app.save.rush = { n, s: G.score, t }; persist(); }
  return better;
}
function fmtTime(t) { return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); }
function recordBest(G) {
  const st = G.won ? STAGES.length : G.stage;
  const b = app.best;
  if (!b || G.score > b.s) { app.best = { s: G.score, st: st + (G.won ? 0 : 1), hero: G.heroIdx }; save(BEST_KEY, app.best); return true; }
  return false;
}

// ───────────── 창 ─────────────
function titleScreen() {
  app.mode = 'title'; setTouch(false); music.stop();
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">케모미미</div>
    <h1>별똥별 <em>탄막</em></h1>
    <p class="lead">아리가 여우 구슬로 친구들을 홀려 버렸어요! 쏟아지는 별탄을 피하며 친구들을 깨워 줘요.<br>탄은 저절로 나가요. 피하는 것만 신경 쓰면 돼요!</p>
    <div class="stats"><div><b>${app.best ? app.best.s.toLocaleString() : '-'}</b><span>최고 점수</span></div><div><b>${app.save.rush ? app.save.rush.n + '/' + BOSSES.length : '-'}</b><span>보스런</span></div><div><b>${HEROES.length}</b><span>주인공</span></div></div>
    <div class="btns col">
      <button class="btn primary block" data-act="ready">출발 준비</button>
      <button class="btn block" data-act="help">하는 방법</button>
    </div>
  </div>`, 'narrow');
  paint($('pv'), 240, 110, (x) => HEROES.forEach((h, i) => drawChibi(x, h.pal, 50 + i * 70, 104, 88, { t: i, arms: i === 1 ? 'up' : 'front', happy: true })));
  bind({ ready: readyScreen, help: () => helpScreen(titleScreen) });
}

function readyScreen() {
  app.mode = 'ready'; setTouch(false);
  const sv = app.save;
  show(`<div class="head"><h2>출발 준비</h2><button class="x" data-act="back" aria-label="뒤로">✕</button></div>
    <p class="muted" style="margin:0 0 8px;font-size:13px">주인공</p>
    <div class="grid" style="grid-template-columns:repeat(3,1fr)">${HEROES.map((h, i) => `<button class="tile ${sv.hero === i ? 'on' : ''}" data-act="hero" data-i="${i}"><canvas class="hp" data-i="${i}"></canvas><b style="display:block">${h.name}</b><span style="font-size:12px;color:var(--pink)">${h.shot}</span></button>`).join('')}</div>
    <p class="muted" style="font-size:13px;margin:8px 2px 12px;min-height:2.6em">${HEROES[sv.hero].desc} 폭탄: ${HEROES[sv.hero].bomb}</p>
    <ul class="list">
      <li><div class="grow"><b>이야기 모드</b><span class="sub">1스테이지부터 ${STAGES.length}스테이지까지. 잡몹을 지나 보스를 깨워요.</span></div>
        <button class="btn small primary" data-act="go">출발</button></li>
      <li><div class="grow"><b>보스런</b><span class="sub">보스 ${BOSSES.length}명과 쉬지 않고 연달아 싸워요. 파워 최대로 시작.${sv.rush ? ' 최고 ' + sv.rush.n + '/' + BOSSES.length + (sv.rush.n === BOSSES.length ? ' · ' + fmtTime(sv.rush.t) : '') : ''}</span></div>
        <button class="btn small primary" data-act="rush">도전</button></li>
    </ul>`, 'narrow');
  document.querySelectorAll('canvas.hp').forEach((c) => { const i = +c.dataset.i; paint(c, 64, 70, (x) => drawChibi(x, HEROES[i].pal, 32, 66, 62, { t: i, arms: 'front' })); });
  bind({ back: titleScreen, hero: (b) => { sv.hero = +b.dataset.i; persist(); sfx.click(); readyScreen(); }, go: () => startGame('story'), rush: () => startGame('rush') });
}

function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>기본</h3>
      <p>탄은 저절로 나가요. 적의 탄에 맞지 않게 피하면서 스테이지 끝의 보스를 쓰러뜨려요. ${STAGES.length}스테이지를 모두 깨면 끝!</p>
      <h3>조작</h3>
      <ul>
        <li><b>터치</b>: 화면 아무 데나 대고 끌면 손가락 움직임만큼 따라 움직여요. 아래 버튼으로 폭탄과 천천히.</li>
        <li><b>키보드</b>: 방향키/WASD 이동, <kbd>Shift</kbd> 천천히, <kbd>X</kbd> 폭탄, <kbd>Esc</kbd> 일시정지</li>
        <li><b>마우스</b>: 누른 채로 끌어서 이동</li>
      </ul>
      <h3>요령</h3>
      <ul>
        <li>맞는 곳은 몸 가운데의 작은 점 하나뿐이에요. 천천히 움직이면 점이 보여요.</li>
        <li>탄을 스치면 점수가 올라요 (스침).</li>
        <li>위험하면 폭탄! 화면의 탄이 모두 사라지고 잠깐 무적이에요. 목숨마다 폭탄 2개로 시작해요 (목숨을 잃으면 다시 2개).</li>
        <li><b>보스런</b>: 잡몹 없이 보스 ${BOSSES.length}명과 연달아 싸워요. 다 깨면 걸린 시간이 기록돼요.</li>
        <li>P를 모으면 샷이 강해져요. 화면 위쪽(점선 위)으로 올라가면 아이템이 저절로 모여요.</li>
        <li>보스는 단계마다 공격이 바뀌어요. 제한 시간 안에 쓰러뜨리면 보너스.</li>
      </ul>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}

function pauseScreen() {
  if (app.mode !== 'play') return;
  app.mode = 'pause'; setTouch(false); keys.clear(); music.pause();
  show(`<div class="title"><h1>일시정지</h1><p class="lead">${STAGES[app.G.stage].name} · 점수 ${app.G.score.toLocaleString()}</p>
    <div class="btns col"><button class="btn primary block" data-act="resume">계속하기</button>
    <button class="btn block" data-act="help">하는 방법</button>
    <button class="btn block danger" data-act="quit">그만하기</button></div></div>`, 'narrow');
  bind({ resume, help: () => helpScreen(pauseScreen2), quit: () => endGame(true) });
}
function pauseScreen2() { app.mode = 'play'; pauseScreen(); }
function resume() { hide(); app.mode = 'play'; setTouch(true); loopCtl.reset(); music.resume(); }

function resultScreen(G, quit) {
  app.mode = 'result'; setTouch(false); music.stop();
  const newBest = G.rush ? recordRush(G) : recordBest(G);
  const reached = G.rush ? (G.won ? `보스런 완주! ${fmtTime(Math.round(G.t))}` : `보스 ${G.beaten}명 쓰러뜨림`)
    : G.won ? '모두 클리어!' : `${G.stage + 1}스테이지 ${STAGES[G.stage].name}`;
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <h1>${G.won ? '<em>친구들을 모두 구했어요!</em>' : quit ? '그만했어요' : '게임 오버'}</h1>
    <div class="big">${G.score.toLocaleString()}<small>점</small></div>
    ${newBest ? `<p class="gain">★ ${G.rush ? '보스런 ' : ''}최고 기록! ★</p>` : ''}
    <div class="stats">${G.rush ? `<div><b>${G.beaten}/${BOSSES.length}</b><span>쓰러뜨린 보스</span></div>` : `<div><b>${G.won ? STAGES.length : G.stage + 1}</b><span>도착 스테이지</span></div>`}<div><b>${G.graze}</b><span>스침</span></div><div><b>${G.miss}</b><span>맞음</span></div></div>
    <p class="lead">${reached}</p>
    <div class="btns col"><button class="btn primary block" data-act="again">다시 하기</button><button class="btn block" data-syasi-share data-record="${G.score.toLocaleString()}점">📤 결과 공유</button><button class="btn block" data-act="title">처음 화면</button></div>
  </div>`, 'narrow');
  paint($('pv'), 120, 100, (x) => drawChibi(x, G.hero.pal, 60, 96, 86, { happy: G.won, lose: !G.won, arms: G.won ? 'up' : 'down', t: 1 }));
  bind({ again: () => startGame(G.mode), title: titleScreen });
  (G.won ? sfx.win : sfx.lose)();
}

// ───────────── 진행 ─────────────
function startGame(mode) {
  app.G = newGame(app.save.hero, mode === 'rush' ? 'rush' : 'story');
  app.mode = 'play'; app.fx = [];
  if (app.G.rush) setBanner('BOSS RUSH', C.gold, 2.2, false, `보스 ${BOSSES.length}명 연달아!`);
  else setBanner('STAGE 1', C.text, 2.6, false, STAGES[0].name);
  hide(); setTouch(true); keys.clear(); drag = null;
  loopCtl.reset();
  sfx.click();
  music.play();
}
function endGame(quit) {
  const G = app.G;
  resultScreen(G, quit);
}
function setTouch(on) {
  const tb = $('touchBar'); if (tb) tb.hidden = !(on && isTouch());
  $('pauseBtn').hidden = !on;
  $('bgmBtn').classList.toggle('beside', on);
  $('pauseBtn').onclick = pauseScreen;
}

// ───────────── 입력 ─────────────
const keys = new Set();
let drag = null, focusHeld = false, bombReq = false;
window.addEventListener('keydown', (e) => {
  if (e.repeat && keys.has(e.code)) return;
  keys.add(e.code);
  if (app.mode === 'play') {
    if (e.code === 'KeyX' || e.code === 'KeyB' || e.code === 'KeyK') bombReq = true;
    if (e.code === 'Escape' || e.code === 'KeyP') pauseScreen();
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  } else if (app.mode === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) resume();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => { keys.clear(); drag = null; if (app.mode === 'play') pauseScreen(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && app.mode === 'play') pauseScreen(); });

function toField(e) { const L = app.L; return [(e.clientX - L.ox) / L.s, (e.clientY - L.oy) / L.s]; }
cvs.cv.addEventListener('pointerdown', (e) => {
  if (app.mode !== 'play') return;
  const [fx, fy] = toField(e);
  drag = { id: e.pointerId, fx, fy, px: app.G.p.x, py: app.G.p.y, tx: app.G.p.x, ty: app.G.p.y };
  cvs.cv.setPointerCapture(e.pointerId);
});
cvs.cv.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const [fx, fy] = toField(e), k = e.pointerType === 'mouse' ? 1 : 1.3;
  drag.tx = drag.px + (fx - drag.fx) * k; drag.ty = drag.py + (fy - drag.fy) * k;
  // 벽에 닿으면 기준점을 옮겨서 반대로 바로 움직일 수 있게
  const cx = Math.max(10, Math.min(PW - 10, drag.tx)), cy = Math.max(20, Math.min(PH - 14, drag.ty));
  if (cx !== drag.tx) { drag.px += cx - drag.tx; drag.tx = cx; }
  if (cy !== drag.ty) { drag.py += cy - drag.ty; drag.ty = cy; }
});
const endDrag = (e) => { if (drag && e.pointerId === drag.id) drag = null; };
cvs.cv.addEventListener('pointerup', endDrag);
cvs.cv.addEventListener('pointercancel', endDrag);
$('bombBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); bombReq = true; });
const fb = $('focusBtn');
fb.addEventListener('pointerdown', (e) => { e.preventDefault(); focusHeld = true; fb.classList.add('on'); });
['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => fb.addEventListener(t, () => { focusHeld = false; fb.classList.remove('on'); }));

function readInput() {
  const k = (a, b) => keys.has(a) || keys.has(b);
  const inp = { focus: keys.has('ShiftLeft') || keys.has('ShiftRight') || focusHeld, bomb: bombReq };
  bombReq = false;
  const mx = (k('ArrowRight', 'KeyD') ? 1 : 0) - (k('ArrowLeft', 'KeyA') ? 1 : 0);
  const my = (k('ArrowDown', 'KeyS') ? 1 : 0) - (k('ArrowUp', 'KeyW') ? 1 : 0);
  if (mx || my) { inp.mx = mx; inp.my = my; if (drag) { drag.px = app.G.p.x; drag.py = app.G.p.y; drag.tx = app.G.p.x; drag.ty = app.G.p.y; } }
  else if (drag) {
    if (app.G.p.dead > 0) { drag.px = app.G.p.x; drag.py = app.G.p.y; }
    inp.tx = drag.tx; inp.ty = drag.ty;
  }
  return inp;
}

// ───────────── 소리, 알림 ─────────────
let grazeT = 0, itemT = 0, hitT = 0;
function handle(ev) {
  const G = app.G;
  for (const e of ev) {
    switch (e.type) {
      case 'kill': e.big ? sfx.boom() : beep(700, 0.05, { type: 'square', to: 300, vol: 0.06 }); break;
      case 'graze': if (grazeT <= 0) { beep(1600, 0.03, { type: 'triangle', vol: 0.05 }); grazeT = 0.05; } break;
      case 'item': if (itemT <= 0) { beep(1200, 0.04, { type: 'sine', vol: 0.06 }); itemT = 0.06; } break;
      case 'bossHit': if (hitT <= 0) { beep(300, 0.03, { type: 'square', vol: 0.03 }); hitT = 0.08; } break;
      case 'die': sfx.hurt(); setBanner('앗! 맞았어요', C.bad, 1.2); if (navigator.vibrate) navigator.vibrate(80); break;
      case 'bomb': sfx.boom(); flash = 0.6; break;
      case 'powerUp': sfx.pop(); setBanner('파워 업!', C.gold, 0.9, true); break;
      case 'extend': sfx.up(); setBanner('목숨 +1', C.pink, 1.4); break;
      case 'stage': if (G.rush) { if (e.i) setBanner(`BOSS ${e.i + 1}/${BOSSES.length}`, C.gold, 1.8, false, '다음 보스!'); } else setBanner(`STAGE ${e.i + 1}`, C.text, 2.6, false, STAGES[e.i].name); break;
      case 'boss': sfx.hurt(); setBanner('경고! 보스 등장', C.bad, 2.2, false, e.name); break;
      case 'phase': setBanner(e.name, C.pink, 1.6, true); break;
      case 'freeze': beep(220, 0.5, { type: 'sine', to: 90, vol: 0.12 }); setBanner('멈춰!', '#c9bfff', 1, true); break;
      case 'phaseEnd': if (e.beaten) sfx.coin(); break;
      case 'bossdie': sfx.boom(); setTimeout(sfx.up, 300); setBanner(e.wake || '보스 격파!', C.gold, 2.6); break;
      case 'stageClear':
        if (e.i + 1 > app.save.reach && e.i + 1 < STAGES.length) { app.save.reach = e.i + 1; persist(); }
        break;
      case 'win': music.stop(); app.mode = 'ending'; setTouch(false); setTimeout(() => endGame(false), 900); break;
      case 'lose': music.stop(); app.mode = 'ending'; setTouch(false); setTimeout(() => endGame(false), 1400); break;
    }
  }
  void G;
}
function setBanner(text, color, dur, small, sub) { app.banner = { text, color, t: 0, dur, small, sub }; }
let flash = 0;

// ───────────── 그리기 ─────────────
const sprites = {};
function riceSprite(ci, r) { // 길쭉한 탄 (오른쪽을 보고 있음)
  const key = 'r' + ci + ':' + r;
  if (sprites[key]) return sprites[key];
  const d = 2, R = Math.ceil(r * 2.4), c = document.createElement('canvas');
  c.width = c.height = R * 2 * d;
  const x = c.getContext('2d'); x.scale(d, d);
  const col = BCOL[ci % BCOL.length];
  x.fillStyle = col + '55'; x.beginPath(); x.ellipse(R, R, r * 2.2, r * 1.2, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = col; x.beginPath(); x.ellipse(R, R, r * 1.7, r * 0.8, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.ellipse(R, R, r * 1.1, r * 0.42, 0, 0, Math.PI * 2); x.fill();
  sprites[key] = { c, R };
  return sprites[key];
}
function drawBullets(G) {
  for (const u of G.bullets) {
    if (u.sh === 'rice') {
      const sp = riceSprite(u.col, u.r), a = Math.atan2(u.vy, u.vx);
      ctx.save(); ctx.translate(u.x, u.y); ctx.rotate(a); ctx.drawImage(sp.c, -sp.R, -sp.R, sp.R * 2, sp.R * 2); ctx.restore();
    } else { const sp = bulletSprite(u.col, u.r); ctx.drawImage(sp.c, u.x - sp.R, u.y - sp.R, sp.R * 2, sp.R * 2); }
  }
}
function drawLasers(G, t) {
  for (const L of G.lasers) {
    const col = BCOL[L.col % BCOL.length], ex = L.x + Math.cos(L.a) * L.len, ey = L.y + Math.sin(L.a) * L.len;
    ctx.lineCap = 'round';
    if (L.t < L.warn) { // 예고선
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 30);
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(L.x, L.y); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
    } else {
      const k = Math.min(1, (L.t - L.warn) * 8, (L.warn + L.dur - L.t) * 6);
      ctx.globalAlpha = 0.45 * k; ctx.strokeStyle = col; ctx.lineWidth = L.w * 1.8;
      ctx.beginPath(); ctx.moveTo(L.x, L.y); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.globalAlpha = k; ctx.strokeStyle = '#fff'; ctx.lineWidth = L.w * 0.55;
      ctx.beginPath(); ctx.moveTo(L.x, L.y); ctx.lineTo(ex, ey); ctx.stroke();
    }
    ctx.globalAlpha = 1; ctx.lineCap = 'butt';
  }
}
function drawOverlays(G, t) {
  if (G.wind) { // 돌풍 줄
    ctx.strokeStyle = 'rgba(220,235,255,.22)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 14; i++) {
      const y = (i * 47 + 13) % PH, len = 20 + Math.abs(G.wind) * 0.3, x = ((t * G.wind * 3 + i * 91) % (PW + 80) + PW + 80) % (PW + 80) - 40;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.sign(G.wind) * len, y); ctx.stroke();
    }
  }
  if (G.tint > 0.01) { ctx.fillStyle = `rgba(90,80,140,${G.tint * 0.35})`; ctx.fillRect(0, 0, PW, PH); }
  if (G.dark > 0.01) { // 내 주변만 밝음
    const p = G.p, g = ctx.createRadialGradient(p.x, p.y, 40, p.x, p.y, 120);
    g.addColorStop(0, 'rgba(5,3,14,0)'); g.addColorStop(1, `rgba(5,3,14,${G.dark * 0.86})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, PW, PH);
  }
}

function bulletSprite(ci, r) {
  const key = ci + ':' + r;
  if (sprites[key]) return sprites[key];
  const d = 2, R = Math.ceil(r * 2.2), c = document.createElement('canvas');
  c.width = c.height = R * 2 * d;
  const x = c.getContext('2d'); x.scale(d, d);
  const g = x.createRadialGradient(R, R, 0, R, R, R);
  const col = BCOL[ci % BCOL.length];
  g.addColorStop(0, col + 'aa'); g.addColorStop(1, col + '00');
  x.fillStyle = g; x.beginPath(); x.arc(R, R, R, 0, Math.PI * 2); x.fill();
  x.fillStyle = col; x.beginPath(); x.arc(R, R, r, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.arc(R, R, r * 0.6, 0, Math.PI * 2); x.fill();
  sprites[key] = { c, R };
  return sprites[key];
}

const stars = Array.from({ length: 90 }, () => ({ x: Math.random() * PW, y: Math.random() * PH, z: 0.3 + Math.random() * 0.9 }));
function drawBg(G, t) {
  const S = STAGES[G ? G.stage : 0];
  const g = ctx.createLinearGradient(0, 0, 0, PH);
  g.addColorStop(0, S.sky[0]); g.addColorStop(1, S.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, PW, PH);
  for (const s of stars) {
    const y = (s.y + t * 40 * s.z) % PH;
    ctx.globalAlpha = 0.35 + s.z * 0.5;
    ctx.fillStyle = s.z > 1 ? '#ffe9b0' : '#fff';
    ctx.fillRect(s.x, y, s.z * 1.8, s.z * 1.8);
  }
  ctx.globalAlpha = 1;
  // 흐르는 구름
  for (let i = 0; i < 3; i++) {
    const y = ((t * 22 + i * 260) % (PH + 200)) - 100, x = (i * 137) % PW;
    ctx.fillStyle = 'rgba(180,160,255,.05)';
    ctx.beginPath(); ctx.ellipse(x, y, 120, 40, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawStar(x, y, r, rot, col) {
  ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5 - Math.PI / 2, rr2 = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
  ctx.closePath(); ctx.fill();
}

function drawEnemy(e, t) {
  if (e.delay > 0) return;
  const look = e.look || e.kind;
  const col = e.flash > 0 ? '#fff' : e.col || ENEMIES[e.kind].col;
  ctx.save(); ctx.translate(e.x, e.y);
  if (e.blink > 0) ctx.globalAlpha = Math.max(0.15, 1 - e.blink / 0.4);
  const r = e.r;
  if (look === 'wisp') { // 반딧불
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.2); g.addColorStop(0, col); g.addColorStop(1, 'rgba(200,240,120,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2); ctx.fill();
  } else if (look === 'cloud') { // 비구름
    const s = r / 17;
    ctx.fillStyle = col;
    for (const [x, y, rr2] of [[-14, 2, 11], [0, -5, 14], [14, 2, 11], [0, 6, 11]]) { ctx.beginPath(); ctx.arc(x * s, y * s, rr2 * s, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#4a3d70'; ctx.beginPath(); ctx.arc(-5 * s, 0, 2.2 * s, 0, Math.PI * 2); ctx.arc(5 * s, 0, 2.2 * s, 0, Math.PI * 2); ctx.fill();
  } else if (look === 'bee') {
    ctx.fillStyle = 'rgba(255,255,255,.55)'; const fl = Math.sin(t * 40) * 0.3;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * r * 0.6, -r * 0.7, r * 0.55, r * 0.3, s * (0.6 + fl), 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.8, r, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(-r * 0.8, -r * 0.15, r * 1.6, r * 0.25); ctx.fillRect(-r * 0.7, r * 0.35, r * 1.4, r * 0.22);
  } else if (look === 'sprout') { // 해바라기
    ctx.rotate(t * 0.8);
    ctx.fillStyle = col;
    for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.ellipse(r * 0.85, 0, r * 0.45, r * 0.18, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#5a3a1a'; ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c45aff'; ctx.beginPath(); ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2); ctx.fill();
  } else if (look === 'bat') {
    const fl = Math.sin(t * 22 + e.x) * 0.5;
    ctx.fillStyle = col;
    for (const s of [-1, 1]) { ctx.save(); ctx.scale(s, 1); ctx.rotate(fl); ctx.beginPath(); ctx.moveTo(r * 0.3, 0); ctx.lineTo(r * 1.8, -r * 0.6); ctx.lineTo(r * 1.5, r * 0.1); ctx.lineTo(r * 1.1, -r * 0.1); ctx.lineTo(r * 0.8, r * 0.4); ctx.closePath(); ctx.fill(); ctx.restore(); }
    ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.3); ctx.lineTo(-r * 0.4, -r * 1.1); ctx.lineTo(-r * 0.1, -r * 0.5); ctx.moveTo(r * 0.6, -r * 0.3); ctx.lineTo(r * 0.4, -r * 1.1); ctx.lineTo(r * 0.1, -r * 0.5); ctx.fill();
    ctx.fillStyle = '#ff7b9a'; ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.05, r * 0.13, 0, Math.PI * 2); ctx.arc(r * 0.25, -r * 0.05, r * 0.13, 0, Math.PI * 2); ctx.fill();
  } else if (look === 'lantern') {
    ctx.fillStyle = '#3a2a4a'; ctx.fillRect(-r * 0.8, -r * 1.1, r * 1.6, r * 0.3); ctx.fillRect(-r * 0.8, r * 0.8, r * 1.6, r * 0.3);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.6); g.addColorStop(0, '#fff'); g.addColorStop(0.4, col); g.addColorStop(1, 'rgba(255,123,154,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a2a4a'; ctx.lineWidth = 2; ctx.strokeRect(-r * 0.7, -r * 0.8, r * 1.4, r * 1.6);
  } else if (look === 'jelly') {
    ctx.fillStyle = col + 'cc'; ctx.beginPath(); ctx.arc(0, 0, r, Math.PI, 0); ctx.quadraticCurveTo(r, r * 0.3, 0, r * 0.25); ctx.quadraticCurveTo(-r, r * 0.3, -r, 0); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * r * 0.35, r * 0.2); ctx.quadraticCurveTo(i * r * 0.35 + Math.sin(t * 5 + i) * 5, r * 0.9, i * r * 0.35, r * 1.5); ctx.stroke(); }
    ctx.fillStyle = '#2a1c40'; ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.3, r * 0.12, 0, Math.PI * 2); ctx.arc(r * 0.3, -r * 0.3, r * 0.12, 0, Math.PI * 2); ctx.fill();
  } else if (look === 'fish') {
    ctx.rotate(Math.atan2(e.vy, e.vx || 0.001));
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.1, r * 0.65, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-r * 0.9, 0); ctx.lineTo(-r * 1.7, -r * 0.6); ctx.lineTo(-r * 1.7, r * 0.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2a1c40'; ctx.beginPath(); ctx.arc(r * 0.55, -r * 0.15, r * 0.14, 0, Math.PI * 2); ctx.fill();
  } else if (look === 'mask') { // 여우 가면
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(-r, -r * 0.4); ctx.lineTo(-r * 0.8, -r * 1.3); ctx.lineTo(-r * 0.2, -r * 0.7); ctx.lineTo(r * 0.2, -r * 0.7); ctx.lineTo(r * 0.8, -r * 1.3); ctx.lineTo(r, -r * 0.4);
    ctx.quadraticCurveTo(r * 0.9, r * 0.6, 0, r * 1.1); ctx.quadraticCurveTo(-r * 0.9, r * 0.6, -r, -r * 0.4); ctx.fill();
    ctx.strokeStyle = '#e0588a'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.1); ctx.lineTo(-r * 0.2, -r * 0.2); ctx.moveTo(r * 0.6, -r * 0.1); ctx.lineTo(r * 0.2, -r * 0.2); ctx.stroke();
    ctx.fillStyle = '#e0588a'; ctx.beginPath(); ctx.arc(0, r * 0.5, r * 0.15, 0, Math.PI * 2); ctx.fill();
  } else if (look === 'meteor') {
    const a = Math.atan2(e.vy, e.vx);
    ctx.fillStyle = 'rgba(255,154,107,.3)'; ctx.beginPath(); ctx.moveTo(Math.cos(a + 1.57) * r, Math.sin(a + 1.57) * r); ctx.lineTo(-Math.cos(a) * r * 3.5, -Math.sin(a) * r * 3.5); ctx.lineTo(Math.cos(a - 1.57) * r, Math.sin(a - 1.57) * r); ctx.fill();
    ctx.rotate(t * 3); ctx.fillStyle = col;
    ctx.beginPath(); for (let i = 0; i < 7; i++) { const aa = i * Math.PI * 2 / 7, rr2 = r * (i % 2 ? 0.8 : 1); ctx.lineTo(Math.cos(aa) * rr2, Math.sin(aa) * rr2); } ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.25, r * 0.3, 0, Math.PI * 2); ctx.fill();
  } else if (look === 'orb') {
    ctx.rotate(t * 2);
    ctx.fillStyle = 'rgba(255,210,122,.25)'; ctx.beginPath(); ctx.arc(0, 0, e.r + 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, -e.r); ctx.lineTo(e.r * 0.8, 0); ctx.lineTo(0, e.r); ctx.lineTo(-e.r * 0.8, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.moveTo(0, -e.r * 0.6); ctx.lineTo(e.r * 0.3, 0); ctx.lineTo(0, -e.r * 0.1); ctx.closePath(); ctx.fill();
  } else {
    const flap = Math.sin(t * 18 + e.x) * 0.4;
    // 날개
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    for (const s of [-1, 1]) { ctx.save(); ctx.scale(s, 1); ctx.rotate(flap); ctx.beginPath(); ctx.ellipse(r * 0.9, -r * 0.3, r * 0.75, r * 0.4, -0.5, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    // 몸
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, r, Math.PI, 0); ctx.lineTo(r, r * 0.6);
    for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(r - (i + 0.5) * r / 2, r * (i % 2 ? 0.6 : 1.1), r - (i + 1) * r / 2, r * 0.6);
    ctx.closePath(); ctx.fill();
    // 귀
    ctx.beginPath(); ctx.moveTo(-r * 0.8, -r * 0.5); ctx.lineTo(-r * 0.55, -r * 1.35); ctx.lineTo(-r * 0.15, -r * 0.85); ctx.fill();
    ctx.beginPath(); ctx.moveTo(r * 0.8, -r * 0.5); ctx.lineTo(r * 0.55, -r * 1.35); ctx.lineTo(r * 0.15, -r * 0.85); ctx.fill();
    // 눈
    ctx.fillStyle = '#2a1c40';
    ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.1, r * 0.16, 0, Math.PI * 2); ctx.arc(r * 0.35, -r * 0.1, r * 0.16, 0, Math.PI * 2); ctx.fill();
    if (look === 'big') drawStar(0, -r * 1.15, r * 0.4, 0, '#ffd27a');
    else if (look === 'ice') { ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 2.5; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 9, -r * 1.2 + Math.sin(a) * 9); ctx.lineTo(-Math.cos(a) * 9, -r * 1.2 - Math.sin(a) * 9); ctx.stroke(); } }
    else if (look === 'galaxy') { ctx.strokeStyle = 'rgba(255,210,122,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.7, r * 0.5, t, 0, Math.PI * 2); ctx.stroke(); drawStar(0, -r * 1.15, r * 0.4, t * 2, '#ffd27a'); }
  }
  ctx.restore();
  if (ENEMIES[e.kind].hp >= 30 && e.hp < e.max) {
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(e.x - 18, e.y + e.r + 8, 36, 3);
    ctx.fillStyle = C.pink; ctx.fillRect(e.x - 18, e.y + e.r + 8, 36 * Math.max(0, e.hp / e.max), 3);
  }
}

function drawBoss(b, t) {
  // 마법진
  ctx.save(); ctx.translate(b.x, b.y);
  ctx.rotate(t * 0.8);
  ctx.strokeStyle = 'rgba(255,159,192,.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); for (let i = 0; i <= 5; i++) { const a = i * Math.PI * 4 / 5; ctx.lineTo(Math.cos(a) * 56, Math.sin(a) * 56); } ctx.stroke();
  ctx.restore();
  drawChibi(ctx, b.def.pal, b.x, b.y + 38, 92, { t, arms: b.pause > 0 ? 'down' : 'up', hurt: b.flash > 0 });
  // 분신·거울상 (진짜와 거의 같지만 살짝 흐림)
  if (b.decoys) for (const q of b.decoys) { ctx.globalAlpha = 0.78 + Math.sin(t * 7 + q.x) * 0.08; drawChibi(ctx, b.def.pal, q.x, q.y + 38, 92, { t: t + q.x, arms: 'up' }); ctx.globalAlpha = 1; }
  // 여우 구슬
  if (b.orbs) for (const o of b.orbs) {
    const g = ctx.createRadialGradient(o.x, o.y, 1, o.x, o.y, 13); g.addColorStop(0, '#fff'); g.addColorStop(0.45, '#c45aff'); g.addColorStop(1, 'rgba(196,90,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y, 13, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPlayer(G, t) {
  const p = G.p;
  if (p.dead > 0) return;
  if (p.inv > 0 && Math.floor(t * 16) % 2) ctx.globalAlpha = 0.4;
  ctx.fillStyle = 'rgba(255,159,192,.18)'; ctx.beginPath(); ctx.arc(p.x, p.y, 20, 0, Math.PI * 2); ctx.fill();
  drawChibi(ctx, G.hero.pal, p.x, p.y + 22, 46, { t, arms: 'front', lean: 0 });
  ctx.globalAlpha = 1;
  if (G.focus) {
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(p.x, p.y, GRAZE_R, 0, Math.PI * 2); ctx.stroke();
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(t * 3); ctx.strokeStyle = C.pink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 1.4); ctx.stroke(); ctx.restore();
  }
  // 맞는 점은 항상 살짝 보이게
  ctx.fillStyle = '#fff'; ctx.strokeStyle = C.accent; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(p.x, p.y, G.focus ? 3.5 : 2.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}

function drawShots(G, t) {
  for (const s of G.shots) {
    if (s.k === 'star') drawStar(s.x, s.y, 6, t * 10, 'rgba(255,190,220,.9)');
    else if (s.k === 'fire') {
      const a = Math.atan2(s.vy, s.vx);
      ctx.fillStyle = 'rgba(255,150,80,.5)'; ctx.beginPath(); ctx.ellipse(s.x - Math.cos(a) * 5, s.y - Math.sin(a) * 5, 9, 4, a, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,200,120,.75)'; ctx.beginPath(); ctx.arc(s.x, s.y, 3.5, 0, Math.PI * 2); ctx.fill();
    } else if (s.k === 'moon') {
      ctx.fillStyle = s.r > 6 ? '#d9ecff' : 'rgba(190,220,255,.85)';
      rr(ctx, s.x - (s.r > 6 ? 3 : 2), s.y - 10, s.r > 6 ? 6 : 4, 20, 2); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255,230,240,.85)'; rr(ctx, s.x - 2, s.y - 8, 4, 16, 2); ctx.fill();
    }
  }
}

function drawItems(G, t) {
  for (const it of G.items) {
    if (it.k === 'p' || it.k === 'P') {
      const big = it.k === 'P', w = big ? 16 : 11;
      ctx.fillStyle = '#ff6b8a'; rr(ctx, it.x - w / 2, it.y - w / 2, w, w, 3); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = `900 ${big ? 12 : 9}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('P', it.x, it.y + 1);
    } else if (it.k === 's') drawStar(it.x, it.y, 7, t * 3, '#8fc4f0');
    else drawStar(it.x, it.y, 4, 0, '#ffd27a');
  }
}

function drawFx(G) {
  for (const f of G.fx) {
    if (f.k === 'pop') {
      const k = f.t / 0.5;
      ctx.strokeStyle = f.col; ctx.globalAlpha = 1 - k; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r + k * 22, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (f.k === 'boom') {
      const k = f.t / 1.2, R = (f.small ? 60 : 160) * k;
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = f.small ? C.pink : C.gold; ctx.beginPath(); ctx.arc(f.x, f.y, R * 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}

function drawHud(G, t) {
  // 점수, 목숨, 폭탄, 파워
  label(ctx, G.score.toLocaleString(), 8, 16, { size: 16, align: 'left', color: '#fff', lw: 3 });
  let x = PW - 8;
  ctx.textAlign = 'right';
  label(ctx, '♥'.repeat(Math.min(G.lives, 8)) || '·', x, 15, { size: 15, align: 'right', color: C.pink, lw: 3 });
  label(ctx, '★'.repeat(G.bombs) || '·', x, 34, { size: 13, align: 'right', color: C.gold, lw: 3 });
  // 파워 막대
  const pw = G.power >= POWER_MAX ? 1 : (G.power + G.pp / P_PER_LEVEL) / POWER_MAX;
  ctx.fillStyle = 'rgba(0,0,0,.45)'; rr(ctx, 8, 28, 80, 7, 3); ctx.fill();
  ctx.fillStyle = G.power >= POWER_MAX ? C.gold : '#ff6b8a'; rr(ctx, 8, 28, 80 * pw, 7, 3); ctx.fill();
  label(ctx, G.power >= POWER_MAX ? 'MAX' : 'P' + G.power, 94, 32, { size: 10, align: 'left', color: '#fff', lw: 3 });
  // 아이템 모으는 선
  if (G.p.y < COLLECT_Y + 60 && G.p.dead <= 0) {
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(0, COLLECT_Y); ctx.lineTo(PW, COLLECT_Y); ctx.stroke(); ctx.setLineDash([]);
  }
  // 보스
  const b = G.boss;
  if (b && b.enter <= 0) {
    const ph = b.def.phases;
    ctx.fillStyle = 'rgba(0,0,0,.5)'; rr(ctx, 40, 46, PW - 80, 8, 4); ctx.fill();
    ctx.fillStyle = C.accent; rr(ctx, 40, 46, (PW - 80) * Math.max(0, b.hp / b.max), 8, 4); ctx.fill();
    for (let i = 0; i < ph.length; i++) drawStar(46 + i * 12, 64, 4.5, 0, i >= b.pi ? C.gold : 'rgba(255,255,255,.25)'); // 지금 단계까지 포함한 남은 단계
    label(ctx, b.def.name, PW / 2, 66, { size: 11, color: C.muted, lw: 3 });
    label(ctx, Math.ceil(Math.max(0, b.left)) + '', PW - 46, 66, { size: 12, align: 'right', color: b.left < 10 ? C.bad : '#fff', lw: 3 });
  }
  // 알림
  const bn = app.banner;
  if (bn) {
    bn.t += 1 / 60;
    const a = Math.min(1, bn.t * 4, (bn.dur - bn.t) * 3);
    if (bn.t > bn.dur) app.banner = null;
    else {
      ctx.globalAlpha = Math.max(0, a);
      const y = bn.small ? PH * 0.42 : PH * 0.38;
      label(ctx, bn.text, PW / 2, y, { size: bn.small ? 18 : 30, color: bn.color, lw: 5 });
      if (bn.sub) label(ctx, bn.sub, PW / 2, y + 30, { size: 15, color: C.muted, lw: 4 });
      ctx.globalAlpha = 1;
    }
  }
}

function render(t) {
  const { W, H } = cvs, L = app.L;
  cvs.begin();
  ctx.fillStyle = '#120d22'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(L.ox, L.oy); ctx.scale(L.s, L.s);
  ctx.beginPath(); ctx.rect(0, 0, PW, PH); ctx.clip();
  const G = app.G;
  drawBg(G, t);
  if (G) {
    drawItems(G, t);
    for (const e of G.enemies) drawEnemy(e, t);
    if (G.boss) drawBoss(G.boss, t);
    drawShots(G, t);
    drawPlayer(G, t);
    drawLasers(G, t);
    drawBullets(G);
    drawFx(G);
    drawOverlays(G, t);
    if (G.bombT > 0) {
      ctx.fillStyle = `rgba(255,210,122,${Math.min(0.25, G.bombT * 0.12)})`; ctx.fillRect(0, 0, PW, PH);
      ctx.save(); ctx.translate(G.p.x, G.p.y); ctx.rotate(t * 4);
      for (let i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3); drawStar(60 + (2.2 - G.bombT) * 90, 0, 14, t * 6, 'rgba(255,230,160,.8)'); }
      ctx.restore();
    }
    if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * 0.5})`; ctx.fillRect(0, 0, PW, PH); }
    drawHud(G, t);
  }
  ctx.restore();
  ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(L.ox - 0.5, L.oy - 0.5, L.fw + 1, L.fh + 1);
  if (G && L.ox > 200 && !isTouch()) {
    const x = L.ox + L.fw + 24;
    const lines = [['이동', '방향키 / WASD'], ['천천히', 'Shift'], ['폭탄', 'X'], ['일시정지', 'Esc']];
    label(ctx, G.hero.name + ' · ' + G.hero.shot, x, L.oy + 30, { size: 15, align: 'left', color: C.pink, stroke: false });
    label(ctx, G.rush ? `보스런 ${G.stage + 1}/${BOSSES.length}` : `${G.stage + 1}스테이지 ${STAGES[G.stage].name}`, x, L.oy + 54, { size: 13, align: 'left', color: C.muted, stroke: false, weight: 600 });
    lines.forEach(([a, b], i) => {
      label(ctx, a, x, L.oy + 96 + i * 24, { size: 13, align: 'left', color: C.muted, stroke: false, weight: 600 });
      label(ctx, b, x + 70, L.oy + 96 + i * 24, { size: 13, align: 'left', color: C.text, stroke: false, weight: 700 });
    });
    label(ctx, `스침 ${G.graze}`, x, L.oy + 210, { size: 13, align: 'left', color: C.muted, stroke: false, weight: 600 });
  }
}

const loopCtl = loop((dt, now) => {
  app.time = now;
  if (grazeT > 0) grazeT -= dt; if (itemT > 0) itemT -= dt; if (hitT > 0) hitT -= dt;
  if (flash > 0) flash -= dt * 1.5;
  if (app.mode === 'play' && app.G) {
    // 고정 간격으로 나눠서 진행 (빠른 탄 관통 방지)
    const n = Math.max(1, Math.ceil(dt / (1 / 120)));
    const inp = readInput();
    for (let i = 0; i < n; i++) {
      const ev = step(app.G, dt / n, i === 0 ? inp : Object.assign({}, inp, { bomb: false }));
      handle(ev);
      if (app.G.over || app.G.won) break;
    }
  }
  render(now);
});

window.syasiLeaveGuard = () => (app.mode === 'play' || app.mode === 'pause') ? '게임 중이에요. 나가면 이번 판은 사라져요. 나갈까요?' : '';
app.start = startGame;
titleScreen();
