// 케모미미 프렌즈 공용: 효과음 (WebAudio로 즉석에서 만든 소리, 파일 없음)
let ac = null, master = null, muted = false;
try { muted = localStorage.getItem('syasidev:mute') === '1'; } catch (e) {}

export function ctx() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    ac = new A();
    master = ac.createGain(); master.gain.value = 0.35; master.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
export function out() { ctx(); return master; }
export function isMuted() { return muted; }
export function setMuted(v) { muted = v; try { localStorage.setItem('syasidev:mute', v ? '1' : '0'); } catch (e) {} }

// 짧은 소리 하나: freq(Hz) → freq2, dur(초), type, vol
export function beep(freq, dur = 0.1, o = {}) {
  if (muted) return;
  const a = ctx(); if (!a) return;
  const t0 = a.currentTime + (o.delay || 0);
  const osc = a.createOscillator(), g = a.createGain();
  osc.type = o.type || 'square';
  osc.frequency.setValueAtTime(freq, t0);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
  const v = o.vol == null ? 0.25 : o.vol;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(v, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
export function noise(dur = 0.15, o = {}) {
  if (muted) return;
  const a = ctx(); if (!a) return;
  const t0 = a.currentTime + (o.delay || 0);
  const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
  f.type = o.filter || 'lowpass'; f.frequency.value = o.freq || 1200;
  g.gain.value = o.vol == null ? 0.3 : o.vol;
  src.buffer = buf; src.connect(f); f.connect(g); g.connect(master);
  src.start(t0);
}
// 자주 쓰는 소리
export const sfx = {
  click: () => beep(660, 0.05, { type: 'triangle', vol: 0.15 }),
  coin: () => { beep(988, 0.06, { type: 'square', vol: 0.12 }); beep(1319, 0.12, { type: 'square', vol: 0.12, delay: 0.06 }); },
  hit: () => noise(0.12, { freq: 900, vol: 0.3 }),
  boom: () => { noise(0.4, { freq: 400, vol: 0.5 }); beep(120, 0.3, { type: 'sine', to: 40, vol: 0.4 }); },
  shoot: () => beep(880, 0.06, { type: 'square', to: 440, vol: 0.06 }),
  hurt: () => beep(220, 0.2, { type: 'sawtooth', to: 110, vol: 0.2 }),
  up: () => { [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.1, { type: 'triangle', vol: 0.18, delay: i * 0.07 })); },
  win: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => beep(f, 0.16, { type: 'triangle', vol: 0.2, delay: i * 0.1 })); },
  lose: () => { [392, 330, 262, 196].forEach((f, i) => beep(f, 0.2, { type: 'triangle', vol: 0.2, delay: i * 0.14 })); },
  pop: () => beep(520, 0.07, { type: 'sine', to: 900, vol: 0.2 })
};
