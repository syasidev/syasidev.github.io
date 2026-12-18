// 케모미미 프렌즈 공용: 배경 음악 (파일 없이 WebAudio로 실시간 합성하는 칩튠)
// 곡 = { bpm, bars: [{ ch: '화음', m: '8분음 8칸 멜로디', b?: '8분음 8칸 베이스', d?: '드럼 패턴 이름' }] }
//   멜로디·베이스 칸: 'E5'(음) '-'(앞 음 이어서) '.'(쉼). 베이스를 안 쓰면 화음 뿌리음으로 통통 튀는 기본 베이스.
// 쓰는 법: const music = bgm(SONG); music.play(); music.pause(); music.resume(); music.stop(); bgmToggle()
// 소리 끄기는 효과음과 따로: localStorage 'syasidev:bgm' = 'off'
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
// 화음 이름 → 뿌리음 (베이스 2옥타브)
const CHORD = (c) => { const m = /^([A-G])(#|b)?/.exec(c); return NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 36; };

// 드럼 패턴 (16분음 16칸): k 킥, s 스네어, h 닫힌 하이햇, o 열린 하이햇
const DRUMS = {
  beat: ['k...h...s...h.k.', 'h...h...h...h.o.'],
  busy: ['k.h.h.k.s.h.h.k.', 'hhhhhhhhhhhhhh.o'],
  fill: ['k...h...s.s.ssss', 'h...h...........'],
  soft: ['k.......h.......', '....h.......h...'],
  none: ['................', '................']
};

export function bgm(song, o = {}) {
  const vol = o.vol ?? 0.055; // 효과음(약 0.02~0.17)보다 작게: 최고 약 0.07
  const steps = []; // 16분음 칸마다 [{t:'m'|'b'|'k'|'s'|'h'|'o', n, len}]
  song.bars.forEach((bar) => {
    const base = steps.length;
    for (let i = 0; i < 16; i++) steps.push([]);
    const line = (str, kind, dflt) => {
      const tok = str ? str.trim().split(/\s+/) : dflt;
      const per = 16 / tok.length;
      tok.forEach((tk, i) => {
        if (tk === '-' || tk === '.') return;
        const n = midi(tk); if (n == null) return;
        let len = 1; while (tok[i + len] === '-') len++;
        steps[base + i * per].push({ t: kind, n, len: len * per });
      });
    };
    line(bar.m, 'm');
    const r = CHORD(bar.ch);
    const nm = (x) => ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][x % 12] + (Math.floor(x / 12) - 1);
    line(bar.b, 'b', [nm(r), nm(r + 12), nm(r), nm(r + 12), nm(r), nm(r + 12), nm(r + 7), nm(r + 12)]);
    const [d1, d2] = DRUMS[bar.d || 'beat'];
    for (let i = 0; i < 16; i++) for (const c of [d1[i], d2[i]]) if (c !== '.') steps[base + i].push({ t: c });
  });

  const spb = 60 / song.bpm / 4; // 16분음 길이(초)
  let a = null, bus = null, echo = null, pulse = null, noiseBuf = null;
  let timer = null, pos = 0, next = 0, state = 'stop', wanted = false; // wanted: 게임이 지금 음악을 원함

  function setup() {
    a = o.ac || ctx(); if (!a) return false;
    if (bus) return true;
    bus = a.createGain(); bus.gain.value = 0; bus.connect(a.destination);
    // 반짝이는 메아리 (점8분음)
    echo = a.createDelay(1); echo.delayTime.value = spb * 3;
    const fb = a.createGain(); fb.gain.value = 0.28; const eg = a.createGain(); eg.gain.value = 0.32;
    echo.connect(fb); fb.connect(echo); echo.connect(eg); eg.connect(bus);
    // 25% 펄스파
    const N = 32, re = new Float32Array(N), im = new Float32Array(N);
    for (let k = 1; k < N; k++) { re[k] = (2 / (k * Math.PI)) * Math.sin(2 * k * Math.PI * 0.25); im[k] = (2 / (k * Math.PI)) * (1 - Math.cos(2 * k * Math.PI * 0.25)); }
    pulse = a.createPeriodicWave(re, im);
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
  function voice(ev, t) {
    if (ev.t === 'm') { // 멜로디: 펄스파 + 살짝 떨림 + 메아리
      const len = ev.len * spb * 0.92, os = a.createOscillator(), g = a.createGain();
      os.setPeriodicWave(pulse); os.frequency.value = hz(ev.n);
      if (len > 0.25) { const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 6; lg.gain.value = hz(ev.n) * 0.012; lfo.connect(lg); lg.connect(os.frequency); lfo.start(t + 0.12); lfo.stop(t + len); }
      env(g, t, 0.22, len); os.connect(g); g.connect(bus); g.connect(echo);
      os.start(t); os.stop(t + len + 0.02);
    } else if (ev.t === 'b') { // 베이스: 세모파
      const len = ev.len * spb * 0.8, os = a.createOscillator(), g = a.createGain();
      os.type = 'triangle'; os.frequency.value = hz(ev.n);
      env(g, t, 0.5, len, 0.02); os.connect(g); g.connect(bus);
      os.start(t); os.stop(t + len + 0.02);
    } else if (ev.t === 'k') { // 킥
      const os = a.createOscillator(), g = a.createGain();
      os.type = 'sine'; os.frequency.setValueAtTime(150, t); os.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      env(g, t, 0.55, 0.14, 0.1); os.connect(g); g.connect(bus); os.start(t); os.stop(t + 0.16);
    } else { // 스네어·하이햇: 잡음
      const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      src.buffer = noiseBuf;
      const sn = ev.t === 's', len = sn ? 0.13 : ev.t === 'o' ? 0.16 : 0.035;
      f.type = sn ? 'bandpass' : 'highpass'; f.frequency.value = sn ? 1800 : 7000;
      env(g, t, sn ? 0.32 : 0.1, len, len * 0.8); src.connect(f); f.connect(g); g.connect(bus);
      src.start(t); src.stop(t + len + 0.02);
    }
  }
  function pump() {
    if (state !== 'play') return;
    while (next < a.currentTime + 0.15) {
      if (next < a.currentTime - 0.05) next = a.currentTime + 0.02; // 탭이 멈췄다 돌아온 경우
      for (const ev of steps[pos]) voice(ev, next);
      pos = (pos + 1) % steps.length; next += spb;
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
    if (rewind) pos = 0;
    if (state === 'play') { clearInterval(timer); timer = null; if (a) fade(0, 0.12); }
    state = rewind ? 'stop' : 'pause';
  }
  const api = {
    play() { wanted = true; pos = 0; start(); },     // 처음부터
    resume() { wanted = true; if (state !== 'play') start(); },
    pause() { wanted = false; halt(false); },        // 그 자리에서 멈춤
    stop() { wanted = false; halt(true); },          // 멈추고 처음으로
    get playing() { return state === 'play'; },
    get length() { return steps.length * spb; }, // 한 바퀴 길이(초)
    // 시험용: o.ac(OfflineAudioContext)에 한 바퀴를 통째로 예약
    renderLoop() { setup(); bus.gain.value = vol; steps.forEach((evs, i) => evs.forEach((ev) => voice(ev, 0.05 + i * spb))); }
  };
  // 음악 끄기/켜기를 누르면 바로 반영
  onBgmChange((on) => { if (!on) halt(false); else if (wanted && state !== 'play') start(); });
  return api;
}
