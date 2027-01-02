// 고른 것 → 조각 목록 (어느 파일, 어느 그림, 몸의 어디를 가리는지)
import { mix } from './paint.js';
import { DRESS, FIXED, JOBS } from './model.js';
const LOOSE = ['hoodie', 'hoodie_s', 'sweat', 'tee'], LONGS = ['pleat', 'pleatl', 'skirt', 'skirtl'];
const INK = '#2a1a38', line = (c) => mix(c, INK, 0.62);
// 머리: 모델마다 그림과 칸의 뜻 (main 머리색, acc 장식색)
const HAIR = { shibu: { h1: 'shibu1' }, shino: { h1: 'shibu1' }, vic: { h1: 'vic1', h2: 'vic2', h3: 'vic2' }, vita: { h1: 'vita1', h2: 'vita1' }, hsf: { h1: 'hsf1', h2: 'hsf2' }, saku: { h1: 'shibu1', h2: 'shibu1' }, hsm: { h1: 'hsm1' }, bang: { h2: 'vivi2' }, vivi: { h1: 'vivi1', h2: 'vivi2' }, open: { h1: 'hsf1' }, pony: { h1: 'hsf1' }, low: { h1: 'hsf1' }, twin: { h1: 'hsf1' }, half: { h1: 'shibu1', h2: 'hsf1' }, vtwin: { h1: 'vic1', h3: 'vic2' } };
const hair = (k, s) => ({ key: 'h' + s, hair: s, part: `h${s}_${k}`, img: [...(s === 'x' ? [] : ['h_cap']), ...Object.values((s === 'x' ? DECO : HAIR)[k]).map((v) => 'h_' + v.replace('!', ''))], look: (slot, c) => { const g = c.hair.grad > 0.01; if (slot === 'cap') return { kind: 'hair', img: 'h_cap', c: c.hair.c, vc: g, cut: true, line: null }; const q = (s === 'x' ? DECO : HAIR)[k], t = q[slot] || q.h1, acc = t[0] === '!'; return { kind: acc ? 'cloth' : 'hair', img: 'h_' + t.replace('!', ''), c: acc ? c.hair.c3 : c.hair.c, vc: g && !acc, line: line(acc ? c.hair.c3 : c.hair.c) }; } });

export const TOP = {
  hoodie: { part: 'hoodie', tex: 'c_hoodie', tile: [7, 7], at: [0.5, 0.7, 0.2, 0], hide: { t: [[-0.02, 0.97]], a: [[-1, 1.75]] } },
  sweat: { part: 'sweat', tex: 'c_hoodie', tile: [7, 7], at: [0.5, 0.7, 0.2, 0], hide: { t: [[-0.02, 0.9]], a: [[-1, 1.75]] } },
  tee: { part: 'tee', tex: 'c_hoodie', tile: [7, 7], at: [0.5, 0.7, 0.2, 0], hide: { t: [[-0.02, 0.9]], a: [[-1, 0.88]] } },
  vest: { part: { f: 'vest_f', m: 'vest_m' }, tex: 'c_vest', zone: 'c_vest_z', tile: [7, 7], at: [0.5, 0.72, 0.16, 0], hide: { t: [[-0.02, 0.9]], a: [[-1, 0.4]] } },
  blouse: { part: 'blouse', tex: 'c_onep', tile: [8, 8], at: [0.5, 0.42, 0.12, 0], hide: { t: [[0.42, 0.88]], m: [[0.42, 1.06]], a: [[-1, 1.6]] } },
  dress: { part: 'blouse', tex: 'c_onep', tile: [8, 8], at: [0.5, 0.42, 0.12, 0], hide: { t: [[0.12, 0.88]], m: [[0.12, 0.2], [0.42, 1.06]], a: [[-1, 1.6]] } },
  rose: { part: 'blouse', tex: 'c_onep_vic', hide: { t: [[0.12, 0.88]], m: [[0.12, 0.2], [0.42, 1.06]], a: [[-1, 1.3]] } },
  hoodie_s: { part: 'hoodie_s', tex: 'c_hoodie', tile: [7, 7], at: [0.5, 0.7, 0.2, 0], hide: { t: [[-0.02, 0.97]], a: [[-1, 0.88]] } },
  poly: { part: { f: 'poly_f', m: 'poly_m' }, tex: 'c_knit', tile: [9, 9], at: [0.5, 0.2, 0.14, 0], hide: { t: [[-0.06, 1]], a: [[-1, 1.85]] } },
  tank: { part: { f: 'tank_f', m: 'tank_m' }, tex: 'c_knit', tile: [9, 9], at: [0.5, 0.2, 0.14, 0], hide: { t: [[-0.06, 0.6]] } },
  blouse_s: { part: 'blouse_s', tex: 'c_onep', tile: [8, 8], at: [0.5, 0.42, 0.12, 0], hide: { t: [[0.42, 0.88]], m: [[0.42, 1.06]], a: [[-1, 0.5]] } },
  blouse_n: { part: 'blouse_n', tex: 'c_onep', tile: [8, 8], at: [0.5, 0.42, 0.12, 0], hide: { t: [[0.42, 0.8]], m: [[0.42, 0.9]] } },
  dress_s: { part: 'blouse_s', tex: 'c_onep', tile: [8, 8], at: [0.5, 0.42, 0.12, 0], hide: { t: [[0.12, 0.88]], m: [[0.12, 0.2], [0.42, 1.06]], a: [[-1, 0.5]] } },
  dress_n: { part: 'blouse_n', tex: 'c_onep', tile: [8, 8], at: [0.5, 0.42, 0.12, 0], hide: { t: [[0.12, 0.8]], m: [[0.12, 0.2], [0.42, 0.9]] } },
  folk: { part: 'blouse', tex: 'c_onep_vivi', hide: { t: [[0.12, 0.88]], m: [[0.12, 0.2], [0.42, 1.06]], a: [[-1, 1.3]] } },
  night: { part: 'blouse', tex: 'c_onep_dark', hide: { t: [[0.12, 0.88]], m: [[0.12, 0.2], [0.42, 1.06]], a: [[-1, 1.3]] } }
};
export const BOT = {
  pants: { part: 'pants', tex: 'c_pants', tile: [8, 8], hide: { t: [[-9, 0.02]], l: [[-1, 1.9]] } },
  short: { part: 'short', tex: 'c_pants', tile: [8, 8], hide: { t: [[-9, 0.02]], l: [[-1, 0.6]] } },
  pleat: { part: 'pleat', tex: 'c_pleat', tile: [10, 5], skirt: true, hide: {} },
  skirt: { part: 'skirt', tex: 'c_onep', tile: [8, 8], skirt: true, hide: {} },
  crop: { part: 'crop', tex: 'c_pants', tile: [8, 8], hide: { t: [[-9, 0.02]], l: [[-1, 1.33]] } },
  slim: { part: { f: 'slim_f', m: 'slim_m' }, tex: 'c_knit', tile: [9, 9], hide: { t: [[-9, 0.02]], l: [[-1, 1.85]] } },
  pleatl: { part: 'pleatl', tex: 'c_pleat', tile: [10, 10], skirt: true, hide: { t: [[-0.35, 0.16]], l: [[-1, 0.55]] } },
  skirtl: { part: 'skirtl', tex: 'c_onep', tile: [8, 12], skirt: true, hide: { t: [[-0.35, 0.12]], l: [[-1, 0.95]] } }
};
const SHOE = { sneaker: { part: 'pumps', tex: 'c_pumps', hide: { f: [[0, 9]] } }, loafer: { part: { f: 'loafer_f', m: 'loafer_m' }, tex: 'c_loafer', hide: { f: [[0, 9]] } }, ribbon: { part: 'pumps', tex: 'c_pumps_vic' }, strap: { part: 'pumps', tex: 'c_pumps_dark' }, boots: { part: 'boots', tex: 'c_boots', zone: 'c_boots_z', hide: { l: [[1.2, 9]], f: [[0, 9]] } } };
const DECO = { cat: { h1: 'hsf1', h2: '!hsf2' }, horn: { h3: '!vita3' }, pin: { h2: '!shibu2' }, band: { h2: '!shino2' }, bow: { h2: '!bow' }, bun: { h2: 'vivi2', h3: '!vivi3' } };
const hides = (h, sex) => { if (!h || !h.m) return h; const { m, ...q } = h; return sex === 'm' ? { ...q, t: m } : q; };
const pick = (p, sex) => (typeof p === 'string' ? p : p[sex]);
const fab = (key, t, sex, o, ext = {}) => ({ key, part: pick(t.part, sex), px: [t.tex, t.zone].filter(Boolean), hide: hides(t.hide, sex), skirt: t.skirt, ...ext, look: (slot, c) => { const q = o(c); return { kind: 'cloth', two: true, cut: true, line: q.cols ? line(q.cols[0]) : '#3a2448', cloth: { tex: t.tex, zone: t.zone, tile: t.tile, at: t.at, cut: t.cut, ...q } }; } });

// 직업 의상: 윗도리·아랫자락 조각은 j_<직업>_*, 그림도 j_<직업>_<성별>. cols 네 번째는 금속·띠 색
const GOLD = '#e8b84a', SILVER = '#d4d9e4';
const JOB = {
  doctor: { low: 'low', inner: true, tie: 'tie', shoe: 'loafer', cols: (w) => [w.jC, w.jC2, w.jC3, SILVER], long: [[-1, 0]] },
  nurse: { low: 'low', shoe: 'sneaker', cols: (w) => [w.jC, w.jC2, w.jC3, '#ffffff'], hat: (w) => [w.jC, w.jC2, w.jC3, '#ffffff'], arm: 0.3, t0: -0.3 },
  police: { tie: 'tie', shoe: 'loafer', cols: (w) => [w.jC, w.jC2, w.jC3, w.jC3], hat: (w) => [w.jC2, w.jC2, w.jC3, w.jC3] },
  fire: { low: 'low', shoe: 'sneaker', cols: (w) => [w.jC, w.jC2, SILVER, GOLD], hat: (w) => [w.jC3, w.jC2, SILVER, GOLD] },
  office: { low: 'low', inner: true, tie: 'tie', shoe: 'loafer', cols: (w) => [w.jC, w.jC2, w.jC3, GOLD] },
  cafe: { low: 'ap', tie: 'bow', shoe: 'loafer', cols: (w) => [w.jC, w.jC2, w.jC3, GOLD], hat: (w) => [w.jC2, mix(w.jC2, '#1a1020', 0.25), w.jC3, GOLD], arm: 1.2 },
  knight: { low: 'low', shoe: 'boots', slim: true, cols: (w) => [w.jC, w.jC2, w.jC3, w.jC3], hat: (w) => [w.jC, w.jC2, w.jC3, w.jC3] },
  mage: { low: 'low', shoe: 'boots', slim: true, cols: (w) => [w.jC, w.jC2, w.jC3, GOLD], hat: (w) => [w.jC, w.jC2, w.jC3, GOLD] },
  teacher: { low: 'low', inner: true, tie: 'tie', shoe: 'loafer', cols: (w) => [w.jC, w.jC2, w.jC3, GOLD], hat: (w) => [w.jC3, w.jC3, w.jC3], face: 'glass' },
  attendant: { low: 'low', shoe: 'loafer', cols: (w) => [w.jC, w.jC2, w.jC3, GOLD], hat: (w) => [w.jC, w.jC2, w.jC3, GOLD] },
  navy: { low: 'low', shoe: 'loafer', cols: (w) => [w.jC, w.jC2, w.jC3, GOLD], hat: (w) => [w.jC, w.jC2, w.jC3, GOLD] },
  idol: { low: 'low', own: true, tie: 'bow', shoe: 'boots', slim: true, cols: (w) => [w.jC, w.jC2, w.jC3, '#8fe0f4'], hat: (w) => [w.jC2, w.jC, '#4a4658', '#8a8698'], face: 'mic', arm: { f: 0.4, m: 1.7 }, glove: { f: 1.55, m: 1.85 } },
  pirate: { low: 'low', inner: true, shoe: 'boots', slim: true, cols: (w) => [w.jC, w.jC2, w.jC3, GOLD], hat: (w) => [w.jC3, w.jC2, '#f6f2ea', GOLD] },
  ninja: { low: 'low', shoe: 'sneaker', slim: true, cols: (w) => [w.jC, w.jC2, w.jC3, SILVER], hat: (w) => [w.jC, w.jC2, w.jC3, SILVER], mask: true, glove: { f: 1.9, m: 1.9 } },
  priest: { low: 'low', shoe: 'boots', slim: true, cols: (w) => [w.jC, w.jC2, w.jC3, '#6fc8ea'], hat: (w) => [w.jC, w.jC2, w.jC3, '#6fc8ea'] },
  school: { low: 'low', inner: true, tie: 'tie', bow: true, shoe: 'loafer', cols: (w) => [w.jC, w.jC2, w.jC2, w.jC3] },
  santa: { low: 'low', shoe: 'boots', slim: true, cols: (w) => [w.jC, w.jC2, w.jC3, GOLD], hat: (w) => [w.jC, w.jC2, w.jC3, GOLD], glove: { f: 1.9, m: 1.9 } },
  swim: { low: 'low', shoe: 'slide', cols: (w) => [w.jC, w.jC2, w.jC3, SILVER], hat: (w) => [w.jC2, '#33384a', '#9fe4f4', SILVER], arm: { f: 0.8, m: 0.8 } },
  skate: { low: 'low', own: true, shoe: 'boots', slim: true, cols: (w) => [w.jC, w.jC2, w.jC3, mix(w.jC, '#1a1440', 0.35)], arm: 1.96 },
  bandage: { low: 'low', shoe: 'leg', cols: (w) => [w.jC, w.jC2, w.jC3, SILVER], hat: (w) => [w.jC, w.jC2, w.jC3, SILVER], glove: { f: 1.8, m: 1.8 } }
};
const SHORTS = { t: [[-9, 0.02]], l: [[-1, 0.34]] }; // 속바지 자리 (몸에서 떼어 쓴다)
const LONG = ['mage', 'priest'];
const PRESS = { santa: { y: 0.15, r: 0.113, h: 0.1 }, swim: { y: 0.114, r: 0.1155, band: 0.014 }, bandage: { y: 0.118, r: 0.1145, band: 0.03 }, attendant: { y: 0.192, r: 0.1, h: 0.052 }, navy: { y: 0.137, r: 0.115, h: 0.082 }, pirate: { y: 0.137, r: 0.115, h: 0.105 }, ninja: { y: 0.123, r: 0.1155, band: 0.016 }, priest: { y: 0.137, r: 0.114, h: 0.1 }, nurse: { y: 0.172, r: 0.115, h: 0.068 }, police: { y: 0.13, r: 0.117, h: 0.098 }, fire: { y: 0.122, r: 0.124, h: 0.132 }, cafe: { y: 0.137, r: 0.114, h: 0.094 }, knight: { y: 0.13, r: 0.12, h: 0.13, side: true }, mage: { y: 0.148, r: 0.114, h: 0.16 } };
const RUBBER = { part: 'boots', tex: 'j_rubber', hide: { l: [[1.2, 9]], f: [[0, 9]] } };
function jobLayers(c, sex) {
  const w = c.wear, id = w.job, J = JOB[id], tex = `j_${id}_${sex}`, o = [], skirt = w.jb === 'skirt' && JOBS[id].bot, fb = c.face.base, cut = { tex, zone: tex + '_z' }, cols = (d) => ({ cols: J.cols(d.wear) });
  o.push(fab('top', { part: `j_${id}_top_${sex}`, ...cut, hide: { t: [[J.t0 || -0.04, 0.97]], a: [[-1, (J.arm && J.arm[sex]) || J.arm || 1.8], ...(J.glove ? [[J.glove[sex], 99]] : [])] } }, sex, cols));
  if (J.inner) o.push(fab('inner', { part: `j_inner_top_${sex}`, tex: `j_inner_${sex}`, zone: `j_inner_${sex}_z` }, sex, (d) => ({ cols: [d.wear.jnC, d.wear.jnC, d.wear.jnC] }), { back: true }));
  if (J.low && (!J.own || skirt)) o.push(fab('low', { part: `j_${id}_${J.low}_${sex}`, ...cut, skirt: LONG.includes(id) }, sex, cols, LONG.includes(id) || id === 'pirate' ? {} : { sit: J.own ? 0.014 : id === 'school' ? 0.022 : ['santa', 'swim', 'bandage'].includes(id) ? 0.017 : 0.008, lap: ['santa', 'skate'].includes(id) ? 0.1 : 0 }));
  if (id === 'knight') o.push(fab('cape', { part: 'j_knight_cape_' + sex, ...cut, skirt: true }, sex, cols));
  if (J.own && skirt) o.push(fab('frill', { part: `j_${id}_frill_${sex}`, ...cut }, sex, cols, { sit: 0.007, lap: id === 'skate' ? 0.1 : 0 }));
  if (skirt) o.push({ key: 'under', part: 'body_' + sex, keep: SHORTS, hide: SHORTS, look: () => ({ kind: 'cloth', two: true, c: J.own && id !== 'idol' ? c.wear.jC : '#3a3a4a' }) }); // 속바지
  if (id === 'pirate') o.push(fab('jabot', { part: 'j_pirate_jabot_' + sex, ...cut }, sex, (d) => ({ cols: [d.wear.jnC, d.wear.jnC, d.wear.jnC] })));
  const bc = (d) => ({ cols: [d.wear.jbC, d.wear.jC2, SILVER], soft: ['nurse', 'navy', 'idol'].includes(id) ? 0.6 : 0 });
  if (id === 'swim') o.push(fab('bot', { ...BOT.short, zone: 'j_swimshort_z' }, sex, (d) => ({ cols: [d.wear.jbC, d.wear.jC3, '#ffffff'] }), { grow: sex === 'f' ? 1.1 : 1 }));
  else if (id === 'bandage') {} // 다리 붕대는 아래 '신발' 조각이 발까지 감싼다
  else if (!skirt) o.push(fab('bot', id === 'fire' ? { ...BOT.pants, zone: 'j_firepants_z' } : J.slim ? BOT.slim : BOT.pants, sex, bc, { grow: J.slim ? 1 : sex === 'f' ? 1.1 : 1, back: true }));
  else if (id === 'school') o.push(fab('bot', { part: 'j_pleats_tight_' + sex, tex: 'j_pleats_' + sex, zone: `j_pleats_${sex}_z`, hide: {} }, sex, bc, { sit: 0.012, lap: 0.1 }));
  else if (!['nurse', 'santa'].includes(id) && !J.own) o.push(fab('bot', { part: `j_pencil_tight_${sex}`, tex: `j_pencil_${sex}`, zone: `j_pencil_${sex}_z`, hide: { t: [[-9, 0.02]], l: [[-1, 0.8]] } }, sex, bc, { back: true }));
  if (J.tie) o.push(fab('neck', { part: J.bow && skirt ? 'bow' : J.tie, tex: J.bow && skirt ? 'c_bow' : 'c_' + J.tie }, sex, (d) => ({ cols: [d.wear.jtC, '#ffffff', '#ffffff'] }), { dz: sex === 'm' ? 0.016 : 0.008 }));
  if (J.shoe === 'slide') o.push(fab('shoe', { part: 'j_swim_shoe_' + sex, tex: 'j_swim_shoe', zone: 'j_swim_shoe_z' }, sex, (d) => ({ cols: [d.wear.jsC, mix(d.wear.jsC, '#1a1440', 0.3), '#ffffff'] })));
  else if (J.shoe === 'leg') o.push(fab('shoe', { part: 'j_bandleg_leg_' + sex, tex: 'j_bandleg_' + sex, zone: `j_bandleg_${sex}_z`, hide: { t: [[-9, 0]], l: [[-1, 9]], f: [[0, 9]] } }, sex, cols));
  else o.push(fab('shoe', id === 'knight' ? RUBBER : id === 'skate' ? { ...SHOE.boots, tex: 'j_skateboot' } : SHOE[J.shoe], sex, (d) => ({ cols: [d.wear.jsC, id === 'skate' ? mix(d.wear.jsC, '#8a90b8', 0.4) : J.shoe === 'boots' ? mix(d.wear.jsC, '#ffc890', 0.75) : '#ffffff', '#ffffff'] })));
  if (id === 'skate') o.push(fab('blade', { part: 'j_blade', tex: 'j_blade', zone: 'j_blade_z' }, sex, (d) => ({ cols: ['#dfe6f0', mix(d.wear.jsC, '#2a2440', 0.55), '#ffffff'] })));
  const hc = (d) => ({ cols: J.hat(d.wear) }), on = (k) => ({ part: `j_${k}_${fb}`, tex: 'j_' + k, zone: `j_${k}_z` }); // on: 얼굴마다 맞춘 소품
  if (J.hat && w.jhat) o.push(J.face ? fab('hat', on(J.face), sex, hc, { onface: true }) : fab('hat', { part: 'j_hat_' + id, tex: 'j_hat_' + id, zone: `j_hat_${id}_z` }, sex, hc));
  if (J.mask && w.jhat) o.push(fab('mask', on('mask'), sex, hc, { onface: true }));
  if (JOBS[id].hold && w.jhold) o.push(id === 'santa' ? fab('hold', { part: 'j_cane', tex: 'j_cane', zone: 'j_cane_z' }, sex, (d) => ({ cols: [d.wear.jC2, d.wear.jC, '#4fae74'] })) : fab('hold', { part: 'j_staff', tex: 'j_staff', zone: 'j_staff_z' }, sex, (d) => ({ cols: ['#9a7048', d.wear.jC3, '#6fc8ea'] })));
  return o;
}

export function layers(c) {
  const sex = c.body.base, w = c.wear, fb = c.face.base, man = ['saku', 'hsm'].includes(fb), o = [];
  o.push({ key: 'body', part: 'body_' + sex, px: ['skin_body', 'skin_body_z'], look: () => ({ kind: 'skin', body: true, line: mix(c.body.skin, '#7a2c2c', 0.6) }) });
  const sk = man ? 'skin_face_m' : 'skin_face_f', iris = 'e_iris_' + c.face.iris, lash = c.face.lash, brow = c.face.brow, shine = 'e_shine_' + (c.face.iris === 'vic' ? 'vic' : 'shibu'), ln = 'e_line_' + (lash === 'none' ? 'hsm' : lash);
  o.push({ key: 'face', part: 'face_' + fb, img: [sk, man ? 'skin_scalp_m' : 'skin_scalp_f', 'e_white', 'e_mouth', shine, ln, ...(lash === 'none' ? [] : ['e_lash_' + lash]), ...(brow === 'none' ? [] : ['e_brow_' + brow])], px: [iris], look: (s, d) => {
    const dark = mix(mix(d.hair.c, '#2a1424', 0.62), '#1a0c18', 0.15), bc = d.face.browOwn ? d.face.browC : mix(d.hair.c, '#4a2436', 0.35);
    if (s === 'skin') return { kind: 'face', face: sk, scalp: d.hair.b === 'none' && d.hair.f === 'none' ? null : man ? 'skin_scalp_m' : 'skin_scalp_f', line: d.hair.b === 'none' ? null : mix(d.body.skin, '#7a2c2c', 0.6) }; if (s === 'white') return { kind: 'eye', img: 'e_white' }; if (s === 'mouth') return { kind: 'eye', img: 'e_mouth' };
    if (s === 'iris') return { kind: 'eye', iris, order: 1 }; if (s === 'shine') return { kind: 'eye', img: shine, order: 2 }; if (s === 'line') return { kind: 'eye', img: ln, c: dark, order: 3 };
    if (s === 'lash') return lash === 'none' ? { none: true, kind: 'eye' } : { kind: 'eye', img: 'e_lash_' + lash, c: dark, order: 4 }; return brow === 'none' ? { none: true, kind: 'eye' } : { kind: 'eye', img: 'e_brow_' + brow, c: bc, order: 5 };
  } });
  const job = w.set === 'job', press = job && w.jhat ? PRESS[w.job] : null, n0 = o.length;
  if (c.hair.f !== 'none') o.push(hair(c.hair.f, 'f')); if (c.hair.b !== 'none') o.push(hair(c.hair.b, 'b'));
  if (c.hair.x !== 'none' && !(job && w.jhat && JOB[w.job].hat && !JOBS[w.job].light)) o.push(hair(c.hair.x, 'x'));
  for (const l of o.slice(n0)) l.press = press; if (job) return [...o, ...jobLayers(c, sex)];
  const T = TOP[w.top], dress = DRESS.includes(w.top), full = FIXED.includes(w.top), tc = (d) => (full ? { hue: d.wear.hue } : { cols: [d.wear.topC, d.wear.topC2, d.wear.topC3], pat: d.wear.topP, text: d.wear.txt });
  o.push(fab('top', T, sex, tc, { grow: LOOSE.includes(w.top) && sex === 'f' ? 1.1 : 1 }));
  const B = dress ? { ...BOT.skirt, tex: T.tex } : BOT[w.bot]; o.push(fab('bot', B, sex, dress ? (d) => { const q = tc(d); delete q.text; return q; } : (d) => ({ cols: [d.wear.botC, d.wear.botC2, d.wear.botC2], pat: d.wear.botP }), { grow: dress ? 1 : ['pants', 'crop'].includes(w.bot) ? (sex === 'f' ? 1.12 : 1) : w.bot === 'short' ? 1.14 : w.bot === 'slim' ? 1 : w.bot === 'pleatl' ? 1.12 : 1.06, back: true, tuck: !LONGS.includes(w.bot) || dress || !(LOOSE.includes(w.top) || w.top === 'vest') ? 0 : w.top === 'vest' && w.bot.startsWith('pleat') ? 0.07 : 0.24 }));
  if (w.neck !== 'none') o.push(fab('neck', { part: w.neck, tex: 'c_' + w.neck }, sex, (d) => ({ cols: [d.wear.neckC, '#ffffff', '#ffffff'] })));
  if (LOOSE.includes(w.top) && ['pleat', 'skirt'].includes(w.bot)) o[o.length - (w.neck === 'none' ? 1 : 2)].hide = { t: [[-0.35, 0]], l: [[-1, 0.16]] };
  const S = SHOE[w.shoe], sf = S.tex.includes('_pumps_'); o.push(fab('shoe', S, sex, (d) => (sf ? {} : { cols: [d.wear.shoeC, w.shoe === 'boots' ? mix(d.wear.shoeC, '#ffc890', 0.75) : '#ffffff', '#ffffff'] })));
  return o;
}
// 표정 → 얼굴 움직임
export const EXPR = { smile: { MTH_Fun: 1, BRW_Fun: 0.6, EYE_Joy: 0.12 }, happy: { EYE_Joy: 1, MTH_Joy: 1, BRW_Joy: 1 }, wow: { EYE_Surprised: 1, MTH_Surprised: 1, BRW_Surprised: 1 }, angry: { EYE_Angry: 1, MTH_Angry: 1, BRW_Angry: 1 }, sad: { EYE_Sorrow: 1, MTH_Sorrow: 1, BRW_Sorrow: 1 }, wink: { EYE_Joy_L: 1, MTH_Fun: 1, BRW_Joy: 0.5 }, sleep: { EYE_Close: 1, BRW_Fun: 0.5 }, pout: { MTH_U: 0.35, MTH_Down: 0.8, BRW_Angry: 0.7, EYE_Angry: 0.4 } };
export const MOUTH = { a: { MTH_A: 1 }, i: { MTH_I: 1 }, u: { MTH_U: 1 }, e: { MTH_E: 1 }, o: { MTH_O: 1 }, up: { MTH_Up: 1 }, down: { MTH_Down: 1 } };
