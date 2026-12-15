// 케모미미 리듬 파티: 곡 연주 (WebAudio로 즉석 합성, 미리 예약하는 방식)
import { ctx } from '../../../assets/kemo/sound.js';

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
let noiseBuf = null, bus = null, comp = null, dest = null;

function setup(ac) {
  if (bus) return;
  comp = ac.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4;
  bus = ac.createGain(); bus.gain.value = 0.8;
  bus.connect(comp); comp.connect(ac.destination);
  const n = ac.sampleRate; noiseBuf = ac.createBuffer(1, n, n);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
}

export function setVolume(v) { if (bus) bus.gain.value = v; }

function env(ac, t, peak, a, dur, rel) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.setValueAtTime(peak, t + Math.max(a, dur - rel));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  return g;
}

function tone(ac, t, m, dur, type, vol, o = {}) {
  const osc = ac.createOscillator(); osc.type = type; osc.frequency.setValueAtTime(mtof(m), t);
  if (o.detune) osc.detune.value = o.detune;
  const g = env(ac, t, vol, o.a || 0.01, dur, o.r || Math.min(0.15, dur * 0.5));
  let node = osc;
  if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f); node = f; }
  node.connect(g); g.connect(dest || bus);
  osc.start(t); osc.stop(t + dur + 0.05);
}

function noiseHit(ac, t, dur, vol, type, freq) {
  const src = ac.createBufferSource(); src.buffer = noiseBuf;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(dest || bus);
  src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
}

function play(ac, e, t) {
  switch (e.k) {
    case 'kick': {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(g); g.connect(dest || bus); o.start(t); o.stop(t + 0.32);
      break;
    }
    case 'snare': noiseHit(ac, t, 0.16, 0.38, 'highpass', 1400); tone(ac, t, 55, 0.08, 'triangle', 0.2); break;
    case 'hat': noiseHit(ac, t, e.open ? 0.09 : 0.035, e.open ? 0.12 : 0.09, 'highpass', 7500); break;
    case 'bass': tone(ac, t, e.m, e.d, 'triangle', 0.32, { lp: 900 }); tone(ac, t, e.m, e.d, 'square', 0.05, { lp: 500 }); break;
    case 'pad': for (const m of e.ms) { tone(ac, t, m, e.d, 'sawtooth', 0.035, { a: 0.12, r: 0.3, lp: 1400, detune: 6 }); tone(ac, t, m, e.d, 'triangle', 0.05, { a: 0.1, r: 0.3 }); } break;
    case 'arp': tone(ac, t, e.m, e.d, 'square', 0.04, { lp: 2600 }); break;
    case 'lead': tone(ac, t, e.m + 12, e.d, 'square', 0.07, { lp: 3200, r: 0.08 }); tone(ac, t, e.m + 12, e.d, 'triangle', 0.12, { r: 0.08 }); break;
  }
}

// 연주기: start(song, 시작 지연) → 매 프레임 pump() 로 앞으로 0.3초 안의 음을 예약
export function makePlayer(song) {
  const ac = ctx(); if (!ac) return null;
  setup(ac);
  const P = { ac, song, i: 0, t0: 0, running: false, out: ac.createGain() };
  P.out.connect(bus);
  P.start = (delay = 0.8) => { P.t0 = ac.currentTime + delay; P.i = 0; P.running = true; P.pump(); };
  P.time = () => ac.currentTime - P.t0 - (ac.outputLatency || ac.baseLatency || 0);
  P.pump = () => {
    if (!P.running) return;
    const ev = song.ev, until = ac.currentTime + 0.3;
    dest = P.out;
    while (P.i < ev.length && P.t0 + ev[P.i].t < until) {
      const t = P.t0 + ev[P.i].t;
      if (t >= ac.currentTime - 0.02) play(ac, ev[P.i], Math.max(t, ac.currentTime));
      P.i++;
    }
    dest = null;
  };
  P.pause = () => ac.suspend();
  P.resume = () => ac.resume();
  P.stop = () => { P.running = false; try { P.out.gain.setTargetAtTime(0, ac.currentTime, 0.03); setTimeout(() => P.out.disconnect(), 300); } catch (e) {} if (ac.state === 'suspended') ac.resume(); };
  return P;
}

// 치는 소리 (판정 확인용, 작게)
export function tick(lane) {
  const ac = ctx(); if (!ac || !bus) return;
  noiseHit(ac, ac.currentTime, 0.03, 0.06, 'bandpass', 3000 + lane * 400);
}
