// 케모미미 카드 모험: 모험 진행과 전투 규칙 (노드에서도 돌아감)
import { HEROES, CARDS, ENEMIES, ACTS, ROWS, RELICS, EVENTS, STATUS, POWERS } from './data.js';

// ───────────── 난수 (모험마다 seed, 상태는 run.rs에 저장) ─────────────
export function rnd(run) { let s = run.rs >>> 0 || 1; s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; run.rs = s; return s / 4294967296; }
const ri = (run, a, b) => a + Math.floor(rnd(run) * (b - a + 1));
const pickR = (run, arr) => arr[Math.floor(rnd(run) * arr.length)];
function shuffleR(run, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(run) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export const TOTAL_FLOORS = ACTS.length * (ROWS + 1);
export const floorOf = (act, row) => act * (ROWS + 1) + row + 1;

// ───────────── 모험 ─────────────
export function newRun(heroIdx, seed) {
  const H = HEROES[heroIdx];
  const run = { v: 1, hero: heroIdx, hp: H.hp, maxHp: H.hp, gold: 99, deck: H.deck.map((id) => ({ id, up: 0 })), relics: [H.relic], act: 0, row: -1, col: -1, map: null, rs: (seed >>> 0) || 12345, seenEv: [], removeCost: 75, floor: 0, kills: 0 };
  run.map = genMap(run);
  return run;
}

export function genMap(run) {
  const rows = [];
  for (let r = 0; r < ROWS; r++) {
    const n = r === 0 ? 3 : ri(run, 2, 4);
    const xs = []; for (let i = 0; i < n; i++) xs.push((i + 0.5) / n + (rnd(run) - 0.5) * 0.12 / n);
    rows.push(xs.map((x) => ({ x, t: 'fight', next: [] })));
  }
  // 이어 주기: 가장 가까운 곳 + 가끔 옆 칸
  for (let r = 0; r < ROWS - 1; r++) {
    const A = rows[r], B = rows[r + 1];
    A.forEach((a, i) => {
      let best = 0; B.forEach((b, j) => { if (Math.abs(b.x - a.x) < Math.abs(B[best].x - a.x)) best = j; });
      a.next.push(best);
      if (rnd(run) < 0.45) { const j2 = best + (rnd(run) < 0.5 ? -1 : 1); if (j2 >= 0 && j2 < B.length && Math.abs(B[j2].x - a.x) < 0.45) a.next.push(j2); }
    });
    B.forEach((b, j) => {
      if (!A.some((a) => a.next.includes(j))) { let best = 0; A.forEach((a, i) => { if (Math.abs(a.x - b.x) < Math.abs(A[best].x - b.x)) best = i; }); A[best].next.push(j); }
    });
    A.forEach((a) => { a.next = [...new Set(a.next)].sort((x, y) => x - y); });
  }
  // 칸 종류
  for (let r = 0; r < ROWS; r++) for (const nd of rows[r]) {
    if (r === 0) nd.t = 'fight';
    else if (r === ROWS - 1) nd.t = 'rest';
    else if (r === 3) nd.t = 'chest';
    else {
      const w = [['fight', 46], ['event', 22], ['elite', r >= 2 ? 13 : 0], ['shop', 10], ['rest', r >= 2 && r !== ROWS - 2 ? 9 : 0]];
      let sum = 0; for (const [, v] of w) sum += v; let x = rnd(run) * sum;
      for (const [t, v] of w) { x -= v; if (x <= 0) { nd.t = t; break; } }
    }
  }
  return rows;
}

// 지금 갈 수 있는 칸들 [row, col]
export function choices(run) {
  if (run.row === -1) return run.map[0].map((_, i) => [0, i]);
  if (run.row === ROWS - 1) return [[ROWS, 0]]; // 보스
  if (run.row === ROWS) return [];
  return run.map[run.row][run.col].next.map((j) => [run.row + 1, j]);
}
export function nodeType(run, r, c) { return r === ROWS ? 'boss' : run.map[r][c].t; }
export function enter(run, r, c) { run.row = r; run.col = c; run.floor = floorOf(run.act, r); return nodeType(run, r, c); }
export function nextAct(run) {
  run.act++; run.row = -1; run.col = -1; run.map = genMap(run);
  run.hp = Math.min(run.maxHp, run.hp + Math.ceil((run.maxHp - run.hp) * 0.6));
}

export function pickEnemies(run, kind) {
  const A = ACTS[run.act];
  if (kind === 'boss') return A.boss.slice();
  if (kind === 'elite') return pickR(run, A.elite).slice();
  const early = run.row < 2;
  return pickR(run, early ? A.easy : A.hard).slice();
}

// ───────────── 카드 ─────────────
export function cardDef(c) { const D = CARDS[c.id]; return c.up ? Object.assign({}, D, D.up, { name: D.name + '+' }) : D; }
export function cardPool(run, rar) { const h = HEROES[run.hero].id; return Object.keys(CARDS).filter((id) => CARDS[id].rar === rar && (!CARDS[id].hero || CARDS[id].hero === h)); }
export function rollCard(run, weights) {
  const x = rnd(run) * 100;
  const rar = x < weights[0] ? 1 : x < weights[0] + weights[1] ? 2 : 3;
  return pickR(run, cardPool(run, rar));
}
export function cardRewards(run, kind) {
  const w = kind === 'boss' ? [0, 0, 100] : kind === 'elite' ? [45, 40, 15] : [62, 32, 6];
  const n = run.relics.includes('ribbon') ? 4 : 3, out = [];
  let guard = 0;
  while (out.length < n && guard++ < 50) { const id = rollCard(run, w); if (!out.includes(id)) out.push(id); }
  return out;
}
export function goldReward(run, kind) {
  const g = kind === 'boss' ? ri(run, 70, 90) : kind === 'elite' ? ri(run, 28, 38) : ri(run, 12, 20);
  return Math.round(g * (run.relics.includes('coin') ? 1.3 : 1));
}
export function randomRelic(run) {
  const pool = Object.keys(RELICS).filter((k) => !RELICS[k].start && !run.relics.includes(k));
  return pool.length ? pickR(run, pool) : null;
}
export function gainRelic(run, id) {
  if (!id || run.relics.includes(id)) return;
  run.relics.push(id);
  if (id === 'milk') { run.maxHp += 10; run.hp += 10; }
}
export function shopStock(run) {
  const cards = [], seen = new Set();
  for (let i = 0; i < 5; i++) {
    let id, g = 0; do { id = rollCard(run, [50, 37, 13]); } while (seen.has(id) && g++ < 20); seen.add(id);
    const base = [0, 50, 75, 150][CARDS[id].rar];
    cards.push({ id, price: Math.round(base * (0.9 + rnd(run) * 0.2)), sold: false });
  }
  const relics = [];
  for (let i = 0; i < 2; i++) { const r = randomRelic(run); if (r && !relics.some((x) => x.id === r)) relics.push({ id: r, price: ri(run, 140, 190), sold: false }); }
  return { cards, relics, removed: false };
}
export function pickEvent(run) {
  const left = EVENTS.filter((e) => !run.seenEv.includes(e.id));
  const ev = left.length ? pickR(run, left) : pickR(run, EVENTS);
  run.seenEv.push(ev.id);
  return ev;
}

// ───────────── 전투 ─────────────
let uidN = 1;
export function newCombat(run, ids, kind) {
  const C = {
    run, kind, turn: 0, energy: 0, maxEnergy: 3, nextEnergy: 0, atkCount: 0, log: [], over: false, win: false,
    p: { hp: run.hp, maxHp: run.maxHp, block: 0, st: {}, pw: {} },
    en: [], draw: [], hand: [], disc: [], exh: []
  };
  ids.forEach((id) => addEnemy(C, id));
  C.draw = shuffleR(run, run.deck.map((c) => ({ id: c.id, up: c.up, uid: uidN++ })));
  const R = run.relics;
  if (R.includes('fang')) addSt(C.p, 'str', 1);
  if (R.includes('redGlove')) addSt(C.p, 'str', 1);
  if (R.includes('leaf')) addSt(C.p, 'dex', 1);
  if (R.includes('scarf')) addSt(C.p, 'thorns', 3);
  if (R.includes('hammer')) C.en.forEach((e) => addSt(e, 'vuln', 1));
  if (R.includes('teapot')) C.p.hp = Math.min(C.p.maxHp, C.p.hp + 3);
  startTurn(C);
  return C;
}
function addEnemy(C, id) {
  const E = ENEMIES[id], run = C.run;
  const hp = ri(run, E.hp[0], E.hp[1]);
  const e = { id, E, name: E.name, hp, maxHp: hp, block: 0, st: Object.assign({}, E.start || {}), mi: -1, hist: [], intent: null, uid: uidN++ };
  C.en.push(e);
  chooseIntent(C, e);
  return e;
}
function chooseIntent(C, e) {
  const M = e.E.moves;
  let i;
  if (e.E.ai === 'cycle') i = (e.mi + 1) % M.length;
  else {
    let g = 0;
    do { i = Math.floor(rnd(C.run) * M.length); } while (M.length > 1 && e.hist.length >= 2 && e.hist[e.hist.length - 1] === i && e.hist[e.hist.length - 2] === i && g++ < 20);
  }
  e.mi = i; e.hist.push(i); e.intent = M[i];
}
export const alive = (C) => C.en.filter((e) => e.hp > 0);
function addSt(who, s, n) { who.st[s] = (who.st[s] || 0) + n; if (who.st[s] <= 0) delete who.st[s]; }

export function atkDamage(src, tgt, base) {
  let d = base + (src.st.str || 0);
  if (src.st.weak) d = Math.floor(d * 0.75);
  if (tgt && tgt.st.vuln) d = Math.floor(d * 1.5);
  return Math.max(0, d);
}
export function blockGain(C, n) { return Math.max(0, n + (C.p.st.dex || 0)); }

function hurt(C, tgt, n, kind) {
  const who = tgt === C.p ? 'p' : C.en.indexOf(tgt);
  let blocked = 0;
  if (kind !== 'hp') { blocked = Math.min(tgt.block, n); tgt.block -= blocked; n -= blocked; }
  tgt.hp -= n;
  C.log.push({ type: 'hit', who, n, blocked, kind });
  if (tgt !== C.p && tgt.hp <= 0) { tgt.hp = 0; C.log.push({ type: 'die', who }); C.run.kills++; }
  if (tgt === C.p && tgt.hp <= 0) { tgt.hp = 0; C.over = true; C.win = false; C.log.push({ type: 'lose' }); }
}
function attack(C, src, tgt, base) {
  if (!tgt || tgt.hp <= 0) return;
  hurt(C, tgt, atkDamage(src, tgt, base), 'atk');
  if (tgt.st.thorns && src.hp > 0) hurt(C, src, tgt.st.thorns, 'thorns');
}

function drawCards(C, n) {
  for (let i = 0; i < n; i++) {
    if (C.hand.length >= 10) break;
    if (!C.draw.length) { if (!C.disc.length) break; C.draw = shuffleR(C.run, C.disc); C.disc = []; C.log.push({ type: 'shuffle' }); }
    C.hand.push(C.draw.pop());
  }
}

function startTurn(C) {
  C.turn++; C.atkCount = 0;
  const p = C.p, R = C.run.relics;
  p.block = 0;
  if (p.st.poison) { hurt(C, p, p.st.poison, 'hp'); addSt(p, 'poison', -1); if (C.over) return; }
  if (p.pw.strTurn) addSt(p, 'str', p.pw.strTurn);
  if (p.pw.poisonTurn) for (const e of alive(C)) applyTo(C, e, 'poison', p.pw.poisonTurn);
  C.energy = C.maxEnergy + C.nextEnergy; C.nextEnergy = 0;
  if (R.includes('marble') && C.turn % 3 === 0) C.energy++;
  let n = 5 + (p.pw.drawTurn || 0);
  if (C.turn === 1) {
    if (R.includes('wand')) C.energy++;
    if (R.includes('bell')) n += 2;
    if (R.includes('fan')) n += 2;
    if (R.includes('acorn')) p.block += 10;
  }
  drawCards(C, n);
  C.log.push({ type: 'turn', n: C.turn });
}

function applyTo(C, tgt, s, n) {
  if (s === 'poison' && C.run.relics.includes('apple') && tgt !== C.p) n += 1;
  addSt(tgt, s, n);
}

export function needsTarget(c) { return !!cardDef(c).tgt; }
export function canPlay(C, hi) { const c = C.hand[hi]; return c && !C.over && cardDef(c).cost <= C.energy; }

function runFx(C, fx, tgt) {
  const p = C.p;
  for (const f of fx) {
    const [op, a, b] = f;
    if (C.over && op !== 'heal') break;
    switch (op) {
      case 'dmg': for (let i = 0; i < (b || 1); i++) attack(C, p, tgt, a); break;
      case 'dmgAll': for (let i = 0; i < (b || 1); i++) for (const e of alive(C)) attack(C, p, e, a); break;
      case 'dmgRand': for (let i = 0; i < b; i++) { const al = alive(C); if (!al.length) break; attack(C, p, pickR(C.run, al), a); } break;
      case 'dmgBlock': attack(C, p, tgt, p.block - (p.st.str || 0)); break;
      case 'heavy': attack(C, p, tgt, a + (p.st.str || 0) * (b - 1)); break;
      case 'block': p.block += blockGain(C, a); C.log.push({ type: 'block', who: 'p' }); break;
      case 'blockStr': p.block += blockGain(C, a + (p.st.str || 0)); C.log.push({ type: 'block', who: 'p' }); break;
      case 'draw': drawCards(C, a); break;
      case 'energy': C.energy += a; break;
      case 'nextEnergy': C.nextEnergy += a; break;
      case 'heal': p.hp = Math.min(p.maxHp, p.hp + a); C.log.push({ type: 'heal', who: 'p', n: a }); break;
      case 'lose': hurt(C, p, a, 'hp'); break;
      case 'apply': if (tgt && tgt.hp > 0) applyTo(C, tgt, a, b); break;
      case 'applyAll': for (const e of alive(C)) applyTo(C, e, a, b); break;
      case 'self': addSt(p, a, b); break;
      case 'pow': p.pw[a] = (p.pw[a] || 0) + b; break;
      case 'poisonX': if (tgt && tgt.st.poison) tgt.st.poison *= a; break;
      case 'ifAtk': if (C.atkCount >= a) runFx(C, [b], tgt); break;
      case 'ifPoison': if (tgt && tgt.st.poison) runFx(C, [a], tgt); break;
    }
  }
}

export function play(C, hi, ti) {
  if (!canPlay(C, hi)) return false;
  const c = C.hand[hi], D = cardDef(c);
  let tgt = null;
  if (D.tgt) { const al = alive(C); tgt = C.en[ti]; if (!tgt || tgt.hp <= 0) tgt = al.length === 1 ? al[0] : null; if (!tgt) return false; }
  C.energy -= D.cost;
  C.hand.splice(hi, 1);
  C.log.push({ type: 'play', id: c.id, t: D.t });
  if (D.t === 'atk') C.atkCount++;
  runFx(C, D.fx, tgt);
  if (D.t === 'atk' && C.p.pw.atkPing) { const al = alive(C); if (al.length) attack(C, C.p, pickR(C.run, al), C.p.pw.atkPing); }
  if (D.t === 'pow') { /* 능력은 사라짐 */ }
  else if (D.ex) C.exh.push(c);
  else C.disc.push(c);
  checkWin(C);
  return true;
}

function checkWin(C) {
  if (!C.over && alive(C).length === 0) { C.over = true; C.win = true; C.log.push({ type: 'win' }); }
}

export function endTurn(C) {
  if (C.over) return;
  const p = C.p, R = C.run.relics;
  if (p.pw.endBlock) p.block += p.pw.endBlock;
  if (R.includes('hourglass')) p.block += 3;
  C.disc.push(...C.hand); C.hand = [];
  for (const s of ['weak', 'vuln']) if (p.st[s]) addSt(p, s, -1);
  // 적 차례
  for (const e of C.en.slice()) {
    if (e.hp <= 0 || C.over) continue;
    e.block = 0;
    if (e.st.poison) { hurt(C, e, e.st.poison, 'hp'); addSt(e, 'poison', -1); if (e.hp <= 0) { checkWin(C); continue; } }
    const m = e.intent;
    C.log.push({ type: 'act', who: C.en.indexOf(e), n: m.n });
    if (m.block) e.block += m.block;
    if (m.buff) for (const k in m.buff) addSt(e, k, m.buff[k]);
    if (m.atk) for (let i = 0; i < m.atk[1] && !C.over && e.hp > 0; i++) attack(C, e, p, m.atk[0]);
    if (m.debuff) for (const k in m.debuff) applyTo(C, p, k, m.debuff[k]);
    if (m.heal) { e.hp = Math.min(e.maxHp, e.hp + m.heal); C.log.push({ type: 'heal', who: C.en.indexOf(e), n: m.heal }); }
    if (m.summon && alive(C).length < 4) { addEnemy(C, m.summon); C.log.push({ type: 'summon' }); }
    for (const s of ['weak', 'vuln']) if (e.st[s]) addSt(e, s, -1);
    if (e.st.ritual) addSt(e, 'str', e.st.ritual);
    if (e.hp > 0) chooseIntent(C, e);
  }
  checkWin(C);
  if (C.over) return;
  startTurn(C);
}

// 전투 끝: 모험에 반영
export function finishCombat(C) {
  const run = C.run;
  run.hp = Math.max(0, C.p.hp);
  if (C.win) {
    if (run.relics.includes('clover')) run.hp = Math.min(run.maxHp, run.hp + 6);
    if (run.relics.includes('cookie')) run.hp = Math.min(run.maxHp, run.hp + 3);
  }
}

// 카드 설명 (전투 중이면 힘·약화·취약 반영 숫자)
export function cardText(c, C, tgt) {
  const D = cardDef(c), p = C ? C.p : { st: {}, block: 0 };
  const dm = (n) => { if (!C) return n; const v = atkDamage(p, tgt || null, n); return v; };
  const bl = (n) => C ? blockGain(C, n) : n;
  const S = (s) => STATUS[s].name;
  const one = (f) => {
    const [op, a, b] = f;
    switch (op) {
      case 'dmg': return b ? `피해 ${dm(a)} × ${b}` : `피해 ${dm(a)}`;
      case 'dmgAll': return `모든 적에게 피해 ${dm(a)}`;
      case 'dmgRand': return `무작위 적에게 피해 ${dm(a)} × ${b}`;
      case 'dmgBlock': return `내 방어만큼 피해${C ? ` (${dm(p.block - (p.st.str || 0))})` : ''}`;
      case 'heavy': return `피해 ${C ? dm(a + (p.st.str || 0) * (b - 1)) : a}. 힘이 ${b}배로 적용`;
      case 'block': return `방어 ${bl(a)}`;
      case 'blockStr': return `방어 ${C ? bl(a + (p.st.str || 0)) : a}. 힘만큼 더`;
      case 'draw': return `카드 ${a}장 뽑기`;
      case 'energy': return `에너지 +${a}`;
      case 'nextEnergy': return `다음 턴 에너지 +${a}`;
      case 'heal': return `체력 ${a} 회복`;
      case 'lose': return `체력 ${a} 잃음`;
      case 'apply': return `${S(a)} ${b}`;
      case 'applyAll': return `모든 적에게 ${S(a)} ${b}`;
      case 'self': return `${S(a)} +${b}`;
      case 'pow': return POWERS[a].desc.replace('n', b);
      case 'poisonX': return `대상의 독 ${a}배`;
      case 'ifAtk': return `이번 턴 공격을 ${a}장 이상 냈으면 ${one(b)}`;
      case 'ifPoison': return `대상이 독이면 ${one(a)}`;
    }
    return '';
  };
  let s = D.fx.map(one).join('. ');
  if (D.ex) s += '. 소멸';
  return s;
}

// 적 의도 요약 (화면용)
export function intentInfo(C, e) {
  const m = e.intent, out = [];
  if (m.atk) out.push({ k: 'atk', n: atkDamage(e, C.p, m.atk[0]), x: m.atk[1] });
  if (m.block) out.push({ k: 'def', n: m.block });
  if (m.buff) out.push({ k: 'buff' });
  if (m.debuff) out.push({ k: 'debuff' });
  if (m.heal) out.push({ k: 'heal', n: m.heal });
  if (m.summon) out.push({ k: 'summon' });
  return out;
}

export function applyEvent(run, fx) {
  const out = [];
  if (fx.heal) { run.hp = Math.min(run.maxHp, run.hp + fx.heal); out.push(`체력 ${fx.heal} 회복`); }
  if (fx.lose) { run.hp = Math.max(1, run.hp - fx.lose); out.push(`체력 ${fx.lose} 잃음`); }
  if (fx.maxHp) { run.maxHp += fx.maxHp; run.hp += fx.maxHp; out.push(`최대 체력 +${fx.maxHp}`); }
  if (fx.gold) { run.gold = Math.max(0, run.gold + fx.gold); out.push(fx.gold > 0 ? `+${fx.gold}냥` : `${fx.gold}냥`); }
  if (fx.relic) { const r = randomRelic(run); if (r) { gainRelic(run, r); out.push(`${RELICS[r].icon} ${RELICS[r].name} 얻음`); } }
  if (fx.card) { const id = rollCard(run, fx.card === 3 ? [0, 0, 100] : [60, 32, 8]); run.deck.push({ id, up: 0 }); out.push(`카드 '${CARDS[id].name}' 얻음`); }
  if (fx.gamble) {
    const x = rnd(run);
    if (x < 0.35) { run.gold += 60; out.push('대박! +60냥'); }
    else if (x < 0.7) { const r = randomRelic(run); if (r) { gainRelic(run, r); out.push(`${RELICS[r].icon} ${RELICS[r].name} 얻음`); } }
    else { const id = rollCard(run, [50, 40, 10]); run.deck.push({ id, up: 0 }); out.push(`카드 '${CARDS[id].name}' 얻음`); }
  }
  return out;
}
export function upgradable(run) { return run.deck.map((c, i) => i).filter((i) => !run.deck[i].up && CARDS[run.deck[i].id].up); }
export function randomUpgrade(run, n) {
  const ids = shuffleR(run, upgradable(run)).slice(0, n);
  ids.forEach((i) => { run.deck[i].up = 1; });
  return ids.map((i) => cardDef(run.deck[i]).name);
}
