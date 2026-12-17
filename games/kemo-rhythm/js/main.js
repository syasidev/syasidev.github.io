// 케모미미 리듬 파티: 화면, 입력, 판정, 그리기, 저장
import { SONGS, DIFFS, LANES, LANE_COLORS, KEYS, KEY_NAMES, JUDGE, MISS, rankOf } from './data.js';
import { buildSong, buildChart } from './song.js';
import { makePlayer, setVolume, tick } from './audio.js';
import { drawChibi, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, canvas, paint, load, save, loop, label, C, FONT, isTouch } from '../../../assets/kemo/ui.js';
import { sfx, ctx as audioCtx } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_rhythm_save_v1', BEST_KEY = 'kemo_rhythm_best';
const $ = (id) => document.getElementById(id);
const app = { mode: 'title', R: null, sel: 0, save: Object.assign({ best: {}, speed: 5, offset: 0, vol: 0.8, tick: false }, load(SAVE_KEY, {})) };
window.__rh = app;
const cache = {};
function songData(i) { return cache[i] || (cache[i] = buildSong(SONGS[i])); }

const cvs = canvas('cv');
const ctx = cvs.ctx;

// ───────────── 저장 ─────────────
function persist() {
  save(SAVE_KEY, app.save);
  save(BEST_KEY, Object.values(app.save.best).reduce((a, b) => a + b.s, 0));
}
const bestOf = (i, d) => app.save.best[SONGS[i].id + ':' + d];

// ───────────── 창 ─────────────
function titleScreen() {
  app.mode = 'title'; $('pauseBtn').hidden = true;
  const ranks = Object.values(app.save.best);
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">케모미미</div>
    <h1>리듬 <em>파티</em></h1>
    <p class="lead">위에서 내려오는 노트가 선에 닿을 때 맞춰 눌러요.<br>음악은 모두 즉석에서 만들어 연주해요. 소리를 켜 주세요!</p>
    <div class="stats"><div><b>${SONGS.length}</b><span>곡</span></div><div><b>${ranks.filter((r) => r.r === 'S').length}</b><span>S 랭크</span></div><div><b>${ranks.filter((r) => r.fc).length}</b><span>풀 콤보</span></div></div>
    <div class="btns col">
      <button class="btn primary block" data-act="select">곡 고르기</button>
      <button class="btn block" data-act="settings">설정</button>
      <button class="btn block" data-act="help">하는 방법</button>
    </div>
  </div>`, 'narrow');
  paint($('pv'), 300, 100, (x) => SONGS.forEach((S, i) => drawChibi(x, S.singer, 30 + i * 48, 96, 76, { t: i, arms: i % 2 ? 'up' : 'front', happy: true })));
  bind({ select: selectScreen, settings: () => settingsScreen(titleScreen), help: () => helpScreen(titleScreen) });
}

function selectScreen() {
  app.mode = 'select'; $('pauseBtn').hidden = true;
  show(`<div class="head"><h2>곡 고르기</h2><button class="x" data-act="back" aria-label="뒤로">✕</button></div>
    <ul class="list">${SONGS.map((S, i) => {
      const sd = songData(i), len = Math.round(sd.total);
      return `<li style="flex-wrap:wrap"><canvas class="sg" data-i="${i}"></canvas><div class="grow"><b>${S.name}</b><span class="sub">노래 ${S.by} · BPM ${S.bpm} · ${Math.floor(len / 60)}:${String(len % 60).padStart(2, '0')}</span></div>
        <div class="diffs">${DIFFS.map((D) => { const b = bestOf(i, D.id); return `<button class="dbtn" data-act="go" data-i="${i}" data-d="${D.id}" style="--dc:${D.color}"><span>${D.name}</span><b>Lv.${S.lv[D.id]}</b><em>${b ? b.r + (b.fc ? ' FC' : '') : '-'}</em></button>`; }).join('')}</div></li>`;
    }).join('')}</ul>`, 'narrow');
  document.querySelectorAll('canvas.sg').forEach((c) => { const S = SONGS[+c.dataset.i]; paint(c, 44, 48, (x) => { x.fillStyle = S.color + '33'; x.beginPath(); x.arc(22, 26, 21, 0, Math.PI * 2); x.fill(); drawChibi(x, S.singer, 22, 46, 44, { t: 1, arms: 'up', happy: true }); }); });
  bind({ back: titleScreen, go: (b) => startSong(+b.dataset.i, +b.dataset.d) });
}

function settingsScreen(back) {
  const sv = app.save;
  show(`<div class="head"><h2>설정</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <ul class="list">
      <li><div class="grow"><b>노트 속도</b><span class="sub">빠를수록 노트 사이가 넓어져요</span></div><button class="btn small" data-act="spd" data-v="-1">−</button><b style="min-width:30px;text-align:center">${sv.speed}</b><button class="btn small" data-act="spd" data-v="1">+</button></li>
      <li><div class="grow"><b>박자 맞추기</b><span class="sub">늘 늦게 맞는 것 같으면 +, 빠르면 −</span></div><button class="btn small" data-act="off" data-v="-10">−</button><b style="min-width:58px;text-align:center">${sv.offset > 0 ? '+' : ''}${sv.offset}ms</b><button class="btn small" data-act="off" data-v="10">+</button></li>
      <li><div class="grow"><b>음악 크기</b></div><button class="btn small" data-act="vol" data-v="-0.1">−</button><b style="min-width:40px;text-align:center">${Math.round(sv.vol * 10)}</b><button class="btn small" data-act="vol" data-v="0.1">+</button></li>
      <li><div class="grow"><b>누르는 소리</b><span class="sub">누를 때 작게 '틱'</span></div><button class="btn small ${sv.tick ? 'primary' : ''}" data-act="tick">${sv.tick ? '켬' : '끔'}</button></li>
    </ul>
    <button class="btn primary block" data-act="back" style="margin-top:14px">확인</button>`, 'narrow');
  const ch = (f) => () => { f(); persist(); settingsScreen(back); };
  bind({
    back,
    spd: (b) => ch(() => { sv.speed = Math.max(1, Math.min(10, sv.speed + +b.dataset.v)); })(),
    off: (b) => ch(() => { sv.offset = Math.max(-200, Math.min(200, sv.offset + +b.dataset.v)); })(),
    vol: (b) => ch(() => { sv.vol = Math.round(Math.max(0, Math.min(1, sv.vol + +b.dataset.v)) * 10) / 10; setVolume(sv.vol); })(),
    tick: ch(() => { sv.tick = !sv.tick; })
  });
}

function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>기본</h3>
      <p>노트가 아래 판정선에 닿는 순간 그 줄을 눌러요. 긴 노트는 끝날 때까지 누르고 있어요.</p>
      <h3>조작</h3>
      <ul><li><b>키보드</b>: <kbd>D</kbd> <kbd>F</kbd> <kbd>J</kbd> <kbd>K</kbd> (방향키도 돼요), <kbd>Esc</kbd> 일시정지</li>
      <li><b>터치</b>: 줄 아무 곳이나 눌러요. 여러 손가락 동시에 OK.</li></ul>
      <h3>판정과 점수</h3>
      <p><b style="color:${JUDGE[0].col}">완벽</b> · <b style="color:${JUDGE[1].col}">좋아</b> · <b style="color:${JUDGE[2].col}">괜찮아</b> · 놓침. 점수는 정확도 90만 + 최대 콤보 10만, 100만 점 만점.
      95만 S, 90만 A, 80만 B, 70만 C. 한 번도 안 놓치면 풀 콤보(FC)!</p>
      <h3>박자가 안 맞으면</h3>
      <p>블루투스 이어폰은 소리가 늦게 나요. 설정의 '박자 맞추기'로 조절해요.</p>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}

function pauseScreen() {
  const R = app.R;
  if (app.mode !== 'play' || !R) return;
  app.mode = 'pause'; R.player.pause(); $('pauseBtn').hidden = true; releaseAll();
  show(`<div class="title"><h1>일시정지</h1><p class="lead">${R.S.name} · ${DIFFS[R.diff].name}</p>
    <div class="btns col"><button class="btn primary block" data-act="resume">계속하기</button>
    <button class="btn block" data-act="retry">처음부터</button>
    <button class="btn block danger" data-act="quit">그만하기</button></div></div>`, 'narrow');
  bind({ resume, retry: () => { stopSong(); startSong(R.si, R.diff); }, quit: () => { stopSong(); selectScreen(); } });
}
function resume() {
  hide(); app.mode = 'play'; $('pauseBtn').hidden = false;
  app.R.count = 1.5; // 잠깐 기다렸다가 다시
}

function resultScreen() {
  const R = app.R;
  app.mode = 'result'; $('pauseBtn').hidden = true;
  const score = calcScore(R), rank = rankOf(score), fc = R.cnt[3] === 0, ap = fc && R.cnt[1] === 0 && R.cnt[2] === 0;
  const key = R.S.id + ':' + R.diff, old = app.save.best[key];
  const isNew = !old || score > old.s;
  if (isNew) app.save.best[key] = { s: score, r: rank, fc: fc || (old && old.fc) };
  else if (fc && !old.fc) old.fc = true;
  persist();
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <p class="lead" style="margin:0">${R.S.name} · <span style="color:${DIFFS[R.diff].color}">${DIFFS[R.diff].name}</span></p>
    <div class="rank r${rank}">${rank}</div>
    <div class="big">${score.toLocaleString()}<small>점</small></div>
    ${ap ? '<p class="gain">★ 올 퍼펙트! ★</p>' : fc ? '<p class="gain">★ 풀 콤보! ★</p>' : ''}${isNew && old ? '<p class="gain">최고 기록!</p>' : ''}
    <div class="stats four">${JUDGE.map((J, i) => `<div><b style="color:${J.col}">${R.cnt[i]}</b><span>${J.name}</span></div>`).join('')}<div><b>${R.cnt[3]}</b><span>놓침</span></div></div>
    <p class="lead">최대 콤보 <b>${R.maxCombo}</b> / ${R.total}</p>
    <div class="btns col"><button class="btn primary block" data-act="retry">다시 하기</button><button class="btn block" data-syasi-share data-record="${score.toLocaleString()}점 (${rank})" data-label="${R.S.name} · ${DIFFS[R.diff].name}">📤 결과 공유</button><button class="btn block" data-act="select">곡 고르기</button></div>
  </div>`, 'narrow');
  paint($('pv'), 120, 96, (x) => drawChibi(x, R.S.singer, 60, 92, 82, { t: 1, arms: 'SAB'.includes(rank) ? 'up' : 'down', happy: 'SAB'.includes(rank) }));
  bind({ retry: () => startSong(R.si, R.diff), select: selectScreen });
  ('SAB'.includes(rank) ? sfx.win : sfx.lose)();
}

// ───────────── 진행 ─────────────
function startSong(si, diff) {
  audioCtx();
  const S = SONGS[si], song = songData(si);
  const notes = buildChart(S, song, diff).map((n) => ({ ...n, done: false, res: -1, tail: n.dur ? 0 : 2 }));
  const total = notes.length + notes.filter((n) => n.dur).length;
  const player = makePlayer(song);
  if (!player) { show('<p>이 브라우저는 소리 재생을 못 해요.</p>'); return; }
  setVolume(app.save.vol);
  app.R = { si, S, diff, song, notes, total, player, next: 0, combo: 0, maxCombo: 0, cnt: [0, 0, 0, 0], acc: 0, hold: [null, null, null, null], press: [0, 0, 0, 0], pop: null, fx: [], count: 0, ended: false };
  hide(); app.mode = 'play'; $('pauseBtn').hidden = false; $('pauseBtn').onclick = pauseScreen;
  player.start(1.2);
}
function stopSong() { if (app.R) app.R.player.stop(); }

function nowT() { const R = app.R; return R.player.time() - app.save.offset / 1000; }
function calcScore(R) { return Math.round(900000 * R.acc / R.total + 100000 * R.maxCombo / R.total); }

function judge(R, j, lane) {
  if (j < 3) { R.combo++; R.maxCombo = Math.max(R.maxCombo, R.combo); R.acc += JUDGE[j].v; }
  else R.combo = 0;
  R.cnt[j]++;
  R.pop = { j, t: 0 };
  if (j < 3 && lane != null) R.fx.push({ lane, t: 0, col: JUDGE[j].col });
}

function press(lane) {
  const R = app.R;
  if (!R || app.mode !== 'play' || R.count > 0) return;
  R.press[lane] = 1;
  if (app.save.tick) tick(lane);
  const t = nowT(), W = JUDGE[2].w;
  let best = null;
  for (let i = R.next; i < R.notes.length; i++) {
    const n = R.notes[i];
    if (n.t - t > W) break;
    if (n.done || n.lane !== lane) continue;
    if (Math.abs(n.t - t) <= W) { best = n; break; }
  }
  if (!best) return;
  const dt = Math.abs(best.t - t);
  const j = dt <= JUDGE[0].w ? 0 : dt <= JUDGE[1].w ? 1 : 2;
  best.done = true; best.res = j; best.early = best.t - t;
  judge(R, j, lane);
  if (best.dur) { best.holding = true; R.hold[lane] = best; }
}
function release(lane) {
  const R = app.R;
  if (!R) return;
  R.press[lane] = 0;
  const n = R.hold[lane];
  if (!n || app.mode !== 'play') return;
  R.hold[lane] = null; n.holding = false;
  const t = nowT();
  if (t >= n.t + n.dur - 0.15) { n.tail = 2; judge(R, 0, lane); }
  else { n.tail = 1; judge(R, 3); }
}
function releaseAll() { for (let l = 0; l < LANES; l++) { keysDown.clear(); if (app.R) app.R.press[l] = 0; } ptrs.clear(); }

function update(dt) {
  const R = app.R;
  if (!R) return;
  if (R.count > 0) { R.count -= dt; if (R.count <= 0) R.player.resume(); return; }
  R.player.pump();
  const t = nowT();
  // 놓친 노트
  for (let i = R.next; i < R.notes.length; i++) {
    const n = R.notes[i];
    if (n.t > t) break;
    if (!n.done && t - n.t > JUDGE[2].w) { n.done = true; n.res = 3; judge(R, 3); if (n.dur) { n.tail = 1; judge(R, 3); } }
  }
  while (R.next < R.notes.length && R.notes[R.next].done && (!R.notes[R.next].dur || R.notes[R.next].tail)) R.next++;
  // 끝까지 누른 긴 노트
  for (let l = 0; l < LANES; l++) {
    const n = R.hold[l];
    if (n && t >= n.t + n.dur) { R.hold[l] = null; n.holding = false; n.tail = 2; judge(R, 0, l); }
  }
  if (R.pop) R.pop.t += dt;
  for (const f of R.fx) f.t += dt;
  R.fx = R.fx.filter((f) => f.t < 0.35);
  for (let l = 0; l < LANES; l++) if (!R.press[l] && R.lit) R.lit[l] = Math.max(0, R.lit[l] - dt * 6);
  // 끝
  const last = R.notes.length ? R.notes[R.notes.length - 1] : { t: 0, dur: 0 };
  if (!R.ended && t > Math.max(R.song.total - 0.5, last.t + last.dur + 1.2)) {
    R.ended = true; R.player.stop();
    setTimeout(resultScreen, 400);
  }
}

// ───────────── 입력 ─────────────
const keysDown = new Set();
const laneOfKey = (code) => KEYS.findIndex((ks) => ks.includes(code));
window.addEventListener('keydown', (e) => {
  if (app.mode === 'play') {
    if (e.code === 'Escape' || e.code === 'KeyP') { pauseScreen(); return; }
    const l = laneOfKey(e.code);
    if (l >= 0) { e.preventDefault(); if (!keysDown.has(e.code)) { keysDown.add(e.code); press(l); } }
  } else if (app.mode === 'pause' && e.code === 'Escape') resume();
});
window.addEventListener('keyup', (e) => {
  const l = laneOfKey(e.code);
  if (l >= 0 && keysDown.has(e.code)) { keysDown.delete(e.code); if (!KEYS[l].some((k) => keysDown.has(k))) release(l); }
});
const ptrs = new Map();
function laneAt(x) { const L = geo(); const l = Math.floor((x - L.x0) / L.lw); return l >= 0 && l < LANES ? l : (x < L.x0 ? 0 : LANES - 1); }
cvs.cv.addEventListener('pointerdown', (e) => { if (app.mode !== 'play') return; e.preventDefault(); const l = laneAt(e.clientX); ptrs.set(e.pointerId, l); press(l); });
const up = (e) => { if (!ptrs.has(e.pointerId)) return; const l = ptrs.get(e.pointerId); ptrs.delete(e.pointerId); if (![...ptrs.values()].includes(l)) release(l); };
cvs.cv.addEventListener('pointerup', up);
cvs.cv.addEventListener('pointercancel', up);
window.addEventListener('blur', () => { if (app.mode === 'play') pauseScreen(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && app.mode === 'play') pauseScreen(); });

// ───────────── 그리기 ─────────────
function geo() {
  const { W, H } = cvs;
  const w = Math.min(W - 16, 440), lw = w / LANES, x0 = (W - w) / 2;
  const jy = H - (isTouch() ? 150 : 110);
  return { W, H, w, lw, x0, jy, pps: (260 + app.save.speed * 70) * Math.min(1.2, H / 800) };
}

const bgStars = Array.from({ length: 70 }, () => [Math.random(), Math.random(), Math.random()]);
function render(now) {
  const { W, H } = cvs;
  cvs.begin();
  const R = app.R, S = R ? R.S : SONGS[0];
  const t = R && app.mode !== 'title' && app.mode !== 'select' ? nowT() : now;
  const beatPh = R ? ((t - R.song.lead0) / R.song.beat) : now * 1.5;
  const pulse = R ? Math.max(0, 1 - ((beatPh % 1) + 1) % 1 * 4) : 0;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#120d22'); g.addColorStop(1, '#2a1d4a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (const [x, y, z] of bgStars) { ctx.globalAlpha = 0.3 + z * 0.5 + pulse * 0.2; ctx.fillStyle = '#fff'; ctx.fillRect(x * W, y * H * 0.7, 1 + z * 1.5, 1 + z * 1.5); }
  ctx.globalAlpha = 1;
  if (!R || (app.mode !== 'play' && app.mode !== 'pause')) return;
  const L = geo();
  // 무대 조명
  ctx.fillStyle = S.color + Math.round(20 + pulse * 30).toString(16).padStart(2, '0');
  ctx.beginPath(); ctx.moveTo(W / 2 - 40, 0); ctx.lineTo(W / 2 + 40, 0); ctx.lineTo(W / 2 + 260, H); ctx.lineTo(W / 2 - 260, H); ctx.fill();
  // 춤추는 케모미미 (넓으면 옆, 좁으면 뒤에 흐리게)
  const dance = { t: beatPh, arms: Math.floor(beatPh) % 4 < 2 ? 'up' : 'front', happy: R.combo >= 10, lean: Math.sin(beatPh * Math.PI) * 0.4, flip: Math.floor(beatPh / 2) % 2 === 1 };
  const bob = Math.abs(Math.sin(beatPh * Math.PI)) * 8;
  if (L.x0 > 170) drawChibi(ctx, S.singer, L.x0 / 2, H * 0.62 - bob, Math.min(220, L.x0 * 0.9), dance);
  else { ctx.globalAlpha = 0.28; drawChibi(ctx, S.singer, W / 2, H * 0.45 - bob, Math.min(260, W * 0.6), dance); ctx.globalAlpha = 1; }
  // 줄
  ctx.fillStyle = 'rgba(16,10,32,.72)'; ctx.fillRect(L.x0, 0, L.w, H);
  if (!R.lit) R.lit = [0, 0, 0, 0];
  for (let l = 0; l < LANES; l++) {
    if (R.press[l]) R.lit[l] = 1;
    const x = L.x0 + l * L.lw;
    if (R.lit[l] > 0) {
      const lg = ctx.createLinearGradient(0, L.jy, 0, L.jy - 260);
      lg.addColorStop(0, LANE_COLORS[l] + Math.round(R.lit[l] * 90).toString(16).padStart(2, '0')); lg.addColorStop(1, LANE_COLORS[l] + '00');
      ctx.fillStyle = lg; ctx.fillRect(x, L.jy - 260, L.lw, 260);
    }
    if (l) { ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(x, 0, 1, H); }
  }
  ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.strokeRect(L.x0 + 0.5, -1, L.w - 1, H + 2);
  // 마디선
  const barLen = R.song.bar;
  for (let k = Math.floor((t - R.song.lead0) / barLen); ; k++) {
    const bt = R.song.lead0 + k * barLen, y = L.jy - (bt - t) * L.pps;
    if (y < 0) break;
    if (y < L.jy) { ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fillRect(L.x0, y, L.w, 1); }
  }
  // 판정선
  ctx.fillStyle = `rgba(255,255,255,${0.55 + pulse * 0.35})`; ctx.fillRect(L.x0, L.jy - 2, L.w, 4);
  for (let l = 0; l < LANES; l++) {
    const cx = L.x0 + (l + 0.5) * L.lw;
    ctx.strokeStyle = LANE_COLORS[l]; ctx.lineWidth = 2; ctx.globalAlpha = R.press[l] ? 1 : 0.5;
    rr(ctx, cx - L.lw * 0.42, L.jy - 11, L.lw * 0.84, 22, 10); ctx.stroke(); ctx.globalAlpha = 1;
    if (!isTouch()) label(ctx, KEY_NAMES[l], cx, L.jy + 30, { size: 14, color: R.press[l] ? '#fff' : C.muted, stroke: false });
  }
  if (isTouch()) { ctx.fillStyle = 'rgba(255,255,255,.04)'; ctx.fillRect(L.x0, L.jy + 14, L.w, H - L.jy); }
  // 노트
  for (let i = R.next; i < R.notes.length; i++) {
    const n = R.notes[i];
    const y = L.jy - (n.t - t) * L.pps;
    if (y < -40 && !n.dur) break;
    if (n.t - t > H / L.pps + 0.2) break;
    const x = L.x0 + n.lane * L.lw + 5, w = L.lw - 10, col = LANE_COLORS[n.lane];
    if (n.dur) {
      if (n.tail) continue;
      const yEnd = L.jy - (n.t + n.dur - t) * L.pps, yHead = n.holding ? L.jy : y;
      if (n.done && !n.holding) continue;
      ctx.fillStyle = n.holding ? col + 'cc' : col + '66';
      rr(ctx, x + w * 0.18, yEnd, w * 0.64, Math.max(0, yHead - yEnd), 8); ctx.fill();
      ctx.fillStyle = col; rr(ctx, x, yEnd - 6, w, 12, 6); ctx.fill();
      if (!n.done) drawNote(x, y, w, col);
      else { ctx.fillStyle = '#fff'; rr(ctx, x, L.jy - 9, w, 18, 9); ctx.fill(); }
    } else if (!n.done) drawNote(x, y, w, col);
  }
  // 맞힌 효과
  for (const f of R.fx) {
    const k = f.t / 0.35, cx = L.x0 + (f.lane + 0.5) * L.lw;
    ctx.globalAlpha = 1 - k; ctx.strokeStyle = f.col; ctx.lineWidth = 4 * (1 - k) + 1;
    ctx.beginPath(); ctx.arc(cx, L.jy, L.lw * 0.3 + k * L.lw * 0.4, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // 판정 글자와 콤보
  if (R.pop && R.pop.t < 0.6) {
    const J = R.pop.j < 3 ? JUDGE[R.pop.j] : MISS, s = 1 + Math.max(0, 0.15 - R.pop.t) * 2;
    ctx.globalAlpha = Math.min(1, (0.6 - R.pop.t) * 4);
    label(ctx, J.name, W / 2, L.jy - 170, { size: 30 * s, color: J.col, lw: 5 });
    ctx.globalAlpha = 1;
  }
  if (R.combo >= 3) {
    label(ctx, String(R.combo), W / 2, L.jy - 230, { size: 46, color: '#fff', lw: 6 });
    label(ctx, '콤보', W / 2, L.jy - 200, { size: 14, color: C.pink, lw: 4 });
  }
  // 위쪽: 진행 막대, 점수
  const prog = Math.max(0, Math.min(1, t / R.song.total));
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(L.x0, 52, L.w, 4);
  ctx.fillStyle = S.color; ctx.fillRect(L.x0, 52, L.w * prog, 4);
  label(ctx, calcScore(R).toLocaleString(), L.x0 + L.w - 2, 72, { size: 16, align: 'right', color: '#fff', lw: 3 });
  label(ctx, `${S.name} · ${DIFFS[R.diff].name}`, L.x0 + 2, 72, { size: 12, align: 'left', color: C.muted, lw: 3 });
  // 시작 전 / 다시 시작 전
  if (t < R.song.lead0 - 0.1 && !R.count) label(ctx, '준비!', W / 2, H * 0.4, { size: 34, color: C.gold, lw: 6 });
  if (R.count > 0) label(ctx, String(Math.ceil(R.count / 0.5)), W / 2, H * 0.4, { size: 54, color: C.gold, lw: 6 });
}
function drawNote(x, y, w, col) {
  ctx.fillStyle = col; rr(ctx, x, y - 9, w, 18, 9); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)'; rr(ctx, x + 6, y - 6, w - 12, 5, 3); ctx.fill();
}

loop((dt, now) => {
  if (app.mode === 'play') update(dt);
  else if (app.mode === 'pause' && app.R) app.R.player.pump();
  render(now);
});

window.syasiLeaveGuard = () => (app.mode === 'play' || app.mode === 'pause') ? '연주 중이에요. 나갈까요?' : '';
titleScreen();
