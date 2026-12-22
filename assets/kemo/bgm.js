// 케모미미 프렌즈 공용: 배경 음악 (파일 없이 WebAudio로 실시간 합성하는 칩튠)
// 곡 = { bpm, beat?: 4|3, inst?: {...}, d?: 기본 드럼, bars: [{ ch: '화음', m: '멜로디', b?: '베이스', d?: '드럼 패턴 이름' }] }
//   멜로디·베이스 칸: 'E5'(음) '-'(앞 음 이어서) '.'(쉼). 한 마디 칸 수는 4박이면 8(8분음)·16, 3박이면 6·12.
//   베이스를 안 쓰면 화음 뿌리음으로 통통 튀는 기본 베이스 (b: ''이면 베이스 없음).
// inst (곡마다 악기, 모두 생략 가능):
//   lead: 'pulse25'(기본)|'pulse12'|'square'|'triangle'|'sine'|'saw'|'organ'|'bell'
//   bass: 'triangle'(기본)|'square'|'sine'|'saw'   echo: 0~0.5 (메아리, 기본 0.32)   vib: 떨림 (기본 1)
//   swing: 0~0.35 (뒷박 8분음을 늦춤)   stac: 멜로디 길이 비율 (기본 0.92, 짧게 끊으려면 0.5)
//   arp: { oct: 5, rate: 1|2 (16분음 몇 칸마다), wave: 'triangle', vol: 0.5 } 화음을 펼친 반주
//   drum: 드럼 크기 (기본 1)
// 쓰는 법: const music = bgm(SONG); music.play(); music.pause(); music.resume(); music.stop(); bgmToggle()
// 게임 코드를 안 건드리는 자동 연결: autoMusic(SONG, { active?: () => 지금 음악을 틀지 })
//   active를 안 주면 #pauseBtn이 보이는 동안(=게임하는 중) 틀고, #pauseBtn이 없는 게임은 처음 누른 뒤부터 계속 튼다.
// 소리 끄기는 효과음과 따로: localStorage 'syasidev:bgm' = 'off'. 끄기/켜기 🎵 버튼은 왼쪽 위 홈 버튼 옆 (musicButton).
import { ctx } from './sound.js';

const KEY = 'syasidev:bgm';
let off = false;
try { off = localStorage.getItem(KEY) === 'off'; } catch (e) {}
const listeners = new Set();
export function bgmOn() { return !off; }
export function bgmToggle(v = off) {
  off = !v;
  try { localStorage.setItem(KEY, off ? 'off' : 'on'); } catch (e) {}
  listeners.forEach((f) => f(!off));
  return !off;
}
export function onBgmChange(f) { listeners.add(f); }

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midi(s) { // 'C#5' → 73
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(s); if (!m) return null;
  return NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12;
}
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
// 화음 이름 → 뿌리음(0~11)과 구성음 간격
function chord(c) {
  const m = /^([A-G])(#|b)?(m(?!aj)|dim|aug|sus4|sus2)?(maj7|7|6)?/.exec(c);
  const r = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const q = m[3] || '', ext = m[4] || '';
  const iv = q === 'm' ? [0, 3, 7] : q === 'dim' ? [0, 3, 6] : q === 'aug' ? [0, 4, 8] : q === 'sus4' ? [0, 5, 7] : q === 'sus2' ? [0, 2, 7] : [0, 4, 7];
  if (ext === '7') iv.push(q === 'dim' ? 9 : 10); else if (ext === 'maj7') iv.push(11); else if (ext === '6') iv.push(9);
  return { r: (r + 12) % 12, iv };
}
function rng(x) { let t = x >>> 0; return () => { t = (t + 0x6D2B79F5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const nm = (x) => NAMES[x % 12] + (Math.floor(x / 12) - 1);

// 드럼 패턴 (16분음 칸): k 킥, s 스네어, h 닫힌 하이햇, o 열린 하이햇, c 손뼉, t 째깍
const DRUMS = {
  beat: ['k...h...s...h.k.', 'h...h...h...h.o.'],
  busy: ['k.h.h.k.s.h.h.k.', 'hhhhhhhhhhhhhh.o'],
  fill: ['k...h...s.s.ssss', 'h...h...........'],
  soft: ['k.......h.......', '....h.......h...'],
  rock: ['k.h.s.h.k.k.s.h.', '....h.......h..o'],
  march: ['k...s...k...s.s.', 'h.h.h.h.h.h.h.h.'],
  shuffle: ['k..h..s..h..k..h', '................'],
  bossa: ['k..k..k.k..k..k.', '..t..t...t..t...'],
  train: ['k.hhk.hhk.hhk.hh', '....s.......s...'],
  clap: ['k...c...k...c...', '..h...h...h...h.'],
  tick: ['t...t...t...t...', '................'],
  dnb: ['k.h.s.hkh.k.s.h.', 'h.h.h.h.h.h.h.h.'],
  none: ['', ''],
  // 3박 (12칸)
  waltz: ['k...h...h...', '............'],
  waltz2: ['k...t...t...', '......h.....'],
  wsoft: ['k...........', '....t...t...']
};

const LEADV = { pulse25: 0.22, pulse12: 0.2, square: 0.15, triangle: 0.4, sine: 0.42, saw: 0.13, organ: 0.3, bell: 0.34 };

export function bgm(song, o = {}) {
  const vol = o.vol ?? song.vol ?? 0.055; // 효과음(약 0.02~0.17)보다 작게: 최고 약 0.07
  const I = song.inst || {};
  const beat = song.beat || 4, SPB = beat * 4; // 마디 칸 수
  // 한 바퀴(곡의 bars 전체)를 돌 때마다 편곡을 바꾼다 (같은 소리가 되풀이되는 느낌 줄이기, 2026-12-22):
  //  0 처음 그대로 · 1 화음 받침 선율 + 펼친 화음 + 드럼 한 단계 세게 · 2 쉬어 가기: 음색 바꾸고 긴 음을 화음 꾸밈음으로 채움, 드럼 약하게
  //  3 한 음(온음) 올려서 전부 겹쳐 연주 → 다시 0. 꾸밈음·필인은 바퀴마다 다른 난수라 똑같이 되풀이되지 않는다.
  //  song.calm: 드럼 세기는 안 바꿈 (조용한 곡)
  const UP = { soft: 'beat', beat: 'busy', clap: 'beat', march: 'march', rock: 'busy', wsoft: 'waltz', tick: 'tick', train: 'train', bossa: 'bossa', shuffle: 'shuffle', busy: 'busy', dnb: 'dnb', none: 'none', waltz: 'waltz' };
  const DOWN = { busy: 'beat', beat: 'soft', rock: 'beat', dnb: 'beat', march: 'soft', clap: 'soft', train: 'train', bossa: 'bossa', shuffle: 'soft', soft: 'soft', tick: 'tick', waltz: 'wsoft', wsoft: 'wsoft', none: 'none' };
  const ALT = { pulse25: 'triangle', pulse12: 'triangle', square: 'pulse12', triangle: 'pulse12', sine: 'bell', saw: 'pulse25', organ: 'bell', bell: 'triangle' };
  const tones = (C, lo, hi) => { const out = []; for (let n = lo; n <= hi; n++) if (C.iv.some((v) => (n - C.r - v) % 12 === 0)) out.push(n); return out; };
  function build(cycle) {
    const v = cycle % 4, rnd = rng(cycle * 7919 + song.bpm);
    const steps = []; // 16분음 칸마다 [{t, n, len, w?}]
    const tr = v === 3 ? 2 : 0;
    const lead = v === 2 ? (I.alt || ALT[I.lead || 'pulse25']) : null;
    const nbar = song.bars.length;
    song.bars.forEach((bar, bi) => {
      const base = steps.length;
      for (let i = 0; i < SPB; i++) steps.push([]);
      const C = chord(bar.ch);
      const line = (tok, kind, extra) => {
        const per = SPB / tok.length;
        tok.forEach((tk, i) => {
          if (tk === '-' || tk === '.') return;
          const n = typeof tk === 'number' ? tk : midi(tk); if (n == null) return;
          let len = 1; while (tok[i + len] === '-') len++;
          steps[base + Math.round(i * per)].push({ t: kind, n: n + tr, len: len * per, ...extra });
        });
      };
      // 멜로디 (쉬어 가기 바퀴에는 긴 음을 화음 꾸밈음으로)
      let mt = bar.m ? bar.m.trim().split(/\s+/) : [];
      if (v === 2 && mt.length) {
        mt = mt.slice();
        for (let i = 0; i < mt.length; i++) {
          const n = midi(mt[i]); if (n == null) continue;
          let L = 1; while (mt[i + L] === '-') L++;
          if (L >= 3 && rnd() < 0.7) {
            const T = tones(C, n - 12, n + 12), up = rnd() < 0.5;
            let k = T.indexOf(T.reduce((a2, b2) => Math.abs(b2 - n) < Math.abs(a2 - n) ? b2 : a2, T[0]));
            for (let j = 1; j < L - (rnd() < 0.5 ? 1 : 0); j++) { k = Math.max(0, Math.min(T.length - 1, k + (up ? 1 : -1))); mt[i + j] = T[k]; }
          }
          i += L - 1;
        }
      }
      line(mt, 'm', lead ? { w: lead } : {});
      // 받침 선율: 멜로디 음 아래 가장 가까운 화음 음 (3도 이상 아래)
      if ((v === 1 || v === 3) && mt.length) {
        const per = SPB / mt.length;
        mt.forEach((tk, i) => {
          const n = typeof tk === 'number' ? tk : midi(tk); if (n == null) return;
          let len = 1; while (mt[i + len] === '-') len++;
          const T = tones(C, n - 12, n - 3); if (!T.length) return;
          steps[base + Math.round(i * per)].push({ t: 'v', n: T[T.length - 1] + tr, len: len * per });
        });
      }
      const r = C.r + 36, fifth = r + (C.iv[2] ?? 7);
      const dflt = beat === 3 ? [nm(r), '.', nm(fifth), '.', nm(r + 12), '.'] : [nm(r), nm(r + 12), nm(r), nm(r + 12), nm(r), nm(r + 12), nm(fifth), nm(r + 12)];
      if (bar.b !== '') {
        let bt = bar.b ? bar.b.trim().split(/\s+/) : dflt;
        if (v === 2 && !bar.b) bt = beat === 3 ? [nm(r), '-', '-', '.', nm(fifth), '.'] : [nm(r), '-', '-', '.', nm(fifth), '-', '.', '.']; // 쉬어 가기: 느긋한 베이스
        line(bt, 'b');
      }
      const arp = I.arp || ((v === 1 || v === 3) ? (song.calm ? { oct: 5, rate: 2, wave: 'sine', vol: 0.25 } : { oct: 5, rate: 2, wave: 'pulse12', vol: 0.32 }) : null);
      if (arp && !(v === 2 && !I.arp)) {
        const oc = (arp.oct ?? 5) * 12 + 12, rate = arp.rate || 1;
        const ns = C.iv.map((x) => oc + C.r + x - 12), seq = [...ns, ...ns.slice(1, -1).reverse()];
        for (let i = 0, j = 0; i < SPB; i += rate, j++) steps[base + i].push({ t: 'a', n: seq[j % seq.length] + tr, len: rate, w: arp.wave || 'triangle', av: arp.vol ?? 0.5 });
      }
      // 드럼: 바퀴에 따라 세기, 8마디 끝에는 가끔 필인
      let dn = bar.d || song.d || (beat === 3 ? 'waltz' : 'beat');
      if (!song.calm && dn !== 'fill') { if (v === 1 || v === 3) dn = UP[dn] || dn; else if (v === 2) dn = DOWN[dn] || dn; }
      if (!song.calm && beat === 4 && (bi % 8 === 7) && dn !== 'fill' && rnd() < 0.5) dn = 'fill';
      if (!song.calm && beat === 4 && v === 0 && bi === nbar - 1 && cycle > 0) dn = 'fill';
      const [d1, d2] = DRUMS[dn] || DRUMS.none;
      for (let i = 0; i < SPB; i++) for (const c of [d1[i], d2[i]]) if (c && c !== '.') steps[base + i].push({ t: c });
    });
    return steps;
  }
  let cycle = 0, steps = build(0);

  const spb = 60 / song.bpm / 4; // 16분음 길이(초)
  const swing = (I.swing || 0) * spb * 2;
  let a = null, bus = null, echo = null, waves = {}, noiseBuf = null;
  let timer = null, pos = 0, next = 0, state = 'stop', wanted = false; // wanted: 게임이 지금 음악을 원함

  function pulseWave(duty) {
    const N = 32, re = new Float32Array(N), im = new Float32Array(N);
    for (let k = 1; k < N; k++) { re[k] = (2 / (k * Math.PI)) * Math.sin(2 * k * Math.PI * duty); im[k] = (2 / (k * Math.PI)) * (1 - Math.cos(2 * k * Math.PI * duty)); }
    return a.createPeriodicWave(re, im);
  }
  function setup() {
    a = o.ac || ctx(); if (!a) return false;
    if (bus) return true;
    bus = a.createGain(); bus.gain.value = 0; bus.connect(a.destination);
    // 반짝이는 메아리 (점8분음)
    echo = a.createDelay(1); echo.delayTime.value = Math.min(0.9, spb * 3);
    const fb = a.createGain(); fb.gain.value = 0.28; const eg = a.createGain(); eg.gain.value = I.echo ?? 0.32;
    echo.connect(fb); fb.connect(echo); echo.connect(eg); eg.connect(bus);
    waves.pulse25 = pulseWave(0.25); waves.pulse12 = pulseWave(0.125);
    // 오르간: 1·2·3·4배음
    waves.organ = a.createPeriodicWave(new Float32Array(6), new Float32Array([0, 1, 0.55, 0.3, 0.22, 0.1]));
    const n = Math.floor(a.sampleRate * 0.3); noiseBuf = a.createBuffer(1, n, a.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  function env(g, t, peak, len, rel = 0.03) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.005);
    g.gain.setValueAtTime(peak, t + Math.max(0.01, len - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  }
  function osc(kind, f) {
    const os = a.createOscillator();
    if (waves[kind]) os.setPeriodicWave(waves[kind]);
    else os.type = kind === 'saw' ? 'sawtooth' : kind === 'bell' ? 'sine' : kind;
    os.frequency.value = f;
    return os;
  }
  function voice(ev, t) {
    const dk = I.drum ?? 1;
    if (ev.t === 'm' || ev.t === 'a' || ev.t === 'v') { // 멜로디(메아리) / 펼친 화음·받침 선율(작게)
      const arp = ev.t !== 'm', kind = ev.t === 'v' ? 'triangle' : (ev.w || I.lead || 'pulse25');
      const len = ev.len * spb * (ev.t === 'a' ? 0.7 : (I.stac ?? 0.92)), g = a.createGain();
      const os = osc(kind, hz(ev.n));
      const peak = (LEADV[kind] || 0.22) * (ev.t === 'a' ? ev.av : ev.t === 'v' ? 0.4 : 1);
      let end = len;
      if (kind === 'bell') { // 종소리: 빨리 사라짐 + 높은 배음
        end = Math.max(len, 0.5);
        const o2 = osc('sine', hz(ev.n) * 2.76), g2 = a.createGain();
        env(g2, t, peak * 0.25, 0.18, 0.15); o2.connect(g2); g2.connect(bus); o2.start(t); o2.stop(t + 0.2);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + end);
      } else env(g, t, peak, len);
      if (!arp && kind !== 'bell' && len > 0.25 && (I.vib ?? 1) > 0) { const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 6; lg.gain.value = hz(ev.n) * 0.012 * (I.vib ?? 1); lfo.connect(lg); lg.connect(os.frequency); lfo.start(t + 0.12); lfo.stop(t + len); }
      os.connect(g); g.connect(bus); if (!arp) g.connect(echo);
      os.start(t); os.stop(t + end + 0.02);
    } else if (ev.t === 'b') { // 베이스
      const kind = I.bass || 'triangle', len = ev.len * spb * 0.8, os = osc(kind, hz(ev.n)), g = a.createGain();
      env(g, t, kind === 'triangle' ? 0.5 : kind === 'sine' ? 0.55 : kind === 'square' ? 0.18 : 0.15, len, 0.02); os.connect(g); g.connect(bus);
      os.start(t); os.stop(t + len + 0.02);
    } else if (ev.t === 'k') { // 킥
      const os = a.createOscillator(), g = a.createGain();
      os.type = 'sine'; os.frequency.setValueAtTime(150, t); os.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      env(g, t, 0.55 * dk, 0.14, 0.1); os.connect(g); g.connect(bus); os.start(t); os.stop(t + 0.16);
    } else if (ev.t === 't') { // 째깍 (나무 소리)
      const os = a.createOscillator(), g = a.createGain();
      os.type = 'square'; os.frequency.value = 1900;
      env(g, t, 0.05 * dk, 0.03, 0.025); os.connect(g); g.connect(bus); os.start(t); os.stop(t + 0.05);
    } else { // 스네어·손뼉·하이햇: 잡음
      const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      src.buffer = noiseBuf;
      const sn = ev.t === 's' || ev.t === 'c', len = ev.t === 'c' ? 0.09 : sn ? 0.13 : ev.t === 'o' ? 0.16 : 0.035;
      f.type = sn ? 'bandpass' : 'highpass'; f.frequency.value = ev.t === 'c' ? 1200 : sn ? 1800 : 7000;
      env(g, t, (sn ? 0.32 : 0.1) * dk, len, len * 0.8); src.connect(f); f.connect(g); g.connect(bus);
      src.start(t); src.stop(t + len + 0.02);
    }
  }
  const at = (i, t0) => t0 + (i % 4 === 2 ? swing : 0); // 스윙: 뒷박 8분음
  function pump() {
    if (state !== 'play') return;
    while (next < a.currentTime + 0.15) {
      if (next < a.currentTime - 0.05) next = a.currentTime + 0.02; // 탭이 멈췄다 돌아온 경우
      for (const ev of steps[pos]) voice(ev, at(pos, next));
      pos++; next += spb;
      if (pos >= steps.length) { pos = 0; cycle++; steps = build(cycle); }
    }
  }
  function fade(v, dur) {
    const t = a.currentTime; bus.gain.cancelScheduledValues(t);
    bus.gain.setValueAtTime(bus.gain.value, t); bus.gain.linearRampToValueAtTime(v, t + dur);
  }
  function start() {
    if (off || !setup()) return;
    state = 'play'; next = a.currentTime + 0.06;
    fade(vol, 0.3);
    clearInterval(timer); timer = setInterval(pump, 25); pump();
  }
  function halt(rewind) {
    if (rewind) { pos = 0; if (cycle) { cycle = 0; steps = build(0); } }
    if (state === 'play') { clearInterval(timer); timer = null; if (a) fade(0, 0.12); }
    state = rewind ? 'stop' : 'pause';
  }
  const api = {
    play() { wanted = true; pos = 0; if (cycle) { cycle = 0; steps = build(0); } start(); },     // 처음부터
    resume() { wanted = true; if (state !== 'play') start(); },
    pause() { wanted = false; halt(false); },        // 그 자리에서 멈춤
    stop() { wanted = false; halt(true); },          // 멈추고 처음으로
    get playing() { return state === 'play'; },
    get length() { return steps.length * spb; }, // 한 바퀴 길이(초). 편곡이 4바퀴마다 돌아옴
    get cycle() { return cycle; },
    // 시험용: o.ac(OfflineAudioContext)에 한 바퀴를 통째로 예약
    renderLoop(n = 1, from = 0) { setup(); bus.gain.value = vol; let t0 = 0.05; for (let c = from; c < from + n; c++) { const st = build(c); st.forEach((evs, i) => evs.forEach((ev) => voice(ev, t0 + at(i, i * spb)))); t0 += st.length * spb; } }
  };
  // 음악 끄기/켜기를 누르면 바로 반영
  onBgmChange((on) => { if (!on) halt(false); else if (wanted && state !== 'play') start(); });
  return api;
}

// ───────────── 🎵 버튼 (왼쪽 위 홈 버튼 옆) ─────────────
export function musicButton() {
  const old = document.querySelector('.syasi-bgm');
  if (old) return old;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'syasi-home syasi-bgm';
  b.setAttribute('aria-label', '배경 음악 끄기/켜기'); b.title = '배경 음악';
  const paint = () => { b.textContent = off ? '🔇' : '🎵'; b.style.opacity = off ? '.5' : ''; b.setAttribute('aria-pressed', off ? 'false' : 'true'); };
  ['pointerdown', 'mousedown', 'touchstart'].forEach((t) => b.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
  b.addEventListener('click', (e) => { e.stopPropagation(); b.blur(); bgmToggle(); });
  b.addEventListener('keydown', (e) => e.stopPropagation());
  onBgmChange(paint); paint();
  let tries = 0;
  (function place() {
    const bar = document.querySelector('.syasi-homebar');
    if (bar) { bar.appendChild(b); return; }
    if (++tries < 40) { setTimeout(place, 50); return; }
    // 홈 버튼이 없는 페이지: 혼자 왼쪽 위
    b.style.cssText += ';position:fixed;top:max(8px,env(safe-area-inset-top));left:12px;z-index:2147483000;width:32px;height:32px;border-radius:10px;border:1px solid rgba(255,159,192,.35);background:rgba(28,21,48,.82);color:#fff';
    document.body.appendChild(b);
  })();
  return b;
}

// ───────────── 게임 코드를 안 건드리는 자동 연결 ─────────────
export function autoMusic(song, o = {}) {
  const music = bgm(song, o);
  musicButton();
  let touched = false, on = false, stoppedAt = 0;
  const pb = () => document.getElementById('pauseBtn');
  const active = o.active || (pb()
    ? () => { const p = pb(); return !!p && !p.hidden && getComputedStyle(p).display !== 'none'; }
    : () => true);
  function update() {
    let ok = false;
    try { ok = !!active(); } catch (e) {}
    const want = touched && !document.hidden && ok;
    if (want && !on) {
      on = true;
      // 오래 쉬었으면 (판이 끝나고 새로 시작) 처음부터
      if (stoppedAt && performance.now() - stoppedAt > 20000) music.play(); else music.resume();
    } else if (!want && on) { on = false; stoppedAt = performance.now(); music.pause(); }
  }
  const touch = () => { if (!touched) { touched = true; ctx(); } setTimeout(update, 30); };
  addEventListener('pointerdown', touch, true); addEventListener('keydown', touch, true);
  document.addEventListener('visibilitychange', update);
  if (pb()) new MutationObserver(update).observe(pb(), { attributes: true });
  setInterval(update, 400);
  window.__music = music;
  return music;
}
