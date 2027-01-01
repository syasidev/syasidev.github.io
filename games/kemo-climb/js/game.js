// 토토의 구름 탑: 한 판 진행 (노드에서도 돌아감). 화면은 main.js
import { TOWER } from './tower.js';
import { TILE, COLS, FH, PW, PHT, PH, DT, tick, support, floorOf, cell } from './physics.js';
import { NF, FRIENDS, M_PER_PX } from './data.js';

export const GROUND_Y = TOWER.start.y + PHT;       // 맨 아래 바닥 (높이 0m)
export const TOP_M = Math.round((GROUND_Y - TOWER.goal.y) * M_PER_PX);
export const heightOf = (y) => Math.max(0, (GROUND_Y - (y + PHT)) * M_PER_PX);
export const FALL_MIN = 6 * TILE;                    // 이만큼 넘게 아래로 내려앉으면 '떨어짐'

export function makeWorld() {
  const W = { rows: TOWER.rows, H: TOWER.rows.length, NF, info: TOWER.info, clouds: new Map() };
  W.gone = (c, r) => { const s = W.clouds.get(r * COLS + c); return !!s && s.gone > 0; };
  return W;
}

// 가짜 벽 묶음 (이어진 F 칸) → 번호
export const FAKE = (() => {
  const id = new Map(); let n = 0;
  const rows = TOWER.rows;
  for (let r = 0; r < rows.length; r++) for (let c = 0; c < COLS; c++) {
    if (rows[r][c] !== 'F' || id.has(r * COLS + c)) continue;
    const st = [[c, r]]; id.set(r * COLS + c, n);
    while (st.length) {
      const [a, b] = st.pop();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = a + dx, y = b + dy;
        if (y < 0 || y >= rows.length || x < 0 || x >= COLS || rows[y][x] !== 'F' || id.has(y * COLS + x)) continue;
        id.set(y * COLS + x, n); st.push([x, y]);
      }
    }
    n++;
  }
  return id;
})();

export function newRun(mode) {
  const s = TOWER.start;
  return {
    mode, W: makeWorld(),
    p: { x: s.x, y: s.y, vx: 0, vy: 0, ground: true, ch: -1, face: 1, hold: false, top: s.y, from: s.y },
    t: 0, jumps: 0, falls: 0, fallM: 0, maxH: 0, bigFall: 0,
    stars: TOWER.stars.map(() => false), talked: {}, flag: 0, rev: [], done: false, land: 0
  };
}

export function serialize(G) {
  const p = G.p;
  return { mode: G.mode, p: { x: p.x, y: p.y, vx: p.vx, vy: p.vy, ground: p.ground, face: p.face, top: p.top, from: p.from },
    t: Math.round(G.t * 100) / 100, jumps: G.jumps, falls: G.falls, fallM: Math.round(G.fallM * 10) / 10, maxH: G.maxH, bigFall: G.bigFall,
    stars: G.stars.map((v) => v ? 1 : 0), talked: G.talked, flag: G.flag, rev: G.rev, done: G.done };
}
export function restore(o) {
  const G = newRun(o.mode);
  Object.assign(G.p, o.p, { ch: -1, hold: false });
  for (const k of ['t', 'jumps', 'falls', 'fallM', 'maxH', 'bigFall', 'flag', 'done']) if (o[k] != null) G[k] = o[k];
  G.stars = TOWER.stars.map((_, i) => !!(o.stars && o.stars[i]));
  G.talked = o.talked || {};
  G.rev = o.rev || [];
  return G;
}

export const bodyFloor = (p) => floorOf(TOWER_W, p.y + PHT / 2);
const TOWER_W = { NF };

// 한 걸음 (1/120초). 돌려주는 값: 일어난 일 목록 [{type, ...}]
export function step(G, inp) {
  const W = G.W, p = G.p, out = [];
  if (G.done) return out;
  G.t += DT;
  // 꺼지는 구름 시계
  for (const [k, s] of W.clouds) {
    if (s.t > 0) { s.t -= DT; if (s.t <= 0) { s.gone = PH.cloudBack; out.push({ type: 'poof', c: k % COLS, r: Math.floor(k / COLS) }); } }
    else if (s.gone > 0) { s.gone -= DT; if (s.gone <= 0) W.clouds.delete(k); }
  }
  const wasGround = p.ground, f0 = bodyFloor(p);
  const ev = tick(W, p, inp);
  for (const e of ev) {
    if (e === 'jump') { G.jumps++; out.push({ type: 'jump', power: Math.abs(p.vy) }); }
    else if (e === 'land') {
      const drop = p.y - p.from;
      if (drop > FALL_MIN) {
        G.falls++; G.fallM += drop * M_PER_PX;
        G.bigFall = Math.max(G.bigFall, drop * M_PER_PX);
        out.push({ type: 'fall', m: drop * M_PER_PX, floors: f0 - bodyFloor({ y: p.from }) });
      } else out.push({ type: 'land', hard: (p.y - p.top) > 5 * TILE });
    }
    else out.push({ type: e });
  }
  // 구름 밟기
  if (p.ground) {
    const r = Math.round((p.y + PHT) / TILE);
    const c0 = Math.floor(p.x / TILE), c1 = Math.floor((p.x + PW - 0.001) / TILE);
    for (let c = c0; c <= c1; c++) if (cell(W, c, r) === 'C' && !W.clouds.has(r * COLS + c)) {
      // 이어진 구름 한 덩이가 같이 꺼짐
      let a = c, b = c;
      while (cell(W, a - 1, r) === 'C') a--;
      while (cell(W, b + 1, r) === 'C') b++;
      for (let x = a; x <= b; x++) if (!W.clouds.has(r * COLS + x)) W.clouds.set(r * COLS + x, { t: PH.cloudT, gone: 0 });
      out.push({ type: 'cloud' });
    }
  }
  // 가짜 벽 들키기
  {
    const c0 = Math.floor(p.x / TILE), c1 = Math.floor((p.x + PW - 0.001) / TILE);
    const r0 = Math.floor(p.y / TILE), r1 = Math.floor((p.y + PHT - 0.001) / TILE);
    for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) {
      const id = FAKE.get(r * COLS + c);
      if (id != null && !G.rev.includes(id)) { G.rev.push(id); out.push({ type: 'secret' }); }
    }
  }
  // 높이
  const h = heightOf(p.y);
  if (h > G.maxH) G.maxH = h;
  // 별 조각
  const cx = p.x + PW / 2, cy = p.y + PHT / 2;
  TOWER.stars.forEach((s, i) => {
    if (!G.stars[i] && Math.abs(cx - s.x) < 12 && Math.abs(cy - s.y) < 14) { G.stars[i] = true; out.push({ type: 'star', i }); }
  });
  const fl = bodyFloor(p);
  if (fl !== f0) out.push({ type: 'floor', f: fl, up: fl > f0 });
  // 친구
  if (p.ground) for (const n of TOWER.npcs) {
    if (G.talked[n.id]) continue;
    if (Math.abs(cx - n.x) < 44 && Math.abs(p.y + PHT - n.y) < 20) { G.talked[n.id] = 1; out.push({ type: 'talk', id: n.id }); }
  }
  // 쉬운 모드 깃발
  if (G.mode === 'easy') {
    if (p.ground && fl > G.flag) { G.flag = fl; out.push({ type: 'flag', f: fl }); }
    if (fl < G.flag) {
      const F = TOWER.flags[G.flag];
      const drop = F.y - p.y;
      Object.assign(p, { x: F.x, y: F.y, vx: 0, vy: 0, ground: true, ch: -1, top: F.y, from: F.y });
      G.falls++; G.fallM += Math.max(0, -drop) * M_PER_PX;
      out.push({ type: 'warp', f: G.flag });
    }
  }
  // 꼭대기
  if (p.ground && Math.abs(cx - TOWER.goal.x) < 26 && Math.abs(p.y + PHT - TOWER.goal.y) < 2) { G.done = true; out.push({ type: 'goal' }); }
  return out;
}
