// 코코의 방탈출 추리 검사기:  node games/kemo-escape/tools/check.mjs [c1 c2 ...]
// 1) 표 검사: 없는 장면·아이템·단서·퍼즐을 가리키지 않는지
// 2) 퍼즐: 화면에서 할 수 있는 행동만으로 풀리는지 (solve 또는 너비 우선), 정답이 기호 목록 안에 있는지
// 3) 진행: 모든 상태를 너비 우선으로 훑어 막다른 상태(더 할 일이 없는데 탈출 못 함)가 없는지,
//    퍼즐은 필요한 단서(need)를 다 모은 뒤에만 푼다고 보고, 탈출할 때 추리에 필요한 단서가 다 모였는지
// 4) 무작위로 수천 번 끝까지 해 보기
import { CASES } from '../js/data.js';
import * as E from '../js/engine.js';
import { P, check } from '../js/puzzles.js';
import { hitRect } from '../js/draw.js';

const want = process.argv.slice(2);
let bad = 0;
const err = (C, m) => { bad++; console.log('  ✗ [' + C.id + '] ' + m); };

function staticCheck(C) {
  const V = C.views;
  for (const [rid, R] of Object.entries(C.rooms)) for (const v of R.views) if (!V[v]) err(C, `방 ${rid}: 없는 장면 ${v}`); else if (V[v].room !== rid) err(C, `장면 ${v}의 방이 ${rid}이 아님`);
  if (!V[C.start]) err(C, '시작 장면 없음');
  const acts = [];
  for (const [vid, v] of Object.entries(V)) {
    if (!C.rooms[v.room]) err(C, `장면 ${vid}: 없는 방 ${v.room}`);
    if (v.back && !V[v.back]) err(C, `장면 ${vid}: 없는 돌아갈 곳 ${v.back}`);
    for (const p of v.props || []) {
      if (p.on || p.use) {
        if (!p.id) err(C, `장면 ${vid}: id 없는 물건 (${p.k})`);
        const [x, y, w, h] = hitRect(p);
        if (!(x >= -1 && y >= -1 && x + w <= 362 && y + h <= 442)) err(C, `장면 ${vid}/${p.id}: 화면 밖 (${x},${y},${w},${h})`);
      }
      for (const o of p.on || []) acts.push([vid + '/' + p.id, o]);
      for (const [it, u] of Object.entries(p.use || {})) { if (!C.items[it]) err(C, `${vid}/${p.id}: 없는 아이템 ${it}에 쓰기`); acts.push([vid + '/' + p.id + ' ← ' + it, u]); }
    }
  }
  for (const [id, it] of Object.entries(C.items)) for (const o of it.on || []) acts.push(['아이템 ' + id, o]);
  for (const c of C.combine || []) { acts.push(['합치기 ' + c.a + '+' + c.b, c]); if (!C.items[c.a] || !C.items[c.b]) err(C, '합치기: 없는 아이템'); }
  for (const [id, z] of Object.entries(C.puzzles)) {
    acts.push(['퍼즐 ' + id, z.then]);
    for (const c of z.need || []) if (!C.clues[c]) err(C, `퍼즐 ${id}: 없는 단서 ${c}`);
  }
  for (const [where, a] of acts) {
    if (!a) continue;
    for (const g of [].concat(a.get || [], a.take || [])) if (!C.items[g]) err(C, `${where}: 없는 아이템 ${g}`);
    for (const c of [].concat(a.clue || [])) if (!C.clues[c]) err(C, `${where}: 없는 단서 ${c}`);
    if (a.zoom && !V[a.zoom]) err(C, `${where}: 없는 장면 ${a.zoom}`);
    if (a.go && !V[a.go]) err(C, `${where}: 없는 장면 ${a.go}`);
    if (a.puzzle && !C.puzzles[a.puzzle]) err(C, `${where}: 없는 퍼즐 ${a.puzzle}`);
    for (const t of [].concat(a.if || [])) for (const tok of t.split('&')) {
      const k = tok.trim().replace(/^!/, '');
      if (k.startsWith('has:') || k.startsWith('got:') || k.startsWith('used:')) { if (!C.items[k.split(':')[1]]) err(C, `${where}: 조건의 없는 아이템 ${k}`); }
      else if (k.startsWith('clue:')) { if (!C.clues[k.slice(5)]) err(C, `${where}: 조건의 없는 단서 ${k}`); }
      else if (k.startsWith('solved:')) { if (!C.puzzles[k.slice(7)]) err(C, `${where}: 조건의 없는 퍼즐 ${k}`); }
    }
  }
  for (const d of C.deduce) if (!(d.a >= 0 && d.a < d.o.length)) err(C, '추리 정답 번호가 이상함: ' + d.q);
  for (const h of C.hints) if (h.t.length !== 3) err(C, '힌트가 3단계가 아님: ' + h.until);
}

function puzzleCheck(C) {
  for (const [id, z] of Object.entries(C.puzzles)) {
    const r = check(z.type, z.p);
    if (!r.ok) err(C, `퍼즐 ${id} (${z.type}): ${r.why}`);
    if (z.type === 'dial') z.p.a.forEach((a, i) => { if (!z.p.w[i].includes(a)) err(C, `퍼즐 ${id}: 정답 ${a}이 바퀴에 없음`); });
    if (z.type === 'latin' && P.latin.count(z.p) !== 1) err(C, `퍼즐 ${id}: 답이 하나가 아님 (${P.latin.count(z.p)})`);
    if (z.verify) { const v = z.verify(C); if (v !== true) err(C, `퍼즐 ${id}: 단서와 정답이 안 맞음 — ${v}`); }
    z._n = r.n;
  }
}

// ───── 진행 검사 ─────
const key = (S) => Object.keys(S.f).sort().join(',') + '|' + [...S.inv].sort().join(',');
const clone = (S) => ({ ...S, f: { ...S.f }, inv: [...S.inv], ps: {}, log: [] });
function views(C, S) {
  const seen = new Set([C.start]), q = [C.start];
  while (q.length) {
    const v = q.pop(), nb = [];
    const sd = E.sides(C, v); if (sd) nb.push(...sd);
    if (C.views[v].back) nb.push(C.views[v].back);
    for (const p of E.props(C, S, v)) { const o = E.variant(C, S, p); if (o && (o.zoom || o.go)) nb.push(o.zoom || o.go); }
    for (const n of nb) if (!seen.has(n)) { seen.add(n); q.push(n); }
  }
  return seen;
}
function moves(C, S) {
  const out = [], vs = views(C, S);
  const tryAct = (label, f) => { const T = clone(S); const ev = f(T); if (key(T) !== key(S)) out.push({ label, T, ev }); };
  for (const v of vs) for (const p of E.props(C, S, v)) {
    if (!p.on && !p.use) continue;
    const o = E.variant(C, S, p);
    if (o && o.puzzle) {
      const z = C.puzzles[o.puzzle];
      if ((z.need || []).every((c) => S.f['clue:' + c])) tryAct('퍼즐 ' + o.puzzle, (T) => { E.perform(C, T, { ...o, puzzle: null }); return E.solvePuzzle(C, T, o.puzzle); });
      else tryAct(v + '/' + p.id, (T) => E.perform(C, T, { ...o, puzzle: null }));
    } else if (o) tryAct(v + '/' + p.id, (T) => E.perform(C, T, o));
    for (const it of S.inv) if (p.use && p.use[it]) tryAct(it + '→' + p.id, (T) => E.useOn(C, T, it, p));
  }
  for (const it of S.inv) tryAct('살펴보기 ' + it, (T) => E.examine(C, T, it));
  for (let i = 0; i < S.inv.length; i++) for (let j = i + 1; j < S.inv.length; j++) tryAct('합치기 ' + S.inv[i] + '+' + S.inv[j], (T) => E.combine(C, T, S.inv[i], S.inv[j]));
  return out;
}
function flowCheck(C) {
  const S0 = E.newState(C), seen = new Map([[key(S0), null]]), q = [S0];
  let wins = 0, dead = 0, qi = 0, minSteps = Infinity;
  const need = [...new Set(C.deduce.flatMap((d) => d.need || []))];
  const used = new Set();
  while (qi < q.length) {
    const S = q[qi++];
    if (S.f.escaped) {
      wins++;
      const miss = need.filter((c) => !S.f['clue:' + c]);
      if (miss.length && wins < 3) err(C, '단서 없이 탈출할 수 있음: ' + miss.join(', '));
      continue;
    }
    const ms = moves(C, S);
    if (!ms.length) { dead++; if (dead <= 3) err(C, '막다른 상태: ' + key(S)); continue; }
    for (const m of ms) {
      used.add(m.label);
      const k = key(m.T);
      if (!seen.has(k)) { seen.set(k, key(S)); m.T.depth = (S.depth || 0) + 1; q.push(m.T); }
    }
    if (seen.size > 300000) { console.log('  … 상태가 너무 많아 멈춤'); break; }
  }
  if (!wins) err(C, '탈출할 수 없음');
  for (const id of Object.keys(C.puzzles)) if (![...used].some((l) => l === '퍼즐 ' + id)) err(C, `퍼즐 ${id}에 닿을 수 없음`);
  const hs = new Set(); for (const S of q) if (S.f.escaped) for (const h of C.hints) if (E.cond(S, h.until)) hs.add(h.until);
  for (const h of C.hints) if (h.until !== 'done' && !hs.has(h.until)) err(C, '힌트 단계가 탈출 때 이뤄지지 않음: ' + h.until);
  return { states: seen.size, wins, dead };
}
function randomRuns(C, n) {
  let steps = 0, shards = 0;
  for (let k = 0; k < n; k++) {
    let S = E.newState(C), t = 0;
    while (!S.f.escaped) {
      const ms = moves(C, S);
      if (!ms.length) { err(C, '무작위 진행에서 막힘: ' + key(S)); return; }
      S = ms[Math.floor(Math.random() * ms.length)].T; t++;
    }
    steps += t; if (S.f.shard) shards++;
  }
  return { avg: (steps / n).toFixed(1), shard: Math.round(shards / n * 100) + '%' };
}

for (const C of CASES) {
  if (want.length && !want.includes(C.id)) continue;
  const before = bad;
  staticCheck(C); puzzleCheck(C);
  const f = flowCheck(C), r = randomRuns(C, 300);
  const pz = Object.entries(C.puzzles).map(([id, z]) => `${id}:${z.type}(${z._n})`).join(' ');
  console.log(`${bad === before ? '✓' : '✗'} ${C.id} ${C.title} — 상태 ${f.states}, 끝 ${f.wins}, 무작위 평균 ${r && r.avg}걸음 (조각 ${r && r.shard}) | ${pz}`);
}
console.log(bad ? `문제 ${bad}개` : '모두 통과');
process.exit(bad ? 1 : 0);
