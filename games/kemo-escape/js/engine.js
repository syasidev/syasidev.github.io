// 코코의 방탈출 추리: 사건 진행 규칙 (화면 없이 노드에서도 돌아감)
// 사건 표(cases/*.js)의 형식은 DESIGN.md. 상태 S는 그대로 저장한다.
//  S = { c: 사건 id, f: {깃발: 1}, inv: [아이템], view, t: 걸린 초, hint: {단계: 연 수}, hp: 힌트 점수, miss: 추리 틀린 수, ps: {퍼즐: 상태}, log: [[누가, 말]] }
import { P } from './puzzles.js';

export function newState(C) {
  return { c: C.id, f: {}, inv: [], view: C.start, t: 0, hint: {}, hp: 0, miss: 0, ps: {}, log: [], ded: [] };
}

// 조건: 'a & !b & has:열쇠' — 깃발 이름, has:아이템(가방에 있음), got:아이템(얻은 적 있음), clue:단서, solved:퍼즐
export function cond(S, e) {
  if (!e) return true;
  return e.split('&').every((tok) => {
    tok = tok.trim(); let neg = false;
    if (tok[0] === '!') { neg = true; tok = tok.slice(1); }
    const v = tok.startsWith('has:') ? S.inv.includes(tok.slice(4)) : !!S.f[tok];
    return neg ? !v : v;
  });
}

// 장면의 물건 중 지금 보이는 것
export function props(C, S, vid) { return (C.views[vid].props || []).filter((p) => cond(S, p.if)); }

// 누를 수 있는 곳(물건)에서 지금 일어날 일: on 목록 중 첫째로 맞는 것
export function variant(C, S, spot) {
  for (const v of spot.on || []) {
    if (!cond(S, v.if)) continue;
    if (v.get && [].concat(v.get).every((g) => S.f['got:' + g])) continue;
    if (v.puzzle && S.f['solved:' + v.puzzle]) continue;
    if (v.shard && S.f.shard) continue;
    return v;
  }
  return null;
}

// 행동 하나를 해 본다. 돌려주는 사건 목록을 화면이 차례로 보여 준다
// 행동 칸: t(코코의 혼잣말·설명), say([[누가, 말]] — 'k' 코코, 'h' 조수), get, clue, set, unset, take(가방에서 뺌), zoom, go, puzzle, win, shard
export function perform(C, S, a, ev = []) {
  if (!a) return ev;
  if (a.t) ev.push({ k: 'say', who: a.by || 'n', t: a.t });
  if (a.say) for (const [w, t] of a.say) ev.push({ k: 'say', who: w, t });
  for (const it of [].concat(a.take || [])) { const i = S.inv.indexOf(it); if (i >= 0) S.inv.splice(i, 1); S.f['used:' + it] = 1; }
  for (const it of [].concat(a.get || [])) { if (S.f['got:' + it]) continue; S.f['got:' + it] = 1; S.inv.push(it); ev.push({ k: 'get', item: it }); }
  for (const c of [].concat(a.clue || [])) { if (S.f['clue:' + c]) continue; S.f['clue:' + c] = 1; ev.push({ k: 'clue', id: c }); }
  for (const f of [].concat(a.set || [])) S.f[f] = 1;
  for (const f of [].concat(a.unset || [])) delete S.f[f];
  if (a.shard && !S.f.shard) { S.f.shard = 1; ev.push({ k: 'shard' }); }
  if (a.zoom) ev.push({ k: 'view', v: a.zoom });
  if (a.go) ev.push({ k: 'view', v: a.go });
  if (a.puzzle) ev.push({ k: 'puzzle', id: a.puzzle });
  if (a.win) {
    const miss = missingClues(C, S);
    if (miss.length) ev.push({ k: 'say', who: 'k', t: '잠깐! 범인을 밝히려면 단서가 더 필요해. (남은 단서 ' + miss.length + '개)' });
    else { S.f.escaped = 1; ev.push({ k: 'win' }); }
  }
  return ev;
}

// 물건 누르기
export function tap(C, S, spot) {
  const v = variant(C, S, spot);
  if (!v) return [{ k: 'say', who: 'n', t: spot.look || '특별한 건 없어 보여.' }];
  return perform(C, S, v);
}

// 퍼즐을 풀었을 때
export function solvePuzzle(C, S, id) {
  if (S.f['solved:' + id]) return [];
  S.f['solved:' + id] = 1; delete S.ps[id];
  return perform(C, S, C.puzzles[id].then, [{ k: 'solved', id }]);
}

// 아이템을 물건에 쓰기
export function useOn(C, S, item, spot) {
  const u = spot.use && spot.use[item];
  if (u && cond(S, u.if)) return perform(C, S, u);
  if (u && u.no) return [{ k: 'say', who: 'h', t: u.no }];
  return [{ k: 'say', who: 'h', t: (C.wrongUse && C.wrongUse[item]) || C.nope || '여기엔 안 맞는 것 같아.', bad: 1 }];
}

// 아이템 둘 합치기
export function combine(C, S, a, b) {
  const r = (C.combine || []).find((c) => (c.a === a && c.b === b) || (c.a === b && c.b === a));
  if (!r || !cond(S, r.if)) return [{ k: 'say', who: 'h', t: '그 둘은 합쳐지지 않아.', bad: 1 }];
  return perform(C, S, { take: r.keep ? [] : [a, b], ...r });
}

// 가방 속 아이템 살펴보기
export function examine(C, S, item) {
  const I = C.items[item], v = I.on ? variant(C, S, I) : null;
  if (v) return perform(C, S, v);
  return [{ k: 'say', who: 'n', t: I.d }];
}

// 지금 갈 수 있는 장면들 (방 안 화살표, 확대·문)
export function roomOf(C, vid) { return C.views[vid].room; }
export function sides(C, vid) {
  const V = C.views[vid];
  if (V.back) return null;
  const vs = C.rooms[V.room].views, i = vs.indexOf(vid);
  if (vs.length < 2) return null;
  return [vs[(i + vs.length - 1) % vs.length], vs[(i + 1) % vs.length]];
}

// 추리에 필요한 단서 중 아직 못 모은 것
export function needClues(C) { return [...new Set(C.deduce.flatMap((d) => d.need || []))]; }
export function missingClues(C, S) { return needClues(C).filter((c) => !S.f['clue:' + c]); }
// 단서가 나오는 방 이름
export function clueRoom(C, id) {
  const has = (a) => a && [].concat(a.clue || []).includes(id);
  for (const [vid, v] of Object.entries(C.views)) for (const p of v.props || []) {
    if ((p.on || []).some(has) || Object.values(p.use || {}).some(has)) return C.rooms[v.room].n;
  }
  for (const it of Object.values(C.items)) if ((it.on || []).some(has)) return '가방 속 ' + it.n;
  for (const z of Object.values(C.puzzles)) if (has(z.then)) return z.title;
  return '';
}

// 힌트: 아직 이루지 못한 첫 단계. 출구를 연 뒤 단서가 모자라면 '단서 찾기' 단계
export function hintStep(C, S) {
  if (C.exit && cond(S, C.exit) && !S.f.escaped && missingClues(C, S).length) return 'clue';
  return (C.hints || []).findIndex((h) => !cond(S, h.until) && cond(S, h.if));
}
export function hintText(C, S, i) {
  if (i !== 'clue') return C.hints[i].t;
  const miss = missingClues(C, S), room = clueRoom(C, miss[0]);
  return ['문은 열렸지만, 범인을 밝힐 단서가 아직 ' + miss.length + '개 모자라.', '아직 눌러 보지 않은 물건을 살펴봐. 가방 속 아이템도 살펴볼 수 있어.', '‘' + room + '’에 아직 못 찾은 단서가 있어.'];
}
export function useHint(C, S) {
  const i = hintStep(C, S);
  if (i === -1) return null;
  const n = S.hint[i] || 0, T = hintText(C, S, i);
  if (n < T.length) { S.hint[i] = n + 1; S.hp++; }
  return { i, n: Math.min(n + 1, T.length), t: T.slice(0, n + 1) };
}

// 별: 해결 ★, 힌트 점수 2 이하 ★, 기준 시간 안 ★ (추리를 틀리면 힌트 점수 +1)
export function stars(C, S) {
  return 1 + (S.hp + S.miss <= 2 ? 1 : 0) + (S.t <= C.par * 60 ? 1 : 0);
}

// 퍼즐 상태 꺼내기
export function puzzleState(C, S, id) {
  const Z = C.puzzles[id];
  if (!S.ps[id]) S.ps[id] = P[Z.type].init(Z.p);
  return S.ps[id];
}
