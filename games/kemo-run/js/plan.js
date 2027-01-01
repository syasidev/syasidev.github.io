// 케모미미 별빛 달리기: 길 찾기 (검사기와 봇이 씀). 빠르기가 일정할 때 프레임마다 가능한 몸 상태를 모두 따라가며
// 장애물에 안 닿고 끝까지 가는 입력을 찾는다. 노드에서 돌아감.
import { DT, PH, stepBody, bodyBox, cloneBody } from './phys.js';
import { ACT } from './course.js';

const ITEM_VAL = { candy: 1, gold: 1, big: 5, coin: 0.4, coin5: 1.5, gem: 8, pot: 6, bigpot: 12, giant: 6, magnet: 5, dash: 5, letter: 12, moon: 40 };

// opts: { x0, xEnd, sp, body, P, margin, value: 줍기 점수도 볼지, cap: 프레임마다 남길 상태 수, flyT: 날아오는 것 상태 {h: 이미 움직인 거리} }
export function plan(course, o) {
  const sp = o.sp, step = sp * DT, margin = o.margin || 0;
  const N = Math.ceil((o.xEnd - o.x0) / step);
  const haz = course.haz.filter((h) => !h.gone && h.x1 + 20 >= o.x0 && h.x0 - (h.k === 'fly' ? 1400 : 0) <= o.xEnd + 60);
  const items = o.value ? course.items.filter((it) => !it.got && it.x >= o.x0 && it.x <= o.xEnd + 60) : [];
  // 날아오는 것: 플레이어가 (x0 - ACT)를 지나면 움직이기 시작 (게임과 같은 차례: 움직인 뒤 확인)
  const fa = haz.map((h) => h.k !== 'fly' ? Infinity : h.act ? 0 : Math.max(0, Math.ceil((h.x0 - ACT - o.x0) / step) - 1));
  let layer = [{ b: cloneBody(o.body), v: 0, p: -1, a: 0 }];
  const layers = [layer];
  const acts = [];
  for (let f = 0; f < N; f++) {
    const px = o.x0 + step * f, nx = px + step;
    // 이번 프레임 장애물 상자
    const boxes = [];
    for (let i = 0; i < haz.length; i++) {
      const h = haz[i];
      const dx = f + 1 > fa[i] ? -(f + 1 - fa[i]) * h.v * DT : 0;
      const x0 = h.x0 + dx, x1 = h.x1 + dx;
      if (x1 + margin < nx - 2 || x0 - margin > nx + PH.W + 2) continue;
      boxes.push([x0 - margin, h.y0 - margin, x1 + margin, h.y1 + margin]);
    }
    const its = items.filter((it) => it.x > px + PH.W / 2 && it.x <= nx + PH.W / 2);
    const next = new Map();
    for (let ni = 0; ni < layer.length; ni++) {
      const nd = layer[ni], b0 = nd.b;
      const canJump = b0.j < o.P.jumps && b0.y > -PH.GRACE;
      for (let a = 0; a < (canJump ? 3 : 2); a++) {
        const b = cloneBody(b0);
        stepBody(b, { jp: a === 2, sh: a === 1, jh: false }, o.P, px, course, false);
        if (b.dead) continue;
        const bb = bodyBox(b, nx);
        let bad = false;
        for (const q of boxes) if (bb[0] < q[2] && bb[2] > q[0] && bb[1] < q[3] && bb[3] > q[1]) { bad = true; break; }
        if (bad) continue;
        let v = nd.v;
        for (const it of its) if (it.y >= bb[1] - 16 && it.y <= bb[3] + 16) v += ITEM_VAL[it.k] || 0;
        const key = (((Math.round(b.y / 3) + 40) * 256 + (Math.round(b.vy / 30) + 100)) * 4 + b.j) * 4 + (b.gr ? 2 : 0) + (b.sl ? 1 : 0) + b.top * 100000;
        const old = next.get(key);
        if (!old || old.v < v) next.set(key, { b, v, p: ni, a });
      }
    }
    let arr = [...next.values()];
    if (!arr.length) return { ok: false, frame: f, x: px };
    if (o.cap && arr.length > o.cap) {
      // 값만 보고 자르면 살 길이 사라지므로, 굵은 칸마다 가장 좋은 것 하나씩 남김
      const g = new Map();
      for (const nd of arr) {
        const b = nd.b, ck = (((Math.round(b.y / 12) + 10) * 64 + (Math.round(b.vy / 90) + 20)) * 4 + b.j) * 4 + (b.gr ? 2 : 0) + (b.sl ? 1 : 0) + b.top * 100000;
        const o2 = g.get(ck); if (!o2 || o2.v < nd.v) g.set(ck, nd);
      }
      arr = [...g.values()];
    }
    layer = arr; layers.push(layer);
  }
  // 가장 좋은 끝에서 거꾸로
  let best = 0;
  for (let i = 1; i < layer.length; i++) if (layer[i].v > layer[best].v) best = i;
  const val = layer[best].v;
  for (let f = layers.length - 1, i = best; f > 0; f--) { const nd = layers[f][i]; acts.push(nd.a); i = nd.p; }
  acts.reverse();
  return { ok: true, acts, val, end: layer[best].b };
}
