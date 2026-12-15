// 창(가방, 뒤지기, 이동, 메뉴)과 HUD
import { ITEMS, RARITY, CAT_NAME, RECIPES, PLACES, CONTAINERS, SLOT_NAME } from './data.js';
import { rng } from './rng.js';
import * as Inv from './inv.js';
import * as G from './game.js';
import { loadBest, loadSave } from './save.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let handlers = {};
let closable = false;

export function init(app) {
  $('panelBox').addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const fn = handlers[el.dataset.act];
    if (fn) fn(el, app);
  });
  $('panel').addEventListener('click', (e) => {
    if (e.target === $('panel') && closable) closePanel(app);
  });
}

function open(app, html, opts = {}) {
  $('panelBox').className = 'box' + (opts.narrow ? ' narrow' : '');
  $('panelBox').innerHTML = html;
  $('panel').hidden = false;
  handlers = opts.on || {};
  closable = !!opts.closable;
  if (app.mode === 'play') app.mode = 'panel';
  const I = app.I;
  I.mouse.down = false; I.tAttack = false; I.keys.clear();
}

export function closePanel(app) {
  $('panel').hidden = true;
  $('panelBox').innerHTML = '';
  handlers = {};
  if (app.mode === 'panel') app.mode = 'play';
}

export function isClosable() { return closable && !$('panel').hidden; }

export function toast(text, kind = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + kind;
  t.textContent = text;
  const box = $('toasts');
  box.appendChild(t);
  while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => t.remove(), 2200);
}

// ───────────── 아이템 설명 ─────────────

function itemLine(it, run) {
  const d = ITEMS[it.id];
  if (d.cat === 'melee') return `공격력 ${d.dmg} · 사거리 ${d.reach} · 내구도 ${it.dur}/${d.dur}`;
  if (d.cat === 'gun') return `공격력 ${d.dmg}${d.pellets > 1 ? '×' + d.pellets : ''} · 장탄 ${it.mag}/${d.mag} · ${ITEMS[d.ammo].name} ${Inv.countOf(run, d.ammo)}발 보유`;
  if (d.cat === 'gear') return SLOT_NAME[d.slot] + ' 장비';
  return CAT_NAME[d.cat];
}

function slotHTML(it, act, key, sel, label) {
  if (!it) return `<button type="button" class="slot empty${sel ? ' sel' : ''}" data-act="${act}" data-k="${key}">${label || ''}</button>`;
  const d = ITEMS[it.id];
  let extra = '';
  if (d.cat === 'melee') extra = `<span class="db"><i style="width:${Math.round(it.dur / d.dur * 100)}%"></i></span>`;
  else if (d.cat === 'gun') extra = `<span class="n">${it.mag}/${d.mag}</span>`;
  else if (it.n > 1) extra = `<span class="n">${it.n}</span>`;
  return `<button type="button" class="slot has${sel ? ' sel' : ''}" data-r="${d.r}" data-act="${act}" data-k="${key}" title="${esc(d.name)}">${label ? `<span class="lab">${label}</span>` : ''}${d.icon}${extra}</button>`;
}

function detailHTML(it, run, actions) {
  if (!it) return '<div class="detail"><div class="none">물건을 누르면 설명과 할 수 있는 일이 나와요.</div></div>';
  const d = ITEMS[it.id];
  const R = RARITY[d.r];
  return `<div class="detail">
    <div class="t"><b style="color:${R.color}">${d.icon} ${esc(d.name)}${it.n > 1 ? ' ×' + it.n : ''}</b><span class="rar" style="color:${R.color}">${R.name}</span></div>
    <p>${esc(d.desc)}</p>
    <div class="st">${esc(itemLine(it, run))}</div>
    <div class="btns">${actions}</div>
  </div>`;
}

// ───────────── 가방 ─────────────

const EQ_LABEL = { hand: '손', bag: '가방', shoes: '신발', body: '옷', acc1: '장신구', acc2: '장신구' };

export function showBag(app, tab = 'bag', sel = null) {
  const run = app.run;
  const cap = Inv.capacity(run);
  const used = run.inv.filter(Boolean).length;
  let body = '';
  if (tab === 'bag') {
    const eq = Inv.EQUIP_SLOTS.map((k) => slotHTML(run.equip[k], 'eq', k, sel && sel.w === 'eq' && sel.k === k, EQ_LABEL[k])).join('');
    const inv = run.inv.map((it, i) => slotHTML(it, 'inv', i, sel && sel.w === 'inv' && sel.k === i)).join('');
    let it = null, acts = '';
    if (sel && sel.w === 'inv') {
      it = run.inv[sel.k];
      if (it) {
        const d = ITEMS[it.id];
        if (d.cat === 'food') acts += `<button class="btn primary" data-act="use">먹기</button>`;
        if (d.cat === 'med') acts += `<button class="btn primary" data-act="use">사용</button>`;
        if (d.cat === 'melee' || d.cat === 'gun' || d.cat === 'gear') acts += `<button class="btn primary" data-act="equip">장착</button>`;
        if (d.cat === 'throw') acts += `<button class="btn primary" data-act="throw">던지기</button>`;
        acts += `<button class="btn" data-act="drop">버리기</button>`;
        if (it.n > 1) acts += `<button class="btn" data-act="dropall">모두 버리기</button>`;
      }
    } else if (sel && sel.w === 'eq') {
      it = run.equip[sel.k];
      if (it) {
        const d = ITEMS[it.id];
        if (d.cat === 'gun') acts += `<button class="btn" data-act="reload">재장전</button>`;
        acts += `<button class="btn" data-act="unequip">해제</button>`;
      }
    }
    body = `<div class="sec"><span>장비</span><span>장착해야 효과가 있어요</span></div>
      <div class="grid equip">${eq}</div>
      <div class="sec"><span>가방</span><span>${used}/${cap}칸</span></div>
      <div class="grid">${inv}</div>
      ${detailHTML(it, run, acts)}
      ${statSummary(run)}`;
  } else {
    body = `<div class="list">${RECIPES.map((r) => {
      const ok = Object.keys(r.need).every((id) => Inv.countOf(run, id) >= r.need[id]);
      const need = Object.keys(r.need).map((id) => `${ITEMS[id].name} ${Inv.countOf(run, id)}/${r.need[id]}`).join(', ');
      const icon = r.out ? ITEMS[r.out].icon : '🔧';
      const name = r.out ? ITEMS[r.out].name : '무기 수리';
      return `<div class="row"><span class="ic">${icon}</span><span class="mid"><b>${name}</b><small>${esc(r.desc)}<br>${esc(need)}</small></span>
        <button class="btn${ok ? ' primary' : ''}" data-act="craft" data-k="${r.id}" ${ok ? '' : 'disabled'}>만들기</button></div>`;
    }).join('')}</div>`;
  }
  const html = `<div class="head"><div class="tabs" style="margin:0;border:0">
      <button class="${tab === 'bag' ? 'on' : ''}" data-act="tab" data-k="bag">가방</button>
      <button class="${tab === 'craft' ? 'on' : ''}" data-act="tab" data-k="craft">제작</button></div>
      <button class="x" data-act="close" aria-label="닫기">✕</button></div>${body}`;
  const S = app.S;
  const re = (s) => showBag(app, tab, s);
  open(app, html, {
    closable: true,
    on: {
      close: () => closePanel(app),
      tab: (el) => showBag(app, el.dataset.k),
      inv: (el) => re({ w: 'inv', k: +el.dataset.k }),
      eq: (el) => re({ w: 'eq', k: el.dataset.k }),
      use: () => { const msg = G.useItem(run, sel.k); if (msg) toast(msg, msg.endsWith('사용') ? 'good' : ''); re(run.inv[sel.k] ? sel : null); },
      equip: () => { const msg = Inv.equipFrom(run, sel.k); if (msg) toast(msg, 'bad'); re(msg ? sel : null); },
      unequip: () => { const msg = Inv.unequip(run, sel.k); if (msg) toast(msg, 'bad'); re(msg ? sel : null); },
      reload: () => { if (G.startReload(S)) { closePanel(app); } else toast('재장전할 수 없어요'); },
      throw: () => { closePanel(app); G.throwItem(S, sel.k); },
      drop: () => { G.dropItem(S, sel.k, 1); re(run.inv[sel.k] ? sel : null); },
      dropall: () => { G.dropItem(S, sel.k, run.inv[sel.k].n); re(null); },
      craft: (el) => {
        const r = RECIPES.find((x) => x.id === el.dataset.k);
        const msg = G.craft(run, r);
        toast(msg, msg.endsWith('완료') ? 'good' : 'bad');
        showBag(app, 'craft');
      }
    }
  });
}

function statSummary(run) {
  const s = Inv.stats(run);
  const parts = [];
  if (s.speed) parts.push(`이동 +${Math.round(s.speed * 100)}%`);
  if (s.armor) parts.push(`받는 피해 -${Math.round(s.armor * 100)}%`);
  if (s.infRes) parts.push(`감염 -${Math.round(s.infRes * 100)}%`);
  if (s.vision) parts.push(`시야 +${Math.round(s.vision * 100)}%`);
  if (s.search) parts.push('뒤지기 빠름');
  if (s.silence) parts.push(`총소리 -${Math.round(s.silence * 100)}%`);
  if (s.quiet) parts.push(`달리기 소리 -${Math.round(s.quiet * 100)}%`);
  if (s.travel) parts.push(`이동 배고픔 -${Math.round(s.travel * 100)}%`);
  if (s.luck) parts.push('행운');
  if (!parts.length) return '';
  return `<div class="sec"><span>장비 효과</span></div><div class="st" style="font-size:13px;color:#c9d1d9">${parts.join(' · ')}</div>`;
}

// ───────────── 뒤지기 결과 ─────────────

export function showLoot(app, c) {
  const run = app.run;
  const name = CONTAINERS[c.kind].name;
  const rows = c.items.length ? c.items.map((it, i) => {
    const d = ITEMS[it.id];
    const R = RARITY[d.r];
    return `<div class="row"><span class="ic">${d.icon}</span><span class="mid"><b style="color:${R.color}">${esc(d.name)}${it.n > 1 ? ' ×' + it.n : ''}</b><small>${R.name} · ${esc(itemLine(it, run))}</small></span>
      <button class="btn primary" data-act="take" data-k="${i}">가져가기</button></div>`;
  }).join('') : `<div class="empty-note">${c.kind === 'pile' ? '아무것도 없어요.' : '텅 비었어요.'}</div>`;
  const cap = Inv.capacity(run), used = run.inv.filter(Boolean).length;
  const inv = run.inv.map((it, i) => slotHTML(it, 'put', i, false)).join('');
  const html = `<div class="head"><h2>${esc(name)}</h2><button class="x" data-act="close" aria-label="닫기">✕</button></div>
    <div class="list">${rows}</div>
    ${c.items.length > 1 ? '<div class="btns" style="margin-top:10px"><button class="btn primary block" data-act="all">모두 가져가기</button></div>' : ''}
    <div class="sec"><span>가방 ${used}/${cap}칸</span><span>가방 물건을 누르면 여기에 넣어요</span></div>
    <div class="grid">${inv}</div>`;
  const take = (i) => {
    const it = c.items[i];
    const d = ITEMS[it.id];
    // 빈 장비 칸이면 바로 장착
    const slot = Inv.slotFor(run, it.id);
    if (slot && !run.equip[slot] && it.n === 1) {
      run.equip[slot] = it;
      c.items.splice(i, 1);
      Inv.fitInv(run);
      toast(d.name + ' 장착', 'good');
      return true;
    }
    const left = Inv.addItem(run, it);
    if (left === it.n) { toast('가방에 자리가 없어요', 'bad'); return false; }
    if (left > 0) { it.n = left; toast('일부만 챙겼어요'); return false; }
    c.items.splice(i, 1);
    return true;
  };
  open(app, html, {
    closable: true,
    on: {
      close: () => closePanel(app),
      take: (el) => { take(+el.dataset.k); showLoot(app, c); },
      all: () => {
        for (let i = 0; i < c.items.length;) { if (!take(i)) i++; }
        showLoot(app, c);
      },
      put: (el) => {
        const i = +el.dataset.k;
        const it = run.inv[i];
        if (!it) return;
        run.inv[i] = null;
        const same = ITEMS[it.id].stack && c.items.find((x) => x.id === it.id);
        if (same) same.n += it.n; else c.items.push(it);
        showLoot(app, c);
      }
    }
  });
}

// ───────────── 장소 이동 ─────────────

export function travelOptions(run) {
  const R = rng((run.travelSeed ^ Math.imul(run.day, 2654435761) ^ run.explored * 97) >>> 0);
  const types = Object.keys(PLACES);
  const out = [];
  let guard = 0;
  while (out.length < 3 && guard++ < 100) {
    const type = R.pick(types);
    if (out.some((o) => o.type === type)) continue;
    if (run.place && type === run.place.type && R.chance(0.7)) continue;
    const day = run.day;
    const danger = +R.weighted({ 1: Math.max(1, 5 - day * 0.3), 2: 3, 3: Math.min(4, 0.6 + day * 0.25) });
    out.push({ type, danger, cost: R.int(10, 20), seed: R.int(1, 2147483646) });
  }
  return out;
}

export function showTravel(app, onGo) {
  const run = app.run, S = app.S;
  const st = Inv.stats(run);
  const left = G.unsearched(S);
  const opts = travelOptions(run);
  const cards = opts.map((o, i) => {
    const P = PLACES[o.type];
    const cost = Math.round(o.cost * (1 - st.travel));
    const dots = '●'.repeat(o.danger) + '<i>' + '●'.repeat(3 - o.danger) + '</i>';
    return `<button type="button" class="card" data-act="go" data-k="${i}">
      <span class="ic">${P.icon}</span><b>${P.name}</b><small>${P.hint}</small>
      <small>위험 <span class="danger-dots">${dots}</span></small>
      <small>가는 길 배고픔 -${cost}</small></button>`;
  }).join('');
  const html = `<div class="head"><h2>${run.day + 1}일째, 어디로 갈까?</h2><button class="x" data-act="close" aria-label="닫기">✕</button></div>
    <p class="lead">${left ? `여기엔 아직 안 뒤진 곳이 ${left}곳 남았어요. ` : ''}떠나면 다시 돌아올 수 없어요. 도착하면 자동 저장돼요. 위험한 곳일수록 좋은 물건이 나와요.</p>
    <div class="cards">${cards}</div>
    <div class="btns" style="margin-top:12px"><button class="btn block" data-act="close">조금 더 머무르기</button></div>`;
  open(app, html, {
    closable: true,
    on: {
      close: () => closePanel(app),
      go: (el) => onGo(opts[+el.dataset.k])
    }
  });
}

// ───────────── 메뉴들 ─────────────

const HELP = `<div class="help">
  <h3>목표</h3>
  <ul><li>최대한 오래 살아남기. 장소를 옮길 때마다 하루가 지나요.</li>
  <li>여기저기 뒤져서 쓸 만한 물건을 찾는 게 핵심이에요. 장비는 <b>장착</b>해야 효과가 있어요.</li>
  <li>체력이 0이 되거나 감염이 100%가 되면 끝. 마지막으로 도착한 장소부터 다시 할 수 있어요.</li></ul>
  <h3>키보드와 마우스</h3>
  <ul><li><kbd>WASD</kbd> 이동, <kbd>Shift</kbd> 달리기 (시끄러워요)</li>
  <li>마우스로 조준, <kbd>왼쪽 클릭</kbd> 또는 <kbd>Space</kbd> 공격</li>
  <li><kbd>E</kbd> 뒤지기 / 떠나기, <kbd>R</kbd> 재장전, <kbd>G</kbd> 빈 병 던지기</li>
  <li><kbd>Tab</kbd> 가방, <kbd>Esc</kbd> 메뉴</li></ul>
  <h3>휴대폰</h3>
  <ul><li>화면 왼쪽을 끌어서 이동, 오른쪽 버튼으로 공격·달리기·뒤지기</li>
  <li>공격하면 가까운 좀비를 자동으로 조준해요.</li></ul>
  <h3>살아남는 요령</h3>
  <ul><li>좀비는 눈앞과 소리로 알아채요. 걸으면 조용하고, 뛰거나 총을 쏘면 멀리까지 들려요.</li>
  <li>나비는 고양이 귀가 있어서 안 보이는 곳의 좀비 소리를 들어요 (분홍 물결).</li>
  <li>무기가 없으면 싸우지 말고 피하세요. 빈 병을 던지면 좀비를 다른 곳으로 끌어낼 수 있어요.</li>
  <li>물리면 감염돼요. 감염은 조금씩 심해지니 항생제나 백신을 챙기세요.</li></ul>
</div>`;

export function showHelp(app, back) {
  open(app, `<div class="head"><h2>조작법과 규칙</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>${HELP}
    <div class="btns" style="margin-top:14px"><button class="btn block" data-act="back">돌아가기</button></div>`, {
    closable: false,
    on: { back: () => back() }
  });
}

export function showTitle(app, h) {
  const save = loadSave();
  const best = loadBest();
  const html = `<div class="title">
    <div class="logo">🐱🧟</div>
    <h1>케모미미 <em>좀비 생존기</em></h1>
    <p class="lead">고양이 귀를 가진 나비가 좀비로 가득한 도시를 떠돌며 살아남는 이야기.<br>매번 다른 장소를 뒤져서 쓸 만한 물건을 찾아요.</p>
    <div class="btns col">
      ${save ? `<button class="btn primary block" data-act="cont">이어하기 · ${save.day}일째 ${PLACES[save.place.type].name}</button>` : ''}
      <button class="btn ${save ? '' : 'primary '}block" data-act="new">새 게임</button>
      <button class="btn block" data-act="help">조작법과 규칙</button>
    </div>
    ${best ? `<div class="best">최고 기록: ${best.d}일 생존 · 좀비 ${best.k}마리 · 장소 ${best.e}곳</div>` : ''}
  </div>`;
  open(app, html, {
    narrow: true,
    on: {
      cont: () => h.cont(),
      new: () => {
        if (save && !confirm('새 게임을 시작하면 지금 저장된 ' + save.day + '일째 기록이 지워져요. 시작할까요?')) return;
        h.newGame();
      },
      help: () => showHelp(app, () => showTitle(app, h))
    }
  });
}

export function showPause(app, h) {
  const run = app.run;
  const html = `<div class="head"><h2>잠깐 쉬는 중</h2><button class="x" data-act="close" aria-label="닫기">✕</button></div>
    <div class="stats-line"><span><b>${run.day}일째</b>생존</span><span><b>${run.kills}</b>처치</span><span><b>${run.explored}</b>탐험한 장소</span></div>
    <div class="btns col">
      <button class="btn primary block" data-act="close">계속하기</button>
      <button class="btn block" data-act="help">조작법과 규칙</button>
      <button class="btn block danger" data-act="title">처음 화면으로</button>
    </div>
    <p class="lead" style="margin:12px 0 0">저장은 장소에 도착할 때만 돼요. 처음 화면으로 나가면 이 장소에서 얻은 것은 사라져요.</p>`;
  open(app, html, {
    narrow: true,
    closable: true,
    on: {
      close: () => closePanel(app),
      help: () => showHelp(app, () => showPause(app, h)),
      title: () => { if (confirm('이 장소에 도착한 뒤의 진행이 사라져요. 처음 화면으로 갈까요?')) h.toTitle(); }
    }
  });
}

export function showDeath(app, cause, h) {
  const run = app.run;
  const save = loadSave();
  const html = `<div class="title">
    <div class="logo">🐾</div>
    <h1>${esc(cause)}</h1>
    <div class="stats-line"><span><b>${run.day}일째</b>생존</span><span><b>${run.kills}</b>처치</span><span><b>${run.explored}</b>탐험한 장소</span></div>
    <div class="btns col">
      ${save ? `<button class="btn primary block" data-act="retry">${save.day}일째 ${PLACES[save.place.type].name} 도착부터 다시</button>` : ''}
      <button class="btn block" data-act="new">새 게임</button>
      <button class="btn block" data-act="title">처음 화면으로</button>
    </div></div>`;
  open(app, html, {
    narrow: true,
    on: {
      retry: () => h.cont(),
      new: () => h.newGame(),
      title: () => h.toTitle()
    }
  });
}

// ───────────── HUD ─────────────

const last = {};
function setBar(id, v, warn) {
  const key = id + Math.round(v) + warn;
  if (last[id] === key) return;
  last[id] = key;
  const el = $(id);
  el.querySelector('i').style.width = Math.max(0, Math.min(100, v)) + '%';
  el.querySelector('b').textContent = Math.round(v);
  el.classList.toggle('warn', !!warn);
}

export function hud(app) {
  const S = app.S, run = app.run;
  const on = !!S && (app.mode === 'play' || app.mode === 'panel');
  $('hud').hidden = !on;
  document.body.classList.toggle('in-panel', !!S && app.mode !== 'play');
  $('touchUI').hidden = !on || app.mode !== 'play';
  if (!on) return;
  setBar('bHp', run.hp, run.hp < 30);
  setBar('bHunger', run.hunger, run.hunger < 15);
  setBar('bInf', run.infection, run.infection > 60);
  const where = run.day + '|' + run.place.type;
  if (last.where !== where) {
    last.where = where;
    $('hDay').textContent = run.day + '일째';
    $('hPlace').textContent = PLACES[run.place.type].name;
  }
  // 무기
  const w = run.equip.hand;
  const d = G.weapon(run);
  let wk = d.name + (w ? (w.dur || '') + '/' + (w.mag ?? '') + Inv.countOf(run, d.ammo || '') : '') + (S.player.reloadT > 0);
  if (last.w !== wk) {
    last.w = wk;
    let sub = '', bar = '';
    if (!w) sub = '무기가 없으면 피하는 게 좋아요';
    else if (d.cat === 'melee') { sub = `내구도 ${w.dur}/${d.dur}`; bar = `<div class="dur"><i style="width:${w.dur / d.dur * 100}%"></i></div>`; }
    else sub = S.player.reloadT > 0 ? '재장전 중…' : `${w.mag}/${d.mag} · 남은 탄 ${Inv.countOf(run, d.ammo)}`;
    $('hWeapon').innerHTML = `<span class="ic">${w ? d.icon : '✊'}</span><span><div class="nm">${esc(d.name)}</div><div class="sub">${sub}</div>${bar}</span>`;
  }
  // 안내
  const t = S.target;
  let txt = '';
  let use = '';
  if (S.player.searching) { txt = '뒤지는 중…'; use = ''; }
  else if (t && t.kind === 'cont') {
    const c = t.c, n = CONTAINERS[c.kind].name;
    if (c.kind === 'pile') { txt = `<kbd>E</kbd>${n} 보기`; use = '줍기'; }
    else if (c.searched) { txt = `<kbd>E</kbd>${n} 다시 보기${c.items.length ? ' (' + c.items.length + ')' : ' (빈 곳)'}`; use = '보기'; }
    else { txt = `<kbd>E</kbd>${n} 뒤지기`; use = '뒤지기'; }
  } else if (t && t.kind === 'exit') { txt = '<kbd>E</kbd>이곳을 떠나기'; use = '떠나기'; }
  if (last.prompt !== txt) {
    last.prompt = txt;
    $('hPrompt').hidden = !txt;
    $('hPrompt').innerHTML = txt;
  }
  if (last.use !== use) {
    last.use = use;
    $('tUse').hidden = !use;
    $('tUse').textContent = use;
  }
}
