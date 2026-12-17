// 케모미미 카드 모험: 화면과 입력, 저장
import { HEROES, CARDS, ENEMIES, ACTS, ROWS, RELICS, STATUS, POWERS, NODE } from './data.js';
import * as G from './game.js';
import { drawMonster } from './draw.js';
import { drawChibi, PALETTES } from '../../../assets/kemo/char.js';
import { show, hide, bind, paint, load, save, C as COL } from '../../../assets/kemo/ui.js';
import { sfx, beep, noise } from '../../../assets/kemo/sound.js';

const META_KEY = 'kemo_card_save_v1', RUN_KEY = 'kemo_card_run_v1', BEST_KEY = 'kemo_card_best';
const $ = (id) => document.getElementById(id);
const app = { view: 'title', run: null, C: null, sel: -1, busy: false, meta: Object.assign({ best: 0, wins: 0, runs: 0, heroWins: {} }, load(META_KEY, {})) };
window.__kc = app;

function saveMeta() { save(META_KEY, app.meta); save(BEST_KEY, { f: app.meta.best, w: app.meta.wins }); }
function saveRun() { if (app.run) save(RUN_KEY, app.run); else localStorage.removeItem(RUN_KEY); }
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

// ───────────── 공용 조각 ─────────────
const TYPE_NAME = { atk: '공격', skl: '기술', pow: '능력' };
function cardArt(D) {
  const ops = D.fx.map((f) => f[0]);
  if (D.t === 'pow') return '🌟';
  if (D.t === 'atk') return ops.includes('dmgAll') ? '🌀' : ops.includes('dmgRand') ? '🌠' : (D.fx[0][2] || 1) > 1 ? '⚡' : '⚔️';
  if (ops.includes('apply') && D.fx.some((f) => f[1] === 'poison')) return '🧪';
  if (ops.includes('applyAll')) return D.fx.some((f) => f[1] === 'poison') ? '☁️' : '📣';
  if (ops.includes('heal')) return '💗';
  if (ops.includes('block') || ops.includes('blockStr')) return '🛡️';
  if (ops.includes('energy')) return '⚡';
  if (ops.includes('draw')) return '💡';
  return '✨';
}
function cardHTML(c, opts = {}) {
  const D = G.cardDef(c);
  const C = opts.C;
  const cost = D.cost;
  const tgt = C && app.sel >= 0 ? null : null;
  return `<div class="card t-${D.t} ${c.up ? 'up' : ''} ${opts.cls || ''}" ${opts.attr || ''}>
    <div class="cost ${C && cost > C.energy ? 'no' : ''}">${cost}</div>
    ${D.rar >= 2 ? `<div class="rar">${'★'.repeat(D.rar - 1)}</div>` : ''}
    <div class="cn">${esc(D.name)}</div><div class="art">${cardArt(D)}</div>
    <div class="tx">${esc(G.cardText(c, C, tgt))}</div><div class="ty">${TYPE_NAME[D.t]}</div></div>`;
}
function stsHTML(who) {
  const out = [];
  for (const k in who.st) if (who.st[k]) out.push(`<span title="${STATUS[k].name}: ${STATUS[k].desc.replace('n', who.st[k])}">${STATUS[k].icon}${who.st[k]}</span>`);
  if (who.pw) for (const k in who.pw) out.push(`<span title="${POWERS[k].name}: ${POWERS[k].desc.replace('n', who.pw[k])}">${POWERS[k].icon}${who.pw[k]}</span>`);
  return out.join('');
}
function topHTML() {
  const r = app.run, H = HEROES[r.hero];
  return `<b>${H.name}</b><span class="hp">❤️ ${app.C ? app.C.p.hp : r.hp}/${r.maxHp}</span><span class="gold">🪙 ${r.gold}</span><span>🗻 ${Math.max(1, r.floor)}층</span>
    <span class="relics" data-top="relics">${r.relics.map((k) => RELICS[k].icon).join('')}</span><span class="sp"></span><button data-top="deck">🃏 ${r.deck.length}</button>`;
}
function bindTop() {
  $('top').onclick = (e) => {
    const b = e.target.closest('[data-top]'); if (!b) return;
    if (b.dataset.top === 'deck') deckModal(app.run.deck, '내 덱');
    else relicModal();
  };
}
function relicModal() {
  const back = app.view;
  show(`<div class="head"><h2>부적</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    ${app.run.relics.map((k) => `<div class="rw"><div class="ic">${RELICS[k].icon}</div><div class="grow"><b>${RELICS[k].name}</b><div class="muted" style="font-size:13px">${RELICS[k].desc}</div></div></div>`).join('')}`, 'narrow');
  bind({ back: () => { hide(); app.view = back; } });
}
function deckModal(cards, title, onPick, note) {
  const list = cards.map((c, i) => ({ c, i })).sort((a, b) => (G.cardDef(a.c).t + a.c.id).localeCompare(G.cardDef(b.c).t + b.c.id));
  show(`<div class="head"><h2>${title} <span class="muted" style="font-size:14px">${cards.length}장</span></h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    ${note ? `<p class="muted" style="margin:0 0 4px;font-size:13px">${note}</p>` : ''}
    <div class="cardGrid">${list.map(({ c, i }) => cardHTML(c, { cls: `static ${onPick ? 'pick' : ''}`, attr: `data-act="pick" data-i="${i}"` })).join('')}</div>`, 'wide');
  bind({ back: () => { hide(); if (onPick) onPick(-1); }, pick: (b) => { if (onPick) onPick(+b.dataset.i); } });
}

// ───────────── 제목, 주인공 ─────────────
function titleScreen() {
  app.view = 'title'; app.C = null;
  $('app').innerHTML = '';
  const m = app.meta, saved = load(RUN_KEY, null);
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">케모미미</div>
    <h1>카드 <em>모험</em></h1>
    <p class="lead">카드로 싸우며 숲과 성과 하늘을 지나는 덱 빌딩 모험. 3막 ${G.TOTAL_FLOORS}층 끝의 보스를 쓰러뜨려 보세요. 쓰러지면 처음부터!</p>
    <div class="stats"><div><b>${m.best}층</b><span>최고 도달</span></div><div><b class="gold">${m.wins}</b><span>클리어</span></div><div><b>${m.runs}</b><span>모험 횟수</span></div></div>
    <div class="btns col">${saved ? `<button class="btn primary block" data-act="cont">이어하기 (${HEROES[saved.hero].name} · ${saved.floor}층)</button>` : ''}
    <button class="btn ${saved ? '' : 'primary'} block" data-act="new">새 모험</button><button class="btn block" data-act="help">하는 방법</button></div>
  </div>`, 'narrow');
  paint($('pv'), 260, 110, (x) => { drawChibi(x, PALETTES.cat, 70, 104, 90, { t: 0.4, arms: 'up', happy: true }); drawMonster(x, ENEMIES.jelly, 190, 100, 70, 0.3); });
  bind({
    cont: () => { app.run = saved; afterLoad(); },
    new: () => { if (saved && !confirm('지금 하던 모험은 사라져요. 새로 시작할까요?')) return; heroScreen(); },
    help: () => helpScreen(titleScreen)
  });
}
function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>전투</h3>
      <ul><li>턴마다 에너지 3, 카드 5장. 카드를 <b>한 번 눌러 고르고</b>, 공격 카드는 <b>적을 눌러</b> 써요. 고른 카드를 한 번 더 눌러도 써져요.</li>
      <li>적 머리 위 표시는 다음 행동이에요. 🗡️는 공격(숫자는 피해), 🛡️는 방어.</li>
      <li>방어는 내 턴이 시작되면 사라져요. 턴 끝 버튼을 누르면 적이 움직여요.</li>
      <li>상태: 💪힘(피해+), 🍃민첩(방어+), 🥀약화(피해-25%), 💔취약(받는 피해+50%), ☠️독(턴마다 피해), 🌵가시(때리면 반사)</li></ul>
      <h3>모험</h3>
      <ul><li>지도에서 다음 칸을 골라요. ⚔️전투 👹강한 적 ❔이벤트 🛒상점 🔥쉼터 🎁보물 👑보스</li>
      <li>이기면 카드 3장 중 하나를 덱에 넣을 수 있어요. 안 받아도 돼요. 덱이 가벼우면 좋은 카드가 자주 나와요.</li>
      <li>쉼터에서는 체력을 회복하거나 카드를 강화(+)해요. 상점에선 카드를 없앨 수도 있어요.</li>
      <li>칸을 지날 때마다 저장돼요. 체력이 0이 되면 모험이 끝나요.</li></ul>
      ${matchMedia('(pointer: fine)').matches ? '<h3>키보드</h3><p>1~9 카드 고르기, 고른 뒤 같은 숫자로 쓰기, E 턴 끝, Esc 취소</p>' : ''}
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}
function heroScreen() {
  show(`<div class="head"><h2>누구랑 갈까요?</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <ul class="list">${HEROES.map((H, i) => `<li><canvas class="hc" data-i="${i}"></canvas><div class="grow"><b>${H.name} <span class="muted" style="font-size:12px">체력 ${H.hp}</span></b><span class="sub">${H.desc}</span><span class="sub">${RELICS[H.relic].icon} ${RELICS[H.relic].name}: ${RELICS[H.relic].desc}</span>${app.meta.heroWins[H.id] ? `<span class="sub gold">클리어 ${app.meta.heroWins[H.id]}번</span>` : ''}</div><button class="btn small primary" data-act="go" data-i="${i}">출발</button></li>`).join('')}</ul>`, 'narrow');
  document.querySelectorAll('canvas.hc').forEach((c) => paint(c, 56, 64, (x) => drawChibi(x, PALETTES[HEROES[+c.dataset.i].pal], 28, 62, 58, { t: 0.3 })));
  bind({ back: titleScreen, go: (b) => startRun(+b.dataset.i) });
}
function startRun(h) {
  app.run = G.newRun(h, (Date.now() ^ (Math.random() * 1e9)) >>> 0);
  app.meta.runs++; saveMeta(); saveRun();
  mapView();
}
function afterLoad() {
  const r = app.run;
  const p = r.pending;
  if (p) {
    if (p.ids) return startCombat(p.t, p.ids);
    if (p.t === 'rest') return restModal();
    if (p.t === 'shop') return shopModal(G.shopStock(r));
    if (p.t === 'chest') return chestModal();
    if (p.t === 'event') return eventModal(G.pickEvent(r));
  }
  mapView();
}

// ───────────── 지도 ─────────────
function mapView() {
  hide(); app.view = 'map'; app.C = null;
  const r = app.run, A = ACTS[r.act];
  r.pending = null; saveRun();
  const rowH = 86, H = (ROWS + 1) * rowH + 70;
  const ys = (row) => H - 50 - row * rowH;
  const can = G.choices(r).map(([a, b]) => a + ':' + b);
  let lines = '', nodes = '';
  for (let row = 0; row < ROWS; row++) r.map[row].forEach((nd, ci) => {
    const x = nd.x * 100, y = ys(row);
    const tgts = row === ROWS - 1 ? [[50, ys(ROWS)]] : nd.next.map((j) => [r.map[row + 1][j].x * 100, ys(row + 1)]);
    for (const [x2, y2] of tgts) {
      const on = (row < r.row && r.row >= 0) ? 0.25 : 0.55;
      lines += `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="#7a6aa8" stroke-opacity="${on}" stroke-width="2.5" stroke-dasharray="6 6" vector-effect="non-scaling-stroke"/>`;
    }
    const key = row + ':' + ci, done = row < r.row || (row === r.row && ci === r.col);
    const cls = (row === r.row && ci === r.col) ? 'here' : can.includes(key) ? 'can' : done ? 'done' : '';
    nodes += `<button class="node ${cls}" style="left:${x}%;top:${y}px" data-r="${row}" data-c="${ci}" ${can.includes(key) ? '' : 'disabled'} title="${NODE[nd.t].name}">${NODE[nd.t].icon}</button>`;
  });
  const bossCan = can.includes(ROWS + ':0');
  nodes += `<button class="node boss ${bossCan ? 'can' : ''}" style="left:50%;top:${ys(ROWS)}px" data-r="${ROWS}" data-c="0" ${bossCan ? '' : 'disabled'} title="보스: ${ENEMIES[A.boss[0]].name}">${NODE.boss.icon}</button>`;
  $('app').innerHTML = `<div id="top">${topHTML()}</div><div id="mapWrap"><div class="actTitle">${r.act + 1}막 · ${A.name}</div><div id="map" style="height:${H}px"><svg viewBox="0 0 100 ${H}" preserveAspectRatio="none">${lines}</svg>${nodes}</div></div>`;
  $('app').style.background = `linear-gradient(${A.bg[0]}, ${A.bg[1]})`;
  bindTop();
  $('map').onclick = (e) => { const b = e.target.closest('.node'); if (!b || b.disabled) return; sfx.click(); go(+b.dataset.r, +b.dataset.c); };
  // 지금 칸이 보이게
  const wrap = $('mapWrap'), y = ys(Math.max(0, r.row + 1));
  wrap.scrollTop = Math.max(0, y - wrap.clientHeight * 0.6);
}
function go(row, col) {
  const r = app.run, t = G.enter(r, row, col);
  if (r.floor > app.meta.best) { app.meta.best = r.floor; saveMeta(); }
  if (t === 'fight' || t === 'elite' || t === 'boss') startCombat(t, G.pickEnemies(r, t));
  else r.pending = { t };
  if (t === 'rest') restModal();
  else if (t === 'shop') shopModal(G.shopStock(r));
  else if (t === 'chest') chestModal();
  else if (t === 'event') eventModal(G.pickEvent(r));
  saveRun();
}

// ───────────── 전투 화면 ─────────────
function startCombat(t, ids) {
  const r = app.run;
  r.pending = { t, ids }; saveRun();
  app.C = G.newCombat(r, ids, t); app.C.log = [];
  app.view = 'combat'; app.sel = -1; app.busy = false; app.kind = t;
  hide();
  const A = ACTS[r.act];
  $('app').style.background = `linear-gradient(${A.bg[0]}, ${A.bg[1]})`;
  $('app').innerHTML = `<div id="top"></div><div id="battle"><div id="foes"></div>
    <div id="me"><div id="energy"></div><canvas id="heroCv"></canvas><div class="info"><div class="barWrap"><span class="blkTag" id="pBlk" hidden></span><div class="bar" id="pBar"><i></i><b></b></div></div><div class="sts" id="pSts" style="justify-content:flex-start"></div></div><button id="endBtn">턴 끝</button></div>
    <div id="hand"><div class="piles"><button id="drawPile">뽑을 카드 0</button><button id="discPile">버린 카드 0</button></div></div></div>`;
  $('endBtn').onclick = () => endTurn();
  $('drawPile').onclick = () => { const C = app.C; deckModal(C.draw.slice().sort(() => 0), '뽑을 카드', null, '순서는 섞여 있어요.'); };
  $('discPile').onclick = () => deckModal(app.C.disc, '버린 카드');
  $('foes').onclick = (e) => { const f = e.target.closest('.foe'); if (f) targetFoe(+f.dataset.i); };
  $('hand').onclick = (e) => { const c = e.target.closest('.card'); if (c) tapCard(+c.dataset.i); else if (app.sel >= 0) { app.sel = -1; renderCombat(); } };
  buildFoes();
  renderCombat();
  banner(t === 'boss' ? `보스 · ${ENEMIES[ids[0]].name}` : t === 'elite' ? '강한 적!' : `${G.alive(app.C).map((e) => e.name).join(', ')}`);
  if (t === 'boss') sfx.boom(); else beep(300, 0.15, { type: 'square', to: 500, vol: 0.06 });
}
function buildFoes() {
  const C = app.C;
  $('foes').innerHTML = C.en.map((e, i) => `<div class="foe ${e.E.big ? 'big' : ''} ${e.hp <= 0 ? 'dead' : ''}" data-i="${i}"><div class="intent"></div><canvas></canvas><div class="nm">${e.name}</div><div class="barWrap"><span class="blkTag" hidden></span><div class="bar"><i></i><b></b></div></div><div class="sts"></div></div>`).join('');
  app.foeN = C.en.length;
  sizeFoes();
}
function sizeFoes() {
  document.querySelectorAll('.foe').forEach((el) => {
    const e = app.C.en[+el.dataset.i], cv = el.querySelector('canvas');
    const w = Math.round(el.clientWidth - 4), h = Math.round(Math.min(w * 0.95, ($('foes').clientHeight || 200) - 80));
    el.dataset.w = w; el.dataset.h = Math.max(60, h);
    const d = Math.min(2, devicePixelRatio || 1);
    cv.width = w * d; cv.height = el.dataset.h * d; cv.style.width = w + 'px'; cv.style.height = el.dataset.h + 'px';
  });
  const hc = $('heroCv'); if (hc) { const d = Math.min(2, devicePixelRatio || 1); hc.width = 64 * d; hc.height = 70 * d; hc.style.width = '64px'; hc.style.height = '70px'; }
}
window.addEventListener('resize', () => { if (app.view === 'combat') { sizeFoes(); renderCombat(); } });

function renderCombat() {
  const C = app.C, r = app.run;
  if (!C) return;
  if (C.en.length !== app.foeN) buildFoes();
  $('top').innerHTML = topHTML(); bindTop();
  const selC = app.sel >= 0 ? C.hand[app.sel] : null, wantT = selC && G.needsTarget(selC);
  document.querySelectorAll('.foe').forEach((el) => {
    const e = C.en[+el.dataset.i];
    el.classList.toggle('dead', e.hp <= 0);
    el.classList.toggle('tgt', !!wantT && e.hp > 0);
    el.querySelector('.bar i').style.width = (e.hp / e.maxHp * 100) + '%';
    el.querySelector('.bar b').textContent = `${e.hp}/${e.maxHp}`;
    el.querySelector('.bar').classList.toggle('blk', e.block > 0);
    const bt = el.querySelector('.blkTag'); bt.hidden = !e.block; bt.textContent = '🛡' + e.block;
    el.querySelector('.sts').innerHTML = stsHTML(e);
    el.querySelector('.intent').innerHTML = e.hp > 0 ? G.intentInfo(C, e).map((x) => x.k === 'atk' ? `<span class="a">🗡️${x.n}${x.x > 1 ? '×' + x.x : ''}</span>` : x.k === 'def' ? `<span class="d">🛡️</span>` : x.k === 'buff' ? '<span>💪</span>' : x.k === 'debuff' ? '<span>🌀</span>' : x.k === 'heal' ? '<span>💗</span>' : '<span>✨</span>').join('') : '';
  });
  const p = C.p;
  $('pBar').querySelector('i').style.width = (p.hp / p.maxHp * 100) + '%';
  $('pBar').querySelector('b').textContent = `${p.hp}/${p.maxHp}`;
  $('pBar').classList.toggle('blk', p.block > 0);
  $('pBlk').hidden = !p.block; $('pBlk').textContent = '🛡' + p.block;
  $('pSts').innerHTML = stsHTML(p);
  $('energy').textContent = `${C.energy}/${C.maxEnergy}`; $('energy').classList.toggle('zero', C.energy === 0);
  $('endBtn').disabled = app.busy || C.over;
  $('drawPile').textContent = `뽑을 카드 ${C.draw.length}`; $('discPile').textContent = `버린 카드 ${C.disc.length}`;
  layoutHand();
}
function layoutHand() {
  const C = app.C, hand = $('hand');
  hand.querySelectorAll('.card').forEach((c) => c.remove());
  const W = hand.clientWidth, n = C.hand.length;
  if (!n) return;
  const tmp = document.createElement('div'); tmp.innerHTML = cardHTML(C.hand[0], { C }); hand.appendChild(tmp.firstElementChild);
  const cw = hand.querySelector('.card').offsetWidth, ch = hand.querySelector('.card').offsetHeight;
  hand.querySelector('.card').remove();
  const avail = Math.min(W - 34, n * (cw + 6));
  const step = n > 1 ? Math.min(cw + 6, (avail - cw) / (n - 1)) : 0;
  const start = (W - (step * (n - 1) + cw)) / 2;
  let html = '';
  C.hand.forEach((c, i) => {
    const sel = i === app.sel, mid = (n - 1) / 2, rot = (i - mid) * (n > 5 ? 2.5 : 3.5), lift = Math.abs(i - mid) * Math.abs(i - mid) * 1.5;
    const top = hand.clientHeight - ch - 30 + lift - (sel ? 34 : 0);
    const ok = G.canPlay(C, i);
    html += cardHTML(c, { C, cls: `${sel ? 'sel' : ''} ${ok ? '' : 'off'}`, attr: `data-i="${i}" style="left:${start + i * step}px;top:${top}px;z-index:${i + 1};transform:rotate(${sel ? 0 : rot}deg) scale(${sel ? 1.12 : 1})"` });
  });
  hand.insertAdjacentHTML('beforeend', html);
}

function tapCard(i) {
  const C = app.C;
  if (app.busy || C.over) return;
  if (app.sel === i) {
    // 두 번째 누름: 대상이 하나면 바로 사용
    const al = G.alive(C);
    if (!G.needsTarget(C.hand[i]) || al.length === 1) return doPlay(i, C.en.indexOf(al[0]));
    app.sel = -1; renderCombat(); return;
  }
  if (!G.canPlay(C, i)) { toastMsg('에너지가 부족해요'); beep(200, 0.08, { vol: 0.05 }); return; }
  app.sel = i; sfx.click(); renderCombat();
  if (!G.needsTarget(C.hand[i]) || G.alive(C).length === 1) { /* 한 번 더 누르면 사용 */ }
}
function targetFoe(fi) {
  const C = app.C;
  if (app.sel < 0 || app.busy) return;
  if (!G.needsTarget(C.hand[app.sel])) return doPlay(app.sel, fi);
  if (C.en[fi].hp <= 0) return;
  doPlay(app.sel, fi);
}
function doPlay(hi, ti) {
  const C = app.C;
  C.log = [];
  const D = G.cardDef(C.hand[hi]);
  if (!G.play(C, hi, ti)) return;
  app.sel = -1;
  if (D.t === 'atk') beep(220, 0.08, { type: 'square', to: 120, vol: 0.08 }); else if (D.t === 'pow') sfx.up(); else beep(520, 0.08, { type: 'triangle', vol: 0.06 });
  showLog(C.log, 0);
  renderCombat();
  checkEnd();
}
function endTurn() {
  const C = app.C;
  if (app.busy || C.over) return;
  app.busy = true; app.sel = -1;
  C.log = [];
  G.endTurn(C);
  const log = C.log.slice();
  renderHandless();
  // 적 행동을 차례로 보여 줌
  let delay = 250;
  const acts = [];
  let cur = null;
  for (const L of log) { if (L.type === 'act') { cur = [L]; acts.push(cur); } else if (L.type === 'turn') { acts.push([L]); cur = null; } else if (cur) cur.push(L); else acts.push([L]); }
  acts.forEach((grp, gi) => setTimeout(() => { showLog(grp, 0); if (gi === acts.length - 1) { app.busy = false; renderCombat(); checkEnd(); } }, delay + gi * 420));
  if (!acts.length) { app.busy = false; renderCombat(); checkEnd(); }
}
function renderHandless() { const C = app.C; const h = C.hand; C.hand = []; renderCombat(); C.hand = h; }

function foeEl(i) { return document.querySelector(`.foe[data-i="${i}"]`); }
function showLog(log, base) {
  for (const L of log) {
    if (L.type === 'hit') {
      const el = L.who === 'p' ? $('me') : foeEl(L.who);
      if (!el) continue;
      if (L.n > 0) { floatAt(el, `-${L.n}`, 'dmg'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
      else if (L.blocked) floatAt(el, '막음', 'blk');
      if (L.who === 'p' && L.n > 0) sfx.hurt(); else if (L.n > 0) noise(0.08, { freq: 900, vol: 0.06 });
    } else if (L.type === 'heal') { const el = L.who === 'p' ? $('me') : foeEl(L.who); if (el) floatAt(el, `+${L.n}`, 'heal'); }
    else if (L.type === 'block' && L.who === 'p') floatAt($('me'), '🛡', 'blk');
    else if (L.type === 'act') { const el = foeEl(L.who); if (el) floatAt(el, L.n, 'blk'); }
    else if (L.type === 'die') sfx.pop();
    else if (L.type === 'turn' && L.n > 1) { banner('내 턴'); }
  }
  renderCombat();
}
function floatAt(el, text, cls) {
  const r = el.getBoundingClientRect();
  const d = document.createElement('div'); d.className = 'float ' + cls; d.textContent = text;
  d.style.left = (r.left + r.width / 2 + (Math.random() - 0.5) * 30) + 'px'; d.style.top = (r.top + r.height * 0.35) + 'px';
  document.body.appendChild(d); setTimeout(() => d.remove(), 950);
}
function banner(text) {
  const b = document.createElement('div'); b.className = 'banner'; b.textContent = text;
  const bt = $('battle'); if (!bt) return; bt.appendChild(b); setTimeout(() => b.remove(), 1150);
}
function toastMsg(m) { if (window.Syasi) Syasi.toast(m); }

function checkEnd() {
  const C = app.C;
  if (!C || !C.over || app.ending) return;
  app.ending = true;
  setTimeout(() => {
    app.ending = false;
    G.finishCombat(C);
    if (!C.win) return gameOver();
    sfx.win();
    rewardModal(app.kind);
  }, 900);
}

// 몬스터 움직임
function anim(now) {
  if (app.view === 'combat' && app.C) {
    const t = now / 1000;
    document.querySelectorAll('.foe').forEach((el) => {
      const e = app.C.en[+el.dataset.i]; if (!e || e.hp <= 0) return;
      const cv = el.querySelector('canvas'), x = cv.getContext('2d'), d = cv.width / (+el.dataset.w || 1);
      const w = +el.dataset.w, h = +el.dataset.h;
      x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
      const s = Math.min(w, h * 1.1) * (e.E.small ? 0.6 : e.E.big ? 0.85 : 0.8);
      drawMonster(x, e.E, w / 2, h - 6, s, t + e.uid);
    });
    const hc = $('heroCv');
    if (hc) { const x = hc.getContext('2d'), d = hc.width / 64; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, 64, 70); drawChibi(x, PALETTES[HEROES[app.run.hero].pal], 32, 68, 62, { t, hurt: false, happy: app.C.win, arms: app.sel >= 0 ? 'front' : 'down' }); }
  }
  requestAnimationFrame(anim);
}
requestAnimationFrame(anim);

// 키보드
window.addEventListener('keydown', (e) => {
  if (app.view !== 'combat' || !app.C || !$('screen').hidden) return;
  if (e.key >= '1' && e.key <= '9') { const i = +e.key - 1; if (i < app.C.hand.length) tapCard(i); }
  else if (e.code === 'KeyE') endTurn();
  else if (e.code === 'Escape') { app.sel = -1; renderCombat(); }
});

// ───────────── 보상, 쉼터, 상점, 보물, 이벤트 ─────────────
function rewardModal(kind) {
  const r = app.run;
  app.view = 'reward';
  const gold = G.goldReward(r, kind); r.gold += gold;
  let relic = null;
  if (kind === 'elite' || kind === 'boss') { relic = G.randomRelic(r); G.gainRelic(r, relic); }
  const cards = G.cardRewards(r, kind);
  r.pending = null; saveRun();
  const draw = () => {
    show(`<div class="head"><h2>${kind === 'boss' ? '보스를 쓰러뜨렸어요!' : '승리!'}</h2></div>
      <div class="rw"><div class="ic">🪙</div><div class="grow"><b>${gold}냥</b></div></div>
      ${relic ? `<div class="rw"><div class="ic">${RELICS[relic].icon}</div><div class="grow"><b>${RELICS[relic].name}</b><div class="muted" style="font-size:13px">${RELICS[relic].desc}</div></div></div>` : ''}
      <p class="muted" style="margin:10px 0 0;font-size:13px">카드 하나를 덱에 넣을 수 있어요</p>
      <div class="cardGrid">${cards.map((id, i) => cardHTML({ id, up: 0 }, { cls: 'static pick', attr: `data-act="take" data-i="${i}"` })).join('')}</div>
      <button class="btn block" data-act="skip" style="margin-top:8px">카드 안 받기</button>`, 'narrow');
    bind({ take: (b) => { r.deck.push({ id: cards[+b.dataset.i], up: 0 }); sfx.coin(); after(); }, skip: after });
  };
  const after = () => {
    saveRun();
    if (kind === 'boss') {
      if (r.act >= ACTS.length - 1) return victory();
      G.nextAct(r); saveRun();
      show(`<div class="title"><div style="font-size:60px">🌄</div><h1>${r.act}막 끝!</h1><p class="lead">다음은 ${r.act + 1}막 '${ACTS[r.act].name}'. 쉬면서 체력을 조금 회복했어요. (❤️ ${r.hp}/${r.maxHp})</p><button class="btn primary block" data-act="ok">계속</button></div>`, 'narrow');
      bind({ ok: mapView });
      return;
    }
    mapView();
  };
  draw();
}
function restModal() {
  const r = app.run, heal = Math.round(r.maxHp * 0.3) + (r.relics.includes('pillow') ? 15 : 0);
  show(`<div class="head"><h2>🔥 쉼터</h2></div>
    <p class="lead">따뜻한 모닥불이에요. 무엇을 할까요?</p>
    <div class="btns col"><button class="btn primary block" data-act="heal">푹 쉬기 (체력 +${heal})</button><button class="btn block" data-act="up" ${G.upgradable(r).length ? '' : 'disabled'}>카드 강화하기</button></div>`, 'narrow');
  bind({
    heal: () => { r.hp = Math.min(r.maxHp, r.hp + heal); sfx.up(); saveRun(); mapView(); },
    up: () => chooseUpgrade(() => restModal(), () => mapView())
  });
}
function chooseUpgrade(cancel, done) {
  const r = app.run, ids = G.upgradable(r);
  const cards = ids.map((i) => r.deck[i]);
  deckModal(cards, '강화할 카드', (k) => {
    if (k < 0) return cancel();
    const i = ids[k], c = r.deck[i];
    show(`<div class="head"><h2>강화할까요?</h2></div>
      <div class="cardGrid">${cardHTML(c, { cls: 'static' })}<div style="align-self:center;font-size:24px">➜</div>${cardHTML({ id: c.id, up: 1 }, { cls: 'static' })}</div>
      <div class="btns two" style="margin-top:12px"><button class="btn" data-act="no">다른 카드</button><button class="btn primary" data-act="yes">강화!</button></div>`, 'narrow');
    bind({ no: () => chooseUpgrade(cancel, done), yes: () => { c.up = 1; sfx.up(); saveRun(); done(); } });
  }, '+ 카드는 숫자가 커지거나 비용이 줄어요.');
}
function shopModal(stock) {
  const r = app.run;
  app.stock = stock;
  show(`<div class="head"><h2>🛒 포코의 상점</h2><span class="gold" style="font-weight:800">🪙 ${r.gold}</span><button class="x" data-act="back" aria-label="나가기">✕</button></div>
    <div class="cardGrid">${stock.cards.map((s, i) => `<div class="item ${s.sold ? 'sold' : ''}">${cardHTML({ id: s.id, up: 0 }, { cls: 'static pick', attr: `data-act="buyC" data-i="${i}"` })}<span class="price" style="${r.gold < s.price ? 'color:var(--muted)' : ''}">${s.price}냥</span></div>`).join('')}</div>
    <div style="margin-top:10px">${stock.relics.map((s, i) => `<div class="rw ${s.sold ? 'sold' : ''}"><div class="ic">${RELICS[s.id].icon}</div><div class="grow"><b>${RELICS[s.id].name}</b><div class="muted" style="font-size:13px">${RELICS[s.id].desc}</div></div><button class="btn small ${r.gold >= s.price ? 'primary' : ''}" data-act="buyR" data-i="${i}" ${r.gold >= s.price ? '' : 'disabled'}>${s.price}냥</button></div>`).join('')}
    <div class="rw ${stock.removed ? 'sold' : ''}"><div class="ic">🗑️</div><div class="grow"><b>카드 없애기</b><div class="muted" style="font-size:13px">덱에서 카드 1장을 영영 빼요</div></div><button class="btn small ${r.gold >= r.removeCost ? 'primary' : ''}" data-act="remove" ${r.gold >= r.removeCost && !stock.removed ? '' : 'disabled'}>${r.removeCost}냥</button></div></div>
    <button class="btn block" data-act="back" style="margin-top:8px">상점 나가기</button>`, 'wide');
  bind({
    back: () => { saveRun(); mapView(); },
    buyC: (b) => { const s = stock.cards[+b.dataset.i]; if (s.sold || r.gold < s.price) { toastMsg('냥이 부족해요'); return; } r.gold -= s.price; s.sold = true; r.deck.push({ id: s.id, up: 0 }); sfx.coin(); saveRun(); shopModal(stock); },
    buyR: (b) => { const s = stock.relics[+b.dataset.i]; if (s.sold || r.gold < s.price) return; r.gold -= s.price; s.sold = true; G.gainRelic(r, s.id); sfx.coin(); saveRun(); shopModal(stock); },
    remove: () => deckModal(r.deck, '없앨 카드', (i) => { if (i < 0) return shopModal(stock); r.gold -= r.removeCost; r.removeCost += 25; stock.removed = true; r.deck.splice(i, 1); sfx.pop(); saveRun(); shopModal(stock); })
  });
}
function chestModal() {
  const r = app.run, relic = G.randomRelic(r), gold = 25 + Math.floor(G.rnd(r) * 20);
  G.gainRelic(r, relic); r.gold += gold; r.pending = null; saveRun();
  show(`<div class="title"><div style="font-size:64px">🎁</div><h1>보물 상자!</h1>
    ${relic ? `<div class="rw" style="text-align:left"><div class="ic">${RELICS[relic].icon}</div><div class="grow"><b>${RELICS[relic].name}</b><div class="muted" style="font-size:13px">${RELICS[relic].desc}</div></div></div>` : ''}
    <div class="rw" style="text-align:left"><div class="ic">🪙</div><div class="grow"><b>${gold}냥</b></div></div>
    <button class="btn primary block" data-act="ok" style="margin-top:8px">좋아요</button></div>`, 'narrow');
  bind({ ok: mapView });
  sfx.coin();
}
function eventModal(ev) {
  const r = app.run;
  show(`<div class="head"><h2>❔ ${ev.title}</h2></div><p class="lead" style="text-align:left">${ev.text}</p>
    <div class="btns col">${ev.opts.map((o, i) => `<button class="btn block" data-act="opt" data-i="${i}" ${o.need && r.gold < o.need.gold ? 'disabled' : ''} style="height:auto;min-height:46px;white-space:normal">${o.t}</button>`).join('')}</div>`, 'narrow');
  bind({
    opt: (b) => {
      const o = ev.opts[+b.dataset.i];
      const finish = (extra) => {
        const res = G.applyEvent(r, o.fx).concat(extra || []);
        saveRun();
        show(`<div class="head"><h2>${ev.title}</h2></div><p class="lead" style="text-align:left">${res.length ? res.map(esc).join('<br>') : '아무 일도 일어나지 않았어요.'}</p><button class="btn primary block" data-act="ok">계속</button>`, 'narrow');
        bind({ ok: mapView });
      };
      if (o.fx.remove) return deckModal(r.deck, '없앨 카드', (i) => { if (i < 0) return eventModal(ev); r.deck.splice(i, 1); finish(['카드 1장 없앰']); });
      if (o.fx.upgrade) { const names = G.randomUpgrade(r, o.fx.upgrade); return finish(names.length ? [`강화: ${names.join(', ')}`] : []); }
      finish();
    }
  });
}

// ───────────── 끝 ─────────────
function gameOver() {
  const r = app.run;
  app.view = 'over';
  localStorage.removeItem(RUN_KEY);
  if (r.floor > app.meta.best) app.meta.best = r.floor;
  saveMeta();
  show(`<div class="title"><canvas id="pv"></canvas><h1>모험 끝</h1>
    <p class="lead">${HEROES[r.hero].name}는 ${r.floor}층 ${ACTS[r.act].name}에서 쓰러졌어요.</p>
    <div class="stats"><div><b>${r.floor}층</b><span>도달</span></div><div><b>${r.kills}</b><span>쓰러뜨린 적</span></div><div><b>${r.deck.length}</b><span>덱</span></div></div>
    <div class="btns col"><button class="btn primary block" data-act="again">새 모험</button><button class="btn block" data-syasi-share data-record="${r.floor}층" data-label="도달한 층">📤 결과 공유</button><button class="btn block" data-act="title">처음 화면</button></div></div>`, 'narrow');
  paint($('pv'), 140, 100, (x) => drawChibi(x, PALETTES[HEROES[r.hero].pal], 70, 96, 86, { t: 1, lose: true }));
  bind({ again: heroScreen, title: titleScreen });
  app.run = null;
  sfx.lose();
}
function victory() {
  const r = app.run, H = HEROES[r.hero];
  app.view = 'over';
  localStorage.removeItem(RUN_KEY);
  app.meta.best = G.TOTAL_FLOORS; app.meta.wins++; app.meta.heroWins[H.id] = (app.meta.heroWins[H.id] || 0) + 1; saveMeta();
  show(`<div class="title"><div style="font-size:60px">🏆</div><canvas id="pv"></canvas><h1>모험 성공!</h1>
    <p class="lead">${H.name}가 꿈먹는 맥을 물리치고 모두의 꿈을 지켰어요!</p>
    <div class="stats"><div><b>${G.TOTAL_FLOORS}층</b><span>도달</span></div><div><b>${r.kills}</b><span>쓰러뜨린 적</span></div><div><b class="gold">${app.meta.wins}</b><span>총 클리어</span></div></div>
    <div class="btns col"><button class="btn primary block" data-act="again">새 모험</button><button class="btn block" data-syasi-share data-record="모험 성공! 🏆">📤 결과 공유</button><button class="btn block" data-act="title">처음 화면</button></div></div>`, 'narrow');
  paint($('pv'), 140, 100, (x) => drawChibi(x, PALETTES[H.pal], 70, 96, 86, { t: 1, arms: 'up', happy: true }));
  bind({ again: heroScreen, title: titleScreen });
  app.run = null;
  sfx.win(); setTimeout(() => sfx.up(), 400);
}

window.syasiLeaveGuard = () => app.view === 'combat' ? '전투 중이에요. 나가도 이 칸부터 다시 할 수 있어요. 나갈까요?' : '';

titleScreen();
