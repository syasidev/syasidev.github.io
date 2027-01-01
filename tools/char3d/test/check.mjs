// node tools/char3d/test/check.mjs — 모든 고르기가 멀쩡한 메시를 만드는지, 데이터 검사가 튼튼한지
import { Builder } from '../js/build.js';
import { OPT, NUM, PRESETS, KITS, POSES, ANIMS, norm, random } from '../js/model.js';
import { ANIM, boneQuats } from '../js/anim.js';
let bad = 0, n = 0; const fail = (m) => { bad++; console.log('✗', m); };
function mesh(name, p) {
  const g = p.geo, c = g.pos.length / 3, full = g.full || g.idx; n++;
  for (const a of [g.pos, g.nor, g.uv, g.sw]) if (a) for (const v of a) if (!Number.isFinite(v)) return fail(`${name}/${p.key} 숫자 아님`);
  if (!full.length) return fail(`${name}/${p.key} 빈 메시`);
  for (const i of full) if (i >= c) return fail(`${name}/${p.key} 번호 벗어남`);
  if (!p.bone && (!g.si || g.si.length !== c * 4)) return fail(`${name}/${p.key} 뼈 무게 없음`);
  if (g.sw) for (let i = 0; i < c; i++) { const s = g.sw[i * 4] + g.sw[i * 4 + 1] + g.sw[i * 4 + 2] + g.sw[i * 4 + 3]; if (Math.abs(s - 1) > 1e-3) return fail(`${name}/${p.key} 무게 합 ${s}`); }
  if (['face', 'text'].includes(p.mat.kind)) return;
  // 닫힌 모양인지 (무늬 이음새는 자리로 합쳐서 본다)
  const id = new Map(), q = new Int32Array(c); for (let i = 0; i < c; i++) { const k = `${g.pos[i * 3]},${g.pos[i * 3 + 1]},${g.pos[i * 3 + 2]}`; if (!id.has(k)) id.set(k, id.size); q[i] = id.get(k); }
  const e = new Map(), N = id.size; for (let i = 0; i < full.length; i += 3) for (let k = 0; k < 3; k++) { const a = q[full[i + k]], b = q[full[i + (k + 1) % 3]]; if (a === b) continue; const K = a < b ? a * N + b : b * N + a; e.set(K, (e.get(K) || 0) + (a < b ? 1 : -1)); }
  let o = 0; for (const v of e.values()) if (v) o++; if (o) fail(`${name}/${p.key} 열린 모서리 ${o}`);
}
const B = new Builder(), run = (name, d) => { try { for (const p of B.build(norm(d), 1).parts) mesh(name, p); } catch (er) { fail(`${name}: ${er.stack}`); } };
for (const [t, d] of PRESETS) run(t, d);
const base = { hair: { b: 'bob' } };
for (const k of ['top', 'bot', 'outer', 'shoe', 'sock']) for (const [v] of OPT[k]) run(`${k}:${v}`, { ...base, wear: { [k]: v, topP: 'check', botP: 'dot', outP: 'stripe' } });
for (const k of ['hat', 'glass', 'neck', 'back']) for (const [v] of OPT[k]) run(`${k}:${v}`, { ...base, acc: { [k]: v } });
for (const [v] of OPT.hf) run(`hf:${v}`, { hair: { f: v } }); for (const [v] of OPT.hb) run(`hb:${v}`, { hair: { b: v } }); for (const [v] of OPT.beard) run(`beard:${v}`, { face: { beard: v } }); for (const [v] of OPT.hand) run(`hand:${v}`, { pose: { hl: v, hr: v } });
for (const s of ['body', 'face', 'hair']) for (const e of [0, 1]) run(`${s} ${e ? '최대' : '최소'}`, { [s]: Object.fromEntries(Object.entries(NUM[s]).map(([k, r]) => [k, r[e]])), face: s === 'face' ? Object.fromEntries(Object.entries(NUM.face).map(([k, r]) => [k, r[e]])) : { ear: 'elf' } });
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; for (let i = 0; i < 12; i++) run(`무작위 ${i}`, random(rnd));
// 데이터 검사
for (const x of [null, 5, 'a', [], { body: 3, parts: [null, 1, { s: 'zzz', p: 'x', z: [NaN, -5, 1e9] }], pose: { v: { lean: 'a' }, anim: 'x' }, hair: { c: 'red' } }]) { const a = norm(x); if (JSON.stringify(norm(a)) !== JSON.stringify(a)) fail('norm이 두 번째에 달라짐'); }
if (norm({ parts: Array(200).fill({ s: 'ball' }) }).parts.length !== 80) fail('부품 수 제한');
if (new Set(norm({ parts: Array(9).fill({ id: 'a' }) }).parts.map((p) => p.id)).size !== 9) fail('부품 번호 겹침');
for (const [name, ps] of KITS) { const a = norm({ parts: ps }).parts; ps.forEach((p, i) => { if (a[i].s !== p.s || a[i].b !== p.b || a[i].m !== p.m || a[i].z.join() !== p.z.join()) fail(`묶음 ${name} ${i}`); }); }
for (const [k] of ANIMS) { if (k === 'none') continue; const [, f] = ANIM[k], v0 = f(0, POSES.stand[1]), v1 = f(0.99999, POSES.stand[1]); for (const q in v0) if (Math.abs(v0[q] - v1[q]) > 0.5) fail(`움직임 ${k} ${q} 이어지지 않음`); for (let t = 0; t < 1; t += 0.05) for (const q of Object.values(boneQuats(f(t, POSES.stand[1])))) if (Math.abs(Math.hypot(...q) - 1) > 1e-6) fail(`움직임 ${k} 회전`); }
console.log(bad ? `문제 ${bad}개` : `모두 통과 (메시 ${n}개)`); process.exit(bad ? 1 : 0);
