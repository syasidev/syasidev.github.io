// 자세 숫자 → 뼈 회전, 움직임(시간 → 자세 숫자)
import { POSES } from './model.js';
import { clamp } from './rig.js';
const D2R = Math.PI / 180, TAU = Math.PI * 2;

// 사원수 [x,y,z,w]
export const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const rx = (a) => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], ry = (a) => [0, Math.sin(a / 2), 0, Math.cos(a / 2)], rz = (a) => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
const M = (...q) => q.reduce(qmul);

// 쉬는 자세는 팔을 옆으로 뻗은 T자세. 팔 숫자는 '아래로 늘어뜨린 팔'을 기준으로 읽는다.
const REST = Math.PI / 2;
// 손 모양: [엄지, 검지, 중지, 약지, 새끼] 굽힘(도), 벌림
const HANDS = { relax: [[12, 22, 26, 30, 34], 2], open: [[-8, 2, 1, 2, 3], 9], fist: [[38, 84, 86, 86, 84], 0], v: [[44, 2, 2, 84, 86], 11], point: [[40, 2, 84, 86, 86], 0], grip: [[26, 64, 68, 70, 70], 1] };
const FING = ['Thumb', 'Index', 'Middle', 'Ring', 'Little'];
// hold: 오른손에 지팡이를 곧게 세워 든다 (오른팔 숫자는 쓰지 않음)
export function boneQuats(p, hands = {}, hold = false) {
  if (hold) { p = { ...p, auR: 16, afR: 24, aeR: 66, atR: 0, wrR: 0 }; hands = { ...hands, R: 'grip' }; }
  const d = (k) => (p[k] || 0) * D2R, o = {};
  o.hips = M(ry(d('turn') * 0.35), rz(-d('side') * 0.2));
  o.spine = M(ry(d('turn') * 0.25), rx(d('lean') * 0.4), rz(-d('side') * 0.35));
  o.chest = M(ry(d('turn') * 0.2), rx(d('lean') * 0.3), rz(-d('side') * 0.25));
  o.upperChest = M(ry(d('turn') * 0.2), rx(d('lean') * 0.3), rz(-d('side') * 0.2));
  o.neck = M(ry(d('hr') * 0.35), rx(d('hd') * 0.35), rz(-d('ht') * 0.35));
  o.head = M(ry(d('hr') * 0.65), rx(d('hd') * 0.65), rz(-d('ht') * 0.65));
  for (const [s, q, S] of [['left', 1, 'L'], ['right', -1, 'R']]) {
    const un = rz(-q * REST), re = rz(q * REST), up = Math.max(d('au' + S), d('af' + S) * 0.7), sh = q * clamp(up - 1.0, 0, 1.6) * 0.3 - q * 0.05;
    o[s + 'Shoulder'] = rz(sh);
    o[s + 'UpperArm'] = M(rz(-sh), rx(-d('af' + S)), rz(q * d('au' + S)), ry(q * d('at' + S)), un);
    o[s + 'LowerArm'] = M(re, rx(-d('ae' + S)), un);
    o[s + 'Hand'] = M(re, rx(d('wr' + S) || 0), un);
    const lf = d('lf' + S), lk = d('lk' + S), lu = d('lu' + S);
    o[s + 'UpperLeg'] = M(rx(-lf), rz(q * lu)); o[s + 'LowerLeg'] = rx(lk);
    const fl = p.ft === undefined ? 1 : p.ft;
    o[s + 'Foot'] = M(rz(-q * lu * fl), rx(clamp((lf - lk) * fl, -0.9, 0.7)));
    const [c, sp] = HANDS[hands[S] || 'relax'] || HANDS.relax;
    FING.forEach((f, i) => { const b = c[i] * D2R; if (i === 0) { o[s + 'ThumbProximal'] = M(ry(q * b * 0.5), rz(-q * b * 0.35)); o[s + 'ThumbIntermediate'] = ry(q * b * 0.7); o[s + 'ThumbDistal'] = ry(q * b * 0.7); return; } o[s + f + 'Proximal'] = M(rz(-q * b), ry(q * (i - 2.5) * sp * D2R)); o[s + f + 'Intermediate'] = rz(-q * b * 1.05); o[s + f + 'Distal'] = rz(-q * b * 0.7); });
  }
  if (hold) {
    const w = ['hips', 'spine', 'chest', 'upperChest', 'rightShoulder', 'rightUpperArm', 'rightLowerArm'].map((n) => o[n]).reduce(qmul), [x, y, z, k] = w, fx = -(1 - 2 * (y * y + z * z)), fz = -2 * (x * z - y * k), a = Math.atan2(fx, fz);
    o.rightHand = M([-x, -y, -z, k], ry(a), rx(-Math.PI / 2), rz(Math.PI / 2)); // 손가락(-x)은 팔뚝 방향, 지팡이(+z)는 위
  }
  return o;
}

const B = POSES.stand[1];
const S = Math.sin, C = Math.cos;
export const ANIM = {
  idle: [3.2, (t, p) => { const s = S(t * TAU); return { ...p, lean: p.lean + 0.9 * s, hd: p.hd - 1.3 * s, auL: p.auL + 1.3 * s, auR: p.auR + 1.3 * s, side: p.side + 0.5 * S(t * TAU + 1), y: 0 }; }],
  walk: [1.05, (t) => { const a = t * TAU, s = S(a); return { ...B, lfL: 27 * s + 3, lfR: -27 * s + 3, lkL: 5 + 42 * Math.pow(Math.max(0, C(a)), 1.4), lkR: 5 + 42 * Math.pow(Math.max(0, -C(a)), 1.4), afL: -28 * s, afR: 28 * s, aeL: 24 - 10 * s, aeR: 24 + 10 * s, auL: 11, auR: 11, turn: -7 * s, hr: 6 * s, lean: 3, side: 2 * C(a), ft: 0.8 }; }],
  run: [0.66, (t) => { const a = t * TAU, s = S(a); return { ...B, lean: 14, hd: -10, lfL: 48 * s + 16, lfR: -48 * s + 16, lkL: 26 + 74 * Math.pow(Math.max(0, C(a + 0.25)), 1.2), lkR: 26 + 74 * Math.pow(Math.max(0, -C(a + 0.25)), 1.2), afL: -52 * s + 6, afR: 52 * s + 6, aeL: 92, aeR: 92, auL: 13, auR: 13, turn: -12 * s, hr: 10 * s, y: 0.035 * Math.abs(C(a)), ft: 0.45 }; }],
  hello: [1.3, (t) => { const s = S(t * TAU); return { ...B, auR: 132, atR: 90, aeR: 42 + 24 * s, ht: -7 + 2 * s, side: -3, auL: 15 }; }],
  jump: [1.15, (t) => { const c = t < 0.26 ? S((t / 0.26) * Math.PI / 2) : t < 0.36 ? C(((t - 0.26) / 0.1) * Math.PI / 2) : t < 0.8 ? 0 : S(((t - 0.8) / 0.2) * Math.PI) * 0.8, u = t > 0.34 && t < 0.82 ? (t - 0.34) / 0.48 : 0, j = 4 * u * (1 - u); return { ...B, lfL: 46 * c + 20 * j, lfR: 46 * c - 6 * j, lkL: 84 * c + 46 * j, lkR: 84 * c + 26 * j, lean: 22 * c, hd: -12 * c - 6 * j, auL: 20 + 118 * j, auR: 20 + 118 * j, afL: -38 * c, afR: -38 * c, aeL: 26, aeR: 26, y: 0.24 * j, ft: j > 0 ? 0.5 : 1 }; }],
  dance: [2.2, (t) => { const a = t * TAU, s = S(a), d = S(a * 2), b = Math.abs(S(a * 2)); return { ...B, side: 9 * s, ht: -10 * s, turn: 14 * s, lfL: 14 * b + 6, lfR: 14 * b + 6, lkL: 26 * b + 10, lkR: 26 * b + 10, luL: 8 + 4 * s, luR: 8 - 4 * s, auL: 70 + 46 * s, auR: 70 - 46 * s, afL: 18, afR: 18, aeL: 72 + 22 * d, aeR: 72 - 22 * d, atL: 46 * s, atR: -46 * s, hd: 4 * d }; }],
  clap: [0.6, (t) => { const s = 0.5 + 0.5 * C(t * TAU); return { ...B, afL: 52, afR: 52, auL: 13 + 22 * s, auR: 13 + 22 * s, aeL: 64, aeR: 64, atL: -46 + 24 * s, atR: -46 + 24 * s, hd: 3 * s, side: 1.5 * S(t * TAU) }; }]
};
export function animPose(id, sec, base) { const a = ANIM[id]; return a ? a[1]((sec / a[0]) % 1, base) : base; }
