// 케모미미 꿈요정 도감: 배경 음악 (assets/kemo/bgm.js가 연주). 여행의 노래: 132 BPM 사장조 → 마장조, 가볍게 걷는 드럼.
const A = [
  { ch: 'G', m: 'G4 - B4 D5 G5 - F#5 E5' },
  { ch: 'C', m: 'E5 - - D5 C5 - E5 -' },
  { ch: 'D', m: 'D5 - A4 - D5 E5 F#5 -' },
  { ch: 'G', m: 'G5 - D5 - B4 - . .' },
  { ch: 'Em', m: 'E5 - G5 - B5 - A5 G5' },
  { ch: 'C', m: 'A5 - G5 - E5 - C5 -' },
  { ch: 'Am', m: 'C5 - E5 - D5 - C5 B4' },
  { ch: 'D', m: 'A4 - - - D5 - . .', d: 'fill' }
];
const B = [
  { ch: 'C', m: 'E5 - G5 - C6 - B5 A5' },
  { ch: 'G', m: 'B5 - - G5 D5 - G5 -' },
  { ch: 'Am', m: 'C6 - B5 A5 E5 - A5 -' },
  { ch: 'Em', m: 'G5 - - - E5 - . .' },
  { ch: 'C', m: 'E5 - F#5 - G5 - A5 -' },
  { ch: 'D', m: 'F#5 - E5 - D5 - A4 -' },
  { ch: 'C', m: 'E5 - D5 - C5 - D5 -' },
  { ch: 'D', m: 'D5 - F#5 - A5 - . .', d: 'fill' }
];
export const SONG = { bpm: 132, d: 'beat', vol: 0.05, inst: { lead: 'pulse25', bass: 'triangle', echo: 0.18, stac: 0.2, arp: { oct: 4, rate: 2, wave: 'triangle', vol: 0.22 } }, bars: [...A, ...B] };
