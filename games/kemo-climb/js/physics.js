// 토토의 구름 탑: 몸 움직임 (게임과 노드 검사기 tools/check.mjs가 같이 씀)
// 단위는 논리 픽셀(칸 하나 = 16), 시간은 1/120초 한 걸음(STEP).
// 모아 뛰기: 땅에서 누르고 있으면 힘이 모이고, 떼는 순간 정한 방향으로 뛴다. 공중에서는 방향을 못 바꾼다.

export const TILE = 16, COLS = 20, FH = 28;         // 층 하나 = 20칸 × 28칸
export const PW = 10, PHT = 14;                      // 토토 몸 (가로, 세로)
export const DT = 1 / 120;
export const PH = {
  g: 1100,          // 중력
  fall: 600,        // 가장 빠른 낙하
  vx: 105,          // 뛸 때 옆 속도 (힘과 상관없이 같음)
  v0: 170, v1: 440, // 힘 0일 때와 가득일 때 위로 속도 (가득 = 약 5.5칸)
  chMax: 72,        // 힘이 가득 차는 걸음 수 (0.6초)
  walk: 55,         // 걷기
  wallB: 0.55,      // 벽에 부딪히면 옆 속도가 거꾸로 이만큼
  mush: 480,        // 버섯에 닿으면 튀어 오르는 속도 (약 6.5칸)
  mushB: 0.95,      // 버섯 옆면은 더 세게 튕김
  iceKeep: 0.92,    // 얼음에 내리면 옆 속도를 이만큼 가지고 미끄러짐
  iceDec: 150,      // 얼음 위 감속 (가득 뛰고 내리면 약 2칸 미끄러짐)
  iceAcc: 110,      // 얼음 위 걷기 가속
  vxMax: 220,       // 바람으로 붙는 옆 속도 한도
  cloudT: 0.95,     // 꺼지는 구름: 밟고 이만큼 지나면 사라짐
  cloudBack: 2.6    // 사라진 구름이 돌아오는 데 걸리는 시간
};

// 칸 종류
// '.' 빈칸  '#' 바위  'I' 얼음  'M' 버섯(위에 닿으면 튀어 오름, 누르고 있으면 멈춤)
// '-' 나뭇가지 발판(아래에서는 지나감)  'C' 꺼지는 구름(아래에서는 지나감)
// 'F' 가짜 벽(바위처럼 보이지만 지나감, 숨은 길)
export const FULL = { '#': 1, 'I': 1, 'M': 1 };
export const ONEWAY = { '-': 1, 'C': 1 };

// 세계: { rows: [문자열], H: 전체 줄 수, NF: 층 수, info: [층마다 {wind, g}], gone(c, r) }
export function cell(W, c, r) {
  if (c < 0 || c >= COLS) return '#';
  if (r < 0) return '.';
  if (r >= W.H) return '#';
  return W.rows[r][c];
}
function full(W, c, r) { return !!FULL[cell(W, c, r)]; }
function oneway(W, c, r) { const t = cell(W, c, r); return t === '-' || (t === 'C' && !(W.gone && W.gone(c, r))); }

// y(위쪽 0)가 있는 층 번호 (0 = 맨 아래 층)
export function floorOf(W, y) { return Math.max(0, Math.min(W.NF - 1, W.NF - 1 - Math.floor(y / (FH * TILE)))); }
export function floorInfo(W, y) { return W.info[floorOf(W, y + PHT / 2)] || { wind: 0, g: 1 }; }

// 발 아래 받침 칸: 있으면 그 칸 종류, 없으면 ''
export function support(W, p) {
  const fy = p.y + PHT;
  const r = Math.floor(fy / TILE + 1e-6);
  if (Math.abs(fy - r * TILE) > 0.01) return '';
  const c0 = Math.floor(p.x / TILE), c1 = Math.floor((p.x + PW - 0.001) / TILE);
  const mid = Math.floor((p.x + PW / 2) / TILE);
  let got = '', midT = '';
  for (let c = c0; c <= c1; c++) {
    if (full(W, c, r) || oneway(W, c, r)) { const t = cell(W, c, r); if (!got || t === '#') got = t; if (c === mid) midT = t; }
  }
  if (!got) return '';
  // 바위가 하나라도 있으면 바위, 아니면 가운데 칸
  return got === '#' ? '#' : (midT || got);
}

export function newBody(x, y) { return { x, y, vx: 0, vy: 0, ground: true, ch: -1, face: 1, hold: false, top: y, from: y }; }

// 뛰기: power 0~1, dir -1/0/1
export function launch(p, power, dir) {
  p.vy = -(PH.v0 + (PH.v1 - PH.v0) * power);
  p.vx = dir * PH.vx;
  if (dir) p.face = dir;
  p.ground = false; p.ch = -1; p.top = p.y; p.from = p.y;
}

// 옆으로 움직이기. 부딪히면 true
function moveX(W, p, dx) {
  if (!dx) return false;
  let nx = p.x + dx;
  const r0 = Math.floor(p.y / TILE), r1 = Math.floor((p.y + PHT - 0.001) / TILE);
  if (dx > 0) {
    const c = Math.floor((nx + PW - 0.001) / TILE);
    for (let r = r0; r <= r1; r++) if (full(W, c, r)) { p.x = c * TILE - PW; return cell(W, c, r) || true; }
  } else {
    const c = Math.floor(nx / TILE);
    for (let r = r0; r <= r1; r++) if (full(W, c, r)) { p.x = (c + 1) * TILE; return cell(W, c, r) || true; }
  }
  p.x = nx;
  return false;
}

// 한 걸음. inp = { walk: -1/0/1, c: 누르고 있나, dir: 뗄 때 방향 -1/0/1 }
// 돌려주는 값: 일어난 일 목록 ('jump', 'land', 'bump', 'mush', 'ceil', 'slide')
export function tick(W, p, inp) {
  const ev = [];
  p.hold = !!inp.c;
  if (p.ground) {
    const sup = support(W, p);
    const ice = sup === 'I';
    if (p.lock && !inp.c) p.lock = false;
    if (inp.c && p.lock) {
      // 버섯 위에 붙잡은 뒤에는 한 번 떼었다가 다시 눌러야 힘이 모임
      if (ice) p.vx = approach(p.vx, 0, PH.iceDec * DT); else p.vx = 0;
    } else if (inp.c) {
      if (p.ch < 0) p.ch = 0;
      p.ch = Math.min(PH.chMax, p.ch + 1);
      if (inp.dir) p.face = inp.dir;
      if (ice) p.vx = approach(p.vx, 0, PH.iceDec * DT); else p.vx = 0;
    } else if (p.ch >= 0) {
      launch(p, p.ch / PH.chMax, inp.dir || 0);
      ev.push('jump');
    } else {
      const w = inp.walk || 0;
      if (w) p.face = w;
      if (ice) p.vx = w ? approach(p.vx, w * PH.walk, PH.iceAcc * DT) : approach(p.vx, 0, PH.iceDec * DT);
      else p.vx = w * PH.walk;
    }
    if (p.ground) {
      if (moveX(W, p, p.vx * DT)) p.vx = 0;
      if (!support(W, p)) { p.ground = false; p.vy = 0; p.ch = -1; p.top = p.y; p.from = p.y; }
      return ev;
    }
  }
  // 공중
  const fi = floorInfo(W, p.y);
  p.vy = Math.min(PH.fall, p.vy + PH.g * fi.g * DT);
  if (fi.wind) p.vx = Math.max(-PH.vxMax, Math.min(PH.vxMax, p.vx + fi.wind * DT));
  const hit = moveX(W, p, p.vx * DT);
  if (hit) { p.vx = -p.vx * (hit === 'M' ? PH.mushB : PH.wallB); ev.push(hit === 'M' ? 'mushside' : 'bump'); }
  const dy = p.vy * DT;
  const c0 = Math.floor(p.x / TILE), c1 = Math.floor((p.x + PW - 0.001) / TILE);
  if (dy > 0) {
    const oldB = p.y + PHT, ny = p.y + dy;
    const r = Math.floor((ny + PHT - 0.001) / TILE);
    let land = false;
    for (let c = c0; c <= c1; c++) if (full(W, c, r) || (oneway(W, c, r) && oldB <= r * TILE + 0.01)) { land = true; break; }
    if (land) {
      p.y = r * TILE - PHT;
      const sup = support(W, p);
      if (sup === 'M' && !p.hold) { p.vy = -PH.mush; p.top = p.y; ev.push('mush'); }
      else {
        p.ground = true; p.vy = 0; p.ch = -1; p.lock = !!p.hold;
        if (sup === 'I') { p.vx *= PH.iceKeep; if (Math.abs(p.vx) > 1) ev.push('slide'); } else p.vx = 0;
        ev.push('land');
      }
    } else p.y = ny;
  } else if (dy < 0) {
    const ny = p.y + dy;
    const r = Math.floor(ny / TILE);
    let bump = false;
    for (let c = c0; c <= c1; c++) if (full(W, c, r)) { bump = true; break; }
    if (bump) { p.y = (r + 1) * TILE; p.vy = 0; ev.push('ceil'); } else p.y = ny;
    if (p.y < p.top) p.top = p.y;
  }
  return ev;
}

function approach(v, t, d) { return v < t ? Math.min(t, v + d) : Math.max(t, v - d); }
