// three 장면: 조각을 뼈대에 붙이고, 조립 부품·자세·움직임을 다룬다
import * as T from '../../../assets/vendor/three/three.min.js';
import * as K from './kit.js';
import { ALIAS, makeRig, refit, regions, hideIdx, faceInfo, faceWarp, hairWarp, clamp, smooth } from './rig.js';
import { cloth, bodyTex, faceTex, irisTex, canvas, mix } from './paint.js';
import { layers, EXPR, MOUTH } from './wear.js';
import { boneQuats, animPose } from './anim.js';

const grad = (() => { const t = new T.DataTexture(new Uint8Array([255]), 1, 1, T.RedFormat); t.needsUpdate = true; return t; })();
const tset = (t) => { t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; return t; };

/* ---------- 애니 재질: 두 단계 그림자 + 테두리 빛 + 머리카락 윤기 ---------- */
// 그림자 색 = 바탕색 × 이 값
const SHADE = { skin: '#f6cfca', face: '#f8d8d4', hair: '#b9a4d2', cloth: '#bdb2dc', gloss: '#a596cc', metal: '#8d86b8', matte: '#b3a6d6' };
const SPE = { value: null };
export function cel(kind, extra) {
  const m = new T.MeshToonMaterial({ gradientMap: grad, ...extra }), mode = { hair: 1, gloss: 2, metal: 3, skin: 4, face: 5 }[kind] || 0, skin = mode === 4 || mode === 5;
  const sh = { value: new T.Color(SHADE[kind] || SHADE.cloth) }, spe = mode === 1 && extra.map;
  m.customProgramCacheKey = () => 'cel2' + mode + (spe ? 's' : '');
  m.onBeforeCompile = (s) => {
    s.uniforms.uSh = sh; if (spe) s.uniforms.uSpe = SPE;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uSh; ${spe ? 'uniform sampler2D uSpe;' : ''}`)
      .replace('#include <lights_toon_fragment>', '#include <lights_toon_fragment>\nmaterial.diffuseColor = vec3(1.0);')
      .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', `
  vec3 Ld = directionalLights[0].direction, Vd = normalize(vViewPosition);
  float got = clamp(reflectedLight.directDiffuse.g * PI / max(directionalLights[0].color.g, 0.001), 0.0, 1.0);
  float nl = dot(normal, Ld), fre = 1.0 - clamp(dot(normal, Vd), 0.0, 1.0);
  float lit = smoothstep(${mode === 5 ? '-0.30, -0.16' : mode === 4 ? '-0.08, 0.05' : '0.02, 0.14'}, nl) * ${mode === 5 ? 'mix(1.0, smoothstep(0.3, 0.7, got), step(-0.05, nl))' : 'smoothstep(0.35, 0.65, got)'};
  vec3 base = diffuseColor.rgb, shade = base * uSh;
  vec3 outgoingLight = mix(shade, base, lit);
  ${spe ? `float sp = texture2D(uSpe, vMapUv).r, lu = dot(diffuse, vec3(0.3, 0.6, 0.1)); outgoingLight += sp * mix(base * 1.6 + 0.03, vec3(0.5), smoothstep(0.02, 0.6, lu)) * (0.35 + 0.65 * lit) * 0.55;` : ''}
  ${mode === 2 ? 'float sp = pow(max(dot(normal, normalize(Ld + Vd)), 0.0), 60.0); outgoingLight = mix(outgoingLight, vec3(1.0), smoothstep(0.35, 0.5, sp) * 0.8);' : ''}
  ${mode === 3 ? 'float mt = normal.y * 0.5 + normal.x * 0.35; outgoingLight = mix(base * uSh * 0.9, base * 1.12, smoothstep(-0.12, -0.02, mt)); outgoingLight = mix(outgoingLight, mix(base, vec3(1.0), 0.75), smoothstep(0.34, 0.38, mt) * (1.0 - smoothstep(0.5, 0.54, mt)));' : ''}
  ${skin ? '' : 'float rl = smoothstep(0.68, 0.8, fre) * smoothstep(-0.25, 0.35, normal.y * 0.4 + nl * 0.7); outgoingLight += (base * 0.28 + 0.03) * rl;'}
  outgoingLight += totalEmissiveRadiance;`);
  };
  return m;
}
/* ---------- 재질 ---------- */
export function material(kind, col, style, extra = {}) {
  const c = col && col.isColor ? col : new T.Color(col), toon = style === 'toon';
  if (kind === 'glass') return new T.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.48, roughness: 0.08, metalness: 0.1, depthWrite: false, side: T.DoubleSide, ...extra });
  if (kind === 'glow') return new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9, roughness: 0.5, ...extra });
  if (kind === 'eye') return new T.MeshBasicMaterial({ color: c, ...extra });
  if (toon) return cel(kind, { color: c, ...extra });
  if (kind === 'metal') return new T.MeshStandardMaterial({ color: c, roughness: 0.28, metalness: 0.72, ...extra });
  return new T.MeshStandardMaterial({ color: c, roughness: style === 'clay' ? 0.95 : { skin: 0.62, face: 0.66, cloth: 0.84, hair: 0.5, gloss: 0.18, matte: 0.78 }[kind] || 0.8, metalness: 0, ...extra });
}
/* ---------- 부품 모양 (크기 1 기준, 위쪽 = +y) ---------- */
const shapes = {};
export function shapeGeo(s) {
  if (shapes[s]) return shapes[s];
  const flat = (sh, d = 0.34) => { const g = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.08, bevelSegments: 4, curveSegments: 18 }); g.center(); g.computeBoundingBox(); const b = g.boundingBox; g.scale(1 / (b.max.x - b.min.x), 1 / (b.max.y - b.min.y), 1 / (b.max.z - b.min.z)); g.computeVertexNormals(); return g; };
  const lathe = (pts) => new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), 36);
  const sweep = (f, r, n = 28) => { class K extends T.Curve { getPoint(t, o = new T.Vector3()) { return o.set(...f(t)); } } const g = new T.TubeGeometry(new K(), n, 1, 16, false), p = g.attributes.position, k = new K(); for (let i = 0; i <= n; i++) { const c = k.getPointAt(i / n); for (let j = 0; j <= 16; j++) { const q = i * 17 + j, v = new T.Vector3().fromBufferAttribute(p, q).sub(c).multiplyScalar(r(i / n)).add(c); p.setXYZ(q, v.x, v.y, v.z); } } g.computeVertexNormals(); return g; };
  const G = {
    ball: () => new T.SphereGeometry(0.5, 36, 24), box: () => new T.RoundedBoxGeometry(1, 1, 1, 4, 0.08),
    cyl: () => lathe([[0, -0.5], [0.44, -0.5], [0.485, -0.485], [0.5, -0.44], [0.5, 0.44], [0.485, 0.485], [0.44, 0.5], [0, 0.5]]), cone: () => lathe([[0, -0.5], [0.46, -0.5], [0.495, -0.48], [0.49, -0.44], [0.03, 0.47], [0, 0.5]]),
    cap: () => new T.CapsuleGeometry(0.25, 0.5, 10, 24), ring: () => new T.TorusGeometry(0.42, 0.08, 18, 48).rotateX(Math.PI / 2), half: () => lathe([[0, 0], [0.5, 0], ...Array.from({ length: 13 }, (_, i) => [0.5 * Math.cos((i / 12) * Math.PI / 2), 0.5 * Math.sin((i / 12) * Math.PI / 2)])]),
    horn: () => sweep((t) => [0, t - 0.5, -0.55 * t * t + 0.18], (t) => (t ? 0.5 * Math.pow(1 - t, 0.8) : 0)), tube: () => sweep((t) => [0, Math.sin(t * Math.PI) * 0.84 - 0.42, Math.cos(t * Math.PI) * 0.42], (t) => (t && t < 1 ? 0.08 : 0)),
    heart: () => { const s = new T.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.9, 0.12, -0.5, 0.72, 0, 0.3); s.bezierCurveTo(0.5, 0.72, 0.9, 0.12, 0, -0.5); return flat(s); },
    star: () => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 + Math.PI / 2, r = i % 2 ? 0.25 : 0.5; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return flat(s); },
    gem: () => { const g = new T.CylinderGeometry(0.3, 0.5, 0.25, 8, 1).translate(0, 0.375, 0), h = new T.CylinderGeometry(0.5, 0.0, 0.75, 8, 1).translate(0, -0.125, 0); return merge([g, h]); },
    pyr: () => { const g = new T.ConeGeometry(Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); return merge([g]); }, plate: () => lathe([[0, -0.5], [0.44, -0.5], [0.5, -0.1], [0.5, 0.1], [0.44, 0.5], [0, 0.5]]),
    feather: () => { const s = new T.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.34, -0.25, -0.5, 0.3, 0, 0.5); s.bezierCurveTo(0.5, 0.3, 0.34, -0.25, 0, -0.5); return flat(s, 0.2); }
  };
  return (shapes[s] = G[s]());
}
function merge(gs) { const P = [], N = []; for (const g of gs) { const q = g.toNonIndexed(); q.computeVertexNormals(); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); } const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return o; }

/* ---------- 사람 하나 ---------- */
export class Person {
  constructor() {
    this.group = new T.Group(); this.group.name = 'character'; this.bones = {}; this.lay = new Map(); this.parts = new Map(); this.tex = new Map(); this.ready = new Set(); this.hands = {}; this.springs = []; this.last = 0;
  }
  get meshes() { const o = []; for (const l of this.lay.values()) o.push(...l.mesh); return o; }
  // 필요한 파일이 모두 준비됐는지 / 준비하기
  need(c) { const L = layers(c); return { L, parts: L.map((l) => l.part), img: [...new Set(['h_spe', ...L.flatMap((l) => l.img || [])])], px: [...new Set(L.flatMap((l) => l.px || []))] }; }
  has(c) { if (!this.rigs) return false; const n = this.need(c); return n.parts.every((p) => this.ready.has('p' + p)) && n.img.every((p) => this.ready.has('i' + p)) && n.px.every((p) => this.ready.has('x' + p)); }
  async prep(c) {
    await K.manifest(); this.rigs = K.rigs(); const n = this.need(c), P = (this.P = this.P || {}), I = (this.I = this.I || {}), X = (this.X = this.X || {});
    await Promise.all([...n.parts.map(async (p) => { P[p] = await K.part(p); this.ready.add('p' + p); }), ...n.img.map(async (p) => { I[p] = await K.image(p); this.ready.add('i' + p); }), ...n.px.map(async (p) => { X[p] = await K.pixels(p); this.ready.add('x' + p); })]);
    if (!SPE.value) SPE.value = tset(new T.Texture(I.h_spe));
  }
  build(c) {
    this.c = c; const L = layers(c), sh = L.find((l) => l.key === 'shoe'), D = (this.D = makeRig(this.rigs, { ...c.body, fh: this.rigs[this.P[sh.part].rig].leftFoot[2] }));
    const H = D.J.head, f = this.P[L.find((l) => l.key === 'face').part]; f.info = f.info || faceInfo(f, this.rigs);
    D.chin = (f.info.mouth[1] - 0.03) * D.head; D.hh = 0.222 * D.head - D.chin; D.chinY = H[1] + D.chin; D.H = H[1] + 0.222 * D.head; D.L = D.H - D.hh; D.eye = H[1] + f.info.eyes.l[1] * D.head;
    for (const n of D.order) { let b = this.bones[n]; if (!b) { b = this.bones[n] = new T.Bone(); b.name = n; } const p = D.par[n], a = D.J[n], q = p ? D.J[p] : [0, 0, 0]; b.position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]); b.quaternion.identity(); const par = p ? this.bones[p] : this.group; if (b.parent !== par) par.add(b); }
    for (const n in this.bones) if (!D.J[n]) { this.bones[n].removeFromParent(); delete this.bones[n]; }
    const keep = new Set(); this.springs = []; this.skirt = [];
    for (const l of L) { keep.add(l.key); this.layer(l, c, L); }
    for (const k of [...this.lay.keys()]) if (!keep.has(k)) this.drop(k);
    this.paint(c); this.syncParts(c);
  }
  drop(k) { const l = this.lay.get(k); if (!l) return; for (const m of l.mesh) this.kill(m); for (const b of l.ex) b.removeFromParent(); this.lay.delete(k); }
  kill(m) { m.removeFromParent(); if (m.userData.out) { m.userData.out.removeFromParent(); m.userData.out.material.dispose(); } m.geometry.dispose(); m.material.dispose(); }
  layer(l, c, L) {
    const p = this.P[l.part], D = this.D, fi = l.onface && this.P['face_' + c.face.base].info, fw = fi && faceWarp(c.face, fi), warp = fw ? (v) => fw(v, -1) : l.key === 'face' ? faceWarp(c.face, p.info) : l.hair ? hairWarp(c.hair, l.hair === 'b', l.press) : null, r = refit(p, this.rigs, D, { grow: l.grow, skirt: l.skirt, warp }); if (l.tuck) this.tuck(r.pos, l.tuck); if (l.dz) for (let i = 2; i < r.pos.length; i += 3) r.pos[i] += l.dz * D.k;
    if (l.key === 'body') this.slice(r.pos); const sit = l.sit ? this.sitMorph(r.pos, l.sit, l.lap) : null;
    let s = this.lay.get(l.key); if (s && s.part !== l.part) { this.drop(l.key); s = null; }
    if (!s) {
      s = { part: l.part, mesh: [], ex: [] }; this.lay.set(l.key, s);
      s.ex = p.extra.map((e) => { const b = new T.Bone(); b.name = e[0].replace(/^HairJoint-([\w]+).*/, 'hair_' + l.key + '_$1'); return b; });
      p.extra.forEach((e, i) => { const q = e[1], n = p.bones.length; s.ex[i].userData.up = typeof q === 'number' ? (q >= n ? s.ex[q - n] : p.bones[q]) : q || 'hips'; });
      for (const [slot] of p.g) { if (s.mesh.some((m) => m.userData.slot === slot)) continue; const m = new T.SkinnedMesh(new T.BufferGeometry(), new T.MeshBasicMaterial()); m.name = l.key + '_' + slot; m.userData.slot = slot; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; s.mesh.push(m); }
    }
    s.l = l; s.sit = !!sit;
    p.extra.forEach((e, i) => { const b = s.ex[i], up = b.userData.up, par = up.isBone ? up : this.bones[up] || this.bones.head, q = up.isBone ? r.ex[s.ex.indexOf(up)] : D.J[up] || D.J.head, a = r.ex[i]; if (b.parent !== par) par.add(b); b.position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]); b.quaternion.identity(); b.userData.rest = a; });
    const list = [...p.bones.map((n) => this.bones[n] || this.bones.head), ...s.ex], inv = list.map((b, i) => { const a = i < p.bones.length ? D.J[b.name] : r.ex[i - p.bones.length]; return new T.Matrix4().makeTranslation(-a[0], -a[1], -a[2]); });
    const sk = new T.Skeleton(list, inv), at = { position: new T.BufferAttribute(r.pos, 3), normal: new T.BufferAttribute(r.nor, 3), uv: new T.BufferAttribute(p.uv, 2), skinIndex: new T.BufferAttribute(p.j, 4), skinWeight: new T.BufferAttribute(p.w, 4, true) };
    if (l.hair && c.hair.grad > 0.01) at.color = this.hairGrad(r.pos, c, s);
    let idx = p.idx; if (l.key === 'body') { const hide = {}; for (const q of L) for (const k in q.hide || {}) (hide[k] = hide[k] || []).push(...q.hide[k]); p.reg = p.reg || regions(p, this.rigs); idx = hideIdx(p, p.reg, hide); }
    if (l.keep) { p.reg = p.reg || regions(p, this.rigs); idx = hideIdx(p, p.reg, l.keep, true); for (let i = 0; i < r.pos.length; i++) r.pos[i] += r.nor[i] * 0.0025; } // 몸에 붙는 옷: 살갗에서 그 부분만 떼어 띄운다
    for (const m of s.mesh) {
      const g = new T.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]);
      let ix; if (l.key === 'body') ix = idx; else if (l.keep) ix = idx; else { const gs = p.g.filter((q) => q[0] === m.userData.slot); ix = gs.length === 1 ? idx.subarray(gs[0][1], gs[0][1] + gs[0][2]) : Uint16Array.from(gs.flatMap((q) => [...idx.subarray(q[1], q[1] + q[2])])); } g.setIndex(new T.BufferAttribute(ix.slice(), 1));
      if (l.key === 'face') { const names = (this.morphs = Object.keys(p.mor)); g.morphAttributes.position = names.map((n) => { const a = new T.BufferAttribute(p.mor[n].map((v) => v * D.head), 3); a.name = n; return a; }); g.morphTargetsRelative = true; }
      if (sit) { g.morphAttributes.position = sit.map((v, i) => { const a = new T.BufferAttribute(v, 3); a.name = 'sit' + 'LR'[i]; return a; }); g.morphTargetsRelative = true; }
      m.geometry.dispose(); m.geometry = g; m.userData.layer = l.key; if (l.key === 'face' || sit) m.updateMorphTargets(); else { delete m.morphTargetInfluences; delete m.morphTargetDictionary; } if (m.parent !== this.group) this.group.add(m); m.bind(sk, new T.Matrix4());
    }
    if (l.hair) for (const b of s.ex) this.springs.push(b); if (l.skirt) for (const b of s.ex) { const q = /_([LR])_Skirt(Front|Back|Side)/.exec(b.name); if (q) this.skirt.push([b, q[1], q[2], { pleat: 0.05, pleatl: 0.1, skirtl: 0.25 }[l.part] || (l.key === 'low' ? 0.3 : 0.42)]); }
  }
  // 허벅지 둘레를 높이마다 재 둔다 (앉을 때 치마가 내려앉을 자리)
  slice(pos) { const h = this.D.J.hips[1] + 0.06, s = (this.girth = Array.from({ length: 40 }, () => [0, -9, 9])); for (let i = 0; i < pos.length; i += 3) { const q = s[Math.floor((h - pos[i + 1]) / 0.02)]; if (!q) continue; q[0] = Math.max(q[0], Math.abs(pos[i])); q[1] = Math.max(q[1], pos[i + 2]); q[2] = Math.min(q[2], pos[i + 2]); } for (let i = 1; i < 40; i++) if (s[i][1] < -8) s[i] = s[i - 1]; }
  // 퍼진 치마가 들뜨지 않게: 다리를 굽힌 만큼 허벅지에 붙는 모양 (왼쪽·오른쪽), gap 살에서 띄울 거리
  // lap: 앞자락을 무릎 쪽으로 더 내리는 길이 (짧은 치마)
  sitMorph(pos, gap, lap = 0) {
    const h = this.D.J.hips[1] + 0.06, k = this.D.k, o = [new Float32Array(pos.length), new Float32Array(pos.length)];
    for (let i = 0; i < pos.length; i += 3) {
      const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], q = this.girth[clamp(Math.floor((h - y) / 0.02), 0, 39)], t = smooth(h - 0.03 * k, h - 0.12 * k, y), l = smooth(-0.075 * k, 0.075 * k, x); if (q[1] < -8 || !t) continue;
      const rx = q[0] + gap * 1.5, zc = (q[1] + q[2]) / 2, rz = (q[1] - q[2]) / 2 + gap, a = clamp(x / rx, -1, 1), b = clamp((z - zc) / rz, -1, 1), m = Math.max(1, Math.pow(a ** 4 + b ** 4, 0.25)), dx = ((a * rx) / m - x) * t, dz = (zc + (b * rz) / m - z) * t; // 모서리가 둥근 네모
      o[0][i] = dx * l; o[0][i + 2] = dz * l; o[1][i] = dx * (1 - l); o[1][i + 2] = dz * (1 - l); if (lap) { const dy = -lap * k * smooth(h - 0.08 * k, h - 0.3 * k, y) * smooth(q[2], q[1], z); o[0][i + 1] = dy * l; o[1][i + 1] = dy * (1 - l); }
    }
    return o;
  }
  // 헐렁한 윗옷 안으로 치마 윗부분을 모은다
  tuck(pos, f) { const h = this.D.J.hips, k = this.D.k, y1 = h[1] - 0.10 * k, y0 = y1 - 0.11 * k; for (let i = 0; i < pos.length; i += 3) { const s = 1 - f * (pos[i + 2] < h[2] ? 0.35 : 1) * smooth(y0, y1, pos[i + 1]); pos[i] = h[0] + (pos[i] - h[0]) * s; pos[i + 2] = h[2] + (pos[i + 2] - h[2]) * s; } }
  hairGrad(pos, c) { const D = this.D, a = new T.Color(c.hair.c), b = new T.Color(c.hair.c2), n = pos.length / 3, o = new Float32Array(n * 3), q = new T.Color(); let lo = 1e9; for (let i = 1; i < pos.length; i += 3) lo = Math.min(lo, pos[i]); this.hairLo = Math.min(lo, D.chinY - D.hh * 0.05); const y1 = D.chinY + D.hh * 0.85, y0 = this.hairLo, s = 0.95 + (0.2 - 0.95) * c.hair.grad; for (let i = 0; i < n; i++) { const t = (y1 - pos[i * 3 + 1]) / (y1 - y0), k = clamp((t - s + 0.15) / (1.05 - s + 0.15), 0, 1); q.copy(a).lerp(b, k * k * (3 - 2 * k)); o[i * 3] = q.r; o[i * 3 + 1] = q.g; o[i * 3 + 2] = q.b; } return new T.BufferAttribute(o, 3); }
  // 그림 하나 (열쇠가 바뀌면 다시 그린다)
  ctex(id, key, draw) { let t = this.tex.get(id); if (!t) { t = { cv: canvas(4), key: null }; this.tex.set(id, t); } if (t.key !== key) { const w = t.cv.width, h = t.cv.height; t.key = key; draw(t.cv); if (!t.t || w !== t.cv.width || h !== t.cv.height) { const o = t.t; t.t = tset(new T.CanvasTexture(t.cv)); if (o) o.dispose(); } t.t.needsUpdate = true; } return t.t; }
  itex(n) { let t = this.tex.get('!' + n); if (!t) { t = { t: tset(new T.Texture(this.I[n])) }; this.tex.set('!' + n, t); } return t.t; }
  paint(c) {
    this.c = c; const st = c.view.style, X = this.X;
    for (const s of this.lay.values()) for (const m of s.mesh) {
      const q = s.l.look(m.userData.slot, c); let map = null, key = q.kind + '|' + st + '|' + (q.c || '') + '|' + (q.vc ? 1 : 0);
      if (q.img) map = this.itex(q.img); else if (q.cloth) map = this.ctex(s.l.key + m.userData.slot, JSON.stringify(q.cloth), (cv) => cloth(cv, X[q.cloth.tex], q.cloth.zone && X[q.cloth.zone], q.cloth));
      else if (q.body) map = this.ctex('body', [c.hair.b === 'none' || c.hair.c, c.body.skin, c.wear.set, c.wear.job === 'swim', c.wear.jnC, c.wear.top, c.wear.topC, c.wear.sock, c.wear.sockC, c.wear.sockC2, c.wear.sockP].join(), (cv) => bodyTex(cv, X.skin_body, X.skin_body_z, c));
      else if (q.face) map = this.ctex('face', [q.face, q.scalp, c.hair.c, c.body.skin, c.face.blush, c.face.blushC, c.face.frec].join(), (cv) => { cv.width = cv.height = 1024; faceTex(cv, this.I[q.face], c, q.face.endsWith('m'), q.scalp && this.I[q.scalp]); });
      else if (q.iris) map = this.ctex('iris', [q.iris, c.face.eyeC, c.face.odd && c.face.eyeR].join(), (cv) => irisTex(cv, X[q.iris], c.face.eyeC, c.face.odd ? c.face.eyeR : c.face.eyeC));
      m.visible = !q.none; m.renderOrder = q.order || 0; m.castShadow = !q.order; key += '|' + (map ? map.uuid : '');
      if (m.userData.mk !== key) { m.userData.mk = key; m.material.dispose(); m.material = material(q.kind, q.vc ? '#ffffff' : q.c || '#ffffff', st, { map, ...(q.vc ? { vertexColors: true } : {}), ...(q.cut ? { alphaTest: 0.5 } : {}), ...(q.two ? { side: T.DoubleSide } : {}), ...(s.l.back ? { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 600 } : {}), ...(q.order ? { transparent: true, depthWrite: false } : {}) }); m.userData.kind = q.kind; }
      m.userData.line = q.order || q.kind === 'eye' ? null : q.line; m.userData.cut = q.cut;
    }
    this.outline(st === 'toon');
  }
  outline(on) {
    for (const m of this.meshes) {
      let o = m.userData.out; const want = on && m.userData.line && m.visible;
      if (!want) { if (o) { o.removeFromParent(); o.material.dispose(); m.userData.out = null; } continue; }
      if (!o) { const mt = new T.MeshBasicMaterial({ side: T.BackSide }); mt.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `float od = distance(cameraPosition, (modelMatrix * vec4(position, 1.0)).xyz);\nvec3 transformed = position + normal * clamp(od * 0.00045, 0.0003, 0.0032);`); }; o = new T.SkinnedMesh(m.geometry, mt); o.userData.outline = true; o.frustumCulled = false; o.raycast = () => {}; m.userData.out = o; }
      if (m.userData.cut !== !!o.material.alphaTest || (m.userData.cut && o.material.map !== m.material.map)) { o.material.alphaTest = m.userData.cut ? 0.5 : 0; o.material.map = m.userData.cut ? m.material.map : null; o.material.needsUpdate = true; }
      o.geometry = m.geometry; o.skeleton = m.skeleton; o.bindMatrix.copy(m.bindMatrix); o.bindMatrixInverse.copy(m.bindMatrixInverse); o.material.color.set(m.userData.line); if (m.geometry.morphAttributes.position) { o.updateMorphTargets(); o.morphTargetInfluences = m.morphTargetInfluences; } if (o.parent !== this.group) this.group.add(o);
    }
  }
  /* ---------- 조립 부품 ---------- */
  bone(b) { return this.bones[ALIAS[b] || b]; }
  unit(b) { return b === 'head' ? this.D.hh : this.D.L * 0.26; }
  center(b) { return b === 'head' ? [0, this.D.hh * 0.47 + this.D.chin, this.D.hh * 0.06] : [0, 0, 0]; }
  syncParts(c) {
    const keep = new Set();
    for (const p of c.parts) for (const mir of p.mir ? [0, 1] : [0]) {
      const id = p.id + (mir ? '~' : ''); keep.add(id); let m = this.parts.get(id);
      if (!m) { m = new T.Mesh(shapeGeo(p.s), new T.MeshBasicMaterial()); m.castShadow = m.receiveShadow = true; m.userData.part = p.id; m.userData.mir = !!mir; m.name = 'part'; this.parts.set(id, m); }
      if (m.geometry !== shapeGeo(p.s)) m.geometry = shapeGeo(p.s);
      const mk = [p.c, p.m, c.view.style].join(); if (m.userData.mk !== mk) { m.userData.mk = mk; m.material.dispose(); m.material = material(p.m, p.c, c.view.style); }
      const bn = mir ? p.b.replace(/[LR]$/, (x) => (x === 'L' ? 'R' : 'L')) : p.b, u = this.unit(p.b), o = this.center(p.b), q = mir ? -1 : 1;
      if (m.parent !== this.bone(bn)) this.bone(bn).add(m);
      m.position.set(p.p[0] * u * q + o[0], p.p[1] * u + o[1], p.p[2] * u + o[2]); m.rotation.set(p.r[0] * Math.PI / 180, p.r[1] * q * Math.PI / 180, p.r[2] * q * Math.PI / 180); m.scale.set(p.z[0] * u, p.z[1] * u, p.z[2] * u); m.visible = !p.hide;
    }
    for (const [k, m] of this.parts) if (!keep.has(k)) { m.removeFromParent(); m.material.dispose(); this.parts.delete(k); }
  }
  // 화면에서 옮긴 부품의 값을 데이터로
  readPart(p) { const m = this.parts.get(p.id), u = this.unit(p.b), o = this.center(p.b), f = (v) => Math.round(v * 1000) / 1000, d = (v) => Math.round((v * 180) / Math.PI * 10) / 10; p.p = [f((m.position.x - o[0]) / u), f((m.position.y - o[1]) / u), f((m.position.z - o[2]) / u)]; p.r = [d(m.rotation.x), d(m.rotation.y), d(m.rotation.z)]; p.z = m.scale.toArray().map((v) => Math.max(0.01, f(Math.abs(v) / u))); }
  /* ---------- 자세 ---------- */
  pose(v, y = 0) {
    // 몸이 넓으면 팔을 조금 벌려 옷에 파묻히지 않게
    const b = this.c.body, fat = Math.max(0, b.w * (b.hi + b.wa) / 2 - 1) * 42; if (fat) { v = { ...v }; for (const k of ['auL', 'auR']) if (v[k] < 40) v[k] += fat * (1 - Math.max(0, v[k] - 10) / 30); }
    if (this.lay.has('frill')) { v = { ...v }; for (const k of ['auL', 'auR']) if (v[k] < 24) v[k] = Math.max(v[k], 24 - Math.abs(v[k.replace('u', 'f')] || 0) * 0.5); } // 퍼진 치마에 손이 묻히지 않게
    const q = boneQuats(v, { L: this.c.pose.hl, R: this.c.pose.hr }, this.lay.has('hold')), D = this.D, R = Math.PI / 180; for (const n in q) if (this.bones[n]) this.bones[n].quaternion.set(...q[n]);
    // 치마는 다리를 따라 들린다
    for (const [b, s, w, fl] of this.skirt) {
      const g = s === 'L' ? 1 : -1, lf = (v['lf' + s] || 0) * R, lu = (v['lu' + s] || 0) * R, ot = (v['lf' + (s === 'L' ? 'R' : 'L')] || 0) * R;
      if (w === 'Front') b.rotation.set(-Math.max(0.02, lf * 1.02 - fl * smooth(0.4, 1.4, lf), ot * 0.3), 0, g * Math.max(0, lu) * 0.9); else if (w === 'Back') b.rotation.set(Math.max(0.02, -lf * 1.02, -ot * 0.3), 0, g * Math.max(0, lu) * 0.6); else b.rotation.set(-lf * 0.55, 0, g * (Math.max(0, lu) + Math.min(0.14, Math.abs(lf) * 0.14)));
    }
    for (const s of this.lay.values()) if (s.sit) for (const m of s.mesh) 'LR'.split('').forEach((k, i) => { m.morphTargetInfluences[i] = smooth(20, 75, v['lf' + k] || 0); });
    this.bones.hips.position.set(...D.J.hips); this.group.updateMatrixWorld(true);
    // 가장 낮은 곳이 바닥에 닿게
    const t = new T.Vector3(); let lo = 1e9; const gy = this.group.matrixWorld.elements[13], at = (b, x, yy, z) => { t.set(x, yy, z).applyMatrix4(this.bones[b].matrixWorld); lo = Math.min(lo, t.y - gy); };
    const ay = D.ay + (this.lay.has('blade') ? 0.034 * D.foot : 0); for (const s of ['left', 'right']) { at(s + 'Foot', 0, -ay, -0.05 * D.foot); at(s + 'Foot', 0, -ay, 0.15 * D.foot); at(s + 'LowerLeg', 0, 0, D.g.LowerLeg[1]); at(s + 'LowerLeg', 0, 0, -D.g.LowerLeg[1]); at(s + 'Hand', 0, 0, 0); } at('hips', 0, -D.g.hips[1] * 1.25, -D.g.hips[1] * 0.5);
    this.bones.hips.position.y += y * D.L - lo; this.bones.hips.updateMatrixWorld(true);
  }
  face(blink = 0) {
    const s = this.lay.get('face'); if (!s) return; const f = this.c.face, E = { ...(EXPR[f.expr] || {}) }, k = f.ek, v = {}; for (const n in E) v[n] = E[n] * k;
    if (f.mouth !== 'auto') { for (const n in v) if (n.startsWith('MTH')) delete v[n]; Object.assign(v, MOUTH[f.mouth]); }
    const shut = Math.max(v.EYE_Close || 0, v.EYE_Joy || 0); if (blink && shut < 0.5 && !v.EYE_Close_L) v.EYE_Close = Math.max(v.EYE_Close || 0, blink * (1 - shut));
    for (const m of s.mesh) for (let i = 0; i < this.morphs.length; i++) m.morphTargetInfluences[i] = v[this.morphs[i]] || 0;
  }
  // 머리카락 흔들림
  sway(dt, on) {
    if (!on || dt <= 0) { for (const b of this.springs) { b.quaternion.identity(); b.userData.tip = null; } return; }
    const V = (this.V = this.V || [0, 1, 2, 3, 4].map(() => new T.Vector3())), Q = (this.Q = this.Q || [0, 1].map(() => new T.Quaternion())), D = this.D, n = Math.min(3, Math.max(1, Math.round(dt * 60))), hc = this.bones.head.localToWorld(new T.Vector3(0, 0.11 * D.head, 0.005 * D.head)), hr = 0.095 * D.head;
    for (const b of this.springs) {
      const u = b.userData, ch = b.children.find((x) => x.isBone); const ax = ch ? V[0].copy(ch.position) : V[0].copy(b.position).setLength(0.05 * D.head), len = ax.length() || 0.03; ax.divideScalar(len);
      b.quaternion.identity(); b.updateWorldMatrix(false, false); const o = V[1].setFromMatrixPosition(b.matrixWorld), pq = b.parent.getWorldQuaternion(Q[0]), rest = V[2].copy(ax).applyQuaternion(pq);
      if (!u.tip) { u.tip = rest.clone().multiplyScalar(len).add(o); u.old = u.tip.clone(); }
      for (let i = 0; i < n; i++) { const nx = V[3].copy(u.tip).sub(u.old).multiplyScalar(0.72).add(u.tip).addScaledVector(rest, 0.13 * len); nx.y -= 0.01 * len; u.old.copy(u.tip); nx.sub(o).setLength(len).add(o); const d = nx.distanceTo(hc); if (d < hr) nx.sub(hc).setLength(hr).add(hc).sub(o).setLength(len).add(o); u.tip.copy(nx); }
      const dir = V[4].copy(u.tip).sub(o).normalize().applyQuaternion(Q[1].copy(pq).invert()); b.quaternion.setFromUnitVectors(ax, dir); b.updateWorldMatrix(false, false);
    }
  }
  tick(sec, still) {
    const c = this.c, p = still || c.pose.anim === 'none' ? c.pose.v : animPose(c.pose.anim, sec, c.pose.v); this.pose(p, p.y || 0);
    const t = sec % 3.9, b = still ? 0 : t > 3.7 ? Math.sin(((t - 3.7) / 0.2) * Math.PI) : 0; this.face(b); this.sway(Math.min(0.06, sec - this.last), !still); this.last = sec;
  }
}
export { T, mix };
