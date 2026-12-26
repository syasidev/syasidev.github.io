// 케모미미 별의 기사단: 모험 진행 (부대, 창고, 금화, 지원, 장 순서). 저장은 이 객체 그대로 JSON
import { FRIENDS, ITEMS, CLASSES, ORDER, SHOP, SUPPORT_PAIRS } from './data.js';
import { CHAPTERS, SIDES, ALL, skirmish } from './maps.js';
import * as G from './game.js';

export function newCampaign(diff = 'normal', mode = 'casual') {
  const c = { v: 1, diff, mode, next: 0, cleared: {}, roster: {}, joined: [], gold: 800, convoy: [], sup: {}, supSeen: {}, battle: null, turns: 0, kills: 0, battles: 0, fallen: [], sideDone: {}, skSeed: 1, log: [], at: Date.now() };
  for (const id of ['miyu', 'kongi', 'toto']) join(c, id);
  c.convoy.push({ id: 'potion', n: 3 });
  return c;
}
export function join(c, id, rec) {
  if (c.joined.includes(id)) return;
  c.joined.push(id);
  c.roster[id] = rec || G.newRec(id);
}
export const alive = (c) => c.joined.filter((id) => !c.fallen.includes(id));
export const nextChapter = (c) => CHAPTERS[c.next] || null;
export const shopLevel = (c) => (c.next >= 10 ? 3 : c.next >= 5 ? 2 : 1);
export const shopList = (c) => SHOP.filter((id) => (ITEMS[id].lv || 1) <= shopLevel(c));
export const sidesOpen = (c) => SIDES.filter((s) => c.cleared[s.after] && !c.sideDone[s.id]);
export const done = (c) => c.next >= CHAPTERS.length;

// 출격 준비: 꼭 나가야 하는 친구
export function forced(c, ch) {
  const out = ['miyu'];
  for (const n of ch.newcomers || []) out.push(n.id);
  if (ch.need && c.joined.includes(ch.need) && !c.fallen.includes(ch.need)) out.push(ch.need);
  return [...new Set(out)];
}
// 처음 고를 부대 (강한 순서로 채움)
export function defaultDeploy(c, ch) {
  const f = forced(c, ch).filter((id) => c.joined.includes(id) || (ch.newcomers || []).some((n) => n.id === id));
  const rest = alive(c).filter((id) => !f.includes(id)).sort((a, b) => power(c.roster[b]) - power(c.roster[a]));
  return [...f, ...rest].slice(0, ch.deploy);
}
export function power(r) { return r.lv + (CLASSES[r.cls].tier === 2 ? 20 : 0); }

export function startBattle(c, chId, deploy, seed) {
  const ch = chId === 'sk' ? c.skCh : ALL[chId];
  for (const n of ch.newcomers || []) join(c, n.id);
  const army = deploy.map((id) => ({ id, rec: c.roster[id] }));
  // 고정 자리가 있는 친구는 앞에, 나머지는 start 순서대로
  const fixed = ch.fixed || {};
  const free = army.filter((a) => !fixed[a.id]);
  const fx = army.filter((a) => fixed[a.id]);
  const starts = ch.start.filter(([x, y]) => !Object.values(fixed).some(([a, b]) => a === x && b === y));
  const ch2 = Object.assign({}, ch, { start: [], fixed });
  const list = [];
  free.forEach((a, k) => { if (starts[k]) { list.push(a); ch2.start.push(starts[k]); } });
  for (const a of fx) list.push(a);
  ch2.start = [...ch2.start];
  ch2.fixed = fixed;
  // 같이 싸우는 친구 기록 (루·나비·포코)
  ch2.allies = (ch.allies || []).map((n) => n.id ? Object.assign({}, n, { rec: c.roster[n.id] || G.newRec(n.id) }) : n).filter((n) => !(n.id && c.joined.includes(n.id)));
  const b = G.newBattle(ch2, list, { diff: c.diff, sup: c.sup, seed: seed != null ? seed : (Date.now() & 0xffffff) });
  // 이미 합류한 친구에게 걸린 대화는 지움
  b.talks = b.talks.filter((t) => !(t.b && c.joined.includes(t.b)));
  b.events = b.events.filter((e) => !(e.join && e.join.every((id) => c.joined.includes(id))));
  b.deploy = deploy;
  c.battle = b;
  return b;
}

// 전투가 끝났을 때 (승리)
export function finishBattle(c, b) {
  const ch = b.ch === 'sk' ? c.skCh : ALL[b.ch];
  G.writeBack(b, c.roster);
  for (const id of b.joined) { if (!c.joined.includes(id)) c.joined.push(id); if (id === 'ari') fixAri(c); }
  // 대화로 못 데려온 친구도 장이 끝나면 합류 (이야기상 같이 감)
  const late = [];
  for (const n of ch.allies || []) if (n.id || (n.o && n.o.id)) late.push(n.id || n.o.id);
  for (const t of ch.talks || []) if (t.recruit && t.b) late.push(t.b);
  for (const id of late) if (FRIENDS[id] && !c.joined.includes(id)) join(c, id);
  for (const s of b.sent) addConvoy(c, s.id, s.n);
  for (const k in b.supGain) c.sup[k] = (c.sup[k] || 0) + b.supGain[k];
  const reward = (ch.reward || 0);
  c.gold += b.gold + reward;
  c.turns += b.turn; c.kills += b.kills; c.battles++;
  // 쓰러진 친구: 고전 모드면 떠남, 기본은 다음 전투에 다시
  const fell = b.units.filter((u) => u.id && u.team === 'p' && !u.alive && !u.escaped).map((u) => u.id);
  if (c.mode === 'classic') for (const id of fell) if (id !== 'miyu' && !c.fallen.includes(id)) c.fallen.push(id);
  const out = { gold: b.gold, reward, fell, got: b.sent.slice(), gifts: [] };
  if (b.ch === 'sk') { c.skSeed++; }
  else if (ch.after) { c.sideDone[ch.id] = 1; c.cleared[ch.id] = 1; }
  else {
    c.cleared[ch.id] = 1;
    c.next = Math.max(c.next, CHAPTERS.indexOf(ch) + 1);
    const nx = CHAPTERS[c.next];
    if (nx && nx.gift) for (const id of nx.gift) { addConvoy(c, id); out.gifts.push(id); }
  }
  c.battle = null;
  c.at = Date.now();
  return out;
}
function fixAri(c) {
  // 적으로 나왔던 아리는 친구 능력치로 다시
  c.roster.ari = G.newRec('ari');
}
export function addConvoy(c, id, n) {
  const it = ITEMS[id];
  c.convoy.push({ id, n: n || it.n0 || 1 });
}

// 연습 전투
export function makeSkirmish(c) {
  const ids = alive(c);
  const avg = ids.reduce((s, id) => s + power(c.roster[id]), 0) / ids.length;
  const regions = ['meadow', 'forest'];
  if (c.next >= 8) regions.push('snow');
  if (c.next >= 10) regions.push('desert');
  if (c.next >= 13) regions.push('volcano');
  if (c.next >= 14) regions.push('sky');
  const region = regions[c.skSeed % regions.length];
  const n = Math.min(12, 5 + Math.floor(ids.length * 0.8));
  c.skCh = skirmish(c.skSeed * 7919 + 13, region, Math.max(1, Math.round(avg - 2)), n);
  return c.skCh;
}

// 전직
export function canPromote(c, id) {
  const r = c.roster[id];
  return r && CLASSES[r.cls].up && r.lv >= 10;
}
export function sealSource(c, id) {
  const r = c.roster[id];
  const k = r.items.findIndex((s) => s.id === 'seal');
  if (k >= 0) return { where: 'unit', k };
  const j = c.convoy.findIndex((s) => s.id === 'seal');
  if (j >= 0) return { where: 'convoy', k: j };
  return null;
}
export function promote(c, id) {
  if (!canPromote(c, id)) return false;
  const s = sealSource(c, id);
  if (!s) return false;
  const list = s.where === 'unit' ? c.roster[id].items : c.convoy;
  if (--list[s.k].n <= 0) list.splice(s.k, 1);
  return G.promote(c.roster[id]);
}

// 상점
export function buy(c, id, to) {
  const it = ITEMS[id];
  if (c.gold < it.price) return false;
  c.gold -= it.price;
  const s = { id, n: it.n0 || 1 };
  if (to && c.roster[to] && c.roster[to].items.length < 5) c.roster[to].items.push(s);
  else c.convoy.push(s);
  return true;
}
export const sellPrice = (s) => Math.floor((ITEMS[s.id].price || 0) / 2 * ((s.n || 1) / (ITEMS[s.id].n0 || 1)));

// 지원 대화 (쌓인 점수로 열린 것 중 안 본 것)
export function supportList(c) {
  const out = [];
  for (const [a, b] of SUPPORT_PAIRS) {
    if (!c.joined.includes(a) || !c.joined.includes(b)) continue;
    const k = G.supKey(a, b), r = G.supRank(c.sup[k] || 0), seen = c.supSeen[k] || 0;
    out.push({ a, b, k, rank: r, seen, pts: c.sup[k] || 0 });
  }
  return out;
}
