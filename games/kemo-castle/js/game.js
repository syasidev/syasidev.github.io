// 루의 달그림자 성: 게임 진행 (노드에서도 돌아감 — 화면 코드 없음)
import { buildWorld, TL, tileAt, setTile, flood, roomAt, CW, CH } from './world.js';
import { step, newBody, DT, PH, solidFor, stuck } from './physics.js';
import { ROOMS } from './rooms.js';
import { FRIENDS, ORDER, ABIL, WEAPONS, CHARMS, FOES, BOSSES, chestInfo, HP0, MP0, HEART_SHARDS, MANA_SHARDS, START_SLOTS, FORGE, COOKIE_MAX } from './data.js';
import { newBoss, updateBoss } from './boss.js';

export { DT };
export const VERSION = 1;
export function newSave() {
  return { v: VERSION, room: 'a1', lantern: 'a1:lantern1', hp: HP0, mp: 0, coins: 0, ore: 0, hs: 0, ms: 0,
    got: [], broken: [], opened: [], bosses: [], friends: [], visited: ['a1'], lit: ['a1:lantern1'], keys: [], maps: [],
    weapon: 'stick', weapons: { stick: 0 }, charms: [], eq: [], slots: START_SLOTS, cookies: 0, manaUp: 0, healUp: 0, momo: 0,
    playT: 0, deaths: 0, ending: 0, kills: 0, intro: 0, seen: [] };
}
// ───────── 상태 만들기 ─────────
export function makeGame(sv) {
  const world = buildWorld(ROOMS);
  const g = { world, sv: { ...newSave(), ...sv }, foes: [], shots: [], drops: [], zones: [], ev: [], boss: null, t: 0, room: null, safe: null, freeze: 0, slow: 0 };
  const s = g.sv;
  for (const k of s.broken) { const [x, y] = k.split(',').map(Number); setTile(world, x, y, wetAround(world, x, y) ? TL.WATER : TL.AIR); }
  for (const id of s.opened) openRoomTiles(g, id, false);
  const lan = world.ents.find((e) => e.id === s.lantern) || world.ents.find((e) => e.t === 'start');
  g.p = makePlayer(g, lan);
  g.p.hp = Math.min(s.hp || maxHp(g), maxHp(g)); g.p.mp = Math.min(s.mp || 0, maxMp(g));
  enterRoom(g, roomAt(world, lan.x, lan.y), true);
  return g;
}
function makePlayer(g, e) {
  const b = newBody(e.x + 0.15, e.y + 1 - 1.45);
  return Object.assign(b, { hp: maxHp(g), mp: 0, inv: 0, atk: 0, atkCd: 0, atkDir: 0, combo: 0, comboT: 0, hitSet: null, healT: 0, hurtT: 0, kb: 0, fireCd: 0, dead: 0, swing: 0, regen: 0, near: null, slamT: 0, pogo: 0 });
}
function wetAround(w, x, y) { return [[1, 0], [-1, 0], [0, -1]].some(([a, b]) => tileAt(w, x + a, y + b) === TL.WATER); }
export const ab = (g) => { const o = {}; for (const id of g.sv.friends) { const a = FRIENDS[id].ability; if (a) o[a] = true; } return o; };
export const has = (g, c) => g.sv.eq.includes(c);
export function maxHp(g) { const s = g.sv; return HP0 + Math.floor(s.hs / HEART_SHARDS) + (s.momo ? 1 : 0) + (has(g, 'tough') ? 2 : 0); }
export function maxMp(g) { const s = g.sv; return MP0 + Math.floor(s.ms / MANA_SHARDS) * 10 + s.manaUp * 10; }
export function slotsUsed(g) { return g.sv.eq.reduce((a, c) => a + CHARMS[c].cost, 0); }
export function weaponStats(g) {
  const w = WEAPONS[g.sv.weapon], lv = g.sv.weapons[g.sv.weapon] || 0;
  let dmg = w.dmg * (1 + 0.25 * lv);
  if (has(g, 'moon') && g.p && g.p.hp <= 2) dmg *= 1.5;
  return { dmg, reach: w.reach * (has(g, 'reach') ? 1.25 : 1), cd: w.cd * (has(g, 'swift') ? 0.75 : 1), combo: w.combo, lv };
}
export function mapPct(g) { return Math.round(100 * g.sv.visited.length / g.world.rooms.length); }
export function friendsCount(g) { return g.sv.friends.length; }
export function trueReady(g) { return ORDER.every((id) => g.sv.friends.includes(id)) && mapPct(g) >= 90; }
// 문·철창 열기 (방 하나의 같은 종류 칸 전부)
function openRoomTiles(g, key, record = true) {
  const [rid, kind] = key.split('|'); const r = g.world.byId[rid]; if (!r) return;
  const t = kind === 'gate' ? TL.GATE : TL.DOOR;
  for (let y = r.y0; y < r.y0 + r.h; y++) for (let x = r.x0; x < r.x0 + r.w; x++) if (tileAt(g.world, x, y) === t) setTile(g.world, x, y, wetAround(g.world, x, y) ? TL.WATER : TL.AIR);
  if (record && !g.sv.opened.includes(key)) g.sv.opened.push(key);
}
function breakTiles(g, list, kind) {
  for (const [x, y] of list) { setTile(g.world, x, y, wetAround(g.world, x, y) ? TL.WATER : TL.AIR); g.sv.broken.push(x + ',' + y); }
  if (list.length) g.ev.push({ t: 'break', kind, x: list[0][0] + 0.5, y: list[0][1] + 0.5, n: list.length, list });
}
// ───────── 방 ─────────
export function enterRoom(g, r, first) {
  g.room = r; g.foes = []; g.shots = []; g.zones = []; g.drops = g.drops.filter(() => false); g.boss = null; g.world.lock = false;
  if (!g.sv.visited.includes(r.id)) { g.sv.visited.push(r.id); g.ev.push({ t: 'newroom', room: r }); }
  for (const e of r.ents) {
    if (e.t === 'foe') {
      const d = FOES[e.kind]; if (!d) continue;
      g.foes.push(makeFoe(e.kind, e.x + 0.5 - d.w / 2, e.y + 1 - d.h));
    }
  }
  g.bossWait = r.ents.find((e) => e.t === 'boss' && bossLeft(g, e)) || null;
  if (!first) g.ev.push({ t: 'room', room: r });
}
// 이 방 보스가 아직 남았는지 (달그림자를 이긴 뒤 진짜 결말 조건이면 아리)
export function bossLeft(g, e) {
  const s = g.sv;
  if (!s.bosses.includes(e.boss)) return true;
  return e.boss === 'shadow' && !s.bosses.includes('ari') && trueReady(g);
}
export function makeFoe(kind, x, y) {
  const d = FOES[kind];
  const f = { kind, d, x, y, w: d.w, h: d.h, vx: 0, vy: 0, hp: d.hp, dir: Math.random() < 0.5 ? -1 : 1, t: Math.random() * 3, st: 'idle', hurt: 0, hx: x, hy: y, cd: 1 + Math.random() * 1.5, flash: 0 };
  if (['walk', 'guard', 'hop', 'charge'].includes(d.ai)) f.body = Object.assign(newBody(x, y, d.w, d.h), { face: f.dir });
  return f;
}
// ───────── 한 번 (1/60초) ─────────
// inp: { x, y, jump, held, dash, attack, skill, heal(누르고 있음), up(이번에 위) }
export function update(g, inp) {
  g.ev = [];
  const p = g.p, s = g.sv, A = ab(g);
  g.t += DT; s.playT += DT;
  if (p.dead > 0) { p.dead -= DT; if (p.dead <= 0) respawn(g); return g.ev; }
  if (g.freeze > 0) { g.freeze -= DT; return g.ev; }
  if (p.inv > 0) p.inv -= DT;
  if (p.atkCd > 0) p.atkCd -= DT;
  if (p.atk > 0) p.atk -= DT;
  if (p.comboT > 0) p.comboT -= DT; else p.combo = 0;
  if (p.fireCd > 0) p.fireCd -= DT;
  if (p.hurtT > 0) p.hurtT -= DT;
  // 마력이 아주 적으면 조금씩 찬다 (여우불로 얼음 녹이기)
  if (p.mp < 8) { p.regen += DT; if (p.regen > 1.2) { p.regen = 0; p.mp++; } }
  // 회복: 땅에 서서 회복 버튼을 누르고 있기
  const healNeed = 12 - s.healUp * 2, healTime = (0.95 - s.healUp * 0.12) * (has(g, 'heal') ? 0.6 : 1);
  if (inp.heal && p.ground && !inp.x && p.mp >= healNeed && p.hp < maxHp(g) && p.atk <= 0) {
    p.healT += DT;
    if (p.healT >= healTime) { p.healT = 0; p.mp -= healNeed; p.hp = Math.min(maxHp(g), p.hp + 1 + (s.healUp >= 2 ? 1 : 0)); g.ev.push({ t: 'heal' }); }
  } else p.healT = 0;
  const healing = p.healT > 0;
  // 몸 움직이기
  const ci = { x: healing ? 0 : inp.x, y: inp.y, jump: !healing && inp.jump, held: inp.held, dash: !healing && inp.dash, slam: !healing && inp.skill && inp.y > 0 && !p.ground && A.slam };
  if (p.kb > 0) { p.kb -= DT; ci.x = 0; ci.dash = false; }
  const evs = [];
  const r = step(g.world, p, ci, A, evs);
  for (const e of evs) {
    if (Array.isArray(e)) { if (e[0] === 'crack') { s.broken.push(e[1] + ',' + e[2]); g.ev.push({ t: 'break', kind: 'crack', x: e[1] + 0.5, y: e[2] + 0.5, n: 1, list: [[e[1], e[2]]] }); } }
    else if (e === 'slamLand') slamHit(g);
    else g.ev.push({ t: e });
  }
  if (ci.slam && p.slam) p.slamT = 1;
  if (r === 'spike' || r === 'drown') hazard(g, r);
  if (p.ground && !r && p.kb <= 0) safeSpot(g);
  if (p.y > g.world.H + 2) hazard(g, 'drown');
  // 공격
  if (inp.attack && p.atkCd <= 0 && !healing) attack(g, inp);
  if (p.atk > 0 && p.hitSet) attackHits(g);
  // 여우불
  if (inp.skill && !ci.slam && A.fire && p.fireCd <= 0 && !healing && !(inp.y > 0 && !p.ground)) {
    const cost = 5;
    if (p.mp >= cost) { p.mp -= cost; p.fireCd = 0.35; const big = has(g, 'fire'); g.shots.push({ from: 'p', kind: 'fox', x: p.x + p.w / 2 + p.face * 0.5, y: p.y + 0.6, vx: p.face * 14, vy: 0, r: big ? 0.5 : 0.34, dmg: big ? 24 : 12, life: 1.2 }); g.ev.push({ t: 'fire' }); }
    else if (inp.skillPress !== false) g.ev.push({ t: 'nomp' });
  }
  // 방 옮기기
  const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
  const R = g.room;
  if (cx < R.x0 || cx >= R.x0 + R.w || cy < R.y0 || cy >= R.y0 + R.h) {
    const nr = roomAt(g.world, Math.floor(cx), Math.floor(cy));
    if (nr && nr !== R && !g.boss) enterRoom(g, nr, false);
  }
  // 물건 닿기
  touchEnts(g, inp);
  // 보스
  if (g.bossWait && !g.boss) maybeStartBoss(g);
  if (g.boss) {
    const b = g.boss;
    if (b.dying) { b.dying -= DT; if (b.dying <= 0 && !b.ended) { b.ended = 1; g.ev.push({ t: 'bossend', id: b.id }); } }
    else { updateBoss(g, b, DT); if (b.hp <= 0) bossDown(g); }
    // 싸우다 방을 벗어나면 (위 구멍 등) 처음부터
    if (g.boss && !overlap(p, { x: R.x0, y: R.y0, w: R.w, h: R.h })) { g.boss = null; g.world.lock = false; g.zones = []; g.shots = []; g.bossWait = R.ents.find((e) => e.t === 'boss' && bossLeft(g, e)) || null; const nr = roomAt(g.world, Math.floor(cx), Math.floor(cy)); if (nr && nr !== R) enterRoom(g, nr, false); }
  }
  // 몬스터·탄·떨어진 것
  for (const f of g.foes) updateFoe(g, f);
  g.foes = g.foes.filter((f) => !f.dead);
  updateShots(g);
  updateZones(g);
  updateDrops(g);
  // 몸으로 부딪힘
  if (p.inv <= 0 && !(p.dashT > 0 && has(g, 'dashguard'))) {
    for (const f of g.foes) if (f.hp > 0 && f.st !== 'sleep' && overlap(p, f, -0.1)) { hurt(g, f.d.dmg, f.x + f.w / 2, 'foe'); break; }
    const b = g.boss;
    if (b && b.touch && b.hp > 0 && !b.dying && overlap(p, b, 0.05)) hurt(g, b.touch, b.x + b.w / 2, 'touch');
  }
  return g.ev;
}
export function overlap(a, b, m = 0) { return a.x + m < b.x + b.w && a.x + a.w - m > b.x && a.y + m < b.y + b.h && a.y + a.h - m > b.y; }
function safeSpot(g) {
  const p = g.p;
  // 발밑 양쪽이 단단하고 가시·물이 가까이 없을 때만
  const fy = Math.floor(p.y + p.h + 0.05);
  const l = tileAt(g.world, Math.floor(p.x + 0.05), fy), rr = tileAt(g.world, Math.floor(p.x + p.w - 0.05), fy);
  const ok = (t) => t === TL.SOLID || t === TL.ONE || t === TL.SLICK || t === TL.CRACK || t === TL.BREAK || t === TL.VOID;
  if (!ok(l) || !ok(rr)) return;
  for (let dx = -1; dx <= 1; dx++) { const t = tileAt(g.world, Math.floor(p.x + p.w / 2) + dx, fy - 1); if (t === TL.SPIKE) return; }
  g.safe = { x: p.x, y: p.y, room: g.room.id };
}
function hazard(g, kind) {
  const p = g.p;
  if (p.dead > 0) return;
  const spikesOk = kind === 'spike' && has(g, 'spikes');
  if (!spikesOk) { p.hp -= 1; g.ev.push({ t: 'hurt', kind }); }
  else g.ev.push({ t: 'bump' });
  if (p.hp <= 0) { die(g); return; }
  const s = g.safe;
  if (s && s.room === g.room.id) { p.x = s.x; p.y = s.y; }
  else { const e = g.room.ents.find((e) => e.t === 'lantern') || null; if (e) { p.x = e.x + 0.15; p.y = e.y + 1 - p.h; } else if (s) { p.x = s.x; p.y = s.y; const nr = g.world.byId[s.room]; if (nr) enterRoom(g, nr, false); } }
  p.vx = 0; p.vy = 0; p.dashT = 0; p.slam = false; p.inv = 1; g.freeze = 0.25;
  g.ev.push({ t: 'warp' });
}
export function hurt(g, dmg, fromX, src) {
  const p = g.p;
  if (p.inv > 0 || p.dead > 0) return;
  p.hp -= dmg; p.inv = 1.1 * (has(g, 'iron') ? 1.6 : 1); p.hurtT = 0.3;
  const d = p.x + p.w / 2 < fromX ? -1 : 1;
  p.vx = d * 9; p.vy = -9; p.kb = 0.18; p.dashT = 0; p.slam = false; p.healT = 0;
  g.ev.push({ t: 'hurt', src });
  if (p.hp <= 0) die(g);
  else g.freeze = 0.06;
}
function die(g) {
  const p = g.p, s = g.sv;
  p.hp = 0; p.dead = 1.6; s.deaths++;
  const lost = Math.floor(s.coins * 0.1); s.coins -= lost;
  g.ev.push({ t: 'die', lost });
}
function respawn(g) {
  const s = g.sv;
  const e = g.world.ents.find((x) => x.id === s.lantern) || g.world.ents.find((x) => x.t === 'start');
  const p = g.p;
  Object.assign(p, newBody(e.x + 0.15, e.y + 1 - 1.45));
  p.hp = maxHp(g); p.mp = Math.max(p.mp, 0); p.inv = 1.5; p.dead = 0; p.atk = 0; p.kb = 0; p.healT = 0;
  g.boss = null; g.world.lock = false;
  enterRoom(g, roomAt(g.world, e.x, e.y), false);
  g.ev.push({ t: 'respawn' });
}
// 등불로 돌아가기 (멈춤 메뉴)
export function backToLantern(g) { respawn(g); }
export function warpTo(g, lanternId) {
  const e = g.world.ents.find((x) => x.id === lanternId); if (!e) return;
  g.sv.lantern = lanternId; respawn(g); rest(g);
}
export function rest(g) {
  const p = g.p, s = g.sv, r = g.room;
  p.hp = maxHp(g); p.mp = Math.max(p.mp, maxMp(g) * 0.5 | 0);
  const e = r.ents.find((x) => x.t === 'lantern');
  if (e) { s.lantern = e.id; if (!s.lit.includes(e.id)) s.lit.push(e.id); }
  enterRoom(g, r, true);
}
// ───────── 공격 ─────────
function attack(g, inp) {
  const p = g.p, w = weaponStats(g);
  p.combo = p.comboT > 0 ? (p.combo % w.combo) + 1 : 1;
  p.comboT = w.cd + 0.35; p.atkCd = w.cd; p.atk = Math.min(0.14, w.cd * 0.6);
  p.atkDir = inp.y < 0 ? -1 : (inp.y > 0 && !p.ground ? 1 : 0);
  p.hitSet = new Set(); p.swing++;
  p.atkFin = p.combo === w.combo && w.combo > 1;
  g.ev.push({ t: 'swing', fin: p.atkFin, dir: p.atkDir });
}
export function atkBox(g) {
  const p = g.p, w = weaponStats(g), R = w.reach;
  if (p.atkDir < 0) return { x: p.x + p.w / 2 - 0.8, y: p.y - R, w: 1.6, h: R + 0.3 };
  if (p.atkDir > 0) return { x: p.x + p.w / 2 - 0.8, y: p.y + p.h - 0.3, w: 1.6, h: R + 0.3 };
  return p.face > 0 ? { x: p.x + p.w - 0.1, y: p.y - 0.15, w: R, h: p.h + 0.3 } : { x: p.x + 0.1 - R, y: p.y - 0.15, w: R, h: p.h + 0.3 };
}
function attackHits(g) {
  const p = g.p, s = g.sv, w = weaponStats(g), box = atkBox(g);
  const dmg = w.dmg * (p.atkFin ? 1.5 : 1);
  let hitAny = false;
  for (const f of g.foes) if (f.hp > 0 && !p.hitSet.has(f) && overlap(box, f)) {
    p.hitSet.add(f); hitAny = true;
    hitFoe(g, f, dmg, p.atkDir === 0 ? p.face : 0, p.atkFin || s.weapon === 'hammer');
  }
  const b = g.boss;
  if (b && b.hp > 0 && !b.dying && !p.hitSet.has(b) && b.hitbox !== false && overlap(box, b)) {
    p.hitSet.add(b); hitAny = true;
    hitBoss(g, b, dmg);
  }
  // 탄 쳐내기는 없음. 부서지는 벽 / 레버
  if (!p.hitSet.has('tiles')) {
    for (let ty = Math.floor(box.y); ty <= Math.floor(box.y + box.h); ty++) for (let tx = Math.floor(box.x); tx <= Math.floor(box.x + box.w); tx++) {
      const t = tileAt(g.world, tx, ty);
      if (t === TL.BREAK && !g.world.lock) { p.hitSet.add('tiles'); breakTiles(g, flood(g.world, tx, ty, TL.BREAK, 30), 'wall'); }
    }
    for (const e of g.room.ents) if (e.t === 'lever' && !s.opened.includes(g.room.id + '|gate') && overlap(box, { x: e.x, y: e.y, w: 1, h: 1 })) {
      p.hitSet.add('tiles'); openRoomTiles(g, g.room.id + '|gate'); g.ev.push({ t: 'lever', x: e.x + 0.5, y: e.y + 0.5 });
    }
  }
  // 아래 찌르기: 맞히면 튀어 오름
  if (hitAny && p.atkDir > 0 && !p.pogo) { p.vy = -13; p.jumps = 1; p.airDash = 1; p.pogo = 1; }
  if (p.atk <= 0) p.pogo = 0;
}
export function hitFoe(g, f, dmg, dir, big) {
  if (f.hp <= 0) return;
  f.hp -= dmg; f.hurt = 0.25; f.flash = 0.1;
  const p = g.p, s = g.sv;
  p.mp = Math.min(maxMp(g), p.mp + 3 * (has(g, 'focus') ? 1.6 : 1));
  if (f.d.ai !== 'drop') { const k = big ? 7 : 4; f.vx = (dir || (f.x > p.x ? 1 : -1)) * k; if (f.body) { f.body.vx = f.vx; f.body.vy = -3; } f.kb = 0.15; }
  g.ev.push({ t: 'hit', x: f.x + f.w / 2, y: f.y + f.h / 2, dmg: Math.round(dmg) });
  if (f.hp <= 0) {
    f.dead = true; s.kills++;
    const n = Math.round(f.d.coin * (has(g, 'lucky') ? 1.5 : 1));
    dropCoins(g, f.x + f.w / 2, f.y + f.h / 2, n);
    g.ev.push({ t: 'kill', x: f.x + f.w / 2, y: f.y + f.h / 2, col: f.d.col });
  }
}
export function hitBoss(g, b, dmg) {
  if (b.guard) { g.ev.push({ t: 'clank', x: b.x + b.w / 2, y: b.y + b.h / 2 }); return; }
  b.hp -= dmg; b.flash = 0.1;
  g.p.mp = Math.min(maxMp(g), g.p.mp + 3 * (has(g, 'focus') ? 1.6 : 1));
  g.ev.push({ t: 'hit', x: b.x + b.w / 2, y: b.y + b.h / 2, dmg: Math.round(dmg), boss: true });
}
function slamHit(g) {
  const p = g.p, R = has(g, 'quake') ? 4.2 : 2.6;
  const cx = p.x + p.w / 2, fy = p.y + p.h;
  for (const f of g.foes) if (f.hp > 0 && Math.abs(f.x + f.w / 2 - cx) < R + f.w / 2 && Math.abs(f.y + f.h - fy) < 1.6) hitFoe(g, f, 10, Math.sign(f.x - p.x) || 1, true);
  const b = g.boss;
  if (b && b.hp > 0 && Math.abs(b.x + b.w / 2 - cx) < R + b.w / 2 && Math.abs(b.y + b.h - fy) < 2) hitBoss(g, b, 12);
  g.ev.push({ t: 'quake', x: cx, y: fy, r: R });
}
function dropCoins(g, x, y, n) {
  while (n > 0) {
    const v = n >= 10 ? 10 : n >= 5 ? 5 : 1; n -= v;
    g.drops.push({ t: 'coin', v, x, y, vx: (Math.random() - 0.5) * 6, vy: -4 - Math.random() * 4, life: 12 });
  }
}
// ───────── 몬스터 ─────────
const NONE = { x: 0, y: 0 };
function updateFoe(g, f) {
  const p = g.p, d = f.d, w = g.world;
  f.t += DT; if (f.hurt > 0) f.hurt -= DT; if (f.flash > 0) f.flash -= DT; if (f.kb > 0) f.kb -= DT; if (f.cd > 0) f.cd -= DT;
  const px = p.x + p.w / 2, py = p.y + p.h / 2, fx = f.x + f.w / 2, fy = f.y + f.h / 2;
  const dx = px - fx, dy = py - fy, dist = Math.hypot(dx, dy);
  const sees = dist < 9 && Math.abs(dy) < 5;
  const B = f.body;
  if (B) {
    let ix = 0, jump = false;
    if (f.kb > 0) { B.vx = f.vx; }
    else if (d.ai === 'walk' || d.ai === 'guard') {
      if (d.ai === 'guard' && sees && Math.abs(dy) < 2) f.dir = Math.sign(dx) || f.dir;
      ix = f.dir;
      if (aheadBlocked(w, B, f.dir)) { f.dir = -f.dir; ix = f.dir; }
    } else if (d.ai === 'charge') {
      if (f.st === 'run') { ix = f.dir; if (f.t > 1.3 || aheadBlocked(w, B, f.dir)) { f.st = 'idle'; f.t = 0; f.cd = 1.2; } }
      else { ix = f.dir * 0.4; if (aheadBlocked(w, B, f.dir)) f.dir = -f.dir; if (sees && Math.abs(dy) < 1.5 && f.cd <= 0 && Math.sign(dx) === f.dir) { f.st = 'run'; f.t = 0; g.ev.push({ t: 'growl', x: fx, y: fy }); } }
    } else if (d.ai === 'hop') {
      if (B.ground && f.cd <= 0 && sees) { f.dir = Math.sign(dx) || f.dir; jump = true; f.cd = 1.4 + Math.random(); if (d.shot) foeShot(g, f, dx, dy); }
      ix = B.ground ? 0 : f.dir;
    }
    const sp = (d.ai === 'charge' && f.st === 'run' ? d.sp * 2.6 : d.sp) / PH.RUN;
    const bi = { x: ix * sp, y: 0, jump, held: jump, dash: false };
    const keepVx = B.vx;
    step(w, B, bi, {}, null);
    if (d.ai === 'hop' && jump) B.vy = -(10 + Math.random() * 4);
    if (f.kb > 0) B.vx = keepVx * 0.9;
    else if (ix) { B.vx = ix * d.sp * (d.ai === 'charge' && f.st === 'run' ? 2.6 : 1); B.face = Math.sign(ix); }
    f.x = B.x; f.y = B.y;
    if (f.y > w.H) f.dead = true;
  } else if (d.ai === 'fly') {
    if (f.kb > 0) { moveFree(w, f, f.vx * DT, 0); f.vx *= 0.9; }
    else if (sees || f.st === 'chase') {
      f.st = 'chase';
      const wob = d.wave ? Math.sin(f.t * 4) * 2 : 0;
      const tx = dx / (dist || 1), ty = dy / (dist || 1);
      f.vx += (tx * d.sp - f.vx) * 2 * DT; f.vy += (ty * d.sp + wob - f.vy) * 2 * DT;
      if (dist > 14) f.st = 'idle';
      moveFree(w, f, f.vx * DT, f.vy * DT);
    } else { f.vx = Math.sin(f.t) * 1; f.vy = Math.cos(f.t * 1.3) * 0.8; moveFree(w, f, f.vx * DT, f.vy * DT); }
  } else if (d.ai === 'swoop') {
    if (f.kb > 0) { moveFree(w, f, f.vx * DT, 0); f.vx *= 0.9; }
    else if (f.st === 'dive') {
      moveFree(w, f, f.vx * DT, f.vy * DT); f.vy -= 9 * DT;
      if (f.t > 1.4 || f.hitW) { f.st = 'idle'; f.t = 0; f.cd = 1.2; }
    } else {
      const tx = px - fx, ty = (py - 4) - fy;
      f.vx += (Math.sign(tx) * Math.min(Math.abs(tx), d.sp) - f.vx) * 2 * DT; f.vy += (Math.sign(ty) * Math.min(Math.abs(ty), 2) - f.vy) * 2 * DT;
      moveFree(w, f, f.vx * DT, f.vy * DT);
      if (sees && f.cd <= 0 && Math.abs(tx) < 6) { f.st = 'dive'; f.t = 0; const l = Math.hypot(dx, dy) || 1; f.vx = dx / l * d.sp * 1.6; f.vy = dy / l * d.sp * 1.6 + 3; g.ev.push({ t: 'screech', x: fx, y: fy }); }
    }
  } else if (d.ai === 'shoot') {
    if (d.float) { f.y = f.hy + Math.sin(f.t * 1.7) * 0.4; if (sees) f.dir = Math.sign(dx) || f.dir; }
    else if (sees) f.dir = Math.sign(dx) || f.dir;
    if (sees && f.cd <= 0) { foeShot(g, f, dx, dy); f.cd = d.rate * (0.8 + Math.random() * 0.4); }
    if (f.kb > 0) { moveFree(w, f, f.vx * DT, 0); f.vx *= 0.85; }
    // 땅 위 눈사람: 중력
    if (!d.float) { const below = solidFor(w, tileAt(w, Math.floor(fx), Math.floor(f.y + f.h + 0.05)), null) || tileAt(w, Math.floor(fx), Math.floor(f.y + f.h + 0.05)) === TL.ONE; if (!below) { f.vy = Math.min(f.vy + 40 * DT, 15); moveFree(w, f, 0, f.vy * DT); } else f.vy = 0; }
  } else if (d.ai === 'drop') {
    if (f.st === 'idle') { if (Math.abs(dx) < 1.6 && dy > 0 && dy < 10) { f.st = 'shake'; f.t = 0; } }
    else if (f.st === 'shake') { if (f.t > 0.45) { f.st = 'fall'; f.vy = 0; } }
    else if (f.st === 'fall') {
      f.vy = Math.min(f.vy + 50 * DT, 24);
      if (!moveFree(w, f, 0, f.vy * DT)) { f.dead = true; g.ev.push({ t: 'shatter', x: fx, y: f.y + f.h }); }
    }
  } else if (d.ai === 'swim') {
    const inW = tileAt(w, Math.floor(fx), Math.floor(fy)) === TL.WATER;
    const pw = tileAt(w, Math.floor(px), Math.floor(py)) === TL.WATER;
    if (f.kb > 0) { moveFree(w, f, f.vx * DT, 0); f.vx *= 0.9; }
    else if (pw && dist < 10) {
      const l = dist || 1; f.vx += (dx / l * d.sp - f.vx) * 1.5 * DT; f.vy += (dy / l * d.sp - f.vy) * 1.5 * DT; f.dir = Math.sign(f.vx) || f.dir;
    } else { f.vx += (f.dir * d.sp * 0.4 - f.vx) * DT; f.vy *= 0.95; }
    const ox = f.x, oy = f.y;
    const hit = !moveFree(w, f, f.vx * DT, f.vy * DT);
    if (tileAt(w, Math.floor(f.x + f.w / 2), Math.floor(f.y + f.h / 2)) !== TL.WATER && inW) { f.x = ox; f.y = oy; f.vy = 0.5; if (hit || true) f.dir = -f.dir; f.vx = -f.vx * 0.5; }
    else if (hit) { f.dir = -f.dir; }
  }
}
function aheadBlocked(w, B, dir) {
  const fx = dir > 0 ? B.x + B.w + 0.1 : B.x - 0.1, fy = Math.floor(B.y + B.h + 0.1);
  if (!B.ground) return false;
  const below = tileAt(w, Math.floor(fx), fy);
  const ground = solidFor(w, below, null) || below === TL.ONE;
  const wall = solidFor(w, tileAt(w, Math.floor(fx), Math.floor(B.y + B.h - 0.5)), null);
  return !ground || wall || tileAt(w, Math.floor(fx), fy - 1) === TL.SPIKE;
}
// 벽을 피해서 움직이기. 막히면 false
export function moveFree(w, o, dx, dy) {
  let ok = true;
  const solidR = (x, y) => { for (let ty = Math.floor(y); ty <= Math.floor(y + o.h - 1e-6); ty++) for (let tx = Math.floor(x); tx <= Math.floor(x + o.w - 1e-6); tx++) if (solidFor(w, tileAt(w, tx, ty), null)) return true; return false; };
  if (dx) { if (!solidR(o.x + dx, o.y)) o.x += dx; else { ok = false; o.hitW = true; if (o.vx != null) o.vx = -o.vx * 0.3; } }
  if (dy) { if (!solidR(o.x, o.y + dy)) o.y += dy; else { ok = false; o.hitW = true; if (o.vy != null) o.vy = 0; } }
  return ok;
}
function foeShot(g, f, dx, dy) {
  const d = f.d, fx = f.x + f.w / 2, fy = f.y + f.h * 0.4, l = Math.hypot(dx, dy) || 1;
  if (d.shot === 'snow') g.shots.push({ from: 'f', kind: 'snow', x: fx, y: fy, vx: Math.sign(dx) * Math.min(7, Math.abs(dx) * 0.9 + 2), vy: -7, grav: 18, r: 0.3, dmg: 1, life: 3 });
  else if (d.shot === 'fire') g.shots.push({ from: 'f', kind: 'fire', x: fx, y: fy, vx: Math.sign(dx) * 5, vy: -6, grav: 14, r: 0.28, dmg: 1, life: 3 });
  else if (d.shot === 'eye') { for (const a of [-0.25, 0, 0.25]) { const an = Math.atan2(dy, dx) + a; g.shots.push({ from: 'f', kind: 'eye', x: fx, y: fy, vx: Math.cos(an) * 6, vy: Math.sin(an) * 6, r: 0.25, dmg: 1, life: 4 }); } }
  else g.shots.push({ from: 'f', kind: d.shot, x: fx, y: fy, vx: dx / l * 5.5, vy: dy / l * 5.5, r: 0.28, dmg: 1, life: 4 });
  g.ev.push({ t: 'shoot', x: fx, y: fy });
}
// ───────── 탄 ─────────
function updateShots(g) {
  const p = g.p, w = g.world;
  for (const s of g.shots) {
    s.life -= DT;
    if (s.delay > 0) { s.delay -= DT; continue; }
    if (s.grav) s.vy += s.grav * DT;
    if (s.home) { const ax = p.x + p.w / 2 - s.x, ay = p.y + p.h / 2 - s.y, l = Math.hypot(ax, ay) || 1; s.vx += ax / l * s.home * DT; s.vy += ay / l * s.home * DT; const sp = Math.hypot(s.vx, s.vy), mx = s.max || 7; if (sp > mx) { s.vx *= mx / sp; s.vy *= mx / sp; } }
    if (s.spin) { s.a = (s.a || 0) + s.spin * DT; }
    s.x += s.vx * DT; s.y += s.vy * DT;
    if (s.back && s.life < s.back) { const ax = s.ox - s.x, ay = s.oy - s.y, l = Math.hypot(ax, ay) || 1; s.vx += ax / l * 30 * DT; s.vy += ay / l * 30 * DT; }
    const t = tileAt(w, Math.floor(s.x), Math.floor(s.y));
    if (s.from === 'p') {
      if (t === TL.ICE) { breakTiles(g, flood(w, Math.floor(s.x), Math.floor(s.y), TL.ICE, 60), 'ice'); s.life = 0; continue; }
      if (solidFor(w, t, null)) { s.life = 0; g.ev.push({ t: 'poof', x: s.x, y: s.y }); continue; }
      const box = { x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 };
      for (const f of g.foes) if (f.hp > 0 && overlap(box, f)) { hitFoe(g, f, s.dmg, Math.sign(s.vx), false); s.life = 0; break; }
      const b = g.boss;
      if (s.life > 0 && b && b.hp > 0 && !b.dying && b.hitbox !== false && overlap(box, b)) { hitBoss(g, b, s.dmg); s.life = 0; }
    } else {
      if (!s.ghost && solidFor(w, t, null)) { s.life = 0; g.ev.push({ t: 'poof', x: s.x, y: s.y, kind: s.kind }); continue; }
      const m = s.r * 0.8;
      if (p.inv <= 0 && !(p.dashT > 0 && has(g, 'dashguard')) && p.x < s.x + m && p.x + p.w > s.x - m && p.y < s.y + m && p.y + p.h > s.y - m) { hurt(g, s.dmg, s.x, 'shot:' + s.kind); if (!s.pierce) s.life = 0; }
    }
  }
  g.shots = g.shots.filter((s) => s.life > 0);
}
// 위험 구역 (보스): { x, y, w, h, warn(초), t(지속), dmg }
function updateZones(g) {
  const p = g.p;
  for (const z of g.zones) {
    if (z.warn > 0) { z.warn -= DT; continue; }
    z.t -= DT;
    if (z.dmg !== 0 && p.inv <= 0 && !(p.dashT > 0 && has(g, 'dashguard')) && overlap(p, z, 0.1)) hurt(g, z.dmg || 1, z.x + z.w / 2, 'zone:' + z.kind);
  }
  g.zones = g.zones.filter((z) => z.warn > 0 || z.t > 0);
}
function updateDrops(g) {
  const p = g.p, w = g.world, mag = has(g, 'magnet');
  for (const d of g.drops) {
    d.life -= DT;
    const ax = p.x + p.w / 2 - d.x, ay = p.y + p.h / 2 - d.y, l = Math.hypot(ax, ay);
    if (mag && l < 7) { d.vx += ax / l * 40 * DT; d.vy += ay / l * 40 * DT; d.x += d.vx * DT; d.y += d.vy * DT; d.vx *= 0.96; d.vy *= 0.96; }
    else {
      d.vy = Math.min(d.vy + 30 * DT, 14);
      const nx = d.x + d.vx * DT, ny = d.y + d.vy * DT;
      if (solidFor(w, tileAt(w, Math.floor(nx), Math.floor(d.y)), null)) d.vx = -d.vx * 0.5; else d.x = nx;
      const tb = tileAt(w, Math.floor(d.x), Math.floor(ny + 0.15));
      if (solidFor(w, tb, null) || (tb === TL.ONE && d.vy > 0)) { d.vy = -d.vy * 0.35; d.vx *= 0.7; if (Math.abs(d.vy) < 1) d.vy = 0; } else d.y = ny;
    }
    if (l < 0.9) { d.life = 0; g.sv.coins += d.v; g.ev.push({ t: 'coin', v: d.v }); }
  }
  g.drops = g.drops.filter((d) => d.life > 0);
}
// ───────── 물건 ─────────
function touchEnts(g, inp) {
  const p = g.p, s = g.sv;
  p.near = null;
  for (const e of g.room.ents) {
    const box = { x: e.x - 0.3, y: e.y - 0.6, w: 1.6, h: 1.6 };
    const on = overlap(p, box);
    if (!on) continue;
    switch (e.t) {
      case 'heart': case 'mana':
        if (s.got.includes(e.id)) break;
        s.got.push(e.id);
        if (e.t === 'heart') { s.hs++; if (s.hs % HEART_SHARDS === 0) p.hp = maxHp(g); } else { s.ms++; }
        g.ev.push({ t: 'shard', kind: e.t, n: e.t === 'heart' ? s.hs : s.ms, x: e.x + 0.5, y: e.y + 0.5 });
        break;
      case 'chest':
        if (s.got.includes(e.id)) break;
        s.got.push(e.id); openChest(g, e);
        break;
      case 'key':
        if (s.got.includes(e.id)) break;
        s.got.push(e.id); s.keys.push(e.key);
        g.ev.push({ t: 'key', key: e.key, x: e.x + 0.5, y: e.y + 0.5 });
        break;
      case 'lantern': p.near = { t: 'lantern', e }; if (!s.lit.includes(e.id)) { s.lit.push(e.id); s.lantern = e.id; g.ev.push({ t: 'lit', e }); } break;
      case 'sign': p.near = { t: 'sign', e }; break;
      case 'npc': if (s.friends.includes(e.npc) || (e.npc === 'ari' && s.ending >= 2)) p.near = { t: 'npc', e, id: e.npc }; break;
      case 'friend': {
        if (s.friends.includes(e.friend)) break;
        const bossHere = g.room.ents.find((x) => x.t === 'boss');
        if (bossHere && !s.bosses.includes(bossHere.boss)) break;
        if (g.boss) break;
        s.friends.push(e.friend);
        g.ev.push({ t: 'rescue', id: e.friend, x: e.x + 0.5, y: e.y + 0.5 });
        break;
      }
    }
    if (inp.up && p.near && p.ground) { g.ev.push({ t: 'interact', near: p.near }); inp.up = false; }
  }
  // 잠긴 문: 열쇠가 있으면 가까이 가면 열림
  if (g.room.door && s.keys.includes(g.room.door) && !s.opened.includes(g.room.id + '|door')) {
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    for (let ty = Math.floor(cy - 2); ty <= Math.floor(cy + 2); ty++) for (let tx = Math.floor(cx - 2); tx <= Math.floor(cx + 2); tx++)
      if (tileAt(g.world, tx, ty) === TL.DOOR) { openRoomTiles(g, g.room.id + '|door'); g.ev.push({ t: 'door', x: tx + 0.5, y: ty + 0.5 }); return; }
  }
}
function openChest(g, e) {
  const s = g.sv, it = chestInfo(e.item);
  const ev = { t: 'chest', x: e.x + 0.5, y: e.y + 0.5, item: e.item, info: it };
  if (!it) return;
  if (it.t === 'coin') dropCoins(g, e.x + 0.5, e.y, it.v);
  else if (it.t === 'ore') s.ore += it.v;
  else if (it.t === 'charm') { if (!s.charms.includes(it.id)) s.charms.push(it.id); }
  else if (it.t === 'weapon') { if (!(it.id in s.weapons)) s.weapons[it.id] = 0; }
  g.ev.push(ev);
}
// ───────── 보스 ─────────
function maybeStartBoss(g) {
  const e = g.bossWait, p = g.p, r = g.room;
  // 보스 문 칸에서 3칸 넘게 떨어지고 땅에 서 있을 때
  if (!p.ground) return;
  for (let y = r.y0; y < r.y0 + r.h; y++) for (let x = r.x0; x < r.x0 + r.w; x++) if (tileAt(g.world, x, y) === TL.BDOOR && Math.hypot(x + 0.5 - (p.x + p.w / 2), y + 0.5 - (p.y + p.h / 2)) < 3.2) return;
  if (stuck(g.world, Object.assign({}, p, { dashT: 0 }))) return;
  g.world.lock = true;
  if (stuck(g.world, p)) { g.world.lock = false; return; }
  const id = e.boss === 'shadow' && g.sv.bosses.includes('shadow') ? 'ari' : e.boss;
  g.boss = newBoss(id, e, g);
  g.bossWait = null;
  g.ev.push({ t: 'boss', id, b: g.boss });
}
function bossDown(g) {
  const b = g.boss, s = g.sv;
  b.dying = 1.6; b.hp = 0;
  g.shots = g.shots.filter((x) => x.from === 'p'); g.zones = []; g.foes = [];
  g.ev.push({ t: 'bossdown', id: b.id });
}
// 보스 연출이 끝나면 화면 코드가 부름
export function bossEnd(g) {
  const b = g.boss, s = g.sv; if (!b) return null;
  g.boss = null; g.world.lock = false;
  if (b.id === 'ari') { s.ending = 2; if (!s.friends.includes('ari')) s.friends.push('ari'); if (!s.bosses.includes('ari')) s.bosses.push('ari'); return 'true'; }
  if (!s.bosses.includes(b.id)) s.bosses.push(b.id);
  s.ore += b.id === 'gate' ? 1 : 2;
  dropCoins(g, b.x + b.w / 2, b.y + b.h / 2, 40 + s.bosses.length * 20);
  if (b.id === 'shadow') {
    if (trueReady(g)) { g.bossWait = g.room.ents.find((x) => x.t === 'boss'); return 'ari'; }
    if (s.ending < 1) s.ending = 1; return 'normal';
  }
  return 'boss';
}
// ───────── 상점·야영지 (화면 코드가 부름, 성공하면 true) ─────────
export function buy(g, id, price) {
  const s = g.sv; if (s.coins < price) return false;
  s.coins -= price;
  if (id === 'cookie') s.cookies = Math.min(COOKIE_MAX, s.cookies + 1);
  else if (id === 'slot') s.slots++;
  else if (id.startsWith('charm:')) s.charms.push(id.slice(6));
  else if (id.startsWith('map:')) s.maps.push(id.slice(4));
  return true;
}
export function forge(g, wid) {
  const s = g.sv, lv = s.weapons[wid] || 0, c = FORGE[lv]; if (!c || s.ore < c.ore || s.coins < c.coin) return false;
  s.ore -= c.ore; s.coins -= c.coin; s.weapons[wid] = lv + 1; return true;
}
export function eatCookie(g) { const s = g.sv; if (s.cookies <= 0 || g.p.hp >= maxHp(g)) return false; s.cookies--; g.p.hp = Math.min(maxHp(g), g.p.hp + 2); return true; }
export function toggleCharm(g, id) {
  const s = g.sv, i = s.eq.indexOf(id);
  if (i >= 0) { s.eq.splice(i, 1); g.p.hp = Math.min(g.p.hp, maxHp(g)); return true; }
  if (slotsUsed(g) + CHARMS[id].cost > s.slots) return false;
  s.eq.push(id); return true;
}
export function toSave(g) { const s = g.sv; s.hp = g.p.hp; s.mp = Math.floor(g.p.mp); return JSON.parse(JSON.stringify(s)); }
// 지금 해야 할 일 (포코의 힌트 차례)
export function stageNow(g) { let n = 0; for (const id of ORDER) if (g.sv.friends.includes(id)) n++; else break; return Math.min(n, 8); }
