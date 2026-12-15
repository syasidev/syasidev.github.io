// 케모미미 카페: 하루 영업 진행 (노드에서도 돌아감)
import { MENU, STATIONS, GUESTS, DAY_LEN, spawnEvery, patience } from './data.js';

export function menuFor(day) { return Object.keys(MENU).filter((k) => MENU[k].day <= day); }

// 오늘 쓸 기계 목록
export function stationList(day, up) {
  const m = menuFor(day), out = [];
  const add = (type) => out.push({ type, state: 'idle', t: 0 });
  add('coffee'); if (up.coffee2) add('coffee');
  if (m.includes('latte')) add('milk');
  if (m.includes('tea')) add('tea');
  if (m.includes('smoothie')) add('blender');
  if (m.includes('croissant')) { add('oven'); if (up.oven2) add('oven'); }
  add('cookie');
  if (m.includes('cake')) add('cake');
  add('trash');
  return out;
}

export function newDay(day, up, rnd = Math.random) {
  return {
    day, up, rnd, t: 0, open: true, money: 0, tips: 0, served: 0, angry: 0, streak: 0,
    menu: menuFor(day), stations: stationList(day, up), tray: [],
    trayMax: up.tray5 ? 5 : up.tray4 ? 4 : 3,
    slots: up.seat5 ? 5 : up.seat4 ? 4 : 3,
    custs: [], nextSpawn: 1.5, ev: [], over: false, gid: 0
  };
}

function makeOrder(G) {
  const m = G.menu, r = G.rnd;
  let n = 1;
  if (r() < 0.3 + G.day * 0.035) n++;
  if (G.day >= 4 && r() < 0.08 + G.day * 0.025) n++;
  const order = [];
  for (let i = 0; i < n; i++) {
    // 새 메뉴가 조금 더 자주 나오게
    const k = r() < 0.3 ? m[m.length - 1 - Math.floor(r() * Math.min(2, m.length))] : m[Math.floor(r() * m.length)];
    order.push(k);
  }
  return order;
}

function freeSlot(G) {
  for (let s = 0; s < G.slots; s++) if (!G.custs.some((c) => c.slot === s && c.state !== 'leave')) return s;
  return -1;
}

export function step(G, dt) {
  G.ev.length = 0;
  if (G.over) return G.ev;
  G.t += dt;
  const decor = (G.up.decor1 ? 1 : 0) + (G.up.decor2 ? 1 : 0);
  // 손님 오기
  if (G.t < DAY_LEN) {
    G.nextSpawn -= dt;
    if (G.nextSpawn <= 0) {
      const s = freeSlot(G);
      if (s >= 0) {
        const pm = patience(G.day, decor) * (0.9 + G.rnd() * 0.25);
        const order = makeOrder(G);
        G.custs.push({ id: G.gid++, pal: GUESTS[Math.floor(G.rnd() * GUESTS.length)], slot: s, order, got: order.map(() => false), pat: pm + order.length * 4, max: pm + order.length * 4, state: 'walk', walk: 0, x: -1, mood: 0 });
        G.nextSpawn = spawnEvery(G.day, G.up.sign) * (0.75 + G.rnd() * 0.5);
        G.ev.push({ type: 'enter' });
      } else G.nextSpawn = 0.6;
    }
  } else if (G.open) { G.open = false; G.ev.push({ type: 'close' }); }
  // 손님
  for (const c of G.custs) {
    if (c.state === 'walk') { c.walk += dt * 1.6; if (c.walk >= 1) { c.walk = 1; c.state = 'wait'; } }
    else if (c.state === 'wait') {
      c.pat -= dt;
      if (c.pat <= 0) { c.state = 'leave'; c.walk = 0; c.mood = -1; G.angry++; G.streak = 0; G.ev.push({ type: 'angry', c }); }
    } else if (c.state === 'leave') c.walk += dt * 1.4;
  }
  G.custs = G.custs.filter((c) => !(c.state === 'leave' && c.walk >= 1));
  // 기계
  const fast = G.up.fast ? 0.7 : 1;
  for (const s of G.stations) {
    const S = STATIONS[s.type];
    if (s.state === 'busy') {
      s.t += dt;
      const need = S.time * (s.type === 'oven' ? 1 : fast);
      if (s.t >= need) { s.state = 'ready'; s.t = 0; G.ev.push({ type: 'ready', s }); }
    } else if (s.state === 'ready' && S.burn) {
      s.t += dt;
      if (s.t >= S.burn) { s.state = 'burnt'; s.t = 0; G.ev.push({ type: 'burnt', s }); }
    }
  }
  // 문 닫은 뒤 손님이 다 가면 끝
  if (!G.open && !G.custs.some((c) => c.state !== 'leave')) { G.over = true; G.ev.push({ type: 'end' }); }
  return G.ev;
}

// 기계 누르기. 돌려주는 값: 무슨 일이 있었는지 문자열 (소리용)
export function useStation(G, i) {
  const s = G.stations[i]; if (!s) return null;
  const S = STATIONS[s.type];
  if (S.kind === 'trash') { if (!G.tray.length) return null; G.tray.pop(); return 'trash'; }
  if (S.kind === 'take') { if (G.tray.length >= G.trayMax) return 'full'; G.tray.push(S.item); return 'take'; }
  if (S.kind === 'mix') {
    const k = G.tray.indexOf(S.from);
    if (k < 0) return 'need';
    G.tray[k] = S.to; return 'mix';
  }
  // brew
  if (s.state === 'idle') { s.state = 'busy'; s.t = 0; return 'start'; }
  if (s.state === 'ready') { if (G.tray.length >= G.trayMax) return 'full'; G.tray.push(S.item); s.state = 'idle'; s.t = 0; return 'take'; }
  if (s.state === 'burnt') { s.state = 'idle'; s.t = 0; return 'clean'; }
  return 'busy';
}

// 쟁반의 물건 하나 버리기
export function dropTray(G, k) { if (k < 0 || k >= G.tray.length) return false; G.tray.splice(k, 1); return true; }

// 손님에게 내주기. 돌려주는 값: { gave, paid, tip } 또는 null
export function serve(G, c) {
  if (!c || c.state !== 'wait') return null;
  let gave = 0;
  for (let k = 0; k < c.order.length; k++) {
    if (c.got[k]) continue;
    const j = G.tray.indexOf(c.order[k]);
    if (j >= 0) { G.tray.splice(j, 1); c.got[k] = true; gave++; }
  }
  if (!gave) return { gave: 0 };
  c.pat = Math.min(c.max, c.pat + 3 * gave);
  if (c.got.every(Boolean)) {
    const price = c.order.reduce((a, k) => a + MENU[k].price, 0);
    const ratio = c.pat / c.max;
    let tip = ratio > 0.66 ? Math.ceil(price * 0.3) : ratio > 0.33 ? Math.ceil(price * 0.1) : 0;
    if (G.up.tip) tip = Math.ceil(tip * 1.5);
    G.streak++;
    if (G.streak >= 5 && G.streak % 5 === 0) tip += 5;
    G.money += price + tip; G.tips += tip; G.served++;
    c.state = 'leave'; c.walk = 0; c.mood = 1;
    return { gave, paid: price, tip, streak: G.streak };
  }
  return { gave };
}
