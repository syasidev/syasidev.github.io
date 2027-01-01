// 케모미미 집중 타이머: 뽀모도로 상태 기계 (DOM 없음, 노드에서 돌아감)
// 시계는 늘 실제 시각(ms, Date.now) 기준. 돌아가는 동안은 끝나는 시각 end만 적어 두므로
// 탭을 닫거나 백그라운드여도 다시 열면 tick(now)가 그사이 끝난 단계를 모두 처리한다.
//
// tm = { ph: 'focus'|'short'|'long', run: bool, end: 끝나는 시각(돌 때), left: 남은 ms(멈췄을 때), n: 끝낸 집중 수(긴 휴식 계산용) }
// set = { focus, short, long: 분, every: 몇 번째 집중 뒤 긴 휴식, autoBreak, autoFocus }
// 함수는 tm을 바꾸고 일어난 일 목록(events)을 돌려준다:
//   { type: 'focus', ms, at, done }  집중한 시간 (done = 끝까지 해서 뽀모도로 1개)
//   { type: 'end', ph, next, at, auto }  한 단계가 끝남 (알림·소리용)

export const PHASES = ['focus', 'short', 'long'];
export const MIN_CREDIT = 60 * 1000; // 중간에 그만둔 집중은 1분 넘게 했을 때만 기록

export const DEFAULT_SET = { focus: 25, short: 5, long: 15, every: 4, autoBreak: true, autoFocus: false };

export function dur(set, ph) {
  const m = ph === 'focus' ? set.focus : ph === 'short' ? set.short : set.long;
  return Math.round(Math.max(1, Math.min(180, +m || 1)) * 60000);
}

export function create(set) { return { ph: 'focus', run: false, end: 0, left: dur(set, 'focus'), n: 0 }; }

export function remaining(tm, now) { return tm.run ? Math.max(0, tm.end - now) : tm.left; }
export function elapsed(tm, set, now) { return Math.max(0, dur(set, tm.ph) - remaining(tm, now)); }
export function progress(tm, set, now) { return Math.min(1, elapsed(tm, set, now) / dur(set, tm.ph)); }

// 다음 단계: 집중을 끝냈으면 every번마다 긴 휴식
export function nextPhase(tm, set) {
  if (tm.ph !== 'focus') return 'focus';
  return tm.n > 0 && tm.n % Math.max(1, set.every) === 0 ? 'long' : 'short';
}

export function start(tm, now) {
  if (tm.run) return [];
  if (tm.left <= 0) tm.left = 1;
  tm.run = true; tm.end = now + tm.left;
  return [];
}

export function pause(tm, now) {
  if (!tm.run) return [];
  tm.left = Math.max(0, tm.end - now); tm.run = false;
  return [];
}

export function toggle(tm, now) { return tm.run ? pause(tm, now) : start(tm, now); }

// 지금 단계를 중간에 그만둘 때 집중한 만큼 기록
function credit(tm, set, now) {
  if (tm.ph !== 'focus') return [];
  const ms = elapsed(tm, set, now);
  return ms >= MIN_CREDIT ? [{ type: 'focus', ms, at: now, done: false }] : [];
}

function enter(tm, set, ph, run, t0) {
  tm.ph = ph; tm.run = run;
  if (run) tm.end = t0 + dur(set, ph); else { tm.left = dur(set, ph); tm.end = 0; }
}

// 처음으로 (같은 단계, 멈춤)
export function reset(tm, set, now) {
  const ev = credit(tm, set, now);
  enter(tm, set, tm.ph, false, now);
  return ev;
}

// 건너뛰기: 끝까지 안 했으니 뽀모도로로 안 세고 다음 단계로 (멈춘 채). 집중 → 짧은 휴식, 휴식 → 집중
export function skip(tm, set, now) {
  const ev = credit(tm, set, now);
  enter(tm, set, tm.ph === 'focus' ? 'short' : 'focus', false, now);
  return ev;
}

// 단계를 직접 고름
export function choose(tm, set, ph, now) {
  if (!PHASES.includes(ph)) return [];
  const ev = credit(tm, set, now);
  enter(tm, set, ph, false, now);
  return ev;
}

// 설정이 바뀌면: 멈춰 있고 아직 시작 안 한 단계는 새 길이로
export function applySettings(tm, oldSet, set) {
  if (!tm.run && tm.left === dur(oldSet, tm.ph)) tm.left = dur(set, tm.ph);
  if (!tm.run && tm.left > dur(set, tm.ph)) tm.left = dur(set, tm.ph);
}

// 시간이 흐른 것을 반영. 끝난 단계를 차례로 처리 (자동 이어 하기면 끝난 시각부터 다음 단계가 이미 흐른 것으로)
export function tick(tm, set, now) {
  const out = [];
  let guard = 0;
  while (tm.run && tm.end <= now && guard++ < 2000) {
    const at = tm.end, ph = tm.ph;
    if (ph === 'focus') { tm.n++; out.push({ type: 'focus', ms: dur(set, 'focus'), at, done: true }); }
    const next = ph === 'focus' ? nextPhase(tm, set) : 'focus';
    const auto = next === 'focus' ? !!set.autoFocus : !!set.autoBreak;
    out.push({ type: 'end', ph, next, at, auto });
    enter(tm, set, next, auto, at);
  }
  return out;
}

// 저장에서 읽은 값 고치기
export function normalize(tm, set) {
  if (!tm || typeof tm !== 'object' || !PHASES.includes(tm.ph)) return create(set);
  const d = dur(set, tm.ph);
  return {
    ph: tm.ph, run: !!tm.run && Number.isFinite(tm.end) && tm.end > 0,
    end: +tm.end || 0, left: Math.max(0, Math.min(d, Number.isFinite(tm.left) ? tm.left : d)),
    n: Math.max(0, tm.n | 0)
  };
}

export function fmtClock(ms) {
  const s = Math.ceil(ms / 1000), m = Math.floor(s / 60), r = s % 60;
  return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
}
