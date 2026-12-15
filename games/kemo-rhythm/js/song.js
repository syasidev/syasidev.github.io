// 케모미미 리듬 파티: 곡 만들기 (음 이벤트) + 채보 만들기. 노드에서도 돌아감 (소리는 audio.js)
const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };

function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// 음계 도수(무한) → MIDI
function degToMidi(key, scale, d) {
  const sc = SCALES[scale], o = Math.floor(d / 7), i = ((d % 7) + 7) % 7;
  return key + o * 12 + sc[i];
}

// 구성: [이름, 마디 수]
const FORM = [['intro', 4], ['A', 8], ['B', 8], ['A2', 8], ['C', 8], ['B2', 8], ['outro', 4]];
const FORM_SHORT = [['intro', 4], ['A', 8], ['B', 8], ['A2', 8], ['B2', 8], ['outro', 4]];

// 멜로디 리듬 (한 마디 16칸, 켜진 칸에 음 시작)
const RHYTHMS = {
  chill: [[0, 6, 8, 12], [0, 4, 8, 10, 12], [0, 8, 12], [0, 3, 6, 8, 12, 14]],
  pop: [[0, 4, 6, 8, 12], [0, 2, 4, 8, 10, 12, 14], [0, 3, 6, 8, 10, 12], [0, 4, 8, 11, 12, 14]],
  dance: [[0, 2, 4, 6, 8, 10, 12, 14], [0, 3, 6, 8, 10, 12, 14], [0, 2, 3, 6, 8, 10, 11, 14], [0, 4, 6, 8, 12, 13, 14]]
};

export function buildSong(S) {
  const R = rng(S.seed);
  const beat = 60 / S.bpm, step = beat / 4, bar = beat * 4;
  const ev = [];   // { t, k: 'kick'|'snare'|'hat'|'bass'|'pad'|'lead'|'arp', m(midi), d(길이) }
  const mel = [];  // 멜로디 { t, m, d, sec, step }
  let b0 = 0;
  const lead0 = 0.5; // 앞쪽 여유 (초)
  const T = (barIdx, st) => lead0 + barIdx * bar + st * step;
  // 섹션마다 2마디짜리 동기를 만들어 반복
  const motifs = {};
  function motifFor(sec) {
    const base = sec.replace(/\d/, '');
    if (motifs[base]) return motifs[base];
    const rs = RHYTHMS[S.style];
    const r1 = rs[Math.floor(R() * rs.length)];
    let r2 = rs[Math.floor(R() * rs.length)];
    // 악절 끝은 긴 음 (롱노트)
    if (R() < 0.7) { r2 = r2.filter((st) => st < 8); r2.push(8); }
    const notes = [];
    let d = 4 + Math.floor(R() * 3); // 시작 도수
    for (const [bi, r] of [[0, r1], [1, r2]]) for (const st of r) {
      d += [-2, -1, -1, 0, 1, 1, 2, 3, -3][Math.floor(R() * 9)];
      d = Math.max(0, Math.min(11, d));
      notes.push({ bi, st, d });
    }
    motifs[base] = notes;
    return notes;
  }
  let lastMel = null;
  for (const [sec, n] of (S.bpm < 115 ? FORM_SHORT : FORM)) {
    for (let i = 0; i < n; i++) {
      const bi = b0 + i;
      const chord = S.prog[(bi) % S.prog.length];
      const root = degToMidi(S.key - 12, S.scale, chord);
      const tri = [0, 2, 4].map((k) => degToMidi(S.key, S.scale, chord + k));
      const energy = sec === 'intro' || sec === 'outro' ? 0 : sec.startsWith('A') ? 1 : 2;
      // 드럼
      for (let st = 0; st < 16; st++) {
        const t = T(bi, st);
        if (S.style === 'dance') {
          if (st % 4 === 0 && (energy || st === 0)) ev.push({ t, k: 'kick' });
          if ((st === 4 || st === 12) && energy) ev.push({ t, k: 'snare' });
          if (st % 4 === 2) ev.push({ t, k: 'hat', open: true });
          else if (energy === 2 && st % 2) ev.push({ t, k: 'hat' });
        } else if (S.style === 'pop') {
          if ((st === 0 || st === 8 || (st === 10 && energy === 2)) && (energy || st === 0)) ev.push({ t, k: 'kick' });
          if ((st === 4 || st === 12) && energy) ev.push({ t, k: 'snare' });
          if (st % 2 === 0) ev.push({ t, k: 'hat' });
        } else {
          if (st === 0 || (st === 10 && energy)) ev.push({ t, k: 'kick' });
          if (st === 8 && energy) ev.push({ t, k: 'snare' });
          if (st % 4 === 0 && energy) ev.push({ t, k: 'hat' });
        }
      }
      // 베이스
      const bassSteps = S.style === 'dance' ? [0, 3, 6, 8, 11, 14] : S.style === 'pop' ? [0, 6, 8, 12] : [0, 8];
      for (const st of bassSteps) ev.push({ t: T(bi, st), k: 'bass', m: root + (st === 6 || st === 14 ? 12 : 0), d: step * (S.style === 'chill' ? 7 : 2.5) });
      // 화음
      ev.push({ t: T(bi, 0), k: 'pad', ms: tri, d: bar * 0.98 });
      // 아르페지오 (B, C)
      if (energy === 2 || sec === 'outro') for (let st = 0; st < 16; st += 2) ev.push({ t: T(bi, st), k: 'arp', m: tri[(st / 2) % 3] + 12, d: step * 1.6 });
      // 멜로디
      if (energy) {
        const mo = motifFor(sec).filter((x) => x.bi === i % 2);
        const vary = i % 4 === 3; // 4마디마다 끝을 바꿈
        for (const x of mo) {
          let d = x.d + (sec.endsWith('2') ? 1 : 0) + (vary && x.st >= 8 ? (R() < 0.5 ? 2 : -1) : 0);
          // 센박(0, 8)은 화음 구성음으로
          if (x.st === 0 || x.st === 8) {
            let best = d, bd = 99;
            for (let o = -1; o <= 2; o++) for (const k of [0, 2, 4]) { const c = chord + k + o * 7; if (Math.abs(c - d) < bd) { bd = Math.abs(c - d); best = c; } }
            d = best;
          }
          d = Math.max(0, Math.min(13, d));
          const m = degToMidi(S.key, S.scale, d);
          const note = { t: T(bi, x.st), m, d: step, sec, st: x.st, bar: bi };
          if (lastMel) lastMel.d = Math.min(note.t - lastMel.t, step * 8);
          mel.push(note); lastMel = note;
        }
        // 섹션 끝 마디의 마지막 음은 길게
        if (i === n - 1 && lastMel) { lastMel.d = T(bi + 1, 0) - lastMel.t; lastMel = null; }
      } else if (lastMel) { lastMel.d = Math.min(lastMel.d, step * 4); lastMel = null; }
    }
    b0 += n;
  }
  for (const x of mel) ev.push({ t: x.t, k: 'lead', m: x.m, d: Math.max(step, x.d * 0.92) });
  ev.sort((a, b) => a.t - b.t);
  const total = lead0 + b0 * bar + 1.5;
  return { ev, mel, beat, step, bar, bars: b0, lead0, total };
}

// 채보: diff 0 쉬움, 1 보통, 2 어려움
export function buildChart(S, song, diff) {
  const { mel, step, beat } = song;
  const notes = [];
  const minGap = [beat * 0.95, beat * 0.45, 0][diff];
  let lastT = -9, lane = 1, lastM = null;
  const R = rng(S.seed * 7 + diff);
  for (const x of mel) {
    if (diff === 0 && x.st % 4 !== 0) continue;
    if (diff === 1 && x.st % 2 !== 0 && R() < 0.6) continue;
    if (x.t - lastT < minGap - 1e-6) continue;
    // 높낮이 따라 칸 이동
    if (lastM != null) {
      const dm = x.m - lastM;
      if (dm > 0) lane += dm > 4 ? 2 : 1; else if (dm < 0) lane -= dm < -4 ? 2 : 1;
      else if (diff > 0 && x.t - lastT < beat * 0.6) lane += R() < 0.5 ? 1 : -1;
      if (lane > 3) lane = 3 - (lane - 3) - (R() < 0.5 ? 1 : 0);
      if (lane < 0) lane = -lane + (R() < 0.5 ? 1 : 0);
      lane = Math.max(0, Math.min(3, lane));
    }
    const holdMin = beat * 1.5;
    const dur = x.d >= holdMin ? Math.max(0, x.d - step * 1.5) : 0;
    notes.push({ t: x.t, lane, dur });
    lastT = x.t; lastM = x.m;
  }
  // 어려움: 마디 첫 박에 동시 누르기 + 전주/후주 북소리
  if (diff >= 1) {
    const kicks = song.ev.filter((e) => e.k === 'kick' || e.k === 'snare');
    for (const k of kicks) {
      const barPos = Math.round((k.t - song.lead0) / step) % 64;
      const isDown = Math.round((k.t - song.lead0) / step) % 16 === 0;
      const busy = notes.some((n) => Math.abs(n.t - k.t) < step * 0.6 || (n.dur && k.t > n.t - 0.01 && k.t < n.t + n.dur + step));
      if (diff === 2 && !busy && R() < 0.55) notes.push({ t: k.t, lane: k.k === 'kick' ? (R() < 0.5 ? 0 : 3) : (R() < 0.5 ? 1 : 2), dur: 0 });
      else if (diff === 1 && !busy && barPos % 32 === 0 && k.k === 'kick') notes.push({ t: k.t, lane: R() < 0.5 ? 0 : 3, dur: 0 });
      else if (diff === 2 && isDown && k.k === 'kick') {
        const n = notes.find((n) => Math.abs(n.t - k.t) < 0.01);
        if (n && !n.dur) { const other = n.lane < 2 ? 3 - Math.floor(R() * 2) : Math.floor(R() * 2); if (!notes.some((q) => q.lane === other && Math.abs(q.t - k.t) < step * 2)) notes.push({ t: k.t, lane: other, dur: 0 }); }
      }
    }
  }
  notes.sort((a, b) => a.t - b.t || a.lane - b.lane);
  // 같은 칸 겹침 정리 (누르고 있는 동안 같은 칸 노트 제거, 너무 붙은 노트 제거)
  const busyUntil = [-9, -9, -9, -9];
  const out = [];
  for (const n of notes) {
    if (n.t < busyUntil[n.lane] + step * 0.9) continue;
    out.push(n); busyUntil[n.lane] = n.t + n.dur;
  }
  return out;
}
