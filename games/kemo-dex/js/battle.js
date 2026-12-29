// 케모미미 꿈요정 도감: 꿈요정 만들기·능력치·턴제 배틀 규칙·잡기·컴퓨터 AI (노드에서도 돌아감)
// 배틀 상태는 그냥 객체. turn()이 사건 목록을 돌려주고 화면은 그걸 차례로 보여 준다.
import { SPECIES, MOVES, NATURES, STATS, typeMul, expFor, ITEMS, MAX_LV } from './data.js';

let R = Math.random;
export function setRandom(f) { R = f; }
export const rnd = () => R();
export const ri = (a, b) => a + Math.floor(R() * (b - a + 1));

// ───────── 꿈요정 ─────────
export function movesAt(spId, lv) {
  const sp = SPECIES[spId], seen = [];
  for (const [l, m] of sp.learn) if (l <= lv && !seen.includes(m)) seen.push(m);
  return seen.slice(-4);
}
export function makeMon(spId, lv, o = {}) {
  const iv = {};
  for (const s of STATS) iv[s] = o.ivMax ? 15 : ri(0, 15);
  const m = {
    sp: spId, lv, xp: expFor(lv), nat: o.nat != null ? o.nat : ri(0, NATURES.length - 1), iv,
    hp: 0, st: null, slp: 0, fr: o.fr != null ? o.fr : 70,
    moves: (o.moves || movesAt(spId, lv)).map((id) => ({ id, pp: MOVES[id].pp }))
  };
  m.hp = stat(m, 'hp');
  return m;
}
export function stat(m, s) {
  const b = SPECIES[m.sp].base[s], iv = m.iv[s], L = m.lv;
  if (s === 'hp') return Math.floor((2 * b + iv) * L / 100) + L + 10;
  let v = Math.floor((2 * b + iv) * L / 100) + 5;
  const n = NATURES[m.nat];
  if (n[1] === s) v = Math.floor(v * 1.1);
  if (n[2] === s) v = Math.floor(v * 0.9);
  return v;
}
export const maxHp = (m) => stat(m, 'hp');
export function healMon(m) {
  m.hp = maxHp(m); m.st = null; m.slp = 0;
  for (const mv of m.moves) mv.pp = MOVES[mv.id].pp;
}
export function setLevel(m, lv) {
  const old = maxHp(m);
  m.lv = lv;
  const nw = maxHp(m);
  if (m.hp > 0) m.hp = Math.min(nw, m.hp + (nw - old));
}
// 진화할 수 있는 다음 종 (레벨/친밀도). 아이템은 useEvoItem
export function evoReady(m) {
  const e = SPECIES[m.sp].evo;
  if (!e) return null;
  for (const x of [].concat(e)) {
    if (x.lv && m.lv >= x.lv) return x.to;
    if (x.fr && m.fr >= 220) return x.to;
  }
  return null;
}
export function evoByItem(m, item) {
  const e = SPECIES[m.sp].evo;
  if (!e) return null;
  for (const x of [].concat(e)) if (x.item === item) return x.to;
  return null;
}
export function evolve(m, to) {
  const old = maxHp(m);
  m.sp = to;
  const nw = maxHp(m);
  if (m.hp > 0) m.hp = Math.min(nw, m.hp + (nw - old));
}
// 레벨이 올라 새로 배우는 기술 (그 레벨에서)
export function newMovesAt(spId, lv) {
  return SPECIES[spId].learn.filter(([l]) => l === lv).map(([, id]) => id);
}

// ───────── 배틀 ─────────
const STAGES = ['atk', 'def', 'mag', 'res', 'spd'];
const blankBoost = () => ({ atk: 0, def: 0, mag: 0, res: 0, spd: 0 });
// side: { party, act, name, ai(0~3), items:{potion:n}, who }
export function newBattle(o) {
  const b = {
    kind: o.kind || 'wild', dark: !!o.dark, turn: 0, runs: 0, over: false, result: null,
    p: { party: o.party, act: firstAlive(o.party), boost: blankBoost(), cnf: 0, who: o.pWho },
    e: { party: o.foes, act: 0, boost: blankBoost(), cnf: 0, ai: o.ai || 0, name: o.name || '', who: o.who, items: o.items ? { ...o.items } : {}, switched: 0 },
    part: new Set(), share: o.share !== false, need: null, caught: null, money: o.money || 0, noRun: !!o.noRun
  };
  b.part.add(b.p.act);
  return b;
}
export function firstAlive(party) { const i = party.findIndex((m) => m.hp > 0); return i < 0 ? 0 : i; }
export const act = (side) => side.party[side.act];
const other = (b, side) => (side === b.p ? b.e : b.p);
const boosted = (side, s) => {
  const m = act(side), v = stat(m, s), k = side.boost[s] || 0;
  let r = v * (k >= 0 ? (2 + k) / 2 : 2 / (2 - k));
  if (s === 'spd' && m.st === 'par') r *= 0.5;
  return r;
};

// 평균 피해 (AI·화면 미리보기)
export function estimate(b, side, mv, tgtSide) {
  const M = MOVES[mv.id || mv], a = act(side), d = act(tgtSide || other(b, side));
  if (!M || M.c === 's') return 0;
  if (M.fixed) return a.lv;
  if (M.needSlp && d.st !== 'slp') return 0;
  return calcDmg(b, side, tgtSide || other(b, side), M, { avg: true }).dmg * (M.a ? M.a / 100 : 1) * (M.multi ? M.multi[0] : 1);
}
function calcDmg(b, side, tgt, M, o = {}) {
  const a = act(side), d = act(tgt);
  const phys = M.c === 'p';
  const A = boosted(side, phys ? 'atk' : 'mag'), D = boosted(tgt, phys ? 'def' : 'res');
  let p = M.p;
  if (M.slpX2 && d.st === 'slp') p *= 2;
  const eff = typeMul(M.t, SPECIES[d.sp].types);
  const crit = !o.avg && R() < (M.crit ? 1 / 8 : 1 / 16);
  let dmg = Math.floor(Math.floor(Math.floor(2 * a.lv / 5 + 2) * p * A / D) / 50) + 2;
  if (SPECIES[a.sp].types.includes(M.t)) dmg *= 1.5;
  dmg *= eff;
  if (crit) dmg *= 1.5;
  if (phys && a.st === 'brn') dmg *= 0.5;
  dmg *= o.avg ? 0.925 : 0.85 + R() * 0.15;
  dmg = eff > 0 ? Math.max(1, Math.floor(dmg)) : 0;
  return { dmg, eff, crit };
}

// 한 차례. pAct: {k:'move',i} {k:'switch',i} {k:'item',id,t} {k:'ball',id} {k:'run'}
export function turn(b, pAct) {
  const ev = [];
  if (b.over || b.need) return ev;
  b.turn++;
  const eAct = b.kind === 'wild' && b.e.ai === 0 ? wildAI(b) : chooseAI(b, b.e, b.e.ai);
  // 이동·아이템·구슬·도망 먼저
  const pre = (side, a) => {
    if (b.over) return;
    if (a.k === 'switch') doSwitch(b, side, a.i, ev);
    else if (a.k === 'item') useItem(b, side, a.id, a.t, ev);
    else if (a.k === 'ball') throwBall(b, a.id, ev);
    else if (a.k === 'run') tryRun(b, ev);
  };
  if (pAct.k !== 'move') pre(b.p, pAct);
  if (eAct.k !== 'move') pre(b.e, eAct);
  if (b.over) return ev;
  const movers = [];
  if (pAct.k === 'move') movers.push([b.p, pAct]);
  if (eAct.k === 'move') movers.push([b.e, eAct]);
  if (movers.length === 2) {
    const pr = (x) => MOVES[act(x[0]).moves[x[1].i] ? act(x[0]).moves[x[1].i].id : 'tackle'].pri || 0;
    const p0 = pr(movers[0]), p1 = pr(movers[1]);
    const s0 = boosted(movers[0][0], 'spd'), s1 = boosted(movers[1][0], 'spd');
    if (p1 > p0 || (p1 === p0 && (s1 > s0 || (s1 === s0 && R() < 0.5)))) movers.reverse();
  }
  for (const [side, a] of movers) {
    if (b.over || b.need) break;
    if (act(side).hp <= 0) continue;
    useMove(b, side, a.i, ev);
    checkFaint(b, ev);
  }
  if (!b.over) endTurn(b, ev);
  return ev;
}

function name(side) { return SPECIES[act(side).sp].n; }
function tag(b, side) { return side === b.p ? 'p' : 'e'; }

function useMove(b, side, i, ev) {
  const me = act(side), tgt = other(b, side), foe = act(tgt);
  let mv = me.moves[i];
  const struggle = !mv || mv.pp <= 0;
  const M = struggle ? { n: '버둥버둥', t: 'no', c: 'p', p: 50, a: 0, rec: 0.25, id: 'struggle' } : MOVES[mv.id];
  const who = tag(b, side);
  // 잠·마비·혼란
  if (me.st === 'slp') {
    me.slp--;
    if (me.slp <= 0) { me.st = null; ev.push({ k: 'msg', t: josa(name(side) + '[은/는] 잠에서 깼다!'), who }); ev.push({ k: 'st', who }); }
    else { ev.push({ k: 'msg', t: josa(name(side) + '[은/는] 쿨쿨 자고 있다'), who }); return; }
  }
  if (me.st === 'par' && R() < 0.25) { ev.push({ k: 'msg', t: josa(name(side) + '[은/는] 몸이 저려서 움직일 수 없다!'), who }); return; }
  if (side.cnf > 0) {
    side.cnf--;
    if (side.cnf <= 0) ev.push({ k: 'msg', t: josa(name(side) + '[은/는] 정신을 차렸다!'), who });
    else {
      ev.push({ k: 'msg', t: josa(name(side) + '[은/는] 어질어질하다…'), who });
      if (R() < 0.33) {
        const d = Math.max(1, Math.floor((Math.floor((2 * me.lv / 5 + 2) * 40 * stat(me, 'atk') / stat(me, 'def')) / 50 + 2)));
        me.hp = Math.max(0, me.hp - d);
        ev.push({ k: 'dmg', who, n: d, hp: me.hp });
        ev.push({ k: 'msg', t: '영문도 모르고 자기를 때렸다!', who });
        return;
      }
    }
  }
  if (!struggle) mv.pp--;
  ev.push({ k: 'use', who, t: M.t, c: M.c, msg: josa(name(side) + '의 ' + M.n + '!') });
  if (struggle) ev.push({ k: 'msg', t: josa(name(side) + '[은/는] 쓸 기술이 없어 버둥거렸다!'), who });
  // 상대에게 거는 기술인데 상대가 이미 쓰러짐
  const targetsFoe = M.c !== 's' || M.s || M.th || (M.cnf && !M.me);
  if (targetsFoe && foe.hp <= 0) { ev.push({ k: 'msg', t: '그러나 상대가 없다!' }); return; }
  if (M.needSlp && foe.st !== 'slp') { ev.push({ k: 'msg', t: josa(SPECIES[foe.sp].n + '[은/는] 자고 있지 않다! 꿈을 먹을 수 없다') }); return; }
  // 명중
  if (targetsFoe && M.a && R() * 100 >= M.a) { ev.push({ k: 'msg', t: '그러나 빗나갔다!' }); return; }
  const tw = tag(b, tgt);
  if (M.c !== 's') {
    const hits = M.multi ? ri(M.multi[0], M.multi[1]) : 1;
    let total = 0, eff = 1, n = 0;
    for (let h = 0; h < hits && foe.hp > 0; h++) {
      let r;
      if (M.fixed) r = { dmg: typeMul(M.t, SPECIES[foe.sp].types) > 0 ? me.lv : 0, eff: 1, crit: false };
      else r = calcDmg(b, side, tgt, M);
      eff = r.eff;
      const d = Math.min(foe.hp, r.dmg);
      foe.hp -= d; total += d; n++;
      ev.push({ k: 'dmg', who: tw, n: d, hp: foe.hp, eff: r.eff, crit: r.crit });
      if (r.crit) ev.push({ k: 'msg', t: '급소에 맞았다!' });
    }
    if (M.fixed) eff = 1;
    if (eff === 0) { ev.push({ k: 'msg', t: josa(SPECIES[foe.sp].n + '에게는 효과가 없는 것 같다…') }); return; }
    if (eff > 1) ev.push({ k: 'msg', t: '효과가 굉장했다!' });
    else if (eff < 1) ev.push({ k: 'msg', t: '효과가 별로인 듯하다…' });
    if (hits > 1) ev.push({ k: 'msg', t: n + '번 맞았다!' });
    if (M.drain && total > 0) {
      const h = Math.max(1, Math.floor(total * M.drain));
      me.hp = Math.min(maxHp(me), me.hp + h);
      ev.push({ k: 'heal', who, hp: me.hp, msg: josa(SPECIES[foe.sp].n + '에게서 기운을 빨아들였다!') });
    }
    if (M.rec && total > 0) {
      const d = Math.max(1, Math.floor(total * M.rec));
      me.hp = Math.max(0, me.hp - d);
      ev.push({ k: 'dmg', who, n: d, hp: me.hp });
      ev.push({ k: 'msg', t: josa(name(side) + '[은/는] 반동으로 다쳤다!') });
    }
    if (foe.hp > 0) secondary(b, side, tgt, M, ev, false);
    if (M.me && me.hp > 0) boost(side, M.me, ev, who, name(side));
  } else {
    secondary(b, side, tgt, M, ev, true);
    if (M.me) boost(side, M.me, ev, who, name(side));
    if (M.heal) {
      const mh = maxHp(me);
      if (me.hp >= mh && !(M.cure && me.st)) ev.push({ k: 'msg', t: '그러나 체력이 가득하다!' });
      else {
        me.hp = Math.min(mh, me.hp + Math.floor(mh * M.heal));
        ev.push({ k: 'heal', who, hp: me.hp, msg: josa(name(side) + '[은/는] 기운을 되찾았다!') });
      }
      if (M.cure && me.st) { me.st = null; ev.push({ k: 'st', who }); }
    }
    if (M.rest) {
      me.hp = maxHp(me); me.st = 'slp'; me.slp = 2;
      ev.push({ k: 'heal', who, hp: me.hp, msg: josa(name(side) + '[은/는] 낮잠을 자서 기운을 되찾았다!') });
      ev.push({ k: 'st', who, st: 'slp' });
    }
  }
}
function secondary(b, side, tgt, M, ev, isStatus) {
  const foe = act(tgt), tw = tag(b, tgt), fn = SPECIES[foe.sp].n;
  if (M.s) {
    const chance = isStatus ? 100 : M.sc;
    if (R() * 100 < chance) {
      if (foe.st) { if (isStatus) ev.push({ k: 'msg', t: josa(fn + '[은/는] 이미 다른 상태다!') }); }
      else if ((M.s === 'brn' && SPECIES[foe.sp].types.includes('fi')) || (M.s === 'psn' && SPECIES[foe.sp].types.includes('sh') && M.id === 'toxic' && false)) { if (isStatus) ev.push({ k: 'msg', t: josa(fn + '에게는 효과가 없다!') }); }
      else {
        foe.st = M.s;
        if (M.s === 'slp') foe.slp = ri(1, 3);
        const txt = { slp: '[은/는] 잠들어 버렸다!', psn: '[은/는] 독에 걸렸다!', brn: '[은/는] 화상을 입었다!', par: '[은/는] 몸이 저려 왔다!' }[M.s];
        ev.push({ k: 'st', who: tw, st: M.s });
        ev.push({ k: 'msg', t: josa(fn + txt) });
      }
    }
  }
  if (M.cnf) {
    const chance = M.c === 's' ? 100 : M.cnf;
    if (R() * 100 < chance) {
      if (tgt.cnf > 0) { if (M.c === 's') ev.push({ k: 'msg', t: josa(fn + '[은/는] 이미 어질어질하다!') }); }
      else { tgt.cnf = ri(2, 4); ev.push({ k: 'msg', t: josa(fn + '[은/는] 어질어질해졌다!') }); }
    }
  }
  if (M.th) {
    const chance = M.c === 's' ? 100 : (M.tc || 100);
    if (R() * 100 < chance) boost(tgt, M.th, ev, tw, fn);
  }
}
const SN = { atk: '힘', def: '방어', mag: '마력', res: '마방', spd: '속도' };
function boost(side, ch, ev, who, nm) {
  for (const s in ch) {
    const v = ch[s], old = side.boost[s];
    side.boost[s] = Math.max(-6, Math.min(6, old + v));
    if (side.boost[s] === old) ev.push({ k: 'msg', t: josa(nm + '의 ' + SN[s] + '[은/는] 더 바뀌지 않는다!') });
    else ev.push({ k: 'boost', who, s, v, msg: josa(nm + '의 ' + SN[s] + '[이/가] ' + (v >= 2 ? '크게 올라갔다!' : v > 0 ? '올라갔다!' : v <= -2 ? '크게 떨어졌다!' : '떨어졌다!')) });
  }
}

function endTurn(b, ev) {
  for (const side of [b.p, b.e]) {
    const m = act(side);
    if (m.hp <= 0) continue;
    if (m.st === 'psn' || m.st === 'brn') {
      const d = Math.max(1, Math.floor(maxHp(m) / (m.st === 'psn' ? 8 : 16)));
      m.hp = Math.max(0, m.hp - d);
      ev.push({ k: 'dmg', who: tag(b, side), n: d, hp: m.hp });
      ev.push({ k: 'msg', t: josa(SPECIES[m.sp].n + (m.st === 'psn' ? '[은/는] 독 때문에 괴롭다!' : '[은/는] 화상 때문에 아프다!')) });
    }
  }
  checkFaint(b, ev);
}

function checkFaint(b, ev) {
  if (b.over) return;
  const e = act(b.e), p = act(b.p);
  if (e.hp <= 0 && !e._fainted) {
    e._fainted = true;
    ev.push({ k: 'faint', who: 'e', msg: josa((b.kind === 'wild' ? '야생 ' : '상대 ') + SPECIES[e.sp].n + '[은/는] 쓰러졌다!') });
    giveExp(b, e, ev);
    const next = b.e.party.findIndex((m) => m.hp > 0);
    if (next < 0) { b.over = true; b.result = 'win'; }
    else {
      const ni = b.e.ai >= 2 ? bestSwitch(b, b.e) : next;
      b.e.act = ni >= 0 ? ni : next; b.e.boost = blankBoost(); b.e.cnf = 0;
      ev.push({ k: 'send', who: 'e', i: b.e.act, msg: josa(b.e.name + '[은/는] ' + SPECIES[act(b.e).sp].n + '[을/를] 내보냈다!') });
      b.part = new Set([b.p.act]);
    }
  }
  if (p.hp <= 0 && !p._fainted) {
    p._fainted = true;
    ev.push({ k: 'faint', who: 'p', msg: josa(SPECIES[p.sp].n + '[은/는] 쓰러졌다!') });
    p.fr = Math.max(0, p.fr - 1);
    if (b.p.party.some((m) => m.hp > 0)) { if (!b.over) b.need = 'switch'; }
    else { b.over = true; b.result = 'lose'; }
  }
  for (const m of b.e.party) if (m.hp > 0) m._fainted = false;
  for (const m of b.p.party) if (m.hp > 0) m._fainted = false;
}

// 쓰러진 뒤 다음 꿈요정
export function forceSwitch(b, i) {
  const ev = [];
  if (b.need !== 'switch' || b.p.party[i].hp <= 0) return ev;
  b.need = null;
  b.p.act = i; b.p.boost = blankBoost(); b.p.cnf = 0;
  b.part.add(i);
  ev.push({ k: 'send', who: 'p', i, msg: josa('가랏, ' + SPECIES[act(b.p).sp].n + '!') });
  return ev;
}

function doSwitch(b, side, i, ev) {
  const who = tag(b, side);
  if (side === b.p) {
    ev.push({ k: 'back', who, msg: josa(SPECIES[act(side).sp].n + ', 돌아와!') });
    side.act = i; side.boost = blankBoost(); side.cnf = 0; b.part.add(i);
    ev.push({ k: 'send', who, i, msg: josa('가랏, ' + SPECIES[act(side).sp].n + '!') });
  } else {
    side.act = i; side.boost = blankBoost(); side.cnf = 0; side.switched = b.turn;
    ev.push({ k: 'send', who, i, msg: josa(side.name + '[은/는] ' + SPECIES[act(side).sp].n + '[으로/로] 바꿨다!') });
  }
}

export function itemUsable(id, m) {
  const it = ITEMS[id];
  if (!it || !m) return false;
  if (it.k === 'heal') return m.hp > 0 && (m.hp < maxHp(m) || (it.cure && m.st));
  if (it.k === 'cure') return m.hp > 0 && !!m.st;
  if (it.k === 'revive') return m.hp <= 0;
  if (it.k === 'pp') return m.moves.some((mv) => mv.pp < MOVES[mv.id].pp);
  return false;
}
// 아이템을 꿈요정 m에 쓰기 (배틀 밖에서도). 결과 글
export function applyItem(id, m) {
  const it = ITEMS[id], mh = maxHp(m), nm = SPECIES[m.sp].n;
  if (it.k === 'heal') {
    const before = m.hp;
    m.hp = Math.min(mh, m.hp + it.hp);
    if (it.cure) { m.st = null; m.slp = 0; }
    return josa(nm + '의 체력이 ' + (m.hp - before) + ' 회복되었다!');
  }
  if (it.k === 'cure') { m.st = null; m.slp = 0; return josa(nm + '[은/는] 몸이 개운해졌다!'); }
  if (it.k === 'revive') { m.hp = Math.floor(mh / 2); m.st = null; return josa(nm + '[이/가] 기운을 차렸다!'); }
  if (it.k === 'pp') { for (const mv of m.moves) mv.pp = Math.min(MOVES[mv.id].pp, mv.pp + 10); return josa(nm + '의 기술 PP가 채워졌다!'); }
  return '';
}
function useItem(b, side, id, t, ev) {
  const m = side.party[t != null ? t : side.act];
  const who = tag(b, side);
  if (side === b.e) {
    side.items[id] = (side.items[id] || 0) - 1;
    ev.push({ k: 'msg', t: josa(side.name + '[은/는] ' + ITEMS[id].n + '[을/를] 썼다!') });
  } else ev.push({ k: 'msg', t: josa(ITEMS[id].n + '[을/를] 썼다!') });
  const txt = applyItem(id, m);
  const isAct = (t == null || t === side.act);
  ev.push({ k: 'heal', who: isAct ? who : null, hp: m.hp, msg: txt });
  if (isAct) ev.push({ k: 'st', who });
}

function throwBall(b, id, ev) {
  const it = ITEMS[id], m = act(b.e), sp = SPECIES[m.sp];
  ev.push({ k: 'ball', id, msg: josa(it.n + '[을/를] 던졌다!') });
  if (b.kind !== 'wild') { ev.push({ k: 'msg', t: '다른 친구의 꿈요정은 잡을 수 없어!' }); return; }
  const mh = maxHp(m);
  let mul = it.b;
  if (it.dark && b.dark) mul = it.dark;
  if (it.first && b.turn === 1) mul = it.first;
  const stb = m.st === 'slp' ? 2.5 : m.st ? 1.5 : 1;
  const a = (3 * mh - 2 * m.hp) * sp.cr * mul / (3 * mh) * stb;
  const p = Math.min(1, a / 255);
  let shakes = 0;
  if (p >= 1) shakes = 4;
  else {
    const q = Math.pow(p, 0.25);
    while (shakes < 4 && R() < q) shakes++;
  }
  ev.push({ k: 'shake', n: Math.min(3, shakes), ok: shakes >= 4 });
  if (shakes >= 4) {
    b.over = true; b.result = 'caught'; b.caught = m;
    ev.push({ k: 'msg', t: josa('잡았다! ' + sp.n + '[을/를] 잡았다!') });
  } else ev.push({ k: 'msg', t: ['아앗, 구슬에서 나와 버렸다!', '아까워! 거의 잡을 뻔했는데!', '아쉽다! 조금만 더!', '아아, 하나만 더 흔들렸으면!'][shakes] });
}
export function catchChance(b, id) {
  const it = ITEMS[id], m = act(b.e), sp = SPECIES[m.sp], mh = maxHp(m);
  let mul = it.b;
  if (it.dark && b.dark) mul = it.dark;
  if (it.first && b.turn === 0) mul = it.first;
  const stb = m.st === 'slp' ? 2.5 : m.st ? 1.5 : 1;
  return Math.min(1, (3 * mh - 2 * m.hp) * sp.cr * mul / (3 * mh) * stb / 255);
}

function tryRun(b, ev) {
  if (b.kind !== 'wild' || b.noRun) { ev.push({ k: 'msg', t: '도망칠 수 없어!' }); return; }
  b.runs++;
  const ps = stat(act(b.p), 'spd'), es = stat(act(b.e), 'spd');
  const odds = ps >= es ? 1 : (ps * 128 / es + 30 * b.runs) / 256;
  if (R() < odds) { b.over = true; b.result = 'run'; ev.push({ k: 'msg', t: '무사히 도망쳤다!' }); }
  else ev.push({ k: 'msg', t: '도망칠 수 없었다!' });
}

// 경험치: 나눔 팔찌가 있으면 싸우지 않은 친구도 절반
export function expGain(foe, trainer) {
  return Math.max(1, Math.floor(SPECIES[foe.sp].xp * foe.lv / 5 * (trainer ? 1.5 : 1)));
}
function giveExp(b, foe, ev) {
  const base = expGain(foe, b.kind !== 'wild');
  b.p.party.forEach((m, i) => {
    if (m.hp <= 0 || m.lv >= MAX_LV) return;
    const n = b.part.has(i) ? base : b.share ? Math.floor(base / 2) : 0;
    if (!n) return;
    addExp(m, n, ev, i);
  });
}
export function addExp(m, n, ev = [], i = 0) {
  m.xp += n;
  ev.push({ k: 'exp', i, n, msg: josa(SPECIES[m.sp].n + '[은/는] 경험치 ' + n + '[을/를] 얻었다!') });
  while (m.lv < MAX_LV && m.xp >= expFor(m.lv + 1)) {
    setLevel(m, m.lv + 1);
    m.fr = Math.min(255, m.fr + 3);
    ev.push({ k: 'lv', i, lv: m.lv, msg: josa(SPECIES[m.sp].n + '[은/는] 레벨 ' + m.lv + '[이/가] 되었다!') });
    for (const id of newMovesAt(m.sp, m.lv)) {
      if (m.moves.some((x) => x.id === id)) continue;
      if (m.moves.length < 4) { m.moves.push({ id, pp: MOVES[id].pp }); ev.push({ k: 'msg', t: josa(SPECIES[m.sp].n + '[은/는] ' + MOVES[id].n + '[을/를] 배웠다!') }); }
      else ev.push({ k: 'learn', i, id, mon: m });
    }
  }
  return ev;
}

// ───────── 컴퓨터 ─────────
function wildAI(b) {
  const m = act(b.e);
  const ok = m.moves.map((mv, i) => i).filter((i) => m.moves[i].pp > 0);
  return { k: 'move', i: ok.length ? ok[Math.floor(R() * ok.length)] : 0 };
}
// 기술 하나의 쓸모 점수
function moveScore(b, side, i, lvl) {
  const me = act(side), tgt = other(b, side), foe = act(tgt), mv = me.moves[i];
  if (!mv || mv.pp <= 0) return -1;
  const M = MOVES[mv.id];
  const fh = foe.hp;
  if (M.c !== 's') {
    const d = estimate(b, side, mv);
    let s = Math.min(d, fh) / maxHp(foe) * 100;
    if (d >= fh) s += 40 + (M.pri ? 30 : 0);
    if (M.rec) s -= Math.min(d, fh) * M.rec / maxHp(me) * 60;
    if (M.drain) s += Math.min(d, fh) * M.drain / maxHp(me) * 40 * (me.hp < maxHp(me) * 0.6 ? 1 : 0.3);
    if (M.s && !foe.st) s += (M.sc || 0) * 0.15;
    return s;
  }
  // 변화 기술
  const hpR = me.hp / maxHp(me);
  if (M.s) {
    if (foe.st) return 0;
    if (M.s === 'brn' && SPECIES[foe.sp].types.includes('fi')) return 0;
    if (fh / maxHp(foe) < 0.3) return 5;
    const v = { slp: 55, par: 35, psn: 30, brn: 35 }[M.s];
    return v * (M.a ? M.a / 100 : 1) * (lvl >= 2 ? 1 : 0.7);
  }
  if (M.cnf) return tgt.cnf > 0 ? 0 : 25 * (M.a / 100);
  if (M.heal || M.rest) {
    if (hpR > 0.6) return 0;
    if (M.rest && me.st === null && hpR > 0.4) return 10;
    return (1 - hpR) * 90;
  }
  if (M.me) {
    let s = 0;
    for (const k in M.me) {
      const cur = side.boost[k];
      if (cur >= 4) continue;
      const useful = (k === 'atk' && me.moves.some((x) => MOVES[x.id].c === 'p')) || (k === 'mag' && me.moves.some((x) => MOVES[x.id].c === 'm')) || k === 'def' || k === 'res' || k === 'spd';
      if (useful) s += (k === 'spd' ? 14 : 18) * M.me[k] / (1 + cur);
    }
    if (hpR < 0.5) s *= 0.4;
    return s;
  }
  if (M.th) {
    let s = 0;
    for (const k in M.th) if (tgt.boost[k] > -4) s += 12 * Math.abs(M.th[k]);
    return hpR < 0.4 ? s * 0.3 : s;
  }
  return 5;
}
// 이 꿈요정이 상대에게 낼 수 있는 가장 큰 피해 (비율)
function bestDmgRatio(b, side, mon, tgtMon) {
  let best = 0;
  for (const mv of mon.moves) {
    const M = MOVES[mv.id];
    if (M.c === 's' || mv.pp <= 0) continue;
    const ga = { party: [mon], act: 0, boost: blankBoost() }, gd = { party: [tgtMon], act: 0, boost: blankBoost() };
    const d = calcDmg(b, ga, gd, M, { avg: true }).dmg * (M.a ? M.a / 100 : 1);
    best = Math.max(best, d / maxHp(tgtMon));
  }
  return best;
}
// 바꿀 꿈요정 (상대를 가장 잘 때리고 덜 맞는)
function bestSwitch(b, side) {
  const foe = act(other(b, side));
  let bi = -1, bs = -1e9;
  side.party.forEach((m, i) => {
    if (m.hp <= 0 || (i === side.act && act(side).hp > 0)) return;
    const s = bestDmgRatio(b, side, m, foe) * 100 - bestDmgRatio(b, side, foe, m) * 70 + (m.hp / maxHp(m)) * 10;
    if (s > bs) { bs = s; bi = i; }
  });
  return bi;
}
export function chooseAI(b, side, lvl) {
  const me = act(side), foe = act(other(b, side));
  const n = me.moves.length;
  // 회복 아이템 (관문지기 이상)
  if (lvl >= 2 && side.items) {
    const hpR = me.hp / maxHp(me);
    const threat = bestDmgRatio(b, side, foe, me);
    if (hpR < 0.3 && threat < 0.6) {
      for (const id of ['max', 'hyper', 'super', 'potion']) if ((side.items[id] || 0) > 0) return { k: 'item', id, t: side.act };
    }
  }
  // 바꾸기 (꽤 똑똑할 때)
  if (lvl >= 2 && side.party.filter((m) => m.hp > 0).length > 1 && b.turn - (side.switched || 0) > 2) {
    const mine = bestDmgRatio(b, side, me, foe), theirs = bestDmgRatio(b, side, foe, me);
    if (mine < 0.25 && theirs > 0.45 && R() < (lvl >= 3 ? 0.8 : 0.5)) {
      const j = bestSwitch(b, side);
      if (j >= 0) {
        const m2 = side.party[j];
        if (bestDmgRatio(b, side, m2, foe) > mine * 1.6 && bestDmgRatio(b, side, foe, m2) < theirs) return { k: 'switch', i: j };
      }
    }
  }
  const sc = [];
  for (let i = 0; i < n; i++) sc.push(moveScore(b, side, i, lvl));
  if (sc.every((s) => s < 0)) return { k: 'move', i: 0 };
  const noise = [0, 35, 12, 4][lvl] || 20;
  let bi = 0, bv = -1e9;
  for (let i = 0; i < n; i++) {
    if (sc[i] < 0) continue;
    const v = sc[i] + R() * noise;
    if (v > bv) { bv = v; bi = i; }
  }
  return { k: 'move', i: bi };
}

// 받침에 맞춰 조사 고르기: "꿈요정[을/를]" → "꿈요정을"
export function josa(s) {
  return String(s).replace(/(.)\[([^\]/]+)\/([^\]]+)\]/g, (m, ch, a, b) => {
    const c = ch.charCodeAt(0);
    if (c < 0xac00 || c > 0xd7a3) {
      if (/[0-9]/.test(ch)) {
        const jong = '013678'.includes(ch);
        if (a === '으로') return ch + ('036'.includes(ch) ? '으로' : '로');
        return ch + (jong ? a : b);
      }
      return ch + b;
    }
    const jong = (c - 0xac00) % 28;
    if (a === '으로' || a === '로') return ch + (jong && jong !== 8 ? '으로' : '로');
    return ch + (jong ? a : b);
  });
}
