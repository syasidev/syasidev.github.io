// 게임 진행: 떨어뜨리기, 받기, 콤보, 체력, 통통함 (그림 없음 — 노드에서도 돌아간다)
import {
  VW, GROUND, CATCH_Y, MAX_HP, FOODS, BADS, SPECIALS, MAGNET_T, SLOW_T,
  weightStep, fallSpeed, spawnGap, badChance, SPECIAL_CHANCE, comboMul
} from './data.js';

const PLAYER_SPEED = 560; // 초당 논리 단위
const BASE_W = 64;        // 받는 폭 (입 주변)

function pickWeighted(table, mod) {
  let sum = 0;
  const ks = Object.keys(table);
  const ws = ks.map((k) => { const w = table[k].f * (mod ? mod(k) : 1); sum += w; return w; });
  let r = Math.random() * sum;
  for (let i = 0; i < ks.length; i++) { r -= ws[i]; if (r <= 0) return ks[i]; }
  return ks[ks.length - 1];
}

export function newGame(top = -40) {
  return {
    top, t: 0, over: false, overT: 0,
    score: 0, combo: 0, maxCombo: 0, eaten: 0, golds: 0, missed: 0,
    hp: MAX_HP, weight: 0,
    px: VW / 2, pvx: 0, face: 1, target: null, keyDir: 0,
    items: [], parts: [], texts: [],
    spawnT: 1.0, magnet: 0, slow: 0,
    hurtT: 0, eatT: 0, shake: 0, flash: 0, nextId: 1
  };
}

export function catchWidth(G) { return BASE_W * weightStep(G.weight).width; }

function spawn(G) {
  const t = G.t;
  let kind, id, def;
  const r = Math.random();
  if (r < badChance(t)) {
    kind = 'bad';
    id = pickWeighted(BADS, (k) => (k === 'bomb' && t < 20 ? 0 : 1));
    def = BADS[id];
  } else if (r < badChance(t) + SPECIAL_CHANCE) {
    kind = 'special';
    id = pickWeighted(SPECIALS, (k) => (k === 'heart' ? (G.hp < MAX_HP ? 1.4 : 0) : (k === 'magnet' && G.magnet > 0) || (k === 'clock' && G.slow > 0) ? 0 : 1));
    def = SPECIALS[id];
  } else {
    kind = 'food';
    id = pickWeighted(FOODS, (k) => (k === 'salad' ? (G.weight >= 40 ? 3.5 : 0.6) : 1));
    def = FOODS[id];
  }
  const x = 34 + Math.random() * (VW - 68);
  const v = fallSpeed(t) * (0.85 + Math.random() * 0.3) * (kind === 'bad' && id === 'tack' ? 1.12 : 1);
  G.items.push({
    uid: G.nextId++, kind, id, r: def.r, x, y: G.top - def.r, v,
    rot: (Math.random() - 0.5) * 0.6, spin: (Math.random() - 0.5) * 2.2,
    sway: kind === 'food' && Math.random() < 0.25 ? 18 + Math.random() * 20 : 0, ph: Math.random() * 6
  });
}

function addText(G, text, x, y, o = {}) {
  G.texts.push({ text, x, y, t: 0, life: o.life || 0.9, color: o.color || '#fff', big: !!o.big });
}

function burst(G, x, y, color, n = 8, sp = 160) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = sp * (0.4 + Math.random() * 0.8);
    G.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, t: 0, life: 0.5 + Math.random() * 0.3, color, r: 3 + Math.random() * 3 });
  }
}

const FOOD_COLOR = { apple: '#ff5a5a', straw: '#ff4d6d', banana: '#ffd84a', onigiri: '#ffffff', fish: '#e39b52', donut: '#ff9ec7', burger: '#d9913f', cake: '#fff1c9', salad: '#6fd06a' };

function eat(G, it) {
  const ev = { type: it.kind, id: it.id };
  if (it.kind === 'bad') {
    const def = BADS[it.id];
    G.hp = Math.max(0, G.hp - def.dmg);
    if (G.combo >= 5) addText(G, '콤보 끊김', G.px, CATCH_Y - 70, { color: '#ffb0b0' });
    G.combo = 0;
    G.hurtT = 0.6; G.shake = it.id === 'bomb' ? 0.45 : 0.25; G.flash = 0.35;
    addText(G, (it.id === 'bomb' ? '펑! ' : '으악! ') + '-' + def.dmg, G.px, CATCH_Y - 40, { color: '#ff6b6b', big: true });
    burst(G, it.x, it.y, it.id === 'bomb' ? '#ffb347' : '#9aa0aa', it.id === 'bomb' ? 18 : 8, it.id === 'bomb' ? 260 : 140);
    if (G.hp <= 0) { G.over = true; }
    return ev;
  }
  G.eatT = 0.25;
  G.combo++; G.eaten++;
  G.maxCombo = Math.max(G.maxCombo, G.combo);
  const mul = comboMul(G.combo);
  if (it.kind === 'food') {
    const def = FOODS[it.id];
    const before = weightStep(G.weight).name;
    G.weight = Math.max(0, Math.min(100, G.weight + def.w));
    const after = weightStep(G.weight).name;
    const gain = def.pts * mul;
    G.score += gain;
    addText(G, '+' + gain, it.x, it.y - 10, { color: mul > 1 ? '#ffe27a' : '#fff' });
    if (it.id === 'salad') addText(G, '가벼워졌다!', G.px, CATCH_Y - 70, { color: '#8af08a' });
    else if (before !== after) addText(G, after === '통통' ? '통통해졌다!' : '빵빵해졌다!', G.px, CATCH_Y - 70, { color: '#ffc27a', big: true });
    burst(G, it.x, it.y, FOOD_COLOR[it.id] || '#fff', 7);
  } else {
    const def = SPECIALS[it.id];
    if (it.id === 'gold') {
      const gain = def.pts * mul;
      G.score += gain; G.golds++;
      addText(G, '황금! +' + gain, it.x, it.y - 10, { color: '#ffd84a', big: true });
      burst(G, it.x, it.y, '#ffd84a', 16, 220);
    } else if (it.id === 'heart') {
      G.hp = Math.min(MAX_HP, G.hp + 1);
      addText(G, '체력 +1', it.x, it.y - 10, { color: '#ff8fb5', big: true });
      burst(G, it.x, it.y, '#ff8fb5', 10);
    } else if (it.id === 'magnet') {
      G.magnet = MAGNET_T;
      addText(G, '자석!', it.x, it.y - 10, { color: '#ff7a7a', big: true });
      burst(G, it.x, it.y, '#ff7a7a', 10);
    } else if (it.id === 'clock') {
      G.slow = SLOW_T;
      addText(G, '느릿느릿~', it.x, it.y - 10, { color: '#9fd8ff', big: true });
      burst(G, it.x, it.y, '#9fd8ff', 10);
    }
  }
  if (G.combo > 0 && G.combo % 10 === 0) addText(G, G.combo + ' 콤보! ×' + comboMul(G.combo), VW / 2, CATCH_Y - 260, { color: '#ffe27a', big: true, life: 1.2 });
  return ev;
}

// dt 초만큼 진행. 일어난 일 목록을 돌려준다 (소리·효과용)
export function step(G, dt) {
  const evs = [];
  // 효과는 끝난 뒤에도 흘러가게
  for (const p of G.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
  G.parts = G.parts.filter((p) => p.t < p.life);
  for (const tx of G.texts) { tx.t += dt; tx.y -= 40 * dt; }
  G.texts = G.texts.filter((tx) => tx.t < tx.life);
  G.shake = Math.max(0, G.shake - dt);
  G.flash = Math.max(0, G.flash - dt);
  G.hurtT = Math.max(0, G.hurtT - dt);
  G.eatT = Math.max(0, G.eatT - dt);
  if (G.over) { G.overT += dt; return evs; }

  G.t += dt;
  G.magnet = Math.max(0, G.magnet - dt);
  G.slow = Math.max(0, G.slow - dt);
  G.weight = Math.max(0, G.weight - 0.5 * dt);

  // 움직이기
  const ws = weightStep(G.weight);
  const maxV = PLAYER_SPEED * ws.speed;
  let want = 0;
  if (G.keyDir) { want = G.keyDir * maxV; G.target = null; }
  else if (G.target != null) {
    const d = G.target - G.px;
    want = Math.abs(d) < 2 ? 0 : Math.sign(d) * Math.min(maxV, Math.abs(d) * 14);
  }
  const acc = 4200 * ws.speed;
  if (G.pvx < want) G.pvx = Math.min(want, G.pvx + acc * dt);
  else if (G.pvx > want) G.pvx = Math.max(want, G.pvx - acc * dt);
  G.px += G.pvx * dt;
  const half = catchWidth(G) / 2;
  if (G.px < half) { G.px = half; G.pvx = 0; }
  if (G.px > VW - half) { G.px = VW - half; G.pvx = 0; }
  if (Math.abs(G.pvx) > 20) G.face = Math.sign(G.pvx);

  // 떨어뜨리기
  G.spawnT -= dt;
  if (G.spawnT <= 0) {
    spawn(G);
    if (G.t > 70 && Math.random() < Math.min(0.35, (G.t - 70) / 200)) spawn(G);
    G.spawnT = spawnGap(G.t) * (0.8 + Math.random() * 0.4);
  }
  const slowMul = G.slow > 0 ? 0.5 : 1;
  const cw = catchWidth(G);
  for (const it of G.items) {
    const py = it.y;
    it.y += it.v * slowMul * dt;
    it.rot += it.spin * dt;
    if (it.sway) { it.ph += dt * 3; it.x += Math.cos(it.ph) * it.sway * dt * 3; it.x = Math.max(24, Math.min(VW - 24, it.x)); }
    if (G.magnet > 0 && it.kind !== 'bad' && it.y < CATCH_Y && it.y > G.top) {
      const d = G.px - it.x;
      if (Math.abs(d) < 240) it.x += Math.sign(d) * Math.min(Math.abs(d), 340 * dt);
    }
    // 입 높이를 지나는 순간 받기 판정
    if (!it.done && py < CATCH_Y && it.y >= CATCH_Y - it.r * 0.3) {
      if (Math.abs(it.x - G.px) < cw / 2 + it.r * 0.55) {
        it.done = true;
        evs.push(eat(G, it));
        continue;
      }
    }
    if (!it.done && it.y >= GROUND - it.r * 0.4) {
      it.done = true;
      if (it.kind === 'food' || it.id === 'gold') {
        G.missed++;
        if (G.combo >= 5) addText(G, '콤보 끊김', it.x, GROUND - 40, { color: '#ffb0b0' });
        G.combo = 0;
        burst(G, it.x, GROUND - 6, '#c9b8a0', 5, 90);
        evs.push({ type: 'miss', id: it.id });
      } else if (it.id === 'bomb') {
        burst(G, it.x, GROUND - 8, '#ffb347', 14, 200);
        evs.push({ type: 'boom' });
      } else {
        burst(G, it.x, GROUND - 6, '#b0b4bc', 4, 70);
      }
    }
  }
  G.items = G.items.filter((it) => !it.done);
  return evs;
}
