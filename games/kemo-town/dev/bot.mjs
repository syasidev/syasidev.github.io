// 케모미미 마을 만들기: 경제 밸런스 확인용 봇 (사람처럼 짓는다). 사이트에서는 쓰지 않는다.
//   node games/kemo-town/dev/bot.mjs [days=300] [seed=1] [size=56] [scen]
import * as G from '../js/game.js';
import { BUILD, STAGES, RES, RES_ORDER, FOODS, T } from '../js/data.js';

const DAYS = +(process.argv[2] || 300), SEED = +(process.argv[3] || 1), SIZE = +(process.argv[4] || 56), SCEN = process.argv[5] || null;
const VERBOSE = process.env.V;

export function runBot(o = {}) {
  const g = SCEN || o.scen ? G.newGame({ scen: o.scen || SCEN }) : G.newGame({ size: o.size || SIZE, seed: o.seed ?? SEED });
  const hall = g.b[0];
  const ox = hall.x - 1, oy = hall.y + 2; // 길 격자: 3칸마다
  const isGrid = (x, y) => ((x - ox) % 3 + 3) % 3 === 0 || ((y - oy) % 3 + 3) % 3 === 0;
  const log = [], stageDay = [];
  let minCoin = Infinity, maxCoin = 0, built = 0, fails = 0;
  const say = (...a) => { if (VERBOSE) console.log(`D${G.dayOf(g)}`, ...a); };

  function connAdj(x, y, sz) {
    for (let i = 0; i < sz; i++) for (const [a, b] of [[x + i, y - 1], [x + i, y + sz], [x - 1, y + i], [x + sz, y + i]]) if (G.inB(g, a, b) && g.conn[G.idx(g, a, b)]) return true;
    return false;
  }
  let needCover = false;
  function score(id, x, y) {
    const d = BUILD[id], cx = x + d.sz / 2, cy = y + d.sz / 2, i = G.idx(g, x, y);
    let s = -Math.hypot(cx - hall.x - 1, cy - hall.y - 1);
    if (d.near) s += G.countNear(g, x, y, d.sz, d.near) * 2;
    if (d.home) { s += g.cov.water[i] * 6 + Math.min(20, g.fun[i]) * 0.5 - g.noise[i] * 8 + g.cov.shop[i] * 3 + g.cov.school[i] * 2 + g.cov.health[i] * 2 + g.cov.market[i] * 2; }
    if (d.noise || id === 'dump') { let hn = 0; for (const b of g.b) if (b.occ != null && Math.hypot(b.x - cx, b.y - cy) < d.noise + 2) hn++; s -= hn * 6; }
    if (d.cover) {
      // 범위 안의 집이 많은 곳
      let c = 0; for (const b of g.b) if (b.occ != null && Math.hypot(b.x + 0.5 - cx, b.y + 0.5 - cy) <= d.cover.r && !g.cov[d.cover.k][G.idx(g, b.x, b.y)]) c += 1 + b.occ * 0.2;
      if (needCover && c < (d.cover.k === 'water' ? 1 : 2)) return -Infinity;
      s += c * 3;
    }
    if (d.fun && !d.home) { let c = 0; for (const b of g.b) if (b.occ != null && Math.hypot(b.x + 0.5 - cx, b.y + 0.5 - cy) <= (d.funR || 4)) c++; s += c * 1.5; }
    return s;
  }
  function findSpot(id) {
    const d = BUILD[id];
    let best = null, bs = -Infinity;
    for (let y = 0; y < g.h - d.sz + 1; y++) for (let x = 0; x < g.w - d.sz + 1; x++) {
      // 격자 길 자리는 비워 둠
      let onGrid = false;
      for (let yy = y; yy < y + d.sz && !onGrid; yy++) for (let xx = x; xx < x + d.sz; xx++) if (isGrid(xx, yy) && g.t[G.idx(g, xx, yy)] !== T.WATER) { onGrid = true; break; }
      if (onGrid && !(d.near && d.near.t.includes(T.WATER))) continue;
      if (!connAdj(x, y, d.sz)) continue;
      const c = G.canPlace(g, id, x, y);
      if (!c.ok && c.why !== '재료가 모자라요') continue;
      if (!c.ok) continue;
      const s = score(id, x, y);
      if (s > bs && s > -1e9) { bs = s; best = [x, y]; }
    }
    return best;
  }
  // 격자 길 늘리기 (연결된 길에서 BFS)
  function expandRoads(n = 8, toward = null) {
    const seen = new Uint8Array(g.w * g.h), q = [], prev = new Int32Array(g.w * g.h).fill(-1);
    for (let i = 0; i < g.road.length; i++) if (g.conn[i]) { q.push(i); seen[i] = 1; }
    const add = [];
    let head = 0;
    while (head < q.length && add.length < n) {
      const i = q[head++], x = i % g.w, y = (i / g.w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = x + dx, b = y + dy;
        if (!G.inB(g, a, b)) continue;
        const j = G.idx(g, a, b);
        if (seen[j]) continue;
        seen[j] = 1;
        if (g.occ[j] || g.t[j] === T.MOUNT) continue;
        if (toward) {
          prev[j] = i;
          if (g.t[j] === T.WATER && g.bridgeMul > 2 && !toward.water) continue;
          q.push(j);
          if (toward.test(a, b)) {
            // 길 이음
            let k = j; const path = [];
            while (k >= 0 && !g.conn[k]) { path.push([k % g.w, (k / g.w) | 0]); k = prev[k]; }
            G.placeRoads(g, path.reverse());
            return path.length;
          }
          continue;
        }
        if (!isGrid(a, b) || g.t[j] === T.WATER) continue;
        q.push(j); add.push([a, b]);
      }
    }
    if (toward) return 0;
    return G.placeRoads(g, add);
  }
  function tryBuild(id, why, force) {
    if (!G.unlocked(g, id)) return false;
    const dj = BUILD[id].jobs || 0;
    if (dj && force !== 'stage' && g.jobs + dj > (force ? g.workers * 1.25 + 10 : g.workers + 6 + g.pop * 0.05)) return false;
    if (!G.canPay(g, G.costOf(g, id))) {
      // 재료만 모자라고 돈이 넉넉하면 포코에게 사서 짓기
      const c = G.costOf(g, id); let tot = 0; for (const k in c) if (k !== 'coin' && g.r[k] < c[k]) tot += (c[k] - g.r[k]) * G.buyPrice(g, k);
      if (!tot || g.r.coin < (c.coin || 0) + tot * 2 + 300) return false;
      for (const k in c) if (k !== 'coin' && g.r[k] < c[k]) G.trade(g, k, Math.ceil(c[k] - g.r[k]));
      if (!G.canPay(g, c)) return false;
    }
    let s = findSpot(id);
    if (!s) {
      const d = BUILD[id];
      if (d.near) {
        expandRoads(0, { test: (x, y) => G.countNear(g, x, y, 1, d.near) >= d.near.n + 1, water: d.near.t.includes(T.WATER) });
        s = findSpot(id);
      }
      if (!s) { expandRoads(10); s = findSpot(id); }
      if (!s) { fails++; (globalThis.FAILS ||= {})[id] = (globalThis.FAILS[id] || 0) + 1; return false; }
    }
    const r = G.place(g, id, s[0], s[1]);
    if (r.ok) { built++; say('짓기', BUILD[id].n, why || ''); return true; }
    return false;
  }
  const cnt = (id) => G.countB(g, id);
  const prodOf = (k) => { let v = 0; for (const b of g.b) { const d = BUILD[b.id]; if (d.make && d.make[k]) v += d.make[k] * [0, 1, 1.7, 2.5][b.lv]; } return v; };
  const useOf = (k) => { let v = 0; for (const b of g.b) { const d = BUILD[b.id]; if (d.use && d.use[k]) v += d.use[k] * [0, 1, 1.7, 2.5][b.lv]; } return v; };
  const chains = { bread: ['wheat', 'mill', 'bakery'], cheese: ['dairy', 'cheese'], jam: ['orchard', 'bee', 'jam'], cloth: ['sheep', 'weaver'], toy: ['lumber', 'sawmill', 'sheep', 'weaver', 'toyshop'], cake: ['wheat', 'mill', 'dairy', 'orchard', 'cakeshop'], perfume: ['flowerfarm', 'sandpit', 'glass', 'perfumery'], glass: ['sandpit', 'glass'], tools: ['mine', 'lumber', 'smith'], brick: ['quarry', 'kiln'], plank: ['lumber', 'sawmill'] };
  const producer = { wood: 'lumber', stone: 'quarry', fish: 'fishing', fruit: 'orchard', wheat: 'wheat', honey: 'bee', milk: 'dairy', wool: 'sheep', ore: 'mine', sand: 'sandpit', flower: 'flowerfarm', plank: 'sawmill', flour: 'mill', bread: 'bakery', cheese: 'cheese', jam: 'jam', brick: 'kiln', cloth: 'weaver', tools: 'smith', glass: 'glass', toy: 'toyshop', cake: 'cakeshop', perfume: 'perfumery' };
  // 부족한 자원: 쓰는 것보다 덜 만들면 만드는 곳을 더 짓기
  function balanceRes(k, extra = 0) {
    const id = producer[k];
    if (!id || !G.unlocked(g, id)) return false;
    const d = BUILD[id];
    let need = useOf(k) + extra;
    if (FOODS.includes(k)) need += 0;
    if (prodOf(k) * 0.8 < need || (prodOf(k) === 0 && extra >= 0)) {
      // 재료부터
      if (d.use) for (const u in d.use) if (prodOf(u) < useOf(u) + d.use[u]) balanceRes(u, d.use[u]);
      return tryBuild(id, k, FOODS.includes(k) && g.foodOk < 0.97);
    }
    return false;
  }

  function botDay() {
    const st = g.stage;
    // 배고프면 포코에게 음식 사기
    if (g.foodOk < 0.9 && g.r.coin > 400) for (const k of ['fish', 'fruit', 'bread']) G.trade(g, k, Math.ceil(g.pop * 0.15));
    // 고치기
    for (const b of g.b) if (b.dmg && b.dmg !== 'ari') G.repair(g, b);
    // 부탁
    for (const r of g.req.slice()) if (g.r[r.res] >= r.n + 5) G.giveReq(g, r.id);
    // 단계
    if (G.canAdvance(g)) { const r = G.advance(g); stageDay[g.stage] = G.dayOf(g); say('★ 단계', g.stage, STAGES[g.stage].n, 'pop', g.pop, 'coin', Math.round(g.r.coin)); }
    // 창고 넘침 → 팔기, 창고 더
    const cap = G.storeCap(g);
    for (const k of RES_ORDER) if (g.r[k] > cap * 0.9) G.trade(g, k, -Math.floor(g.r[k] - cap * 0.6));
    let full = RES_ORDER.filter((k) => g.r[k] > cap * 0.7).length;
    if (full >= 2 && g.r.coin > 300) tryBuild('store', 'full');
    const coinReserve = 120 + st * 80;
    if (g.r.coin < coinReserve) return;
    // 다음 단계에 필요한 건물
    const buyFor = (id) => { if (!G.unlocked(g, id)) return; const c = G.costOf(g, id); let total = 0; for (const k in c) if (k !== 'coin' && g.r[k] < c[k]) total += (c[k] - g.r[k]) * G.buyPrice(g, k); if (total && g.r.coin > total + c.coin + 300) for (const k in c) if (k !== 'coin' && g.r[k] < c[k]) G.trade(g, k, Math.ceil(c[k] - g.r[k])); };
    for (const x of G.stageNeeds(g)) if (x.n.k === 'b' && x.cur < x.n.v) { buyFor(x.n.id); tryBuild(x.n.id, 'stage', 'stage'); }
    for (const x of G.stageNeeds(g)) if (x.n.k === 'made' && x.cur < x.n.v) for (const id of chains[x.n.id] || [producer[x.n.id]]) if (cnt(id) < 1) { buyFor(id); tryBuild(id, 'stage', 'stage'); }
    // 물
    const dry = g.b.filter((b) => b.occ != null && !g.cov.water[G.idx(g, b.x, b.y)]);
    needCover = true;
    if (dry.length) tryBuild(G.unlocked(g, 'tower') && g.pw.ratio > 1 ? 'tower' : 'well', 'water', 'stage');
    needCover = false;
    // 음식: 실제로 만드는 양(일꾼·계절 반영)이 먹는 양보다 적으면
    const foodNeed = g.pop * 0.5 + 6;
    // 겨울을 생각해서 밭·과수원은 덜 잡음
    let foodMake = 0; for (const k of ['fish', 'fruit', 'bread', 'cheese', 'jam', 'honey']) foodMake += prodOf(k) * (k === 'fruit' ? 0.7 : k === 'bread' ? 0.75 : k === 'honey' ? 0.6 : 1);
    foodMake *= Math.min(1, g.eff);
    if (foodMake < foodNeed * 1.25 || g.foodOk < 0.95) {
      const fishOk = cnt('fishing') < 3 + st * 2 && findSpot('fishing');
      if (fishOk) tryBuild('fishing', 'food', true);
      else if (cnt('orchard') < 2 + st) tryBuild('orchard', 'food', true);
      else if (st >= 1) balanceRes('bread', 14);
      else tryBuild('orchard', 'food', true);
    }
    // 다양한 음식 (집 단계용)
    const want = st >= 6 ? 5 : st >= 4 ? 4 : st >= 2 ? 3 : st >= 1 ? 2 : 1;
    const have = FOODS.filter((k) => prodOf(k) > 0).length;
    if (st >= 2 && prodOf('cheese') === 0) { tryBuild('dairy', 'cheese', true); tryBuild('cheese', 'var', true); }
    if (st >= 2 && prodOf('jam') === 0) { tryBuild('bee', 'jam', true); tryBuild('jam', 'var', true); }
    if (have < want) { for (const k of ['fish', 'fruit', 'bread', 'honey', 'cheese', 'jam']) if (prodOf(k) === 0 && balanceRes(k)) break; }
    // 재료
    if (g.r.wood < 30 && prodOf('wood') < useOf('wood') + 15) tryBuild('lumber', 'wood');
    if (st >= 0 && g.r.stone < 30 && prodOf('stone') < useOf('stone') + 10) tryBuild('quarry', 'stone');
    if (st >= 1 && prodOf('plank') < 8 + st * 4) balanceRes('plank', 8);
    if (st >= 2 && prodOf('brick') < 6 + st * 4) balanceRes('brick', 6);
    if (st >= 3) balanceRes('cloth', g.pop * 0.05);
    if (st >= 4) balanceRes('tools', 3);
    if (st >= 5) { balanceRes('glass', 4); balanceRes('toy', g.pop * 0.035); }
    if (st >= 6) { balanceRes('cake', g.pop * 0.03); balanceRes('perfume', g.pop * 0.025); }
    if (g.seasonCold) {}
    // 겨울 대비 나무
    if (prodOf('wood') < useOf('wood') + g.pop * 0.07 * 1.3 + 4) tryBuild('lumber', 'heat');
    // 전기
    if (st >= 2 && g.pw.use > g.pw.make * 0.85) tryBuild(G.unlocked(g, 'plant') && g.r.coin > 2000 ? 'plant' : G.unlocked(g, 'waterwheel') ? 'waterwheel' : 'windmill', 'power') || tryBuild('windmill', 'power');
    // 쓰레기
    if (st >= 1 && g.trash.make > g.trash.cap * 0.85) tryBuild(G.unlocked(g, 'recycle') && g.r.coin > 1500 ? 'recycle' : 'dump', 'trash');
    if (st >= 2 && prodOf('milk') < 8) tryBuild('dairy', 'milk', true);
    if (st >= 2 && prodOf('honey') < 4) tryBuild('bee', 'honey', true);
    // 범위 서비스
    const houses = g.b.filter((b) => b.occ != null);
    const uncovered = (k) => houses.filter((b) => !g.cov[k][G.idx(g, b.x, b.y)]).length;
    const svc = [['shop', 'shop', 1], ['school', 'school', 3], ['health', st >= 6 ? 'hospital' : 'clinic', 3], ['police', 'police', 3], ['post', 'post', 3], ['fire', 'fire', 4], ['market', 'market', 4], ['cafe', 'cafe', 2], ['rest', 'restaurant', 3]];
    needCover = true;
    for (const [k, id, s] of svc) if (st >= s && uncovered(k) >= 3 && !(BUILD[id].use && !BUILD[id].use || false)) {
      // 재료가 없어 쉬는 가게는 더 짓지 않음
      const idle = g.b.some((b) => b.id === id && (b.noIn || G.status(g, b) !== 'ok'));
      if (!idle) tryBuild(id, 'cover ' + k);
    }
    needCover = false;
    if (st >= 5 && cnt('library') < 1) tryBuild('library');
    if (st >= 6 && cnt('hospital') < 1) tryBuild('hospital');
    // 즐길 곳
    if (g.hap < 62 || st >= 3) {
      const fun = ['flowerbed', 'park', 'playground', 'fountain', 'bigpark', 'stage', 'onsen', 'ferris'].filter((id) => G.unlocked(g, id));
      const lowFun = houses.filter((b) => g.fun[G.idx(g, b.x, b.y)] < 12).length;
      const funN = g.b.filter((b) => BUILD[b.id].cat === 'fun').length;
      if (lowFun > 2 && funN < houses.length / 4 && g.hap < 64) tryBuild(fun[Math.min(fun.length - 1, Math.floor(houses.length / 25) % fun.length)], 'fun');
    }
    for (const id of ['square', 'statue', 'clock', 'observatory', 'shrine', 'station']) if (G.unlocked(g, id) && cnt(id) < 1 && g.r.coin > 1500) tryBuild(id, 'landmark');
    if (st >= 7 && cnt('dreamtree') < 1) tryBuild('dreamtree');
    if (st >= 6 && cnt('dept') < 1) tryBuild('dept');
    // 축제
    if (G.canFest(g).ok && (st >= 4 || g.stats.fest < 1)) G.holdFest(g);
    // 집 (일자리가 남거나 빈 집이 없으면)
    let free = 0; for (const b of g.b) if (b.occ != null && b.on && g.cov.water[G.idx(g, b.x, b.y)]) free += BUILD[b.id].home[b.hl - 1] - b.occ;
    const jobsLeft = g.jobs - g.workers;
    const homeId = G.unlocked(g, 'apt') && g.r.coin > 2500 && g.pw.ratio >= 1 ? 'apt' : G.unlocked(g, 'row') && g.r.coin > 900 ? 'row' : 'house';
    // 집 재료가 모자라면 포코에게 사기
    if (free < 6 + g.pop * 0.04 && g.r.coin > 600) { const c = G.costOf(g, homeId); for (const k in c) if (k !== 'coin' && g.r[k] < c[k] * 3) G.trade(g, k, Math.ceil(c[k] * 3 - g.r[k])); }
    if (free < 6 + g.pop * 0.04 && (jobsLeft > -4 || g.pop < 20) && g.hap > 38) { for (let i = 0; i < 3; i++) if (!tryBuild(homeId, 'home')) { tryBuild('house'); break; } }
    // 강화 (돈이 넉넉하면)
    if (g.r.coin > 3000 + st * 600) {
      const up = g.b.filter((b) => G.canUpgrade(g, b).ok).sort((a, b) => (BUILD[b.id].jobs || 0) - (BUILD[a.id].jobs || 0));
      if (up.length) G.upgrade(g, up[0]);
    }
    // 남는 물건은 조금 팔기
    for (const k of ['bread', 'cheese', 'jam', 'plank', 'brick', 'tools']) if (g.r[k] > cap * 0.6) G.trade(g, k, -Math.floor(g.r[k] * 0.3));
  }

  for (let d = 0; d < (o.days || DAYS); d++) {
    for (let h = 0; h < 24; h++) {
      G.tick(g);
      if (h % 8 === 0) botDay();
      minCoin = Math.min(minCoin, g.r.coin); maxCoin = Math.max(maxCoin, g.r.coin);
    }
    g.ev.length = 0;
    if (VERBOSE && d % 10 === 0) {
      const hl = [0, 0, 0, 0, 0, 0]; g.b.forEach((b) => { if (b.occ != null) hl[b.hl]++; });
      console.log(`D${d} st${g.stage} pop${g.pop}/${g.cap} job${g.jobs} wk${g.workers} hap${g.hap.toFixed(0)} coin${Math.round(g.r.coin)} food${g.foodOk.toFixed(2)} var${g.variety} pw${g.pw.make.toFixed(0)}/${g.pw.use.toFixed(0)} trash${g.trash.pile.toFixed(0)} hl${hl.slice(1).join('/')} b${g.b.length} tax${g.last && Math.round(g.last.tax)} shop${g.last && Math.round(g.last.shop)} up${g.last && Math.round(g.last.up)} tour${g.stats.tourT}`);
    }
    if (o.stopStage != null && g.stage >= o.stopStage) break;
  }
  return { g, stageDay, minCoin, maxCoin, built, fails };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = runBot();
  const g = r.g;
  console.log('stageDay', JSON.stringify(r.stageDay), 'final stage', g.stage, 'pop', g.pop, 'hap', g.hap.toFixed(1), 'coin', Math.round(g.r.coin), 'min', Math.round(r.minCoin), 'max', Math.round(r.maxCoin), 'built', r.built, 'fails', r.fails, 'won', g.won, 'ach', Object.keys(g.ach).length);
  const needs = G.stageNeeds(g).map((x) => `${x.n.k}${x.n.id || x.n.lv || ''}:${x.cur}/${x.n.v}`).join(' ');
  console.log('next', needs);
}
