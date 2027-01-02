// 화면과 입력
import { T, Person } from './scene.js';
import { UNALIAS } from './rig.js';
import { OPT, NUM, POSE, POSES, ANIMS, PRESETS, KITS, SKINS, HAIRS, EYES, CLOTHS, MAX_PARTS, norm, normPart, clone, random, label, JOBS, THEMES, jobWear, DRESS, FIXED } from './model.js';
import { glb, stl, save, fileName } from './export.js';

const $ = (s, r = document) => r.querySelector(s), el = (t, a = {}, ...k) => { const e = document.createElement(t); for (const n in a) { if (n.startsWith('on')) e.addEventListener(n.slice(2), a[n]); else if (n === 'text') e.textContent = a[n]; else if (a[n] !== undefined && a[n] !== false) e.setAttribute(n, a[n] === true ? '' : a[n]); } e.append(...k.filter((x) => x !== null && x !== undefined)); return e; };
const toast = (m) => window.Syasi && Syasi.toast(m);
const KEY = 'syasidev:char3d', MAXN = 60, LIMIT = 850000;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ---------- 저장 ---------- */
let db = (() => { try { const d = JSON.parse(localStorage.getItem(KEY)) || {}; return { list: Array.isArray(d.list) ? d.list.filter((x) => x && x.id && x.d) : [], cur: d.cur || null }; } catch (e) { return { list: [], cur: null }; } })();
let c, curId, hist = [], hi = -1, sel = null, tab = 'start', place = null, gizmo = 'translate', saveT = 0, dirtyThumb = true;
function store(thumb = false) {
  let it = db.list.find((x) => x.id === curId); if (!it) { it = { id: curId }; db.list.unshift(it); }
  it.d = clone(c); it.at = Date.now(); if (thumb) it.th = snapshot();
  db.cur = curId; const s = JSON.stringify(db); const dot = $('#saveDot');
  try { if (s.length > LIMIT) throw new Error('big'); localStorage.setItem(KEY, s); dot.textContent = '저장됨'; dot.className = 'c3-save'; return true; }
  catch (e) { dot.textContent = '저장 못 함'; dot.className = 'c3-save bad'; toast('저장할 자리가 모자라요. 안 쓰는 캐릭터를 지우거나 파일로 내보내 주세요.'); return false; }
}
const later = () => { $('#saveDot').textContent = '저장 중…'; clearTimeout(saveT); saveT = setTimeout(() => { saveT = 0; store(true); }, 900); };
const flush = () => { if (saveT) { clearTimeout(saveT); saveT = 0; store(true); } };
addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

/* ---------- 되돌리기 ---------- */
function commit() { const s = JSON.stringify(c); if (hist[hi] === s) return; hist.length = hi + 1; hist.push(s); if (hist.length > 120) hist.shift(); hi = hist.length - 1; undoUI(); later(); }
function undoUI() { $('#bUndo').disabled = hi <= 0; $('#bRedo').disabled = hi >= hist.length - 1; }
function step(d) { if (!hist[hi + d]) return; hi += d; c = JSON.parse(hist[hi]); if (!c.parts.some((p) => p.id === sel)) sel = null; rebuild(); panel(); undoUI(); later(); }
let thumbNext = false;
function load(d, id) { flush(); thumbNext = !id; c = norm(d); curId = id || uid(); hist = [JSON.stringify(c)]; hi = 0; sel = null; cancelPlace(); rebuild(); panel(); undoUI(); nameUI(); store(!id); }
const nameUI = () => { $('#docName').textContent = c.name; };

/* ---------- 3D 화면 ---------- */
const stage = $('#stage'), cv = $('#cv');
let R;
try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { $('#nogl').hidden = false; throw e; }
R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NoToneMapping; R.setClearColor(0, 0);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 0.05, 40), ctl = new T.OrbitControls(cam, cv);
ctl.enableDamping = true; ctl.dampingFactor = 0.12; ctl.minDistance = 0.5; ctl.maxDistance = 9; ctl.maxPolarAngle = Math.PI * 0.62; ctl.zoomSpeed = 0.8;
const hemi = new T.HemisphereLight(0xffffff, 0xd9c8e8, 1.85), sun = new T.DirectionalLight(0xfff4e6, 1.75), rim = new T.DirectionalLight(0xc9d4ff, 1.1), fill = new T.DirectionalLight(0xffffff, 0.7);
sun.position.set(1.6, 3.4, 3.2); rim.position.set(-2.4, 2.6, -3); fill.position.set(-2.6, 1, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = sun.shadow.camera.bottom = -1.6; sun.shadow.camera.right = sun.shadow.camera.top = 1.9; sun.shadow.camera.near = 0.5; sun.shadow.camera.far = 9; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.018; sun.shadow.radius = 5;
scene.add(hemi, sun, sun.target, rim, fill);
const floor = new T.Group(), disc = new T.Mesh(new T.CylinderGeometry(0.3, 0.303, 0.006, 96).translate(0, -0.0035, 0), new T.MeshStandardMaterial({ color: 0x8a78c0, roughness: 0.9 })); disc.receiveShadow = true; floor.add(disc); scene.add(floor);
const P = new Person(); scene.add(P.group);
const tc = new T.TransformControls(cam, cv), tch = tc.getHelper(); tc.setSpace('local'); tc.size = 0.85; scene.add(tch);
const selBox = new T.BoxHelper(new T.Object3D(), 0xffd27a); selBox.visible = false; scene.add(selBox);
tc.addEventListener('dragging-changed', (e) => { ctl.enabled = !e.value; if (!e.value) commit(); });
tc.addEventListener('objectChange', () => { const p = part(); if (!p) return; P.readPart(p); P.syncParts(c); partNums(); });

let want = null, lastFocus = '';
function focus(kind, now = false) {
  lastFocus = kind; const D = P.D; if (!D) return; const az = Math.atan2(cam.position.x - ctl.target.x, cam.position.z - ctl.target.z); let y = D.H * 0.5, h = D.H * 1.28, a = az, el0 = 0.06;
  if (P.lay.has('hold')) { y = D.H * 0.56; h = D.H * 1.42; } // 지팡이 끝까지 보이게
  const hp = new T.Vector3(); if (kind === 'head') { P.bones.head.getWorldPosition(hp); y = hp.y + D.chin + D.hh * 0.5; h = D.hh * 2.1; hp.y = 0; } if (kind === 'front') a = 0.32; if (kind === 'back') a = Math.PI - 0.4; if (kind === 'side') a = Math.PI / 2;
  if (kind === 'head' && Math.abs(az) > 1) a = 0.3;
  const asp = cam.aspect, tan = Math.tan((cam.fov * Math.PI) / 360), d = Math.max(h / 2 / tan, (kind === 'head' ? D.hh * 1.5 : D.H * 0.62) / 2 / tan / asp);
  want = { t: new T.Vector3(hp.x, y, hp.z), p: new T.Vector3(hp.x + Math.sin(a) * d * Math.cos(el0), y + d * Math.sin(el0), hp.z + Math.cos(a) * d * Math.cos(el0)) };
  if (now) { ctl.target.copy(want.t); cam.position.copy(want.p); want = null; }
}
ctl.addEventListener('start', () => { want = null; });
function size() { const r = stage.getBoundingClientRect(); if (!r.width || !r.height) return; R.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); if (P.D && !lastFocus) focus('front', true); }
new ResizeObserver(size).observe(stage);
const bgCss = () => `radial-gradient(circle at 50% 38%, color-mix(in srgb, ${c.view.bg} 72%, #fff), ${c.view.bg} 78%)`;

let pend = 0, want3 = 0;
function rebuild() { if (pend) return; pend = requestAnimationFrame(() => { pend = 0; doBuild(); }); }
const light = () => { const t = c.view.style === 'toon'; hemi.intensity = t ? 1.5 : 1.85; sun.intensity = t ? 1.6 : 1.75; rim.intensity = t ? 0 : 1.1; fill.intensity = t ? 0 : 0.7; sun.shadow.radius = t ? 2 : 5; aim(); };
// 해는 늘 보는 쪽 왼쪽 위에서: 어느 방향에서 봐도 얼굴이 밝다
const aim = () => { const a = Math.atan2(cam.position.x - ctl.target.x, cam.position.z - ctl.target.z) + 0.78; sun.position.set(Math.sin(a) * 3, 2.9, Math.cos(a) * 3); };
const wait = (t) => { const b = $('#busy'); b.hidden = !t; if (t) b.textContent = t; };
// 고른 조각을 아직 안 받았으면 먼저 받는다
async function doBuild() {
  const my = ++want3;
  if (!P.has(c)) {
    wait('고른 조각을 불러오는 중…');
    try { await P.prep(c); } catch (e) { if (my === want3) { wait('조각을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 골라 주세요.'); } console.error(e); return false; }
    if (my !== want3) return false; if (!P.has(c)) return doBuild(); wait('');
  } else if (!working) wait('');
  const first = !P.D, had = P.lay.has('hold'); P.build(c); if (!first && had !== P.lay.has('hold') && lastFocus !== 'head') refocus = refocus || lastFocus; P.tick(clock(), true); light(); stage.style.background = bgCss(); floor.scale.setScalar(P.D.H); disc.material.color.set(c.view.bg).lerp(new T.Color('#ffffff'), 0.28); attach();
  if (first) { size(); focus('front', true); } if (refocus) { const f = refocus; refocus = ''; focus(f); } if (thumbNext || first) { thumbNext = false; store(true); } return true;
}
let refocus = '', working = false;
const t0 = performance.now(); let playing = true;
const clock = () => (performance.now() - t0) / 1000, still = () => tab === 'parts' || !playing;
function frame() {
  requestAnimationFrame(frame); if (document.hidden || !P.D) return;
  P.tick(clock(), still());
  if (want) { ctl.target.lerp(want.t, 0.16); cam.position.lerp(want.p, 0.16); if (cam.position.distanceTo(want.p) < 0.004) want = null; }
  ctl.update(); sun.target.position.set(0, P.D.H * 0.5, 0);
  const m = sel && tab === 'parts' ? P.parts.get(sel) : null; selBox.visible = !!m && m.visible; if (selBox.visible) { selBox.setFromObject(m); }
  aim(); R.render(scene, cam);
}
/* ---------- 사진 ---------- */
function shoot(w, h, { clear = true, view = 'now' } = {}) {
  const os = new T.Vector2(); R.getSize(os); const pr = R.getPixelRatio(), vis = [tch.visible, selBox.visible, floor.visible, cam.aspect]; tch.visible = selBox.visible = false; floor.visible = !clear;
  const cp = cam.position.clone(), ct = ctl.target.clone(), w0 = want, lf = lastFocus; R.setPixelRatio(1); R.setSize(w, h, false); cam.aspect = w / h; if (view === 'front') focus('front', true); want = w0; lastFocus = lf; cam.lookAt(ctl.target); cam.updateProjectionMatrix();
  aim(); R.render(scene, cam); const o = el('canvas', { width: w, height: h }), x = o.getContext('2d'); if (!clear) { const g = x.createRadialGradient(w / 2, h * 0.38, 0, w / 2, h * 0.38, Math.max(w, h) * 0.75); const a = new T.Color(c.view.bg); g.addColorStop(0, '#' + a.clone().lerp(new T.Color('#fff'), 0.24).getHexString()); g.addColorStop(1, c.view.bg); x.fillStyle = g; x.fillRect(0, 0, w, h); } x.drawImage(cv, 0, 0);
  R.setPixelRatio(pr); R.setSize(os.x, os.y, false); cam.aspect = vis[3]; cam.position.copy(cp); ctl.target.copy(ct); cam.lookAt(ct); cam.updateProjectionMatrix();[tch.visible, selBox.visible, floor.visible] = vis; aim(); R.render(scene, cam); return o;
}
function snapshot() { try { if (!P.D) return ''; P.tick(0, true); return shoot(150, 190, { clear: false, view: 'front' }).toDataURL('image/jpeg', 0.72); } catch (e) { return ''; } }

/* ---------- 조립 ---------- */
const part = () => c.parts.find((p) => p.id === sel) || null;
function attach() { const m = tab === 'parts' && sel ? P.parts.get(sel) : null; if (m && m.visible) { tc.attach(m); tc.setMode(gizmo); tc.setSpace(gizmo === 'translate' ? 'world' : 'local'); } else tc.detach(); }
function select(id) { sel = id; attach(); if (tab === 'parts') panel(); }
const ray = new T.Raycaster();
function pick(ev, body) {
  const r = cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), cam);
  const list = body ? P.meshes.filter((m) => m.visible && m.userData.kind !== 'eye') : [...P.meshes.filter((m) => m.userData.kind !== 'eye'), ...P.parts.values()].filter((m) => m.visible);
  for (const m of list) { if (m.isSkinnedMesh) { m.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 5); m.boundingBox = null; } }
  return ray.intersectObjects(list, false)[0] || null;
}
let down = null;
cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now(), g: !!tc.axis && !!tc.object }; });
cv.addEventListener('pointerup', (e) => {
  if (!down) return; const d = down; down = null; if (d.g || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7 || performance.now() - d.t > 600 || tab !== 'parts') return;
  if (place) { const h = pick(e, true); if (h) putPart(h); else toast('캐릭터 위를 눌러 주세요'); return; }
  const h = pick(e, false); select(h && h.object.userData.part ? h.object.userData.part : null);
});
const boneAt = (h) => { const m = h.object; if (!m.isSkinnedMesh) return m.userData.bone; const a = m.geometry.attributes, i = h.face.a; let b = 0; for (let k = 1; k < 4; k++) if (a.skinWeight.getComponent(i, k) > a.skinWeight.getComponent(i, b)) b = k; let n = m.skeleton.bones[a.skinIndex.getComponent(i, b)]; while (n && !UNALIAS[n.name]) { if (/^(left|right)(Thumb|Index|Middle|Ring|Little)/.test(n.name)) n = P.bones[n.name.startsWith('left') ? 'leftHand' : 'rightHand']; else if (n.name === 'chest') return 'chest'; else n = n.parent; } return n ? UNALIAS[n.name] : 'chest'; };
function newPart(s, over = {}) { if (c.parts.length >= MAX_PARTS) { toast(`부품은 ${MAX_PARTS}개까지 붙일 수 있어요`); return null; } const p = normPart({ id: uid().slice(-10), s, c: lastCol, m: 'matte', z: s === 'plate' ? [0.3, 0.06, 0.3] : s === 'feather' ? [0.2, 0.5, 0.08] : ['heart', 'star'].includes(s) ? [0.24, 0.24, 0.1] : s === 'horn' ? [0.16, 0.34, 0.16] : [0.2, 0.2, 0.2], ...over }); c.parts.push(p); return p; }
let lastCol = '#ff9fc0';
function putPart(h) {
  const bn = boneAt(h), bone = P.bone(bn), u = P.unit(bn), o = P.center(bn), s = place, p = newPart(s, { b: bn }); cancelPlace(); if (!p) return;
  const q = bone.getWorldQuaternion(new T.Quaternion()).invert(), pt = bone.worldToLocal(h.point.clone()); let n;
  if (h.object.isSkinnedMesh) { const g = h.object.geometry.attributes.normal, f = h.face, r = new T.Vector3().fromBufferAttribute(g, f.a).add(new T.Vector3().fromBufferAttribute(g, f.b)).add(new T.Vector3().fromBufferAttribute(g, f.c)).normalize(); n = r; } else n = h.face.normal.clone();
  const flat = ['heart', 'star'].includes(s), ax = flat ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 1, 0), e = new T.Euler().setFromQuaternion(flat ? new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(n, new T.Vector3(), new T.Vector3(0, 1, 0))) : new T.Quaternion().setFromUnitVectors(ax, n));
  const lift = s === 'half' ? 0 : (flat ? p.z[2] * 0.35 : p.z[1] * (s === 'ball' ? 0.25 : 0.42)); pt.addScaledVector(n, lift * u);
  p.p = [(pt.x - o[0]) / u, (pt.y - o[1]) / u, (pt.z - o[2]) / u]; p.r = [e.x, e.y, e.z].map((v) => (v * 180) / Math.PI); Object.assign(p, normPart(p));
  P.syncParts(c); commit(); select(p.id);
}
function cancelPlace() { place = null; $('#hint').hidden = true; cv.style.cursor = ''; }
function startPlace(s) { if (place === s) { cancelPlace(); panel(); return; } place = s; $('#hint').hidden = false; $('#hintT').textContent = `${label('shape', s)}: 캐릭터에서 붙일 곳을 톡 누르세요`; cv.style.cursor = 'crosshair'; panel(); if (innerWidth < 860) stage.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
$('#hintX').onclick = () => { cancelPlace(); panel(); };
function addKit([n, ps]) { let last = null; for (const q of ps) { const p = newPart(q.s, { ...clone(q), n }); if (p) last = p; } P.syncParts(c); if (n === '검' || n === '마법봉') c.pose.hr = 'grip'; if (n === '풍선') c.pose.hl = 'grip'; rebuild(); commit(); if (last) select(last.id); }
function dupPart(p) { const q = clone(p); q.id = uid().slice(-10); q.p[1] += 0.15; q.p[0] += 0.1; if (c.parts.length >= MAX_PARTS) return toast(`부품은 ${MAX_PARTS}개까지 붙일 수 있어요`); c.parts.push(q); P.syncParts(c); commit(); select(q.id); }
function delPart(p) { c.parts = c.parts.filter((x) => x !== p); sel = null; attach(); P.syncParts(c); commit(); panel(); }
function moveBone(p, b) { const m = P.parts.get(p.id); P.bone(b).attach(m); const old = p.b; p.b = b; P.readPart(p); if (old !== b) P.syncParts(c); commit(); panel(); }

/* ---------- 오른쪽 판 ---------- */
const gp = (path) => path.split('.').reduce((o, k) => o[k], c), sp = (path, v) => { const k = path.split('.'), l = k.pop(); k.reduce((o, q) => o[q], c)[l] = v; };
const PAINT = /^(face\.(blush|blushC|frec|expr|ek|mouth|eyeC|eyeR|odd|browC|browOwn)|hair\.(c|c2|c3)|body\.skin|view\.\w+|wear\.(\w+(C|C2|C3|P)|hue|txt))$/;
function change(path, v, live) { sp(path, v); if (PAINT.test(path) && P.has(c) && !(/^hair\.c2?$/.test(path) && c.hair.grad > 0)) { P.paint(c); P.syncParts(c); if (/^view/.test(path)) { light(); stage.style.background = bgCss(); disc.material.color.set(c.view.bg).lerp(new T.Color('#ffffff'), 0.28); } } else rebuild(); if (!live) commit(); }
const group = (t, ...k) => el('section', { class: 'c3-g' }, t ? el('h3', { text: t }) : null, ...k);
function chips(opts, cur, on, cls = '') { return el('div', { class: 'c3-chips ' + cls }, ...opts.map(([v, t]) => el('button', { type: 'button', class: 'c3-chip', 'aria-pressed': String(v === cur), onclick: () => on(v) , text: t }))); }
function choose(t, path, key) { return group(t, chips(OPT[key], gp(path), (v) => { change(path, v); panel(); })); }
function slider(t, path, sec, key, fmt) {
  const [a, b, d] = NUM[sec][key], v = gp(path), f = fmt || ((x) => (a < 0 ? (x > 0 ? '+' : '') + Math.round(x * 100) : Math.round(x * 100) + '%')), out = el('output', { text: f(v) });
  const i = el('input', { type: 'range', min: a, max: b, step: b > 20 ? 1 : 0.01, value: v, 'aria-label': t, oninput: () => { out.textContent = f(+i.value); change(path, +i.value, true); }, onchange: () => change(path, +i.value), ondblclick: () => { i.value = d; out.textContent = f(d); change(path, d); } });
  return el('label', { class: 'c3-sl', title: '두 번 누르면 처음 값' }, el('span', { text: t }), i, out);
}
function color(t, path, pal) {
  const cur = gp(path), box = el('div', { class: 'c3-sw' }), mark = (v) => box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === v)));
  for (const k of pal) box.append(el('button', { type: 'button', style: `--c:${k}`, 'data-c': k, 'aria-label': `${t} ${k}`, 'aria-pressed': String(k === cur), onclick: () => { change(path, k); inp.value = k; mark(k); } }));
  const inp = el('input', { type: 'color', value: cur, 'aria-label': `${t} 직접 고르기`, title: '직접 고르기', oninput: () => { change(path, inp.value, true); mark(inp.value); }, onchange: () => change(path, inp.value) }); box.append(inp);
  return el('div', { class: 'c3-col' }, el('span', { class: 'lb', text: t }), box);
}
const check = (t, path) => { const i = el('input', { type: 'checkbox', onchange: () => { change(path, i.checked); panel(); } }); i.checked = gp(path); return el('label', { class: 'c3-ck' }, i, t); };
const fold = (t, open, ...k) => el('details', { class: 'c3-g', open }, el('summary', { text: t }), el('div', {}, ...k));
const A = el('div');
function sockPanel() {
  const o = [choose('양말', 'wear.sock', 'sock')]; if (c.wear.sock !== 'none') o.push(group('', color('양말 색', 'wear.sockC', CLOTHS), color('무늬 색', 'wear.sockC2', CLOTHS), chips(OPT.pat, c.wear.sockP, (v) => { change('wear.sockP', v); panel(); }, 'sm'))); return o;
}
function jobPanel() {
  const w = c.wear, J = JOBS[w.job], skirt = J.bot && w.jb === 'skirt', o = [...[['직업', false], ['교복·산타·운동·변장', true]].map(([t, th]) => group(t, chips(OPT.job.filter(([k]) => THEMES.includes(k) === th), w.job, (v) => { Object.assign(w, jobWear(v, c.body.base)); change('wear.job', v); panel(); }), th ? el('p', { class: 'muted', text: '기본에서 고른 옷은 그대로 남아 있어요.' }) : null))];
  if (J.hat) o.push(group(J.light ? '소품' : '모자', check(J.hat + ' 쓰기', 'wear.jhat'), w.jhat && !J.light && c.hair.x !== 'none' ? el('p', { class: 'muted', text: '모자를 쓰는 동안 머리 장식은 숨겨져요.' }) : null));
  if (J.hold) o.push(group('손에 들기', check(J.hold + ' 들기', 'wear.jhold'), w.jhold ? el('p', { class: 'muted', text: '드는 동안 오른팔은 ' + J.hold + '를 세워 들어요.' }) : null));
  if (J.bot) o.push(choose('아래옷', 'wear.jb', 'jb'));
  o.push(group('색', ...Object.entries(J.t).filter(([k]) => !(k === 'b' && ['nurse', 'idol', 'skate', 'santa'].includes(w.job) && skirt)).map(([k, t]) => color(t, 'wear.' + (k[0] === 'C' ? 'j' + k : 'j' + k + 'C'), CLOTHS)), el('button', { type: 'button', class: 'btn', onclick: () => { const { jb, jhat, jhold, ...q } = jobWear(w.job); Object.assign(w, q); rebuild(); commit(); panel(); }, text: '처음 색으로' })));
  if (skirt) o.push(...sockPanel()); return o;
}
function basicPanel() {
  const t = c.wear.top, dress = DRESS.includes(t), fixed = FIXED.includes(t), o = [choose('윗옷', 'wear.top', 'top')], pat = (p) => chips(OPT.pat, gp(p), (v) => { change(p, v); panel(); }, 'sm');
  if (fixed) o.push(group('', slider('색 바꾸기', 'wear.hue', 'wear', 'hue', (v) => Math.round(v) + '°'), el('p', { class: 'muted', text: '무늬가 그려진 옷이라 전체 색을 한꺼번에 돌려요.' })));
  else { o.push(group('', color(t === 'vest' ? '조끼 색' : '옷 색', 'wear.topC', CLOTHS), t === 'vest' ? color('셔츠 색', 'wear.topC2', CLOTHS) : color('무늬·글자 색', 'wear.topC2', CLOTHS), t === 'vest' ? color('깃 줄 색', 'wear.topC3', CLOTHS) : null, pat('wear.topP')));
    o.push(group('가슴 글자', (() => { const i = el('input', { class: 'input', maxlength: 6, placeholder: '예: 7, LOVE, ⭐ (비우면 없음)', value: c.wear.txt, 'aria-label': '가슴 글자', oninput: () => change('wear.txt', i.value, true), onchange: commit }); return i; })())); }
  o.push(dress ? group('아래옷', el('p', { class: 'muted', text: '원피스와 드레스는 아래옷까지 한 벌이에요.' })) : choose('아래옷', 'wear.bot', 'bot'));
  if (!dress) o.push(group('', color('아래옷 색', 'wear.botC', CLOTHS), color('무늬 색', 'wear.botC2', CLOTHS), pat('wear.botP')));
  o.push(choose('목 장식', 'wear.neck', 'neck')); if (c.wear.neck !== 'none') o.push(group('', color('목 장식 색', 'wear.neckC', CLOTHS)));
  o.push(...sockPanel());
  o.push(choose('신발', 'wear.shoe', 'shoe')); if (['sneaker', 'loafer', 'boots'].includes(c.wear.shoe)) o.push(group('', color('신발 색', 'wear.shoeC', CLOTHS))); return o;
}
const TABS = {
  start() {
    return [group('예시에서 시작', el('p', { class: 'muted', text: '고르면 새 캐릭터로 시작해요. 지금 캐릭터는 저장돼 있어요.' }), chips(PRESETS.map((p, i) => [i, p[0]]), null, (i) => { load(PRESETS[i][1]); refocus = 'front'; toast(`'${PRESETS[i][0]}'로 시작했어요`); })),
      group('', el('button', { type: 'button', class: 'btn block', onclick: () => { const nm = c.name, v = c.view, ps = c.pose; c = random(); c.name = nm; c.view = v; c.pose = { ...ps }; rebuild(); commit(); panel(); }, text: '🎲 아무렇게나 만들기' }), el('p', { class: 'muted', text: '마음에 안 들면 되돌리기(↶)로 돌아갈 수 있어요.' })),
      group('이름', (() => { const i = el('input', { class: 'input', maxlength: 24, value: c.name, 'aria-label': '이름', oninput: () => { c.name = i.value || '이름 없는 친구'; nameUI(); }, onchange: commit }); return i; })()),
      group('보이는 느낌', chips(OPT.style, c.view.style, (v) => { change('view.style', v); panel(); })), group('배경', color('배경색', 'view.bg', ['#8f86d6', '#2a2147', '#1a1430', '#ffffff', '#cfe8f7', '#ffe0ea', '#fdf0cf', '#d6efdc', '#6a6f7c', '#e0588a', '#5c8fd6']))];
  },
  body: () => [choose('체형', 'body.base', 'base'), group('피부', color('피부색', 'body.skin', SKINS)), group('비율', slider('키', 'body.h', 'body', 'h', (v) => Math.round(v) + 'cm'), slider('머리 크기', 'body.head', 'body', 'head'), slider('살집', 'body.w', 'body', 'w'), slider('어깨', 'body.sh', 'body', 'sh'), ...(c.body.base === 'f' ? [slider('가슴', 'body.bu', 'body', 'bu')] : []), slider('허리', 'body.wa', 'body', 'wa'), slider('골반', 'body.hi', 'body', 'hi'), slider('몸통 길이', 'body.torso', 'body', 'torso'), slider('목 길이', 'body.nk', 'body', 'nk')),
    group('팔다리', slider('다리 길이', 'body.leg', 'body', 'leg'), slider('팔 길이', 'body.arm', 'body', 'arm'), slider('팔다리 굵기', 'body.limb', 'body', 'limb'), slider('손 크기', 'body.hand', 'body', 'hand'), slider('발 크기', 'body.foot', 'body', 'foot'))],
  face: () => [choose('얼굴', 'face.base', 'face'), choose('표정', 'face.expr', 'expr'), c.face.expr !== 'none' ? group('', slider('표정 세기', 'face.ek', 'face', 'ek')) : null, choose('입 모양', 'face.mouth', 'mouth'),
    choose('눈동자', 'face.iris', 'iris'), group('', color(c.face.odd ? '왼쪽 눈 색' : '눈동자 색', 'face.eyeC', EYES), check('양쪽 눈 색을 다르게', 'face.odd'), c.face.odd ? color('오른쪽 눈 색', 'face.eyeR', EYES) : null), choose('속눈썹', 'face.lash', 'lash'),
    group('눈 모양', slider('눈 크기', 'face.es', 'face', 'es'), slider('눈 너비', 'face.ew', 'face', 'ew'), slider('눈 높이', 'face.ey', 'face', 'ey'), slider('눈 사이', 'face.ex', 'face', 'ex'), slider('눈꼬리', 'face.et', 'face', 'et'), slider('눈동자 크기', 'face.ir', 'face', 'ir')),
    choose('눈썹', 'face.brow', 'brow'), c.face.brow !== 'none' ? group('', slider('눈썹 높이', 'face.by', 'face', 'by'), check('눈썹 색을 머리와 다르게', 'face.browOwn'), c.face.browOwn ? color('눈썹 색', 'face.browC', HAIRS) : null) : null,
    group('코와 입', slider('코', 'face.nose', 'face', 'nose'), slider('입 크기', 'face.ms', 'face', 'ms'), slider('입 높이', 'face.my', 'face', 'my')),
    group('얼굴형', slider('얼굴 너비', 'face.wid', 'face', 'wid'), slider('턱 너비', 'face.jaw', 'face', 'jaw'), slider('턱 길이', 'face.chin', 'face', 'chin'), slider('볼살', 'face.cheek', 'face', 'cheek')),
    group('볼', slider('볼 터치', 'face.blush', 'face', 'blush'), color('볼 색', 'face.blushC', ['#ff8f8f', '#ff9a76', '#ff8fc0', '#e07a6a']), slider('주근깨', 'face.frec', 'face', 'frec'))],
  hair: () => [choose('앞머리', 'hair.f', 'hf'), choose('뒷머리', 'hair.b', 'hb'), choose('머리 장식', 'hair.x', 'hx'), group('색', color('머리색', 'hair.c', HAIRS), slider('끝 색 섞기', 'hair.grad', 'hair', 'grad'), c.hair.grad > 0 ? color('끝 색', 'hair.c2', HAIRS) : null, c.hair.x !== 'none' ? color('장식 색', 'hair.c3', CLOTHS) : null), group('모양', slider('앞머리 길이', 'hair.flen', 'hair', 'flen'), slider('뒷머리 길이', 'hair.len', 'hair', 'len'), slider('숱', 'hair.vol', 'hair', 'vol'))],
  wear: () => {
    const kind = group('옷 종류', el('div', { class: 'c3-seg' }, ...OPT.set.map(([v, t]) => el('button', { type: 'button', 'aria-pressed': String(v === c.wear.set), onclick: () => { change('wear.set', v); panel(); }, text: t }))));
    return [kind, ...(c.wear.set === 'job' ? jobPanel() : basicPanel())];
  },
  parts() {
    const p = part(), o = [group('도형 붙이기', el('p', { class: 'muted', text: '도형을 고르고 캐릭터에서 붙일 곳을 톡 누르세요.' }), el('div', { class: 'c3-shapes' }, ...OPT.shape.map(([k, t]) => el('button', { type: 'button', 'aria-pressed': String(place === k), onclick: () => startPlace(k), title: t }, el('img', { src: icon(k), alt: '', width: 44, height: 44 }), el('span', { text: t })))))];
    if (p) o.unshift(partPanel(p));
    o.push(group('묶음 부품', chips(KITS.map((k, i) => [i, k[0]]), null, (i) => addKit(KITS[i]))));
    o.push(group(`붙인 부품 ${c.parts.length}개`, c.parts.length ? el('div', { class: 'c3-list' }, ...c.parts.map((q) => el('div', { class: 'it' + (q.id === sel ? ' on' : '') }, el('button', { type: 'button', class: 'nm', onclick: () => select(q.id === sel ? null : q.id) }, el('i', { style: `background:${q.c}` }), el('span', { text: q.n ? `${q.n} · ${label('shape', q.s)}` : label('shape', q.s) }), el('small', { text: label('bone', q.b) + (q.mir ? ' · 양쪽' : '') })), el('button', { type: 'button', class: 'px', title: q.hide ? '보이기' : '숨기기', 'aria-label': q.hide ? '보이기' : '숨기기', onclick: () => { q.hide = !q.hide; P.syncParts(c); attach(); commit(); panel(); }, text: q.hide ? '🙈' : '👁' }), el('button', { type: 'button', class: 'px', title: '지우기', 'aria-label': '지우기', onclick: () => delPart(q), text: '✕' })))) : el('p', { class: 'muted', text: '아직 없어요.' }))); return o;
  },
  pose() {
    const pv = (k) => { const [t, a, b] = POSE[k], out = el('output', { text: Math.round(c.pose.v[k]) + '°' }), i = el('input', { type: 'range', min: a, max: b, step: 1, value: c.pose.v[k], 'aria-label': t, oninput: () => { c.pose.v[k] = +i.value; out.textContent = i.value + '°'; if (!['none', 'idle'].includes(c.pose.anim)) { c.pose.anim = 'none'; animUI(); } }, onchange: commit }); return el('label', { class: 'c3-sl' }, el('span', { text: t }), i, out); };
    const an = chips(ANIMS, c.pose.anim, (v) => { c.pose.anim = v; animUI(); commit(); }), animUI = () => an.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(ANIMS[i][0] === c.pose.anim)));
    return [group('움직임', an), group('자세', chips(Object.entries(POSES).map(([k, v]) => [k, v[0]]), null, (k) => { const q = POSES[k]; c.pose.v = { ...q[1] }; c.pose.hl = q[2]; c.pose.hr = q[3]; if (!['none', 'idle'].includes(c.pose.anim)) c.pose.anim = 'idle'; rebuild(); commit(); panel(); })), choose('왼손', 'pose.hl', 'hand'), choose('오른손', 'pose.hr', 'hand'),
      fold('머리와 몸 직접 움직이기', openF.a, ...['hd', 'ht', 'hr', 'lean', 'side', 'turn'].map(pv)), fold('팔 직접 움직이기', openF.b, ...['auL', 'afL', 'aeL', 'atL', 'auR', 'afR', 'aeR', 'atR'].map(pv)), fold('다리 직접 움직이기', openF.c, ...['lfL', 'luL', 'lkL', 'lfR', 'luR', 'lkR'].map(pv))].map((e, i) => { if (i > 3) e.addEventListener('toggle', () => { openF['abc'[i - 4]] = e.open; }); return e; });
  },
  file() {
    return [group('내 캐릭터', el('div', { class: 'c3-gal' }, el('button', { type: 'button', class: 'new', onclick: () => { if (db.list.length >= MAXN) return toast(`캐릭터는 ${MAXN}명까지 저장할 수 있어요`); load({}); refocus = 'front'; tabTo('start'); } }, el('b', { text: '＋' }), '새로 만들기'), ...[...db.list].sort((a, b) => b.at - a.at).map((x) => el('div', { class: 'cd' + (x.id === curId ? ' on' : '') }, el('button', { type: 'button', class: 'op', onclick: () => { if (x.id !== curId) { load(x.d, x.id); refocus = 'front'; } } }, el('img', { src: /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(x.th || '') ? x.th : 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', alt: '' }), el('span', { text: String(x.d.name || '') })), el('div', { class: 'bt' }, el('button', { type: 'button', title: '복제', 'aria-label': '복제', onclick: () => { if (db.list.length >= MAXN) return toast(`캐릭터는 ${MAXN}명까지 저장할 수 있어요`); flush(); const d = clone(x.d); d.name = (d.name + ' 복사').slice(0, 24); load(d); }, text: '⧉' }), el('button', { type: 'button', title: '지우기', 'aria-label': '지우기', onclick: () => { if (!confirm(`'${x.d.name}' 캐릭터를 지울까요? 되돌릴 수 없어요.`)) return; clearTimeout(saveT); saveT = 0; db.list = db.list.filter((y) => y !== x); if (x.id === curId) { if (db.list.length) load(db.list[0].d, db.list[0].id); else load({}); } else store(); panel(); }, text: '🗑' })))))),
      group('그림으로 저장 (PNG)', el('p', { class: 'muted', text: '지금 보이는 방향과 자세 그대로 저장해요.' }), el('div', { class: 'row' }, btn('배경 투명', () => png(true)), btn('배경 포함', () => png(false), true))),
      group('3D 파일 (GLB)', el('p', { class: 'muted', text: '블렌더, 유니티, 언리얼, 파워포인트 등에서 열 수 있어요. 색·뼈대와 움직임 7개가 함께 들어가요.' }), btn('GLB 저장', () => busy('GLB 파일을 만드는 중…', async () => save(await glb(P, c.pose.v), fileName(c.name) + '.glb')))),
      group('3D 프린터용 (STL)', el('p', { class: 'muted', text: '지금 자세 그대로 저장해요. 색은 들어가지 않아요. 머리카락 끝처럼 얇은 곳은 10cm보다 크게 뽑는 걸 권해요.' }), el('div', { class: 'row' }, el('label', { class: 'c3-ck' }, '높이', el('input', { class: 'input', id: 'mm', type: 'number', min: 30, max: 400, value: 100, style: 'width:84px' }), 'mm'), el('label', { class: 'c3-ck' }, (() => { const i = el('input', { type: 'checkbox', id: 'stand' }); i.checked = true; return i; })(), '받침대')), btn('STL 저장', () => { const mm = Math.min(400, Math.max(30, +$('#mm').value || 100)), st = $('#stand').checked; busy('STL 파일을 만드는 중…', async () => save(stl(P, c.pose.v, mm, st), fileName(c.name) + '.stl')); })),
      group('캐릭터 파일', el('p', { class: 'muted', text: '이 도구에서 다시 고칠 수 있는 파일이에요. 친구에게 보내거나 따로 보관할 때 써요.' }), el('div', { class: 'row' }, btn('파일로 저장', () => save(new Blob([JSON.stringify({ app: 'kemo-char3d', d: c })], { type: 'application/json' }), fileName(c.name) + '.char.json'), true), btn('파일 불러오기', () => $('#fileIn').click(), true)))];
  }
};
const openF = { a: true, b: false, c: false };
const btn = (t, f, ghost) => el('button', { type: 'button', class: 'btn' + (ghost ? ' ghost' : ''), onclick: f, text: t });
async function busy(t, f) { const b = $('#busy'); b.textContent = t; b.hidden = false; working = true; await new Promise((r) => setTimeout(r, 40)); try { if (pend) { cancelAnimationFrame(pend); pend = 0; } if (!(await doBuild())) throw new Error('조각을 불러오지 못했어요'); await f(); toast('저장했어요'); } catch (e) { console.error(e); toast('파일을 만들지 못했어요: ' + e.message); } working = false; b.hidden = true; }
function png(clear) { const r = cv.getBoundingClientRect(), k = 2000 / Math.max(r.width, r.height); shoot(Math.round(r.width * k), Math.round(r.height * k), { clear }).toBlob((b) => { save(b, fileName(c.name) + '.png'); toast('저장했어요'); }, 'image/png'); }
$('#fileIn').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { if (f.size > 2e6) throw new Error('너무 큰 파일'); const j = JSON.parse(await f.text()); if (j.app !== 'kemo-char3d' || !j.d) throw new Error('다른 파일'); if (db.list.length >= MAXN) return toast(`캐릭터는 ${MAXN}명까지 저장할 수 있어요`); load(j.d); refocus = 'front'; toast('불러왔어요'); } catch (er) { toast('이 도구에서 저장한 캐릭터 파일이 아니에요'); } };

function partPanel(p) {
  const upd = (live) => { Object.assign(p, normPart(p)); P.syncParts(c); if (!live) commit(); };
  const num = (t, arr, i, st, k = 1) => { const n = el('input', { type: 'number', step: st, 'data-n': arr + i, value: Math.round(p[arr][i] * k * 100) / 100, 'aria-label': t, oninput: () => { if (n.value !== '') { p[arr][i] = +n.value / k; upd(true); } }, onchange: () => { upd(); partNums(); } }); return el('label', {}, el('span', { text: t }), n); };
  const all = el('div', { class: 'row' }, ...[['작게', 1 / 1.12], ['크게', 1.12]].map(([t, k]) => el('button', { type: 'button', class: 'btn ghost small', onclick: () => { p.z = p.z.map((v) => v * k); upd(); partNums(); }, text: t })));
  const box = el('div', { class: 'c3-sw' }), ci = el('input', { type: 'color', value: p.c, 'aria-label': '부품 색 직접 고르기', oninput: () => { p.c = lastCol = ci.value; upd(true); }, onchange: () => upd() }); for (const k of CLOTHS) box.append(el('button', { type: 'button', style: `--c:${k}`, 'aria-label': '부품 색 ' + k, 'aria-pressed': String(k === p.c), onclick: () => { p.c = lastCol = k; upd(); panel(); } })); box.append(ci);
  const sb = el('select', { class: 'input', 'aria-label': '붙는 곳', onchange: () => moveBone(p, sb.value) }, ...OPT.bone.map(([v, t]) => { const o = el('option', { value: v, text: t }); o.selected = v === p.b; return o; })), ss = el('select', { class: 'input', 'aria-label': '모양', onchange: () => { p.s = ss.value; upd(); panel(); attach(); } }, ...OPT.shape.map(([v, t]) => { const o = el('option', { value: v, text: t }); o.selected = v === p.s; return o; }));
  const mi = el('input', { type: 'checkbox', onchange: () => { p.mir = mi.checked; upd(); panel(); } }); mi.checked = p.mir;
  return el('section', { class: 'c3-g c3-sel' }, el('h3', { text: '고른 부품' }), chips([['translate', '옮기기'], ['rotate', '돌리기'], ['scale', '크기']], gizmo, (v) => { gizmo = v; attach(); panel(); }, 'seg'), el('p', { class: 'muted', text: '화면의 화살표·고리·상자를 끌어 움직여요.' }), el('div', { class: 'row c3-two' }, ss, sb), box, chips(OPT.mat, p.m, (v) => { p.m = v; upd(); panel(); }, 'sm'), el('label', { class: 'c3-ck' }, mi, '양쪽에 똑같이 (좌우 대칭)'), all,
    el('details', {}, el('summary', { text: '숫자로 맞추기' }), el('div', { class: 'c3-nums' }, el('b', { text: '위치' }), num('좌우', 'p', 0, 2, 100), num('위아래', 'p', 1, 2, 100), num('앞뒤', 'p', 2, 2, 100), el('b', { text: '각도' }), num('X', 'r', 0, 5), num('Y', 'r', 1, 5), num('Z', 'r', 2, 5), el('b', { text: '크기' }), num('너비', 'z', 0, 2, 100), num('높이', 'z', 1, 2, 100), num('두께', 'z', 2, 2, 100))),
    el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn ghost small', onclick: () => dupPart(p), text: '⧉ 복제' }), el('button', { type: 'button', class: 'btn ghost small', onclick: () => delPart(p), text: '🗑 지우기' }), el('button', { type: 'button', class: 'btn ghost small', onclick: () => select(null), text: '고르기 끝' })));
}
function partNums() { const p = part(); if (!p) return; for (const n of document.querySelectorAll('.c3-nums input')) { const a = n.dataset.n[0], i = +n.dataset.n[1]; if (document.activeElement !== n) n.value = Math.round(p[a][i] * (a === 'r' ? 1 : 100) * 100) / 100; } }
// 도형 그림 단추
const icons = {}; let iconR = null;
function icon(k) {
  if (icons[k]) return icons[k];
  if (!iconR) { const s = new T.Scene(), a = new T.PerspectiveCamera(30, 1, 0.1, 10); a.position.set(1.1, 1.05, 2.1); a.lookAt(0, 0, 0); s.add(new T.HemisphereLight(0xffffff, 0x9a86d0, 2)); const d = new T.DirectionalLight(0xffffff, 2.2); d.position.set(2, 3, 2); s.add(d); iconR = { s, a, t: new T.WebGLRenderTarget(96, 96, { samples: 4, colorSpace: T.SRGBColorSpace }) }; }
  const m = new T.Mesh(P.shape(k), new T.MeshStandardMaterial({ color: 0xff9fc0, roughness: 0.5, flatShading: k === 'gem' || k === 'pyr' })); iconR.s.add(m); R.setRenderTarget(iconR.t); R.clear(); R.render(iconR.s, iconR.a); const px = new Uint8Array(96 * 96 * 4); R.readRenderTargetPixels(iconR.t, 0, 0, 96, 96, px); R.setRenderTarget(null); m.removeFromParent(); m.material.dispose();
  const o = el('canvas', { width: 96, height: 96 }), x = o.getContext('2d'), im = x.createImageData(96, 96), g = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); for (let j = 0; j < 96; j++) for (let i = 0; i < 96; i++) { const a = ((95 - j) * 96 + i) * 4, b = (j * 96 + i) * 4; for (let q = 0; q < 3; q++) im.data[b + q] = g(px[a + q] / 255); im.data[b + 3] = px[a + 3]; } x.putImageData(im, 0, 0); return (icons[k] = o.toDataURL());
}

const pan = $('#panel');
let lastTab = '';
function panel() { const y = lastTab === tab ? pan.scrollTop : 0, act = document.activeElement && pan.contains(document.activeElement) ? document.activeElement.textContent : null; lastTab = tab; pan.replaceChildren(...TABS[tab]().filter(Boolean)); pan.scrollTop = y; if (act) { const b = [...pan.querySelectorAll('button')].find((q) => q.textContent === act); if (b) b.focus({ preventScroll: true }); } }
function tabTo(t) { if (t === 'file') flush(); tab = t; if (t !== 'parts') cancelPlace(); for (const b of document.querySelectorAll('#tabs button')) { const on = b.dataset.t === t; b.setAttribute('aria-selected', String(on)); if (on && innerWidth < 860) b.scrollIntoView({ inline: 'center', block: 'nearest' }); } attach(); panel(); const k = t === 'face' || t === 'hair' ? 'head' : 'front'; if (k === 'head' ? lastFocus !== 'head' : lastFocus === 'head') focus(k); $('#bPlay').hidden = t === 'parts'; }
$('#tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) tabTo(b.dataset.t); });
$('#bUndo').onclick = () => step(-1); $('#bRedo').onclick = () => step(1);
$('#docName').onclick = () => { const n = prompt('캐릭터 이름', c.name); if (n !== null && n.trim()) { c.name = n.trim().slice(0, 24); nameUI(); commit(); panel(); } };
for (const b of document.querySelectorAll('[data-view]')) b.onclick = () => focus(b.dataset.view);
$('#bPlay').onclick = () => { playing = !playing; $('#bPlay').textContent = playing ? '⏸' : '▶'; $('#bPlay').setAttribute('aria-label', playing ? '움직임 멈추기' : '움직이기'); };
addEventListener('keydown', (e) => {
  if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox') return; const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); step(e.shiftKey ? 1 : -1); } else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); step(1); }
  else if (tab === 'parts') { const p = part(); if (k === 'escape') { if (place) { cancelPlace(); panel(); } else select(null); } if (!p) return; if ((e.ctrlKey || e.metaKey) && k === 'd') { e.preventDefault(); dupPart(p); } else if (e.ctrlKey || e.metaKey || e.altKey) return; else if (k === 'delete' || k === 'backspace') { e.preventDefault(); delPart(p); } else if ('wer'.includes(k) && k.length === 1) { gizmo = { w: 'translate', e: 'rotate', r: 'scale' }[k]; attach(); panel(); } }
});

/* ---------- 시작 ---------- */
import('./scene.js').then(({ shapeGeo }) => {
  P.shape = shapeGeo; const it = db.list.find((x) => x.id === db.cur) || db.list[0];
  c = norm(it ? it.d : PRESETS[0][1]); curId = it ? it.id : uid(); hist = [JSON.stringify(c)]; hi = 0; nameUI(); undoUI(); tabTo('start'); frame(); doBuild();
  window.__c3 = { P, aim, get c() { return c; }, load, tabTo, focus, R, glb, stl, select, addKit, KITS, cam, ctl, setPlaying: (v) => { playing = v; }, doBuild, norm };
});
