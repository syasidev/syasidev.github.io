// 케모미미 달빛 격투대회: 컴퓨터 상대. lv 0(느긋함) ~ 1(매서움)
import { canAct, grounded, firstHit, guarding, GAUGE } from './game.js';

export function newAI(lv, seed = 1) {
  let t = seed >>> 0;
  const rnd = () => { t = (t + 0x6D2B79F5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
  return { lv, rnd, plan: 'wait', t: 20, guard: 0, seen: '', wait: 0, jump: 0, chain: -1, go: false, press: null, mash: 0, opSeq: 0 };
}
const inR = (r, d) => r && d >= r[0] && d <= r[1];

export function think(ai, g, me) {
  const inp = decide(ai, g, me);
  // 막는 동안에도 누르던 방향은 그대로 (방향을 뗐다 누르면 뜻하지 않게 대시가 나간다)
  if (inp.g && !inp.x) inp.x = ai.lx || 0;
  ai.lx = inp.x;
  return inp;
}
function decide(ai, g, me) {
  const inp = { x: 0, up: false, down: false, g: false, a: false, b: false, s: false, u: false };
  if (g.phase !== 'fight') return inp;
  const op = g.p[1 - me.side], lv = ai.lv, R = ai.rnd, H = me.hero, T = H.ai;
  const d = Math.abs(op.x - me.x), to = op.x >= me.x ? 1 : -1;
  const tap = (k, dir = 0) => { inp[k] = true; if (dir) inp.x = dir; };
  const low = (k) => { inp[k] = true; inp.down = true; }; // 앉아서 쓰는 기술

  // 상대가 약 버튼만 연달아 누르는지 기억해 둔다
  if (op.seq !== ai.opSeq) { ai.opSeq = op.seq; if (op.key === 'l1' || op.key === 'cl') ai.mash = Math.min(5, ai.mash + 1); else if (op.key && op.key[0] !== 'l' && op.key !== 'cl2') ai.mash = Math.max(0, ai.mash - 0.7); }
  ai.mash = Math.max(0, ai.mash - 0.004);

  // 이어 치기: 맞았으면 다음 기술로
  if (me.st === 'move') {
    if (me.conn && ai.chain !== me.seq) { ai.chain = me.seq; ai.go = R() < 0.25 + lv * 0.7; ai.pick = R(); }
    if (me.conn && ai.go && me.f >= firstHit(me.mv) + 2) {
      const blocked = me.conn === 2;
      if (me.key === 'l1') tap('a');
      else if (me.key === 'cl') { if (ai.pick < 0.5) low('a'); else low('b'); }
      else if (me.key === 'cl2') { if (!blocked || ai.pick < 0.3) low('b'); }
      else if (me.key === 'l2') { if (blocked && ai.pick < 0.4) return inp; tap(ai.pick < 0.75 ? 'a' : 'b'); }
      else if (me.mv.rank >= 3 && me.mv.rank <= 5 && !blocked) {
        if (me.gauge >= GAUGE && ai.pick < 0.3 + lv * 0.5) tap('u');
        else if (me.mv.rank < 5 && !(T.counter && ai.pick < 0.5)) { if (me.cd.s3 <= 0 && inR(T.s3, d) && ai.pick > 0.8) low('s'); else tap('s', me.cd.s2 <= 0 ? to : 0); }
      }
    }
    return inp;
  }
  if (me.st === 'air') {
    inp.x = ai.airDir || 0;
    if (!me.airUsed && me.vy > -2 && d < 80 && op.y > -60 && R() < 0.12 + lv * 0.25) tap(R() < 0.5 ? 'a' : 'b');
    return inp;
  }

  // 위험 알아차리기: 새 공격마다 한 번씩, 솜씨에 따라 막을지 정하고 조금 늦게 반응
  let danger = '';
  if (op.st === 'move' && op.mv.rank < 9) {
    const reach = op.mv.hits.length ? Math.max(...op.mv.hits.map((h) => h.x + h.w)) : 0;
    if (d < reach + 46 + Math.abs(op.vx) * 9 && op.f < Math.max(1, ...op.mv.hits.map((h) => h.b))) danger = 'm' + op.seq;
  }
  for (const s of g.shots) if (s.side !== me.side) {
    const near = s.s.tall || s.s.track != null ? Math.abs(s.x - me.x) < 60 : Math.abs(s.x - me.x) < 60 + Math.abs(s.vx) * 16 && (me.x - s.x) * s.vx >= 0;
    if (near) danger = 's' + s.id;
  }
  if (danger && danger !== ai.seen) {
    ai.seen = danger;
    if (R() < 0.12 + lv * 0.78) { if (ai.guard <= 0) ai.wait = Math.round(16 - lv * 12 + R() * 6); ai.guard = 22 + Math.round(R() * 12); ai.jump = danger[0] === 's' && R() < 0.3 ? 1 : 0; }
    else if (ai.guard > 0 && R() < 0.6 - lv * 0.55) ai.guard = 0; // 서툴면 막다가 풀어 버린다
  }
  // 연타를 읽으면 미리 막고, 세 번째 공격 뒤의 빈틈을 노린다
  const spent = op.st === 'move' && op.mv.hits.length > 0 && op.f > op.mv.hits[op.mv.hits.length - 1].b + 1 && op.mv.dur - op.f > 9 && (op.key === 'l3' || op.mv.rank > 3);
  if (ai.guard <= 0 && ai.mash > 1.6 && d < 120 && canAct(me) && !spent && !['hurt', 'blocked', 'down', 'fly', 'stagger'].includes(op.st) && R() < lv * lv * 0.3) { ai.guard = 30; ai.wait = 0; ai.jump = 0; }
  if (spent && d < 74 && canAct(me) && ai.guard > 0 && R() < 0.1 + lv * 0.7) ai.guard = 0;
  if (ai.guard > 0) {
    if (ai.wait > 0) ai.wait--;
    else {
      if (canAct(me) && ai.jump) { ai.jump = 0; ai.guard = 0; inp.up = true; inp.x = ai.airDir = to; return inp; }
      // 받아치기를 가진 친구는 가끔 받아친다
      if (T.counter && me.cd.s1 <= 0 && canAct(me) && danger[0] === 'm' && R() < 0.1 * lv) { ai.guard = 0; tap('s'); return inp; }
      ai.guard--; inp.g = true;
      if (danger) ai.guard = Math.max(ai.guard, 6);
      return inp;
    }
  }
  if (!canAct(me)) return inp;

  // 빈틈 찌르기: 상대가 헛쳤거나 휘청일 때
  const open = op.st === 'stagger' || op.st === 'land' || (op.st === 'move' && op.mv.hits.length && op.f > op.mv.hits[op.mv.hits.length - 1].b + 1 && op.mv.dur - op.f > 6);
  if (open && grounded(op) && R() < lv * (spent ? 0.8 : 0.35)) {
    if (d < 74) tap(R() < 0.65 || op.mv && op.mv.dur - op.f < 15 ? 'a' : 'b'); else if (inR(T.s2, d) && me.cd.s2 <= 0) tap('s', to); else if (ai.mash > 1.6) inp.g = true; else inp.x = to;
    return inp;
  }
  // 뛰어드는 상대 받아 올리기
  if (!grounded(op) && op.vy > 0 && d < 90 && op.st !== 'fly' && R() < lv * 0.1) { tap(R() < 0.5 && me.cd.s2 <= 0 ? 's' : 'b', to); return inp; }

  if (--ai.t <= 0) {
    ai.t = Math.round((34 - 22 * lv) * (0.6 + R() * 0.9));
    const lazy = R() < 0.42 - lv * 0.4;
    const guards = guarding(op);
    const busy = op.st === 'down' || op.st === 'up' || !grounded(op);
    if (lazy) ai.plan = R() < 0.5 ? 'wait' : 'back';
    else if (me.gauge >= GAUGE && inR(T.u, d) && !guards && !busy && R() < 0.25 + lv * 0.4) ai.plan = 'u';
    else if (d < 62) ai.plan = guards ? (R() < 0.3 + lv * 0.6 ? 'b' : 'a') : me.cd.s3 <= 0 && inR(T.s3, d) && R() < 0.1 ? 's3' : R() < 0.4 ? 'a' : R() < 0.3 ? 'cl' : R() < 0.25 ? 'ch' : R() < 0.45 ? 'b' : R() < 0.35 ? 'guard' : inR(T.s2, d) && R() < 0.6 ? 's2' : 'back';
    else if (inR(T.s1, d) && me.cd.s1 <= 0 && !T.counter && !busy && R() < 0.35 + T.far * 0.5) ai.plan = 's1';
    else if (inR(T.s2, d) && me.cd.s2 <= 0 && !busy && R() < 0.3 + lv * 0.15) ai.plan = 's2';
    else if (inR(T.s3, d) && me.cd.s3 <= 0 && !busy && R() < 0.22) ai.plan = 's3';
    else if (d < 84 && R() < 0.3) ai.plan = 'ch';
    else if (d > 90 && d < 210 && R() < 0.2) ai.plan = 'jump';
    else if (T.far && d > 180 && R() < T.far * 0.55) ai.plan = R() < 0.5 ? 'wait' : 'back';
    else ai.plan = d > 180 && R() < 0.4 && (ai.mash < 1.6 || d > 300) ? 'dash' : 'walk';
  }
  if (ai.mash > 1.6 && ai.plan === 'b' && !guarding(op) && R() < lv) ai.plan = 'a';
  switch (ai.plan) {
    case 'walk': inp.x = d > 46 ? to : 0; if (d < 60) ai.t = Math.min(ai.t, 2); break;
    case 'back': inp.x = -to; if (Math.abs(me.x) > 410) ai.plan = 'walk'; break;
    case 'guard': inp.g = true; break;
    case 'jump': inp.up = true; inp.x = ai.airDir = to; ai.plan = 'walk'; break;
    case 'dash': { const k = ai.dt = (ai.dt || 0) + 1; inp.x = k % 4 < 2 ? to : 0; if (me.st === 'dash' || k > 10) { ai.plan = 'walk'; ai.dt = 0; } break; }
    case 'a': case 'b': tap(ai.plan); ai.plan = 'walk'; ai.t = 8; break;
    case 'cl': low('a'); ai.plan = 'walk'; ai.t = 8; break;
    case 'ch': low('b'); ai.plan = 'walk'; ai.t = 8; break;
    case 's3': low('s'); ai.plan = 'walk'; break;
    case 's1': tap('s'); ai.plan = 'walk'; break;
    case 's2': tap('s', to); ai.plan = 'walk'; break;
    case 'u': tap('u'); ai.plan = 'walk'; break;
  }
  return inp;
}
