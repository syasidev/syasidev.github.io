// node tools/char3d/test/check.mjs : 데이터·조각·뼈대 점검
import fs from 'fs';
import { OPT, JOBS, THEMES, PRESETS, KITS, POSES, ANIMS, NUM, norm, random, label } from '../js/model.js';
import { boneQuats, animPose, ANIM, qmul } from '../js/anim.js';
import { decode } from '../js/kit.js';
import { makeRig, refit, regions, hideIdx, faceInfo, faceWarp, hairWarp, ALIAS } from '../js/rig.js';
import { layers, EXPR, MOUTH } from '../js/wear.js';
const dir = new URL('../parts/', import.meta.url), man = JSON.parse(fs.readFileSync(new URL('parts.json', dir))); let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 30) console.log('✗', m); } };
const file = (f) => fs.existsSync(new URL(f, dir)), cache = {}, get = (p) => (cache[p] ||= decode(man.part[p], new Uint8Array(fs.readFileSync(new URL(p + '.bin', dir))).buffer));
const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);

// 1. 데이터: 무엇이 들어와도 같은 모양, 두 번 다듬어도 그대로
const same = (d, m) => { const a = norm(d); ok(JSON.stringify(norm(a)) === JSON.stringify(a), m); return a; };
for (const d of [null, 3, 'x', [], {}, { body: 3, parts: 'a' }, { body: { h: 1e9 }, face: { base: '<b>' }, parts: [null, { s: 'zz', p: [NaN] }] }, { v: 1, hair: { f: 'long', len: 2 }, wear: { top: 'gown' } }]) same(d, 'norm ' + JSON.stringify(d));
for (const p of PRESETS) { const a = same(p[1], p[0]); for (const s of ['body', 'face', 'hair', 'wear']) for (const k in p[1][s] || {}) ok(JSON.stringify(a[s][k]) === JSON.stringify(p[1][s][k]), `예시 ${p[0]} ${s}.${k}`); }
for (let i = 0; i < 300; i++) same(random(rng(i + 1)), 'random ' + i);
for (const k of KITS) for (const q of k[1]) { ok(label('shape', q.s) !== q.s && label('bone', q.b) !== q.b, k[0]); ok(ALIAS[q.b], k[0]); }

// 2. 조각 파일
for (const p in man.part) { const d = get(p), B = d.bones.length + d.extra.length; ok(d.pos.length === d.n * 3 && d.idx.every((i) => i < d.n), p + ' 번호'); ok(d.j.every((j) => j < B), p + ' 뼈 번호'); for (let i = 0; i < d.n; i++) { const w = d.w.subarray(i * 4, i * 4 + 4); if (w[0] + w[1] + w[2] + w[3] !== 255) { ok(false, p + ' 무게 합'); break; } } ok(d.bones.every((b) => man.rig[d.rig][b]), p + ' 뼈 이름'); ok(d.g.reduce((a, g) => a + g[2], 0) === d.idx.length, p + ' 묶음'); }

// 3. 고를 수 있는 모든 것에 파일이 있는지, 재질이 나오는지
const look = (c, m) => { for (const l of layers(c)) { ok(man.part[l.part], m + ' 조각 ' + l.part); for (const f of [...(l.img || []), ...(l.px || [])]) ok(file(f + '.webp'), m + ' 그림 ' + f); for (const g of man.part[l.part].g) { const q = l.look(g[0], c); ok(q && q.kind, m + ' 재질 ' + l.part + '/' + g[0]); if (q.img) ok(l.img.includes(q.img), m + ' 준비 안 한 그림 ' + q.img); } } };
const where = { base: 'body.base', face: 'face.base', iris: 'face.iris', lash: 'face.lash', brow: 'face.brow', hf: 'hair.f', hb: 'hair.b', hx: 'hair.x', top: 'wear.top', bot: 'wear.bot', neck: 'wear.neck', shoe: 'wear.shoe', sock: 'wear.sock' };
for (const sex of ['f', 'm']) for (const k in where) for (const [v] of OPT[k]) { const c = norm({ body: { base: sex } }), [a, b] = where[k].split('.'); c[a][b] = v; look(c, `${sex} ${k}=${v}`); }
// 직업 의상: 직업 × 체형 × 아래옷 × 모자
for (const k of THEMES) ok(JOBS[k] && OPT.job.some((q) => q[0] === k), '특수 의상 갈래 ' + k); ok(Object.keys(JOBS).length === OPT.job.length, '의상 표와 고르기 수');
for (const [job] of OPT.job) { ok(JOBS[job], job); for (const sex of ['f', 'm']) for (const [jb] of OPT.jb) for (const jhat of [true, false]) { const c = same({ body: { base: sex }, hair: { x: 'cat' }, wear: { set: 'job', job, jb, jhat } }, job); ok(c.wear.jC === JOBS[job].c.C && c.wear.jhat === jhat, job + ' 처음 색'); look(c, `${job} ${sex} ${jb}`); const k = layers(c).map((l) => l.key); ok(k.includes('hat') === (jhat && !!JOBS[job].hat), job + ' 모자'); ok(JOBS[job].light ? k.includes('hx') : k.includes('hx') !== k.includes('hat'), job + ' 머리 장식'); ok(k.includes('hold') === !!JOBS[job].hold, job + ' 들기'); ok(new Set(k).size === k.length, job + ' 겹친 열쇠 ' + k); } }
ok(norm({ wear: { top: 'vest' } }).wear.set === 'basic', '예전 저장은 기본 옷'); ok(norm({ wear: { set: 'job', job: 'fire', jC: '#123456' } }).wear.jC === '#123456', '고른 색');
for (const [v] of OPT.expr) ok(v === 'none' || EXPR[v], '표정 ' + v); for (const [v] of OPT.mouth) ok(v === 'auto' || MOUTH[v], '입 ' + v);
for (const [b] of OPT.face) { const m = get('face_' + b).mor; for (const E of [...Object.values(EXPR), ...Object.values(MOUTH)]) for (const k in E) ok(m[k], `${b} 얼굴에 ${k}`); }

// 4. 뼈대 맞추기: 체형 끝값에서도 숫자가 멀쩡하고, 키가 맞고, 조각이 몸에서 멀리 벗어나지 않는지
const ext = [{}, ...Object.entries(NUM.body).flatMap(([k, [a, b]]) => [{ [k]: a }, { [k]: b }])];
for (const sex of ['f', 'm']) for (const e of ext) {
  const c = norm({ body: { base: sex, ...e } }), D = makeRig(man.rig, { ...c.body, fh: man.rig.vic.leftFoot[2] }); ok(Math.abs(D.J.head[1] + 0.222 * D.head - c.body.h / 100) < 0.02, `키 ${sex} ${JSON.stringify(e)}`);
  for (const p of Object.keys(e).length && !/^(h|w|head|limb)$/.test(Object.keys(e)[0]) ? ['body_' + sex, 'hoodie', 'pants'] : Object.keys(man.part)) { const r = refit(get(p), man.rig, D, { skirt: /^(skirt|pleat)|^j_(mage|priest)_low|_cape_/.test(p) }); let fin = true, lo = 9, hi = -9; for (let i = 0; i < r.pos.length; i++) { const v = r.pos[i]; if (!isFinite(v)) fin = false; if (i % 3 === 1) { lo = Math.min(lo, v); hi = Math.max(hi, v); } } ok(fin && lo > -0.12 && hi < D.J.head[1] + (/^j_hat/.test(p) ? 0.56 : 0.45) * D.head, `${p} ${sex} ${JSON.stringify(e)} ${lo.toFixed(2)} ${hi.toFixed(2)}`); }
}
// 가슴: 기본값은 그대로, 몸과 옷이 같이 움직이고 남자 체형은 안 바뀐다
for (const sex of ['f', 'm']) for (const bu of NUM.body.bu) { const mk = (v) => makeRig(man.rig, { ...norm({ body: { base: sex, bu: v } }).body, fh: 0.09 }), A = mk(1), B = mk(bu); for (const p of ['body_' + sex, 'blouse', 'hoodie', 'tee', 'vest_' + sex]) { const a = refit(get(p), man.rig, A, {}), b = refit(get(p), man.rig, B, {}); let m = 0; for (let i = 0; i < a.pos.length; i++) { const d = b.pos[i] - a.pos[i]; if (Math.abs(d) > Math.abs(m)) m = d; } ok(sex === 'm' || bu === 1 ? m === 0 : m * (bu - 1) > 0 && Math.abs(m) > 0.012 && Math.abs(m) < 0.035, `가슴 ${p} ${bu} ${m}`); ok(b.nor.every(isFinite), '가슴 법선 ' + p); } }
const D0 = makeRig(man.rig, { ...norm({}).body, fh: 0.09 });
for (const [b] of OPT.face) { const f = get('face_' + b), I = faceInfo(f, man.rig); for (const k in NUM.face) for (const e of NUM.face[k].slice(0, 2)) { const r = refit(f, man.rig, D0, { warp: faceWarp({ ...norm({}).face, [k]: e }, I) }); ok(r.pos.every(isFinite), `얼굴 ${b} ${k}`); } }
for (const [b] of OPT.hb) if (b !== 'none') for (const len of [0.4, 2.6]) ok(refit(get('hb_' + b), man.rig, D0, { warp: hairWarp({ ...norm({}).hair, len }, true) }).pos.every(isFinite), '머리 ' + b);
for (const s of ['f', 'm']) { const b = get('body_' + s), R = regions(b, man.rig); const all = hideIdx(b, R, {}).length; ok(all === b.idx.length, '안 가림'); for (const c of [norm({ body: { base: s }, wear: { top: 'hoodie', bot: 'pants' } })]) { const h = {}; for (const l of layers(c)) for (const k in l.hide || {}) (h[k] = h[k] || []).push(...l.hide[k]); const m = hideIdx(b, R, h).length; ok(m < all * 0.8 && m > 0, `가리기 ${s} ${m}/${all}`); } }

// 5. 자세와 움직임
const unit = (q, m) => { for (const k in q) ok(Math.abs(Math.hypot(...q[k]) - 1) < 1e-3, m + ' ' + k); for (const k in q) ok(D0.J[k], '뼈 이름 ' + k); };
for (const k in POSES) unit(boneQuats(POSES[k][1], { L: POSES[k][2], R: POSES[k][3] }), k);
// 지팡이: 어느 자세에서도 손의 +z가 똑바로 위를 향한다
const rot = ([x, y, z, w]) => [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];
for (const k in POSES) { const q = boneQuats(POSES[k][1], {}, true); unit(q, k + ' 들기'); const w = ['hips', 'spine', 'chest', 'upperChest', 'rightShoulder', 'rightUpperArm', 'rightLowerArm', 'rightHand'].map((n) => q[n]).reduce(qmul); ok(rot(w)[1] > 0.999, k + ' 지팡이 ' + rot(w)); }
for (const [id] of ANIMS) if (ANIM[id]) { const d = ANIM[id][0], a = animPose(id, 0, POSES.stand[1]), b = animPose(id, d * 0.9999, POSES.stand[1]); for (let i = 0; i < 20; i++) unit(boneQuats(animPose(id, (d * i) / 20, POSES.stand[1]), { L: 'relax', R: 'relax' }), id); for (const k in a) ok(Math.abs(a[k] - b[k]) < (k === 'y' ? 0.02 : 2), `${id} 이음새 ${k}`); }
console.log(bad ? `✗ ${bad}건 실패 / ${n}` : `✓ ${n}건 모두 통과`); process.exit(bad ? 1 : 0);
