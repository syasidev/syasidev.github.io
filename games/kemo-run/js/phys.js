// 케모미미 별빛 달리기: 몸 움직임 (게임·검사기·봇이 같이 씀). 노드에서도 돌아감.
// 좌표: x는 오른쪽, y는 바닥(0)에서 위로. 1프레임 = 1/60초.
export const DT = 1 / 60;
export const PH = {
  G: 2700,        // 중력
  J1: 920,        // 첫 점프 (최고 약 157)
  J2: 820,        // 공중 점프 (+약 125)
  FAST: 2.3,      // 공중에서 미끄러지기를 누르면 빨리 떨어짐
  W: 30, H: 58, SH: 26, // 몸 너비·키·미끄러질 때 키
  GRACE: 18,      // 구덩이로 이만큼 빠지기 전까지는 점프 가능, 바닥에 걸치면 올라섬
  MAXFALL: 1500
};

// 친구 능력에 따른 몸 설정
export function bodyParams(o = {}) {
  return {
    J1: PH.J1 * (o.jump || 1), J2: PH.J2 * (o.jump || 1),
    jumps: o.jumps || 2,
    glide: o.glide || 0
  };
}

export function newBody() { return { y: 0, vy: 0, j: 0, gr: true, sl: false, dead: false, top: 0 }; }
export function cloneBody(b) { return { y: b.y, vy: b.vy, j: b.j, gr: b.gr, sl: b.sl, dead: b.dead, top: b.top }; }

// world: { floor(x0, x1) → bool, plats: [{x0, x1, top}] (x0 오름차순) }
// inp: { jp: 점프 누름(이번 프레임), sh: 미끄러지기 누르고 있음, jh: 점프 누르고 있음 }
// safe: 바닥이 늘 있는 것처럼 (거대화·질주 중)
// 돌려줌: 'jump' | 'jump2' | null (소리·세기용)
export function stepBody(b, inp, P, x, world, safe) {
  let ev = null;
  const f0 = x + 4, f1 = x + PH.W - 4;
  const hasFloor = safe || world.floor(f0, f1);
  if (inp.jp && b.j < P.jumps && b.y > -PH.GRACE) {
    b.vy = b.j === 0 ? P.J1 : P.J2;
    ev = b.j === 0 ? 'jump' : 'jump2';
    b.j++; b.gr = false; b.sl = false;
  }
  if (b.gr) {
    // 발밑이 아직 있나
    let ok = false;
    if (b.top === 0) ok = hasFloor;
    else for (const p of world.plats) { if (p.x0 > f1) break; if (p.x1 >= f0 && p.top === b.top) { ok = true; break; } }
    if (!ok) { b.gr = false; b.vy = 0; }
    else { b.sl = !!inp.sh; b.y = b.top; b.vy = 0; }
  }
  if (!b.gr) {
    b.sl = false;
    let g = PH.G;
    if (inp.sh) g *= PH.FAST;
    else if (P.glide && inp.jh && b.vy < 0) g *= P.glide;
    const py = b.y;
    b.vy = Math.max(-PH.MAXFALL, b.vy - g * DT);
    b.y += b.vy * DT;
    if (b.vy <= 0) {
      let land = null;
      if (hasFloor && b.y <= 0 && py >= -PH.GRACE) land = 0;
      for (const p of world.plats) {
        if (p.x0 > f1) break;
        if (p.x1 < f0) continue;
        if (py >= p.top - 0.01 && b.y <= p.top && (land === null || p.top > land)) land = p.top;
      }
      if (land !== null) { b.y = land; b.top = land; b.vy = 0; b.gr = true; b.j = 0; b.sl = !!inp.sh; }
    }
    if (!b.gr && b.y < -70) b.dead = true;
  }
  return ev;
}

// 몸 상자 (x0, y0, x1, y1). big: 거대화 배율
export function bodyBox(b, x, big = 1) {
  const h = (b.sl ? PH.SH : PH.H) * big, w = PH.W * big;
  return [x, b.y, x + w, b.y + h];
}
export const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
