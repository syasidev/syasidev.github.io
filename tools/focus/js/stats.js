// 케모미미 집중 타이머: 기록과 통계 (DOM 없음, 노드에서 돌아감)
// days = { 'YYYY-MM-DD'(이 기기의 날짜): { ms: 집중한 ms, n: 끝낸 뽀모도로 수, t: { 할 일 id: ms } } }
// log = 최근 집중 기록 [{ at, ms, t, d: 끝까지 했으면 1 }] (최대 LOG_MAX개)

export const LOG_MAX = 300;
const DAY = 86400000;

const p2 = (n) => (n < 10 ? '0' : '') + n;
export function dayKey(ms) { const d = new Date(ms); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
export function keyDate(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
export function addDays(k, n) { const d = keyDate(k); d.setDate(d.getDate() + n); return dayKey(d.getTime()); }

export function addFocus(st, ev, taskId) {
  const k = dayKey(ev.at);
  const d = st.days[k] || (st.days[k] = { ms: 0, n: 0, t: {} });
  const ms = Math.max(0, Math.round(ev.ms));
  d.ms += ms;
  if (ev.done) d.n++;
  const id = taskId || '_';
  d.t[id] = (d.t[id] || 0) + ms;
  st.log.push({ at: ev.at, ms, t: taskId || '', d: ev.done ? 1 : 0 });
  if (st.log.length > LOG_MAX) st.log.splice(0, st.log.length - LOG_MAX);
  return k;
}

export function day(st, k) { return st.days[k] || { ms: 0, n: 0, t: {} }; }

// 월요일에 시작하는 주
export function weekKeys(now) {
  const d = new Date(now); const wd = (d.getDay() + 6) % 7; // 월 0 … 일 6
  const mon = dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - wd).getTime());
  return Array.from({ length: 7 }, (_, i) => addDays(mon, i));
}

export function sumDays(st, keys) {
  const r = { ms: 0, n: 0, t: {}, active: 0 };
  for (const k of keys) {
    const d = st.days[k]; if (!d) continue;
    r.ms += d.ms; r.n += d.n; if (d.ms >= 60000) r.active++;
    for (const id in d.t) r.t[id] = (r.t[id] || 0) + d.t[id];
  }
  return r;
}

export function allKeys(st) { return Object.keys(st.days).sort(); }
export function total(st) { return sumDays(st, allKeys(st)); }

// 달력: 그 달의 칸 (앞쪽 빈칸은 null, 월요일 시작)
export function monthGrid(st, y, m) {
  const first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= days; d++) { const k = y + '-' + p2(m + 1) + '-' + p2(d); cells.push({ k, d, ms: day(st, k).ms, n: day(st, k).n }); }
  return cells;
}

// 연속 집중한 날: 1분 이상 집중한 날이 이어진 수. 오늘 아직 안 했으면 어제까지 이어진 것도 살아 있음
export function streak(st, now) {
  const on = (k) => !!(st.days[k] && st.days[k].ms >= 60000);
  const today = dayKey(now);
  let k = on(today) ? today : addDays(today, -1), cur = 0;
  while (on(k)) { cur++; k = addDays(k, -1); }
  let best = 0, run = 0, prev = null;
  for (const key of allKeys(st)) {
    if (!on(key)) continue;
    run = prev && addDays(prev, 1) === key ? run + 1 : 1;
    prev = key; if (run > best) best = run;
  }
  return { cur, best: Math.max(best, cur), today: on(today) };
}

// 할 일별 시간 (많은 순)
export function byTask(sum) {
  return Object.entries(sum.t).filter(([, ms]) => ms > 0).sort((a, b) => b[1] - a[1]);
}

export function fmtMin(ms) {
  const m = Math.round(ms / 60000);
  if (m < 60) return m + '분';
  const h = Math.floor(m / 60), r = m % 60;
  return h + '시간' + (r ? ' ' + r + '분' : '');
}

export function normalize(st) {
  const out = { days: {}, log: [] };
  if (st && st.days && typeof st.days === 'object') {
    for (const k in st.days) {
      if (!/^\d{4}-\d\d-\d\d$/.test(k)) continue;
      const d = st.days[k] || {};
      out.days[k] = { ms: Math.max(0, +d.ms || 0), n: Math.max(0, d.n | 0), t: d.t && typeof d.t === 'object' ? { ...d.t } : {} };
    }
  }
  if (st && Array.isArray(st.log)) out.log = st.log.filter((x) => x && x.at).slice(-LOG_MAX);
  return out;
}
// 오래된 날(2년 넘게 지난 날)은 할 일별 나눔을 지워 저장 크기를 줄임 (합계·뽀모도로 수는 남음)
export function compact(st, now) {
  const cut = dayKey(now - 730 * DAY);
  for (const k in st.days) if (k < cut && Object.keys(st.days[k].t).length) st.days[k].t = {};
}
export { DAY };
