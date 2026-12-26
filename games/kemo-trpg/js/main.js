// 케모미미 주사위 왕국: 화면·입력·저장
import { drawChibi, drawBust } from '../../../assets/kemo/char.js';
import { show, hide, bind, pauseButton, paint, load, save, loop, label, toast } from '../../../assets/kemo/ui.js';
import { sfx, beep, noise, isMuted, setMuted } from '../../../assets/kemo/sound.js';
import { STATS, STAT_ICON, HEROES, HERO_IDS, ITEMS, SHOP, FOES, ARI } from './data.js';
import { SCENES, ENDINGS, TALES } from './story.js';
import * as G from './game.js';
import { drawBg, drawArt, MAP_SPOTS } from './draw.js';
import { drawDie } from './dice.js';

const RUN = 'kemo_trpg_run_v1', SAVE = 'kemo_trpg_save_v1', BEST = 'kemo_trpg_best';
const $ = (id) => document.getElementById(id);
const meta = Object.assign({ ends: {}, runs: 0, fast: false }, load(SAVE, {}));
let run = load(RUN, null);
let mode = 'title', scene = 'cafe', who = [], battle = null, fx = [], roll = null, shake = 0, gen = 0, now = 0, pickFoe = null;
let team = ['miyu', 'ru', 'toto'];
const saveRun = () => save(RUN, run), saveMeta = () => save(SAVE, meta);
const pct = (n) => n + '%';
const hp = (h) => `<i class="bar"><i style="width:${h * 100}%"></i></i>`;
// 화면을 떠나면(gen이 바뀌면) 기다리던 연출을 멈춘다
function sleep(ms) { const g = gen; return new Promise((ok) => setTimeout(() => { if (g === gen) ok(); }, meta.fast ? ms * 0.45 : ms)); }

// ───────── 무대 그리기 ─────────
const cv = $('stage'), x = cv.getContext('2d');
let W = 0, H = 0;
function fit() {
  const d = Math.min(2, window.devicePixelRatio || 1), r = cv.parentElement.getBoundingClientRect();
  if (Math.round(r.width) === W && Math.round(r.height) === H) return;
  W = Math.round(r.width); H = Math.round(r.height); cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
}
const unit = () => Math.min(H / 260, W / 330);
function spot(u) { // 싸움에서 서는 자리 (발 위치)
  const n = u.side ? battle.foes.length : battle.allies.length, g = H * 0.86;
  if (!u.side) return { x: W * (0.09 + u.k * 0.125), y: g + (u.k % 2 ? 12 : -4) * unit(), s: 82 * unit() };
  const big = FOES[u.key].size, w = n === 1 ? 0.75 : n === 2 ? 0.62 + u.k * 0.25 : 0.53 + u.k * 0.185;
  return { x: W * w, y: g + (n > 1 && u.k % 2 ? 12 : -2) * unit(), s: 88 * big * unit() };
}
function hero(id, a, b, s, o = {}) { drawChibi(x, HEROES[id].ch, a, b, s, { t: now + HERO_IDS.indexOf(id), ...o }); }
function draw(t) {
  fit(); now = t;
  x.save();
  if (shake > 0) x.translate((Math.random() - .5) * shake * 14, (Math.random() - .5) * shake * 10);
  drawBg(x, scene, W, H, t);
  const u = unit(), g = H * 0.86;
  if (battle) drawBattle(t);
  else if (scene === 'map') {
    for (const [k, [a, b, em]] of Object.entries(MAP_SPOTS)) {
      const done = run && run.f[k], open = k === 'village' || k === 'tower' ? (k === 'village' || (run && G.notes(run) === 3)) : !done;
      x.font = `${(k === 'tower' ? 34 : 28) * u}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.globalAlpha = open || done ? 1 : 0.4; x.fillText(em, W * a, H * b + (open && k !== 'village' ? Math.sin(t * 3 + a * 9) * 3 : 0)); x.globalAlpha = 1;
      if (done) label(x, '🎵', W * a + 18 * u, H * b - 16 * u, { size: 17 * u });
    }
    if (run) run.party.forEach((id, i) => hero(id, W * .16 + (i - 1) * 24 * u, H * .9, 40 * u));
  } else if (mode === 'title') {
    drawArt(x, 'ari', W * .55, g + 2 * u, 104 * u, t, { happy: 1 });
    team.forEach((id, i) => hero(id, W * [.16, .32, .85][i], g + 14 * u, 92 * u, { happy: 1 }));
    drawDie(x, W * .55, H * .24, 30 * u, 20, 1, 0); if (Math.floor(t * 2) % 7 === 0) label(x, '✨', W * .55 + 30 * u, H * .16, { size: 18 * u });
  } else {
    if (run) run.party.forEach((id, i) => hero(id, W * (.1 + i * .125), g + (i % 2 ? 12 : -2) * u, 86 * u, { happy: SCENES[run.sc].end }));
    const huge = (k) => k === 'dragon' || k === 'kraken'; // 큰 친구는 뒤에
    who.map((k, i) => [k, i]).sort((p, q) => huge(q[0]) - huge(p[0])).forEach(([k, i]) => { const s = { snail: 74, star: 66, golem: 112, owl: 138, note: 100, book: 118, octo: 128, king: 118, goblin: 88, ghost: 92, witch: 118, butler: 104, count: 96, chef: 80, baby: 66, dragon: 165, snowdoll: 74, pedestal: 96, thief: 104, captain: 108, turtle: 120, mermaid: 100, jelly: 74, crab: 76, kraken: 158 }[k] || 98, z = who.length > 1 && s > 150 ? .72 : 1; drawArt(x, k, W * (who.length === 1 ? .73 : .58 + i * ((who.some(huge) ? .25 : .32) / (who.length - 1))), g + (i % 2 ? 10 : 0) * u, s * z * u, t + i, { happy: SCENES[run.sc].glad }); });
  }
  for (const f of fx) { const p = (t - f.t) / f.d; if (p < 0) continue; x.globalAlpha = Math.min(1, (1 - p) * 2.4); label(x, f.s, f.x, f.y - p * 34 * u, { size: (f.z || 20) * u, color: f.c }); x.globalAlpha = 1; }
  fx = fx.filter((f) => t < f.t + f.d);
  if (roll) {
    const p = (t - roll.t) / roll.d, a = W * .47, b = H * .3, r = 30 * u;
    x.globalAlpha = .55; x.fillStyle = '#120c24'; x.beginPath(); x.arc(a, b, r * 1.35, 0, 7); x.fill(); x.globalAlpha = 1;
    drawDie(x, a, b - Math.abs(Math.sin(Math.min(1, p) * 9)) * (1 - Math.min(1, p)) * 30 * u, r, roll.n, p, roll.seed, p >= 1 ? (roll.n === 20 ? 'crit' : roll.n === 1 ? 'fumble' : '') : '');
    if (p >= 1) label(x, roll.note, a, b + r * 1.75, { size: 15 * u, color: roll.ok ? '#8ff0a8' : '#ff9aa6' });
  }
  x.restore();
}
function drawBattle(t) {
  const u = unit(), cur = battle.order[battle.at];
  for (const f of [...battle.foes, ...battle.allies].sort((a, b) => spot(a).y - spot(b).y)) {
    const p = spot(f), hit = f.hitT && t - f.hitT < .35, dead = f.hp <= 0, lunge = f.actT && t - f.actT < .3 ? Math.sin((t - f.actT) / .3 * Math.PI) * 26 * u * (f.side ? -1 : 1) : 0;
    if (f === cur && !dead && !battle.over) { x.strokeStyle = '#ffd27a'; x.lineWidth = 2.5; x.beginPath(); x.ellipse(p.x, p.y, 27 * u, 8 * u, 0, 0, 7); x.stroke(); }
    if (f.side) {
      if (dead && t - (f.downT || 0) > .6) continue;
      drawArt(x, FOES[f.key].art, p.x + lunge, p.y, p.s, t + f.k, { hurt: hit, alpha: dead ? Math.max(0, 1 - (t - f.downT) / .6) : 1 });
      if (f.s.charge) { x.strokeStyle = `rgba(255,120,120,${.5 + .5 * Math.sin(t * 8)})`; x.lineWidth = 4 * u; x.beginPath(); x.arc(p.x, p.y - p.s * .5, p.s * .62, 0, 7); x.stroke(); label(x, '⚠️', p.x, p.y - p.s * 1.12, { size: 22 * u }); }
    } else {
      x.save(); if (f.s.hide) x.globalAlpha = .45;
      if (dead) { x.translate(p.x, p.y); x.rotate(-1.35); hero(f.key, 0, 0, p.s * .9, { lose: 1 }); } else hero(f.key, p.x + lunge, p.y, p.s, { hurt: hit, arms: lunge ? 'up' : 'down' });
      x.restore();
      if (f.s.shield > 0 || f.s.guard) { x.strokeStyle = 'rgba(143,196,240,.8)'; x.lineWidth = 2.5; x.beginPath(); x.ellipse(p.x, p.y - p.s * .45, p.s * .42, p.s * .58, 0, 0, 7); x.stroke(); }
    }
    if (dead) continue;
    const w = (f.side ? 58 : 42) * u, by = p.y + 12 * u;
    x.fillStyle = 'rgba(12,8,26,.8)'; x.fillRect(p.x - w / 2 - 1, by - 1, w + 2, 7 * u + 2);
    x.fillStyle = f.side ? '#ff7b8a' : f.hp / f.max < .35 ? '#ffb35a' : '#6fdc8c'; x.fillRect(p.x - w / 2, by, w * f.hp / f.max, 7 * u);
    const st = [f.s.burn && '🔥', f.s.stun && '💫', f.s.mark && '🎯', f.s.buff && '💪', f.s.taunt && '📣', f.s.counter && '⚔️'].filter(Boolean).join('');
    if (st) label(x, st, p.x, p.y - p.s - 9 * u, { size: 13 * u, stroke: false });
    if (pickFoe && f.side) label(x, '▼', p.x, p.y - p.s - 6 * u + Math.sin(t * 6) * 4, { size: 20 * u, color: '#ff9fc0' });
  }
}
cv.addEventListener('pointerdown', (e) => {
  if (!battle || !pickFoe) return;
  const r = cv.getBoundingClientRect(), a = e.clientX - r.left, f = battle.foes.filter((q) => q.hp > 0).sort((p, q) => Math.abs(spot(p).x - a) - Math.abs(spot(q).x - a))[0];
  if (f && Math.abs(spot(f).x - a) < 80) { const go = pickFoe; pickFoe = null; go(f); }
});
function pop(u, s, c, z) { const p = spot(u); fx.push({ x: p.x + (Math.random() - .5) * 14, y: p.y - p.s * .75, s, c, z, t: now, d: 1.1 }); }

// ───────── 아래 판 ─────────
let acts = {};
function panel(html, map = {}) { acts = map; $('panel').innerHTML = html; $('panel').scrollTop = 0; }
$('panel').addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const f = acts[b.dataset.a]; if (f) { sfx.click(); f(b.dataset.v, b); } });
function party() {
  const el = $('party');
  if (!run || mode !== 'play') { el.innerHTML = ''; return; }
  const list = run.party.map((id) => { const a = battle && battle.allies.find((q) => q.key === id), h = a ? a.hp : run.hp[id], m = a ? a.max : G.maxHp(run, id); return `<div class="pm${h <= 0 ? ' out' : ''}"><canvas data-bust="${id}"></canvas><div><b>${HEROES[id].name}</b><span>${h}/${m}</span>${hp(h / m)}</div></div>`; }).join('');
  el.innerHTML = list + `<div class="res"><span title="별빛 점">⭐ ${run.star}</span><span title="금화">🪙 ${run.gold}</span></div>`;
  busts(el);
}
function busts(el) { el.querySelectorAll('[data-bust]').forEach((c) => { const n = +c.dataset.size || 34, id = c.dataset.bust; paint(c, n, n, (q) => drawBust(q, id === 'ari' ? ARI : HEROES[id].ch, n / 2, n * .56, n * .84, { time: 1 })); }); }
const gainsHtml = (l) => (l.length ? `<div class="gains">${l.map(([e, s]) => `<span><i>${e}</i> <b>${s}</b></span>`).join('')}</div>` : '');

// ───────── 이야기 진행 ─────────
function play() {
  mode = 'play'; gen++; battle = null; roll = null; pickFoe = null;
  hide(); document.body.classList.remove('title-on'); pauseButton(true, menu);
  scene = SCENES[run.sc].bg; who = [];
  if (run.fight) return startBattle();
  if (run.up > 0) return levelUp();
  const id = run.sc, S = SCENES[id];
  scene = S.bg; who = S.who || [];
  if (S.end) return ending(id);
  if (S.rest && run.rested !== id) { G.heal(run); run.rested = id; }
  saveRun(); party();
  if (S.shop) return shop(S);
  const ch = G.choices(run), T = G.taleOf(run), mapc = id === T.hub ? `<p class="hint"><i>${T.we}</i> <span>${T.wn}</span> <b>${run.w}</b> &nbsp; <i>🔎</i> <span>${T.cn}</span> <b>${G.clues(run).length}</b></p>` : id === 'map' ? `<p class="hint"><span>모은 음</span> <b>${G.notes(run)} / 3</b></p>` : '';
  panel(`${S.ch ? `<div class="chap">${S.ch}</div>` : ''}${S.t.map((s) => `<p class="story">${s}</p>`).join('')}${mapc}<div class="choices">${ch.map(({ c, i }) => `<button class="choice" data-a="c" data-v="${i}"><span class="ct">${c.t}</span>${tag(c)}</button>`).join('')}</div>`,
    { c: (v) => choose(+v) });
}
function tag(c) {
  if (c.ck) { const best = Math.max(...run.party.map((id) => G.chance(G.checkMod(run, id, c.ck), c.ck.dc))); return `<span class="tag ${best >= 65 ? 'easy' : best >= 45 ? 'mid' : 'hard'}"><i>${STAT_ICON[c.ck.s]}</i> <b>${STATS[c.ck.s]}</b> <i>${pct(best)}</i></span>`; }
  if (c.fight && !c.r) return '<span class="tag fight">⚔️ <b>싸움</b></span>';
  return '';
}
function choose(i) {
  const c = SCENES[run.sc].c[i];
  if (c.ck) return checkUI(i, c);
  after(G.resolve(run, i));
}
// 결과 글을 보여 주고 다음으로
function after({ text, gains }, head = '') {
  saveRun(); party();
  if (!text && !gains.length) return play();
  if (gains.length) sfx.coin();
  panel(`${head}${text ? `<p class="story">${text}</p>` : ''}${gainsHtml(gains)}<button class="btn primary block" data-a="go">${run.fight ? '⚔️ <b>싸움 시작!</b>' : '계속'}</button>`, { go: play });
}

// ───────── 판정 ─────────
function checkUI(i, c) {
  const ck = c.ck, bn = G.bonusOf(run, ck);
  panel(`<p class="story small">${c.t}</p><div class="chk"><b>${STATS[ck.s]} 판정</b><span class="dc">목표 ${ck.dc} 이상</span>${bn ? `<span class="bn">${ck.b[0] === 'kind' ? '쌓아 온 다정함' : ck.b[0] === 'clues' ? G.taleOf(run).cn : '알아낸 단서'} <b>+${bn}</b></span>` : ''}</div>
    <p class="hint">누가 주사위를 굴릴까요?</p><div class="rollers">${run.party.map((id) => { const m = G.checkMod(run, id, ck); return `<button class="roller" data-a="r" data-v="${id}"><canvas data-bust="${id}" data-size="44"></canvas><b>${HEROES[id].name}</b><span><i>🎲</i> ${m >= 0 ? '+' : ''}${m}</span><em>${pct(G.chance(m, ck.dc))}</em></button>`; }).join('')}</div>
    <button class="btn block" data-a="back">다른 방법을 생각한다</button>`, { r: (id) => rollUI(i, c, id), back: play });
  busts($('panel'));
}
async function rollUI(i, c, id) {
  const ck = c.ck, q = G.rollCheck(run, id, ck), H0 = HEROES[id];
  panel(`<div class="chk"><b>${STATS[ck.s]} 판정</b><span class="dc">목표 ${ck.dc} 이상</span></div><canvas id="die"></canvas><div id="res" class="res0"></div>`);
  const seed = Math.random() * 9, t0 = performance.now(), dur = meta.fast ? 600 : 1250, g = gen;
  for (let k = 0; k < 5; k++) beep(300 + k * 60, .03, { type: 'triangle', vol: .12, delay: k * k * .05 * (meta.fast ? .4 : 1) });
  await new Promise((ok) => { const f = (t) => { if (g !== gen) return; const p = Math.max(0, Math.min(1, (t - t0) / dur)), el = $('die'); if (!el) return; paint(el, 190, 160, (z) => drawDie(z, 95 + (1 - p) * -40, 80 - Math.abs(Math.sin(p * 8)) * (1 - p) * 40, 62, q.n, p, seed, p >= 1 ? (q.n === 20 ? 'crit' : q.n === 1 ? 'fumble' : '') : '')); p < 1 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); });
  if (q.ok) (q.n === 20 ? sfx.win : sfx.up)(); else sfx.lose();
  const word = q.n === 20 ? '대성공!' : q.n === 1 ? '대실패…' : q.ok ? '성공!' : '실패…', line = H0.say[q.n === 20 ? 'crit' : q.ok ? 'ok' : 'no'];
  const again = !q.ok && run.star > 0;
  saveRun(); party();
  $('res').innerHTML = `<div class="sum">${q.n} ${q.mod >= 0 ? '+' : '−'} ${Math.abs(q.mod)} = <b>${q.total}</b></div><div class="word ${q.ok ? 'good' : 'bad'}">${word}</div>
    <div class="say"><canvas data-bust="${id}" data-size="38"></canvas><span>${line}</span></div>
    ${again ? `<button class="btn gold block" data-a="again">⭐ <b>별빛 점으로 다시 굴리기</b> <span>(${run.star})</span></button>` : ''}<button class="btn ${again ? '' : 'primary '}block" data-a="ok">${again ? '결과를 받아들인다' : '계속'}</button>`;
  busts($('res'));
  acts = { again: () => { run.star--; saveRun(); party(); rollUI(i, c, id); }, ok: () => after(G.resolve(run, i, q.ok ? 'ok' : 'no')) };
}

// ───────── 가게·레벨 업 ─────────
function shop(S) {
  const row = (i) => { const it = ITEMS[i], own = it.one && run.items[i]; return `<li><span class="em">${it.e}</span><div class="grow"><b>${it.n}</b><span class="sub">${it.t}</span></div><button class="btn small" data-a="buy" data-v="${i}" ${own || run.gold < it.price ? 'disabled' : ''}>${own ? '가지고 있음' : '🪙 ' + it.price}</button></li>`; };
  panel(`${S.t.map((s) => `<p class="story">${s}</p>`).join('')}<ul class="list">${SHOP.map(row).join('')}</ul><button class="btn primary block" data-a="out">가게를 나선다</button>`, {
    buy: (i) => { if (G.buy(run, i)) { sfx.coin(); saveRun(); party(); shop(S); } }, out: () => { run.sc = run.back; play(); } });
}
function levelUp() {
  saveRun(); party(); sfx.win();
  const T = { might: '무거운 문, 힘센 적 앞에서', agi: '날쌔게 피하고 숨을 때', wis: '수수께끼와 마법에', cha: '마음을 움직이는 말에' };
  panel(`<div class="chap">레벨 업!</div><p class="story">모험이 모두를 자라게 했다. 이제 레벨 ${run.lvl + 1}. 체력과 공격이 오르고, 다 함께 갈고닦을 능력을 하나 고른다.</p><div class="choices">${['might', 'agi', 'wis', 'cha'].map((s) => `<button class="choice" data-a="s" data-v="${s}"><span class="ct"><i>${STAT_ICON[s]}</i> <b>${STATS[s]}</b> <em>+1</em></span><span class="tag">${T[s]}</span></button>`).join('')}</div>`, { s: (s) => { G.levelUp(run, s); play(); } });
}

// ───────── 싸움 ─────────
const logs = [];
function log(s) { logs.push(s); while (logs.length > 3) logs.shift(); const el = $('log'); if (el) el.innerHTML = logs.map((l) => `<div>${l}</div>`).join(''); }
const nm = (u) => `<b class="${u.side ? 'f' : 'a'}">${u.name}</b>`;
function battlePanel(inner = '') { panel(`<div id="log" class="log">${logs.map((l) => `<div>${l}</div>`).join('')}</div><div id="cmd">${inner}</div>`); }
async function startBattle() {
  battle = G.newBattle(run); saveRun(); logs.length = 0; party(); battlePanel();
  const h = HEROES[run.party[Math.floor(Math.random() * 3)]];
  log(`<b class="a">${h.name}</b> “<span>${h.say.go}</span>”`); sfx.boom(); shake = .5;
  await sleep(1000);
  turnLoop();
}
async function turnLoop() {
  while (battle && !battle.over) {
    const { u, ev } = G.next(battle);
    await playEv(ev);
    if (battle.over) break;
    if (u && u.side === 0) return command(u);
    await sleep(180);
  }
  await sleep(500); endBattle();
}
async function playEv(ev) {
  for (const v of ev) {
    const u = v.u;
    if (v.k === 'roll') {
      u.actT = 0; roll = { n: v.n, t: now, d: meta.fast ? .22 : .5, seed: Math.random() * 9, ok: v.ok, note: v.n === 20 || v.crit ? '치명타!' : String(v.total) }; if (v.talk) roll.note = String(v.total);
      beep(420, .03, { type: 'triangle', vol: .1 }); await sleep(620); u.actT = now; await sleep(170);
    } else if (v.k === 'dmg') { u.hitT = now; pop(u, '-' + v.n, v.crit ? '#ffd27a' : '#fff', v.crit ? 30 : 22); v.crit || v.n > 14 ? (sfx.boom(), shake = .35) : sfx.hit(); log(`${nm(u)} <span>피해</span> <b>${v.n}</b>`); party(); await sleep(330); }
    else if (v.k === 'miss') { pop(u, '빗나감', '#b3a8d4', 16); noise(.08, { freq: 2400, vol: .08 }); await sleep(260); }
    else if (v.k === 'block') { pop(u, '🛡️ ' + v.n, '#8fc4f0', 18); await sleep(200); }
    else if (v.k === 'heal') { pop(u, '+' + v.n, '#8ff0a8', 22); sfx.up(); log(`${nm(u)} <span>회복</span> <b>${v.n}</b>`); party(); await sleep(300); }
    else if (v.k === 'up') { pop(u, v.e, '#fff', 24); sfx.pop(); await sleep(200); }
    else if (v.k === 'down') { u.downT = now; pop(u, u.side ? '💨' : '💫', '#fff', 26); await sleep(350); }
    else if (v.k === 'stun') { log(`${nm(u)} <span>어질어질해서 쉰다</span>`); pop(u, '💫', '#fff', 24); await sleep(500); }
    else if (v.k === 'act') { log(`${nm(u)} <span>${v.t}</span>`); if (v.big) { shake = .7; sfx.boom(); } await sleep(420); }
    else if (v.k === 'charge') { log(`${nm(u)} <span>힘을 모으고 있다! 방어하거나 기절시키자</span>`); sfx.hurt(); await sleep(900); }
    else if (v.k === 'say') { log(`${nm(u)} <span>${v.t}</span>`); await sleep(400); }
    else if (v.k === 'talk') { log(`${nm(u)} <span>${v.ok ? '말이 통했다' : '말이 통하지 않는다'}</span> <b>${v.n}/${v.need}</b>`); pop(u, v.ok ? '💗' : '💦', '#fff', 26); await sleep(600); }
    roll = v.k === 'roll' ? roll : null;
  }
  roll = null; party();
}
function command(u) {
  const Hh = HEROES[u.key], F = battle.F, go = async (a) => { pickFoe = null; $('cmd').innerHTML = ''; acts = {}; const ev = G.act(battle, a); await playEv(ev); turnLoop(); };
  const foes = () => battle.foes.filter((f) => f.hp > 0);
  const at = (a, to) => {
    const list = to === 'foe' ? foes() : battle.allies.filter((q) => q.hp > 0 || a.heal);
    if (list.length === 1) return go({ ...a, to: list[0] });
    if (to === 'foe') pickFoe = (f) => go({ ...a, to: f });
    $('cmd').innerHTML = `<p class="hint">${to === 'foe' ? '누구를 노릴까요?' : '누구에게 쓸까요?'}</p><div class="cmds">${list.map((f, i) => `<button class="btn" data-a="t" data-v="${i}"><b>${f.name}</b> <small>${f.hp}/${f.max}</small></button>`).join('')}<button class="btn" data-a="no">뒤로</button></div>`;
    acts = { t: (i) => go({ ...a, to: list[+i] }), no: () => command(u) };
  };
  pickFoe = foes().length > 1 ? (f) => go({ t: 'atk', to: f }) : null;
  const sk = Hh.sk.map((s, i) => `<button class="btn sk" data-a="sk" data-v="${i}" ${u.cd[i] ? 'disabled' : ''}><b>${s.n}</b><small>${u.cd[i] ? u.cd[i] + '턴 뒤' : s.t}</small></button>`).join('');
  const talk = F.talk ? `<button class="btn" data-a="talk"><i>💬</i> <b>말 걸기</b> <small>${pct(G.chance(G.talkMod(battle, u), F.talk.dc))}</small> <small>${battle.talk}/${F.talk.need}</small></button>` : '';
  const it = ['potion', 'bomb'].filter((i) => run.items[i] > 0).map((i) => `<button class="btn" data-a="it" data-v="${i}"><i>${ITEMS[i].e}</i> <b>${ITEMS[i].n}</b> <small>×${run.items[i]}</small></button>`).join('');
  $('cmd').innerHTML = `<p class="hint turn"><b>${u.name}</b> <span>차례</span></p><div class="cmds"><button class="btn primary" data-a="atk">🎲 <b>공격</b></button>${sk}<button class="btn" data-a="gd"><i>🛡️</i> <b>방어</b> <small>피해 절반</small></button>${talk}${it}</div>`;
  acts = { atk: () => at({ t: 'atk' }, 'foe'), gd: () => go({ t: 'guard' }), talk: () => go({ t: 'talk' }),
    sk: (i) => { const s = Hh.sk[i], a = { t: 'sk', i: +i, heal: !!s.heal }; s.to === 'foe' || s.to === 'ally' ? at(a, s.to) : go(a); },
    it: (i) => (i === 'potion' ? at({ t: 'item', i, heal: 1 }, 'ally') : go({ t: 'item', i })) };
}
function endBattle() {
  const over = battle.over, res = G.finish(run, battle);
  saveRun(); party();
  if (over === 'lose') {
    sfx.lose();
    panel(`<div class="say"><canvas data-bust="ari" data-size="52"></canvas><span>"어머, 벌써 끝이니? 이야기꾼의 권한으로 시간을 되돌려 줄게. 이번엔 조금만 봐주마."</span></div><button class="btn primary block" data-a="go">다시 도전</button>`, { go: play });
    busts($('panel')); return;
  }
  sfx.win(); battle = null; who = [];
  after(res, `<div class="chap">${over === 'peace' ? '마음이 통했다!' : '싸움에서 이겼다!'}</div>`);
}

// ───────── 결말 ─────────
function ending(id) {
  const E = ENDINGS[id], S = SCENES[id], first = !meta.ends[id];
  meta.ends[id] = (meta.ends[id] || 0) + 1; if (!run.done) { meta.runs++; run.done = 1; }
  saveMeta(); const n = Object.keys(meta.ends).length, E6 = G.taleOf(run).ends; save(BEST, n);
  const st = { r: run.rolls, c: run.crits }; localStorage.removeItem(RUN); party(); sfx.win();
  panel(`<div class="chap">결말</div><h2 class="endt"><span>${E.e}</span> <span>${E.n}</span></h2>${S.t.map((s) => `<p class="story">${s}</p>`).join('')}
    ${first ? '<p class="gain">새로운 결말을 찾았어요!</p>' : ''}<div class="stats"><div><b>${E6.filter((k) => meta.ends[k]).length}/${E6.length}</b><span>찾은 결말</span></div><div><b>${st.r}</b><span>굴린 주사위</span></div><div><b>${st.c}</b><span>나온 20</span></div></div>
    <button class="btn primary block" data-a="home">책을 덮는다</button><button class="btn block" data-syasi-share data-record="${window.Syasi ? Syasi.t('결말 ' + n + '개', n + ' endings', '結末' + n + '個', n + '个结局') : n}">📤 결과 공유</button>`, { home: title });
}

// ───────── 메뉴·처음 화면 ─────────
const toggles = () => `<button class="btn block" data-act="fast">${meta.fast ? '⏩ 빠른 연출 켜짐' : '⏩ 빠른 연출 꺼짐'}</button><button class="btn block" data-act="mute">${isMuted() ? '🔇 효과음 꺼짐' : '🔊 효과음 켜짐'}</button>`;
const flip = (again) => ({ fast: () => { meta.fast = !meta.fast; saveMeta(); again(); }, mute: () => { setMuted(!isMuted()); again(); } });
const closeMenu = () => { hide(); pauseButton(mode === 'play', menu); };
function menu() {
  const own = Object.entries(run.items).filter(([, n]) => n > 0);
  show(`<div class="head"><h2>모험 수첩</h2><button class="x" data-act="x" aria-label="닫기">✕</button></div>
    <div class="sheet">${run.party.map((id) => { const h = HEROES[id]; return `<div class="card"><canvas data-bust="${id}" data-size="48"></canvas><div class="grow"><b>${h.name}</b> <small>${h.job}</small><div class="sts">${['might', 'agi', 'wis', 'cha'].map((s) => `<span><i>${STAT_ICON[s]}</i> <span>${STATS[s]}</span> ${G.stat(run, id, s)}</span>`).join('')}</div>${h.sk.map((s) => `<div class="skl"><b>${s.n}</b> <span>${s.t}</span></div>`).join('')}</div>${!battle && run.items.potion > 0 && run.hp[id] < G.maxHp(run, id) ? `<button class="btn small" data-act="heal" data-id="${id}">🧪</button>` : ''}</div>`; }).join('')}</div>
    <div class="inv">${own.map(([i, n]) => `<span title="${ITEMS[i].t}"><i>${ITEMS[i].e}</i> <b>${ITEMS[i].n}</b> ×${n}</span>`).join('') || '<span>가방이 비었어요</span>'}</div>
    ${G.clues(run).length ? `<div class="clues"><b>${G.taleOf(run).cn}</b>${G.clues(run).map(([, c]) => `<div>${c[0]}</div>`).join('')}</div>` : ''}
    <div class="btns col"><button class="btn primary block" data-act="x">이야기로 돌아가기</button>${toggles()}<button class="btn block" data-act="help">하는 방법</button><button class="btn block" data-act="home">저장하고 처음 화면으로</button></div>`);
  busts($('screenBox'));
  bind({ x: closeMenu, heal: (b) => { G.usePotion(run, b.dataset.id); sfx.up(); saveRun(); party(); menu(); }, help: () => help(menu), home: title, ...flip(menu) });
}
function help(back) {
  show(`<div class="head"><h2>하는 방법</h2></div><div class="help"><h3>이야기</h3><p>아리가 들려주는 이야기 속에서 할 일을 골라요. 고른 행동과 주사위에 따라 이야기와 결말이 달라져요. 이야기는 세 편이고, 편마다 결말이 6개씩 있어요.</p>
    <h3>판정</h3><p>이십면체 주사위에 능력을 더해 목표 숫자 이상이면 성공이에요. 20은 언제나 성공, 1은 언제나 실패예요. 실패해도 이야기는 계속되고, 별빛 점을 쓰면 다시 굴릴 수 있어요.</p>
    <h3>싸움</h3><p>빠른 순서대로 움직여요. 적이 힘을 모으면 다음에 큰 공격이 오니 방어하거나 기절시키세요. 어떤 적은 싸우는 대신 말을 걸어 마음을 풀 수도 있어요.</p>
    <h3>저장</h3><p>장면마다 저절로 저장돼요. 져도 그 싸움부터 다시 할 수 있어요.</p></div><button class="btn primary block" data-act="ok">알겠어요</button>`);
  bind({ ok: back });
}
function title() {
  gen++; mode = 'title'; battle = null; roll = null; pickFoe = null; scene = 'cafe'; who = []; hide(); pauseButton(false);
  run = load(RUN, null); if (run && (!SCENES[run.sc] || run.done)) run = null; party(); document.body.classList.add('title-on');
  const n = Object.keys(meta.ends).length;
  panel(`<div class="title"><div class="series">케모미미</div><h1>주사위 <em>왕국</em></h1><p class="lead">비 오는 저녁, 아리가 이야기책을 펼쳤어요. 동료를 고르고 주사위를 굴려 나만의 모험을 만들어 보세요.</p></div>
    <div class="btns col">${run ? '<button class="btn primary block" data-a="cont">이어 하기</button>' : ''}<button class="btn ${run ? '' : 'primary '}block" data-a="new">새 모험</button><button class="btn block" data-a="ends">📖 <b>결말 모음</b> <span>${n}/${Object.keys(ENDINGS).length}</span></button><button class="btn block" data-a="help">하는 방법</button></div>`,
    { cont: play, new: () => { if (run && !confirm('하던 모험이 사라져요. 새로 시작할까요?')) return; pickTale(); }, ends: endings, help: () => help(hide) });
}
function endings() {
  show(`<div class="head"><h2>결말 모음</h2><button class="x" data-act="x" aria-label="닫기">✕</button></div>${Object.values(TALES).map((T) => `<h3 class="tale-h"><span>${T.e}</span> <span>${T.n}</span> <small>${T.ends.filter((k) => meta.ends[k]).length}/${T.ends.length}</small></h3><ul class="list">${T.ends.map((id) => [id, ENDINGS[id]]).map(([id, E]) => `<li><span class="em">${meta.ends[id] ? E.e : '❔'}</span><div class="grow"><b>${meta.ends[id] ? E.n : '아직 못 찾은 결말'}</b><span class="sub">${E.h}</span></div></li>`).join('')}</ul>`).join('')}`);
  bind({ x: hide });
}
let tale = 'bell';
function pickTale() {
  panel(`<div class="chap">이야기 고르기</div><p class="hint">오늘 밤은 어떤 이야기를 들을까요?</p><div class="choices">${Object.entries(TALES).map(([id, T]) => `<button class="choice tale" data-a="t" data-v="${id}"><span class="em">${T.e}</span><span class="ct"><b>${T.n}</b><small>${T.d}</small></span><span class="tag">${T.ends.filter((k) => meta.ends[k]).length}/${T.ends.length}</span></button>`).join('')}</div><button class="btn block" data-a="back">뒤로</button>`,
    { t: (id) => { tale = id; pickTeam(); }, back: title });
}
function pickTeam() {
  const ready = team.length === 3;
  panel(`<div class="chap">모험가 고르기</div><p class="hint">함께 떠날 친구 세 명을 골라요.</p><div class="heroes">${HERO_IDS.map((id) => { const h = HEROES[id], k = team.indexOf(id); return `<button class="hero" aria-pressed="${k >= 0}" data-a="h" data-v="${id}"><canvas data-bust="${id}" data-size="52"></canvas><b>${h.name}</b><small>${h.job}</small><span class="mini">${['might', 'agi', 'wis', 'cha'].map((s) => `<i>${STAT_ICON[s]}${h.st[s]}</i>`).join('')}</span></button>`; }).join('')}</div>
    <div class="hinfo" id="hinfo">${info(team[team.length - 1])}</div><button class="btn primary block" data-a="go" ${ready ? '' : 'disabled'}>모험을 떠난다</button><button class="btn block" data-a="back">뒤로</button>`, {
    h: (id) => { const k = team.indexOf(id), y = $('panel').scrollTop; if (k >= 0) team.splice(k, 1); else { if (team.length >= 3) team.shift(); team.push(id); } pickTeam(); $('hinfo').innerHTML = info(id); $('panel').scrollTop = y; },
    go: () => { run = G.newRun(team, tale); saveRun(); play(); }, back: pickTale });
  busts($('panel'));
}
const info = (id) => (id ? `<p>${HEROES[id].desc}</p>${HEROES[id].sk.map((s) => `<div class="skl"><b>${s.n}</b> <span>${s.t}</span></div>`).join('')}` : '');

window.syasiShareRecord = () => { const n = Object.keys(meta.ends).length; return n ? { record: Syasi.t('결말 ' + n + '개', n + ' endings', '結末' + n + '個', n + '个结局') } : {}; };
loop((dt, t) => { shake = Math.max(0, shake - dt * 1.6); draw(t); });
title();
