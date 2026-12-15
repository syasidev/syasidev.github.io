// 장소 만들기. 같은 (종류, 시드, 옵션)이면 언제나 같은 장소가 나온다.
import { rng } from './rng.js';
import { PLACES, CONTAINERS, ITEMS, RARITY_WEIGHT } from './data.js';

export const T = { GRASS: 0, ROAD: 1, WALK: 2, FLOOR: 3, WALL: 4, DOOR: 5, TREE: 6, LOT: 7 };

// 바닥 무늬 번호 (render.js의 색과 짝)
export const FL = { WOOD: 10, TILE: 11, SCHOOL: 12, HOSP: 13, MART: 14, CONCRETE: 15, POLICE: 16, CARPET: 17 };

// ───────────── 아이템 만들기 ─────────────

export function makeItem(id, n = 1, R = Math.random) {
  const d = ITEMS[id];
  const it = { id, n };
  if (d.cat === 'melee') it.dur = d.dur;
  if (d.cat === 'gun') it.mag = Math.floor(R() * (d.mag + 1));
  return it;
}

function rarityWeights(opts) {
  const w = RARITY_WEIGHT.slice();
  const bonus = (opts.day || 1) * 0.3 + ((opts.danger || 1) - 1) * 2.5;
  w[1] += bonus * 0.8;
  w[2] += bonus;
  w[3] += bonus * 0.3;
  if (opts.luck) { w[2] *= 1.7; w[3] *= 2.4; }
  return w;
}

function stackCount(R, d) {
  if (!d.stack) return 1;
  switch (d.cat) {
    case 'ammo': return d.stack > 30 ? R.int(3, 8) : R.int(1, 4);
    case 'mat': return R.chance(0.3) ? 2 : 1;
    case 'food': return R.chance(0.1) ? 2 : 1;
    case 'med': return 1;
    case 'throw': return R.chance(0.15) ? 2 : 1;
    default: return 1;
  }
}

export function rollLoot(R, kind, placeType, opts) {
  const C = CONTAINERS[kind];
  const P = PLACES[placeType];
  const out = [];
  // 대부분 비어 있고, 들어 있어도 보통 1개 (가끔 2개)
  let n = 0;
  if (R.chance(C.fill)) { n = C.n[0]; while (n < C.n[1] && R.chance(0.22)) n++; }
  const rw = rarityWeights(opts);
  for (let i = 0; i < n; i++) {
    const cw = {};
    for (const c in C.loot) cw[c] = C.loot[c] * ((P.bias && P.bias[c]) || 1);
    const cat = R.weighted(cw);
    if (!cat) continue;
    const iw = {};
    for (const id in ITEMS) {
      const d = ITEMS[id];
      if (d.cat !== cat || d.craftOnly) continue;
      iw[id] = rw[d.r] * ((d.bias && d.bias[placeType]) || 1);
    }
    const id = R.weighted(iw);
    if (!id) continue;
    const d = ITEMS[id];
    const same = d.stack && out.find((x) => x.id === id);
    if (same) same.n = Math.min(d.stack, same.n + stackCount(R, d));
    else out.push(makeItem(id, stackCount(R, d), R));
  }
  return out;
}

// ───────────── 지도 ─────────────

export function generate(type, seed, opts = {}) {
  const P = PLACES[type];
  const R = rng(seed);
  const [W, H] = P.size;
  const N = W * H;
  const m = {
    type, seed, W, H, opts,
    tile: new Uint8Array(N), floor: new Uint8Array(N),
    solid: new Uint8Array(N), opaque: new Uint8Array(N),
    cont: new Int16Array(N).fill(-1), exit: new Uint8Array(N),
    seen: new Uint8Array(N), reserved: new Uint8Array(N),
    conts: [], decor: [], buildings: [], zombieSpawns: [], start: null
  };
  const idx = (x, y) => y * W + x;
  m.idx = idx;
  for (let i = 0; i < N; i++) m.floor[i] = R.int(0, 3);

  // 가장자리 나무
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) setTile(m, x, y, T.TREE);
  }

  // 길
  const big = type === 'mart' || type === 'school' || type === 'hospital';
  const roads = [];
  let roadY;
  if (big) roadY = R.chance(0.5) ? 5 : H - 9;
  else roadY = Math.floor(H / 2) - 1 + R.int(-4, 4);
  hRoad(m, roadY);
  roads.push({ dir: 'h', at: roadY });
  if (!big && R.chance(type === 'gas' ? 0.35 : 0.65)) {
    const rx = Math.floor(W / 2) - 1 + R.int(-8, 8);
    vRoad(m, rx);
    roads.push({ dir: 'v', at: rx });
  }

  // 건물
  const plans = buildingPlans(type, R);
  for (const plan of plans) {
    const rect = findSpot(m, R, plan);
    if (!rect) continue;
    makeBuilding(m, R, rect, plan, roadY);
  }

  // 길가 소품: 버려진 차, 쓰레기통, 나무
  const carCount = type === 'gas' || type === 'police' ? R.int(5, 8) : R.int(3, 6);
  for (let i = 0; i < carCount * 6 && m.conts.filter((c) => c.kind === 'car').length < carCount; i++) {
    const vertical = roads.length > 1 && R.chance(0.4);
    let x, y, w, h;
    if (vertical) { x = roads[1].at + R.int(0, 2); y = R.int(3, H - 5); w = 1; h = 2; }
    else { x = R.int(4, W - 6); y = roadY + R.int(0, 2); w = 2; h = 1; }
    if (clearAround(m, x, y, w, h, 1, [T.ROAD, T.LOT, T.WALK, T.GRASS])) addCont(m, R, 'car', x, y, w, h, opts);
  }
  // 주차장 (경찰서, 마트, 주유소)
  if (type === 'police' || type === 'mart' || type === 'gas') {
    for (let i = 0; i < 40; i++) {
      const x = R.int(3, W - 5), y = R.int(3, H - 4);
      if (m.tile[idx(x, y)] === T.LOT && clearAround(m, x, y, 2, 1, 1, [T.LOT, T.GRASS, T.WALK, T.ROAD])) {
        if (R.chance(0.6)) addCont(m, R, 'car', x, y, 2, 1, opts);
      }
    }
  }
  if (type === 'gas') {
    for (let i = 0; i < 30; i++) {
      const x = R.int(4, W - 5), y = R.int(4, H - 5);
      if (m.tile[idx(x, y)] === T.LOT && clearAround(m, x, y, 1, 1, 1, [T.LOT])) addDecor(m, 'pump', x, y, 1, 1);
    }
  }
  for (let i = 0; i < 40; i++) {
    const x = R.int(3, W - 4), y = R.pick([roadY - 1, roadY + 3]);
    if (m.tile[idx(x, y)] === T.WALK && clearAround(m, x, y, 1, 1, 1, [T.WALK, T.ROAD, T.GRASS, T.LOT])) {
      if (R.chance(0.3)) addCont(m, R, 'trash', x, y, 1, 1, opts);
    }
  }
  const trees = Math.floor(N / 90);
  for (let i = 0; i < trees * 3; i++) {
    const x = R.int(2, W - 3), y = R.int(2, H - 3);
    if (m.tile[idx(x, y)] === T.GRASS && clearAround(m, x, y, 1, 1, 1, [T.GRASS])) setTile(m, x, y, T.TREE);
  }

  // 시작 위치: 왼쪽 길 끝
  m.start = { x: 2.6, y: roadY + 1.5 };

  // 길이 막힌 상자 정리 (안전장치)
  const reach = reachable(m, Math.floor(m.start.x), Math.floor(m.start.y));
  m.conts.forEach((c) => {
    let ok = false;
    for (let y = c.y - 1; y <= c.y + c.h && !ok; y++) for (let x = c.x - 1; x <= c.x + c.w && !ok; x++) {
      if (x >= 0 && y >= 0 && x < W && y < H && reach[idx(x, y)]) ok = true;
    }
    if (!ok) c.dead = true;
  });

  // 좀비
  const dangerMul = [0.75, 1, 1.35][(opts.danger || 1) - 1];
  const day = opts.day || 1;
  const zc = Math.round(R.int(P.zombies[0], P.zombies[1]) * dangerMul + Math.min(day, 30) * 0.45);
  let tries = 0;
  while (m.zombieSpawns.length < zc && tries++ < 4000) {
    const x = R.int(2, W - 3), y = R.int(2, H - 3);
    const i = idx(x, y);
    if (!reach[i] || m.solid[i]) continue;
    const inside = m.tile[i] === T.FLOOR;
    if (!inside && R.chance(0.6)) continue;
    if (Math.hypot(x - m.start.x, y - m.start.y) < 13) continue;
    m.zombieSpawns.push({
      x: x + 0.5, y: y + 0.5,
      hp: Math.min(100, 38 + day * 2.5),
      speed: 1.8 + Math.min(day * 0.04, 0.9) + R.range(-0.25, 0.3),
      look: R.int(0, 5), face: R.range(0, Math.PI * 2)
    });
  }
  delete m.reserved;
  return m;
}

function setTile(m, x, y, t) {
  const i = m.idx(x, y);
  m.tile[i] = t;
  m.solid[i] = t === T.WALL || t === T.TREE ? 1 : 0;
  m.opaque[i] = t === T.WALL || t === T.TREE ? 1 : 0;
}

function hRoad(m, y) {
  for (let x = 0; x < m.W; x++) {
    for (let k = 0; k < 3; k++) setTile(m, x, y + k, T.ROAD);
    if (m.tile[m.idx(x, y - 1)] !== T.ROAD) setTile(m, x, y - 1, T.WALK);
    if (m.tile[m.idx(x, y + 3)] !== T.ROAD) setTile(m, x, y + 3, T.WALK);
  }
  for (let k = -1; k < 4; k++) {
    for (const x of [0, 1]) m.exit[m.idx(x, y + k)] = 1;
    for (const x of [m.W - 1, m.W - 2]) m.exit[m.idx(x, y + k)] = 1;
  }
}

function vRoad(m, x) {
  for (let y = 0; y < m.H; y++) {
    for (let k = 0; k < 3; k++) setTile(m, x + k, y, T.ROAD);
    if (m.tile[m.idx(x - 1, y)] !== T.ROAD) setTile(m, x - 1, y, T.WALK);
    if (m.tile[m.idx(x + 3, y)] !== T.ROAD) setTile(m, x + 3, y, T.WALK);
  }
  for (let k = -1; k < 4; k++) {
    for (const y of [0, 1]) m.exit[m.idx(x + k, y)] = 1;
    for (const y of [m.H - 1, m.H - 2]) m.exit[m.idx(x + k, y)] = 1;
  }
}

function clearAround(m, x, y, w, h, margin, allowed) {
  for (let yy = y - margin; yy < y + h + margin; yy++) for (let xx = x - margin; xx < x + w + margin; xx++) {
    if (xx < 0 || yy < 0 || xx >= m.W || yy >= m.H) return false;
    const i = m.idx(xx, yy);
    if (m.solid[i] || m.cont[i] >= 0 || m.exit[i]) return false;
    const inner = xx >= x && xx < x + w && yy >= y && yy < y + h;
    if (inner && allowed.indexOf(m.tile[i]) < 0) return false;
    if (m.tile[i] === T.DOOR || m.tile[i] === T.WALL || m.tile[i] === T.FLOOR) return false;
  }
  return true;
}

function addCont(m, R, kind, x, y, w, h, opts) {
  const c = { kind, x, y, w, h, items: kind === 'pile' ? [] : rollLoot(R, kind, m.type, m.opts), searched: false };
  const id = m.conts.length;
  m.conts.push(c);
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
    const i = m.idx(xx, yy);
    m.cont[i] = id;
    m.solid[i] = 1;
    if (CONTAINERS[kind].tall) m.opaque[i] = 1;
  }
  return c;
}

function addDecor(m, kind, x, y, w, h) {
  m.decor.push({ kind, x, y, w, h });
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) m.solid[m.idx(xx, yy)] = 1;
}

// 건물이 들어갈 빈자리 찾기 (풀밭에만, 큰 것부터 줄여 가며)
function findSpot(m, R, plan) {
  for (let shrink = 0; shrink < 12; shrink++) {
    const w = Math.max(plan.min[0], plan.w - shrink * 2);
    const h = Math.max(plan.min[1], plan.h - shrink);
    for (let t = 0; t < 120; t++) {
      const x = R.int(3, m.W - w - 3), y = R.int(3, m.H - h - 3);
      if (x < 3 || y < 3) continue;
      if (fits(m, x, y, w, h)) return { x, y, w, h };
    }
  }
  return null;
}

function fits(m, x, y, w, h) {
  for (let yy = y - 2; yy < y + h + 2; yy++) for (let xx = x - 2; xx < x + w + 2; xx++) {
    if (xx < 2 || yy < 2 || xx >= m.W - 2 || yy >= m.H - 2) return false;
    const t = m.tile[m.idx(xx, yy)];
    const edge = xx < x || yy < y || xx >= x + w || yy >= y + h;
    if (edge ? (t !== T.GRASS && t !== T.WALK && t !== T.LOT) : t !== T.GRASS) return false;
  }
  return true;
}

// 장소 종류별 건물 계획
function buildingPlans(type, R) {
  const house = () => ({ kind: 'house', layout: 'bsp', w: R.int(10, 14), h: R.int(8, 11), min: [9, 8], floor: R.pick([FL.WOOD, FL.WOOD, FL.CARPET, FL.TILE]) });
  const shed = () => ({ kind: 'shed', layout: 'hall', w: R.int(6, 8), h: R.int(5, 7), min: [6, 5], floor: FL.CONCRETE });
  switch (type) {
    case 'village': {
      const n = R.int(6, 8);
      const arr = [];
      for (let i = 0; i < n; i++) arr.push(R.chance(0.15) ? shed() : house());
      return arr;
    }
    case 'mart':
      return [{ kind: 'mart', layout: 'hall', w: 38, h: 26, min: [26, 18], floor: FL.MART, lot: true }, house(), shed()];
    case 'school':
      return [{ kind: 'school', layout: 'corridor', w: 50, h: 23, min: [36, 19], floor: FL.SCHOOL }, shed(), shed()];
    case 'hospital':
      return [{ kind: 'hospital', layout: 'corridor', w: 46, h: 23, min: [34, 19], floor: FL.HOSP }, house(), shed()];
    case 'police':
      return [{ kind: 'police', layout: 'bsp', w: 28, h: 18, min: [22, 14], floor: FL.POLICE, lot: true }, house(), house(), shed()];
    case 'gas':
      return [{ kind: 'gas', layout: 'hall', w: 12, h: 9, min: [10, 8], floor: FL.TILE, lot: true }, house(), shed(), house()];
  }
  return [house()];
}

function makeBuilding(m, R, r, plan, roadY) {
  const { x, y, w, h } = r;
  // 주차장/앞마당
  if (plan.lot) {
    for (let yy = y - 4; yy < y + h + 4; yy++) for (let xx = x - 5; xx < x + w + 5; xx++) {
      if (xx < 2 || yy < 2 || xx >= m.W - 2 || yy >= m.H - 2) continue;
      if (m.tile[m.idx(xx, yy)] === T.GRASS) setTile(m, xx, yy, T.LOT);
    }
  }
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
    const edge = xx === x || yy === y || xx === x + w - 1 || yy === y + h - 1;
    setTile(m, xx, yy, edge ? T.WALL : T.FLOOR);
    if (!edge) m.floor[m.idx(xx, yy)] = plan.floor;
  }
  const inner = { x: x + 1, y: y + 1, w: w - 2, h: h - 2 };
  const doors = [];
  let rooms = [];
  let corridor = null;
  if (plan.layout === 'bsp') {
    bsp(m, R, inner, doors, 4, rooms, 0, plan.kind === 'police' ? 3 : 2);
  } else if (plan.layout === 'corridor') {
    const res = corridorLayout(m, R, inner, doors);
    rooms = res.rooms; corridor = res.corridor;
  } else {
    rooms = hallLayout(m, R, inner, doors, plan, y + h / 2 > roadY + 1.5);
  }

  // 바깥 문: 길 쪽 벽
  const facingTop = y + h / 2 > roadY + 1.5;
  const wy = facingTop ? y : y + h - 1;
  const inY = facingTop ? y + 1 : y + h - 2;
  const outY = facingTop ? y - 1 : y + h;
  const nDoors = plan.kind === 'house' || plan.kind === 'shed' ? 1 : 2;
  const cand = [];
  for (let xx = x + 2; xx < x + w - 2; xx++) {
    if (m.tile[m.idx(xx, inY)] === T.FLOOR && !m.solid[m.idx(xx, outY)]) cand.push(xx);
  }
  R.shuffle(cand);
  const wide = plan.kind === 'mart' || plan.kind === 'school' || plan.kind === 'hospital';
  let made = 0;
  for (const dx of cand) {
    if (made >= nDoors) break;
    if (doors.some((d) => Math.abs(d.x - dx) < 4 && d.y === wy)) continue;
    openDoor(m, dx, wy, doors);
    if (wide && m.tile[m.idx(dx + 1, inY)] === T.FLOOR && !m.solid[m.idx(dx + 1, outY)]) openDoor(m, dx + 1, wy, doors);
    made++;
  }
  // 복도 양 끝 문
  if (corridor) {
    const cy = corridor.y + 1;
    openDoor(m, x, cy, doors);
    openDoor(m, x + w - 1, cy, doors);
  }
  // 문 앞뒤 칸은 비워 둔다
  for (const d of doors) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = d.x + dx, yy = d.y + dy;
      if (xx >= 0 && yy >= 0 && xx < m.W && yy < m.H) m.reserved[m.idx(xx, yy)] = 1;
    }
  }

  // 방 용도
  assignPurposes(R, plan.kind, rooms);
  if (corridor) corridor.purpose = plan.kind === 'school' ? 'schoolcorr' : 'hospcorr';
  const all = corridor ? rooms.concat([corridor]) : rooms;
  for (const room of all) furnish(m, R, room, plan);
  m.buildings.push({ x, y, w, h, kind: plan.kind });
}

function openDoor(m, x, y, doors) {
  setTile(m, x, y, T.DOOR);
  doors.push({ x, y });
}

function bsp(m, R, room, doors, minW, out, depth, maxDepth) {
  const canV = room.w >= minW * 2 + 1;
  const canH = room.h >= minW * 2 + 1;
  if ((!canV && !canH) || depth >= maxDepth || (depth > 0 && room.w * room.h < 40 && R.chance(0.5))) { out.push(room); return; }
  const vertical = canV && (!canH || room.w > room.h || (room.w === room.h && R.chance(0.5)));
  for (let t = 0; t < 12; t++) {
    if (vertical) {
      const sx = R.int(room.x + minW, room.x + room.w - 1 - minW);
      if (isDoor(m, sx, room.y - 1) || isDoor(m, sx, room.y + room.h)) continue;
      for (let yy = room.y; yy < room.y + room.h; yy++) setTile(m, sx, yy, T.WALL);
      openDoor(m, sx, R.int(room.y, room.y + room.h - 1), doors);
      bsp(m, R, { x: room.x, y: room.y, w: sx - room.x, h: room.h }, doors, minW, out, depth + 1, maxDepth);
      bsp(m, R, { x: sx + 1, y: room.y, w: room.x + room.w - sx - 1, h: room.h }, doors, minW, out, depth + 1, maxDepth);
      return;
    } else {
      const sy = R.int(room.y + minW, room.y + room.h - 1 - minW);
      if (isDoor(m, room.x - 1, sy) || isDoor(m, room.x + room.w, sy)) continue;
      for (let xx = room.x; xx < room.x + room.w; xx++) setTile(m, xx, sy, T.WALL);
      openDoor(m, R.int(room.x, room.x + room.w - 1), sy, doors);
      bsp(m, R, { x: room.x, y: room.y, w: room.w, h: sy - room.y }, doors, minW, out, depth + 1, maxDepth);
      bsp(m, R, { x: room.x, y: sy + 1, w: room.w, h: room.y + room.h - sy - 1 }, doors, minW, out, depth + 1, maxDepth);
      return;
    }
  }
  out.push(room);
}

function isDoor(m, x, y) {
  return x >= 0 && y >= 0 && x < m.W && y < m.H && m.tile[m.idx(x, y)] === T.DOOR;
}

function corridorLayout(m, R, r, doors) {
  const rooms = [];
  const cy = r.y + Math.floor((r.h - 3) / 2);
  const corridor = { x: r.x, y: cy, w: r.w, h: 3 };
  for (let xx = r.x; xx < r.x + r.w; xx++) { setTile(m, xx, cy - 1, T.WALL); setTile(m, xx, cy + 3, T.WALL); }
  const sides = [{ y: r.y, h: cy - 1 - r.y, doorY: cy - 1 }, { y: cy + 4, h: r.y + r.h - (cy + 4), doorY: cy + 3 }];
  for (const s of sides) {
    if (s.h < 3) continue;
    let xx = r.x;
    while (xx < r.x + r.w) {
      let rw = R.int(6, 10);
      if (r.x + r.w - (xx + rw) < 6) rw = r.x + r.w - xx;
      const room = { x: xx, y: s.y, w: rw, h: s.h };
      rooms.push(room);
      openDoor(m, R.int(xx + 1, xx + rw - 2), s.doorY, doors);
      const wx = xx + rw;
      if (wx < r.x + r.w) for (let yy = s.y; yy < s.y + s.h; yy++) setTile(m, wx, yy, T.WALL);
      xx = wx + 1;
    }
  }
  return { rooms, corridor };
}

function hallLayout(m, R, r, doors, plan, roadAbove) {
  if (r.h >= 14 && plan.kind === 'mart') {
    // 창고는 길 반대쪽에, 둘로 나눈다
    const sy = roadAbove ? r.y + r.h - 6 : r.y + 5;
    const sTop = roadAbove ? sy + 1 : r.y;
    const sH = roadAbove ? r.y + r.h - sy - 1 : sy - r.y;
    for (let xx = r.x; xx < r.x + r.w; xx++) setTile(m, xx, sy, T.WALL);
    const sx = r.x + Math.floor(r.w / 2);
    for (let yy = sTop; yy < sTop + sH; yy++) setTile(m, sx, yy, T.WALL);
    openDoor(m, R.int(r.x + 2, sx - 2), sy, doors);
    openDoor(m, R.int(sx + 2, r.x + r.w - 3), sy, doors);
    const hallY = roadAbove ? r.y : sy + 1;
    return [{ x: r.x, y: hallY, w: r.w, h: r.h - sH - 1, main: true },
      { x: r.x, y: sTop, w: sx - r.x, h: sH },
      { x: sx + 1, y: sTop, w: r.x + r.w - sx - 1, h: sH }];
  }
  return [{ x: r.x, y: r.y, w: r.w, h: r.h, main: true }];
}

function assignPurposes(R, kind, rooms) {
  const bySize = rooms.slice().sort((a, b) => b.w * b.h - a.w * a.h);
  const set = (list, fill) => {
    const order = R.shuffle(rooms.slice());
    order.forEach((room, i) => { room.purpose = list[i] || fill(); });
  };
  switch (kind) {
    case 'house':
      set(['kitchen', 'bedroom', 'bath', 'bedroom', 'storage'], () => R.pick(['bedroom', 'living', 'storage']));
      bySize[0].purpose = bySize.length > 1 ? 'living' : 'onehouse';
      if (!rooms.some((r) => r.purpose === 'kitchen') && rooms.length > 1) bySize[1].purpose = 'kitchen';
      break;
    case 'shed': rooms.forEach((r) => { r.purpose = 'storage'; }); break;
    case 'mart': rooms.forEach((r) => { r.purpose = r.main ? 'marthall' : 'martstore'; }); break;
    case 'gas': rooms.forEach((r) => { r.purpose = 'gasshop'; }); break;
    case 'school': set(['nurse', 'cafeteria', 'staff', 'storage'], () => 'classroom'); break;
    case 'hospital': set(['pharmacy', 'office', 'storage', 'pharmacy'], () => 'ward'); break;
    case 'police': set(['armory', 'lockerroom', 'break', 'cell'], () => 'office'); break;
    default: rooms.forEach((r) => { r.purpose = 'storage'; });
  }
}

// ───────────── 가구 배치 ─────────────

const FURNISH = {
  onehouse: { wall: [['fridge', 1], ['wardrobe', 1], ['cabinet', 1]], mid: [['bed', 1]] },
  living: { wall: [['cabinet', [0, 2]], ['desk', [0, 1]]], mid: [['sofa', 1], ['table', [0, 1]]] },
  kitchen: { wall: [['fridge', 1], ['cabinet', [1, 2]]], mid: [['table', 1]] },
  bedroom: { wall: [['wardrobe', 1], ['desk', [0, 1]]], mid: [['bed', 1]] },
  bath: { wall: [['medcab', 1], ['cabinet', [0, 1]]], mid: [] },
  storage: { wall: [['toolbox', [1, 2]], ['cabinet', [1, 2]]], mid: [] },
  martstore: { wall: [['shelf3', [1, 3]], ['cabinet', [1, 2]], ['toolbox', [0, 1]]], mid: [] },
  gasshop: { wall: [['shelf3', [1, 2]], ['fridge', [1, 2]], ['counter', 1]], mid: [['shelfrow', 1]] },
  classroom: { wall: [['desk2', 1], ['cabinet', [0, 1]], ['locker', [0, 2]]], mid: [['desks', 1]] },
  nurse: { wall: [['medcab', [2, 3]], ['desk', 1]], mid: [['bed', [1, 2]]] },
  cafeteria: { wall: [['fridge', [2, 3]], ['cabinet', [1, 2]]], mid: [['table', [2, 4]]] },
  staff: { wall: [['desk2', [2, 3]], ['cabinet', [1, 2]], ['locker', [0, 1]]], mid: [] },
  ward: { wall: [['medcab', [0, 1]], ['cabinet', [0, 1]]], mid: [['bed', [2, 3]]] },
  pharmacy: { wall: [['medcab', [3, 4]], ['counter', 1]], mid: [] },
  office: { wall: [['desk2', [1, 2]], ['cabinet', [1, 2]]], mid: [['table', [0, 1]]] },
  armory: { wall: [['gunlocker', [2, 3]], ['locker', [0, 1]]], mid: [] },
  lockerroom: { wall: [['locker', [3, 5]], ['wardrobe', [0, 1]]], mid: [] },
  break: { wall: [['fridge', 1], ['cabinet', 1]], mid: [['table', 1], ['sofa', [0, 1]]] },
  cell: { wall: [['desk', [0, 1]]], mid: [['bed', [1, 2]]] },
  schoolcorr: { wall: [['locker', [8, 14]]], mid: [] },
  hospcorr: { wall: [['cabinet', [2, 4]], ['medcab', [1, 2]]], mid: [] },
  marthall: { wall: [['fridge', [3, 5]], ['counter', [2, 3]]], mid: [['shelfrows', 1]] }
};

// 상자 모양 (가로, 세로) — 'shelf3'처럼 크기가 다른 것
const SHAPE = { shelf3: ['shelf', 3, 1], desk2: ['desk', 2, 1] };

function furnish(m, R, room, plan) {
  const F = FURNISH[room.purpose];
  if (!F) return;
  const opts = plan.opts || {};
  const count = (c) => Array.isArray(c) ? R.int(c[0], c[1]) : c;
  // 가운데 가구 먼저 (넓은 자리가 필요)
  for (const [kind, c] of F.mid) {
    const n = count(c);
    for (let i = 0; i < n; i++) placeMid(m, R, room, kind);
  }
  for (const [k, c] of F.wall) {
    const n = count(c);
    const [kind, w, h] = SHAPE[k] || [k, 1, 1];
    for (let i = 0; i < n; i++) placeWall(m, R, room, kind, w, h, opts);
  }
}

function freeTile(m, x, y) {
  const i = m.idx(x, y);
  return m.tile[i] === T.FLOOR && !m.solid[i] && !m.reserved[i];
}

// 방 안 빈칸이 모두 이어져 있는지
function roomConnected(m, room) {
  let start = -1, total = 0;
  for (let y = room.y; y < room.y + room.h; y++) for (let x = room.x; x < room.x + room.w; x++) {
    const i = m.idx(x, y);
    if (m.tile[i] === T.FLOOR && !m.solid[i]) { total++; if (start < 0) start = i; }
  }
  if (start < 0) return false;
  const seen = new Set([start]);
  const q = [start];
  while (q.length) {
    const i = q.pop();
    const x = i % m.W, y = (i / m.W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy;
      if (xx < room.x || yy < room.y || xx >= room.x + room.w || yy >= room.y + room.h) continue;
      const j = m.idx(xx, yy);
      if (seen.has(j) || m.tile[j] !== T.FLOOR || m.solid[j]) continue;
      seen.add(j); q.push(j);
    }
  }
  return seen.size === total;
}

function canPut(m, x, y, w, h) {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
    if (xx < 0 || yy < 0 || xx >= m.W || yy >= m.H || !freeTile(m, xx, yy)) return false;
  }
  return true;
}

function markSolid(m, x, y, w, h, v) {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) m.solid[m.idx(xx, yy)] = v;
}

function placeWall(m, R, room, kind, w, h, opts) {
  for (let t = 0; t < 30; t++) {
    const side = R.int(0, 3);
    let x, y, ww = w, hh = h;
    if (side === 1 || side === 3) { ww = h; hh = w; } // 좌우 벽이면 세로로
    if (side === 0) { x = R.int(room.x, room.x + room.w - ww); y = room.y; }
    else if (side === 2) { x = R.int(room.x, room.x + room.w - ww); y = room.y + room.h - hh; }
    else if (side === 1) { x = room.x + room.w - ww; y = R.int(room.y, room.y + room.h - hh); }
    else { x = room.x; y = R.int(room.y, room.y + room.h - hh); }
    if (!canPut(m, x, y, ww, hh)) continue;
    markSolid(m, x, y, ww, hh, 1);
    const ok = roomConnected(m, room);
    markSolid(m, x, y, ww, hh, 0);
    if (!ok) continue;
    addCont(m, R, kind, x, y, ww, hh, { day: opts.day, danger: opts.danger, luck: opts.luck });
    return true;
  }
  return false;
}

function tryDecor(m, room, kind, x, y, w, h) {
  if (x < room.x + 1 || y < room.y + 1 || x + w > room.x + room.w - 1 || y + h > room.y + room.h - 1) return false;
  if (!canPut(m, x, y, w, h)) return false;
  markSolid(m, x, y, w, h, 1);
  if (!roomConnected(m, room)) { markSolid(m, x, y, w, h, 0); return false; }
  m.decor.push({ kind, x, y, w, h });
  return true;
}

function placeMid(m, R, room, kind) {
  if (kind === 'desks') {
    // 학생 책상 줄
    for (let y = room.y + 2; y < room.y + room.h - 1; y += 2) {
      for (let x = room.x + 1; x < room.x + room.w - 1; x += 2) {
        if (R.chance(0.85)) tryDecor(m, room, 'sdesk', x, y, 1, 1);
      }
    }
    return;
  }
  if (kind === 'shelfrows' || kind === 'shelfrow') {
    // 마트 진열대 줄: 3칸짜리 진열대(상자)를 띄엄띄엄
    const rows = [];
    for (let y = room.y + 3; y < room.y + room.h - 2; y += 3) rows.push(y);
    if (kind === 'shelfrow') rows.splice(1);
    for (const y of rows) {
      for (let x = room.x + 3; x + 3 < room.x + room.w - 2; x += 4) {
        if (!canPut(m, x, y, 3, 1)) continue;
        markSolid(m, x, y, 3, 1, 1);
        const ok = roomConnected(m, room);
        markSolid(m, x, y, 3, 1, 0);
        if (ok) addCont(m, R, 'shelf', x, y, 3, 1, room.opts || {});
      }
    }
    return;
  }
  const S = { bed: [1, 2], sofa: [2, 1], table: [2, 1] }[kind] || [1, 1];
  for (let t = 0; t < 25; t++) {
    let [w, h] = S;
    if (R.chance(0.5)) [w, h] = [h, w];
    const x = R.int(room.x + 1, room.x + room.w - 1 - w);
    const y = R.int(room.y + 1, room.y + room.h - 1 - h);
    if (tryDecor(m, room, kind, x, y, w, h)) return;
  }
}

// 시작점에서 걸어서 갈 수 있는 칸
export function reachable(m, sx, sy) {
  const out = new Uint8Array(m.W * m.H);
  const q = [m.idx(sx, sy)];
  out[q[0]] = 1;
  while (q.length) {
    const i = q.pop();
    const x = i % m.W, y = (i / m.W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= m.W || yy >= m.H) continue;
      const j = m.idx(xx, yy);
      if (out[j] || m.solid[j]) continue;
      out[j] = 1; q.push(j);
    }
  }
  return out;
}
