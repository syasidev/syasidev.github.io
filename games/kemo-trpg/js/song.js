// 케모미미 주사위 왕국: 배경 음악 (assets/kemo/bgm.js로 연주)
// 탁자 위 모험담: 느긋한 3박 왈츠, 96 BPM 사장조. 종소리 음색에 별빛 같은 펼친 화음.
const A = [
  { ch: 'G', m: 'D5 - G5 - B5 -' },
  { ch: 'Em', m: 'A5 - G5 - E5 -' },
  { ch: 'C', m: 'E5 - G5 - C6 -' },
  { ch: 'D', m: 'B5 A5 - - . .' },
  { ch: 'G', m: 'D5 - G5 - B5 -' },
  { ch: 'Bm', m: 'D6 - B5 - F#5 -' },
  { ch: 'C', m: 'E5 - A5 - G5 F#5' },
  { ch: 'D7', m: 'A5 - - - . .' }
];
const B = [
  { ch: 'Em', m: 'B5 - G5 - E5 -' },
  { ch: 'Bm', m: 'D5 - F#5 - B5 -' },
  { ch: 'C', m: 'C6 - B5 A5 G5 -' },
  { ch: 'G', m: 'B5 - - - D5 -' },
  { ch: 'Am', m: 'C6 - A5 - E5 -' },
  { ch: 'Em', m: 'G5 - B5 - E5 -' },
  { ch: 'C', m: 'E5 - F#5 G5 A5 -' },
  { ch: 'D7', m: 'F#5 - A5 - D5 -' }
];
export const SONG = { bpm: 96, beat: 3, d: 'wsoft', vol: 0.045, inst: { lead: 'bell', bass: 'sine', echo: 0.4, arp: { oct: 5, rate: 2, wave: 'triangle', vol: 0.4 } }, bars: [...A, ...B] };
