import { SPECIES } from '../js/data.js';
import * as B from '../js/battle.js';
import { world, REGIONS, GYMS, TOWER, TOWER_TEAMS, ariTeam } from '../js/world.js';
const { maps } = world();
const WILD = +(process.argv[2] || 8); // 길마다 야생 싸움 수
const STARTER = +(process.argv[3] || 1);
const bst = (sp) => Object.values(SPECIES[sp].base).reduce((a, b) => a + b, 0);
function fight(party, foes, ai, items, kind = 'trainer') {
  const b = B.newBattle({ kind, party, foes, ai, items: {}, name: 'x' });
  const pside = b.p; pside.items = { ...items }; pside.switched = 0;
  for (let t = 0; t < 300 && !b.over; t++) {
    if (b.need) { const i = party.findIndex(m => m.hp > 0); B.forceSwitch(b, i); continue; }
    let a = B.chooseAI(b, pside, 2);
    if (a.k === 'item') pside.items[a.id]--;
    const ev = B.turn(b, a);
    for (const e of ev) if (e.k === 'learn') { /* 새 기술: 가장 약한 기술 대신 */ const m = e.mon; m.moves.sort((x, y) => (B && 0)); m.moves[0] = { id: e.id, pp: 10 }; }
  }
  return b.result;
}
const clone = (x) => JSON.parse(JSON.stringify(x));
function evolveAll(party, badges) {
  for (const m of party) {
    for (let k = 0; k < 3; k++) {
      let to = B.evoReady(m);
      if (!to && badges >= 5) { const e = SPECIES[m.sp].evo; if (e && e.item) to = e.to; }
      if (!to) break;
      B.evolve(m, to);
      m.moves = B.movesAt(m.sp, m.lv).map(id => ({ id, pp: 30 }));
    }
  }
}
function refreshMoves(m) { m.moves = B.movesAt(m.sp, m.lv).map(id => ({ id, pp: 40 })); }
function gainExp(party, n, idx) {
  party.forEach((m, i) => { const ev = []; B.addExp(m, i === idx ? n : Math.floor(n / 2), ev); });
  party.forEach(refreshMoves);
}
let party = [B.makeMon(STARTER, 5)];
let rr = 0;
const report = [];
function trainerExp(team, mult = 1) { let s = 0; for (const [sp, lv] of team) s += B.expGain({ sp, lv }, true); return s * mult; }
for (let gi = 0; gi < 8; gi++) {
  const reg = REGIONS[gi], route = maps['route' + gi];
  // 잡기: 길의 꿈요정 중 가장 센 것 하나
  const cands = reg.enc.filter(e => e[3] >= 8).map(e => e[0]).sort((a, b) => bst(b) - bst(a));
  for (const pick of cands.filter(sp => !party.some(m => m.sp === sp)).slice(0, gi < 3 ? 2 : 1)) {
    const mon = B.makeMon(pick, reg.enc.find(e => e[0] === pick)[2]);
    if (party.length < 6) party.push(mon);
    else { party.sort((a, b) => bst(b.sp) * b.lv - bst(a.sp) * a.lv); if (bst(pick) * mon.lv > bst(party[5].sp) * party[5].lv) party[5] = mon; }
  }
  // 경험치: 야생, 길 트레이너, 관문 수련생
  const avgW = reg.enc.reduce((s, e) => s + (e[1] + e[2]) / 2 * e[3], 0) / reg.enc.reduce((s, e) => s + e[3], 0);
  for (let w = 0; w < WILD; w++) { const e = reg.enc[w % reg.enc.length]; gainExp(party, B.expGain({ sp: e[0], lv: Math.round(avgW) }, false), rr++ % party.length); }
  for (const o of route.objs.filter(o => o.k === 'tr')) for (const t of o.team) gainExp(party, B.expGain({ sp: t[0], lv: t[1] }, true), rr++ % party.length);
  for (const o of maps['gym' + gi].objs.filter(o => o.k === 'tr')) for (const t of o.team) gainExp(party, B.expGain({ sp: t[0], lv: t[1] }, true), rr++ % party.length);
  evolveAll(party, gi);
  // 라이벌
  // 관문
  const items = gi < 2 ? { potion: 3 } : gi < 4 ? { super: 3 } : { hyper: 3 };
  let wins = 0; const N = 60;
  for (let k = 0; k < N; k++) {
    const p = clone(party); p.forEach(B.healMon);
    const foes = GYMS[gi].team.map(([sp, lv]) => B.makeMon(sp, lv, { ivMax: true }));
    if (fight(p, foes, 2, items) === 'win') wins++;
  }
  report.push(`관문${gi + 1} ${GYMS[gi].t} ace${GYMS[gi].lv}: 파티 ${party.map(m => SPECIES[m.sp].n + m.lv).join(' ')} → 승률 ${Math.round(wins / N * 100)}%`);
  gainExp(party, trainerExp(GYMS[gi].team, 1), 0);
  // 다음 길 라이벌 경험
  const rk = { 2: 1, 5: 2, 7: 3 }[gi + 1];
}
// 9번 길
{ const reg = REGIONS[8]; const avgW = 37; for (let w = 0; w < WILD; w++) { const e = reg.enc[w % reg.enc.length]; gainExp(party, B.expGain({ sp: e[0], lv: avgW }, false), rr++ % party.length); }
  for (const o of maps.route8.objs.filter(o => o.k === 'tr')) for (const t of o.team) gainExp(party, B.expGain({ sp: t[0], lv: t[1] }, true), rr++ % party.length); evolveAll(party, 8); }
// 탑 (연전, 회복 없음) + 챔피언
let win = 0, reachedChamp = 0; const floors=[0,0,0,0,0,0,0,0]; const N = 40;
for (let k = 0; k < N; k++) {
  const p = clone(party); p.forEach(B.healMon); let ok = true;
  const bag = { hyper: 10, revive: 4, max: 2 };
  for (let f = 0; f < 4 && ok; f++) { if (process.env.HEAL) p.forEach(B.healMon); for (const g of TOWER[f].pair) {
    const foes = TOWER_TEAMS[g].map(([sp, d]) => B.makeMon(sp, TOWER[f].lv + d, { ivMax: true }));
    if (fight(p, foes, 3, bag) !== 'win') { ok = false; break; }
    // 층 사이 깨움 풀잎 등 사용 흉내
    for (const m of p) if (m.hp <= 0 && bag.revive > 0) { bag.revive--; m.hp = Math.floor(B.maxHp(m) / 2); }
    for (const m of p) if (m.hp > 0 && m.hp < B.maxHp(m) * 0.5 && bag.hyper > 0) { bag.hyper--; m.hp = Math.min(B.maxHp(m), m.hp + 150); }
    floors[f*2+TOWER[f].pair.indexOf(g)]++;
  } }
  if (!ok) continue;
  reachedChamp++;
  if (process.env.HEAL) p.forEach(B.healMon);
  const foes = ariTeam(4, STARTER).map(([sp, lv]) => B.makeMon(sp, lv, { ivMax: true }));
  if (fight(p, foes, 3, bag) === 'win') win++;
}
report.push(`탑 전 파티: ${party.map(m => SPECIES[m.sp].n + m.lv).join(' ')} → 탑 통과 ${Math.round(reachedChamp / N * 100)}%, 챔피언까지 ${Math.round(win / N * 100)}%`);
console.log(report.join('\n')); console.log('tower wins by battle', floors.join(' '));
