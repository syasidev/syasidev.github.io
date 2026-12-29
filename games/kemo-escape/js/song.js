// 코코의 방탈출 추리: 배경 음악 (assets/kemo/bgm.js로 연주)
// 살금살금 탐정 걸음: 스윙하는 4박, 100 BPM 라단조. 피치카토 같은 짧은 음에 오르간 받침.
const A = [
  { ch: 'Am', m: 'A4 . C5 . E5 . D5 C5' },
  { ch: 'Dm', m: 'D5 . F5 . A5 - G5 F5' },
  { ch: 'E7', m: 'E5 . G#4 . B4 . D5 .' },
  { ch: 'Am', m: 'C5 B4 A4 - - - . .' },
  { ch: 'F', m: 'A4 . C5 . F5 . E5 D5' },
  { ch: 'C', m: 'E5 . G5 . C6 - B5 A5' },
  { ch: 'Dm', m: 'F5 E5 D5 . B4 . D5 .' },
  { ch: 'E7', m: 'E5 - - - G#5 . B5 .' }
];
const B = [
  { ch: 'Am', m: 'A5 . E5 . C5 . E5 .' },
  { ch: 'G', m: 'B5 . G5 . D5 . G5 .' },
  { ch: 'F', m: 'A5 G5 F5 . C5 . F5 .' },
  { ch: 'E', m: 'G#5 - E5 - B4 - E5 .' },
  { ch: 'Dm', m: 'D5 . F5 . A5 . D6 .' },
  { ch: 'Am', m: 'C6 B5 A5 . E5 . A5 .' },
  { ch: 'B7', m: 'D#5 . F#5 . A5 - B5 .' },
  { ch: 'E7', m: 'E5 . D5 . B4 . G#4 .' }
];
export const SONG = { bpm: 100, d: 'tick', vol: 0.05, inst: { lead: 'pulse25', bass: 'triangle', echo: 0.3, swing: 0.18, stac: 0.55 }, bars: [...A, ...B] };
