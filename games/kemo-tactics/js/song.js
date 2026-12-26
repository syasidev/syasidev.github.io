// 케모미미 별의 기사단: 배경 음악 (assets/kemo/bgm.js가 연주). 기사단 행진곡: 116 BPM 라단조 → 바장조, 씩씩한 행진 드럼.
const A = [
  { ch: 'Dm', m: 'D5 - - A4 D5 E5 F5 -' },
  { ch: 'Bb', m: 'F5 - E5 D5 E5 - D5 C5' },
  { ch: 'C', m: 'C5 - - G4 C5 D5 E5 -' },
  { ch: 'A', m: 'E5 - - - C#5 - A4 -' },
  { ch: 'Dm', m: 'D5 - F5 - A5 - G5 F5' },
  { ch: 'Gm', m: 'G5 - F5 E5 D5 - Bb4 -' },
  { ch: 'A', m: 'A4 - C#5 - E5 - G5 -' },
  { ch: 'Dm', m: 'F5 - E5 - D5 - . .', d: 'fill' }
];
const B = [
  { ch: 'F', m: 'A5 - - G5 F5 - C5 -' },
  { ch: 'C', m: 'G5 - - F5 E5 - C5 -' },
  { ch: 'Bb', m: 'F5 - G5 - A5 - Bb5 -' },
  { ch: 'F', m: 'A5 - - - F5 - . .' },
  { ch: 'Gm', m: 'Bb5 - A5 - G5 - D5 -' },
  { ch: 'Dm', m: 'F5 - E5 - D5 - A4 -' },
  { ch: 'E', m: 'G#4 - B4 - D5 - E5 -' },
  { ch: 'A', m: 'C#5 - - - E5 - . .', d: 'fill' }
];
export const SONG = { bpm: 116, d: 'march', vol: 0.05, inst: { lead: 'square', bass: 'triangle', echo: 0.2, stac: 0.15, arp: { oct: 4, rate: 2, wave: 'triangle', vol: 0.25 } }, bars: [...A, ...B] };
