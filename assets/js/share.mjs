// 게임 결과 공유 (2026-12-17): 기록 그림 카드를 만들어 휴대폰은 공유 창, 아니면 미리보기 + 저장/링크 복사.
// 사용: import('…/assets/js/share.mjs').then(m => m.shareResult({ record: '32층' }))
//  - record: 이번 판 기록 문구 (없으면 catalog의 내 최고 기록)
//  - label: 기록 위 작은 글씨 (기본 '이번 기록' / '내 최고 기록')
// 홈 버튼(home-button.js) 옆 📤 버튼이 이걸 부르고, 결과 화면이 있는 게임은 '결과 공유' 버튼에서 부른다.
import { drawChibi, PALETTES, rr } from '../kemo/char.js';

const ROOT = new URL('../../', import.meta.url);
const SITE = 'https://syasidev.github.io/';

function L() { return (window.Syasi && Syasi.lang) || 'ko'; }
function T(ko, en, ja, zh) { return window.Syasi && Syasi.t ? Syasi.t(ko, en, ja, zh) : ko; }

function loadScript(path, test) {
  if (test()) return Promise.resolve();
  return new Promise((ok) => {
    const s = document.createElement('script');
    s.src = new URL(path, ROOT).href;
    s.onload = s.onerror = () => ok();
    document.head.appendChild(s);
  });
}
async function ready() {
  await loadScript('assets/js/catalog.js', () => window.CATALOG);
  await loadScript('assets/js/formats.js', () => window.KemoFormats);
  if (L() === 'ja' || L() === 'zh') await loadScript('assets/js/i18n.js', () => window.KEMO_I18N);
}

// 지금 페이지의 catalog 항목
function current() {
  const path = location.pathname.replace(/index\.html$/, '');
  const items = (window.CATALOG && CATALOG.items) || [];
  return items.find((it) => path.endsWith('/' + it.href)) || null;
}

const NABI = { animal: 'cat', hair: '#e8964a', hair2: '#c4733a', eye: '#5a3a2a', cloth: '#79c7b6' };
const ARI = { animal: 'gumiho', hair: '#f3f0f7', hair2: '#cfc6dc', eye: '#c23a6a', cloth: '#8a3a6a' };
const HEROES = [['미유', PALETTES.cat], ['코코', PALETTES.fox], ['루', PALETTES.wolf], ['보리', PALETTES.bear], ['토토', PALETTES.rabbit],
  ['콩이', PALETTES.dog], ['모모', PALETTES.hamster], ['포코', PALETTES.tanuki], ['나비', NABI], ['아리', ARI]];
function heroes(name) {
  for (const [n, p] of HEROES) if (name.startsWith(n + '의')) return [p];
  return [PALETTES.fox, PALETTES.cat, PALETTES.rabbit]; // 케모미미 ○○: 친구 여럿
}

function wrap(ctx, text, maxW) {
  const words = text.split(/(\s+)/), lines = [];
  let line = '';
  for (const w of words) {
    const t = line + w;
    if (ctx.measureText(t).width > maxW && line.trim()) { lines.push(line.trim()); line = w.trimStart(); } else line = t;
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}
function fit(ctx, text, weight, size, maxW) {
  const F = '"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Hiragino Sans","Microsoft YaHei",sans-serif';
  let s = size;
  do { ctx.font = `${weight} ${s}px ${F}`; s -= 4; } while (ctx.measureText(text).width > maxW && s > 20);
}

// 1080×1080 기록 카드
function drawCard(it, name, label, record) {
  const W = 1080, H = 1080;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#120d26'); g.addColorStop(0.6, '#1a1430'); g.addColorStop(1, '#2a2147');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // 별
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) {
    x.globalAlpha = 0.25 + rnd() * 0.6; x.fillStyle = rnd() < 0.15 ? '#ffd27a' : '#f3efff';
    x.beginPath(); x.arc(rnd() * W, rnd() * H * 0.75, 1 + rnd() * 2.4, 0, 7); x.fill();
  }
  x.globalAlpha = 1;
  // 달
  x.fillStyle = '#ffd27a'; x.beginPath(); x.arc(985, 70, 40, 0, 7); x.fill();
  x.fillStyle = '#120d26'; x.beginPath(); x.arc(1002, 58, 36, 0, 7); x.fill();
  // 판
  x.fillStyle = 'rgba(42,33,71,.78)'; rr(x, 70, 120, W - 140, 560, 40); x.fill();
  x.strokeStyle = '#3f3466'; x.lineWidth = 4; x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'middle';
  fit(x, '', 700, 34, 900);
  x.fillStyle = '#ff9fc0'; x.fillText('🐾 ' + T('케모미미 프렌즈', 'Kemomimi Friends', 'ケモミミフレンズ', '兽耳朋友'), W / 2, 70);
  // 게임 이름
  x.font = '96px sans-serif'; x.fillText(it ? it.emoji : '🎮', W / 2, 230);
  fit(x, name, 800, 68, 860);
  x.fillStyle = '#f3efff'; x.fillText(name, W / 2, 340);
  if (record) {
    fit(x, label, 600, 36, 800);
    x.fillStyle = '#b3a8d4'; x.fillText(label, W / 2, 440);
    fit(x, record, 900, 120, 860);
    x.fillStyle = '#ffd27a'; x.fillText(record, W / 2, 550);
  } else {
    fit(x, label, 700, 52, 860);
    x.fillStyle = '#ffd27a'; x.fillText(label, W / 2, 500);
  }
  // 친구들
  const hs = heroes(it ? it.name : '');
  const pos = hs.length === 1 ? [W / 2] : [W / 2 - 210, W / 2, W / 2 + 210];
  x.fillStyle = 'rgba(255,159,192,.10)'; x.beginPath(); x.ellipse(W / 2, 950, 420, 60, 0, 0, 7); x.fill();
  hs.forEach((p, i) => drawChibi(x, p, pos[i], 960, hs.length === 1 ? 250 : 210, { t: 1 + i, arms: 'up', happy: true, flip: i === 2 }));
  // 주소
  x.font = '600 30px sans-serif'; x.fillStyle = '#b3a8d4';
  x.fillText('syasidev.github.io' + (it ? '/' + it.href.replace(/\/$/, '') : ''), W / 2, 1040);
  return cv;
}

let box;
function close() { if (box) { box.remove(); box = null; } }
function preview(cv, file, text, url) {
  close();
  box = document.createElement('div');
  box.className = 'syasi-share';
  box.innerHTML = `<style>
.syasi-share{position:fixed;inset:0;z-index:2147483600;background:rgba(10,7,22,.82);display:flex;align-items:center;justify-content:center;padding:16px;font:600 14px/1.4 "Pretendard Variable",Pretendard,-apple-system,sans-serif;color:#f3efff}
.syasi-share .in{background:#221a3b;border:1px solid #3f3466;border-radius:14px;padding:14px;max-width:420px;width:100%;text-align:center}
.syasi-share img{width:100%;border-radius:10px;display:block}
.syasi-share .row{display:flex;gap:8px;margin-top:12px}
.syasi-share button{flex:1;height:42px;border-radius:10px;border:1px solid #3f3466;background:#2a2147;color:#f3efff;font:inherit;cursor:pointer}
.syasi-share button.main{background:#e0588a;border-color:#e0588a}
</style><div class="in" role="dialog" aria-modal="true"><img alt=""><div class="row">
<button class="main" data-a="save">${T('이미지 저장', 'Save image', '画像を保存', '保存图片')}</button>
<button data-a="copy">${T('링크 복사', 'Copy link', 'リンクをコピー', '复制链接')}</button>
<button data-a="close">${T('닫기', 'Close', '閉じる', '关闭')}</button></div></div>`;
  box.querySelector('img').src = cv.toDataURL('image/png');
  ['pointerdown', 'mousedown', 'touchstart', 'keydown'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation()));
  box.addEventListener('click', (e) => {
    const a = e.target.closest('button')?.dataset.a;
    if (e.target === box || a === 'close') close();
    if (a === 'save') {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file); link.download = file.name;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    }
    if (a === 'copy') {
      const t = text + '\n' + url;
      if (window.Syasi && Syasi.copy) Syasi.copy(t);
      else navigator.clipboard?.writeText(t);
    }
  });
  document.body.appendChild(box);
}

export async function shareResult(o = {}) {
  await ready();
  const it = current();
  const tx = it && window.Syasi && Syasi.catText ? Syasi.catText(it.href) : null;
  const name = (tx && tx[0]) || (it ? it.name : document.title.split(' - ')[0]);
  let record = o.record || '', label = o.label || T('이번 기록', 'This run', '今回の記録', '本次记录');
  if (!record && it && window.KemoFormats && it.fmt) {
    const v = it.best ? (window.Syasi ? Syasi.get(it.best, null) : null) : KemoFormats.raw(it.bestKey, it.bestField);
    const f = KemoFormats.FORMATS[it.fmt];
    if (typeof v === 'number' && v > 0 && f) { record = f(v); label = o.label || T('내 최고 기록', 'My best', '自己ベスト', '我的最佳'); }
  }
  if (!record) label = T('같이 놀아요!', "Let's play together!", '一緒に遊ぼう!', '一起来玩吧!');
  const url = it ? SITE + it.href : location.href.split('#')[0];
  const text = record
    ? T(`${name}에서 ${record}! 너도 해 볼래?`, `${record} in ${name}! Can you beat it?`, `${name}で${record}! きみもやってみる?`, `我在${name}里取得了${record}! 你也来试试?`)
    : T(`${name} 같이 해요!`, `Play ${name} with me!`, `${name}、一緒に遊ぼう!`, `一起玩${name}吧!`);
  const cv = drawCard(it, name, label, record);
  const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
  const file = new File([blob], (it ? it.href.split('/')[1] : 'kemomimi') + '.png', { type: 'image/png' });
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], text: text + '\n' + url, title: name }); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  preview(cv, file, text, url);
}
