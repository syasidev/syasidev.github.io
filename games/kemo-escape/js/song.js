// 케모미미 방 탈출: 배경 음악 (assets/kemo/bgm.js가 연주). 살금살금 수수께끼: 92 BPM 가단조, 스타카토 베이스에 종소리.
const A = [
  { ch: 'Am', m: 'A4 . C5 . E5 - D#5 E5' },
  { ch: 'Am', m: 'C5 - . . A4 . . .' },
  { ch: 'Dm', m: 'D5 . F5 . A5 - G#5 A5' },
  { ch: 'E', m: 'G#5 - . . E5 . . .' },
  { ch: 'F', m: 'A5 . F5 . C5 - D5 E5' },
  { ch: 'C', m: 'E5 - . G5 E5 . C5 .' },
  { ch: 'Dm', m: 'F5 . E5 . D5 - C5 B4' },
  { ch: 'E', m: 'B4 - - . G#4 . B4 .' }
];
const B = [
  { ch: 'F', m: 'C5 - F5 - A5 - G5 F5' },
  { ch: 'G', m: 'B4 - D5 - G5 - F5 D5' },
  { ch: 'C', m: 'E5 - G5 - C6 - B5 G5' },
  { ch: 'Am', m: 'A5 - - E5 C5 - . .' },
  { ch: 'Dm', m: 'D5 - F5 - A5 - F5 D5' },
  { ch: 'Am', m: 'C5 - E5 - A5 - E5 C5' },
  { ch: 'E', m: 'B4 . D5 . G#5 . F5 .' },
  { ch: 'Am', m: 'A4 - - - . . . .' }
];
export const SONG = { bpm: 92, d: 'soft', vol: 0.042, calm: true, inst: { lead: 'bell', bass: 'triangle', echo: 0.35, arp: { oct: 5, rate: 2, wave: 'sine', vol: 0.3 } }, bars: [...A, ...B] };
