// 케모미미 집중 타이머: 화면 (타이머·할 일·통계·설정·집중 모드)
// 규칙은 timer.js / stats.js / tasks.js (노드에서 돌아감), 소리는 audio.js, 친구 그림은 buddy.js
import * as T from './timer.js';
import * as S from './stats.js';
import * as L from './tasks.js';
import { FRIENDS, friend, AMBIENT, ALARMS, PHASE_NAME } from './data.js';
import { Scene, face } from './buddy.js';
import { chime, click, ambient, unlock } from './audio.js';
import { drawBust } from '../../../assets/kemo/char.js';

const KEY = 'focus'; // Syasi.get/set → localStorage 'syasidev:focus'
const RAW = 'syasidev:focus';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const now = () => Date.now();

const DEF_PREF = { buddy: 'miyu', amb: 'off', vol: 0.5, ambFocus: false, alarm: 'bell', alarmVol: 0.7, notify: false, wake: true, title: true, goal: 8, tab: 'tasks', by: 'week', est: 1 };

let D; // { v, set, tm, L, st, pref }
function load() {
  const raw = Syasi.get(KEY, null) || {};
  const set = { ...T.DEFAULT_SET, ...(raw.set || {}) };
  for (const k of ['focus', 'short', 'long', 'every']) set[k] = Math.max(1, Math.min(k === 'every' ? 12 : 180, Math.round(+set[k] || T.DEFAULT_SET[k])));
  const pref = { ...DEF_PREF, ...(raw.pref || {}) };
  if (!FRIENDS.some((f) => f.id === pref.buddy)) pref.buddy = 'miyu';
  if (!AMBIENT.some((a) => a.id === pref.amb)) pref.amb = 'off';
  D = { v: 1, set, tm: T.normalize(raw.tm, set), L: L.normalize(raw.L), st: S.normalize(raw.st), pref };
  S.compact(D.st, now());
}
let lastRaw = '';
function save() {
  Syasi.set(KEY, D);
  try { lastRaw = localStorage.getItem(RAW) || ''; } catch (e) {}
}
// 다른 탭이 먼저 바꿨으면 다시 읽음 (같은 집중을 두 번 기록하지 않게)
function syncFromOther() {
  let r = '';
  try { r = localStorage.getItem(RAW) || ''; } catch (e) { return false; }
  if (r && r !== lastRaw) { lastRaw = r; load(); return true; }
  return false;
}

load();
try { lastRaw = localStorage.getItem(RAW) || ''; } catch (e) {}

// ───────── 일어난 일 처리 ─────────
let away = 0;
function handle(events, live) {
  let changed = false;
  for (const ev of events) {
    if (ev.type === 'focus') {
      const id = D.L.cur && L.find(D.L, D.L.cur) ? D.L.cur : '';
      S.addFocus(D.st, ev, id);
      if (id) L.credit(D.L, id, ev);
      changed = true;
      if (ev.done && !live) away++;
    }
    if (ev.type === 'end') {
      changed = true;
      const recent = now() - ev.at < 90000;
      if (live || recent) {
        chime(D.pref.alarm, D.pref.alarmVol, ev.ph);
        notify(ev);
        say(ev.ph === 'focus' ? 'done' : 'start', true);
        restSaid = now();
        if (ev.ph === 'focus') celebrate();
      }
    }
  }
  if (changed) save();
  return changed;
}

function tick() {
  const t = now();
  if (D.tm.run && D.tm.end <= t) {
    syncFromOther();
    const ev = T.tick(D.tm, D.set, t);
    if (ev.length) { handle(ev, ev.every((e) => t - e.at < 5000)); render(); schedule(); wake(); music(); }
  }
  paintClock();
}

// ───────── 행동 ─────────
function act(fn) {
  syncFromOther();
  unlock();
  const t = now();
  const before = T.tick(D.tm, D.set, t); if (before.length) handle(before, true);
  const ev = fn(t) || [];
  handle(ev, true);
  save(); render(); schedule(); wake(); music();
}
function toggleRun() {
  const starting = !D.tm.run;
  act((t) => T.toggle(D.tm, t));
  if (starting) { click(D.pref.alarmVol); say(D.tm.ph === 'focus' ? 'start' : 'rest'); } else say('paused');
}
const doReset = () => act((t) => T.reset(D.tm, D.set, t));
const doSkip = () => { act((t) => T.skip(D.tm, D.set, t)); say(D.tm.ph === 'focus' ? 'start' : 'rest'); };
const choosePh = (ph) => { if (ph === D.tm.ph) return; if (D.tm.run && D.tm.ph === 'focus' && !confirm('지금 집중을 멈추고 바꿀까요?')) return; act((t) => T.choose(D.tm, D.set, ph, t)); };

// 끝나는 시각에 맞춰 한 번 더 깨우기 (백그라운드에서도 최대한 제때)
let endTimer = 0;
function schedule() {
  clearTimeout(endTimer);
  if (D.tm.run) endTimer = setTimeout(tick, Math.max(50, D.tm.end - now() + 30));
}

// ───────── 알림 ─────────
function notify(ev) {
  if (!D.pref.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
  if (!document.hidden) return;
  const title = ev.ph === 'focus' ? '집중 끝! 🍅' : '쉬는 시간 끝!';
  const f = friend(D.pref.buddy);
  const body = f.name + ': ' + pick(ev.ph === 'focus' ? f.done : f.start) + (ev.auto ? '' : ' (눌러서 ' + PHASE_NAME[ev.next] + ' 시작)');
  const o = { body, icon: '../../assets/icons/icon-192.png', tag: 'kemo-focus', renotify: true };
  const fallback = () => { try { const n = new Notification(title, o); n.onclick = () => { window.focus(); n.close(); }; } catch (e) {} };
  if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
    navigator.serviceWorker.getRegistration().then((r) => (r && r.showNotification ? r.showNotification(title, o) : fallback())).catch(fallback);
  } else fallback();
}
async function askNotify() {
  if (!('Notification' in window)) { Syasi.toast('이 브라우저는 알림을 못 보여 줘요'); return; }
  if (D.pref.notify && Notification.permission === 'granted') { D.pref.notify = false; save(); renderSet(); return; }
  let p = Notification.permission;
  if (p === 'default') p = await Notification.requestPermission();
  D.pref.notify = p === 'granted';
  if (p === 'denied') Syasi.toast('알림이 막혀 있어요. 브라우저 설정에서 허락해 주세요');
  save(); renderSet();
}

// ───────── 화면 켜 두기 ─────────
let lock = null;
async function wake() {
  const want = D.pref.wake && D.tm.run && !document.hidden;
  try {
    if (want && !lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); }
    else if (!want && lock) { await lock.release(); lock = null; }
  } catch (e) { lock = null; }
}

// ───────── 배경 소리 ─────────
function music() {
  const on = D.pref.amb !== 'off' && (!D.pref.ambFocus || (D.tm.run && D.tm.ph === 'focus'));
  ambient(on ? D.pref.amb : 'off', D.pref.vol);
}

// ───────── 친구 한마디 ─────────
const pick = (a) => a[Math.floor(Math.random() * a.length)];
let bubbleT = 0, midSaid = false, restSaid = 0;
function say(kind, force) {
  const f = friend(D.pref.buddy);
  const line = kind === 'paused' ? pick(['잠깐 쉬는 거지?', '기다릴게', '천천히 해']) : pick(f[kind] || f.start);
  for (const id of ['bubble', 'zBubble']) { const b = $(id); b.textContent = line; b.hidden = false; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
  clearTimeout(bubbleT);
  bubbleT = setTimeout(() => { $('bubble').hidden = true; $('zBubble').hidden = true; }, force ? 8000 : 5500);
  if (kind === 'start') midSaid = false;
}
function celebrate() {
  const tl = $('todayLine'); tl.classList.remove('pop'); void tl.offsetWidth; tl.classList.add('pop');
}

// ───────── 그리기 ─────────
const scene = new Scene($('scene')), zscene = new Scene($('zScene'));
function paintClock() {
  const t = now(), tm = D.tm;
  const left = T.remaining(tm, t), prog = T.progress(tm, D.set, t);
  const txt = T.fmtClock(left);
  $('clock').textContent = txt; $('zClock').textContent = txt;
  const C = 2 * Math.PI * 104;
  $('ringFg').style.strokeDasharray = C; $('ringFg').style.strokeDashoffset = C * (1 - prog);
  $('zBar').style.width = (prog * 100).toFixed(2) + '%';
  const go = tm.run ? '⏸ 멈춤' : left < T.dur(D.set, tm.ph) ? '▶ 이어 하기' : '▶ 시작';
  if ($('goBtn').textContent !== go) { $('goBtn').textContent = go; $('zGo').textContent = go; }
  const title = D.pref.title && (tm.run || left < T.dur(D.set, tm.ph)) ? (tm.run ? '' : '⏸ ') + txt + ' ' + PHASE_NAME[tm.ph] + ' · 집중 타이머' : '케모미미 집중 타이머 · 케모미미 프렌즈';
  if (document.title !== title) document.title = title;
  // 절반쯤 지나면 한마디
  if (tm.run && tm.ph === 'focus' && !midSaid && prog > 0.5 && prog < 0.9) { midSaid = true; say('mid'); }
  if (tm.run && tm.ph !== 'focus' && t - restSaid > 75000 && prog < 0.95) { restSaid = t; say('rest'); }
}

function render() {
  const tm = D.tm, ph = tm.ph;
  $('timer').dataset.ph = ph; $('zen').dataset.ph = ph;
  $('timer').classList.toggle('running', tm.run);
  for (const b of $('phase').children) b.setAttribute('aria-pressed', b.dataset.ph === ph ? 'true' : 'false');
  $('phLabel').textContent = PHASE_NAME[ph]; $('zPh').textContent = PHASE_NAME[ph] + (tm.run ? '' : ' · 멈춤');
  // 긴 휴식까지 점
  const every = D.set.every, done = tm.n % every === 0 && tm.n > 0 && ph === 'long' ? every : tm.n % every;
  $('dots').innerHTML = Array.from({ length: every }, (_, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('');
  $('dots').title = `긴 휴식까지 ${every - done}번`;
  const cur = L.find(D.L, D.L.cur);
  $('curTask').innerHTML = cur
    ? `<span class="muted">지금 하는 일</span> <b>${esc(cur.title)}</b> <span class="tom">🍅${cur.done}${cur.est ? '/' + cur.est : ''}</span>`
    : `<span class="muted">🎯 지금 하는 일을 고르세요</span>`;
  $('zTask').textContent = cur ? cur.title : '';
  renderToday(); paintClock();
  const tab = D.pref.tab;
  if (tab === 'tasks') renderTasks(); else if (tab === 'stats') renderStats(); else renderSet();
}

function renderToday() {
  const t = now(), d = S.day(D.st, S.dayKey(t)), sk = S.streak(D.st, t);
  const g = D.pref.goal, n = d.n;
  const bar = `<span class="goal" title="하루 목표"><i style="width:${Math.min(100, n / g * 100)}%"></i></span>`;
  $('todayLine').innerHTML = `<span>오늘 <b>${S.fmtMin(d.ms)}</b></span><span>🍅 <b>${n}</b>/${g}</span>${bar}<span>🔥 <b>${sk.cur}</b>일 연속</span>`;
}

// ───────── 할 일 ─────────
let openMenu = '', editing = '';
function renderTasks() {
  const ul = $('tasks');
  $('addEst').textContent = '🍅' + D.pref.est;
  if (!D.L.tasks.length) { ul.innerHTML = '<li class="empty">할 일을 더해 보세요. 누르면 지금 하는 일이 돼요.</li>'; $('tasksFoot').innerHTML = ''; return; }
  ul.innerHTML = D.L.tasks.map((t, i) => {
    const cur = t.id === D.L.cur;
    const toms = t.est ? Array.from({ length: Math.max(t.est, t.done) }, (_, k) => `<i class="${k < t.done ? 'on' : ''}${k >= t.est ? ' over' : ''}"></i>`).join('') : (t.done ? `<span class="tcount">🍅${t.done}</span>` : '');
    const title = editing === t.id
      ? `<input class="input edit" data-edit="${t.id}" value="${esc(t.title)}" maxlength="80" aria-label="할 일 이름">`
      : `<span class="ttl">${esc(t.title)}</span>`;
    return `<li class="task${t.ok ? ' ok' : ''}${cur ? ' cur' : ''}" data-id="${t.id}" data-i="${i}">
      <span class="grip" data-grip aria-hidden="true">⋮⋮</span>
      <button type="button" class="chk" data-chk aria-label="${t.ok ? '다시 하기' : '다 했어요'}">${t.ok ? '✓' : ''}</button>
      <div class="tbody" data-sel>${title}<span class="tmeta"><span class="toms">${toms}</span>${t.ms >= 60000 ? `<span>${S.fmtMin(t.ms)}</span>` : ''}${cur ? '<span class="now">지금 하는 일</span>' : ''}</span></div>
      <button type="button" class="more" data-more aria-label="더 보기" aria-expanded="${openMenu === t.id}">⋯</button>
      ${openMenu === t.id ? `<div class="tmenu">
        <button type="button" class="btn ghost small" data-mv="-1">↑ 위로</button>
        <button type="button" class="btn ghost small" data-mv="1">↓ 아래로</button>
        <button type="button" class="btn ghost small" data-e="-1">🍅−</button>
        <button type="button" class="btn ghost small" data-e="1">🍅+</button>
        <button type="button" class="btn ghost small" data-rename>✎ 이름</button>
        <button type="button" class="btn ghost small danger" data-del>지우기</button>
      </div>` : ''}
    </li>`;
  }).join('');
  const lf = L.left(D.L), doneN = D.L.tasks.filter((t) => t.ok).length;
  let foot = '';
  if (lf.rest) {
    const ms = lf.rest * T.dur(D.set, 'focus') + Math.max(0, lf.rest - 1) * T.dur(D.set, 'short');
    const end = new Date(now() + ms);
    foot += `<span>남은 🍅 <b>${lf.rest}</b>개 · 다 하면 약 <b>${end.getHours()}:${String(end.getMinutes()).padStart(2, '0')}</b></span>`;
  } else foot += `<span>${lf.open ? '할 일 ' + lf.open + '개' : '남은 일이 없어요 🎉'}</span>`;
  if (doneN) foot += `<button type="button" class="btn ghost small" id="clearDone">끝낸 일 ${doneN}개 지우기</button>`;
  $('tasksFoot').innerHTML = foot;
  const ed = ul.querySelector('input.edit'); if (ed) { ed.focus(); ed.select(); }
}

function taskAct(fn) { syncFromOther(); fn(); save(); render(); }

$('addForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $('addTitle').value;
  if (!v.trim()) { $('addTitle').focus(); return; }
  taskAct(() => { const t = L.add(D.L, v, D.pref.est, now()); if (t && !D.L.cur) D.L.cur = t.id; });
  $('addTitle').value = ''; $('addTitle').focus();
});
$('addForm').addEventListener('click', (e) => {
  const b = e.target.closest('[data-est]'); if (!b) return;
  D.pref.est = L.clampEst(D.pref.est + +b.dataset.est); save(); $('addEst').textContent = '🍅' + D.pref.est;
});
$('tasks').addEventListener('click', (e) => {
  const li = e.target.closest('li.task'); if (!li) return;
  const id = li.dataset.id;
  if (e.target.closest('[data-chk]')) taskAct(() => { const t = L.toggleDone(D.L, id); if (t && t.ok) Syasi.toast('다 했어요! 🎉'); });
  else if (e.target.closest('[data-more]')) { openMenu = openMenu === id ? '' : id; renderTasks(); }
  else if (e.target.closest('[data-mv]')) taskAct(() => L.move(D.L, id, +e.target.closest('[data-mv]').dataset.mv));
  else if (e.target.closest('[data-e]')) taskAct(() => { const t = L.find(D.L, id); L.setEst(D.L, id, t.est + +e.target.closest('[data-e]').dataset.e); });
  else if (e.target.closest('[data-rename]')) { editing = id; openMenu = ''; renderTasks(); }
  else if (e.target.closest('[data-del]')) { const t = L.find(D.L, id); if (confirm(`'${t.title}'을(를) 지울까요? (집중한 기록은 통계에 남아요)`)) { openMenu = ''; taskAct(() => L.remove(D.L, id)); } }
  else if (e.target.closest('[data-sel]') && !e.target.closest('input')) {
    const t = L.find(D.L, id); if (!t || t.ok) return;
    taskAct(() => { D.L.cur = D.L.cur === id ? '' : id; });
  }
});
function finishEdit(inp, keep) {
  const id = inp.dataset.edit; editing = '';
  if (keep) taskAct(() => L.rename(D.L, id, inp.value)); else renderTasks();
}
$('tasks').addEventListener('keydown', (e) => {
  const inp = e.target.closest('input.edit'); if (!inp) return;
  if (e.key === 'Enter') { e.preventDefault(); finishEdit(inp, true); }
  if (e.key === 'Escape') { e.preventDefault(); finishEdit(inp, false); }
  e.stopPropagation();
});
$('tasks').addEventListener('focusout', (e) => { const inp = e.target.closest('input.edit'); if (inp && editing) finishEdit(inp, true); });
$('tasksFoot').addEventListener('click', (e) => { if (e.target.id === 'clearDone') taskAct(() => L.clearDone(D.L)); });

// 끌어서 순서 바꾸기 (⋮⋮ 손잡이)
let drag = null;
$('tasks').addEventListener('pointerdown', (e) => {
  const g = e.target.closest('[data-grip]'); if (!g) return;
  const li = g.closest('li.task'); e.preventDefault();
  drag = { li, from: +li.dataset.i, y0: e.clientY, to: +li.dataset.i };
  li.classList.add('dragging'); li.setPointerCapture && g.setPointerCapture(e.pointerId);
});
addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dy = e.clientY - drag.y0; drag.li.style.transform = `translateY(${dy}px)`;
  const rows = [...$('tasks').children];
  let to = drag.from;
  rows.forEach((r, i) => { if (r === drag.li) return; const b = r.getBoundingClientRect(), mid = b.top + b.height / 2; if (i > drag.from && e.clientY > mid) to = Math.max(to, i); if (i < drag.from && e.clientY < mid) to = Math.min(to, i); });
  drag.to = to;
  rows.forEach((r, i) => { r.classList.toggle('drop-before', i === to && to < drag.from); r.classList.toggle('drop-after', i === to && to > drag.from); });
});
addEventListener('pointerup', () => {
  if (!drag) return;
  const { from, to } = drag; drag = null;
  if (from !== to) taskAct(() => L.moveTo(D.L, from, to)); else renderTasks();
});

// ───────── 통계 ─────────
let calY, calM, calSel = '';
{ const d = new Date(); calY = d.getFullYear(); calM = d.getMonth(); }
const WD = ['월', '화', '수', '목', '금', '토', '일'];
const lvl = (ms) => { const m = ms / 60000; return m < 1 ? 0 : m < 30 ? 1 : m < 75 ? 2 : m < 150 ? 3 : 4; };
const taskName = (id) => id === '_' || !id ? '할 일 없이' : D.L.names[id] || '지운 할 일';
const md = (k) => { const d = S.keyDate(k); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; };

function renderStats() {
  const t = now(), today = S.dayKey(t);
  const d = S.day(D.st, today), wk = S.weekKeys(t), w = S.sumDays(D.st, wk), all = S.total(D.st), sk = S.streak(D.st, t);
  $('sumBox').innerHTML = [
    ['오늘', S.fmtMin(d.ms), `🍅 ${d.n}개`],
    ['이번 주', S.fmtMin(w.ms), `🍅 ${w.n}개 · ${w.active}일`],
    ['연속', sk.cur + '일', `최고 ${sk.best}일`],
    ['전체', S.fmtMin(all.ms), `🍅 ${all.n}개 · ${all.active}일`]
  ].map(([a, b, c]) => `<div class="stat"><div class="label">${a}</div><div class="value">${b}</div><div class="label">${c}</div></div>`).join('');
  // 이번 주 막대
  const goalMs = D.pref.goal * T.dur(D.set, 'focus');
  const max = Math.max(goalMs, ...wk.map((k) => S.day(D.st, k).ms), 1);
  $('week').innerHTML = wk.map((k, i) => {
    const x = S.day(D.st, k), h = x.ms / max * 100;
    return `<div class="wcol${k === today ? ' today' : ''}${k > today ? ' future' : ''}" title="${md(k)} ${S.fmtMin(x.ms)}">
      <span class="wv">${x.ms >= 60000 ? Math.round(x.ms / 60000) : ''}</span>
      <div class="wbar"><i style="height:${h}%"></i><b class="wgoal" style="bottom:${goalMs / max * 100}%"></b></div>
      <span class="wd">${WD[i]}</span></div>`;
  }).join('');
  $('weekSum').textContent = `하루 평균 ${S.fmtMin(w.ms / Math.max(1, wk.filter((k) => k <= today).length))} · 점선 = 하루 목표`;
  // 달력
  $('calTitle').textContent = `${calY}년 ${calM + 1}월`;
  const cells = S.monthGrid(D.st, calY, calM);
  const mSum = cells.filter(Boolean).reduce((a, c) => a + c.ms, 0);
  $('cal').innerHTML = WD.map((w) => `<span class="cwd">${w}</span>`).join('') + cells.map((c) => c
    ? `<button type="button" class="cday l${lvl(c.ms)}${c.k === today ? ' today' : ''}${c.k === calSel ? ' sel' : ''}${c.k > today ? ' future' : ''}" data-k="${c.k}" aria-label="${md(c.k)} ${S.fmtMin(c.ms)}"><span>${c.d}</span>${c.ms >= 60000 ? `<small>${Math.round(c.ms / 60000)}</small>` : ''}</button>`
    : '<span></span>').join('');
  $('calNext').disabled = calY * 12 + calM >= new Date(t).getFullYear() * 12 + new Date(t).getMonth();
  if (calSel) {
    const x = S.day(D.st, calSel), list = S.byTask(x);
    $('calDetail').innerHTML = `<b>${md(calSel)}</b> ${S.fmtMin(x.ms)} · 🍅 ${x.n}개` + (list.length ? '<ul>' + list.map(([id, ms]) => `<li><span>${esc(taskName(id))}</span><span>${S.fmtMin(ms)}</span></li>`).join('') + '</ul>' : '');
  } else $('calDetail').innerHTML = `<span class="muted">이번 달 ${S.fmtMin(mSum)} · 날짜를 누르면 자세히</span>`;
  // 할 일별
  const p = D.pref.by;
  for (const b of $('byPeriod').children) b.setAttribute('aria-pressed', b.dataset.p === p ? 'true' : 'false');
  let keys;
  if (p === 'day') keys = [today];
  else if (p === 'week') keys = wk;
  else if (p === 'month') { const n0 = new Date(t); keys = S.monthGrid(D.st, n0.getFullYear(), n0.getMonth()).filter(Boolean).map((c) => c.k); }
  else keys = S.allKeys(D.st);
  const sum = S.sumDays(D.st, keys), list = S.byTask(sum), top = list.length ? list[0][1] : 1;
  $('byTask').innerHTML = list.length ? '<ul class="bylist">' + list.slice(0, 12).map(([id, ms]) => `<li><div><span>${esc(taskName(id))}</span><b>${S.fmtMin(ms)}</b></div><i style="width:${ms / top * 100}%"></i></li>`).join('') + '</ul>' : '<p class="muted small">아직 기록이 없어요.</p>';
  // 최근
  const rec = D.st.log.slice().sort((a, b) => b.at - a.at).slice(0, 12);
  $('recent').innerHTML = rec.length ? rec.map((r) => {
    const a = new Date(r.at);
    return `<li><span class="rt">${a.getMonth() + 1}/${a.getDate()} ${a.getHours()}:${String(a.getMinutes()).padStart(2, '0')}</span><span class="rn">${esc(taskName(r.t))}</span><span class="rm">${r.d ? '🍅 ' : ''}${S.fmtMin(r.ms)}</span></li>`;
  }).join('') : '<li class="muted small">아직 기록이 없어요. 첫 집중을 시작해 보세요!</li>';
}
$('cal').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b) return; calSel = calSel === b.dataset.k ? '' : b.dataset.k; renderStats(); });
$('calPrev').addEventListener('click', () => { calM--; if (calM < 0) { calM = 11; calY--; } calSel = ''; renderStats(); });
$('calNext').addEventListener('click', () => { calM++; if (calM > 11) { calM = 0; calY++; } calSel = ''; renderStats(); });
$('byPeriod').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b) return; D.pref.by = b.dataset.p; save(); renderStats(); });

// ───────── 설정 ─────────
const PRESETS = [['25 · 5', 25, 5, 15], ['50 · 10', 50, 10, 20], ['15 · 3', 15, 3, 10], ['90 · 20', 90, 20, 30]];
$('sAlarm').innerHTML = ALARMS.map((a) => `<option value="${a.id}">${a.name}</option>`).join('');
$('presets').innerHTML = '<span class="muted small">빠르게 고르기</span>' + PRESETS.map((p, i) => `<button type="button" class="btn ghost small" data-pre="${i}">${p[0]}</button>`).join('');
function renderSet() {
  $('sFocus').value = D.set.focus; $('sShort').value = D.set.short; $('sLong').value = D.set.long; $('sEvery').value = D.set.every; $('sGoal').value = D.pref.goal;
  $('sAutoBreak').checked = D.set.autoBreak; $('sAutoFocus').checked = D.set.autoFocus; $('sWake').checked = D.pref.wake; $('sTitle').checked = D.pref.title;
  $('sAlarm').value = D.pref.alarm; $('sAlarmVol').value = D.pref.alarmVol;
  const p = 'Notification' in window ? Notification.permission : 'none';
  $('sNotify').textContent = D.pref.notify && p === 'granted' ? '🔕 알림 끄기' : '🔔 끝나면 알림 받기';
  $('notifyState').textContent = p === 'none' ? '이 브라우저는 알림이 안 돼요' : p === 'denied' ? '알림이 막혀 있어요 (브라우저 설정)' : D.pref.notify && p === 'granted' ? '다른 창을 보고 있을 때 알려 줘요' : '';
  $('sWake').disabled = !('wakeLock' in navigator);
  for (const b of $('presets').querySelectorAll('[data-pre]')) { const q = PRESETS[+b.dataset.pre]; b.setAttribute('aria-pressed', D.set.focus === q[1] && D.set.short === q[2] && D.set.long === q[3] ? 'true' : 'false'); }
}
function setVal(k, v) {
  syncFromOther();
  const lim = { focus: [1, 180], short: [1, 60], long: [1, 90], every: [1, 12], goal: [1, 30] }[k];
  v = Math.max(lim[0], Math.min(lim[1], Math.round(+v || lim[0])));
  if (k === 'goal') D.pref.goal = v;
  else { const old = { ...D.set }; D.set[k] = v; T.applySettings(D.tm, old, D.set); }
  save(); render();
}
function setPreset(p) { syncFromOther(); const old = { ...D.set }; Object.assign(D.set, { focus: p[1], short: p[2], long: p[3] }); T.applySettings(D.tm, old, D.set); save(); render(); }
$('pSet').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-k]'); if (b) { const k = b.dataset.k; setVal(k, (k === 'goal' ? D.pref.goal : D.set[k]) + +b.dataset.d); return; }
  const pr = e.target.closest('[data-pre]'); if (pr) setPreset(PRESETS[+pr.dataset.pre]);
});
$('pSet').addEventListener('change', (e) => {
  const el = e.target;
  if (el.matches('input[type=number][data-k]')) setVal(el.dataset.k, el.value);
  else if (el.id === 'sAutoBreak' || el.id === 'sAutoFocus') { syncFromOther(); D.set[el.id === 'sAutoBreak' ? 'autoBreak' : 'autoFocus'] = el.checked; save(); }
  else if (el.id === 'sWake') { D.pref.wake = el.checked; save(); wake(); }
  else if (el.id === 'sTitle') { D.pref.title = el.checked; save(); paintClock(); }
  else if (el.id === 'sAlarm') { D.pref.alarm = el.value; save(); chime(D.pref.alarm, D.pref.alarmVol); }
});
$('sAlarmVol').addEventListener('input', (e) => { D.pref.alarmVol = +e.target.value; save(); });
$('sTest').addEventListener('click', () => { unlock(); chime(D.pref.alarm === 'none' ? 'bell' : D.pref.alarm, D.pref.alarmVol); });
$('sNotify').addEventListener('click', askNotify);
$('exportBtn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify({ app: 'kemo-focus', ...D }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = 'kemo-focus-' + S.dayKey(now()) + '.json'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});
$('importBtn').addEventListener('click', () => $('importFile').click());
$('importFile').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const j = JSON.parse(await f.text());
    if (!j || j.app !== 'kemo-focus') throw new Error('x');
    if (!confirm('가져온 파일로 지금 기록을 바꿀까요? (지금 기록은 사라져요)')) return;
    delete j.app; Syasi.set(KEY, j); load(); save(); render(); Syasi.toast('가져왔어요');
  } catch (err) { Syasi.toast('집중 타이머 기록 파일이 아니에요'); }
});
$('wipeBtn').addEventListener('click', () => {
  if (!confirm('집중 기록·할 일을 모두 지울까요? (설정은 남아요) 되돌릴 수 없어요.')) return;
  D.st = S.normalize({}); D.L = L.normalize({}); D.tm = T.create(D.set); save(); render(); music(); Syasi.toast('모두 지웠어요');
});

// ───────── 배경 소리 단추 ─────────
$('amb').innerHTML = AMBIENT.map((a) => `<button type="button" class="chip" data-amb="${a.id}"><span aria-hidden="true">${a.icon}</span>${a.name}</button>`).join('');
function renderAmb() {
  for (const b of $('amb').children) b.setAttribute('aria-pressed', b.dataset.amb === D.pref.amb ? 'true' : 'false');
  $('ambVol').value = D.pref.vol; $('ambFocus').checked = D.pref.ambFocus;
}
$('amb').addEventListener('click', (e) => { const b = e.target.closest('[data-amb]'); if (!b) return; unlock(); D.pref.amb = b.dataset.amb; save(); renderAmb(); music(); });
let volT = 0;
$('ambVol').addEventListener('input', (e) => { D.pref.vol = +e.target.value; clearTimeout(volT); volT = setTimeout(() => { save(); music(); }, 120); });
$('ambFocus').addEventListener('change', (e) => { D.pref.ambFocus = e.target.checked; save(); music(); });

// ───────── 친구 고르기 ─────────
$('friends').innerHTML = FRIENDS.map((f) => `<button type="button" class="fbtn" data-f="${f.id}" aria-label="${f.name}"><canvas width="88" height="88"></canvas><span>${f.name}</span></button>`).join('');
let facesDrawn = false;
function renderFriends() {
  if (!facesDrawn) { facesDrawn = true; for (const b of $('friends').children) face(b.querySelector('canvas'), friend(b.dataset.f).ch, drawBust); }
  for (const b of $('friends').children) b.setAttribute('aria-pressed', b.dataset.f === D.pref.buddy ? 'true' : 'false');
}
$('buddyBtn').addEventListener('click', () => { const fr = $('friends'); fr.hidden = !fr.hidden; $('buddyBtn').textContent = fr.hidden ? '친구 바꾸기' : '닫기'; if (!fr.hidden) renderFriends(); });
$('friends').addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (!b) return; D.pref.buddy = b.dataset.f; save(); renderFriends(); say(D.tm.run ? (D.tm.ph === 'focus' ? 'mid' : 'rest') : 'start'); });
$('scene').addEventListener('click', () => say(D.tm.run ? (D.tm.ph === 'focus' ? 'mid' : 'rest') : 'start'));
$('zScene').addEventListener('click', () => say(D.tm.run ? (D.tm.ph === 'focus' ? 'mid' : 'rest') : 'start'));

// ───────── 단추·탭·집중 모드 ─────────
$('goBtn').addEventListener('click', toggleRun); $('zGo').addEventListener('click', toggleRun);
$('resetBtn').addEventListener('click', doReset); $('zReset').addEventListener('click', doReset);
$('skipBtn').addEventListener('click', doSkip); $('zSkip').addEventListener('click', doSkip);
$('phase').addEventListener('click', (e) => { const b = e.target.closest('[data-ph]'); if (b) choosePh(b.dataset.ph); });
$('curTask').addEventListener('click', () => { setTab('tasks'); $('pTasks').scrollIntoView({ behavior: 'smooth', block: 'start' }); if (!D.L.tasks.some((t) => !t.ok)) $('addTitle').focus(); });
function setTab(tab) {
  D.pref.tab = tab; save();
  for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.tab === tab ? 'true' : 'false');
  $('pTasks').hidden = tab !== 'tasks'; $('pStats').hidden = tab !== 'stats'; $('pSet').hidden = tab !== 'set';
  render();
}
$('tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) setTab(b.dataset.tab); });

function zen(on) {
  $('zen').hidden = !on; document.body.classList.toggle('zen-on', on);
  if (on && document.documentElement.requestFullscreen && matchMedia('(pointer: coarse)').matches) document.documentElement.requestFullscreen().catch(() => {});
  if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
$('zenBtn').addEventListener('click', () => zen(true));
$('zClose').addEventListener('click', () => zen(false));
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && matchMedia('(pointer: coarse)').matches && !$('zen').hidden) zen(false); });

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
  const k = e.key.toLowerCase();
  if (e.key === ' ' || k === 'k') { e.preventDefault(); toggleRun(); }
  else if (k === 's') doSkip();
  else if (k === 'r') doReset();
  else if (k === 'f') zen($('zen').hidden);
  else if (e.key === 'Escape' && !$('zen').hidden) zen(false);
  else if (k === 'n') { e.preventDefault(); zen(false); setTab('tasks'); $('addTitle').focus(); }
});

// 다른 탭에서 바뀌면 맞춤
addEventListener('storage', (e) => { if (e.key === RAW && e.newValue && e.newValue !== lastRaw) { lastRaw = e.newValue; load(); renderAmb(); render(); schedule(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); render(); } wake(); });

// ───────── 돌리기 ─────────
function frame(ts) {
  if (!document.hidden) {
    const t = ts / 1000, tm = D.tm, nw = now();
    const st = { phase: tm.ph, run: tm.run, paused: !tm.run && T.remaining(tm, nw) < T.dur(D.set, tm.ph), left: T.remaining(tm, nw), friend: friend(D.pref.buddy), amb: D.pref.amb };
    scene.draw(st, t);
    if (!$('zen').hidden) zscene.draw(st, t);
  }
  requestAnimationFrame(frame);
}

// 처음 열 때: 닫아 둔 사이 끝난 단계 반영
{
  const ev = T.tick(D.tm, D.set, now());
  if (ev.length) handle(ev, false);
  const n = away;
  if (n) setTimeout(() => Syasi.toast(`자리를 비운 동안 집중 ${n}번을 마쳤어요 🍅`), 400);
  away = 0;
  save();
}
renderAmb(); setTab(D.pref.tab || 'tasks'); schedule();
setInterval(tick, 250);
requestAnimationFrame(frame);
// 소리는 처음 누른 뒤에만 낼 수 있음
addEventListener('pointerdown', function first() { unlock(); music(); removeEventListener('pointerdown', first, true); }, true);
window.__focus = { get D() { return D; }, tick, T, S, L };
