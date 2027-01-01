// 케모미미 별빛 달리기: 조각 읽기와 길 만들기 (끝없이 달리기·에피소드). 노드에서도 돌아감.
import { CHUNKS, GATE, START, FINISH, POWER_TABLE } from './chunks.js';
import { CELL, ZONES, LOOP_SP, MAX_SP, EPISODES, rng } from './data.js';

export const ROWS = 8;
export const ACT = 640;   // 날아오는 것이 움직이기 시작하는 거리 (플레이어 앞 이만큼)
export const FLY = { b: 110, B: 230 };
const ITEM_CH = { '*': 'candy', '@': 'big', o: 'coin', O: 'coin5', g: 'gem', '+': 'pot', H: 'bigpot', '!': 'power', m: 'magnet', z: 'giant', d: 'dash', L: 'letter', '%': 'moon' };

// 조각 글자 → 물건 목록 (조각 시작 기준 px)
export function parseChunk(c) {
  const rows = c.rows.slice();
  const ground = rows.pop();
  const w = Math.max(ground.length, ...rows.map((r) => r.length));
  while (rows.length < ROWS) rows.unshift('');
  const at = (r, col) => { const line = rows[ROWS - 1 - r]; return col < line.length ? line[col] : '.'; };
  const floor = [];
  for (let col = 0; col < w; col++) floor.push(col < ground.length ? ground[col] === '#' : true);
  const haz = [], plats = [], items = [];
  for (let r = 0; r < ROWS; r++) {
    let run = -1;
    for (let col = 0; col <= w; col++) {
      const ch = col < w ? at(r, col) : '.';
      if (ch === '=') { if (run < 0) run = col; continue; }
      if (run >= 0) { plats.push({ x0: run * CELL, x1: col * CELL, top: (r + 1) * CELL }); run = -1; }
      if (col >= w) break;
      const cx = col * CELL, cy = r * CELL;
      if (ch === '^') haz.push({ k: 'spike', x0: cx + 6, y0: cy, x1: cx + 34, y1: cy + 28, col, r });
      else if (ch === 'W') haz.push({ k: 'block', x0: cx + 3, y0: cy + 2, x1: cx + 37, y1: cy + 38, col, r });
      else if (ch === 'V') { if (r === 0 || at(r - 1, col) !== 'V') haz.push({ k: 'ceil', x0: cx + 3, y0: cy + 2, x1: cx + 37, y1: 2000, col, r }); }
      else if (ch === 'b' || ch === 'B') haz.push({ k: 'fly', v: FLY[ch], fast: ch === 'B', x0: cx + 6, y0: cy + 9, x1: cx + 34, y1: cy + 31, col, r });
      else if (ITEM_CH[ch]) items.push({ k: ITEM_CH[ch], x: cx + 20, y: cy + 20 });
    }
  }
  haz.sort((a, b) => a.x0 - b.x0);
  plats.sort((a, b) => a.x0 - b.x0);
  items.sort((a, b) => a.x - b.x);
  return { id: c.id, z: c.z, lv: c.lv, w, len: w * CELL, floor, haz, plats, items };
}

export const PARSED = Object.fromEntries([...CHUNKS, GATE, START, FINISH].map((c) => [c.id, parseChunk(c)]));
export const zonePool = (z) => CHUNKS.filter((c) => c.z === z || c.z === -1).map((c) => PARSED[c.id]);

function pickPower(z, r) {
  const t = POWER_TABLE[z % POWER_TABLE.length];
  let s = 0; for (const k in t) s += t[k];
  let v = r() * s;
  for (const k in t) { v -= t[k]; if (v < 0) return k; }
  return 'magnet';
}

// 길: 조각을 이어 붙인 것. 물건은 월드 좌표로 복사해서 가짐
export class Course {
  constructor() {
    this.end = 0; this.pieces = [];
    this.gaps = []; this.plats = []; this.haz = []; this.items = [];
  }
  add(p, z, r, o = {}) {
    const x = this.end;
    this.n = (this.n || 0) + 1;
    // 조각 네 개마다 처음 칸에 물약 하나 (쉬어 가기 조각 빼고)
    if (p.z !== -1 && this.n % 4 === 0) this.items.push({ k: 'pot', x: x + 30, y: 30, z });
    this.pieces.push({ x, id: p.id, z, len: p.len, sp: o.sp });
    // 구덩이
    let col = 0;
    while (col < p.w) {
      if (!p.floor[col]) { const s = col; while (col < p.w && !p.floor[col]) col++; this.gaps.push([x + s * CELL, x + col * CELL]); }
      else col++;
    }
    for (const q of p.plats) this.plats.push({ x0: x + q.x0, x1: x + q.x1, top: q.top });
    for (const h of p.haz) this.haz.push(Object.assign({}, h, { x0: x + h.x0, x1: x + h.x1, cx0: x + h.x0, z }));
    for (const it of p.items) {
      let k = it.k;
      if (k === 'power') k = pickPower(z, r);
      if (k === 'moon' && !o.moon) k = 'big';
      if (k === 'letter' && o.noLetter) k = 'big';
      this.items.push({ k, x: x + it.x, y: it.y, z });
    }
    this.end += p.len;
    return x;
  }
  // 발밑에 땅이 있나 (구덩이에 완전히 들어가지 않았으면 있음)
  floor(x0, x1) {
    for (const g of this.gaps) { if (g[0] > x1) break; if (x0 >= g[0] && x1 <= g[1]) return false; }
    return true;
  }
  // 지나간 것 지우기
  trim(x) {
    const keep = (a, f) => { let i = 0; while (i < a.length && f(a[i]) < x) i++; if (i) a.splice(0, i); };
    keep(this.gaps, (g) => g[1]); keep(this.plats, (p) => p.x1);
    this.haz = this.haz.filter((h) => h.x1 >= x && !h.gone);
    this.items = this.items.filter((it) => it.x >= x - 60 && !it.got);
    while (this.pieces.length > 2 && this.pieces[1].x + this.pieces[1].len < x) this.pieces.shift();
  }
  pieceAt(x) { for (let i = this.pieces.length - 1; i >= 0; i--) if (this.pieces[i].x <= x) return this.pieces[i]; return this.pieces[0]; }
}

// 끝없이 달리기 길 만들기: 구역마다 길이를 채우면 문을 지나 다음 구역
export class EndlessGen {
  constructor(seed) {
    this.r = rng(seed); this.zi = 0; this.loop = 0; this.zStart = 0; this.recent = []; this.sinceRest = 0;
  }
  zone() { return this.zi; }
  speed(zi = this.zi, loop = this.loop) { return Math.min(MAX_SP, ZONES[zi].sp + loop * LOOP_SP); }
  fill(course, upTo) {
    while (course.end < upTo) {
      const z = ZONES[this.zi];
      const done = (course.end - this.zStart) / CELL;
      if (course.end === 0) { course.add(PARSED.start, this.zi, this.r, { sp: this.speed() }); continue; }
      if (done >= z.len) {
        // 다음 구역
        this.zi++; if (this.zi >= ZONES.length) { this.zi = 0; this.loop++; }
        this.zStart = course.end;
        course.add(PARSED.gate, this.zi, this.r, { sp: this.speed(), gate: true });
        course.pieces[course.pieces.length - 1].gate = true;
        continue;
      }
      const p = done / z.len;
      const maxLv = this.loop > 0 ? 3 : p < 0.3 ? 1 : p < 0.65 ? 2 : 3;
      const minLv = this.loop > 0 && p > 0.3 ? 2 : 1;
      let pool = zonePool(this.zi).filter((c) => c.lv <= maxLv && (c.z !== -1 || this.sinceRest >= 5));
      const hard = pool.filter((c) => c.lv >= minLv || c.z === -1);
      if (hard.length >= 4) pool = hard;
      const fresh = pool.filter((c) => !this.recent.includes(c.id));
      if (fresh.length) pool = fresh;
      // 쉬어 가기 조각은 잘 안 나오게, 구역 조각은 단계가 높을수록 나중에
      const wts = pool.map((c) => c.z === -1 ? (this.sinceRest >= 7 ? 6 : 0.6) : 1 + (c.lv === maxLv ? 0.6 : 0));
      let s = wts.reduce((a, b) => a + b, 0), v = this.r() * s, pick = pool[0];
      for (let i = 0; i < pool.length; i++) { v -= wts[i]; if (v < 0) { pick = pool[i]; break; } }
      course.add(pick, this.zi, this.r, { sp: this.speed() });
      this.sinceRest = pick.z === -1 ? 0 : this.sinceRest + 1;
      this.recent.push(pick.id); if (this.recent.length > 5) this.recent.shift();
    }
  }
}

// 에피소드 길 (처음에 다 만듦). 숨은 달별 3개가 꼭 들어가게
export function episodeCourse(n) {
  const ep = EPISODES[n], r = rng(ep.seed);
  const course = new Course();
  const pool = zonePool(ep.zone).filter((c) => c.lv <= ep.lv);
  const moonPool = zonePool(ep.zone).filter((c) => c.lv <= ep.lv + 1 && c.items.some((it) => it.k === 'moon'));
  const total = ep.len * CELL;
  // 어디에 달별 조각을 넣을지 먼저 정함
  const list = [];
  let len = PARSED.start.len, sinceRest = 0, recent = [];
  while (len < total) {
    let cand = pool.filter((c) => !recent.includes(c.id) && (c.z !== -1 || sinceRest >= 5));
    if (!cand.length) cand = pool;
    const c = cand[Math.floor(r() * cand.length)];
    list.push(c); len += c.len; sinceRest = c.z === -1 ? 0 : sinceRest + 1;
    recent.push(c.id); if (recent.length > 4) recent.shift();
  }
  // 달별 조각 3개: 있는 것은 그대로, 모자라면 앞·가운데·뒤 자리를 바꿈
  let moons = list.filter((c) => moonPool.includes(c)).length;
  const mp = moonPool.filter((c) => !list.includes(c));
  [0.25, 0.55, 0.85].forEach((f, k) => {
    const i = Math.min(list.length - 1, Math.floor(f * list.length));
    if (moons >= 3 || moonPool.includes(list[i])) return;
    list[i] = mp.length ? mp[(k + ep.n) % mp.length] : moonPool[k % moonPool.length]; moons++;
  });
  // 달별은 앞에서부터 3개만, 나머지는 큰 별사탕
  let moonLeft = 3;
  course.add(PARSED.start, ep.zone, r, { sp: ep.sp });
  for (const c of list) {
    const hasMoon = c.items.some((it) => it.k === 'moon') && moonLeft > 0;
    course.add(c, ep.zone, r, { sp: ep.sp, moon: hasMoon, noLetter: false });
    if (hasMoon) moonLeft -= c.items.filter((it) => it.k === 'moon').length;
  }
  const fx = course.add(PARSED.finish, ep.zone, r, { sp: ep.sp });
  course.finishX = fx + 14 * CELL;
  // 점수 기준: 별사탕 수
  course.candyTotal = course.items.filter((it) => it.k === 'candy' || it.k === 'big').length;
  course.moonTotal = course.items.filter((it) => it.k === 'moon').length;
  return course;
}
