// 케모미미 집중 타이머: 할 일 목록 (DOM 없음, 노드에서 돌아감)
// task = { id, title, est: 예상 뽀모도로 수, done: 끝낸 뽀모도로 수, ms: 집중한 ms, ok: 다 했음, at: 만든 시각 }
// names = { id: 제목 } — 지운 할 일도 통계에 이름이 나오게 남겨 둠

export const TITLE_MAX = 80;

let seq = 0;
export function newId(now) { return 't' + now.toString(36) + (seq++ % 36).toString(36); }

export function add(L, title, est, now) {
  title = String(title || '').trim().slice(0, TITLE_MAX);
  if (!title) return null;
  const t = { id: newId(now), title, est: clampEst(est), done: 0, ms: 0, ok: false, at: now };
  // 안 끝낸 일 맨 뒤 (끝낸 일보다 앞)
  const i = L.tasks.findIndex((x) => x.ok);
  if (i < 0) L.tasks.push(t); else L.tasks.splice(i, 0, t);
  L.names[t.id] = title;
  return t;
}

export function clampEst(n) { return Math.max(0, Math.min(20, Math.round(+n || 0))); }
export function find(L, id) { return L.tasks.find((t) => t.id === id) || null; }

export function rename(L, id, title) {
  const t = find(L, id); title = String(title || '').trim().slice(0, TITLE_MAX);
  if (!t || !title) return false;
  t.title = title; L.names[id] = title; return true;
}

export function setEst(L, id, est) { const t = find(L, id); if (t) t.est = clampEst(est); return t; }

// 끝냄/다시: 끝낸 일은 목록 아래로
export function toggleDone(L, id) {
  const t = find(L, id); if (!t) return null;
  t.ok = !t.ok;
  const i = L.tasks.indexOf(t); L.tasks.splice(i, 1);
  if (t.ok) L.tasks.push(t);
  else { const j = L.tasks.findIndex((x) => x.ok); if (j < 0) L.tasks.push(t); else L.tasks.splice(j, 0, t); }
  if (t.ok && L.cur === id) L.cur = '';
  return t;
}

export function remove(L, id) {
  const i = L.tasks.findIndex((t) => t.id === id); if (i < 0) return false;
  L.tasks.splice(i, 1); if (L.cur === id) L.cur = '';
  return true;
}

// 한 칸 위/아래로 (d = -1 | 1)
export function move(L, id, d) {
  const i = L.tasks.findIndex((t) => t.id === id), j = i + d;
  if (i < 0 || j < 0 || j >= L.tasks.length) return false;
  [L.tasks[i], L.tasks[j]] = [L.tasks[j], L.tasks[i]];
  return true;
}

// 끌어서 옮기기: from 자리의 일을 to 자리로
export function moveTo(L, from, to) {
  if (from === to || from < 0 || from >= L.tasks.length) return false;
  to = Math.max(0, Math.min(L.tasks.length - 1, to));
  const [t] = L.tasks.splice(from, 1); L.tasks.splice(to, 0, t);
  return true;
}

export function clearDone(L) { const n = L.tasks.length; L.tasks = L.tasks.filter((t) => !t.ok); return n - L.tasks.length; }

// 집중 기록이 들어오면 지금 하는 일에 더함
export function credit(L, id, ev) {
  const t = find(L, id); if (!t) return null;
  t.ms += Math.max(0, Math.round(ev.ms)); if (ev.done) t.done++;
  return t;
}

export function left(L) {
  let est = 0, done = 0;
  for (const t of L.tasks) if (!t.ok) { est += t.est; done += Math.min(t.done, t.est); }
  return { est, done, rest: Math.max(0, est - done), open: L.tasks.filter((t) => !t.ok).length };
}

export function normalize(L) {
  const out = { tasks: [], names: {}, cur: '' };
  if (L && Array.isArray(L.tasks)) {
    for (const t of L.tasks) {
      if (!t || !t.id || !t.title) continue;
      out.tasks.push({ id: String(t.id), title: String(t.title).slice(0, TITLE_MAX), est: clampEst(t.est), done: Math.max(0, t.done | 0), ms: Math.max(0, +t.ms || 0), ok: !!t.ok, at: +t.at || 0 });
    }
  }
  if (L && L.names && typeof L.names === 'object') for (const k in L.names) out.names[k] = String(L.names[k]).slice(0, TITLE_MAX);
  for (const t of out.tasks) out.names[t.id] = t.title;
  out.cur = L && out.tasks.some((t) => t.id === L.cur && !t.ok) ? L.cur : '';
  return out;
}
