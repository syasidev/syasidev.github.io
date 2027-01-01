// three 장면: 메시 조각을 뼈대에 붙이고, 조립 부품·자세·움직임을 다룬다
import * as T from '../../../assets/vendor/three/three.min.js';
import { Builder } from './build.js';
import { BONES } from './body.js';
import { drawFace, drawPattern, drawText, mix } from './face.js';
import { boneQuats, animPose } from './anim.js';

const grad = (() => { const t = new T.DataTexture(new Uint8Array([255]), 1, 1, T.RedFormat); t.needsUpdate = true; return t; })();
const canvas = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const get = (c, path) => (path[0] === '#' ? path : path.split('.').reduce((o, k) => o[k], c));
export const cmat = () => new T.MeshStandardMaterial();

/* ---------- 애니 재질: 색이 도는 두 단계 그림자 + 테두리 빛 + 머리카락 윤기 ---------- */
// 그림자 색 = 바탕색 × 이 값. 살은 붉게, 천은 보랏빛으로
const SHADE = { skin: '#f2c3bb', face: '#f8d6cf', hair: '#a890c8', cloth: '#b3a6d6', gloss: '#a596cc', metal: '#8d86b8', matte: '#b3a6d6' };
const HEADU = { c: { value: new T.Vector3(0, 1.4, 0) }, h: { value: 0.25 } };
export function cel(kind, extra) {
  const m = new T.MeshToonMaterial({ gradientMap: grad, ...extra }), mode = { hair: 1, gloss: 2, metal: 3, skin: 4, face: 5 }[kind] || 0;
  const sh = { value: new T.Color(SHADE[kind] || SHADE.cloth) };
  m.customProgramCacheKey = () => 'cel' + mode;
  m.onBeforeCompile = (s) => {
    s.uniforms.uSh = sh; s.uniforms.uHc = HEADU.c; s.uniforms.uHh = HEADU.h;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOp = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vOp; uniform vec3 uSh; uniform vec3 uHc; uniform float uHh;`)
      .replace('#include <lights_toon_fragment>', '#include <lights_toon_fragment>\nmaterial.diffuseColor = vec3(1.0);')
      .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', `
  vec3 Ld = directionalLights[0].direction, Vd = normalize(vViewPosition);
  float got = clamp(reflectedLight.directDiffuse.g * PI / max(directionalLights[0].color.g, 0.001), 0.0, 1.0);
  float nl = dot(normal, Ld), fre = 1.0 - clamp(dot(normal, Vd), 0.0, 1.0);
  float lit = smoothstep(${mode === 4 || mode === 5 ? '-0.06, 0.05' : '0.10, 0.17'}, nl) * smoothstep(0.35, 0.65, got);
  vec3 base = diffuseColor.rgb;
  // 그림자 안에도 옅은 단계를 하나 더
  vec3 shade = base * uSh, deep = shade * mix(vec3(1.0), uSh, 0.45);
  shade = mix(deep, shade, smoothstep(-0.62, -0.42, nl));
  vec3 outgoingLight = mix(shade, base, lit);
  // 명암 경계에 도는 붉은 기
  ${mode === 4 || mode === 5 ? 'float ed = smoothstep(-0.16, -0.02, nl) * (1.0 - smoothstep(0.02, 0.16, nl)); outgoingLight = mix(outgoingLight, base * vec3(1.0, 0.76, 0.70), ed * 0.28);' : ''}
  ${mode === 1 ? `vec3 hp = (vOp - uHc) / uHh; float an = atan(hp.x, hp.z + 0.03);
  vec3 sn = normalize(vec3(hp.x, hp.y * 1.05, hp.z)); float jag = abs(fract(an * 3.1 + 0.2) - 0.5) * 0.17 + abs(fract(an * 7.7) - 0.5) * 0.07;
  float yb = sn.y + jag + normal.y * 0.10 - 0.06, ring = smoothstep(0.55, 0.575, yb) * (1.0 - smoothstep(0.64, 0.665, yb)) * step(hp.y, 0.5);
  float lum = dot(base, vec3(0.3, 0.6, 0.1)); vec3 hi = mix(base * (1.0 + 1.1 * (1.0 - lum)), vec3(1.0, 0.97, 1.0), mix(0.13, 0.42, smoothstep(0.02, 0.45, lum))); outgoingLight = mix(outgoingLight, hi * mix(uSh, vec3(1.0), 0.35 + 0.65 * lit), ring * 0.8);
  float st = abs(fract(an * 4.3 + sin(hp.y * 5.0) * 0.12) - 0.5), s2 = abs(fract(an * 9.1 + 0.3 + sin(hp.y * 3.0) * 0.1) - 0.5); outgoingLight *= 1.0 - 0.16 * (1.0 - smoothstep(0.012, 0.03, st)) - 0.09 * (1.0 - smoothstep(0.01, 0.04, s2));
  outgoingLight *= mix(0.88, 1.06, smoothstep(-0.6, 0.35, hp.y));` : ''}
  ${mode === 2 ? 'float sp = pow(max(dot(normal, normalize(Ld + Vd)), 0.0), 60.0); outgoingLight = mix(outgoingLight, vec3(1.0), smoothstep(0.35, 0.5, sp) * 0.8);' : ''}
  ${mode === 3 ? 'float mt = normal.y * 0.5 + normal.x * 0.35; outgoingLight = mix(base * uSh * 0.9, base * 1.12, smoothstep(-0.12, -0.02, mt)); outgoingLight = mix(outgoingLight, mix(base, vec3(1.0), 0.75), smoothstep(0.34, 0.38, mt) * (1.0 - smoothstep(0.5, 0.54, mt)));' : ''}
  ${mode === 5 ? '' : 'float rl = smoothstep(0.66, 0.74, fre) * smoothstep(-0.25, 0.35, normal.y * 0.4 + nl * 0.7); outgoingLight += (base * 0.35 + 0.05) * rl;'}
  outgoingLight += totalEmissiveRadiance;`);
  };
  return m;
}
/* ---------- 재질 ---------- */
export function material(kind, col, style, extra = {}) {
  const c = new T.Color(col), toon = style === 'toon', rough = style === 'clay' ? 0.95 : null;
  if (kind === 'glass' || kind === 'lens' || kind === 'sunlens') return new T.MeshStandardMaterial({ color: kind === 'lens' ? 0xdfefff : kind === 'sunlens' ? 0x14141c : c, transparent: true, opacity: kind === 'lens' ? 0.1 : kind === 'sunlens' ? 0.86 : 0.48, roughness: 0.08, metalness: 0.1, depthWrite: false, side: kind === 'glass' ? T.DoubleSide : T.FrontSide, ...extra });
  if (kind === 'glow') return new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9, roughness: 0.5, ...extra });
  if (toon) return cel(kind, { color: c, ...extra });
  if (kind === 'metal') return new T.MeshStandardMaterial({ color: c, roughness: 0.28, metalness: 0.72, ...extra });
  const P = { skin: 0.62, cloth: 0.84, hair: 0.5, gloss: 0.18, matte: 0.78 }[kind] || 0.8;
  const m = new T.MeshStandardMaterial({ color: c, roughness: rough || P, metalness: 0, ...extra });
  if (kind === 'skin' && style === 'soft') { m.emissive = new T.Color(mix(col, '#ff5a3c', 0.5)); m.emissiveIntensity = 0.07; }
  return m;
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
    this.b = new Builder(); this.group = new T.Group(); this.group.name = 'character';
    this.bones = {}; const list = BONES.map(([n, p]) => { const b = new T.Bone(); b.name = n; this.bones[n] = b; if (p) this.bones[p].add(b); return b; });
    this.group.add(this.bones.hips); this.list = list; this.skel = new T.Skeleton(list);
    this.mesh = new Map(); this.parts = new Map(); this.off = {}; for (const [n] of BONES) { const o = new T.Group(); o.name = 'rest_' + n; this.bones[n].add(o); this.off[n] = o; }
    this.cv = { face: canvas(1536), blink: canvas(1536), text: canvas(512), top: canvas(256), bot: canvas(256), out: canvas(256) };
    this.tx = Object.fromEntries(Object.entries(this.cv).map(([k, v]) => [k, ctex(v)])); for (const k of ['top', 'bot', 'out']) this.tx[k].wrapS = this.tx[k].wrapT = T.RepeatWrapping;
    this.blinking = false; this.hi = null;
  }
  build(c, fine = 1) {
    this.c = c; const r = this.b.build(c, fine), D = r.D; this.D = D; this.headVol = r.headVol;
    for (const [n, p] of BONES) { const a = D.J[n], b = p ? D.J[p] : [0, 0, 0]; this.bones[n].position.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); this.bones[n].quaternion.identity(); this.off[n].position.set(-a[0], -a[1], -a[2]); }
    this.group.position.set(0, 0, 0); this.group.updateMatrixWorld(true);
    // 쉬는 자세의 역행렬을 다시
    const gi = new T.Matrix4().copy(this.group.matrixWorld).invert(); this.list.forEach((b, i) => this.skel.boneInverses[i].multiplyMatrices(gi, b.matrixWorld).invert());
    const keep = new Set();
    for (const p of r.parts) {
      if (!p.geo.idx.length) continue; keep.add(p.key); let m = this.mesh.get(p.key); const sk = !p.bone;
      if (m && m.isSkinnedMesh !== sk && !!m.isSkinnedMesh !== sk) { this.drop(p.key); m = null; }
      if (!m) { m = sk ? new T.SkinnedMesh(new T.BufferGeometry(), cmat()) : new T.Mesh(new T.BufferGeometry(), cmat()); m.name = p.key; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.mesh.set(p.key, m); }
      const nr = c.view.style === 'toon' && p.geo.nor2 ? p.geo.nor2 : p.geo.nor;
      if (m.userData.src !== p.geo || m.userData.nr !== nr) { m.userData.nr = nr;
        m.geometry.dispose(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p.geo.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nr, 3)); if (p.geo.uv) g.setAttribute('uv', new T.BufferAttribute(p.geo.uv, 2));
        if (sk) { g.setAttribute('skinIndex', new T.BufferAttribute(p.geo.si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(p.geo.sw, 4)); }
        g.setIndex(new T.BufferAttribute(p.geo.idx, 1)); m.geometry = g; m.userData.src = p.geo; m.userData.hk = null;
      }
      m.userData.mat = p.mat; m.userData.bone = p.bone || null;
      if (sk) { if (m.parent !== this.group) this.group.add(m); m.bind(this.skel, new T.Matrix4()); } else if (m.parent !== this.off[p.bone]) this.off[p.bone].add(m);
    }
    for (const k of [...this.mesh.keys()]) if (!keep.has(k)) this.drop(k);
    HEADU.c.value.set(0, D.chinY + D.hh * 0.56, -D.hh * 0.03); HEADU.h.value = D.hh;
    this.paint(c); this.syncParts(c);
  }
  drop(k) { const m = this.mesh.get(k); if (!m) return; m.removeFromParent(); if (m.userData.out) { m.userData.out.removeFromParent(); m.userData.out.material.dispose(); } m.geometry.dispose(); m.material.dispose(); this.mesh.delete(k); }
  // 색·무늬·얼굴만 다시
  paint(c) {
    this.c = c; const st = c.view.style;
    const fk = JSON.stringify([c.face, c.hair.c, c.body.skin, c.body.r]); if (fk !== this.fk) { this.fk = fk; drawFace(this.cv.face, c); drawFace(this.cv.blink, c, true); this.tx.face.needsUpdate = this.tx.blink.needsUpdate = true; }
    const pats = { top: [c.wear.topP, c.wear.topC, c.wear.topC2], bot: [c.wear.botP, c.wear.botC, c.wear.botC2], out: [c.wear.outP, c.wear.outC, c.wear.outC2] };
    for (const k in pats) { const q = pats[k].join(); if (this['p' + k] !== q) { this['p' + k] = q; drawPattern(this.cv[k], ...pats[k]); this.tx[k].needsUpdate = true; } }
    const tk = c.wear.txt + c.wear.topC2; if (tk !== this.tk) { this.tk = tk; drawText(this.cv.text, c.wear.txt, c.wear.topC2); this.tx.text.needsUpdate = true; }
    for (const m of this.mesh.values()) {
      const q = m.userData.mat, patOn = q.pat && pats[q.pat][0] !== 'plain', col = q.kind === 'face' || q.kind === 'text' || patOn ? '#ffffff' : get(c, q.tie ? 'acc.hatC' : q.c), ht = q.kind === 'hair' && !q.tie && !q.flat;
      const grd = ht && c.hair.grad > 0.01, key = [q.kind, col, st, patOn && q.pat, grd].join();
      if (m.userData.mk !== key) {
        m.userData.mk = key; m.material.dispose();
        if (q.kind === 'face' || q.kind === 'text') { const fo = { map: q.kind === 'face' ? this.tx.face : this.tx.text, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }; m.material = st === 'toon' ? cel(q.kind === 'face' ? 'face' : 'cloth', fo) : new T.MeshStandardMaterial({ ...fo, roughness: 0.55 }); m.castShadow = false; m.renderOrder = 1; }
        else m.material = material(q.tie ? 'cloth' : q.kind, grd ? '#ffffff' : col, st, { ...(patOn ? { map: this.tx[q.pat] } : {}), ...(grd ? { vertexColors: true } : {}) });
        if (q.kind === 'lens' || q.kind === 'sunlens') { m.castShadow = false; m.renderOrder = 3; }
      }
      if (ht) { const hk = grd ? [c.hair.c, c.hair.c2, c.hair.grad].join() : ''; if (m.userData.hk !== hk) { m.userData.hk = hk; if (grd) this.hairGrad(m, c); else m.geometry.deleteAttribute('color'); } }
    }
    this.outline(st === 'toon');
  }
  hairGrad(m, c) { const p = m.geometry.attributes.position, a = new T.Color(c.hair.c), b = new T.Color(c.hair.c2), o = new Float32Array(p.count * 3), q = new T.Color(); m.geometry.computeBoundingBox(); const y1 = this.D.chinY + this.D.hh * 0.75, y0 = Math.min(m.geometry.boundingBox.min.y, this.D.chinY + this.D.hh * 0.25), s = lerp(0.95, 0.25, c.hair.grad); for (let i = 0; i < p.count; i++) { const t = (y1 - p.getY(i)) / (y1 - y0), k = Math.min(1, Math.max(0, (t - s + 0.15) / (1.05 - s + 0.15))); q.copy(a).lerp(b, k * k * (3 - 2 * k)); o[i * 3] = q.r; o[i * 3 + 1] = q.g; o[i * 3 + 2] = q.b; } m.geometry.setAttribute('color', new T.BufferAttribute(o, 3)); }
  outline(on) {
    for (const m of this.mesh.values()) {
      let o = m.userData.out; const q = m.userData.mat.kind, want = on && !['face', 'text', 'lens', 'sunlens', 'glass'].includes(q);
      if (!want) { if (o) { o.removeFromParent(); m.userData.out = null; } continue; }
      if (!o) { const mt = new T.MeshBasicMaterial({ side: T.BackSide }); mt.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `float od = distance(cameraPosition, (modelMatrix * vec4(position, 1.0)).xyz);\nvec3 transformed = position + normal * clamp(od * 0.00062, 0.0004, 0.0042);`); }; o = m.isSkinnedMesh ? new T.SkinnedMesh(m.geometry, mt) : new T.Mesh(m.geometry, mt); if (m.isSkinnedMesh) o.bind(this.skel, new T.Matrix4()); o.userData.outline = true; o.frustumCulled = false; o.raycast = () => {}; m.userData.out = o; }
      o.geometry = m.geometry; { const k = m.userData.mat, col = m.material.map ? (k.pat ? this.c.wear[k.pat + 'C'] : '#806080') : '#' + m.material.color.getHexString(); o.material.color.set(k.kind === 'hair' && !k.tie ? mix(this.c.hair.c, '#1c0f24', 0.66) : k.kind === 'skin' ? mix(col, '#7a2c2c', 0.62) : mix(col, '#241838', 0.68)); } if (o.parent !== m.parent) m.parent.add(o);
    }
  }
  /* ---------- 조립 부품 ---------- */
  unit(b) { return b === 'head' ? this.D.hh : this.D.L * 0.26; }
  center(b) { return b === 'head' ? [0, this.D.hh * 0.47, 0] : [0, 0, 0]; }
  syncParts(c) {
    const keep = new Set();
    for (const p of c.parts) for (const mir of p.mir ? [0, 1] : [0]) {
      const id = p.id + (mir ? '~' : ''); keep.add(id); let m = this.parts.get(id);
      if (!m) { m = new T.Mesh(shapeGeo(p.s), cmat()); m.castShadow = m.receiveShadow = true; m.userData.part = p.id; m.userData.mir = !!mir; m.name = 'part'; this.parts.set(id, m); }
      if (m.geometry !== shapeGeo(p.s)) m.geometry = shapeGeo(p.s);
      const mk = [p.c, p.m, c.view.style].join(); if (m.userData.mk !== mk) { m.userData.mk = mk; m.material.dispose(); m.material = material(p.m, p.c, c.view.style); }
      const bn = mir ? p.b.replace(/[LR]$/, (x) => (x === 'L' ? 'R' : 'L')) : p.b, u = this.unit(p.b), o = this.center(p.b), q = mir ? -1 : 1;
      if (m.parent !== this.bones[bn]) this.bones[bn].add(m);
      m.position.set(p.p[0] * u * q + o[0], p.p[1] * u + o[1], p.p[2] * u + o[2]); m.rotation.set(p.r[0] * Math.PI / 180, p.r[1] * q * Math.PI / 180, p.r[2] * q * Math.PI / 180); m.scale.set(p.z[0] * u, p.z[1] * u, p.z[2] * u); m.visible = !p.hide;
    }
    for (const [k, m] of this.parts) if (!keep.has(k)) { m.removeFromParent(); m.material.dispose(); this.parts.delete(k); }
  }
  // 화면에서 옮긴 부품의 값을 데이터로
  readPart(p) { const m = this.parts.get(p.id), u = this.unit(p.b), o = this.center(p.b), f = (v) => Math.round(v * 1000) / 1000, d = (v) => Math.round((v * 180) / Math.PI * 10) / 10; p.p = [f((m.position.x - o[0]) / u), f((m.position.y - o[1]) / u), f((m.position.z - o[2]) / u)]; p.r = [d(m.rotation.x), d(m.rotation.y), d(m.rotation.z)]; p.z = m.scale.toArray().map((v) => Math.max(0.01, f(Math.abs(v) / u))); }
  /* ---------- 자세 ---------- */
  pose(v, y = 0) {
    const q = boneQuats(v), D = this.D; for (const n in q) this.bones[n].quaternion.set(...q[n]);
    this.bones.hips.position.set(...D.J.hips); this.bones.hips.updateMatrixWorld(true);
    // 가장 낮은 곳이 바닥에 닿게
    const t = new T.Vector3(); let lo = 1e9; const gy = this.group.matrixWorld.elements[13], at = (b, x, yy, z) => { t.set(x, yy, z).applyMatrix4(this.bones[b].matrixWorld); lo = Math.min(lo, t.y - gy); };
    for (const s of ['L', 'R']) { at('foot' + s, 0, -D.ay, -D.fs * 0.3); at('foot' + s, 0, -D.ay, D.fs * 0.66); at('shin' + s, 0, 0, D.lr2); at('shin' + s, 0, 0, -D.lr2); at('hand' + s, 0, -D.hs * 0.2, 0); } at('hips', 0, -D.T * 0.16, -D.hw * 0.3);
    this.bones.hips.position.y += y * D.L - lo; this.bones.hips.updateMatrixWorld(true);
  }
  tick(sec, still) {
    const c = this.c, p = still || c.pose.anim === 'none' ? c.pose.v : animPose(c.pose.anim, sec, c.pose.v); this.pose(p, p.y || 0);
    const b = !still && c.face.expr !== 'sleep' && sec % 3.7 > 3.58, f = this.mesh.get('face'); if (f && b !== (f.material.map === this.tx.blink)) f.material.map = b ? this.tx.blink : this.tx.face;
  }
}
const lerp = (a, b, t) => a + (b - a) * t;
export { T };
