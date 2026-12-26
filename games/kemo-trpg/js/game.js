// 케모미미 주사위 왕국: 규칙 (화면 없음, 노드에서 돌아간다)
import { HEROES, ITEMS, FOES, FIGHTS } from './data.js';
import { SCENES, TALES } from './story.js';

export const PARTY = 3, MAX_STAR = 5;
let rnd = Math.random;
export function setRandom(f) { rnd = f || Math.random; }
export const die = (n) => 1 + Math.floor(rnd() * n);
export function dice([n, d]) { let s = 0; for (let i = 0; i < n; i++) s += die(d); return s; }

// ───────── 모험 한 판 ─────────
export function newRun(ids, tale = 'bell') {
  const T = TALES[tale];
  const run = { v: 1, tale, w: T.w || 0, party: ids.slice(0, PARTY), lvl: 1, st: { might: 0, agi: 0, wis: 0, cha: 0 }, hp: {}, gold: 20, items: { potion: 2 }, star: 2, k: 0, a: 0, f: {}, used: {}, sc: T.go, back: T.go, up: 0, fight: null, rolls: 0, crits: 0 };
  heal(run);
  return run;
}
export const maxHp = (run, id) => HEROES[id].hp + (run.lvl - 1) * 5;
export const stat = (run, id, s) => (s === 'luck' ? 0 : HEROES[id].st[s] + run.st[s]);
export function heal(run, n) { for (const id of run.party) run.hp[id] = n == null ? maxHp(run, id) : Math.max(1, Math.min(maxHp(run, id), run.hp[id] + n)); }
export const notes = (run) => ['n1', 'n2', 'n3'].filter((f) => run.f[f]).length;

export const taleOf = (run) => TALES[run.tale || 'bell']; // 예전 저장에는 tale이 없다
export const clues = (run) => Object.entries(taleOf(run).clues || {}).filter(([f]) => run.f[f]);
export const clueN = (run) => clues(run).filter(([, c]) => c[1]).length;

export function meets(run, need) {
  if (!need) return true;
  return (!need.f || !!run.f[need.f]) && (!need.nf || !run.f[need.nf]) && (!need.i || run.items[need.i] > 0) &&
    (!need.g || run.gold >= need.g) && (!need.k || run.k >= need.k) && (!need.a || run.a >= need.a) && (!need.notes || notes(run) >= need.notes) && (!need.cl || clueN(run) >= need.cl);
}
// 지금 고를 수 있는 선택지 (번호를 붙여서)
export function choices(run, id = run.sc) {
  return (SCENES[id].c || []).map((c, i) => ({ c, i })).filter(({ c, i }) => meets(run, c.need) && !(c.once && run.used[id + i]));
}
export function road(run) {
  const n = notes(run);
  if (n === 3 && !run.f.c2) { run.f.c2 = 1; return 'c2'; }
  if (n >= 1 && n < 3 && !run.f.c1) { run.f.c1 = 1; return 'c1'; }
  return 'map';
}
// '@road'(첫 이야기), '@hub'(시간이 정해진 이야기)를 진짜 장면으로
function dest(run, go) {
  if (go === '@road') return road(run);
  if (go !== '@hub') return go;
  const T = taleOf(run);
  if (run.w <= T.w / 2 && !run.f.rest) { run.f.rest = 1; return T.rest; }
  return run.w > 0 ? T.hub : T.late;
}
// 얻고 잃는 것. 화면에 보여 줄 [아이콘, 글] 목록을 돌려준다
export function give(run, e) {
  const out = [];
  if (!e) return out;
  if (e.half) { const n = Math.floor(run.gold / 2); run.gold -= n; if (n) out.push(['🪙', '-' + n]); }
  if (e.g) { const g = Math.max(-run.gold, e.g); run.gold += g; if (g) out.push(['🪙', (g > 0 ? '+' : '') + g]); }
  for (const i of e.i || []) {
    if (ITEMS[i].one && run.items[i]) { run.gold += 20; out.push(['🪙', '+20']); continue; }
    run.items[i] = (run.items[i] || 0) + 1; out.push([ITEMS[i].e, ITEMS[i].n]);
  }
  if (e.w) run.w = Math.max(0, run.w + e.w);
  if (e.use) run.items[e.use]--;
  for (const f of e.f || []) run.f[f] = 1;
  if (e.k) { run.k += e.k; out.push(['💗', '다정함 +1']); }
  if (e.a) { run.a += e.a; out.push(['🦊', '아리가 기뻐한다']); }
  if (e.star) { run.star = Math.min(MAX_STAR, run.star + e.star); out.push(['⭐', '별빛 점 +1']); }
  if (e.hp) { heal(run, e.hp); out.push(['💥', '모두 체력 ' + e.hp]); }
  if (e.heal) { heal(run); out.push(['💚', '모두 회복']); }
  if (e.lv) run.up += e.lv;
  return out;
}
// 결과를 적용하고 다음 장면으로 (싸움이 있으면 run.fight에 남긴다)
export function resolve(run, i, res) {
  const id = run.sc, c = SCENES[id].c[i], o = res == null ? c : c[res];
  if (c.once) run.used[id + i] = 1;
  const gains = give(run, o.e);
  if (SCENES[o.go] && SCENES[o.go].shop) run.back = id;
  if (o.fight) run.fight = { id: o.fight, go: o.go, peace: o.peace || o.go, tries: 0 };
  else run.sc = dest(run, o.go);
  return { text: o.r || '', gains };
}
export function levelUp(run, s) {
  run.st[s]++; run.up--; run.lvl++;
  heal(run, 5 + 6);
}

// ───────── 판정 ─────────
export function bonusOf(run, ck) {
  if (!ck.b) return 0;
  if (ck.b[0] === 'kind') return Math.min(6, run.k);
  if (ck.b[0] === 'clues') return clueN(run) * ck.b[1];
  return run.f[ck.b[0]] ? ck.b[1] : 0;
}
export function checkMod(run, id, ck) { return stat(run, id, ck.s) + bonusOf(run, ck); }
export function chance(mod, dc) { return Math.max(5, Math.min(95, (21 - (dc - mod)) * 5)); }
export function rollCheck(run, id, ck) {
  const n = die(20), mod = checkMod(run, id, ck);
  run.rolls++; if (n === 20) run.crits++;
  return { n, mod, total: n + mod, ok: n === 20 || (n !== 1 && n + mod >= ck.dc) };
}

// ───────── 싸움 ─────────
export function newBattle(run, id = run.fight.id) {
  const F = FIGHTS[id], L = run.lvl, tries = (run.fight && run.fight.tries) || 0;
  const soft = Math.max(0.55, 1 - tries * 0.15); // 질 때마다 아리가 조금 봐준다
  const allies = run.party.map((h, k) => ({ side: 0, key: h, k, name: HEROES[h].name, hp: Math.max(run.hp[h], Math.ceil(maxHp(run, h) / 3)), max: maxHp(run, h), def: HEROES[h].def + (run.items.charm ? 1 : 0) + Math.floor((L - 1) / 2), i: stat(run, h, 'agi'), cd: [0, 0], s: {} }));
  const foes = F.foes.map((f, k) => {
    const E = FOES[f], hp = Math.round(E.hp * (1 + 0.17 * (L - 1)) * soft), same = F.foes.filter((x) => x === f).length > 1;
    return { side: 1, key: f, k, name: E.n + (same ? ' ' + 'ABC'[F.foes.slice(0, k).filter((x) => x === f).length] : ''), hp, max: hp, def: E.def + Math.floor((L - 1) / 2), hit: E.hit + Math.floor(L / 2), pow: L + 1, i: E.i, turn: 0, s: {} };
  });
  const all = [...allies, ...foes];
  for (const u of all) u.init = die(20) + u.i;
  const order = all.slice().sort((a, b) => b.init - a.init || a.side - b.side);
  for (const u of foes) if (FOES[u.key].big) order.splice((order.indexOf(u) + Math.ceil(order.length / 2)) % (order.length + 1), 0, u); // 우두머리는 한 바퀴에 두 번 움직인다
  return { run, id, F, allies, foes, order, at: -1, round: 1, talk: 0, over: null };
}
const alive = (l) => l.filter((u) => u.hp > 0);
function check(b, ev) {
  if (b.over) return;
  if (!alive(b.foes).length) b.over = 'win';
  else if (!alive(b.allies).length) b.over = 'lose';
  if (b.over) ev.push({ k: 'over', r: b.over });
}
function hurt(b, u, n, ev, o = {}) {
  if (u.s.guard) n = Math.ceil(n / 2);
  if (u.s.shield) { const a = Math.min(u.s.shield, n); u.s.shield -= a; n -= a; if (a) ev.push({ k: 'block', u, n: a }); }
  u.hp = Math.max(0, u.hp - n);
  if (n) ev.push({ k: 'dmg', u, n, crit: o.crit, hp: u.hp });
  if (u.hp <= 0) { u.s = {}; ev.push({ k: 'down', u }); }
}
function cure(u, n, ev) { const was = u.hp; u.hp = Math.min(u.max, u.hp + n); if (u.hp > was) ev.push({ k: 'heal', u, n: u.hp - was, hp: u.hp }); }
// 다음 차례. 돌려주는 것: { u, ev } — 우리 편이면 act()를 기다린다
export function next(b) {
  const ev = [];
  for (let guard = 0; guard < 40 && !b.over; guard++) {
    b.at++;
    if (b.at >= b.order.length) { b.at = 0; b.round++; }
    const u = b.order[b.at];
    if (u.hp <= 0) continue;
    if (u.s.burn) { u.s.burn--; hurt(b, u, 3 + Math.floor(b.run.lvl / 2), ev, {}); check(b, ev); if (b.over || u.hp <= 0) continue; }
    delete u.s.guard;
    for (const k of ['taunt', 'counter']) if (u.s[k]) u.s[k]--;
    if (u.side === 0) u.cd = u.cd.map((x) => Math.max(0, x - 1));
    if (u.s.stun) { u.s.stun--; ev.push({ k: 'stun', u }); tick(u); continue; }
    if (u.side === 1) foeTurn(b, u, ev);
    return { u, ev };
  }
  return { u: null, ev };
}
function tick(u) { for (const k of ['buff', 'mark']) if (u.s[k]) u.s[k]--; }
function target(b) {
  const l = alive(b.allies), t = l.find((u) => u.s.taunt);
  if (t) return t;
  const see = l.filter((u) => !u.s.hide), p = see.length ? see : l;
  return p[die(p.length) - 1];
}
function foeHit(b, u, t, d, ev, all) {
  const n = die(20), total = n + u.hit, def = t.def, ok = n === 20 || (n !== 1 && total >= def);
  if (!all) ev.push({ k: 'roll', u, to: t, n, total, ok });
  if (!ok && !all) { ev.push({ k: 'miss', u: t }); return; }
  let x = dice(d) + u.pow + (n === 20 && !all ? dice(d) : 0);
  if (!ok) x = Math.ceil(x / 2); // 광역은 피해도 절반
  hurt(b, t, x, ev, { crit: n === 20 && !all });
  if (t.s.counter && t.hp > 0 && u.hp > 0 && !all) { ev.push({ k: 'say', u: t, t: '반격!' }); hurt(b, u, die(8) + stat(b.run, t.key, 'might') + b.run.lvl, ev); }
}
function foeTurn(b, u, ev) {
  const E = FOES[u.key]; u.turn++;
  if (u.s.charge) {
    u.s.charge = 0;
    ev.push({ k: 'act', u, t: E.big.n, big: 1 });
    if (E.big.all) for (const t of alive(b.allies)) foeHit(b, u, t, E.big.d, ev, 1);
    else foeHit(b, u, target(b), E.big.d, ev);
  } else if (E.big && u.turn % E.big.every === E.big.every - 1) { u.s.charge = 1; ev.push({ k: 'charge', u, t: E.big.n }); }
  else foeHit(b, u, target(b), E.d, ev);
  tick(u); check(b, ev);
}
function strike(b, u, t, o, ev) {
  const run = b.run, hid = u.s.hide, n = die(20), mod = stat(run, u.key, o.s) + 3 + Math.floor((run.lvl - 1) / 2) + (o.hit || 0) + (u.s.buff ? 2 : 0) + (t.s.mark ? 2 : 0) + (hid ? 3 : 0);
  const crit = n >= (o.crit || 20), ok = crit || (n !== 1 && n + mod >= t.def);
  run.rolls++; if (n === 20) run.crits++;
  ev.push({ k: 'roll', u, to: t, n, total: n + mod, ok, crit });
  if (!ok) { ev.push({ k: 'miss', u: t }); return false; }
  let x = dice(o.d) + (crit ? dice(o.d) : 0) + stat(run, u.key, o.s) + run.lvl - 1 + (u.s.buff ? 2 : 0) + (t.s.mark ? 3 : 0) + (run.items.whet ? 1 : 0);
  if (hid) x *= 2;
  hurt(b, t, Math.max(1, x), ev, { crit });
  if (t.hp > 0) {
    if (o.burn) t.s.burn = o.burn;
    if (o.mark) t.s.mark = o.mark;
    if (o.stun) { t.s.stun = (t.s.stun || 0) + o.stun; if (t.s.charge) { t.s.charge = 0; ev.push({ k: 'say', u: t, t: '집중이 깨졌다!' }); } }
  }
  return true;
}
export function canTalk(b) { return !!b.F.talk && !b.over; }
export function talkMod(b, u) { return stat(b.run, u.key, 'cha') + Math.min(4, Math.floor(b.run.k / 2)); }
// 우리 편 행동: { t: 'atk'|'sk'|'guard'|'talk'|'item', i(기술 번호/물건), to(대상) }
export function act(b, a) {
  const u = b.order[b.at], ev = [], run = b.run, H = HEROES[u.key];
  const hid = u.s.hide;
  if (a.t === 'atk') strike(b, u, a.to, H.atk, ev);
  else if (a.t === 'sk') {
    const s = H.sk[a.i]; u.cd[a.i] = s.cd + 1;
    ev.push({ k: 'act', u, t: s.n });
    if (s.d) for (const t of s.to === 'foes' ? alive(b.foes) : [a.to]) for (let h = 0; h < (s.hits || 1) && t.hp > 0; h++) strike(b, u, t, s, ev);
    else for (const t of s.to === 'allies' ? b.allies : s.to === 'self' ? [u] : [a.to]) {
      if (t.hp <= 0) { if (s.heal && s.to === 'ally') cure(t, dice(s.heal) + stat(run, u.key, s.s) + run.lvl, ev); continue; }
      if (s.heal) cure(t, dice(s.heal) + stat(run, u.key, s.s) + run.lvl * (s.to === 'ally' ? 2 : 1), ev);
      if (s.shield) { t.s.shield = Math.max(t.s.shield || 0, s.shield + run.lvl * 2); ev.push({ k: 'up', u: t, e: '🛡️' }); }
      if (s.buff) { t.s.buff = s.buff + (t === u ? 1 : 0); ev.push({ k: 'up', u: t, e: '💪' }); }
      if (s.taunt) t.s.taunt = s.taunt;
      if (s.counter) t.s.counter = s.counter;
      if (s.hide) { t.s.hide = 1; ev.push({ k: 'up', u: t, e: '🌑' }); }
    }
  } else if (a.t === 'guard') { u.s.guard = 1; u.cd = u.cd.map((x) => Math.max(0, x - 1)); ev.push({ k: 'up', u, e: '🛡️' }); }
  else if (a.t === 'item') {
    run.items[a.i]--;
    ev.push({ k: 'act', u, t: ITEMS[a.i].n });
    if (a.i === 'potion') cure(a.to, 14 + run.lvl * 2, ev);
    else for (const t of alive(b.foes)) hurt(b, t, dice([2, 6]) + run.lvl, ev);
  } else if (a.t === 'talk') {
    const n = die(20), mod = talkMod(b, u), ok = n === 20 || (n !== 1 && n + mod >= b.F.talk.dc);
    run.rolls++; if (n === 20) run.crits++;
    ev.push({ k: 'roll', u, n, total: n + mod, ok, talk: 1 });
    if (ok) b.talk += n === 20 ? 2 : 1;
    ev.push({ k: 'talk', u, ok, n: Math.min(b.talk, b.F.talk.need), need: b.F.talk.need });
    if (b.talk >= b.F.talk.need) { b.over = 'peace'; ev.push({ k: 'over', r: 'peace' }); }
  }
  if (hid && a.t !== 'guard') delete u.s.hide;
  tick(u); check(b, ev);
  return ev;
}
// 싸움이 끝난 뒤 정리
export function finish(run, b) {
  if (b.over === 'lose') { run.fight.tries++; heal(run); return { text: '', gains: [] }; }
  for (const a of b.allies) run.hp[a.key] = Math.max(a.hp, Math.ceil(a.max * 0.4));
  const pe = b.over === 'peace';
  const gains = give(run, { ...(pe ? b.F.pe : b.F.e), g: b.F.gold });
  run.sc = dest(run, pe ? run.fight.peace : run.fight.go); run.fight = null;
  return { text: pe ? b.F.peace : b.F.win, gains };
}
export function usePotion(run, id) {
  if (!(run.items.potion > 0) || run.hp[id] >= maxHp(run, id)) return false;
  run.items.potion--; run.hp[id] = Math.min(maxHp(run, id), run.hp[id] + 14 + run.lvl * 2); return true;
}
export function buy(run, i) {
  const it = ITEMS[i];
  if (run.gold < it.price || (it.one && run.items[i])) return false;
  run.gold -= it.price; run.items[i] = (run.items[i] || 0) + 1; return true;
}
