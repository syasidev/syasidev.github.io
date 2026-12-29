// 보스 시험: node games/kemo-castle/tools/bossbot.mjs [판 수] — 죽지 않는 단순한 봇이 보스마다 이기는 데 걸린 시간과 1분에 맞은 횟수 (난이도 눈대중)
import * as G from '../js/game.js';
import { ROOMS } from '../js/rooms.js';
const ORD = ['kongi','nabi','miyu','bori','poko','koko','toto','momo'];
const SET = { a5: [0, 0, 'stick', 0], b6: [1, 1, 'claw', 0], c7: [2, 2, 'spear', 1], d6: [3, 4, 'greatsword', 1], e5: [4, 5, 'greatsword', 2], e8: [5, 6, 'hammer', 2], f8: [6, 8, 'starsword', 1], g3: [8, 11, 'starsword', 3] };
const N = +process.argv[2] || 12;
for (const [id, [st, hs, wpn, lv]] of Object.entries(SET)) {
  let win = 0, tsum = 0, hits = 0; const SRC = {};
  for (let k = 0; k < N; k++) {
    const g = G.makeGame({ friends: ORD.slice(0, st), hs, weapon: wpn, weapons: { stick: 0, [wpn]: lv }, visited: [] });
    const r = g.world.byId[id], e = r.ents.find((q) => q.t === 'boss');
    G.enterRoom(g, r, true);
    const f = r.ents.find((q) => q.t === 'friend') || e;
    g.p.x = (id === 'e5' ? r.x0 + 6 : e.x + 5); g.p.y = (id === 'e5' ? f.y : e.y) + 1 - 1.45; g.p.hp = G.maxHp(g);
    let T = 0, done = false, dead = false, jumpHeld = 0;
    while (T < 60 * 400) {
      T++;
      const p = g.p, b = g.boss;
      const inp = { x: 0, y: 0, jump: false, held: jumpHeld > 0, dash: false, attack: false, skill: false, heal: false };
      if (jumpHeld > 0) jumpHeld--;
      if (b && !b.dying) {
        const px = p.x + p.w / 2, py = p.y + p.h / 2, bx = b.x + b.w / 2, by = b.y + b.h / 2, dx = bx - px;
        const reach = G.weaponStats(g).reach;
        // 위험 피하기
        let threat = false;
        for (const s of g.shots) { if (s.from !== 'f' || s.delay > 0) continue; const ddx = s.x - px, ddy = s.y - py; if (Math.hypot(ddx, ddy) < 3 && (ddx * s.vx + ddy * s.vy) < 0) threat = true; }
        let inZone = null;
        for (const z of g.zones) if (z.warn > 0 && z.dmg && px > z.x - 0.4 && px < z.x + z.w + 0.4 && py > z.y - 1 && py < z.y + z.h + 1) inZone = z;
        if (inZone) { const l = px - inZone.x, rr = inZone.x + inZone.w - px; inp.x = l < rr ? -1 : 1; if (inZone.w > 8) { inp.jump = p.ground; jumpHeld = 20; inp.held = true; } else inp.dash = true; }
        else if (threat && Math.random() < 0.7) { inp.jump = p.ground || p.jumps > 0; jumpHeld = 12; inp.held = true; inp.x = -Math.sign(dx); }
        else {
          const open = !b.mv || b.mv.name === 'rest' || b.intro > 0 || (b.mv.t > 0.9);
          const far = open ? reach + b.w / 2 - 0.2 : 4.5 + b.w / 2;
          const want = Math.abs(dx) > far ? Math.sign(dx) : (Math.abs(dx) < far - 1.2 ? -Math.sign(dx) || 1 : 0);
          inp.x = want;
          if (Math.abs(dx) < reach + b.w / 2 + 0.3) {
            if (by < py - 1.6) { inp.y = -1; if (p.ground && Math.random() < 0.08) { inp.jump = true; jumpHeld = 18; } }
            inp.attack = true; if (want === 0) inp.x = 0; p.face = Math.sign(dx) || p.face;
          }
          if (by < py - 2.5 && p.ground && Math.random() < 0.03) { inp.jump = true; jumpHeld = 18; }
          if (p.hp <= 2 && p.mp >= 12 && !threat) { inp.heal = true; inp.x = 0; inp.attack = false; }
        }
      }
      if (g.p.hp < 50) { g.p.hp = 99; } const ev = G.update(g, inp);
      for (const q of ev) { if (q.t === 'hurt') { hits++; SRC[q.src] = (SRC[q.src] || 0) + 1; } if (q.t === 'die') { g.p.dead = 0; g.p.hp = 99; } if (q.t === 'bossend') done = true; }
      if (dead || done) break;
    }
    if (done) { win++; tsum += T / 60; }
  }
  console.log(id, `이김 ${win}/${N}`, win ? `평균 ${(tsum / win).toFixed(0)}초` : '', `분당 맞음 ${(hits / N / (tsum / Math.max(1,win) / 60)).toFixed(1)}`, JSON.stringify(SRC));
}
