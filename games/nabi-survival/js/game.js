// 한 장소 안에서 벌어지는 일: 이동, 시야, 좀비, 전투, 뒤지기, 소리
import { T, generate, makeItem } from './mapgen.js';
import { ITEMS, CONTAINERS } from './data.js';
import * as Inv from './inv.js';

export const PR = 0.3;   // 주인공 반지름 (칸)
export const ZR = 0.32;  // 좀비 반지름
const FIST = { name: '맨손', dmg: 5, reach: 0.95, cd: 0.5, kb: 0.55, cat: 'melee' };
export const VIEW = 8.5; // 기본 시야 (칸)

export function createScene(run) {
  const pl = run.place;
  const m = generate(pl.type, pl.seed, { day: run.day, danger: pl.danger, luck: pl.luck });
  const S = {
    run, m,
    time: 0,
    input: { mx: 0, my: 0, run: false, aim: null, attack: false },
    player: {
      x: m.start.x, y: m.start.y, ang: 0, face: 1, moving: false, running: false,
      atkT: 0, swingT: 0, swingAng: 0, reloadT: 0, hurtT: 0, walkT: 0, noiseT: 0,
      searching: null, flashT: 0
    },
    zombies: m.zombieSpawns.map(mkZombie),
    vis: new Uint8Array(m.W * m.H),
    light: new Float32Array(m.W * m.H),
    visT: 0, visTile: -1, visChanged: true,
    flow: null, flowTile: -1,
    fields: new Map(),
    fx: [], decals: [], projectiles: [], alarms: [],
    shake: 0,
    target: null,
    events: [],
    lastHurt: ''
  };
  computeFOV(S);
  return S;
}

function mkZombie(s) {
  return {
    x: s.x, y: s.y, hp: s.hp, maxhp: s.hp, speed: s.speed, look: s.look, face: s.face,
    state: 'idle', t: Math.random() * 3, senseT: Math.random() * 0.3, atkT: 0, hitT: 0,
    kbx: 0, kby: 0, lost: 0, tx: null, ty: null, field: null, gx: 0, gy: 0,
    sees: false, walkT: Math.random() * 10, moving: false, alertT: 0
  };
}

const emit = (S, type, data) => S.events.push(Object.assign({ type }, data));
export const toast = (S, text) => emit(S, 'toast', { text });

// ───────────── 충돌 ─────────────

function blocked(m, x, y, r) {
  const x0 = Math.floor(x - r), x1 = Math.floor(x + r), y0 = Math.floor(y - r), y1 = Math.floor(y + r);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (tx < 0 || ty < 0 || tx >= m.W || ty >= m.H) return true;
    if (!m.solid[ty * m.W + tx]) continue;
    const nx = Math.max(tx, Math.min(x, tx + 1)), ny = Math.max(ty, Math.min(y, ty + 1));
    if ((nx - x) * (nx - x) + (ny - y) * (ny - y) < r * r) return true;
  }
  return false;
}

function move(m, e, dx, dy, r) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 0.2));
  const sx = dx / steps, sy = dy / steps;
  let moved = false;
  for (let i = 0; i < steps; i++) {
    if (sx) { e.x += sx; if (blocked(m, e.x, e.y, r)) e.x -= sx; else moved = true; }
    if (sy) { e.y += sy; if (blocked(m, e.x, e.y, r)) e.y -= sy; else moved = true; }
  }
  return moved;
}

// 시선이 벽에 막히는지
export function los(m, x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.ceil(d / 0.25);
  for (let i = 1; i < n; i++) {
    const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
    if (m.opaque[Math.floor(y) * m.W + Math.floor(x)]) return false;
  }
  return true;
}

const angDiff = (a, b) => { let d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; };
function lerpAng(a, b, k) {
  let d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + d * Math.min(1, k);
}

// ───────────── 시야 (shadowcasting) ─────────────

const MULT = [[1, 0, 0, -1, -1, 0, 0, 1], [0, 1, -1, 0, 0, -1, 1, 0], [0, 1, 1, 0, 0, -1, -1, 0], [1, 0, 0, 1, -1, 0, 0, -1]];

export function viewRadius(S) {
  return VIEW * (1 + Inv.stats(S.run).vision);
}

function computeFOV(S) {
  const m = S.m, vis = S.vis, light = S.light;
  vis.fill(0);
  const px = S.player.x, py = S.player.y;
  const cx = Math.floor(px), cy = Math.floor(py);
  const R = viewRadius(S);
  const mark = (x, y) => {
    if (x < 0 || y < 0 || x >= m.W || y >= m.H) return;
    const i = y * m.W + x;
    vis[i] = 1; m.seen[i] = 1;
  };
  mark(cx, cy);
  const cast = (row, start, end, xx, xy, yx, yy) => {
    if (start < end) return;
    let newStart = 0;
    for (let j = row; j <= R; j++) {
      let dx = -j - 1;
      const dy = -j;
      let blockedRow = false;
      while (dx <= 0) {
        dx++;
        const X = cx + dx * xx + dy * xy, Y = cy + dx * yx + dy * yy;
        const lS = (dx - 0.5) / (dy + 0.5), rS = (dx + 0.5) / (dy - 0.5);
        if (start < rS) continue;
        if (end > lS) break;
        if (dx * dx + dy * dy < R * R) mark(X, Y);
        const op = X < 0 || Y < 0 || X >= m.W || Y >= m.H || m.opaque[Y * m.W + X];
        if (blockedRow) {
          if (op) { newStart = rS; continue; }
          blockedRow = false; start = newStart;
        } else if (op && j < R) {
          blockedRow = true;
          cast(j + 1, start, lS, xx, xy, yx, yy);
          newStart = rS;
        }
      }
      if (blockedRow) break;
    }
  };
  for (let o = 0; o < 8; o++) cast(1, 1, 0, MULT[0][o], MULT[1][o], MULT[2][o], MULT[3][o]);
  // 밝기: 보이는 칸은 거리에 따라, 본 적 있는 칸은 어둡게, 처음 보는 칸은 깜깜하게
  for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) {
    const i = y * m.W + x;
    if (vis[i]) {
      const d = Math.hypot(x + 0.5 - px, y + 0.5 - py) / R;
      light[i] = Math.min(0.62, d * d * 0.7);
    } else light[i] = m.seen[i] ? 0.74 : 1;
  }
  S.visChanged = true;
}

// ───────────── 길찾기 (거리 지도) ─────────────

function bfs(m, tx, ty, maxD = 60) {
  const W = m.W, H = m.H;
  const dist = new Int16Array(W * H).fill(-1);
  if (tx < 0 || ty < 0 || tx >= W || ty >= H) return dist;
  const start = ty * W + tx;
  dist[start] = 0;
  const q = new Int32Array(W * H);
  let h = 0, t = 0;
  q[t++] = start;
  while (h < t) {
    const i = q[h++];
    const d = dist[i];
    if (d >= maxD) continue;
    const x = i % W, y = (i / W) | 0;
    if (x > 0) { const j = i - 1; if (dist[j] < 0 && !m.solid[j]) { dist[j] = d + 1; q[t++] = j; } }
    if (x < W - 1) { const j = i + 1; if (dist[j] < 0 && !m.solid[j]) { dist[j] = d + 1; q[t++] = j; } }
    if (y > 0) { const j = i - W; if (dist[j] < 0 && !m.solid[j]) { dist[j] = d + 1; q[t++] = j; } }
    if (y < H - 1) { const j = i + W; if (dist[j] < 0 && !m.solid[j]) { dist[j] = d + 1; q[t++] = j; } }
  }
  return dist;
}

// 거리 지도를 따라 한 칸 가까운 쪽 방향
function fieldDir(m, field, e, gx, gy) {
  const x = Math.floor(e.x), y = Math.floor(e.y);
  const here = field[y * m.W + x];
  if (here === 0 || here < 0) {
    const dx = gx - e.x, dy = gy - e.y, d = Math.hypot(dx, dy) || 1;
    return [dx / d, dy / d];
  }
  let best = here, bx = 0, by = 0;
  for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
    if (!ox && !oy) continue;
    const xx = x + ox, yy = y + oy;
    if (xx < 0 || yy < 0 || xx >= m.W || yy >= m.H) continue;
    const v = field[yy * m.W + xx];
    if (v < 0) continue;
    if (ox && oy && (m.solid[y * m.W + xx] || m.solid[yy * m.W + x])) continue; // 모서리 끼임 방지
    const score = v + (ox && oy ? 0.4 : 0);
    if (score < best) { best = score; bx = ox; by = oy; }
  }
  if (!bx && !by) return [0, 0];
  const tx = x + bx + 0.5, ty = y + by + 0.5;
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1;
  return [dx / d, dy / d];
}

function fieldAt(S, x, y) {
  const key = Math.floor(y) * S.m.W + Math.floor(x);
  let f = S.fields.get(key);
  if (!f) {
    f = { field: bfs(S.m, Math.floor(x), Math.floor(y), 40), t: S.time };
    S.fields.set(key, f);
  }
  return f.field;
}

// ───────────── 소리 ─────────────

export function noise(S, x, y, r, show = true) {
  if (show) S.fx.push({ type: 'ring', x, y, r, t: 0, life: 0.6 });
  for (const z of S.zombies) {
    if (z.state === 'chase') continue;
    const d = Math.hypot(z.x - x, z.y - y);
    if (d > r) continue;
    const heard = d < r * 0.6 || los(S.m, z.x, z.y, x, y);
    if (!heard) continue;
    z.state = 'investigate';
    z.field = fieldAt(S, x, y);
    z.gx = x; z.gy = y;
    z.t = 12;
    z.alertT = 0.8;
  }
}

// ───────────── 업데이트 ─────────────

export function update(S, dt) {
  if (S.over) return;
  S.time += dt;
  const m = S.m, p = S.player, run = S.run, I = S.input;
  const st = Inv.stats(run);

  p.atkT -= dt; p.swingT -= dt; p.hurtT -= dt; p.flashT -= dt;
  S.shake = Math.max(0, S.shake - dt);

  // 이동
  let mx = I.mx, my = I.my;
  const len = Math.hypot(mx, my);
  if (len > 1) { mx /= len; my /= len; }
  p.moving = len > 0.1;
  p.running = !!(I.run && p.moving);
  let speed = (p.running ? 4.6 : 2.9) * (1 + st.speed);
  if (run.hunger <= 0) speed *= 0.8;
  if (p.reloadT > 0) speed *= 0.8;
  if (p.moving) {
    if (p.searching) { p.searching = null; }
    move(m, p, mx * speed * dt, my * speed * dt, PR);
    p.walkT += dt * (p.running ? 14 : 9);
  }
  if (I.aim !== null && I.aim !== undefined) p.ang = I.aim;
  else if (p.moving) p.ang = Math.atan2(my, mx);
  p.face = Math.cos(p.ang) >= 0 ? 1 : -1;

  if (p.running) {
    p.noiseT -= dt;
    if (p.noiseT <= 0) { noise(S, p.x, p.y, 6.5 * (1 - st.quiet)); p.noiseT = 0.45; }
  }

  // 재장전
  if (p.reloadT > 0) {
    p.reloadT -= dt;
    if (p.reloadT <= 0) finishReload(S);
  }

  // 공격
  if (I.attack && p.atkT <= 0 && !p.searching) attack(S);

  // 뒤지기
  if (p.searching) {
    p.searching.t += dt;
    if (p.searching.t >= p.searching.need) {
      const c = p.searching.c;
      c.searched = true;
      p.searching = null;
      emit(S, 'loot', { c });
    }
  }

  // 생존 수치
  run.hunger = Math.max(0, run.hunger - dt * (p.running ? 0.26 : 0.14));
  if (run.hunger <= 0) hurt(S, dt * 0.5, '굶주림');
  else if (run.hunger > 60 && run.hp > 0 && run.hp < 100) run.hp = Math.min(100, run.hp + dt * 0.12);
  if (run.infection > 0) run.infection = Math.min(100, run.infection + dt * 0.04);

  // 시야
  S.visT -= dt;
  const tileNow = Math.floor(p.y) * m.W + Math.floor(p.x);
  if (S.visT <= 0 || tileNow !== S.visTile) { computeFOV(S); S.visT = 0.12; S.visTile = tileNow; }
  if (tileNow !== S.flowTile) { S.flow = bfs(m, Math.floor(p.x), Math.floor(p.y), 50); S.flowTile = tileNow; }
  if (S.fields.size > 30) S.fields.clear();

  // 좀비
  for (const z of S.zombies) updateZombie(S, z, dt);
  separate(S);

  // 던진 물건
  for (const pr of S.projectiles) {
    pr.t += dt;
    if (pr.t >= pr.dur) land(S, pr);
  }
  S.projectiles = S.projectiles.filter((pr) => pr.t < pr.dur);
  for (const a of S.alarms) {
    a.t -= dt; a.k -= dt;
    if (a.k <= 0) { noise(S, a.x, a.y, a.r); a.k = 0.9; }
  }
  S.alarms = S.alarms.filter((a) => a.t > 0);

  // 효과
  for (const f of S.fx) {
    f.t += dt;
    if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.88; f.vy *= 0.88; }
  }
  S.fx = S.fx.filter((f) => f.t < f.life);

  // 상호작용 대상
  S.target = findTarget(S);

  // 끝
  if (run.infection >= 100) S.over = '감염이 온몸에 퍼졌어요';
  else if (run.hp <= 0) S.over = S.lastHurt === '굶주림' ? '굶주림을 이기지 못했어요' : '좀비에게 당했어요';
  if (S.over) emit(S, 'dead', { cause: S.over });
}

function hurt(S, n, why) {
  S.run.hp = Math.max(0, S.run.hp - n);
  S.lastHurt = why;
}

// ───────────── 좀비 ─────────────

function updateZombie(S, z, dt) {
  const m = S.m, p = S.player;
  z.atkT -= dt; z.hitT -= dt; z.senseT -= dt; z.alertT -= dt;
  if (z.kbx || z.kby) {
    move(m, z, z.kbx * dt, z.kby * dt, ZR);
    z.kbx *= Math.pow(0.02, dt); z.kby *= Math.pow(0.02, dt);
    if (Math.abs(z.kbx) + Math.abs(z.kby) < 0.05) { z.kbx = 0; z.kby = 0; }
  }
  const dx = p.x - z.x, dy = p.y - z.y, d = Math.hypot(dx, dy) || 0.001;

  if (z.senseT <= 0) {
    z.senseT = 0.2;
    let sees = false;
    if (d < 7.5) {
      const front = angDiff(z.face, Math.atan2(dy, dx)) < 1.1;
      if (d < 1.7 || front || z.state === 'chase') sees = los(m, z.x, z.y, p.x, p.y);
    }
    z.sees = sees;
    if (sees) {
      if (z.state !== 'chase') { z.alertT = 1; S.fx.push({ type: 'alert', z, t: 0, life: 0.9 }); }
      z.state = 'chase';
      z.lost = 0;
    }
  }

  let vx = 0, vy = 0, spd = 0;
  if (z.state === 'chase') {
    if (!z.sees) z.lost += dt;
    if (z.lost > 4.5) { z.state = 'idle'; z.t = 2; z.tx = null; }
    if (z.sees) { vx = dx / d; vy = dy / d; }
    else if (S.flow) [vx, vy] = fieldDir(m, S.flow, z, p.x, p.y);
    spd = z.speed;
    if (d < 0.62) spd = 0;
    if (d < 0.85 && z.atkT <= 0 && z.sees) bite(S, z);
  } else if (z.state === 'investigate') {
    z.t -= dt;
    [vx, vy] = fieldDir(m, z.field, z, z.gx, z.gy);
    spd = z.speed * 0.72;
    if (Math.hypot(z.gx - z.x, z.gy - z.y) < 0.9 || z.t <= 0 || (!vx && !vy)) {
      z.state = 'idle'; z.t = 2 + Math.random() * 3; z.tx = null;
    }
  } else {
    z.t -= dt;
    if (z.tx === null) {
      if (z.t <= 0) {
        const a = Math.random() * Math.PI * 2, r = 1.5 + Math.random() * 3;
        const tx = z.x + Math.cos(a) * r, ty = z.y + Math.sin(a) * r;
        const ti = Math.floor(ty) * m.W + Math.floor(tx);
        if (tx > 1 && ty > 1 && tx < m.W - 1 && ty < m.H - 1 && !m.solid[ti] && los(m, z.x, z.y, tx, ty)) { z.tx = tx; z.ty = ty; z.t = 6; }
        else z.t = 0.5;
      }
    } else {
      const ex = z.tx - z.x, ey = z.ty - z.y, ed = Math.hypot(ex, ey);
      if (ed < 0.3 || z.t <= 0) { z.tx = null; z.t = 2 + Math.random() * 5; }
      else { vx = ex / ed; vy = ey / ed; spd = 0.55; }
    }
  }

  z.moving = false;
  if (spd > 0 && (vx || vy)) {
    const ox = z.x, oy = z.y;
    move(m, z, vx * spd * dt, vy * spd * dt, ZR);
    z.moving = Math.abs(z.x - ox) + Math.abs(z.y - oy) > 0.0005;
    z.walkT += dt * (spd > 1 ? 9 : 5);
    z.face = lerpAng(z.face, Math.atan2(vy, vx), dt * 6);
  } else if (z.state === 'chase') {
    z.face = lerpAng(z.face, Math.atan2(dy, dx), dt * 8);
  } else if (z.state === 'idle' && z.tx === null) {
    z.face += Math.sin(S.time * 0.7 + z.look) * dt * 0.4; // 두리번
  }
}

function separate(S) {
  const zs = S.zombies;
  for (let i = 0; i < zs.length; i++) for (let j = i + 1; j < zs.length; j++) {
    const a = zs[i], b = zs[j];
    const dx = b.x - a.x, dy = b.y - a.y;
    if (Math.abs(dx) > 0.7 || Math.abs(dy) > 0.7) continue;
    const d = Math.hypot(dx, dy) || 0.01;
    if (d < ZR * 2) {
      const push = (ZR * 2 - d) / 2;
      move(S.m, a, -dx / d * push, -dy / d * push, ZR);
      move(S.m, b, dx / d * push, dy / d * push, ZR);
    }
  }
}

function bite(S, z) {
  const run = S.run, p = S.player, st = Inv.stats(run);
  z.atkT = 1.15;
  const dmg = (8 + Math.min(run.day, 30) * 0.25) * (1 - st.armor);
  hurt(S, dmg, '좀비');
  p.hurtT = 0.35;
  p.searching = null;
  S.shake = 0.25;
  if (Math.random() < 0.55) {
    const inf = 7 * (1 - st.infRes);
    run.infection = Math.min(100, run.infection + inf);
    emit(S, 'bitten', { inf });
  }
  for (let i = 0; i < 5; i++) blood(S, p.x, p.y - 0.3, 0.8);
}

function blood(S, x, y, k = 1) {
  const a = Math.random() * Math.PI * 2, v = (1 + Math.random() * 3) * k;
  S.fx.push({ type: 'blood', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.35 + Math.random() * 0.3, s: 0.04 + Math.random() * 0.05 });
}

function hurtZombie(S, z, dmg, ax, ay, kb) {
  z.hp -= dmg;
  z.hitT = 0.12;
  z.kbx = ax * kb * 6; z.kby = ay * kb * 6;
  if (z.state !== 'chase') S.fx.push({ type: 'alert', z, t: 0, life: 0.7 });
  z.state = 'chase'; z.lost = 0; z.sees = true;
  for (let i = 0; i < 4; i++) blood(S, z.x, z.y - 0.25);
  if (z.hp <= 0) {
    S.zombies.splice(S.zombies.indexOf(z), 1);
    S.run.kills++;
    S.decals.push({ x: z.x, y: z.y, r: 0.35 + Math.random() * 0.2, a: Math.random() * 6, look: z.look });
    if (S.decals.length > 120) S.decals.shift();
    for (let i = 0; i < 8; i++) blood(S, z.x, z.y - 0.2, 1.3);
  }
}

// ───────────── 공격 ─────────────

export function weapon(run) {
  const w = run.equip.hand;
  return w ? ITEMS[w.id] : FIST;
}

function attack(S) {
  const run = S.run, p = S.player, w = run.equip.hand, d = weapon(run);
  if (d.cat === 'gun') {
    if (p.reloadT > 0) return;
    if (w.mag <= 0) {
      if (!startReload(S)) { p.atkT = 0.5; toast(S, '탄약이 없어요'); }
      return;
    }
    shoot(S, w, d);
    return;
  }
  p.atkT = d.cd;
  p.swingT = 0.18;
  p.swingAng = p.ang;
  let hit = false;
  for (const z of S.zombies.slice()) {
    const dx = z.x - p.x, dy = z.y - p.y, dist = Math.hypot(dx, dy);
    if (dist > d.reach + ZR) continue;
    if (dist > 0.45 && angDiff(p.ang, Math.atan2(dy, dx)) > 0.95) continue;
    if (!los(S.m, p.x, p.y, z.x, z.y)) continue;
    hurtZombie(S, z, d.dmg * (0.9 + Math.random() * 0.2), dx / (dist || 1), dy / (dist || 1), d.kb);
    hit = true;
  }
  noise(S, p.x, p.y, hit ? 4 : 2.5, hit);
  if (hit && w) {
    w.dur -= 1;
    if (w.dur <= 0) {
      run.equip.hand = null;
      toast(S, ITEMS[w.id].name + '이(가) 부서졌어요');
    }
  }
}

function shoot(S, w, d) {
  const p = S.player, m = S.m, st = Inv.stats(S.run);
  w.mag--;
  S.player.atkT = d.cd;
  p.flashT = 0.06;
  S.shake = Math.max(S.shake, d.pellets > 1 ? 0.2 : 0.1);
  for (let k = 0; k < d.pellets; k++) {
    const a = p.ang + (Math.random() - 0.5) * 2 * d.spread;
    const cx = Math.cos(a), cy = Math.sin(a);
    let x = p.x + cx * 0.4, y = p.y + cy * 0.4, hitZ = null;
    for (let s = 0; s < 150; s++) {
      x += cx * 0.1; y += cy * 0.1;
      const ti = Math.floor(y) * m.W + Math.floor(x);
      if (x < 0 || y < 0 || x >= m.W || y >= m.H || m.opaque[ti]) break;
      for (const z of S.zombies) {
        if (Math.abs(z.x - x) < ZR + 0.05 && Math.abs(z.y - 0.15 - y) < ZR + 0.15) { hitZ = z; break; }
      }
      if (hitZ) break;
    }
    S.fx.push({ type: 'tracer', x1: p.x + cx * 0.45, y1: p.y - 0.3 + cy * 0.45, x2: x, y2: y - 0.3, t: 0, life: 0.08 });
    if (hitZ) {
      const falloff = d.pellets > 1 ? Math.max(0.4, 1 - Math.hypot(hitZ.x - p.x, hitZ.y - p.y) / 9) : 1;
      hurtZombie(S, hitZ, d.dmg * falloff, cx, cy, 0.5);
    }
  }
  noise(S, p.x, p.y, d.noise * (1 - st.silence));
  if (w.mag <= 0 && Inv.countOf(S.run, d.ammo) > 0) startReload(S);
}

export function startReload(S) {
  const run = S.run, w = run.equip.hand;
  if (!w || ITEMS[w.id].cat !== 'gun') return false;
  const d = ITEMS[w.id];
  if (w.mag >= d.mag) return false;
  if (Inv.countOf(run, d.ammo) <= 0) return false;
  if (S.player.reloadT > 0) return true;
  S.player.reloadT = d.reload;
  return true;
}

function finishReload(S) {
  const run = S.run, w = run.equip.hand;
  if (!w || ITEMS[w.id].cat !== 'gun') return;
  const d = ITEMS[w.id];
  const k = Math.min(d.mag - w.mag, Inv.countOf(run, d.ammo));
  Inv.consume(run, d.ammo, k);
  w.mag += k;
}

// ───────────── 던지기 ─────────────

export function throwItem(S, i) {
  const run = S.run, p = S.player, it = run.inv[i];
  if (!it || ITEMS[it.id].cat !== 'throw') return false;
  Inv.removeAt(run, i, 1);
  const a = p.ang, maxD = 7;
  let dist = maxD;
  if (S.input.aimDist) dist = Math.min(maxD, Math.max(1.5, S.input.aimDist));
  let x = p.x, y = p.y;
  const steps = Math.ceil(dist / 0.1);
  for (let s = 0; s < steps; s++) {
    const nx = x + Math.cos(a) * 0.1, ny = y + Math.sin(a) * 0.1;
    if (S.m.opaque[Math.floor(ny) * S.m.W + Math.floor(nx)]) break;
    x = nx; y = ny;
  }
  S.projectiles.push({ id: it.id, x0: p.x, y0: p.y, x, y, t: 0, dur: 0.15 + Math.hypot(x - p.x, y - p.y) * 0.06 });
  return true;
}

function land(S, pr) {
  const d = ITEMS[pr.id];
  if (d.ring) {
    S.alarms.push({ x: pr.x, y: pr.y, r: d.noise, t: d.ring, k: 0 });
  } else {
    noise(S, pr.x, pr.y, d.noise);
    for (let i = 0; i < 6; i++) S.fx.push({ type: 'glass', x: pr.x, y: pr.y, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4, t: 0, life: 0.5 });
  }
}

// ───────────── 뒤지기, 상호작용 ─────────────

function rectDist(c, x, y) {
  const dx = Math.max(c.x - x, 0, x - (c.x + c.w));
  const dy = Math.max(c.y - y, 0, y - (c.y + c.h));
  return Math.hypot(dx, dy);
}

function findTarget(S) {
  const p = S.player, m = S.m;
  let best = null, bd = 0.9;
  for (const c of m.conts) {
    if (c.dead) continue;
    if (c.kind === 'pile' && !c.items.length) continue;
    const d = rectDist(c, p.x, p.y);
    if (d < bd) { bd = d; best = c; }
  }
  if (best) return { kind: 'cont', c: best };
  if (m.exit[Math.floor(p.y) * m.W + Math.floor(p.x)]) return { kind: 'exit' };
  return null;
}

export function interact(S) {
  const t = S.target, p = S.player;
  if (!t) return;
  if (t.kind === 'exit') { emit(S, 'exit', {}); return; }
  const c = t.c;
  if (c.searched || CONTAINERS[c.kind].ground) { c.searched = true; emit(S, 'loot', { c }); return; }
  if (p.searching) return;
  const st = Inv.stats(S.run);
  const base = c.w * c.h > 2 ? 1.6 : 1.1;
  p.searching = { c, t: 0, need: base / (1 + st.search) };
}

export function dropItem(S, i, n) {
  const run = S.run, p = S.player, m = S.m;
  const it = Inv.removeAt(run, i, n);
  if (!it) return;
  let pile = m.conts.find((c) => c.kind === 'pile' && rectDist(c, p.x, p.y) < 0.7);
  if (!pile) {
    pile = { kind: 'pile', x: p.x - 0.3, y: p.y - 0.3, w: 0.6, h: 0.6, items: [], searched: true };
    m.conts.push(pile);
  }
  const same = ITEMS[it.id].stack && pile.items.find((x) => x.id === it.id);
  if (same) same.n += it.n; else pile.items.push(it);
}

// 남은 안 뒤진 상자 수
export function unsearched(S) {
  return S.m.conts.filter((c) => !c.dead && !c.searched && c.kind !== 'pile').length;
}

// ───────────── 아이템 사용 (가방 안) ─────────────

export function useItem(run, i) {
  const it = run.inv[i];
  if (!it) return '';
  const d = ITEMS[it.id];
  if (d.cat === 'food' || d.cat === 'med') {
    if (d.cat === 'food' && run.hunger >= 100 && !d.heal) return '배가 불러요.';
    if (d.cat === 'med' && d.heal && !d.cure && run.hp >= 100) return '체력이 가득해요.';
    if (d.cat === 'med' && d.cure && !d.heal && run.infection <= 0) return '감염되지 않았어요.';
    if (d.food) run.hunger = Math.min(100, run.hunger + d.food);
    if (d.heal) run.hp = Math.min(100, run.hp + d.heal);
    if (d.cure) run.infection = Math.max(0, run.infection - d.cure);
    Inv.removeAt(run, i, 1);
    return d.name + ' 사용';
  }
  return '';
}

export function craft(run, r) {
  for (const id in r.need) if (Inv.countOf(run, id) < r.need[id]) return '재료가 모자라요.';
  if (r.repair) {
    const w = run.equip.hand;
    if (!w || ITEMS[w.id].cat !== 'melee') return '근접 무기를 손에 들고 있어야 해요.';
    const max = ITEMS[w.id].dur;
    if (w.dur >= max) return '이미 멀쩡해요.';
    for (const id in r.need) Inv.consume(run, id, r.need[id]);
    w.dur = Math.min(max, w.dur + Math.ceil(max * r.repair));
    return ITEMS[w.id].name + ' 수리 완료';
  }
  // 재료가 빠지면서 생길 빈칸까지 계산
  const out = makeItem(r.out, r.n);
  const backup = JSON.stringify(run.inv);
  for (const id in r.need) Inv.consume(run, id, r.need[id]);
  if (Inv.addItem(run, out) > 0) {
    run.inv = JSON.parse(backup);
    return '가방에 자리가 없어요.';
  }
  return ITEMS[r.out].name + ' 제작 완료';
}

export { T };
