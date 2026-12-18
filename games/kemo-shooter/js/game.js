// 케모미미 별똥별 탄막: 진행 (노드에서도 돌아감)
import { PW, PH, LIVES, BOMBS, HIT_R, GRAZE_R, SPEED, FOCUS_SPEED, POWER_MAX, P_PER_LEVEL, EXTENDS, COLLECT_Y,
  HEROES, ENEMIES, STAGES, STAGE_TIME, BOSSES, PHASE_TIME, BCOL } from './data.js';

// 정해진 순서의 난수 (스테이지마다 같은 배치)
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// mode: 'story'(1스테이지부터) 또는 'rush'(보스런: 보스 전원과 연달아, 파워 최대로 시작)
export function newGame(heroIdx, mode = 'story') {
  const rush = mode === 'rush', stageIdx = 0;
  const G = {
    hero: HEROES[heroIdx], heroIdx, stage: stageIdx, startStage: stageIdx, rush, mode, beaten: 0,
    score: 0, lives: LIVES, bombs: BOMBS, power: 0, pp: 0, graze: 0, ext: 0,
    p: { x: PW / 2, y: PH - 80, inv: 2, dead: 0 },
    shots: [], bullets: [], enemies: [], items: [], fx: [], lasers: [], wind: 0, dark: 0, darkT: 0, tint: 0, tintT: 0,
    t: 0, st: 0, fireT: 0, bombT: 0, boss: null, phase: 'stage', clearT: 0,
    over: false, won: false, ev: [], miss: 0, bombsUsed: 0
  };
  if (rush) G.power = POWER_MAX;
  startStage(G, stageIdx);
  return G;
}

export function startStage(G, i) {
  G.stage = i; G.st = 0; G.boss = null; G.phase = 'stage';
  G.script = G.rush ? [] : makeScript(i);
  G.si = 0;
  if (G.rush) G.st = STAGE_TIME - 1.6; // 보스런: 잡몹 없이 곧 보스
  G.bullets.length = 0; G.enemies.length = 0; G.lasers.length = 0;
  G.ev.push({ type: 'stage', i });
}

// ───────────── 잡몹 배치 ─────────────
// 편대는 스테이지마다 따로 (STAGES[].forms). 뒤 스테이지일수록 간격(gap)이 짧아 편대가 겹쳐 나온다.
const LONG = { big: 1, orb: 1, bigFlower: 1, orbRedir: 1, wall: 1, bigStorm: 1, bigSun: 1, bigIce: 1, galaxyBig: 1, lance: 1, sprouts: 1, cloudRain: 1, jelly: 1, masks: 1 };
function makeScript(i) {
  const S = STAGES[i], R = rng(1234 + i * 77);
  const out = [];
  let t = 2, k = 0;
  while (t < STAGE_TIME - 4) {
    const f = S.forms[(k + Math.floor(R() * 3)) % S.forms.length];
    out.push({ t, f, side: R() < 0.5 ? -1 : 1, x: 60 + R() * (PW - 120), r: R() });
    t += S.gap * (LONG[f] ? 1.55 : 1);
    k++;
  }
  return out;
}

function spawnForm(G, w) {
  const S = STAGES[G.stage], d = S.d, hpk = 1 + d * 0.35;
  const add = (kind, x, y, o) => {
    const E = ENEMIES[kind];
    const col = kind === 'fairy' ? S.fc[0] : kind === 'fairy2' ? S.fc[1] : null;
    const e = Object.assign({ kind, x, y, vx: 0, vy: 0, ax: 0, ay: 0, hp: E.hp * hpk, max: E.hp * hpk, r: E.r, t: 0, fire: 0, ang: 0, flash: 0, col }, o);
    G.enemies.push(e);
    return e;
  };
  const s = w.side, R = rng(Math.floor(w.r * 1e6) + 7);
  switch (w.f) {
  // ── 1 별빛 언덕
  case 'line':
    for (let n = 0; n < 5 + d; n++) {
      const sx = w.side < 0 ? -20 : PW + 20;
      add(n % 2 ? 'fairy2' : 'fairy', sx, 90 + n * 6, { delay: n * 0.35, vx: -w.side * (120 + d * 10), vy: 30, ay: 18, shoot: { pat: 'aim', n: 1, every: 1.6, spd: 120, first: 0.6 } });
    }
    break;
  case 'drop':
    for (let j = 0; j < 3; j++) {
      add('fairy2', PW * (j + 1) / 4, -20, { delay: j * 0.2, vy: 160, stop: { at: 0.8, dur: 2.2, vx: 0, vy: -140 }, shoot: { pat: 'ring', n: 8, every: 1.1, spd: 95, first: 1.0, times: 2 } });
    }
    break;
  case 'v':
    for (let j = 0; j < 5; j++) {
      const off = j - 2;
      add('fairy', w.x + off * 34, -20 - Math.abs(off) * 26, { vy: 120, shoot: { pat: 'aim', n: 1, every: 1.4, spd: 130, first: 0.7 } });
    }
    break;
  case 'big':
    add('big', w.x, -30, { vy: 150, stop: { at: 0.8, dur: 4.5, vx: 0, vy: 90 }, shoot: { pat: 'spiral', n: 2, every: 0.16, spd: 95, first: 1, turn: 0.32 } });
    break;
  // ── 2 반딧불 숲
  case 'sway':
    for (let j = 0; j < 6; j++) {
      add(j % 3 === 1 ? 'fairy2' : 'fairy', 40 + j * (PW - 80) / 5, -20 - (j % 2) * 30, { delay: j * 0.15, vy: 75, sway: { a: 36, f: 2.4 + (j % 2) * 0.6 },
        shoot: { pat: 'scatter', n: 2, every: 1.4, spd: 100, first: 0.8 } });
    }
    break;
  case 'swoop':
    for (let j = 0; j < 6; j++) {
      add(j % 2 ? 'fairy2' : 'fairy', s < 0 ? -20 : PW + 20, 50, { delay: j * 0.32, vx: -s * 230, vy: 50, ax: s * 150, ay: 25,
        shoot: { pat: 'stream', n: 3, every: 1.25, spd: 160, first: 0.7 } });
    }
    break;
  case 'fireflies': // 반딧불 떼: 출렁이며 내려오며 작은 탄을 흩뿌림
    for (let j = 0; j < 8; j++) {
      const ph = j * Math.PI / 4, cx = w.x;
      add('wisp', cx, -20, { delay: j * 0.12, pf(e) { e.x = cx + Math.sin(e.t * 1.5 + ph) * 105; e.y = -20 + e.t * 52; },
        shoot: { pat: 'scatter', n: 2, every: 1.3, spd: 90, first: 0.6 + j * 0.1 } });
    }
    break;
  case 'orb':
    for (let j = 0; j < 2; j++) {
      add('orb', j ? PW - 60 : 60, -25, { delay: j * 0.4, vy: 140, stop: { at: 0.7, dur: 3.5, vx: j ? -60 : 60, vy: 110 }, shoot: { pat: 'fan', n: 5, spread: 0.18, every: 1.1, spd: 125, first: 0.9 } });
    }
    break;
  case 'bigFlower':
    add('big', w.x, -30, { vy: 150, stop: { at: 0.8, dur: 4.5, vx: 0, vy: 90 }, shoot: { pat: 'flower', n: 9, every: 0.4, spd: 90, first: 1 } });
    break;
  // ── 3 구름 위 정원
  case 'cross':
    for (let j = 0; j < 8; j++) {
      const L = j % 2 === 0;
      add(L ? 'fairy' : 'fairy2', L ? -20 : PW + 20, L ? 110 : 160, { delay: Math.floor(j / 2) * 0.45, vx: (L ? 1 : -1) * 150, vy: 8,
        shoot: { pat: 'ring', n: 9, every: 1.2, spd: 100, first: 0.5, times: 2 } });
    }
    break;
  case 'cloudRain': // 비구름: 천천히 가로지르며 빗방울(중력)을 떨어뜨리고 가끔 조준탄
    for (let j = 0; j < 3; j++) {
      add('cloud', s < 0 ? -30 - j * 70 : PW + 30 + j * 70, 60 + j * 40, { vx: -s * 52,
        shoot: [{ pat: 'drip', every: 0.2, spd: 30, first: 0.2 }, { pat: 'fan', n: 3, spread: 0.2, every: 1.9, spd: 165, first: 1 }] });
    }
    break;
  case 'loop': // 공중제비를 돌며 지나가는 요정
    for (let j = 0; j < 6; j++) {
      const sx = s < 0 ? -20 : PW + 20, dir = -s;
      add('fairy2', sx, 90, { delay: j * 0.3, pf(e) { const k = e.t * 2.6; e.x = sx + dir * (95 * e.t - 55 * Math.sin(k)); e.y = 90 + 60 * (1 - Math.cos(k)) + e.t * 6; },
        shoot: { pat: 'aim', n: 2, spread: 0.18, every: 1.0, spd: 170, first: 0.8 } });
    }
    break;
  case 'bigStorm': // 큰 비구름: 벽에서 한 번 튕기는 소용돌이
    add('big', w.x, -30, { look: 'cloud', vy: 150, stop: { at: 0.8, dur: 5, vx: 0, vy: 80 },
      shoot: { pat: 'spiral', n: 3, every: 0.13, spd: 115, first: 1, turn: 0.29, bo: { bounce: 1 } } });
    break;
  // ── 4 한밤의 해바라기 들판
  case 'beeZig': // 꿀벌: 지그재그로 빠르게 내려오며 두 갈래 조준
    for (let j = 0; j < 8; j++) {
      const x0 = j % 2 ? w.x * 0.5 + 30 : PW - w.x * 0.5 - 30;
      add('bee', x0, -20, { delay: j * 0.22, pf(e, dt) { e.y += 150 * dt; e.x = x0 + (Math.abs(((e.t * 1.25) % 2) - 1) * 2 - 1) * 60; },
        shoot: { pat: 'aim', n: 3, spread: 0.13, every: 0.75, spd: 200, first: 0.5 } });
    }
    break;
  case 'sprouts': // 땅에서 솟아오르는 해바라기: 위로 쏜 씨앗이 포물선으로 떨어짐 (몸에 닿아도 아파요)
    for (let j = 0; j < 3; j++) {
      const x = PW * (j + 1) / 4 + (R() - 0.5) * 40;
      add('sprout', x, PH + 30, { delay: j * 0.5, vy: -120, stop: { at: 2.4, dur: 4, vx: 0, vy: 140 },
        shoot: { pat: 'fountain', n: 8, every: 0.75, spd: 205, first: 0.3 } });
    }
    break;
  case 'seedLine': // 한 줄로 서서 튕기는 씨앗 부채
    for (let j = 0; j < 6; j++) {
      add('fairy2', 30 + j * (PW - 60) / 5, -20 - j * 12, { vy: 160, stop: { at: 0.5, dur: 3, vx: 0, vy: -130 },
        shoot: { pat: 'fan', n: 5, spread: 0.3, every: 1.0, spd: 160, first: 0.6 + j * 0.1, bo: { bounce: 1 } } });
    }
    break;
  case 'bigSun': // 큰 해바라기: 휘어 나가는 꽃잎 소용돌이
    add('big', w.x, -30, { look: 'sprout', vy: 150, stop: { at: 0.8, dur: 5, vx: 0, vy: 80 },
      shoot: { pat: 'spiral', n: 4, every: 0.12, spd: 100, first: 1, turn: 0.4, bo: { turn: 0.55, turnFor: 2 } } });
    break;
  // ── 5 달그림자 성 (여기부터 쓰러뜨리면 반격탄)
  case 'wall':
    for (let j = 0; j < 8; j++) {
      add('fairy2', 22 + j * (PW - 44) / 7, -20, { delay: j * 0.08, vy: 170, stop: { at: 0.55, dur: 3.2, vx: 0, vy: -150 },
        shoot: { pat: 'down', n: 1, every: 0.3, spd: 225, first: 0.7 + (j % 2) * 0.19 } });
    }
    break;
  case 'dive':
    for (let j = 0; j < 6; j++) {
      const x = 40 + ((j * 67 + w.x) % (PW - 80));
      add('fairy', x, -20, { delay: j * 0.32, vy: 70, aimDive: 330,
        shoot: { pat: 'ring', n: 16, every: 9, spd: 125, first: 0.4, times: 1 } });
    }
    break;
  case 'bats': // 박쥐 떼: 펄럭이며 내 쪽으로 따라옴
    for (let j = 0; j < 10; j++) {
      add('bat', 20 + R() * (PW - 40), -20 - R() * 60, { delay: j * 0.15, pf(e, dt, G2) {
        e.vx += Math.sign(G2.p.x - e.x) * 160 * dt; e.vx = Math.max(-110, Math.min(110, e.vx));
        e.x += e.vx * dt; e.y += (120 + Math.sin(e.t * 9) * 60) * dt; },
        shoot: { pat: 'aim', n: 2, spread: 0.16, every: 0.75, spd: 220, first: 0.5 } });
    }
    break;
  case 'lance': // 성벽 등불: 가로로 훑는 레이저 (먼저 가는 선으로 예고)
    for (const sd of [-1, 1]) {
      const left = sd < 0;
      add('lantern', left ? 22 : PW - 22, -20, { delay: left === (s < 0) ? 0 : 1.6, vy: 140, stop: { at: 0.9, dur: 5.5, vx: 0, vy: -120 },
        shoot: [{ pat: 'laser', a: left ? 0.12 : Math.PI - 0.12, spin: left ? 0.17 : -0.17, every: 9, first: 1.0, times: 1, warn: 1.0, dur: 2.6 },
          { pat: 'ring', n: 14, every: 1.1, spd: 120, first: 0.6 }] });
    }
    break;
  case 'orbRedir':
    for (let j = 0; j < 2; j++) {
      add('orb', j ? PW - 70 : 70, -25, { delay: j * 0.5, vy: 140, stop: { at: 0.7, dur: 3.6, vx: 0, vy: 110 }, shoot: { pat: 'redirRing', n: 14, every: 0.85, spd: 140, first: 1 } });
    }
    break;
  // ── 6 오로라 호수
  case 'jelly': // 해파리: 호수 밑에서 떠오르며 점점 빨라지는 고리탄
    for (let j = 0; j < 4; j++) {
      add('jelly', 50 + j * (PW - 100) / 3, PH + 30, { delay: j * 0.4 + (j % 2) * 0.9, vy: -48, sway: { a: 18, f: 1.8 },
        shoot: { pat: 'ring', n: 11, every: 1.5, spd: 35, first: 0.4, bo: { acc: 85, max: 190 } } });
    }
    break;
  case 'fishJump': // 물고기: 아래에서 튀어 올라 꼭대기에서 조준탄
    for (let j = 0; j < 7; j++) {
      const x = 30 + R() * (PW - 60);
      add('fish', x, PH + 20, { delay: j * 0.35, vy: -470 - R() * 60, vx: (PW / 2 - x) * 0.25, ay: 300,
        shoot: { pat: 'fan', n: 3, spread: 0.15, every: 0.55, spd: 220, first: 0.9, times: 2 } });
    }
    break;
  case 'curtain': // 오로라 장막: 위에 한 줄로 서서 물결치듯 휘는 탄을 내림
    for (let j = 0; j < 6; j++) {
      add('wisp', 30 + j * (PW - 60) / 5, -20, { col: '#8ff0d8', delay: j * 0.06, vy: 150, stop: { at: 0.5, dur: 4.2, vx: 0, vy: -140 },
        shoot: { pat: 'curve', every: 0.2, spd: 135, first: 0.6, flip: j % 2 } });
    }
    break;
  case 'bigIce': // 얼음 큰 요정: 위·옆 벽에서 튕기는 고리 + 터지는 얼음 조각
    add('big', w.x, -30, { look: 'ice', col: '#9fd8ff', vy: 150, stop: { at: 0.8, dur: 5, vx: 0, vy: 80 },
      shoot: [{ pat: 'ring', n: 14, every: 0.85, spd: 125, first: 1, bo: { bounce: 1, vb: 1 } }, { pat: 'splitAim', every: 1.6, spd: 140, first: 1.5, n: 10 }] });
    break;
  // ── 7 은하의 끝
  case 'masks': // 여우 가면: 순간이동하며 도착할 때마다 조준 부채 + 고리
    for (let j = 0; j < 4; j++) {
      add('mask', 40 + R() * (PW - 80), 40 + R() * 160, { delay: j * 0.45, blink: 0.4, pf(e, dt, G2) {
        e.bt = (e.bt ?? 0.4) - dt;
        if (e.t > 7.5) { e.y -= 200 * dt; return; }
        if (e.bt <= 0) { e.bt = 1.25; e.x = 40 + Math.random() * (PW - 80); e.y = 40 + Math.random() * 170; e.blink = 0.4; maskShot(G2, e); }
      } });
    }
    break;
  case 'meteors': // 별똥별 바위: 비스듬히 떨어지다 터져서 고리 (쓰러뜨려도 터짐)
    for (let j = 0; j < 7; j++) {
      const x = 30 + R() * (PW - 60), by = 230 + R() * 230;
      add('meteor', x, -20, { delay: j * 0.5, vy: 190, vx: (R() - 0.5) * 120, burstY: by, burst: 14,
        shoot: { pat: 'scatterUp', n: 1, every: 0.25, spd: 70, first: 0.2 } });
    }
    break;
  case 'mirror': // 거울 짝: 양쪽에서 똑같이 휘는 탄
    for (let j = 0; j < 4; j++) for (const sd of [-1, 1]) {
      const x = PW / 2 + sd * (40 + j * 36);
      add(sd < 0 ? 'fairy' : 'fairy2', x, -20 - j * 25, { vy: 160, stop: { at: 0.55 + j * 0.1, dur: 3.5, vx: sd * 60, vy: -120 },
        shoot: { pat: 'aim', n: 3, spread: 0.28, every: 0.5, spd: 190, first: 0.5, bo: { turn: -sd * 0.55, turnFor: 1.3 } } });
    }
    break;
  case 'galaxyBig': // 은하 큰 요정: 빽빽한 소용돌이 + 돌아가는 짧은 레이저 둘
    add('big', PW / 2 + (w.x - PW / 2) * 0.4, -30, { look: 'galaxy', col: '#ffd27a', vy: 150, stop: { at: 0.8, dur: 5.5, vx: 0, vy: 80 },
      shoot: [{ pat: 'spiral', n: 5, every: 0.1, spd: 125, first: 1, turn: 0.23 }, { pat: 'laserSpin', every: 99, first: 0.9, times: 1 }] });
    break;
  }
}

function maskShot(G, e) {
  const d = STAGES[G.stage].d;
  const a0 = aimAt(G, e.x, e.y);
  for (let i = 0; i < 5; i++) bullet(G, e.x, e.y, a0 + (i - 2) * 0.14, 190 + d * 6, { col: 0, sh: 'rice' });
  ring(G, e.x, e.y, 12, 105, Math.random(), { col: 3, r: 4.5 });
}

// ───────────── 적 탄 ─────────────
// o: r, col, acc(+max), redir{at,spd,a?,col?}, turn/turnFor, bounce(옆 벽)/vb(위 벽), grav/gmax(중력), split{at,n,spd,col,r,aim},
//    wob{a,f,p}(좌우 흔들림), orb{f|cx,cy,r,a,dr,da}(원 궤도), halt{left,re}(멈춤 뒤 다시 출발), sh:'rice'(길쭉한 탄), wind(돌풍 영향)
function bullet(G, x, y, a, spd, o = {}) {
  const u = { x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: o.r || 5, col: o.col ?? 0, acc: o.acc || 0, t: 0, redir: o.redir, spd, gz: false, max: o.max,
    turn: o.turn || 0, turnFor: o.turnFor || 0, bounce: o.bounce || 0, vb: o.vb || 0, grav: o.grav || 0, gmax: o.gmax, split: o.split, wob: o.wob, orb: o.orb,
    halt: o.halt, sh: o.sh, wind: o.wind };
  if (u.orb) { const c = u.orb; if (c.f) { c.cx = c.f.x; c.cy = c.f.y; } u.x = c.cx + Math.cos(c.a) * c.r; u.y = c.cy + Math.sin(c.a) * c.r; }
  (G.born || G.bullets).push(u);
  return u;
}
function ring(G, x, y, n, spd, off, o) { for (let i = 0; i < n; i++) bullet(G, x, y, off + i * Math.PI * 2 / n, spd, o); }
function aimAt(G, x, y) { return Math.atan2(G.p.y - y, G.p.x - x); }
// 레이저: warn초 동안 얇은 예고선, 그다음 dur초 동안 맞으면 아픈 굵은 빛. follow가 있으면 그 위치를 따라감
function laser(G, o) {
  const L = Object.assign({ x: 0, y: 0, a: Math.PI / 2, len: 760, w: 14, warn: 0.9, dur: 1, t: 0, spin: 0, col: 0 }, o);
  if (L.follow) { L.x = L.follow.x; L.y = L.follow.y; }
  G.lasers.push(L);
  return L;
}

function enemyShoot(G, e, s) {
  const d = STAGES[G.stage].d;
  const col = { fairy: 2, fairy2: 0, big: 3, orb: 1, wisp: 4, cloud: 2, bee: 1, sprout: 1, bat: 3, lantern: 0, jelly: 4, fish: 2, mask: 0, meteor: 5 }[e.kind] ?? 0;
  const bo = Object.assign({ col }, s.bo);
  if (s.pat === 'aim' || s.pat === 'fan') {
    const a0 = aimAt(G, e.x, e.y), n = s.n, sp = s.spread || 0.22;
    for (let i = 0; i < n; i++) bullet(G, e.x, e.y, a0 + (i - (n - 1) / 2) * sp, s.spd, Object.assign({ r: s.pat === 'fan' ? 4.5 : 5 }, bo));
  } else if (s.pat === 'ring') {
    ring(G, e.x, e.y, s.n, s.spd, Math.random() * Math.PI, Object.assign({ r: 5 }, bo));
  } else if (s.pat === 'spiral') {
    e.ang += s.turn;
    for (let i = 0; i < s.n; i++) bullet(G, e.x, e.y, e.ang + i * Math.PI * 2 / s.n, s.spd, Object.assign({ r: 4.5 }, bo));
  } else if (s.pat === 'scatter') { // 아래로 흩뿌림
    for (let i = 0; i < s.n; i++) bullet(G, e.x, e.y, Math.PI / 2 + (Math.random() - 0.5) * 1.0, s.spd * (0.75 + Math.random() * 0.4), { col: 4, r: 4.5 });
  } else if (s.pat === 'scatterUp') { // 뒤로 튀는 불똥
    bullet(G, e.x, e.y, -Math.PI / 2 + (Math.random() - 0.5) * 1.6, s.spd, { col: 1, r: 3.5, grav: 120 });
  } else if (s.pat === 'stream') { // 같은 방향으로 줄지어 가는 조준탄
    const a = aimAt(G, e.x, e.y);
    for (let i = 0; i < s.n; i++) bullet(G, e.x, e.y, a, s.spd * (1 - i * 0.16), { col, r: 4.5 });
  } else if (s.pat === 'down') { // 곧게 아래로
    bullet(G, e.x, e.y, Math.PI / 2, s.spd, { col: 3, r: 5, sh: 'rice' });
  } else if (s.pat === 'drip') { // 빗방울: 천천히 떨어지기 시작해 점점 빨라짐
    bullet(G, e.x + (Math.random() - 0.5) * 26, e.y + 10, Math.PI / 2, s.spd, { col: 2, r: 4, sh: 'rice', grav: 150, gmax: 260 });
  } else if (s.pat === 'fountain') { // 위로 쏘아 올린 씨앗이 포물선으로 떨어짐
    for (let i = 0; i < s.n; i++) bullet(G, e.x, e.y, -Math.PI / 2 + (Math.random() - 0.5) * 1.5, s.spd * (0.8 + Math.random() * 0.45), { col: 1, r: 4.5, grav: 190, gmax: 230 });
  } else if (s.pat === 'curve') { // 좌우로 번갈아 휘는 줄
    const k = Math.floor(e.t / 1.2 + (s.flip || 0)) % 2 ? 1 : -1;
    bullet(G, e.x, e.y, Math.PI / 2, s.spd, { col: 4, r: 4.5, sh: 'rice', turn: k * 0.75, turnFor: 1.6 });
  } else if (s.pat === 'flower') { // 돌아가는 꽃잎 고리
    e.ang += 0.33;
    for (let i = 0; i < s.n; i++) bullet(G, e.x, e.y, e.ang + i * Math.PI * 2 / s.n, s.spd, { col: i % 2 ? 0 : 1, r: 5 });
  } else if (s.pat === 'redirRing') { // 멈췄다가 나를 향해 다시 날아오는 고리
    ring(G, e.x, e.y, s.n, s.spd, Math.random() * Math.PI, { col: 4, acc: -150, redir: { at: 0.95, spd: 150 + d * 10 } });
  } else if (s.pat === 'splitAim') { // 나를 향해 날아가다 터지는 큰 얼음
    bullet(G, e.x, e.y, aimAt(G, e.x, e.y), s.spd, { col: 2, r: 9, split: { at: 0.75, n: s.n, spd: 120, col: 2, r: 4.5 } });
  } else if (s.pat === 'laser') {
    laser(G, { follow: e, a: s.a, spin: s.spin, warn: s.warn, dur: s.dur, w: 13, col: 0 });
  } else if (s.pat === 'laserSpin') {
    for (const k of [0, 1]) laser(G, { follow: e, a: Math.PI / 2 + k * Math.PI, spin: 0.9, spinWarn: true, warn: 1.0, dur: 4.2, len: 210, w: 11, col: 1 });
  }
}

// ───────────── 보스 패턴 ─────────────
// lv: 스테이지 난이도 d, b: 보스 객체 (b.v = 단계마다 비우는 메모, b.ctl = true면 패턴이 보스를 직접 움직임). 매 프레임 호출
// 모든 패턴은 보스 한 단계에서만 쓴다 (재탕 금지, 2026-12-18 사용자 요청)
const PI = Math.PI;
const PATTERNS = {
  // ── 1 포코 (너구리)
  leaves(G, b, dt, lv) { // 하늘하늘 떨어지는 나뭇잎
    if (tick(b, 'a', 0.13)) bullet(G, b.x, b.y, PI * (0.12 + Math.random() * 0.76), 55 + Math.random() * 45,
      { col: 4, r: 4.5, sh: 'rice', grav: 25, gmax: 95, wob: { a: 45, f: 2.4 + Math.random(), p: Math.random() * 6 } });
    if (tick(b, 'b', 1.5)) fan(G, b, 3, 0.22, 135, 5);
  },
  acorn(G, b, dt, lv) { // 날아가다 터지는 큰 도토리
    if (tick(b, 'a', 1.2)) bullet(G, b.x, b.y, aimAt(G, b.x, b.y) + (Math.random() - 0.5) * 0.3, 115, { col: 5, r: 10, split: { at: 0.95, n: 9, spd: 85, col: 1, r: 4.5 } });
    if (tick(b, 'b', 2.4)) ring(G, b.x, b.y, 12, 75, b.pt, { col: 4 });
  },
  clone(G, b, dt, lv) { // 둔갑 분신: 셋 중 진짜 하나 (가짜에는 탄이 안 맞아요), 모두 탄을 쏨
    b.ctl = true; const v = b.v;
    if (!v.init) { v.init = 1; v.next = 0.3; }
    v.next -= dt;
    if (v.next <= 0) {
      v.next = 2.4;
      const xs = shuffleArr([70, 180, 290]), real = Math.floor(Math.random() * 3);
      const pos = xs.map((x) => ({ x, y: 100 + Math.random() * 60 }));
      for (const q of [{ x: b.x, y: b.y }, ...(b.decoys || [])]) G.fx.push({ k: 'pop', x: q.x, y: q.y, t: 0, col: '#9fe08a', r: 30 });
      b.x = pos[real].x; b.y = pos[real].y;
      b.decoys = pos.filter((_, i) => i !== real);
      v.fire = 0.4;
    }
    if (v.fire > 0 && (v.fire -= dt) <= 0) {
      for (const q of [b, ...b.decoys]) { ring(G, q.x, q.y, 10, 85, Math.random(), { col: 4 }); fanFrom(G, q.x, q.y, 1, 0, 150, 5); }
    }
  },
  // ── 2 토토 (토끼)
  rain(G, b, dt, lv) {
    if (tick(b, 'a', 0.1)) bullet(G, Math.random() * PW, -8, PI / 2 + (Math.random() - 0.5) * 0.4, 100 + Math.random() * 60, { col: 1, r: 4 });
    if (tick(b, 'b', 1.2)) fan(G, b, 3, 0.12, 160, 2);
  },
  hop(G, b, dt, lv) { // 깡충 뛰어 아무 데나 착지: 착지할 때 고리 + 튀어 오르는 흙
    b.ctl = true; const v = b.v;
    if (!v.st) { v.st = 'wait'; v.w = 0.5; }
    if (v.st === 'wait') {
      v.w -= dt;
      if (v.w <= 0) { v.st = 'air'; v.j = 0; v.x0 = b.x; v.x1 = 60 + Math.random() * (PW - 120); }
    } else {
      v.j = Math.min(1, v.j + dt / 0.65);
      b.x = v.x0 + (v.x1 - v.x0) * v.j; b.y = b.ty - Math.sin(PI * v.j) * 90;
      if (v.j >= 1) {
        v.st = 'wait'; v.w = 0.95;
        ring(G, b.x, b.y, 16, 95, Math.random(), { col: 0 });
        for (let i = 0; i < 9; i++) bullet(G, b.x, b.y, -PI / 2 + (Math.random() - 0.5) * 2.2, 150 + Math.random() * 90, { col: 4, r: 4.5, grav: 170, gmax: 200 });
      }
    }
    if (tick(b, 'b', 1.6)) fan(G, b, 3, 0.2, 150, 1);
  },
  wave(G, b, dt, lv) {
    if (tick(b, 'a', 0.09)) {
      const a = PI / 2 + Math.sin(b.pt * 2.2) * 1.1;
      for (const s of [-1, 1]) bullet(G, b.x + s * 24, b.y, a + s * 0.15, 125, { col: 5 });
    }
    if (tick(b, 'b', 2.2)) fan(G, b, 7, 0.14, 110, 0);
  },
  // ── 3 콩이 (강아지)
  burst(G, b, dt, lv) {
    if (tick(b, 'a', 1.0)) {
      const n = 26; const off = (b.k++ % 2) * PI / n;
      for (let i = 0; i < n; i++) bullet(G, b.x, b.y, off + i * PI * 2 / n, 135, { col: 2, r: 6 });
      for (let i = 0; i < n; i++) bullet(G, b.x, b.y, off + i * PI * 2 / n, 75, { col: 3, r: 4 });
    }
    if (tick(b, 'b', 1.6)) fan(G, b, 3, 0.16, 180, 0);
  },
  redir(G, b, dt, lv) {
    if (tick(b, 'a', 0.95)) {
      const n = 14;
      for (let i = 0; i < n; i++) bullet(G, b.x, b.y, i * PI * 2 / n + b.pt, 150, { col: 4, acc: -160, redir: { at: 1.0, spd: 150 } });
    }
  },
  gust(G, b, dt, lv) { // 꼬리 돌풍: 바람이 탄을 옆으로 밀어요 (플레이어는 안 밀림, 2026-12-18 사용자 요청)
    G.wind = Math.sin(b.pt * 0.8) * 105;
    if (tick(b, 'a', 0.065)) bullet(G, b.x, b.y, PI / 2 + (Math.random() - 0.5) * 1.7, 100 + Math.random() * 45, { col: 2, r: 4.5, sh: 'rice', wind: 1 });
    if (tick(b, 'b', 1.3)) fan(G, b, 5, 0.15, 165, 0);
  },
  spiral2(G, b, dt, lv) {
    if (tick(b, 'a', 0.085)) {
      b.ang += 0.19;
      for (let i = 0; i < 4; i++) {
        bullet(G, b.x, b.y, b.ang + i * PI / 2, 115, { col: 0 });
        bullet(G, b.x, b.y, -b.ang + i * PI / 2, 95, { col: 2 });
      }
    }
  },
  // ── 4 모모 (햄스터)
  seeds(G, b, dt, lv) { // 아래로 넓게 뿌려 옆 벽에서 한 번 튕기는 씨앗
    if (tick(b, 'a', 0.48)) {
      const n = 12, off = (b.k++ % 2) * 0.09;
      for (let i = 0; i < n; i++) bullet(G, b.x, b.y, PI * 0.12 + off + i * (PI * 0.76) / (n - 1), 140, { col: 0, r: 4.5, bounce: 1 });
    }
    if (tick(b, 'b', 1.0)) fan(G, b, 3, 0.18, 185, 5);
  },
  sunflower(G, b, dt, lv) { // 휘어 나가는 꽃잎 소용돌이
    if (tick(b, 'a', 0.1)) {
      b.ang += 0.37;
      for (let i = 0; i < 5; i++) bullet(G, b.x, b.y, b.ang + i * PI * 2 / 5, 110, { col: i % 2 ? 1 : 5, turn: 0.7, turnFor: 2.4 });
    }
    if (tick(b, 'b', 1.2)) fan(G, b, 5, 0.13, 165, 0);
  },
  wheel(G, b, dt, lv) { // 쳇바퀴: 보스를 따라 돌며 넓어지는 고리, 번갈아 반대로 돎
    if (tick(b, 'a', 0.9)) {
      b.v.dir = -(b.v.dir || 1);
      for (let i = 0; i < 18; i++) bullet(G, b.x, b.y, 0, 0, { col: b.v.dir > 0 ? 1 : 5, orb: { f: b, r: 24, a: i * PI * 2 / 18, dr: 58, da: b.v.dir * 1.05 } });
    }
    if (tick(b, 'b', 0.6)) fan(G, b, 3, 0.25, 195, 0);
  },
  cheek(G, b, dt, lv) { // 볼에 모은 씨앗 폭탄: 멈춘 자리에서 터지며 한 발은 나를 향함
    if (tick(b, 'a', 0.45)) bullet(G, b.x, b.y, PI / 2 + (Math.random() - 0.5) * 2.4, 240, { col: 5, r: 8, acc: -270, split: { at: 0.95, n: 11, spd: 110, col: 1, r: 4.5, aim: true } });
    if (tick(b, 'b', 1.3)) ring(G, b.x, b.y, 22, 85, b.pt, { col: 4 });
  },
  // ── 5 보리 (곰) — 여기부터 확 어려워짐
  honey(G, b, dt, lv) { // 꿀 분수: 위로 솟구친 꿀이 화면 전체로 쏟아짐
    if (tick(b, 'a', 0.045)) bullet(G, b.x, b.y, -PI / 2 + (Math.random() - 0.5) * 2.5, 170 + Math.random() * 120, { col: 1, r: 5, grav: 170, gmax: 240 });
    if (tick(b, 'b', 0.95)) fan(G, b, 5, 0.16, 200, 5);
  },
  moonlaser(G, b, dt, lv) { // 붉은 달 레이저: 한쪽에서 가운데로 훑음 (반대쪽으로 피하세요), 소용돌이와 함께
    if (tick(b, 'a', 2.6) || !b.v.init) {
      b.v.init = 1; const s = (b.v.s = -(b.v.s || 1));
      laser(G, { follow: b, a: PI / 2 + s * 1.3, spin: -s * 0.4, warn: 0.9, dur: 2.9, w: 16, col: 0 });
    }
    if (tick(b, 'b', 0.1)) { b.ang += 0.31; for (let i = 0; i < 3; i++) bullet(G, b.x, b.y, b.ang + i * PI * 2 / 3, 120, { col: 3 }); }
  },
  shadow(G, b, dt, lv) { // 그림자 포위: 내 주위에 탄이 둥글게 나타났다가 한가운데로 모임
    // 2026-12-18 사용자 요청('너무 촘촘해 불합리'): 더 멀리서(반지름 200), 탄 사이를 넓게, 두 칸은 비워 빠져나갈 길을 만듦
    if (tick(b, 'a', 1.4)) {
      const n = 12, R = 200, cx = G.p.x, cy = G.p.y, off = Math.random() * PI, gap = Math.floor(Math.random() * n);
      for (let i = 0; i < n; i++) {
        if (i === gap || i === (gap + 1) % n) continue;
        const a = off + i * PI * 2 / n, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
        bullet(G, x, y, a + PI, 0, { col: 3, r: 5.5, redir: { at: 0.95, spd: 120, a: a + PI, col: 3 } });
      }
    }
    if (tick(b, 'b', 0.5)) fan(G, b, 1, 0, 225, 0);
  },
  star(G, b, dt, lv) {
    if (tick(b, 'a', 1.05)) {
      const rot = b.pt * 0.7, pts = 5, per = 10;
      for (let p = 0; p < pts; p++) {
        const a1 = rot + p * PI * 2 / pts, a2 = rot + (p + 2) * PI * 2 / pts;
        for (let j = 0; j < per; j++) {
          const f = j / per;
          const x = Math.cos(a1) * (1 - f) + Math.cos(a2) * f, y = Math.sin(a1) * (1 - f) + Math.sin(a2) * f;
          bullet(G, b.x, b.y, Math.atan2(y, x), 115 * Math.hypot(x, y), { col: 1, r: 5 });
        }
      }
    }
    if (tick(b, 'b', 0.35)) fan(G, b, 2, 0.3, 200, 0);
  },
  // ── 6 나비 (고양이)
  butterfly(G, b, dt, lv) { // 양옆으로 퍼졌다가 안쪽으로 휘는 나비 날개
    if (tick(b, 'a', 0.38)) {
      const n = 9;
      for (const sd of [-1, 1]) for (let i = 0; i < n; i++) {
        bullet(G, b.x + sd * 18, b.y, PI / 2 + sd * (0.35 + i * 0.2), 120 + i * 5, { col: i % 2 ? 3 : 2, turn: -sd * 0.85, turnFor: 1.5 });
      }
    }
    if (tick(b, 'b', 0.9)) fan(G, b, 3, 0.1, 210, 0);
  },
  paw(G, b, dt, lv) { // 나를 향해 날아오는 고양이 발자국 모양 탄 덩어리
    if (tick(b, 'a', 0.7)) {
      const a = aimAt(G, b.x, b.y) + (b.k++ % 2 ? 0.28 : -0.28), spd = 160;
      const fx = Math.cos(a), fy = Math.sin(a), sx = -fy, sy = fx;
      const at = (f, s) => [b.x + fx * f + sx * s, b.y + fy * f + sy * s];
      for (let i = 0; i < 6; i++) { const [x, y] = at(Math.cos(i * PI / 3) * 11, Math.sin(i * PI / 3) * 11); bullet(G, x, y, a, spd, { col: 0, r: 5 }); }
      for (const [f, s2] of [[22, -24], [30, -9], [30, 9], [22, 24]]) { const [x, y] = at(f, s2); bullet(G, x, y, a, spd, { col: 3, r: 6 }); }
    }
    if (tick(b, 'b', 1.5)) ring(G, b.x, b.y, 24, 85, b.pt, { col: 2, r: 4 });
  },
  ripple(G, b, dt, lv) { // 물방울: 옆 벽과 천장에서 두 번 튕김
    if (tick(b, 'a', 0.27)) ring(G, b.x, b.y, 7, 150, b.pt * 1.3, { col: 2, r: 4.5, bounce: 2, vb: 1 });
    if (tick(b, 'b', 1.2)) fan(G, b, 3, 0.2, 210, 3);
  },
  aurora(G, b, dt, lv) { // 오로라 커튼: 세로 레이저가 한꺼번에 내려옴, 빈틈은 내 근처 어딘가
    if (tick(b, 'a', 1.9) || !b.v.init) {
      b.v.init = 1;
      const gx = Math.max(55, Math.min(PW - 55, G.p.x + (Math.random() - 0.5) * 220));
      for (let x = 14; x < PW; x += 44) if (Math.abs(x - gx) > 48) laser(G, { x, y: -10, a: PI / 2, warn: 0.9, dur: 0.85, w: 18, col: 4 });
    }
    if (tick(b, 'b', 0.12)) bullet(G, b.x, b.y, PI / 2 + Math.sin(b.pt * 3) * 1.1, 125, { col: 3, r: 4.5, turn: Math.cos(b.pt * 3) * 0.8, turnFor: 2 });
  },
  hide(G, b, dt, lv) { // 깜깜한 숨바꼭질: 내 주변만 보여요. 어둠 속 여기저기서 킥킥 탄이 나타남
    G.darkT = 1;
    if (tick(b, 'a', 0.45)) ring(G, b.x, b.y, 10, 85, Math.random() * PI, { col: 3, r: 5, turn: (b.k++ % 2 ? 0.45 : -0.45), turnFor: 3 });
    if (tick(b, 'b', 0.8)) {
      let x, y, tries = 0;
      do { const a = Math.random() * PI * 2, R = 80 + Math.random() * 90; x = G.p.x + Math.cos(a) * R; y = G.p.y + Math.sin(a) * R; tries++; }
      while ((x < 20 || x > PW - 20 || y < 20 || y > PH - 20) && tries < 12);
      for (let i = 0; i < 6; i++) bullet(G, x, y, i * PI / 3, 0, { col: 0, r: 5, redir: { at: 0.85, spd: 160 } });
    }
  },
  // ── 7 아리 (구미호) — 절망 난이도
  ninefox(G, b, dt, lv) { // 아홉 개의 여우 구슬이 보스 주위를 돌며 하나씩 조준, 가끔 다 같이 고리
    const v = b.v; v.oa = (v.oa || 0) + dt * 1.2;
    b.orbs = []; for (let i = 0; i < 9; i++) { const a = v.oa + i * PI * 2 / 9; b.orbs.push({ x: b.x + Math.cos(a) * 64, y: b.y + Math.sin(a) * 64 }); }
    if (tick(b, 'a', 0.1)) { const o = b.orbs[(v.i = ((v.i || 0) + 1) % 9)]; fanFrom(G, o.x, o.y, 1, 0, 215, 0); }
    if (tick(b, 'b', 1.4)) for (const o of b.orbs) ring(G, o.x, o.y, 6, 115, v.oa, { col: 3, r: 4.5 });
  },
  meteor(G, b, dt, lv) { // 유성우: 위에서 반짝(예고) 하고 떨어져 내려오다 터짐 + 잔별 비
    if (tick(b, 'a', 0.42)) {
      const x = 20 + Math.random() * (PW - 40), a = PI / 2 + (Math.random() - 0.5) * 0.5, spd = 270, by = 220 + Math.random() * 300;
      bullet(G, x, 4, a, spd, { col: 5, r: 11, halt: { left: 0.7 }, split: { at: 0.7 + by / (spd * Math.sin(a)), n: 13, spd: 125, col: 1, r: 4.5 } });
    }
    if (tick(b, 'b', 0.07)) bullet(G, Math.random() * PW, -6, PI / 2 + (Math.random() - 0.5) * 0.35, 120 + Math.random() * 70, { col: 1, r: 3.5 });
  },
  timestop(G, b, dt, lv) { // 멈춰 버린 별: 탄을 잔뜩 뿌린 뒤 모든 탄이 멈췄다가 아무 방향으로 다시 날아감
    const v = b.v; v.c = (v.c || 0) + dt;
    if (v.c < 2.3) {
      if (tick(b, 'a', 0.095)) ring(G, b.x, b.y, 10, 155, Math.random() * PI, { col: 2, r: 4.5 });
      if (tick(b, 'b', 0.45)) fan(G, b, 3, 0.2, 230, 0);
    } else if (!v.froze) {
      v.froze = 1;
      for (const u of G.bullets) { u.halt = { left: 1.15, re: Math.random() < 0.35 ? 'aim' : 'rand' }; u.col = 3; }
      G.ev.push({ type: 'freeze' });
    }
    if (v.c >= 2.3 && v.c < 3.45) G.tintT = 1;
    if (v.c >= 4.5) { v.c = 0; v.froze = 0; }
  },
  mirror(G, b, dt, lv) { // 거울 속 여우: 셋 중 진짜 하나가 돌아가며 바뀜, 양쪽 거울상이 똑같이 휘는 탄
    b.ctl = true; const v = b.v;
    const P = [[PW / 2, 115], [62, 175], [PW - 62, 175]];
    v.sw = (v.sw ?? 0) - dt;
    if (v.sw <= 0) { v.sw = 3.4; v.real = ((v.real ?? -1) + 1) % 3; }
    const tgt = P[v.real];
    b.x += (tgt[0] - b.x) * Math.min(1, dt * 3); b.y += (tgt[1] - b.y) * Math.min(1, dt * 3);
    b.decoys = P.filter((_, i) => i !== v.real).map(([x, y], i) => {
      const old = (v.dq || [])[i] || { x, y };
      return { x: old.x + (x - old.x) * Math.min(1, dt * 3), y: old.y + (y - old.y) * Math.min(1, dt * 3) };
    });
    v.dq = b.decoys;
    const src = [b, ...b.decoys];
    if (tick(b, 'a', 0.085)) {
      const sw = Math.sin(b.pt * 1.7) * 0.7;
      for (const q of src) {
        const side = q.x < PW / 2 - 10 ? -1 : q.x > PW / 2 + 10 ? 1 : 0;
        if (side === 0) for (const m of [-1, 1]) bullet(G, q.x, q.y, PI / 2 + m * (0.4 + sw), 150, { col: 3, r: 4.5, sh: 'rice', turn: -m * 0.6, turnFor: 1.4 });
        else bullet(G, q.x, q.y, PI / 2 - side * (0.5 + sw), 155, { col: 0, r: 4.5, sh: 'rice', turn: side * 0.7, turnFor: 1.4 });
      }
    }
    if (tick(b, 'b', 1.0)) for (const q of src) fanFrom(G, q.x, q.y, 3, 0.2, 200, 5);
  },
  galaxy(G, b, dt, lv) { // 은하 소용돌이: 보스를 감싸고 도는 레이저 넷 (길이가 숨 쉬듯 늘었다 줄었다) + 거꾸로 도는 소용돌이
    const v = b.v;
    if (!G.lasers.some((L) => L.tag === 'gal')) {
      v.lt = (v.lt ?? 0.5) - dt;
      if (v.lt <= 0) { v.lt = 1.5; for (let i = 0; i < 4; i++) laser(G, { tag: 'gal', follow: b, a: i * PI / 2 + b.pt, spin: 0.5, spinWarn: true, warn: 1.2, dur: 999, w: 13, col: 3 }); }
    }
    for (const L of G.lasers) if (L.tag === 'gal') L.len = 215 + Math.sin(b.pt * 0.9) * 115;
    if (tick(b, 'a', 0.09)) { v.sa = (v.sa || 0) + 0.17; for (let i = 0; i < 3; i++) bullet(G, b.x, b.y, -v.sa + i * PI * 2 / 3, 120, { col: 0 }); }
    if (tick(b, 'b', 1.2)) fan(G, b, 5, 0.14, 195, 1);
  },
  finale(G, b, dt, lv) { // 마지막 별빛: 내 주위에서 좁혀 오는 별 고리 (빈틈 하나) + 꽃 고리 + 조준
    if (tick(b, 'a', 2.6) || !b.v.init) {
      b.v.init = 1;
      const n = 40, R = 220, cx = G.p.x, cy = G.p.y;
      let g = 0, tries = 0;
      do { g = Math.floor(Math.random() * n); const a = g * PI * 2 / n; var gx = cx + Math.cos(a) * R * 0.5, gy = cy + Math.sin(a) * R * 0.5; tries++; }
      while ((gx < 20 || gx > PW - 20 || gy < 20 || gy > PH - 20) && tries < 20);
      for (let i = 0; i < n; i++) {
        if (Math.abs(((i - g + n + n / 2) % n) - n / 2) <= 1.5) continue; // 빈틈 (탄 4개)
        const a = i * PI * 2 / n, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
        if (x < -10 || x > PW + 10 || y < -30 || y > PH + 10) continue;
        bullet(G, x, y, a + PI, 0, { col: 1, r: 5, redir: { at: 0.6, spd: 120, a: a + PI, col: 1 } });
      }
    }
    if (tick(b, 'b', 0.42)) ring(G, b.x, b.y, 16, 100, b.pt * 0.9 + (b.k++ % 2) * 0.2, { col: b.k % 2 ? 0 : 3 });
    if (tick(b, 'c', 0.8)) fan(G, b, 5, 0.14, 215, 5);
  }
};
function tick(b, k, every) {
  b.tm[k] = (b.tm[k] || 0) + b.dt;
  if (b.tm[k] >= every) { b.tm[k] -= every; return true; }
  return false;
}
function fan(G, b, n, sp, spd, col) { fanFrom(G, b.x, b.y, n, sp, spd, col); }
function fanFrom(G, x, y, n, sp, spd, col) {
  const a0 = aimAt(G, x, y);
  for (let i = 0; i < n; i++) bullet(G, x, y, a0 + (i - (n - 1) / 2) * sp, spd, { col, r: 5 });
}
function shuffleArr(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function spawnBoss(G) {
  const B = BOSSES[STAGES[G.stage].boss];
  G.boss = { def: B, x: PW / 2, y: -60, ty: 130, pi: 0, hp: 0, max: 0, pt: 0, tm: {}, ang: 0, k: 0, dt: 0, enter: 2, flash: 0, pause: 0 };
  setPhase(G, 0);
  G.phase = 'boss';
  G.ev.push({ type: 'boss', name: B.name });
}
function setPhase(G, i) {
  const b = G.boss, ph = b.def.phases[i], d = STAGES[G.stage].d;
  // 체력: 뒤 스테이지일수록 단단함 (1스테이지 ×3.5 → 7스테이지 ×5.6)
  b.pi = i; b.max = b.hp = ph.hp * (3.5 + d * 0.45); b.pt = 0; b.tm = {}; b.left = PHASE_TIME; b.pause = i ? 1.4 : 0;
  b.v = {}; b.ctl = false; b.decoys = null; b.orbs = null;
  if (i) G.ev.push({ type: 'phase', name: ph.name });
}

// ───────────── 내 샷 ─────────────
function fireShots(G) {
  const p = G.p, lv = G.power, h = G.hero.id, f = G.focus;
  const S = (x, y, vx, vy, dmg, o = {}) => G.shots.push(Object.assign({ x, y, vx, vy, dmg, r: 6, t: 0 }, o));
  // 가운데 기본탄
  S(p.x - 6, p.y - 16, 0, -900, 1.2); S(p.x + 6, p.y - 16, 0, -900, 1.2);
  if (h === 'cat') {
    const n = 1 + lv, sp = f ? 0.022 : 0.11;
    for (let i = 1; i <= n; i++) for (const s of [-1, 1]) {
      const a = -Math.PI / 2 + s * i * sp;
      S(p.x, p.y - 12, Math.cos(a) * 820, Math.sin(a) * 820, 1.0, { k: 'star' });
    }
  } else if (h === 'fox') {
    G.foxT = (G.foxT || 0) + 1;
    if (G.foxT % 3 === 0) for (let i = 0; i < 1 + lv; i++) {
      const s = i % 2 ? 1 : -1, a = -Math.PI / 2 + s * (0.5 + i * 0.15);
      S(p.x + s * 14, p.y, Math.cos(a) * 360, Math.sin(a) * 360, 2.4, { k: 'fire', home: true, r: 7 });
    }
  } else {
    const n = lv, gap = f ? 8 : 16;
    for (let i = 1; i <= n; i++) for (const s of [-1, 1]) S(p.x + s * i * gap, p.y - 10, 0, -1000, 1.0, { k: 'moon' });
    S(p.x, p.y - 20, 0, -1100, 1.4 + lv * 0.2, { k: 'moon', r: 8 });
  }
}

export function bomb(G) {
  if (G.bombs <= 0 || G.bombT > 0 || G.p.dead > 0 || G.over) return false;
  G.bombs--; G.bombsUsed++; G.bombT = 2.2; G.p.inv = Math.max(G.p.inv, 2.6);
  clearBullets(G, true); G.lasers.length = 0;
  for (const e of G.enemies) hurtEnemy(G, e, 30);
  if (G.boss && G.boss.enter <= 0) hurtBoss(G, G.boss.max * 0.12);
  G.ev.push({ type: 'bomb' });
  return true;
}

function clearBullets(G, toStar) {
  for (const b of G.bullets) {
    if (toStar && b.y > 0 && b.y < PH) G.items.push({ k: 'c', x: b.x, y: b.y, vy: -40, auto: true });
  }
  G.bullets.length = 0;
  if (G.born) G.born.length = 0;
}

function drop(G, x, y, list) {
  for (const k of list) G.items.push({ k, x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 20, vy: -120 - Math.random() * 60 });
}

function hurtEnemy(G, e, dmg) {
  if (e.hp <= 0) return;
  e.hp -= dmg; e.flash = 0.06;
  if (e.hp <= 0) {
    const E = ENEMIES[e.kind];
    addScore(G, E.score);
    drop(G, e.x, e.y, E.drop);
    G.fx.push({ k: 'pop', x: e.x, y: e.y, t: 0, col: E.col, r: E.r });
    G.ev.push({ type: 'kill', big: e.kind === 'big' || e.kind === 'orb' });
    revenge(G, e);
  }
}
// 뒤 스테이지의 반격탄: 쓰러뜨린 자리에서 나를 향해 (폭탄 중에는 없음)
function revenge(G, e) {
  if (e.burst) { ring(G, e.x, e.y, e.burst, 125, Math.random(), { col: 1, r: 4.5 }); e.burst = 0; }
  const n = STAGES[G.stage].rev;
  if (!n || G.rush || G.bombT > 0) return;
  const d = STAGES[G.stage].d, big = ENEMIES[e.kind].hp >= 20;
  if (big) ring(G, e.x, e.y, 10 + n * 3, 100 + d * 8, Math.random(), { col: 5, r: 4.5 });
  else fanFrom(G, e.x, e.y, n, 0.2, 140 + d * 12, 5);
}
function hurtBoss(G, dmg) {
  const b = G.boss;
  if (!b || b.enter > 0 || b.pause > 0) return;
  b.hp -= dmg; b.flash = 0.05;
  if (b.hp <= 0) phaseDone(G, true);
}
function phaseDone(G, beaten) {
  const b = G.boss;
  if (beaten) addScore(G, 3000 + Math.floor(b.left) * 100);
  clearBullets(G, true); G.lasers.length = 0;
  drop(G, b.x, b.y, beaten ? ['P', 's', 's', 's', 's'] : ['s']);
  G.ev.push({ type: 'phaseEnd', beaten });
  if (b.pi + 1 < b.def.phases.length) setPhase(G, b.pi + 1);
  else {
    G.fx.push({ k: 'boom', x: b.x, y: b.y, t: 0 });
    G.boss = null; G.phase = 'clear'; G.clearT = G.rush ? 2.6 : 3.5; G.beaten++;
    addScore(G, 10000 * (G.stage + 1));
    G.ev.push({ type: 'bossdie', wake: b.def.wake });
  }
}

function addScore(G, v) {
  G.score += v;
  while (G.ext < EXTENDS.length && G.score >= EXTENDS[G.ext]) { G.ext++; G.lives++; G.ev.push({ type: 'extend' }); }
}

function die(G) {
  const p = G.p;
  G.lives--; G.miss++;
  p.dead = 1.0; p.inv = 3.5;
  G.fx.push({ k: 'boom', x: p.x, y: p.y, t: 0, small: true });
  clearBullets(G, false); G.lasers.length = 0;
  // 파워 일부 떨어뜨림
  const lost = Math.min(G.power, 1);
  G.power -= lost; G.pp = 0;
  if (lost) drop(G, p.x, p.y - 30, ['P']);
  G.ev.push({ type: 'die' });
  if (G.lives < 0) { G.lives = 0; G.over = true; G.ev.push({ type: 'lose' }); }
  else G.bombs = BOMBS; // 목숨마다 폭탄 2개로 다시 시작
}

// 입력: { mx, my } (이동 방향 -1~1) 또는 { tx, ty } (손가락 위치로 이동), focus, bomb
export function step(G, dt, inp) {
  G.ev.length = 0;
  if (G.over || G.won) return G.ev;
  G.t += dt;
  const p = G.p;
  G.focus = !!inp.focus;
  // 이동
  if (p.dead > 0) {
    p.dead -= dt;
    if (p.dead <= 0) { p.x = PW / 2; p.y = PH - 70; }
  } else {
    const sp = G.focus ? FOCUS_SPEED : SPEED;
    if (inp.tx != null) {
      const dx = inp.tx - p.x, dy = inp.ty - p.y, m = Math.hypot(dx, dy), lim = sp * 2.4 * dt;
      if (m > lim) { p.x += dx / m * lim; p.y += dy / m * lim; } else { p.x = inp.tx; p.y = inp.ty; }
    } else {
      let mx = inp.mx || 0, my = inp.my || 0; const m = Math.hypot(mx, my);
      if (m > 1) { mx /= m; my /= m; }
      p.x += mx * sp * dt; p.y += my * sp * dt;
    }
    p.x = Math.max(10, Math.min(PW - 10, p.x)); p.y = Math.max(20, Math.min(PH - 14, p.y));
    // 샷
    G.fireT -= dt;
    if (G.fireT <= 0) { G.fireT += 0.075; fireShots(G); G.ev.push({ type: 'shoot' }); }
    if (inp.bomb) bomb(G);
  }
  if (p.inv > 0) p.inv -= dt;
  if (G.bombT > 0) {
    G.bombT -= dt;
    for (const e of G.enemies) hurtEnemy(G, e, 40 * dt);
    if (G.boss) hurtBoss(G, 30 * dt);
    G.bullets.length = 0;
    for (const L of G.lasers) L.t = Math.max(L.t, L.warn + L.dur); // 폭탄은 레이저도 지움
  }

  // 진행
  if (G.phase === 'stage') {
    G.st += dt;
    while (G.si < G.script.length && G.script[G.si].t <= G.st) spawnForm(G, G.script[G.si++]);
    if (G.st >= STAGE_TIME && G.enemies.length === 0) spawnBoss(G);
    if (G.st >= STAGE_TIME + 6) { G.enemies.length = 0; spawnBoss(G); }
  } else if (G.phase === 'clear') {
    G.clearT -= dt;
    for (const it of G.items) it.auto = true;
    if (G.clearT <= 0) {
      if (G.stage + 1 < STAGES.length) { G.ev.push({ type: 'stageClear', i: G.stage }); startStage(G, G.stage + 1); }
      else { G.won = true; G.ev.push({ type: 'stageClear', i: G.stage }, { type: 'win' }); return G.ev; }
    }
  }

  // 보스
  const b = G.boss;
  G.wind = 0; G.darkT = 0; G.tintT = 0;
  if (b) {
    b.dt = dt;
    if (b.flash > 0) b.flash -= dt;
    if (b.enter > 0) { b.enter -= dt; b.y += (b.ty - b.y) * Math.min(1, dt * 3); }
    else if (b.pause > 0) { b.pause -= dt; b.x += (PW / 2 - b.x) * Math.min(1, dt * 2); }
    else {
      b.pt += dt; b.left -= dt;
      if (!b.ctl) { b.x = PW / 2 + Math.sin(b.pt * 0.6) * 70; b.y = b.ty + Math.sin(b.pt * 1.1) * 18; }
      PATTERNS[b.def.phases[b.pi].pat](G, b, dt, STAGES[G.stage].d);
      if (b.left <= 0) phaseDone(G, false);
    }
  }
  G.dark += (G.darkT - G.dark) * Math.min(1, dt * 2);
  G.tint += (G.tintT - G.tint) * Math.min(1, dt * 6);

  // 적
  for (const e of G.enemies) {
    if (e.delay > 0) { e.delay -= dt; continue; }
    e.t += dt;
    if (e.flash > 0) e.flash -= dt;
    if (e.blink > 0) e.blink -= dt;
    if (e.pf) e.pf(e, dt, G);
    else if (e.stop && e.t >= e.stop.at && !e.stopped) {
      e.vx *= 0.85; e.vy *= 0.85;
      if (e.t >= e.stop.at + e.stop.dur) { e.stopped = true; e.vx = e.stop.vx; e.vy = e.stop.vy; }
    } else { e.vx += e.ax * dt; e.vy += e.ay * dt; }
    if (e.aimDive && e.t > 0.6 && !e.dived) { // 잠깐 멈칫한 뒤 내 쪽으로 돌진
      e.dived = true; const a = aimAt(G, e.x, e.y); e.vx = Math.cos(a) * e.aimDive; e.vy = Math.max(120, Math.sin(a) * e.aimDive);
    }
    if (!e.pf) { e.x += e.vx * dt; e.y += e.vy * dt; }
    if (e.burstY && e.y >= e.burstY) { e.hp = 0; revenge(G, e); G.fx.push({ k: 'pop', x: e.x, y: e.y, t: 0, col: ENEMIES[e.kind].col, r: e.r }); continue; }
    if (e.sway) e.x += Math.cos(e.t * e.sway.f) * e.sway.a * e.sway.f * dt;
    if (e.shoot && e.y > 0 && e.y < PH * 0.75 && !(e.blink > 0)) {
      if (!Array.isArray(e.shoot)) e.shoot = [e.shoot];
      for (const sh of e.shoot) {
        if (sh.fire == null) sh.fire = -sh.first;
        sh.fire += dt;
        if (sh.fire >= 0 && (sh.times == null || sh.times > 0)) { enemyShoot(G, e, sh); sh.fire -= sh.every; if (sh.times != null) sh.times--; }
      }
    }
  }
  G.enemies = G.enemies.filter((e) => e.hp > 0 && (e.delay > 0 || (e.x > -60 && e.x < PW + 60 && e.y > -80 && e.y < PH + 40)));

  // 내 샷
  for (const s of G.shots) {
    s.t += dt;
    if (s.home) {
      let best = null, bd = 1e9;
      const targets = G.boss && G.boss.enter <= 0 ? [G.boss, ...G.enemies] : G.enemies;
      for (const e of targets) { if (e.delay > 0 || e.y < 0) continue; const d = Math.hypot(e.x - s.x, e.y - s.y); if (d < bd) { bd = d; best = e; } }
      const sp = Math.min(760, Math.hypot(s.vx, s.vy) + 900 * dt);
      let a = Math.atan2(s.vy, s.vx);
      if (best) { const ta = Math.atan2(best.y - s.y, best.x - s.x); let da = ta - a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; a += Math.max(-7 * dt, Math.min(7 * dt, da)); }
      else a += (-Math.PI / 2 - a) * Math.min(1, dt * 4);
      s.vx = Math.cos(a) * sp; s.vy = Math.sin(a) * sp;
    }
    s.x += s.vx * dt; s.y += s.vy * dt;
    for (const e of G.enemies) {
      if (e.delay > 0 || e.hp <= 0) continue;
      if (Math.abs(e.x - s.x) < e.r + s.r && Math.abs(e.y - s.y) < e.r + s.r) { hurtEnemy(G, e, s.dmg); s.hit = true; break; }
    }
    if (!s.hit && b && b.enter <= 0 && Math.abs(b.x - s.x) < 30 && Math.abs(b.y - s.y) < 34) { hurtBoss(G, s.dmg); s.hit = true; if (G.score % 7 === 0) G.ev.push({ type: 'bossHit' }); G.score += 1; }
  }
  G.shots = G.shots.filter((s) => !s.hit && s.y > -30 && s.y < PH + 30 && s.x > -30 && s.x < PW + 30 && s.t < 3);

  // 적 탄
  const alive = p.dead <= 0;
  G.born = [];
  for (const u of G.bullets) {
    u.t += dt;
    if (u.halt && u.halt.left > 0) { // 멈춘 탄 (멈춘 채로도 아파요)
      u.halt.left -= dt;
      if (u.halt.left <= 0) {
        const re = u.halt.re;
        if (re) {
          const a = re === 'aim' ? aimAt(G, u.x, u.y) : Math.random() * Math.PI * 2, sp = re === 'aim' ? 95 : 65 + Math.random() * 60;
          u.vx = Math.cos(a) * sp; u.vy = Math.sin(a) * sp; u.acc = 0; u.turn = 0; u.grav = 0; u.redir = null; u.orb = null; u.col = re === 'aim' ? 0 : 2;
        }
      }
    } else if (u.orb) { // 원 궤도
      const c = u.orb;
      if (c.f && c.f === G.boss) { c.cx = c.f.x; c.cy = c.f.y; }
      c.a += c.da * dt; c.r += c.dr * dt;
      const nx = c.cx + Math.cos(c.a) * c.r, ny = c.cy + Math.sin(c.a) * c.r;
      u.vx = (nx - u.x) / dt; u.vy = (ny - u.y) / dt; u.x = nx; u.y = ny;
    } else {
      if (u.acc) {
        let sp = Math.max(0, Math.hypot(u.vx, u.vy) + u.acc * dt); if (u.max) sp = Math.min(u.max, sp);
        const a = Math.atan2(u.vy, u.vx);
        u.vx = Math.cos(a) * sp; u.vy = Math.sin(a) * sp;
      }
      if (u.redir && u.t >= u.redir.at) {
        const R = u.redir, a = R.a != null ? R.a : aimAt(G, u.x, u.y);
        u.vx = Math.cos(a) * R.spd; u.vy = Math.sin(a) * R.spd; u.acc = 0; u.redir = null; u.col = R.col ?? 0;
      }
      if (u.turn) { // 휘어지는 탄 (초당 각도)
        const a = Math.atan2(u.vy, u.vx) + u.turn * dt, sp = Math.hypot(u.vx, u.vy);
        u.vx = Math.cos(a) * sp; u.vy = Math.sin(a) * sp;
        if (u.turnFor && u.t >= u.turnFor) u.turn = 0;
      }
      if (u.grav) { u.vy += u.grav * dt; if (u.gmax && u.vy > u.gmax) u.vy = u.gmax; }
      if (u.wind) u.vx += G.wind * 1.1 * dt;
      u.x += u.vx * dt; u.y += u.vy * dt;
      if (u.wob) u.x += Math.cos(u.t * u.wob.f + u.wob.p) * u.wob.a * dt;
      if (u.bounce && ((u.x < 5 && u.vx < 0) || (u.x > PW - 5 && u.vx > 0))) { u.vx = -u.vx; u.bounce--; } // 옆 벽에서 튕기는 탄
      if (u.vb && u.y < 5 && u.vy < 0) { u.vy = -u.vy; u.vb--; } // 천장에서 튕기는 탄
    }
    if (u.split && u.t >= u.split.at) { // 터지는 탄
      const S = u.split; u.gone = true;
      ring(G, u.x, u.y, S.n, S.spd, S.aim ? aimAt(G, u.x, u.y) : Math.random() * Math.PI, { col: S.col, r: S.r });
      continue;
    }
    if (alive) {
      const dx = u.x - p.x, dy = u.y - p.y, d2 = dx * dx + dy * dy;
      if (!u.gz && d2 < (GRAZE_R + u.r) ** 2) { u.gz = true; G.graze++; addScore(G, 20); G.ev.push({ type: 'graze', x: u.x, y: u.y }); }
      if (d2 < (HIT_R + u.r * 0.7) ** 2 && p.inv <= 0) { die(G); break; }
    }
  }
  const born = G.born; G.born = null;
  G.bullets = G.bullets.filter((u) => !u.gone && u.x > -20 && u.x < PW + 20 && u.y > (u.grav || u.halt ? -320 : -40) && u.y < PH + 20);
  for (const u of born) G.bullets.push(u);

  // 레이저
  for (const L of G.lasers) {
    if (L.follow) {
      const f = L.follow;
      if ((f.hp != null && f.hp <= 0) || (f.def && G.boss !== f)) { L.gone = true; continue; }
      L.x = f.x; L.y = f.y;
    }
    const on = L.t >= L.warn;
    if (on || L.spinWarn) L.a += L.spin * dt;
    L.t += dt;
    if (L.t >= L.warn + L.dur) { L.gone = true; continue; }
    if (on && p.dead <= 0) {
      const ex = Math.cos(L.a), ey = Math.sin(L.a), qx = p.x - L.x, qy = p.y - L.y;
      const along = qx * ex + qy * ey;
      if (along > 0 && along < L.len) {
        const off = Math.abs(qx * ey - qy * ex);
        if (off < L.w * 0.42 + HIT_R && p.inv <= 0) { die(G); }
        else if (off < L.w * 0.5 + GRAZE_R && Math.random() < dt * 8) { G.graze++; addScore(G, 20); }
      }
    }
  }
  G.lasers = G.lasers.filter((L) => !L.gone);
  // 몸통 박치기
  if (p.dead <= 0 && p.inv <= 0) {
    for (const e of G.enemies) if (!(e.delay > 0) && Math.hypot(e.x - p.x, e.y - p.y) < e.r * 0.7 + HIT_R) { die(G); break; }
  }

  // 아이템
  const autoAll = p.dead <= 0 && p.y < COLLECT_Y;
  for (const it of G.items) {
    if ((it.auto || autoAll) && p.dead <= 0) {
      it.auto = true;
      const dx = p.x - it.x, dy = p.y - it.y, m = Math.hypot(dx, dy) || 1;
      it.x += dx / m * 520 * dt; it.y += dy / m * 520 * dt;
    } else {
      it.vy = Math.min(110, it.vy + 260 * dt); it.y += it.vy * dt;
      if (p.dead <= 0 && Math.hypot(p.x - it.x, p.y - it.y) < 40) it.auto = true;
    }
    if (p.dead <= 0 && Math.hypot(p.x - it.x, p.y - it.y) < 16) {
      it.got = true;
      if (it.k === 'p' || it.k === 'P') {
        if (G.power >= POWER_MAX) addScore(G, 300);
        else { G.pp += it.k === 'P' ? P_PER_LEVEL : 1; if (G.pp >= P_PER_LEVEL) { G.pp -= P_PER_LEVEL; G.power++; G.ev.push({ type: 'powerUp' }); } }
      } else if (it.k === 's') addScore(G, Math.round(500 + Math.max(0, (PH - it.y)) * 1.5));
      else if (it.k === 'c') addScore(G, 50);
      G.ev.push({ type: 'item', k: it.k });
    }
  }
  G.items = G.items.filter((it) => !it.got && it.y < PH + 20);

  // 효과
  for (const f of G.fx) f.t += dt;
  G.fx = G.fx.filter((f) => f.t < (f.k === 'boom' ? 1.2 : 0.5));
  return G.ev;
}

export { PATTERNS, BCOL };
