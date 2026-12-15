// 케모미미 농장 일기: 화면, 입력, 그리기, 저장
import { SEASONS, DAYS_PER_SEASON, COLS, MAX_ROWS, ROW_PRICE, CROPS, ANIMALS, HOMES, HAY_PRICE, GOODS, MACHINES, UPGRADES, LEVELS } from './data.js';
import * as F from './game.js';
import { drawChibi, drawBust, PALETTES, rr } from '../../../assets/kemo/char.js';
import { show, hide, bind, canvas, paint, load, save, loop, label, isTouch, clamp, C } from '../../../assets/kemo/ui.js';
import { sfx, beep, noise } from '../../../assets/kemo/sound.js';

const SAVE_KEY = 'kemo_farm_save_v1', BEST_KEY = 'kemo_farm_best';
const $ = (id) => document.getElementById(id);
const HERO = PALETTES.tanuki;
const app = { S: null, mode: 'title', t: 0, seed: null, px: 0, py: 0, tx: 0, ty: 0, fx: [], L: null };
window.__kf = app;
let ready = false;
const cvs = canvas('cv', () => { if (ready) layout(); });
const ctx = cvs.ctx;

function persist() { save(SAVE_KEY, app.S); save(BEST_KEY, F.level(app.S)); }

// ───────────── 배치 ─────────────
function layout() {
  const W = cvs.W, H = cvs.H, top = 96, bottom = 76;
  const land = W > H * 1.1;
  const L = { land };
  if (land) {
    const bw = Math.min(200, W * 0.24);
    const ts = Math.floor(Math.min((W - bw - 40) / COLS, (H - top - bottom - 10) / MAX_ROWS));
    L.ts = ts; L.fx = bw + 20 + (W - bw - 20 - ts * COLS) / 2; L.fy = top + (H - top - bottom - ts * MAX_ROWS) / 2;
    const bh = Math.min(110, (H - top - bottom - 30) / 4);
    L.bld = ['ship', 'coop', 'barn', 'shop'].map((k, i) => ({ k, x: 14, y: top + 6 + i * (bh + 8), w: bw - 10, h: bh }));
  } else {
    const bh = Math.min(104, H * 0.13);
    const ts = Math.floor(Math.min((W - 20) / COLS, (H - top - bh - bottom - 24) / MAX_ROWS));
    L.ts = ts; L.fx = (W - ts * COLS) / 2; L.fy = top + bh + 14 + (H - top - bh - bottom - 24 - ts * MAX_ROWS) / 2;
    const bw = (W - 20 - 18) / 4;
    L.bld = ['ship', 'coop', 'barn', 'shop'].map((k, i) => ({ k, x: 10 + i * (bw + 6), y: top + 4, w: bw, h: bh }));
  }
  app.L = L;
}

// ───────────── 화면 위 막대 ─────────────
function hud() {
  const S = app.S; if (!S) return;
  const se = F.seasonOf(S), lv = F.level(S), next = LEVELS[lv] || null, prev = LEVELS[lv - 1] || 0;
  const wx = { sun: '☀️', rain: '🌧️', snow: '🌨️' }[S.weather];
  $('hud').innerHTML = `<span>${SEASONS[se].icon} ${F.yearOf(S)}년 ${SEASONS[se].name} ${F.dayInSeason(S)}일 ${wx}</span>
    <span class="gold">🪙 ${S.money.toLocaleString()}</span>
    <span class="stam"><i style="width:${S.stamina / F.maxStamina(S) * 100}%"></i><b>⚡ ${S.stamina}/${F.maxStamina(S)}</b></span>
    <span class="lv" title="누적 수입 ${S.earned.toLocaleString()}">Lv ${lv}${next ? `<i style="width:${(S.earned - prev) / (next - prev) * 100}%"></i>` : ''}</span>`;
  const sd = app.seed && S.seeds[app.seed] ? app.seed : null;
  if (!sd) app.seed = Object.keys(S.seeds).find((k) => CROPS[k].s.includes(se)) || Object.keys(S.seeds)[0] || null;
  $('seedBtn').innerHTML = app.seed ? `${CROPS[app.seed].icon} ${CROPS[app.seed].name} ${S.seeds[app.seed]}` : '🌱 씨앗 없음';
  $('orderBtn').innerHTML = `📋 주문${S.orders.length ? ` <b class="badge">${S.orders.length}</b>` : ''}`;
}

// ───────────── 창 ─────────────
function titleScreen() {
  app.mode = 'title'; $('bar').hidden = true; $('hud').hidden = true;
  const sv = load(SAVE_KEY, null);
  show(`<div class="title">
    <canvas id="pv"></canvas>
    <div class="series">케모미미</div>
    <h1>농장 <em>일기</em></h1>
    <p class="lead">너구리귀 '포코'의 작은 농장. 씨앗을 심고 물을 주고, 거둔 작물을 팔거나 잼으로 만들어요. 닭과 소를 키우고 마을 친구들의 주문도 들어줘요.</p>
    ${sv ? `<div class="stats"><div><b>Lv ${F.level(sv)}</b><span>농장</span></div><div><b>${F.yearOf(sv)}년 ${SEASONS[F.seasonOf(sv)].name}</b><span>${F.dayInSeason(sv)}일째</span></div><div><b class="gold">${sv.money.toLocaleString()}</b><span>냥</span></div></div>` : ''}
    <div class="btns col">${sv ? '<button class="btn primary block" data-act="cont">이어하기</button>' : ''}<button class="btn ${sv ? '' : 'primary'} block" data-act="new">새 농장</button><button class="btn block" data-act="help">하는 방법</button></div>
  </div>`, 'narrow');
  paint($('pv'), 240, 110, (x) => { drawChibi(x, HERO, 80, 104, 92, { t: 0.4, arms: 'up', happy: true }); x.font = '40px sans-serif'; x.textAlign = 'center'; x.fillText('🍓', 170, 60); x.fillText('🐔', 200, 100); x.fillText('🌻', 150, 100); });
  bind({
    cont: () => { app.S = sv; start(); },
    new: () => { if (sv && !confirm('지금 농장이 사라지고 처음부터 시작해요. 괜찮아요?')) return; app.S = F.newFarm((Date.now() ^ (Math.random() * 1e9)) >>> 0); persist(); start(); helpScreen(resume); },
    help: () => helpScreen(titleScreen)
  });
}
function helpScreen(back) {
  show(`<div class="head"><h2>하는 방법</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="help">
      <h3>밭</h3>
      <ul><li>빈 밭을 누르면 고른 씨앗을 심어요. 아래 🌱 버튼으로 씨앗을 바꿔요.</li>
      <li>심은 밭을 누르면 물을 줘요. 물을 준 날 밤에만 자라요. 비나 눈이 오면 저절로 물이 줘져요.</li>
      <li>다 자란 작물을 누르면 거둬요. 딸기·토마토처럼 다시 열리는 작물도 있어요.</li>
      <li>작물마다 심을 수 있는 계절이 있어요. 계절이 바뀌면 안 맞는 작물은 시들어요. (계절은 ${DAYS_PER_SEASON}일)</li></ul>
      <h3>하루</h3>
      <ul><li>심기·물 주기·거두기·동물 돌보기는 기력 ⚡을 1씩 써요. 기력이 떨어지면 😴 잠자기.</li>
      <li>거둔 것은 📦 출하함에서 팔거나, 📋 주문으로 마을 친구에게 주면 더 많이 받아요.</li>
      <li>번 돈이 쌓이면 농장 레벨이 올라 새 씨앗·동물·기계가 열려요.</li></ul>
      <h3>동물과 공방</h3>
      <ul><li>닭장·외양간을 지으면 동물을 키울 수 있어요. 밤마다 건초를 1개씩 먹고 아침에 달걀·우유를 줘요.</li>
      <li>공방의 잼 솥, 치즈 통, 베틀로 비싼 물건을 만들어요.</li></ul>
      <p style="margin-top:8px">하루가 끝날 때마다 저절로 저장돼요.</p>
    </div>
    <button class="btn primary block" data-act="back">알겠어요</button>`, 'narrow');
  bind({ back });
}
function start() {
  hide(); app.mode = 'play'; $('bar').hidden = false; $('hud').hidden = false;
  layout(); const L = app.L; app.px = app.tx = L.fx + L.ts * COLS / 2; app.py = app.ty = L.fy + L.ts * 2;
  hud();
}
function resume() { hide(); app.mode = 'play'; hud(); }

function seedModal() {
  const S = app.S, se = F.seasonOf(S);
  const ids = Object.keys(S.seeds);
  show(`<div class="head"><h2>씨앗 가방</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    ${ids.length ? `<ul class="list">${ids.map((id) => { const Cr = CROPS[id], ok = Cr.s.includes(se); return `<li class="${app.seed === id ? 'on' : ''}"><div style="font-size:26px">${Cr.icon}</div><div class="grow"><b>${Cr.name} ×${S.seeds[id]}</b><span class="sub">${Cr.s.map((s) => SEASONS[s].name).join('·')} · ${Cr.days}일${Cr.regrow ? ` (다시 ${Cr.regrow}일)` : ''} · ${Cr.sell}냥</span>${ok ? '' : '<span class="sub" style="color:var(--bad)">지금 계절엔 못 심어요</span>'}</div><button class="btn small ${ok ? 'primary' : ''}" data-act="pick" data-id="${id}">고르기</button></li>`; }).join('')}</ul>` : '<p class="muted">씨앗이 없어요. 가게에서 사 오세요.</p>'}
    <button class="btn block" data-act="shop" style="margin-top:10px">🛒 씨앗 사러 가기</button>`, 'narrow');
  bind({ back: resume, pick: (b) => { app.seed = b.dataset.id; sfx.click(); resume(); }, shop: () => shopModal('seed') });
}

function shopModal(tab = 'seed') {
  const S = app.S, lv = F.level(S), se = F.seasonOf(S);
  app.mode = 'menu';
  const tabs = [['seed', '씨앗'], ['animal', '동물'], ['build', '건물·기계'], ['tool', '도구']];
  let body = '';
  if (tab === 'seed') {
    const ids = Object.keys(CROPS).sort((a, b) => (CROPS[a].s.includes(se) ? 0 : 1) - (CROPS[b].s.includes(se) ? 0 : 1) || CROPS[a].lv - CROPS[b].lv);
    body = `<ul class="list">${ids.map((id) => {
      const Cr = CROPS[id], lock = Cr.lv > lv, ok = Cr.s.includes(se);
      return `<li class="${lock ? 'sold' : ''}"><div style="font-size:26px">${lock ? '🔒' : Cr.icon}</div><div class="grow"><b>${Cr.name} <span class="muted" style="font-size:12px">씨앗 ${Cr.seed}냥</span></b><span class="sub">${lock ? `농장 Lv ${Cr.lv}에 열려요` : `${Cr.s.map((s) => SEASONS[s].name).join('·')} · ${Cr.days}일${Cr.regrow ? ` · 다시 ${Cr.regrow}일` : ''} · 팔면 ${Cr.sell}냥`}</span>${!lock && !ok ? '<span class="sub" style="color:var(--bad)">지금 계절 아님</span>' : ''}</div>
        ${lock ? '' : `<div class="btns"><button class="btn small" data-act="seed" data-id="${id}" data-n="1" ${S.money >= Cr.seed ? '' : 'disabled'}>1개</button><button class="btn small primary" data-act="seed" data-id="${id}" data-n="5" ${S.money >= Cr.seed * 5 ? '' : 'disabled'}>5개</button></div>`}</li>`;
    }).join('')}</ul>`;
  } else if (tab === 'animal') {
    body = `<div class="rw"><div class="ic">🌾</div><div class="grow"><b>건초 ${S.hay}개</b><div class="muted" style="font-size:13px">동물 한 마리가 밤마다 1개 먹어요 · 개당 ${HAY_PRICE}냥</div></div><div class="btns"><button class="btn small" data-act="hay" data-n="5" ${S.money >= HAY_PRICE * 5 ? '' : 'disabled'}>5개</button><button class="btn small primary" data-act="hay" data-n="20" ${S.money >= HAY_PRICE * 20 ? '' : 'disabled'}>20개</button></div></div>
      <ul class="list">${Object.keys(ANIMALS).map((id) => {
        const A = ANIMALS[id], H = HOMES[A.home], lock = (A.lv || 1) > lv, has = S.homes[A.home], full = F.homeCount(S, A.home) >= H.cap;
        const why = lock ? `농장 Lv ${A.lv}에 열려요` : !has ? `${H.name}이 있어야 해요` : full ? `${H.name}이 꽉 찼어요` : `${A.every === 1 ? '매일' : A.every + '일마다'} ${F.itemInfo(A.product).name} (${F.itemInfo(A.product).sell}냥)`;
        return `<li class="${lock ? 'sold' : ''}"><div style="font-size:26px">${A.icon}</div><div class="grow"><b>${A.name} <span class="muted" style="font-size:12px">${A.price}냥</span></b><span class="sub">${why}</span></div><button class="btn small primary" data-act="animal" data-id="${id}" ${!lock && has && !full && S.money >= A.price ? '' : 'disabled'}>사기</button></li>`;
      }).join('')}</ul>`;
  } else if (tab === 'build') {
    const row = S.rows < MAX_ROWS ? `<li><div style="font-size:26px">🟫</div><div class="grow"><b>밭 넓히기 (${S.rows}/${MAX_ROWS}줄)</b><span class="sub">밭 한 줄(${COLS}칸) 더</span></div><button class="btn small primary" data-act="row" ${S.money >= ROW_PRICE[S.rows] ? '' : 'disabled'}>${ROW_PRICE[S.rows]}냥</button></li>` : '';
    const homes = Object.keys(HOMES).map((h) => { const H = HOMES[h], lock = H.lv > lv; return `<li class="${S.homes[h] || lock ? 'sold' : ''}"><div style="font-size:26px">${H.icon}</div><div class="grow"><b>${H.name}</b><span class="sub">${lock ? `농장 Lv ${H.lv}에 열려요` : S.homes[h] ? '지었어요' : `동물 ${H.cap}마리까지`}</span></div>${S.homes[h] || lock ? '' : `<button class="btn small primary" data-act="home" data-id="${h}" ${S.money >= H.price ? '' : 'disabled'}>${H.price}냥</button>`}</li>`; }).join('');
    const mach = Object.keys(MACHINES).map((m) => { const M = MACHINES[m], lock = M.lv > lv; return `<li class="${S.machines[m] || lock ? 'sold' : ''}"><div style="font-size:26px">${M.icon}</div><div class="grow"><b>${M.name}</b><span class="sub">${lock ? `농장 Lv ${M.lv}에 열려요` : S.machines[m] ? '공방에 있어요' : M.desc + ` · ${M.days}일`}</span></div>${S.machines[m] || lock ? '' : `<button class="btn small primary" data-act="mach" data-id="${m}" ${S.money >= M.price ? '' : 'disabled'}>${M.price}냥</button>`}</li>`; }).join('');
    body = `<ul class="list">${row}${homes}${mach}</ul>`;
  } else {
    body = `<ul class="list">${UPGRADES.map((U) => { const lock = U.lv > lv; return `<li class="${S.up[U.id] || lock ? 'sold' : ''}"><div style="font-size:26px">${U.icon}</div><div class="grow"><b>${U.name}</b><span class="sub">${lock ? `농장 Lv ${U.lv}에 열려요` : S.up[U.id] ? '가지고 있어요' : U.desc}</span></div>${S.up[U.id] || lock ? '' : `<button class="btn small primary" data-act="up" data-id="${U.id}" ${S.money >= U.price ? '' : 'disabled'}>${U.price}냥</button>`}</li>`; }).join('')}</ul>`;
  }
  show(`<div class="head"><h2>🛒 마을 가게</h2><span class="gold" style="font-weight:800">🪙 ${S.money.toLocaleString()}</span><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <div class="tabs">${tabs.map(([k, n]) => `<button class="tab" data-act="tab" data-k="${k}" aria-pressed="${k === tab}">${n}</button>`).join('')}</div>${body}`, 'narrow');
  const done = (ok) => { if (ok) { sfx.coin(); persist(); hud(); shopModal(tab); } };
  bind({
    back: resume, tab: (b) => shopModal(b.dataset.k),
    seed: (b) => { const ok = F.buySeed(S, b.dataset.id, +b.dataset.n); if (ok) app.seed = b.dataset.id; done(ok); },
    hay: (b) => done(F.buyHay(S, +b.dataset.n)),
    animal: (b) => done(F.buyAnimal(S, b.dataset.id)),
    row: () => done(F.buyRow(S)), home: (b) => done(F.buyHome(S, b.dataset.id)),
    mach: (b) => done(F.buyMachine(S, b.dataset.id)), up: (b) => { done(F.buyUpgrade(S, b.dataset.id)); }
  });
}

function shipModal() {
  const S = app.S; app.mode = 'menu';
  const keys = Object.keys(S.inv).sort((a, b) => F.itemInfo(b).sell - F.itemInfo(a).sell);
  const total = keys.reduce((s, k) => s + F.itemInfo(k).sell * S.inv[k], 0);
  const need = new Set(S.orders.map((o) => o.key));
  show(`<div class="head"><h2>📦 출하함</h2><span class="gold" style="font-weight:800">🪙 ${S.money.toLocaleString()}</span><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    ${keys.length ? `<ul class="list">${keys.map((k) => { const I = F.itemInfo(k); return `<li><div style="font-size:26px">${I.icon}</div><div class="grow"><b>${I.name} ×${S.inv[k]}</b><span class="sub">하나에 ${I.sell}냥${need.has(k) ? ' · <span style="color:var(--pink)">주문에 필요해요</span>' : ''}</span></div><div class="btns"><button class="btn small" data-act="sell" data-k="${k}" data-n="1">1개</button><button class="btn small primary" data-act="sell" data-k="${k}" data-n="999">모두 ${(I.sell * S.inv[k]).toLocaleString()}</button></div></li>`; }).join('')}</ul>
    <button class="btn gold block" data-act="all" style="margin-top:10px">주문에 필요한 것 빼고 모두 팔기</button>` : '<p class="muted">팔 물건이 없어요. 작물을 거두거나 동물을 돌봐요.</p>'}`, 'narrow');
  bind({
    back: resume,
    sell: (b) => { const v = F.sell(S, b.dataset.k, +b.dataset.n); if (v) { sfx.coin(); persist(); hud(); } shipModal(); },
    all: () => { let v = 0; for (const k of Object.keys(S.inv)) if (!need.has(k)) v += F.sell(S, k, 999); if (v) { sfx.coin(); toast(`+${v.toLocaleString()}냥`); persist(); hud(); } shipModal(); }
  });
}
function toast(m) { if (window.Syasi) Syasi.toast(m); }

function orderModal() {
  const S = app.S; app.mode = 'menu';
  show(`<div class="head"><h2>📋 마을 주문</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    ${S.orders.length ? `<ul class="list">${S.orders.map((o, i) => { const I = F.itemInfo(o.key), have = S.inv[o.key] || 0; return `<li><canvas class="vb" data-p="${o.pal}"></canvas><div class="grow"><b>${o.who}: ${I.icon} ${I.name} ${o.n}개</b><span class="sub">가진 것 ${have}/${o.n} · ${o.days}일 남음</span></div><button class="btn small ${have >= o.n ? 'primary' : ''}" data-act="give" data-i="${i}" ${have >= o.n ? '' : 'disabled'}>${o.reward}냥</button></li>`; }).join('')}</ul>` : '<p class="muted">지금은 주문이 없어요. 내일 또 와 봐요.</p>'}
    <p class="muted" style="font-size:12.5px;margin:10px 0 0">주문은 그냥 파는 것보다 훨씬 많이 줘요. 끝낸 주문 ${S.ordersDone}개.</p>`, 'narrow');
  document.querySelectorAll('canvas.vb').forEach((c) => paint(c, 40, 40, (x) => drawBust(x, PALETTES[c.dataset.p], 20, 40, 40, {})));
  bind({ back: resume, give: (b) => { const v = F.deliver(S, +b.dataset.i); if (v) { sfx.win(); toast(`고마워요! +${v}냥`); persist(); hud(); } orderModal(); } });
}

function homeModal(h) {
  const S = app.S; app.mode = 'menu';
  const H = HOMES[h];
  if (!S.homes[h]) {
    const lock = H.lv > F.level(S);
    show(`<div class="head"><h2>${H.icon} ${H.name}</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
      <p class="lead" style="text-align:left">${lock ? `농장 Lv ${H.lv}가 되면 지을 수 있어요.` : `${H.name}을 지으면 ${Object.values(ANIMALS).filter((a) => a.home === h).map((a) => a.name).join('·')}을 키울 수 있어요. (${H.cap}마리)`}</p>
      ${lock ? '' : `<button class="btn primary block" data-act="build" ${S.money >= H.price ? '' : 'disabled'}>${H.price}냥에 짓기</button>`}`, 'narrow');
    bind({ back: resume, build: () => { if (F.buyHome(S, h)) { sfx.up(); persist(); hud(); homeModal(h); } } });
    return;
  }
  const list = S.animals.map((a, i) => ({ a, i })).filter(({ a }) => ANIMALS[a.type].home === h);
  show(`<div class="head"><h2>${H.icon} ${H.name}</h2><span class="muted" style="font-weight:700">🌾 건초 ${S.hay}</span><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    ${list.length ? `<ul class="list">${list.map(({ a, i }) => { const A = ANIMALS[a.type], P = F.itemInfo(A.product); return `<li><div style="font-size:28px">${A.icon}</div><div class="grow"><b>${a.name} <span style="color:var(--pink);font-size:12px">${'♥'.repeat(Math.ceil(a.love / 2))}</span></b><span class="sub">${a.ready ? `${P.icon} ${P.name}이 있어요!` : a.hungry ? '배고파요… 건초가 필요해요' : '내일 아침을 기다려요'}</span></div><button class="btn small ${a.ready ? 'primary' : ''}" data-act="col" data-i="${i}">${a.ready ? '줍기 ⚡1' : '쓰다듬기'}</button></li>`; }).join('')}</ul>` : '<p class="muted">아직 동물이 없어요.</p>'}
    <div class="btns two" style="margin-top:10px"><button class="btn" data-act="hay">🌾 건초 사기</button><button class="btn primary" data-act="buy">동물 사기</button></div>`, 'narrow');
  bind({
    back: resume, hay: () => shopModal('animal'), buy: () => shopModal('animal'),
    col: (b) => { const r = F.collectAnimal(S, +b.dataset.i); if (r.r === 'collect') { sfx.coin(); persist(); hud(); } else if (r.r === 'pet') beep(700, 0.1, { type: 'sine', vol: 0.06 }); else if (r.r === 'tired') toast('기력이 없어요. 잠을 자요.'); homeModal(h); }
  });
}

function workshopModal() {
  const S = app.S; app.mode = 'menu';
  const ids = Object.keys(MACHINES);
  show(`<div class="head"><h2>🔨 공방</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
    <ul class="list">${ids.map((m) => {
      const M = MACHINES[m], st = S.machines[m];
      if (!st) return `<li class="sold"><div style="font-size:26px">${M.icon}</div><div class="grow"><b>${M.name}</b><span class="sub">${M.lv > F.level(S) ? `농장 Lv ${M.lv}에 열려요` : '가게에서 살 수 있어요'} · ${M.desc}</span></div></li>`;
      const ins = F.machineInputs(S, m);
      let right = '', sub = M.desc;
      if (st.out) { const I = F.itemInfo(st.out); sub = `${I.icon} ${I.name} 완성!`; right = `<button class="btn small primary" data-act="take" data-m="${m}">꺼내기</button>`; }
      else if (st.input) { const I = F.itemInfo(st.input); sub = `${I.name} 만드는 중… ${st.left}일 남음`; }
      else right = ins.length ? `<button class="btn small primary" data-act="put" data-m="${m}">넣기</button>` : '<span class="muted" style="font-size:12px">재료 없음</span>';
      return `<li><div style="font-size:26px">${M.icon}</div><div class="grow"><b>${M.name}</b><span class="sub">${sub}</span></div>${right}</li>`;
    }).join('')}</ul>
    <button class="btn block" data-act="shop" style="margin-top:10px">🛒 기계 사러 가기</button>`, 'narrow');
  bind({
    back: resume, shop: () => shopModal('build'),
    take: (b) => { const o = F.machineTake(S, b.dataset.m); if (o) { sfx.coin(); persist(); } workshopModal(); },
    put: (b) => {
      const m = b.dataset.m, ins = F.machineInputs(S, m);
      show(`<div class="head"><h2>${MACHINES[m].icon} 무엇을 넣을까요?</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div>
        <ul class="list">${ins.map((k) => { const I = F.itemInfo(k), O = F.itemInfo(F.machineOut(m, k)); return `<li><div style="font-size:24px">${I.icon}</div><div class="grow"><b>${I.name} ×${S.inv[k]}</b><span class="sub">→ ${O.icon} ${O.name} (${O.sell}냥)</span></div><button class="btn small primary" data-act="in" data-k="${k}">넣기</button></li>`; }).join('')}</ul>`, 'narrow');
      bind({ back: workshopModal, in: (bb) => { if (F.machinePut(S, m, bb.dataset.k)) { beep(500, 0.12, { type: 'triangle', vol: 0.08 }); persist(); } workshopModal(); } });
    }
  });
}

function sleepNow() {
  const S = app.S;
  if (app.mode !== 'play') return;
  app.mode = 'night'; app.night = 0;
  const lvBefore = F.level(S), seBefore = F.seasonOf(S);
  const rep = F.sleep(S); persist();
  sfx.click();
  setTimeout(() => {
    const se = F.seasonOf(S), lines = [];
    if (rep.ripe) lines.push(`🌾 작물 ${rep.ripe}개가 다 자랐어요!`);
    else if (rep.grown) lines.push(`🌱 작물 ${rep.grown}개가 쑥 자랐어요.`);
    if (rep.products) lines.push(`🥚 동물들이 선물을 ${rep.products}개 남겼어요.`);
    if (rep.hungry) lines.push(`🌾 건초가 없어서 ${rep.hungry}마리가 배고팠어요.`);
    if (rep.hayBought) lines.push(`🌾 자동 먹이통이 건초 ${rep.hayBought}개를 샀어요.`);
    for (const m of rep.made) lines.push(`${F.itemInfo(m).icon} ${F.itemInfo(m).name} 완성!`);
    if (rep.expired) lines.push(`📋 주문 ${rep.expired}개가 기한이 지났어요.`);
    if (rep.newOrders > 0) lines.push(`📋 새 주문이 들어왔어요!`);
    if (rep.newSeason != null) lines.unshift(`${SEASONS[se].icon} ${SEASONS[se].name}이 왔어요!${rep.dead ? ` 계절이 안 맞는 작물 ${rep.dead}개가 시들었어요.` : ''}`);
    if (rep.weather === 'rain') lines.push('🌧️ 비가 와서 밭에 물이 줘졌어요.');
    if (rep.weather === 'snow') lines.push('🌨️ 눈이 와서 밭이 촉촉해요.');
    if (S.up.sprinkler) lines.push('💦 스프링클러가 물을 줬어요.');
    show(`<div class="title"><div style="font-size:54px">${{ sun: '🌅', rain: '🌧️', snow: '🌨️' }[S.weather]}</div><h1>${F.yearOf(S)}년 ${SEASONS[se].name} ${F.dayInSeason(S)}일</h1>
      <p class="lead" style="text-align:left">${lines.length ? lines.join('<br>') : '조용한 밤이었어요.'}</p>
      ${F.level(S) > lvBefore ? `<p class="gain">농장 Lv ${F.level(S)}! 가게에 새 물건이 들어왔어요.</p>` : ''}
      <button class="btn primary block" data-act="ok">좋은 아침!</button></div>`, 'narrow');
    bind({ ok: resume });
    beep(660, 0.2, { type: 'sine', vol: 0.08 }); beep(880, 0.25, { type: 'sine', vol: 0.08, delay: 0.15 });
  }, 900);
}

// ───────────── 입력 ─────────────
function plotAt(x, y) {
  const L = app.L, c = Math.floor((x - L.fx) / L.ts), r = Math.floor((y - L.fy) / L.ts);
  if (c < 0 || c >= COLS || r < 0 || r >= MAX_ROWS) return -1;
  return r * COLS + c;
}
cvs.cv.addEventListener('pointerdown', (e) => {
  if (app.mode !== 'play') return;
  const x = e.clientX, y = e.clientY, S = app.S, L = app.L;
  for (const b of L.bld) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
    sfx.click();
    if (b.k === 'ship') shipModal(); else if (b.k === 'coop') homeModal('coop'); else if (b.k === 'barn') homeModal('barn'); else workshopModal();
    return;
  }
  const i = plotAt(x, y); if (i < 0) return;
  const cx = L.fx + (i % COLS + 0.5) * L.ts, cy = L.fy + (Math.floor(i / COLS) + 0.5) * L.ts;
  app.tx = cx; app.ty = cy + L.ts * 0.45;
  if (!F.plotOpen(S, i)) {
    if (Math.floor(i / COLS) === S.rows) {
      const pr = ROW_PRICE[S.rows];
      show(`<div class="head"><h2>밭 넓히기</h2><button class="x" data-act="back" aria-label="닫기">✕</button></div><p class="lead" style="text-align:left">풀밭을 갈아서 밭 한 줄(${COLS}칸)을 더 만들까요?</p><button class="btn primary block" data-act="buy" ${S.money >= pr ? '' : 'disabled'}>${pr}냥에 넓히기</button>`, 'narrow');
      app.mode = 'menu';
      bind({ back: resume, buy: () => { if (F.buyRow(S)) { sfx.up(); persist(); } resume(); } });
    }
    return;
  }
  const r = F.tapPlot(S, i, app.seed);
  const fx = (t, col) => app.fx.push({ x: cx, y: cy - L.ts * 0.3, t: 0, text: t, col });
  if (r.r === 'plant') { beep(440, 0.06, { type: 'triangle', vol: 0.06 }); fx('🌱'); }
  else if (r.r === 'water') { noise(0.15, { freq: 2400, vol: 0.05 }); fx('💧'); }
  else if (r.r === 'harvest') { sfx.pop(); fx(`${CROPS[r.item].icon}+1`); }
  else if (r.r === 'clear') { noise(0.1, { freq: 600, vol: 0.05 }); }
  else if (r.r === 'tired') { toast('기력이 없어요. 😴 잠을 자요.'); beep(200, 0.1, { vol: 0.05 }); }
  else if (r.r === 'noseed') { toast('씨앗이 없어요. 🌱 버튼으로 고르거나 가게에서 사요.'); }
  else if (r.r === 'season') { toast(`${CROPS[app.seed].name}은 지금 계절에 못 심어요.`); }
  else if (r.r === 'wet') { fx('촉촉!'); }
  if (r.r !== 'wet' && r.r !== 'noseed' && r.r !== 'season') persist();
  hud();
});
$('seedBtn').onclick = () => { if (app.mode === 'play') { app.mode = 'menu'; seedModal(); } };
$('shopBtn').onclick = () => { if (app.mode === 'play') shopModal('seed'); };
$('orderBtn').onclick = () => { if (app.mode === 'play') orderModal(); };
$('sleepBtn').onclick = () => sleepNow();
window.addEventListener('keydown', (e) => {
  if (app.mode !== 'play') return;
  if (e.code === 'KeyZ' || e.code === 'Enter') sleepNow();
});

// ───────────── 그리기 ─────────────
function drawPlant(x, y, ts, p, t) {
  const Cr = CROPS[p.crop], k = p.ripe ? 1 : p.age / Cr.days, s = ts / 60;
  if (p.dead) { ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(x, y + 10 * s); ctx.lineTo(x - 6 * s, y - 8 * s); ctx.moveTo(x, y + 10 * s); ctx.lineTo(x + 7 * s, y - 4 * s); ctx.stroke(); return; }
  const sw = Math.sin(t * 2 + x) * 0.06;
  ctx.save(); ctx.translate(x, y + 12 * s); ctx.rotate(sw);
  if (k < 0.2) { ctx.fillStyle = '#6a4a2a'; ctx.beginPath(); ctx.ellipse(0, -2 * s, 4 * s, 3 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#6fbf6a'; ctx.beginPath(); ctx.ellipse(2 * s, -6 * s, 4 * s, 2 * s, -0.6, 0, Math.PI * 2); ctx.fill(); }
  else {
    const h = (8 + k * 22) * s;
    ctx.strokeStyle = '#4a9a4a'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
    ctx.fillStyle = Cr.shape === 'flower' || Cr.shape === 'tall' ? '#5aa85a' : '#6fbf6a';
    const leaves = 2 + Math.floor(k * 3);
    for (let i = 0; i < leaves; i++) { const ly = -h * (0.3 + i * 0.6 / leaves), sd = i % 2 ? 1 : -1; ctx.beginPath(); ctx.ellipse(sd * 7 * s, ly, 8 * s * (0.6 + k * 0.5), 4 * s, sd * -0.5, 0, Math.PI * 2); ctx.fill(); }
    if (p.ripe) {
      ctx.font = `${Math.round(24 * s)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
      const by = Math.sin(t * 3 + x) * 2 * s;
      ctx.fillText(Cr.icon, 0, -h - 6 * s + by);
    } else if (k > 0.6) {
      ctx.fillStyle = Cr.c; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(0, -h, 5 * s, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

function drawBuilding(b, t) {
  const S = app.S, se = F.seasonOf(S);
  ctx.save();
  ctx.fillStyle = 'rgba(26,20,48,.35)'; rr(ctx, b.x + 3, b.y + 4, b.w, b.h, 12); ctx.fill();
  const own = b.k === 'ship' || b.k === 'shop' || S.homes[b.k];
  ctx.fillStyle = own ? ({ ship: '#8a5a32', coop: '#c0506a', barn: '#a04a3a', shop: '#5a4a8a' }[b.k]) : 'rgba(255,255,255,.12)';
  rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
  if (!own) { ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.stroke(); ctx.setLineDash([]); }
  // 지붕
  if (own) { ctx.fillStyle = 'rgba(0,0,0,.18)'; rr(ctx, b.x, b.y, b.w, b.h * 0.28, 12); ctx.fill(); }
  const cx = b.x + b.w / 2, fs = Math.min(b.h * 0.34, b.w * 0.3);
  ctx.font = `${Math.round(fs)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
  if (b.k === 'ship') {
    ctx.fillText('📦', cx, b.y + b.h * 0.46);
    const n = Object.values(S.inv).reduce((a, v) => a + v, 0);
    if (n) badge(b.x + b.w - 12, b.y + 12, n);
    label(ctx, '출하함', cx, b.y + b.h - 13, { size: 12 });
  } else if (b.k === 'shop') {
    ctx.fillText('🔨', cx, b.y + b.h * 0.46);
    const done = Object.values(S.machines).filter((m) => m.out).length;
    if (done) badge(b.x + b.w - 12, b.y + 12, done);
    label(ctx, '공방', cx, b.y + b.h - 13, { size: 12 });
  } else {
    const H = HOMES[b.k];
    if (!S.homes[b.k]) { ctx.globalAlpha = 0.5; ctx.fillText(H.icon, cx, b.y + b.h * 0.46); ctx.globalAlpha = 1; label(ctx, H.lv > F.level(S) ? `Lv ${H.lv}` : `${H.price}냥`, cx, b.y + b.h - 13, { size: 12, color: C.muted }); }
    else {
      const list = S.animals.filter((a) => ANIMALS[a.type].home === b.k);
      const afs = Math.min(b.h * 0.26, b.w * 0.22);
      ctx.font = `${Math.round(afs)}px sans-serif`;
      list.forEach((a, i) => {
        const ax = b.x + b.w * (0.2 + (i % 2) * 0.5) + Math.sin(t * 0.8 + i * 2) * b.w * 0.08, ay = b.y + b.h * (0.42 + Math.floor(i / 2) * 0.26) + Math.abs(Math.sin(t * 3 + i)) * -2;
        ctx.fillText(ANIMALS[a.type].icon, ax + afs * 0.5, ay);
        if (a.ready) { ctx.font = `${Math.round(afs * 0.6)}px sans-serif`; ctx.fillText(F.itemInfo(ANIMALS[a.type].product).icon, ax + afs * 1.1, ay - afs * 0.5); ctx.font = `${Math.round(afs)}px sans-serif`; }
      });
      if (!list.length) { ctx.globalAlpha = 0.5; ctx.fillText(H.icon, cx, b.y + b.h * 0.46); ctx.globalAlpha = 1; }
      const ready = list.filter((a) => a.ready).length;
      if (ready) badge(b.x + b.w - 12, b.y + 12, ready);
      label(ctx, H.name, cx, b.y + b.h - 13, { size: 12 });
    }
  }
  ctx.restore();
}
function badge(x, y, n) { ctx.fillStyle = C.accent; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill(); label(ctx, String(n), x, y + 1, { size: 11, stroke: false }); }

function draw() {
  const S = app.S, W = cvs.W, H = cvs.H, L = app.L, t = app.t;
  const se = S ? F.seasonOf(S) : 0, SE = SEASONS[se];
  ctx.fillStyle = SE.grass[0]; ctx.fillRect(0, 0, W, H);
  // 풀 무늬
  ctx.fillStyle = SE.grass[1];
  for (let i = 0; i < 70; i++) { const x = (i * 97.3) % W, y = (i * 53.7 + 30) % H; ctx.beginPath(); ctx.ellipse(x, y, 10, 4, 0, 0, Math.PI * 2); ctx.fill(); }
  if (!S || !L) return;
  // 밭
  const ts = L.ts;
  ctx.fillStyle = 'rgba(60,40,20,.25)'; rr(ctx, L.fx - 8, L.fy - 8, ts * COLS + 16, ts * MAX_ROWS + 16, 14); ctx.fill();
  for (let i = 0; i < COLS * MAX_ROWS; i++) {
    const c = i % COLS, r = Math.floor(i / COLS), x = L.fx + c * ts, y = L.fy + r * ts, p = S.plots[i];
    if (!F.plotOpen(S, i)) {
      ctx.fillStyle = r === S.rows ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.06)'; rr(ctx, x + 3, y + 3, ts - 6, ts - 6, 8); ctx.fill();
      if (r === S.rows && c === 0) label(ctx, `밭 넓히기 ${ROW_PRICE[S.rows]}냥`, L.fx + ts * COLS / 2, y + ts / 2, { size: 13, color: '#fff' });
      continue;
    }
    ctx.fillStyle = p.water ? '#5a3a24' : '#8a6040'; rr(ctx, x + 3, y + 3, ts - 6, ts - 6, 8); ctx.fill();
    ctx.strokeStyle = p.water ? 'rgba(0,0,0,.2)' : 'rgba(0,0,0,.12)'; ctx.lineWidth = 2;
    for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x + 8, y + k * ts / 3); ctx.lineTo(x + ts - 8, y + k * ts / 3); ctx.stroke(); }
    if (p.water) { ctx.fillStyle = 'rgba(143,196,240,.25)'; rr(ctx, x + 3, y + 3, ts - 6, ts - 6, 8); ctx.fill(); }
    if (p.crop) drawPlant(x + ts / 2, y + ts / 2, ts, p, t);
    if (p.crop && !p.water && !p.ripe && !p.dead) { ctx.font = `${Math.round(ts * 0.2)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 4); ctx.fillText('💧', x + ts - ts * 0.2, y + ts * 0.22); ctx.globalAlpha = 1; }
  }
  for (const b of L.bld) drawBuilding(b, t);
  // 포코
  const dx = app.tx - app.px, dy = app.ty - app.py, d = Math.hypot(dx, dy);
  const walking = d > 2;
  if (walking) { const sp = Math.min(d, 420 * app.dt); app.px += dx / d * sp; app.py += dy / d * sp; app.face = dx < 0; }
  drawChibi(ctx, HERO, app.px, app.py, Math.min(70, ts * 1.15), { t, walk: walking, flip: app.face, arms: walking ? 'down' : 'front' });
  // 날씨
  if (S.weather === 'rain') { ctx.strokeStyle = 'rgba(180,210,255,.5)'; ctx.lineWidth = 1.5; for (let i = 0; i < 60; i++) { const x = (i * 71 + t * 300) % (W + 40) - 20, y = (i * 113 + t * 700) % H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 12); ctx.stroke(); } }
  if (S.weather === 'snow') { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 50; i++) { const x = (i * 71 + Math.sin(t + i) * 20) % W, y = (i * 113 + t * 60) % H; ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill(); } }
  // 효과 글자
  for (const f of app.fx) { ctx.globalAlpha = 1 - f.t; label(ctx, f.text, f.x, f.y - f.t * 30, { size: 18, color: f.col || '#fff' }); ctx.globalAlpha = 1; }
  // 밤
  if (app.mode === 'night') { app.night = Math.min(1, app.night + app.dt * 1.5); ctx.fillStyle = `rgba(10,6,30,${app.night * 0.8})`; ctx.fillRect(0, 0, W, H); label(ctx, '쿨쿨…', W / 2, H / 2, { size: 30, color: C.gold }); }
}

loop((dt) => {
  app.t += dt; app.dt = dt;
  for (const f of app.fx) f.t += dt * 1.2;
  app.fx = app.fx.filter((f) => f.t < 1);
  cvs.begin();
  draw();
});

ready = true; layout();
titleScreen();
