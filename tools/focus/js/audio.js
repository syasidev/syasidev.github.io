// 케모미미 집중 타이머: 소리 (파일 없이 WebAudio로 만듦)
//  - 끝났을 때 알림 소리 chime(kind, vol)
//  - 집중용 배경 소리 ambient(kind): 빗소리·모닥불·카페·파도·숲·잔잔한 잡음은 잡음을 걸러 만들고, '잔잔한 곡'은 assets/kemo/bgm.js로 js/song.js
import { ctx } from '../../../assets/kemo/sound.js';
import { bgm, bgmOn, bgmToggle } from '../../../assets/kemo/bgm.js';
import { SONG } from './song.js';

let A = null;
function ac() { A = ctx(); return A; }
export function unlock() { ac(); }

// ───────── 알림 소리 ─────────
function tone(a, dest, f, t, len, type = 'sine', v = 0.3) {
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + len + 0.05);
  return o;
}
export function chime(kind = 'bell', vol = 0.7, phase = 'focus') {
  if (kind === 'none' || vol <= 0) return;
  const a = ac(); if (!a) return;
  const out = a.createGain(); out.gain.value = Math.min(1, vol) * 0.9; out.connect(a.destination);
  const t = a.currentTime + 0.03;
  // 집중이 끝나면 올라가는 소리, 휴식이 끝나면 내려가는 소리
  const up = phase === 'focus';
  if (kind === 'bell') {
    const ns = up ? [784, 988, 1175, 1568] : [1175, 988, 784, 659];
    ns.forEach((f, i) => { tone(a, out, f, t + i * 0.22, 1.6, 'sine', 0.28); tone(a, out, f * 2.76, t + i * 0.22, 0.25, 'sine', 0.06); });
    ns.forEach((f, i) => tone(a, out, f, t + 1.2 + i * 0.22, 1.4, 'sine', 0.16));
  } else if (kind === 'chime') {
    const ns = up ? [523, 659, 784, 1047, 784, 1047] : [1047, 784, 659, 523, 659, 523];
    ns.forEach((f, i) => { tone(a, out, f, t + i * 0.14, 0.5, 'triangle', 0.32); tone(a, out, f * 4, t + i * 0.14, 0.08, 'sine', 0.05); });
  } else if (kind === 'bird') {
    for (let k = 0; k < 3; k++) {
      const t1 = t + k * 0.45;
      for (let j = 0; j < 3; j++) {
        const o = a.createOscillator(), g = a.createGain(), s = t1 + j * 0.09;
        o.type = 'sine'; o.frequency.setValueAtTime(2600, s); o.frequency.exponentialRampToValueAtTime(up ? 4200 : 3000, s + 0.06);
        g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.18, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.08);
        o.connect(g); g.connect(out); o.start(s); o.stop(s + 0.1);
      }
    }
  }
  setTimeout(() => out.disconnect(), 4000);
}
// 버튼 누를 때 작은 소리
export function click(vol = 0.7) {
  const a = ac(); if (!a || vol <= 0) return;
  const g = a.createGain(); g.gain.value = vol * 0.5; g.connect(a.destination);
  tone(a, g, 880, a.currentTime, 0.08, 'triangle', 0.12);
  setTimeout(() => g.disconnect(), 300);
}

// ───────── 배경 소리 ─────────
let noise = null; // 2초짜리 잡음 버퍼 (흰·분홍·갈색)
function buffers(a) {
  if (noise) return noise;
  const len = a.sampleRate * 4;
  const mk = (fill) => { const b = a.createBuffer(1, len, a.sampleRate); fill(b.getChannelData(0)); return b; };
  const white = mk((d) => { for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; });
  const pink = mk((d) => { let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926; } });
  const brown = mk((d) => { let l = 0; for (let i = 0; i < len; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; } });
  noise = { white, pink, brown };
  return noise;
}

let cur = null;      // { kind, bus, stop() }
let music = null, musicVol = -1;
let level = 0.5;

function loopSrc(a, buf) { const s = a.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = 0; s.start(a.currentTime, Math.random() * 3); return s; }
function filt(a, type, f, q = 0.7) { const x = a.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; }
function lfo(a, param, rate, depth) { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(param); o.start(); return o; }

function build(kind) {
  const a = ac(); if (!a) return null;
  const N = buffers(a);
  const bus = a.createGain(); bus.gain.value = 0.0001; bus.connect(a.destination);
  const nodes = [], timers = [];
  const chain = (...xs) => { for (let i = 0; i < xs.length - 1; i++) xs[i].connect(xs[i + 1]); nodes.push(...xs); return xs[0]; };
  const gain = (v) => { const g = a.createGain(); g.gain.value = v; return g; };
  // 가끔 나는 소리: every 초마다 확률적으로 fn(시각)
  const sprinkle = (ms, p, fn) => timers.push(setInterval(() => { if (Math.random() < p) fn(a.currentTime + Math.random() * ms / 1000); }, ms));
  const blip = (t, f, len, v, type = 'sine', f2) => {
    const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + len + 0.02);
  };
  const burst = (t, f, len, v, type = 'bandpass', q = 1) => {
    const s = a.createBufferSource(), x = filt(a, type, f, q), g = a.createGain(); s.buffer = N.white;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(x); x.connect(g); g.connect(bus); s.start(t, Math.random() * 3); s.stop(t + len + 0.02);
  };
  let src;
  switch (kind) {
    case 'rain': {
      src = loopSrc(a, N.pink); chain(src, filt(a, 'highpass', 400), filt(a, 'lowpass', 6000), gain(0.9), bus);
      const s2 = loopSrc(a, N.brown); chain(s2, filt(a, 'lowpass', 500), gain(0.5), bus);
      sprinkle(60, 0.5, (t) => burst(t, 2500 + Math.random() * 4000, 0.03, 0.08 + Math.random() * 0.1, 'bandpass', 3)); // 빗방울
      break;
    }
    case 'fire': {
      src = loopSrc(a, N.brown); const g = gain(0.9); chain(src, filt(a, 'lowpass', 700), g, bus); lfo(a, g.gain, 0.3, 0.25);
      sprinkle(80, 0.35, (t) => burst(t, 1500 + Math.random() * 3500, 0.015 + Math.random() * 0.03, 0.25 + Math.random() * 0.4, 'bandpass', 2)); // 탁탁
      sprinkle(900, 0.4, (t) => { for (let i = 0; i < 4; i++) burst(t + i * (0.02 + Math.random() * 0.05), 3000 + Math.random() * 2000, 0.02, 0.2, 'highpass', 1); });
      break;
    }
    case 'cafe': {
      src = loopSrc(a, N.pink); const g = gain(0.55); chain(src, filt(a, 'bandpass', 450, 0.6), g, bus); lfo(a, g.gain, 0.7, 0.15); // 웅성웅성
      const s2 = loopSrc(a, N.brown); const g2 = gain(0.45); chain(s2, filt(a, 'bandpass', 250, 1.2), g2, bus); lfo(a, g2.gain, 1.3, 0.2);
      sprinkle(1500, 0.5, (t) => { const f = 2400 + Math.random() * 2400; blip(t, f, 0.5, 0.05, 'sine'); blip(t, f * 2.7, 0.2, 0.02, 'sine'); }); // 잔 부딪는 소리
      sprinkle(2600, 0.35, (t) => { for (let i = 0; i < 2; i++) blip(t + i * 0.12, 180 + Math.random() * 60, 0.08, 0.05, 'triangle'); }); // 컵 내려놓기
      break;
    }
    case 'wave': {
      src = loopSrc(a, N.pink); const lp = filt(a, 'lowpass', 900), g = gain(0.5);
      chain(src, lp, g, bus); lfo(a, g.gain, 0.09, 0.45); lfo(a, lp.frequency, 0.09, 600);
      const s2 = loopSrc(a, N.brown); chain(s2, filt(a, 'lowpass', 300), gain(0.5), bus);
      break;
    }
    case 'forest': {
      src = loopSrc(a, N.pink); const g = gain(0.35); chain(src, filt(a, 'bandpass', 900, 0.4), g, bus); lfo(a, g.gain, 0.12, 0.2); // 바람·잎
      sprinkle(1200, 0.35, (t) => { // 새
        const f = 2200 + Math.random() * 1800, n = 2 + (Math.random() * 4 | 0);
        for (let i = 0; i < n; i++) blip(t + i * 0.13, f, 0.09, 0.035, 'sine', f * (1.2 + Math.random() * 0.4));
      });
      sprinkle(5000, 0.3, (t) => { blip(t, 650, 0.35, 0.03, 'sine', 520); blip(t + 0.4, 650, 0.45, 0.03, 'sine', 500); }); // 멀리 뻐꾸기
      break;
    }
    default: { // white: 귀에 편한 잔잔한 잡음
      src = loopSrc(a, N.pink); chain(src, filt(a, 'lowpass', 2500), gain(0.8), bus);
    }
  }
  return {
    kind, bus,
    fade(v, d = 0.6) { const t = a.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), t); bus.gain.exponentialRampToValueAtTime(Math.max(0.0001, v), t + d); },
    stop() {
      timers.forEach(clearInterval); this.fade(0.0001, 0.5);
      setTimeout(() => { for (const n of nodes) { try { n.stop && n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} } try { bus.disconnect(); } catch (e) {} }, 700);
    }
  };
}

const GAIN = { rain: 0.5, fire: 0.55, cafe: 0.5, wave: 0.5, forest: 0.6, white: 0.35 };

// kind: 'off'이면 끔. vol 0~1
export function ambient(kind, vol) {
  level = vol;
  if (kind !== 'music' && music) { music.stop(); }
  if (!kind || kind === 'off') { if (cur) { cur.stop(); cur = null; } return; }
  if (kind === 'music') {
    if (cur) { cur.stop(); cur = null; }
    if (!bgmOn()) bgmToggle(true); // 여기서 고른 건 켜 달라는 뜻
    const v = 0.02 + vol * 0.08;
    if (!music || Math.abs(v - musicVol) > 0.004) { if (music) music.stop(); music = bgm(SONG, { vol: v }); musicVol = v; music.play(); }
    else music.resume();
    return;
  }
  if (!cur || cur.kind !== kind) { if (cur) cur.stop(); cur = build(kind); }
  if (cur) cur.fade(Math.max(0.0001, vol * vol * (GAIN[kind] || 0.5)), 0.8);
}
export function ambientKind() { return cur ? cur.kind : music && music.playing ? 'music' : 'off'; }
