import { world, WALK, tileAt } from '../js/world.js';
const { maps } = world();
for (const id in maps) {
  const m = maps[id];
  if (m.rows.some(r => r.length !== m.w)) console.log('WIDTH BAD', id);
  // BFS from entry points
  const blocked = new Set(m.objs.filter(o => o.k !== 'guard').map(o => o.x + ',' + o.y));
  const starts = [];
  if (m.kind === 'town' || m.kind === 'route' || m.kind==='cave') { for (let x = 0; x < m.w; x++) { if (WALK.has(tileAt(m, x, m.h - 1))) starts.push([x, m.h - 1]); } }
  if (m.exit) starts.push([m.exit.x, m.exit.y]);
  if (!starts.length && m.kind==='town') for (let x=0;x<m.w;x++) if (WALK.has(tileAt(m,x,1))) starts.push([x,1]);
  const seen = new Set(starts.map(s => s + ''));
  const q = starts.slice();
  while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nx = x + dx, ny = y + dy; const k = nx + ',' + ny; if (seen.has(k) || blocked.has(k)) continue; if (!WALK.has(tileAt(m, nx, ny))) continue; seen.add(k); q.push([nx, ny]); } }
  const prob = [];
  for (const b of (m.builds || [])) if (!seen.has(b.dx + ',' + (b.dy + 1))) prob.push('door ' + b.k + '@' + b.dx + ',' + b.dy);
  for (const o of m.objs) { if (o.k==='guard') continue; const adj = [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy]) => seen.has((o.x+dx)+','+(o.y+dy))); if (!adj) prob.push('obj ' + o.k + ' ' + o.id); }
  if (m.kind === 'town' || m.kind === 'route') { const top = [...Array(m.w).keys()].some(x => seen.has(x + ',0')); if (!top && m.n) prob.push('no north'); }
  if (m.kind==='town' && m.region===0) {} 
  console.log(id, m.kind, m.w + 'x' + m.h, prob.join('; ') || 'ok', m.objs.filter(o=>o.k==='tr').map(o=>o.team.map(t=>t.join(':')).join(',')).join(' | '));
}
