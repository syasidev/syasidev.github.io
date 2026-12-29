// 케모미미 마을 만들기: 배경 음악 (assets/kemo/bgm.js가 연주). 느긋한 마을 산책: 104 BPM 바장조, 보사노바 드럼, 종소리 멜로디.
const A = [
  { ch: 'F', m: 'A4 - C5 - F5 - E5 D5' },
  { ch: 'Dm', m: 'C5 - - A4 D5 - C5 -' },
  { ch: 'Bb', m: 'D5 - F5 - Bb5 - A5 G5' },
  { ch: 'C', m: 'G5 - - - E5 - C5 -' },
  { ch: 'F', m: 'A4 - C5 - F5 - G5 A5' },
  { ch: 'Am', m: 'G5 - E5 - C5 - E5 -' },
  { ch: 'Bb', m: 'D5 - C5 - Bb4 - G4 -' },
  { ch: 'C', m: 'C5 - E5 - G5 - . .', d: 'fill' }
];
const B = [
  { ch: 'Bb', m: 'F5 - - D5 Bb4 - D5 -' },
  { ch: 'F', m: 'C5 - - A4 F4 - A4 -' },
  { ch: 'Gm', m: 'Bb4 - D5 - G5 - F5 -' },
  { ch: 'C', m: 'E5 - - - G5 - . .' },
  { ch: 'Dm', m: 'F5 - E5 - D5 - A4 -' },
  { ch: 'Bb', m: 'D5 - C5 - Bb4 - D5 -' },
  { ch: 'C', m: 'C5 - D5 - E5 - G5 -' },
  { ch: 'F', m: 'F5 - - - A4 - . .', d: 'fill' }
];
export const SONG = { bpm: 104, d: 'bossa', vol: 0.05, calm: true, inst: { lead: 'bell', bass: 'triangle', echo: 0.25, swing: 0.1, stac: 0.6, arp: { oct: 4, rate: 2, wave: 'sine', vol: 0.22 } }, bars: [...A, ...B] };
