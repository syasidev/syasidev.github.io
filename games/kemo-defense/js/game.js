// 케모미미 디펜스: 진행 (그림 없음)
import { COLS, ROWS, LIVES, WAVES, TOWERS, LV_DMG, LV_RANGE, SELL, ENEMIES, STAGES, waveList, hpScale, waveBonus } from './data.js';

// 길 꺾이는 점들을 칸 목록과 이동 경로(점 목록)로
function buildPath(pts) {
  const cells = new Set();
  const way = pts.map(([c, r]) => ({ x: c + 0.5, y: r + 0.5 }));
  for (let i = 0; i < pts.length - 1; i++) {
    let [c, r] = pts[i];
    const [c2, r2] = pts[i + 1];
    const dc = Math.sign(c2 - c), dr = Math.sign(r2 - r);
    while (true) {
      if (c >= 0 && c < COLS && r >= 0 && r < ROWS) cells.add(r * COLS + c);
      if (c === c2 && r === r2) break;
      c += dc; r += dr;
    }
  }
  // 누적 거리
  const seg = [0];
  for (let i = 1; i < way.length; i++) seg.push(seg[i - 1] + Math.hypot(way[i].x - way[i - 1].x, way[i].y - way[i - 1].y));
  return { cells, way, seg, len: seg[seg.length - 1] };
}

function posAt(P, d) {
  let i = 1;
  while (i < P.seg.length - 1 && P.seg[i] < d) i++;
  const a = P.way[i - 1], b = P.way[i];
  const k = (d - P.seg[i - 1]) / Math.max(0.0001, P.seg[i] - P.seg[i - 1]);
  return { x: a.x + (b.x - a.x) * Math.min(1, Math.max(0, k)), y: a.y + (b.y - a.y) * Math.min(1, Math.max(0, k)) };
}

// 장식 (나무, 바위): 길이 아닌 칸 중 일부. 시드 고정
function decor(stage, cells) {
  const out = new Map();
  let s = 1234 + stage * 77;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 14; i++) {
    const c = Math.floor(rnd() * COLS), r = Math.floor(rnd() * ROWS), k = r * COLS + c;
    if (!cells.has(k)) out.set(k, rnd() < 0.6 ? 'tree' : 'rock');
  }
  return out;
}

export function newGame(stage) {
  const S = STAGES[stage];
  const P = buildPath(S.path);
  return {
    stage, P, decor: decor(stage, P.cells),
    gold: S.gold, lives: LIVES, wave: 0, waveOn: false, queue: [], spawnT: 0,
    nextT: -1, // 다음 웨이브 자동 시작까지 (첫 웨이브는 직접 누름)
    towers: [], enemies: [], shots: [], fx: [], texts: [],
    t: 0, over: false, win: false, kills: 0, uid: 1
  };
}

export function cellFree(G, c, r) {
  if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return false;
  const k = r * COLS + c;
  if (G.P.cells.has(k) || G.decor.has(k)) return false;
  return !G.towers.some((t) => t.c === c && t.r === r);
}
export function towerAt(G, c, r) { return G.towers.find((t) => t.c === c && t.r === r) || null; }

export function towerStats(t) {
  const T = TOWERS[t.type];
  return { range: T.range + LV_RANGE[t.lv], dmg: T.dmg * LV_DMG[t.lv], rate: T.rate * (1 + t.lv * 0.12) };
}
export function upCost(t) { const T = TOWERS[t.type]; return t.lv < 2 ? T.up[t.lv] : null; }
export function sellValue(t) { return Math.floor(t.spent * SELL); }

export function build(G, type, c, r) {
  const T = TOWERS[type];
  if (!cellFree(G, c, r) || G.gold < T.cost) return null;
  G.gold -= T.cost;
  const t = { id: G.uid++, type, c, r, lv: 0, cd: 0.2, spent: T.cost, face: 1, anim: 0, kills: 0 };
  G.towers.push(t);
  return t;
}
export function upgrade(G, t) {
  const cost = upCost(t);
  if (cost == null || G.gold < cost) return false;
  G.gold -= cost; t.spent += cost; t.lv++;
  G.fx.push({ kind: 'ring', x: t.c + 0.5, y: t.r + 0.5, t: 0, life: 0.5, color: '#ffd27a' });
  return true;
}
export function sell(G, t) {
  G.gold += sellValue(t);
  G.towers = G.towers.filter((x) => x !== t);
}

export function startWave(G) {
  if (G.waveOn || G.wave >= WAVES || G.over) return false;
  // 일찍 부르면 남은 시간만큼 보너스
  if (G.nextT > 0) { const b = Math.floor(G.nextT * 2); if (b > 0) { G.gold += b; G.texts.push({ text: '일찍 시작 +' + b, x: COLS / 2, y: 1, t: 0, life: 1.2, color: '#ffd27a' }); } }
  G.wave++;
  G.waveOn = true;
  G.nextT = -1;
  G.queue = [];
  for (const [type, n, gap] of waveList(G.wave)) for (let i = 0; i < n; i++) G.queue.push({ type, gap });
  // 섞어서 자연스럽게 (보스는 가운데쯤 고정)
  if (G.wave !== WAVES) G.queue.sort(() => Math.random() - 0.5);
  G.spawnT = 0.3;
  return true;
}

function spawn(G, type) {
  const E = ENEMIES[type];
  const hp = Math.round(E.hp * hpScale(G.wave, G.stage));
  const p = posAt(G.P, 0);
  G.enemies.push({ id: G.uid++, type, hp, maxhp: hp, d: 0, x: p.x, y: p.y, slowT: 0, slowK: 0, burnT: 0, burnD: 0, hitT: 0, wob: Math.random() * 6 });
}

function damage(G, e, dmg, pierce) {
  const E = ENEMIES[e.type];
  const d = pierce ? dmg : Math.max(1, dmg - E.armor);
  e.hp -= d; e.hitT = 0.12;
  return d;
}

function inRange(t, e, range) { return Math.hypot(e.x - (t.c + 0.5), e.y - (t.r + 0.5)) <= range; }

function fire(G, t) {
  const T = TOWERS[t.type], st = towerStats(t);
  // 길 끝에 가장 가까운 적
  let best = null;
  for (const e of G.enemies) if (e.hp > 0 && inRange(t, e, st.range) && (!best || e.d > best.d)) best = e;
  if (!best) return false;
  t.face = best.x < t.c + 0.5 ? -1 : 1;
  t.anim = 0.25;
  const sx = t.c + 0.5, sy = t.r + 0.3;
  if (T.kind === 'smash') {
    // 범위 안 모두
    for (const e of G.enemies) if (e.hp > 0 && inRange(t, e, st.range)) damage(G, e, st.dmg);
    G.fx.push({ kind: 'ring', x: t.c + 0.5, y: t.r + 0.5, t: 0, life: 0.35, color: '#e0b070', r: st.range });
    return true;
  }
  G.shots.push({ kind: T.kind, tw: t, x: sx, y: sy, tx: best.x, ty: best.y, target: best.id, dmg: st.dmg, spd: T.kind === 'snipe' ? 22 : T.kind === 'arrow' ? 12 : 8, lv: t.lv });
  return true;
}

function hitShot(G, s) {
  const T = TOWERS[s.tw.type];
  const tgt = G.enemies.find((e) => e.id === s.target && e.hp > 0);
  if (T.kind === 'fire') {
    for (const e of G.enemies) if (e.hp > 0 && Math.hypot(e.x - s.x, e.y - s.y) <= T.splash) {
      damage(G, e, s.dmg);
      e.burnT = 2; e.burnD = Math.max(e.burnD, T.burn * LV_DMG[s.lv]);
    }
    G.fx.push({ kind: 'boom', x: s.x, y: s.y, t: 0, life: 0.35, color: '#ff9a4a', r: T.splash });
    return;
  }
  if (!tgt) return;
  damage(G, tgt, s.dmg, T.pierce);
  if (T.kind === 'ice' && !ENEMIES[tgt.type].noSlow) { tgt.slowT = 1.6; tgt.slowK = Math.max(tgt.slowK, T.slow + s.lv * 0.1); }
  if (T.kind === 'snipe') G.fx.push({ kind: 'spark', x: tgt.x, y: tgt.y, t: 0, life: 0.25, color: '#fff' });
}

// dt초 진행. 일어난 일(소리용) 목록을 돌려준다
export function step(G, dt) {
  const ev = [];
  for (const f of G.fx) f.t += dt;
  G.fx = G.fx.filter((f) => f.t < f.life);
  for (const x of G.texts) { x.t += dt; x.y -= 0.6 * dt; }
  G.texts = G.texts.filter((x) => x.t < x.life);
  if (G.over) return ev;
  G.t += dt;

  // 웨이브 사이 자동 시작
  if (!G.waveOn && G.nextT > 0) { G.nextT -= dt; if (G.nextT <= 0) { startWave(G); ev.push('wave'); } }

  // 소환
  if (G.waveOn && G.queue.length) {
    G.spawnT -= dt;
    if (G.spawnT <= 0) { const q = G.queue.shift(); spawn(G, q.type); G.spawnT = q.gap; if (q.type === 'boss') ev.push('boss'); }
  }

  // 적 이동
  for (const e of G.enemies) {
    const E = ENEMIES[e.type];
    e.slowT = Math.max(0, e.slowT - dt); if (e.slowT <= 0) e.slowK = 0;
    e.hitT = Math.max(0, e.hitT - dt);
    if (e.burnT > 0) { e.burnT -= dt; e.hp -= e.burnD * dt; }
    e.d += E.spd * (1 - e.slowK) * dt;
    const p = posAt(G.P, e.d); e.x = p.x; e.y = p.y;
    if (e.d >= G.P.len) {
      e.hp = -999; e.escaped = true;
      G.lives -= E.boss ? 5 : 1;
      ev.push('leak');
    }
  }
  // 죽음
  for (const e of G.enemies) if (e.hp <= 0 && !e.escaped && !e.dead) {
    e.dead = true;
    const g = ENEMIES[e.type].gold;
    G.gold += g; G.kills++;
    G.texts.push({ text: '+' + g, x: e.x, y: e.y - 0.3, t: 0, life: 0.8, color: '#ffd27a' });
    G.fx.push({ kind: 'pop', x: e.x, y: e.y, t: 0, life: 0.35, color: e.type === 'ghost' ? '#e0e8ff' : e.type === 'bat' ? '#a68be8' : e.type === 'golem' ? '#a0a4ae' : '#7fd88a', r: ENEMIES[e.type].r });
    ev.push(ENEMIES[e.type].boss ? 'bossdie' : 'kill');
  }
  G.enemies = G.enemies.filter((e) => e.hp > 0);

  // 수비대
  for (const t of G.towers) {
    t.anim = Math.max(0, t.anim - dt);
    t.cd -= dt;
    if (t.cd <= 0 && fire(G, t)) { t.cd = 1 / towerStats(t).rate; ev.push(TOWERS[t.type].kind); }
  }
  // 투사체
  for (const s of G.shots) {
    const tgt = G.enemies.find((e) => e.id === s.target);
    if (tgt) { s.tx = tgt.x; s.ty = tgt.y; }
    const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy), mv = s.spd * dt;
    if (d <= mv) { s.x = s.tx; s.y = s.ty; s.done = true; hitShot(G, s); }
    else { s.x += dx / d * mv; s.y += dy / d * mv; }
  }
  G.shots = G.shots.filter((s) => !s.done);

  // 웨이브 끝
  if (G.waveOn && !G.queue.length && !G.enemies.length) {
    G.waveOn = false;
    const b = waveBonus(G.wave);
    G.gold += b;
    G.texts.push({ text: G.wave + '웨이브 막음! +' + b, x: COLS / 2, y: ROWS / 2, t: 0, life: 1.6, color: '#ffd27a', big: true });
    ev.push('clear');
    if (G.wave >= WAVES) { G.over = true; G.win = true; ev.push('win'); }
    else G.nextT = 12;
  }
  if (G.lives <= 0) { G.lives = 0; G.over = true; G.win = false; ev.push('lose'); }
  return ev;
}
