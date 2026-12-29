// 루의 달그림자 성: 성 지도 읽기 (노드에서도 돌아감)
// 성 전체가 칸 하나의 좌표계: 방 하나 = 칸 묶음(가로 CW × 세로 CH 타일). 방 밖은 VOID(벽).
// 방 글자: rooms.js 맨 위 설명.
export const CW = 20, CH = 12;
export const TL = { AIR: 0, SOLID: 1, ONE: 2, SPIKE: 3, WATER: 4, CRACK: 5, BREAK: 6, ICE: 7, CURTAIN: 8, SLICK: 9, DOOR: 10, GATE: 11, BDOOR: 12, VOID: 13 };
const CHAR = { '.': 0, '#': 1, '=': 2, '^': 3, '~': 4, '%': 5, '+': 6, 'I': 7, '|': 8, 'Z': 9, 'D': 10, 'G': 11, 'b': 12 };
// 물건 글자
export const ENT = { S: 'lantern', h: 'heart', m: 'mana', c: 'chest', k: 'key', F: 'friend', X: 'boss', P: 'start', w: 'lever', T: 'sign', N: 'npc', '1': 'foe', '2': 'foe', '3': 'foe', '4': 'foe', '5': 'foe' };
// 물건 글자 아래 칸이 무엇인지: 위가 물이거나 양옆이 물이면 물
export function buildWorld(ROOMS) {
  let mx = 0, my = 0;
  for (const r of ROOMS) { mx = Math.max(mx, r.cx + r.cw); my = Math.max(my, r.cy + r.ch); }
  const W = mx * CW, H = my * CH;
  const grid = new Uint8Array(W * H).fill(TL.VOID);
  const roomOf = new Int16Array(mx * my).fill(-1);
  const rooms = [], ents = [], errors = [];
  ROOMS.forEach((def, ri) => {
    const r = { ...def, i: ri, x0: def.cx * CW, y0: def.cy * CH, w: def.cw * CW, h: def.ch * CH, ents: [] };
    rooms.push(r);
    if (def.map.length !== r.h) errors.push(`${def.id}: 줄 수 ${def.map.length} ≠ ${r.h}`);
    for (let cy = 0; cy < def.ch; cy++) for (let cx = 0; cx < def.cw; cx++) {
      const k = (def.cy + cy) * mx + def.cx + cx;
      if (roomOf[k] >= 0) errors.push(`${def.id}: 칸 (${def.cx + cx},${def.cy + cy})이 ${rooms[roomOf[k]].id}와 겹침`);
      roomOf[k] = ri;
    }
    const counts = {};
    def.map.forEach((row, y) => {
      if (row.length !== r.w) errors.push(`${def.id}: ${y}번 줄 길이 ${row.length} ≠ ${r.w}`);
      for (let x = 0; x < r.w; x++) {
        const ch = row[x] || '#';
        const gx = r.x0 + x, gy = r.y0 + y;
        if (ch in CHAR) { grid[gy * W + gx] = CHAR[ch]; continue; }
        const t = ENT[ch];
        if (!t) { errors.push(`${def.id}: 모르는 글자 '${ch}' (${x},${y})`); grid[gy * W + gx] = 0; continue; }
        const up = (def.map[y - 1] || '')[x], lf = row[x - 1], rt = row[x + 1];
        grid[gy * W + gx] = (up === '~' || (lf === '~' && rt === '~')) ? TL.WATER : TL.AIR;
        const n = counts[t] = (counts[t] || 0) + 1;
        const e = { id: `${def.id}:${t}${n}`, t, room: ri, x: gx, y: gy, ch, n };
        if (t === 'foe') e.kind = (def.foes || [])[+ch - 1] || 'slime';
        if (t === 'chest') e.item = (def.chest || [])[n - 1];
        if (t === 'key') e.key = def.key;
        if (t === 'friend') e.friend = def.friend;
        if (t === 'boss') e.boss = def.boss;
        if (t === 'sign') e.sign = Array.isArray(def.sign) ? def.sign[n - 1] : def.sign;
        if (t === 'npc') e.npc = (def.npcs || [])[n - 1];
        if ((t === 'chest' && !e.item) || (t === 'key' && !e.key) || (t === 'friend' && !e.friend) || (t === 'boss' && !e.boss)) errors.push(`${def.id}: ${t} 정보 없음`);
        ents.push(e); r.ents.push(e);
      }
    });
  });
  const world = { W, H, MX: mx, MY: my, grid, base: grid.slice(), roomOf, rooms, ents, errors, byId: {} };
  for (const r of rooms) world.byId[r.id] = r;
  // 방 경계 검사: 한쪽이 뚫려 있는데 맞은편이 벽이면 오류
  for (const r of rooms) {
    const chk = (x, y, nx, ny, side) => {
      const a = grid[y * W + x], b = nx >= 0 && ny >= 0 && nx < W && ny < H ? grid[ny * W + nx] : TL.VOID;
      if (side === '위' && r.sky && b === TL.VOID) return;
      if (isOpenEdge(a) && b === TL.VOID) errors.push(`${r.id}: ${side} 가장자리 (${x - r.x0},${y - r.y0})가 뚫렸는데 옆 방이 없음`);
      else if (isOpenEdge(a) && isWallish(b)) errors.push(`${r.id}: ${side} 가장자리 (${x - r.x0},${y - r.y0})가 뚫렸는데 옆 방은 막힘`);
    };
    for (let x = r.x0; x < r.x0 + r.w; x++) { chk(x, r.y0, x, r.y0 - 1, '위'); chk(x, r.y0 + r.h - 1, x, r.y0 + r.h, '아래'); }
    for (let y = r.y0; y < r.y0 + r.h; y++) { chk(r.x0, y, r.x0 - 1, y, '왼쪽'); chk(r.x0 + r.w - 1, y, r.x0 + r.w, y, '오른쪽'); }
  }
  return world;
}
function isOpenEdge(t) { return !isWallish(t); }
function isWallish(t) { return t === TL.SOLID || t === TL.SLICK || t === TL.VOID; }

export function tileAt(w, x, y) { return x < 0 || y < 0 || x >= w.W || y >= w.H ? TL.VOID : w.grid[y * w.W + x]; }
export function setTile(w, x, y, t) { if (x >= 0 && y >= 0 && x < w.W && y < w.H) w.grid[y * w.W + x] = t; }
export function roomAt(w, tx, ty) {
  const cx = Math.floor(tx / CW), cy = Math.floor(ty / CH);
  if (cx < 0 || cy < 0 || cx >= w.MX || cy >= w.MY) return null;
  const i = w.roomOf[cy * w.MX + cx];
  return i < 0 ? null : w.rooms[i];
}
// 같은 방 안에서 이어진 같은 종류 칸 모두 (얼음 녹이기, 문 열기)
export function flood(w, x, y, t, max = 40) {
  const r = roomAt(w, x, y), out = [], seen = new Set(), st = [[x, y]];
  while (st.length && out.length < max) {
    const [a, b] = st.pop(), k = b * w.W + a;
    if (seen.has(k) || tileAt(w, a, b) !== t || roomAt(w, a, b) !== r) continue;
    seen.add(k); out.push([a, b]);
    st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
  }
  return out;
}
