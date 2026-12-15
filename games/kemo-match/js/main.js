// 케모미미 매치 배틀: 화면 흐름, 배치, 입력, 그리기
import { CHARS, ROSTER, START_UNLOCKED, STAGES, TYPE_NAME, TYPE_DESC, SPEC_DESC, COLORS, SUDDEN_AT } from './data.js';
import { createBattle, update, cast, canCast, suddenMul } from './battle.js';
import { N } from './board.js';
import { drawGem, drawChar, rr } from './draw.js';

const SAVE_KEY = 'kemo_match_save_v1';
const BEST_KEY = 'kemo_match_best';

const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const app = { mode: 'title', B: null, stage: 0, pick: null, time: 0, sel: null, drag: null, overT: 0, readyT: 0, idleT: 0, L: null };
window.__km = app; // 테스트용

// ───────────── 저장 ─────────────

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && Array.isArray(s.unlocked)) return s;
  } catch (e) {}
  return { unlocked: START_UNLOCKED.slice(), cleared: 0, pick: 'miya' };
}
let save = load();
function persist() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    const best = Number(localStorage.getItem(BEST_KEY)) || 0;
    if (save.cleared > best) localStorage.setItem(BEST_KEY, String(save.cleared));
  } catch (e) {}
}
app.pick = save.pick;

// ───────────── 캔버스 크기 ─────────────

let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  app.L = layout();
}
addEventListener('resize', resize);

function layout() {
  const land = W >= H * 1.05;
  if (land) {
    const hh = 104;
    const bs = Math.floor(Math.min(H - hh - 40, (W - 90) / 2, 560));
    const top = Math.max(16, (H - hh - bs) / 2) + hh;
    const gap = Math.max(30, Math.min(80, W * 0.04));
    const px = W / 2 - gap / 2 - bs, cx = W / 2 + gap / 2;
    const mk = (x) => ({ bx: x, by: top, bs, head: { x, y: top - hh + 4, w: bs, h: hh - 14 }, mini: false });
    return { land, sides: [mk(px), mk(cx)], timer: { x: W / 2, y: top + bs / 2 - 46 } };
  }
  const bottom = 10;
  const bs = Math.floor(Math.min(W - 16, H * 0.56, 560));
  const by = H - bs - bottom;
  const hh = 82;
  const pHead = { x: (W - bs) / 2, y: by - hh, w: bs, h: hh - 8 };
  const top0 = 46; // 위쪽 버튼 줄 (나가기, 일시정지)
  const topH = pHead.y - 10 - top0;
  const ms = Math.floor(Math.min(W * 0.42, topH - 10));
  const cBoard = { bx: W - ms - 10, by: top0 + Math.max(0, (topH - ms) / 2), bs: ms };
  return {
    land,
    sides: [
      { bx: (W - bs) / 2, by, bs, head: pHead, mini: false },
      { ...cBoard, head: { x: 10, y: cBoard.by, w: W - ms - 30, h: ms }, mini: true }
    ],
    timer: { x: W / 2, y: Math.max(26, top0 / 2 + 4) }
  };
}

// ───────────── 화면들 (DOM) ─────────────

function show(html, cls = '') {
  $('screen').hidden = false;
  $('screenBox').className = 'box ' + cls;
  $('screenBox').innerHTML = html;
  $('pauseBtn').hidden = true;
}
function hideScreen() { $('screen').hidden = true; }

let onAct = {};
$('screenBox').addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (el && onAct[el.dataset.act]) onAct[el.dataset.act](el);
});

function portraitCanvas(id, size, locked) {
  const c = document.createElement('canvas');
  const d = Math.min(2, devicePixelRatio || 1);
  c.width = c.height = size * d;
  c.style.width = c.style.height = size + 'px';
  const g = c.getContext('2d');
  g.scale(d, d);
  if (locked) g.filter = 'brightness(0) opacity(.35)';
  drawChar(g, CHARS[id], size / 2, size * 0.52, size * 0.78, { time: 0 });
  return c;
}
function fillPortraits() {
  document.querySelectorAll('[data-portrait]').forEach((el) => {
    el.appendChild(portraitCanvas(el.dataset.portrait, +el.dataset.size || 72, el.dataset.locked === '1'));
  });
}

function titleScreen() {
  app.mode = 'title';
  app.B = null;
  const html = `<div class="title">
    <div class="logos"><span data-portrait="miya" data-size="84"></span><span data-portrait="koko" data-size="84"></span><span data-portrait="toto" data-size="84"></span></div>
    <h1>케모미미 <em>매치 배틀</em></h1>
    <p class="lead">같은 블록 3개를 이어 터뜨려 상대를 공격하는 실시간 대전 퍼즐.<br>빠르게, 연쇄로, 특기를 살려서!</p>
    <div class="btns col">
      <button class="btn primary block" data-act="start">시작하기</button>
      <button class="btn block" data-act="help">규칙과 조작법</button>
    </div>
    <div class="progress">스테이지 ${save.cleared}/${STAGES.length} 클리어 · 캐릭터 ${save.unlocked.length}/${ROSTER.length}</div>
  </div>`;
  show(html, 'narrow');
  fillPortraits();
  onAct = { start: () => selectScreen(), help: () => helpScreen(titleScreen) };
}

function helpScreen(back) {
  show(`<div class="head"><h2>규칙과 조작법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
  <div class="help">
    <h3>이기는 법</h3>
    <ul><li>같은 블록을 3개 이상 한 줄로 이으면 터지고, 상대에게 공격 구슬이 날아가요.</li>
    <li>상대 체력을 0으로 만들면 승리. 턴이 없으니 빠를수록 유리해요.</li>
    <li>떨어지는 블록이 다시 맞아 터지면 연쇄! 연쇄가 길수록 피해가 커져요.</li>
    <li>90초가 지나면 서든데스: 10초마다 피해가 커져요.</li></ul>
    <h3>특수 블록</h3>
    <ul><li>4개 한 줄 → <b>줄 지우기</b> 블록 (터지면 한 줄 전체)</li>
    <li>L자, T자 → <b>폭탄</b> 블록 (터지면 주변 3×3)</li>
    <li>5개 한 줄 → <b>별</b> 블록 (아무 블록과 바꾸면 그 색 전부)</li>
    <li>회색 <b>방해 블록</b>은 바로 옆에서 매치가 터져야 깨져요.</li></ul>
    <h3>캐릭터</h3>
    <ul><li><b>특화</b>: 3개, 4개, 5개 매치 중 하나에 강해요.</li>
    <li><b>타입</b>: 공격형은 피해가 크고, 방어형은 보호막, 회복형은 회복, 방해형은 상대에게 방해 블록을 보내요.</li>
    <li><b>자기 색</b> 블록을 터뜨리면 효과가 더 커요.</li>
    <li>블록을 터뜨려 게이지를 채우면 <b>필살기</b>!</li></ul>
    <h3>조작</h3>
    <ul><li>블록을 옆으로 밀거나(드래그), 두 칸을 차례로 눌러서 바꿔요.</li>
    <li>필살기: 게이지 버튼을 누르거나 <kbd>Space</kbd>. 일시정지: <kbd>Esc</kbd></li></ul>
  </div>
  <div class="btns" style="margin-top:14px"><button class="btn block" data-act="back">돌아가기</button></div>`);
  onAct = { back: () => back() };
}

function charInfo(id) {
  const c = CHARS[id];
  const col = COLORS[c.color];
  return `<div class="cinfo">
    <div class="cinfo-top"><span data-portrait="${id}" data-size="96"></span>
      <div><b class="cname">${c.name}</b><div class="ctitle">${esc(c.title)}</div>
      <div class="tags"><span class="tag t-${c.type}">${TYPE_NAME[c.type]}</span><span class="tag">${c.spec}개 특화</span><span class="tag" style="color:${col.fill}">${col.name}</span></div></div></div>
    <ul class="stats">
      <li><span>체력</span><b>${c.hp}</b></li>
      <li><span>타입</span><b>${TYPE_DESC[c.type]}</b></li>
      <li><span>특화</span><b>${SPEC_DESC[c.spec]}</b></li>
      <li><span>필살기</span><b>${esc(c.skillName)}: ${esc(c.skillDesc)}</b></li>
    </ul></div>`;
}

function unlockHint(id) {
  const k = STAGES.findIndex((s) => s.opp === id);
  return k >= 0 ? `스테이지 ${k + 1}에서 이기면` : '';
}

function selectScreen() {
  app.mode = 'select';
  if (!save.unlocked.includes(app.pick)) app.pick = save.unlocked[0];
  const cards = ROSTER.map((id) => {
    const open = save.unlocked.includes(id);
    return `<button class="ccard${id === app.pick ? ' on' : ''}${open ? '' : ' locked'}" data-act="pick" data-k="${id}" ${open ? '' : 'disabled'}>
      <span data-portrait="${id}" data-size="64" data-locked="${open ? 0 : 1}"></span>
      <b>${open ? CHARS[id].name : '???'}</b><small>${open ? TYPE_NAME[CHARS[id].type] + ' · ' + CHARS[id].spec + '개' : unlockHint(id)}</small></button>`;
  }).join('');
  show(`<div class="head"><h2>캐릭터 선택</h2><button class="x" data-act="back" aria-label="뒤로">✕</button></div>
    <div class="cgrid">${cards}</div>
    ${charInfo(app.pick)}
    <div class="btns" style="margin-top:14px"><button class="btn primary block" data-act="go">${CHARS[app.pick].name}(으)로 출발</button></div>`);
  fillPortraits();
  onAct = {
    back: () => titleScreen(),
    pick: (el) => { app.pick = el.dataset.k; save.pick = app.pick; persist(); selectScreen(); },
    go: () => stageScreen()
  };
}

function stageScreen() {
  app.mode = 'stages';
  const rows = STAGES.map((st, i) => {
    const open = i <= save.cleared;
    const done = i < save.cleared;
    const o = CHARS[st.opp];
    return `<button class="srow${done ? ' done' : ''}" data-act="play" data-k="${i}" ${open ? '' : 'disabled'}>
      <span class="snum">${i + 1}</span>
      <span data-portrait="${st.opp}" data-size="44" data-locked="${open ? 0 : 1}"></span>
      <span class="smid"><b>${open ? o.name : '???'}${o.boss && open ? ' <em>보스</em>' : ''}</b><small>${open ? TYPE_NAME[o.type] + ' · ' + o.spec + '개 특화 · 컴퓨터 실력 ' + st.ai : '앞 스테이지를 깨면 열려요'}</small></span>
      <span class="sstate">${done ? '클리어' : open ? '도전' : ''}</span></button>`;
  }).join('');
  show(`<div class="head"><h2>스테이지</h2><button class="x" data-act="back" aria-label="뒤로">✕</button></div>
    <div class="me-line"><span data-portrait="${app.pick}" data-size="40"></span><span>${CHARS[app.pick].name} · ${TYPE_NAME[CHARS[app.pick].type]} · ${CHARS[app.pick].spec}개 특화</span><button class="btn small" data-act="change">캐릭터 바꾸기</button></div>
    <div class="slist">${rows}</div>`);
  fillPortraits();
  onAct = {
    back: () => titleScreen(),
    change: () => selectScreen(),
    play: (el) => startBattle(+el.dataset.k)
  };
}

app.startBattle = (i) => startBattle(i);
function startBattle(i) {
  app.stage = i;
  const st = STAGES[i];
  app.B = createBattle(app.pick, st.opp, st.ai);
  app.wasReady = false;
  app.mode = 'battle';
  app.readyT = 2.4;
  app.overT = 0;
  app.sel = null; app.drag = null; app.idleT = 0;
  hideScreen();
  $('pauseBtn').hidden = false;
}

function pauseScreen() {
  if (app.mode !== 'battle') return;
  app.mode = 'pause';
  show(`<div class="head"><h2>잠깐 멈춤</h2></div>
    <div class="btns col">
      <button class="btn primary block" data-act="resume">계속하기</button>
      <button class="btn block" data-act="help">규칙과 조작법</button>
      <button class="btn block" data-act="retry">처음부터 다시</button>
      <button class="btn block danger" data-act="quit">포기하고 스테이지 목록으로</button>
    </div>`, 'narrow');
  onAct = {
    resume: () => { app.mode = 'battle'; hideScreen(); $('pauseBtn').hidden = false; },
    help: () => helpScreen(() => { app.mode = 'battle'; pauseScreen(); }),
    retry: () => startBattle(app.stage),
    quit: () => stageScreen()
  };
}

function resultScreen() {
  const B = app.B, win = B.winner === 0;
  const st = STAGES[app.stage];
  let unlockMsg = '';
  if (win) {
    if (app.stage + 1 > save.cleared) save.cleared = app.stage + 1;
    if (!save.unlocked.includes(st.opp)) { save.unlocked.push(st.opp); unlockMsg = `${CHARS[st.opp].name}을(를) 고를 수 있게 됐어요!`; }
    persist();
  }
  const me = B.sides[0];
  const last = app.stage === STAGES.length - 1;
  app.mode = 'result';
  show(`<div class="title">
    <div class="logos"><span data-portrait="${app.pick}" data-size="110"></span></div>
    <h1>${win ? (last ? '모든 스테이지 클리어!' : '승리!') : '패배…'}</h1>
    <p class="lead">${win ? `스테이지 ${app.stage + 1} · ${CHARS[st.opp].name}에게 이겼어요.` : `${CHARS[st.opp].name}에게 졌어요. 다시 도전!`}</p>
    ${unlockMsg ? `<div class="unlock">🎉 ${unlockMsg}</div>` : ''}
    <div class="rstats"><span><b>${Math.round(B.t)}초</b>걸린 시간</span><span><b>${me.maxChain}</b>최대 연쇄</span><span><b>${Math.round(me.best)}</b>가장 큰 한 방</span></div>
    <div class="btns col">
      ${win && !last ? '<button class="btn primary block" data-act="next">다음 스테이지</button>' : ''}
      <button class="btn ${win && !last ? '' : 'primary '}block" data-act="retry">${win ? '한 번 더' : '다시 도전'}</button>
      <button class="btn block" data-act="list">스테이지 목록</button>
    </div></div>`, 'narrow');
  fillPortraits();
  onAct = {
    next: () => startBattle(app.stage + 1),
    retry: () => startBattle(app.stage),
    list: () => stageScreen()
  };
}

$('pauseBtn').addEventListener('click', pauseScreen);
addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    if (app.mode === 'battle') pauseScreen();
    else if (app.mode === 'pause') onAct.resume();
  }
  if (e.code === 'Space' && app.mode === 'battle') {
    e.preventDefault();
    if (app.readyT <= 0) cast(app.B, 0);
  }
});
addEventListener('blur', () => { if (app.mode === 'battle' && app.readyT <= 0) pauseScreen(); });

window.syasiLeaveGuard = () => (app.mode === 'battle' || app.mode === 'pause') ? '대전 중이에요. 나가면 이번 판은 사라져요. 나갈까요?' : '';

// ───────────── 입력 (보드) ─────────────

function cellAt(x, y) {
  const s = app.L.sides[0];
  const k = s.bs / N;
  const c = Math.floor((x - s.bx) / k), r = Math.floor((y - s.by) / k);
  if (c < 0 || r < 0 || c >= N || r >= N) return null;
  return [c, r];
}

function skillRect() {
  const h = app.L.sides[0].head;
  return app.L.land ? { x: h.x + h.w - 150, y: h.y + h.h - 34, w: 150, h: 30 } : { x: h.x + h.w - 124, y: h.y + 2, w: 124, h: 32 };
}

cv.addEventListener('pointerdown', (e) => {
  if (app.mode !== 'battle' || app.readyT > 0 || !app.B || app.B.over) return;
  const sr = skillRect();
  if (e.clientX >= sr.x && e.clientX <= sr.x + sr.w && e.clientY >= sr.y - 6 && e.clientY <= sr.y + sr.h + 6) { cast(app.B, 0); return; }
  const cell = cellAt(e.clientX, e.clientY);
  if (!cell) { app.sel = null; return; }
  app.drag = { c: cell[0], r: cell[1], x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
});
cv.addEventListener('pointermove', (e) => {
  const d = app.drag;
  if (!d || d.id !== e.pointerId || d.moved || !app.B) return;
  const dx = e.clientX - d.x, dy = e.clientY - d.y;
  const th = app.L.sides[0].bs / N * 0.32;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < th) return;
  d.moved = true;
  const [c2, r2] = Math.abs(dx) > Math.abs(dy) ? [d.c + Math.sign(dx), d.r] : [d.c, d.r + Math.sign(dy)];
  if (app.B.sides[0].board.trySwap(d.c, d.r, c2, r2)) app.idleT = 0;
  app.sel = null;
});
const endDrag = (e) => {
  const d = app.drag;
  if (!d || d.id !== e.pointerId) return;
  app.drag = null;
  if (d.moved || !app.B) return;
  const b = app.B.sides[0].board;
  if (app.sel && Math.abs(app.sel[0] - d.c) + Math.abs(app.sel[1] - d.r) === 1) {
    if (b.trySwap(app.sel[0], app.sel[1], d.c, d.r)) app.idleT = 0;
    app.sel = null;
  } else app.sel = (app.sel && app.sel[0] === d.c && app.sel[1] === d.r) ? null : [d.c, d.r];
};
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);
cv.addEventListener('contextmenu', (e) => e.preventDefault());

// ───────────── 그리기 ─────────────

function drawBoard(si, t) {
  const B = app.B, S = B.sides[si], L = app.L.sides[si], b = S.board;
  const k = L.bs / N;
  ctx.save();
  ctx.fillStyle = 'rgba(14,10,26,.72)';
  rr(ctx, L.bx - 6, L.by - 6, L.bs + 12, L.bs + 12, 12); ctx.fill();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    ctx.fillStyle = (r + c) % 2 ? 'rgba(255,255,255,.045)' : 'rgba(255,255,255,.085)';
    ctx.fillRect(L.bx + c * k, L.by + r * k, k, k);
  }
  ctx.beginPath(); ctx.rect(L.bx, L.by, L.bs, L.bs); ctx.clip();
  // 힌트
  if (si === 0 && app.hint) {
    const h = app.hint, a = 0.25 + 0.2 * Math.sin(t * 6);
    ctx.fillStyle = `rgba(255,230,140,${a})`;
    ctx.fillRect(L.bx + h.c * k, L.by + h.r * k, k, k);
    ctx.fillRect(L.bx + h.c2 * k, L.by + h.r2 * k, k, k);
  }
  if (si === 0 && app.sel) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    rr(ctx, L.bx + app.sel[0] * k + 2, L.by + app.sel[1] * k + 2, k - 4, k - 4, 8); ctx.stroke();
  }
  for (const g of b.g) {
    if (!g) continue;
    const [gc, gr] = b.pos(g);
    if (gr < -1) continue;
    drawGem(ctx, g, L.bx + (gc + 0.5) * k, L.by + (gr + 0.5) * k, k, t);
  }
  // 특수 블록 터짐 효과
  ctx.restore();
  if (si === 0 && canCast(S) && !B.over) {
    ctx.save();
    const a = 0.55 + 0.45 * Math.sin(t * 7);
    ctx.strokeStyle = `rgba(255,210,122,${a})`; ctx.lineWidth = 4;
    ctx.shadowColor = '#ffd27a'; ctx.shadowBlur = 18;
    rr(ctx, L.bx - 6, L.by - 6, L.bs + 12, L.bs + 12, 12); ctx.stroke();
    ctx.restore();
  }
  if (b.frozen > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(150,210,255,${0.28 + 0.06 * Math.sin(t * 5)})`;
    rr(ctx, L.bx - 6, L.by - 6, L.bs + 12, L.bs + 12, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(200,235,255,.8)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#eaf6ff';
    ctx.font = `700 ${Math.max(14, L.bs * 0.07)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('꽁꽁! ' + b.frozen.toFixed(1), L.bx + L.bs / 2, L.by + L.bs / 2);
    ctx.restore();
  }
}

const FONT = '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

function portraitPos(si) {
  const h = app.L.sides[si].head;
  const ps = app.L.sides[si].mini ? Math.min(h.h * 0.62, 84) : h.h;
  return { x: h.x + ps / 2, y: h.y + ps / 2, s: ps };
}

function drawHead(si, t) {
  const B = app.B, S = B.sides[si], L = app.L.sides[si], h = L.head;
  const P = portraitPos(si);
  // 초상화 상자
  ctx.save();
  ctx.fillStyle = 'rgba(14,10,26,.72)';
  rr(ctx, P.x - P.s / 2, P.y - P.s / 2, P.s, P.s, 12); ctx.fill();
  ctx.beginPath(); rr(ctx, P.x - P.s / 2, P.y - P.s / 2, P.s, P.s, 12); ctx.clip();
  drawChar(ctx, S.ch, P.x, P.y + P.s * 0.08, P.s * 0.82, {
    time: t + si, hurt: S.hurtT > 0, flip: si === 1,
    win: B.over && B.winner === si, lose: B.over && B.winner !== si
  });
  if (S.healT > 0) { ctx.fillStyle = `rgba(120,255,160,${S.healT})`; ctx.fillRect(P.x - P.s / 2, P.y - P.s / 2, P.s, P.s); }
  if (S.hurtT > 0) { ctx.fillStyle = `rgba(255,60,60,${S.hurtT * 0.8})`; ctx.fillRect(P.x - P.s / 2, P.y - P.s / 2, P.s, P.s); }
  ctx.restore();
  if (canCast(S) && !B.over) {
    ctx.save();
    ctx.strokeStyle = `rgba(255,210,122,${0.6 + 0.4 * Math.sin(t * 7)})`; ctx.lineWidth = 3;
    ctx.shadowColor = '#ffd27a'; ctx.shadowBlur = 14;
    rr(ctx, P.x - P.s / 2, P.y - P.s / 2, P.s, P.s, 12); ctx.stroke();
    ctx.restore();
  }

  // 이름, 체력, 게이지
  let x, y, w;
  if (L.mini) { x = h.x; y = P.y + P.s / 2 + 8; w = h.w; }
  else { x = h.x + P.s + 12; y = h.y + 2; w = h.w - P.s - 12; }
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#fff';
  ctx.font = `700 ${L.mini ? 14 : 16}px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(S.ch.name, x, y);
  ctx.fillStyle = '#b9aed6';
  ctx.font = `500 12px ${FONT}`;
  ctx.fillText(TYPE_NAME[S.ch.type] + ' · ' + S.ch.spec + '개 특화' + (S.cpu ? ' · CPU' : ''), x, y + (L.mini ? 18 : 21));
  // 체력바
  const hy = y + (L.mini ? 36 : 42), hbh = L.mini ? 10 : 14;
  ctx.fillStyle = 'rgba(255,255,255,.1)';
  rr(ctx, x, hy, w, hbh, hbh / 2); ctx.fill();
  const hpk = Math.max(0, S.hp / S.maxhp);
  ctx.fillStyle = hpk < 0.3 ? '#ff5c6c' : '#5fd17a';
  if (hpk > 0) { rr(ctx, x, hy, Math.max(hbh, w * hpk), hbh, hbh / 2); ctx.fill(); }
  if (S.shield > 0) {
    ctx.fillStyle = 'rgba(110,190,255,.85)';
    rr(ctx, x, hy + hbh - 4, Math.min(w, w * S.shield / S.maxhp * 2), 4, 2); ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = `700 ${L.mini ? 10 : 11}px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(Math.ceil(S.hp) + (S.shield > 0 ? ' +' + Math.round(S.shield) : ''), x + w - 6, hy + (hbh - 11) / 2 + 1);
  // 게이지 / 필살기 버튼
  const gk = S.gauge / S.gaugeMax;
  if (si === 0) {
    const r = skillRect();
    const ready = canCast(S);
    if (ready) {
      // 준비됨: 금색으로 빛나고 살짝 커졌다 작아졌다
      const pu = 1 + 0.06 * Math.sin(t * 7);
      const cx = r.x + r.w / 2, cy = r.y + r.h / 2, bw = r.w * pu, bh = r.h * pu;
      ctx.save();
      ctx.shadowColor = '#ffd27a'; ctx.shadowBlur = 16 + 8 * Math.sin(t * 7);
      ctx.fillStyle = '#ffd27a';
      rr(ctx, cx - bw / 2, cy - bh / 2, bw, bh, bh / 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      rr(ctx, cx - bw / 2, cy - bh / 2, bw, bh, bh / 2); ctx.stroke();
      ctx.fillStyle = '#3a1a08';
      ctx.font = `800 13px ${FONT}`;
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.1)';
      rr(ctx, r.x, r.y, r.w, r.h, r.h / 2); ctx.fill();
      if (gk > 0) { ctx.fillStyle = 'rgba(255,170,200,.55)'; rr(ctx, r.x, r.y, Math.max(r.h, r.w * gk), r.h, r.h / 2); ctx.fill(); }
      ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1;
      rr(ctx, r.x, r.y, r.w, r.h, r.h / 2); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = `700 12px ${FONT}`;
    }
    ctx.textAlign = 'center';
    ctx.fillText(ready ? '★ ' + S.ch.skillName + ' 쓰기' : '필살기 ' + Math.floor(gk * 100) + '%', r.x + r.w / 2, r.y + (r.h - 12) / 2 + 1);
    if (!L.mini && app.L.land) {
      ctx.fillStyle = '#b9aed6'; ctx.font = `500 11px ${FONT}`; ctx.textAlign = 'left';
      ctx.fillStyle = ready ? '#ffd27a' : '#b9aed6';
      ctx.fillText(ready ? '사용 가능! Space 또는 버튼' : S.ch.skillDesc, x, r.y + 9);
    }
  } else {
    const gy = hy + hbh + 6;
    ctx.fillStyle = 'rgba(255,255,255,.1)'; rr(ctx, x, gy, w, 6, 3); ctx.fill();
    ctx.fillStyle = canCast(S) ? '#ffd27a' : 'rgba(255,170,200,.7)'; rr(ctx, x, gy, Math.max(6, w * gk), 6, 3); ctx.fill();
  }
  ctx.textBaseline = 'alphabetic';
}

function cellScreen(si, cx, cy) {
  const L = app.L.sides[si];
  const k = L.bs / N;
  return [L.bx + cx * k, L.by + cy * k];
}

function drawShots() {
  for (const sh of app.B.shots) {
    if (sh.t < 0) continue;
    const k = Math.min(1, sh.t / sh.dur);
    const [x0, y0] = cellScreen(sh.from, sh.cx, sh.cy);
    const P = portraitPos(sh.to);
    const e = k * k * (3 - 2 * k);
    const x = x0 + (P.x - x0) * e, y = y0 + (P.y - y0) * e - Math.sin(k * Math.PI) * 60;
    const col = sh.color >= 0 ? COLORS[sh.color] : COLORS[4];
    const r = Math.min(18, 6 + Math.sqrt(sh.dmg || 4) * 1.6) + (sh.junk ? 3 : 0);
    ctx.fillStyle = col.light;
    ctx.globalAlpha = 0.35;
    ctx.beginPath(); ctx.arc(x, y, r * 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = sh.junk && !sh.dmg ? '#8a8f99' : col.fill;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, Math.PI * 2); ctx.fill();
  }
}

function drawTexts() {
  for (const tx of app.B.texts) {
    const k = tx.t / tx.life;
    ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
    ctx.textAlign = 'center';
    if (tx.banner) {
      ctx.font = `800 ${Math.min(30, W * 0.06)}px ${FONT}`;
      ctx.fillStyle = 'rgba(0,0,0,.5)';
      ctx.fillRect(0, H / 2 - 34, W, 56);
      ctx.fillStyle = '#ffd27a';
      ctx.fillText(tx.text, W / 2, H / 2 + 4);
    } else {
      let x, y;
      if (tx.portrait) { const P = portraitPos(tx.side); x = P.x; y = P.y - P.s * 0.2 - k * 24; }
      else { [x, y] = cellScreen(tx.side, tx.x, tx.y); y -= k * 30; }
      const mini = app.L.sides[tx.side].mini;
      const fs = (tx.big ? 26 : 18) * (mini ? 0.75 : 1);
      ctx.font = `800 ${fs}px ${FONT}`;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,10,30,.85)';
      ctx.strokeText(tx.text, x, y);
      ctx.fillStyle = tx.color || (tx.text[0] === '-' ? '#ff8a8a' : '#fff');
      ctx.fillText(tx.text, x, y);
    }
    ctx.globalAlpha = 1;
  }
}

function drawTimer() {
  const B = app.B, T = app.L.timer;
  const left = Math.max(0, SUDDEN_AT - B.t);
  ctx.textAlign = 'center';
  ctx.font = `800 ${app.L.land ? 22 : 16}px ${FONT}`;
  if (left > 0) {
    ctx.fillStyle = left < 10 ? '#ffd27a' : '#e9e3ff';
    ctx.fillText(Math.ceil(left) + '', T.x, T.y);
    if (app.L.land) { ctx.font = `500 11px ${FONT}`; ctx.fillStyle = '#b9aed6'; ctx.fillText('서든데스까지', T.x, T.y + 16); }
  } else {
    ctx.fillStyle = '#ff8a8a';
    ctx.fillText('×' + suddenMul(B).toFixed(2), T.x, T.y);
    ctx.font = `600 11px ${FONT}`;
    ctx.fillText('서든데스', T.x, T.y + 16);
  }
  if (app.L.land) {
    ctx.font = `900 28px ${FONT}`; ctx.fillStyle = 'rgba(255,255,255,.2)';
    ctx.fillText('VS', W / 2, app.L.sides[0].by + app.L.sides[0].bs / 2);
  }
}

function drawReady() {
  const n = Math.ceil(app.readyT - 0.6);
  const txt = n > 0 ? String(n) : '시작!';
  ctx.fillStyle = 'rgba(10,6,20,.35)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = `900 ${Math.min(90, W * 0.18)}px ${FONT}`;
  ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(20,10,30,.9)';
  const L = app.L.sides[0];
  const y = L.by + L.bs / 2 + 30;
  ctx.strokeText(txt, L.bx + L.bs / 2, y);
  ctx.fillStyle = n > 0 ? '#fff' : '#ffd27a';
  ctx.fillText(txt, L.bx + L.bs / 2, y);
}

function drawBg(t) {
  ctx.fillStyle = '#1c1530';
  ctx.fillRect(0, 0, W, H);
  // 흐릿한 발바닥 무늬
  ctx.fillStyle = 'rgba(255,255,255,.035)';
  for (let i = 0; i < 18; i++) {
    const x = ((i * 137) % W + t * 6 * (i % 3 + 1)) % (W + 60) - 30;
    const y = (i * 97) % H;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x - 9 + k * 9, y - 12, 4, 0, Math.PI * 2); ctx.fill(); }
  }
}

// ───────────── 루프 ─────────────

let lastT = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  app.time += dt;
  const B = app.B;
  if (B && app.mode === 'battle') {
    if (app.readyT > 0) app.readyT -= dt;
    else {
      update(B, dt);
      const rd = canCast(B.sides[0]);
      if (rd && !app.wasReady && !B.over) {
        B.texts.push({ side: 0, text: '★ 필살기 준비! ★', x: 3.5, y: 3.5, t: 0, life: 1.4, big: true, color: '#ffd27a' });
      }
      app.wasReady = rd;
      // 힌트: 4초 동안 아무것도 안 하면
      app.idleT += dt;
      if (app.idleT > 4 && !B.sides[0].board.busy()) {
        if (!app.hint) { const m = B.sides[0].board.findMoves(); app.hint = m[0] || null; }
      } else if (app.idleT <= 4) app.hint = null;
      if (B.over) {
        app.overT += dt;
        if (app.overT > 1.6) resultScreen();
      }
    }
  }

  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawBg(app.time);
  if (B) {
    ctx.save();
    if (B.shake > 0) ctx.translate((Math.random() - 0.5) * 14 * B.shake, (Math.random() - 0.5) * 14 * B.shake);
    for (const si of [1, 0]) { drawBoard(si, app.time); drawHead(si, app.time); }
    drawTimer();
    drawShots();
    drawTexts();
    ctx.restore();
    if (app.mode === 'battle' && app.readyT > 0) drawReady();
  }
  requestAnimationFrame(frame);
}

resize();
titleScreen();
requestAnimationFrame(frame);
