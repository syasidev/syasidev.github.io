// 케모미미 꿈요정 도감: 화면·입력·배틀 연출·창
import { show, hide, bind, canvas, paint, load, save, toast, isTouch, label, C, FONT } from '../../../assets/kemo/ui.js';
import { drawBust, drawChibi, rr } from '../../../assets/kemo/char.js';
import { sfx, beep } from '../../../assets/kemo/sound.js';
import { SPECIES, MOVES, ITEMS, TYPES, TYPE_LIST, STAT_N, NATURES, STATUS, shopList, expFor, canLearnBook, typeMul, DEX_MAX } from './data.js';
import * as B from './battle.js';
import * as GM from './game.js';
import { THEMES, GYMS, WALK, REGIONS, ORDER, gymLeader, ariStarter, world } from './world.js';
import * as ST from './story.js';
import { drawTile, drawBuilding, drawPerson, drawMon, drawBall, drawBox, drawFilled, drawOwl, typeIcon, FRIEND_LOOK, FRIEND_NAME, star, shade } from './draw.js';

const SAVE_KEY = 'kemo_dex_save_v1', BEST_KEY = 'kemo_dex_best', OPT_KEY = 'kemo_dex_opt';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const josa = B.josa;
const opt = Object.assign({ fast: false }, load(OPT_KEY, {}));

let G = null, mode = 'title'; // title | walk | talk | battle | menu
let S = 40, portrait = false;
const st = canvas('cv', layout);
const { ctx } = st;
function layout(W, H) {
  portrait = H > W;
  document.body.classList.toggle('portrait', portrait);
  S = Math.max(30, Math.round(Math.min(W / (portrait ? 10 : 16), H / (portrait ? 15 : 11))));
}
layout(st.W, st.H);
document.body.classList.toggle('touch', isTouch());
window.__kdMusic = () => mode === 'walk' || mode === 'talk' || mode === 'battle';

const hName = () => FRIEND_NAME[G.hero];
const fill = (s) => josa(String(s).replace(/\{me\}/g, hName()).replace(/\{ari\}/g, '아리'));
const spName = (m) => SPECIES[m.sp || m].n;

function persist() {
  if (!G) return;
  save(SAVE_KEY, G);
  const best = GM.dexCount(G);
  const old = +localStorage.getItem(BEST_KEY) || 0;
  if (best > old) try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) {}
}

// ───────── 이동 상태 ─────────
const anim = { from: null, q: [], t: 0, dur: 0.15, after: null, walking: false };
let camX = 0, camY = 0;
let held = null; // 눌린 방향
let autoPath = []; // 칸 톡 이동
let pending = null; // 이동 끝나고 처리할 사건
let mapToast = { t: 0, text: '' };
let bubble = null; // 트레이너 위 ! 표시 {x,y,t}
let flash = 0;

const keys = new Set();
addEventListener('keydown', (e) => {
  const k = e.key;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault();
  if (e.repeat && !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(k)) return;
  keys.add(k.toLowerCase());
  if (mode === 'talk' && ['enter', ' ', 'z'].includes(k.toLowerCase())) { advanceTalk(); return; }
  if (mode === 'battle') { battleKey(k); return; }
  if (mode === 'walk') {
    if (['enter', ' ', 'z', 'e'].includes(k.toLowerCase())) { interact(); return; }
    if (['escape', 'x', 'm', 'tab'].includes(k.toLowerCase())) { e.preventDefault(); openMenu(); return; }
  } else if (mode === 'menu' && k === 'Escape') {
    const x = document.querySelector('#screenBox [data-act="close"]'); if (x) x.click();
  }
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => { keys.clear(); stick = null; });
function keyDir() {
  if (keys.has('arrowup') || keys.has('w')) return 'u';
  if (keys.has('arrowdown') || keys.has('s')) return 'd';
  if (keys.has('arrowleft') || keys.has('a')) return 'l';
  if (keys.has('arrowright') || keys.has('d')) return 'r';
  return null;
}

// 손가락: 끌면 조이스틱, 톡 누르면 그 칸으로
let stick = null;
const cv = st.cv;
cv.addEventListener('pointerdown', (e) => {
  if (mode === 'talk') { advanceTalk(); return; }
  if (mode === 'battle') { battleTap(); return; }
  if (mode !== 'walk') return;
  stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY, t0: performance.now(), moved: false };
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove', (e) => {
  if (!stick || e.pointerId !== stick.id) return;
  stick.x = e.clientX; stick.y = e.clientY;
  if (Math.hypot(stick.x - stick.ox, stick.y - stick.oy) > 14) { stick.moved = true; autoPath = []; }
});
const endStick = (e) => {
  if (!stick || e.pointerId !== stick.id) return;
  if (!stick.moved && performance.now() - stick.t0 < 300) tapWorld(stick.ox, stick.oy);
  stick = null;
};
cv.addEventListener('pointerup', endStick);
cv.addEventListener('pointercancel', endStick);
function stickDir() {
  if (!stick || !stick.moved) return null;
  const dx = stick.x - stick.ox, dy = stick.y - stick.oy;
  if (Math.hypot(dx, dy) < 14) return null;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u');
}

$('bA').onclick = () => { if (mode === 'walk') interact(); else if (mode === 'talk') advanceTalk(); };
$('pauseBtn').onclick = () => { if (mode === 'walk') openMenu(); };

// 칸 톡: 길 찾기
function tapWorld(sx, sy) {
  if (anim.q.length || pending) return;
  const m = GM.curMap(G);
  const tx = Math.floor((sx - offX()) / S), ty = Math.floor((sy - offY()) / S);
  if (tx === G.x && ty === G.y) { interact(); return; }
  const blocked = (x, y) => {
    if (x < 0 || y < 0 || x >= m.w || y >= m.h) return true;
    if (!WALK.has(GM.tileOf(G, m, x, y))) return true;
    if (GM.boxAt(G, m, x, y)) return true;
    return GM.liveObjs(G, m).some((o) => o.x === x && o.y === y);
  };
  // 목표가 막힌 칸이면 그 옆까지 가서 바라보기
  const goals = [];
  if (!blocked(tx, ty)) goals.push([tx, ty, null]);
  else for (const [d, [dx, dy]] of Object.entries(GM.DIRS)) if (!blocked(tx - dx, ty - dy) || (tx - dx === G.x && ty - dy === G.y)) goals.push([tx - dx, ty - dy, d]);
  if (!goals.length) return;
  const key = (x, y) => x + ',' + y;
  const prev = new Map([[key(G.x, G.y), null]]);
  const q = [[G.x, G.y]];
  let hit = null;
  while (q.length) {
    const [x, y] = q.shift();
    const g = goals.find((gg) => gg[0] === x && gg[1] === y);
    if (g) { hit = g; break; }
    for (const [d, [dx, dy]] of Object.entries(GM.DIRS)) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (prev.has(k) || blocked(nx, ny)) continue;
      const t = GM.tileOf(G, m, nx, ny);
      if ('UDLRi123456789zSb'.includes(t) && !goals.some((gg) => gg[0] === nx && gg[1] === ny)) continue; // 퍼즐 칸은 직접
      prev.set(k, [x, y, d]); q.push([nx, ny]);
      if (prev.size > 3000) break;
    }
  }
  if (!hit) return;
  const dirs = [];
  let cur = key(hit[0], hit[1]);
  while (prev.get(cur)) { const [px, py, d] = prev.get(cur); dirs.unshift(d); cur = key(px, py); }
  if (hit[2]) dirs.push('face:' + hit[2]);
  autoPath = dirs;
}

// ───────── 그리기 ─────────
function offX() { const m = GM.curMap(G); const mw = m.w * S; return mw <= st.W ? Math.round((st.W - mw) / 2) : Math.round(st.W / 2 - camX * S - S / 2); }
function offY() { const m = GM.curMap(G); const mh = m.h * S; const top = 0; return mh <= st.H ? Math.round((st.H - mh) / 2) : Math.round(st.H / 2 - camY * S - S / 2 + top); }
function clampCam(m) {
  const vw = st.W / S, vh = st.H / S;
  if (m.w > vw) camX = Math.max(vw / 2 - 0.5, Math.min(m.w - vw / 2 - 0.5, camX));
  if (m.h > vh) camY = Math.max(vh / 2 - 0.5, Math.min(m.h - vh / 2 - 0.5, camY));
}
function playerPos() {
  if (anim.from) { const k = Math.min(1, anim.t / anim.dur); return { x: anim.from.x + (G.dx - anim.from.x) * k, y: anim.from.y + (G.dy - anim.from.y) * k }; }
  return { x: G.x, y: G.y };
}

function drawWorld(t) {
  const m = GM.curMap(G), th = THEMES[m.theme];
  const pp = playerPos();
  camX = pp.x; camY = pp.y; clampCam(m);
  const ox = offX(), oy = offY();
  ctx.fillStyle = th.tree2 || '#1a1430'; ctx.fillRect(0, 0, st.W, st.H);
  const x0 = Math.max(0, Math.floor(-ox / S)), x1 = Math.min(m.w - 1, Math.ceil((st.W - ox) / S));
  const y0 = Math.max(0, Math.floor(-oy / S) - 1), y1 = Math.min(m.h - 1, Math.ceil((st.H - oy) / S));
  const p = G.puz[m.id];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    let ch = GM.tileOf(G, m, x, y);
    const X = ox + x * S, Y = oy + y * S;
    if (GM.buildAt(m, x, y)) ch = '.';
    if (ch === '.' && m.rows[y][x] === 'o') { drawFilled(ctx, X, Y, S); continue; }
    drawTile(ctx, m, ch, x, y, X, Y, S, t, { flip: p && p.flip });
  }
  // 건물
  for (const b of m.builds || []) {
    const gi = m.region - 1;
    drawBuilding(ctx, m, b, S, ox, oy, t, { gymType: b.k === 'G' && GYMS[gi] ? GYMS[gi].t : 'st', done: b.k === 'G' && G.badges > gi, open: !!G.flags.champ });
  }
  // 상자·바위
  if (p) for (const [bx, by] of p.box) drawBox(ctx, m, ox + bx * S, oy + by * S, S, m.rows[by][bx] === '*');
  // 사람·물건 (위에서부터)
  const people = [];
  for (const o of GM.liveObjs(G, m)) people.push({ y: o.y, f: () => drawObj(o, ox, oy, t) });
  people.push({ y: pp.y, f: () => drawPerson(ctx, G.hero, ox + pp.x * S, oy + pp.y * S, S, G.dir, t, !!anim.from) });
  people.sort((a, b) => a.y - b.y).forEach((p) => p.f());
  // 어둠
  if (m.dark) {
    const cx = ox + pp.x * S + S / 2, cy = oy + pp.y * S + S / 2;
    const r = (m.kind === 'gym' ? 2.6 : 4.2) * S;
    const g = ctx.createRadialGradient(cx, cy, r * 0.35, cx, cy, r);
    g.addColorStop(0, 'rgba(8,4,20,0)'); g.addColorStop(1, 'rgba(8,4,20,.94)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, st.W, st.H);
  } else if (th.night) { ctx.fillStyle = 'rgba(20,10,50,.25)'; ctx.fillRect(0, 0, st.W, st.H); }
  if (bubble) {
    const bx = ox + bubble.x * S + S / 2, by = oy + bubble.y * S - S * 0.55;
    ctx.fillStyle = '#fff'; rr(ctx, bx - S * 0.22, by - S * 0.3, S * 0.44, S * 0.5, S * 0.12); ctx.fill();
    label(ctx, '!', bx, by - S * 0.05, { size: Math.round(S * 0.42), color: '#e0588a', stroke: false });
  }
  // 조이스틱
  if (stick && stick.moved) {
    const dx = stick.x - stick.ox, dy = stick.y - stick.oy, l = Math.min(44, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(stick.ox, stick.oy, 48, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(stick.ox + Math.cos(a) * l, stick.oy + Math.sin(a) * l, 22, 0, 7); ctx.fill();
  }
  if (mapToast.t > 0) {
    const a = Math.min(1, mapToast.t);
    ctx.globalAlpha = a;
    ctx.font = `800 16px ${FONT}`;
    const w = ctx.measureText(mapToast.text).width + 36;
    ctx.fillStyle = 'rgba(20,12,40,.85)'; rr(ctx, st.W / 2 - w / 2, portrait ? 92 : 56, w, 38, 12); ctx.fill();
    label(ctx, mapToast.text, st.W / 2, (portrait ? 92 : 56) + 19, { size: 16, stroke: false });
    ctx.globalAlpha = 1;
  }
  if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash})`; ctx.fillRect(0, 0, st.W, st.H); }
}
function drawObj(o, ox, oy, t) {
  const X = ox + o.x * S, Y = oy + o.y * S;
  if (o.k === 'item') { drawBall(ctx, X + S / 2, Y + S * 0.6, S * 0.22, 'ball'); return; }
  if (o.k === 'legend') { const sp = SPECIES[o.sp]; drawMon(ctx, sp.look, X + S / 2, Y + S * 0.4, S * 0.9, { t }); return; }
  if (o.k === 'prof') { drawOwl(ctx, X + S / 2, Y + S * 0.5, S * 0.85, t); return; }
  const look = o.k === 'leader' ? gymLeader(o.gym, G.hero) : o.k === 'elite' ? gymLeader(o.gym, G.hero) : o.k === 'champ' || o.k === 'ari' ? 'ari' : o.look;
  drawPerson(ctx, look, X, Y, S, o.dir, t, false);
}

// ───────── 대화 ─────────
let talkQ = [], talkDone = null;
function say(lines, done) {
  // lines: [[누구, 글], ...] 또는 글
  talkQ = (Array.isArray(lines) ? lines : [lines]).map((l) => Array.isArray(l) ? l : ['', l]);
  talkDone = done || null;
  mode = 'talk';
  showLine();
}
function faceKey(who) {
  for (const k in FRIEND_NAME) if (FRIEND_NAME[k] === who) return k;
  if (who === '부엉 박사') return 'owl';
  return null;
}
function showLine() {
  const [who, text] = talkQ[0];
  const box = $('talk');
  box.hidden = false;
  const fk = faceKey(who);
  box.classList.toggle('sys', !who);
  $('talkWho').textContent = who || '';
  $('talkText').textContent = fill(text);
  const fc = $('talkFace');
  if (who) paint(fc, 64, 64, (c, w, h) => {
    if (fk === 'owl') drawOwl(c, 32, 36, 46, 0);
    else if (fk) drawBust(c, FRIEND_LOOK[fk], 32, 36, 54, {});
    else drawBust(c, { animal: 'dog', hair: '#b8a890', hair2: '#988870', eye: '#3a2a1a', cloth: '#7a8ab8' }, 32, 36, 54, {});
  });
}
function advanceTalk() {
  if (mode !== 'talk') return;
  sfx.click();
  talkQ.shift();
  if (talkQ.length) { showLine(); return; }
  $('talk').hidden = true;
  mode = 'walk';
  const d = talkDone; talkDone = null;
  if (d) d();
}
function ask(text, choices) {
  // choices: [[글, 함수], ...]
  mode = 'menu';
  show(`<p class="lead">${esc(fill(text))}</p><div class="btns col">${choices.map((c, i) => `<button class="btn block ${i === 0 ? 'primary' : ''}" data-act="c${i}">${esc(c[0])}</button>`).join('')}</div>`, 'narrow');
  const map = {};
  choices.forEach((c, i) => { map['c' + i] = () => { hide(); mode = 'walk'; c[1](); }; });
  bind(map);
}

// ───────── 걷기 ─────────
function tryStep(dir) {
  if (dir.startsWith('face:')) { G.dir = dir.slice(5); interact(); return; }
  const from = { x: G.x, y: G.y, map: G.map };
  const r = GM.step(G, dir);
  if (!r.moved) {
    autoPath = [];
    for (const e of r.ev) handleEvent(e);
    return;
  }
  sfxStep(r);
  anim.q = r.path.slice();
  anim.from = null;
  anim.cur = from;
  pending = r.ev;
  nextAnim();
}
function sfxStep(r) {
  for (const e of r.ev) {
    if (e.k === 'push' || e.k === 'fill') beep(160, 0.12, { type: 'square', vol: 0.12 });
    if (e.k === 'bloom') sfx.pop();
    if (e.k === 'flip') sfx.up();
    if (e.k === 'tele' || e.k === 'trap') beep(880, 0.2, { type: 'sine', to: 220, vol: 0.12 });
  }
}
function nextAnim() {
  if (!anim.q.length) {
    anim.from = null;
    const ev = pending || []; pending = null;
    G.dx = G.x; G.dy = G.y;
    let stop = false;
    for (const e of ev) if (handleEvent(e)) { stop = true; break; }
    if (stop) autoPath = [];
    return;
  }
  const p = anim.q.shift();
  if (p.map || p.warp) { anim.from = null; G.dx = p.x; G.dy = p.y; anim.cur = { x: p.x, y: p.y }; if (p.warp) flash = 0.5; setTimeout(nextAnim, p.warp ? 120 : 0); return; }
  anim.from = { x: anim.cur.x, y: anim.cur.y };
  G.dx = p.x; G.dy = p.y;
  anim.cur = { x: p.x, y: p.y };
  anim.t = 0; anim.dur = p.slide ? 0.09 : (keys.has('shift') ? 0.1 : 0.16);
}
// 사건 처리. true면 이어서 걷지 않음
function handleEvent(e) {
  const m = GM.curMap(G);
  switch (e.k) {
    case 'enter': {
      mapToast = { t: 2.2, text: m.name };
      if (m.kind === 'tower' && m.idx > 0 && G.dir === 'u') { GM.healAll(G); setTimeout(() => toast(josa('꿈의 샘의 기운으로 꿈요정들이 기운을 되찾았다!')), 300); }
      persist();
      return false;
    }
    case 'door': openBuilding(e.b); return true;
    case 'bump': if (e.o.k === 'item' || e.o.k === 'npc' || e.o.k === 'leader' || e.o.k === 'elite' || e.o.k === 'champ' || e.o.k === 'prof' || e.o.k === 'legend' || e.o.k === 'guard') { talkTo(e.o); return true; } return false;
    case 'sign': say(e.t); return true;
    case 'say': say(e.t); return true;
    case 'bloom': if (e.all) { sfx.up(); say('꽃봉오리가 모두 피었다! 덩굴 문이 스르르 걷혔다.'); return true; } return false;
    case 'gate': sfx.up(); say('발판이 모두 눌렸다! 문이 열렸다.'); return true;
    case 'fill': return false;
    case 'flip': toast('바람 방향이 바뀌었다!'); return false;
    case 'trap': toast('그림자 함정! 입구로 돌아왔다'); return true;
    case 'rival': startRival(e.e); return true;
    case 'spot': spotted(e.o); return true;
    case 'wild': startWild(e.sp, e.lv); return true;
  }
  return false;
}

function interact() {
  if (anim.q.length || pending || anim.from) return;
  const f = GM.facing(G);
  if (!f) return;
  if (f.k === 'obj') talkTo(f.o);
  else if (f.k === 'door') openBuilding(f.b);
  else if (f.k === 'sign') say(f.t);
  else if (f.k === 'build') { /* 벽 */ }
}

function talkTo(o) {
  const m = GM.curMap(G);
  // 바라보게
  const dx = G.x - o.x, dy = G.y - o.y;
  if (o.k !== 'item' && o.k !== 'legend') o.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u');
  if (o.k === 'item') {
    G.done[o.id] = true;
    G.bag[o.item] = (G.bag[o.item] || 0) + (o.n || 1);
    sfx.coin();
    say(josa(ITEMS[o.item].n + (o.n > 1 ? ' ' + o.n + '개' : '') + '[을/를] 주웠다!'));
    persist();
    return;
  }
  if (o.k === 'npc') { say(o.say.map((l) => [o.who, l])); return; }
  if (o.k === 'guard') {
    if (o.need === 0) say([['길잡이', ST.GUARD[0]]]);
    else say([['길잡이', ST.GUARD.n.replace('{n}', o.need)]]);
    return;
  }
  if (o.k === 'tr') { if (G.done[o.id]) say([[o.who, o.lose]]); else spotted(o); return; }
  if (o.k === 'leader') {
    const lead = gymLeader(o.gym, G.hero), L = ST.LEADER[lead], nm = FRIEND_NAME[lead];
    const tn = TYPES[GYMS[o.gym].t].n;
    if (G.done[o.id]) { say([[nm, L.win]]); return; }
    say(L.hi.map((l) => [nm, l.replace('{type}', tn)]), () => startTrainer(o, nm, GYMS[o.gym].n + ' 관문지기'));
    return;
  }
  if (o.k === 'elite') {
    const lead = gymLeader(o.gym, G.hero), nm = FRIEND_NAME[lead];
    if (G.done[o.id]) { say([[nm, ST.ELITE.win]]); return; }
    say([[nm, ST.ELITE.hi]], () => startTrainer(o, nm, '꿈의 탑 수호자'));
    return;
  }
  if (o.k === 'champ') {
    say([ST.ARI.champ1, ST.ARI.champ2, ST.ARI.champ3], () => startTrainer(o, '아리', '꿈의 탑 챔피언'));
    return;
  }
  if (o.k === 'legend') {
    say(ST.LEGEND_TXT[o.sp][0], () => startWild(o.sp, o.lv, o));
    return;
  }
}

function openBuilding(b) {
  const m = GM.curMap(G);
  if (b.k === 'C') return shelter(b);
  if (b.k === 'M') return shop();
  if (b.k === 'H') {
    say(ST.HOME_TXT, () => ask('잠깐 쉴까?', [['푹 쉬기', () => { GM.healAll(G); sfx.up(); say('푹 쉬었다! 꿈요정들이 기운을 되찾았다.'); persist(); }], ['그만두기', () => {}]]));
    return;
  }
  if (b.k === 'h') { say(ST.HOUSE_TXT[(b.x + b.y + m.region) % ST.HOUSE_TXT.length]); return; }
  if (b.k === 'B') return lab();
  if (b.k === 'V' && !G.flags.champ) { say('동굴 안에서 차가운 바람이 불어온다… 꿈의 탑 챔피언만 들어갈 수 있다고 적혀 있다.'); return; }
  if (b.k === 'W' && G.badges < 8) { say('꿈의 탑 문은 굳게 닫혀 있다. 배지 여덟 개가 있어야 열린다.'); return; }
  if (b.k === 'G' && !G.party.length) { say('관문은 꿈요정과 함께 와야 들어갈 수 있다.'); return; }
  const r = GM.enterBuilding(G, b);
  if (!r) return;
  sfx.click();
  anim.q = r.path.slice(); anim.cur = { x: G.x, y: G.y }; pending = r.ev;
  nextAnim();
}

// ───────── 연구소: 첫 친구 ─────────
function lab() {
  if (!G.party.length) {
    say([ST.PROF.hello, ST.PROF.hello2], () => pickStarter());
    return;
  }
  const c = GM.dexCount(G);
  const REW = [[10, 'great', 5], [20, 'ultra', 3], [30, 'rare', 3], [40, 'max', 2], [50, 'ultra', 10], [60, 'rare', 5]];
  for (const [n, it, k] of REW) {
    if (c >= n && !G.flags['rew' + n]) {
      G.flags['rew' + n] = 1; G.bag[it] = (G.bag[it] || 0) + k;
      sfx.coin(); persist();
      say([['부엉 박사', '부엉! 벌써 ' + n + '종이나 잡았구나! 상으로 ' + ITEMS[it].n + ' ' + k + '개를 주마.']]);
      return;
    }
  }
  if (G.flags.champ && !G.flags.starters) {
    G.flags.starters = 1;
    say([ST.PROF.postgame], () => {
      for (const sp of [1, 4, 7]) if (sp !== G.starter) { const got = GM.addMon(G, B.makeMon(sp, 5)); }
      sfx.win(); persist();
      say(josa('첫 친구 둘을 받았다! (파티가 꽉 차면 보관함으로 가요)'));
    });
    return;
  }
  if (G.flags.champ && c >= 60) { say([ST.PROF.full]); return; }
  say([ST.PROF.later, ['부엉 박사', '지금까지 ' + G.seen.length + '종을 만났고 ' + c + '종을 잡았구나.']]);
}
function pickStarter() {
  mode = 'menu';
  const ids = [1, 4, 7];
  show(`<div class="head"><h2>첫 친구 고르기</h2></div>
    <div class="starters">${ids.map((id) => `<button class="tile st" data-act="s${id}"><canvas data-sp="${id}"></canvas><b>${esc(SPECIES[id].n)}</b><span class="types">${typeChips(SPECIES[id].types)}</span><span class="tiny muted">${esc(SPECIES[id].d)}</span></button>`).join('')}</div>`, 'wide');
  document.querySelectorAll('#screenBox canvas[data-sp]').forEach((el) => paint(el, 110, 100, (c) => drawMon(c, SPECIES[+el.dataset.sp].look, 55, 50, 64, { t: 0 })));
  const map = {};
  ids.forEach((id) => {
    map['s' + id] = () => ask(josa(SPECIES[id].n + '[으로/로] 할까?'), [['좋아!', () => chooseStarter(id)], ['다시 고를래', () => pickStarter()]]);
  });
  bind(map);
}
function chooseStarter(id) {
  hide();
  G.starter = id;
  const mon = B.makeMon(id, 5, { fr: 120 });
  GM.addMon(G, mon);
  G.bag.ball = (G.bag.ball || 0) + 5;
  G.bag.potion = (G.bag.potion || 0) + 5;
  sfx.win();
  const as = ariStarter(id);
  GM.see(G, as);
  say([['', josa(SPECIES[id].n + '[이/가] 친구가 되었다!')], ST.PROF.after, ST.PROF.balls, ST.PROF.dex, ['', '아리가 연구소로 뛰어 들어왔다!'], ST.ARI.lab1, ['', josa('아리는 ' + SPECIES[as].n + '[을/를] 골랐다!')], ST.ARI.lab2], () => {
    G.flags.rival0start = 1;
    persist();
    startTrainer({ k: 'rival', id: 'rival0', rival: 0 }, '아리', '라이벌', { soft: true });
  });
}

// ───────── 쉼터·상점·보관함 ─────────
function shelter(b) {
  say([ST.HEAL_TXT], () => {
    ask('무엇을 할까요?', [
      ['꿈요정 쉬게 하기', () => {
        GM.healAll(G);
        G.heal = { map: G.map, x: b.dx, y: b.dy + 1 };
        sfx.up(); flash = 0.6;
        persist();
        say([['쉼터', '꿈요정들이 모두 기운을 되찾았어요! 또 오세요.']]);
      }],
      ['보관함 열기', () => openBox()],
      ['그냥 나가기', () => {}]
    ]);
  });
}
function shop() {
  mode = 'menu';
  let tab = 'buy';
  const render = () => {
    const list = tab === 'buy' ? shopList(G.badges) : Object.keys(G.bag).filter((k) => G.bag[k] > 0 && ITEMS[k] && ITEMS[k].price > 0);
    show(`<div class="head"><h2>상점</h2><span class="coins">💰 ${G.money.toLocaleString()}</span><button class="x" data-act="close">✕</button></div>
      <div class="tabs"><button class="tab" data-act="buy" aria-pressed="${tab === 'buy'}">사기</button><button class="tab" data-act="sell" aria-pressed="${tab === 'sell'}">팔기</button></div>
      <ul class="list">${list.map((id) => { const it = ITEMS[id]; const pr = tab === 'buy' ? it.price : Math.floor(it.price / 2); return `<li><canvas data-it="${id}"></canvas><div class="grow"><b>${esc(it.n)}</b><span class="sub">${esc(it.d)}</span><span class="sub">가방에 ${G.bag[id] || 0}개</span></div><div class="btns"><button class="btn small" data-act="${tab}:${id}:1" ${tab === 'buy' && G.money < pr ? 'disabled' : ''}>💰${pr}</button>${tab === 'buy' ? `<button class="btn small" data-act="buy:${id}:10" ${G.money < pr * 10 ? 'disabled' : ''}>×10</button>` : ''}</div></li>`; }).join('') || '<li class="muted">팔 수 있는 물건이 없어요</li>'}</ul>`, 'wide');
    paintItems();
    bind(new Proxy({}, { get: (o, k) => {
      if (k === 'close') return () => { hide(); mode = 'walk'; persist(); };
      if (k === 'buy' || k === 'sell') return () => { tab = k; render(); };
      const [a, id, n] = String(k).split(':');
      if (a === 'buy') return () => { const pr = ITEMS[id].price * +n; if (G.money < pr) return; G.money -= pr; G.bag[id] = (G.bag[id] || 0) + +n; if (+n >= 10 && id.endsWith('ball')) G.bag.great = (G.bag.great || 0); sfx.coin(); render(); };
      if (a === 'sell') return () => { if (!G.bag[id]) return; G.bag[id]--; G.money += Math.floor(ITEMS[id].price / 2); sfx.coin(); render(); };
      return null;
    } }));
  };
  render();
}
function paintItems() {
  document.querySelectorAll('#screenBox canvas[data-it]').forEach((el) => paint(el, 36, 36, (c) => itemIcon(c, el.dataset.it, 18, 18, 14)));
}
function itemIcon(c, id, x, y, r) {
  const it = ITEMS[id];
  if (it.k === 'ball') { drawBall(c, x, y, r, id); return; }
  const col = { heal: '#ff9fc0', cure: '#9fe3d0', revive: '#6fdc8c', pp: '#ffb070', rare: '#c890ff', repel: '#b3a8d4', rope: '#fff', evo: '#ffd27a', book: '#8fc4f0' }[it.k] || '#fff';
  if (it.k === 'heal') { c.fillStyle = '#fff'; rr(c, x - r * 0.5, y - r * 0.9, r, r * 0.4, 3); c.fill(); c.fillStyle = col; rr(c, x - r * 0.7, y - r * 0.5, r * 1.4, r * 1.4, r * 0.4); c.fill(); c.fillStyle = id === 'max' ? '#c890ff' : id === 'hyper' ? '#ffd27a' : id === 'super' ? '#ff7b8a' : '#ffe0a0'; c.fillRect(x - r * 0.7, y, r * 1.4, r * 0.9); return; }
  if (it.k === 'evo') { const sc = { leafstone: '#6fdc8c', waterstone: '#5fb3f0', firestone: '#ff8a4a', moonstone: '#e8e4f8', shadowstone: '#5a4a8a' }[id]; c.fillStyle = sc; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.8, y - r * 0.1); c.lineTo(x + r * 0.4, y + r * 0.9); c.lineTo(x - r * 0.4, y + r * 0.9); c.lineTo(x - r * 0.8, y - r * 0.1); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x - r * 0.3, y - r * 0.5, r * 0.25, r * 0.5); return; }
  if (it.k === 'book') { c.fillStyle = TYPES[MOVES[it.teach].t].c; rr(c, x - r * 0.8, y - r, r * 1.6, r * 2, 3); c.fill(); c.fillStyle = '#fff'; c.fillRect(x - r * 0.5, y - r * 0.6, r, r * 0.15); typeIcon(c, MOVES[it.teach].t, x, y + r * 0.3, r * 0.45); return; }
  if (it.k === 'rare') { c.fillStyle = col; star(c, x, y, r); return; }
  if (it.k === 'rope') { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y, r * 0.4, r, 0.6, 0, 7); c.fill(); c.strokeStyle = '#b3a8d4'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - r * 0.5, y + r * 0.8); c.lineTo(x + r * 0.5, y - r * 0.8); c.stroke(); return; }
  c.fillStyle = col; c.beginPath(); c.arc(x, y, r * 0.8, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(x - r * 0.25, y - r * 0.25, r * 0.25, 0, 7); c.fill();
}
function typeChips(types) { return types.map((t) => `<span class="tchip" style="background:${TYPES[t].c}">${esc(TYPES[t].n)}</span>`).join(''); }

function openBox(sel = null) {
  mode = 'menu';
  const render = () => {
    show(`<div class="head"><h2>보관함</h2><button class="x" data-act="close">✕</button></div>
      <p class="tiny muted">위는 데리고 다니는 꿈요정(최대 6), 아래는 보관함이에요. 눌러서 옮겨요.</p>
      <h3 class="cg">파티 ${G.party.length}/6</h3><div class="mons">${G.party.map((m, i) => monTile(m, 'p' + i)).join('')}</div>
      <h3 class="cg">보관함 ${G.box.length}</h3><div class="mons">${G.box.map((m, i) => monTile(m, 'b' + i)).join('') || '<span class="muted tiny">비어 있어요</span>'}</div>`, 'wide');
    paintMons();
    bind(new Proxy({}, { get: (o, k) => {
      if (k === 'close') return () => { hide(); mode = 'walk'; persist(); };
      const w = String(k)[0], i = +String(k).slice(1);
      if (w === 'p') return () => { if (G.party.length <= 1) { toast('꿈요정이 한 마리는 있어야 해요'); return; } if (G.party.filter((m) => m.hp > 0).length <= 1 && G.party[i].hp > 0) { toast('기운 있는 꿈요정이 한 마리는 있어야 해요'); return; } G.box.push(G.party.splice(i, 1)[0]); sfx.click(); render(); };
      if (w === 'b') return () => { if (G.party.length >= 6) { toast('파티가 꽉 찼어요'); return; } const m = G.box.splice(i, 1)[0]; B.healMon(m); G.party.push(m); sfx.click(); render(); };
      return null;
    } }));
  };
  render();
}
function monTile(m, act) {
  const mh = B.maxHp(m);
  return `<button class="mon" data-act="${act}"><canvas data-mon="${m.sp}"></canvas><b>${esc(spName(m))}</b><span class="tiny">Lv ${m.lv}</span><i class="hpb"><i style="width:${Math.round(m.hp / mh * 100)}%"></i></i></button>`;
}
function paintMons() {
  document.querySelectorAll('#screenBox canvas[data-mon]').forEach((el) => paint(el, 56, 50, (c) => drawMon(c, SPECIES[+el.dataset.mon].look, 28, 26, 32, { t: 0, shadow: false })));
}

// ───────── 메뉴 ─────────
function openMenu() {
  if (anim.q.length || pending || anim.from) return;
  mode = 'menu';
  const m = GM.curMap(G);
  const inGym = m.kind === 'gym' && !G.done['leader' + m.idx];
  show(`<div class="head"><h2>${esc(hName())}의 여행</h2><button class="x" data-act="close">✕</button></div>
    <div class="trip"><span>📍 ${esc(m.name)}</span><span>🏅 배지 ${G.badges}/8</span><span>📖 ${GM.dexCount(G)}/${DEX_MAX}종</span><span>💰 ${G.money.toLocaleString()}</span></div>
    <div class="grid menu">
      <button class="tile" data-act="party">🐾<b>꿈요정</b></button>
      <button class="tile" data-act="bag">🎒<b>가방</b></button>
      <button class="tile" data-act="dex">📖<b>도감</b></button>
      <button class="tile" data-act="badges">🏅<b>배지</b></button>
      <button class="tile" data-act="opts">⚙️<b>설정</b></button>
      <button class="tile" data-act="help">❔<b>도움말</b></button>
    </div>
    ${inGym ? '<button class="btn block" data-act="reset" style="margin-top:10px">🔄 관문 퍼즐 처음부터</button>' : ''}
    <button class="btn block primary" data-act="close" style="margin-top:10px">계속하기</button>
    <button class="btn block" data-act="title" style="margin-top:8px">처음 화면으로 (저장됨)</button>`, 'narrow');
  bind({
    close: () => { hide(); mode = 'walk'; persist(); },
    party: () => partyMenu(), bag: () => bagMenu(), dex: () => dexMenu(), badges: () => badgeMenu(), opts: () => optMenu(), help: () => helpMenu(),
    reset: () => { GM.resetPuzzle(G, m); G.x = m.exit.x; G.y = m.exit.y - 1; G.dx = G.x; G.dy = G.y; G.dir = 'u'; hide(); mode = 'walk'; toast('퍼즐을 처음부터 다시 해요'); },
    title: () => { persist(); hide(); titleScreen(); }
  });
}
const back = () => openMenu();

function partyMenu(useItem = null, onDone = null) {
  mode = 'menu';
  show(`<div class="head"><h2>${useItem ? josa(esc(ITEMS[useItem].n) + '[을/를] 누구에게?') : '꿈요정'}</h2><button class="x" data-act="close">✕</button></div>
    <ul class="list party">${G.party.map((m, i) => partyRow(m, i, useItem)).join('')}</ul>`, 'narrow');
  paintMons();
  bind(new Proxy({}, { get: (o, k) => {
    if (k === 'close') return () => { if (useItem) bagMenu(); else back(); };
    const i = +String(k).slice(1);
    if (String(k)[0] === 'm') return () => { if (useItem) useOn(useItem, i, onDone); else monDetail(i); };
    return null;
  } }));
}
function partyRow(m, i, useItem) {
  const mh = B.maxHp(m), dis = useItem && !canUse(useItem, m);
  return `<li class="${dis ? 'dim' : ''}"><canvas data-mon="${m.sp}"></canvas><div class="grow"><b>${esc(spName(m))} <span class="tiny muted">Lv ${m.lv}</span> ${m.st ? `<span class="stchip" style="background:${STATUS[m.st].c}">${esc(STATUS[m.st].n)}</span>` : ''}${m.hp <= 0 ? '<span class="stchip" style="background:#6a5a7a">기절</span>' : ''}</b>
    <span class="types">${typeChips(SPECIES[m.sp].types)}</span><i class="hpb"><i style="width:${Math.round(m.hp / mh * 100)}%"></i></i><span class="sub">HP ${m.hp}/${mh}</span></div><button class="btn small" data-act="m${i}" ${dis ? 'disabled' : ''}>${useItem ? '쓰기' : '보기'}</button></li>`;
}
function canUse(id, m) {
  const it = ITEMS[id];
  if (it.k === 'evo') return !!B.evoByItem(m, id);
  if (it.k === 'rare') return m.lv < 100;
  if (it.k === 'book') return canLearnBook(SPECIES[m.sp], it.teach) && !m.moves.some((x) => x.id === it.teach);
  return B.itemUsable(id, m);
}
function useOn(id, i, onDone) {
  const m = G.party[i], it = ITEMS[id];
  if (!canUse(id, m)) { toast('지금은 쓸 수 없어요'); return; }
  G.bag[id]--;
  if (it.k === 'evo') { const to = B.evoByItem(m, id); hide(); evolveScene([{ i, to }], () => { mode = 'walk'; persist(); }); return; }
  if (it.k === 'rare') {
    const ev = B.addExp(m, expFor(m.lv + 1) - m.xp, []);
    hide();
    afterExpEvents(ev, () => { const evo = GM.pendingEvos(G); if (evo.length) evolveScene(evo, () => { mode = 'walk'; persist(); }); else { mode = 'walk'; persist(); } });
    return;
  }
  if (it.k === 'book') { hide(); learnMove(m, it.teach, () => { mode = 'walk'; persist(); }); return; }
  const txt = B.applyItem(id, m);
  sfx.up(); toast(txt); persist();
  if (onDone) { hide(); onDone(); return; }
  partyMenu(G.bag[id] > 0 ? id : null);
}
function monDetail(i) {
  const m = G.party[i], sp = SPECIES[m.sp], n = NATURES[m.nat];
  const next = m.lv >= 100 ? 0 : expFor(m.lv + 1) - m.xp;
  const hearts = Math.min(5, Math.floor(m.fr / 51));
  show(`<div class="head"><h2>${esc(sp.n)} <span class="tiny muted">No.${sp.id}</span></h2><button class="x" data-act="close">✕</button></div>
    <div class="det"><canvas id="detCv"></canvas><div><div class="types">${typeChips(sp.types)}</div><p class="tiny">Lv ${m.lv} · 개성: <b>${esc(n[0])}</b>${n[1] ? ` (<span class="good">${esc(STAT_N[n[1]])}</span>↑ <span class="bad">${esc(STAT_N[n[2]])}</span>↓)` : ''}</p>
    <p class="tiny">다음 레벨까지 ${next}</p><p class="tiny">친밀도 ${'♥'.repeat(hearts)}${'♡'.repeat(5 - hearts)}</p></div></div>
    <div class="stgrid">${['hp', 'atk', 'def', 'mag', 'res', 'spd'].map((s) => `<span>${esc(STAT_N[s])}</span><b>${s === 'hp' ? m.hp + '/' : ''}${B.stat(m, s)}</b>`).join('')}</div>
    <ul class="list moves">${m.moves.map((mv) => moveRow(mv)).join('')}</ul>
    <p class="tiny muted" style="margin-top:8px">${esc(sp.d)}</p>
    <div class="btns two" style="margin-top:10px">${i > 0 ? '<button class="btn" data-act="front">맨 앞으로</button>' : ''}<button class="btn" data-act="party">목록</button></div>`, 'narrow');
  paint($('detCv'), 110, 100, (c) => drawMon(c, sp.look, 55, 52, 60, { t: 0 }));
  bind({ close: () => partyMenu(), party: () => partyMenu(), front: () => { G.party.unshift(G.party.splice(i, 1)[0]); sfx.click(); persist(); partyMenu(); } });
}
function moveRow(mv, act) {
  const M = MOVES[mv.id];
  const cat = { p: '물리', m: '마법', s: '변화' }[M.c];
  return `<li ${act ? `data-act="${act}"` : ''}><span class="tchip" style="background:${TYPES[M.t].c}">${esc(TYPES[M.t].n)}</span><div class="grow"><b>${esc(M.n)}</b><span class="sub">${esc(cat)} · 위력 ${M.p > 1 ? M.p : '-'} · 명중 ${M.a || '-'}</span></div><span class="tiny">PP ${mv.pp}/${M.pp}</span></li>`;
}

function bagMenu(inBattle = null) {
  mode = 'menu';
  const ids = Object.keys(G.bag).filter((k) => G.bag[k] > 0 && ITEMS[k]);
  const groups = [['회복', (it) => ['heal', 'cure', 'revive', 'pp'].includes(it.k)], ['꿈구슬', (it) => it.k === 'ball'], ['진화·기술', (it) => ['evo', 'book', 'rare'].includes(it.k)], ['기타', (it) => ['repel', 'rope'].includes(it.k)]];
  show(`<div class="head"><h2>가방</h2><span class="coins">💰 ${G.money.toLocaleString()}</span><button class="x" data-act="close">✕</button></div>
    ${groups.map(([gn, f]) => { const l = ids.filter((id) => f(ITEMS[id])); if (!l.length) return ''; return `<h3 class="cg">${esc(gn)}</h3><ul class="list">${l.map((id) => `<li><canvas data-it="${id}"></canvas><div class="grow"><b>${esc(ITEMS[id].n)} <span class="tiny muted">×${G.bag[id]}</span></b><span class="sub">${esc(ITEMS[id].d)}</span></div>${usableHere(id, inBattle) ? `<button class="btn small" data-act="u:${id}">쓰기</button>` : ''}</li>`).join('')}</ul>`; }).join('') || '<p class="muted">가방이 비어 있어요</p>'}`, 'narrow');
  paintItems();
  bind(new Proxy({}, { get: (o, k) => {
    if (k === 'close') return () => { if (inBattle) { hide(); mode = 'battle'; inBattle.cancel(); } else back(); };
    const [a, id] = String(k).split(':');
    if (a === 'u') return () => {
      const it = ITEMS[id];
      if (inBattle) { inBattle.use(id); return; }
      if (it.k === 'repel') { G.bag[id]--; G.repel = 100; hide(); mode = 'walk'; toast('쫓기 향을 뿌렸다!'); persist(); return; }
      if (it.k === 'rope') { G.bag[id]--; hide(); G.map = G.heal.map; G.x = G.heal.x; G.y = G.heal.y; G.dx = G.x; G.dy = G.y; flash = 1; mode = 'walk'; mapToast = { t: 2, text: GM.curMap(G).name }; persist(); return; }
      partyMenu(id);
    };
    return null;
  } }));
}
function usableHere(id, inBattle) {
  const it = ITEMS[id];
  if (inBattle) return ['heal', 'cure', 'revive', 'pp'].includes(it.k) || (it.k === 'ball' && inBattle.wild);
  if (it.k === 'ball') return false;
  if (it.k === 'rope') { const m = GM.curMap(G); return m.kind !== 'town'; }
  return true;
}

function dexMenu(sel = null) {
  mode = 'menu';
  const ids = Object.keys(SPECIES).map(Number).sort((a, b) => a - b);
  show(`<div class="head"><h2>꿈요정 도감</h2><span class="coins">잡음 ${GM.dexCount(G)} · 만남 ${G.seen.length} / ${DEX_MAX}</span><button class="x" data-act="close">✕</button></div>
    <div class="dex">${ids.map((id) => { const c = G.caught.includes(id), s = G.seen.includes(id); return `<button class="dx ${c ? 'got' : s ? 'seen' : ''}" data-act="d${id}" ${s ? '' : 'disabled'}><canvas data-dx="${id}"></canvas><span>${String(id).padStart(2, '0')}</span><b>${s ? esc(SPECIES[id].n) : '???'}</b></button>`; }).join('')}</div>`, 'wide');
  document.querySelectorAll('#screenBox canvas[data-dx]').forEach((el) => {
    const id = +el.dataset.dx, s = G.seen.includes(id), c = G.caught.includes(id);
    paint(el, 56, 48, (x) => { if (s) drawMon(x, SPECIES[id].look, 28, 25, 30, { t: 0, silhouette: !c, shadow: false }); else { x.fillStyle = '#3f3466'; x.font = '800 20px sans-serif'; x.textAlign = 'center'; x.fillText('?', 28, 32); } });
  });
  bind(new Proxy({}, { get: (o, k) => {
    if (k === 'close') return () => back();
    if (String(k)[0] === 'd') return () => dexDetail(+String(k).slice(1));
    return null;
  } }));
}
function dexDetail(id) {
  const sp = SPECIES[id], got = G.caught.includes(id);
  const evo = [];
  const e = sp.evo ? [].concat(sp.evo) : [];
  for (const x of e) evo.push(josa((G.seen.includes(x.to) ? SPECIES[x.to].n : '???') + ' ← ' + (x.lv ? 'Lv ' + x.lv : x.item ? ITEMS[x.item].n : '친밀도')));
  const where = [];
  REGIONS.forEach((r) => { if (r.enc.some((en) => en[0] === id)) where.push(r.route); });
  const total = Object.values(sp.base).reduce((a, b) => a + b, 0);
  show(`<div class="head"><h2>No.${id} ${esc(sp.n)}</h2><button class="x" data-act="close">✕</button></div>
    <div class="det"><canvas id="detCv"></canvas><div><div class="types">${typeChips(sp.types)}</div>
    <p class="tiny">${got ? esc(sp.d) : '아직 잡지 못했어요. 잡으면 자세한 이야기를 볼 수 있어요.'}</p></div></div>
    ${got ? `<div class="stgrid">${['hp', 'atk', 'def', 'mag', 'res', 'spd'].map((s) => `<span>${esc(STAT_N[s])}</span><b>${sp.base[s]}</b>`).join('')}<span>합계</span><b>${total}</b></div>` : ''}
    ${evo.length ? `<p class="tiny">진화: ${evo.map(esc).join(', ')}</p>` : ''}
    ${where.length ? `<p class="tiny muted">사는 곳: ${where.map(esc).join(', ')}</p>` : ''}
    <button class="btn block" data-act="list" style="margin-top:10px">목록</button>`, 'narrow');
  paint($('detCv'), 110, 100, (c) => drawMon(c, sp.look, 55, 52, 60, { t: 0, silhouette: !got }));
  bind({ close: () => dexMenu(), list: () => dexMenu() });
}
function badgeMenu() {
  show(`<div class="head"><h2>관문 배지</h2><button class="x" data-act="close">✕</button></div>
    <div class="badges">${GYMS.map((g, i) => { const got = G.badges > i; const lead = gymLeader(i, G.hero); return `<div class="bd ${got ? 'got' : ''}"><canvas data-b="${i}"></canvas><b>${got ? esc(g.badge) : '???'}</b><span class="tiny muted">${esc(REGIONS[i + 1].town)} · ${got ? esc(FRIEND_NAME[lead]) : '?'}</span></div>`; }).join('')}</div>
    <p class="tiny muted" style="margin-top:10px">${G.flags.champ ? '🏆 꿈의 탑 챔피언!' : G.badges >= 8 ? '꿈의 탑에 오를 수 있어요!' : '배지 여덟 개를 모으면 꿈의 탑에 오를 수 있어요.'}</p>
    <button class="btn block" data-act="close" style="margin-top:8px">닫기</button>`, 'narrow');
  document.querySelectorAll('#screenBox canvas[data-b]').forEach((el) => {
    const i = +el.dataset.b, got = G.badges > i;
    paint(el, 48, 48, (c) => { c.fillStyle = got ? TYPES[GYMS[i].t].c : '#3f3466'; star(c, 24, 25, 21); if (got) typeIcon(c, GYMS[i].t, 24, 26, 10); });
  });
  bind({ close: back });
}
function optMenu() {
  show(`<div class="head"><h2>설정</h2><button class="x" data-act="close">✕</button></div>
    <ul class="list">
      <li><div class="grow"><b>꿈 나눔 팔찌</b><span class="sub">싸우지 않은 친구도 경험치를 절반 받아요</span></div><button class="btn small" data-act="share">${G.share ? '켜짐' : '꺼짐'}</button></li>
      <li><div class="grow"><b>빠른 배틀 글자</b><span class="sub">배틀 글이 빨리 넘어가요</span></div><button class="btn small" data-act="fast">${opt.fast ? '켜짐' : '꺼짐'}</button></li>
    </ul><button class="btn block" data-act="close" style="margin-top:10px">닫기</button>`, 'narrow');
  bind({ close: back, share: () => { G.share = !G.share; optMenu(); }, fast: () => { opt.fast = !opt.fast; save(OPT_KEY, opt); optMenu(); } });
}
function helpMenu() {
  const tc = TYPE_LIST.map((a) => `<tr><th style="color:${TYPES[a].c}">${esc(TYPES[a].n)}</th><td>${TYPE_LIST.filter((d) => typeMul(a, [d]) > 1).map((d) => esc(TYPES[d].n)).join(', ') || '-'}</td><td>${TYPE_LIST.filter((d) => typeMul(a, [d]) < 1).map((d) => esc(TYPES[d].n)).join(', ') || '-'}</td></tr>`).join('');
  show(`<div class="head"><h2>도움말</h2><button class="x" data-act="close">✕</button></div>
    <div class="help"><h3>조작</h3><ul><li>휴대폰: 화면을 끌면 조이스틱, 칸을 톡 누르면 그곳까지 걸어가요. ✋ 버튼으로 말 걸기·조사, ≡ 버튼으로 메뉴.</li><li>컴퓨터: 방향키·WASD로 걷기(Shift 달리기), Enter·Space로 말 걸기, Esc로 메뉴. 배틀에서는 1~4로 기술.</li></ul>
    <h3>꿈요정 잡기</h3><p>풀숲에서 야생 꿈요정을 만나요. 체력을 줄이고 잠·마비 같은 상태로 만들면 꿈구슬로 잡기 쉬워요.</p>
    <h3>속성 상성</h3><table class="tc"><tr><th></th><td><b>잘 들어요</b></td><td><b>잘 안 들어요</b></td></tr>${tc}</table>
    <h3>진화</h3><p>레벨이 오르거나, 진화 돌을 쓰거나, 아주 친해지면 진화해요. 도감에서 진화 방법을 볼 수 있어요.</p>
    <h3>여행</h3><p>여덟 관문의 퍼즐을 풀고 관문지기를 이겨 배지를 모아요. 배지 여덟 개면 꿈의 탑에 올라 챔피언에 도전해요.</p></div>
    <button class="btn block" data-act="close">닫기</button>`, 'narrow');
  bind({ close: back });
}

// ───────── 배틀 ─────────
let BT = null; // { b, kind, o, foeName, title, q, cur, disp, ... }
function startWild(sp, lv, legendObj = null) {
  const foe = B.makeMon(sp, lv);
  GM.see(G, sp);
  const m = GM.curMap(G);
  const b = B.newBattle({ kind: 'wild', party: G.party, foes: [foe], ai: legendObj ? 2 : 0, dark: !!m.dark, share: G.share, pWho: G.hero });
  beginBattle(b, { kind: 'wild', legend: legendObj, intro: josa((legendObj ? '' : '야생 ') + SPECIES[sp].n + '[이/가] 나타났다!') });
}
function spotted(o) {
  if (G.done[o.id]) return;
  bubble = { x: o.x, y: o.y };
  beep(988, 0.12, { type: 'square', vol: 0.12 });
  mode = 'talk';
  setTimeout(() => { bubble = null; mode = 'walk'; say([[o.who, o.pre]], () => startTrainer(o, o.who, o.who)); }, 650);
}
function startRival(e) {
  G.done[e.id] = true;
  const k = e.rival;
  const lines = [null, [ST.ARI.r1], [ST.ARI.r2], [ST.ARI.r3]][k];
  say([['', '아리가 달려왔다!'], ...lines], () => startTrainer({ k: 'rival', id: e.id, rival: k }, '아리', '라이벌'));
}
function startTrainer(o, name, title, flags = {}) {
  const foes = GM.trainerTeam(G, o);
  for (const f of foes) GM.see(G, f.sp);
  const b = B.newBattle({ kind: 'trainer', party: G.party, foes, ai: GM.trainerAI(o), items: GM.trainerItems(o), name, who: o, share: G.share, pWho: G.hero });
  beginBattle(b, { kind: 'trainer', o, name, title, soft: flags.soft, money: GM.trainerMoney(o, foes), intro: josa((title === name ? name : title + ' ' + name) + '[이/가] 승부를 걸어왔다!') });
}
function beginBattle(b, info) {
  mode = 'battle';
  autoPath = []; held = null;
  const p = B.act(b.p), e = B.act(b.e);
  BT = { b, ...info, q: [], busy: false, wait: 0, msg: '', disp: { p: p.hp, e: e.hp }, show: { p: true, e: true }, fx: [], t0: performance.now() / 1000, shake: { p: 0, e: 0 }, lunge: { p: 0, e: 0 }, ball: null, intro: 1 };
  $('hud').hidden = true; $('pauseBtn').hidden = true;
  $('bpanel').hidden = false;
  sfx.boom();
  const first = [{ k: 'msg', t: info.intro }];
  if (info.kind === 'trainer') first.push({ k: 'send', who: 'e', i: b.e.act, msg: josa(info.name + '[은/는] ' + spName(e) + '[을/를] 내보냈다!') });
  first.push({ k: 'send', who: 'p', i: b.p.act, msg: josa('가랏, ' + spName(p) + '!') });
  playEvents(first, () => commandMenu());
}
function battleMsg(t) { $('bmsg').textContent = t || ''; }
function setCmd(html) { $('bcmd').innerHTML = html; }

// 사건 하나씩
function playEvents(evs, done) {
  BT.q = evs.slice(); BT.done = done; BT.busy = true;
  setCmd('');
  stepEvent();
}
function stepEvent() {
  if (!BT) return;
  const e = BT.q.shift();
  if (!e) { BT.busy = false; const d = BT.done; BT.done = null; if (d) d(); return; }
  const speed = opt.fast ? 0.55 : 1;
  let dur = 0.9 * speed;
  const who = e.who;
  switch (e.k) {
    case 'msg': battleMsg(e.t); break;
    case 'use': battleMsg(e.msg); if (who) BT.lunge[who] = 1; moveFx(e, who); dur = 0.8 * speed; break;
    case 'dmg':
      if (who) { BT.disp[who + 'T'] = e.hp; BT.shake[who] = 1; }
      if (e.eff > 1) sfx.boom(); else if (e.eff < 1) beep(200, 0.1, { type: 'triangle', vol: 0.15 }); else sfx.hit();
      dur = 0.55 * speed;
      break;
    case 'heal': if (who) BT.disp[who + 'T'] = e.hp; if (e.msg) battleMsg(e.msg); sfx.up(); break;
    case 'boost': battleMsg(e.msg); beep(e.v > 0 ? 660 : 330, 0.15, { type: 'triangle', to: e.v > 0 ? 990 : 200, vol: 0.12 }); break;
    case 'st': dur = 0.02; break;
    case 'faint': battleMsg(e.msg); BT.show[who] = 'fade'; BT.fadeT = { who, t: 0 }; beep(400, 0.4, { type: 'sine', to: 100, vol: 0.15 }); break;
    case 'send': {
      battleMsg(e.msg);
      BT.show[who] = 'in'; BT.inT = { who, t: 0 };
      const mon = (who === 'p' ? BT.b.p : BT.b.e).party[e.i];
      BT.dispMon = BT.dispMon || {}; BT.dispMon[who] = mon;
      BT.disp[who] = mon.hp; BT.disp[who + 'T'] = mon.hp;
      if (who === 'e') GM.see(G, mon.sp);
      sfx.pop();
      break;
    }
    case 'back': battleMsg(e.msg); BT.show[who] = false; break;
    case 'exp': battleMsg(e.msg); dur = 0.7 * speed; break;
    case 'lv': battleMsg(e.msg); sfx.up(); break;
    case 'learn': {
      learnMove(e.mon, e.id, () => { mode = 'battle'; $('bpanel').hidden = false; stepEvent(); }, true);
      return;
    }
    case 'ball': battleMsg(e.msg); BT.ball = { kind: e.id, t: 0, phase: 'fly' }; dur = 0.9; break;
    case 'shake': {
      BT.ball.phase = 'shake'; BT.ball.n = e.n; BT.ball.ok = e.ok; BT.ball.t = 0; BT.show.e = 'ball';
      dur = 0.5 + e.n * 0.55 + 0.3;
      BT.timer = null;
      setTimeout(() => { if (!BT) return; if (e.ok) { sfx.win(); BT.ball.phase = 'done'; } else { BT.show.e = true; BT.ball = null; sfx.pop(); } stepEvent(); }, dur * 1000);
      return;
    }
    default: dur = 0;
  }
  BT.wait = dur;
  BT.tap = ['msg', 'use', 'heal', 'boost', 'faint', 'send', 'back', 'exp', 'lv'].includes(e.k);
  BT.timer = setTimeout(() => { BT && (BT.timer = null); stepEvent(); }, dur * 1000);
}
function battleTap() {
  if (!$('screen').hidden) return;
  if (!BT || !BT.busy || !BT.timer || !BT.tap) return;
  clearTimeout(BT.timer); BT.timer = null;
  stepEvent();
}
function moveFx(e, who) {
  const t = e.t, tgt = e.c === 's' ? who : (who === 'p' ? 'e' : 'p');
  BT.fx.push({ type: t, c: e.c, who, tgt, t: 0 });
  const f = { fl: 520, wa: 400, fi: 300, wi: 700, ea: 140, st: 880, dr: 600, sh: 220, no: 500 }[t] || 500;
  beep(f, 0.15, { type: e.c === 's' ? 'sine' : 'triangle', to: f * (e.c === 's' ? 1.5 : 0.6), vol: 0.12 });
}

// 명령
function commandMenu() {
  if (!BT) return;
  const b = BT.b;
  if (b.over) return endBattle();
  if (b.need === 'switch') return switchMenu(true);
  battleMsg(josa(spName(B.act(b.p)) + '[은/는] 무엇을 할까?'));
  setCmd(`<button class="bc fight" data-c="fight">⚔️ 싸우기</button><button class="bc" data-c="bag">🎒 가방</button><button class="bc" data-c="mon">🐾 꿈요정</button><button class="bc" data-c="run">${BT.kind === 'wild' ? '🏃 도망' : '🏳️ 항복'}</button>`);
  $('bcmd').onclick = (ev) => {
    const btn = ev.target.closest('[data-c]'); if (!btn) return;
    sfx.click();
    const c = btn.dataset.c;
    if (c === 'fight') return fightMenu();
    if (c === 'bag') return bagMenu({ wild: BT.kind === 'wild', use: battleItem, cancel: () => commandMenu() });
    if (c === 'mon') return switchMenu(false);
    if (c === 'run') {
      if (BT.kind === 'wild') return doTurn({ k: 'run' });
      return ask('항복할까요? 쉼터로 돌아가요.', [['계속 싸우기', () => { mode = 'battle'; commandMenu(); }], ['항복하기', () => { mode = 'battle'; BT.b.over = true; BT.b.result = 'lose'; endBattle(); }]]);
    }
  };
}
function fightMenu() {
  const m = B.act(BT.b.p), foe = B.act(BT.b.e);
  setCmd(m.moves.map((mv, i) => {
    const M = MOVES[mv.id], eff = M.c === 's' ? 1 : typeMul(M.t, SPECIES[foe.sp].types);
    const hint = M.c === 's' ? '' : eff > 1 ? '<em class="good">효과 굉장</em>' : eff === 0 ? '<em class="bad">효과 없음</em>' : eff < 1 ? '<em class="bad">별로</em>' : '';
    return `<button class="bc mv" data-c="m${i}" style="--tc:${TYPES[M.t].c}" ${mv.pp <= 0 ? 'disabled' : ''}><b>${esc(M.n)}</b><span>${esc(TYPES[M.t].n)} · PP ${mv.pp}/${M.pp} ${hint}</span></button>`;
  }).join('') + '<button class="bc back" data-c="back">↩</button>');
  battleMsg('어떤 기술을 쓸까?');
  $('bcmd').onclick = (ev) => {
    const btn = ev.target.closest('[data-c]'); if (!btn || btn.disabled) return;
    sfx.click();
    const c = btn.dataset.c;
    if (c === 'back') return commandMenu();
    doTurn({ k: 'move', i: +c.slice(1) });
  };
  if (m.moves.every((mv) => mv.pp <= 0)) doTurn({ k: 'move', i: 0 });
}
function switchMenu(forced) {
  const b = BT.b;
  mode = 'menu';
  show(`<div class="head"><h2>${forced ? '다음 꿈요정을 골라요' : '꿈요정 바꾸기'}</h2>${forced ? '' : '<button class="x" data-act="close">✕</button>'}</div>
    <ul class="list party">${G.party.map((m, i) => `<li class="${m.hp <= 0 || i === b.p.act ? 'dim' : ''}"><canvas data-mon="${m.sp}"></canvas><div class="grow"><b>${esc(spName(m))} <span class="tiny muted">Lv ${m.lv}</span></b><span class="types">${typeChips(SPECIES[m.sp].types)}</span><i class="hpb"><i style="width:${Math.round(m.hp / B.maxHp(m) * 100)}%"></i></i><span class="sub">HP ${m.hp}/${B.maxHp(m)}</span></div><button class="btn small" data-act="s${i}" ${m.hp <= 0 || i === b.p.act ? 'disabled' : ''}>내보내기</button></li>`).join('')}</ul>`, 'narrow');
  paintMons();
  bind(new Proxy({}, { get: (o, k) => {
    if (k === 'close') return () => { hide(); mode = 'battle'; commandMenu(); };
    if (String(k)[0] === 's') return () => {
      hide(); mode = 'battle';
      const i = +String(k).slice(1);
      if (forced) { const ev = B.forceSwitch(b, i); playEvents(ev, () => commandMenu()); }
      else doTurn({ k: 'switch', i });
    };
    return null;
  } }));
}
function battleItem(id) {
  const it = ITEMS[id];
  if (it.k === 'ball') {
    hide(); mode = 'battle';
    G.bag[id]--;
    doTurn({ k: 'ball', id });
    return;
  }
  // 누구에게
  mode = 'menu';
  show(`<div class="head"><h2>${josa(esc(it.n) + '[을/를] 누구에게?')}</h2><button class="x" data-act="close">✕</button></div><ul class="list party">${G.party.map((m, i) => partyRow(m, i, id)).join('')}</ul>`, 'narrow');
  paintMons();
  bind(new Proxy({}, { get: (o, k) => {
    if (k === 'close') return () => bagMenu({ wild: BT.kind === 'wild', use: battleItem, cancel: () => commandMenu() });
    if (String(k)[0] === 'm') return () => { const i = +String(k).slice(1); if (!canUse(id, G.party[i])) return; G.bag[id]--; hide(); mode = 'battle'; doTurn({ k: 'item', id, t: i }); };
    return null;
  } }));
}
function doTurn(a) {
  setCmd('');
  const ev = B.turn(BT.b, a);
  playEvents(ev, () => commandMenu());
}

function endBattle() {
  const b = BT.b, info = BT;
  const res = b.result;
  const finish = (after) => {
    $('bpanel').hidden = true;
    BT = null;
    for (const m of G.party) { m._fainted = false; }
    mode = 'walk';
    $('hud').hidden = false; $('pauseBtn').hidden = false;
    persist();
    if (after) after();
  };
  const evoThen = (next) => {
    const evo = GM.pendingEvos(G);
    if (evo.length && res !== 'lose') evolveScene(evo, next); else next();
  };
  if (res === 'win') {
    sfx.win();
    if (info.kind === 'trainer') {
      const o = info.o;
      const lines = [];
      if (o.k === 'tr') lines.push([o.who, o.lose]);
      if (o.k === 'rival') lines.push(o.rival === 0 ? ST.ARI.labWin : [null, ST.ARI.r1Win, ST.ARI.r2Win, ST.ARI.r3Win][o.rival]);
      if (o.k === 'leader') lines.push([FRIEND_NAME[gymLeader(o.gym, G.hero)], ST.LEADER[gymLeader(o.gym, G.hero)].win]);
      if (o.k === 'elite') lines.push([FRIEND_NAME[gymLeader(o.gym, G.hero)], ST.ELITE.win]);
      if (o.k === 'champ') lines.push(ST.ARI.champWin);
      const out = GM.winTrainer(G, o, info.money);
      lines.push(['', josa(info.money.toLocaleString() + '원[을/를] 받았다!')]);
      for (const x of out) if (x.k === 'badge') { lines.push(['', josa(GYMS[x.gym].badge + '[을/를] 받았다!')]); }
      battleMsg(josa(info.name + '[과/와]의 승부에서 이겼다!'));
      setTimeout(() => finish(() => say(lines, () => evoThen(() => {
        if (out.some((x) => x.k === 'ending')) ending();
        else if (o.k === 'elite' && GM.towerFloorClear(G, o.floor)) say('위층으로 가는 문이 열렸다!');
      }))), 900);
      return;
    }
    finish(() => evoThen(() => {}));
    return;
  }
  if (res === 'caught') {
    const mon = b.caught;
    mon.fr = 70;
    mon._fainted = false;
    const r = GM.addMon(G, mon);
    if (info.legend) G.done[info.legend.id] = true;
    persist();
    const lines = [];
    if (r.isNew) lines.push(['', josa(spName(mon) + '의 정보가 도감에 새로 적혔다!')]);
    if (r.where === 'box') lines.push(['', josa(spName(mon) + '[은/는] 보관함으로 보냈다.')]);
    setTimeout(() => finish(() => { if (lines.length) say(lines, () => evoThen(() => {})); else evoThen(() => {}); }), 700);
    return;
  }
  if (res === 'run') { finish(); return; }
  if (res === 'lose') {
    if (info.soft) { GM.healAll(G); finish(() => say([ST.ARI.labLose])); return; }
    sfx.lose();
    if (info.kind === 'trainer' && info.o.k === 'rival') G.done[info.o.id] = true;
    const lost = GM.blackout(G);
    G.dx = G.x; G.dy = G.y;
    const lines = [['', '눈앞이 깜깜해졌다…'], ['', josa('허둥지둥 쉼터로 돌아왔다. (' + lost.toLocaleString() + '원[을/를] 잃었다)')]];
    if (info.kind === 'trainer' && info.o.k === 'rival') lines.unshift(ST.ARI.lose);
    if (info.kind === 'trainer' && info.o.k === 'champ') lines.unshift(ST.ARI.champLose);
    if (info.kind === 'trainer' && info.o.k === 'leader') lines.unshift([FRIEND_NAME[gymLeader(info.o.gym, G.hero)], ST.LEADER[gymLeader(info.o.gym, G.hero)].lose]);
    finish(() => { mapToast = { t: 2, text: GM.curMap(G).name }; say(lines); });
  }
}

// 기술 배우기 (4개 넘으면 하나 잊기)
function learnMove(m, id, done, inBattle = false) {
  if (m.moves.length < 4) { m.moves.push({ id, pp: MOVES[id].pp }); toast(josa(spName(m) + '[은/는] ' + MOVES[id].n + '[을/를] 배웠다!')); done(); return; }
  mode = 'menu';
  show(`<div class="head"><h2>${josa(esc(spName(m)) + '[이/가] 새 기술을 배우려 해요')}</h2></div>
    <p class="lead">${josa(esc(MOVES[id].n) + '[을/를] 배우려면 기술 하나를 잊어야 해요.')}</p>
    <ul class="list moves">${moveRow({ id, pp: MOVES[id].pp })}</ul><h3 class="cg">잊을 기술</h3>
    <ul class="list moves pick">${m.moves.map((mv, i) => moveRow(mv, 'f' + i)).join('')}</ul>
    <button class="btn block" data-act="skip" style="margin-top:10px">배우지 않기</button>`, 'narrow');
  bind(new Proxy({}, { get: (o, k) => {
    if (k === 'skip') return () => { hide(); toast(josa(spName(m) + '[은/는] ' + MOVES[id].n + '[을/를] 배우지 않았다')); done(); };
    if (String(k)[0] === 'f') return () => { const i = +String(k).slice(1); const old = MOVES[m.moves[i].id].n; m.moves[i] = { id, pp: MOVES[id].pp }; hide(); sfx.up(); toast(josa(old + '[을/를] 잊고 ' + MOVES[id].n + '[을/를] 배웠다!')); done(); };
    return null;
  } }));
  document.querySelectorAll('#screenBox .pick li').forEach((li) => { li.classList.add('click'); li.onclick = () => { const f = li.dataset.act; const map = { [f]: true }; const btn = document.createElement('button'); btn.dataset.act = f; li.appendChild(btn); btn.click(); btn.remove(); }; });
}
function afterExpEvents(ev, done) {
  const q = ev.slice();
  const nx = () => {
    const e = q.shift();
    if (!e) return done();
    if (e.k === 'learn') return learnMove(e.mon, e.id, nx);
    if (e.msg || e.t) toast(e.msg || e.t);
    nx();
  };
  nx();
}

// 진화 장면
let EVO = null;
function evolveScene(list, done) {
  const go = () => {
    const it = list.shift();
    if (!it) { EVO = null; hide(); mode = 'walk'; persist(); done && done(); return; }
    const m = G.party[it.i];
    if (!m || m.hp <= 0) return go();
    const from = m.sp, to = it.to;
    mode = 'menu';
    EVO = { from, to, t: 0, phase: 'go' };
    show(`<div class="evo"><canvas id="evoCv"></canvas><p class="lead" id="evoMsg">${josa('어라…? ' + esc(SPECIES[from].n) + '의 모습이…!')}</p><button class="btn small" data-act="stop">멈추기</button></div>`, 'narrow');
    const cvE = $('evoCv');
    let t0 = performance.now();
    beep(440, 1.2, { type: 'sine', to: 880, vol: 0.1 });
    const tick = () => {
      if (!EVO) return;
      const t = (performance.now() - t0) / 1000;
      paint(cvE, 220, 180, (c) => {
        const k = Math.min(1, t / 3.2);
        const sw = Math.sin(t * (4 + t * 6)) > 0;
        const sp = EVO.phase === 'done' ? to : (EVO.phase === 'stop' ? from : sw ? to : from);
        c.fillStyle = 'rgba(255,255,255,' + (0.1 + k * 0.2) + ')'; c.beginPath(); c.arc(110, 90, 70 + Math.sin(t * 5) * 6, 0, 7); c.fill();
        drawMon(c, SPECIES[sp].look, 110, 92, 90, { t, silhouette: EVO.phase === 'go' && t > 0.6, shadow: false });
        for (let j = 0; j < 8; j++) { c.fillStyle = '#ffe27a'; star(c, 110 + Math.cos(t * 2 + j) * (50 + j * 6), 90 + Math.sin(t * 2 + j) * (40 + j * 4), 4); }
      });
      if (EVO.phase === 'go' && t > 3.4) {
        EVO.phase = 'done';
        B.evolve(m, to);
        GM.registerEvo(G, to);
        sfx.win();
        $('evoMsg').textContent = josa('축하해요! ' + SPECIES[from].n + '[은/는] ' + SPECIES[to].n + '[으로/로] 진화했다!');
        const nm = B.newMovesAt(to, m.lv).filter((id) => !m.moves.some((x) => x.id === id));
        setTimeout(() => {
          const learnQ = nm.slice();
          const nxt = () => { const id = learnQ.shift(); if (!id) { go(); return; } learnMove(m, id, nxt); };
          bind({ ok: nxt });
          const box = $('screenBox'); const b = box.querySelector('[data-act="stop"]'); if (b) { b.dataset.act = 'ok'; b.textContent = '좋아!'; b.classList.add('primary'); }
        }, 600);
      }
      if (EVO.phase !== 'done' || EVO.t < 99) requestAnimationFrame(tick);
    };
    bind({ stop: () => { if (EVO.phase !== 'go') return; EVO.phase = 'stop'; $('evoMsg').textContent = josa(SPECIES[from].n + '[은/는] 진화하지 않았다.'); m.noEvoLv = m.lv; setTimeout(() => go(), 1200); } });
    requestAnimationFrame(tick);
  };
  go();
}

// ───────── 배틀 그리기 ─────────
function drawBattle(t, dt) {
  const W = st.W, H = st.H;
  const panelH = $('bpanel').offsetHeight || 180;
  const aH = H - panelH;
  const m = GM.curMap(G), th = THEMES[m.theme];
  const g = ctx.createLinearGradient(0, 0, 0, aH);
  g.addColorStop(0, shade(th.ground, -0.55)); g.addColorStop(1, shade(th.ground, -0.15));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let k = 0; k < 20; k++) { ctx.fillStyle = 'rgba(255,255,255,' + (0.15 + 0.15 * Math.sin(t + k)) + ')'; ctx.fillRect((k * 97) % W, (k * 53) % (aH * 0.5), 2, 2); }
  const sz = Math.min(W * (portrait ? 0.34 : 0.2), aH * (portrait ? 0.34 : 0.28));
  const E = { x: W * (portrait ? 0.7 : 0.68), y: aH * 0.36 }, P = { x: W * 0.3, y: aH * 0.68 };
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.ellipse(E.x, E.y + sz * 0.42, sz * 0.75, sz * 0.18, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(P.x, P.y + sz * 0.5, sz * 0.85, sz * 0.2, 0, 0, 7); ctx.fill();
  const b = BT.b;
  for (const who of ['e', 'p']) {
    const side = who === 'p' ? b.p : b.e;
    const mon = (BT.dispMon && BT.dispMon[who]) || B.act(side);
    const pos = who === 'p' ? P : E;
    const s = who === 'p' ? sz * 1.05 : sz * 0.85;
    // 체력 표시 이동
    const tgt = BT.disp[who + 'T'] != null ? BT.disp[who + 'T'] : mon.hp;
    const mh = B.maxHp(mon);
    BT.disp[who] += Math.sign(tgt - BT.disp[who]) * Math.min(Math.abs(tgt - BT.disp[who]), mh * dt * 1.2);
    let vis = BT.show[who];
    if (vis === false) continue;
    let alpha = 1, dy = 0, sc = 1;
    if (vis === 'fade') { BT.fadeT.t += dt; alpha = Math.max(0, 1 - BT.fadeT.t * 2.5); dy = BT.fadeT.t * 60; }
    if (vis === 'in') { BT.inT.t = (BT.inT.t || 0) + dt; sc = Math.min(1, BT.inT.t * 3); if (sc >= 1) BT.show[who] = true; }
    if (vis === 'ball') { drawBallAnim(E, sz, t, dt); continue; }
    const lg = BT.lunge[who]; if (lg > 0) BT.lunge[who] = Math.max(0, lg - dt * 3);
    const lx = Math.sin((1 - lg) * Math.PI) * (lg > 0 ? 1 : 0) * sz * 0.18 * (who === 'p' ? 1 : -1);
    const shk = BT.shake[who]; if (shk > 0) BT.shake[who] = Math.max(0, shk - dt * 2.5);
    const sx = shk > 0 ? Math.sin(t * 60) * 6 * shk : 0;
    if (shk > 0 && Math.floor(t * 20) % 2) alpha *= 0.35;
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.translate(pos.x + lx + sx, pos.y + dy);
    ctx.scale(sc, sc);
    drawMon(ctx, SPECIES[mon.sp].look, 0, 0, s, { t: t + (who === 'p' ? 1 : 0), flip: who === 'p' });
    ctx.restore();
  }
  // 기술 효과
  BT.fx = BT.fx.filter((f) => (f.t += dt) < 0.7);
  for (const f of BT.fx) {
    const to = f.tgt === 'p' ? P : E, from = f.who === 'p' ? P : E;
    const k = f.t / 0.7;
    const col = TYPES[f.type] ? TYPES[f.type].c : '#fff';
    if (f.c === 's') { for (let j = 0; j < 6; j++) { ctx.fillStyle = col; star(ctx, to.x + Math.cos(j + k * 6) * sz * 0.4, to.y - k * sz * 0.5 + Math.sin(j) * 10, 6); } continue; }
    const x = from.x + (to.x - from.x) * Math.min(1, k * 1.6), y = from.y + (to.y - from.y) * Math.min(1, k * 1.6);
    ctx.globalAlpha = 1 - k * 0.6;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(x, y, sz * 0.09 * (1 + k), 0, 7); ctx.fill();
    if (k > 0.55) { for (let j = 0; j < 8; j++) { const a = j / 8 * 7; ctx.beginPath(); ctx.arc(to.x + Math.cos(a) * sz * 0.35 * k, to.y + Math.sin(a) * sz * 0.3 * k, 5, 0, 7); ctx.fill(); } }
    ctx.globalAlpha = 1;
  }
  if (BT.ball && BT.ball.phase === 'fly') {
    BT.ball.t += dt;
    const k = Math.min(1, BT.ball.t / 0.7);
    const x = P.x + (E.x - P.x) * k, y = P.y - Math.sin(k * Math.PI) * sz * 0.8 + (E.y - P.y) * k;
    drawBall(ctx, x, y, sz * 0.09, BT.ball.kind);
  }
  // 체력 상자
  hpBox(b.e, 'e', 12, portrait ? 96 : 54, false);
  hpBox(b.p, 'p', W - 12, aH - 14, true);
}
function drawBallAnim(E, sz, t, dt) {
  const bl = BT.ball; if (!bl) return;
  bl.t += dt;
  let rot = 0;
  if (bl.phase === 'shake') { const k = bl.t - 0.3; const n = Math.floor(k / 0.55); if (k > 0 && n < bl.n) rot = Math.sin((k % 0.55) / 0.55 * Math.PI * 2) * 0.5; }
  ctx.save(); ctx.translate(E.x, E.y + sz * 0.3); ctx.rotate(rot); drawBall(ctx, 0, 0, sz * 0.12, bl.kind, bl.phase === 'done'); ctx.restore();
  if (bl.phase === 'done') for (let j = 0; j < 5; j++) { ctx.fillStyle = '#ffe27a'; star(ctx, E.x + Math.cos(j * 1.3 + t) * sz * 0.3, E.y + sz * 0.1 + Math.sin(j * 1.3 + t) * sz * 0.2, 5); }
}
function hpBox(side, who, x, y, right) {
  const mon = (BT.dispMon && BT.dispMon[who]) || B.act(side);
  if (BT.show[who] === false) return;
  const w = Math.min(230, st.W * 0.56), h = who === 'p' ? 62 : 50;
  const X = right ? x - w : x, Y = right ? y - h : y;
  ctx.fillStyle = 'rgba(34,26,59,.92)'; rr(ctx, X, Y, w, h, 12); ctx.fill();
  ctx.strokeStyle = '#3f3466'; ctx.lineWidth = 1; ctx.stroke();
  label(ctx, spName(mon), X + 12, Y + 16, { size: 15, align: 'left', stroke: false });
  label(ctx, 'Lv ' + mon.lv, X + w - 12, Y + 16, { size: 13, align: 'right', stroke: false, color: '#b3a8d4' });
  if (mon.st) { ctx.fillStyle = STATUS[mon.st].c; rr(ctx, X + w - 92, Y + 7, 34, 18, 6); ctx.fill(); label(ctx, STATUS[mon.st].n, X + w - 75, Y + 16, { size: 11, stroke: false, color: '#1a1430' }); }
  if (who === 'e' && BT.kind === 'wild' && G.caught.includes(mon.sp)) drawBall(ctx, X + w - 104, Y + 16, 6, 'ball');
  const mh = B.maxHp(mon), hp = Math.max(0, BT.disp[who]);
  const k = hp / mh;
  ctx.fillStyle = '#3a2a4a'; rr(ctx, X + 12, Y + 30, w - 24, 9, 4); ctx.fill();
  ctx.fillStyle = k > 0.5 ? '#6fdc8c' : k > 0.2 ? '#ffd27a' : '#ff7b8a'; rr(ctx, X + 12, Y + 30, Math.max(0, (w - 24) * k), 9, 4); ctx.fill();
  if (who === 'p') {
    label(ctx, Math.ceil(hp) + ' / ' + mh, X + w - 12, Y + 50, { size: 12, align: 'right', stroke: false });
    const lo = expFor(mon.lv), hi = expFor(mon.lv + 1);
    ctx.fillStyle = '#3a2a4a'; ctx.fillRect(X + 12, Y + 56, w - 24, 3);
    ctx.fillStyle = '#8fc4f0'; ctx.fillRect(X + 12, Y + 56, (w - 24) * Math.max(0, Math.min(1, (mon.xp - lo) / (hi - lo))), 3);
  }
}
function battleKey(k) {
  if (mode !== 'battle' || !BT || !$('screen').hidden) return;
  if (BT.busy) { if (['Enter', ' ', 'z'].includes(k)) battleTap(); return; }
  const btns = [...document.querySelectorAll('#bcmd [data-c]')];
  const n = parseInt(k, 10);
  if (n >= 1 && n <= btns.length) { btns[n - 1].click(); return; }
  if (k === 'Escape' || k === 'x') { const bk = btns.find((b) => b.dataset.c === 'back'); if (bk) bk.click(); }
  if (k === 'Enter' || k === ' ') { if (btns[0]) btns[0].click(); }
}

// ───────── 엔딩 ─────────
function ending() {
  G.bag.master = (G.bag.master || 0) + 1;
  persist();
  say(ST.ENDING, () => {
    mode = 'menu';
    show(`<div class="title"><canvas id="endCv"></canvas><div class="series">케모미미</div><h1>꿈의 탑 <em>챔피언</em></h1>
      <p class="lead">${esc(hName())}[과/와] 꿈요정들의 이야기는 계속돼요.</p>
      <div class="stats"><div><b>${G.badges}</b><span>배지</span></div><div><b>${GM.dexCount(G)}</b><span>잡은 종</span></div><div><b>${G.party.length + G.box.length}</b><span>꿈요정</span></div></div>
      <button class="btn block" data-syasi-share data-record="${GM.dexCount(G)}종">📤 결과 공유</button>
      <button class="btn block primary" data-act="go" style="margin-top:8px">계속 모험하기</button></div>`, 'narrow');
    const html = $('screenBox').innerHTML; $('screenBox').innerHTML = josa(html);
    paint($('endCv'), 260, 140, (c) => { drawChibi(c, FRIEND_LOOK[G.hero], 90, 130, 110, { t: 0, arms: 'up' }); drawChibi(c, FRIEND_LOOK.ari, 170, 130, 110, { t: 0, flip: true }); const sp = G.party[0] ? G.party[0].sp : 1; drawMon(c, SPECIES[sp].look, 130, 100, 40, { t: 0 }); });
    bind({ go: () => { hide(); mode = 'walk'; } });
  });
}

// ───────── 처음 화면 ─────────
function titleScreen() {
  mode = 'title';
  $('hud').hidden = true; $('pauseBtn').hidden = true; $('bpanel').hidden = true; $('talk').hidden = true;
  const sv = load(SAVE_KEY, null);
  const has = sv && sv.hero;
  show(`<div class="title"><canvas id="titleCv"></canvas><div class="series">케모미미</div><h1>꿈요정 <em>도감</em></h1>
    <p class="lead">풀숲의 꿈요정을 만나 친구로 만들고, 키우고, 진화시켜요. 여덟 관문을 넘어 꿈의 탑 챔피언에 도전!</p>
    ${has ? `<div class="save"><b>${esc(FRIEND_NAME[sv.hero])}의 여행</b><span class="tiny muted">배지 ${sv.badges}/8 · 도감 ${(sv.caught || []).length}종 · 📍 ${esc((world().maps[sv.map] || {}).name || '')}</span></div><button class="btn block primary" data-act="cont">이어서 하기</button>` : ''}
    <button class="btn block ${has ? '' : 'primary'}" data-act="new" style="margin-top:8px">새로 시작하기</button>
    <button class="btn block" data-act="help" style="margin-top:8px">도움말</button></div>`, 'narrow');
  const cvT = $('titleCv');
  const spT = [3, 6, 9, 17, 35, 60, 52, 55];
  let t0 = performance.now();
  const anim2 = () => {
    if (mode !== 'title' || !document.body.contains(cvT)) return;
    const t = (performance.now() - t0) / 1000;
    paint(cvT, 300, 150, (c) => {
      for (let i = 0; i < 3; i++) { const sp = spT[(Math.floor(t / 2.5) * 3 + i) % spT.length]; drawMon(c, SPECIES[sp].look, 60 + i * 90, 78 + Math.sin(t * 2 + i) * 4, i === 1 ? 64 : 50, { t: t + i }); }
    });
    requestAnimationFrame(anim2);
  };
  anim2();
  bind({
    cont: () => { G = GM.fromSave(sv); startPlay(); },
    new: () => { if (has) ask('새로 시작하면 지금까지의 여행이 지워져요. 괜찮아요?', [['새로 시작하기', heroPick], ['그만두기', titleScreen]]); else heroPick(); },
    help: () => { helpMenu(); bind({ close: titleScreen }); }
  });
}
function heroPick() {
  mode = 'menu';
  show(`<div class="head"><h2>누구로 여행할까요?</h2><button class="x" data-act="close">✕</button></div>
    <p class="tiny muted">나머지 친구들은 관문지기로 기다리고 있어요. 아리는 라이벌!</p>
    <div class="grid heroes">${ORDER.map((h) => `<button class="tile hero" data-act="h:${h}"><canvas data-h="${h}"></canvas><b>${esc(FRIEND_NAME[h])}</b></button>`).join('')}</div>`, 'narrow');
  document.querySelectorAll('#screenBox canvas[data-h]').forEach((el) => paint(el, 70, 80, (c) => drawChibi(c, FRIEND_LOOK[el.dataset.h], 35, 76, 72, { t: 0 })));
  bind(new Proxy({}, { get: (o, k) => {
    if (k === 'close') return titleScreen;
    if (String(k).startsWith('h:')) return () => { G = GM.newGame(String(k).slice(2)); hide(); startPlay(true); };
    return null;
  } }));
}
function startPlay(fresh) {
  hide();
  G.dx = G.x; G.dy = G.y;
  mode = 'walk';
  $('hud').hidden = false; $('pauseBtn').hidden = false;
  mapToast = { t: 2.2, text: GM.curMap(G).name };
  persist();
  if (fresh) say(ST.INTRO.concat([['', '먼저 부엉 박사님의 연구소(오른쪽 위 보라 지붕)에 가 보자!']]));
}
window.__kd = { get G() { return G; }, get BT() { return BT; }, GM, B, say, startWild, startTrainer, evolveScene, openMenu, set mode(v) { mode = v; }, get mode() { return mode; } };

// ───────── 루프 ─────────
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  st.begin();
  syncUI();
  if (mode === 'title' || !G) { drawTitleBg(t); requestAnimationFrame(frame); return; }
  if (mapToast.t > 0) mapToast.t -= dt;
  if (flash > 0) flash = Math.max(0, flash - dt * 2);
  if (BT && !BT.busy && BT.b.need === 'switch' && $('screen').hidden && !BT.b.over) switchMenu(true);
  if (BT && (mode === 'battle' || mode === 'menu')) { drawBattle(t, dt); requestAnimationFrame(frame); return; }
  // 걷기
  if (anim.from) {
    anim.t += dt;
    if (anim.t >= anim.dur) { anim.from = null; nextAnim(); }
  } else if (mode === 'walk' && !anim.q.length && !pending) {
    const d = keyDir() || stickDir();
    if (d) { autoPath = []; tryStep(d); }
    else if (autoPath.length) tryStep(autoPath.shift());
  }
  drawWorld(t);
  requestAnimationFrame(frame);
}
const pbEl = $('pauseBtn'), hudEl = $('hud');
function syncUI() {
  if (BT && mode === 'battle' && !$('screen').hidden) mode = 'menu';
  const pb = !(G && mode === 'walk' && !BT), hd = !(G && !BT && (mode === 'walk' || mode === 'talk'));
  if (pbEl.hidden !== pb) pbEl.hidden = pb;
  if (hudEl.hidden !== hd) hudEl.hidden = hd;
}
function drawTitleBg(t) {
  const g = ctx.createLinearGradient(0, 0, 0, st.H);
  g.addColorStop(0, '#1a1430'); g.addColorStop(1, '#3a2a5c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, st.W, st.H);
  for (let k = 0; k < 50; k++) { ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + 0.3 * Math.sin(t * 2 + k)) + ')'; ctx.fillRect((k * 137) % st.W, (k * 89) % st.H, 2, 2); }
}
requestAnimationFrame(frame);
titleScreen();
window.syasiLeaveGuard = () => (G && mode !== 'title' ? (persist(), '여행은 저장되어 있어요. 나갈까요?') : null);
