import * as GM from '../js/game.js';
import { world } from '../js/world.js';
const { maps } = world();
for (let i = 0; i < 8; i++) {
  const id = 'gym' + i, m = maps[id];
  const G = GM.newGame('miyu'); G.map = id; G.x = m.exit.x; G.y = m.exit.y - 1;
  G.party = [{ hp: 1 }];
  const L = m.objs.find(o => o.k === 'leader');
  const key = (g) => g.x + ',' + g.y + '|' + JSON.stringify(g.puz[id] || {});
  const clone = (g) => JSON.parse(JSON.stringify(g));
  const q = [[G, 0]]; const seen = new Set([key(G)]); let found = -1, n = 0;
  while (q.length && n < 200000) {
    const [g, d] = q.shift(); n++;
    if (g.map === id && Math.abs(g.x - L.x) + Math.abs(g.y - L.y) === 1) { found = d; break; }
    for (const dir of ['u', 'd', 'l', 'r']) {
      const g2 = clone(g); g2.done = {}; for (const o of m.objs) if (o.k==='tr') g2.done[o.id]=1;
      const r = GM.step(g2, dir);
      if (!r.moved && !r.ev.some(e => e.k === 'fill' || e.k === 'push')) continue;
      if (g2.map !== id) continue;
      const k = key(g2); if (seen.has(k)) continue; seen.add(k); q.push([g2, d + 1]);
    }
  }
  console.log(id, 'leader reached in', found, 'steps; states', n);
}
