// 저장. 장소에 도착할 때만 자동 저장한다 (죽기 직전 저장으로 결과를 다시 뽑는 꼼수 방지).
export const SAVE_KEY = 'nabi_survival_save_v1';
export const BEST_KEY = 'nabi_survival_best';

export function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    return s && s.v === 1 && s.place ? s : null;
  } catch (e) { return null; }
}

export function writeSave(run) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(run)); } catch (e) {}
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
}

// 최고 기록: d = 생존 일수, k = 처치 수, e = 탐험한 장소 수
export function loadBest() {
  try { return JSON.parse(localStorage.getItem(BEST_KEY)) || null; } catch (e) { return null; }
}

export function updateBest(run) {
  const b = loadBest();
  if (!b || run.day > b.d || (run.day === b.d && run.kills > b.k)) {
    try { localStorage.setItem(BEST_KEY, JSON.stringify({ d: run.day, k: run.kills, e: run.explored })); } catch (e) {}
    return true;
  }
  return false;
}
