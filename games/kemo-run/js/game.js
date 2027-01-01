// 케모미미 별빛 달리기: 한 판 진행 (달리기·줍기·다치기·능력·도우미·보너스 길). 노드에서도 돌아감.
// step(G, inp)을 1/60초마다 한 번. 화면에 보여 줄 일은 G.ev에 쌓인다 (main.js가 비움).
import { DT, PH, bodyParams, newBody, stepBody, bodyBox, hit } from './phys.js';
import { Course, EndlessGen, episodeCourse, ACT } from './course.js';
import { CELL, ZONES, HERO, abVal, heroHp, petVal, ITEMS, LETTERS, BONUS_TIME, EPISODES, rng } from './data.js';

export const PX = 0; // (예전 자리)
export const DMG = 20, FALL_DMG = 24, INV = 1.4;
export const MAG_R = 250;
export const BONUS_SP = 430;
const GIANT = 1.75;

// opt: { mode: 'endless'|'ep', ep, hero, lv, pet, petLv, boosts: {id:true}, seed }
export function newRun(opt) {
  const h = HERO[opt.hero], ab = abVal(opt.hero, opt.lv || 1);
  const pv = opt.pet ? petVal(opt.pet, opt.petLv || 1) : {};
  const bo = opt.boosts || {};
  const jumps = h.ab === 'triple' || h.ab === 'nine' ? 3 : 2;
  const P = bodyParams({ jump: h.ab === 'hop' ? ab.jump : 1, jumps, glide: h.ab === 'hop' ? ab.glide : 0 });
  const G = {
    mode: opt.mode, ep: opt.ep, hero: opt.hero, lv: opt.lv || 1, pet: opt.pet || null, petLv: opt.petLv || 1,
    ab, pv, P, bo, seed: opt.seed || 1, r: rng((opt.seed || 1) * 7919 + 13),
    t: 0, f: 0, x: 0, body: newBody(), sp: 0,
    maxHp: heroHp(opt.lv || 1) + (pv.hp || 0) + (bo.hp ? 25 : 0), hp: 0,
    score: 0, candy: 0, coins: 0, gems: 0, moons: 0, distPts: 0,
    inv: 0, rescue: 0, giant: 0, magnet: bo.mag ? 20 : 0, dash: bo.dash ? 6 : 0, goldT: 0, moonT: 0, nineT: 0,
    abT: 0, abReady: false, petT: 0, petReady: false, vacuum: 0,
    life: !!bo.life, revived: false,
    letters: [false, false, false, false, false], bonus: null,
    zone: 0, loop: 0, over: false, clear: false, pause: false,
    st: { jump: 0, slide: 0, items: 0, breaks: 0, hits: 0, falls: 0, bonus: 0, nohit: 0, nohitMax: 0, zoneMax: 1 },
    ev: [], fx: []
  };
  G.hp = G.maxHp;
  if (opt.mode === 'ep') {
    G.course = episodeCourse(opt.ep);
    G.zone = EPISODES[opt.ep].zone;
  } else {
    G.gen = new EndlessGen(G.seed);
    G.course = new Course();
    G.gen.fill(G.course, 3000);
  }
  G.world = G.course;
  G.sp = baseSpeed(G);
  // 능력 첫 대기: 처음엔 절반만 기다림
  G.abT = (ab.every || 0) * 0.5;
  G.petT = (pv.every || 0) * 0.5;
  return G;
}

export function baseSpeed(G) {
  if (G.bonus) return BONUS_SP;
  const p = G.course.pieceAt(G.x + PH.W);
  let sp = p && p.sp ? p.sp : ZONES[0].sp;
  if (HERO[G.hero].ab === 'fast') sp *= G.ab.spd;
  return sp;
}
export const invincible = (G) => G.giant > 0 || G.dash > 0 || G.moonT > 0;
const itemMul = (G) => HERO[G.hero].ab === 'fast' ? G.ab.item : 1;
const drain = (G) => {
  if (G.mode === 'ep') return ZONES[EPISODES[G.ep].zone].drain * 0.85;
  return ZONES[G.zone].drain + G.loop * 0.7 + Math.max(0, G.t - 240) * 0.004;
};

function ev(G, t, o = {}) { G.ev.push(Object.assign({ t }, o)); }

// 장애물 부수기 (점수, 효과)
function smash(G, h, how) {
  h.gone = true; G.st.breaks++;
  G.score += 40;
  ev(G, 'smash', { x: (h.x0 + h.x1) / 2, y: (h.y0 + Math.min(h.y1, h.y0 + 60)) / 2, k: h.k, how, z: h.z });
}

// 다치기. 막으면 false
function hurt(G, dmg, fall) {
  if (G.inv > 0 || invincible(G)) return false;
  const hb = HERO[G.hero].ab;
  if (hb === 'shield' && G.abReady) { G.abReady = false; G.abT = G.ab.every; G.inv = 1; ev(G, 'block', { who: 'poko' }); return false; }
  if (G.pet === 'porong' && G.petReady) { G.petReady = false; G.petT = G.pv.every; G.inv = 1; ev(G, 'block', { who: 'porong' }); return false; }
  G.hp -= dmg; G.inv = INV; G.st.hits++; G.st.nohit = 0;
  if (fall) G.st.falls++;
  ev(G, 'hurt', { fall });
  return true;
}

// inp: { jp, sh, jh }
export function step(G, inp) {
  if (G.over) return;
  G.t += DT; G.f++;
  const W = G.world;
  const inBonus = !!G.bonus;
  // 빠르기
  let sp = baseSpeed(G);
  if (G.dash > 0) sp *= 1.75; else if (G.moonT > 0) sp *= 1.5;
  G.sp = sp;
  // 몸
  const wasSl = G.body.sl, wasGr = G.body.gr;
  const safe = inBonus || G.giant > 0 || G.dash > 0 || G.moonT > 0 || G.rescue > 0;
  const e = stepBody(G.body, inp, G.P, G.x, W, safe);
  if (e) { G.st.jump++; ev(G, e); }
  if (G.body.sl && !wasSl) { G.st.slide++; ev(G, 'slide'); }
  if (G.body.gr && !wasGr) ev(G, 'land');
  G.x += sp * DT;
  const px = G.x;
  // 거리 점수 (1m마다)
  if (!inBonus) {
    const d = Math.floor((px - (G.x0 || 0)) / CELL);
    const dist = Math.max(0, d);
    if (dist > (G.dist || 0)) {
      const n = dist - (G.dist || 0);
      G.dist = dist;
      const mul = HERO[G.hero].ab === 'fast' ? G.ab.dist : 1;
      G.distPts += n * 2 * mul; G.score += n * 2 * mul;
      G.st.nohit += n; G.st.nohitMax = Math.max(G.st.nohitMax, G.st.nohit);
    }
  }
  // 날아오는 것 움직이기
  for (const h of W.haz) {
    if (h.k !== 'fly' || h.gone) continue;
    if (h.x0 > px + ACT + 400) break;
    if (!h.act && px + ACT >= h.x0) h.act = true;
    if (h.act) { h.x0 -= h.v * DT; h.x1 -= h.v * DT; }
  }
  // 장애물
  const big = G.giant > 0 ? GIANT : 1;
  const bb = bodyBox(G.body, px, big);
  if (G.giant > 0) { bb[0] -= PH.W * (big - 1) * 0.5; bb[2] -= PH.W * (big - 1) * 0.5; }
  const hb = HERO[G.hero].ab;
  for (const h of W.haz) {
    if (h.gone) continue;
    if (h.x0 > bb[2] + 2) { if (h.k !== 'fly') break; else continue; }
    if (h.x1 < bb[0]) continue;
    if (!hit(bb, [h.x0, h.y0, h.x1, h.y1])) continue;
    if (invincible(G)) { smash(G, h, G.giant > 0 ? 'giant' : 'dash'); continue; }
    if (hb === 'smash' && G.abReady && h.k !== 'ceil') { G.abReady = false; G.abT = G.ab.every; smash(G, h, 'bori'); continue; }
    if (G.inv > 0) continue;
    if (hurt(G, DMG + G.zone * 1.2, false)) h.hitMe = true;
  }
  // 구덩이에 빠짐 → 비눗방울이 건져 올림
  if (G.body.dead) {
    hurt(G, FALL_DMG, true);
    G.inv = Math.max(G.inv, 2);
    G.body.dead = false; G.body.y = 150; G.body.vy = 300; G.body.gr = false; G.body.j = 1;
    G.rescue = 1.4;
    ev(G, 'bubble');
  }
  // 능력
  ability(G);
  pet(G);
  // 줍기
  pickup(G, bb);
  // 타이머
  const tick = (k) => { if (G[k] > 0) G[k] = Math.max(0, G[k] - DT); };
  const hadDash = G.dash > 0 || G.moonT > 0;
  ['inv', 'rescue', 'giant', 'magnet', 'dash', 'goldT', 'moonT', 'nineT', 'vacuum'].forEach(tick);
  if (hadDash && G.dash <= 0 && G.moonT <= 0) { G.inv = Math.max(G.inv, 1); G.rescue = Math.max(G.rescue, 0.6); }
  // 체력
  if (!inBonus) G.hp -= drain(G) * DT;
  if (G.hp <= 0) {
    if (G.life) { G.life = false; G.hp = 40; G.inv = 2.5; ev(G, 'life'); }
    else { G.hp = 0; G.over = true; ev(G, 'over'); return; }
  }
  G.hp = Math.min(G.hp, G.maxHp);
  // 보너스 길
  if (inBonus) {
    G.bonus.t -= DT;
    if (G.bonus.t <= 0) endBonus(G);
  } else if (G.letters.every(Boolean)) startBonus(G);
  // 구역·길 늘리기
  if (!G.bonus) {
    if (G.mode === 'endless') {
      G.gen.fill(G.course, px + 3000);
      const p = G.course.pieceAt(px + PH.W);
      const zi = p.z, lp = p.loop;
      if (zi !== G.zone) {
        G.zone = zi; if (zi === 0) G.loop++;
        G.st.zoneMax = Math.max(G.st.zoneMax, G.loop * ZONES.length + zi + 1);
        ev(G, 'zone', { z: zi, loop: G.loop });
      }
    } else if (px >= G.course.finishX) {
      G.over = true; G.clear = true; ev(G, 'clear');
    }
    if ((G.f & 31) === 0) G.course.trim(px - 300);
  }
}

// 친구 능력
function ability(G) {
  const h = HERO[G.hero], a = G.ab;
  if (!a.every) return;
  if (!G.abReady) { G.abT -= DT; if (G.abT <= 0) { G.abReady = true; if (h.ab === 'smash' || h.ab === 'shield') ev(G, 'ready'); } }
  const W = G.world, px = G.x;
  switch (h.ab) {
    case 'lucky': if (G.abReady) { G.abReady = false; G.abT = a.every; G.goldT = a.dur; ev(G, 'lucky'); } break;
    case 'moon': if (G.abReady && !G.bonus) { G.abReady = false; G.abT = a.every + a.dur; G.moonT = a.dur; ev(G, 'moon'); } break;
    case 'fire': if (G.abReady) {
      // 앞에 있는 가장 가까운 장애물
      const t = W.haz.find((q) => !q.gone && q.x1 > px + 40 && q.x0 < px + 480);
      if (t) { G.abReady = false; G.abT = a.every; G.fx.push({ k: 'fire', x: px + 30, y: G.body.y + 40, tx: (t.x0 + t.x1) / 2, ty: t.k === 'ceil' ? t.y0 + 20 : (t.y0 + t.y1) / 2, t: 0, h: t }); t.burning = true; ev(G, 'fire'); }
    } break;
    case 'nine':
      if (G.abReady && !G.bonus) { G.abReady = false; G.abT = a.every + a.dur; G.nineT = a.dur; ev(G, 'nine'); }
      if (G.nineT > 0) for (const q of W.haz) {
        if (q.gone || q.x1 < px + 30) continue;
        if (q.x0 > px + 640) break;
        q.gone = true; G.st.breaks++;
        const cy = q.k === 'ceil' ? q.y0 + 20 : (q.y0 + Math.min(q.y1, q.y0 + 40)) / 2;
        W.items.push({ k: 'gold', x: (q.x0 + q.x1) / 2, y: cy, z: q.z });
        W.items.sort((p, q2) => p.x - q2.x);
        ev(G, 'smash', { x: (q.x0 + q.x1) / 2, y: cy, k: q.k, how: 'nine', z: q.z });
      }
      break;
  }
  // 여우불이 날아가서 닿으면 태움
  for (const f of G.fx) {
    if (f.k !== 'fire' || f.done) continue;
    f.t += DT;
    if (f.t >= 0.28) { f.done = true; if (!f.h.gone) smash(G, f.h, 'fire'); }
  }
  G.fx = G.fx.filter((f) => !f.done);
}

// 도우미
function pet(G) {
  if (!G.pet || !G.pv.every) return;
  if (!G.petReady) { G.petT -= DT; if (G.petT <= 0) G.petReady = true; }
  if (!G.petReady) return;
  if (G.pet === 'mongsil') { G.petReady = false; G.petT = G.pv.every; G.vacuum = G.pv.dur; ev(G, 'pet', { who: 'mongsil' }); }
  else if (G.pet === 'kkambak' && G.hp < G.maxHp - 8) {
    G.petReady = false; G.petT = G.pv.every;
    G.world.items.push({ k: 'pot', x: G.x + 260, y: G.body.y + 40, z: G.zone, pet: true });
    G.world.items.sort((p, q) => p.x - q.x);
    ev(G, 'pet', { who: 'kkambak' });
  }
}

// 줍기
function pickup(G, bb) {
  const W = G.world, px = G.x;
  const h = HERO[G.hero];
  let mr = G.magnet > 0 ? MAG_R : h.ab === 'magnet' ? G.ab.r : 0;
  if (G.vacuum > 0) mr = Math.max(mr, 420);
  const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2;
  const coinMul = (G.pet === 'jjalang' ? G.pv.coin : 1) * (G.bo.luck ? 1.5 : 1);
  const starMul = (h.ab === 'triple' ? G.ab.star : 1) * (G.pet === 'dungsil' ? G.pv.star : 1);
  for (const it of W.items) {
    if (it.got) continue;
    if (it.x > px + Math.max(mr, 60) + 80) break;
    if (it.x < px - 80 && !it.mag) continue;
    // 자석: 별사탕·코인·보석만
    const pull = mr && (it.k === 'candy' || it.k === 'big' || it.k === 'gold' || it.k === 'coin' || it.k === 'coin5' || it.k === 'gem' || it.k === 'moon');
    if (pull && (it.mag || Math.hypot(it.x - cx, it.y - cy) < mr)) {
      it.mag = true;
      const dx = cx - it.x, dy = cy - it.y, d = Math.hypot(dx, dy) || 1;
      const v = Math.min(d, (900 + G.sp) * DT);
      it.x += dx / d * v + G.sp * DT * 0.6; it.y += dy / d * v;
    }
    const r = it.k === 'big' || it.k === 'moon' ? 20 : 15;
    if (it.x + r < bb[0] || it.x - r > bb[2] || it.y + r < bb[1] || it.y - r > bb[3]) continue;
    it.got = true;
    take(G, it, coinMul, starMul);
  }
}

function take(G, it, coinMul, starMul) {
  const k = it.k;
  const e = { x: it.x, y: it.y, k };
  switch (k) {
    case 'candy': case 'gold': case 'big': {
      let pts = ITEMS[k].pts;
      if (G.goldT > 0 && k === 'candy') { pts = ITEMS.gold.pts; e.k = 'gold'; }
      pts = Math.round(pts * starMul);
      G.score += pts; G.candy++; if (!G.bonus) G.cCandy = (G.cCandy || 0) + 1; e.pts = pts; break;
    }
    case 'moon': G.moons++; G.score += 500; e.pts = 500; break;
    case 'coin': case 'coin5': { const c = ITEMS[k].c * coinMul; G.coinAcc = (G.coinAcc || 0) + c; const n = Math.floor(G.coinAcc); G.coinAcc -= n; G.coins += n; e.c = n; break; }
    case 'gem': G.gems++; break;
    case 'pot': case 'bigpot': { const v = ITEMS[k].heal * (G.pet === 'doto' ? G.pv.heal : 1); G.hp = Math.min(G.maxHp, G.hp + v); e.heal = v; G.st.items++; break; }
    case 'giant': G.giant = ITEMS.giant.dur * itemMul(G); G.st.items++; break;
    case 'magnet': G.magnet = ITEMS.magnet.dur * itemMul(G); G.st.items++; break;
    case 'dash': G.dash = ITEMS.dash.dur * itemMul(G); G.st.items++; break;
    case 'letter': {
      const i = G.letters.indexOf(false);
      if (i >= 0) { G.letters[i] = true; e.i = i; e.l = LETTERS[i]; }
      G.score += 100; break;
    }
  }
  ev(G, 'get', e);
}

// ───────── 보너스 길: 하늘 위 별사탕 길 ─────────
export function bonusCourse(seed) {
  const r = rng(seed), c = new Course();
  c.end = 0;
  const len = BONUS_SP * (BONUS_TIME + 1.5);
  c.pieces.push({ x: 0, id: 'bonus', z: -1, len, sp: BONUS_SP });
  let x = 300;
  while (x < len - 200) {
    const kind = Math.floor(r() * 4);
    if (kind === 0) { // 물결
      const amp = 60 + r() * 80, base = 60 + r() * 80;
      for (let i = 0; i < 16; i++) c.items.push({ k: i % 5 === 4 ? 'big' : 'candy', x: x + i * 34, y: base + amp * (0.5 + 0.5 * Math.sin(i * 0.55)), z: -1 });
      x += 16 * 34 + 80;
    } else if (kind === 1) { // 계단
      for (let i = 0; i < 12; i++) c.items.push({ k: 'candy', x: x + i * 34, y: 30 + (i % 6) * 40, z: -1 });
      x += 12 * 34 + 80;
    } else if (kind === 2) { // 별 모양 큰 별사탕 무리
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) c.items.push({ k: (i + j) % 2 ? 'candy' : 'big', x: x + i * 40, y: 40 + j * 60, z: -1 });
      x += 5 * 40 + 80;
    } else { // 코인 줄
      for (let i = 0; i < 14; i++) c.items.push({ k: i === 7 ? 'gem' : 'coin', x: x + i * 30, y: 20, z: -1 });
      x += 14 * 30 + 80;
    }
  }
  c.items.sort((a, b) => a.x - b.x);
  c.end = len;
  return c;
}
function startBonus(G) {
  G.bonus = { t: BONUS_TIME, save: { x: G.x, body: Object.assign({}, G.body), dist: G.dist, x0: G.x0 } };
  G.world = bonusCourse(G.seed * 31 + G.st.bonus * 7 + 1);
  G.x = 0; G.body = newBody(); G.body.y = 120; G.body.gr = false; G.body.vy = 200;
  G.st.bonus++;
  G.letters = [false, false, false, false, false];
  ev(G, 'bonus');
}
function endBonus(G) {
  const s = G.bonus.save;
  G.bonus = null; G.world = G.course;
  G.x = s.x; G.dist = s.dist; G.x0 = s.x0;
  G.body = newBody(); G.body.y = 200; G.body.gr = false; G.body.vy = 0; G.body.j = 1;
  G.inv = 2; G.rescue = 1.6;
  ev(G, 'bonusEnd');
}

// 이어 달리기 (보석)
export function revive(G) {
  G.over = false; G.hp = Math.min(G.maxHp, 50); G.inv = 2.5; G.revived = true; G.rescue = 1.5;
  G.body.y = Math.max(G.body.y, 60); G.body.gr = false; G.body.vy = 300;
}

// 에피소드 별
export function epStars(G) {
  if (!G.clear) return [false, false, false];
  const c = G.course;
  return [true, (G.cCandy || 0) >= Math.ceil(c.candyTotal * 0.75), G.moons >= c.moonTotal];
}
