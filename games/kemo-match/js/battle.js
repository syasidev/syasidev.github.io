// 대전: 두 보드, 체력, 보호막, 게이지, 공격 구슬, 필살기, 컴퓨터
import { Board } from './board.js';
import { CHARS, SUDDEN_AT } from './data.js';

const SHIELD_MAX = 160;
export const DMG = 0.45; // 블록 피해 전체 배율 (판 길이 조절)

function makeSide(id, cpu, hpMul = 1, pow = 1) {
  const ch = CHARS[id];
  const hp = Math.round(ch.hp * hpMul);
  return {
    id, ch, cpu, board: new Board(),
    hp, maxhp: hp, pow, shield: 0, gauge: 0, gaugeMax: ch.gauge,
    hurtT: 0, healT: 0, castT: 0, junkAcc: 0,
    ai: null, dealt: 0, best: 0, maxChain: 0
  };
}

export function createBattle(playerId, oppId, aiLevel) {
  const B = {
    t: 0, over: false, winner: null,
    sides: [makeSide(playerId, false, 1.3), makeSide(oppId, true, 0.55 + aiLevel * 0.05, 0.5 + aiLevel * 0.05)],
    shots: [], fx: [], texts: [], shake: 0,
    suddenShown: false, aiLevel
  };
  const cpu = B.sides[1];
  cpu.ai = {
    think: Math.max(0.9, 2.1 - (aiLevel - 1) * 0.13), // 한 수 두는 간격 (초)
    smart: Math.min(0.85, 0.12 + aiLevel * 0.075),        // 좋은 수를 고를 확률
    skillDelay: Math.max(0.3, 2.4 - aiLevel * 0.22),
    t: 1.5, skillT: 0
  };
  return B;
}

export function suddenMul(B) {
  if (B.t < SUDDEN_AT) return 1;
  return 1 + Math.floor((B.t - SUDDEN_AT) / 10 + 1) * 0.25;
}

// ───────────── 피해 계산 ─────────────

function onClear(B, si, ev) {
  const me = B.sides[si], ch = me.ch;
  let base = ev.size <= 3 ? 10 : ev.size === 4 ? 16 : 24 + (ev.size - 5) * 5;
  base += ev.extra * 2.5 + ev.junk * 1.5;
  let mul = 1 + Math.min(ev.chain - 1, 8) * 0.3;
  // 특화
  if (ch.spec === 3 && ev.maxLen === 3) mul *= 1.5;
  if (ch.spec === 4 && (ev.maxLen === 4 || ev.fired.some((f) => f.kind === 'line'))) mul *= 1.7;
  if (ch.spec === 5 && (ev.maxLen >= 5 || ev.size >= 5)) mul *= 1.8;
  // 자기 색
  if (ev.color === ch.color) mul *= 1.25;
  mul *= suddenMul(B) * me.pow; // pow: 컴퓨터 힘 (앞 스테이지일수록 약함)
  let dmg = base * mul * DMG;
  // 게이지
  me.gauge = Math.min(me.gaugeMax, me.gauge + (ev.size + ev.extra * 0.5) * (ev.color === ch.color ? 1.5 : 1) * me.pow);
  // 타입
  let junk = 0;
  if (ch.type === 'atk') dmg *= 1.25;
  else if (ch.type === 'def') { me.shield = Math.min(SHIELD_MAX, me.shield + dmg * 0.35); dmg *= 0.85; }
  else if (ch.type === 'heal') { heal(B, me, dmg * 0.2); dmg *= 0.9; }
  else if (ch.type === 'jam') {
    dmg *= 0.85;
    me.junkAcc += (ev.size >= 4 ? 1.5 : 0.4) * me.pow;
    me.junkAcc += (ev.chain - 1) * 0.5 * me.pow;
    junk = Math.floor(me.junkAcc);
    me.junkAcc -= junk;
  }
  dmg = Math.round(dmg);
  me.maxChain = Math.max(me.maxChain, ev.chain);
  if (ev.chain >= 2) B.texts.push({ side: si, text: ev.chain + '연쇄!', x: ev.cx, y: ev.cy, t: 0, life: 0.9, big: ev.chain >= 4 });
  else if (ev.special) B.texts.push({ side: si, text: { line: '줄 지우기!', bomb: '폭탄!', star: '별!' }[ev.special], x: ev.cx, y: ev.cy, t: 0, life: 0.8 });
  shoot(B, si, dmg, junk, ev.color, ev.cx, ev.cy);
}

function heal(B, side, n) {
  side.hp = Math.min(side.maxhp, side.hp + n);
  side.healT = 0.4;
}

// 공격 구슬 발사 (도착하면 피해)
function shoot(B, si, dmg, junk, color, cx, cy, delay = 0) {
  if (dmg <= 0 && !junk) return;
  B.shots.push({ from: si, to: 1 - si, dmg, junk, color, cx, cy, t: -delay, dur: 0.5 });
}

function hit(B, shot) {
  const tgt = B.sides[shot.to], src = B.sides[shot.from];
  let d = shot.dmg;
  if (tgt.shield > 0 && d > 0) {
    const a = Math.min(tgt.shield, d);
    tgt.shield -= a; d -= a;
    if (a > 0) B.texts.push({ side: shot.to, portrait: true, text: '막음 ' + Math.round(a), t: 0, life: 0.8, color: '#7cc4ff' });
  }
  if (d > 0) {
    tgt.hp = Math.max(0, tgt.hp - d);
    tgt.hurtT = 0.35;
    src.dealt += d;
    src.best = Math.max(src.best, shot.dmg);
    B.texts.push({ side: shot.to, portrait: true, text: '-' + Math.round(d), t: 0, life: 0.9, big: d >= 60 });
    if (d >= 40) B.shake = Math.max(B.shake, Math.min(0.4, d / 200));
  }
  if (shot.junk) tgt.board.addJunk(shot.junk);
}

// ───────────── 필살기 ─────────────

export function canCast(side) {
  return side.gauge >= side.gaugeMax && side.castT <= 0;
}

export function cast(B, si) {
  const me = B.sides[si], other = B.sides[1 - si];
  if (!canCast(me) || B.over) return false;
  me.gauge = 0;
  me.castT = 1.2;
  const sm = suddenMul(B) * me.pow;
  B.texts.push({ side: si, portrait: true, text: me.ch.skillName + '!', t: 0, life: 1.3, color: '#ffd27a', big: true });
  switch (me.ch.skill) {
    case 'punch':
      for (let k = 0; k < 5; k++) shoot(B, si, Math.round(14 * sm), 0, me.ch.color, 4, 4, k * 0.15);
      break;
    case 'shield':
      me.shield = Math.min(SHIELD_MAX, me.shield + Math.round(90 * me.pow));
      break;
    case 'heal':
      heal(B, me, Math.round(70 * me.pow));
      break;
    case 'junk':
      shoot(B, si, 0, 8, me.ch.color, 4, 4);
      break;
    case 'howl':
      shoot(B, si, Math.round(80 * sm), 0, me.ch.color, 4, 4);
      break;
    case 'freeze':
      other.board.frozen = 2.5;
      B.texts.push({ side: 1 - si, portrait: true, text: '꽁꽁!', t: 0, life: 1.2, color: '#9fd8ff' });
      break;
    case 'foxfire':
      shoot(B, si, Math.round(50 * sm), 4, me.ch.color, 4, 4);
      break;
  }
  return true;
}

// ───────────── 컴퓨터 ─────────────

function aiStep(B, si, dt) {
  const me = B.sides[si], ai = me.ai, b = me.board;
  if (canCast(me)) {
    ai.skillT += dt;
    if (ai.skillT >= ai.skillDelay) { cast(B, si); ai.skillT = 0; }
  }
  ai.t -= dt;
  if (ai.t > 0 || b.frozen > 0) return;
  ai.t = ai.think * (0.75 + Math.random() * 0.5);
  const moves = b.findMoves();
  if (!moves.length) return;
  let m;
  if (Math.random() < ai.smart) {
    for (const mv of moves) {
      mv.v = mv.score + (mv.color === me.ch.color ? 1 : 0) + (mv.best >= me.ch.spec ? 2 : 0) + (mv.r + mv.r2) * 0.05 + Math.random() * 0.5;
    }
    moves.sort((a, b2) => b2.v - a.v);
    m = moves[0];
  } else m = moves[Math.floor(Math.random() * moves.length)];
  b.trySwap(m.c, m.r, m.c2, m.r2);
}

// ───────────── 매 프레임 ─────────────

export function update(B, dt) {
  if (B.over) {
    // 끝난 뒤에도 효과는 흘러가게
    for (const s of B.sides) s.board.update(dt), s.board.events = [];
    tickFx(B, dt);
    return;
  }
  B.t += dt;
  if (B.t >= 90 && !B.suddenShown) {
    B.suddenShown = true;
    B.texts.push({ banner: true, text: '서든데스! 피해가 점점 커져요', t: 0, life: 2 });
  }
  B.sides.forEach((s, si) => {
    s.hurtT -= dt; s.healT -= dt; s.castT -= dt;
    if (s.cpu) aiStep(B, si, dt);
    s.board.update(dt);
    const evs = s.board.events;
    s.board.events = [];
    for (const ev of evs) onClear(B, si, ev);
  });
  for (const sh of B.shots) {
    sh.t += dt;
    if (sh.t >= sh.dur && !sh.done) { sh.done = true; hit(B, sh); }
  }
  B.shots = B.shots.filter((s) => !s.done);
  tickFx(B, dt);
  const [p, c] = B.sides;
  if (p.hp <= 0 || c.hp <= 0) {
    B.over = true;
    B.winner = p.hp > 0 ? 0 : 1;
    B.shots = [];
  }
}

function tickFx(B, dt) {
  B.shake = Math.max(0, B.shake - dt);
  for (const t of B.texts) t.t += dt;
  B.texts = B.texts.filter((t) => t.t < t.life);
}
