// 루의 달그림자 성: 몸 움직임 (게임과 노드 검사기가 같이 씀). 단위는 타일, 초. 한 번 = 1/60초
import { TL, tileAt, setTile } from './world.js';
export const DT = 1 / 60;
export const PH = {
  G: 47, MAXF: 22, RUN: 7.5, ACC_G: 90, ACC_A: 55,
  JV: 19.2,      // 기본 점프: 약 3.9칸
  JVH: 23,       // 높이 뛰기: 약 5.6칸 (이단까지 약 8.2칸)
  DJV: 15.5,     // 이단 점프: 약 2.55칸 더 (모두 약 6.5칸)
  CUT: 0.45, COY: 0.09, BUF: 0.12,
  WSLIDE: 4, WJX: 8.5, WJY: 16, WJLOCK: 0.15,
  DASHV: 22, DASHT: 0.17, DASHCD: 0.38,
  SLAMV: 28,
  SWIM: 5, SWG: 9, SWMAXF: 3.5, STROKE: 8.5, SWUP: 4.5
};
export function newBody(x, y, w = 0.7, h = 1.45) {
  return { x, y, w, h, vx: 0, vy: 0, face: 1, ground: false, wall: 0, wallSide: 0, wallC: 0, coy: 0, buf: 0, jumps: 1, airDash: 1, dashT: 0, dashCd: 0, slam: false, cut: false, wet: false, drop: 0, lock: 0, onOne: false };
}
const S = TL;
export function solidFor(w, t, p) {
  switch (t) {
    case S.SOLID: case S.CRACK: case S.BREAK: case S.ICE: case S.SLICK: case S.DOOR: case S.GATE: case S.VOID: return true;
    case S.CURTAIN: return !(p && p.dashT > 0);
    case S.BDOOR: return !!w.lock;
    default: return false;
  }
}
const climbable = (t) => t === S.SOLID || t === S.CRACK || t === S.BREAK || t === S.ICE || t === S.DOOR || t === S.GATE || t === S.VOID;
export function waterAt(w, x, y) { return tileAt(w, Math.floor(x), Math.floor(y)) === S.WATER; }
function rectSolid(w, p, x0, y0, x1, y1) {
  for (let ty = Math.floor(y0); ty <= Math.floor(y1 - 1e-6); ty++)
    for (let tx = Math.floor(x0); tx <= Math.floor(x1 - 1e-6); tx++) if (solidFor(w, tileAt(w, tx, ty), p)) return true;
  return false;
}
export function touchingWall(w, p, dir) {
  const x = Math.floor(dir > 0 ? p.x + p.w + 0.06 : p.x - 0.06);
  for (let ty = Math.floor(p.y + 0.25); ty <= Math.floor(p.y + p.h - 0.25); ty++) if (climbable(tileAt(w, x, ty))) return true;
  return false;
}
const app = (v, t, a) => v < t ? Math.min(t, v + a) : Math.max(t, v - a);

// inp: { x, y(-1 위 / 1 아래), jump(이번에 누름), held(누르고 있음), dash, slam }
// ab: { dash, double, wall, slam, swim, high }
// ev: 일어난 일 배열 (없어도 됨). 'crack' 은 [kind, tx, ty]
export function step(w, p, inp, ab, ev) {
  if (p.dashCd > 0) p.dashCd -= DT;
  if (p.lock > 0) p.lock -= DT;
  if (p.drop > 0) p.drop -= DT;
  if (p.coy > 0) p.coy -= DT;
  if (p.wallC > 0) p.wallC -= DT;
  if (inp.jump) p.buf = PH.BUF; else if (p.buf > 0) p.buf -= DT;
  const cx = p.x + p.w / 2;
  const wet = waterAt(w, cx, p.y + p.h * 0.6);
  p.wet = wet;
  const swim = wet && ab.swim;
  // 아래 찍기
  if (inp.slam && ab.slam && !p.ground && !p.slam && !wet) { p.slam = true; p.dashT = 0; if (ev) ev.push('slam'); }
  // 대시
  if (inp.dash && ab.dash && p.dashCd <= 0 && !p.slam && (p.ground || p.airDash > 0 || swim)) {
    if (inp.x) p.face = inp.x;
    p.dashT = PH.DASHT; p.dashCd = PH.DASHCD;
    if (!p.ground && !swim) p.airDash--;
    if (ev) ev.push('dash');
  }
  if (p.dashT > 0) {
    p.dashT -= DT; p.vx = p.face * PH.DASHV; p.vy = 0;
    if (p.dashT <= 0) {
      // 장막 안에서 끝나면 빠져나올 때까지 계속
      if (rectSolid(w, null, p.x, p.y, p.x + p.w, p.y + p.h)) p.dashT = DT;
      else p.vx = p.face * PH.RUN;
    }
  } else if (p.slam) {
    p.vx = 0; p.vy = PH.SLAMV;
  } else if (swim) {
    if (p.lock <= 0) { p.vx = app(p.vx, inp.x * PH.SWIM, 40 * DT); if (inp.x) p.face = inp.x; }
    p.vy += PH.SWG * DT;
    if (inp.y < 0) p.vy = app(p.vy, -PH.SWUP, 30 * DT);
    if (p.buf > 0) {
      const head = waterAt(w, cx, p.y + 0.2);
      p.vy = head ? -PH.STROKE : -(ab.high ? PH.JVH : PH.JV) * 0.92;
      p.buf = 0; p.cut = !head;
      if (ev) ev.push(head ? 'swim' : 'jump');
    }
    if (p.vy > PH.SWMAXF) p.vy = PH.SWMAXF;
    p.jumps = 1; p.airDash = 1; p.wall = 0;
  } else {
    if (p.lock <= 0) {
      p.vx = app(p.vx, inp.x * PH.RUN, (p.ground ? PH.ACC_G : PH.ACC_A) * DT);
      if (inp.x) p.face = inp.x;
    }
    p.vy += PH.G * DT;
    p.wall = 0;
    if (ab.wall && !p.ground && inp.x && p.lock <= 0 && touchingWall(w, p, inp.x)) {
      p.wall = inp.x; p.wallSide = inp.x; p.wallC = 0.1; p.jumps = 1; p.airDash = 1;
      if (p.vy > PH.WSLIDE) p.vy = PH.WSLIDE;
    }
    if (p.vy > PH.MAXF) p.vy = PH.MAXF;
    if (p.buf > 0) {
      if (inp.y > 0 && p.ground && p.onOne) { p.drop = 0.22; p.buf = 0; p.ground = false; }
      else if (p.ground || p.coy > 0) { p.vy = -(ab.high ? PH.JVH : PH.JV); p.cut = true; p.buf = 0; p.coy = 0; p.ground = false; if (ev) ev.push('jump'); }
      else if (ab.wall && p.wallC > 0) { p.vy = -PH.WJY; p.vx = -p.wallSide * PH.WJX; p.face = -p.wallSide; p.lock = PH.WJLOCK; p.cut = true; p.buf = 0; p.wallC = 0; p.wall = 0; if (ev) ev.push('walljump'); }
      else if (ab.double && p.jumps > 0) { p.vy = -PH.DJV; p.jumps = 0; p.cut = true; p.buf = 0; if (ev) ev.push('double'); }
    }
    if (p.cut && !inp.held && p.vy < 0) { p.vy *= PH.CUT; p.cut = false; }
    if (p.vy >= 0) p.cut = false;
  }
  // 가로 이동
  let nx = p.x + p.vx * DT, hitX = 0;
  if (p.vx > 0) {
    const tx = Math.floor(nx + p.w - 1e-6);
    if (colSolid(w, p, tx, p.y, p.y + p.h)) { nx = tx - p.w; hitX = 1; }
  } else if (p.vx < 0) {
    const tx = Math.floor(nx);
    if (colSolid(w, p, tx, p.y, p.y + p.h)) { nx = tx + 1; hitX = -1; }
  }
  p.x = nx;
  if (hitX) { p.vx = 0; if (p.dashT > 0) p.dashT = 0; }
  // 세로 이동
  const wasGround = p.ground;
  let ny = p.y + p.vy * DT, landed = false;
  p.onOne = false;
  if (p.vy > 0) {
    const bot = p.y + p.h, nb = ny + p.h, ty = Math.floor(nb - 1e-6);
    {
      let stop = false, one = false;
      for (let tx = Math.floor(p.x); tx <= Math.floor(p.x + p.w - 1e-6); tx++) {
        const t = tileAt(w, tx, ty);
        if (t === S.CRACK && p.slam) { setTile(w, tx, ty, S.AIR); if (ev) ev.push(['crack', tx, ty]); continue; }
        if (solidFor(w, t, p)) stop = true;
        else if (t === S.ONE && p.drop <= 0 && bot <= ty + 0.02) { stop = true; one = true; }
      }
      if (stop) { ny = ty - p.h; landed = true; p.onOne = one; }
    }
  } else if (p.vy < 0) {
    const ty = Math.floor(ny);
    for (let tx = Math.floor(p.x); tx <= Math.floor(p.x + p.w - 1e-6); tx++) if (solidFor(w, tileAt(w, tx, ty), p)) { ny = ty + 1; p.vy = 0; break; }
  }
  p.y = ny;
  if (landed) {
    p.vy = 0; p.ground = true; p.jumps = 1; p.airDash = 1;
    if (p.slam) { p.slam = false; if (ev) ev.push('slamLand'); }
    else if (!wasGround && ev) ev.push('land');
  } else {
    if (wasGround && p.vy >= 0) p.coy = PH.COY;
    p.ground = false;
  }
  // 위험
  const i = 0.18;
  for (let ty = Math.floor(p.y + i); ty <= Math.floor(p.y + p.h - i); ty++)
    for (let tx = Math.floor(p.x + i); tx <= Math.floor(p.x + p.w - i); tx++)
      if (tileAt(w, tx, ty) === S.SPIKE) { if (ev) ev.push('spike'); return 'spike'; }
  if (wet && !ab.swim) { if (ev) ev.push('drown'); return 'drown'; }
  return null;
}
function colSolid(w, p, tx, y0, y1) {
  for (let ty = Math.floor(y0); ty <= Math.floor(y1 - 1e-6); ty++) if (solidFor(w, tileAt(w, tx, ty), p)) return true;
  return false;
}
// 몸이 지금 벽 안에 있는지 (문이 닫히거나 할 때)
export function stuck(w, p) { return rectSolid(w, p, p.x, p.y, p.x + p.w, p.y + p.h); }
