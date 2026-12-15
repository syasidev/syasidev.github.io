// 케모미미 낚시 일기: 낚시 진행 (노드에서도 돌아감). 물속 좌표는 x 0~1, d(깊이) 0~1
import { FISH, RODS, BAITS } from './data.js';

const RW = [0, 60, 30, 13, 5, 1.3]; // 희귀도별 기본 가중치

export function newSession(spot, rodI, baitI, rnd = Math.random) {
  const G = { spot, rod: RODS[rodI], bait: BAITS[baitI], rnd, phase: 'idle', pow: 0, powDir: 1, hook: null, fish: [], target: null, fight: null, result: null, ev: [], t: 0 };
  for (let i = 0; i < 6; i++) spawnFish(G, true);
  return G;
}

function pickFish(G) {
  const list = FISH.filter((F) => F.spot === G.spot);
  const w = list.map((F) => RW[F.rar] * (F.rar >= 3 ? Math.pow(G.bait.rare, F.rar - 2) : 1));
  let s = w.reduce((a, b) => a + b, 0) * G.rnd();
  for (let i = 0; i < list.length; i++) { s -= w[i]; if (s <= 0) return list[i]; }
  return list[0];
}

function spawnFish(G, anywhere) {
  const F = pickFish(G), r = G.rnd;
  const sf = Math.pow(r(), 1.6); // 작은 게 더 흔함
  const dir = r() < 0.5 ? -1 : 1;
  G.fish.push({
    F, sf, size: Math.round((F.size[0] + (F.size[1] - F.size[0]) * sf) * 10) / 10,
    x: anywhere ? 0.1 + r() * 0.85 : (dir > 0 ? -0.1 : 1.1), d: F.depth[0] + (F.depth[1] - F.depth[0]) * r(),
    dir, sp: 0.03 + r() * 0.05 + F.str * 0.03, state: 'swim', t: r() * 10, nib: 0, nt: 0
  });
}

// 누르기 시작 (기 모으기)
export function pressDown(G) {
  G.ev.length = 0;
  if (G.phase === 'idle') { G.phase = 'charge'; G.pow = 0; G.powDir = 1; return 'charge'; }
  if (G.phase === 'wait') {
    // 입질 전에 당기면: 물고기가 놀라 도망, 그냥 거둬들임
    if (G.target && G.target.state === 'nibble') { G.target.state = 'flee'; G.target = null; return 'scare'; }
    G.phase = 'idle'; G.hook = null; if (G.target) { G.target.state = 'swim'; G.target = null; } return 'reelin';
  }
  if (G.phase === 'bite') { startFight(G); return 'hook'; }
  if (G.phase === 'fight') { G.fight.hold = true; return 'hold'; }
  return null;
}
export function pressUp(G) {
  if (G.phase === 'charge') {
    G.phase = 'cast'; G.castT = 0;
    G.hook = { x: 0.22 + G.pow * 0.7, d: 0, ty: 0.12 + G.pow * 0.86 };
    return 'cast';
  }
  if (G.phase === 'fight') G.fight.hold = false;
  return null;
}

function startFight(G) {
  const f = G.target;
  G.phase = 'fight';
  G.fight = { f, T: 0.2, P: 0.25, pull: 0, pt: 0, burst: 0, nextBurst: 1.5 + G.rnd() * 1.5, hold: true, wt: f.F.wt * (0.8 + 0.4 * f.sf) };
  f.state = 'hooked';
}

export function step(G, dt) {
  G.ev.length = 0;
  G.t += dt;
  const r = G.rnd;
  // 물고기 헤엄
  for (const f of G.fish) {
    f.t += dt;
    if (f.state === 'swim') {
      f.x += f.dir * f.sp * dt;
      f.d += Math.sin(f.t * 0.8) * 0.01 * dt;
      f.d = Math.max(f.F.depth[0], Math.min(f.F.depth[1], f.d));
    } else if (f.state === 'approach') {
      const h = G.hook, dx = h.x - f.x, dd = h.d - f.d, m = Math.hypot(dx, dd);
      f.dir = dx > 0 ? 1 : -1;
      if (m < 0.025) { f.state = 'nibble'; f.nib = 1 + Math.floor(r() * 3); f.nt = 0.6 + r() * 0.6; }
      else { const v = 0.08 * dt; f.x += dx / m * Math.min(v, m); f.d += dd / m * Math.min(v, m); }
    } else if (f.state === 'nibble') {
      f.nt -= dt * G.bait.speed;
      if (f.nt <= 0) {
        f.nib--;
        if (f.nib > 0) { f.nt = 0.5 + r() * 0.7; G.ev.push({ type: 'nibble' }); }
        else { G.phase = 'bite'; G.biteT = G.rod.bite; G.ev.push({ type: 'bite' }); f.state = 'bite'; }
      }
    } else if (f.state === 'flee') {
      f.x += f.dir * 0.4 * dt;
    }
  }
  G.fish = G.fish.filter((f) => f.state === 'hooked' || f.state === 'bite' || f.state === 'nibble' || f.state === 'approach' || (f.x > -0.15 && f.x < 1.15));
  while (G.fish.filter((f) => f.state !== 'flee').length < 6) spawnFish(G, false);

  switch (G.phase) {
    case 'charge':
      G.pow += G.powDir * dt * 0.9;
      if (G.pow >= 1) { G.pow = 1; G.powDir = -1; } else if (G.pow <= 0) { G.pow = 0; G.powDir = 1; }
      break;
    case 'cast':
      G.castT += dt;
      if (G.castT >= 0.6) { G.phase = 'wait'; G.waitT = 0; G.ev.push({ type: 'splash' }); }
      break;
    case 'wait': {
      const h = G.hook;
      h.d += Math.sign(h.ty - h.d) * Math.min(Math.abs(h.ty - h.d), dt * 0.35);
      G.waitT += dt;
      if (!G.target) {
        for (const f of G.fish) {
          if (f.state !== 'swim') continue;
          const m = Math.hypot(f.x - h.x, (f.d - h.d) * 1.6);
          if (m < 0.2 && r() < dt * 0.55 * G.bait.speed) { f.state = 'approach'; G.target = f; break; }
        }
      }
      break;
    }
    case 'bite':
      G.biteT -= dt;
      if (G.biteT <= 0) {
        // 미끼만 먹고 도망
        if (G.target) { G.target.state = 'flee'; G.target = null; }
        G.phase = 'wait'; G.ev.push({ type: 'miss' });
      }
      break;
    case 'fight': {
      const fi = G.fight, f = fi.f, F = f.F, rod = G.rod;
      fi.pt += dt;
      fi.nextBurst -= dt;
      if (fi.nextBurst <= 0) { fi.burst = 0.7 + r() * 0.6; fi.nextBurst = 1.4 + r() * 2.2; G.ev.push({ type: 'burst' }); }
      if (fi.burst > 0) fi.burst -= dt;
      fi.pull = F.str * (0.45 + 0.35 * Math.abs(Math.sin(fi.pt * 1.7))) * (fi.burst > 0 ? 1.6 : 1);
      if (fi.hold) {
        fi.T += dt * (0.22 + fi.pull * 0.95) / rod.tough;
        fi.P += dt * rod.reel * Math.max(0.15, 1 - fi.pull * 0.6) / fi.wt;
      } else {
        fi.T -= dt * 0.75;
        fi.P -= dt * fi.pull * 0.12;
      }
      fi.T = Math.max(0, fi.T);
      // 물고기 위치: 진행도에 따라 수면 쪽으로
      f.x = G.hook.x + Math.sin(fi.pt * 3) * 0.03 * (1 + fi.pull); f.d = G.hook.d * (1 - fi.P) ;
      if (fi.T >= 1) { G.phase = 'lost'; G.result = { lost: 'snap', f }; f.state = 'flee'; G.target = null; G.ev.push({ type: 'snap' }); }
      else if (fi.P <= 0) { G.phase = 'lost'; G.result = { lost: 'escape', f }; f.state = 'flee'; G.target = null; G.ev.push({ type: 'escape' }); }
      else if (fi.P >= 1) {
        G.phase = 'caught'; G.result = { f, price: Math.max(1, Math.round(F.price * (0.7 + 0.6 * f.sf))) };
        G.fish = G.fish.filter((x) => x !== f); G.target = null; G.ev.push({ type: 'caught' });
      }
      break;
    }
  }
  return G.ev;
}

// 결과 창을 닫고 다시 기다림 상태로
export function reset(G) { G.phase = 'idle'; G.hook = null; G.fight = null; G.result = null; G.target = null; }
