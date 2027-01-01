// 사람 흉내 봇: 앞 1~2초를 길 찾기로 계획하고 24프레임마다 다시 계획. 솜씨(skill)가 낮으면 점프가 늦거나 빠름.
import { newRun, step, epStars } from '../js/game.js';
import { plan } from '../js/plan.js';
import { rng, CELL } from '../js/data.js';

export function botRun(opt) {
  const G = newRun(opt);
  const r = rng((opt.seed || 1) * 97 + 5);
  const skill = opt.skill == null ? 0.9 : opt.skill;
  let acts = [], k = 0, delay = null, sinceHit = 0;
  const limit = (opt.maxMin || 15) * 3600;
  while (!G.over && G.f < limit) {
    if (k >= 24 || k >= acts.length) {
      const hor = Math.max(560, G.sp * 1.5);
      const p = plan(G.world, { x0: G.x, xEnd: G.x + hor, sp: G.sp, body: G.body, P: G.P, margin: 1, value: true, cap: 200 });
      acts = p.ok ? p.acts : []; k = 0;
    }
    let a = k < acts.length ? acts[k] : 0;
    k++;
    // 실수: 점프를 늦게 누름
    if (a === 2 && delay === null && r() < (1 - skill) * (0.55 + G.sp / 1100)) { delay = 3 + Math.floor(r() * 7); a = 0; }
    if (delay !== null) { if (--delay <= 0) { a = 2; delay = null; } else a = a === 2 ? 0 : a; }
    step(G, { jp: a === 2, sh: a === 1, jh: true });
    G.ev.length = 0;
    if (G.over && G.bo.life === undefined) break;
  }
  return {
    dist: G.dist || 0, score: Math.round(G.score), t: G.f / 60, zone: G.st.zoneMax, coins: G.coins, hits: G.st.hits, falls: G.st.falls,
    bonus: G.st.bonus, clear: G.clear, stars: epStars(G).filter(Boolean).length, hp: G.hp, candy: G.candy, candyTotal: G.course.candyTotal, moons: G.moons
  };
}
